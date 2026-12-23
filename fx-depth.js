/* ============================================================================
   ★ DEPTH THEME ★  fx-depth.js  (pairs with fx-depth.css)

   The moving half of the depth layer. The backdrop is a painted board with a
   live layer over it that runs while it can be seen.

     distribute()  finds prose blocks and marks them .tdist (Thai Distributed)
     stage()       tags blocks for the 3D scroll entrance ([data-d3])
     tilt          pointer / touch lean with a shared light (.d3-on)
     frames()      portraits: registration marks, float or sway
     deck()        the stacked portraits on the home page
     warp()        every chapter arrives once behind a beam of light
     kinetic()     blocks lean to the pointer, dip under a finger, trail the scroll

   Contract: decorative, no layout shift, passive listeners, nothing hidden by
   script. Motion parts do not start under prefers-reduced-motion. Opt out with
   <html data-depth-off> or localStorage.depth = "off".
   window.FxDepth = { off, on, distribute }.
   ============================================================================ */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement;
  if (w.FxDepth) return;
  /* the switches exist even while the layer is off, so FxDepth.on() can bring it back */
  var api = w.FxDepth = {
    off: function () { try { localStorage.setItem('depth', 'off'); } catch (e) {} w.location.reload(); },
    on: function () { try { localStorage.removeItem('depth'); } catch (e) {} w.location.reload(); },
    distribute: function () { return 0; }
  };
  if (root.hasAttribute('data-depth-off')) return;
  /* the stylesheet's static rules (Thai Distributed) key off the same attribute */
  try { if (localStorage.getItem('depth') === 'off') { root.setAttribute('data-depth-off', ''); return; } } catch (e) {}

  function media(q) { return w.matchMedia ? w.matchMedia(q) : { matches: false }; }
  var mqReduce = media('(prefers-reduced-motion: reduce)');
  var mqFine = media('(hover: hover) and (pointer: fine)');
  var mqPlain = media('(forced-colors: active), (prefers-contrast: more)');
  function reduced() { return !!mqReduce.matches || !!mqPlain.matches; }
  /* where an element sits across the page, whatever transform it is wearing */
  function pageX(el) { var x = 0; while (el) { x += el.offsetLeft; el = el.offsetParent; if (el) x += el.clientLeft; } return x; }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  var hasView = !!(w.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
  var hasIO = 'IntersectionObserver' in w;

  api.distribute = function () { return distribute(); };

  /* ==========================================================================
     1. THAI DISTRIBUTED TEXT
     Walk the text of the page, add up how much prose each block holds, and mark
     the blocks that are aligned to the start edge, wrap onto more than one line
     and are wide enough to read. Headings, labels, tables, code, navigation and
     anything centred or set in mono are left exactly as they are.
     ========================================================================== */
  var THAI = /[\u0E00-\u0E7F]/, THAI_ALL = /[\u0E00-\u0E7F]/g;
  var KEEP = 'script,style,noscript,template,svg,math,pre,code,kbd,samp,textarea,select,button,nav,table,label,' +
    'summary,figcaption,h1,h2,h3,h4,h5,h6,dt,[contenteditable],[data-tdist="off"],.no-tdist,.cks-ov,' +
    '[role="tablist"],[role="dialog"],[role="menu"],[aria-hidden="true"],.sg,.xt-strip';

  var MONO = /mono|courier|consolas/i;
  var CLEAR = /^(?:transparent|rgba\(0, 0, 0, 0\))$/;

  function distribute() {
    if (!d.body) return 0;
    var blocks = new Map(), seen = new Map();
    function look(el) {
      var v = seen.get(el);
      if (!v) { v = { cs: getComputedStyle(el), atom: null }; v.d = v.cs.display; seen.set(el, v); }
      return v;
    }
    /* a chip: code, a mono run, or an inline box with its own ground or outline.
       Its letters must never be pulled apart. */
    function chip(el, v) {
      if (v.atom === null) {
        v.atom = el.matches('code, kbd, samp, var, tt, mark') || MONO.test(v.cs.fontFamily.split(',')[0]) ||
          parseFloat(v.cs.borderTopWidth) > 0 || !CLEAR.test(v.cs.backgroundColor);
      }
      return v.atom;
    }
    var tw = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT, null), node;
    while ((node = tw.nextNode())) {
      // Skip structured data, script sources and large preformatted examples
      // before reading any styles or counting characters.
      if (/^(?:SCRIPT|STYLE|NOSCRIPT|TEXTAREA|PRE|OPTION)$/.test(node.parentNode.tagName)) continue;
      var t = node.nodeValue;
      if (t.length < 3) continue;
      var len = t.replace(/\s+/g, ' ').trim().length;
      if (len < 2) continue;
      var el = node.parentElement, hops = 0, atom = null;
      /* climb out of inline wrappers (b, a, span ...) to the block that sets the lines */
      while (el && el !== d.body && hops < 6) {
        var v = look(el);
        if (v.d !== 'inline' && v.d !== 'contents') break;
        if (!atom && chip(el, v)) atom = el;
        el = el.parentElement; hops++;
      }
      if (!el || el === d.body) continue;
      var rec = blocks.get(el);
      if (!rec) { rec = { n: 0, th: 0, chips: 0, atoms: null }; blocks.set(el, rec); }
      rec.n += len;
      if (atom) { rec.chips += len; (rec.atoms || (rec.atoms = [])).push(atom); }
      else if (THAI.test(t)) rec.th += (t.match(THAI_ALL) || []).length;
    }
    var out = [];
    blocks.forEach(function (rec, el) {
      if (el.classList.contains('tdist')) return;
      var prose = rec.n - rec.chips, thai = rec.th >= prose * .3;
      var min = thai ? 56 : 96;
      if (prose < min || el.closest(KEEP)) return;
      var cs = look(el).cs, ta = cs.textAlign, dp = cs.display, ws = cs.whiteSpace;
      if (ta !== 'start' && ta !== 'left' && ta !== 'justify' && ta !== '-webkit-auto') return;
      if (cs.direction === 'rtl') return;
      if (dp !== 'block' && dp !== 'list-item' && dp !== 'flow-root') return;
      if (ws !== 'normal' && ws !== 'pre-line') return;
      if (MONO.test(cs.fontFamily.split(',')[0])) return;
      /* lines the page balanced on purpose all stop short of the measure: sharing
         out that much space would stretch every one of them */
      if (ta !== 'justify' && /balance/.test((cs.textWrapStyle || '') + ' ' + (cs.textWrap || ''))) return;
      var wd = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (el.clientWidth <= 0) return;                     /* not laid out (closed tab, fold): done when it opens */
      var fs = parseFloat(cs.fontSize) || 16;
      /* a line needs enough letters to share its spare space without looking spaced out:
         Thai breaks between short words, Latin only at spaces, so Latin needs a longer line.
         Text the page already justifies is always better off shared between letters. */
      if (ta !== 'justify' && wd < fs * (thai ? 12 : 19)) return;
      /* chips take no share, so the prose around them needs room to */
      if (rec.chips && (wd < fs * 30 || rec.chips > prose * .6)) return;
      var lh = parseFloat(cs.lineHeight) || fs * 1.3;
      if (el.clientHeight < lh * 1.7) return;              /* one line: nothing to share out */
      out.push([el, rec.atoms]);
    });
    for (var i = 0; i < out.length; i++) {
      out[i][0].classList.add('tdist');
      if (out[i][1]) for (var k = 0; k < out[i][1].length; k++) out[i][1][k].classList.add('tdist-chip');
    }
    return out.length;
  }

  /* closed folds and tab panels have no width yet: look again when one opens */
  var redo = 0;
  function later() {
    if (redo) return;
    redo = w.setTimeout(function () { redo = 0; try { distribute(); } catch (e) {} }, 160);
  }
  function watchOpen() {
    d.addEventListener('toggle', later, true);
    d.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('summary, [role="tab"], [aria-controls], [aria-expanded], [data-tab], [data-lens]') : null;
      if (t) later();
    }, { passive: true });
    /* a rotated phone or a resized window changes which blocks are wide enough:
       start again from the page's own alignment. Width changes only: the mobile
       address bar sliding away changes the height and is ignored. */
    var lastW = w.innerWidth, again = 0;
    w.addEventListener('resize', function () {
      if (w.innerWidth === lastW) return;
      lastW = w.innerWidth;
      w.clearTimeout(again);
      again = w.setTimeout(function () {
        try {
          each(d.querySelectorAll('.tdist'), function (el) { el.classList.remove('tdist'); });
          each(d.querySelectorAll('.tdist-chip'), function (el) { el.classList.remove('tdist-chip'); });
          distribute();
        } catch (e) {}
      }, 260);
    }, { passive: true });
  }

  /* ==========================================================================
     2. 3D SCROLL ENTRANCE
     Portfolio pages: animation.js has already marked the blocks ([data-reveal]);
     they are handed over to [data-d3] so one system drives them on every screen.
     Lab and FI pages keep their own section reveal; here the blocks inside a
     section and the cards inside rows are tagged. A block gets .d3-live while
     it is near the viewport, so only a handful of scroll timelines exist at any
     time.
     ========================================================================== */
  var ROWS = '.grid2 > *, .grid3 > *, .kpis > *, .kpis5 > *, .chapter .grid > *, .chapter .stats > *, ' +
    '.chapter .method > *, .chapter .tbls > *, .chapter .scope-cols > *';
  /* Lab pages: the blocks of a section (tables, callouts, lists, tools). Headings
     and running text stay with the section's own reveal. */
  var BLOCKS = '.wrap > section > *';
  var NOT_BLOCK = 'h1, h2, h3, h4, h5, h6, p, hr, br, script, style, template, .sec-head, .seealso, ' +
    '.grid2, .grid3, .kpis, .kpis5';
  var MEDIA = 'table, figure, img, svg, canvas, .tw, .tblwrap';
  /* Diagrams that draw their own lines from measured boxes (the home tax-flow
     map) keep the page's flat reveal: measured mid-tilt, the lines would be
     drawn foreshortened and stay that way. */
  /* (its own name: an earlier `var KEEP` above lists what Thai Distributed leaves alone,
     and reusing the name replaced that list for the whole page) */
  var KEEP3D = '#arm-study, .car-study, .lab-assembly, .kit-dfd, .kit-swim, .lab-tools, .lab-table, .lab-route, .hub-search, .practice, .gr-stage, .tm-sx, #taxflow, [data-d3-off], .sg-fig, .sp, .xf, .jx, .xc, .xo, .kq, .sx, .s3d-host';

  function stage() {
    if (reduced() || !hasView || !hasIO || mqPlain.matches) return;
    var els = [], vh = w.innerHeight || root.clientHeight;
    each(d.querySelectorAll('[data-reveal]'), function (el) {
      if (el.closest(KEEP3D) || el.querySelector(KEEP3D)) return;
      var k = el.getAttribute('data-reveal');
      el.removeAttribute('data-reveal');
      el.setAttribute('data-d3', k === 'grid' ? 'grid' : k === 'media' ? 'media' : 'rise');
      el.setAttribute('data-d3r', '');            /* was a reveal block: see :where([data-d3r]) in the CSS */
      els.push(el);
    });
    each(d.querySelectorAll(BLOCKS), function (el) {
      if (el.hasAttribute('data-d3') || el.matches(NOT_BLOCK) || el.closest('[data-d3]') || el.closest(KEEP3D) || el.querySelector(KEEP3D)) return;
      el.setAttribute('data-d3', el.matches(MEDIA) ? 'media' : 'rise');
      els.push(el);
    });
    each(d.querySelectorAll(ROWS), function (el) {
      if (el.hasAttribute('data-d3') || el.closest('[data-d3]') || el.closest(KEEP3D) || el.querySelector(KEEP3D)) return;
      el.setAttribute('data-d3', 'grid');
      els.push(el);
    });
    if (!els.length) return;

    /* read once, then write */
    var info = els.map(function (el) {
      var r = el.getBoundingClientRect(), p = el.parentElement, side = '';
      if (el.getAttribute('data-d3') !== 'grid' && p && p.children.length === 2) {
        var o = p.children[0] === el ? p.children[1] : p.children[0], q = o.getBoundingClientRect();
        if (r.width && q.width && Math.abs(r.top - q.top) < Math.max(r.height, q.height) * .6 &&
            (r.right <= q.left + 4 || q.right <= r.left + 4)) side = r.left < q.left ? 'left' : 'right';
      }
      return { top: r.top, bottom: r.bottom, h: r.height, side: side };
    });
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) es[i].target.classList.toggle('d3-live', es[i].isIntersecting);
    }, { rootMargin: '70% 0px 70% 0px' });
    /* how long each block takes to stand up is worked out in the stylesheet
       (--d3-t, capped at the block's entry range); only the stagger is set here */
    els.forEach(function (el, i) {
      var f = info[i], a = 0;
      if (f.h > vh * .92) el.setAttribute('data-d3', 'flat');
      else if (f.side) el.setAttribute('data-d3', f.side);
      if (f.h) {
        if (el.getAttribute('data-d3') === 'grid') {
          /* cards in the same row: each one starts a touch after its neighbour */
          for (var j = i - 1; j >= 0 && els[j].parentElement === el.parentElement; j--) {
            if (Math.abs(info[j].top - f.top) < 6) a += 7;
          }
          a = Math.min(a, 35);
        }
        if (a) el.style.setProperty('--d3-a', a + '%');
      }
      if (f.bottom > -vh * .7 && f.top < vh * 1.7) el.classList.add('d3-live');
      io.observe(el);
    });
  }

  /* Lab and FI pages reveal their sections with their own one-shot observer.
     Blocks that fit on the screen start that reveal tipped back in space
     (.d3-pose). When and whether they appear stays entirely theirs. */
  function poses() {
    if (reduced()) return;
    var vh = w.innerHeight || root.clientHeight, pick = [];
    each(d.querySelectorAll('.kit-reveal:not(.kit-in):not(.d3-pose), .rv:not(.rv-in):not(.d3-pose)'), function (el) {
      var h = el.offsetHeight;
      if (h && h < vh * .8) pick.push(el);
    });
    pick.forEach(function (el) { el.classList.add('d3-pose'); });
  }

  /* ==========================================================================
     3. 3D TILT + LIGHT
     One delegated listener. An element qualifies the first time the pointer
     meets it (card-like, sensible size, no controls inside, not already moved
     by its own transform). While an element is driven it carries .d3-on and
     four numbers; a single rAF loop eases them, so the lean has weight and
     settles instead of snapping.
     ========================================================================== */
  var CARD = /^(?:[\w-]*card|[\w-]*cell|[\w-]+-stat|stat|callout|kpi|imgleaf|saythis|keybox|qbox|doc|award-shot|d3-frame|d3-hd)$/;
  var NOT_IN = '#arm-study, .kit-dfd, .kit-swim, .lab-tools, .lab-table, .lab-route, .hub-search, .gr-stage, .tm-sx, .s3d-host, #sap-tax, #playground, .pg-band, .tool, .cks-ov, nav, table, form, [role="dialog"], ' +
    '[data-d3-off], [class*="sim-"], [class*="kanban"], .portrait-deck .deck-card, .sg-fig, .sp, .xf, .jx, .xc, .xo, .kq, .sx';
  var verdict = new WeakMap();
  var live = [];                 /* elements currently driven */
  var glare = null, glareFor = null, raf = 0;

  /* A hover lift is fine to take over; a turned, flipped or placed element is not. */
  function restful(t) {
    if (t === 'none') return true;
    var m = /^matrix\(([^)]+)\)$/.exec(t);
    if (!m) return false;
    var v = m[1].split(',').map(parseFloat);
    return Math.abs(v[0] - 1) < .12 && Math.abs(v[3] - 1) < .12 && Math.abs(v[1]) < .02 && Math.abs(v[2]) < .02 &&
      Math.abs(v[4]) < 20 && Math.abs(v[5]) < 20;
  }

  function qualifies(el) {
    var v = verdict.get(el);
    if (v !== undefined) return v;
    v = false;
    var frame = el.classList.contains('d3-frame'), head = el.classList.contains('d3-hd');
    if (frame || head || !el.closest(NOT_IN)) {
      var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      var sized = frame || head || (r.width >= 150 && r.width <= 900 && r.height >= 70 && r.height <= 680);
      var plain = frame || el.hasAttribute('data-d3') || restful(cs.transform);
      var surface = frame || head || parseFloat(cs.borderTopWidth) > 0 || cs.boxShadow !== 'none' ||
        (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') || cs.backgroundImage !== 'none';
      var busy = !frame && !head && el.querySelector('input, select, textarea, button, canvas, video, iframe, [contenteditable], [draggable="true"]');
      v = !!(sized && plain && surface && !busy && cs.display !== 'inline' && cs.position !== 'fixed' && cs.position !== 'sticky');
    }
    verdict.set(el, v);
    return v;
  }

  function stateOf(el) {
    for (var i = 0; i < live.length; i++) if (live[i].el === el) return live[i];
    var s = { el: el, rx: 0, ry: 0, k: 0, px: 0, py: 0, tx: 0, ty: 0, tk: 0, tpx: 0, tpy: 0, hold: 0,
      head: el.classList.contains('d3-hd'), frame: el.classList.contains('d3-frame'),
      spot: el.classList.contains('fx-spot'), rect: null, ox: null };
    live.push(s);
    el.classList.add('d3-on');
    return s;
  }

  function aim(s, x, y, gain) {
    var r = s.rect || (s.rect = (s.head ? textRect(s.el) : null) || s.el.getBoundingClientRect());
    if (!r.width || !r.height) { wake(); return; }
    /* leaning grows a surface by a few pixels: one that touches the right edge of
       the window stays flat, so the page can never be pushed sideways */
    if (root.clientWidth - r.right < 14) { s.tx = 0; s.ty = 0; s.tk = 0; s.tpx = 0; s.tpy = 0; wake(); return; }
    if (s.head && (x < r.left - 48 || x > r.right + 48 || y < r.top - 28 || y > r.bottom + 28)) {
      s.tx = 0; s.ty = 0; s.tk = 0; s.tpx = 0; s.tpy = 0; wake(); return;
    }
    var nx = Math.max(-1, Math.min(1, ((x - r.left) / r.width - .5) * 2));
    var ny = Math.max(-1, Math.min(1, ((y - r.top) / r.height - .5) * 2));
    /* large surfaces lean less: the edge of a wide card should not travel far */
    var size = Math.max(r.width, r.height);
    var max = (s.frame ? 8 : s.head ? 3 : size > 620 ? 2.6 : size > 380 ? 4 : 5.5) * (gain || 1);
    s.tx = -ny * max; s.ty = nx * max * 1.15; s.tk = 1; s.tpx = nx; s.tpy = ny;
    if (s.head && s.ox === null) {
      var b = s.el.getBoundingClientRect();
      s.ox = b.width ? ((r.left + r.width / 2 - b.left) / b.width * 100).toFixed(1) + '%' : '50%';
      s.el.style.setProperty('--d3-ox', s.ox);
    }
    if (!s.head && !s.spot && glare) light(s.el, r, x, y);
    wake();
  }

  /* A block that is still standing up at the foot of the window belongs to the
     entrance; leaning it now would make it jump. */
  function arriving(el) {
    if (!el.classList.contains('d3-live')) return false;
    var r = el.getBoundingClientRect(), vh = w.innerHeight || root.clientHeight;
    return r.bottom > vh && vh - r.top < 300;
  }

  function release(s) { s.tx = 0; s.ty = 0; s.tk = 0; s.tpx = 0; s.tpy = 0; s.hold = 0; if (glareFor === s.el) dim(); wake(); }

  /* a heading is a full-width box; lean it around its words, not the empty line */
  function textRect(el) {
    try {
      var rg = d.createRange(); rg.selectNodeContents(el);
      var r = rg.getBoundingClientRect();
      return r.width > 20 ? r : null;
    } catch (e) { return null; }
  }

  function light(el, r, x, y) {
    var g = glare.style;
    g.left = r.left + 'px'; g.top = r.top + 'px'; g.width = r.width + 'px'; g.height = r.height + 'px';
    if (glareFor !== el) { g.borderRadius = getComputedStyle(el).borderRadius; glareFor = el; }
    g.setProperty('--gx', (x - r.left).toFixed(0) + 'px');
    g.setProperty('--gy', (y - r.top).toFixed(0) + 'px');
    glare.classList.add('on');
  }
  function dim() { glareFor = null; if (glare) glare.classList.remove('on'); }

  function wake() { if (!raf) raf = w.requestAnimationFrame(step); }
  function step(now) {
    raf = 0;
    for (var i = live.length - 1; i >= 0; i--) {
      var s = live[i], st = s.el.style, e = .16;
      if (s.hold && now > s.hold) release(s);
      s.rx += (s.tx - s.rx) * e; s.ry += (s.ty - s.ry) * e; s.k += (s.tk - s.k) * e;
      s.px += (s.tpx - s.px) * e; s.py += (s.tpy - s.py) * e;
      var still = Math.abs(s.tx - s.rx) + Math.abs(s.ty - s.ry) + Math.abs(s.tk - s.k) * 4 < .02;
      if (still && !s.tk && !s.hold) {
        s.el.classList.remove('d3-on');
        st.removeProperty('--d3-rx'); st.removeProperty('--d3-ry'); st.removeProperty('--d3-k');
        st.removeProperty('--d3-px'); st.removeProperty('--d3-py');
        live.splice(i, 1);
        continue;
      }
      st.setProperty('--d3-rx', s.rx.toFixed(3)); st.setProperty('--d3-ry', s.ry.toFixed(3));
      st.setProperty('--d3-k', s.k.toFixed(3));
      st.setProperty('--d3-px', s.px.toFixed(3)); st.setProperty('--d3-py', s.py.toFixed(3));
      if (!still || s.hold) wake();
    }
  }

  function cardLike(el) {
    var c = el.classList;
    for (var i = 0; i < c.length; i++) if (CARD.test(c[i])) return true;
    return false;
  }
  function target(node) {
    if (node?.closest?.('.ck-inspect, .ck-model-view')) return null;
    var el = node && node.nodeType === 1 ? node : node && node.parentElement, depth = 0;
    while (el && el !== d.body && depth++ < 14) {
      if (cardLike(el) && qualifies(el)) return el;
      el = el.parentElement;
    }
    return null;
  }

  function tiltStart() {
    if (reduced() || mqPlain.matches) return;
    glare = d.createElement('div');
    glare.id = 'd3-glare';
    glare.setAttribute('aria-hidden', 'true');
    d.body.appendChild(glare);

    var over = null, lastEv = null, moveRaf = 0;
    function halt() {
      over = lastEv = null;
      dim();
      if (moveRaf) w.cancelAnimationFrame(moveRaf);
      if (raf) w.cancelAnimationFrame(raf);
      raf = moveRaf = 0;
      live.forEach(s => {
        s.el.classList.remove('d3-on');
        for (const key of ['rx','ry','k','px','py']) s.el.style.removeProperty('--d3-'+key);
      });
      live.length = 0;
    }
    d.addEventListener('visibilitychange',function () { if (d.hidden) halt(); });
    mqReduce.addEventListener?.('change',halt);
    mqPlain.addEventListener?.('change',halt);
    d.addEventListener('pointerover', function (e) {
      if (reduced() || e.pointerType === 'touch') return;
      var el = target(e.target);
      if (el && arriving(el)) el = null;
      if (el === over) return;
      if (over) { var o = find(over); if (o) release(o); }
      over = el;
      if (el) { var s = stateOf(el); s.rect = null; aim(s, e.clientX, e.clientY); }
    }, { passive: true });
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !over) return;
      lastEv = e;
      if (moveRaf) return;
      moveRaf = w.requestAnimationFrame(function () {
        moveRaf = 0;
        if (!over || !lastEv) return;
        /* a surface that settled flat while the pointer was on it (the empty
           end of a heading) picks up again as soon as the pointer moves */
        var s = find(over);
        if (!s) { s = stateOf(over); s.rect = null; }
        aim(s, lastEv.clientX, lastEv.clientY);
      });
    }, { passive: true });
    root.addEventListener('pointerleave', function () { if (over) { var s = find(over); if (s) release(s); over = null; } }, { passive: true });
    w.addEventListener('scroll', function () {
      /* the page moved under the pointer: measure again on the next move */
      for (var i = 0; i < live.length; i++) live[i].rect = null;
      if (glareFor) dim();
    }, { passive: true });

    /* touch: a short lean where the finger lands, then it settles by itself.
       Swaying portraits are left alone (they already move). */
    d.addEventListener('touchstart', function (e) {
      if (reduced()) return;
      var p = e.touches && e.touches[0]; if (!p) return;
      var el = target(e.target);
      if (!el || arriving(el) || (el.classList.contains('d3-frame') && !mqFine.matches)) return;
      var s = stateOf(el); s.rect = null;
      aim(s, p.clientX, p.clientY, .8);
      s.hold = performance.now() + 900;
    }, { passive: true });
  }
  function find(el) { for (var i = 0; i < live.length; i++) if (live[i].el === el) return live[i]; return null; }

  /* ==========================================================================
     4. 3D HEADINGS
     Big headings join the tilt system as .d3-hd. The hero signature stays still
     by design (it is the one element that must always read cleanly).
     ========================================================================== */
  function headings() {
    if (reduced()) return;
    var hs = d.querySelectorAll('h1, h2'), pick = [];
    each(hs, function (h) {
      if (h.classList.contains('ck-signature') || h.closest('nav, .cks-ov, [role="dialog"], [data-d3-off]')) return;
      var cs = getComputedStyle(h);
      if (parseFloat(cs.fontSize) < 26 || cs.transform !== 'none' || cs.display === 'none') return;
      pick.push(h);
    });
    pick.forEach(function (h) { h.classList.add('d3-hd'); });
  }

  /* ==========================================================================
     5. PORTRAIT FRAMES, ORBIT, DECK
     ========================================================================== */
  var FRAMES = '.hero-photo-frame, .workplace-photo-single, .acad-photo, .portrait-deck, .mv-hero-photo';
  var seen = null;               /* IntersectionObserver that switches .d3-vis */

  function watch(el) {
    if (!hasIO) { el.classList.add('d3-vis'); return; }
    if (!seen) seen = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) es[i].target.classList.toggle('d3-vis', es[i].isIntersecting);
    }, { rootMargin: '40px' });
    seen.observe(el);
  }

  function frames() {
    each(d.querySelectorAll(FRAMES), function (f) {
      f.classList.add('d3-frame');
      var deck = f.classList.contains('portrait-deck');
      each(deck ? f.querySelectorAll('.deck-card') : [f], function (host) {
        if (host.querySelector(':scope > .d3-hud') || getComputedStyle(host).position === 'static') return;
        var hud = d.createElement('span');
        hud.className = 'd3-hud'; hud.setAttribute('aria-hidden', 'true');
        host.appendChild(hud);
      });
      /* badges and captions laid over the picture slide against it; a caption
         that sits below the picture in the flow stays where it is */
      each(f.children, function (ch) {
        if (ch.matches('figcaption, [class*="badge"], [class*="overlay"]') && getComputedStyle(ch).position === 'absolute') ch.classList.add('d3-lift');
      });
      if (!reduced()) watch(f);
    });
    if (!reduced()) each(d.querySelectorAll('.btn.btn-primary'), watch);
  }

  /* The two landing pages have their own scenes. On other routes, load only
     the relevant library, with a separate namespace for the Lab's pages. */
  function toolLibrary(slug,lab) {
    if (lab) return import('./fi-tax-lab/kit-instruments.js?v=1');
    if (/^(fi-tax-consultant-scope|muvmi|project[1-5]|senior-project)$/.test(slug)) {
      return import('./kit-projects.js?v=1');
    }
    if (/^(lesson-|fi-document-simulator|fico-config-simulator|finance-functional-module|glossary|metrics|oman-vat-report-case-study|quiz|sap-expert-track|sap-tax-machine)/.test(slug)) {
      return import('./kit-lessons.js?v=1');
    }
    return import('./kit-architecture.js?v=1');
  }

  // Camera approach in radians and duration in ms. Flat tools start above
  // their work surface. Tall lifting equipment starts close to eye level.
  function approach(slug) {
    if (/^(project[145]|fi-tax-consultant-scope|business-architecture|organization-map|model-lab|frm2-mm-wht-certificate)$/.test(slug)) {
      return {yaw:-.62,pitch:-.32,duration:2250};
    }
    if (/^(project2|colophon|lesson-essential-tables|lesson-fi-landscape|functional-specification|blueprint|se16n|doc-verification|fico-config-simulator)$/.test(slug)) {
      return {yaw:.52,pitch:.55,duration:1650};
    }
    if (/^(muvmi|senior-project|lesson-vat-engine|sap-tax-machine|value-streams|operating-model|wht|rel-loss-carryforward)$/.test(slug)) {
      return {yaw:-1.14,pitch:.12,duration:2350};
    }
    return {yaw:-.86,pitch:.28,duration:1800};
  }

  let backgroundPaused = false;
  function instrument() {
    const h = d.querySelector('h1');
    if (!h || mqPlain.matches) return;
    const ledger = d.querySelector('.lab-assembly');
    const home = !!d.querySelector('#arm-study');
    let shell, draw, camera, size = 0, inspecting = false;
    const intro = !location.hash && scrollY<=16 && !reduced() && !backgroundPaused;
    let requested = 0, shown = true, until = 0, last = 0, started = 0;
    let x = 0, y = 0, gx = 0, gy = 0, opening = false;
    let pending = intro && !home && !ledger;
    const allow = () => !reduced() && !backgroundPaused && !d.hidden && shown && !inspecting;

    function paint(moving,turn=0,cycle=0) {
      if (!draw || !size || !shown || d.hidden || mqPlain.matches) return;
      // Supersample the settled frame. Keep transient buffers small on touch.
      // A settled frame matches the screen's own pixels (a phone at 3x gets 3x).
      const res = Math.min(moving ? 328 : 640,Math.ceil(size*(moving ? 1.35 : Math.max(2.2,Math.min(3,w.devicePixelRatio || 1)))));
      draw(res,.39+.68*x+turn*camera.yaw,.44-.36*y+turn*camera.pitch,
        cycle + (1-cycle)*Math.min(1,.82*Math.hypot(x,y)));
    }
    function clear() {
      if (requested) cancelAnimationFrame(requested);
      clearTimeout(until);
      requested = last = started = gx = gy = x = y = 0;
      opening = false;
      if (ledger) ledger.style.removeProperty('transform');
      paint(false);
    }
    function step(now) {
      requested = 0;
      if (!allow()) return clear();
      if (opening && !started) started=now;
      const f = last ? 1-Math.exp(-Math.min(80,now-last)/115) : .15;
      last = now;
      x += (gx-x)*f;
      y += (gy-y)*f;
      const p = opening ? Math.min(1,(now-started)/camera.duration) : 1;
      opening = p<1;
      const moving = opening || Math.abs(gx-x)+Math.abs(gy-y)>.008;
      if (moving) requested = requestAnimationFrame(step);
      else { last = 0; x = gx; y = gy; }
      if (ledger) ledger.style.transform = 'perspective(920px) rotateX('+(-y*13)+'deg) rotateY('+(x*22)+'deg)';
      else paint(moving,(1-p)**3,.5-.5*Math.cos(2*Math.PI*p));
    }
    function wake() {
      if (allow() && !requested && (draw || ledger)) requested=requestAnimationFrame(step);
    }
    function showTool() {
      if (!draw || !shown) return;
      if (pending && allow()) {
        pending = false;
        opening = true;
        wake();
      } else paint(false);
    }
    function center() {
      gx = gy = 0;
      if (x || y) wake();
    }
    function follow(e) {
      if (!allow() || !e.isPrimary || e.target.closest?.('.ck-inspect')) return;
      // A tap over the illustration replays its working stroke. The canvas
      // never captures the gesture, so vertical scrolling and links still work.
      if (draw && e.type === 'pointerdown') {
        const b = shell.getBoundingClientRect();
        if (e.clientX>=b.left && e.clientX<b.right && e.clientY>=b.top && e.clientY<b.bottom) {
          started = 0;
          opening = true;
        }
      }
      gx = e.clientX/root.clientWidth*2-1;
      gy = e.clientY/w.innerHeight*2-1;
      wake();
      if (e.pointerType !== 'mouse') {
        clearTimeout(until);
        until = setTimeout(center,950);
      }
    }
    if (!home && !ledger) {
      const slug = location.pathname.split('/').pop().replace(/\.html$/,'');
      const lab = location.pathname.includes('/fi-tax-lab/');
      shell = d.createElement('span');
      shell.className = 'ck-instrument';
      camera = approach(slug);
      const canvas = d.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      shell.append(canvas);
      h.prepend(shell);
      shown = !hasIO;
      function measure() {
        const width = shell.clientWidth;
        if (size===width) return;
        size = width;
        paint(false);
      }
      measure();
      if (w.ResizeObserver) new ResizeObserver(measure).observe(shell);
      else w.addEventListener('resize',measure,{passive:true});
      Promise.all([import('./kit-render.js?v=2'),toolLibrary(slug,lab)])
        .then(([engine,library])=>{
          const model=library.default[slug];
          if (!model) { shell.remove(); return; }
          draw=engine.renderer(canvas,model);
          showTool();
          shell.dataset.tool=(lab ? 'lab/' : '')+slug;
          if (!w.HTMLDialogElement?.prototype.showModal) return;
          const inspect = d.createElement('button');
          inspect.className = 'ck-inspect';
          inspect.type = 'button';
          inspect.setAttribute('aria-haspopup','dialog');
          inspect.setAttribute('aria-label','View 3D model');
          inspect.innerHTML = '<svg viewBox="0 0 20 20" width="15" height="15" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><path d="M2 8V2h6m4 0h6v6m0 4v6h-6m-4 0H2v-6"/></svg>';
          // Only the user who asks for the larger model needs its controls.
          inspect.addEventListener('click', async () => {
            if (inspecting) return;
            inspecting = true;
            clear();
            inspect.setAttribute('aria-busy','true');
            try {
              const {openModel} = await import('./kit-inspect.js?v=2');
              inspect.removeAttribute('aria-busy');
              if (d.hidden || d.querySelector('dialog[open]')) return;
              await openModel(engine.renderer,model,shell.dataset.tool);
              inspect.focus({preventScroll:true});
            } catch {
              inspect.title = 'Unable to open the model. Try again.';
            } finally {
              inspect.removeAttribute('aria-busy');
              inspecting = false;
            }
          });
          shell.append(inspect);
        })
        .catch(()=>shell.remove());
    }
    if (shell || ledger) {
      if (hasIO) new IntersectionObserver(([entry])=>{
        shown = entry.isIntersecting;
        if (!shown) clear();
        else showTool();
      }).observe(shell || ledger);
      for (const type of ['pointerdown','pointermove']) d.addEventListener(type,follow,{passive:true});
      d.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse') center();},{passive:true});
      w.addEventListener('blur',center);
      d.addEventListener('visibilitychange',clear);
      d.addEventListener('ck:fieldchange',clear);
      mqReduce.addEventListener?.('change',clear);
      mqPlain.addEventListener?.('change',clear);
    }
    if (!intro || d.hidden || !h.animate) return;
    const line = d.createElement('div');
    line.className='ck-index-line';
    line.setAttribute('aria-hidden','true');
    d.body.append(line);
    line.addEventListener('animationend',()=>line.remove(),{once:true});
    /* the home page opens with its own arrival (html.warp-boot) */
    if (root.classList.contains('warp-boot')) return;
    h.animate([{rotate:'1 0 0 24deg',translate:'0 10px',opacity:.62},{}],
      {duration:735,easing:'cubic-bezier(.2,.73,.16,1)'});
  }

  /* Stacked portraits. Markup and the no-script state (first portrait only)
     live in the page; this arranges the cards in depth and turns them over. */
  function deck(el) {
    var cards = Array.prototype.slice.call(el.querySelectorAll('.deck-card'));
    if (cards.length < 2) return;
    var order = cards.map(function (c, i) { return i; });
    var dots = [], timer = 0, onScreen = false, stopped = reduced(), busy = false;

    var nav = d.createElement('div');
    nav.className = 'deck-nav';
    cards.forEach(function (c, i) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'deck-dot';
      b.setAttribute('aria-label', 'Show portrait ' + (i + 1) + ' of ' + cards.length);
      b.addEventListener('click', function (e) { e.stopPropagation(); stop(); go(i); });
      nav.appendChild(b); dots.push(b);
    });
    var toggle = d.createElement('button');
    toggle.type = 'button'; toggle.className = 'deck-toggle';
    toggle.addEventListener('click', function (e) { e.stopPropagation(); if (stopped) { stopped = false; plan(); } else stop(); label(); });
    nav.appendChild(toggle);
    el.appendChild(nav);
    function label() {
      toggle.setAttribute('aria-label', stopped ? 'Play portrait rotation' : 'Pause portrait rotation');
      toggle.classList.toggle('is-paused', stopped);
      el.classList.toggle('deck-stopped', stopped);
    }

    function apply() {
      order.forEach(function (ci, pos) {
        var c = cards[ci];
        c.setAttribute('data-pos', pos);
        c.classList.toggle('is-front', pos === 0);
        if (pos === 0) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
        /* the dot of the portrait in front is the current one, not a switch */
        if (pos === 0) dots[ci].setAttribute('aria-current', 'true'); else dots[ci].removeAttribute('aria-current');
      });
    }
    function next(animate) {
      var out = order.shift(); order.push(out);
      if (animate !== false && !reduced()) {
        var c = cards[out];
        busy = true;
        c.classList.add('is-leaving');
        w.setTimeout(function () { c.classList.remove('is-leaving'); busy = false; }, 980);
      }
      apply();
    }
    function go(i) { var guard = 0; while (order[0] !== i && guard++ < cards.length) next(order[1] === i); }
    function stop() { stopped = true; w.clearTimeout(timer); label(); }
    function plan() {
      w.clearTimeout(timer);
      if (stopped || !onScreen || d.hidden) return;
      timer = w.setTimeout(function () {
        /* wait while someone is looking at a card (pointer or focus on it);
           the controls themselves do not hold the deck */
        var inNav = nav.matches(':hover') || nav.contains(d.activeElement);
        if (inNav || (!el.matches(':hover') && !el.contains(d.activeElement))) next();
        plan();
      }, 5200);
    }

    /* the fan reaches about a tenth of a card past each side: close it up when
       the edge of the window is nearer than that */
    function fit() {
      var wd = el.offsetWidth, x = pageX(el);
      if (!wd) return;
      var room = Math.min(x, root.clientWidth - x - wd) - 14;
      el.style.setProperty('--dk-fan', Math.max(0, Math.min(1, room / (wd * .1))).toFixed(2));
    }

    el.classList.add('deck-ready');
    apply(); label(); fit();
    if ('ResizeObserver' in w) new ResizeObserver(fit).observe(el);
    w.addEventListener('resize', fit, { passive: true });
    el.addEventListener('click', function (e) {
      if (busy || (e.target.closest && e.target.closest('a, button'))) return;
      next(); plan();
    });
    if (hasIO) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; plan(); }, { threshold: .35 }).observe(el);
    else { onScreen = true; plan(); }
    d.addEventListener('visibilitychange', plan);
    mqReduce.addEventListener?.('change',function(){if (reduced()) stop();});
    mqPlain.addEventListener?.('change',function(){if (reduced()) stop();});
  }

  /* The board (pools of light, distant points, the data buses) is painted once
     at each size. A second canvas over it runs for as long as it can be seen:
     packets travel the buses in both directions, a network drifts at the sides
     and passes signals from node to node, a tap sends a ripple through it, a
     chapter that arrives sends a shock line across the window and the page
     opens in a burst of warp streaks. Two soft lights and a ground grid move on
     the compositor. The loop stops for a hidden tab, a paused field, focus
     mode and open dialogs, and thins itself out when a frame costs too much. */
  function signalField() {
    const field = d.createElement('div');
    field.className = 'ck-field';
    field.setAttribute('aria-hidden', 'true');
    const sky = d.createElement('canvas'), live = d.createElement('canvas');
    const ctx = sky.getContext('2d'), lx = live.getContext('2d');
    if (!ctx || !lx) return;
    live.className = 'ck-live';
    const layer = name => { const n = d.createElement('i'); n.className = name; return n; };
    const fixed = [layer('ck-aura'), layer('ck-aura ck-aura-b'), layer('ck-grid'), sky, live];
    field.append(...fixed);
    const compact = media('(max-width: 720px)');
    const subdued = media('print, (forced-colors: active), (prefers-contrast: more)');
    const coarse = media('(pointer: coarse)');
    const key = 'ck:field-paused';
    let paused = false;
    try {
      if (localStorage.getItem('fx') === 'off') { backgroundPaused = true; return; }
      paused = localStorage.getItem(key) === '1';
    } catch {}
    let width = 0, height = 0, scale = 1, toggle;
    let tracks = [], packets = [], nodes = [], signals = [], rings = [], shocks = [], streaks = [];
    let ink = ['23,82,208', '0,134,196', '173,108,36'], dark = false, mobile = false, quality = 0;
    let raf = 0, prev = 0, clock = 0, cost = 0, frames = 0, odd = false, blocked = false, armed = false;
    let pointer = null, lastY = 0, speed = 0, due = 0, nextSignal = 0, opened = false;
    let beat = 0, pace = 16, since = 0, slow = 0;
    const rnd = Math.random;

    function path(pts, tone, side) {
      const cut = [0];
      for (let i = 1; i < pts.length; i++) cut.push(cut[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
      return { pts, cut, len: cut[cut.length-1], tone, side };
    }
    function at(tr, s) {
      const c = tr.cut, p = tr.pts;
      if (s <= 0) return p[0];
      for (let i = 1; i < c.length; i++) {
        if (s <= c[i]) { const k = (s - c[i-1]) / (c[i] - c[i-1] || 1); return [p[i-1][0] + (p[i][0]-p[i-1][0])*k, p[i-1][1] + (p[i][1]-p[i-1][1])*k]; }
      }
      return p[p.length-1];
    }
    /* how strongly anything may show at this x: the reading column stays calm */
    const weight = x => mobile ? .46 : .14 + .86 * Math.min(1, Math.abs(2*x/width - 1)) ** 2.3;

    function paint() {
      width = field.clientWidth;
      height = field.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(w.devicePixelRatio || 1, 1.5, Math.sqrt(3000000/(width*height)));
      sky.width = Math.round(width*ratio);
      sky.height = Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      scale = Math.min(w.devicePixelRatio || 1, 1.25, Math.sqrt(1500000/(width*height)));
      live.width = Math.round(width*scale);
      live.height = Math.round(height*scale);
      tracks = []; packets = []; signals = []; rings = []; shocks = [];
      let seed = 55476;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      dark = root.dataset.theme === 'dark';
      ink = dark ? ['146,220,255', '209,245,255', '255,226,170'] : ['23,82,208', '0,134,196', '173,108,36'];
      const blue = dark ? '#92dcff' : '#1752d0';
      const cyan = dark ? '#d1f5ff' : '#0086c4';
      const gold = dark ? '#f7fbff' : '#ad6c24';
      mobile = compact.matches;
      const arc = (x,y,r) => {
        ctx.beginPath();
        ctx.arc(x,y,r,0,Math.PI*2);
      };
      const glow = (x,y,r,color,alpha) => {
        const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
        gradient.addColorStop(0,color);
        gradient.addColorStop(1,color+'00');
        ctx.globalAlpha = alpha;
        ctx.fillStyle = gradient;
        ctx.fillRect(x-r,y-r,2*r,2*r);
      };
      // Offset pools of light create separation without covering the text.
      const span = Math.min(width * .52, height * .84);
      glow(width, height*.32, span, blue, dark ? .058 : .10);
      glow(0, height*.88, span*.75, cyan, dark ? .034 : .07);
      const count = Math.min(350, Math.round(width*height/5200));
      for (let i=0;i<count;i++) {
        const x = random()*width, y = random()*height;
        const z = random()**3;
        const color = i%19 === 0 ? gold : i%5 === 0 ? cyan : blue;
        const edge = Math.abs(2*x/width-1);
        const a = Math.min(1,(.15+z*.7) * (.2+edge**3*1.58)) * (mobile ? .64 : 1);
        if (z>.5) glow(x,y,(6+edge*4)*z,color,a*.63);
        ctx.globalAlpha = a;
        ctx.fillStyle = dark && edge>.85 && z>.65 ? '#d3eeff' : color;
        arc(x,y,.58+z*1.15);
        ctx.fill();
      }
      // A pair of staggered data buses. Fade each track into the reading
      // area and aim the opposite banks at different vanishing points.
      const reach = Math.min(width*.38,670);
      const groups = mobile ? 2 : 3;
      for (const side of [-1,1]) {
        const origin = side < 0 ? 0 : width;
        for (let g=0;g<groups;g++) {
          const top = side < 0 ? [.21,.85,.52][g] : [.36,.69,.9][g];
          const slope = side < 0 ? [.44,-.56,-.25][g] : [-.46,-.38,-.63][g];
          const gap = (mobile ? 9 : 13) * (g===2 ? .77:1);
          const base = height*top;
          const length = reach * (g===2 ? .6:1);
          const n = mobile ? 3 : 5;
          for (let i=0;i<n;i++) {
            const color = i===1 ? cyan : blue;
            const y = base + (i-n/2)*gap;
            const run = length*.54 + (i-(n-1)/2)*Math.sign(slope)*gap*.7;
            const bend = run+gap*1.25;
            const term = Math.max(length*(.79+random()*.18),bend+gap+5);
            const knot = y+run*slope;
            const end = knot + slope*gap*1.25;
            const x = u => origin - side*u;
            const fading = ctx.createLinearGradient(origin,y,x(length),y);
            fading.addColorStop(0,color);
            // Faster falloff on the left keeps headings clear of the traces.
            fading.addColorStop(.16,color+(side<0 ? '49' : '60'));
            fading.addColorStop(.39,color+(side<0 ? '16' : '32'));
            fading.addColorStop(.75,color+(side<0 ? '09' : '18'));
            fading.addColorStop(1,color+'00');
            ctx.strokeStyle = fading;
            ctx.lineWidth = i===1 ? 1.2 : .85;
            ctx.globalAlpha = (mobile ? .21:.34) * (dark?1:.84);
            ctx.beginPath();
            ctx.moveTo(x(0),y);
            ctx.lineTo(x(run),knot);
            ctx.lineTo(x(bend),knot);
            ctx.lineTo(x(bend+gap),end);
            ctx.lineTo(x(term),end);
            ctx.stroke();
            if (i%2===0) {
              const pad = run*(.27+random()*.43);
              arc(x(pad),y+slope*pad,2.5);
              ctx.stroke();
              arc(x(term),end,2);
              ctx.stroke();
            }
            tracks.push(path([[x(0),y],[x(run),knot],[x(bend),knot],[x(bend+gap),end],[x(term),end]], i===1 ? 1 : 0, side));
          }
        }
      }
      // The network: points that drift in the margins and talk to each other.
      const many = Math.round((mobile ? 15 : Math.min(60, width/24)) / (1 + quality));
      nodes = [];
      for (let i=0;i<many;i++) {
        const side = i%2 ? 1 : -1, u = random()**1.45, band = width*.37;
        const pace = mobile ? 9 : 15;
        nodes.push({
          x: mobile ? random()*width : side<0 ? u*band : width-u*band, y: random()*height, py: 0,
          vx: (random()-.5)*pace, vy: (random()-.5)*pace, side: mobile ? 0 : side,
          r: 1+random()*1.5, ping: 0, tone: i%9===0 ? 2 : i%3===0 ? 1 : 0, beat: random()*6.283
        });
      }
    }

    /* ---- the moving layer ------------------------------------------------ */
    const rgba = (tone, a) => 'rgba(' + ink[tone] + ',' + (a < 0 ? 0 : a > 1 ? 1 : a).toFixed(3) + ')';
    function launch(force) {
      if (!tracks.length) return;
      const t = (rnd()*tracks.length) | 0, tr = tracks[t], back = rnd() < .34;
      packets.push({ t, s: back ? tr.len : 0, dir: back ? -1 : 1, v: (mobile ? 95 : 150) + rnd()*170, len: 26 + rnd()*(mobile ? 44 : 92), a: force ? 1 : .55 + rnd()*.45 });
    }
    function neighbour(a, not) {
      const reachSq = (mobile ? 118 : 158) ** 2;
      let best = null, seen = 0;
      for (const b of nodes) {
        if (b === a || b === not || b.side !== a.side) continue;
        const dx = b.x-a.x, dy = b.py-a.py;
        if (dx*dx+dy*dy < reachSq && rnd() < 1/++seen) best = b;
      }
      return best;
    }
    function burst(cx, cy, power) {
      const n = Math.round((mobile ? 40 : 92) * power / (1 + quality));
      const far = Math.max(width, height);
      for (let i=0;i<n;i++) streaks.push({ a: rnd()*6.2832, r: 26 + rnd()*far*.2, v: .55 + rnd()*1.15, w: .6 + rnd()*1.5, tone: i%6===0 ? 2 : i%2, p: -rnd()*.22, cx, cy });
    }
    function kick(x, y, force) {
      for (const n of nodes) {
        const dx = n.x-x, dy = n.py-y, q = dx*dx+dy*dy;
        if (q > 48400 || q < 1) continue;
        const k = force * (1 - Math.sqrt(q)/220) / Math.sqrt(q);
        n.vx += dx*k; n.vy += dy*k;
      }
    }
    function draw(dt) {
      lx.setTransform(scale,0,0,scale,0,0);
      lx.clearRect(0,0,width,height);
      lx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      lx.lineCap = 'round';
      const rush = 1 + Math.min(2.4, speed/850);
      const lit = dark ? 1 : .8;

      // 1. packets on the buses
      due -= dt*rush;
      const most = Math.round((mobile ? 9 : 26) / (1 + quality));
      if (due <= 0 && packets.length < most) { launch(); due = (mobile ? .3 : .13) * (1 + quality) * (.4 + rnd()); }
      for (let i = packets.length-1; i >= 0; i--) {
        const p = packets[i], tr = tracks[p.t];
        if (!tr) { packets.splice(i,1); continue; }
        p.s += p.v*dt*rush*p.dir;
        const u = p.s/tr.len;
        if (u > 1.05 || u < -.05) { packets.splice(i,1); continue; }
        const fade = p.a * lit * Math.min(1, u*9, (1-u)*1.6) * (1-u*.55);
        if (fade <= .01) continue;
        let a = at(tr, p.s - p.len*p.dir);
        lx.lineWidth = tr.tone ? 1.7 : 1.3;
        for (let k = 1; k <= 5; k++) {
          const b = at(tr, p.s - p.len*p.dir*(1 - k/5));
          lx.strokeStyle = rgba(tr.tone, fade*k*k/25);
          lx.beginPath(); lx.moveTo(a[0],a[1]); lx.lineTo(b[0],b[1]); lx.stroke();
          a = b;
        }
        lx.fillStyle = rgba(dark ? 1 : tr.tone, fade);
        lx.beginPath(); lx.arc(a[0],a[1],1.9,0,6.2832); lx.fill();
        if (dark) { lx.fillStyle = rgba(tr.tone, fade*.2); lx.beginPath(); lx.arc(a[0],a[1],7,0,6.2832); lx.fill(); }
      }

      // 2. the network
      const slide = lastY*.085, pace = mobile ? 9 : 15, band = width*.4;
      const hot = pointer && performance.now() - pointer.t < 2400 ? pointer : null;
      for (const n of nodes) {
        if (hot) {
          const dx = n.x-hot.x, dy = n.py-hot.y, q = dx*dx+dy*dy;
          if (q < 25600 && q > 4) { const k = 46*dt/Math.sqrt(q); n.vx += dx*k; n.vy += dy*k; }
        }
        const v = Math.hypot(n.vx, n.vy);
        if (v > pace) { const k = 1 - Math.min(1, dt*1.7)*(1 - pace/v); n.vx *= k; n.vy *= k; }
        else if (v < pace*.35) { n.vx += (rnd()-.5)*pace*dt*2; n.vy += (rnd()-.5)*pace*dt*2; }
        n.x += n.vx*dt; n.y += n.vy*dt;
        if (n.side < 0) { if (n.x < -8) n.vx = Math.abs(n.vx); else if (n.x > band) n.vx = -Math.abs(n.vx); }
        else if (n.side > 0) { if (n.x > width+8) n.vx = -Math.abs(n.vx); else if (n.x < width-band) n.vx = Math.abs(n.vx); }
        else if (n.x < -8) n.x = width+8; else if (n.x > width+8) n.x = -8;
        if (n.y < -12) n.y += height+24; else if (n.y > height+12) n.y -= height+24;
        n.py = (((n.y - slide) % (height+24)) + height+24) % (height+24) - 12;
        n.w = weight(n.x);
      }
      const reach = mobile ? 118 : 158, reachSq = reach*reach;
      lx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i+1; j < nodes.length; j++) {
          const b = nodes[j];
          if (a.side !== b.side) continue;
          const dx = a.x-b.x, dy = a.py-b.py, q = dx*dx+dy*dy;
          if (q > reachSq) continue;
          lx.strokeStyle = rgba(0, (1 - Math.sqrt(q)/reach) * Math.min(a.w,b.w) * (dark ? .5 : .36));
          lx.beginPath(); lx.moveTo(a.x,a.py); lx.lineTo(b.x,b.py); lx.stroke();
        }
      }
      if (hot) {
        for (const n of nodes) {
          const dx = n.x-hot.x, dy = n.py-hot.y, q = dx*dx+dy*dy;
          if (q > 32400) continue;
          lx.strokeStyle = rgba(1, (1 - Math.sqrt(q)/180) * (dark ? .55 : .42));
          lx.beginPath(); lx.moveTo(n.x,n.py); lx.lineTo(hot.x,hot.y); lx.stroke();
        }
      }
      for (const n of nodes) {
        const a = n.w * lit * (.62 + .38*Math.sin(clock*1.4 + n.beat));
        lx.fillStyle = rgba(n.tone, a);
        lx.beginPath(); lx.arc(n.x,n.py,n.r,0,6.2832); lx.fill();
        if (n.ping > 0) {
          n.ping -= dt*1.9;
          lx.strokeStyle = rgba(1, n.ping * n.w * .9);
          lx.lineWidth = 1.2;
          lx.beginPath(); lx.arc(n.x,n.py,3 + (1-n.ping)*15,0,6.2832); lx.stroke();
          lx.lineWidth = 1;
        }
      }

      // 3. signals: one node hands work to the next
      if (clock > nextSignal && nodes.length > 2) {
        nextSignal = clock + (mobile ? .46 : .2) * (1 + quality) / Math.min(2, rush);
        const a = nodes[(rnd()*nodes.length) | 0], b = neighbour(a);
        if (b) signals.push({ a, b, p: 0, d: .42 + rnd()*.5, hops: 1 + ((rnd()*4) | 0) });
      }
      for (let i = signals.length-1; i >= 0; i--) {
        const s = signals[i];
        s.p += dt/s.d;
        if (s.p >= 1) {
          s.b.ping = 1;
          const next = s.hops-- > 0 ? neighbour(s.b, s.a) : null;
          if (next) { s.a = s.b; s.b = next; s.p = 0; } else { signals.splice(i,1); }
          continue;
        }
        const e = s.p*s.p*(3-2*s.p), x = s.a.x + (s.b.x-s.a.x)*e, y = s.a.py + (s.b.py-s.a.py)*e;
        const k = Math.max(0, e-.2), tx = s.a.x + (s.b.x-s.a.x)*k, ty = s.a.py + (s.b.py-s.a.py)*k;
        const a = Math.min(s.a.w, s.b.w) * 1.5 * lit;
        lx.strokeStyle = rgba(1, a*.8); lx.lineWidth = 1.6;
        lx.beginPath(); lx.moveTo(tx,ty); lx.lineTo(x,y); lx.stroke();
        lx.fillStyle = rgba(dark ? 1 : 0, a);
        lx.beginPath(); lx.arc(x,y,2.1,0,6.2832); lx.fill();
      }

      // 4. a tap sends a ripple out
      for (let i = rings.length-1; i >= 0; i--) {
        const r = rings[i];
        r.p += dt/.85;
        if (r.p >= 1) { rings.splice(i,1); continue; }
        const e = 1 - (1-r.p)**3;
        lx.lineWidth = 1.4;
        lx.strokeStyle = rgba(0, (1-r.p)**2 * .5 * lit);
        lx.beginPath(); lx.arc(r.x,r.y,10 + e*150,0,6.2832); lx.stroke();
        lx.strokeStyle = rgba(1, (1-r.p)**2 * .32 * lit);
        lx.beginPath(); lx.arc(r.x,r.y,4 + e*84,0,6.2832); lx.stroke();
      }

      // 5. a chapter arrived: a line of light crosses the window
      for (let i = shocks.length-1; i >= 0; i--) {
        const s = shocks[i];
        s.p += dt/.78;
        if (s.p >= 1) { shocks.splice(i,1); continue; }
        const e = 1 - (1-s.p)**3, half = width*.5*e, a = (1-s.p)**1.6 * lit;
        lx.strokeStyle = rgba(0, a*.2); lx.lineWidth = 7;
        lx.beginPath(); lx.moveTo(width/2-half,s.y); lx.lineTo(width/2+half,s.y); lx.stroke();
        lx.strokeStyle = rgba(1, a*.85); lx.lineWidth = 1.3;
        lx.beginPath(); lx.moveTo(width/2-half,s.y); lx.lineTo(width/2+half,s.y); lx.stroke();
        lx.fillStyle = rgba(1, a);
        lx.beginPath(); lx.arc(width/2-half,s.y,2.4,0,6.2832); lx.arc(width/2+half,s.y,2.4,0,6.2832); lx.fill();
      }

      // 6. warp streaks
      for (let i = streaks.length-1; i >= 0; i--) {
        const s = streaks[i];
        s.p += dt/1.2;
        if (s.p >= 1) { streaks.splice(i,1); continue; }
        if (s.p < 0) continue;
        const head = s.r*(1 + 7.5*s.v*s.p*s.p), q = Math.max(0, s.p-.2), tail = s.r*(1 + 7.5*s.v*q*q);
        const cx = Math.cos(s.a), cy = Math.sin(s.a);
        lx.strokeStyle = rgba(s.tone, Math.sin(Math.PI*s.p) * (dark ? .85 : .5));
        lx.lineWidth = s.w;
        lx.beginPath(); lx.moveTo(s.cx+cx*tail, s.cy+cy*tail); lx.lineTo(s.cx+cx*head, s.cy+cy*head); lx.stroke();
      }
    }
    function frame(now) {
      raf = 0;
      if (!field.isConnected || paused) return;
      raf = requestAnimationFrame(frame);
      if ((frames++ & 31) === 0) blocked = d.body.classList.contains('ck-focus-mode') || !!d.querySelector('dialog[open]');
      if (d.hidden || blocked || !width) { prev = 0; beat = 0; slow = 0; return; }
      /* A client that cannot keep up (software rendering, a starved tab) keeps
         the painted board and loses the moving layer: under about eighteen
         frames a second, frame after frame. A stall is not that: a 3D study
         compiling its shaders stops the clock for a moment and then lets go,
         so the pace has to stay slow for a run of frames before it counts. */
      if (beat) pace = pace*.92 + Math.min(250, now-beat)*.08;
      beat = now;
      if (!since) since = now;
      slow = pace > 55 ? slow + 1 : 0;
      if (now-since > 3600 && slow > 18) { lite(); return; }
      // touch screens and tired machines draw every other frame
      if ((coarse.matches || quality > 1) && (odd = !odd)) return;
      const dt = prev ? Math.min(.05, (now-prev)/1000) : .016;
      prev = now; clock += dt;
      const sy = w.scrollY;
      speed += (Math.min(2600, Math.abs(sy-lastY)/dt) - speed) * .14;
      lastY = sy;
      const began = performance.now();
      draw(dt);
      cost = cost*.93 + (performance.now()-began)*.07;
      if (frames > 120 && cost > 6.5 && quality < 2) {
        quality++; cost = 0; frames = 1;
        nodes.length = Math.ceil(nodes.length/2);
        signals = [];
      }
    }
    function run() { if (armed && !raf && field.isConnected && !paused) { prev = 0; lastY = w.scrollY; raf = requestAnimationFrame(frame); } }
    /* for the console and for tests: what the live layer is costing right now */
    api.field = () => ({ running: !!raf, lite: root.classList.contains('ck-lite'), pace: +pace.toFixed(1), cost: +cost.toFixed(2), quality, nodes: nodes.length, packets: packets.length, tracks: tracks.length, frames, size: [live.width, live.height] });
    function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; beat = 0; since = 0; pace = 16; slow = 0; }
    function lite() {
      halt();
      armed = false;
      root.classList.add('ck-lite');
      lx.setTransform(1,0,0,1,0,0);
      lx.clearRect(0,0,live.width,live.height);
      packets = []; signals = []; streaks = []; rings = []; shocks = [];
    }
    function open() {
      if (opened || !width) return;
      opened = true;
      const boot = root.classList.contains('warp-boot');
      const figure = boot && d.querySelector('.hero-figure');
      const r = figure && figure.getBoundingClientRect();
      if (r && r.width) burst(r.left + r.width/2, r.top + r.height*.46, 1);
      else if (!location.hash && w.scrollY < 40) burst(width/2, Math.min(height*.36, 320), .5);
    }

    function sync() {
      const allow = !subdued.matches && !mqReduce.matches;
      if (toggle) {
        toggle.hidden = !allow;
        toggle.setAttribute('aria-pressed',String(paused));
      }
      if (backgroundPaused !== paused) {
        backgroundPaused = paused;
        d.dispatchEvent(new Event('ck:fieldchange'));
      }
      const enabled = allow && !paused;
      if (!enabled) {
        halt();
        field.remove();
        tracks = []; packets = []; nodes = []; signals = []; streaks = [];
        sky.width = sky.height = live.width = live.height = 1;
      } else if (!field.isConnected) {
        d.body.append(field);
        paint();
        open();
        run();
      }
    }
    // The main page tools and Lab drawer may arrive from asynchronous scripts.
    function controls() {
      if (toggle) return;
      const panel = d.querySelector('#ck-page-tools, .kd .kd-b');
      if (!panel) return;
      const lab = panel.classList.contains('kd-b');
      toggle = d.createElement('button');
      toggle.type = 'button';
      toggle.className = 'ck-field-toggle '+(lab?'kd-a':'ck-tool');
      toggle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9 8v8M15 8v8"/></svg>';
      toggle.append(lab ? 'หยุดพื้นหลังเคลื่อนไหว' : 'Pause background');
      toggle.addEventListener('click',()=>{
        paused = !paused;
        try { if (paused) localStorage.setItem(key,'1'); else localStorage.removeItem(key); } catch {}
        sync();
      });
      if (lab) panel.prepend(toggle);
      else panel.append(toggle);
      sync();
    }
    /* The page that opens with the arrival starts at once; every other page
       lets its own first paint and scripts finish before the loop begins. */
    armed = root.classList.contains('warp-boot');
    sync();
    controls();
    if (!armed) {
      const go = () => w.setTimeout(() => { armed = true; run(); }, 260);
      if (d.readyState === 'complete') go(); else w.addEventListener('load', go, { once: true });
    }
    if (!toggle && !d.body.hasAttribute('data-field-only')) w.addEventListener('load',controls,{once:true});
    mqReduce.addEventListener?.('change',sync);
    subdued.addEventListener?.('change',sync);
    if (w.ResizeObserver) new ResizeObserver(()=>{
      if (field.isConnected && (width!==field.clientWidth || height!==field.clientHeight)) paint();
    }).observe(field);
    if (w.MutationObserver) new MutationObserver(()=>{
      if (field.isConnected) paint();
    }).observe(root,{attributes:true,attributeFilter:['data-theme']});
    d.addEventListener('visibilitychange',()=>{ if (d.hidden) halt(); else run(); });
    w.addEventListener('pointermove',e=>{
      if (e.isPrimary && e.pointerType==='mouse') pointer = {x:e.clientX,y:e.clientY,t:performance.now()};
    },{passive:true});
    w.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || !raf) return;
      rings.push({x:e.clientX,y:e.clientY,p:0});
      kick(e.clientX,e.clientY,150);
      launch(true); launch(true);
    },{passive:true});
    d.addEventListener('ck:warp',e=>{
      if (!raf) return;
      const q = e.detail || {};
      const y = Math.max(0,Math.min(height,q.y == null ? height*.5 : q.y));
      if (shocks.length < 4) shocks.push({y,p:0});
      for (let i = 0; i < 4; i++) launch(true);
      if (q.burst) burst(q.x == null ? width/2 : q.x,y,q.burst);
    });
  }

  /* ==========================================================================
     7. WARP ARRIVALS
     Every chapter of a page arrives once. Just before it scrolls into view a
     veil the colour of the page lies over its first screenful; as it enters, a
     beam of light runs down the veil and the content is there behind it. Its
     heading settles out of a short signal glitch and the field sends a line of
     light across the window. A chapter that is already on screen gets the beam
     only, so nothing that can be read is ever covered. The veil is built at
     the moment it is needed and removed when the beam has passed.
     Opt out with [data-warp-off]; ask for one on any block with [data-warp].
     ========================================================================== */
  function warp() {
    if (reduced() || !hasIO || !d.body.animate) return;
    var vh = w.innerHeight || root.clientHeight;
    var all = [], picks = [], state = new WeakMap(), queue = 0, boxes = [];
    each(d.querySelectorAll('main section, main > article, .wrap > section, [data-warp], body > footer, main ~ footer'), function (el) {
      if (el.matches('[data-warp-off], .portfolio-hero, [hidden]') ||
          el.closest('[data-warp-off], dialog, [role="dialog"], nav, details:not([open]), .cks-ov, .ck-field')) return;
      all.push(el);
    });
    var tall = all.map(function (el) { return el.offsetHeight; });
    /* A wrapper that only holds other chapters steps aside for them; otherwise
       the outer chapter arrives as one and the blocks inside it stay still. */
    var holds = all.map(function (el, i) {
      var n = 0;
      for (var j = 0; j < all.length; j++) if (j !== i && tall[j] >= 300 && el.contains(all[j])) n++;
      return n;
    });
    all.forEach(function (el, i) {
      if (tall[i] < 150 || el.offsetWidth < 220) return;
      if (el.hasAttribute('data-warp')) { picks.push(el); return; }
      if (holds[i] >= 2) return;
      for (var j = 0; j < all.length; j++) {
        if (j !== i && all[j].contains(el) && holds[j] < 2 && tall[j] >= 150) return;
      }
      picks.push(el);
    });
    if (!picks.length) return;

    function build(el, s, h, veiled) {
      var box = d.createElement('i'), veil = d.createElement('i'), beam = d.createElement('b');
      box.className = veiled ? 'wp' : 'wp wp-sweep';
      box.setAttribute('aria-hidden', 'true');
      box.style.height = Math.round(h) + 'px';
      veil.className = 'wp-veil'; beam.className = 'wp-beam';
      veil.appendChild(beam); box.appendChild(veil);
      el.classList.add('wp-host');
      el.appendChild(box);
      s.box = box; s.veil = veil; s.h = h;
      boxes.push(box);
    }
    function clear(el, s) {
      if (s.box) { s.box.remove(); var i = boxes.indexOf(s.box); if (i > -1) boxes.splice(i, 1); }
      s.box = s.veil = null;
      el.classList.remove('wp-host');
    }
    function arm(el) {
      var s = state.get(el);
      if (s) return s;
      s = { done: false, box: null, veil: null, h: 0, cover: false };
      state.set(el, s);
      var r = el.getBoundingClientRect();
      /* readable already (page load, a jump to an anchor, scrolling back up) */
      if (r.top < vh * .93) return s;
      s.cover = true;
      build(el, s, Math.min(r.height, vh * 1.2), true);
      return s;
    }
    function glitch(head, delay, hidden) {
      var time = { duration: 640, delay: delay, easing: 'steps(12, end)' };
      try {
        head.animate([
          { transform: 'translate3d(-16px, 0, 0) skewX(-16deg)' },
          { transform: 'translate3d(10px, 0, 0) skewX(10deg)', offset: .2 },
          { transform: 'translate3d(-6px, 0, 0) skewX(-5deg)', offset: .42 },
          { transform: 'translate3d(3px, 0, 0) skewX(2deg)', offset: .66 },
          { transform: 'translate3d(0, 0, 0) skewX(0deg)' }
        ], { duration: 640, delay: delay, easing: 'steps(12, end)', composite: 'add' });
      } catch (e) {}
      head.animate([
        { opacity: hidden ? 0 : .5, textShadow: '-4px 0 0 rgba(25, 224, 255, .9), 4px 0 0 rgba(91, 124, 255, .9)' },
        { opacity: 1, textShadow: '3px 0 0 rgba(25, 224, 255, .8), -3px 0 0 rgba(91, 124, 255, .8)', offset: .24 },
        { opacity: .55, textShadow: '-2px 0 0 rgba(25, 224, 255, .7), 2px 0 0 rgba(91, 124, 255, .7)', offset: .44 },
        { opacity: 1, textShadow: '1px 0 0 rgba(25, 224, 255, .4), -1px 0 0 rgba(91, 124, 255, .4)', offset: .7 },
        { opacity: 1, textShadow: '0 0 0 rgba(25, 224, 255, 0), 0 0 0 rgba(91, 124, 255, 0)' }
      ], { duration: time.duration, delay: delay, easing: time.easing, fill: hidden ? 'backwards' : 'none' });
    }
    function run(el) {
      var s = arm(el);
      if (s.done) return;
      s.done = true;
      var r = el.getBoundingClientRect();
      if (r.bottom < 0) { clear(el, s); return; }               /* passed in one jump */
      /* reached from above or by a jump: it is already being read, so the veil
         is dropped and only the beam runs */
      if (s.box && s.cover && !s.keep && r.top < vh * .3) { s.box.classList.add('wp-sweep'); s.cover = false; }
      if (!s.box) build(el, s, Math.min(r.height, Math.max(180, vh - Math.max(0, r.top))), false);
      /* chapters that arrive together follow one another */
      var now = performance.now(), wait = Math.max(0, queue - now);
      queue = now + wait + 130;
      var time = Math.max(600, Math.min(1080, 440 + s.h * .56));
      var move = s.veil.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: 'translate3d(0, 100%, 0)' }],
        { duration: time, delay: wait, easing: 'cubic-bezier(.6, .04, .22, 1)', fill: 'forwards' });
      var end = function () { clear(el, s); };
      move.onfinish = end; move.oncancel = end;
      var head = el.querySelector('h2, h3');
      if (head && !head.closest('details:not([open]), [data-warp-off]') && head.offsetHeight) {
        var top = head.getBoundingClientRect().top - r.top;
        if (top < s.h) glitch(head, wait + time * Math.min(.7, top / s.h) + 60, s.cover);
      }
      w.setTimeout(function () {
        try { d.dispatchEvent(new CustomEvent('ck:warp', { detail: { y: Math.max(0, el.getBoundingClientRect().top) } })); } catch (e) {}
      }, wait);
    }
    var armIO = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { armIO.unobserve(es[i].target); try { arm(es[i].target); } catch (e) {} }
    }, { rootMargin: '0px 0px 48% 0px' });
    var runIO = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) {
        var el = es[i].target;
        runIO.unobserve(el);
        try { run(el); } catch (e) { var s = state.get(el); if (s) clear(el, s); }
      }
    }, { rootMargin: '0px 0px -9% 0px' });
    picks.forEach(function (el) { armIO.observe(el); runIO.observe(el); });
    /* a fold opened by hand arrives the same way, the first time */
    d.addEventListener('toggle', function (e) {
      var t = e.target, el = null;
      if (!t || t.tagName !== 'DETAILS' || !t.open || reduced() || t.closest('nav, dialog, [role="dialog"], [data-warp-off], .cks-ov')) return;
      for (var c = t.firstElementChild; c; c = c.nextElementSibling) {
        if (c.tagName !== 'SUMMARY' && c.offsetHeight >= 120 && c.offsetWidth >= 220) { el = c; break; }
      }
      if (!el || state.get(el)) return;
      try {
        var r = el.getBoundingClientRect(), s = { done: false, box: null, veil: null, h: 0, cover: true, keep: true };
        state.set(el, s);
        build(el, s, Math.min(r.height, vh * 1.1), true);
        run(el);
      } catch (err) { var q = state.get(el); if (q) clear(el, q); }
    }, true);
    function drop() {
      if (!reduced()) return;
      armIO.disconnect(); runIO.disconnect();
      boxes.slice().forEach(function (b) { b.remove(); });
      boxes.length = 0;
    }
    mqReduce.addEventListener?.('change', drop);
    mqPlain.addEventListener?.('change', drop);
    w.addEventListener('resize', function () { vh = w.innerHeight || root.clientHeight; }, { passive: true });
  }

  /* ==========================================================================
     8. KINETIC BLOCKS
     Nothing on a page is a fixed sheet. The block under the pointer leans
     toward it. A block under a finger dips and follows the finger a little.
     While the page scrolls, the blocks in view trail by a few pixels at three
     depths and spring back when it stops. One loop, and only the individual
     translate / scale properties, so every block keeps its own transform.
     Opt a region out with [data-kin-off]; add a block to the trail with
     [data-kin].
     ========================================================================== */
  var NOT_KIN = 'nav, dialog, [role="dialog"], [data-kin-off], .ck-header, body > header, .cks-ov, #arm-study, .s3d-host, ' +
    'canvas, video, iframe, input, textarea, select, form, .fi-demo, .wp, .ck-field, #taxflow, .kit-dfd, .kit-swim, .gr-stage, ' +
    '.ck-inspect, .ck-model-view, .car-study, [class*="sim-"], [draggable="true"], [contenteditable]';
  var CONTROL = 'a, button, summary, label, [role="button"], [role="tab"], [role="option"]';
  var TEXT = /^(?:P|LI|H[1-6]|DT|DD|BLOCKQUOTE|PRE|FIGCAPTION|TD|TH|CAPTION|SMALL)$/;
  function kinetic() {
    if (reduced() || mqPlain.matches) return;
    var states = new Map(), active = [], trail = new Set(), verdicts = new WeakMap();
    var loop = 0, lastY = w.scrollY, lastT = 0, vel = 0;
    var hot = null, hotRect = null, held = null, hx = 0, hy = 0, room = 0;
    function clamp(v, m) { return v < -m ? -m : v > m ? m : v; }
    function state(el) {
      var s = states.get(el);
      if (!s) { s = { el: el, x: 0, y: 0, k: 0, vx: 0, vy: 0, vk: 0, tx: 0, ty: 0, tk: 0, depth: 0, on: false }; states.set(el, s); }
      return s;
    }
    function drive(s) { if (!s.on) { s.on = true; active.push(s); s.el.classList.add('kin-on'); } }
    function ok(el) {
      var v = verdicts.get(el);
      if (v !== undefined) return v;
      v = false;
      if (!el.matches(CONTROL) && !el.closest(NOT_KIN) && !el.closest(CONTROL)) {
        var cs = getComputedStyle(el), r = el.getBoundingClientRect();
        v = cs.display !== 'inline' && cs.display !== 'contents' && cs.position !== 'fixed' && cs.position !== 'sticky' &&
          (cs.translate || 'none') === 'none' && (cs.scale || 'none') === 'none' &&
          r.width >= 40 && r.height >= 18 && r.height <= 470 && r.width * r.height <= 430000;
        /* a table moves as one piece or not at all */
        if (v && el.closest('table') && el.tagName !== 'TABLE') v = false;
      }
      verdicts.set(el, v);
      return v;
    }
    function pick(node) {
      var el = node && node.nodeType === 1 ? node : node && node.parentElement, n = 0;
      while (el && el !== d.body && n++ < 8) { if (ok(el)) return el; el = el.parentElement; }
      return null;
    }
    function step(now) {
      loop = 0;
      var dt = lastT ? Math.min(50, now - lastT) : 16;
      lastT = now;
      var sy = w.scrollY, raw = clamp((sy - lastY) / dt * 1000, 3200);
      lastY = sy;
      vel += (raw - vel) * .24;
      if (Math.abs(vel) < 6) vel = 0;
      var busy = vel !== 0;
      if (busy) trail.forEach(function (el) { drive(state(el)); });
      for (var i = active.length - 1; i >= 0; i--) {
        var s = active[i];
        var lag = s.depth && trail.has(s.el) ? clamp(vel * .0105 * s.depth, 15) : 0;
        s.vx = (s.vx + (s.tx - s.x) * .15) * .72; s.x += s.vx;
        s.vy = (s.vy + (s.ty + lag - s.y) * .15) * .72; s.y += s.vy;
        s.vk = (s.vk + (s.tk - s.k) * .18) * .68; s.k += s.vk;
        if (!s.tx && !s.ty && !s.tk && !lag && Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.k) * 400 < .1 &&
            Math.abs(s.vx) + Math.abs(s.vy) < .06) {
          s.el.style.removeProperty('translate'); s.el.style.removeProperty('scale');
          s.el.classList.remove('kin-on');
          s.x = s.y = s.k = s.vx = s.vy = s.vk = 0; s.on = false;
          active.splice(i, 1);
          continue;
        }
        s.el.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px';
        if (s.k || s.tk) s.el.style.scale = (1 + s.k).toFixed(4); else s.el.style.removeProperty('scale');
        busy = true;
      }
      if (busy) loop = w.requestAnimationFrame(step); else lastT = 0;
    }
    function wake(scrolling) {
      if (loop || d.hidden) return;
      if (!scrolling) lastY = w.scrollY;
      loop = w.requestAnimationFrame(step);
    }
    function ease(el) { var s = el && states.get(el); if (s) { s.tx = s.ty = s.tk = 0; } }
    function stop() {
      if (loop) w.cancelAnimationFrame(loop);
      loop = 0; lastT = 0; vel = 0; hot = held = null;
      active.forEach(function (s) {
        s.el.style.removeProperty('translate'); s.el.style.removeProperty('scale'); s.el.classList.remove('kin-on');
        s.x = s.y = s.k = s.vx = s.vy = s.vk = s.tx = s.ty = s.tk = 0; s.on = false;
      });
      active.length = 0;
    }
    function lean(x, y) {
      var r = hotRect || (hotRect = hot.getBoundingClientRect());
      if (!r.width || !r.height) return;
      var s = state(hot), room = Math.max(0, Math.min(r.left, root.clientWidth - r.right) - 2);
      var nx = clamp(((x - r.left) / r.width - .5) * 2, 1), ny = clamp(((y - r.top) / r.height - .5) * 2, 1);
      s.tx = nx * Math.min(7, 2.5 + r.width * .009, room);
      s.ty = ny * Math.min(5, 2 + r.height * .018);
      s.tk = TEXT.test(hot.tagName) || room < 10 ? 0 : .012;
      drive(s); wake();
    }

    /* pointer: the block under it leans toward it */
    d.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse' || reduced()) return;
      var el = pick(e.target);
      if (el === hot) return;
      ease(hot);
      hot = el; hotRect = null;
      if (el) lean(e.clientX, e.clientY); else wake();
    }, { passive: true });
    d.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && hot) lean(e.clientX, e.clientY);
    }, { passive: true });
    root.addEventListener('pointerleave', function () { ease(hot); hot = null; wake(); }, { passive: true });

    /* touch: the block under the finger dips, then follows it a little */
    d.addEventListener('touchstart', function (e) {
      if (reduced() || !e.touches || e.touches.length !== 1) return;
      var p = e.touches[0], el = pick(e.target);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      held = el; hx = p.clientX; hy = p.clientY;
      room = Math.max(0, Math.min(r.left, root.clientWidth - r.right) - 2);
      var s = state(el), nx = clamp(((hx - r.left) / r.width - .5) * 2, 1);
      s.tx = nx * Math.min(3, room); s.ty = 3; s.tk = TEXT.test(el.tagName) ? 0 : -.02;
      s.vx += nx * Math.min(1.4, room * .3); s.vy += 1.6;
      drive(s); wake();
    }, { passive: true });
    d.addEventListener('touchmove', function (e) {
      var p = held && e.touches && e.touches[0], s = p && states.get(held);
      if (!s) return;
      s.tx = clamp((p.clientX - hx) * .16, Math.min(13, room)); s.ty = clamp((p.clientY - hy) * .045, 6);
      wake();
    }, { passive: true });
    function lift() { ease(held); held = null; wake(); }
    d.addEventListener('touchend', lift, { passive: true });
    d.addEventListener('touchcancel', lift, { passive: true });

    /* scroll: the blocks in view trail behind the page at three depths */
    if (hasIO) {
      var io = new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) { if (es[i].isIntersecting) trail.add(es[i].target); else trail.delete(es[i].target); }
      }, { rootMargin: '8% 0px 8% 0px' });
      var n = 0;
      each(d.querySelectorAll('[data-d3], [data-reveal], [data-kin]'), function (el) {
        if (!el.hasAttribute('data-kin') && el.closest(NOT_KIN)) return;
        if (el.classList.contains('d3-frame') || (el.parentElement && el.parentElement.closest('[data-d3], [data-reveal], [data-kin]'))) return;
        state(el).depth = [.6, 1, .8][n++ % 3];
        io.observe(el);
      });
    }
    w.addEventListener('scroll', function () { hotRect = null; if (trail.size) wake(true); else if (!loop) lastY = w.scrollY; }, { passive: true });
    d.addEventListener('visibilitychange', function () { if (d.hidden) stop(); });
    mqReduce.addEventListener?.('change', stop);
    mqPlain.addEventListener?.('change', stop);
  }

  /* ==========================================================================
     boot
     ========================================================================== */
  function boot() {
    try { signalField(); } catch (e) { /* Keep the structural enhancements available. */ }
    if (d.body.hasAttribute('data-field-only')) return;
    root.classList.add('d3');
    try { distribute(); } catch (e) {}
    try { watchOpen(); } catch (e) {}
    try { headings(); } catch (e) {}
    try { frames(); } catch (e) {}
    try { each(d.querySelectorAll('.portrait-deck'), deck); } catch (e) {}
    try { stage(); } catch (e) {}
    try { poses(); } catch (e) {}
    /* the lab arms its reveal on DOMContentLoaded, just after this script runs */
    if (d.readyState !== 'complete') d.addEventListener('DOMContentLoaded', function () { try { poses(); } catch (e) {} }, { once: true });
    try { tiltStart(); } catch (e) {}
    try { kinetic(); } catch (e) {}
    try { warp(); } catch (e) {}
    instrument();
    /* pages that build content after load (glossaries, the lab shell): one more pass */
    var again = function () {
      const callback = () => { if (!d.hidden) distribute(); };
      if (w.requestIdleCallback) w.requestIdleCallback(callback,{timeout:1500});
      else w.setTimeout(callback,1400);
    };
    if (d.querySelector('.kb, .glossary, [id*="glossary"]') || d.fonts?.status==='loading') {
      if (d.readyState === 'complete') again(); else w.addEventListener('load', again, { once: true });
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
