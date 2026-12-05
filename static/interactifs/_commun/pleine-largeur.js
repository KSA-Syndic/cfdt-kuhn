/* pleine-largeur.js — côté article. Élargit la fiche qui contient .full-width-post (shortcode
   {{< interactif … pleine-largeur="true" >}}) à toute la largeur de l'écran.
   Repris de l'ancien static/js/full-width-post.js. Styles : assets/_custom.scss. */
(function () {
  'use strict';

  var root = document.documentElement;

  function durationMs() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    var raw = getComputedStyle(root).getPropertyValue('--full-width-post-dur').trim();
    if (!raw) return 650;
    if (raw.endsWith('ms')) return parseFloat(raw) || 650;
    if (raw.endsWith('s')) return (parseFloat(raw) || 0.65) * 1000;
    return 650;
  }

  function hasFullWidthPost() {
    return !!document.querySelector('.full-width-post');
  }

  function expand() {
    root.classList.add('full-width-post-expanded');
  }

  function collapse() {
    root.classList.remove('full-width-post-expanded');
  }

  if (!hasFullWidthPost()) {
    collapse();
    root.classList.remove('full-width-post');
    return;
  }

  root.classList.add('full-width-post');
  requestAnimationFrame(expand);

  document.addEventListener(
    'click',
    function (e) {
      if (!root.classList.contains('full-width-post-expanded')) return;
      var a = e.target.closest('a[href]');
      if (!a || a.hasAttribute('download') || a.target === '_blank') return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var url;
      try {
        url = new URL(a.getAttribute('href'), location.href);
      } catch (_) {
        return;
      }
      if (url.origin !== location.origin) return;
      var here = location.pathname.replace(/\/$/, '') || '/';
      var there = url.pathname.replace(/\/$/, '') || '/';
      if (there === here) return;
      e.preventDefault();
      var wait = durationMs();
      collapse();
      if (wait) setTimeout(function () { location.assign(url.href); }, wait);
      else location.assign(url.href);
    },
    true
  );
})();
