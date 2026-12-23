/* Registers the service worker. Include with:  <script defer src="pwa.js"></script>
 * sw.js is looked up next to this file, so keep both in the JDB root.
 */
(function () {
  if (!('serviceWorker' in navigator)) return;

  // Must be read synchronously while the script is executing.
  var swUrl = new URL('sw.js', document.currentScript.src).href;

  // Updates need no prompt: every build gives sw.js a new VERSION and the new worker takes over by
  // itself (skipWaiting). JS / CSS / data URLs carry ?v=hash, and a page that was served from an old
  // cache reloads itself once via version.json (both injected by tools/cache_bust.py at build time).
  window.addEventListener('load', function () {
    navigator.serviceWorker.register(swUrl).catch(function (err) {
      console.warn('SW registration failed:', err);
    });
  });


  // In the installed app, open same-site links in the SAME window instead of a new one.
  // A new window (target="_blank" / window.open) shows a placeholder/splash while loading.
  // Normal browser tabs are untouched, so the website keeps its "open in new tab" behaviour.
  var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                   window.navigator.standalone === true;
  if (standalone) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[target="_blank"]');
      if (!a || !a.href || a.hasAttribute('download')) return;
      var u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin) return; // external sites: leave as is
      // Only switch the target for this click and let the browser follow the link itself. The page's
      // own handlers still decide: preventDefault (favorites remove button, combo unit filter) keeps
      // the page where it is, and stopPropagation (calendar popups) does not bring back a new window.
      a.target = '_self';
      setTimeout(function () { a.target = '_blank'; }, 0);
    }, true);

    var nativeOpen = window.open;
    window.open = function (url, target, features) {
      try {
        var u = new URL(url, location.href);
        if (u.origin === location.origin && (!target || target === '_blank')) {
          location.href = u.href;
          return null;
        }
      } catch (err) {}
      return nativeOpen.apply(window, arguments);
    };
  }

  // Optional: add <button id="pwa-install" hidden>Install</button> anywhere in a page
  // and it will appear only when the browser says the app is installable.
  window.addEventListener('beforeinstallprompt', function (e) {
    var btn = document.getElementById('pwa-install');
    if (!btn) return; // no button on this page: leave the browser default alone
    e.preventDefault();
    btn.hidden = false;
    btn.addEventListener('click', function () {
      btn.hidden = true;
      e.prompt();
    }, { once: true });
  });
})();
