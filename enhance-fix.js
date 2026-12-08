/* ═══════════════════════════════════════════════════════════════════
   enhance-fix.js — 2026-12-07 全站隐患修复的交互层
   不改压缩 HTML 内联脚本，只在其外层补：菜单关闭能力 / ARIA / 无 IO 兜底
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var h = document.getElementById('hamburger');
  var m = document.getElementById('mobileMenu');

  if (h && m) {
    /* ── ARIA：汉堡与菜单的可访问性关系 ── */
    h.setAttribute('aria-controls', 'mobileMenu');
    h.setAttribute('aria-expanded', 'false');
    m.setAttribute('aria-hidden', 'true');

    /* ── 菜单内补一个关闭按钮（可见的出口，不再只能点链接跳走） ── */
    if (!m.querySelector('.mm-close')) {
      var btn = document.createElement('button');
      btn.className = 'mm-close';
      btn.type = 'button';
      btn.setAttribute('aria-label', '关闭菜单');
      btn.innerHTML = '&#10005;';
      m.insertBefore(btn, m.firstChild);
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        close();
      });
    }

    function sync() {
      var open = m.classList.contains('open');
      h.classList.toggle('open', open);
      h.setAttribute('aria-expanded', open ? 'true' : 'false');
      m.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    }

    function close() {
      m.classList.remove('open');
      h.classList.remove('open');
      sync();
    }

    /* 打开时状态同步（内联 handler 先跑，读它的结果修正 aria 与 body） */
    h.addEventListener('click', function () {
      setTimeout(sync, 0);
    });
    /* 菜单内链接点击时内联 handler 已移除 open，这里再兜一次 body/aria */
    m.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (a) { setTimeout(sync, 0); return; }
      /* 点菜单空白处（非链接、非按钮）关闭 */
      if (e.target === m) close();
    });

    /* Escape 关闭 */
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && m.classList.contains('open')) {
        close();
        h.focus();
      }
    });

    /* 视口变宽（切到桌面）时清理状态，避免 body 被锁 */
    var mq = window.matchMedia('(min-width:769px)');
    function onWide(ev) { if (ev.matches && m.classList.contains('open')) close(); }
    if (mq.addEventListener) mq.addEventListener('change', onWide);
    else if (mq.addListener) mq.addListener(onWide);
  }

  /* ── 页脚联系方式的 emoji → 统一线条图标 ──
     只摘掉文本开头那个 emoji 字符，其余文字（含 utils.js 后面会包成
     <span> 的 QQ 号）原样保留。跑在 utils.js 之前/之后都安全：这里只
     处理「第一个非空文本节点」，不重建子节点顺序。 */
  (function () {
    /* 四页用 .footer-social > span，联系页用 footer .links > span —— 两套都处理 */
    var spans = document.querySelectorAll('.footer-social > span, footer .links > span');
    if (!spans.length) return;
    var EMOJI = /^[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]+\s*/u;
    for (var i = 0; i < spans.length; i++) {
      var s = spans[i];
      if (s.querySelector('.fi')) continue;
      var tn = null;
      for (var k = 0; k < s.childNodes.length; k++) {
        var n = s.childNodes[k];
        if (n.nodeType === 3 && /\S/.test(n.textContent)) { tn = n; break; }
      }
      if (!tn) continue;
      tn.textContent = tn.textContent.replace(EMOJI, '');
      var ic = document.createElement('i');
      ic.className = 'fi fi-' + (i + 1);
      ic.setAttribute('aria-hidden', 'true');
      s.insertBefore(ic, s.firstChild);
    }
  })();

  /* ── 键盘跳转链接（无障碍）：Tab 第一下就能跳过导航直达正文 ── */
  (function () {
    if (document.querySelector('.skip-nav')) return;
    var target = document.querySelector('main')
      || document.querySelector('.hero')
      || document.querySelector('.page-hero')
      || document.querySelector('.notfound-section')
      || document.querySelector('section');
    if (!target) return;
    if (!target.id) target.id = 'main';
    var a = document.createElement('a');
    a.className = 'skip-nav';
    a.href = '#' + target.id;
    a.textContent = '跳到主要内容';
    target.setAttribute('tabindex', '-1');
    document.body.insertBefore(a, document.body.firstChild);
  })();

  /* ── 滚动渐显兜底：不支持 IntersectionObserver 或元素已在视口内的，直接显示 ── */  var els = document.querySelectorAll('.fade-up');
  if (!('IntersectionObserver' in window)) {
    for (var i = 0; i < els.length; i++) els[i].classList.add('show');
  } else {
    /* index.html 的观察器在 body 尾部才建，这里补一个：3.5s 后仍在视口内却没 show 的直接 show */
    setTimeout(function () {
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el.classList.contains('show')) continue;
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('show');
      }
    }, 3500);
  }
})();
