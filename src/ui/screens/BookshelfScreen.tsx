import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, ActivityIndicator, StatusBar, PermissionsAndroid, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBookshelfStore } from '../../store/bookshelfStore';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { storage } from '../../storage/DatabaseService';
import { encodingDetector } from '../../engine/EncodingDetector';
import { chapterSplitter } from '../../engine/ChapterSplitter';
import { Book, Chapter } from '../../types';
import RNFS from 'react-native-fs';
import { pick, types } from '@react-native-documents/picker';
import { CustomAlert } from '../components/CustomAlert';
import { RootStackParamList } from '../../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Bookshelf'>;

export const BookshelfScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { books, loading, setBooks, setLoading, setError } = useBookshelfStore();
  const [importing, setImporting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message?: string;
    buttons: Array<{ text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void }>;
  }>({
    visible: false,
    title: '',
    message: '',
    buttons: [],
  });

  const showAlert = (
    title: string,
    message?: string,
    buttons?: Array<{ text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void }>
  ) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      buttons: buttons || [{ text: '确定', style: 'default' }],
    });
  };

  const hideAlert = () => {
    setAlertConfig(prev => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    loadBooks();
    requestStoragePermission();
  }, []);

  const requestStoragePermission = async () => {
    if (Platform.OS !== 'android') {
      setHasPermission(true);
      return;
    }

    try {
      const apiLevel = Platform.Version as number;
      if (apiLevel >= 30) {
        setHasPermission(true);
        console.log('Android 11+, using scoped storage, no permission needed');
        return;
      }

      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      ]);
      
      if (granted['android.permission.READ_EXTERNAL_STORAGE'] === PermissionsAndroid.RESULTS.GRANTED) {
        setHasPermission(true);
        console.log('Storage permission granted');
      } else {
        setHasPermission(false);
        console.log('Storage permission denied');
        showAlert(
          '权限被拒绝',
          '需要存储权限才能扫描小说文件，是否重新申请？',
          [
            { text: '取消', style: 'cancel' },
            { text: '重新申请', onPress: requestStoragePermission }
          ]
        );
      }
    } catch (err) {
      console.error('Permission request error:', err);
    }
  };

  const loadBooks = async () => {
    try {
      setLoading(true);
      const bookList = await storage.getBooks();
      setBooks(bookList);
    } catch (error) {
      console.error('Load books error:', error);
      setError('加载书籍失败');
    } finally {
      setLoading(false);
    }
  };

  const scanDirectory = async (dirPath: string, depth: number = 0): Promise<string[]> => {
    const maxDepth = 3;
    const foundFiles: string[] = [];
    
    if (depth > maxDepth) return foundFiles;
    
    try {
      const exists = await RNFS.exists(dirPath);
      if (!exists) return foundFiles;
      
      const items = await RNFS.readDir(dirPath);
      
      for (const item of items) {
        try {
          if (item.isFile() && item.name.toLowerCase().endsWith('.txt')) {
            foundFiles.push(item.path);
          } else if (item.isDirectory() && !item.name.startsWith('.')) {
            const subFiles = await scanDirectory(item.path, depth + 1);
            foundFiles.push(...subFiles);
          }
        } catch (e) {
          // 跳过无法访问的文件/目录
        }
      }
    } catch (e) {
      // 跳过无法访问的目录
    }
    
    return foundFiles;
  };

  const scanAndImportBooks = async () => {
    if (scanning) return;
    
    if (!hasPermission) {
      showAlert(
        '权限不足',
        '需要存储权限才能扫描小说文件，是否现在申请？',
        [
          { text: '取消', style: 'cancel' },
          { text: '申请权限', onPress: requestStoragePermission }
        ]
      );
      return;
    }
    
    try {
      setScanning(true);
      
      const pathsToScan = [
        RNFS.DocumentDirectoryPath,
        RNFS.DownloadDirectoryPath,
        RNFS.ExternalStorageDirectoryPath,
      ].filter(Boolean);
      
      console.log('Paths to scan:', pathsToScan);
      
      let importedCount = 0;
      let scannedFiles: string[] = [];

      for (const basePath of pathsToScan) {
        try {
          console.log('Scanning path:', basePath);
          const txtFiles = await scanDirectory(basePath);
          console.log(`Found ${txtFiles.length} txt files in ${basePath}`);
          
          for (const filePath of txtFiles) {
            scannedFiles.push(filePath);
            const bookInDb = await storage.bookExists(filePath);
            if (!bookInDb) {
              console.log('Importing new file:', filePath);
              try {
                await importBook(filePath);
                importedCount++;
              } catch (importErr) {
                console.error('Failed to import:', filePath, importErr);
              }
            } else {
              console.log('Book already in database:', filePath);
            }
          }
        } catch (error) {
          console.error(`Scan ${basePath} error:`, error);
        }
      }

      console.log(`Total scanned files: ${scannedFiles.length}, imported: ${importedCount}`);

      if (importedCount > 0) {
        await loadBooks();
        showAlert('导入成功', `成功导入 ${importedCount} 本小说`);
      } else if (scannedFiles.length > 0) {
        showAlert('提示', `扫描到 ${scannedFiles.length} 个小说文件，但都已存在于书架中`);
      } else {
        showAlert(
          '未发现小说文件',
          `扫描路径：\n${pathsToScan.join('\n')}\n\n提示：\n1. 确保小说文件格式为 .txt\n2. 使用"导入"按钮手动选择文件`,
          [{ text: '知道了' }]
        );
      }
    } catch (error) {
      console.error('Import books error:', error);
      showAlert('导入失败', '扫描书籍时发生错误');
    } finally {
      setScanning(false);
    }
  };

  const pickAndImportBook = useCallback(async () => {
    if (importing) {
      console.log('Already importing, skipping...');
      return;
    }

    try {
      console.log('Opening file picker...');
      const result = await pick({
        type: [types.allFiles],
        allowMultiSelection: true,
      });

      console.log('Picker result:', result);

      const txtFiles = result.filter((file: any) => 
        file.name && file.name.toLowerCase().endsWith('.txt')
      );

      if (txtFiles.length === 0) {
        showAlert('提示', '请选择TXT格式的文件');
        return;
      }

      setImporting(true);
      let importedCount = 0;

      for (const file of txtFiles) {
        try {
          if (file.uri && file.name) {
            const destPath = `${RNFS.DocumentDirectoryPath}/${file.name}`;
            
            console.log('Copying file from:', file.uri, 'to:', destPath);
            
            const destExists = await RNFS.exists(destPath);
            if (destExists) {
              await RNFS.unlink(destPath);
            }
            
            await RNFS.copyFile(file.uri, destPath);
            
            console.log('File copied successfully to:', destPath);
            
            const fileExists = await RNFS.exists(destPath);
            console.log('File exists after copy:', fileExists);
            
            if (fileExists) {
              console.log('Calling importBook for:', destPath, file.name);
              try {
                await importBook(destPath, file.name);
                console.log('importBook completed successfully');
                importedCount++;
              } catch (importError) {
                console.error('importBook failed:', importError);
              }
            } else {
              console.error('File does not exist after copy');
            }
          }
        } catch (error) {
          console.error('Import file error:', error);
        }
      }

      if (importedCount > 0) {
        await loadBooks();
        showAlert('导入成功', `成功导入 ${importedCount} 本小说`);
      } else {
        showAlert('提示', '导入失败，请重试');
      }
    } catch (error: any) {
      const isCanceled = error.code === 'DOCUMENT_PICKER_CANCELED' || 
                         error.message?.includes('canceled') ||
                         error.message?.includes('cancelled');
      if (isCanceled) {
        console.log('User canceled file picker');
      } else {
        console.error('Pick file error:', error);
        showAlert('导入失败', '选择文件时发生错误');
      }
    } finally {
      setImporting(false);
      console.log('Import finished, importing state reset to false');
    }
  }, [importing, scanning, hasPermission]);

  const importBook = async (filePath: string, fileName?: string) => {
    try {
      console.log('Starting import for:', filePath, fileName);
      const name = fileName || filePath.split('/').pop() || '未知书名.txt';
      const title = name.replace('.txt', '');
      console.log('Book title:', title);
      
      const fileSize = await storage.getFileSize(filePath);
      console.log('File size:', fileSize);
      
      const encoding = await encodingDetector.detectEncoding(filePath);
      console.log('Detected encoding:', encoding);

      const book: Book = {
        id: storage.generateId(),
        title,
        filePath,
        fileSize,
        encoding,
        totalBytes: fileSize,
        lastReadPosition: 0,
        lastReadTime: 0,
        createdAt: Date.now(),
      };

      console.log('Adding book to database...');
      await storage.addBook(book);
      console.log('Book added successfully');

      console.log('Splitting chapters...');
      const chapterMatches = await chapterSplitter.splitChapters(filePath, encoding);
      console.log('Found chapters:', chapterMatches.length);
      
      const chapters: Chapter[] = chapterMatches.map((match, index) => ({
        id: storage.generateId(),
        bookId: book.id,
        title: match.title,
        startOffset: match.offset,
        endOffset: index < chapterMatches.length - 1 ? chapterMatches[index + 1].offset : book.totalBytes,
        order: match.order,
      }));

      console.log('Adding chapters to database...');
      await storage.addChapters(chapters);
      console.log('Chapters added successfully');
    } catch (error) {
      console.error('Import book error:', error);
      throw error;
    }
  };

  const handleBookPress = (book: Book) => {
    navigation.navigate('Reader', { bookId: book.id });
  };

  const handleBookLongPress = (book: Book) => {
    showAlert(
      '删除书籍',
      `确定要删除《${book.title}》吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: async () => {
            try {
              await storage.deleteBook(book.id);
              await loadBooks();
            } catch (error) {
              console.error('Delete book error:', error);
              showAlert('删除失败', '删除书籍时发生错误');
            }
          },
        },
      ]
    );
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('zh-CN');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderBookItem = ({ item }: { item: Book }) => (
    <TouchableOpacity
      style={styles.bookItem}
      onPress={() => handleBookPress(item)}
      onLongPress={() => handleBookLongPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.bookCover}>
        <Text style={styles.bookCoverText}>{item.title.charAt(0)}</Text>
      </View>
      <View style={styles.bookInfo}>
        <Text style={styles.bookTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.bookMeta}>
          {formatFileSize(item.fileSize)} · {formatDate(item.lastReadTime || item.createdAt)}
        </Text>
        {item.lastReadPosition > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.floor((item.lastReadPosition / item.totalBytes) * 100)}%` }]} />
            </View>
            <Text style={styles.readProgress}>{Math.floor((item.lastReadPosition / item.totalBytes) * 100)}%</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <View style={styles.titleDecorLeft} />
          <Text style={styles.headerTitle}>我的书架</Text>
        </View>
        <View style={styles.buttonGroup}>
          <TouchableOpacity
            style={[styles.importButton, importing && styles.buttonDisabled]}
            onPress={pickAndImportBook}
            disabled={importing || scanning}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>{importing ? '导入中' : '导入'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scanButton, scanning && styles.buttonDisabled]}
            onPress={scanAndImportBooks}
            disabled={importing || scanning}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>{scanning ? '扫描中' : '扫描'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {books.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyIconText}>📚</Text>
          </View>
          <Text style={styles.emptyText}>书架空空如也</Text>
          <Text style={styles.emptySubtext}>点击"导入"选择小说文件{'\n'}或点击"扫描"自动搜索</Text>
          <View style={styles.emptyButtons}>
            <TouchableOpacity
              style={[styles.emptyButton, importing && styles.buttonDisabled]}
              onPress={pickAndImportBook}
              disabled={importing || scanning}
              activeOpacity={0.7}
            >
              <Text style={styles.emptyButtonText}>{importing ? '导入中...' : '选择文件导入'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.emptyButton, styles.emptyButtonSecondary, scanning && styles.buttonDisabled]}
              onPress={scanAndImportBooks}
              disabled={importing || scanning}
              activeOpacity={0.7}
            >
              <Text style={[styles.emptyButtonText, styles.emptyButtonTextSecondary]}>{scanning ? '扫描中...' : '自动扫描'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <FlatList
          data={books}
          renderItem={renderBookItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
      <CustomAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        buttons={alertConfig.buttons}
        onClose={hideAlert}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleDecorLeft: {
    width: 4,
    height: 24,
    backgroundColor: '#3B82F6',
    borderRadius: 2,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: 1,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  importButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#94A3B8',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  bookItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    minHeight: 112,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  bookCover: {
    width: 64,
    height: 80,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  bookCoverText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '700',
  },
  bookInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  bookTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 6,
    lineHeight: 24,
    letterSpacing: 0.2,
  },
  bookMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginRight: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 2,
  },
  readProgress: {
    fontSize: 13,
    color: '#3B82F6',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIcon: {
    width: 120,
    height: 120,
    backgroundColor: '#F3F4F6',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyIconText: {
    fontSize: 48,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  emptySubtext: {
    fontSize: 15,
    color: '#9CA3AF',
    textAlign: 'center',
    letterSpacing: 0.2,
    lineHeight: 22,
    marginBottom: 32,
  },
  emptyButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  emptyButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyButtonSecondary: {
    backgroundColor: '#F3F4F6',
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  emptyButtonTextSecondary: {
    color: '#374151',
  },
});
