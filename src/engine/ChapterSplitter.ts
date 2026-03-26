import RNFS from 'react-native-fs';
import { ChapterMatch } from '../types';

class ChapterSplitter {
  private readonly CHAPTER_PATTERNS = [
    /^第[零一二三四五六七八九十百千0-9]{1,4}[章节回卷篇集部].*$/gm,
    /^Chapter\s*\d+.*$/gim,
    /^第[零一二三四五六七八九十百千0-9]{1,4}节.*$/gm,
    /^\s*\d+\.\s+.+$/gm,
    /^\s*【.*第.*章.*】.*$/gm,
    /^\s*\[.*第.*章.*\].*$/gm,
    /^\s*第[零一二三四五六七八九十百千0-9]{1,4}部分.*$/gm,
    /^\s*第[零一二三四五六七八九十百千0-9]{1,4}回.*$/gm,
  ];

  private readonly AUTO_SPLIT_SIZE = 5000;
  private readonly MIN_AUTO_SPLIT_SIZE = 2000;
  
  private fileCache: Map<string, string> = new Map();
  private readonly MAX_CACHE_SIZE = 3;

  private normalizeEncoding(encoding: string): string {
    const encodingMap: Record<string, string> = {
      'utf-8': 'utf8',
      'UTF-8': 'utf8',
      'gbk': 'gbk',
      'GBK': 'gbk',
      'gb2312': 'gb2312',
      'GB2312': 'gb2312',
      'big5': 'big5',
      'BIG5': 'big5',
      'utf-16le': 'utf16le',
      'utf-16be': 'utf16be',
    };
    return encodingMap[encoding] || 'utf8';
  }

  private async getFileContent(filePath: string, encoding: string): Promise<string> {
    if (this.fileCache.has(filePath)) {
      return this.fileCache.get(filePath)!;
    }
    
    const normalizedEncoding = this.normalizeEncoding(encoding);
    const content = await RNFS.readFile(filePath, normalizedEncoding);
    
    if (this.fileCache.size >= this.MAX_CACHE_SIZE) {
      const firstKey = this.fileCache.keys().next().value;
      if (firstKey) {
        this.fileCache.delete(firstKey);
      }
    }
    
    this.fileCache.set(filePath, content);
    return content;
  }

  clearCache(): void {
    this.fileCache.clear();
  }

  async splitChapters(filePath: string, encoding: string): Promise<ChapterMatch[]> {
    try {
      const fileSize = (await RNFS.stat(filePath)).size;
      const content = await this.getFileContent(filePath, encoding);

      const chapters = this.detectChapters(content);

      if (chapters.length > 0) {
        return chapters;
      }

      return this.autoSplitChapters(content, fileSize);
    } catch (error) {
      console.error('Chapter split error:', error);
      return [];
    }
  }

  private detectChapters(content: string): ChapterMatch[] {
    const matches: ChapterMatch[] = [];
    let globalOffset = 0;

    for (const pattern of this.CHAPTER_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      const patternMatches: ChapterMatch[] = [];

      while ((match = pattern.exec(content)) !== null) {
        const title = match[0].trim();
        const offset = match.index;

        patternMatches.push({
          title,
          offset,
          order: patternMatches.length,
        });
      }

      if (patternMatches.length > 2) {
        matches.push(...patternMatches);
        break;
      }
    }

    if (matches.length > 0) {
      matches.sort((a, b) => a.offset - b.offset);
      matches.forEach((match, index) => {
        match.order = index;
      });
    }

    return matches;
  }

  private autoSplitChapters(content: string, fileSize: number): ChapterMatch[] {
    const chapters: ChapterMatch[] = [];
    const totalLength = content.length;
    const chapterCount = Math.ceil(totalLength / this.AUTO_SPLIT_SIZE);

    for (let i = 0; i < chapterCount; i++) {
      const startOffset = i * this.AUTO_SPLIT_SIZE;
      let endOffset = Math.min((i + 1) * this.AUTO_SPLIT_SIZE, totalLength);

      if (i < chapterCount - 1) {
        const section = content.substring(startOffset, endOffset);
        const lastNewline = section.lastIndexOf('\n');
        if (lastNewline > this.MIN_AUTO_SPLIT_SIZE) {
          endOffset = startOffset + lastNewline;
        }
      }

      chapters.push({
        title: `第${i + 1}部分`,
        offset: startOffset,
        order: i,
      });
    }

    return chapters;
  }

  async readChapter(
    filePath: string,
    startOffset: number,
    endOffset: number,
    encoding: string
  ): Promise<string> {
    try {
      const content = await this.getFileContent(filePath, encoding);
      return content.substring(startOffset, endOffset);
    } catch (error) {
      console.error('Read chapter error:', error);
      return '';
    }
  }

  async readRange(
    filePath: string,
    startOffset: number,
    length: number,
    encoding: string
  ): Promise<string> {
    try {
      const content = await this.getFileContent(filePath, encoding);
      return content.substring(startOffset, startOffset + length);
    } catch (error) {
      console.error('Read range error:', error);
      return '';
    }
  }

  getChapterTitle(content: string, offset: number): string {
    const lines = content.substring(Math.max(0, offset - 200), offset + 500).split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      for (const pattern of this.CHAPTER_PATTERNS) {
        pattern.lastIndex = 0;
        if (pattern.test(trimmed)) {
          return trimmed;
        }
      }
    }
    return '';
  }
}

export const chapterSplitter = new ChapterSplitter();