# Chrome 扩展开发指南

## 项目概述

这是一个 Chrome 浏览器扩展，用于从苹果"报告问题"网站自动提取App购买记录并生成包含应用图标的Excel文件。

## 开发状态

✅ **已完成功能**：
- Chrome 扩展基础架构 (Manifest V3)
- 用户界面 (Popup)
- 页面数据提取 (Content Script)  
- 滚动加载检测
- 应用图标下载和处理
- Excel 文件生成和导出

## 文件结构

```
chrome-extension/
├── manifest.json              # Chrome 扩展配置
├── popup/
│   ├── popup.html            # 扩展弹窗界面
│   ├── popup.css             # 弹窗样式
│   └── popup.js              # 弹窗交互逻辑
├── content/
│   └── content.js            # 内容脚本（页面数据提取）
├── background/
│   └── background.js         # 后台脚本（文件下载管理）
├── utils/
│   ├── data-extractor.js     # 数据提取工具
│   └── excel-generator.js    # Excel生成工具
├── lib/
│   └── xlsx.full.min.js      # SheetJS库
├── readme.md                 # 项目需求文档
├── CLAUDE.md                 # Claude Code 开发指南
└── DEV_GUIDE.md              # 开发和使用指南
```

## 如何加载和测试扩展

### 1. 在 Chrome 中加载扩展

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 在右上角启用"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择项目根目录（包含 manifest.json 的文件夹）
6. 扩展将出现在扩展列表中

### 2. 使用扩展

1. 访问 Apple 报告问题网站：https://reportaproblem.apple.com
2. 登录您的 Apple ID 并进入购买记录页面
3. 点击浏览器工具栏中的扩展图标
4. 在弹出窗口中：
   - 确认页面已被正确识别
   - 选择导出设置（是否包含图标等）
   - 点击"开始提取数据"
   - 等待数据提取完成
   - 点击"导出Excel"下载文件

### 3. 重新加载扩展（开发时）

当修改代码后：
1. 返回 `chrome://extensions/`
2. 找到扩展卡片
3. 点击刷新按钮
4. 重新测试功能

## 核心功能说明

### 数据提取逻辑

**选择器策略** (`utils/data-extractor.js`):
```javascript
const SELECTORS = {
  container: '.purchases.empty',
  purchaseItem: '.purchase.loaded.collapsed, .purchase.loaded',
  date: '.invoice-date',
  orderId: '.second-element span',
  totalAmount: '.third-element .invoice-amount',
  appIcon: '.pli-artwork img',
  appName: '.pli-title div[aria-label]',
  publisher: '.pli-publisher',
  price: '.pli-price span'
};
```

**滚动加载检测**：
- 自动检测页面是否支持滚动加载更多记录
- 模拟用户滚动行为触发数据加载
- 智能判断何时加载完成

### 图标处理

- 批量下载应用图标
- 转换为 60x60 像素的 PNG 格式
- 转换为 Base64 格式用于 Excel 嵌入
- 错误处理和超时控制

### Excel 生成

使用 SheetJS 库生成包含以下列的 Excel 文件：
- 购买日期
- 订单号  
- 应用名称
- 开发商
- 价格
- 图标（可选）
- 总金额

## 开发调试

### Console 调试

打开 Chrome 开发者工具可以查看：
- **Content Script**: 在页面 Console 中查看数据提取日志
- **Popup Script**: 右键点击扩展图标 → 检查弹出式窗口
- **Background Script**: 在 `chrome://extensions/` 中点击"检查视图 服务工作进程"

### 常见问题

1. **页面未识别**：
   - 检查是否在正确的 Apple 网站页面
   - 确认页面已完全加载
   - 查看 Console 是否有选择器错误

2. **数据提取失败**：
   - Apple 可能更改了页面结构，需要更新选择器
   - 检查网络连接和页面加载状态

3. **图标下载失败**：
   - 某些图标可能有跨域限制
   - 调整超时设置或重试机制

4. **Excel 导出问题**：
   - 确认 SheetJS 库正确加载
   - 检查数据格式是否符合预期

## 性能优化建议

1. **大量数据处理**：
   - 使用批处理下载图标
   - 适当的延迟避免请求过于频繁
   - 内存管理优化

2. **用户体验**：
   - 实时进度显示
   - 错误恢复机制
   - 友好的状态提示

## 安全和合规

- 仅提取用户自己的购买记录
- 所有数据处理在本地进行
- 不收集或上传任何用户数据
- 遵守 Apple 服务条款

## 后续开发方向

1. **功能增强**：
   - 数据过滤和筛选
   - 多种导出格式支持
   - 历史记录管理

2. **性能优化**：
   - 更智能的滚动加载检测
   - 图标缓存机制
   - 大数据量优化

3. **用户体验**：
   - 更丰富的配置选项
   - 主题和界面定制
   - 多语言支持

## 发布准备

在发布到 Chrome Web Store 之前：

1. **代码清理**：
   - 移除所有 console.log 调试语句
   - 优化和压缩代码
   - 更新版本号

2. **测试验证**：
   - 在不同 Chrome 版本测试
   - 验证所有功能正常工作
   - 性能和稳定性测试

3. **文档准备**：
   - 用户使用说明
   - 隐私政策
   - 应用截图和描述

4. **打包发布**：
   - 创建 .zip 发布包
   - 提交到 Chrome Web Store
   - 等待审核和发布