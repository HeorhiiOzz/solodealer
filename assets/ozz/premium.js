'use strict';
(() => {
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionNodes = [...document.querySelectorAll('[data-motion]')];
  let revealObserver = null;
  let heroObserver = null;
  let heroVisible = false;
  let frame = 0;
  let startAt = null;
  let elapsed = 0;
  const INTERVAL = 6200;

  // Only hide elements for reveal once observation is operational.
  function setupReveals() {
    revealObserver?.disconnect();
    revealObserver = null;
    root.classList.remove('motion-ready', 'hero-entered');
    if (!media.matches && typeof IntersectionObserver !== 'undefined') {
      try {
        revealObserver = new IntersectionObserver(entries => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver?.unobserve(entry.target);
            }
          }
        }, { threshold: 0.12, rootMargin: '0px 0px 4% 0px' });
        for (const el of motionNodes) {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add('is-visible');
          if (!el.classList.contains('is-visible')) revealObserver.observe(el);
        }
        root.classList.add('motion-ready');
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (!media.matches && root.classList.contains('motion-ready')) root.classList.add('hero-entered');
        }));
      } catch {
        revealObserver?.disconnect();
        revealObserver = null;
        root.classList.remove('motion-ready');
      }
    }
  }

  const stage = document.querySelector('.hero-stage');
  const tabs = stage ? [...stage.querySelectorAll('[data-tour-view]')] : [];
  const panels = stage ? [...stage.querySelectorAll('[data-tour-panel]')] : [];
  const play = stage?.querySelector('#tour-play') ?? document.getElementById('tour-play');
  const progress = stage?.querySelector('.demo-progress-fill');
  const label = play?.querySelector('[data-i18n]');
  let selected = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));
  let wantsPlay = !media.matches;
  let userPaused = false;
  let active = false;
  const dict = () => window.OZZ_LOCALES || {};
  const translate = key => dict()[root.lang]?.[key] ?? dict().uk?.[key] ?? key;
  function updatePlay() {
    if (!stage || !play) return;
    const key = wantsPlay && !media.matches ? 'tour.pause' : 'tour.play';
    if (label) {
      label.dataset.i18n = key;
      label.textContent = translate(key);
    } else play.textContent = translate(key);
    play.setAttribute('aria-label', translate(key));
    const icon = play.querySelector('.play-icon'); if (icon) icon.textContent = key === 'tour.pause' ? 'Ⅱ' : '▶';
    // The button is an action, rather than a checked checkbox.
    play.removeAttribute('aria-pressed');
    play.disabled = media.matches;
    stage.classList.toggle('is-tour-playing', active);
    stage.classList.toggle('is-tour-paused', !active);
  }
  function setProgress(value) {
    if (progress) progress.style.transform = 'scaleX(' + Math.max(0, Math.min(1, value)) + ')';
  }
  function choose(index, { manual = false, focus = false } = {}) {
    if (!tabs.length) return;
    selected = (index + tabs.length) % tabs.length;
    const view = tabs[selected].dataset.tourView;
    stage.querySelectorAll('[data-nav-view]').forEach(node => node.classList.toggle('active', node.dataset.navView === view));
    for (const [i, tab] of tabs.entries()) {
      const current = i === selected;
      tab.classList.toggle('is-active', current);
      tab.setAttribute('aria-selected', String(current));
      tab.tabIndex = current ? 0 : -1;
    }
    for (const panel of panels) {
      const current = panel.dataset.tourPanel === view;
      panel.hidden = !current;
      panel.classList.toggle('is-active', current);
      panel.setAttribute('aria-hidden', String(!current));
    }
    if (manual) {
      userPaused = true;
      wantsPlay = false;
      elapsed = 0;
      startAt = null;
      setProgress(0);
      sync();
    }
    if (focus) tabs[selected].focus({ preventScroll: true });
  }
  function tick(timestamp) {
    frame = 0;
    if (!active) return;
    if (startAt === null) startAt = timestamp - elapsed;
    elapsed = timestamp - startAt;
    if (elapsed >= INTERVAL) {
      choose(selected + 1);
      elapsed = 0;
      startAt = timestamp;
    }
    setProgress(elapsed / INTERVAL);
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    const shouldPlay = Boolean(stage && play && tabs.length > 1 && wantsPlay && !media.matches && heroVisible && !document.hidden);
    if (shouldPlay !== active) {
      active = shouldPlay;
      if (active) {
        startAt = null;
        frame = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        startAt = null;
      }
    }
    updatePlay();
  }
  function installTour() {
    if (!stage || !play || !tabs.length || !panels.length) return;
    choose(selected);
    if (typeof IntersectionObserver !== 'undefined') {
      heroObserver = new IntersectionObserver(entries => {
        heroVisible = entries.some(e => e.isIntersecting && e.intersectionRatio >= .15);
        sync();
      }, { threshold: [0, .15] });
      heroObserver.observe(stage);
    } else {
      // Conservative fallback: observe scroll/resize, never run unseen.
      const viewport = () => {
        const r = stage.getBoundingClientRect();
        heroVisible = r.bottom > 0 && r.top < window.innerHeight;
        sync();
      };
      window.addEventListener('scroll', viewport, { passive: true });
      window.addEventListener('resize', viewport, { passive: true });
      viewport();
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => choose(index, { manual: true }));
      tab.addEventListener('keydown', event => {
        let next;
        switch (event.key) {
          case 'ArrowLeft': next = index - 1; break;
          case 'ArrowRight': next = index + 1; break;
          case 'Home': next = 0; break;
          case 'End': next = tabs.length - 1; break;
          case 'Enter':
          case ' ': next = index; break;
          default: return;
        }
        event.preventDefault();
        choose(next, { manual: true, focus: true });
      });
    });
    // Focus in the tour freezes it until a deliberate Play action.
    stage.addEventListener('focusin', event => {
      if (!tabs.includes(event.target) || !wantsPlay) return;
      userPaused = true;
      wantsPlay = false;
      sync();
    });
    play.addEventListener('click', () => {
      if (media.matches) return;
      wantsPlay = !wantsPlay;
      userPaused = !wantsPlay;
      sync();
    });
    document.addEventListener('visibilitychange', sync);
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(updatePlay).observe(root, { attributes: true, attributeFilter: ['lang'] });
    }
    sync();
  }
  const motionChange = () => {
    setupReveals();
    wantsPlay = !media.matches && !userPaused;
    if (media.matches) { elapsed = 0; setProgress(0); }
    sync();
  };
  if (media.addEventListener) media.addEventListener('change', motionChange);
  else media.addListener?.(motionChange);
  setupReveals();
  installTour();
})();
