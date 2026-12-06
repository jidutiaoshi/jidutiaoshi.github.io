const CACHE = 'jiduos-v3';

/* 离线兜底页：断网时不再只显示 "Offline" 三个字 */
const OFFLINE_HTML = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1">'
  + '<title>离线 | JiduOS 电竞优化</title>'
  + '<style>html,body{margin:0;height:100%;background:#030609;color:#c0c8d4;'
  + 'font-family:Inter,-apple-system,"Microsoft YaHei",sans-serif;'
  + 'display:flex;align-items:center;justify-content:center;text-align:center}'
  + '.box{max-width:340px;padding:32px 24px}'
  + '.dot{width:44px;height:44px;border-radius:50%;margin:0 auto 20px;'
  + 'background:linear-gradient(135deg,#00a8d8,#0078b0);box-shadow:0 0 32px rgba(0,200,255,.35)}'
  + 'h1{font-size:20px;color:#e8f4ff;margin:0 0 10px;font-weight:700}'
  + 'p{font-size:13px;line-height:1.9;color:#8fa6b8;margin:0 0 22px}'
  + 'a{display:inline-block;padding:12px 26px;border-radius:10px;text-decoration:none;'
  + 'font-size:14px;font-weight:700;color:#fff;'
  + 'background:linear-gradient(135deg,#0072a8,#00628f);'
  + 'box-shadow:0 6px 24px rgba(0,120,180,.35)}'
  + 'small{display:block;margin-top:18px;font-size:11px;color:#5c6b7d;letter-spacing:1px}'
  + '</style></head><body><div class="box"><div class="dot"></div>'
  + '<h1>当前处于离线状态</h1>'
  + '<p>网络连接似乎断开了。<br>恢复网络后重新加载即可继续浏览 JiduOS 官网。</p>'
  + '<a href="/">重新加载</a><small>jiduos.cn</small></div></body></html>';

function offlineResponse() {
  return new Response(OFFLINE_HTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

self.addEventListener('install', e => {
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => {
    return Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  /* 导航请求（页面本身）：网络优先，断网回离线页 */
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request).then(cached => cached || offlineResponse()))
    );
    return;
  }

  /* 静态资源：缓存优先，网络补新，断网回缓存 */
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => offlineResponse());
    })
  );
});
