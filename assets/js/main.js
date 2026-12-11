/* ---------- 留言表单设置 ----------
   留言通过 Web3Forms（https://web3forms.com）免费转发到邮箱：
   - WEB3FORMS_KEY：在 Web3Forms 用收件邮箱申请的 Access Key，填在下面引号里；
     留言会即时发到申请时填写的邮箱，直接点“回复”即可回复访客。
   - 没填密钥时：点击 Submit 会打开访客自己的邮件程序，发送到 FORM_MAILTO（兜底方案）。 */
var WEB3FORMS_KEY = '6bd7ba59-479f-42a6-97a2-071305519868';
var FORM_MAILTO = 'zhenyd@stonevision.com.sg';

(function () {
  'use strict';

  // 每个功能单独运行：一个出错不影响其他功能（尤其是留言表单）
  function safe(fn) { try { fn(); } catch (err) { if (window.console) console.error(err); } }

  // 按锚点（#xxx）安全地找到页面元素；网址里的无效锚点直接忽略，不会报错
  function byHash(h) {
    if (!h || h.length < 2 || h.charAt(0) !== '#') return null;
    try { return document.getElementById(decodeURIComponent(h.slice(1))); } catch (err) { return null; }
  }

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
  [].forEach.call(document.querySelectorAll('[data-carousel]'), function (el) { safe(function () { initCarousel(el); }); });

  /* ---------- 导航：手机菜单 + 当前版块高亮 ---------- */
  safe(function () {
  var nav = document.getElementById('nav');
  if (nav) {
    var burger = nav.querySelector('.burger');
    var links = [].slice.call(nav.querySelectorAll('.menu a'));
    if (burger) burger.addEventListener('click', function () { nav.classList.toggle('open'); });
    links.forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

    var targets = links.map(function (a) { return byHash(a.getAttribute('href')); });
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
      var t = byHash(id);
      if (!t) return;
      e.preventDefault();
      var top = id === '#Header' ? 0 : t.getBoundingClientRect().top + window.scrollY - nav.offsetHeight + 1;
      window.scrollTo({ top: top, behavior: 'smooth' });
      history.replaceState(null, '', id);
    });
    // 带锚点直接打开（深度链接，如 /2027ismm#Committee）
    var hashTarget = byHash(location.hash);
    if (hashTarget) {
      window.addEventListener('load', function () {
        var t = hashTarget;
        var top = t.id === 'Header' ? 0 : t.getBoundingClientRect().top + window.scrollY - nav.offsetHeight + 1;
        window.scrollTo({ top: top, behavior: 'instant' });
        spy();
      });
    }
  }
  });

  /* ---------- 赞助招募：折叠面板 ---------- */
  safe(function () {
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
  });

  /* ---------- 留言表单 ---------- */
  safe(function () {
  var form = document.getElementById('msgForm');
  // 邮件标题里的会议名：表单上写 data-site="..."（2024 页面用），不写则为 ISMM 2027
  var SITE_TAG = (form && form.getAttribute('data-site')) || 'ISMM 2027';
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

      if (form.botcheck && form.botcheck.checked) return; // 机器人陷阱字段被勾选，直接忽略

      if (WEB3FORMS_KEY) {
        var btn = form.querySelector('.submit');
        var label = btn.textContent;
        btn.disabled = true; btn.textContent = 'Sending…';
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: SITE_TAG + ' 网站留言 / New message from ' + d.name,
            from_name: SITE_TAG + ' Website',
            name: d.name,
            email: d.email,
            company: d.company,
            message: d.message
          })
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (!res.success) throw new Error(res.message);
          form.reset();
          showToast('Submitted successfully. Thank you! We will get back to you soon.');
        }).catch(function () {
          showToast('Submission failed, please try again later or email us at ' + FORM_MAILTO + '.');
        }).then(function () { btn.disabled = false; btn.textContent = label; });
      } else {
        var body = 'Name: ' + d.name + '\nEmail: ' + d.email + '\nCorporate name: ' + d.company + '\n\n' + d.message;
        location.href = 'mailto:' + FORM_MAILTO + '?subject=' + encodeURIComponent(SITE_TAG + ' Message from ' + d.name) + '&body=' + encodeURIComponent(body);
      }
    });
  }
  });
})();
