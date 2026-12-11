/* =========================================================
   STONE VISION 公司主站脚本
   功能：手机菜单、首页轮播、折叠面板、数字滚动、回到顶部、联系表单
   各功能互相独立，一处出错不影响其他功能
   ========================================================= */

/* 留言发送到 Web3Forms（和 2027 会议页用同一个密钥），收件邮箱在 Web3Forms 后台设置 */
var SV_WEB3FORMS_KEY = '6bd7ba59-479f-42a6-97a2-071305519868';
var SV_FORM_MAILTO = 'kanght@stonevision.com.sg';

(function () {
  'use strict';

  function safe(fn) { try { fn(); } catch (err) { if (window.console) console.error(err); } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  }

  /* ---------- 手机菜单 ---------- */
  safe(function () {
    var header = $('.sv-header'), burger = $('.sv-burger'), nav = $('.sv-nav');
    if (!header || !burger || !nav) return;
    burger.addEventListener('click', function () {
      var open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      header.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------- 首页大图轮播 ---------- */
  safe(function () {
    var hero = $('.hero');
    if (!hero) return;
    var slides = $$('.slide', hero), dotsBox = $('.hero-dots', hero), cur = 0, timer;
    if (slides.length < 2) return;
    slides.forEach(function (_, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Slide ' + (i + 1));
      b.addEventListener('click', function () { go(i); restart(); });
      dotsBox.appendChild(b);
    });
    var dots = $$('button', dotsBox);
    function go(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
      dots.forEach(function (d, k) { d.classList.toggle('on', k === cur); });
    }
    function restart() { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 5000); }
    $('.hero-arrow.prev', hero).addEventListener('click', function () { go(cur - 1); restart(); });
    $('.hero-arrow.next', hero).addEventListener('click', function () { go(cur + 1); restart(); });
    go(0); restart();
  });

  /* ---------- 折叠面板（一次只展开一项） ---------- */
  safe(function () {
    $$('.accordion').forEach(function (acc) {
      $$('.head', acc).forEach(function (h) {
        h.addEventListener('click', function () {
          var item = h.parentNode, open = item.classList.contains('open');
          $$('.item', acc).forEach(function (it) { it.classList.remove('open'); });
          if (!open) item.classList.add('open');
        });
      });
    });
  });

  /* ---------- 数字滚动：<b data-to="1988">1988</b> ---------- */
  safe(function () {
    var nums = $$('[data-to]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = parseInt(el.getAttribute('data-to'), 10), t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min((ts - t0) / 1600, 1);
          el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    nums.forEach(function (n) { io.observe(n); });
  });

  /* ---------- 回到顶部 ---------- */
  safe(function () {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'to-top'; b.setAttribute('aria-label', 'Back to top');
    document.body.appendChild(b);
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    window.addEventListener('scroll', function () { b.classList.toggle('show', window.pageYOffset > 600); }, { passive: true });
  });

  /* ---------- 联系表单 ---------- */
  safe(function () {
    var form = $('#contactForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.botcheck && form.botcheck.checked) return;
      var name = form.name.value.trim(), phone = form.phone.value.trim(), message = form.message.value.trim();
      if (!name) { toast('Please enter your name.'); form.name.focus(); return; }
      if (!/^[+\d][\d\s\-()]{5,}$/.test(phone)) { toast('Please enter a valid phone number.'); form.phone.focus(); return; }
      if (!SV_WEB3FORMS_KEY) {
        window.location.href = 'mailto:' + SV_FORM_MAILTO + '?subject=' + encodeURIComponent('Website message from ' + name) +
          '&body=' + encodeURIComponent('Name: ' + name + '\nPhone: ' + phone + '\n\n' + message);
        return;
      }
      var btn = form.querySelector('button[type=submit]'), label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          access_key: SV_WEB3FORMS_KEY,
          subject: 'STONE VISION 网站留言 / New message from ' + name,
          from_name: 'STONE VISION Website',
          name: name, phone: phone, message: message
        })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || !d.success) throw new Error('fail');
        form.reset();
        toast('Submitted successfully. Thank you! We will get back to you soon.');
      }).catch(function () {
        toast('Submission failed. Please email us at ' + SV_FORM_MAILTO);
      }).then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });
})();
