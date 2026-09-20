import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public-production');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const reference = '\n<script src="/environment-guard.js"></script>\n';
const pages = ['index.html', 'pricing.html', 'cases.html', 'contact.html', '404.html'];
for (const file of pages) {
  const original = read(file);
  const built = read('public-production/' + file);
  assert.equal(built.split(reference).length, 2, 'Exactly one external guard: ' + file);
  assert.equal(built.replace(reference, ''), original, 'Preserve original HTML: ' + file);
  assert.equal((built.match(/<div[ >]/g) || []).length, (built.match(/<\/div>/g) || []).length,
    'Balanced div tags: ' + file);
  if (file !== '404.html') {
    assert(!/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(built));
    const canonical = built.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i);
    assert(canonical && new URL(canonical[1]).origin === 'https://jiduos.cn', 'Canonical: ' + file);
  }
}
const css = read('enhance.css');
assert.equal((css.match(/{/g) || []).length, (css.match(/}/g) || []).length, 'Balanced CSS braces');
const robots = read('public-production/robots.txt');
assert.equal(robots, read('robots.txt'), 'Preserve formal robots');
assert(!/^Disallow:\s*\/\s*$/mi.test(robots), 'No global crawl ban');
assert(robots.includes('Sitemap: https://jiduos.cn/sitemap.xml'));
const sitemap = read('public-production/sitemap.xml');
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert.deepEqual(locations, ['https://jiduos.cn/', 'https://jiduos.cn/pricing',
  'https://jiduos.cn/cases', 'https://jiduos.cn/contact']);
const headers = read('public-production/_headers');
assert.equal(headers, 'https://:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n\n'
  + 'https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n');
// Model the two documented host-placeholder rules; live pages.dev headers are tested separately.
const rules = [...headers.matchAll(/^https:\/\/([^/]+)\/\*/gm)].map(m =>
  new RegExp('^' + m[1].split('.').map(s => s.startsWith(':') ? '[^./]+' : s).join('\\.') + '$'));
for (const [host, expected] of [['jiduos-production.pages.dev', true],
  ['release.jiduos-production.pages.dev', true], ['jiduos-preview.pages.dev', true],
  ['jiduos.cn', false], ['www.jiduos.cn', false], ['jiduos-production.pages.dev.example.com', false]]) {
  assert.equal(rules.some(r => r.test(host)), expected, 'Header scope: ' + host);
}
assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(out, 'LDR_LLL1_0.png'))).digest('hex'),
  '140c55bd97c21b9b22008d7054b492333fec67fbfc1a1b266e5b0209b647eed4');
const guard = read('_production/environment-guard.js');
assert.equal(guard, read('public-production/environment-guard.js'));
const cases = [
  ['jiduos-production.pages.dev', true], ['release.jiduos-production.pages.dev', true],
  ['jiduos-preview.pages.dev', true], ['release.jiduos-preview.pages.dev', true],
  ['localhost', true], ['127.0.0.1', true], ['jiduos.cn', false], ['www.jiduos.cn', false],
  ['jiduos-production.pages.dev.example.com', false], ['eviljiduos-production.pages.dev', false]
];
for (const [hostname, isolate] of cases) {
  const inserted = [];
  class Node {
    insertBefore(node, ref) { inserted.push({ self: this, node, ref }); return node; }
    appendChild(node) { inserted.push({ self: this, node }); return node; }
  }
  const before = Node.prototype.insertBefore;
  const append = Node.prototype.appendChild;
  const context = { Node, URL, window: { location: { hostname } }, document: { baseURI: `https://${hostname}/` } };
  vm.runInNewContext(guard, context);
  const container = new Node();
  const script = src => ({ nodeType: 1, tagName: 'SCRIPT', getAttribute: () => src });
  const analytics = script('https://hm.baidu.com/hm.js?candidate-check');
  assert.equal(container.insertBefore(analytics, null), analytics);
  container.appendChild(analytics);
  const ordinary = script('/ordinary.js');
  assert.equal(container.insertBefore(ordinary, null), ordinary);
  container.appendChild(ordinary);
  const element = { nodeType: 1, tagName: 'DIV' };
  container.appendChild(element);
  assert.equal(inserted.length, isolate ? 3 : 5, 'Analytics scope: ' + hostname);
  assert(inserted.every(entry => entry.self === container));
  if (!isolate) {
    assert.equal(Node.prototype.insertBefore, before, 'No formal-domain prototype patch');
    assert.equal(Node.prototype.appendChild, append, 'No formal-domain prototype patch');
  }
}
for (const forbidden of ['AGENTS.md', 'CLAUDE.md', 'findings.md', 'progress.md', 'task_plan.md',
  'package.json', 'package-lock.json', '_config.yml', 'CNAME', '.git', '_preview', '_production', 'node_modules']) {
  assert(!fs.existsSync(path.join(out, forbidden)), 'Internal file not published: ' + forbidden);
}
console.log(JSON.stringify({ candidateChecks: 'passed', originalHtmlPreserved: 5,
  analyticsHostCases: cases.length, headerHostCases: 6, formalDomainNotPatched: true,
  domainBindingAuthorized: false }));
