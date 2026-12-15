/** 文档与文件工具：PDF.js / pdf-lib / Tesseract OCR / docx / xlsx，全部在浏览器本地处理。 */
import { createTool, toast } from '../core/ui.js';
import { readAs, baseName, saveText, esc } from '../core/utils.js';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const loadPdf = async file => pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;

/** 从 PDF 逐页提取文本，尽量按 y 坐标还原段落。 */
async function pdfToText(file, ctx, label = '正在提取文字') {
  const pdf = await loadPdf(file);
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    ctx.progress(i / pdf.numPages * 90, `${label} ${i}/${pdf.numPages}`);
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    const lines = []; let lastY = null, cur = '';
    for (const it of tc.items) {
      const y = Math.round(it.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 3) { if (cur.trim()) lines.push(cur.trim()); cur = ''; }
      cur += it.str + (it.hasEOL ? '\n' : ' '); lastY = y;
    }
    if (cur.trim()) lines.push(cur.trim());
    pages.push(lines);
  }
  return pages;
}

async function ocrImage(file, ctx, label = '正在识别文字') {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('chi_sim+eng', 1, {
    logger: m => { if (m.status === 'recognizing text') ctx.progress(10 + m.progress * 80, `${label} ${Math.round(m.progress * 100)}%`); },
  });
  try {
    const { data } = await worker.recognize(file);
    return data;
  } finally { await worker.terminate(); }
}

/** OCR 结果 → 二维表格行（按 bbox y 分组、x 排序）。 */
function ocrToRows(data) {
  if (data.words?.length) {
    const rows = [];
    for (const w of data.words) {
      const y = Math.round(w.bbox.y0 / 10);
      let row = rows.find(r => Math.abs(r.y - y) <= 1);
      if (!row) { row = { y, cells: [] }; rows.push(row); }
      row.cells.push({ x: w.bbox.x0, text: w.text });
    }
    rows.sort((a, b) => a.y - b.y);
    return rows.map(r => r.cells.sort((a, b) => a.x - b.x).map(c => c.text));
  }
  return data.text.split('\n').filter(Boolean).map(l => l.split(/\s{2,}|\t|,/));
}

async function makeDocx(paragraphs) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
  const children = paragraphs.map(p => p.level
    ? new Paragraph({ text: p.text, heading: p.level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2 })
    : new Paragraph({ children: [new TextRun(p.text)] }));
  const doc = new Document({ sections: [{ children }] });
  return Packer.toBlob(doc);
}

async function makeXlsx(rows, sheetName = 'Sheet1') {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

// ── 1. 文档智能解析（PDF / 图片 → Markdown）────────────────
export const docParse = createTool({
  accept: '.pdf,image/*', multiple: false,
  fields: [{ key: 'mode', label: '输出形式', type: 'select', default: 'md', options: [['md', 'Markdown 文本'], ['txt', '纯文本']] }],
  help: 'PDF 直接提取文字层；图片通过本地 OCR 识别。首次 OCR 需下载中文识别模型。',
  async run(files, v, ctx) {
    const f = files[0];
    let text;
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      const pages = await pdfToText(f, ctx);
      text = pages.map((lines, i) => `## 第 ${i + 1} 页\n\n` + lines.join('\n\n')).join('\n\n---\n\n');
    } else {
      const data = await ocrImage(f, ctx);
      text = data.text.trim();
    }
    if (!text) throw new Error('没有识别到文字，可能是扫描件或图片质量过低');
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    return { blob, name: `${baseName(f.name)}.${v.mode}`, ext: v.mode, preview: 'text', text };
  },
});

// ── 2. PDF 转 Word ──────────────────────────────────────
export const pdfToWord = createTool({
  accept: '.pdf', multiple: true,
  fields: [
    { key: 'markers', label: '保留页码标题', type: 'checkbox', default: true, hint: '每页生成「第 N 页」二级标题，便于核对' },
  ],
  help: '提取 PDF 文字层生成可编辑 Word 文档；纯扫描件请改用「文档智能解析」或「图片转 Word」。',
  async run(files, v, ctx) {
    const out = [];
    for (let i = 0; i < files.length; i++) {
      ctx.setItem(i, 'run');
      ctx.progress(i / files.length * 90, `正在转换 ${i + 1}/${files.length} · ${files[i].name}`);
      const pages = await pdfToText(files[i], ctx);
      const paras = [];
      pages.forEach((lines, pi) => {
        if (v.markers) paras.push({ text: `第 ${pi + 1} 页`, level: 2 });
        else if (pi > 0) paras.push({ text: '' });
        lines.forEach(l => paras.push({ text: l }));
      });
      const blob = await makeDocx(paras);
      out.push({ blob, name: `${baseName(files[i].name)}.docx`, ext: 'docx', preview: 'file' });
      ctx.setItem(i, 'ok');
    }
    return out;
  },
});

