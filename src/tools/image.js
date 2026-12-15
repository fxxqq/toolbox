/** 图片处理工具：全部使用 Canvas 在浏览器本地完成，不上传任何数据。 */
import { createTool, toast } from '../core/ui.js';
import { icon } from '../core/icons.js';
import { loadImage, canvasToBlob, baseName, $ } from '../core/utils.js';

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp' };
const EXT_LABEL = { webp: 'WebP', png: 'PNG', jpeg: 'JPG', jpg: 'JPG', bmp: 'BMP' };
const clamp = v => Math.max(0, Math.min(255, v));

async function canvasFromFile(file, maxSide = 0, bg = null) {
  const img = await loadImage(file);
  let w = img.naturalWidth, h = img.naturalHeight;
  if (maxSide && Math.max(w, h) > maxSide) { const s = maxSide / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s); }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const cx = c.getContext('2d', { willReadFrequently: true });
  if (bg) { cx.fillStyle = bg; cx.fillRect(0, 0, w, h); }
  cx.drawImage(img, 0, 0, w, h);
  return c;
}

function eachPixel(canvas, fn) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const i = (y * canvas.width + x) * 4;
    const r = fn(d[i], d[i + 1], d[i + 2], d[i + 3], x, y);
    if (r) { d[i] = clamp(r[0]); d[i + 1] = clamp(r[1]); d[i + 2] = clamp(r[2]); if (r[3] != null) d[i + 3] = clamp(r[3]); }
  }
  ctx.putImageData(img, 0, 0);
}

function unsharp(canvas, amount = 0.6, radius = 1) {
  const b = document.createElement('canvas'); b.width = canvas.width; b.height = canvas.height;
  const bx = b.getContext('2d', { willReadFrequently: true });
  bx.filter = `blur(${radius}px)`; bx.drawImage(canvas, 0, 0);
  const a = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height);
  const bd = bx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < a.data.length; i += 4) for (let c = 0; c < 3; c++) a.data[i + c] = clamp(a.data[i + c] + (a.data[i + c] - bd.data[i + c]) * amount);
  canvas.getContext('2d').putImageData(a, 0, 0);
}

function autoLevel(canvas, low = 2, high = 98) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height), d = img.data;
  const hist = [[], [], []];
  for (let c = 0; c < 3; c++) hist[c] = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) hist[c][d[i + c]]++;
  const total = canvas.width * canvas.height;
  const lut = [];
  for (let c = 0; c < 3; c++) {
    let acc = 0, lo = 0, hi = 255;
    for (let v = 0; v < 256; v++) { acc += hist[c][v]; if (acc >= total * low / 100) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[c][v]; if (acc >= total * (100 - high) / 100) { hi = v; break; } }
    const arr = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) arr[v] = hi > lo ? clamp((v - lo) * 255 / (hi - lo)) : v;
    lut.push(arr);
  }
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = lut[c][d[i + c]];
  ctx.putImageData(img, 0, 0);
}

// ── 1. 图片格式转换 ──────────────────────────────────────
export const imageFormat = createTool({
  accept: 'image/*', multiple: true,
  fields: [
    { key: 'format', label: '目标格式', type: 'select', default: 'webp', options: Object.entries(EXT_LABEL) },
    { key: 'quality', label: '输出画质', type: 'range', min: 0.1, max: 1, step: 0.01, default: 0.88, format: v => Math.round(v * 100) + '%' },
  ],
  help: '输入支持浏览器可解码的所有常见格式（JPG/PNG/WebP/GIF/BMP/AVIF 等）。',
  outputName: (files, v) => baseName(files[0].name),
  async run(files, v, ctx) {
    const out = [];
    const opaque = v.format === 'jpg' || v.format === 'jpeg' || v.format === 'bmp';
    for (let i = 0; i < files.length; i++) {
      ctx.setItem(i, 'run');
      ctx.progress(i / files.length * 95, `正在转换 ${i + 1}/${files.length} · ${files[i].name}`);
      // JPG/BMP 不支持透明通道：主动铺白底，避免透明 PNG 转过去变成黑块
      const c = await canvasFromFile(files[i], 0, opaque ? '#ffffff' : null);
      const lossy = v.format === 'webp' || v.format === 'jpg' || v.format === 'jpeg';
      const blob = await canvasToBlob(c, MIME[v.format], lossy ? v.quality : undefined);
      out.push({ blob, name: `${baseName(files[i].name)}.${v.format}`, ext: v.format, preview: 'image',
        ratio: files[i].size ? Math.round((1 - blob.size / files[i].size) * 100) : undefined });
      ctx.setItem(i, 'ok');
    }
    return out;
  },
});

