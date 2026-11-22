/**
 * sidebar.js — Persistent Admin Sidebar
 *
 * Handles:
 *  - Desktop persistent collapse/expand with localStorage
 *  - Mobile slide-over drawer with dim backdrop
 *  - Closing drawer on backdrop or nav-link click (mobile)
 */

(function () {
  'use strict';

  const sidebar      = document.getElementById('sidebar');
  const toggleBtn    = document.getElementById('sidebarToggle');
  const mobileToggle = document.getElementById('mobileSidebarToggle');
  const backdrop     = document.getElementById('sidebarBackdrop');

  if (!sidebar) return;

  const isMobile = () => window.innerWidth <= 768;

  /* ── Restore Desktop State on Page Load ────────────────── */
  if (!isMobile()) {
    const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    if (isCollapsed) {
      sidebar.classList.add('collapsed');
    } else {
      sidebar.classList.remove('collapsed');
    }
  }

  /* ── Toggle Handler ────────────────────────────────────── */
  function handleToggle() {
    if (isMobile()) {
      sidebar.classList.toggle('mobile-open');
      if (backdrop) {
        backdrop.classList.toggle('active', sidebar.classList.contains('mobile-open'));
      }
    } else {
      sidebar.classList.toggle('collapsed');
      const isCollapsed = sidebar.classList.contains('collapsed');
      localStorage.setItem('sidebarCollapsed', isCollapsed ? 'true' : 'false');
    }
  }

  if (toggleBtn) toggleBtn.addEventListener('click', handleToggle);
  if (mobileToggle) mobileToggle.addEventListener('click', handleToggle);

  /* ── Close Mobile Drawer on Backdrop Click ─────────────── */
  if (backdrop) {
    backdrop.addEventListener('click', () => {
      sidebar.classList.remove('mobile-open');
      backdrop.classList.remove('active');
    });
  }

  /* ── Close Mobile Drawer on Nav Link Click ─────────────── */
  sidebar.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      if (isMobile()) {
        sidebar.classList.remove('mobile-open');
        if (backdrop) backdrop.classList.remove('active');
      }
    });
  });

  /* ── Handle Window Resizing ────────────────────────────── */
  window.addEventListener('resize', () => {
    if (isMobile()) {
      sidebar.classList.remove('collapsed');
    } else {
      sidebar.classList.remove('mobile-open');
      if (backdrop) backdrop.classList.remove('active');
      const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
      if (isCollapsed) {
        sidebar.classList.add('collapsed');
      } else {
        sidebar.classList.remove('collapsed');
      }
    }
  });

})();
