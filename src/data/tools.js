/**
 * 全站唯一数据源：站点配置 + 分类 + 25 个工具元数据。
 * 生成工具页 HTML、导航菜单、sitemap、JSON-LD 都读取这里，避免多处维护不一致。
 * 统计 ID 为占位符，部署前在 src/core/analytics.js 或环境变量中替换。
 */
export const SITE = {
  name: 'ToolBox',
  title: 'ToolBox - 免费在线图片/文件/视频处理工具箱',
  desc: '免费、免注册的在线工具箱。图片转换压缩抠图、PDF 与 Office 文档互转、视频压缩剪辑合并，所有文件仅在浏览器本地处理，不上传服务器，安全私密。',
  url: 'https://fxxqq.github.io/toolbox/',
  locale: 'zh-CN',
  gaId: 'G-XXXXXXXXXX',          // ← 替换为你的 GA4 Measurement ID
  umamiId: 'REPLACE-WITH-UMAMI-WEBSITE-ID',
  umamiHost: 'https://umami.example.com', // ← 替换为你的 Umami 实例地址
};

export const CATEGORIES = [
  { id: 'image', name: '图片处理', icon: 'image', desc: '格式转换、压缩、抠图、美颜、超分、增强、去水印与拼图' },
  { id: 'file', name: '文件处理', icon: 'file', desc: 'PDF、Word、Excel、图片与 Markdown 之间的智能互转' },
  { id: 'video', name: '视频处理', icon: 'video', desc: '压缩、转码、GIF、字幕烧录、截取、合并、音频与封面提取' },
];

