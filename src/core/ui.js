/**
 * 声明式工具 UI 构建器：所有工具共享上传、参数、进度、结果、下载体验，
 * 工具文件只需声明 fields 与 run()，大幅减少重复代码并保证交互一致。
 */
import { icon } from './icons.js';
import { $, $$, esc, formatBytes, readAs, download, saveText, baseName, uid } from './utils.js';
import { trackFilePick, trackRun, trackDownload } from './analytics.js';

let toastHost;
export function toast(msg, type = 'info', ms = 3200) {
  if (!toastHost) { toastHost = document.createElement('div'); toastHost.className = 'toast-host'; document.body.appendChild(toastHost); }
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.innerHTML = `${icon(type === 'error' ? 'x' : type === 'ok' ? 'check' : 'info', 18)}<span>${esc(msg)}</span>`;
  toastHost.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
}

function panel(title, body, extra = '') {
  return `<section class="panel"><h2 class="panel-title">${title}</h2>${extra}<div class="panel-body">${body}</div></section>`;
}

function dropzoneHtml(cfg) {
  const accept = cfg.accept || '*/*';
  return `<div class="dropzone" tabindex="0" role="button" aria-label="选择文件">
      <input type="file" class="dz-input" accept="${esc(accept)}" ${cfg.multiple ? 'multiple' : ''} hidden>
      <div class="dz-icon">${icon('upload', 30)}</div>
      <div class="dz-title">拖拽文件到这里，或 <span>点击选择</span></div>
      <div class="dz-hint">${cfg.multiple ? '支持多选 · ' : ''}文件仅在浏览器本地处理，不会上传</div>
    </div>
    <div class="file-list" hidden></div>`;
}

function fieldsHtml(fields = []) {
  return fields.map(f => {
    const id = 'f_' + f.key;
    let control = '';
    if (f.type === 'select') control = `<select id="${id}" data-key="${f.key}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${v === f.default ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    else if (f.type === 'range') control = `<div class="range-row"><input type="range" id="${id}" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.default}"><output id="${id}_out">${f.format ? f.format(f.default) : f.default}</output></div>`;
    else if (f.type === 'number') control = `<input type="number" id="${id}" data-key="${f.key}" value="${f.default ?? ''}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.step != null ? `step="${f.step}"` : ''}>`;
    else if (f.type === 'text') control = `<input type="text" id="${id}" data-key="${f.key}" value="${esc(f.default ?? '')}" placeholder="${esc(f.placeholder ?? '')}">`;
    else if (f.type === 'color') control = `<input type="color" id="${id}" data-key="${f.key}" value="${f.default || '#ffffff'}">`;
    else if (f.type === 'checkbox') control = `<label class="switch"><input type="checkbox" id="${id}" data-key="${f.key}" ${f.default ? 'checked' : ''}><span></span></label>`;
    else if (f.type === 'textarea') control = `<textarea id="${id}" data-key="${f.key}" rows="4" placeholder="${esc(f.placeholder ?? '')}">${esc(f.default ?? '')}</textarea>`;
    return `<div class="field ${f.type === 'checkbox' ? 'field-inline' : ''}"><label for="${id}" class="field-label">${esc(f.label)}${f.hint ? `<span class="field-hint">${esc(f.hint)}</span>` : ''}</label>${control}</div>`;
  }).join('');
}

