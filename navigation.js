// One header controller for the two portfolio layouts. The Lab uses its own dialogs.
(function () {
  'use strict';
  const menu = document.querySelector('#primary-nav, #siteMenu');
  const burger = document.querySelector('#nav-toggle, #siteBurger');
  if (!menu || !burger) return;
  const bar = menu.parentElement;
  const workbench = menu.id === 'siteMenu';
  const compact = window.matchMedia(workbench ? '(max-width: 900px)' : '(max-width: 768px)');
  const openClass = workbench ? 'is-open' : 'open';
  const projects = menu.querySelector('.nav-dd, .dd');
  const disclosure = projects?.querySelector('button');
  const panel = projects?.querySelector('.nav-dd-panel, .dd-panel');
  const actions = document.createElement('div');
  actions.className = 'ck-actions';
  bar.classList.add('ck-header');
  if (!workbench) bar.setAttribute('aria-label', 'Site');
  bar.appendChild(actions);

  // Keep a single theme button and expose it even when the drawer is closed.
  const theme = menu.querySelector('#theme-toggle, #themeBtn');
  if (theme) {
    const item = theme.closest('li');
    actions.appendChild(theme);
    if (item && !item.children.length) item.remove();
    theme.type = 'button';
    theme.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></svg>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon-moon"><path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a8 8 0 0 0 11 11Z"/></svg>';
  }

  const overlay = document.createElement('div');
  overlay.className = 'nav-overlay';
  document.body.appendChild(overlay);
  const close = menu.querySelector('.nav-drawer-close');
  let expanded = false;
  let hovered = false;
  let leaveTimer;
  let lastOverflow;
  let background = [];

  if (workbench) {
    document.querySelectorAll('.rail__link').forEach(link => {
      // The chapter strip visually collapses to numbers on phones.
      const name = link.querySelector('.name')?.textContent;
      if (name) link.setAttribute('aria-label', link.querySelector('.num').textContent + ' ' + name);
    });
  }

  function showProjects(on) {
    if (!panel) return;
    clearTimeout(leaveTimer);
    hovered = false;
    disclosure.setAttribute('aria-expanded', String(on));
    panel.hidden = !on;
    if (on) panel.scrollTop = 0;
  }

  if (panel) {
    panel.id = 'ck-projects';
    disclosure.removeAttribute('aria-haspopup');
    disclosure.setAttribute('aria-controls', panel.id);
    showProjects(false);
    disclosure.addEventListener('click', () => showProjects(hovered || panel.hidden));
    disclosure.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        showProjects(true);
        panel.querySelector('a')?.focus();
      }
    });
    projects.addEventListener('pointerenter', event => {
      if (compact.matches || event.pointerType !== 'mouse') return;
      clearTimeout(leaveTimer);
      if (panel.hidden) { showProjects(true); hovered = true; }
    });
    projects.addEventListener('pointerleave', () => {
      if (!hovered || projects.contains(document.activeElement)) return;
      leaveTimer = setTimeout(() => showProjects(false), 180);
    });
    projects.addEventListener('focusout', event => {
      if (event.relatedTarget && !projects.contains(event.relatedTarget)) showProjects(false);
    });
    document.addEventListener('pointerdown', event => {
      if (!projects.contains(event.target)) showProjects(false);
    });
  }

  function drawer(on, restoreFocus = true) {
    const wasOpen = expanded;
    expanded = on && compact.matches;
    showProjects(false);
    menu.inert = compact.matches && !expanded;
    menu.classList.toggle(openClass, expanded);
    burger.setAttribute('aria-expanded', String(expanded));
    burger.setAttribute('aria-label', expanded ? 'Close navigation menu' : 'Open navigation menu');
    overlay.classList.toggle('open', expanded);
    document.body.classList.toggle('ck-menu-open', expanded);
    if (expanded && !wasOpen) {
      background = Array.from(document.body.children).filter(el =>
        el !== bar && el !== overlay && !el.inert && !el.matches('style, script, link, dialog')
      );
      background.push(actions, bar.querySelector('a'));
      if (!workbench) background.push(burger);
      background.forEach(el => { el.inert = true; });
      lastOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      menu.scrollTop = 0;
      (close || menu.querySelector('a,button'))?.focus();
    } else if (!expanded && wasOpen) {
      background.forEach(el => { el.inert = false; });
      background = [];
      document.body.style.overflow = lastOverflow;
      if (restoreFocus) burger.focus();
    }
  }
  drawer(false);
  burger.addEventListener('click', () => drawer(!expanded));
  close?.addEventListener('click', () => drawer(false));
  overlay.addEventListener('click', () => drawer(false));
  menu.addEventListener('click', event => {
    if (event.target.closest('a[href]')) drawer(false, false);
  });
  document.addEventListener('ck:searchopen', () => drawer(false));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') {
      if (panel && !panel.hidden) {
        showProjects(false);
        disclosure.focus();
      } else if (expanded) drawer(false);
    }
    if (!expanded || event.key !== 'Tab') return;
    const items = Array.from(menu.querySelectorAll('a[href],button:not(:disabled)'))
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    if (workbench) items.unshift(burger);
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  compact.addEventListener('change', () => drawer(false, false));
})();
