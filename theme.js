// Shared pre-paint theme policy for the portfolio, workbenches and Lab.
(function () {
  'use strict';
  const root = document.documentElement;
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const valid = value => value === 'light' || value === 'dark';
  let choice, button, animationTimer;
  try { choice = localStorage.getItem('theme'); } catch (_) {}

  function syncChrome(theme) {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.readyState !== 'loading') {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    if (meta) meta.content = theme === 'dark' ? '#080d14' : '#f3f6fa';
    if (button) {
      const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }

  function render(animate) {
    const theme = valid(choice) ? choice : scheme.matches ? 'dark' : 'light';
    const changed = root.dataset.theme !== theme;
    if (changed && animate && !reduced.matches) {
      root.classList.add('theme-switching');
      clearTimeout(animationTimer);
      animationTimer = setTimeout(() => root.classList.remove('theme-switching'), 760);
    }
    root.dataset.theme = theme;
    syncChrome(theme);
    if (changed) document.dispatchEvent(new CustomEvent('ck:themechange', { detail: { theme } }));
  }

  function set(theme) {
    if (!valid(theme)) return;
    choice = theme;
    try { localStorage.setItem('theme', theme); } catch (_) {}
    render(true);
  }

  render(false);
  window.CKTheme = { set };
  const followSystem = () => { if (!valid(choice)) render(false); };
  if (scheme.addEventListener) scheme.addEventListener('change', followSystem);
  else scheme.addListener(followSystem);
  window.addEventListener('storage', event => {
    if (event.key !== 'theme' && event.key !== null) return;
    choice = event.newValue;
    render(false);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { choice = localStorage.getItem('theme'); } catch (_) {}
    render(false);
  });
  document.addEventListener('DOMContentLoaded', () => {
    button = document.getElementById('theme-toggle') || document.getElementById('themeBtn');
    syncChrome(root.dataset.theme);
    if (button) button.addEventListener('click', () => set(root.dataset.theme === 'dark' ? 'light' : 'dark'));
    // The Lab keeps its own transition, button and keyboard shortcut.
  });
})();
