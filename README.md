# 📸 Web Screenshot - 网页截图浏览器插件

一键截取网页可见区域或完整页面，支持 PNG/JPEG 下载。

A Chrome extension for capturing webpage screenshots — visible area, full page, or custom selection.

## ✨ 功能 Features

| 功能 | 说明 |
|------|------|
| 🖼️ 可见区域截图 | 截取当前视口内容，最快最常用 |
| 📜 完整页面截图 | 自动滚动并拼接成长图，适用于长网页 |
| ✂️ 选区截图 | 鼠标拖拽选择区域，精确截取 |
| 🎨 格式选择 | 支持 PNG（无损）和 JPEG（压缩） |

## 📥 安装 Installation

### Chrome / Edge / Brave

1. 下载本仓库代码
   ```bash
   git clone https://github.com/YOUR_USERNAME/browser-screenshot-extension.git
   ```
2. 打开浏览器扩展管理页面：
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`
3. 开启右上角「**开发者模式**」
4. 点击「**加载已解压的扩展程序**」
5. 选择本项目的 `browser-screenshot-extension` 文件夹
6. 完成！点击浏览器工具栏的截图图标即可使用

### 或从 Chrome Web Store 安装（待上架）

> 搜索 "Web Screenshot 网页截图"

## 🛠️ 技术栈 Tech Stack

- **Manifest V3** — Chrome 扩展最新标准
- **Vanilla JavaScript** — 零依赖，纯原生 JS
- **Service Worker** — 后台完整页面拼接
- **Canvas API** — 选区截图渲染
- **Chrome Downloads API** — 自动保存到本地

## 📁 项目结构

```
browser-screenshot-extension/
├── manifest.json          # 扩展配置 (MV3)
├── background.js          # Service Worker：全页截图拼接、下载管理
├── content.js             # 注入脚本：选区模式 UI
├── popup.html             # 弹出窗口界面
├── popup.css              # 弹出窗口样式
├── popup.js               # 弹出窗口交互逻辑
├── icons/
│   ├── icon16.png         # 16×16 图标
│   ├── icon48.png         # 48×48 图标
│   └── icon128.png        # 128×128 图标
├── README.md              # 说明文档
├── LICENSE                # MIT 许可证
└── .gitignore
```

## 🖥️ 兼容性

| 浏览器 | 支持 |
|--------|------|
| Google Chrome | ✅ 88+ |
| Microsoft Edge | ✅ 88+ |
| Brave | ✅ |
| Opera | ✅ |
| Arc | ✅ |
| Firefox | ❌ (需适配 Manifest V2) |
| Safari | ❌ |

- **Windows** ✅
- **macOS** ✅
- **Linux** ✅

## 🔧 开发 Development

```bash
# 克隆仓库
git clone https://github.com/YOUR_USERNAME/browser-screenshot-extension.git
cd browser-screenshot-extension

# 在 Chrome 中加载
# 1. 打开 chrome://extensions/
# 2. 开启开发者模式
# 3. 加载已解压的扩展程序 → 选择本目录
```

修改代码后，在扩展管理页面点击刷新图标即可生效。

## 📝 License

MIT © 2026
