# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个 Chrome 浏览器扩展项目，用于从苹果"报告问题"网站（https://reportaproblem.apple.com）自动提取App购买记录，并生成包含应用图标的Excel文件。项目目前处于需求分析阶段，尚未开始实际开发。

## 开发命令

### Chrome 扩展开发调试
```bash
# 在 Chrome 中加载扩展进行开发调试
# 1. 打开 Chrome 浏览器
# 2. 访问 chrome://extensions/
# 3. 启用"开发者模式"
# 4. 点击"加载已解压的扩展程序"
# 5. 选择项目根目录

# 重新加载扩展（代码更改后）
# 在 chrome://extensions/ 页面点击扩展的刷新按钮
```

### 生产构建
```bash
# 创建发布版本（手动流程）
# 1. 移除调试代码和 console.log
# 2. 压缩 JavaScript 和 CSS 文件
# 3. 创建 .zip 文件包含所有必要文件
# 4. 验证 manifest.json 配置正确
```

## 项目架构

### 预期文件结构
```
chrome-extension/
├── manifest.json          # Chrome 扩展配置文件（Manifest V3）
├── popup/
│   ├── popup.html         # 扩展弹窗界面
│   ├── popup.css          # 弹窗样式
│   └── popup.js           # 弹窗逻辑和用户交互
├── content/
│   └── content.js         # 内容脚本（页面数据提取）
├── background/
│   └── background.js      # 后台脚本（长时间任务处理）
├── utils/
│   ├── excel-generator.js # Excel 文件生成工具
│   ├── image-processor.js # 图片下载和处理
│   └── data-extractor.js  # 数据提取和验证
├── assets/
│   ├── icon16.png         # 扩展图标（多尺寸）
│   ├── icon48.png
│   └── icon128.png
└── lib/
    └── xlsx.full.min.js   # SheetJS 库
```

### 模块职责划分

**Content Script (content.js)**
- 解析 Apple 购买记录页面的 DOM 结构
- 控制页面滚动加载以获取完整数据
- 与扩展弹窗进行消息通信
- 提取 App 信息（名称、图标、价格、日期等）

**Popup (popup.js)**
- 处理用户界面交互和配置
- 显示提取进度和状态信息
- 管理导出设置（是否包含图标等）
- 触发数据提取和Excel导出流程

**Background Script (background.js)**
- 管理文件下载任务
- 处理长时间运行的图片下载
- 实现跨标签页数据共享
- 处理扩展生命周期事件

## 关键技术实现

### HTML 数据提取选择器
```javascript
// Apple 购买记录页面的关键选择器
const SELECTORS = {
  container: '.purchases.empty',
  purchaseItem: '.purchase.loaded.collapsed',
  date: '.invoice-date',
  orderId: '.second-element span',
  totalAmount: '.third-element .invoice-amount',
  appIcon: '.pli-artwork img',
  appName: '.pli-title div[aria-label]',
  publisher: '.pli-publisher',
  price: '.pli-price span'
};
```

### 核心数据结构
```javascript
// App 信息数据结构
interface AppInfo {
  date: string;           // 购买日期 "2025年8月8日"
  orderId: string;        // 订单号 "R24W2H5F1SDY5W"
  appName: string;        // App名称
  publisher: string;      // 开发商
  price: string;          // 价格状态 "免费" 或具体价格
  totalAmount: string;    // 总金额 "US$0.00"
  iconUrl: string;        // 图标URL
  iconData?: string;      // 图标Base64数据（可选）
}

// 提取配置结构
interface ExtractionConfig {
  includeIcons: boolean;      // 是否包含图标
  maxScrollAttempts: number;  // 最大滚动尝试次数
  scrollDelay: number;        // 滚动延迟时间(ms)
  imageTimeout: number;       // 图片下载超时时间(ms)
  batchSize: number;          // 批处理大小
}
```

## Chrome 扩展技术要点

### Manifest V3 配置要求
- 使用 Manifest V3 规范
- 必需权限：`activeTab`（访问当前标签页）、`storage`（本地存储）、`downloads`（文件下载）
- 主机权限：访问 Apple 相关域名
- Content Security Policy 限制

### 关键功能实现策略
1. **滚动加载检测**：通过监听页面滚动和 DOM 变化，自动加载所有购买记录
2. **图标下载处理**：批量下载 App 图标，转换为 Base64 格式嵌入 Excel
3. **Excel 生成**：使用 SheetJS 库创建包含图片的 Excel 工作簿
4. **错误处理**：网络失败重试、部分数据恢复、用户友好提示

## 开发阶段和里程碑

### 当前状态
- **阶段**：需求分析完成，准备开始开发
- **优先级**：基础框架搭建 → 数据提取 → 图标处理 → Excel 生成

### 开发里程碑
- **M1**：基础插件框架和页面识别
- **M2**：完整数据提取和滚动加载
- **M3**：图标下载和Excel生成
- **M4**：用户界面优化和错误处理
- **M5**：测试完成和发布就绪

## 重要注意事项

### 网站变化适应性
- Apple 网站可能更改 HTML 结构，选择器需要具备容错性
- 使用多种选择器策略作为备选方案
- 实现数据验证确保提取准确性

### 性能考虑
- 大量购买记录的内存管理
- 图片下载的批处理和超时控制
- Excel 文件大小优化

### 法律和安全考虑
- 仅提取用户自己的购买记录
- 所有数据处理在本地进行，不上传到外部服务器
- 遵守 Apple 服务条款，避免过于频繁的请求