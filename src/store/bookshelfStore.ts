import { create } from 'zustand';
import { Book, Chapter, Page, ReadingProgress, ReaderSettings, ThemeMode } from '../types';

interface BookshelfState {
  books: Book[];
  loading: boolean;
  error: string | null;
  setBooks: (books: Book[]) => void;
  addBook: (book: Book) => void;
  removeBook: (bookId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useBookshelfStore = create<BookshelfState>((set) => ({
  books: [],
  loading: false,
  error: null,
  setBooks: (books) => set({ books }),
  addBook: (book) => set((state) => ({ books: [book, ...state.books] })),
  removeBook: (bookId) => set((state) => ({ books: state.books.filter((b) => b.id !== bookId) })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));