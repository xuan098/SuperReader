import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useReaderStore } from '../../store/readerStore';
import { getTheme } from '../../utils/theme';
import { storage } from '../../storage/DatabaseService';
import { chapterSplitter } from '../../engine/ChapterSplitter';
import { Book, Chapter } from '../../types';

interface ReaderViewProps {
  width: number;
  height: number;
  onMenuToggle: () => void;
  book: Book | null;
}

const contentCache = new Map<string, string>();
const CACHE_SIZE = 10;

export const ReaderView: React.FC<ReaderViewProps> = ({ width, height, onMenuToggle, book }) => {
  const { currentChapter, chapterIndex, chapters, settings, setCurrentChapter, setChapterIndex } = useReaderStore();
  const theme = getTheme(settings.theme);
  const scrollViewRef = useRef<ScrollView>(null);
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const scrollYRef = useRef(0);
  const contentHeightRef = useRef(0);
  const isRestoringRef = useRef(false);
  const isLoadingRef = useRef(false);
  const chapterLoadedRef = useRef<string | null>(null);
  const scrollToBottomRef = useRef(false);

  const getCacheKey = useCallback((chapterId: string) => {
    return `${chapterId}_${settings.fontSize}_${settings.lineHeight}`;
  }, [settings.fontSize, settings.lineHeight]);

  const loadChapterContent = useCallback(async (chapter: Chapter): Promise<string> => {
    if (!book) return '';
    
    const cacheKey = getCacheKey(chapter.id);
    
    if (contentCache.has(cacheKey)) {
      return contentCache.get(cacheKey)!;
    }
    
    try {
      const content = await chapterSplitter.readChapter(
        book.filePath,
        chapter.startOffset,
        chapter.endOffset,
        book.encoding
      );
      
      if (contentCache.size >= CACHE_SIZE) {
        const firstKey = contentCache.keys().next().value;
        if (firstKey) {
          contentCache.delete(firstKey);
        }
      }
      contentCache.set(cacheKey, content);
      
      return content;
    } catch (error) {
      console.error('Load chapter content error:', error);
      return '';
    }
  }, [book, getCacheKey]);

  const preloadChapters = useCallback(async (currentIndex: number) => {
    if (!book || chapters.length === 0) return;
    
    const indices: number[] = [];
    
    for (let i = 1; i <= 3; i++) {
      if (currentIndex + i < chapters.length) {
        indices.push(currentIndex + i);
      }
    }
    
    for (let i = 1; i <= 1; i++) {
      if (currentIndex - i >= 0) {
        indices.push(currentIndex - i);
      }
    }
    
    indices.forEach(index => {
      const chapter = chapters[index];
      const cacheKey = getCacheKey(chapter.id);
      if (!contentCache.has(cacheKey)) {
        loadChapterContent(chapter).catch(() => {});
      }
    });
  }, [book, chapters, getCacheKey, loadChapterContent]);

  useEffect(() => {
    if (book && currentChapter && chapterLoadedRef.current !== currentChapter.id) {
      chapterLoadedRef.current = currentChapter.id;
      
      (async () => {
        setLoading(true);
        isLoadingRef.current = true;
        
        const chapterContent = await loadChapterContent(currentChapter);
        setContent(chapterContent);
        
        if (scrollToBottomRef.current) {
          scrollToBottomRef.current = false;
          setTimeout(() => {
            isRestoringRef.current = true;
            scrollViewRef.current?.scrollToEnd({ animated: false });
            setTimeout(() => {
              isRestoringRef.current = false;
            }, 100);
          }, 150);
        } else if (book.lastReadPosition >= currentChapter.startOffset && book.lastReadPosition < currentChapter.endOffset) {
          const relativeOffset = book.lastReadPosition - currentChapter.startOffset;
          const totalOffset = currentChapter.endOffset - currentChapter.startOffset;
          const ratio = relativeOffset / totalOffset;
          
          setTimeout(() => {
            isRestoringRef.current = true;
            const estimatedY = ratio * contentHeightRef.current;
            scrollViewRef.current?.scrollTo({ y: estimatedY, animated: false });
            setTimeout(() => {
              isRestoringRef.current = false;
            }, 100);
          }, 150);
        } else {
          scrollViewRef.current?.scrollTo({ y: 0, animated: false });
        }
        
        preloadChapters(chapterIndex);
        
        setLoading(false);
        isLoadingRef.current = false;
      })();
    }
  }, [book, currentChapter, chapterIndex, loadChapterContent, preloadChapters]);

  const saveReadingProgress = useCallback(async () => {
    if (!book || !currentChapter || contentHeightRef.current === 0 || isLoadingRef.current) return;
    
    const ratio = scrollYRef.current / contentHeightRef.current;
    const chapterLength = currentChapter.endOffset - currentChapter.startOffset;
    const offset = currentChapter.startOffset + Math.floor(chapterLength * ratio);
    
    await storage.updateReadProgress(book.id, offset);
  }, [book, currentChapter]);

  const handleScroll = useCallback((event: any) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  const handleContentSizeChange = useCallback((contentWidth: number, contentHeight: number) => {
    contentHeightRef.current = contentHeight;
  }, []);

  const handleMomentumScrollEnd = useCallback(async (event: any) => {
    if (isLoadingRef.current) return;
    
    saveReadingProgress();
    
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const { y } = contentOffset;
    const { height: contentHeight } = contentSize;
    const { height: visibleHeight } = layoutMeasurement;

    if (y + visibleHeight >= contentHeight - 50 && chapterIndex < chapters.length - 1) {
      isLoadingRef.current = true;
      const nextChapter = chapters[chapterIndex + 1];
      chapterLoadedRef.current = null;
      setCurrentChapter(nextChapter);
      setChapterIndex(chapterIndex + 1);
      await storage.updateReadProgress(book!.id, nextChapter.startOffset);
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 100);
    }
    
    if (y <= 0 && chapterIndex > 0) {
      isLoadingRef.current = true;
      const prevChapter = chapters[chapterIndex - 1];
      chapterLoadedRef.current = null;
      scrollToBottomRef.current = true;
      setCurrentChapter(prevChapter);
      setChapterIndex(chapterIndex - 1);
      await storage.updateReadProgress(book!.id, prevChapter.endOffset);
      setTimeout(() => {
        isLoadingRef.current = false;
      }, 100);
    }
  }, [chapterIndex, chapters, setCurrentChapter, setChapterIndex, saveReadingProgress, book]);

  const handleTap = useCallback((x: number, y: number) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const thresholdX = width * 0.3;
    const thresholdY = height * 0.3;

    if (Math.abs(x - centerX) < thresholdX && Math.abs(y - centerY) < thresholdY) {
      onMenuToggle();
    }
  }, [width, height, onMenuToggle]);

  const tapGesture = Gesture.Tap()
    .maxDuration(250)
    .maxDistance(10)
    .onEnd((evt) => {
      handleTap(evt.x, evt.y);
    });

  if (!currentChapter) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text style={[styles.loadingText, { color: theme.text }]}>正在加载...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { width, height, backgroundColor: theme.background }]}>
      {currentChapter && (
        <View style={[styles.chapterHeader, { backgroundColor: theme.background }]}>
          <Text style={[styles.chapterInfo, { color: theme.text + '80' }]}>
            第 {chapterIndex + 1} 章
          </Text>
          <Text style={[styles.chapterTitle, { color: theme.text }]} numberOfLines={1}>
            {currentChapter.title}
          </Text>
        </View>
      )}
      
      <GestureDetector gesture={tapGesture}>
        <View style={styles.touchLayer}>
          <ScrollView
            ref={scrollViewRef}
            style={[styles.scrollView]}
            contentContainerStyle={[
              styles.content,
              {
                paddingHorizontal: settings.pagePadding * 1.5,
                paddingTop: settings.pagePadding,
                paddingBottom: settings.pagePadding * 4,
              },
            ]}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={200}
            onScroll={handleScroll}
            onContentSizeChange={handleContentSizeChange}
            onMomentumScrollEnd={handleMomentumScrollEnd}
          >
            <Text
              style={[
                styles.text,
                {
                  color: theme.text,
                  fontSize: settings.fontSize,
                  lineHeight: settings.fontSize * settings.lineHeight,
                  letterSpacing: 0.5,
                },
              ]}
            >
              {content}
            </Text>
            
            {chapterIndex < chapters.length - 1 && (
              <View style={styles.chapterNav}>
                <Text style={[styles.chapterNavText, { color: theme.text + '60' }]}>
                  下滑进入下一章
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </GestureDetector>
      
      <View style={[styles.pageIndicator, { backgroundColor: theme.background }]}>
        <Text style={[styles.pageIndicatorText, { color: theme.text }]}>
          第 {chapterIndex + 1} / {chapters.length} 章
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chapterHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  chapterInfo: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.3,
    marginBottom: 4,
  },
  chapterTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  touchLayer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  text: {
    textAlign: 'justify',
    fontFamily: 'System',
  },
  chapterNav: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  chapterNavText: {
    fontSize: 14,
    letterSpacing: 0.3,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  pageIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    opacity: 0.8,
  },
  pageIndicatorText: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
