import React from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useReaderStore } from '../../store/readerStore';
import { getTheme } from '../../utils/theme';

interface TableOfContentsProps {
  onChapterSelect: (index: number) => void;
  onClose: () => void;
}

export const TableOfContents: React.FC<TableOfContentsProps> = ({ onChapterSelect, onClose }) => {
  const { chapters, chapterIndex, settings } = useReaderStore();
  const theme = getTheme(settings.theme);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Text style={[styles.button, { color: theme.text }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>目录</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={chapters}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <TouchableOpacity
            style={[styles.chapterItem, index === chapterIndex && { backgroundColor: theme.accent }]}
            onPress={() => {
              onChapterSelect(index);
              onClose();
            }}
          >
            <Text
              style={[
                styles.chapterTitle,
                { color: index === chapterIndex ? '#FFFFFF' : theme.text },
              ]}
            >
              {item.title}
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  button: {
    fontSize: 20,
  },
  listContent: {
    paddingVertical: 8,
  },
  chapterItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  chapterTitle: {
    fontSize: 16,
  },
});