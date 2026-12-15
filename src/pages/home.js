/** 首页：Hero 搜索 + 分类卡片 + 25 工具网格（本地即时筛选）。 */
import { CATEGORIES, TOOLS, toolUrl, toolsOf, SITE } from '../data/tools.js';
import { icon } from '../core/icons.js';
import { $, $$, esc } from '../core/utils.js';
import { headerHtml, footerHtml, mountLayout } from '../core/layout.js';
import { track } from '../core/analytics.js';

function catCard(c) {
  const list = toolsOf(c.id);
  return `<a class="cat-card cat-${c.id}" href="#cat-${c.id}">
    <div class="cat-card-top"><span class="cat-ic">${icon(c.icon, 26)}</span><span class="cat-count">${list.length} 个工具</span></div>
    <h3>${c.name}</h3><p>${c.desc}</p>
    <div class="cat-tags">${list.slice(0, 4).map(t => `<span>${esc(t.name)}</span>`).join('')}</div>
    <div class="cat-go">查看全部 ${icon('arrow-right', 16)}</div>
  </a>`;
}

function toolCard(t) {
  const c = CATEGORIES.find(x => x.id === t.cat);
  return `<a class="tool-card" href="${toolUrl(t)}" data-id="${t.id}" data-cat="${t.cat}" data-search="${esc((t.name + ' ' + t.short + ' ' + t.kw).toLowerCase())}">
    <span class="tc-ic cat-${t.cat}">${icon(t.icon, 22)}</span>
    <span class="tc-body"><strong>${t.name}</strong><small>${t.short}</small></span>
    <span class="tc-arrow">${icon('arrow-right', 17)}</span>
  </a>`;
}

