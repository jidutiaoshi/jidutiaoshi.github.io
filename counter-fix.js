/* JiduOS · 计数器终值修正层
 *
 * 问题：内联脚本的缓动 v = 1 - Math.pow(2, -10*r)，当 r=1 时 v≈0.99902，
 *      再 Math.round/floor 后终值永远比 data-target 少 1
 *      （600→599+ / 87→86% / 8→-7°C）。
 *
 * 做法：本文件在 HTML 解析到最后一个 </body> 前同步执行，早于内联脚本
 *      IntersectionObserver 的回调（回调在渲染帧里才触发）。先把每个
 *      .counter 换成「未被观察」的新节点，内联的错误动画就落在游离节点上；
 *      再由本层按同一节奏（1800ms / threshold .25 / 进场即跑）重跑，
 *      最后一帧强制落到 data-target 精确值。
 *
 * 只做替换与动画，不碰布局、不碰样式，符合「视觉进 CSS、交互进独立 JS」铁律。
 */
(function () {
  'use strict';

  var DURATION = 1800;
  var nodes = document.querySelectorAll('.counter');
  if (!nodes.length) return;

  var reduce = false;
  try {
    reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}

  function ease(r) {
    return r >= 1 ? 1 : 1 - Math.pow(2, -10 * r);
  }

  function render(el, val) {
    el.textContent = (el.dataset.prefix || '') + val + (el.dataset.suffix || '');
  }

  function animate(el) {
    var t = parseInt(el.dataset.target, 10);
    if (!isFinite(t)) return;
    if (reduce) { render(el, t); return; }

    var st = null;
    function step(now) {
      if (st === null) st = now;
      var r = Math.min((now - st) / DURATION, 1);
      render(el, Math.round(ease(r) * t));
      if (r < 1) requestAnimationFrame(step);
      else render(el, t); /* 终值兜底，保证与 data-target 严格一致 */
    }
    requestAnimationFrame(step);
  }

  /* 1) 换节点：脱离内联脚本的 IntersectionObserver */
  var fresh = [];
  Array.prototype.forEach.call(nodes, function (el) {
    var clone = el.cloneNode(true);
    clone.textContent = '0';
    if (el.parentNode) el.parentNode.replaceChild(clone, el);
    fresh.push(clone);
  });

  /* 2) 自建观察器按原节奏驱动 */
  if (!('IntersectionObserver' in window)) {
    fresh.forEach(animate);
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { animate(e.target); io.unobserve(e.target); }
    });
  }, { threshold: 0.25 });
  fresh.forEach(function (el) { io.observe(el); });
})();
