/**
 * sidebar.js — toggle the sidebar open/collapsed
 *
 * Desktop: adds/removes the "collapsed" class to shrink the sidebar to icons.
 * Mobile:  adds/removes "mobile-open" to slide the sidebar in/out.
 */

(function () {
  const sidebar = document.getElementById('sidebar');
  const toggle  = document.getElementById('sidebarToggle');

  if (!sidebar || !toggle) return;

  const isMobile = () => window.innerWidth <= 768;

  toggle.addEventListener('click', () => {
    if (isMobile()) {
      sidebar.classList.toggle('mobile-open');
    } else {
      sidebar.classList.toggle('collapsed');
      // Remember state so it survives page refresh
      localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
    }
  });

  // Restore desktop state from localStorage
  if (!isMobile() && localStorage.getItem('sidebarCollapsed') === 'true') {
    sidebar.classList.add('collapsed');
  }

  // Close mobile sidebar when a nav link is clicked
  sidebar.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      if (isMobile()) sidebar.classList.remove('mobile-open');
    });
  });
})();
