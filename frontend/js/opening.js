(() => {
  const root = document.documentElement;
  const track = document.querySelector('.story-track');
  const panels = Array.from(document.querySelectorAll('.story-panel'));
  const chapterLinks = Array.from(document.querySelectorAll('[data-chapter]'));
  const curtain = document.querySelector('.curtain');
  const replay = document.querySelector('.replay');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stageSize = window.matchMedia('(min-width: 801px) and (min-height: 650px)');
  let active = -1;
  let frame = 0;
  let curtainTimers = [];

  function isInteractiveStage() {
    return !motion.matches && stageSize.matches;
  }

  function setChapter(index) {
    if (active === index) return;
    active = index;
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
    chapterLinks.forEach(link => {
      if (Number(link.dataset.chapter) === index) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function updateStage() {
    frame = 0;
    if (!isInteractiveStage()) {
      active = -1;
      panels.forEach(panel => { panel.hidden = false; });
      chapterLinks.forEach(link => link.removeAttribute('aria-current'));
      return;
    }
    const distance = Math.max(1, track.offsetHeight - window.innerHeight);
    const progress = Math.max(0, Math.min(1, -track.getBoundingClientRect().top / distance));
    const next = Math.min(panels.length - 1, Math.floor(progress * panels.length));
    if (next !== active && active >= 0 && panels[active].contains(document.activeElement)) return;
    setChapter(next);
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateStage);
  }

  function playCurtain() {
    curtainTimers.forEach(clearTimeout);
    curtainTimers = [];
    if (motion.matches) {
      curtain.classList.remove('is-visible', 'is-opening');
      return;
    }
    curtain.classList.remove('is-opening');
    curtain.classList.add('is-visible');
    curtainTimers.push(setTimeout(() => {
      curtain.classList.add('is-opening');
      curtain.classList.remove('is-visible');
    }, 650));
    curtainTimers.push(setTimeout(() => curtain.classList.remove('is-opening'), 1600));
  }

  root.classList.add('js');
  replay.hidden = false;
  updateStage();
  playCurtain();
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  document.addEventListener('focusout', scheduleUpdate);
  motion.addEventListener('change', () => { playCurtain(); scheduleUpdate(); });
  stageSize.addEventListener('change', scheduleUpdate);
  chapterLinks.forEach(link => link.addEventListener('click', event => {
    if (!isInteractiveStage()) return;
    event.preventDefault();
    const index = Number(link.dataset.chapter);
    const distance = track.offsetHeight - window.innerHeight;
    const top = window.scrollY + track.getBoundingClientRect().top + distance * (index + 0.1) / panels.length;
    window.scrollTo({ top, behavior: 'smooth' });
  }));
  replay.addEventListener('click', playCurtain);
})();
