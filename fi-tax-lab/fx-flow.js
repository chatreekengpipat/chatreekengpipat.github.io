/* ========================================================================
   Live guilloche · fx-flow.js

   A banknote engraving drawn live by the GPU, behind every page.

   Composition: rosette medallions built like a seal or a watch dial. From
   the centre out: a core flower, a petal field of envelope-interpolated
   lines, a minute track, a braided lace ring and a scalloped fringe, with
   fine gold double rings between the bands. On the home page an oval
   medallion sits behind the hero portrait card, so the photo is framed by
   lace. Further medallions alternate right and left, mostly off the
   viewport edge, on a plane that scrolls slower than the content. Every
   medallion takes its lobe counts and band structure from a hash of the
   page path and its own index: one plate per page, like one engraving per
   denomination.

   Motion: on the first page of a visit the plate is cut in, band by band,
   the way a rose engine turns it. After that the bands drift in opposite
   directions (slow kinetic moire), scrolling slides the plane and turns
   the bands like a lathe crank, a fine pointer carries a jeweller's loupe
   that bends the lines, and gold light catches the lines that face it, as
   it does on an engraved watch dial.

   Contract: decorative only, no input capture, no layout shift. Starts
   after load + idle. Reduced motion gets one still plate at the top of the
   page that scrolls away with it. Pauses in hidden tabs. Stays out of the
   way in forced-colors and high-contrast modes. Colours come from the
   page's own tokens, and the ink strength is solved from the page's
   secondary text colour so body copy keeps more than 4.5:1 on top of the
   darkest line. window.FxFlow = { off, on, stats }.
   ======================================================================== */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement;
  if (w.FxFlow || root.hasAttribute('data-fx-off')) return;
  try { if (localStorage.getItem('fx') === 'off') return; } catch (e) {}

  var PI = Math.PI, TAU = PI * 2;
  function media(q) { return w.matchMedia ? w.matchMedia(q) : null; }
  var mqReduce = media('(prefers-reduced-motion: reduce)');
  var mqFine = media('(hover: hover) and (pointer: fine)');
  var mqCoarse = media('(pointer: coarse)');
  var mqPlain = media('(forced-colors: active), (prefers-contrast: more)');
  function reduced() { return !!(mqReduce && mqReduce.matches); }
  function finePointer() { return !!(mqFine && mqFine.matches); }
  function listen(mq, fn) {
    if (!mq) return;
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
  }
  function unlisten(mq, fn) {
    if (!mq) return;
    if (mq.removeEventListener) mq.removeEventListener('change', fn);
    else if (mq.removeListener) mq.removeListener(fn);
  }

  /* Pointer memory. Three numbers, passive, attached straight away so a
     pointer that is already moving over the page when the engine starts
     (after load + idle) is known. Nothing is drawn from here. */
  var ptr = { x: 0, y: 0, t: -1e9, seen: false, inside: false, wake: null };
  var PTR = w.PointerEvent ? 'pointermove' : 'mousemove';
  function onPointer(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); ptr.seen = true; ptr.inside = true;
    if (ptr.wake) ptr.wake();
  }
  function onLeave() { ptr.inside = false; if (ptr.wake) ptr.wake(); }
  w.addEventListener(PTR, onPointer, { passive: true });
  root.addEventListener('mouseleave', onLeave, { passive: true });

  /* The public surface exists from script evaluation. The engine fills in
     destroy and stats when it starts (after load + idle). */
  var api = { removed: false, destroy: null, stats: null };
  w.FxFlow = {
    off: function () {
      try { localStorage.setItem('fx', 'off'); } catch (e) {}
      if (api.removed) return;
      api.removed = true;
      w.removeEventListener(PTR, onPointer);
      root.removeEventListener('mouseleave', onLeave);
      if (api.destroy) api.destroy();
    },
    on: function () { try { localStorage.removeItem('fx'); } catch (e) {} w.location.reload(); },
    stats: function () {
      return api.stats ? api.stats() : { renderer: 'none', w: 0, h: 0, dpr: 0, paused: true, profile: '', fps: 0, started: false };
    }
  };

  /* ---- small maths ---------------------------------------------------- */
  function imul(a, b) {
    if (Math.imul) return Math.imul(a, b);
    var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
    return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0;
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = imul(a ^ (a >>> 15), 1 | a);
      t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrap(a) { return a - TAU * Math.round(a / TAU); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  /* ---- colour --------------------------------------------------------- */
  function parseColor(value) {
    var v = String(value || '').trim(), m = v.match(/^#([a-f\d]{3}|[a-f\d]{6})$/i);
    if (m) {
      var x = m[1].length === 3 ? m[1].replace(/(.)/g, '$1$1') : m[1];
      return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
    }
    m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return m ? [+m[1], +m[2], +m[3]] : null;
  }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function ratio(a, b) { return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }
  /* Largest alpha (<= cap) at which `ink` painted over `bg` still leaves
     `target` contrast for text of luminance `Lt`. */
  function ceiling(bg, ink, Lt, target, cap) {
    function ok(a) {
      var c = [bg[0] + (ink[0] - bg[0]) * a, bg[1] + (ink[1] - bg[1]) * a, bg[2] + (ink[2] - bg[2]) * a];
      return ratio(lum(c), Lt) >= target;
    }
    if (ok(cap)) return cap;
    var lo = 0, hi = cap;
    for (var i = 0; i < 18; i++) { var mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
    return lo;
  }

  /* ---- page identity --------------------------------------------------- */
  function pagePath() {
    var p = (w.location.pathname || '/').toLowerCase();
    if (p.charAt(p.length - 1) === '/') p += 'index.html';
    return p;
  }
  function profile() {
    var key = (d.body.getAttribute('data-page') || '').toLowerCase();
    var value = pagePath() + ' ' + key;
    if (/muvmi|project5|robot|mechanic/.test(value)) return 'mechanism';
    if (/senior-project|model|metric|quiz|knowledge|glossary|se16n|tables|information/.test(value)) return 'network';
    if (/simulator|engine|project[1-4]|tax|finance|account|document|specification|ricefw|architecture|organization|capability|integration|process|traceability|stream|delivery|sit|wricef/.test(value)) return 'flow';
    return 'system';
  }
  /* Rotational symmetries each page family draws from. */
  var SYMS = { system: [6, 8, 10], flow: [6, 7, 8], network: [9, 10, 12], mechanism: [4, 5, 6] };

  /* ---- shader ---------------------------------------------------------- */
  var FRAG = [
    'uniform vec2 uRes;',
    'uniform vec4 uLens;',   /* x, y, radius (px), strength */
    'uniform vec4 uSheen;',  /* light direction x, y (unit), band offset (px), 1/sigma (1/px) */
    'uniform vec4 uTint;',   /* 1/spacing, amplitude, kx, plane offset (px) */
    'uniform vec4 uTintB;',  /* phase, glint strength, loupe level (0..0.5), tint level */
    'uniform vec4 uCol;',    /* half line width (px), ink alpha, gold alpha, loupe warmth */
    'uniform vec4 uEdge;',   /* gutter (px), end of fade (px), reading column level, sheet tint ink level */
    'uniform vec3 uInk;',
    'uniform vec3 uGold;',
    'uniform vec4 uM0[3];',  /* centre x, centre y, 1/ax, 1/by */
    'uniform vec4 uM1[3];',  /* strength, edge flag, cut progress (0..1), unused */
    'uniform vec4 uM2[3];',  /* zone pad, tick inner, tick outer, tick count */
    'uniform vec4 uZa[12];', /* r in, r out, line count (+ envelope, - braid), weight */
    'uniform vec4 uZb[12];', /* lobes a | braid k, lobes b | scallops, depth a | scallop depth, depth b | scallop side */
    'uniform vec4 uZc[12];', /* counter phase a | strand phase, counter phase b | scallop phase, turn a, turn b */
    'uniform vec4 uRa[3];',  /* gold ring radii */
    'uniform vec4 uRb[3];',
    'uniform vec4 uSheet;',  /* left and right edge of the open sheet (px), shading depth, unused */
    'uniform vec4 uG0[2];',  /* backdrop tint: centre x, centre y, 1/rx, 1/ry (px) */
    'uniform vec4 uG1[2];',  /* tint weight, then the ceiling curve at 1/3, 2/3 and full tint ([0] ink, [1] gold) */
    'const float PI = 3.14159265359;',
    'const float TAU = 6.28318530718;',
    'vec2 gv(float u){ return vec2(dFdx(u), dFdy(u)); }',
    'float gw(float u){ return length(gv(u)); }',
    /* How a line catches the light: c is the cosine between the line's
       normal and the lamp. x is a broad lobe (cos^2) that shades the plate,
       y a narrow one (cos^16) where the line glints gold: the two bright
       sectors of a guilloche dial, which turn as the light moves. */
    'vec2 facing(float c){ float b = c * c; float x = b * b; x *= x; return vec2(b, x * x); }',
    /* One family of hairlines at the integer level sets of u. w = levels per
       pixel. Where lines bunch tighter than about two pixels the ink turns
       into its mean coverage instead of aliasing: denser means darker. */
    'float ink(float u, float w){',
    '  float hw = uCol.x;',
    '  float dd = abs(fract(u - 0.5) - 0.5) / w;',
    '  float ln = 1.0 - smoothstep(hw - 0.5, hw + 0.5, dd);',
    '  return mix(ln, clamp(2.0 * hw * w, 0.0, 1.0), smoothstep(0.26, 0.6, w));',
    '}',
    'float join(float a, float b){ return 1.0 - (1.0 - a) * (1.0 - b); }',
    'void main(){',
    '  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);',
    /* jeweller's loupe: magnify the plate under the pointer */
    '  vec2 dl = p - uLens.xy;',
    '  float tl = min(length(dl) / uLens.z, 1.0);',
    '  float bump = 1.0 - tl * tl; bump *= bump;',
    '  vec2 ps = p - dl * (uLens.w * bump);',
    /* which medallion, which band */
    '  vec2 q = vec2(3.0, 0.0);',
    '  vec4 m1 = vec4(0.0); vec4 m2 = vec4(0.0);',
    '  vec4 za = vec4(0.0); vec4 zb = vec4(0.0); vec4 zc = vec4(0.0);',
    '  vec4 ra = vec4(-9.0); vec4 rb = vec4(-9.0);',
    '  float nearR = 9.0;',
    '  for (int i = 0; i < 3; i++) {',
    '    vec2 qi = (ps - uM0[i].xy) * uM0[i].zw;',
    '    float r = length(qi);',
    '    nearR = min(nearR, r);',
    '    if (r < 1.0) {',
    '      q = qi; m1 = uM1[i]; m2 = uM2[i]; ra = uRa[i]; rb = uRb[i];',
    '      for (int j = 0; j < 4; j++) {',
    '        vec4 a = uZa[i * 4 + j];',
    '        if (r >= a.x - uM2[i].x && r < a.y + uM2[i].x) { za = a; zb = uZb[i * 4 + j]; zc = uZc[i * 4 + j]; }',
    '      }',
    '    }',
    '  }',
    '  float rho = length(q);',
    '  float th = rho > 1e-4 ? atan(q.x, -q.y) : 0.0;',   /* 0 = up, clockwise, cut at the bottom */
    '  float neg = th < 0.0 ? 1.0 : 0.0;',
    '  float wr = max(gw(rho), 1e-6);',
    '  float N = abs(za.z);',
    '  float dz = za.y - za.x;',
    '  float pad = m2.x;',
    '  float zmask = step(0.5, N) * clamp((rho - za.x + pad) / wr - 1.5, 0.0, 1.0) * clamp((za.y + pad - rho) / wr - 1.5, 0.0, 1.0);',
    '  float l1 = zb.x * th; float l2 = zb.y * th;',
    '  float e1 = l1 + zc.z; float e2 = l2 + zc.w;',
    /* envelope flower: lines interpolated between two lobed curves, plus its mirror image turning the other way */
    '  float i1 = dz * zb.z; float i2 = dz * zb.w;',
    '  float r1a = za.x + i1 * (0.5 + 0.5 * cos(e1 + zc.x));',
    '  float r2a = za.y - i2 * (0.5 + 0.5 * cos(e2 + zc.y));',
    '  float r1b = za.x + i1 * (0.5 + 0.5 * cos(e1 - zc.x));',
    '  float r2b = za.y - i2 * (0.5 + 0.5 * cos(e2 - zc.y));',
    '  float ua = N * (rho - r1a) / max(r2a - r1a, 1e-5);',
    '  float ub = N * (rho - r1b) / max(r2b - r1b, 1e-5);',
    '  vec2 ga = gv(ua); vec2 gb = gv(ub);',
    '  float wa = max(length(ga), 1e-6); float wb = max(length(gb), 1e-6);',
    '  float hp = uCol.x + 0.5;',
    '  float ea = ink(ua, wa) * clamp(ua / wa + hp, 0.0, 1.0) * clamp((N - ua) / wa + hp, 0.0, 1.0);',
    '  float eb = ink(ub, wb) * clamp(ub / wb + hp, 0.0, 1.0) * clamp((N - ub) / wb + hp, 0.0, 1.0);',
    '  float env = join(ea, eb);',
    '  vec2 envG = (ea * facing(dot(ga, uSheen.xy) / wa) + eb * facing(dot(gb, uSheen.xy) / wb)) / max(ea + eb, 1e-4);',
    /* braided ring: N interlaced sinusoids from two evaluations (both branches of the inverse) */
    '  float hb = 0.5 * dz;',
    '  float sg = zb.z * (0.5 + 0.5 * cos(l2 + zc.y));',
    '  float h = max(hb * (1.0 - sg), 1e-5);',
    '  float v = rho - (za.x + hb + hb * sg * zb.w);',
    '  float s = asin(clamp(v / h, -1.0, 1.0));',
    '  float cN = N / TAU;',
    '  float kt = l1 - zc.x;',
    '  float u1 = (s - kt) * cN;',
    '  float u2 = (PI - s - kt) * cN;',
    '  float jmp = zb.x * N * neg;',            /* undo the atan cut for the second derivative estimate */
    '  vec2 g1 = gv(u1); vec2 g1j = gv(u1 - jmp); if (dot(g1j, g1j) < dot(g1, g1)) g1 = g1j;',
    '  vec2 g2 = gv(u2); vec2 g2j = gv(u2 - jmp); if (dot(g2j, g2j) < dot(g2, g2)) g2 = g2j;',
    '  float w1 = max(length(g1), 1e-6); float w2 = max(length(g2), 1e-6);',
    '  float b1 = ink(u1, w1); float b2 = ink(u2, w2);',
    '  float braid = join(b1, b2) * clamp((h - abs(v)) / wr + 0.5, 0.0, 1.0);',
    '  vec2 braidG = (b1 * facing(dot(g1, uSheen.xy) / w1) + b2 * facing(dot(g2, uSheen.xy) / w2)) / max(b1 + b2, 1e-4);',
    /* the cut: on a first visit each band is turned in once, inner bands
       first, braids the other way round, each line a little behind the last */
    '  float fr = fract(th / TAU + 1.0);',
    '  float cz = clamp((m1.z - 0.5 * za.x) * 2.2, 0.0, 1.0) * 1.56 - 0.5 * clamp((rho - za.x) / max(dz, 1e-5), 0.0, 1.0) - (za.z > 0.0 ? fr : 1.0 - fr);',
    '  float revZ = smoothstep(0.0, 0.015, cz);',
    '  float tip = revZ * (1.0 - smoothstep(0.0, 0.07, cz));',   /* freshly cut metal is bright */
    '  float revR = smoothstep(0.0, 0.015, clamp((m1.z - 0.5 * rho) * 2.2, 0.0, 1.0) * 1.06 - fr);',
    '  float zone = (za.z > 0.0 ? env : braid) * zmask * za.w * revZ;',
    '  vec2 zoneG = (za.z > 0.0 ? envG : braidG) * zmask;',
    /* minute track: fine radial ticks, every fifth one long */
    '  float T = m2.w;',
    '  float ut = T * th / TAU;',
    '  float wt = max(min(gw(ut), gw(ut + T * neg)), 1e-6);',
    '  float major = 1.0 - step(0.5, mod(floor(ut + 0.5), 5.0));',
    '  float tlo = mix(m2.y + (m2.z - m2.y) * 0.45, m2.y, major);',
    '  float tick = ink(ut, wt) * step(0.5, T) * clamp((rho - tlo) / wr + 0.5, 0.0, 1.0) * clamp((m2.z - rho) / wr + 0.5, 0.0, 1.0);',
    /* gold rings between the bands */
    '  vec4 da = abs(vec4(rho) - ra); vec4 db = abs(vec4(rho) - rb);',
    '  float ringD = min(min(min(da.x, da.y), min(da.z, da.w)), min(min(db.x, db.y), min(db.z, db.w)));',
    '  float ring = 1.0 - smoothstep(uCol.x - 0.5, uCol.x + 0.5, ringD / wr);',
    /* the sheet tint: two wavy families in antiphase (watered silk), on the slow plane */
    '  float ty = ps.y + uTint.w;',
    '  float sw = uTint.y * sin(ps.x * uTint.z + uTintB.x);',
    '  float t1 = (ty + sw) * uTint.x;',
    '  float t2 = (ty - sw) * uTint.x;',
    '  float tint = join(ink(t1, max(gw(t1), 1e-6)), ink(t2, max(gw(t2), 1e-6)));',
    /* masks */
    '  float em = mix(1.0, uEdge.z, smoothstep(uEdge.x, uEdge.y, min(p.x - uSheet.x, uSheet.y - p.x)));',
    '  float omask = clamp((1.0 - rho) / wr - 1.5, 0.0, 1.0);',
    '  float ms = omask * m1.x * mix(1.0, em, m1.y);',
    /* gold light: lines facing the lamp glint, and a soft band travelling over the sheet lifts them further */
    '  float sv = (dot(p, vec2(0.951, 0.309)) - uSheen.z) * uSheen.w;',
    '  float sheen = uTintB.y * zoneG.y * (0.5 + 0.5 * exp(-sv * sv)) + tip;',
    /* ease the ink back where the page's own backdrop tints leave less contrast */
    '  float tu = 0.0;',
    '  for (int i = 0; i < 2; i++) { tu += uG1[i].x * clamp(1.0 - length((p - uG0[i].xy) * uG0[i].zw), 0.0, 1.0); }',
    '  float t3 = min(tu, 1.0) * 3.0;',
    '  vec2 k1 = vec2(uG1[0].y, uG1[1].y); vec2 k2 = vec2(uG1[0].z, uG1[1].z); vec2 k3 = vec2(uG1[0].w, uG1[1].w);',
    '  vec2 sc = t3 < 1.0 ? mix(vec2(1.0), k1, t3) : (t3 < 2.0 ? mix(k1, k2, t3 - 1.0) : mix(k2, k3, t3 - 2.0));',
    /* compose: ink carries the engraving, gold is the rings and the light */
    '  float cM = max(zone, tick * 0.9 * revR) * ms;',
    '  float cT = tint * smoothstep(1.02, 1.2, nearR) * (em * uTintB.w + uTintB.z * bump);',
    '  float cI = max(cM, cT);',
    '  float g = clamp(sheen * step(cT, cM) + uCol.w * bump, 0.0, 1.0);',
    '  float lit = cM >= cT ? 1.0 - uSheet.z * (1.0 - zoneG.x) : uEdge.w;',   /* lines side-on to the lamp sit back */
    '  float aIk = uCol.y * lit * sc.x; float aGd = uCol.z * sc.y;',
    '  vec4 o = mix(vec4(uInk * aIk, aIk), vec4(uGold * aGd, aGd), g) * cI;',
    /* gold hairlines: the rings between the bands */
    '  float aR = ring * ms * revR * aGd * (1.0 - cI);',
    '  o += vec4(uGold * aR, aR);',
    /* every term above is a convex blend of the two solved ceilings; the clamp is a last guard */
    '  OUT = min(o, vec4(max(uCol.y * sc.x, aGd)));',
    '}'
  ].join('\n');

  function fragSource(v2) {
    return (v2 ? '#version 300 es\n' : '#extension GL_OES_standard_derivatives : enable\n') +
      '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      (v2 ? 'out vec4 fragColor;\n#define OUT fragColor\n' : '#define OUT gl_FragColor\n') + FRAG;
  }
  function vertSource(v2) {
    return v2 ? '#version 300 es\nin vec2 a;\nvoid main(){ gl_Position = vec4(a, 0.0, 1.0); }'
      : 'attribute vec2 a;\nvoid main(){ gl_Position = vec4(a, 0.0, 1.0); }';
  }

  /* Continuity between pages of one visit: the plate is cut in only once,
     later pages start without waiting for an idle moment, and the slow
     clock carries on instead of starting from zero. */
  var warm = false, clock0 = 0;
  try {
    warm = sessionStorage.getItem('fx-seen') === '1';
    clock0 = parseFloat(sessionStorage.getItem('fx-clock')) || 0;
    if (!(clock0 > 0 && clock0 < 1e6)) clock0 = 0;
  } catch (e) {}

  /* ---- engine ---------------------------------------------------------- */
  function start() {
    if (api.removed || !d.body || d.querySelector('.fx-flow')) return;
    if (mqPlain && mqPlain.matches) return;       /* forced colours or high contrast: leave the page plain */

    var kind = profile();
    var seed = hashStr(pagePath());
    var heroEl = d.querySelector('.hero-photo-frame');
    var heroText = d.querySelector('.hero-v7-left');
    var behind = d.getElementById('techCanvas');
    var coarse = !!(mqCoarse && mqCoarse.matches) && !finePointer();

    var canvas = null, gl = null, ctx2d = null, flightCanvas = null, flightCtx = null, flightPx = 1;
    var renderer = 'none', prog = null, loc = {}, buf = null;
    var software = false, lost = false, glError = '', styleEl = null, mo = null, ro = null;
    var vw = 0, vh = 0, dh = 0, dhW = -1, kpx = 1; /* CSS viewport, stable design height, device px per CSS px */
    var q = 1, gov = { on: true, span: 0, seen: 0, late: 0, trial: null, fails: 0, rest: 0, calm: 0, lifts: 0 };
    var disp = 16.7, dispWin = [];
    var raf = 0, running = false, shown = false;
    var lastNow = 0, lastDraw = 0, rafPrev = 0, clock = 0, fps = 0, restAfter = 0;
    var scrollTarget = w.pageYOffset || 0, sPar = 0, sCrank = 0, primed = false;
    var lens = { x: 0, y: 0, k: 0 };
    var pal = { dark: true, ink: [167, 197, 232], gold: [226, 202, 141], aInk: 0.3, aGold: 0.27, tints: [], lowInk: 1, lowGold: 1, curveInk: [1, 1, 1], curveGold: [1, 1, 1], docW: 0, docH: 0 };
    var cur = { ink: [167, 197, 232], gold: [226, 202, 141], aInk: 0.3, aGold: 0.27, set: false };
    var L = { small: false, R: 380, off: 0.16, S: 880, y0: 0, i0: 0, side: 0, hero: null, gutter: 60, fade: 220, left: 0, right: 0 };
    var plates = {};
    var fM0 = new Float32Array(12), fM1 = new Float32Array(12), fM2 = new Float32Array(12);
    var fZa = new Float32Array(48), fZb = new Float32Array(48), fZc = new Float32Array(48);
    var fRa = new Float32Array(12), fRb = new Float32Array(12), fG0 = new Float32Array(8), fG1 = new Float32Array(8);
    var paletteTimer = 0, resizeRaf = 0, heroTimer = 0;

    function makeCanvas() {
      var c = d.createElement('canvas');
      c.className = 'fx-flow';
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('role', 'presentation');
      c.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;pointer-events:none;z-index:' +
        (behind ? -998 : -1) + ';opacity:0;transition:opacity ' + (warm ? '.5s' : '.8s') + ' cubic-bezier(.2,.7,.2,1)';
      return c;
    }
    function makeFlightCanvas() {
      var c = d.createElement('canvas');
      c.className = 'fx-flight';
      c.setAttribute('aria-hidden', 'true');
      c.setAttribute('role', 'presentation');
      c.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;inset:0;width:100%;height:100%;pointer-events:none;z-index:' +
        (behind ? -998 : -1) + ';opacity:0;transition:opacity ' + (warm ? '.5s' : '.8s') + ' cubic-bezier(.2,.7,.2,1)';
      try { flightCtx = c.getContext('2d', { alpha: true }); } catch (e) { flightCtx = null; }
      if (!flightCtx) return null;
      return c;
    }
    /* A still plate (reduced motion, or the Canvas 2D fallback) is laid at
       the top of the document, one viewport tall, so it scrolls away with
       the page like a letterhead instead of staying pinned behind every
       later section. */
    function place() {
      var s = canvas.style, red = reduced() || !gl;
      s.position = red ? 'absolute' : 'fixed';
      s.bottom = red ? 'auto' : '0';
      s.height = red ? '100vh' : '100%';
      if (flightCanvas) {
        flightCanvas.style.position = s.position;
        flightCanvas.style.bottom = s.bottom;
        flightCanvas.style.height = s.height;
      }
    }
    function rgba(rgb, alpha) {
      return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + Math.max(0, Math.min(1, alpha)) + ')';
    }
    function drawArc(c, x, y, time, seed, inkAlpha, goldAlpha, stillFrame) {
      var pulse = stillFrame ? 0.36 : Math.pow(Math.max(0, Math.sin(time * 0.47 + seed * 1.63)), 2.6);
      if (pulse < 0.025) return;
      var angle = seed * 1.91 + Math.sin(time * 0.34 + seed) * 0.13;
      var length = L.small ? 17 : 26;
      var ux = Math.cos(angle), uy = Math.sin(angle), px = -uy, py = ux;
      var x0 = x - ux * length * 0.42, y0 = y - uy * length * 0.42;
      var x1 = x + ux * length * 0.58, y1 = y + uy * length * 0.58;
      c.save();
      c.beginPath();
      c.moveTo(x0, y0);
      for (var j = 1; j < 5; j++) {
        var t = j / 5, n = Math.sin(seed * 4.3 + j * 8.7) * length * 0.19;
        c.lineTo(x0 + (x1 - x0) * t + px * n, y0 + (y1 - y0) * t + py * n);
      }
      c.lineTo(x1, y1);
      c.strokeStyle = rgba(cur.ink, inkAlpha * pulse * 1.65);
      c.lineWidth = 1;
      c.shadowColor = rgba(cur.ink, inkAlpha * pulse);
      c.shadowBlur = 8 * pulse;
      c.stroke();
      if (seed % 2 === 0) {
        c.beginPath();
        c.moveTo(x + px * 2, y + py * 2);
        c.lineTo(x + px * length * 0.4 + ux * length * 0.12, y + py * length * 0.4 + uy * length * 0.12);
        c.strokeStyle = rgba(cur.gold, goldAlpha * pulse * 0.82);
        c.lineWidth = 0.8;
        c.shadowBlur = 5 * pulse;
        c.stroke();
      }
      c.beginPath();
      c.arc(x, y, 1.2 + pulse * 0.8, 0, TAU);
      c.fillStyle = rgba(cur.gold, goldAlpha * pulse * 1.8);
      c.shadowColor = rgba(cur.gold, goldAlpha * pulse);
      c.shadowBlur = 7 * pulse;
      c.fill();
      c.restore();
    }
    function drawFlightField(stillFrame) {
      if (!flightCanvas || !flightCtx || !vw || !vh) return;
      var c = flightCtx, time = stillFrame ? 0 : clock0 + clock;
      c.setTransform(flightPx, 0, 0, flightPx, 0, 0);
      c.clearRect(0, 0, vw, vh);
      var inkAlpha = cur.aInk * 0.36;
      var goldAlpha = cur.aGold * 0.36;
      var equations = {
        mechanism: ['τ=Iα', 'ω=dθ/dt', 'Στ=0', 'a=Δv/Δt'],
        network: ['ŷ=fθ(x)', 'P(y|x)', '∂L/∂θ', 'Σwx'],
        flow: ['ΣDr=ΣCr', 'VATΔ=out−in', 'x′=Ax+Bu', 'f(x)→y'],
        system: ['F=ma', 'E=mc²', 'ΣF=0', '∇·E=ρ/ε₀']
      }[kind] || ['F=ma', 'E=mc²', 'ΣF=0'];
      var count = L.small ? 1 : 2, period = 19, duration = 8.5;
      for (var i = 0; i < count; i++) {
        var phase = stillFrame ? 4.3 : (time + i * 9.5) % period;
        if (phase > duration) continue;
        var p = phase / duration, side = L.small ? 'right' : (i === 0 ? 'left' : 'right');
        var dir = side === 'left' ? -1 : 1;
        var startX, endX, baseY;
        if (L.small) {
          startX = vw * 0.62;
          endX = vw + 130;
          baseY = vh * 0.78;
        } else if (side === 'left') {
          startX = Math.max(L.left + L.gutter, 52);
          endX = L.left - Math.min(160, L.gutter + 100);
          baseY = vh * 0.75;
        } else {
          startX = Math.min(vw - L.right - L.gutter, vw - 52);
          endX = vw - L.right + Math.min(160, L.gutter + 100);
          baseY = vh * 0.25;
        }
        var x = startX + (endX - startX) * p;
        var y = baseY + Math.sin(p * Math.PI * 1.6 + i) * (L.small ? 13 : 22);
        var fade = Math.max(0, Math.min(1, p / 0.12, (1 - p) / 0.16));
        var label = equations[(Math.floor((time + i * 9.5) / period) + i * 2) % equations.length];
        c.save();
        c.font = (L.small ? '9px' : '11px') + ' "JetBrains Mono", ui-monospace, monospace';
        c.textAlign = side === 'left' ? 'right' : 'left';
        c.textBaseline = 'middle';
        c.fillStyle = rgba(cur.gold, goldAlpha * fade);
        c.shadowColor = rgba(cur.gold, goldAlpha * fade * 0.7);
        c.shadowBlur = 6;
        c.fillText(label, x, y);
        c.beginPath();
        c.moveTo(x - dir * 8, y);
        c.lineTo(x - dir * (24 + (1 - p) * 18), y);
        c.strokeStyle = rgba(cur.ink, inkAlpha * fade * 0.7);
        c.lineWidth = 0.8;
        c.shadowColor = rgba(cur.ink, inkAlpha * fade * 0.6);
        c.shadowBlur = 5;
        c.stroke();
        c.restore();
      }
      var edgeL = Math.max(5, L.left + Math.min(24, L.gutter * 0.4));
      var edgeR = Math.min(vw - 5, vw - L.right - Math.min(24, L.gutter * 0.4));
      drawArc(c, edgeL, vh * 0.38, time, 1, inkAlpha, goldAlpha, stillFrame);
      drawArc(c, edgeR, vh * 0.67, time, 4, inkAlpha, goldAlpha, stillFrame);
    }

    /* ---- WebGL -------------------------------------------------------- */
    var UNIFORMS = ['uRes', 'uLens', 'uSheen', 'uTint', 'uTintB', 'uCol', 'uEdge', 'uInk', 'uGold', 'uM0', 'uM1', 'uM2', 'uZa', 'uZb', 'uZc', 'uRa', 'uRb', 'uSheet', 'uG0', 'uG1'];
    function release(g) { try { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} }
    function shader(g, type, src) { var s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; }
    /* Compile and link without stalling the page. With
       KHR_parallel_shader_compile the driver works on another thread and the
       result is polled once a frame; without it the status is read at once. */
    function buildProgram(v2, done) {
      var g = gl, vs = shader(g, g.VERTEX_SHADER, vertSource(v2)), fs = shader(g, g.FRAGMENT_SHADER, fragSource(v2));
      var p = g.createProgram(), par = g.getExtension('KHR_parallel_shader_compile'), polls = 0;
      g.attachShader(p, vs); g.attachShader(p, fs);
      g.bindAttribLocation(p, 0, 'a');
      g.linkProgram(p);
      function finish() {
        if (api.removed) { release(g); return; }
        if (gl !== g) return;
        if (!g.getProgramParameter(p, g.LINK_STATUS)) {
          glError = String(g.getShaderInfoLog(fs) || g.getProgramInfoLog(p) || 'link failed').slice(0, 300);
          done(false); return;
        }
        prog = p; g.useProgram(p);
        loc = {};
        for (var i = 0; i < UNIFORMS.length; i++) loc[UNIFORMS[i]] = g.getUniformLocation(p, UNIFORMS[i]) || g.getUniformLocation(p, UNIFORMS[i] + '[0]');
        buf = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        g.enableVertexAttribArray(0);
        g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
        g.disable(g.DEPTH_TEST); g.disable(g.BLEND);
        g.clearColor(0, 0, 0, 0);
        done(true);
      }
      function poll() {
        if (api.removed) { release(g); return; }
        if (gl !== g) return;
        if (g.isContextLost() || g.getProgramParameter(p, par.COMPLETION_STATUS_KHR) || ++polls > 900) finish();
        else w.requestAnimationFrame(poll);
      }
      if (par) poll(); else finish();
    }
    function openGL(type, done) {
      var c = makeCanvas(), g = null, v2 = type === 'webgl2', ok;
      var attrs = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
      try { g = c.getContext(type, attrs); } catch (e) { g = null; }
      if (!g) { done(false); return; }
      ok = v2 || !!g.getExtension('OES_standard_derivatives');
      try {
        var hp = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT);
        ok = ok && !!hp && hp.precision > 0 && g.getParameter(g.MAX_FRAGMENT_UNIFORM_VECTORS) >= 68;
      } catch (e) { ok = false; }
      if (!ok) { release(g); done(false); return; }
      gl = g; canvas = c;
      buildProgram(v2, function (built) {
        if (!built) { release(g); gl = null; canvas = null; done(false); return; }
        renderer = type;
        /* A software rasteriser gets full-resolution frames at a low rate instead of a blurry fast one. */
        var name = '';
        try {
          name = String(g.getParameter(g.RENDERER) || '');
          if (!/angle|swiftshader|llvmpipe|software|adreno|mali|apple|nvidia|intel|amd|radeon/i.test(name)) {
            var info = g.getExtension('WEBGL_debug_renderer_info');
            if (info) name = String(g.getParameter(info.UNMASKED_RENDERER_WEBGL) || name);
          }
        } catch (e) {}
        software = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(name);
        done(true);
      });
    }

    /* ---- palette -------------------------------------------------------- */
    function token(names) {
      var computed = getComputedStyle(root);
      for (var i = 0; i < names.length; i++) {
        var color = parseColor(computed.getPropertyValue(names[i]));
        if (color) return color;
      }
      return null;
    }
    /* The sheet is rarely one flat colour: the site lays faint radial tints
       over the background. Read them from the computed style so the ink can
       be solved against the real backdrop: full strength on the flat sheet,
       eased back exactly where a tint eats into the contrast. A tint whose
       geometry cannot be read is assumed to cover the whole sheet. */
    var COLOR = /rgba?\(([^)]+)\)|color\(srgb\s+([^)]+)\)/;
    function parseStop(str) {
      var m = COLOR.exec(str), c, a = 1;
      if (m) {
        var p = (m[1] || m[2]).replace(/[,\/]/g, ' ').replace(/^\s+|\s+$/g, '').split(/\s+/), k = m[1] ? 1 : 255;
        c = [parseFloat(p[0]) * k, parseFloat(p[1]) * k, parseFloat(p[2]) * k];
        if (p.length > 3) a = parseFloat(p[3]) * (/%/.test(p[3]) ? 0.01 : 1);
      } else if (/transparent/.test(str)) { c = [0, 0, 0]; a = 0; }
      else return null;
      if (isNaN(c[0] + c[1] + c[2] + a)) return null;
      var q = /(-?[\d.]+)%\s*$/.exec(str.replace(/^[\s\S]*\)/, ''));
      return { c: c, a: clamp(a, 0, 1), pos: q ? parseFloat(q[1]) / 100 : null };
    }
    function splitTop(s) {
      var out = [], depth = 0, part = '';
      for (var i = 0; i < s.length; i++) {
        var ch = s.charAt(i);
        if (ch === '(') depth++; else if (ch === ')') depth--;
        if (ch === ',' && depth === 0) { out.push(part); part = ''; } else part += ch;
      }
      if (part) out.push(part);
      return out;
    }
    function readTints() {
      var shaped = [], loose = [], i;
      var rs = getComputedStyle(root), bs = getComputedStyle(d.body);
      var rootImg = String(rs.backgroundImage || 'none'), bodyImg = String(bs.backgroundImage || 'none');
      var rootBare = rootImg === 'none' && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(String(rs.backgroundColor));
      var attach = String(bs.backgroundAttachment || 'scroll').split(',');
      function looseFrom(text) {
        var parts = text.split(/(?=rgba?\(|color\(srgb)/);
        for (var n = 0; n < parts.length; n++) { var s0 = parseStop(parts[n].replace(/\)[^)]*$/, ')')); if (s0 && s0.a > 0) loose.push(s0); }
      }
      if (rootImg !== 'none' && rootImg.length < 6000) looseFrom(rootImg);
      if (behind) {                                /* the home page's own canvas sits under this one and may carry a vignette */
        var ts = getComputedStyle(behind), underImg = String(ts.backgroundImage || 'none');
        if (underImg !== 'none' && underImg.length < 6000) looseFrom(underImg);
        looseFrom(String(ts.backgroundColor || ''));
      }
      if (bodyImg !== 'none' && bodyImg.length < 6000) {
        var layers = splitTop(bodyImg);
        for (i = 0; i < layers.length; i++) {
          var text = layers[i].replace(/^\s+|\s+$/g, '');
          var m = /^radial-gradient\(\s*([\d.]+)px\s+([\d.]+)px\s+at\s+(-?[\d.]+)(%|px)\s+(-?[\d.]+)(%|px)\s*,([\s\S]*)\)$/.exec(text);
          var stops = m ? splitTop(m[7]) : null, s1 = null, s2 = null;
          if (stops && stops.length === 2) { s1 = parseStop(stops[0]); s2 = parseStop(stops[1]); }
          if (rootBare && shaped.length < 2 && s1 && s2 && s1.a > 0 && s2.a === 0 && !s1.pos) {
            shaped.push({
              rx: +m[1], ry: +m[2], x: +m[3], xp: m[4] === '%', y: +m[5], yp: m[6] === '%', c: s1.c, a: s1.a,
              end: s2.pos == null ? 1 : Math.max(0.01, s2.pos), fixed: /fixed/.test(attach[i % attach.length]), w: 0, harm: 0
            });
          } else looseFrom(text);
        }
      }
      return { shaped: shaped, loose: loose };
    }
    function over(bg, c, a) { return [bg[0] + (c[0] - bg[0]) * a, bg[1] + (c[1] - bg[1]) * a, bg[2] + (c[2] - bg[2]) * a]; }
    function palette() {
      var bg = token(['--bg', '--paper', '--abyss']) || [11, 21, 37];
      var dark = (bg[0] * 0.2126 + bg[1] * 0.7152 + bg[2] * 0.0722) < 110;
      var ink = token(['--accent', '--petrol', '--brand', '--gas']) || (dark ? [167, 197, 232] : [23, 61, 105]);
      var gold = token(['--gold', '--brass', '--flare']) || (dark ? [226, 202, 141] : [197, 170, 112]);
      var muted = token(['--text-muted', '--haze', '--ink-soft', '--muted']);
      var capInk = dark ? 0.32 : 0.2, capGold = dark ? 0.29 : 0.3, aInk, aGold, i;
      pal.tints = []; pal.lowInk = 1; pal.lowGold = 1; pal.curveInk = [1, 1, 1]; pal.curveGold = [1, 1, 1];
      if (muted) {
        /* Solve the strongest line the page's own secondary text can sit on.
           4.5:1 is the floor; 4.85 leaves room for 8-bit rounding in the blend. */
        var Lt = lum(muted), tints = readTints(), sheet = bg, low = ratio(lum(bg), Lt);
        for (i = 0; i < tints.loose.length; i++) {
          var mixed = over(bg, tints.loose[i].c, tints.loose[i].a), r = ratio(lum(mixed), Lt);
          if (r < low) { low = r; sheet = mixed; }
        }
        var solve = function (base, colour, cap) {
          return ceiling(base, colour, Lt, Math.min(4.85, Math.max(3.0, ratio(lum(base), Lt) - 0.2)), cap);
        };
        aInk = Math.max(0.03, solve(sheet, ink, capInk));
        aGold = Math.max(0.03, solve(sheet, gold, capGold));
        /* Each tint is weighted by the luminance it takes from the text; the ceilings
           are then solved along that one axis, from the flat sheet to every tint at once. */
        var sign = Lt > lum(sheet) ? 1 : -1, total = 0, k;
        for (i = 0; i < tints.shaped.length; i++) {
          var t = tints.shaped[i];
          t.harm = Math.max(0, sign * (lum(over(sheet, t.c, t.a)) - lum(sheet)));
          total += t.harm;
        }
        for (i = 0; i < tints.shaped.length; i++) if (tints.shaped[i].harm > 0) { tints.shaped[i].w = tints.shaped[i].harm / total; pal.tints.push(tints.shaped[i]); }
        for (k = 1; k <= 3; k++) {
          var base = sheet;
          for (i = 0; i < pal.tints.length; i++) base = over(base, pal.tints[i].c, pal.tints[i].a * k / 3);
          pal.curveInk[k - 1] = Math.min(1, solve(base, ink, capInk) / aInk);
          pal.curveGold[k - 1] = Math.min(1, solve(base, gold, capGold) / aGold);
        }
        pal.lowInk = pal.curveInk[2]; pal.lowGold = pal.curveGold[2];
      } else { aInk = dark ? 0.26 : 0.07; aGold = dark ? 0.25 : 0.2; }
      pal.dark = dark; pal.ink = ink; pal.gold = gold; pal.aInk = aInk; pal.aGold = aGold;
      pal.docW = root.scrollWidth || vw; pal.docH = root.scrollHeight || vh;
      if (!cur.set || reduced() || !running) {
        cur.ink = ink.slice(); cur.gold = gold.slice(); cur.aInk = pal.aInk; cur.aGold = pal.aGold; cur.set = true;
      }
      wake();
      if (!running) still();
    }

    /* ---- plates ---------------------------------------------------------- */
    function measureHero() {
      if (!heroEl) return null;
      var x = 0, y = 0, n = heroEl, ww = heroEl.offsetWidth, hh = heroEl.offsetHeight;
      if (!ww || !hh) return null;
      while (n) { x += n.offsetLeft || 0; y += n.offsetTop || 0; n = n.offsetParent; }
      return { cx: x + ww / 2, cy: y + hh / 2, w: ww, h: hh };
    }
    /* A fixed side rail covers that edge of the sheet: read its width once
       (start and resize only) so the seals come out from behind it. */
    function rail(x, leftSide) {
      if (!d.elementsFromPoint) return 0;
      var els = d.elementsFromPoint(x, vh * 0.5) || [];
      for (var i = 0; i < els.length && i < 6; i++) {
        var el = els[i];
        if (el === canvas || el === d.body || el === root) continue;
        var pos = getComputedStyle(el).position;
        if (pos !== 'fixed' && pos !== 'sticky') continue;
        var r = el.getBoundingClientRect();
        if (r.height < 0.6 * vh || r.width > 0.45 * vw) continue;
        if (leftSide && r.left <= 1) return Math.max(0, r.right);
        if (!leftSide && r.right >= vw - 1) return Math.max(0, vw - r.left);
      }
      return 0;
    }
    /* Right edge of the real text lines inside el (not of its box). */
    function textRight(el) {
      var m = 0;
      try {
        var tw = d.createTreeWalker(el, 4, null, false), r = d.createRange(), n, rects, i;
        while ((n = tw.nextNode())) {
          r.selectNodeContents(n); rects = r.getClientRects();
          for (i = 0; i < rects.length; i++) if (rects[i].width > 1 && rects[i].right > m) m = rects[i].right;
        }
      } catch (e) {}
      return m + (w.pageXOffset || 0);
    }
    function layout() {
      var small = vw < 700;
      L.left = rail(6, true); L.right = rail(vw - 6, false);
      var sheet = Math.max(200, vw - L.left - L.right);
      L.small = small;
      L.R = small ? Math.min(0.26 * dh, 0.44 * vw) : clamp(0.30 * dh, 190, 340);
      L.S = Math.max(0.96 * dh, 2 * L.R + 160);
      L.gutter = Math.max(small ? 12 : 24, (sheet - 1320) / 2);   /* the site's column is about 1320 wide */
      /* Seals belong to the margin. Where the margin is narrow their centre
         moves further off the edge, and the ink falls away quickly once it
         reaches the reading column. */
      L.off = small ? 0.5 : clamp(0.46 - (L.gutter - 24) * 0.0022, 0.2, 0.46);
      L.fade = small ? 64 : 130;
      L.side = 1;                                  /* text and side rails sit left: the first seal comes in from the right */
      var box = measureHero();
      plates = {};
      if (box) {
        var ax = 0.5 * box.w * (small ? 1.30 : 1.56), by = 0.5 * box.h * (small ? 1.22 : 1.46);
        if (!small && heroText) {                  /* keep the lace clear of the headline column */
          var tr = textRight(heroText);
          if (tr > 0 && tr < box.cx - 0.5 * box.w) ax = clamp(box.cx - tr - 22, 0.5 * box.w * 1.28, ax);
        }
        L.hero = { idx: 0, hero: true, cx: box.cx, y: box.cy, ax: ax, by: by, par: small ? 0.9 : 0.78, edge: 0, delay: 0 };
        L.hero.plate = buildPlate(0, true, ax, by);
        L.y0 = Math.max(dh + L.R * 1.1 + 40, box.cy + by + L.R * 1.1 + 40);
        L.i0 = 1;                                  /* hero sits right: the next plate starts on the left */
      } else {
        L.hero = null; L.y0 = 0.40 * dh; L.i0 = 0;
      }
    }
    function medallion(i) {
      if (plates[i]) return plates[i];
      var r = rng((seed ^ imul(i + 101, 0x85EBCA6B)) >>> 0);
      var R = L.R * (0.88 + 0.24 * r());
      var left = ((i + L.side) & 1) === 0;
      var m = {
        idx: i, hero: false, ax: R, by: R, par: 0.5, edge: 1, delay: 0.25 * (i - L.i0 + 1),
        cx: left ? L.left - L.off * R : vw - L.right + L.off * R,
        y: L.y0 + (i - L.i0) * L.S + (r() - 0.5) * 0.1 * dh
      };
      m.plate = buildPlate(i, false, R, R);
      plates[i] = m;
      return m;
    }
    /* One plate: four bands, each either an envelope flower or a braid,
       sized in CSS pixels so the line density is the same on every screen. */
    function buildPlate(idx, isHero, ax, by) {
      var Rm = Math.sqrt(ax * by);
      var rnd = rng((seed ^ imul(idx + 7, 0x9E3779B1)) >>> 0);
      var px = 1 / Rm;
      var pad = Math.max(3.5, 3.5 / kpx) * px;
      var gap = 2 * pad + 4 * px, gapT = gap + (Rm > 300 ? 12 : 9) * px, del = pad + 0.25 * px;
      var out = 1 - (pad + 2.5 * px);
      var syms = SYMS[kind] || SYMS.system;
      var sym = syms[Math.floor(rnd() * syms.length) % syms.length];
      var dir = (idx & 1) ? -1 : 1;
      var c0 = isHero ? 0.05 : 0.05 + 0.03 * rnd();
      var share = isHero ? [0.26, 0.52, 0.14, 0.08] : [0.26 + 0.06 * rnd(), 0, 0.19 + 0.05 * rnd(), 0.07 + 0.03 * rnd()];
      if (!isHero) share[1] = 1 - share[0] - share[2] - share[3];
      var avail = out - c0 - 2 * gap - gapT;
      var c1 = c0 + share[0] * avail, f0 = c1 + gap, f1 = f0 + share[1] * avail;
      var l0 = f1 + gapT, l1 = l0 + share[2] * avail, g0 = l1 + gap, g1 = out;
      var coreBraid = !isHero && rnd() < 0.35;
      var fieldBraid = !isHero && !coreBraid && rnd() < (kind === 'flow' ? 0.6 : 0.4);

      function fit(n, rr) {                       /* keep lobes at least ~30 px long */
        var maxN = Math.floor(TAU * rr * Rm / 30);
        while (n > sym && n > maxN) n -= sym;
        return n;
      }
      function envZone(rin, rout, role, dr) {
        var dd = rout - rin, wpx = dd * Rm, n1, n2, e1, e2, sp, wt = 1;
        if (role === 0) { n1 = sym; n2 = fit(sym * (rnd() < 0.5 ? 1 : 2), rout); e1 = 0; e2 = 0.46 + 0.16 * rnd(); sp = 4.8; }
        else if (role === 1) {
          n1 = fit(sym * (rnd() < 0.5 ? 2 : 3), rin); n2 = fit(sym * (rnd() < 0.55 ? 3 : 4), rout);
          e1 = 0.20 + 0.14 * rnd(); e2 = 0.20 + 0.14 * rnd(); sp = 4.8;
        } else {
          n1 = sym; n2 = Math.max(sym, Math.round(TAU * rout * Rm / (2.7 * wpx) / sym) * sym); e1 = 0; e2 = 0.62; sp = 6.2; wt = 0.9;
        }
        var q1 = (rin + dd * 0.3) * Rm, q2 = (rout - dd * 0.3) * Rm;
        return {
          rin: rin, rout: rout, N: Math.max(2, Math.round(wpx / sp)), wt: wt, p1: n1, p2: n2, e1: e1, e2: e2,
          A0: PI / 2, B0: PI / 2, wA: 0.10 + 0.05 * rnd(), wB: 0.075 + 0.04 * rnd(), fA: rnd() * TAU, fB: rnd() * TAU,
          rA: n1 * 1.4 * dr / q1, rB: -n2 * 1.1 * dr / q2, cA: n1 * 0.09 * dr / q1, cB: -n2 * 0.07 * dr / q2
        };
      }
      function braidZone(rin, rout, role, dr) {
        var dd = rout - rin, wpx = dd * Rm, rm = (rin + rout) / 2 * Rm, circ = TAU * rm, k, sc, sa, mw = 0;
        if (role === 0) { k = sym; sc = sym; sa = 0; }
        else {
          k = Math.max(3, Math.round(circ / (wpx * (2.1 + 0.9 * rnd()))));
          var ks = Math.round(k / sym) * sym;
          if (ks >= 3 && Math.abs(ks - k) / k < 0.2) k = ks;
          sc = Math.max(sym, Math.round(circ / (wpx * (2.2 + 0.8 * rnd())) / sym) * sym);
          sa = role === 2 ? 0.22 + 0.14 * rnd() : 0.12 + 0.12 * rnd(); mw = role === 2 ? -1 : 0;
        }
        return {
          rin: rin, rout: rout, N: -Math.max(3, Math.min(24, Math.round(circ / k / (role === 0 ? 7.4 : 5.0)))), wt: role === 0 ? 0.85 : 1,
          p1: k, p2: sc, e1: sa, e2: mw, A0: rnd() * TAU, B0: 0,
          rA: k * 1.6 * dr / rm, rB: -sc * 1.0 * dr / rm, cA: k * 0.03 * dr / rm, cB: -sc * 0.08 * dr / rm
        };
      }
      var zones = [
        coreBraid ? braidZone(c0 + 0.03, c1, 0, dir) : envZone(c0, c1, 0, dir),
        fieldBraid ? braidZone(f0, f1, 1, -dir) : envZone(f0, f1, 1, -dir),
        braidZone(l0, l1, 2, dir),
        envZone(g0, g1, 2, -dir)
      ];
      /* gold rings: a double ring in each gap, three around the minute track, a pip at the centre */
      var rings = [f1 + del + 3.5 * px, c1 + del, f0 - del, f1 + del, l0 - del, l1 + del, g0 - del, zones[0].rin * 0.55];
      var tIn = f1 + del + 5.5 * px, tOut = l0 - del - 1.5 * px;
      var circT = TAU * tOut * Rm, T = Math.max(20, Math.round(circT / 7 / 20) * 20);
      return { zones: zones, rings: rings, pad: pad, tIn: tIn, tOut: tOut, T: T, sym: sym, Rm: Rm };
    }

    /* ---- geometry shared by both renderers -------------------------------- */
    function visible(scrollPar) {
      var list = [], m, sy, margin = 40;
      if (L.hero) {
        m = L.hero; sy = m.y - scrollPar * m.par;
        if (sy + m.by > -margin && sy - m.by < vh + margin) list.push(m);
      }
      var top = scrollPar * 0.5, Rmax = L.R * 1.12 + margin;
      var a = Math.max(L.i0, Math.ceil((top - Rmax - 0.05 * dh - L.y0) / L.S + L.i0));
      var b = Math.floor((top + vh + Rmax + 0.05 * dh - L.y0) / L.S + L.i0);
      for (var i = a; i <= b && list.length < 3; i++) {
        m = medallion(i); sy = m.y - scrollPar * m.par;
        if (sy + m.by > -margin && sy - m.by < vh + margin) list.push(m);
      }
      return list;
    }

    /* ---- WebGL frame ------------------------------------------------------- */
    function frame(now) {
      if (!gl || lost) return;
      var red = reduced();
      var dt = lastNow ? clamp((now - lastNow) / 1000, 0, 0.25) : 0;
      lastNow = now;
      if (!red) clock += dt;
      var tt = red ? 0 : clock0 + clock, i, j;

      /* the loupe is for a pointer that is exploring: it eases back when the
         pointer rests, and goes away when it is parked (over text, usually) */
      var idle = now - ptr.t;
      var wantLens = (!red && finePointer() && ptr.seen && ptr.inside) ? (idle < 1400 ? 1 : (idle < 4200 ? 0.7 : 0)) : 0;
      if (red) { sPar = 0; sCrank = 0; lens.k = 0; }
      else {
        if (!primed) { primed = true; sPar = sCrank = scrollTarget; lens.x = ptr.x; lens.y = ptr.y; }
        sPar += (scrollTarget - sPar) * (1 - Math.exp(-dt / 0.085));
        sCrank += (scrollTarget - sCrank) * (1 - Math.exp(-dt / 0.38));
        if (Math.abs(scrollTarget - sPar) < 0.05) sPar = scrollTarget;
        if (Math.abs(scrollTarget - sCrank) < 0.05) sCrank = scrollTarget;
        if (lens.k < 0.01 && wantLens) { lens.x = ptr.x; lens.y = ptr.y; }
        var fl = 1 - Math.exp(-dt / 0.11);
        lens.x += (ptr.x - lens.x) * fl; lens.y += (ptr.y - lens.y) * fl;
        lens.k += (wantLens - lens.k) * (1 - Math.exp(-dt / (wantLens < lens.k ? 0.6 : 0.28)));
        if (Math.abs(wantLens - lens.k) < 0.002) lens.k = wantLens;
      }
      /* colours ease when the theme flips */
      var fc = red ? 1 : 1 - Math.exp(-dt / 0.16);
      for (i = 0; i < 3; i++) { cur.ink[i] += (pal.ink[i] - cur.ink[i]) * fc; cur.gold[i] += (pal.gold[i] - cur.gold[i]) * fc; }
      cur.aInk += (pal.aInk - cur.aInk) * fc; cur.aGold += (pal.aGold - cur.aGold) * fc;

      var list = visible(sPar), first = null;
      for (i = 0; i < 3; i++) {
        var m = list[i], o = i * 4;
        if (!m) {
          fM0[o] = -1e6; fM0[o + 1] = -1e6; fM0[o + 2] = 1e-3; fM0[o + 3] = 1e-3;
          fM1[o] = fM1[o + 1] = fM1[o + 2] = fM1[o + 3] = 0;
          fM2[o] = fM2[o + 1] = fM2[o + 2] = fM2[o + 3] = 0;
          for (j = 0; j < 4; j++) { fRa[o + j] = -9; fRb[o + j] = -9; }
          for (j = 0; j < 16; j++) { fZa[i * 16 + j] = 0; fZb[i * 16 + j] = 0; fZc[i * 16 + j] = 0; }
          continue;
        }
        var P = m.plate, sy = m.y - sPar * m.par;
        if (!first) first = m;
        fM0[o] = m.cx * kpx; fM0[o + 1] = sy * kpx; fM0[o + 2] = 1 / (m.ax * kpx); fM0[o + 3] = 1 / (m.by * kpx);
        var strength = 1;
        if (m.hero) strength = 1 - smooth(0.42 * dh, 1.2 * dh, sPar);
        else if (L.small) strength = 0.8;
        fM1[o] = strength; fM1[o + 1] = m.edge;
        /* the cut: once per visit, eased so the outer bands slow down as the tool lifts */
        var cut = (red || warm) ? 1 : clamp((clock - m.delay) / (m.hero ? 2.8 : 2.2), 0, 1);
        fM1[o + 2] = 1 - (1 - cut) * (1 - cut);
        fM1[o + 3] = 0;
        fM2[o] = P.pad; fM2[o + 1] = P.tIn; fM2[o + 2] = P.tOut; fM2[o + 3] = P.T;
        for (j = 0; j < 4; j++) {
          var z = P.zones[j], zo = (i * 4 + j) * 4;
          var breath = 1 + 0.07 * Math.sin(tt * 0.23 + j * 1.7 + m.idx);
          fZa[zo] = z.rin; fZa[zo + 1] = z.rout; fZa[zo + 2] = z.N; fZa[zo + 3] = z.wt;
          fZb[zo] = z.p1; fZb[zo + 1] = z.p2; fZb[zo + 2] = z.e1 * breath; fZb[zo + 3] = z.N > 0 ? z.e2 * (2 - breath) : z.e2;
          if (z.N > 0) {                           /* envelope: the two mirrored families breathe against each other, the band turns */
            fZc[zo] = z.A0 + 0.8 * Math.sin(tt * z.wA + z.fA);
            fZc[zo + 1] = z.B0 + 0.8 * Math.sin(tt * z.wB + z.fB);
            fZc[zo + 2] = wrap(z.rA * tt + z.cA * sCrank);
            fZc[zo + 3] = wrap(z.rB * tt + z.cB * sCrank);
          } else {                                 /* braid: strands travel one way, scallops the other */
            fZc[zo] = wrap(z.A0 + z.rA * tt + z.cA * sCrank);
            fZc[zo + 1] = wrap(z.B0 + z.rB * tt + z.cB * sCrank);
            fZc[zo + 2] = 0; fZc[zo + 3] = 0;
          }
        }
        for (j = 0; j < 4; j++) { fRa[o + j] = P.rings[j]; fRb[o + j] = P.rings[j + 4]; }
      }

      /* Gold light. The lamp turns slowly, and with the scroll and the
         pointer, so the two bright sectors of each medallion sweep round
         like light on an engraved dial. A soft band also crosses the sheet. */
      var la = red ? 0.62 : 0.62 + tt * (TAU / 84) + sCrank * 0.0011 + (lens.x / vw - 0.5) * 0.8 * lens.k;
      var nx = 0.951, ny = 0.309, span = vw * nx + vh * ny;
      var anchor = L.hero || medallion(L.i0);
      var base = anchor.cx * nx + anchor.y * ny - 1.75 * anchor.ax;
      var off;
      if (red) off = anchor.cx * nx + anchor.y * ny - 0.8 * anchor.ax;
      else {
        var travel = base + (span * 1.4 / 20) * (clock - 2) + sCrank * 0.3;
        var lo = -0.2 * span, len = 1.4 * span;
        off = lo + ((((travel - lo) % len) + len) % len);
      }
      var sigma = L.small ? 110 : 190;

      var sp = 7, tintLevel = (pal.dark ? 0.28 : 0.36) * (L.small ? 0.6 : 1);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(loc.uRes, canvas.width, canvas.height);
      gl.uniform4f(loc.uLens, lens.x * kpx, lens.y * kpx, 170 * kpx, 0.38 * lens.k);
      gl.uniform4f(loc.uSheen, Math.cos(la), Math.sin(la), off * kpx, 1 / (sigma * kpx));
      gl.uniform4f(loc.uTint, 1 / (sp * kpx), 0.55 * sp * kpx, TAU / (5.2 * sp * kpx), ((sPar * 0.5) % sp) * kpx);
      gl.uniform4f(loc.uTintB, wrap(tt * 0.05), pal.dark ? 0.9 : 0.5, 0.5 * lens.k, tintLevel);
      gl.uniform4f(loc.uCol, Math.max(0.5, 0.5 * kpx * (kpx >= 1.5 ? 0.9 : 1) * (pal.dark ? 1 : 1.16)), cur.aInk, cur.aGold, 0.22 * lens.k);
      gl.uniform4f(loc.uEdge, L.gutter * kpx, (L.gutter + L.fade) * kpx, 0.26, pal.dark ? 0.84 : 1);
      gl.uniform3f(loc.uInk, cur.ink[0] / 255, cur.ink[1] / 255, cur.ink[2] / 255);
      gl.uniform3f(loc.uGold, cur.gold[0] / 255, cur.gold[1] / 255, cur.gold[2] / 255);
      gl.uniform4fv(loc.uM0, fM0); gl.uniform4fv(loc.uM1, fM1); gl.uniform4fv(loc.uM2, fM2);
      gl.uniform4fv(loc.uZa, fZa); gl.uniform4fv(loc.uZb, fZb); gl.uniform4fv(loc.uZc, fZc);
      gl.uniform4fv(loc.uRa, fRa); gl.uniform4fv(loc.uRb, fRb);
      gl.uniform4f(loc.uSheet, L.left * kpx, (vw - L.right) * kpx, pal.dark ? 0.4 : 0.22, 0);
      for (i = 0; i < 2; i++) {
        var tn = pal.tints[i], go = i * 4;
        var curve = i ? pal.curveGold : pal.curveInk;
        fG1[go] = tn ? tn.w : 0; fG1[go + 1] = curve[0]; fG1[go + 2] = curve[1]; fG1[go + 3] = curve[2];
        if (!tn) { fG0[go] = fG0[go + 1] = 1e7; fG0[go + 2] = fG0[go + 3] = 1; continue; }
        var bw = tn.fixed ? vw : (pal.docW || vw), bh = tn.fixed ? vh : (pal.docH || vh);
        fG0[go] = (tn.xp ? tn.x / 100 * bw : tn.x) * kpx;
        fG0[go + 1] = ((tn.yp ? tn.y / 100 * bh : tn.y) - ((tn.fixed || red) ? 0 : scrollTarget)) * kpx;
        /* The still scrolls with the page, so a tint fixed to the viewport
           slides over it: assume that tint reaches the full height. */
        fG0[go + 2] = 1 / (tn.rx * tn.end * kpx); fG0[go + 3] = (red && tn.fixed) ? 0 : 1 / (tn.ry * tn.end * kpx);
      }
      gl.uniform4fv(loc.uG0, fG0); gl.uniform4fv(loc.uG1, fG1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      drawFlightField(red);
      reveal();
    }

    /* ---- Canvas 2D still (no WebGL): the same plates, drawn once ------------- */
    function paint2d() {
      if (!ctx2d) return;
      var c = ctx2d, list = visible(0), i, j, f, n, t;
      c.setTransform(kpx, 0, 0, kpx, 0, 0);
      c.clearRect(0, 0, vw, vh);
      c.lineWidth = 1;
      function trace(m, fn, steps) {
        for (t = 0; t <= steps; t++) {
          var th = t / steps * TAU, rho = fn(th);
          var x = m.cx + m.ax * rho * Math.sin(th), y = m.y - m.by * rho * Math.cos(th);
          if (t) c.lineTo(x, y); else c.moveTo(x, y);
        }
      }
      for (i = 0; i < list.length; i++) {
        var m = list[i], P = m.plate, fade = m.edge ? 0.7 : 1;
        /* one path per colour: crossings never stack alpha past the ceiling */
        c.strokeStyle = 'rgba(' + pal.ink[0] + ',' + pal.ink[1] + ',' + pal.ink[2] + ',' + (pal.aInk * pal.lowInk * 0.85 * fade).toFixed(3) + ')';
        c.beginPath();
        for (j = 0; j < 4; j++) {
          var z = P.zones[j], dd = z.rout - z.rin, N = Math.abs(z.N);
          if (z.N > 0) {
            for (f = -1; f <= 1; f += 2) for (n = 0; n <= N; n++) (function (z, dd, f, n, N) {
              trace(m, function (th) {
                var r1 = z.rin + dd * z.e1 * (0.5 + 0.5 * Math.cos(z.p1 * th + f * (z.A0 + 0.8 * Math.sin(z.fA))));
                var r2 = z.rout - dd * z.e2 * (0.5 + 0.5 * Math.cos(z.p2 * th + f * (z.B0 + 0.8 * Math.sin(z.fB))));
                return r1 + (r2 - r1) * n / N;
              }, 540);
            })(z, dd, f, n, N);
          } else {
            for (n = 0; n < N; n++) (function (z, dd, n, N) {
              trace(m, function (th) {
                var sg = z.e1 * (0.5 + 0.5 * Math.cos(z.p2 * th + z.B0));
                return z.rin + 0.5 * dd * (1 + sg * z.e2) + 0.5 * dd * (1 - sg) * Math.sin(z.p1 * th - z.A0 + TAU * n / N);
              }, 900);
            })(z, dd, n, N);
          }
        }
        c.stroke();
        c.strokeStyle = 'rgba(' + pal.gold[0] + ',' + pal.gold[1] + ',' + pal.gold[2] + ',' + (pal.aGold * pal.lowGold * 0.9 * fade).toFixed(3) + ')';
        c.beginPath();
        for (j = 0; j < P.rings.length; j++) (function (r) { trace(m, function () { return r; }, 240); })(P.rings[j]);
        c.stroke();
      }
      drawFlightField(true);
      reveal();
    }

    function reveal() {
      if (!shown) {
        shown = true;
        canvas.style.opacity = '1';
        if (flightCanvas) flightCanvas.style.opacity = '1';
      }
    }

    /* ---- sizing ------------------------------------------------------------- */
    /* The tallest viewport this width can have (100lvh). Mobile browsers
       resize the viewport as the URL bar slides; lengths that place the
       plates follow this stable height, so nothing jumps when it does. */
    function tallest() {
      try {
        var p = d.createElement('div');
        p.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none';
        d.body.appendChild(p);
        var h = p.offsetHeight;
        d.body.removeChild(p);
        return h || 0;
      } catch (e) { return 0; }
    }
    function size() {
      var r = canvas.getBoundingClientRect();
      vw = r.width || w.innerWidth || 1; vh = r.height || w.innerHeight || 1;
      if (vw !== dhW) { dhW = vw; dh = Math.max(vh, tallest()); } else if (vh > dh) dh = vh;
      var s = Math.min(w.devicePixelRatio || 1, 2) * (gl ? q : 1);
      var budget = coarse ? 2.4e6 : 6.0e6, area = vw * vh * s * s;
      if (area > budget) s *= Math.sqrt(budget / area);
      kpx = s;
      var cw = Math.max(1, Math.round(vw * s)), ch = Math.max(1, Math.round(vh * s));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;
      if (flightCanvas && flightCtx) {
        flightPx = Math.min(w.devicePixelRatio || 1, 1.5);
        var fw = Math.max(1, Math.round(vw * flightPx)), fh = Math.max(1, Math.round(vh * flightPx));
        if (flightCanvas.width !== fw) flightCanvas.width = fw;
        if (flightCanvas.height !== fh) flightCanvas.height = fh;
        flightCtx.setTransform(flightPx, 0, 0, flightPx, 0, 0);
      }
      layout();
    }
    function still() {
      if (api.removed || lost) return;
      if (gl) frame(performance.now()); else paint2d();
    }
    function onResize() {
      if (resizeRaf) return;
      resizeRaf = w.requestAnimationFrame(function () { resizeRaf = 0; if (api.removed) return; size(); pal.docW = root.scrollWidth || vw; pal.docH = root.scrollHeight || vh; lastNow = 0; still(); wake(); });
    }

    /* ---- frame-rate governor ----------------------------------------------------- */
    /* Holds the frame rate by lowering the internal resolution, never by
       stuttering. Drawn frames are judged in 1.5 s windows against the step
       they were meant to take. When more than two in five arrive late the
       plate drops a resolution step as a trial. A fill-bound GPU then gets
       faster and the step is kept. A busy main thread or a slow display does not, so the
       resolution is restored, and after two such trials it is left alone.
       Runs on phones as well as desktops. */
    function govern(dt, step) {
      if (software || !gov.on || !gl || clock < 3) return;
      if (gov.rest > 0) { gov.rest -= dt; return; }
      gov.span += dt; gov.seen++;
      if (dt > step * 1.45 + 4) gov.late++;
      if (gov.span < 1500) return;
      var share = gov.late / gov.seen, mean = gov.span / gov.seen;
      if (gov.trial) {
        if (mean > gov.trial.mean * 0.8) {        /* no real gain: this is not a fill-rate problem */
          q = gov.trial.q; size();
          if (++gov.fails > 1) gov.on = false; else gov.rest = 20000;
        }
        gov.trial = null; gov.calm = 0;
      } else if (share > 0.4 && q > 0.56) {
        gov.trial = { mean: mean, q: q };
        q = Math.max(0.55, q * 0.8); gov.calm = 0; size();
      } else if (q < 1 && gov.lifts < 1 && share < 0.05) {
        if (++gov.calm >= 5) { q = Math.min(1, q / 0.8); gov.calm = 0; gov.lifts++; size(); }
      } else gov.calm = 0;
      gov.span = 0; gov.seen = 0; gov.late = 0;
    }

    /* ---- loop ------------------------------------------------------------------ */
    function tick(now) {
      raf = 0;
      if (!running) return;
      raf = w.requestAnimationFrame(tick);
      /* the display's own interval, measured once, so a 40 or 50 Hz screen is not mistaken for a slow one */
      if (rafPrev && dispWin) {
        dispWin.push(now - rafPrev);
        if (dispWin.length >= 40) { dispWin.sort(function (a, b) { return a - b; }); disp = clamp(dispWin[20], 4, 50); dispWin = null; }
      }
      rafPrev = now;
      /* Desktop draws at up to 60 fps (every other frame on a 120 Hz screen);
         phones, and a desktop left untouched for a while, settle at 30. */
      var slow = coarse || L.small || restAfter < now;
      var need = software ? 150 : (slow ? 31 : 12.5);
      var gapMs = now - lastDraw;
      if (gapMs < need - 2.5) return;
      if (lastDraw) {
        fps += (1000 / Math.max(1, gapMs) - fps) * 0.1;
        govern(gapMs, Math.ceil((need - 2.5) / disp) * disp);
      }
      lastDraw = now;
      frame(now);
    }
    function stop() { running = false; if (raf) w.cancelAnimationFrame(raf); raf = 0; }
    function go() {
      if (api.removed || lost || !gl || d.hidden || reduced()) return;
      if (running) return;
      running = true; lastNow = 0; rafPrev = 0; lastDraw = 0;
      gov.span = 0; gov.seen = 0; gov.late = 0;
      raf = w.requestAnimationFrame(tick);
    }
    function wake() { restAfter = performance.now() + 15000; }

    function onScroll() { scrollTarget = w.pageYOffset || root.scrollTop || 0; wake(); }
    function onVisibility() {
      if (api.removed) return;
      if (d.hidden) stop();
      else if (reduced() || !gl) still();
      else go();
    }
    function onMotionChange() {
      if (api.removed) return;
      place(); size();
      if (reduced() || !gl) { stop(); still(); }
      else { primed = false; go(); }
    }
    function onTheme() {
      if (api.removed) return;
      palette();
      w.clearTimeout(paletteTimer);
      paletteTimer = w.setTimeout(function () { if (!api.removed) palette(); }, 600);
    }
    function onLost(e) { e.preventDefault(); lost = true; stop(); }
    function onRestored() {
      buildProgram(renderer === 'webgl2', function (built) {
        if (!built || api.removed) return;
        lost = false;
        size();
        if (reduced() || d.hidden) still(); else go();
      });
    }
    /* Back and forward cache: the page comes back as it was left. */
    function onPageShow(e) { if (e.persisted && !api.removed) { onScroll(); onResize(); onVisibility(); } }
    function onPageHide() { try { sessionStorage.setItem('fx-clock', String(Math.round((clock0 + clock) % 36000))); } catch (e) {} }

    function stats() {
      var red = reduced(), list = visible(red ? 0 : sPar), ms = [];
      for (var i = 0; i < list.length; i++) ms.push({ i: list[i].idx, x: Math.round(list[i].cx), y: Math.round(list[i].y - (red ? 0 : sPar) * list[i].par), ax: Math.round(list[i].ax), by: Math.round(list[i].by), sym: list[i].plate.sym });
      return {
        renderer: renderer, w: canvas.width, h: canvas.height, dpr: +kpx.toFixed(3), paused: !running,
        profile: kind, fps: Math.round(fps), plate: seed.toString(16), software: software, quality: +q.toFixed(2), governed: gov.on, hz: Math.round(1000 / disp),
        reduced: red, warm: warm, ink: +pal.aInk.toFixed(3), gold: +pal.aGold.toFixed(3), inkUnderTint: +(pal.aInk * pal.lowInk).toFixed(3), goldUnderTint: +(pal.aGold * pal.lowGold).toFixed(3), tints: pal.tints.length, dark: pal.dark,
        lens: +lens.k.toFixed(2), designH: Math.round(dh), medallions: ms, z: canvas.style.zIndex, error: glError
      };
    }
    function destroy() {
      stop();
      w.clearTimeout(paletteTimer); w.clearTimeout(heroTimer);
      if (resizeRaf) w.cancelAnimationFrame(resizeRaf);
      w.removeEventListener('scroll', onScroll);
      w.removeEventListener('resize', onResize);
      w.removeEventListener('pageshow', onPageShow);
      w.removeEventListener('pagehide', onPageHide);
      d.removeEventListener('visibilitychange', onVisibility);
      d.removeEventListener('ck:themechange', onTheme);
      unlisten(mqReduce, onMotionChange);
      unlisten(mqFine, wake);
      if (mo) mo.disconnect();
      if (ro) ro.disconnect();
      ptr.wake = null;
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', onLost, false);
        canvas.removeEventListener('webglcontextrestored', onRestored, false);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
      if (flightCanvas && flightCanvas.parentNode) flightCanvas.parentNode.removeChild(flightCanvas);
      flightCanvas = null; flightCtx = null;
      if (gl) release(gl);
      if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    }

    /* ---- boot: runs once a renderer is ready ---------------------------------------- */
    function boot() {
      if (api.removed) { if (gl) release(gl); return; }
      styleEl = d.createElement('style');
      styleEl.textContent = '@media print{.fx-flow,.fx-flight{display:none!important}}' +
        '@media (forced-colors:active),(prefers-contrast:more){.fx-flow,.fx-flight{display:none!important}}' +
        '@media (prefers-reduced-motion:reduce){.fx-flow,.fx-flight{transition:none!important}}';
      d.head.appendChild(styleEl);
      d.body.insertBefore(canvas, d.body.firstChild);
      flightCanvas = makeFlightCanvas();
      if (flightCanvas) d.body.insertBefore(flightCanvas, canvas.nextSibling);
      ptr.wake = wake;

      w.addEventListener('scroll', onScroll, { passive: true });
      w.addEventListener('resize', onResize, { passive: true });
      w.addEventListener('pageshow', onPageShow);
      w.addEventListener('pagehide', onPageHide);
      d.addEventListener('visibilitychange', onVisibility);
      d.addEventListener('ck:themechange', onTheme);
      listen(mqReduce, onMotionChange);
      listen(mqFine, wake);
      if (w.MutationObserver) { mo = new MutationObserver(onTheme); mo.observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] }); }
      if (gl) {
        canvas.addEventListener('webglcontextlost', onLost, false);
        canvas.addEventListener('webglcontextrestored', onRestored, false);
      }

      place();
      size();
      palette();
      if (gl && !reduced() && !d.hidden) go(); else still();
      /* the hero card can still settle (fonts, images): follow its size, and measure its place once more */
      if (heroEl) {
        if (w.ResizeObserver) { ro = new ResizeObserver(onResize); ro.observe(heroEl); }
        heroTimer = w.setTimeout(function () { if (api.removed) return; layout(); if (!running) still(); }, 1500);
      }
      api.destroy = destroy;
      api.stats = stats;
      try { sessionStorage.setItem('fx-seen', '1'); } catch (e) {}
    }

    openGL('webgl2', function (ok) {
      if (ok) { boot(); return; }
      openGL('webgl', function (ok1) {
        if (ok1) { boot(); return; }
        canvas = makeCanvas();
        try { ctx2d = canvas.getContext('2d', { alpha: true }); } catch (e) { ctx2d = null; }
        if (!ctx2d) {                             /* no canvas at all: the page stands on its own */
          api.stats = function () { return { renderer: 'none', w: 0, h: 0, dpr: 0, paused: true, profile: kind, fps: 0, error: glError }; };
          return;
        }
        renderer = '2d';
        boot();
      });
    });
  }

  /* Never competes with first paint: the first page of a visit waits for
     load and then an idle moment; later pages start right after load. */
  function later() {
    if (warm) w.setTimeout(start, 0);
    else (w.requestIdleCallback || function (fn) { return w.setTimeout(fn, 300); })(start, { timeout: 2500 });
  }
  if (d.readyState === 'complete') later(); else w.addEventListener('load', later, { once: true });
})();
