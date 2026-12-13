/* ============================================================================
   ★ DEPTH THEME ★  fx-depth.js  (pairs with fx-depth.css)

   The moving half of the depth layer. The circuit backdrop uses a static
   painting and composited light trails, with no persistent drawing loop.

     distribute()  finds prose blocks and marks them .tdist (Thai Distributed)
     stage()       tags blocks for the 3D scroll entrance ([data-d3])
     tilt          pointer / touch lean with a shared light (.d3-on)
     frames()      portraits: registration marks, float or sway
     deck()        the stacked portraits on the home page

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
  var KEEP3D = '#arm-study, .lab-assembly, .kit-dfd, .kit-swim, .lab-tools, .lab-table, .lab-route, .hub-search, .practice, .gr-stage, .tm-sx, #taxflow, [data-d3-off], .sg-fig, .sp, .xf, .jx, .xc, .xo, .kq, .sx, .s3d-host';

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
      const res = Math.min(moving ? 328 : 640,Math.ceil(size*(moving ? 1.35 : 2.2)));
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
      Promise.all([import('./kit-render.js?v=1'),toolLibrary(slug,lab)])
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
              const {openModel} = await import('./kit-inspect.js?v=1');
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

  /* The tracks and distant lights are painted once at each size. Packets run
     along the straight sections on the compositor, then leave no idle loop. */
  function signalField() {
    const field = d.createElement('div');
    field.className = 'ck-field';
    field.setAttribute('aria-hidden', 'true');
    const sky = d.createElement('canvas');
    const ctx = sky.getContext('2d');
    if (!ctx) return;
    field.append(sky);
    const compact = media('(max-width: 720px)');
    const subdued = media('print, (forced-colors: active), (prefers-contrast: more)');
    const key = 'ck:field-paused';
    let paused = false;
    try {
      if (localStorage.getItem('fx') === 'off') { backgroundPaused = true; return; }
      paused = localStorage.getItem(key) === '1';
    } catch {}
    let width = 0, height = 0, packets = [], last = -5000, toggle;
    function paint() {
      width = field.clientWidth;
      height = field.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(w.devicePixelRatio || 1, 1.5, Math.sqrt(3000000/(width*height)));
      sky.width = Math.round(width*ratio);
      sky.height = Math.round(height*ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0);
      field.replaceChildren(sky);
      packets = [];
      let seed = 55476;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const dark = root.dataset.theme === 'dark';
      const blue = dark ? '#92dcff' : '#1752d0';
      const cyan = dark ? '#d1f5ff' : '#0086c4';
      const gold = dark ? '#f7fbff' : '#ad6c24';
      const mobile = compact.matches;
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
        const zoom = Math.min(1,width/920);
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
            if (i!==1 && !(i===n-1 && g!==2)) continue;
            const beam = d.createElement('span');
            const trail = Math.max(24,Math.min(145,run*.62));
            const angle = Math.atan2(-slope,side);
            beam.style.cssText = 'left:'+(x(run)-trail)+'px;top:'+knot+'px;width:'+trail+
              'px;color:'+color+';rotate:'+angle+'rad;';
            field.append(beam);
            packets.push({beam,side,run,slope,opacity:(dark ? .9:.74)*(.42+.58*zoom)});
          }
        }
      }
    }

    function burst(side,initial) {
      const now = performance.now();
      if ((!initial && now-last < 2600) || !field.isConnected || d.hidden || paused || !field.animate ||
          d.body.classList.contains('ck-focus-mode') || d.querySelector('dialog[open]')) return;
      last = now;
      let index = 0;
      for (const p of packets) {
        if (side && side !== p.side) continue;
        if (p.beam.getAnimations().length) continue;
        const travel = p.run*1.36;
        p.beam.animate([
          {translate:'0 0', transform:'scaleX(.12)', opacity:0},
          {opacity:p.opacity*.13,offset:.34},
          {opacity:p.opacity*.36,offset:.5},
          {opacity:p.opacity,offset:.7},
          {translate:p.side*travel+'px '+(-p.slope*travel)+'px',transform:'scaleX(1)',opacity:0}
        ],{duration:1400 + index%3*240,delay:(index*433)%2200,easing:'cubic-bezier(.42,.06,.7,.52)'});
        index++;
      }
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
        field.remove();
        packets = [];
        sky.width = sky.height = 1;
      } else if (!field.isConnected) {
        d.body.append(field);
        paint();
        burst(0,true);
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
    sync();
    controls();
    if (!toggle && !d.body.hasAttribute('data-field-only')) w.addEventListener('load',controls,{once:true});
    mqReduce.addEventListener?.('change',sync);
    subdued.addEventListener?.('change',sync);
    if (w.ResizeObserver) new ResizeObserver(()=>{
      if (field.isConnected && (width!==field.clientWidth || height!==field.clientHeight)) paint();
    }).observe(field);
    if (w.MutationObserver) new MutationObserver(()=>{
      if (field.isConnected) {
        paint();
        burst(0,true);
      }
    }).observe(root,{attributes:true,attributeFilter:['data-theme']});
    d.addEventListener('visibilitychange',()=>{
      if (d.hidden) for (const a of field.getAnimations?.({subtree:true}) || []) a.cancel();
    });
    const point = e => {
      if (e.isPrimary && !e.buttons && e.pointerType==='mouse' &&
          (e.clientX<width*.29 || e.clientX>width*.71)) burst(e.clientX<width*.5?-1:1);
    };
    w.addEventListener('pointermove',point,{passive:true});
    w.addEventListener('pointerdown',e=>burst(e.clientX<width*.5?-1:1),{passive:true});
    w.addEventListener('scroll',()=>burst(0),{passive:true});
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
