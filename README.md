# 青柚工具 · Qingyou Tools

> 图片、文档、视频，25 个高频工具收进一个网页。**所有文件均在浏览器本地处理，不上传服务器**。
>
> **在线体验：[https://v5pc.com/toolbox/](https://v5pc.com/toolbox/)** · 开源仓库：[github.com/fxxqq/toolbox](https://github.com/fxxqq/toolbox)

## 特色

- **按使用频率排序**：25 个工具按真实使用频率从高到低编号，热门工具一屏直达。
- **本地优先**：图片、PDF、OCR、文档、视频转码全部在浏览器内完成，断网也能用（首次需下载对应引擎/模型）。
- **批量队列**：多文件逐项显示排队 / 处理中 / 完成 / 失败状态，支持文件上下排序、单张下载与 ZIP 打包。
- **快捷键**：`/` 聚焦搜索、`?` 查看快捷键面板、`Ctrl/⌘ + Enter` 立即开始处理、`Esc` 关闭弹层/清空搜索。
- **最近使用**：用过的工具自动记录在首页，下次一步直达。
- **使用技巧**：每个工具页附带使用步骤、技巧卡片与重写后的 FAQ。
- **双主题**：青绿 + 暖橙浅色主题，以及完整深色主题；整组色阶走 CSS 变量，无残影。

## 功能清单（25 个，按使用频率排序）

| # | 工具 | # | 工具 |
|---|---|---|---|
| 01 | 图片压缩（支持目标体积） | 14 | 视频格式转换 |
| 02 | 图片格式转换（透明自动填白） | 15 | 音频提取 |
| 03 | PDF 转 Word | 16 | 图像增强 |
| 04 | 图片转 PDF | 17 | 图像超分 |
| 05 | 在线抠图（四角自动取样） | 18 | 视频变速 |
| 06 | 视频转 GIF | 19 | 字幕烧录 |
| 07 | 视频压缩（体积对比） | 20 | 图片美颜 |
| 08 | 图片转 Word | 21 | 图像去水印（触屏可用） |
| 09 | 图片转 Excel | 22 | 视频合并 |
| 10 | 文档智能解析 | 23 | 缩略图提取 |
| 11 | PDF 转图片 | 24 | 在线拼图 |
| 12 | PDF 合并与拆分（含每页拆分） | 25 | PDF 转 Excel |
| 13 | 视频截取 | | |

## 技术实现

| 能力 | 方案 |
|---|---|
| 构建 | Vite 6 多页面（MPA），每个工具独立 HTML，利于 SEO |
| 图片 | Canvas 2D 原生处理 + 二分画质目标体积压缩 + 保边滤波磨皮 + 邻域扩散修复 |
| PDF | PDF.js（渲染与文本提取）+ pdf-lib（合成、拆分、每页导出） |
| OCR | Tesseract.js（中文 + 英文，按需加载语言模型） |
| Office | docx（Word 导出）+ xlsx（Excel 导出） |
| 视频 | ffmpeg.wasm 单线程核心，首次从 CDN 加载约 30MB 并缓存 |
| 打包下载 | JSZip 按需加载，多结果一键 ZIP |
| 统计 | Umami（`https://v5pc.com/tongji/script.js`）+ GA4 统一埋点 |
| UI | 原生 JS + CSS 变量设计系统，浅/深双主题，响应式 |

## 本地运行

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 生成 dist/，同时重建 25 个工具页、sitemap 与首页
npm run preview    # 预览构建结果
```

> 请通过 HTTP 访问，不要直接双击 HTML（`file://` 下 Worker / WASM 无法加载）。

## 配置

1. **Umami**：`src/data/tools.js` 中 `SITE.umamiId` / `SITE.umamiHost`，当前已接 `1eab1ab6-042f-45ee-8017-d50d1e5ed025`。
2. **GA4**：把 `SITE.gaId` 替换为你的 Measurement ID（`G-XXXXXXXXXX`）。
3. **域名**：`SITE.url` 当前为 `https://v5pc.com/toolbox/`；构建时自动写入 canonical、OG、JSON-LD、sitemap 与 robots 的 Sitemap 地址。
4. 改完执行 `npm run build`。

埋点事件：`tool_view` / `file_pick` / `tool_success` / `tool_error` / `tool_download` / `tool_click` / `category_click` / `tool_filter` / `theme_toggle` / `shortcut_modal`。

## SEO

- 每个工具独立 URL、title、description、keywords、canonical、OG/Twitter 卡片。
- 每个工具页自动生成 `SoftwareApplication` + `HowTo` + `FAQPage` + `BreadcrumbList` JSON-LD 结构化数据。
- 首页生成 `WebSite` + `Organization` 结构化数据。
- `public/sitemap.xml` 与 `public/robots.txt` 构建时生成。
- 新增/修改工具只需编辑 `src/data/tools.js`，重新构建自动同步全部页面。

## 部署（v5pc.com/toolbox/）

- 服务器：`47.95.66.103`，静态目录 `/var/www/toolbox/`，Nginx 配置在 `/etc/nginx/conf.d/nginx-pocket-code.conf` 的 `location ^~ /toolbox/`。
- 发布：`npm run build` 后把 `dist/` 打包上传解压到 `/var/www/toolbox/`，文件属主 `501:games`；纯静态不需要重启 Node，改 Nginx 才执行 `nginx -t && systemctl reload nginx`。
- `vite.config.js` 使用 `base: './'`，资源与站内链接均为相对路径，可直接挂在任意子路径下。

## 隐私说明

- 图片、PDF、OCR、Office 文档均在浏览器本地处理，文件不会离开设备。
- 视频引擎与 OCR 语言模型首次使用时从公共 CDN 下载并缓存在浏览器，视频/图片文件本身不会被上传。
- 页面统计仅收集匿名访问与工具使用事件（Umami + GA4）。

## 许可证

MIT License
