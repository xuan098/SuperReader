import SQLite, { SQLiteDatabase } from 'react-native-sqlite-storage';
import RNFS from 'react-native-fs';
import { Book, Chapter } from '../types';

SQLite.enablePromise(true);

class StorageService {
  private db: SQLiteDatabase | null = null;
  private readonly DB_NAME = 'novel_reader.db';

  async init(): Promise<void> {
    try {
      this.db = await SQLite.openDatabase({
        name: this.DB_NAME,
        location: 'default',
      });
      await this.createTables();
    } catch (error) {
      console.error('Database init error:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS books (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        filePath TEXT UNIQUE NOT NULL,
        fileSize INTEGER,
        encoding TEXT DEFAULT 'utf-8',
        totalBytes INTEGER,
        coverImage TEXT,
        lastReadPosition INTEGER DEFAULT 0,
        lastReadTime INTEGER DEFAULT 0,
        createdAt INTEGER NOT NULL
      )
    `);

    await this.db.executeSql(`
      CREATE TABLE IF NOT EXISTS chapters (
        id TEXT PRIMARY KEY,
        bookId TEXT NOT NULL,
        title TEXT NOT NULL,
        startOffset INTEGER NOT NULL,
        endOffset INTEGER NOT NULL,
        chapter_order INTEGER NOT NULL,
        FOREIGN KEY (bookId) REFERENCES books(id) ON DELETE CASCADE
      )
    `);

    await this.db.executeSql(`
      CREATE INDEX IF NOT EXISTS idx_chapters_book ON chapters(bookId)
    `);
  }

  async addBook(book: Book): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(
      `INSERT OR REPLACE INTO books (id, title, filePath, fileSize, encoding, totalBytes, coverImage, lastReadPosition, lastReadTime, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [book.id, book.title, book.filePath, book.fileSize, book.encoding, book.totalBytes, book.coverImage || null, book.lastReadPosition, book.lastReadTime, book.createdAt]
    );
  }

  async getBooks(): Promise<Book[]> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql('SELECT * FROM books ORDER BY lastReadTime DESC');
    const books: Book[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      books.push(results.rows.item(i));
    }
    return books;
  }

  async getBook(id: string): Promise<Book | null> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql('SELECT * FROM books WHERE id = ?', [id]);
    if (results.rows.length > 0) {
      return results.rows.item(0);
    }
    return null;
  }

  async updateReadProgress(bookId: string, position: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql(
      'UPDATE books SET lastReadPosition = ?, lastReadTime = ? WHERE id = ?',
      [position, Date.now(), bookId]
    );
  }

  async deleteBook(id: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.db.executeSql('DELETE FROM chapters WHERE bookId = ?', [id]);
    await this.db.executeSql('DELETE FROM books WHERE id = ?', [id]);
  }

  async addChapters(chapters: Chapter[]): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    for (const chapter of chapters) {
      await this.db.executeSql(
        `INSERT OR REPLACE INTO chapters (id, bookId, title, startOffset, endOffset, chapter_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [chapter.id, chapter.bookId, chapter.title, chapter.startOffset, chapter.endOffset, chapter.order]
      );
    }
  }

  async getChapters(bookId: string): Promise<Chapter[]> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql(
      'SELECT * FROM chapters WHERE bookId = ? ORDER BY chapter_order',
      [bookId]
    );
    const chapters: Chapter[] = [];
    for (let i = 0; i < results.rows.length; i++) {
      chapters.push(results.rows.item(i));
    }
    return chapters;
  }

  async getChapter(bookId: string, order: number): Promise<Chapter | null> {
    if (!this.db) throw new Error('Database not initialized');

    const [results] = await this.db.executeSql(
      'SELECT * FROM chapters WHERE bookId = ? AND chapter_order = ?',
      [bookId, order]
    );
    if (results.rows.length > 0) {
      return results.rows.item(0);
    }
    return null;
  }

  generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  async fileExists(path: string): Promise<boolean> {
    return RNFS.exists(path);
  }

  async bookExists(filePath: string): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');
    
    const [results] = await this.db.executeSql(
      'SELECT id FROM books WHERE filePath = ?',
      [filePath]
    );
    return results.rows.length > 0;
  }

  async getFileSize(path: string): Promise<number> {
    const stat = await RNFS.stat(path);
    return stat.size;
  }
}

export const storage = new StorageService();