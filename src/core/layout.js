/** 青柚工具 · 全站共享页头、页脚、下拉菜单、主题切换与快捷键面板。 */
import { CATEGORIES, TOOLS, toolUrl, toolsOf, SITE } from '../data/tools.js';
import { icon } from './icons.js';
import { $ } from './utils.js';
import { track } from './analytics.js';

const SHORTCUTS = [
  ['/', '回到首页并聚焦搜索框'],
  ['?', '打开这份快捷键面板'],
  ['Ctrl / ⌘ + Enter', '在工具页立即开始处理'],
  ['Esc', '关闭弹层 / 清空搜索'],
  ['拖拽文件', '直接拖进上传区，支持多次追加'],
];

export function headerHtml(base = '', active = '') {
  const nav = CATEGORIES.map(c => `
    <div class="nav-item has-drop ${active === c.id ? 'active' : ''}">
      <button class="nav-link" aria-haspopup="true" aria-expanded="false">${c.name} ${icon('chevron-down', 14)}</button>
      <div class="nav-drop" role="menu">
        <div class="drop-head">${icon(c.icon, 16)} ${c.name}<span>${toolsOf(c.id).length} 个工具</span></div>
        <div class="drop-grid">
          ${toolsOf(c.id).map(t => `<a class="drop-item" role="menuitem" href="${base}${toolUrl(t)}" data-tool="${t.id}">
            <span class="drop-ic">${icon(t.icon, 18)}</span>
            <span class="drop-txt"><strong>${t.name}</strong><small>${t.short}</small></span>
          </a>`).join('')}
        </div>
      </div>
    </div>`).join('');
  return `<header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${base}index.html" aria-label="${SITE.name} 首页">
        <span class="brand-mark">${icon('citrus', 22)}</span>
        <span class="brand-text"><span class="brand-name">青柚<span>工具</span></span><small>QINGYOU TOOLS</small></span>
      </a>
      <nav class="main-nav" aria-label="主导航">
        <a class="nav-link ${active === 'home' ? 'active' : ''}" href="${base}index.html">首页</a>
        ${nav}
        <a class="nav-link nav-all" href="${base}index.html#all-tools">全部工具</a>
      </nav>
      <div class="header-actions">
        <button class="icon-btn shortcut-toggle" title="快捷键 (?)" aria-label="查看快捷键">${icon('keyboard', 19)}</button>
        <button class="icon-btn theme-toggle" title="切换浅色/深色" aria-label="切换深色模式">${icon('moon', 19)}</button>
        <a class="icon-btn" href="https://github.com/fxxqq/toolbox" target="_blank" rel="noopener" title="GitHub 仓库" aria-label="GitHub 仓库">${icon('github', 19)}</a>
        <button class="icon-btn menu-toggle" aria-label="打开菜单">${icon('menu', 21)}</button>
      </div>
    </div>
  </header>`;
}

export function footerHtml(base = '') {
  const col = cat => `<div><h4>${CATEGORIES.find(c => c.id === cat).name}</h4>${toolsOf(cat).slice(0, 5).map(t => `<a href="${base}${toolUrl(t)}">${t.name}</a>`).join('')}</div>`;
  return `<footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand">
        <a class="brand" href="${base}index.html"><span class="brand-mark">${icon('citrus', 20)}</span><span class="brand-text"><span class="brand-name">青柚<span>工具</span></span><small>QINGYOU TOOLS</small></span></a>
        <p>25 个常用图片、文档、视频工具收进一个页面。文件从打开到保存，都只留在你的浏览器里。</p>
        <div class="footer-trust">${icon('shield', 15)} 不上传 · 不保存 · 免注册</div>
      </div>
      <div class="footer-links">${col('image')}${col('file')}${col('video')}</div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${SITE.name} · 本地处理，文件不出设备</span><span>按 <kbd>?</kbd> 查看快捷键 · <kbd>Ctrl</kbd> + <kbd>Enter</kbd> 开始处理</span></div>
  </footer>`;
}