// ── 3. 图片转 Word ──────────────────────────────────────
export const imageToWord = createTool({
  accept: 'image/*', multiple: true,
  help: '多张图片按上传顺序 OCR 识别后合并到一个 Word 文档。',
  async run(files, v, ctx) {
    const paras = [];
    for (let i = 0; i < files.length; i++) {
      ctx.setItem(i, 'run');
      ctx.progress(i / files.length * 95, `正在识别 ${i + 1}/${files.length} · ${files[i].name}`);
      const data = await ocrImage(files[i], ctx, '识别中');
      paras.push({ text: `图片 ${i + 1} · ${files[i].name}`, level: 2 });
      data.text.split('\n').filter(Boolean).forEach(l => paras.push({ text: l.trim() }));
      ctx.setItem(i, 'ok');
    }
    const blob = await makeDocx(paras);
    return { blob, name: '图片识别结果.docx', ext: 'docx', preview: 'file' };
  },
});

// ── 4. 图片转 Excel ─────────────────────────────────────
export const imageToExcel = createTool({
  accept: 'image/*', multiple: false,
  help: '识别图片中的表格并按行列还原为 .xlsx，简单表格效果最佳。',
  async run(files, v, ctx) {
    const data = await ocrImage(files[0], ctx, '正在识别表格');
    const rows = ocrToRows(data);
    if (!rows.length) throw new Error('没有识别到表格内容');
    const blob = await makeXlsx(rows, '识别结果');
    return { blob, name: `${baseName(files[0].name)}.xlsx`, ext: 'xlsx', preview: 'file' };
  },
});

// ── 5. 图片转 PDF ───────────────────────────────────────
export const imageToPdf = createTool({
  accept: 'image/*', multiple: true,
  fields: [
    { key: 'size', label: '页面尺寸', type: 'select', default: 'a4', options: [['a4', 'A4'], ['fit', '跟随图片']] },
    { key: 'margin', label: '页边距', type: 'range', min: 0, max: 40, step: 2, default: 12, format: v => v + ' mm' },
  ],
  help: '按文件列表从上到下合成为 PDF，可先用上下箭头调整顺序；PNG/JPG 直接嵌入，其他格式自动转码后嵌入。',
  async run(files, v, ctx) {
    const pdf = await PDFDocument.create();
    const mm = 72 / 25.4, margin = v.margin * mm;
    for (let i = 0; i < files.length; i++) {
      ctx.setItem(i, 'run');
      ctx.progress(i / files.length * 95, `正在合成 ${i + 1}/${files.length} · ${files[i].name}`);
      const buf = await files[i].arrayBuffer();
      const nm = files[i].name.toLowerCase();
      let img = null;
      try {
        if (/png$/i.test(nm) || /png/i.test(files[i].type)) img = await pdf.embedPng(buf);
        else if (/jpe?g$/i.test(nm) || /jpe?g/i.test(files[i].type)) img = await pdf.embedJpg(buf);
      } catch (_) { img = null; }
      if (!img) {
        const c = document.createElement('canvas');
        await loadImageForPdf(files[i], c);
        img = await pdf.embedPng(await canvasBlobForPdf(c));
      }
      const pw = v.size === 'a4' ? 595.28 : img.width + margin * 2;
      const ph = v.size === 'a4' ? 841.89 : img.height + margin * 2;
      const page = pdf.addPage([pw, ph]);
      const scale = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height, 1);
      const w = img.width * scale, h = img.height * scale;
      page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      ctx.setItem(i, 'ok');
    }
    const bytes = await pdf.save();
    const outName = files.length > 1 ? `${baseName(files[0].name)}-等${files.length}张.pdf` : `${baseName(files[0].name)}.pdf`;
    return { blob: new Blob([bytes], { type: 'application/pdf' }), name: outName, ext: 'pdf', preview: 'file' };
  },
});

async function loadImageForPdf(file, canvas) {
  const { loadImage } = await import('../core/utils.js');
  const img = await loadImage(file); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  canvas.getContext('2d').drawImage(img, 0, 0); return img;
}
async function canvasBlobForPdf(canvas) { return new Promise(r => canvas.toBlob(b => r(b), 'image/png')); }

// ── 6. PDF 转 Excel ─────────────────────────────────────
export const pdfToExcel = createTool({
  accept: '.pdf', multiple: false,
  help: '从 PDF 文字层提取表格数据为 .xlsx；扫描版请先使用「文档智能解析」。',
  async run(files, v, ctx) {
    const pages = await pdfToText(files[0], ctx, '正在解析表格');
    const rows = [];
    pages.forEach(lines => lines.forEach(l => {
      const cells = l.split(/\s{2,}|\t|\|/).map(c => c.trim()).filter(Boolean);
      if (cells.length) rows.push(cells);
    }));
    if (!rows.length) throw new Error('没有提取到表格数据');
    const blob = await makeXlsx(rows, 'PDF数据');
    return { blob, name: `${baseName(files[0].name)}.xlsx`, ext: 'xlsx', preview: 'file' };
  },
});

