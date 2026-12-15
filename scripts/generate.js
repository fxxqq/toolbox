/**
 * 从 src/data/tools.js 生成：
 *   1) 25 个独立工具页 HTML（每页独立 title/description/OG/JSON-LD）
 *   2) 首页 index.html
 *   3) public/sitemap.xml
 * 保持单一数据源，新增工具只需改 tools.js 后重新 generate。
 */
import { TOOLS, CATEGORIES, SITE, toolUrl, toolsOf } from '../src/data/tools.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const abs = p => SITE.url.replace(/\/$/, '') + '/' + p;

const ANALYTICS = `<script>
(function(){
  var GA_ID = ${JSON.stringify(SITE.gaId)};
  var UMAMI_ID = ${JSON.stringify(SITE.umamiId)};
  var UMAMI_HOST = ${JSON.stringify(SITE.umamiHost)};
  if (GA_ID && GA_ID.indexOf('XXXX') === -1) {
    var s=document.createElement('script'); s.async=1; s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID; document.head.appendChild(s);
    window.dataLayer=window.dataLayer||[]; window.gtag=function(){dataLayer.push(arguments);};
    window.gtag('js',new Date()); window.gtag('config',GA_ID,{anonymize_ip:true});
  }
  if (UMAMI_ID && UMAMI_ID.indexOf('REPLACE') === -1) {
    var u=document.createElement('script'); u.async=1; u.defer=1;
    u.src=UMAMI_HOST.replace(/\\/$/,'')+'/script.js';
    u.setAttribute('data-website-id',UMAMI_ID);
    document.head.appendChild(u);
  }
  window.tbTrack=function(name,params){
    try{ if(window.gtag) window.gtag('event',name,params||{}); }catch(e){}
    try{ if(window.umami&&window.umami.track) window.umami.track(name,params||{}); }catch(e){}
  };
})();
</script>`;

const JSONLD_HOME = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: SITE.name, url: SITE.url, description: SITE.desc, inLanguage: 'zh-CN',
      potentialAction: { '@type': 'SearchAction', target: SITE.url + '?q={search_term_string}', 'query-input': 'required name=search_term_string' } },
    { '@type': 'Organization', name: SITE.name, url: SITE.url },
  ],
};

function toolJsonLd(t) {
  const url = abs(toolUrl(t));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'SoftwareApplication', name: t.name + ' - ' + SITE.name, applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any', url, description: t.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
        featureList: t.short },
      { '@type': 'HowTo', name: '如何使用' + t.name, description: t.desc,
        step: t.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s })) },
      { '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q,
        acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首页', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: CATEGORIES.find(c => c.id === t.cat).name, item: SITE.url + '#cat-' + t.cat },
        { '@type': 'ListItem', position: 3, name: t.name, item: url },
      ] },
    ],
  };
}

function meta({ title, description, keywords, canonical, jsonld, bodyAttrs = '' }) {
  const favicon = bodyAttrs.includes('data-page="home"') ? './favicon.svg' : '../favicon.svg';
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0f9d8a">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="keywords" content="${esc(keywords)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="zh-CN" href="${esc(canonical)}">
<link rel="icon" type="image/svg+xml" href="${favicon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
${SITE.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsenseClient}" crossorigin="anonymous"></script>\n` : ''}${ANALYTICS}
</head>
<body ${bodyAttrs}>
<div id="app"></div>
<noscript><div style="padding:40px;text-align:center;font-family:sans-serif">本工具需要 JavaScript 才能运行，请在浏览器中启用 JavaScript。</div></noscript>
<script type="module" src="/src/main.js"></script>
</body>
</html>
`;
}

// 首页
writeFileSync(resolve(root, 'index.html'), meta({
  title: SITE.title,
  description: SITE.desc,
  keywords: '青柚工具,在线工具箱,图片压缩,图片格式转换,PDF转Word,视频转GIF,本地处理,免费在线工具,文件不上传',
  canonical: SITE.url,
  jsonld: JSONLD_HOME,
  bodyAttrs: 'data-page="home"',
}));

// 工具页
mkdirSync(resolve(root, 'tools'), { recursive: true });
for (const t of TOOLS) {
  const title = `${t.name} - 在线${t.name}工具 | ${SITE.name}`;
  writeFileSync(resolve(root, toolUrl(t)), meta({
    title,
    description: t.desc,
    keywords: t.kw,
    canonical: abs(toolUrl(t)),
    jsonld: toolJsonLd(t),
    bodyAttrs: `data-page="tool" data-tool="${t.id}"`,
  }));
}

// sitemap
const now = new Date().toISOString().slice(0, 10);
const urls = [SITE.url, ...TOOLS.map(t => abs(toolUrl(t)))];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>${u === SITE.url ? '1.0' : '0.8'}</priority></url>`).join('\n') +
  `\n</urlset>\n`;
writeFileSync(resolve(root, 'public/sitemap.xml'), sitemap);

console.log(`Generated ${TOOLS.length + 1} pages + sitemap.xml`);
