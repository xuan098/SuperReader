import { Text, Dimensions, Platform } from 'react-native';
import { Page, ReaderSettings } from '../types';
import { chapterSplitter } from '../engine/ChapterSplitter';

class PaginationEngine {
  private screenWidth: number;
  private screenHeight: number;
  private contentCache: Map<string, string> = new Map();
  private readonly MAX_CACHE_SIZE = 20;

  constructor() {
    const { width, height } = Dimensions.get('window');
    this.screenWidth = width;
    this.screenHeight = height;

    Dimensions.addEventListener('change', ({ window }) => {
      this.screenWidth = window.width;
      this.screenHeight = window.height;
      this.clearCache();
    });
  }

  clearCache(): void {
    this.contentCache.clear();
  }

  async getChapterContent(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string,
    settings: ReaderSettings,
    containerWidth: number,
    containerHeight: number
  ): Promise<string> {
    const cacheKey = this.getCacheKey(filePath, startOffset, settings.fontSize, settings.lineHeight);

    if (this.contentCache.has(cacheKey)) {
      return this.contentCache.get(cacheKey)!;
    }

    const content = await chapterSplitter.readChapter(filePath, startOffset, endOffset, encoding);
    
    this.addToCache(cacheKey, content);

    return content;
  }

  private getCacheKey(
    filePath: string,
    startOffset: number,
    fontSize: number,
    lineHeight: number
  ): string {
    return `${filePath}_${startOffset}_${fontSize}_${lineHeight}`;
  }

  private addToCache(key: string, content: string): void {
    if (this.contentCache.size >= this.MAX_CACHE_SIZE) {
      const firstKey = this.contentCache.keys().next().value;
      this.contentCache.delete(firstKey);
    }
    this.contentCache.set(key, content);
  }

  async paginateChapter(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string,
    settings: ReaderSettings,
    containerWidth: number,
    containerHeight: number
  ): Promise<Page[]> {
    const content = await this.getChapterContent(filePath, startOffset, endOffset, encoding, settings, containerWidth, containerHeight);
    
    const pages: Page[] = [];
    const contentLength = content.length;
    const effectiveWidth = containerWidth - settings.pagePadding * 3;
    const effectiveHeight = containerHeight - settings.pagePadding * 4;
    const lineHeight = settings.fontSize * settings.lineHeight;
    const maxLines = Math.floor(effectiveHeight / lineHeight);
    const avgCharsPerLine = Math.floor(effectiveWidth / (settings.fontSize * 0.6));
    const charsPerPage = maxLines * avgCharsPerLine;

    let currentOffset = 0;
    let pageIndex = 0;

    while (currentOffset < contentLength) {
      let endPos = Math.min(currentOffset + charsPerPage, contentLength);
      
      if (endPos < contentLength) {
        const lastNewline = content.lastIndexOf('\n', endPos);
        if (lastNewline > currentOffset + charsPerPage * 0.7) {
          endPos = lastNewline;
        }
      }

      const pageContent = content.substring(currentOffset, endPos);

      pages.push({
        pageIndex,
        startOffset: currentOffset,
        endOffset: endPos,
        content: pageContent,
      });

      currentOffset = endPos;
      pageIndex++;
    }

    return pages;
  }

  async getPage(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string,
    settings: ReaderSettings,
    containerWidth: number,
    containerHeight: number,
    pageIndex: number
  ): Promise<Page | null> {
    const pages = await this.paginateChapter(
      filePath,
      startOffset,
      endOffset,
      encoding,
      settings,
      containerWidth,
      containerHeight
    );

    if (pageIndex >= 0 && pageIndex < pages.length) {
      return pages[pageIndex];
    }

    return null;
  }

  async getPageCount(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string,
    settings: ReaderSettings,
    containerWidth: number,
    containerHeight: number
  ): Promise<number> {
    const content = await this.getChapterContent(filePath, startOffset, endOffset, encoding, settings, containerWidth, containerHeight);
    
    const effectiveWidth = containerWidth - settings.pagePadding * 3;
    const effectiveHeight = containerHeight - settings.pagePadding * 4;
    const lineHeight = settings.fontSize * settings.lineHeight;
    const maxLines = Math.floor(effectiveHeight / lineHeight);
    const avgCharsPerLine = Math.floor(effectiveWidth / (settings.fontSize * 0.6));
    const charsPerPage = maxLines * avgCharsPerLine;

    return Math.ceil(content.length / charsPerPage);
  }

  async findPageByOffset(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string,
    settings: ReaderSettings,
    containerWidth: number,
    containerHeight: number,
    targetOffset: number
  ): Promise<number> {
    const pages = await this.paginateChapter(
      filePath,
      startOffset,
      endOffset,
      encoding,
      settings,
      containerWidth,
      containerHeight
    );

    for (let i = 0; i < pages.length; i++) {
      if (targetOffset >= pages[i].startOffset && targetOffset < pages[i].endOffset) {
        return i;
      }
    }

    return 0;
  }
}

export const paginationEngine = new PaginationEngine();