/** 视频处理工具：ffmpeg.wasm 单线程核心，按需从 CDN 加载，所有转码在浏览器本地完成。 */
import { createTool, toast } from '../core/ui.js';
import { baseName, $ } from '../core/utils.js';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

const CORE_CDN = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
let ffmpegPromise = null;

async function getFFmpeg(ctx) {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const ff = new FFmpeg();
      ff.on('progress', p => { if (Number.isFinite(p.progress)) ctx.progress(Math.min(99, p.progress * 100), `编码中 ${Math.round(p.progress * 100)}%`); });
      ctx.progress(2, '正在加载视频引擎（首次约 30MB）…');
      await ff.load({
        coreURL: await toBlobURL(`${CORE_CDN}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${CORE_CDN}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      return ff;
    })().catch(e => { ffmpegPromise = null; throw new Error('视频引擎加载失败，请检查网络后重试（首次需下载约 30MB 引擎）'); });
  }
  return ffmpegPromise;
}

function parseTime(s) {
  if (s == null || s === '') return 0;
  if (/^\d+(\.\d+)?$/.test(String(s).trim())) return Number(s);
  return String(s).split(':').map(Number).reduce((a, v) => a * 60 + (Number.isFinite(v) ? v : 0), 0);
}
function atempoChain(rate) {
  const a = []; let r = rate;
  while (r > 2) { a.push('atempo=2'); r /= 2; }
  while (r < 0.5) { a.push('atempo=0.5'); r /= 0.5; }
  a.push('atempo=' + r.toFixed(3)); return a.join(',');
}
const MIME = { mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', avi: 'video/x-msvideo', mov: 'video/quicktime', gif: 'image/gif', mp3: 'audio/mpeg', aac: 'audio/aac', wav: 'audio/wav', m4a: 'audio/mp4', png: 'image/png', jpg: 'image/jpeg' };

async function exec(ff, inputs, args, outputs, ctx) {
  ctx.progress(20, '正在写入输入文件…');
  for (const [name, src] of inputs) await ff.writeFile(name, await fetchFile(src));
  ctx.progress(25, '正在处理，请稍候…');
  await ff.exec(args);
  const res = {};
  for (const name of outputs) res[name] = await ff.readFile(name);
  for (const name of [...inputs.map(i => i[0]), ...outputs]) { try { await ff.deleteFile(name); } catch (_) {} }
  return res;
}
function toBlob(data, ext) { return new Blob([data], { type: MIME[ext] || 'application/octet-stream' }); }

// ── 1. 视频压缩 ─────────────────────────────────────────
export const videoCompress = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'crf', label: '压缩强度', type: 'range', min: 18, max: 38, step: 1, default: 28, format: v => 'CRF ' + v + (v <= 23 ? '（高质）' : v >= 34 ? '（高压缩）' : '') },
    { key: 'scale', label: '分辨率', type: 'select', default: '1', options: [['1', '保持原分辨率'], ['0.75', '75%'], ['0.5', '50%']] },
  ],
  help: '首次使用需加载 FFmpeg 引擎（约 30MB），之后浏览器会缓存。建议单文件 500MB 以内。',
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = /\.mov$/i.test(files[0].name) ? 'mov' : 'mp4';
    const out = 'out.mp4', input = 'in' + ext;
    const vf = v.scale === '1' ? [] : ['-vf', `scale=trunc(iw*${v.scale}/2)*2:trunc(ih*${v.scale}/2)*2`];
    const r = await exec(ff, [[input, files[0]]], ['-i', input, ...vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(v.crf), '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], [out], ctx);
    const blob = toBlob(r[out], 'mp4');
    const ratio = files[0].size ? Math.round((1 - blob.size / files[0].size) * 100) : undefined;
    const note = ratio != null && ratio < 0 ? '原视频码率较低，压缩后反而变大了，可保留原文件或降低分辨率再试' : '';
    return { blob, name: `${baseName(files[0].name)}-compressed.mp4`, ext: 'mp4', preview: 'video', ratio, note };
  },
});

// ── 2. 视频格式转换 ─────────────────────────────────────
export const videoFormat = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'format', label: '目标格式', type: 'select', default: 'mp4', options: [['mp4', 'MP4 (H.264)'], ['webm', 'WebM (VP9)'], ['mkv', 'MKV'], ['avi', 'AVI'], ['mov', 'MOV']] },
  ],
  help: '转换会重新编码以兼容目标格式，耗时取决于视频长度与设备性能。',
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const out = 'out.' + v.format;
    const vcodec = v.format === 'webm' ? 'libvpx-vp9' : 'libx264';
    const acodec = v.format === 'webm' ? 'libopus' : 'aac';
    const r = await exec(ff, [[ext, files[0]]], ['-i', ext, '-c:v', vcodec, '-c:a', acodec, '-b:a', '128k', out], [out], ctx);
    return { blob: toBlob(r[out], v.format), name: `${baseName(files[0].name)}.${v.format}`, ext: v.format, preview: 'video' };
  },
});

// ── 3. 视频转 GIF ───────────────────────────────────────
export const videoToGif = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'start', label: '开始时间', type: 'text', default: '0', placeholder: '秒 或 00:00:05' },
    { key: 'duration', label: '时长（秒）', type: 'number', default: 5, min: 1, max: 30 },
    { key: 'fps', label: '帧率', type: 'range', min: 5, max: 20, step: 1, default: 12, format: v => v + ' fps' },
    { key: 'width', label: '宽度', type: 'number', default: 480, min: 120, max: 800 },
  ],
  help: '降低帧率和宽度可显著减小 GIF 体积。建议时长 3–8 秒。',
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const vf = `fps=${v.fps},scale=${v.width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`;
    const r = await exec(ff, [[ext, files[0]]], ['-ss', String(parseTime(v.start)), '-t', String(v.duration), '-i', ext, '-filter_complex', vf, '-loop', '0', 'out.gif'], ['out.gif'], ctx);
    return { blob: toBlob(r['out.gif'], 'gif'), name: `${baseName(files[0].name)}.gif`, ext: 'gif', preview: 'image' };
  },
});

// ── 4. 字幕烧录 ─────────────────────────────────────────
export const subtitleBurn = createTool({
  accept: 'video/*,.srt,.ass,.ssa', multiple: true,
  fields: [{ key: 'size', label: '字幕字号', type: 'number', default: 24, min: 12, max: 60 }],
  help: '请同时选择视频和 .srt / .ass 字幕文件。字幕会永久嵌入画面。',
  async run(files, v, ctx) {
    const video = files.find(f => f.type.startsWith('video/'));
    const sub = files.find(f => /\.(srt|ass|ssa)$/i.test(f.name));
    if (!video || !sub) throw new Error('请同时选择一个视频和一个字幕文件（SRT/ASS）');
    const ff = await getFFmpeg(ctx);
    const vin = 'in' + video.name.split('.').pop().toLowerCase(), sin = 'sub' + sub.name.split('.').pop().toLowerCase().replace('ssa', 'ass');
    const vf = `subtitles=${sin}:force_style='Fontsize=${v.size}'`;
    const r = await exec(ff, [[vin, video], [sin, sub]], ['-i', vin, '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', 'out.mp4'], ['out.mp4'], ctx);
    return { blob: toBlob(r['out.mp4'], 'mp4'), name: `${baseName(video.name)}-subbed.mp4`, ext: 'mp4', preview: 'video' };
  },
});

// ── 5. 视频截取 ─────────────────────────────────────────
export const videoTrim = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'start', label: '开始时间', type: 'text', default: '0', placeholder: '秒 或 00:01:20' },
    { key: 'end', label: '结束时间', type: 'text', default: '10', placeholder: '秒 或 00:01:30' },
    { key: 'precise', label: '精确模式', type: 'checkbox', default: false, hint: '重新编码，起点更准但更慢' },
  ],
  async run(files, v, ctx) {
    const s = parseTime(v.start), e = parseTime(v.end);
    if (!(e > s)) throw new Error('结束时间必须大于开始时间');
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const args = ['-ss', String(s), '-to', String(e), '-i', ext];
    if (v.precise) args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac');
    else args.push('-c', 'copy');
    args.push('out.mp4');
    const r = await exec(ff, [[ext, files[0]]], args, ['out.mp4'], ctx);
    return { blob: toBlob(r['out.mp4'], 'mp4'), name: `${baseName(files[0].name)}-trim.mp4`, ext: 'mp4', preview: 'video' };
  },
});

// ── 6. 视频合并 ─────────────────────────────────────────
export const videoMerge = createTool({
  accept: 'video/*', multiple: true,
  help: '按上传顺序拼接。格式不一致时会自动统一编码。',
  async run(files, v, ctx) {
    if (files.length < 2) throw new Error('请至少选择两个视频');
    const ff = await getFFmpeg(ctx);
    const inputs = [], names = [];
    files.forEach((f, i) => { const n = `v${i}.mp4`; inputs.push([n, f]); names.push(`file '${n}'`); });
    files.forEach((_, i) => ctx.setItem(i, 'run'));
    ctx.progress(18, '正在写入视频…');
    await ff.writeFile('list.txt', names.join('\n'));
    const r = await exec(ff, inputs, ['-f', 'concat', '-safe', '0', '-i', 'list.txt', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', 'out.mp4'], ['out.mp4'], ctx);
    try { await ff.deleteFile('list.txt'); } catch (_) {}
    files.forEach((_, i) => ctx.setItem(i, 'ok'));
    return { blob: toBlob(r['out.mp4'], 'mp4'), name: '青柚-视频合并.mp4', ext: 'mp4', preview: 'video' };
  },
});

// ── 7. 音频提取 ─────────────────────────────────────────
export const audioExtract = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'format', label: '音频格式', type: 'select', default: 'mp3', options: [['mp3', 'MP3'], ['aac', 'AAC (M4A)'], ['wav', 'WAV（无损）']] },
    { key: 'bitrate', label: '码率', type: 'select', default: '192k', options: [['128k', '128 kbps'], ['192k', '192 kbps'], ['320k', '320 kbps']] },
  ],
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const outExt = v.format === 'aac' ? 'm4a' : v.format;
    const out = 'out.' + outExt;
    const codec = v.format === 'mp3' ? ['-c:a', 'libmp3lame', '-b:a', v.bitrate] : v.format === 'aac' ? ['-c:a', 'aac', '-b:a', v.bitrate] : ['-c:a', 'pcm_s16le'];
    const r = await exec(ff, [[ext, files[0]]], ['-i', ext, '-vn', ...codec, out], [out], ctx);
    return { blob: toBlob(r[out], outExt), name: `${baseName(files[0].name)}.${outExt}`, ext: outExt, preview: 'audio' };
  },
});

// ── 8. 缩略图提取 ───────────────────────────────────────
export const thumbnailExtract = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'mode', label: '提取方式', type: 'select', default: 'single', options: [['single', '指定时间点截一张'], ['batch', '按间隔批量截图']] },
    { key: 'time', label: '时间点', type: 'text', default: '3', placeholder: '秒 或 00:00:03' },
    { key: 'interval', label: '截图间隔（秒）', type: 'number', default: 5, min: 1, max: 120 },
    { key: 'format', label: '图片格式', type: 'select', default: 'png', options: [['png', 'PNG'], ['jpg', 'JPG']] },
  ],
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const fmt = v.format === 'jpg' ? 'jpg' : 'png';
    const out = [], outs = [];
    if (v.mode === 'single') {
      outs.push('shot.' + fmt); out.push({ name: `${baseName(files[0].name)}-cover.${fmt}`, ext: fmt });
      const r = await exec(ff, [[ext, files[0]]], ['-ss', String(parseTime(v.time)), '-i', ext, '-frames:v', '1', 'shot.' + fmt], outs, ctx);
      return [{ blob: toBlob(r['shot.' + fmt], fmt), ...out[0], preview: 'image' }];
    }
    const r = await exec(ff, [[ext, files[0]]], ['-i', ext, '-vf', `fps=1/${v.interval}`, 'shot_%03d.' + fmt], [], ctx);
    for (let i = 1; i <= 200; i++) {
      const name = `shot_${String(i).padStart(3, '0')}.${fmt}`;
      try { const data = await ff.readFile(name); outs.push(name); out.push({ blob: toBlob(data, fmt), name: `${baseName(files[0].name)}-${i}.${fmt}`, ext: fmt, preview: 'image' }); }
      catch (_) { break; }
    }
    for (const n of outs) { try { await ff.deleteFile(n); } catch (_) {} }
    if (!out.length) throw new Error('没有截到画面，请检查间隔是否大于视频时长');
    return out;
  },
});

// ── 9. 视频变速 ─────────────────────────────────────────
export const videoSpeed = createTool({
  accept: 'video/*', multiple: false,
  fields: [
    { key: 'rate', label: '播放速度', type: 'range', min: 0.25, max: 4, step: 0.25, default: 2, format: v => v + 'x' },
    { key: 'audio', label: '同步变速音频', type: 'checkbox', default: true, hint: '关闭则保持原音高' },
  ],
  help: '0.25x–4x。音频同步变速时可能略有音调变化。',
  async run(files, v, ctx) {
    const ff = await getFFmpeg(ctx);
    const ext = 'in' + files[0].name.split('.').pop().toLowerCase();
    const vf = `setpts=${(1 / v.rate).toFixed(4)}*PTS`;
    const args = ['-i', ext, '-filter:v', vf];
    if (v.audio) args.push('-filter:a', atempoChain(v.rate)); else args.push('-c:a', 'copy');
    args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', 'out.mp4');
    const r = await exec(ff, [[ext, files[0]]], args, ['out.mp4'], ctx);
    return { blob: toBlob(r['out.mp4'], 'mp4'), name: `${baseName(files[0].name)}-${v.rate}x.mp4`, ext: 'mp4', preview: 'video' };
  },
});
