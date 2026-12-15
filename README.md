# ToolBox · 免费在线工具箱

> 图片、文档、视频一站式处理。**所有文件都在浏览器本地处理，不上传服务器**。
> 纯静态站点，可部署到任意静态托管 / 自有服务器。
>
> **在线体验：[https://v5pc.com/toolbox/](https://v5pc.com/toolbox/)**（v5pc.com 子路径部署，Nginx 静态托管）

## 功能清单（25 个工具）

### 图片处理（8）
图片格式转换 · 图片压缩 · 在线抠图 · 图片美颜 · 图像超分 · 图像增强 · 图像去水印 · 在线拼图

### 文件处理（8）
文档智能解析（PDF/图片 → Markdown）· PDF 转 Word · 图片转 Word · 图片转 Excel · 图片转 PDF · PDF 转 Excel · PDF 转图片 · PDF 合并与拆分

### 视频处理（9）
视频压缩 · 视频格式转换 · 视频转 GIF · 字幕烧录 · 视频截取 · 视频合并 · 音频提取 · 缩略图提取 · 视频变速

## 技术实现

| 能力 | 方案 |
|---|---|
| 构建 | Vite 6 多页面（MPA），每个工具一个独立 HTML ⇒ SEO 友好 |
| 图片 | Canvas 2D 原生处理（转换/压缩/磨皮/自动色阶/锐化/网格拼图/邻域修复） |
| PDF | PDF.js（渲染与文本提取）+ pdf-lib（合成/拆分） |
| OCR | Tesseract.js（中文 + 英文，按需加载语言模型） |
| Office 导出 | docx + xlsx |
| 视频 | ffmpeg.wasm 单线程核心，首次从 CDN 加载约 30MB 并缓存 |
| UI | 原生 JS + CSS 变量设计系统，浅/深双主题，响应式 |
| 统计 | GA4 + Umami 双通道统一埋点 |

## 本地运行

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 生成 dist/，同时自动重建 25 个工具页与 sitemap
npm run preview    # 预览构建结果
```

> 注意：请通过 HTTP 访问，不要直接双击 HTML（`file://` 下 Worker/WASM 无法加载）。

## 配置统计与域名

1. **Google Analytics 4**：把 `src/data/tools.js` 中的 `SITE.gaId` 替换为你的 Measurement ID（`G-XXXXXXXXXX`）。
2. **Umami**：把 `SITE.umamiId` 替换为 Umami 后台的 Website ID，`SITE.umamiHost` 替换为你的 Umami 实例地址。
3. **域名**：把 `SITE.url` 改为正式域名，并同步修改 `public/robots.txt` 中的 Sitemap 地址。
4. 重新执行 `npm run build` 即可生效。

埋点事件：`tool_view` / `file_pick` / `tool_success` / `tool_error` / `tool_download` / `tool_click` / `tool_filter` / `theme_toggle`。

## SEO

- 每个工具拥有独立 URL、title、description、keywords、canonical、OG/Twitter 卡片。
- 每个工具页自动生成 `SoftwareApplication` + `HowTo` + `FAQPage` + `BreadcrumbList` JSON-LD 结构化数据。
- 首页生成 `WebSite` + `Organization` 结构化数据。
- `public/sitemap.xml` 与 `public/robots.txt` 在构建时生成。

新增/修改工具只需编辑 `src/data/tools.js`，然后 `npm run build` 自动同步全部页面。

## 部署

### 当前线上（v5pc.com/toolbox/）
- 服务器：`47.95.66.103`（v5pc.com），静态目录 `/var/www/toolbox/`，Nginx 配置在 `/etc/nginx/conf.d/nginx-pocket-code.conf` 的 `location ^~ /toolbox/`。
- 发布：`npm run build` 后把 `dist/` 内容打包上传并解压到 `/var/www/toolbox/`，无需重启 Node 进程（纯静态，改 Nginx 才需要 `nginx -t && systemctl reload nginx`）。
- `vite.config.js` 用 `base: './'`，所有资源与站内链接均为相对路径，因此可直接挂在任意子路径下。

### GitHub Pages
1. 推送到 GitHub 仓库。
2. Settings → Pages → Source 选择 GitHub Actions 或 `main / root`。
3. 若用 Actions，在 `.github/workflows/deploy.yml` 中配置 `npm ci && npm run build`，上传 `dist`。

### Cloudflare Pages / Netlify
- Build command: `npm run build`
- Output directory: `dist`
- `public/_headers` 已包含安全响应头。

## 隐私说明

- 图片、PDF、OCR 均在浏览器本地处理，文件不会离开设备。
- 视频引擎从公共 CDN 加载，但**视频文件本身**不会被上传。
- OCR 语言模型（约 15MB）首次使用时下载并缓存在浏览器。

## 许可证

MIT License · 可自由用于个人或商业项目。
