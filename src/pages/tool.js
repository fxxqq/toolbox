/** 工具页外壳：面包屑、标题、信任标识、工具主体、使用技巧、相关推荐与 FAQ。 */
import { CATEGORIES, TOOLS, toolUrl, toolsOf, rankOf } from '../data/tools.js';
import { icon } from '../core/icons.js';
import { $, esc } from '../core/utils.js';
import { headerHtml, footerHtml, mountLayout } from '../core/layout.js';
import { trackToolView } from '../core/analytics.js';

function rememberRecent(id) {
  try {
    const arr = JSON.parse(localStorage.getItem('qy-recent') || '[]').filter(x => typeof x === 'string');
    const next = [id, ...arr.filter(x => x !== id)].slice(0, 8);
    localStorage.setItem('qy-recent', JSON.stringify(next));
  } catch (_) { /* 隐私模式禁用 storage 时忽略 */ }
}

export function mountToolPage(tool, impl) {
  const cat = CATEGORIES.find(c => c.id === tool.cat);
  const related = toolsOf(tool.cat).filter(t => t.id !== tool.id).slice(0, 4);
  const rank = rankOf[tool.id] || 1;
  const tips = tool.tips || [];
  const app = document.getElementById('app');

  document.title = `${tool.name} - 在线${tool.name}工具 | 青柚工具`;
  rememberRecent(tool.id);

  app.innerHTML = headerHtml('../', tool.cat) + `<main class="tool-page">
    <nav class="breadcrumb" aria-label="面包屑">
      <a href="../index.html">${icon('home', 14)} 首页</a><span>/</span>
      <a href="../index.html#cat-${cat.id}">${cat.name}</a><span>/</span>
      <span>${esc(tool.name)}</span>
    </nav>

    <div class="tool-heading">
      <span class="tool-heading-ic cat-${tool.cat}">${icon(tool.icon, 30)}</span>
      <div class="tool-heading-main">
        <div class="tool-heading-tags">
          <span class="tag-pill cat-${tool.cat}">${cat.name}</span>
          <span class="tag-pill rank-pill">${icon('flame', 12)} 人气 #${rank}</span>
          <span class="tag-pill local-pill">${icon('lock', 12)} 本地处理</span>
        </div>
        <h1>${esc(tool.name)}</h1>
        <p>${esc(tool.desc)}</p>
      </div>
    </div>

    <div id="toolRoot"></div>

    ${tips.length ? `<section class="section tool-tips-section">
      <div class="section-head"><h2>${icon('lightbulb', 21)} 使用技巧</h2><p>做对这几步，效果和速度都会更好</p></div>
      <div class="tips-grid">${tips.map((s, i) => `<div class="tip-card"><span class="tip-n">${String(i + 1).padStart(2, '0')}</span><p>${esc(s)}</p></div>`).join('')}</div>
    </section>` : ''}

    <section class="section related-section">
      <div class="section-head"><h2>同类工具</h2><p>按使用频率推荐，你可能还需要这些</p></div>
      <div class="tool-grid compact">${related.map(t => `<a class="tool-card" href="${toolUrl(t)}">
        <span class="tc-rank">${String(rankOf[t.id] || '').padStart(2, '0')}</span>
        <span class="tc-ic cat-${t.cat}">${icon(t.icon, 20)}</span>
        <span class="tc-body"><strong>${t.name}</strong><small>${t.short}</small></span>
        <span class="tc-arrow">${icon('arrow-right', 16)}</span>
      </a>`).join('')}</div>
    </section>

    <section class="section tool-faq-section">
      <div class="section-head"><h2>常见问题</h2></div>
      <div class="faq-list">${tool.faq.map(([q, a]) => `<details><summary>${esc(q)}<span>${icon('chevron-down', 18)}</span></summary><p>${esc(a)}</p></details>`).join('')}</div>
    </section>
  </main>` + footerHtml('../');

  mountLayout();
  impl.mount($('#toolRoot'), tool);
  trackToolView(tool.id);
}
