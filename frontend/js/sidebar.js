/**
 * sidebar.js — Persistent Admin Sidebar & Gold Bending Nav Indicator
 *
 * Handles:
 *  - Desktop persistent collapse/expand with localStorage
 *  - Mobile slide-over drawer with dim backdrop
 *  - Closing drawer on backdrop or nav-link click (mobile)
 *  - Gold SVG Bending Rail with spring physics & hover preview
 */

(function () {
  'use strict';

  const sidebar      = document.getElementById('sidebar');
  const sidebarNav   = document.getElementById('sidebarNav');
  const toggleBtn    = document.getElementById('sidebarToggle');
  const mobileToggle = document.getElementById('mobileSidebarToggle');
  const backdrop     = document.getElementById('sidebarBackdrop');

  const railSvg        = document.getElementById('bendingRailSvg');
  const railTrackPath  = document.getElementById('railTrackPath');
  const railHoverPath  = document.getElementById('railHoverPath');
  const railActivePath = document.getElementById('railActivePath');

  if (!sidebar) return;

  const isMobile = () => window.innerWidth <= 768;
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      if (sidebar.classList.contains('mobile-open')) {
        requestAnimationFrame(() => updateRailTarget(true));
      }
    } else {
      sidebar.classList.toggle('collapsed');
      const isCollapsed = sidebar.classList.contains('collapsed');
      localStorage.setItem('sidebarCollapsed', isCollapsed ? 'true' : 'false');
      if (!isCollapsed) {
        requestAnimationFrame(() => updateRailTarget(true));
      }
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

  /* ── Gold Bending Rail Physics ─────────────────────────── */
  const RAIL_X    = 4;
  const HALF_H    = 19;    // ~38px tall bracket span
  const REST_BEND = 10;    // 10px resting bend (x=4 -> x=14)
  const HOVER_HALF_H = 16;
  const HOVER_BEND   = 6.5; // peak x=10.5

  let currentY    = null;
  let targetY     = null;
  let velocityY   = 0;
  let currentBend = REST_BEND;
  let rafId       = null;

  function buildCurveSegment(y, halfH, bend) {
    const topY = y - halfH;
    const botY = y + halfH;
    const peakX = RAIL_X + bend;
    return [
      `C ${RAIL_X} ${topY + halfH * 0.55}, ${peakX} ${y - halfH * 0.35}, ${peakX} ${y}`,
      `C ${peakX} ${y + halfH * 0.35}, ${RAIL_X} ${botY - halfH * 0.55}, ${RAIL_X} ${botY}`,
    ].join(' ');
  }

  function getTrackBounds() {
    if (!sidebarNav) return null;
    const links = Array.from(sidebarNav.querySelectorAll('.nav-link'));
    if (!links.length) return null;

    const navRect = sidebarNav.getBoundingClientRect();
    if (navRect.height === 0) return null;

    const firstRect = links[0].getBoundingClientRect();
    const lastRect  = links[links.length - 1].getBoundingClientRect();
    const scrollTop = sidebarNav.scrollTop;

    const trackTop    = (firstRect.top - navRect.top) + scrollTop + 6;
    const trackBottom = (lastRect.bottom - navRect.top) + scrollTop - 6;

    return { trackTop, trackBottom, navRect, scrollTop };
  }

  function getActiveCenterY() {
    if (!sidebarNav) return null;
    const active = sidebarNav.querySelector('.nav-link.active') || sidebarNav.querySelector('.nav-link');
    if (!active) return null;

    const navRect    = sidebarNav.getBoundingClientRect();
    if (navRect.height === 0) return null;
    const activeRect = active.getBoundingClientRect();
    return (activeRect.top - navRect.top) + sidebarNav.scrollTop + (activeRect.height / 2);
  }

  function renderRail(y, bend) {
    if (!railSvg || !railTrackPath || !railActivePath) return;
    if (sidebar.classList.contains('collapsed') && !isMobile()) return;

    const bounds = getTrackBounds();
    if (!bounds) return;

    const { trackTop, trackBottom } = bounds;
    const clampedTop = Math.min(trackTop, y - HALF_H);
    const clampedBot = Math.max(trackBottom, y + HALF_H);

    // 1. Active gold curved bracket path
    const activeD = `M ${RAIL_X} ${y - HALF_H} ${buildCurveSegment(y, HALF_H, bend)}`;
    railActivePath.setAttribute('d', activeD);

    // 2. Continuous base track that bends outward around active bracket
    const trackD = [
      `M ${RAIL_X} ${clampedTop}`,
      `L ${RAIL_X} ${y - HALF_H}`,
      buildCurveSegment(y, HALF_H, bend),
      `L ${RAIL_X} ${clampedBot}`,
    ].join(' ');
    railTrackPath.setAttribute('d', trackD);
  }

  function stepSpring() {
    if (targetY === null || currentY === null) {
      rafId = null;
      return;
    }

    const stiffness = 0.18;
    const damping   = 0.74;
    const dist      = targetY - currentY;

    velocityY = (velocityY + dist * stiffness) * damping;
    currentY += velocityY;

    // Straighten bend while traveling fast, spring outward as it lands
    const speedMetric = Math.abs(velocityY) + Math.abs(dist) * 0.14;
    const flattenRatio = Math.min(1, speedMetric / 26);
    const targetBend   = REST_BEND * (1 - 0.85 * flattenRatio);
    currentBend += (targetBend - currentBend) * 0.28;

    renderRail(currentY, currentBend);

    const settled =
      Math.abs(dist) < 0.25 &&
      Math.abs(velocityY) < 0.15 &&
      Math.abs(currentBend - REST_BEND) < 0.1;

    if (settled) {
      currentY    = targetY;
      velocityY   = 0;
      currentBend = REST_BEND;
      renderRail(currentY, currentBend);
      rafId = null;
    } else {
      rafId = requestAnimationFrame(stepSpring);
    }
  }

  function updateRailTarget(snap = false) {
    if (!sidebarNav || !railSvg) return;
    if (sidebar.classList.contains('collapsed') && !isMobile()) return;
    if (sidebar.style.display === 'none') return;

    const nextY = getActiveCenterY();
    if (nextY === null) return;

    targetY = nextY;

    if (snap || currentY === null || prefersReducedMotion()) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      currentY    = targetY;
      velocityY   = 0;
      currentBend = REST_BEND;
      renderRail(currentY, currentBend);
      return;
    }

    if (!rafId) {
      rafId = requestAnimationFrame(stepSpring);
    }
  }

  /* ── Hover Preview Path ────────────────────────────────── */
  function showHoverPreview(link) {
    if (!railHoverPath || !sidebarNav) return;
    if (link.classList.contains('active')) {
      railHoverPath.style.opacity = '0';
      return;
    }
    const navRect  = sidebarNav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (navRect.height === 0) return;

    const hy = (linkRect.top - navRect.top) + sidebarNav.scrollTop + (linkRect.height / 2);
    const d  = `M ${RAIL_X} ${hy - HOVER_HALF_H} ${buildCurveSegment(hy, HOVER_HALF_H, HOVER_BEND)}`;
    railHoverPath.setAttribute('d', d);
    railHoverPath.style.opacity = '1';
  }

  function hideHoverPreview() {
    if (railHoverPath) {
      railHoverPath.style.opacity = '0';
    }
  }

  /* ── Nav Link Listeners (Mobile Drawer + Rail Sync) ────── */
  sidebar.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      hideHoverPreview();
      if (isMobile()) {
        sidebar.classList.remove('mobile-open');
        if (backdrop) backdrop.classList.remove('active');
      }
      // Wait 1 frame for router.js hash/active class update
      requestAnimationFrame(() => updateRailTarget(false));
    });

    link.addEventListener('mouseenter', () => showHoverPreview(link));
    link.addEventListener('mouseleave', hideHoverPreview);
  });

  /* ── Sync on Hashchange, Resize, Transition, and Login ─── */
  window.addEventListener('hashchange', () => {
    hideHoverPreview();
    requestAnimationFrame(() => updateRailTarget(false));
  });

  sidebar.addEventListener('transitionend', (e) => {
    if (e.propertyName === 'width' || e.propertyName === 'transform') {
      updateRailTarget(true);
    }
  });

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
    requestAnimationFrame(() => updateRailTarget(true));
  });

  // Re-sync rail when sidebar becomes visible after login
  if (typeof MutationObserver !== 'undefined') {
    let wasHidden = sidebar.style.display === 'none';
    const observer = new MutationObserver(() => {
      const isHidden = sidebar.style.display === 'none';
      if (wasHidden && !isHidden) {
        requestAnimationFrame(() => updateRailTarget(true));
      }
      wasHidden = isHidden;
    });
    observer.observe(sidebar, { attributes: true, attributeFilter: ['style'] });
  }

  // Initial rail positioning
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      requestAnimationFrame(() => updateRailTarget(true));
    });
  } else {
    requestAnimationFrame(() => updateRailTarget(true));
  }

})();
