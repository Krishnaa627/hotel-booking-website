/**
 * theme.js — Design system theme toggle
 *
 * • Reads localStorage (key: "theme") for a saved choice.
 * • Falls back to prefers-color-scheme on first visit.
 * • Sets data-theme on <html> immediately (before paint) to prevent FOUC.
 * • Mounts a pill switch (sliding thumb, sun/moon SVG icons) into every
 *   element that carries the [data-theme-toggle] attribute.
 * • 0.3s colour transitions are defined in styles.css and automatically
 *   suppressed by the @media (prefers-reduced-motion: reduce) rule there.
 */

(function () {
  'use strict';

  const HTML = document.documentElement;
  const KEY  = 'theme';

  /* ── Determine initial theme ───────────────────────────── */
  function getInitialTheme() {
    const stored = localStorage.getItem(KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    // Fall back to OS preference on first visit
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  /* ── Apply theme globally ──────────────────────────────── */
  function applyTheme(theme) {
    HTML.setAttribute('data-theme', theme);
    localStorage.setItem(KEY, theme);

    // Keep all mounted pill switches in sync
    document.querySelectorAll('.theme-pill').forEach(function (btn) {
      var isDark = theme === 'dark';
      btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }

  /* ── Hand-made inline SVG icons (1.5px stroke) ─────────── */
  // Sun: circle centre + 8 short rays
  var SUN_SVG = [
    '<svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24"',
    '     fill="none" stroke="currentColor" stroke-width="1.5"',
    '     stroke-linecap="round" aria-hidden="true">',
    '  <circle cx="12" cy="12" r="4"/>',
    '  <line x1="12" y1="2"    x2="12" y2="5.5"/>',
    '  <line x1="12" y1="18.5" x2="12" y2="22"/>',
    '  <line x1="2"  y1="12"   x2="5.5"  y2="12"/>',
    '  <line x1="18.5" y1="12" x2="22"   y2="12"/>',
    '  <line x1="5.64"  y1="5.64"  x2="7.76"  y2="7.76"/>',
    '  <line x1="16.24" y1="16.24" x2="18.36" y2="18.36"/>',
    '  <line x1="5.64"  y1="18.36" x2="7.76"  y2="16.24"/>',
    '  <line x1="16.24" y1="7.76"  x2="18.36" y2="5.64"/>',
    '</svg>'
  ].join('\n');

  // Moon: crescent path
  var MOON_SVG = [
    '<svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24"',
    '     fill="none" stroke="currentColor" stroke-width="1.5"',
    '     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
    '  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    '</svg>'
  ].join('\n');

  /* ── Build a single pill button element ────────────────── */
  function buildPill() {
    var isDark = HTML.getAttribute('data-theme') === 'dark';

    var btn = document.createElement('button');
    btn.className = 'theme-pill';
    btn.setAttribute('type', 'button');
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');

    btn.innerHTML =
      '<span class="theme-pill-track" aria-hidden="true">' +
        '<span class="theme-pill-thumb">' +
          SUN_SVG + MOON_SVG +
        '</span>' +
      '</span>';

    btn.addEventListener('click', function () {
      var next = HTML.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });

    return btn;
  }

  /* ── Mount toggles into [data-theme-toggle] containers ─── */
  function mountToggles() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (container) {
      container.innerHTML = '';
      container.appendChild(buildPill());
    });
  }

  /* ── Boot: set theme BEFORE first paint ────────────────── */
  applyTheme(getInitialTheme());

  // Mount pill switches once the DOM exists
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggles);
  } else {
    mountToggles();
  }

  /* ── Follow OS preference changes (only when no manual choice) ── */
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    if (!localStorage.getItem(KEY)) {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  });
})();