function stepsHtml(steps = []) {
  return `<ol class="steps">${steps.map((s, i) => `<li><span class="step-n">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>`;
}

function previewOf(result) {
  if (result.preview === 'image' && result.url) return `<img class="result-img" src="${result.url}" alt="处理结果预览">`;
  if (result.preview === 'text') return `<pre class="result-text">${esc(result.text ?? '')}</pre>`;
  if (result.preview === 'video' && result.url) return `<video class="result-video" src="${result.url}" controls></video>`;
  if (result.preview === 'audio' && result.url) return `<audio class="result-audio" src="${result.url}" controls></audio>`;
  return `<div class="result-file">${icon('file', 40)}<div class="result-file-name">${esc(result.name)}</div><div class="result-file-size">${formatBytes(result.blob?.size)}</div></div>`;
}

/**
 * 创建一个工具。cfg:
 *  { accept, multiple, fields, run(files, values, ctx), outputName(files, values), customMount(ctx), help }
 *  run 返回 { blob, name, preview, url?, text? } 或其数组。
 */
export function createTool(cfg = {}) {
  return {
    mount(root, meta) {
      const files = [];
      let results = [];
      let busy = false;

      root.innerHTML = `<div class="tool-wrap">
        <div class="tool-grid">
          <div class="tool-col">
            ${panel('1 · 选择文件', dropzoneHtml(cfg))}
            ${cfg.fields?.length ? panel('2 · 参数设置', fieldsHtml(cfg.fields)) : ''}
            ${panel(cfg.fields?.length ? '3 · 开始处理' : '2 · 开始处理', `
              <div class="action-row">
                <button class="btn btn-primary btn-run">${icon('zap', 18)}<span>开始处理</span></button>
                <button class="btn btn-ghost btn-reset">${icon('rotate', 16)}<span>重置</span></button>
              </div>
              <div class="progress-wrap" hidden><div class="progress-track"><div class="progress-bar"></div></div><div class="progress-meta"><span class="progress-text">准备中…</span><span class="progress-pct">0%</span></div></div>
              ${cfg.help ? `<p class="tool-help">${icon('info', 15)} ${esc(cfg.help)}</p>` : ''}
            `)}
          </div>
          <div class="tool-col">
            ${panel('处理结果', `<div class="result-empty">${icon('sparkles', 34)}<p>处理结果会显示在这里</p><span>文件不会离开你的设备</span></div><div class="result-list"></div><div class="result-actions" hidden></div>`)}
            ${panel('使用步骤', stepsHtml(meta.steps))}
            <div class="privacy-note">${icon('shield', 18)}<div><strong>隐私优先</strong><span>所有处理都在浏览器本地完成，文件不会上传到任何服务器。</span></div></div>
          </div>
        </div>
      </div>`;

      const dz = $('.dropzone', root), input = $('.dz-input', root), list = $('.file-list', root);
      const runBtn = $('.btn-run', root), resetBtn = $('.btn-reset', root);
      const resultEmpty = $('.result-empty', root), resultList = $('.result-list', root), resultActions = $('.result-actions', root);
      const progWrap = $('.progress-wrap', root), progBar = $('.progress-bar', root), progText = $('.progress-text', root), progPct = $('.progress-pct', root);

      function renderFiles() {
        list.hidden = files.length === 0;
        list.innerHTML = files.map((f, i) => `<div class="file-chip" data-i="${i}">
            <span class="file-chip-name">${icon('file', 15)} ${esc(f.name)}</span>
            <span class="file-chip-size">${formatBytes(f.size)}</span>
            <button class="file-chip-del" title="移除" aria-label="移除 ${esc(f.name)}">${icon('x', 14)}</button>
          </div>`).join('');
        $$('.file-chip-del', list).forEach(b => b.onclick = e => {
          e.stopPropagation(); files.splice(+b.parentElement.dataset.i, 1); renderFiles();
        });
      }
      function addFiles(incoming) {
        const arr = [...incoming];
        if (!cfg.multiple && arr.length) files.length = 0;
        files.push(...arr);
        renderFiles();
        trackFilePick(meta.id, arr.length);
        cfg.onFilesChanged?.(files, ctx);
      }
      dz.onclick = e => { if (e.target.closest('.file-chip')) return; input.click(); };
      dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
      input.onchange = () => { addFiles(input.files); input.value = ''; };
      ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
      dz.addEventListener('drop', e => addFiles(e.dataTransfer.files));

      function values() {
        const v = {};
        $$('[data-key]', root).forEach(el => {
          const k = el.dataset.key;
          if (el.type === 'checkbox') v[k] = el.checked;
          else if (el.type === 'number' || el.type === 'range') v[k] = Number(el.value);
          else v[k] = el.value;
        });
        // 同步 range 输出显示
        $$('input[type=range][data-key]', root).forEach(el => {
          const f = cfg.fields.find(x => x.key === el.dataset.key);
          const out = document.getElementById(el.id + '_out');
          if (out && f?.format) out.textContent = f.format(Number(el.value));
        });
        Object.assign(v, cfg.extraValues?.(ctx) || {});
        return v;
      }
      $$('input[type=range][data-key]', root).forEach(el => el.oninput = () => values());

      function setProgress(pct, text) {
        progWrap.hidden = false;
        progBar.style.width = Math.max(0, Math.min(100, pct)) + '%';
        progPct.textContent = Math.round(pct) + '%';
        if (text) progText.textContent = text;
      }
      function setBusy(v, text) {
        busy = v; runBtn.disabled = v;
        runBtn.querySelector('span').textContent = v ? '处理中…' : '开始处理';
        if (!v) progWrap.hidden = true;
        if (text) setProgress(0, text);
      }
      const ctx = {
        root, meta, files, progress: setProgress, log: t => setProgress(0, t),
        values, toast, addFiles,
        // 供自定义工具挂载交互区域
        uploadBody: list.parentElement,
        resultBody: resultList.parentElement,
        controlsBody: $('.btn-run', root).closest('.panel-body'),
        // 供工具在 run 中生成 Blob URL 预览
        makeUrl: b => URL.createObjectURL(b),
      };

      function revokeResults() { results.forEach(r => { if (r.url?.startsWith('blob:')) URL.revokeObjectURL(r.url); }); }

      function renderResults() {
        revokeResults();
        for (const r of results) if (!r.url && r.blob) r.url = URL.createObjectURL(r.blob);
        resultEmpty.hidden = results.length > 0;
        resultList.hidden = results.length === 0;
        resultList.innerHTML = results.map((r, i) => `<div class="result-card">
            <div class="result-preview">${previewOf(r)}</div>
            <div class="result-info"><div class="result-name">${esc(r.name)}</div><div class="result-meta">${formatBytes(r.blob?.size)}</div></div>
            <div class="result-dl"><button class="btn btn-primary btn-sm" data-dl="${i}">${icon('download', 15)} 下载</button></div>
          </div>`).join('');
        resultActions.hidden = results.length < 2;
        $$('[data-dl]', resultList).forEach(b => b.onclick = () => { const r = results[+b.dataset.dl]; download(r.blob, r.name); trackDownload(meta.id); });
      }

      if (cfg.customMount) cfg.customMount(ctx);

      runBtn.onclick = async () => {
        if (busy) return;
        if (!files.length) return toast('请先选择文件', 'warn');
        setBusy(true, '正在处理…');
        const t0 = performance.now();
        try {
          const v = values();
          const out = await cfg.run(files, v, ctx);
          results = (Array.isArray(out) ? out : [out]).filter(Boolean);
          if (!results.length) throw new Error('没有生成任何结果');
          if (!results.every(r => r.name)) {
            const base = cfg.outputName ? cfg.outputName(files, v) : baseName(files[0].name);
            results.forEach((r, i) => { if (!r.name) r.name = `${base}-${i + 1}.${r.ext || 'bin'}`; });
          }
          renderResults();
          setProgress(100, '处理完成');
          trackRun(meta.id, true, performance.now() - t0);
          toast('处理完成，可以下载了', 'ok');
        } catch (err) {
          console.error(err);
          toast(err?.message || '处理失败，请重试', 'error', 5000);
          trackRun(meta.id, false, performance.now() - t0);
        } finally { setBusy(false); }
      };

      resetBtn.onclick = () => {
        files.length = 0; results = []; revokeResults(); renderFiles(); renderResults();
        $$('[data-key]', root).forEach(el => { const f = cfg.fields?.find(x => x.key === el.dataset.key); if (!f) return;
          if (el.type === 'checkbox') el.checked = !!f.default;
          else el.value = f.default ?? '';
        });
        values(); toast('已重置', 'info', 1500);
      };

      renderFiles(); renderResults();
    },
  };
}
