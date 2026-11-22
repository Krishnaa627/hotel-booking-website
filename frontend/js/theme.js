/**
 * theme.js — dark / light mode toggle
 *
 * Reads the saved preference from localStorage and applies it.
 * The toggle button (id="themeToggle") switches between modes.
 */

(function () {
  const HTML   = document.documentElement;   // <html> element
  const KEY    = 'theme';                    // localStorage key
  const BUTTON = document.getElementById('themeToggle');

  // Apply saved theme on page load
  const saved = localStorage.getItem(KEY) || 'light';
  HTML.setAttribute('data-theme', saved);
  updateIcon(saved);

  // Toggle on button click
  if (BUTTON) {
    BUTTON.addEventListener('click', () => {
      const current = HTML.getAttribute('data-theme');
      const next    = current === 'dark' ? 'light' : 'dark';
      HTML.setAttribute('data-theme', next);
      localStorage.setItem(KEY, next);
      updateIcon(next);
    });
  }

  function updateIcon(theme) {
    if (BUTTON) BUTTON.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
})();