/** 快捷键说明弹层（全站共用，首次按 ? 或点键盘图标打开） */
function shortcutsHtml() {
  return `<div class="shortcut-modal" hidden>
    <div class="shortcut-mask" data-close></div>
    <div class="shortcut-card" role="dialog" aria-modal="true" aria-label="快捷键与使用技巧">
      <div class="shortcut-head"><h3>${icon('keyboard', 20)} 快捷键与使用技巧</h3><button class="icon-btn" data-close aria-label="关闭">${icon('x', 18)}</button></div>
      <div class="shortcut-list">${SHORTCUTS.map(([k, v]) => `<div class="shortcut-row"><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div>
      <div class="shortcut-tips">
        <strong>${icon('lightbulb', 16)} 三个小技巧</strong>
        <ul>
          <li>首页搜索同时匹配工具名、别名和用途，输入「pdf」「抠图」「gif」都能直达。</li>
          <li>多文件工具可在文件列表用上下箭头排序，结果区支持一键打包 ZIP。</li>
          <li>用过的工具会记在首页「最近使用」，下次一步直达。</li>
        </ul>
      </div>
    </div>
  </div>`;
}

export function mountLayout() {
  // 主题
  const saved = localStorage.getItem('qy-theme');
  if (saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.dataset.theme = 'dark';
  const themeBtn = $('.theme-toggle');
  const syncThemeIcon = () => { if (themeBtn) themeBtn.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 19); };
  syncThemeIcon();
  themeBtn?.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (dark) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = 'dark';
    localStorage.setItem('qy-theme', dark ? 'light' : 'dark'); syncThemeIcon();
    track('theme_toggle', { to: dark ? 'light' : 'dark' });
  });

  // 下拉菜单（hover + 键盘）
  document.querySelectorAll('.has-drop').forEach(item => {
    const btn = $('.nav-link', item);
    const open = v => { item.classList.toggle('open', v); btn.setAttribute('aria-expanded', String(v)); };
    item.addEventListener('mouseenter', () => open(true));
    item.addEventListener('mouseleave', () => open(false));
    btn.addEventListener('click', e => { e.preventDefault(); open(!item.classList.contains('open')); });
    btn.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
    item.addEventListener('focusout', e => { if (!item.contains(e.relatedTarget)) open(false); });
  });

  // 移动端菜单
  const menuBtn = $('.menu-toggle'), nav = $('.main-nav');
  menuBtn?.addEventListener('click', () => { const on = document.body.classList.toggle('nav-open'); menuBtn.setAttribute('aria-expanded', String(on)); });
  nav?.addEventListener('click', e => { if (e.target.closest('a')) document.body.classList.remove('nav-open'); });

  // 快捷键面板
  let modal = $('.shortcut-modal');
  if (!modal) { modal = document.createElement('div'); modal.innerHTML = shortcutsHtml(); document.body.appendChild(modal.firstElementChild); modal = $('.shortcut-modal'); }
  const openModal = v => { modal.hidden = !v; if (v) track('shortcut_modal', { from: 'open' }); };
  $('.shortcut-toggle')?.addEventListener('click', () => openModal(true));
  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', () => openModal(false)));

  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if (e.key === '?' && !typing) { e.preventDefault(); openModal(true); return; }
    if (e.key === 'Escape') {
      if (!modal.hidden) openModal(false);
      if (typing && tag === 'input' && e.target.type === 'search' && document.body.dataset.page === 'home') {
        e.target.value = ''; e.target.dispatchEvent(new Event('input'));
      }
    }
    if (e.key === '/' && !typing && document.body.dataset.page === 'home') {
      e.preventDefault();
      const s = $('#heroSearch');
      if (s) { s.scrollIntoView({ block: 'center', behavior: 'smooth' }); s.focus(); }
    }
  });
}
