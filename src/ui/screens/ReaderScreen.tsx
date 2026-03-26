import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions, ActivityIndicator, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useReaderStore } from '../../store/readerStore';
import { ReaderView } from '../components/ReaderView';
import { ReaderMenu } from '../components/ReaderMenu';
import { TableOfContents } from '../components/TableOfContents';
import { storage } from '../../storage/DatabaseService';
import { Book, Chapter } from '../../types';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/AppNavigator';

type ReaderScreenRouteProp = RouteProp<RootStackParamList, 'Reader'>;

export const ReaderScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ReaderScreenRouteProp>();
  const { width, height } = Dimensions.get('window');
  const { bookId } = route.params;

  const {
    currentChapter,
    chapters,
    chapterIndex,
    settings,
    showMenu,
    showTableOfContents,
    setCurrentChapter,
    setChapters,
    setChapterIndex,
    toggleMenu,
    toggleTableOfContents,
    reset,
  } = useReaderStore();

  const [loading, setLoading] = useState(false);
  const [book, setBook] = useState<Book | null>(null);

  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  useEffect(() => {
    if (bookId) {
      loadBook(bookId);
    }
  }, [bookId]);

  const loadBook = async (bookId: string) => {
    try {
      setLoading(true);
      const bookData = await storage.getBook(bookId);
      if (bookData) {
        setBook(bookData);
        const chapterList = await storage.getChapters(bookId);
        setChapters(chapterList);

        const targetChapter = await findChapterByOffset(bookData, chapterList, bookData.lastReadPosition);
        setCurrentChapter(targetChapter);
        setChapterIndex(chapterList.indexOf(targetChapter));
      }
    } catch (error) {
      console.error('Load book error:', error);
    } finally {
      setLoading(false);
    }
  };

  const findChapterByOffset = async (book: Book, chapterList: Chapter[], offset: number): Promise<Chapter> => {
    for (let i = 0; i < chapterList.length; i++) {
      if (offset >= chapterList[i].startOffset && offset < chapterList[i].endOffset) {
        return chapterList[i];
      }
    }
    return chapterList[0];
  };

  const handleChapterSelect = async (index: number) => {
    if (!book || index < 0 || index >= chapters.length) return;

    const chapter = chapters[index];
    setCurrentChapter(chapter);
    setChapterIndex(index);
    await storage.updateReadProgress(book.id, chapter.startOffset);
  };

  const handleBack = () => {
    navigation.goBack();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (showTableOfContents) {
    return <TableOfContents onChapterSelect={handleChapterSelect} onClose={toggleTableOfContents} />;
  }

  if (showMenu) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <ReaderView
          width={width}
          height={height}
          onMenuToggle={toggleMenu}
          book={book}
        />
        <ReaderMenu onBack={handleBack} onShowTableOfContents={toggleTableOfContents} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <ReaderView
        width={width}
        height={height}
        onMenuToggle={toggleMenu}
        book={book}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});