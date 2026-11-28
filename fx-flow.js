/* ========================================================================
   Ambient engineering diagrams · fx-flow.js
   A quiet, page-aware canvas of circuits, data paths, mechanical geometry
   and neural connections. The page's own blue and gold tokens supply the
   palette. Decorative only: no input capture, no content dependencies.

   Reduced motion draws one still frame. The loop pauses in hidden tabs and
   the existing localStorage fx="off" preference and FxFlow API are retained.
   ======================================================================== */
(function () {
  'use strict';
  var w = window, d = document, root = d.documentElement;
  if (w.FxFlow || root.hasAttribute('data-fx-off')) return;
  try { if (localStorage.getItem('fx') === 'off') return; } catch (e) {}

  var motion = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(motion && motion.matches); }

  function profile() {
    var path = (w.location.pathname || '').toLowerCase();
    var key = (d.body.getAttribute('data-page') || '').toLowerCase();
    var value = path + ' ' + key;
    if (/muvmi|project5|robot|mechanic/.test(value)) return 'mechanism';
    if (/senior-project|model|metric|quiz|knowledge|glossary|se16n|tables|information/.test(value)) return 'network';
    if (/simulator|engine|project[1-4]|tax|finance|account|document|specification|ricefw|architecture|organization|capability|integration|process|traceability|stream|delivery|sit|wricef/.test(value)) return 'flow';
    return 'system';
  }

  function start() {
    if (!d.body || d.querySelector('.fx-flow')) return;
    var canvas = d.createElement('canvas');
    canvas.className = 'fx-flow';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'presentation');
    var behind = d.getElementById('techCanvas');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + (behind ? -998 : -1) + ';opacity:0;transition:opacity 1.2s ease';
    var ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    var style = d.createElement('style');
    style.textContent = '@media print{.fx-flow{display:none!important}}@media(prefers-reduced-motion:reduce){.fx-flow{transition:none!important}}';
    d.head.appendChild(style);
    d.body.insertBefore(canvas, d.body.firstChild);

    var kind = profile(), width = 0, height = 0, ratio = 1, raf = 0;
    var last = 0, started = performance.now(), visible = false, paused = false;
    var colors = { blue: [87, 137, 189], gold: [212, 182, 113], dark: false };
    var paletteTimer = 0;

    function parseColor(value) {
      var v = String(value || '').trim(), m = v.match(/^#([a-f\d]{3}|[a-f\d]{6})$/i);
      if (m) {
        var x = m[1].length === 3 ? m[1].replace(/(.)/g, '$1$1') : m[1];
        return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
      }
      m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
      return m ? [+m[1], +m[2], +m[3]] : null;
    }
    function token(names) {
      var computed = getComputedStyle(root);
      for (var i = 0; i < names.length; i++) {
        var color = parseColor(computed.getPropertyValue(names[i]));
        if (color) return color;
      }
      return null;
    }
    function palette() {
      var bg = token(['--bg', '--paper', '--abyss']) || [245, 247, 250];
      colors.dark = (bg[0] * .2126 + bg[1] * .7152 + bg[2] * .0722) < 110;
      colors.blue = token(['--accent', '--petrol', '--gas']) || (colors.dark ? [134, 175, 211] : [33, 72, 112]);
      colors.gold = token(['--gold', '--brass', '--flare']) || (colors.dark ? [232, 205, 145] : [153, 113, 46]);
      if (paused || reduced()) draw(performance.now());
    }
    function ink(color, alpha) {
      return 'rgba(' + color[0] + ',' + color[1] + ',' + color[2] + ',' + alpha + ')';
    }
    function size() {
      width = w.innerWidth; height = w.innerHeight;
      ratio = Math.min(w.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }
    function line(x1, y1, x2, y2, color, alpha, lineWidth) {
      ctx.strokeStyle = ink(color, alpha); ctx.lineWidth = lineWidth || 1;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function circle(x, y, radius, color, alpha, fill) {
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = ink(color, alpha); ctx.fill(); }
      else { ctx.strokeStyle = ink(color, alpha); ctx.lineWidth = 1; ctx.stroke(); }
    }
    function roundedNode(x, y, size, color, alpha) {
      ctx.strokeStyle = ink(color, alpha); ctx.lineWidth = 1;
      ctx.strokeRect(x - size / 2, y - size / 2, size, size);
    }
    function pulse(a, b, time, offset, color, alpha) {
      var t = (time * .075 + offset) % 1;
      var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
      circle(x, y, 2, color, alpha, true);
    }
    function traces(time, side, variant, alpha) {
      var mirror = side === 'right' ? -1 : 1;
      var origin = side === 'right' ? width : 0;
      var scale = Math.min(width * .20, 245);
      var top = Math.max(78, height * .12), step = Math.min(76, height * .102);
      for (var row = 0; row < 6; row++) {
        var y = top + step * row, reach = scale * (.38 + ((row * 37 + variant * 19) % 53) / 100);
        var bend = origin + mirror * reach * .45, end = origin + mirror * reach;
        var rise = (row % 2 ? -1 : 1) * Math.min(30, step * .35);
        var a = [origin, y], b = [bend, y], c = [bend + mirror * 18, y + rise], z = [end, y + rise];
        line(a[0], a[1], b[0], b[1], colors.blue, alpha);
        line(b[0], b[1], c[0], c[1], colors.blue, alpha);
        line(c[0], c[1], z[0], z[1], colors.blue, alpha);
        circle(z[0], z[1], 3.2, row % 3 ? colors.blue : colors.gold, alpha * 1.3, false);
        if (!reduced() && row % 2 === 0) pulse(c, z, time, row * .17 + variant * .08, colors.gold, alpha * 2.1);
      }
    }
    function gear(cx, cy, radius, time, alpha) {
      var angle = reduced() ? 0 : time * .012;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle);
      circle(0, 0, radius, colors.gold, alpha, false);
      circle(0, 0, radius * .72, colors.blue, alpha * 1.15, false);
      circle(0, 0, radius * .16, colors.gold, alpha * 1.4, false);
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6, co = Math.cos(a), si = Math.sin(a);
        line(co * radius * 1.04, si * radius * 1.04, co * radius * 1.12, si * radius * 1.12, colors.gold, alpha, 2);
        if (i % 3 === 0) line(co * radius * .23, si * radius * .23, co * radius * .66, si * radius * .66, colors.blue, alpha);
      }
      ctx.restore();
    }
    function network(cx, cy, unit, time, alpha) {
      var points = [[-.95,-.70],[-1.08,0],[-.95,.70],[0,-.98],[0,-.34],[0,.34],[0,.98],[.95,-.70],[1.08,0],[.95,.70]];
      var edges = [[0,3],[0,4],[1,4],[1,5],[2,5],[2,6],[3,7],[4,7],[4,8],[5,8],[5,9],[6,9]];
      var p = points.map(function (q) { return [cx + q[0] * unit, cy + q[1] * unit]; });
      edges.forEach(function (edge, i) {
        var a = p[edge[0]], b = p[edge[1]];
        line(a[0], a[1], b[0], b[1], colors.blue, alpha);
        if (!reduced() && i % 4 === 0) pulse(a, b, time, i * .13, colors.gold, alpha * 2.2);
      });
      p.forEach(function (q, i) { circle(q[0], q[1], i % 3 ? 3 : 4, i % 3 ? colors.blue : colors.gold, alpha * 1.5, false); });
    }
    function matrix(cx, cy, unit, time, alpha) {
      for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 4; col++) {
          var x = cx + (col - 1.5) * unit, y = cy + (row - 2) * unit;
          var hi = (row * 7 + col * 3) % 5 === 0;
          roundedNode(x, y, hi ? 7 : 5, hi ? colors.gold : colors.blue, alpha * (hi ? 1.4 : .8));
        }
      }
      line(cx - 2 * unit, cy + 2.8 * unit, cx + 2 * unit, cy + 2.8 * unit, colors.blue, alpha);
      if (!reduced()) pulse([cx - 2 * unit, cy + 2.8 * unit], [cx + 2 * unit, cy + 2.8 * unit], time, .2, colors.gold, alpha * 2);
    }
    function draw(now) {
      if (!width || !height) return;
      var time = reduced() ? 0 : (now - started) / 1000;
      var alpha = (colors.dark ? .18 : .13) * (width < 700 ? .65 : 1);
      ctx.clearRect(0, 0, width, height);
      traces(time, 'left', kind === 'flow' ? 2 : 1, alpha);
      traces(time, 'right', kind === 'network' ? 3 : 0, alpha * .8);
      var unit = Math.min(width * .075, height * .14, 105);
      var x = width - Math.min(width * .12, 155), y = height * .76;
      if (kind === 'mechanism') gear(x, y, unit * .75, time, alpha * 1.1);
      else if (kind === 'network') network(x, y, unit * .72, time, alpha);
      else if (kind === 'flow') matrix(x, y, unit * .28, time, alpha);
      else {
        gear(x, y, unit * .68, time, alpha);
        network(Math.min(width * .13, 150), height * .72, unit * .55, time, alpha * .8);
      }
      if (!visible) { visible = true; canvas.style.opacity = '1'; }
    }
    function tick(now) {
      raf = 0;
      if (paused || d.hidden || reduced()) return;
      if (now - last >= 50) { draw(now); last = now; }
      raf = w.requestAnimationFrame(tick);
    }
    function pause() { paused = true; if (raf) w.cancelAnimationFrame(raf); raf = 0; }
    function resume() { if (d.hidden || reduced()) return; paused = false; if (!raf) raf = w.requestAnimationFrame(tick); }
    d.addEventListener('visibilitychange', function () { if (d.hidden) pause(); else if (reduced()) draw(performance.now()); else resume(); });
    function onMotionChange() { if (reduced()) { pause(); draw(performance.now()); } else resume(); }
    if (motion && motion.addEventListener) motion.addEventListener('change', onMotionChange);
    else if (motion && motion.addListener) motion.addListener(onMotionChange);
    w.addEventListener('resize', size, { passive: true });
    new MutationObserver(function () { palette(); w.clearTimeout(paletteTimer); paletteTimer = w.setTimeout(palette, 600); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });

    size(); palette();
    if (reduced() || d.hidden) pause(); else resume();
    w.FxFlow = {
      off: function () { try { localStorage.setItem('fx', 'off'); } catch (e) {} pause(); canvas.remove(); },
      on: function () { try { localStorage.removeItem('fx'); } catch (e) {} w.location.reload(); },
      stats: function () { return { w: canvas.width, h: canvas.height, paused: paused, alpha: (colors.dark ? .18 : .13) * (width < 700 ? .65 : 1), profile: kind, z: canvas.style.zIndex }; }
    };
  }
  function later() { (w.requestIdleCallback || function (fn) { return w.setTimeout(fn, 300); })(start, { timeout: 2500 }); }
  if (d.readyState === 'complete') later(); else w.addEventListener('load', later, { once: true });
})();