// ── 2. 图片压缩 ──────────────────────────────────────────
export const imageCompress = createTool({
  accept: 'image/*', multiple: true,
  fields: [
    { key: 'quality', label: '压缩质量', type: 'range', min: 0.1, max: 1, step: 0.01, default: 0.75, format: v => Math.round(v * 100) + '%' },
    { key: 'target', label: '目标体积（KB）', type: 'number', default: 0, min: 0, step: 10, hint: '0 = 按画质压缩；填 200 则自动压到 200KB 以内' },
    { key: 'maxSide', label: '最大边长', type: 'number', default: 0, min: 0, hint: '0 = 保持原尺寸' },
    { key: 'format', label: '输出格式', type: 'select', default: 'auto', options: [['auto', '保持原格式'], ['webp', 'WebP（推荐）'], ['jpeg', 'JPG'], ['png', 'PNG']] },
  ],
  outputName: files => baseName(files[0].name),
  help: '想压到指定大小：把「目标体积」填成 KB 数（例如 200），工具会自动二分寻找合适画质；仍超标时再逐级缩小尺寸。',
  async run(files, v, ctx) {
    const out = [];
    for (let i = 0; i < files.length; i++) {
      ctx.setItem(i, 'run');
      ctx.progress(i / files.length * 92, `正在压缩 ${i + 1}/${files.length} · ${files[i].name}`);
      const c = await canvasFromFile(files[i], v.maxSide > 0 ? v.maxSide : 0);
      let format = v.format;
      if (format === 'auto') {
        const m = (files[i].type || '').split('/')[1] || 'png';
        format = m === 'jpeg' ? 'jpeg' : m;
        if (!MIME[format]) format = 'png';
      }
      const mime = MIME[format] || 'image/png';
      const ext = format === 'jpeg' ? 'jpg' : format;
      let blob, note = '';
      const targetBytes = Number(v.target) > 0 ? Number(v.target) * 1024 : 0;
      if (targetBytes && format === 'png') {
        blob = await canvasToBlob(c, mime);
        note = 'PNG 无损格式不支持按体积压缩';
      } else if (targetBytes) {
        // 二分画质寻找「不超过目标体积」的最高画质
        let lo = 0.1, hi = 0.95, best = null;
        for (let k = 0; k < 8; k++) {
          const mid = (lo + hi) / 2;
          const b = await canvasToBlob(c, mime, mid);
          if (b.size <= targetBytes) { best = b; lo = mid; } else { hi = mid; }
        }
        if (best) {
          blob = best;
          note = `目标 ${Number(v.target)}KB`;
        } else {
          // 最低画质仍超标：按比例缩小尺寸再试（最多 6 轮）
          let scale = 0.85, cur = c, b = null;
          while (scale >= 0.28) {
            const nw = Math.max(1, Math.round(c.width * scale)), nh = Math.max(1, Math.round(c.height * scale));
            const t = document.createElement('canvas'); t.width = nw; t.height = nh;
            const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(c, 0, 0, nw, nh);
            b = await canvasToBlob(t, mime, 0.72);
            if (b.size <= targetBytes) { blob = b; note = `已缩小到 ${Math.round(scale * 100)}%`; break; }
            scale *= 0.85;
          }
          if (!blob) { blob = b; note = '已尽量压缩'; }
        }
      } else {
        blob = await canvasToBlob(c, mime, format === 'png' ? undefined : v.quality);
      }
      const ratio = Math.round((1 - blob.size / files[i].size) * 100);
      out.push({ blob, name: `${baseName(files[i].name)}-compressed.${ext}`, ext, preview: 'image', ratio, note });
      ctx.setItem(i, 'ok');
    }
    return out;
  },
});