export const TOOLS = [
  // ───────────── 图片处理 ─────────────
  {
    id: 'image-format', cat: 'image', icon: 'refresh', name: '图片格式转换',
    short: '支持 WebP、PNG、JPG 等 20+ 格式互转',
    desc: '在浏览器本地把图片转换为 WebP、PNG、JPEG、GIF、BMP、AVIF 等主流格式。可调节画质、批量处理，无需上传服务器，原图不会离开你的设备。',
    kw: '图片格式转换,WebP转换,JPG转PNG,PNG转WebP,图片转AVIF,在线图片转换器',
    steps: ['上传或拖入一张或多张图片', '选择目标格式与画质', '点击「开始转换」并下载结果'],
    faq: [['支持哪些格式？', '浏览器可解码的格式均可作为输入，输出支持 WebP、PNG、JPEG、GIF、BMP 等常见格式。'], ['会上传图片吗？', '不会。所有转换都在你的浏览器内完成。']],
  },
  {
    id: 'image-compress', cat: 'image', icon: 'compression', name: '图片压缩',
    short: '智能无损压缩，大幅减小体积',
    desc: '智能调整编码质量与尺寸，在保持观感的前提下大幅减小图片体积。支持批量压缩、实时预览压缩前后对比，全程本地处理。',
    kw: '图片压缩,图片瘦身,无损压缩,压缩图片大小,JPG压缩,PNG压缩,WebP压缩',
    steps: ['上传图片', '拖动质量滑块并对比预览', '下载压缩后的图片'],
    faq: [['压缩会损失画质吗？', '可调质量参数，建议从 75 开始，观感几乎无损。'], ['支持批量吗？', '支持一次选择多张图片排队处理。']],
  },
  {
    id: 'background-remove', cat: 'image', icon: 'scissors', name: '在线抠图',
    short: '一键移除背景，边缘精细',
    desc: '智能识别并移除纯色或相近色背景，适合证件照、商品图、头像等场景。可调容差与边缘羽化，实时预览透明背景效果，本地完成不上传。',
    kw: '在线抠图,去除背景,背景移除,证件照换底色,商品图抠图,透明背景',
    steps: ['上传图片', '点击画面取背景色并调节容差', '预览后下载透明 PNG'],
    faq: [['复杂背景效果如何？', '纯色/渐变背景效果最佳；复杂背景建议手动框选主体区域后微调容差。'], ['输出是什么格式？', '输出带透明通道的 PNG。']],
  },
  {
    id: 'image-beautify', cat: 'image', icon: 'smile', name: '图片美颜',
    short: '人像精修，自然质感美颜',
    desc: '通过柔和磨皮、亮度与肤色优化，让人像更通透自然。强度可调，避免过度磨皮的塑料感，所有处理都在本地完成。',
    kw: '图片美颜,人像精修,磨皮,美白,美颜相机,照片美化',
    steps: ['上传人像照片', '调节磨皮、亮度与柔和度', '对比预览并下载'],
    faq: [['会过度磨皮吗？', '强度可调，建议 30–50 保留皮肤质感。']],
  },
  {
    id: 'image-upscale', cat: 'image', icon: 'maximize', name: '图像超分',
    short: '4 倍清晰度提升，细节还原',
    desc: '采用高质量重采样与自适应锐化算法，将图片放大至 2–4 倍并尽可能保留边缘细节，适合老照片修复、商品图放大与社交媒体配图。',
    kw: '图片放大,图像超分,照片修复,高清放大,无损放大,4倍放大',
    steps: ['上传图片', '选择放大倍数与锐化强度', '下载高清结果'],
    faq: [['真的能还原细节吗？', '算法可增强边缘观感，但无法凭空生成原图中不存在的细节。']],
  },
  {
    id: 'image-enhance', cat: 'image', icon: 'sliders', name: '图像增强',
    short: '色彩优化，画面细节增强',
    desc: '一键自动色阶、对比度与饱和度优化，并提供锐化、亮度调节，让昏暗或发灰的照片恢复通透。支持实时对比原图。',
    kw: '图像增强,照片调色,自动色阶,对比度增强,锐化,图片变清晰',
    steps: ['上传图片', '选择预设或手动调节参数', '下载增强后的图片'],
    faq: [['适合什么照片？', '曝光不足、对比度低、色彩发灰的照片提升最明显。']],
  },
  {
    id: 'watermark-remove', cat: 'image', icon: 'eraser', name: '图像去水印',
    short: '智能移除水印与多余物体',
    desc: '用画笔涂抹水印或瑕疵区域，采用周围像素内容填充修复，适合去除小面积水印、日期戳、路人等。笔刷大小可调，支持撤销。',
    kw: '图片去水印,去除水印,照片修复,消除路人,图片修补,去水印工具',
    steps: ['上传图片', '用画笔涂抹要移除的区域', '点击修复并下载'],
    faq: [['大面积水印能去除吗？', '建议分多次小范围修复，效果更自然。']],
  },
  {
    id: 'image-collage', cat: 'image', icon: 'grid', name: '在线拼图',
    short: '灵活网格组合与水印渲染',
    desc: '把多张照片按网格拼接成一张图，可设置排列方式、间距、圆角、背景色与自定义水印文字。适合电商主图、朋友圈九宫格与社交媒体配图。',
    kw: '在线拼图,图片拼接,九宫格,照片合成,拼图工具,加水印',
    steps: ['上传多张图片', '选择布局、间距与水印', '生成并下载拼图'],
    faq: [['最多支持几张？', '建议 2–9 张，按网格自动排列。']],
  },

  // ───────────── 文件处理 ─────────────
  {
    id: 'doc-parse', cat: 'file', icon: 'file-search', name: '文档智能解析',
    short: '提取 PDF/图片文字与排版为 Markdown',
    desc: '上传 PDF 或图片，自动识别文字并尽力还原标题、段落与列表结构，导出为 Markdown 文本。适合资料整理、笔记归档与内容再编辑。',
    kw: '文档解析,PDF转Markdown,图片转文字,OCR识别,文字提取,文档转MD',
    steps: ['上传 PDF 或图片', '等待本地识别完成', '复制或下载 Markdown'],
    faq: [['识别准确吗？', '印刷体识别较好；手写体与复杂排版准确率会下降。'], ['支持中文吗？', '支持中文、英文等多语言 OCR。']],
  },
  {
    id: 'pdf-to-word', cat: 'file', icon: 'file-text', name: 'PDF 转 Word',
    short: 'PDF 文件转可编辑 Word 文档',
    desc: '提取 PDF 中的文字内容并生成可编辑的 .docx 文档，保留基础段落结构。全程在浏览器本地完成，无需上传，保护文档隐私。',
    kw: 'PDF转Word,PDF转DOCX,PDF编辑,PDF转可编辑文档,在线PDF转Word',
    steps: ['上传 PDF 文件', '等待提取文字', '下载 .docx 文档'],
    faq: [['能保留原排版吗？', '文字与段落结构会保留，复杂表格与图形建议人工校对。']],
  },
  {
    id: 'image-to-word', cat: 'file', icon: 'scan-text', name: '图片转 Word',
    short: '多张图片智能识别转 Word 文档',
    desc: '通过本地 OCR 识别多张图片中的文字，按上传顺序合并到一个 Word 文档中。适合扫描件、截图、白板照片的文字归档。',
    kw: '图片转Word,截图转Word,扫描件转Word,OCR转Word,图片文字导出',
    steps: ['上传一张或多张图片', '等待识别完成', '下载合并后的 Word'],
    faq: [['一次能传几张？', '建议一次 10 张以内，避免内存占用过高。']],
  },
  {
    id: 'image-to-excel', cat: 'file', icon: 'table', name: '图片转 Excel',
    short: '提取图片中的表格数据至 Excel',
    desc: '识别图片中的表格文字，按行列还原为表格并导出 .xlsx。适合截图报表、纸质表格扫描件的快速数字化。',
    kw: '图片转Excel,截图转表格,表格识别,OCR转Excel,图片表格提取',
    steps: ['上传含表格的图片', '检查识别出的行列', '下载 .xlsx 文件'],
    faq: [['复杂表格准吗？', '简单表格效果最好；合并单元格与斜线表头需手动调整。']],
  },
  {
    id: 'image-to-pdf', cat: 'file', icon: 'file-image', name: '图片转 PDF',
    short: '多图合并为 PDF，按序排列',
    desc: '把多张图片按顺序合成为一个 PDF 文件，可设置页面方向、边距与图片适配方式。所有处理在本地完成，原图不上传。',
    kw: '图片转PDF,多图合成PDF,JPG转PDF,PNG转PDF,照片转PDF',
    steps: ['按顺序上传图片', '设置页面大小与方向', '下载 PDF 文件'],
    faq: [['能调整顺序吗？', '上传后可在列表中拖拽调整顺序。']],
  },
  {
    id: 'pdf-to-excel', cat: 'file', icon: 'file-spreadsheet', name: 'PDF 转 Excel',
    short: '提取 PDF 表格为可编辑 Excel',
    desc: '从 PDF 中提取文字与表格结构，生成可编辑的 .xlsx 文件。适合财务报表、统计报表与数据清单的再利用。',
    kw: 'PDF转Excel,PDF转表格,PDF提取表格,PDF数据导出,PDF转xlsx',
    steps: ['上传 PDF', '等待提取与解析', '下载 .xlsx 文件'],
    faq: [['扫描版 PDF 可以吗？', '扫描版需先经过 OCR，建议先用「文档智能解析」提取文字。']],
  },
  {
    id: 'pdf-to-image', cat: 'file', icon: 'images', name: 'PDF 转图片',
    short: 'PDF 每页转高清图片，批量下载',
    desc: '将 PDF 每一页渲染为高清 PNG 或 JPEG 图片，支持选择页码范围与分辨率，并可打包下载。适合制作封面、预览图与页面素材。',
    kw: 'PDF转图片,PDF转PNG,PDF转JPG,PDF每页转图,PDF转高清图片',
    steps: ['上传 PDF', '选择输出格式与清晰度', '下载单页或打包全部'],
    faq: [['分辨率多高？', '可选 1x/2x/3x 渲染倍率，倍率越高越清晰、文件越大。']],
  },
  {
    id: 'pdf-merge-split', cat: 'file', icon: 'combine', name: 'PDF 合并与拆分',
    short: '合并多个 PDF 或提取指定页面',
    desc: '把多个 PDF 合并为一个文件，或从一个 PDF 中提取指定页面范围生成新文件。纯本地处理，无需上传文档。',
    kw: 'PDF合并,PDF拆分,PDF提取页面,合并PDF,分割PDF',
    steps: ['上传一个或多个 PDF', '选择合并或拆分并设置页码', '下载结果'],
    faq: [['有页数限制吗？', '取决于设备内存，建议单次处理 200 页以内。']],
  },

  // ───────────── 视频处理 ─────────────
  {
    id: 'video-compress', cat: 'video', icon: 'film', name: '视频压缩',
    short: '高速压缩视频体积，保持画质',
    desc: '通过本地 FFmpeg 引擎压缩视频，可调节分辨率、码率与 CRF，在体积与画质之间取得平衡。适合社交媒体分享与节省存储空间。',
    kw: '视频压缩,视频瘦身,压缩MP4,减小视频体积,视频变小',
    steps: ['上传视频', '选择压缩强度与分辨率', '等待本地编码并下载'],
    faq: [['很慢吗？', '首次使用需加载 FFmpeg 引擎（约 30MB），之后会缓存。'], ['有多大限制？', '建议单个视频 500MB 以内，避免浏览器内存不足。']],
  },
  {
    id: 'video-format', cat: 'video', icon: 'repeat', name: '视频格式转换',
    short: 'MP4、WebM、AVI、MOV、MKV 互转',
    desc: '在浏览器本地将视频转换为 MP4、WebM、MKV、AVI、MOV 等格式，并可指定视频编码。无需上传，保护隐私。',
    kw: '视频格式转换,MP4转WebM,MOV转MP4,MKV转MP4,视频转码',
    steps: ['上传视频', '选择目标格式与编码', '开始转换并下载'],
    faq: [['支持音频吗？', '转换时会保留音轨并转码为兼容格式。']],
  },
  {
    id: 'video-to-gif', cat: 'video', icon: 'gif', name: '视频转 GIF',
    short: '视频精彩片段一键转动态图',
    desc: '截取视频中的一段并转换为 GIF 动图，可设置起始时间、时长、尺寸与帧率。适合制作表情包与短动态演示。',
    kw: '视频转GIF,MP4转GIF,制作GIF,视频截取GIF,动态图制作',
    steps: ['上传视频', '设置片段起止时间与尺寸', '生成并下载 GIF'],
    faq: [['GIF 太大怎么办？', '降低帧率与尺寸可显著减小体积。']],
  },
  {
    id: 'subtitle-burn', cat: 'video', icon: 'captions', name: '字幕烧录',
    short: '将 SRT/ASS 字幕永久嵌入画面',
    desc: '把 SRT 或 ASS 字幕文件永久烧录进视频画面，支持设置字体大小与位置。烧录后任何播放器都能显示字幕。',
    kw: '字幕烧录,嵌入字幕,SRT烧录,ASS字幕,视频加字幕',
    steps: ['上传视频与字幕文件', '设置字体与位置', '烧录并下载'],
    faq: [['支持什么字幕格式？', '支持 SRT 与 ASS/SSA 文本字幕。']],
  },
  {
    id: 'video-trim', cat: 'video', icon: 'crop', name: '视频截取',
    short: '精确截取视频片段，无需重编码',
    desc: '按起止时间截取视频片段，可选择快速模式（直接裁剪）或精确模式（重新编码）。适合剪辑精彩片段与去除片头片尾。',
    kw: '视频截取,视频剪辑,裁剪视频,视频剪切,提取视频片段',
    steps: ['上传视频', '选择起止时间', '截取并下载'],
    faq: [['快速和精确模式区别？', '快速模式速度快但起点可能不精确；精确模式重新编码，时间准确但较慢。']],
  },
  {
    id: 'video-merge', cat: 'video', icon: 'layers', name: '视频合并',
    short: '将多个视频拼接为一个',
    desc: '把多段视频按上传顺序合并成一个文件，自动统一分辨率与编码以兼容播放。适合合并分段录制、拼接 Vlog 素材。',
    kw: '视频合并,视频拼接,合并MP4,多个视频合成,视频 joining',
    steps: ['按顺序上传多个视频', '调整顺序并确认', '合并并下载'],
    faq: [['格式不一致能合并吗？', '可以，引擎会自动统一编码参数。']],
  },
  {
    id: 'audio-extract', cat: 'video', icon: 'music', name: '音频提取',
    short: '从视频中提取 MP3/AAC/WAV 音频',
    desc: '从视频文件中提取音轨并保存为 MP3、AAC 或 WAV 格式，可指定码率。适合提取背景音乐、播客音频与会议录音。',
    kw: '视频提取音频,MP3提取,视频转音频,音频分离,提取声音',
    steps: ['上传视频', '选择输出音频格式与码率', '提取并下载'],
    faq: [['能保留原音质吗？', '可选择较高码率以接近原音质。']],
  },
  {
    id: 'thumbnail-extract', cat: 'video', icon: 'image-plus', name: '缩略图提取',
    short: '提取封面图或批量截图',
    desc: '从视频中提取指定时间的画面作为封面图，也支持按间隔批量截图并打包下载。适合制作视频封面、内容审核与素材收集。',
    kw: '视频缩略图,视频截图,提取封面,视频帧提取,批量截图',
    steps: ['上传视频', '设置截图时间点或间隔', '下载单张或打包'],
    faq: [['输出格式是什么？', '默认输出 PNG，也可选择 JPEG。']],
  },
  {
    id: 'video-speed', cat: 'video', icon: 'gauge', name: '视频变速',
    short: '调整播放速度 0.25x ~ 4.0x',
    desc: '调整视频播放速度，支持慢动作与快放，并提供音频变速处理。适合制作延时摄影、慢动作回放与搞笑加速视频。',
    kw: '视频变速,慢动作,快放视频,视频加速,视频减速,延时摄影',
    steps: ['上传视频', '选择速度倍率', '处理并下载'],
    faq: [['声音会变调吗？', '默认会同步变速；可在高级选项中关闭音频变速。']],
  },
];

export const toolById = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const catById = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

export function toolsOf(cat) { return TOOLS.filter(t => t.cat === cat); }
export function toolUrl(t) { return `tools/${t.id}.html`; }
