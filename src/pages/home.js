/** 青柚工具首页：分栏 Hero 工作台 + 最近使用 + 按使用频率排序的 25 工具网格。 */
import { CATEGORIES, TOOLS, toolUrl, toolsOf, SITE, toolById, rankOf } from '../data/tools.js';
import { icon } from '../core/icons.js';
import { $, $$, esc } from '../core/utils.js';
import { headerHtml, footerHtml, mountLayout } from '../core/layout.js';
import { track } from '../core/analytics.js';

function recentIds() {
  try {
    const arr = JSON.parse(localStorage.getItem('qy-recent') || '[]');
    return Array.isArray(arr) ? arr.filter(id => toolById[id]).slice(0, 6) : [];
  } catch (_) { return []; }
}

function catCard(c) {
  const list = toolsOf(c.id);
  return `<a class="cat-card cat-${c.id}" href="#cat-${c.id}" data-cat="${c.id}">
    <div class="cat-card-top"><span class="cat-ic">${icon(c.icon, 26)}</span><span class="cat-count">${list.length} 个工具</span></div>
    <h3>${c.name}</h3><p>${c.desc}</p>
    <div class="cat-tags">${list.slice(0, 4).map(t => `<span>${esc(t.name)}</span>`).join('')}</div>
    <div class="cat-go">进入${c.name} ${icon('arrow-right', 16)}</div>
  </a>`;
}

function toolCard(t) {
  const rank = rankOf[t.id];
  const cat = CATEGORIES.find(x => x.id === t.cat);
  return `<a class="tool-card" href="${toolUrl(t)}" data-id="${t.id}" data-cat="${t.cat}" data-rank="${rank}" data-search="${esc((t.name + ' ' + t.short + ' ' + t.kw + ' ' + cat.name + ' ' + t.desc).toLowerCase())}">
    <span class="tc-rank">${String(rank).padStart(2, '0')}</span>
    <span class="tc-ic cat-${t.cat}">${icon(t.icon, 21)}</span>
    <span class="tc-body"><strong>${t.name}</strong><small>${t.short}</small></span>
    <span class="tc-cat cat-${t.cat}">${cat.name.replace('处理', '')}</span>
    <span class="tc-arrow">${icon('arrow-right', 16)}</span>
  </a>`;
}

