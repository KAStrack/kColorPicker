/*
 * kColorPicker docs — Light / Dark / Auto theme.
 * Load in <head> (no defer) so the theme is applied before first paint.
 * "Auto" follows the OS (prefers-color-scheme) and stores nothing.
 * Writes to localStorage and sessionStorage (sessionStorage is the fallback
 * for file:// where localStorage can be unavailable).
 */
(function () {
  'use strict';
  var KEY = 'kcp-docs-theme';
  var root = document.documentElement;

  function read() {
    var v = null;
    try { v = window.localStorage.getItem(KEY); } catch (e) { v = null; }
    if (!v) { try { v = window.sessionStorage.getItem(KEY); } catch (e2) { v = null; } }
    return v === 'light' || v === 'dark' ? v : 'auto';
  }

  function write(mode) {
    var stores = [];
    try { stores.push(window.localStorage); } catch (e) { /* unavailable */ }
    try { stores.push(window.sessionStorage); } catch (e2) { /* unavailable */ }
    for (var i = 0; i < stores.length; i++) {
      try {
        if (mode === 'auto') { stores[i].removeItem(KEY); } else { stores[i].setItem(KEY, mode); }
      } catch (e3) { /* quota / privacy mode */ }
    }
  }

  function apply(mode) {
    if (mode === 'light' || mode === 'dark') { root.setAttribute('data-theme', mode); }
    else { root.removeAttribute('data-theme'); }
    var btns = document.querySelectorAll('[data-theme-set]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-theme-set') === mode ? 'true' : 'false');
    }
  }

  apply(read());

  function init() {
    apply(read());
    var btns = document.querySelectorAll('[data-theme-set]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var mode = this.getAttribute('data-theme-set');
        write(mode);
        apply(mode);
      });
    }
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
}());
