# Super Reader - 高性能TXT小说阅读器

使用TREA开发的基于React Native开发的高性能TXT小说阅读器，采用分层架构设计，支持大文件流式处理、智能章节识别、动态分页等功能。

## 项目架构

### 四层架构设计

1. **存储层 (Storage)** - `src/storage/`

   - SQLite数据库管理书籍和章节索引
   - 文件系统操作（react-native-fs）
   - 阅读进度持久化
2. **引擎层 (Core Engine)** - `src/engine/`

   - 编码检测（支持UTF-8、GBK、GB2312、Big5等）
   - 流式文件读取
   - 智能章节切分（支持正则匹配和自动分割）
3. **适配层 (Pagination & Logic)** - `src/pagination/`

   - 动态分页算法（二分查找法）
   - 页面缓存机制
   - 字节偏移量管理
4. **视图层 (UI/Rendering)** - `src/ui/`

   - 阅读器界面
   - 书架管理
   - 手势处理
   - 主题切换
   - 自定义弹窗组件

## 核心功能

### 1. 智能章节识别

- 支持多种章节格式：
  - `第X章`、`第X节`、`第X回`等中文格式
  - `Chapter X`等英文格式
  - `X.`等数字格式
- 无章节标记时自动按字数分割

### 2. 编码自动检测

- BOM头检测
- UTF-8、GBK、GB2312、Big5等编码识别
- 基于统计的编码评分算法

### 3. 动态分页算法

- 二分查找法确定每页内容
- 根据字体大小、行高、容器尺寸动态计算
- 页面缓存机制提升性能

### 4. 阅读功能

- 左右滑动翻页
- 点击屏幕中央显示/隐藏菜单
- 目录跳转
- 阅读进度保存
- 字号调节（14-24）
- 三种主题（明亮、暗黑、护眼）

### 5. 书架管理

- 扫描手机中的TXT文件
- 手动导入书籍
- 阅读进度显示
- 删除书籍
- 美观的圆角弹窗提示

## 技术栈

- **React Native 0.84.1**
- **TypeScript**
- **Zustand** - 状态管理
- **React Navigation** - 导航
- **react-native-sqlite-storage** - 数据库
- **react-native-fs** - 文件系统
- **react-native-safe-area-context** - 安全区域
- **react-native-gesture-handler** - 手势处理
- **react-native-document-picker** - 文件选择

## 项目结构

```
SuperReader/
├── src/
│   ├── storage/           # 存储层
│   │   └── DatabaseService.ts
│   ├── engine/           # 引擎层
│   │   ├── EncodingDetector.ts
│   │   └── ChapterSplitter.ts
│   ├── pagination/       # 适配层
│   │   └── PaginationEngine.ts
│   ├── store/           # 状态管理
│   │   ├── bookshelfStore.ts
│   │   └── readerStore.ts
│   ├── ui/              # 视图层
│   │   ├── screens/
│   │   │   ├── BookshelfScreen.tsx
│   │   │   └── ReaderScreen.tsx
│   │   └── components/
│   │       ├── ReaderView.tsx
│   │       ├── ReaderMenu.tsx
│   │       ├── TableOfContents.tsx
│   │       └── CustomAlert.tsx
│   ├── navigation/       # 导航
│   │   └── AppNavigator.tsx
│   ├── types/           # 类型定义
│   │   └── index.ts
│   └── utils/           # 工具函数
│       └── theme.ts
├── android/             # Android原生代码
├── ios/                 # iOS原生代码
└── App.tsx             # 应用入口
```

## 性能优化

### 1. 内存优化

- 流式读取，避免一次性加载大文件
- 三页缓冲区机制（当前页、上一页、下一页）
- 页面缓存（最多50页）

### 2. 计算优化

- 二分查找法确定分页边界
- 章节索引持久化到SQLite
- 避免重复计算

### 3. 渲染优化

- 使用React.memo优化组件
- 避免不必要的重渲染
- 懒加载章节内容

## 使用说明

### 1. 导入书籍

- 点击"扫描"按钮自动扫描手机中的TXT文件
- 或点击"导入"按钮手动选择TXT文件

### 2. 阅读操作

- 左右滑动翻页
- 点击屏幕中央显示/隐藏菜单
- 在菜单中调节字号、切换主题、查看目录

### 3. 进度保存

- 阅读进度自动保存
- 下次打开自动跳转到上次阅读位置

## 权限说明

Android需要以下权限：

- `READ_EXTERNAL_STORAGE` - 读取外部存储
- `WRITE_EXTERNAL_STORAGE` - 写入外部存储
- `READ_MEDIA_*` - 读取媒体文件（Android 13+）

## 数据库表结构

### books表

```sql
CREATE TABLE books (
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
```

### chapters表

```sql
CREATE TABLE chapters (
  id TEXT PRIMARY KEY,
  bookId TEXT NOT NULL,
  title TEXT NOT NULL,
  startOffset INTEGER NOT NULL,
  endOffset INTEGER NOT NULL,
  chapter_order INTEGER NOT NULL,
  FOREIGN KEY (bookId) REFERENCES books(id) ON DELETE CASCADE
)
```

## 运行项目

### Android

```bash
npm install
npx react-native run-android
```

### iOS

```bash
npm install
cd ios
pod install
cd ..
npx react-native run-ios
```

## 注意事项

1. **大文件处理**：建议单文件不超过100MB，超大文件可能导致内存问题
2. **编码支持**：主要支持中文编码，其他编码可能需要额外处理
3. **章节识别**：章节格式不规范的书籍可能识别不准确
4. **权限问题**：Android 6+需要动态申请存储权限

## 未来优化方向

1. 集成epub格式支持
2. 添加书签功能
3. 支持搜索功能
4. 添加阅读统计
5. 支持自定义字体
6. 添加翻页动画效果
7. 云端同步阅读进度

## 版本历史

### v1.0.0

- 初始版本发布
- 支持TXT文件导入和阅读
- 智能章节识别
- 三种阅读主题
- 阅读进度保存
- 美观的UI设计

## License

MIT
