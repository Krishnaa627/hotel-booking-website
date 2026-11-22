/**
 * router.js — hash-based single-page router
 *
 * Maps URL hash (#dashboard, #rooms, …) to a <section id="page-X">.
 * Also highlights the matching sidebar link.
 *
 * Usage: clicking <a href="#rooms"> shows #page-rooms and hides the rest.
 */

(function () {
  // All page sections
  const pages = document.querySelectorAll('.page');
  // All sidebar links
  const links = document.querySelectorAll('.nav-link');

  function showPage(pageName) {
    // Hide every page, then show the requested one
    pages.forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + pageName);
    if (target) target.classList.add('active');

    // Update active link highlight
    links.forEach(l => {
      l.classList.toggle('active', l.dataset.page === pageName);
    });

    // Update the browser tab title
    document.title = 'Hotel Grand — ' + capitalize(pageName);
  }

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function handleHash() {
    // window.location.hash is "#rooms" → strip the "#"
    const page = (location.hash.slice(1) || 'dashboard');
    showPage(page);
  }

  // Run on page load and whenever the hash changes
  window.addEventListener('hashchange', handleHash);
  handleHash();
})();
