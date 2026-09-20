/* Test-site isolation only; not a general-purpose tracker or security blocker. */
(() => {
  'use strict';
  const hostname = window.location.hostname;
  const previewProjects = ['jiduos-preview.pages.dev', 'jiduos-production.pages.dev'];
  const isPreview = previewProjects.some(host => hostname === host || hostname.endsWith('.' + host))
    || hostname === 'localhost' || hostname === '127.0.0.1';
  if (!isPreview) return;

  // The existing loader uses insertBefore; keep its adjacent navigation code intact.
  function isProductionAnalytics(node) {
    if (!node || node.nodeType !== 1 || node.tagName !== 'SCRIPT') return false;
    const source = node.getAttribute('src');
    if (!source) return false;
    try {
      return new URL(source, document.baseURI).hostname === 'hm.baidu.com';
    } catch {
      return false;
    }
  }

  for (const method of ['insertBefore', 'appendChild']) {
    const original = Node.prototype[method];
    Node.prototype[method] = function (node, ...args) {
      if (isProductionAnalytics(node)) return node;
      return Reflect.apply(original, this, [node, ...args]);
    };
  }
})();
