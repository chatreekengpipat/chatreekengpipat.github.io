/* Navigation and a worked example for the portfolio. */
(() => {
  'use strict';
  const example = document.querySelector('#oman-check');
  if (example) {
    const filters = example.querySelector('.case-filter');
    const buttons = [...filters.querySelectorAll('button')];
    const retest = example.querySelector('.case-retest');
    const amounts = { A: 50, B: 60 };
    const full = amounts.A + amounts.B;
    let centre = 'A';
    let corrected = false;
    const format = n => n.toFixed(3);

    function update() {
      const visible = amounts[centre] ?? full;
      const total = corrected ? visible : full;
      const name = centre === 'all' ? 'Both centres' : 'Centre ' + centre;
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.dataset.centre === centre));
      }
      example.querySelector('[data-visible]').textContent = format(visible);
      example.querySelector('[data-total]').textContent = format(total);
      example.style.setProperty('--visible', 100 * visible / full + '%');
      example.style.setProperty('--reported', 100 * total / full + '%');
      example.classList.toggle('balanced', visible === total);
      let result;
      if (centre === 'all') {
        result = 'Both centres are visible. Select a single centre to check whether the total follows the filter.';
      } else if (corrected) {
        result = name + ' is the only centre in the total. Both amounts match at ' + format(visible) + ' OMR.';
      } else {
        const hidden = centre === 'A' ? 'B' : 'A';
        result = 'The report includes ' + format(total - visible) + ' OMR from Centre ' + hidden +
          ' even though only ' + name + ' is visible.';
      }
      example.querySelector('.case-result').textContent = result;
      retest.textContent = corrected ? 'Show original' : 'Apply the fix';
    }

    filters.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button) return;
      centre = button.dataset.centre;
      update();
    });
    retest.addEventListener('click', () => {
      corrected = !corrected;
      update();
    });
    filters.hidden = retest.hidden = false;
    update();
  }

  // Open a collapsed section before the browser positions a fragment.
  function reveal(hash) {
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    const details = target?.closest('details.case-fold');
    if (details && !details.open) details.open = true;
  }
  // Preserve the height above the reader on reload, including other open stories.
  // History state stays local to this visit. Shared URLs open only their target.
  const folds = [...document.querySelectorAll('details.case-fold')];
  const foldKey = fold => fold.querySelector(':scope > section[id]')?.id
    || fold.querySelector('summary > span').textContent;
  const saved = history.state?.portfolioOpen;
  if (Array.isArray(saved)) {
    for (const fold of folds) fold.open = saved.includes(foldKey(fold));
  }
  function remember() {
    const portfolioOpen = folds.filter(fold => fold.open).map(foldKey);
    try { history.replaceState({ ...history.state, portfolioOpen }, ''); }
    catch { /* Reading and navigating still work without history storage. */ }
  }
  document.addEventListener('toggle', event => {
    if (folds.includes(event.target)) remember();
  }, true);
  reveal(location.hash);
  window.addEventListener('hashchange', () => {
    reveal(location.hash);
    remember();
  });
  document.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const link = e.target.closest('a[href^="#"]');
    if (link) reveal(link.hash);
  }, true);

  const chapters = [...document.querySelectorAll('.work-index a')].map(link => ({
    section: document.querySelector(link.hash),
    nav: document.querySelector('#primary-nav > li > a[href="' + link.hash + '"]')
  })).filter(c => c.section && c.nav);
  if (!chapters.length) return;
  let active, pending = false;
  function syncChapter() {
    pending = false;
    let current;
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    for (const {section, nav} of chapters) {
      if (atEnd || section.getBoundingClientRect().top <= Math.max(innerHeight * .28, 100)) current = nav;
    }
    if (active === current) return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    active = current;
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(syncChapter);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('toggle', schedule, true);
  schedule();
})();