// ── 3. 在线抠图（纯色/相近色背景 + 容差 + 羽化）────────────
export const backgroundRemove = createTool({
  accept: 'image/*', multiple: false,
  fields: [
    { key: 'tolerance', label: '取色容差', type: 'range', min: 8, max: 120, step: 1, default: 42, format: v => v + '' },
    { key: 'feather', label: '边缘羽化', type: 'range', min: 0, max: 4, step: 1, default: 1, format: v => v + ' px' },
    { key: 'bg', label: '输出底色', type: 'select', default: 'transparent', options: [['transparent', '透明背景'], ['white', '白色'], ['red', '红色'], ['blue', '蓝色']] },
  ],
  help: '上传后点击画面中的背景区域取样颜色，然后调整容差。适合纯色/渐变背景。',
  extraValues: ctx => ({ pick: ctx._pick || null }),
  onFilesChanged(files, ctx) {
    ctx._pick = null;
    const host = ctx.resultBody;
    let box = host.querySelector('.cutout-box');
    if (!box) { box = document.createElement('div'); box.className = 'cutout-box'; host.prepend(box); }
    if (!files.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="cutout-tip">${icon('info', 15)} 点击画面取背景色</div><canvas class="cutout-canvas"></canvas><div class="cutout-pick" hidden>已取样：<span></span></div>`;
    loadImage(files[0]).then(img => {
      const max = 900, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = box.querySelector('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
      ctx._work = c;
      // 自动取四角平均色作为默认背景色，用户仍可点击画面重新取样
      try {
        const pts = [[2, 2], [c.width - 3, 2], [2, c.height - 3], [c.width - 3, c.height - 3]];
        let r = 0, g = 0, b = 0;
        pts.forEach(([px, py]) => { const p = x.getImageData(px, py, 1, 1).data; r += p[0]; g += p[1]; b += p[2]; });
        const pick = [Math.round(r / 4), Math.round(g / 4), Math.round(b / 4)];
        ctx._pick = pick;
        const info = box.querySelector('.cutout-pick');
        info.hidden = false;
        info.querySelector('span').textContent = `rgb(${pick[0]}, ${pick[1]}, ${pick[2]})（四角自动取样，可点击画面改）`;
      } catch (_) { /* 跨域/空图忽略 */ }
      c.onclick = e => {
        const r = c.getBoundingClientRect();
        const px = Math.floor((e.clientX - r.left) / r.width * c.width), py = Math.floor((e.clientY - r.top) / r.height * c.height);
        const p = x.getImageData(px, py, 1, 1).data;
        ctx._pick = [p[0], p[1], p[2]];
        box.querySelector('.cutout-pick').hidden = false;
        box.querySelector('.cutout-pick span').textContent = `rgb(${p[0]}, ${p[1]}, ${p[2]})`;
        toast('已取样背景色', 'ok', 1400);
      };
    });
  },
  async run(files, v, ctx) {
    if (!v.pick) throw new Error('请先点击画面取背景色');
    const c = await canvasFromFile(files[0], 1600);
    const x = c.getContext('2d', { willReadFrequently: true });
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width, h = c.height;
    const seen = new Uint8Array(w * h), stack = [];
    for (let i = 0; i < w; i++) { stack.push(i, (h - 1) * w + i); }
    for (let j = 0; j < h; j++) { stack.push(j * w, j * w + w - 1); }
    const tol2 = v.tolerance * v.tolerance * 3;
    while (stack.length) {
      const idx = stack.pop(); if (seen[idx]) continue; seen[idx] = 1;
      const p = idx * 4, dr = d[p] - v.pick[0], dg = d[p + 1] - v.pick[1], db = d[p + 2] - v.pick[2];
      if (dr * dr + dg * dg + db * db > tol2) continue;
      d[p + 3] = 0;
      const px = idx % w, py = (idx / w) | 0;
      if (px > 0) stack.push(idx - 1); if (px < w - 1) stack.push(idx + 1);
      if (py > 0) stack.push(idx - w); if (py < h - 1) stack.push(idx + w);
    }
    x.putImageData(img, 0, 0);
    if (v.feather > 0) {
      const blur = document.createElement('canvas'); blur.width = w; blur.height = h;
      const bx = blur.getContext('2d', { willReadFrequently: true }); bx.filter = `blur(${v.feather}px)`; bx.drawImage(c, 0, 0);
      const src = x.getImageData(0, 0, w, h), bd = bx.getImageData(0, 0, w, h);
      for (let i = 3; i < src.data.length; i += 4) if (src.data[i] === 0) src.data[i] = bd.data[i];
      x.putImageData(src, 0, 0);
    }
    let outC = c;
    if (v.bg !== 'transparent') {
      const bg = document.createElement('canvas'); bg.width = w; bg.height = h;
      const gx = bg.getContext('2d'); gx.fillStyle = v.bg === 'white' ? '#fff' : v.bg === 'red' ? '#e5484d' : '#3b6ef5'; gx.fillRect(0, 0, w, h); gx.drawImage(c, 0, 0); outC = bg;
    }
    const blob = await canvasToBlob(outC, 'image/png');
    return { blob, name: `${baseName(files[0].name)}-cutout.png`, ext: 'png', preview: 'image' };
  },
});

// ── 4. 图片美颜 ──────────────────────────────────────────
export const imageBeautify = createTool({
  accept: 'image/*', multiple: false,
  fields: [
    { key: 'smooth', label: '磨皮强度', type: 'range', min: 0, max: 1, step: 0.01, default: 0.45, format: v => Math.round(v * 100) + '%' },
    { key: 'bright', label: '提亮', type: 'range', min: -30, max: 40, step: 1, default: 8, format: v => (v > 0 ? '+' : '') + v },
    { key: 'warm', label: '肤色暖调', type: 'range', min: -20, max: 20, step: 1, default: 4, format: v => (v > 0 ? '+' : '') + v },
  ],
  help: '建议磨皮 30%–50%，保留皮肤自然质感。',
  async run(files, v, ctx) {
    const c = await canvasFromFile(files[0], 1800);
    ctx.progress(30, '正在磨皮…');
    if (v.smooth > 0) {
      const cx = c.getContext('2d', { willReadFrequently: true });
      const src = cx.getImageData(0, 0, c.width, c.height), out = cx.createImageData(c.width, c.height);
      const s = src.data, o = out.data, w = c.width, h = c.height;
      for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
        const i = (y * w + px) * 4, R = s[i], G = s[i + 1], B = s[i + 2];
        let r = 0, g = 0, b = 0, wt = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const nx = px + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = (ny * w + nx) * 4;
          const diff = Math.abs(s[j] - R) + Math.abs(s[j + 1] - G) + Math.abs(s[j + 2] - B);
          const weight = (1 / (1 + dx * dx + dy * dy)) * Math.exp(-diff / 110);
          r += s[j] * weight; g += s[j + 1] * weight; b += s[j + 2] * weight; wt += weight;
        }
        o[i] = R + (r / wt - R) * v.smooth; o[i + 1] = G + (g / wt - G) * v.smooth; o[i + 2] = B + (b / wt - B) * v.smooth; o[i + 3] = s[i + 3];
      }
      cx.putImageData(out, 0, 0);
    }
    ctx.progress(70, '正在调色…');
    eachPixel(c, (r, g, b, a) => [r + v.bright + v.warm, g + v.bright, b + v.bright - v.warm * 0.5, a]);
    const blob = await canvasToBlob(c, 'image/jpeg', 0.92);
    return { blob, name: `${baseName(files[0].name)}-beauty.jpg`, ext: 'jpg', preview: 'image' };
  },
});

// ── 5. 图像超分（高质量缩放 + 自适应锐化）─────────────────
export const imageUpscale = createTool({
  accept: 'image/*', multiple: false,
  fields: [
    { key: 'scale', label: '放大倍数', type: 'select', default: '2', options: [['2', '2 倍'], ['3', '3 倍'], ['4', '4 倍']] },
    { key: 'sharp', label: '细节增强', type: 'range', min: 0, max: 1.5, step: 0.05, default: 0.55, format: v => Math.round(v * 100) + '%' },
  ],
  help: '算法增强边缘观感，但无法凭空生成原图中不存在的细节。',
  async run(files, v, ctx) {
    const img = await loadImage(files[0]);
    const scale = Number(v.scale);
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    ctx.progress(60, '正在锐化细节…');
    if (v.sharp > 0) unsharp(c, v.sharp, scale >= 3 ? 1.2 : 0.8);
    const blob = await canvasToBlob(c, 'image/png');
    return { blob, name: `${baseName(files[0].name)}-${scale}x.png`, ext: 'png', preview: 'image' };
  },
});

// ── 6. 图像增强 ──────────────────────────────────────────
export const imageEnhance = createTool({
  accept: 'image/*', multiple: false,
  fields: [
    { key: 'preset', label: '增强预设', type: 'select', default: 'auto', options: [['auto', '自动色阶'], ['vivid', '鲜艳通透'], ['soft', '柔和自然']] },
    { key: 'sat', label: '饱和度', type: 'range', min: 0, max: 2, step: 0.05, default: 1.15, format: v => Math.round(v * 100) + '%' },
    { key: 'sharp', label: '锐化', type: 'range', min: 0, max: 1.2, step: 0.05, default: 0.35, format: v => Math.round(v * 100) + '%' },
  ],
  async run(files, v, ctx) {
    const c = await canvasFromFile(files[0], 2200);
    ctx.progress(35, '正在优化色彩…');
    if (v.preset === 'auto' || v.preset === 'vivid') autoLevel(c, v.preset === 'vivid' ? 1 : 2, v.preset === 'vivid' ? 99 : 98);
    eachPixel(c, (r, g, b, a) => {
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      return [l + (r - l) * v.sat, l + (g - l) * v.sat, l + (b - l) * v.sat, a];
    });
    ctx.progress(75, '正在增强细节…');
    if (v.sharp > 0) unsharp(c, v.sharp, 1);
    const blob = await canvasToBlob(c, 'image/jpeg', 0.93);
    return { blob, name: `${baseName(files[0].name)}-enhanced.jpg`, ext: 'jpg', preview: 'image' };
  },
});

// ── 7. 图像去水印（画笔涂抹 + 邻域扩散修复）────────────────
function inpaint(canvas, mask, iterations = 36) {
  const cx = canvas.getContext('2d', { willReadFrequently: true });
  const img = cx.getImageData(0, 0, canvas.width, canvas.height), d = img.data, w = canvas.width, h = canvas.height;
  for (let it = 0; it < iterations; it++) {
    const prev = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const idx = y * w + x; if (!mask[idx]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      const neigh = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
      for (const [dx, dy] of neigh) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx; if (mask[ni]) continue;
        const p = ni * 4; r += d[p]; g += d[p + 1]; b += d[p + 2]; n++;
      }
      if (n) { const p = idx * 4; d[p] = r / n; d[p + 1] = g / n; d[p + 2] = b / n; }
    }
  }
  // 轻微平滑修复区域边界
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const idx = y * w + x; if (!mask[idx]) continue;
    const p = idx * 4;
    for (let c = 0; c < 3; c++) d[p + c] = (prev[p + c] + d[p + c]) / 2;
  }
  cx.putImageData(img, 0, 0);
}

export const watermarkRemove = createTool({
  accept: 'image/*', multiple: false,
  fields: [{ key: 'brush', label: '画笔大小', type: 'range', min: 4, max: 60, step: 1, default: 18, format: v => v + ' px' }],
  help: '在下方画面用画笔涂抹水印区域，可分多次小范围修复，效果更自然。',
  extraValues: ctx => ({ mask: ctx._mask || null }),
  onFilesChanged(files, ctx) {
    ctx._mask = null;
    const host = ctx.resultBody;
    let box = host.querySelector('.paint-box');
    if (!box) { box = document.createElement('div'); box.className = 'paint-box'; host.prepend(box); }
    if (!files.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="paint-tools"><span class="cutout-tip">${icon('info', 15)} 涂抹要移除的区域</span><button class="btn btn-ghost btn-sm btn-undo">撤销</button></div><canvas class="paint-canvas"></canvas>`;
    loadImage(files[0]).then(img => {
      const max = 1000, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = box.querySelector('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      const cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, c.width, c.height);
      ctx._paint = c; ctx._mask = new Uint8Array(c.width * c.height);
      const overlay = document.createElement('canvas'); overlay.width = c.width; overlay.height = c.height;
      overlay.className = 'paint-overlay'; c.parentElement.appendChild(overlay);
      const ox = overlay.getContext('2d');
      let drawing = false;
      const pos = e => { const r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * c.width), Math.round((e.clientY - r.top) / r.height * c.height)]; };
      const stamp = e => {
        const [px, py] = pos(e), br = Number($('[data-key=brush]', ctx.root)?.value || 18) * (c.width / Math.max(img.naturalWidth, img.naturalHeight)) / 2;
        const idx = py * c.width + px;
        ox.fillStyle = 'rgba(255,80,80,.45)'; ox.beginPath(); ox.arc(px, py, Math.max(2, br), 0, Math.PI * 2); ox.fill();
        for (let dy = -br; dy <= br; dy++) for (let dx = -br; dx <= br; dx++) {
          if (dx * dx + dy * dy > br * br) continue;
          const nx = px + dx, ny = py + dy; if (nx >= 0 && ny >= 0 && nx < c.width && ny < c.height) ctx._mask[ny * c.width + nx] = 1;
        }
      };
      c.onpointerdown = e => { e.preventDefault(); drawing = true; try { c.setPointerCapture(e.pointerId); } catch (_) {} stamp(e); };
      c.onpointermove = e => { if (drawing) stamp(e); };
      c.onpointerup = c.onpointercancel = () => { drawing = false; };
      window.addEventListener('pointerup', () => { drawing = false; });
      box.querySelector('.btn-undo').onclick = () => { ctx._mask.fill(0); ox.clearRect(0, 0, overlay.width, overlay.height); toast('已清空涂抹', 'info', 1200); };
    });
  },
  async run(files, v, ctx) {
    if (!v.mask || !v.mask.some(Boolean)) throw new Error('请先用画笔涂抹要移除的区域');
    const c = await canvasFromFile(files[0], 1200);
    // 把显示画布上的 mask 映射到处理画布
    const mc = ctx._paint, m = new Uint8Array(c.width * c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const sx = Math.floor(x / c.width * mc.width), sy = Math.floor(y / c.height * mc.height);
      m[y * c.width + x] = ctx._mask[sy * mc.width + sx] || 0;
    }
    ctx.progress(40, '正在修复画面…');
    inpaint(c, m, 40);
    const blob = await canvasToBlob(c, 'image/png');
    return { blob, name: `${baseName(files[0].name)}-fixed.png`, ext: 'png', preview: 'image' };
  },
});

