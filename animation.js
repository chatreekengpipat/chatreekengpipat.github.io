// =========================================
// CHATREE PORTFOLIO · Premium Animations v8
// =========================================

(function() {
  'use strict';

  // Mark JS as available (lets CSS opt into JS-only enhancements safely).
  document.documentElement.classList.add('js');

  // Single source of truth for motion preference. Honoured by every JS-driven
  // effect below so reduced-motion users get a calm, static page.
  const reduceMotionMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reduceMotionMQ.matches;

  // ===== 1. Smart Scroll Reveal (v10) =====
  // This function ONLY tags which blocks should animate (sets [data-reveal]).
  // ALL motion + visibility is handled by a pure CSS scroll-driven animation
  // (styles.css "SMART SCROLL REVEAL"). There is deliberately NO observer and
  // NO opacity toggling here: a JS/observer reveal can get stuck and trap
  // content invisible (it did, twice). A CSS view() timeline is derived from
  // scroll position at paint, so content can never be stuck — and if the
  // browser lacks support, or this script never runs, every block is visible.
  function initScrollReveal() {
    // Reduced-motion → don't even tag; CSS keeps everything calm and visible.
    if (prefersReducedMotion()) return;

    // Card/stat grids whose CHILDREN should cascade rather than the grid block.
    var GRID = '.impact-strip, .methodology-grid, .focus-grid, .projects-grid,' +
      '.tools-grid, .process-flow, .photo-grid, .ideas-grid, .coaches-grid,' +
      '.subjects-grid, .hyperparam-grid, .skill-cat-grid, .contact-grid,' +
      '.results-banner, .module-tags';
    // Cohesive blocks that should reveal as ONE unit (never descended into).
    var MEDIA = 'img, figure, table, svg, canvas, .dashboard-section,' +
      '.diagram-container, .code-window';
    var COHESIVE = GRID + ',' + MEDIA + ', .callout, .card, [class*="card"], blockquote';

    // Walk down single-wrapper chains (e.g. <section> → .content-section) to the
    // real content container, but stop at any self-contained block.
    function scopeOf(section) {
      var n = section;
      while (n.children.length === 1) {
        var c = n.firstElementChild;
        if (c.children.length <= 1 || c.matches(COHESIVE)) break;
        n = c;
      }
      return n;
    }

    function tag(el, kind) {
      if (!el || el.hasAttribute('data-reveal') || el.closest('[data-reveal]')) return;
      el.setAttribute('data-reveal', kind || (el.matches(MEDIA) ? 'media' : 'rise'));
    }

    document.querySelectorAll('section').forEach(function (section, idx) {
      if (idx === 0) return; // hero owns its own entrance
      var scope = scopeOf(section);
      Array.prototype.forEach.call(scope.children, function (child) {
        if (child.matches(GRID)) {
          // cascade grid items (CSS staggers them by nth-child)
          Array.prototype.forEach.call(child.children, function (c) { tag(c, 'grid'); });
        } else {
          tag(child);
        }
      });
    });
  }

  // ===== 2. Nav scroll effect =====
  function initNavScroll() {
    const nav = document.querySelector('nav');
    if (!nav) return;

    let lastScroll = 0;
    let ticking = false;

    function update() {
      const scrolled = window.scrollY;
      if (scrolled > 50) {
        nav.classList.add('scrolled');
      } else {
        nav.classList.remove('scrolled');
      }
      lastScroll = scrolled;
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
  }

  // ===== 3. Card FX — cursor spotlight (+ 3D tilt on big cards) =====
  // Pointer-tracked premium hover: a soft accent spotlight follows the cursor
  // inside the card (CSS reads --mx/--my), and the large feature cards add a
  // subtle 3D tilt toward the pointer. Replaces the old magnetic pull.
  // Pointer-only + motion-aware, so touch / reduced-motion get the calm card.
  function initCardFX() {
    if (prefersReducedMotion()) return;
    if (window.matchMedia('(hover: none)').matches) return;

    // Cards that get the cursor spotlight.
    const SPOT = '.project-card, .award-feature, .academic-feature, .focus-card,' +
      '.method-card, .tool-group, .edu-card, .impact-cell, .result-cell,' +
      '.algo-card, .task-section, .arch-mod, .trk-card, .hero-card';
    // The big feature cards also tilt.
    const TILT = '.award-feature, .academic-feature, .project-card';

    document.querySelectorAll(SPOT).forEach(card => {
      // Inject the spotlight layer (a child, so it never clobbers existing
      // ::before/::after used by the card).
      const glow = document.createElement('span');
      glow.className = 'fx-glow';
      glow.setAttribute('aria-hidden', 'true');
      card.appendChild(glow);
      card.classList.add('fx-spot');

      const tilt = card.matches(TILT);
      if (tilt) card.classList.add('fx-tilt');
      let raf = null;

      card.addEventListener('pointermove', (e) => {
        if (raf) return;
        raf = window.requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          if (tilt) {
            // Inline transform wins over every CSS hover rule cleanly; includes
            // the lift so the card still rises while it tilts.
            const ry = (px - 0.5) * 6;   // rotateY from horizontal position
            const rx = (0.5 - py) * 6;   // rotateX from vertical position
            card.style.transform =
              `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-6px)`;
          }
          raf = null;
        });
      });

      card.addEventListener('pointerleave', () => {
        if (tilt) card.style.transform = '';
      });
    });
  }

  // ===== 3b. Slim scroll-progress bar (index only) =====
  // Project pages already ship their own #fx-progress; only add ours when none
  // exists, so a page never gets two bars.
  function initScrollProgress() {
    if (document.getElementById('fx-progress') || document.getElementById('ck-progress')) return;
    const bar = document.createElement('div');
    bar.id = 'ck-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let ticking = false;
    function update() {
      const root = document.documentElement;
      const max = (root.scrollHeight - root.clientHeight) || 1;
      const p = Math.min((root.scrollTop || window.scrollY) / max, 1);
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  // ===== 4. Smooth anchor scrolling =====
  function initSmoothScroll() {
    // Home chapters can be nested in a positioned band. Native fragments use
    // the document's scroll padding, keep history and honor keyboard focus.
    if (document.body.classList.contains('portfolio-home')) return;
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        if (this.classList.contains('skip') || href === '#' || href.length < 2) return;

        const target = document.querySelector(href);
        if (!target) return;

        e.preventDefault();
        const top = target.offsetTop - 80;
        window.scrollTo({
          top: top,
          behavior: prefersReducedMotion() ? 'instant' : 'smooth'
        });
      });
    });
  }

  // ===== 5. Mouse parallax on hero =====
  function initHeroParallax() {
    if (prefersReducedMotion()) return;
    const hero = document.querySelector('.hero, .hero-v7');
    if (!hero) return;

    const heroVisual = hero.querySelector('.hero-visual, .hero-v7-right');
    if (!heroVisual) return;

    let rafId = null;

    hero.addEventListener('mousemove', (e) => {
      if (rafId) return;

      rafId = window.requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;

        // Subtle parallax
        heroVisual.style.transform = `translate(${x * -15}px, ${y * -15}px)`;
        rafId = null;
      });
    });

    hero.addEventListener('mouseleave', () => {
      heroVisual.style.transform = 'translate(0px, 0px)';
    });
  }

  // ===== 6. Number counter animation =====
  function initCounters() {
    // The final values are already in the DOM, so reduced-motion users simply
    // keep them — no count-up needed.
    if (prefersReducedMotion()) return;
    const counters = document.querySelectorAll('.impact-num, .hero-card-num, .academic-metric-val, .result-val, .workplace-stat-val');

    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        const el = entry.target;
        if (el.dataset.counted) return;
        el.dataset.counted = 'true';

        const text = el.textContent.trim();
        const match = text.match(/^([▲▼↑↓\s]*)([\d.,]+)(.*)$/);

        if (!match) return;

        const prefix = match[1] || '';
        const numStr = match[2];
        const suffix = match[3] || '';
        const num = parseFloat(numStr.replace(/,/g, ''));

        if (isNaN(num) || num === 0) return;

        const duration = 1500; // ทำให้วิ่งช้าลงนิดนึงเพื่อความหรูหรา
        const start = performance.now();
        const decimals = (numStr.split('.')[1] || '').length;

        function frame(now) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // Ease-out cubic
          const current = num * eased;

          let formatted;
          if (decimals > 0) {
            formatted = current.toFixed(decimals);
          } else {
            formatted = Math.round(current).toLocaleString('en-US');
          }

          el.textContent = prefix + formatted + suffix;

          if (progress < 1) {
            window.requestAnimationFrame(frame);
          } else {
            el.textContent = text; 
          }
        }

        window.requestAnimationFrame(frame);
        counterObserver.unobserve(el);
      });
    }, { threshold: 0.5 });

    counters.forEach(el => counterObserver.observe(el));
  }

  // ===== 3c. Back-to-top pill =====
  // Appears after a meaningful scroll on every page that loads this engine.
  // Motion-aware: reduced-motion users get an instant jump.
  function initBackToTop() {
    if (document.getElementById('ck-top')) return;
    var btn = document.createElement('button');
    btn.id = 'ck-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<span aria-hidden="true">↑</span>';
    var menu = document.getElementById('primary-nav');
    var compact = window.matchMedia('(max-width: 768px)');
    function mount() {
      if (compact.matches && menu) menu.before(btn);
      else document.body.appendChild(btn);
    }
    mount();
    compact.addEventListener('change', mount);
    var ticking = false;
    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      btn.classList.toggle('show', y > 620);
      btn.inert = y <= 620;
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    btn.addEventListener('click', function () {
      var start = document.getElementById('main-content') || document.querySelector('main, h1');
      if (start) {
        if (!start.hasAttribute('tabindex')) start.tabIndex = -1;
        start.focus({ preventScroll: true });
      }
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    });
    update();
  }

  // ===== Init when DOM ready =====
  function init() {
    initScrollReveal();
    initNavScroll();
    initScrollProgress();  // slim top progress bar (index)
    initBackToTop();       // back-to-top pill
    initSmoothScroll();
    initHeroParallax();
    initCounters();
    // Home defers the inspection arm to the page controller.
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
