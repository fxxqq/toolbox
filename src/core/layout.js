/** 全站共享的页头、页脚与交互（下拉菜单、深色模式、移动端菜单）。 */
import { CATEGORIES, TOOLS, toolUrl, toolsOf, SITE } from '../data/tools.js';
import { icon } from './icons.js';
import { $ } from './utils.js';
import { track } from './analytics.js';

export function headerHtml(base = '', active = '') {
  const nav = CATEGORIES.map(c => `
    <div class="nav-item has-drop ${active === c.id ? 'active' : ''}">
      <button class="nav-link" aria-haspopup="true" aria-expanded="false">${c.name} ${icon('chevron-down', 14)}</button>
      <div class="nav-drop" role="menu">
        <div class="drop-head">${icon(c.icon, 16)} ${c.name}</div>
        ${toolsOf(c.id).map(t => `<a class="drop-item" role="menuitem" href="${base}${toolUrl(t)}" data-tool="${t.id}">
          <span class="drop-ic">${icon(t.icon, 18)}</span>
          <span class="drop-txt"><strong>${t.name}</strong><small>${t.short}</small></span>
        </a>`).join('')}
      </div>
    </div>`).join('');
  return `<header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${base}index.html" aria-label="ToolBox 首页">
        <span class="brand-mark">${icon('sparkles', 20)}</span><span class="brand-name">Tool<span>Box</span></span>
      </a>
      <nav class="main-nav" aria-label="主导航">
        <a class="nav-link ${active === 'home' ? 'active' : ''}" href="${base}index.html">首页</a>
        ${nav}
        <a class="nav-link" href="${base}index.html#all-tools">探索更多 ${icon('chevron-down', 14)}</a>
      </nav>
      <div class="header-actions">
        <button class="icon-btn theme-toggle" title="切换主题" aria-label="切换深色模式">${icon('moon', 19)}</button>
        <a class="icon-btn" href="https://github.com/fxxqq/toolbox" target="_blank" rel="noopener" title="GitHub 仓库" aria-label="GitHub 仓库">${icon('github', 19)}</a>
        <button class="icon-btn menu-toggle" aria-label="打开菜单">${icon('menu', 21)}</button>
      </div>
    </div>
  </header>`;
}

export function footerHtml(base = '') {
  return `<footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-brand"><a class="brand" href="${base}index.html"><span class="brand-mark">${icon('sparkles', 18)}</span><span class="brand-name">Tool<span>Box</span></span></a>
        <p>免费、私密、好用的在线工具箱。文件只在你的浏览器本地处理。</p></div>
      <div class="footer-links">
        <div><h4>图片处理</h4>${toolsOf('image').slice(0, 5).map(t => `<a href="${base}${toolUrl(t)}">${t.name}</a>`).join('')}</div>
        <div><h4>文件处理</h4>${toolsOf('file').slice(0, 5).map(t => `<a href="${base}${toolUrl(t)}">${t.name}</a>`).join('')}</div>
        <div><h4>视频处理</h4>${toolsOf('video').slice(0, 5).map(t => `<a href="${base}${toolUrl(t)}">${t.name}</a>`).join('')}</div>
      </div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ToolBox · 本地处理，隐私优先</span><span>Made with ❤ for creators</span></div>
  </footer>`;
}

export function mountLayout() {
  // 主题
  const saved = localStorage.getItem('tb-theme');
  if (saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.dataset.theme = 'dark';
  const themeBtn = $('.theme-toggle');
  const syncThemeIcon = () => { if (themeBtn) themeBtn.innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 19); };
  syncThemeIcon();
  themeBtn?.addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (dark) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = 'dark';
    localStorage.setItem('tb-theme', dark ? 'light' : 'dark'); syncThemeIcon();
    track('theme_toggle', { to: dark ? 'light' : 'dark' });
  });

  // 下拉菜单（支持 hover 与键盘 focus）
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
}
