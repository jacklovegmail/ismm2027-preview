/* ISMM 2027 — 页面交互（无依赖，原生 JS） */

/* ---------- 留言表单设置 ----------
   原站留言由建站平台后台接收。静态网站本身无法收信，二选一：
   1) FORM_ENDPOINT：填第三方表单服务地址（如 Formspree：https://formspree.io/f/xxxxxx），留言会发到你的邮箱；
   2) 留空时：点击 Submit 会打开访客自己的邮件程序，发送到 FORM_MAILTO。 */
var FORM_ENDPOINT = '';
var FORM_MAILTO = 'zhenyd@stonevision.com.sg';

(function () {
  'use strict';

  /* ---------- 通用轮播 ---------- */
  function initCarousel(root) {
    var track = root.querySelector('.track');
    var slides = track ? track.children : [];
    if (!slides.length) return;
    var interval = parseInt(root.getAttribute('data-interval') || '3000', 10);
    var dotsBox = root.hasAttribute('data-dots') ? root.parentNode.querySelector('.dots') : null;
    var index = 0, timer = null;
    var prev = root.querySelector('.prev'), next = root.querySelector('.next');

    function perView() {
      var mobile = window.matchMedia('(max-width: 767px)').matches;
      var v = mobile ? root.getAttribute('data-per-view-mobile') : null;
      return parseInt(v || root.getAttribute('data-per-view') || '1', 10);
    }
    function pages() { return Math.max(1, Math.ceil(slides.length / perView())); }
    function go(i) {
      var n = pages();
      index = (i + n) % n;
      var pv = perView();
      var first = Math.min(index * pv, slides.length - pv);
      var offset = slides[Math.max(first, 0)].offsetLeft - slides[0].offsetLeft;
      track.style.transform = 'translateX(' + (-offset) + 'px)';
      if (dotsBox) [].forEach.call(dotsBox.children, function (d, k) { d.classList.toggle('on', k === index); });
      // 一屏就能放下全部图片时，隐藏左右箭头
      [prev, next].forEach(function (b) { if (b) b.style.display = n > 1 ? '' : 'none'; });
    }
    function start() { stop(); timer = setInterval(function () { go(index + 1); }, interval); }
    function stop() { if (timer) clearInterval(timer); timer = null; }

    if (dotsBox) {
      dotsBox.innerHTML = '';
      for (var k = 0; k < pages(); k++) {
        (function (k) {
          var b = document.createElement('button');
          b.type = 'button'; b.setAttribute('aria-label', 'Slide ' + (k + 1));
          b.addEventListener('click', function () { go(k); start(); });
          dotsBox.appendChild(b);
        })(k);
      }
    }
    if (prev) prev.addEventListener('click', function () { go(index - 1); start(); });
    if (next) next.addEventListener('click', function () { go(index + 1); start(); });
    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', start);
    window.addEventListener('resize', function () { go(Math.min(index, pages() - 1)); });
    go(0); start();
  }
  [].forEach.call(document.querySelectorAll('[data-carousel]'), initCarousel);

  /* ---------- 导航：手机菜单 + 当前版块高亮 ---------- */
  var nav = document.getElementById('nav');
  if (nav) {
    var burger = nav.querySelector('.burger');
    var links = [].slice.call(nav.querySelectorAll('.menu a'));
    if (burger) burger.addEventListener('click', function () { nav.classList.toggle('open'); });
    links.forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

    var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    function spy() {
      var y = window.scrollY + nav.offsetHeight + 2;
      var cur = -1;
      targets.forEach(function (t, i) { if (t && t.offsetTop <= y) cur = i; });
      // 滚到页面底部时高亮最后一项
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = targets.length - 1;
      links.forEach(function (a, i) { a.classList.toggle('active', i === cur); });
    }
    window.addEventListener('scroll', spy, { passive: true });
    spy();

    // 锚点跳转时扣除吸顶导航高度
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = id === '#Header' ? 0 : t.getBoundingClientRect().top + window.scrollY - nav.offsetHeight + 1;
      window.scrollTo({ top: top, behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
    // 带锚点直接打开（深度链接，如 /2027ismm#Committee）
    if (location.hash && document.querySelector(location.hash)) {
      window.addEventListener('load', function () {
        var t = document.querySelector(location.hash);
        var top = location.hash === '#Header' ? 0 : t.getBoundingClientRect().top + window.scrollY - nav.offsetHeight + 1;
        window.scrollTo({ top: top, behavior: 'instant' });
      });
    }
  }

  /* ---------- 赞助招募：折叠面板 ---------- */
  [].forEach.call(document.querySelectorAll('.acc-head'), function (h) {
    h.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var item = h.parentNode;
      var all = item.parentNode.querySelectorAll('.acc-item');
      [].forEach.call(all, function (x) { x.classList.remove('active'); });
      item.classList.add('active');
      item.classList.toggle('closed');
    });
  });

  /* ---------- 留言表单 ---------- */
  var form = document.getElementById('msgForm');
  var toast = document.getElementById('toast');
  function showToast(msg) {
    if (!toast) { alert(msg); return; }
    toast.querySelector('.msg').textContent = msg;
    toast.classList.add('show');
  }
  if (toast) toast.querySelector('button').addEventListener('click', function () { toast.classList.remove('show'); });
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        company: form.company.value.trim(),
        message: form.message.value.trim()
      };
      if (!d.name) { showToast('Please enter your name.'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { showToast('Please enter a valid email address.'); return; }

      if (FORM_ENDPOINT) {
        var btn = form.querySelector('.submit');
        btn.disabled = true;
        fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(d)
        }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.reset();
          showToast('Submitted successfully. Thank you!');
        }).catch(function () {
          showToast('Submission failed, please try again later.');
        }).then(function () { btn.disabled = false; });
      } else {
        var body = 'Name: ' + d.name + '\nEmail: ' + d.email + '\nCorporate name: ' + d.company + '\n\n' + d.message;
        location.href = 'mailto:' + FORM_MAILTO + '?subject=' + encodeURIComponent('ISMM 2027 Message from ' + d.name) + '&body=' + encodeURIComponent(body);
      }
    });
  }
})();
