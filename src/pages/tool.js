/** 工具页外壳：面包屑、标题、工具主体、相关推荐与 FAQ。 */
import { CATEGORIES, toolUrl, toolsOf } from '../data/tools.js';
import { icon } from '../core/icons.js';
import { $, esc } from '../core/utils.js';
import { headerHtml, footerHtml, mountLayout } from '../core/layout.js';
import { trackToolView } from '../core/analytics.js';

export function mountToolPage(tool, impl) {
  const cat = CATEGORIES.find(c => c.id === tool.cat);
  const related = toolsOf(tool.cat).filter(t => t.id !== tool.id).slice(0, 4);
  const app = document.getElementById('app');

  app.innerHTML = headerHtml('../', tool.cat) + `<main class="tool-page">
    <nav class="breadcrumb" aria-label="面包屑">
      <a href="../index.html">${icon('home', 14)} 首页</a><span>/</span>
      <a href="../index.html#cat-${cat.id}">${cat.name}</a><span>/</span>
      <span>${esc(tool.name)}</span>
    </nav>

    <div class="tool-heading">
      <span class="tool-heading-ic cat-${tool.cat}">${icon(tool.icon, 30)}</span>
      <div><h1>${esc(tool.name)}</h1><p>${esc(tool.desc)}</p></div>
    </div>

    <div id="toolRoot"></div>

    <section class="section related-section">
      <div class="section-head"><h2>相关工具</h2><p>你可能还需要这些 ${cat.name}工具</p></div>
      <div class="tool-grid compact">${related.map(t => `<a class="tool-card" href="${toolUrl(t)}">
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
