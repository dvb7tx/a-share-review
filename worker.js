/**
 * A股复盘 · 行情中转 Cloudflare Worker
 * 作用：浏览器(github.io 静态站) -> 本 Worker -> 新浪行情 hq.sinajs.cn
 * 解决两件事：① 补 Referer 头（新浪要求）；② 给浏览器返回 CORS 允许头。
 * 部署：Cloudflare Dashboard -> Workers & Pages -> Create worker -> 粘贴本文件 -> Deploy。
 * 上线后把 Worker 地址（如 https://a-share-proxy.xxx.workers.dev）填回网页的“中转地址”。
 */
const UPSTREAM = 'https://hq.sinajs.cn';
// 允许访问本中转的网页来源；留 '' 表示不校验来源（仅自用、且数据为公开行情时可接受）。
const ALLOW_ORIGIN = '';

const cors = {
  'Access-Control-Allow-Origin': ALLOW_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Accept',
};

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    // 网页请求形式：/hq?list=sh000001,sz399001,sh600519
    if (url.pathname.replace(/\/$/, '') === '/hq') {
      const list = url.searchParams.get('list') || 'sh000001,sz399001,sz399006';
      const upstream = `${UPSTREAM}/list=${list}`;
      const resp = await fetch(upstream, {
        headers: {
          'Referer': 'https://finance.sina.com.cn/',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });
      const body = await resp.text();
      return new Response(body, {
        status: 200,
        headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }

    // 健康检查
    if (url.pathname.replace(/\/$/, '') === '/' || url.pathname === '/health') {
      return new Response('ok', { headers: cors });
    }
    return new Response('not found', { status: 404, headers: cors });
  },
};