// ── 8. 在线拼图 ──────────────────────────────────────────
export const imageCollage = createTool({
  accept: 'image/*', multiple: true,
  fields: [
    { key: 'cols', label: '每行张数', type: 'range', min: 2, max: 5, step: 1, default: 3, format: v => v + ' 列' },
    { key: 'gap', label: '图片间距', type: 'range', min: 0, max: 40, step: 2, default: 12, format: v => v + ' px' },
    { key: 'radius', label: '圆角', type: 'range', min: 0, max: 40, step: 2, default: 12, format: v => v + ' px' },
    { key: 'bg', label: '背景色', type: 'color', default: '#f2faf7' },
    { key: 'text', label: '水印文字', type: 'text', default: '', placeholder: '可选，如 @我的品牌' },
    { key: 'format', label: '输出格式', type: 'select', default: 'jpeg', options: [['jpeg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']] },
  ],
  help: '建议 2–9 张图片，按上传顺序从左到右、从上到下排列。',
  async run(files, v, ctx) {
    ctx.progress(15, '正在排版…');
    const cols = v.cols, rows = Math.ceil(files.length / cols), gap = v.gap;
    const cell = 420, W = cols * cell + (cols + 1) * gap, H = rows * cell + (rows + 1) * gap;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.fillStyle = v.bg; x.fillRect(0, 0, W, H);
    const imgs = await Promise.all(files.map(f => loadImage(f)));
    for (let i = 0; i < imgs.length; i++) {
      ctx.progress(20 + (i / imgs.length) * 70, `正在拼接 ${i + 1}/${imgs.length}`);
      const col = i % cols, row = (i / cols) | 0;
      const px = gap + col * (cell + gap), py = gap + row * (cell + gap);
      x.save();
      if (v.radius > 0) { x.beginPath(); x.roundRect(px, py, cell, cell, v.radius); x.clip(); }
      const scale = Math.max(cell / imgs[i].naturalWidth, cell / imgs[i].naturalHeight);
      const dw = imgs[i].naturalWidth * scale, dh = imgs[i].naturalHeight * scale;
      x.drawImage(imgs[i], px + (cell - dw) / 2, py + (cell - dh) / 2, dw, dh);
      x.restore();
    }
    if (v.text) {
      x.font = '600 34px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.9)';
      x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8;
      x.textAlign = 'right'; x.fillText(v.text, W - gap - 20, H - gap - 24);
    }
    const blob = await canvasToBlob(c, MIME[v.format], v.format === 'png' ? undefined : 0.92);
    return { blob, name: `collage.${v.format === 'jpeg' ? 'jpg' : v.format}`, ext: v.format === 'jpeg' ? 'jpg' : v.format, preview: 'image' };
  },
});