// ── 7. PDF 转图片 ───────────────────────────────────────
export const pdfToImage = createTool({
  accept: '.pdf', multiple: false,
  fields: [
    { key: 'format', label: '图片格式', type: 'select', default: 'png', options: [['png', 'PNG（清晰）'], ['jpeg', 'JPG（体积小）']] },
    { key: 'scale', label: '渲染倍率', type: 'select', default: '2', options: [['1', '1x'], ['2', '2x'], ['3', '3x']] },
    { key: 'pages', label: '页码范围', type: 'text', default: '', placeholder: '留空=全部，如 1-3,5' },
  ],
  async run(files, v, ctx) {
    ctx.setItem(0, 'run');
    const pdf = await loadPdf(files[0]);
    let nums = [];
    const range = v.pages.trim();
    if (range) {
      for (const part of range.split(',')) {
        const [a, b] = part.split('-').map(s => Number(s.trim()));
        if (Number.isFinite(a) && Number.isFinite(b)) for (let i = a; i <= b; i++) if (i >= 1 && i <= pdf.numPages) nums.push(i);
        else if (Number.isFinite(a) && a >= 1 && a <= pdf.numPages) nums.push(a);
      }
    } else nums = Array.from({ length: pdf.numPages }, (_, i) => i + 1);
    if (!nums.length) throw new Error('页码范围无效');
    const out = [];
    for (let i = 0; i < nums.length; i++) {
      ctx.progress(i / nums.length * 95, `正在渲染第 ${nums[i]} 页`);
      const page = await pdf.getPage(nums[i]);
      const vp = page.getViewport({ scale: Number(v.scale) });
      const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      const mime = v.format === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise(r => c.toBlob(r, mime, 0.9));
      out.push({ blob, name: `${baseName(files[0].name)}-p${nums[i]}.${v.format === 'jpeg' ? 'jpg' : 'png'}`, ext: v.format, preview: 'image' });
    }
    ctx.setItem(0, 'ok');
    return out;
  },
});

// ── 8. PDF 合并与拆分 ───────────────────────────────────
export const pdfMergeSplit = createTool({
  accept: '.pdf', multiple: true,
  fields: [
    { key: 'mode', label: '操作', type: 'select', default: 'merge', options: [['merge', '合并多个 PDF'], ['split', '提取指定页面'], ['splitAll', '每页拆成独立 PDF']] },
    { key: 'pages', label: '提取页码', type: 'text', default: '', placeholder: '仅「提取指定页面」需要，如 1-3 或 2,4,5' },
  ],
  help: '合并：按列表顺序拼接多个 PDF；提取页面：把选中页合成一个新 PDF；每页拆分：一页一个独立 PDF，结果可打包下载。',
  async run(files, v, ctx) {
    ctx.progress(20, '正在读取 PDF…');
    if (v.mode === 'merge') {
      if (files.length < 2) throw new Error('合并至少需要 2 个 PDF');
      const merged = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        ctx.setItem(i, 'run');
        const src = await PDFDocument.load(await files[i].arrayBuffer());
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach(p => merged.addPage(p));
        ctx.progress(20 + (i + 1) / files.length * 70, `合并中 ${i + 1}/${files.length} · ${files[i].name}`);
        ctx.setItem(i, 'ok');
      }
      const bytes = await merged.save();
      return { blob: new Blob([bytes], { type: 'application/pdf' }), name: '青柚-合并.pdf', ext: 'pdf', preview: 'file' };
    }
    if (files.length !== 1) throw new Error(v.mode === 'splitAll' ? '每页拆分请只上传一个 PDF' : '提取页面请只上传一个 PDF');
    ctx.setItem(0, 'run');
    const src = await PDFDocument.load(await files[0].arrayBuffer());
    const total = src.getPageCount();
    if (v.mode === 'splitAll') {
      const out = [];
      for (let i = 0; i < total; i++) {
        ctx.progress(25 + (i + 1) / total * 65, `正在拆分第 ${i + 1}/${total} 页`);
        const doc = await PDFDocument.create();
        const [p] = await doc.copyPages(src, [i]); doc.addPage(p);
        const bytes = await doc.save();
        out.push({ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-第${i + 1}页.pdf`, ext: 'pdf', preview: 'file' });
      }
      ctx.setItem(0, 'ok');
      return out;
    }
    const nums = [];
    for (const part of (v.pages || '').split(',').map(s => s.trim()).filter(Boolean)) {
      const [a, b] = part.split('-').map(Number);
      if (Number.isFinite(a) && Number.isFinite(b)) for (let i = a; i <= b; i++) if (i >= 1 && i <= total) nums.push(i - 1);
      else if (Number.isFinite(a) && a >= 1 && a <= total) nums.push(a - 1);
    }
    if (!nums.length) throw new Error('页码范围无效');
    const out = await PDFDocument.create();
    for (let i = 0; i < nums.length; i++) {
      const [p] = await out.copyPages(src, [nums[i]]); out.addPage(p);
      ctx.progress(30 + (i + 1) / nums.length * 60, `提取中 ${i + 1}/${nums.length}`);
    }
    const bytes = await out.save();
    ctx.setItem(0, 'ok');
    return { blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-提取.pdf`, ext: 'pdf', preview: 'file' };
  },
});
