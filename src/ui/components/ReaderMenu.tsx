import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text, SafeAreaView, StatusBar, ScrollView } from 'react-native';
import { useReaderStore } from '../../store/readerStore';
import { getTheme } from '../../utils/theme';

interface ReaderMenuProps {
  onBack: () => void;
  onShowTableOfContents: () => void;
}

export const ReaderMenu: React.FC<ReaderMenuProps> = ({ onBack, onShowTableOfContents }) => {
  const { settings, setTheme, setFontSize, setLineHeight, toggleMenu } = useReaderStore();
  const theme = getTheme(settings.theme);

  const themes = [
    { key: 'light', label: '明亮', icon: '☀️' },
    { key: 'dark', label: '暗黑', icon: '🌙' },
    { key: 'sepia', label: '护眼', icon: '📖' },
  ];

  const fontSizes = [14, 16, 18, 20, 22, 24];
  const lineHeights = [1.5, 1.6, 1.8, 2.0, 2.2];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={settings.theme === 'dark' ? 'light-content' : 'dark-content'} />
      
      <View style={[styles.header, { borderBottomColor: theme.text + '10' }]}>
        <TouchableOpacity onPress={onBack} style={styles.headerButton} activeOpacity={0.7}>
          <Text style={[styles.headerButtonText, { color: theme.text }]}>← 返回</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>阅读设置</Text>
        <TouchableOpacity onPress={toggleMenu} style={styles.headerButton} activeOpacity={0.7}>
          <Text style={[styles.headerButtonText, { color: theme.text }]}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.menuItem, { borderColor: theme.text + '20' }]}
            onPress={onShowTableOfContents}
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>📋</Text>
            <Text style={[styles.menuItemText, { color: theme.text }]}>目录导航</Text>
            <Text style={styles.menuArrow}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>字体大小</Text>
          <View style={styles.sizeGrid}>
            {fontSizes.map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.sizeButton,
                  {
                    backgroundColor: settings.fontSize === size ? theme.accent : theme.background,
                    borderColor: theme.text + '30',
                    borderWidth: 1,
                  },
                ]}
                onPress={() => setFontSize(size)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.sizeButtonText,
                    { color: settings.fontSize === size ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {size}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>行间距</Text>
          <View style={styles.sizeGrid}>
            {lineHeights.map((height) => (
              <TouchableOpacity
                key={height}
                style={[
                  styles.sizeButton,
                  {
                    backgroundColor: settings.lineHeight === height ? theme.accent : theme.background,
                    borderColor: theme.text + '30',
                    borderWidth: 1,
                  },
                ]}
                onPress={() => setLineHeight(height)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.sizeButtonText,
                    { color: settings.lineHeight === height ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {height}x
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>主题选择</Text>
          <View style={styles.themeGrid}>
            {themes.map((item) => (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.themeButton,
                  { 
                    backgroundColor: getTheme(item.key as any).background,
                    borderColor: settings.theme === item.key ? theme.accent : theme.text + '20',
                    borderWidth: 2,
                  },
                ]}
                onPress={() => setTheme(item.key as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.themeIcon}>{item.icon}</Text>
                <Text style={[styles.themeLabel, { color: getTheme(item.key as any).text }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={[styles.infoCard, { backgroundColor: theme.text + '05' }]}>
            <Text style={[styles.infoTitle, { color: theme.text }]}>阅读提示</Text>
            <Text style={[styles.infoText, { color: theme.text + '80' }]}>
              • 上下滑动阅读{'\n'}
              • 点击屏幕中央显示菜单{'\n'}
              • 长按书籍可删除
            </Text>
          </View>
        </View>
      </ScrollView>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerButton: {
    minWidth: 60,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerButtonText: {
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  themeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  themeButton: {
    flex: 1,
    marginHorizontal: 6,
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: 'center',
    minHeight: 80,
    justifyContent: 'center',
  },
  themeIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  themeLabel: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  sizeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  sizeButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    marginHorizontal: 4,
  },
  sizeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 56,
  },
  menuIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  menuItemText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  menuArrow: {
    fontSize: 24,
    color: '#9CA3AF',
    marginLeft: 8,
  },
  infoCard: {
    padding: 20,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 12,
    letterSpacing: 0.2,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 24,
    letterSpacing: 0.2,
  },
});