export function mountHome() {
  const app = document.getElementById('app');
  const features = [
    ['shield', '隐私优先', '文件只在浏览器本地处理，不上传服务器，敏感资料也安心。'],
    ['zap', '即开即用', '无需注册、无需安装，打开网页就能用，随时随地高效工作。'],
    ['sparkles', '完全免费', '25 个工具全部免费开放，无隐藏收费、无次数限制。'],
    ['refresh', '持续更新', '根据反馈不断新增工具、优化算法，体验越来越好。'],
  ];
  const faqs = [
    ['文件会被上传到服务器吗？', '不会。所有图片、文档和视频都在你的浏览器本地处理，我们不会接收或存储你的文件。'],
    ['需要注册或付费吗？', '完全不需要。所有工具免费、免注册，打开即用。'],
    ['视频处理为什么第一次比较慢？', '视频引擎（FFmpeg）约 30MB，首次使用需要下载并缓存，之后会快很多。文件全程不上传。'],
    ['支持手机使用吗？', '支持。网站响应式适配桌面和手机，图片、文档类工具在手机上也能正常使用。'],
  ];

  app.innerHTML = headerHtml('', 'home') + `<main class="home-page">
    <section class="hero">
      <div class="hero-blob b1"></div><div class="hero-blob b2"></div>
      <div class="hero-inner">
        <div class="hero-badge">${icon('sparkles', 15)} 25 个免费工具 · 本地处理 · 隐私安全</div>
        <h1>选择您需要的工具，<br><span>开始高效工作</span></h1>
        <p class="hero-sub">图片、文档、视频一站式处理。无需上传，保护隐私，即开即用。</p>
        <div class="hero-search">
          ${icon('search', 20)}
          <input id="heroSearch" type="search" placeholder="搜索工具，例如：压缩、抠图、PDF 转 Excel…" aria-label="搜索工具" autocomplete="off">
          <button class="btn btn-primary" id="heroSearchBtn">搜索</button>
        </div>
        <div class="hero-stats">
          <div><strong>${TOOLS.length}</strong><span>实用工具</span></div>
          <div><strong>0</strong><span>文件上传</span></div>
          <div><strong>100%</strong><span>本地处理</span></div>
          <div><strong>免费</strong><span>无隐藏收费</span></div>
        </div>
      </div>
    </section>

    <section class="section" id="categories">
      <div class="section-head"><h2>按类别浏览</h2><p>三大类别，覆盖日常处理需求</p></div>
      <div class="cat-grid">${CATEGORIES.map(catCard).join('')}</div>
    </section>

    <section class="section" id="all-tools">
      <div class="section-head"><h2>全部工具 <span class="count-pill">${TOOLS.length}</span></h2><p>点击即可使用，所有处理都在本地完成</p></div>
      <div class="filter-bar">
        <div class="filter-tabs">
          <button class="tab active" data-cat="all">全部</button>
          ${CATEGORIES.map(c => `<button class="tab" data-cat="${c.id}">${c.name}</button>`).join('')}
        </div>
        <div class="filter-search">${icon('search', 17)}<input id="toolSearch" type="search" placeholder="筛选工具…" aria-label="筛选工具"></div>
      </div>
      ${CATEGORIES.map(c => `<div class="tool-group" id="cat-${c.id}"><h3>${icon(c.icon, 18)} ${c.name}<span>${toolsOf(c.id).length} 个</span></h3><div class="tool-grid">${toolsOf(c.id).map(toolCard).join('')}</div></div>`).join('')}
      <div class="no-result" hidden>${icon('search', 36)}<h3>没有找到相关工具</h3><p>换个关键词试试，或浏览全部工具。</p><button class="btn btn-ghost btn-clear">查看全部工具</button></div>
    </section>

    <section class="section features-section">
      <div class="section-head"><h2>为什么选择 ToolBox</h2></div>
      <div class="feature-grid">${features.map(([ic, title, desc]) => `<div class="feature-card"><span class="feature-ic">${icon(ic, 24)}</span><h3>${title}</h3><p>${desc}</p></div>`).join('')}</div>
    </section>

    <section class="section faq-section">
      <div class="section-head"><h2>常见问题</h2></div>
      <div class="faq-list">${faqs.map(([q, a]) => `<details><summary>${q}<span>${icon('chevron-down', 18)}</span></summary><p>${a}</p></details>`).join('')}</div>
    </section>
  </main>` + footerHtml('');

  mountLayout();

  // 搜索与筛选
  const cards = $$('.tool-card');
  const groups = $$('.tool-group');
  const noResult = $('.no-result');
  const qInput = $('#toolSearch'), heroInput = $('#heroSearch');
  let activeCat = 'all';

  function apply() {
    const q = (qInput.value || '').trim().toLowerCase();
    cards.forEach(card => {
      const okCat = activeCat === 'all' || card.dataset.cat === activeCat;
      const okQ = !q || card.dataset.search.includes(q);
      card.hidden = !(okCat && okQ);
    });
    const visible = cards.filter(c => !c.hidden).length;
    groups.forEach(g => {
      const any = $$('.tool-card', g).some(c => !c.hidden);
      g.hidden = !any;
    });
    noResult.hidden = visible > 0;
    track('tool_filter', { cat: activeCat, q: q || '(empty)', results: visible });
  }
  $$('.filter-tabs .tab').forEach(tab => tab.onclick = () => {
    $$('.filter-tabs .tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active'); activeCat = tab.dataset.cat; apply();
  });
  qInput.oninput = apply;
  $('#heroSearchBtn').onclick = () => {
    qInput.value = heroInput.value;
    document.getElementById('all-tools').scrollIntoView({ behavior: 'smooth' });
    apply();
  };
  heroInput.onkeydown = e => { if (e.key === 'Enter') $('#heroSearchBtn').click(); };
  $('.btn-clear').onclick = () => {
    qInput.value = ''; heroInput.value = ''; activeCat = 'all';
    $$('.filter-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.cat === 'all'));
    apply();
  };
  $$('.tool-card').forEach(c => c.addEventListener('click', () => track('tool_click', { tool_id: c.dataset.id, from: 'home' })));
  $$('.cat-card').forEach(c => c.addEventListener('click', () => track('category_click', { cat: c.id })));
}
