import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

// Production candidate build. Publishing this does NOT authorize domain cutover.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public-production');
const publicFiles = [
  'index.html', 'pricing.html', 'cases.html', 'contact.html', '404.html',
  'enhance.css', 'cases-data.js', 'fluid-jiduos.js', 'hero-fluid.js',
  'starfield.js', 'typing.js', 'utils.js', 'sw.js', 'version-badge.js',
  'manifest.json', 'version.json', 'sitemap.xml', 'robots.txt',
  'case-shot-1.jpg', 'case-shot-2.jpg', 'case-thermal.jpg', 'hero-shot.webp',
  'jiduLOGO-192.png', 'jiduLOGO-400.png', 'jiduLOGO-512.png', 'jiduLOGO-80.png',
  'logo-nav.png', 'qrcode-contact.png', 'qrcode-gongzhonghao.jpg',
  'LDR_LLL1_0.png', 'third-party-notices.txt',
];
const tracked = new Set(execFileSync('git', ['ls-files', '-z'], {
  cwd: root, encoding: 'utf8',
}).split('\0').filter(Boolean));
const fonts = [...tracked].filter(file => /^fonts\/[^/]+\.woff2$/.test(file)
  || file === 'fonts/fonts.css');
if (!fonts.includes('fonts/fonts.css') || fonts.length < 2) {
  throw new Error('Expected tracked font stylesheet and font assets.');
}
const files = [...publicFiles, ...fonts];
const isolationSource = '_production/environment-guard.js';
const isolationOutput = 'environment-guard.js';
if (!tracked.has(isolationSource)
  || !fs.lstatSync(path.join(root, isolationSource)).isFile()
  || fs.lstatSync(path.join(root, isolationSource)).isSymbolicLink()) {
  throw new Error('Expected a tracked, regular environment guard.');
}
for (const file of files) {
  if (!tracked.has(file)) throw new Error(`Not a tracked public file: ${file}`);
  const stat = fs.lstatSync(path.join(root, file));
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error(`Unsafe source: ${file}`);
  if (stat.size > 25 * 1024 * 1024) throw new Error(`Asset exceeds Pages limit: ${file}`);
}
if (fs.lstatSync(path.join(root, 'fonts')).isSymbolicLink()) {
  throw new Error('Refusing a symlinked fonts directory.');
}
if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) {
  throw new Error('Refusing a symlinked output directory.');
}
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of files) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
  if (file.endsWith('.html')) {
    const html = fs.readFileSync(destination, 'utf8');
    const heads = [...html.matchAll(/<head\b[^>]*>/gi)];
    if (heads.length !== 1 || html.includes(isolationOutput)) {
      throw new Error(`Unexpected production HTML structure: ${file}`);
    }
    // Only add an external reference in generated output; never rewrite inline code.
    const withIsolation = html.replace(/<head\b[^>]*>/i,
      head => `${head}\n<script src="/${isolationOutput}"></script>\n`);
    fs.writeFileSync(destination, withIsolation);
  }
}
fs.copyFileSync(path.join(root, isolationSource), path.join(output, isolationOutput));
// Only pages.dev hosts are noindex; the formal domain must not inherit test headers.
fs.writeFileSync(path.join(output, '_headers'),
  'https://:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n\n'
  + 'https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n');

// Verify the output against an explicit allowlist, not a list of guessed secrets.
const expected = new Set([...files, isolationOutput, 'robots.txt', '_headers']);
let count = 0;
function verify(directory, prefix = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    if (entry.isSymbolicLink()) throw new Error(`Unexpected output symlink: ${relative}`);
    if (entry.isDirectory()) {
      if (relative !== 'fonts') throw new Error(`Unexpected directory: ${relative}`);
      verify(path.join(directory, entry.name), relative + '/');
    } else {
      if (!expected.has(relative)) throw new Error(`Unexpected published file: ${relative}`);
      count++;
    }
  }
}
verify(output);
if (count !== expected.size) throw new Error('Published file count mismatch.');
console.log(JSON.stringify({ output: 'public-production', publicFiles: count,
  internalFilesPublished: 0, searchIndexing: 'noindex on pages.dev only' }));
