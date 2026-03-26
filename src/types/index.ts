export interface Book {
  id: string;
  title: string;
  filePath: string;
  fileSize: number;
  encoding: string;
  totalBytes: number;
  coverImage?: string;
  lastReadPosition: number;
  lastReadTime: number;
  createdAt: number;
}

export interface Chapter {
  id: string;
  bookId: string;
  title: string;
  startOffset: number;
  endOffset: number;
  order: number;
}

export interface Page {
  pageIndex: number;
  startOffset: number;
  endOffset: number;
  content: string;
}

export interface ReadingProgress {
  bookId: string;
  chapterIndex: number;
  pageIndex: number;
  globalOffset: number;
  percentage: number;
}

export type ThemeMode = 'light' | 'dark' | 'sepia';

export interface ReaderSettings {
  fontSize: number;
  lineHeight: number;
  theme: ThemeMode;
  pagePadding: number;
}

export interface ChapterMatch {
  title: string;
  offset: number;
  order: number;
}