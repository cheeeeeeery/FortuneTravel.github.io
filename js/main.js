(function () {
  var menu = document.getElementById('menu');
  function set(open) {
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.addEventListener('click', function () { set(true); }); });
  document.querySelectorAll('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { set(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();

/* ── 捲動到區塊時浮現 ── */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = document.querySelectorAll(
    'main > *, section:not(.hero), .svc-card, .work, .svc-grid > *, .footer-main'
  );
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) {
    if (el.closest('.hero') || el.closest('.menu')) return;
    el.classList.add('reveal');
    io.observe(el);
  });
})();

/* ── 固定頁首：捲動後變白底、換深色 logo ── */
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  var img = header.querySelector('.logo-image');
  var original = img ? img.getAttribute('src') : '';
  var scrolledSrc = 'images/logo/%E5%A4%A9%E6%84%8F2.png';
  if (img) new Image().src = scrolledSrc; // 預先載入，切換時不閃
  function update() {
    var on = window.scrollY > 10;
    header.classList.toggle('scrolled', on);
    if (img) img.setAttribute('src', on ? scrolledSrc : original);
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