export function mountHome() {
  const app = document.getElementById('app');
  const features = [
    ['shield', '文件不出设备', '25 个工具全部在浏览器本地运行，不上传、不缓存你的图片和文档，敏感资料也能放心处理。'],
    ['archive', '批量队列 + 打包', '多文件逐张显示处理状态，完成后可单张下载或一键打包 ZIP，告别一个个点保存。'],
    ['keyboard', '快捷键与最近使用', '按 / 聚焦搜索、Ctrl+Enter 开始处理、? 查看快捷键；用过的工具自动记在最近使用里。'],
    ['lightbulb', '每个工具都有技巧', '不只是把功能堆在一起：每个工具页都附带使用步骤与踩坑技巧，新手也能一次上手。'],
  ];
  const faqs = [
    ['青柚工具真的不保存我的文件吗？', '是的。图片、PDF、Office 文档和视频都在你的浏览器标签页里完成处理，服务器只提供静态网页与统计脚本，接触不到文件内容。'],
    ['需要注册、登录或付费吗？', '都不需要。25 个工具全部免费开放，没有次数限制，也没有强制水印；只有你主动输入的「拼图水印文字」会出现在结果里。'],
    ['为什么第一次处理视频比较慢？', '视频工具依赖约 30MB 的 FFmpeg 引擎，首次使用需要下载并由浏览器缓存，之后再次打开会快很多；视频文件本身不会被上传。'],
    ['手机上能用吗？', '可以。页面适配桌面、平板和手机，图片压缩、格式转换、PDF 处理等在手机浏览器也能运行；视频转码对手机性能要求较高，建议用电脑。'],
    ['处理结果不满意怎么办？', '每个工具都提供可调参数与「重置」按钮，可以改参数重新处理；工具页底部的使用技巧里也写了常见问题的调法。'],
  ];

  const hot5 = TOOLS.slice(0, 5);
  const recent = recentIds().map(id => toolById[id]);

  app.innerHTML = headerHtml('', 'home') + `<main class="home-page">
    <section class="hero">
      <div class="hero-grid">
        <div class="hero-copy">
          <div class="hero-badge">${icon('citrus', 15)} ${TOOLS.length} 个本地工具 · 免注册 · 无套路</div>
          <h1>文件别上传，<br><span>就在这里就地处理</span></h1>
          <p class="hero-sub">青柚工具把图片压缩、PDF 转换、视频剪辑等 25 个高频工具装进一个网页。打开即用，处理全程只发生在你的浏览器里。</p>
          <div class="hero-search">
            ${icon('search', 20)}
            <input id="heroSearch" type="search" placeholder="搜工具或用途，例如：压缩、PDF 转 Word、抠图、GIF…" aria-label="搜索工具" autocomplete="off">
            <kbd class="search-kbd">/</kbd>
            <button class="btn btn-primary" id="heroSearchBtn">搜索</button>
          </div>
          <div class="hero-hot"><span>直接去：</span>${hot5.map(t => `<a href="${toolUrl(t)}">${t.name}</a>`).join('')}</div>
          <div class="hero-trust">
            <span>${icon('lock', 15)} 0 文件上传</span>
            <span>${icon('zap', 15)} 打开即用</span>
            <span>${icon('shield', 15)} 免费无水印</span>
          </div>
        </div>
        <aside class="hero-board" aria-label="人气工具">
          <div class="board-card">
            <div class="board-head"><span>${icon('flame', 17)} 人气工具 TOP 5</span><small>按使用频率排序</small></div>
            <div class="board-list">
              ${hot5.map((t, i) => `<a class="board-item" href="${toolUrl(t)}" data-id="${t.id}">
                <span class="board-rank">${i + 1}</span>
                <span class="board-ic cat-${t.cat}">${icon(t.icon, 18)}</span>
                <span class="board-txt"><strong>${t.name}</strong><small>${t.short}</small></span>
                ${icon('arrow-right', 15)}
              </a>`).join('')}
            </div>
            <div class="board-foot">${icon('lock', 14)} 所有文件只在当前浏览器中处理</div>
          </div>
          ${recent.length ? `<div class="recent-card">
            <div class="recent-head">${icon('clock', 15)} 最近使用 <button class="recent-clear" title="清除记录">清空</button></div>
            <div class="recent-list">${recent.map(t => `<a href="${toolUrl(t)}">${icon(t.icon, 14)} ${t.name}</a>`).join('')}</div>
          </div>` : ''}
        </aside>
      </div>
    </section>

    <section class="section" id="categories">
      <div class="section-head"><h2>按场景找工具</h2><p>三大类 25 个工具，按使用频率从高到低排好了</p></div>
      <div class="cat-grid">${CATEGORIES.map(catCard).join('')}</div>
    </section>

    <section class="section" id="all-tools">
      <div class="section-head"><h2>全部工具 <span class="count-pill">${TOOLS.length}</span></h2><p>编号越小越常用，点击卡片直接进入</p></div>
      <div class="filter-bar">
        <div class="filter-tabs">
          <button class="tab active" data-cat="all">全部</button>
          ${CATEGORIES.map(c => `<button class="tab" data-cat="${c.id}">${c.name}</button>`).join('')}
        </div>
        <div class="filter-search">${icon('search', 17)}<input id="toolSearch" type="search" placeholder="筛选工具…" aria-label="筛选工具"></div>
      </div>
      <div class="tool-grid all-grid">${TOOLS.map(toolCard).join('')}</div>
      <div class="no-result" hidden>${icon('search', 36)}<h3>没有找到相关工具</h3><p>换个关键词试试，或清空筛选查看全部 25 个工具。</p><button class="btn btn-ghost btn-clear">查看全部工具</button></div>
    </section>

    <section class="section features-section">
      <div class="section-head"><h2>为什么用青柚</h2><p>同类工具很多，我们把体验做细了一点</p></div>
      <div class="feature-grid">${features.map(([ic, title, desc]) => `<div class="feature-card"><span class="feature-ic">${icon(ic, 23)}</span><h3>${title}</h3><p>${desc}</p></div>`).join('')}</div>
    </section>

    <section class="section faq-section">
      <div class="section-head"><h2>常见问题</h2></div>
      <div class="faq-list">${faqs.map(([q, a]) => `<details><summary>${q}<span>${icon('chevron-down', 18)}</span></summary><p>${a}</p></details>`).join('')}</div>
    </section>
  </main>` + footerHtml('');

  mountLayout();

  // 最近使用清空
  $('.recent-clear')?.addEventListener('click', () => {
    localStorage.removeItem('qy-recent');
    $('.recent-card')?.remove();
  });

  // 搜索与分类筛选（统一网格，按使用频率顺序排列）
  const cards = $$('.tool-card');
  const noResult = $('.no-result');
  const qInput = $('#toolSearch'), heroInput = $('#heroSearch');
  let activeCat = 'all';

  function setTab(cat) {
    activeCat = cat;
    $$('.filter-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));
  }
  function apply(silent = false) {
    const q = (qInput.value || '').trim().toLowerCase();
    cards.forEach(card => {
      const okCat = activeCat === 'all' || card.dataset.cat === activeCat;
      const okQ = !q || card.dataset.search.includes(q);
      card.hidden = !(okCat && okQ);
    });
    const visible = cards.filter(c => !c.hidden).length;
    noResult.hidden = visible > 0;
    if (!silent) track('tool_filter', { cat: activeCat, q: q || '(empty)', results: visible });
  }
  $$('.filter-tabs .tab').forEach(tab => tab.onclick = () => { setTab(tab.dataset.cat); apply(); });
  qInput.oninput = () => apply();
  function jumpSearch() {
    const q = (heroInput.value || '').trim();
    if (!q) { document.getElementById('all-tools').scrollIntoView({ behavior: 'smooth' }); return; }
    qInput.value = q; setTab('all'); apply();
    document.getElementById('all-tools').scrollIntoView({ behavior: 'smooth' });
    qInput.focus({ preventScroll: true });
  }
  $('#heroSearchBtn').onclick = jumpSearch;
  heroInput.onkeydown = e => { if (e.key === 'Enter') jumpSearch(); };
  $('.btn-clear').onclick = () => {
    qInput.value = ''; heroInput.value = ''; setTab('all'); apply();
  };
  // 分类卡片 → 自动切到对应分类筛选
  $$('.cat-card').forEach(c => c.addEventListener('click', e => {
    e.preventDefault();
    setTab(c.dataset.cat); qInput.value = ''; apply();
    document.getElementById('all-tools').scrollIntoView({ behavior: 'smooth' });
    track('category_click', { cat: c.dataset.cat });
  }));
  $$('.tool-card, .board-item').forEach(c => c.addEventListener('click', () => track('tool_click', { tool_id: c.dataset.id, from: c.classList.contains('board-item') ? 'hero_top5' : 'home' })));

  // 面包屑/外链带 #cat-xxx 时自动筛选
  const hashCat = (location.hash || '').match(/^#cat-(image|file|video)$/);
  if (hashCat) {
    setTab(hashCat[1]); apply(true);
    setTimeout(() => document.getElementById('all-tools')?.scrollIntoView({ behavior: 'smooth' }), 60);
  }
}
