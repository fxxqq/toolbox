/** 入口：按页面类型挂载首页或对应工具（工具模块按分类按需加载）。 */
import './styles/main.css';
import './styles/tools.css';
import { mountHome } from './pages/home.js';
import { mountToolPage } from './pages/tool.js';
import { toolById } from './data/tools.js';

// 静态映射，保证 Rollup 能分析并拆分工具模块（变量 import 无法被静态分析）
const loaders = {
  image: () => import('./tools/image.js'),
  file: () => import('./tools/file.js'),
  video: () => import('./tools/video.js'),
};

async function boot() {
  const page = document.body.dataset.page;
  if (page === 'home') {
    mountHome();
  } else if (page === 'tool') {
    const id = document.body.dataset.tool;
    const tool = toolById[id];
    if (!tool) {
      document.getElementById('app').innerHTML = `<main style="padding:80px 20px;text-align:center"><h1>工具不存在</h1><a href="../index.html">返回首页</a></main>`;
    } else {
      const camel = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      try {
        const mod = await loaders[tool.cat]();
        const impl = mod[camel];
        if (impl) mountToolPage(tool, impl);
        else throw new Error('工具实现未找到：' + camel);
      } catch (err) {
        console.error(err);
        document.getElementById('app').innerHTML = `<main style="padding:80px 20px;text-align:center"><h1>工具加载失败</h1><p>${String(err.message || err)}</p><a href="../index.html">返回首页</a></main>`;
      }
    }
  }
}

boot();
