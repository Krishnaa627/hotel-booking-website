/**
 * router.js — hash-based single-page router
 *
 * Maps URL hash (#dashboard, #rooms, …) to a <section id="page-X">.
 * Updates active sidebar highlight, triggers smooth page-enter transition,
 * and updates document.title with "The Zayra — <Page>".
 */

(function () {
  const pages = document.querySelectorAll('.page');
  const links = document.querySelectorAll('.nav-link');

  const TITLE_MAP = {
    dashboard: 'Dashboard',
    rooms:     'Rooms',
    customers: 'Customers',
    bookings:  'Reservations',
    payments:  'Payments',
  };

  function showPage(pageName) {
    pages.forEach(p => {
      p.classList.remove('active', 'page-enter');
    });

    const target = document.getElementById('page-' + pageName);
    if (target) {
      target.classList.add('active');
      void target.offsetWidth; // trigger reflow for smooth page-enter animation
      target.classList.add('page-enter');
    }

    links.forEach(l => {
      l.classList.toggle('active', l.dataset.page === pageName);
    });

    const label = TITLE_MAP[pageName] || (pageName.charAt(0).toUpperCase() + pageName.slice(1));
    document.title = 'The Zayra — ' + label;
  }

  function handleHash() {
    const page = (location.hash.slice(1) || 'dashboard');
    showPage(page);
  }

  window.addEventListener('hashchange', handleHash);
  handleHash();
})();
