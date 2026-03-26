import { create } from 'zustand';
import { Chapter, Page, ReaderSettings, ThemeMode } from '../types';

interface ReaderState {
  currentBookId: string | null;
  currentChapter: Chapter | null;
  currentPage: Page | null;
  chapters: Chapter[];
  chapterIndex: number;
  pageIndex: number;
  settings: ReaderSettings;
  showMenu: boolean;
  showTableOfContents: boolean;
  setCurrentBookId: (bookId: string | null) => void;
  setCurrentChapter: (chapter: Chapter | null) => void;
  setCurrentPage: (page: Page | null) => void;
  setChapters: (chapters: Chapter[]) => void;
  setChapterIndex: (index: number) => void;
  setPageIndex: (index: number) => void;
  setSettings: (settings: Partial<ReaderSettings>) => void;
  setTheme: (theme: ThemeMode) => void;
  setFontSize: (size: number) => void;
  setLineHeight: (height: number) => void;
  toggleMenu: () => void;
  setShowMenu: (show: boolean) => void;
  toggleTableOfContents: () => void;
  setShowTableOfContents: (show: boolean) => void;
  reset: () => void;
}

const defaultSettings: ReaderSettings = {
  fontSize: 18,
  lineHeight: 1.8,
  theme: 'light',
  pagePadding: 16,
};

export const useReaderStore = create<ReaderState>((set) => ({
  currentBookId: null,
  currentChapter: null,
  currentPage: null,
  chapters: [],
  chapterIndex: 0,
  pageIndex: 0,
  settings: defaultSettings,
  showMenu: false,
  showTableOfContents: false,
  setCurrentBookId: (bookId) => set({ currentBookId: bookId }),
  setCurrentChapter: (chapter) => set({ currentChapter: chapter }),
  setCurrentPage: (page) => set({ currentPage: page }),
  setChapters: (chapters) => set({ chapters }),
  setChapterIndex: (index) => set({ chapterIndex: index }),
  setPageIndex: (index) => set({ pageIndex: index }),
  setSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),
  setTheme: (theme) =>
    set((state) => ({
      settings: { ...state.settings, theme },
    })),
  setFontSize: (size) =>
    set((state) => ({
      settings: { ...state.settings, fontSize: size },
    })),
  setLineHeight: (height) =>
    set((state) => ({
      settings: { ...state.settings, lineHeight: height },
    })),
  toggleMenu: () => set((state) => ({ showMenu: !state.showMenu })),
  setShowMenu: (show) => set({ showMenu: show }),
  toggleTableOfContents: () => set((state) => ({ showTableOfContents: !state.showTableOfContents })),
  setShowTableOfContents: (show) => set({ showTableOfContents: show }),
  reset: () =>
    set({
      currentBookId: null,
      currentChapter: null,
      currentPage: null,
      chapters: [],
      chapterIndex: 0,
      pageIndex: 0,
      showMenu: false,
      showTableOfContents: false,
    }),
}));