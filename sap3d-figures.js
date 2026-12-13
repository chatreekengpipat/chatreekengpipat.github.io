/* ============================================================
   sap3d-figures.js — the working figures drawn with sap3d.js

   Each figure is a small machine that explains one idea:

     SAPFig.machine(host, opt)   the tax line as six stations on one
                                 bed: program drum, press, gear train,
                                 report gearbox, print rollers, filing dial
     SAPFig.document(host, opt)  one FI document pulled apart into its
                                 tables, with the three currency strata
     SAPFig.engine(host, opt)    one input shaft, many output gears: a
                                 reporting engine with selectable outputs
     SAPFig.graph(host, opt)     tables as drums, key joins as lines

   All of them: render only while visible and moving, read colours
   from the page tokens, settle with springs, and return null when
   WebGL is missing (the host then shows its .s3d-fallback content).
   ============================================================ */
(function () {
  'use strict';
  var S = window.SAP3D;
  if (!S) return;
  var g = S.geo, TAU = S.TAU, PI = Math.PI;

  function emitter() {
    var m = {};
    return {
      on: function (ev, fn) { (m[ev] = m[ev] || []).push(fn); return this; },
      emit: function (ev, a, b) { (m[ev] || []).forEach(function (fn) { fn(a, b); }); }
    };
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  /* camera distance that fits a half-width (world units) into the host */
  function fitDist(view, halfW, halfH) {
    var asp = (view._cssW || 800) / Math.max(1, view._cssH || 500);
    var t = Math.tan(view.cam.fov * (asp < 1 ? Math.min(1.9, 0.92/asp) : 1) / 2);
    return Math.max(halfW / (t * asp), (halfH || 0) / t) * 1.08;
  }
  // A discrete turn is available without dragging. Arrow keys rotate by
  // smaller increments, including on touch devices with external keyboards.
  function inspection(view, name, reset, elevation) {
    var bar = document.createElement('div');
    bar.className = 's3d-tools';
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Camera controls');
    function button(label, icon, action, text) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 's3d-tool';
      b.setAttribute('aria-label', label); b.title = label;
      b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="' + icon + '"/></svg>' + (text || '');
      b.addEventListener('click', action);
      bar.appendChild(b);
      return b;
    }
    button(name, 'M4 4v6h6 M4 10a8.3 8.3 0 1 1 1 7', function () { view.stopOrbit(); reset(); });
    var turn = button('Rotate 30 degrees or use the arrow keys to orbit', 'M9 3h6v6H9z M5 10C0 13 2 17 12 17s12-4 7-7 M9 14l3 3-3 3', function () {
      view.orbit(PI/6,0);
    }, 'Rotate');
    turn.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight ArrowUp ArrowDown');
    turn.addEventListener('keydown', function (e) {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      var yaw = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      var pitch = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!yaw && !pitch) return;
      e.preventDefault(); e.stopPropagation();
      view.orbit(yaw*PI/18,pitch*PI/24);
    });
    button('Switch between overhead and angled views', 'M12 2l10 5-10 5L2 7z M2 12l10 5 10-5 M2 17l10 5 10-5', function () {
      view.orbit(0,(view.goal.pitch > 0.95 ? elevation : 1.26)-view.goal.pitch);
    });
    view.host.appendChild(bar);
  }
  function hint(host, text) {
    var h = document.createElement('div');
    h.className = 's3d-hint'; h.textContent = text;
    host.appendChild(h);
    return h;
  }

  /* ============================================================
     1. THE TAX MACHINE
     ============================================================ */
  var STATIONS = [
    { k: 'Set up', s: 'configuration' },
    { k: 'Post', s: 'transactions' },
    { k: 'Adjust', s: 'enhancements' },
    { k: 'Report', s: 'one engine' },
    { k: 'Output', s: 'forms · files' },
    { k: 'File', s: 'deadline' }
  ];

  function machine(host, opt) {
    opt = opt || {};
    var st = opt.stations || STATIONS;
    var view = S.create(host, {
      camera: { target: [0, 1.25, 0], dist: 27, yaw: 0.38, pitch: 0.34, fov: 0.5, minDist: 7, maxDist: 46, maxPitch: 1.2 },
      grid: { size: 44, step: 1, y: 0 }, fog: [24, 64], autoRotate: 0
    });
    if (!view) return null;
    var ev = emitter();
    var X = [-9, -5.4, -1.8, 1.8, 5.4, 9], TOP = 0.3;
    var parts = X.map(function () { return []; }), grp = [], labels = [];

    // bed, feed rail, line shaft
    view.add(g.box(22.6, 0.3, 5.4), { pos: [0, 0.15, 0], color: 'steelDark' });
    view.add(g.box(21.8, 0.1, 0.46), { pos: [0, TOP + 0.05, 2.05], color: 'steel' });
    view.add(g.cyl(0.085, 21.6, 14), { pos: [0, TOP + 0.62, -2.05], rot: [0, 0, PI / 2], color: 'steel' });
    [-10.8, -7.2, -3.6, 0, 3.6, 7.2, 10.8].forEach(function (x) {
      view.add(g.box(0.26, 0.74, 0.42), { pos: [x, TOP + 0.37, -2.05], color: 'steelDark' });
    });
    var pinionGeo = g.gear({ teeth: 10, r: 0.27, w: 0.2, bore: 0.085 });
    var pinions = X.map(function (x) {
      return view.add(pinionGeo, { pos: [x, TOP + 0.62, -2.05], rot: [0, PI / 2, 0], color: 'brass' });
    });

    X.forEach(function (x, i) {
      grp[i] = view.group({ pos: [x, TOP, 0], pick: true, data: { i: i }, name: st[i].k });
    });
    function add(i, geo, o) { o.parent = grp[i]; var n = view.add(geo, o); parts[i].push(n); return n; }

    /* --- 0 · program drum: configuration as pegs a comb reads --- */
    add(0, g.box(0.14, 1.75, 1.2), { pos: [-1.02, 0.875, -0.2], color: 'steel' });
    add(0, g.box(0.14, 1.75, 1.2), { pos: [1.02, 0.875, -0.2], color: 'steel' });
    var drum = view.group({ parent: grp[0], pos: [0, 1.2, -0.2] });
    add(0, g.cyl(0.6, 1.8, 28), { rot: [0, 0, PI / 2], color: 'navy' }).parent = drum;
    add(0, g.cyl(0.07, 2.3, 12), { rot: [0, 0, PI / 2], color: 'steel' }).parent = drum;
    var pegGeo = g.box(0.1, 0.13, 0.1), seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var pr = 0; pr < 8; pr++) for (var pc = 0; pc < 10; pc++) {
      if (rnd() > 0.42) continue;
      var a = pc / 10 * TAU, px = -0.74 + pr * 0.21;
      var peg = add(0, pegGeo, { pos: [px, Math.cos(a) * 0.63, Math.sin(a) * 0.63], rot: [a, 0, 0], color: 'brass', edge: false });
      peg.parent = drum;
    }
    var comb = [[-0.8, 0]];
    for (var ct = 0; ct < 8; ct++) { var cx0 = -0.8 + ct * 0.2; comb.push([cx0, 0.42], [cx0 + 0.13, 0.42], [cx0 + 0.13, 0.14], [cx0 + 0.2, 0.14]); }
    comb.push([0.8, 0]);
    add(0, g.extrude(comb, 0.04), { pos: [0, 1.36, 0.98], rot: [-PI / 2 - 0.5, 0, 0], color: 'brass' });
    add(0, g.box(1.9, 0.5, 0.2), { pos: [0, 0.25, 1.0], color: 'steel' });

    /* --- 1 · posting press --- */
    add(1, g.box(0.22, 2.7, 0.22), { pos: [-0.82, 1.35, -0.25], color: 'steel' });
    add(1, g.box(0.22, 2.7, 0.22), { pos: [0.82, 1.35, -0.25], color: 'steel' });
    add(1, g.box(2.05, 0.34, 0.8), { pos: [0, 2.87, -0.25], color: 'navy' });
    add(1, g.frustum(0.46, 0.46, 1.1, 1.1, 0.66), { pos: [0, 3.37, -0.25], color: 'steel' });
    add(1, g.box(1.6, 0.46, 1.0), { pos: [0, 0.23, -0.25], color: 'steelDark' });
    var ram = add(1, g.box(1.22, 0.48, 0.62), { pos: [0, 2.0, -0.25], color: 'brass' });
    var rod = add(1, g.cyl(0.09, 1.3, 12), { pos: [0, 2.6, -0.25], color: 'steel' });
    var sheetGeo = g.box(0.92, 0.055, 0.62);
    var docPlates = [0, 1, 2].map(function (k) {
      return add(1, sheetGeo, { pos: [0, 0.49 + k * 0.062, -0.25], color: k === 2 ? 'navy' : 'paper' });
    });

    /* --- 2 · adjustment gear train --- */
    add(2, g.box(3.5, 2.95, 0.12), { pos: [0.12, 1.475, -0.62], color: 'steel' });
    var train = [
      { n: 14, r: 0.63, p: [-0.95, 0.98], c: 'navy' },
      { n: 22, r: 0.99, p: [0, 0], c: 'brass', from: 0, dir: 38 },
      { n: 12, r: 0.54, p: [0, 0], c: 'navy', from: 1, dir: -52 }
    ];
    train.forEach(function (t, k) {
      if (k) {
        var f = train[t.from], d = f.r + t.r, da = t.dir * PI / 180;
        t.p = [f.p[0] + Math.cos(da) * d, f.p[1] + Math.sin(da) * d]; t.da = da;
      }
      t.node = add(2, g.gear({ teeth: t.n, r: t.r, w: 0.3, bore: 0.1 }), { pos: [t.p[0], t.p[1], -0.1], color: t.c });
      add(2, g.cyl(0.1, 0.7, 14), { pos: [t.p[0], t.p[1], -0.3], rot: [PI / 2, 0, 0], color: 'steel' });
    });

    /* --- 3 · report gearbox: one driver, three outputs --- */
    add(3, g.box(2.9, 0.18, 2.0), { pos: [0, 0.09, -0.1], color: 'steelDark' });
    add(3, g.box(0.14, 2.3, 2.0), { pos: [-1.38, 1.15, -0.1], color: 'steel' });
    add(3, g.box(0.14, 2.3, 2.0), { pos: [1.38, 1.15, -0.1], color: 'steel' });
    var sunC = [0.85, -0.25], sunN = 12, sunR = 0.4;
    var sun = add(3, g.gear({ teeth: sunN, r: sunR, w: 2.3, bore: 0.09 }), { pos: [0, sunC[0], sunC[1]], rot: [0, PI / 2, 0], color: 'navy' });
    var planets = [150, 90, 30].map(function (deg, k) {
      var phi = deg * PI / 180, n = 18, r = 0.6, d = sunR + r;
      var y = sunC[0] + Math.sin(phi) * d, z = sunC[1] + Math.cos(phi) * d, x = -0.78 + k * 0.78;
      var node = add(3, g.gear({ teeth: n, r: r, w: 0.26, bore: 0.07 }), { pos: [x, y, z], rot: [0, PI / 2, 0], color: 'brass' });
      add(3, g.cyl(0.07, 2.76, 10), { pos: [0, y, z], rot: [0, 0, PI / 2], color: 'steel' });
      return { node: node, n: n, dir: PI - phi, y: y, z: z, x: x };
    });

    /* --- 4 · print rollers and delivery tray --- */
    add(4, g.box(1.5, 1.8, 0.1), { pos: [-0.35, 0.9, -0.95], color: 'steel' });
    add(4, g.box(0.5, 0.62, 0.1), { pos: [-0.35, 0.31, 0.55], color: 'steel' });
    add(4, g.box(0.34, 1.0, 0.1), { pos: [-0.35, 1.1, 0.55], color: 'steel' });
    var rollA = view.group({ parent: grp[4], pos: [-0.35, 1.27, -0.2] });
    var rollB = view.group({ parent: grp[4], pos: [-0.35, 0.5, -0.2] });
    add(4, g.cyl(0.44, 1.36, 26), { rot: [PI / 2, 0, 0], color: 'navy' }).parent = rollA;
    add(4, g.box(0.5, 0.06, 1.1), { pos: [0, 0.45, 0], color: 'brass' }).parent = rollA;
    add(4, g.box(0.5, 0.06, 1.1), { pos: [0, -0.45, 0], color: 'brass' }).parent = rollA;
    add(4, g.cyl(0.31, 1.36, 20), { rot: [PI / 2, 0, 0], color: 'steel' }).parent = rollB;
    add(4, g.box(0.12, 0.05, 1.2), { pos: [0, 0.31, 0], color: 'steelDark', edge: false }).parent = rollB;
    add(4, g.box(1.35, 0.08, 1.15), { pos: [1.15, 0.3, -0.2], color: 'steelDark' });
    add(4, g.box(0.08, 0.34, 1.15), { pos: [1.83, 0.47, -0.2], color: 'steelDark' });
    var outGeo = g.box(1.05, 0.03, 0.8);
    var stack = [0, 1, 2, 3].map(function (k) {
      return add(4, outGeo, { pos: [1.12, 0.36 + k * 0.035, -0.2], color: 'paper', visible: k < 2 });
    });
    var fly = add(4, outGeo, { pos: [-0.35, 0.83, -0.2], color: 'paper' });

    /* --- 5 · filing dial --- */
    add(5, g.box(0.24, 1.1, 0.24), { pos: [0, 0.55, -0.45], color: 'steel' });
    add(5, g.box(1.1, 0.16, 0.7), { pos: [0, 0.08, -0.45], color: 'steelDark' });
    var dialC = [0, 2.0, -0.45];
    add(5, g.ring(1.0, 0.86, 0.2, 48), { pos: dialC, rot: [PI / 2, 0, 0], color: 'navy' });
    add(5, g.cyl(0.86, 0.06, 48), { pos: [dialC[0], dialC[1], dialC[2] - 0.05], rot: [PI / 2, 0, 0], color: 'paper' });
    var tickG = g.box(0.03, 0.09, 0.03), tickB = g.box(0.06, 0.2, 0.05);
    for (var dday = 1; dday <= 31; dday++) {
      var da2 = PI / 2 - (dday / 31) * TAU, big = dday === 7 || dday === 15 || dday === 23;
      var rr = big ? 0.7 : 0.76;
      add(5, big ? tickB : tickG, { pos: [dialC[0] + Math.cos(da2) * rr, dialC[1] + Math.sin(da2) * rr, dialC[2] + 0.02], rot: [0, 0, da2 - PI / 2], color: big ? 'brass' : 'steelDark', edge: false });
    }
    var hand = view.group({ parent: grp[5], pos: [dialC[0], dialC[1], dialC[2] + 0.07] });
    add(5, g.box(0.06, 0.66, 0.04), { pos: [0, 0.27, 0], color: 'danger', edge: false }).parent = hand;
    add(5, g.cyl(0.08, 0.12, 14), { pos: [dialC[0], dialC[1], dialC[2] + 0.07], rot: [PI / 2, 0, 0], color: 'steel' });
    add(5, g.box(1.3, 0.1, 0.85), { pos: [0, 0.05, 0.95], color: 'steelDark' });
    add(5, outGeo, { pos: [0, 0.12, 0.95], color: 'paper' });
    add(5, outGeo, { pos: [0.03, 0.155, 0.95], rot: [0, 0.08, 0], color: 'paper' });

    // the document that travels the line
    var token = view.add(g.box(0.5, 0.34, 0.36), { pos: [X[0], TOP + 0.28, 2.05], color: 'gold', shadow: 0.55 });

    var heights = [2.35, 3.95, 3.25, 2.6, 2.15, 3.3];
    X.forEach(function (x, i) {
      var L = view.label(grp[i], '<b>' + st[i].k + '</b>' + (st[i].s ? '<small>' + st[i].s + '</small>' : ''), { at: [0, heights[i], 0] });
      labels.push(L);
    });

    /* ---------- state + dynamics ---------- */
    var state = { stage: -1, run: 0, runTo: 0, theta: 0, out: 1, day: 7, live: [1, 1, 1, 1, 1, 1], until: 0 };
    var tokS = { x: X[0], v: 0 }, ramS = { x: 2.0, v: 0 }, handS = { x: 0, v: 0 }, sheetT = 0;
    function dayAngle(d) { return -(d / 31) * TAU; }
    handS.x = dayAngle(state.day);

    function paint() {
      X.forEach(function (x, i) {
        var on = state.stage === i, live = state.live[i];
        parts[i].forEach(function (n) { n.glowTo = on ? 0.5 : 0; n.dimTo = live ? (state.stage >= 0 && !on ? 0.34 : 0) : 0.82; });
        labels[i].el.classList.toggle('is-on', on);
        labels[i].el.style.opacity = '';
      });
      planets.forEach(function (p, k) { if (state.stage === 3 || state.stage < 0) p.node.glowTo = k === state.out ? 0.9 : 0; });
      view.kick(1.2);
    }

    view.onFrame(function (dt, t) {
      var moving = false;
      if (view.reduce) {
        state.run = state.runTo = 0;
        ramS.x = 2; handS.x = dayAngle(state.day);
        tokS.x = state.stage < 0 ? X[0] - 1.6 : X[state.stage];
        ramS.v = handS.v = tokS.v = 0;
      }
      if (t > state.until) state.runTo = 0;
      state.run += (state.runTo - state.run) * (1 - Math.pow(0.02, dt));
      if (state.run > 0.004) moving = true;
      state.theta += dt * 1.5 * state.run;
      var th = state.theta, i;
      for (i = 0; i < pinions.length; i++) pinions[i].rot[2] = th * 1.6 + i;
      drum.rot[0] = th * 0.55;
      // press: the ram follows a cam, then settles on a spring
      var down = (Math.sin(th * 1.2) > 0.55) && state.run > 0.2;
      if (S.spring(ramS, down ? 0.98 : 2.0, dt, 150, 13)) moving = true;
      ram.pos[1] = ramS.x; rod.pos[1] = ramS.x + 0.86;
      var sq = clamp((1.12 - ramS.x) / 0.14, 0, 1);
      for (i = 0; i < 3; i++) docPlates[i].pos[1] = 0.49 + i * (0.062 - sq * 0.012);
      // gear train
      train[0].node.rot[2] = th;
      train[1].node.rot[2] = S.meshAngle(train[0].node.rot[2], train[0].n, train[1].n, train[1].da);
      train[2].node.rot[2] = S.meshAngle(train[1].node.rot[2], train[1].n, train[2].n, train[2].da);
      // gearbox: only the engaged output turns
      sun.rot[2] = th * 1.3;
      planets.forEach(function (p, k) {
        if (k === state.out) p.node.rot[2] = S.meshAngle(sun.rot[2], sunN, p.n, p.dir);
      });
      // rollers + a sheet that feeds out to the tray
      rollA.rot[2] = -th * 0.9; rollB.rot[2] = th * 1.28;
      sheetT += dt * 0.42 * state.run;
      if (sheetT > 1) { sheetT = 0; var shown = stack.filter(function (s2) { return s2.visible; }).length; stack.forEach(function (s2, k) { s2.visible = k < (shown % 4) + 1; }); }
      var u = sheetT, ease = u * u * (3 - 2 * u);
      fly.pos[0] = -0.35 + ease * 1.47; fly.pos[1] = 0.83 - ease * 0.36; fly.visible = state.run > 0.05;
      // filing hand + travelling document
      if (S.spring(handS, dayAngle(state.day), dt, 40, 7)) moving = true;
      hand.rot[2] = handS.x;
      var tx = state.stage < 0 ? X[0] - 1.6 : X[state.stage];
      if (S.spring(tokS, tx, dt, 26, 9)) moving = true;
      token.pos[0] = tokS.x;
      token.pos[1] = TOP + 0.28 + Math.min(0.5, Math.abs(tokS.v) * 0.05);
      token.rot[1] = tokS.v * 0.03;
      return moving;
    });

    function run(sec) { state.runTo = 1; state.until = view.t + (sec || 5); view.kick(sec || 5); }
    var closeUp = false;
    function overview(instant) {
      closeUp = false;
      state.stage = -1; paint();
      view.setCamera({ target: [0, 1.25, 0], dist: fitDist(view, 12.2, 3.2), yaw: 0.38, pitch: 0.34 }, instant);
      run(4);
    }
    function go(i, o) {
      o = o || {};
      i = clamp(i, 0, X.length - 1);
      state.stage = i; paint();
      closeUp = o.camera !== false;
      if (o.camera !== false) view.setCamera({ target: [X[i], 1.5, 0], dist: fitDist(view, 3.1, 2.5), yaw: 0.46 + (i - 2.5) * 0.035, pitch: 0.3 });
      run(o.run || 6);
      ev.emit('stage', i);
    }
    function thread(t) {
      t = t || {};
      if (t.live) state.live = X.map(function (x, i) { return t.live.indexOf(i) >= 0 ? 1 : 0; });
      else state.live = [1, 1, 1, 1, 1, 1];
      if (t.out != null) state.out = t.out;
      if (t.day != null) state.day = t.day;
      paint(); run(4);
    }
    view.on('pick', function (n) { if (n && n.data) { ev.emit('pick', n.data.i); } });
    view.on('hover', function (n) {
      X.forEach(function (x, i) { if (i !== state.stage) parts[i].forEach(function (m) { m.glowTo = (n && n.data && n.data.i === i) ? 0.28 : 0; }); });
      planets.forEach(function (p, k) { if (k === state.out && (state.stage === 3 || state.stage < 0)) p.node.glowTo = 0.9; });
    });
    view.onResize = function () {
      view.setCamera({dist: closeUp ? fitDist(view,3.1,2.5) : fitDist(view,12.2,3.2)},true);
    };
    if (opt.tools !== false) inspection(view,'Show the whole line',function () { overview(); },0.34);
    if (opt.hint !== false) hint(host, opt.hint || 'drag to orbit · click a station');
    overview(true);

    return { view: view, on: ev.on, go: go, overview: overview, thread: thread, run: run, state: state, count: X.length };
  }

  /* ============================================================
     2. THE EXPLODED DOCUMENT
     ============================================================ */
  var LAYERS = [
    { id: 'BKPF', k: 'BKPF', s: 'document header', rows: 1, color: 'navy', bar: 'paper' },
    { id: 'BSEG', k: 'BSEG', s: 'line items · entry view', rows: 3, color: 'steel', bar: 'paper' },
    { id: 'BSET', k: 'BSET', s: 'tax data', rows: 1, color: 'steel', bar: 'brass' },
    { id: 'WITH_ITEM', k: 'WITH_ITEM', s: 'withholding tax', rows: 1, color: 'steel', bar: 'brass' },
    { id: 'ACDOCA', k: 'ACDOCA', s: 'universal journal · G/L view', rows: 4, color: 'steelDark', bar: 'paper', strata: ['LC1', 'LC2', 'LC3'] }
  ];
  function documentFig(host, opt) {
    opt = opt || {};
    var layers = opt.layers || LAYERS, n = layers.length;
    var view = S.create(host, {
      camera: { target: [0, 2.9, 0], dist: 17.5, yaw: 0.62, pitch: 0.4, fov: 0.52, minDist: 7, maxDist: 34 },
      grid: { size: 22, step: 1, y: 0 }, fog: [18, 48], autoRotate: opt.autoRotate == null ? 0.045 : opt.autoRotate
    });
    if (!view) return null;
    var ev = emitter(), W = 5.4, D = 3.3, items = [], es = { x: 0, v: 0 }, eTo = opt.explode == null ? 1 : opt.explode, sel = null;
    var plate = g.box(W, 0.14, D), barG = g.box(W - 0.7, 0.1, 0.3), cellG = g.box(0.5, 0.045, 0.2), strG = g.box(W, 0.07, D);

    layers.forEach(function (L, i) {
      var grp = view.group({ pos: [0, 0, 0], pick: true, data: { id: L.id, i: i }, name: L.id });
      var nodes = [];
      nodes.push(view.add(plate, { parent: grp, color: L.color, shadow: i === n - 1 ? 3.4 : 0 }));
      var rows = L.rows || 1, z0 = -(rows - 1) * 0.42 / 2;
      for (var r = 0; r < rows; r++) {
        var z = z0 + r * 0.42;
        nodes.push(view.add(barG, { parent: grp, pos: [0, 0.12, z], color: L.bar || 'paper' }));
        for (var c = 0; c < 4; c++) {
          if ((r * 3 + c * 5 + i) % 4 === 0) continue;
          nodes.push(view.add(cellG, { parent: grp, pos: [-1.65 + c * 1.1, 0.19, z], color: c === 3 ? 'navy' : 'steelDark', edge: false, alpha: 0.9 }));
        }
      }
      var strata = (L.strata || []).map(function (sname, k) {
        var sn = view.add(strG, { parent: grp, pos: [0, -0.12 - k * 0.09, 0], color: k === 0 ? 'navy' : k === 1 ? 'brass' : 'steel' });
        nodes.push(sn);
        return { node: sn, k: k, name: sname };
      });
      var lab = view.label(grp, '<b>' + L.k + '</b><small>' + L.s + '</small>', { at: [-W / 2 - 0.15, 0.1, D / 2], offset: [-8, 0] });
      var sl = strata.map(function (s2) { return view.label(s2.node, s2.name, { at: [W / 2 + 0.05, 0, D / 2], cls: 'is-gold s3d-mini', offset: [22, 8] }); });
      items.push({ L: L, grp: grp, nodes: nodes, strata: strata, label: lab, sl: sl });
    });

    // leader lines from a line item down to its tax row and its journal rows
    var leader = view.lines([0, 0, 0, 0, 0, 0], { color: 'gold', width: 1.5, alpha: 0 }), lastE = -1;
    function layout() {
      var e = es.x, gap = 0.26 + e * 0.9, segs = [];
      if (Math.abs(e - lastE) < 0.0004) return;
      lastE = e;
      items.forEach(function (it, i) {
        it.grp.pos[1] = 0.42 + e * 0.9 + (n - 1 - i) * gap + (i === n - 1 ? 0 : e * 0.22);
        it.strata.forEach(function (s2) { s2.node.pos[1] = -0.12 - s2.k * (0.09 + e * 0.34); s2.node.pos[2] = e * s2.k * 0.0; });
        it.sl.forEach(function (l2) { l2.el.style.opacity = e > 0.55 ? '' : 0; l2.visible = e > 0.55; l2.el.classList.toggle('is-off', e <= 0.55); });
      });
      for (var i = 1; i < n; i++) {
        var a = items[i - 1].grp.pos[1], b = items[i].grp.pos[1];
        [-2.2, 2.2].forEach(function (x) { segs.push(x, a - 0.07, -1.3, x, b + 0.07, -1.3); });
        segs.push(-1.65, a - 0.07, 0, -1.65, b + 0.17, 0);
      }
      leader.update(segs);
      leader.alpha = clamp((e - 0.2) * 1.6, 0, 0.9);
    }
    view.onFrame(function (dt) {
      if (view.reduce) { es.x = eTo; es.v = 0; }
      var mv = S.spring(es, eTo, dt, 34, 8.5);
      // Pull the chosen table forward like a drawer. Its anchored labels,
      // row geometry and currency bands share the same transform.
      items.forEach(function (it) {
        var target = it.L.id === sel ? 0.88 : 0;
        var z = it.grp.pos[2] += (target-it.grp.pos[2]) * (view.reduce ? 1 : 1-Math.exp(-10*dt));
        if (Math.abs(target-z) > 0.001) mv = true;
        else it.grp.pos[2] = target;
      });
      layout();
      return mv;
    });
    function select(id) {
      sel = id;
      items.forEach(function (it) {
        var on = it.L.id === id;
        it.nodes.forEach(function (nd) { nd.glowTo = on ? 0.55 : 0; nd.dimTo = id && !on ? 0.5 : 0; });
        it.label.el.classList.toggle('is-on', on);
      });
      view.kick(1);
      ev.emit('select', id);
    }
    view.on('pick', function (nd) { select(nd && nd.data ? (sel === nd.data.id ? null : nd.data.id) : null); });
    view.on('hover', function (nd) {
      items.forEach(function (it) { if (it.L.id !== sel) it.nodes.forEach(function (m) { m.glowTo = nd && nd.data && nd.data.id === it.L.id ? 0.3 : 0; }); });
    });
    function explode(v) { eTo = clamp(v, 0, 1); fit(); view.kick(2); }
    if (view.reduce) { es.x = eTo; }
    layout();
    function fit() { var e = Math.max(eTo, 0.25), h = 0.42 + e * 0.9 + (n - 1) * (0.26 + e * 0.9) + 0.6; view.setCamera({ target: [0, h / 2 + 0.1, 0], dist: fitDist(view, 4.4, h / 2 + 0.9) }); }
    view.onResize = fit;
    fit();
    inspection(view,'Reset the document view', function () {
      view.setCamera({yaw:0.62,pitch:0.4}); fit();
    },0.4);
    if (opt.hint !== false) hint(host, opt.hint || 'drag to orbit · click a layer');
    return { view: view, on: ev.on, explode: explode, select: select, layers: layers };
  }

  /* ============================================================
     3. THE REPORTING ENGINE — one driver, selectable outputs
     ============================================================ */
  function engine(host, opt) {
    opt = opt || {};
    var outs = opt.outputs || [{ k: 'Report' }, { k: 'Certificate' }, { k: 'Text file' }, { k: 'Attachment' }];
    var N = outs.length;
    var wide = N > 5;   /* many outputs: look from the side so gears and labels spread out */
    var view = S.create(host, {
      camera: { target: [0, wide ? 2.35 : 2.0, 0], dist: wide ? 14 : 12.5, yaw: wide ? 0.2 : 0.98, pitch: wide ? 0.2 : 0.26, fov: 0.52, minDist: 6, maxDist: 30 },
      grid: { size: wide ? 26 : 20, step: 1, y: 0 }, fog: wide ? [18, 52] : [14, 40], autoRotate: wide ? 0 : 0.03
    });
    if (!view) return null;
    var ev = emitter(), len = Math.max(3.2, N * 0.95 + 0.6), half = len / 2;
    view.add(g.box(len + 1.5, 0.24, 3.6), { pos: [0, 0.12, 0], color: 'steelDark' });
    var sunN = 14, sunR = 0.5, C = [1.75, 0];
    [-half - 0.3, half + 0.3].forEach(function (x) {
      view.add(g.box(0.2, C[0] + 0.2, 0.9), { pos: [x, (C[0] + 0.2) / 2 + 0.24, 0], color: 'steel' });
      view.add(g.box(0.5, 0.16, 1.5), { pos: [x, 0.32, 0], color: 'steel' });
    });
    var sun = view.add(g.gear({ teeth: sunN, r: sunR, w: len, bore: 0.11 }), { pos: [0, C[0], C[1]], rot: [0, PI / 2, 0], color: 'navy' });
    view.add(g.cyl(0.11, len + 2.6, 14), { pos: [-0.6, C[0], C[1]], rot: [0, 0, PI / 2], color: 'steel' });
    var fly = view.add(g.gear({ teeth: 30, r: 1.0, w: 0.22, bore: 0.11 }), { pos: [-half - 1.25, C[0], C[1]], rot: [0, PI / 2, 0], color: 'brass', shadow: 1.2 });
    var inLab = view.label(N > 5 ? [-half - 1.25, C[0] - 1.0, C[1]] : [half + 1.0, C[0], C[1]], '<b>' + (opt.input || 'Posted tax lines') + '</b><small>' + (opt.inputSub || 'one selection, one read') + '</small>', { offset: N > 5 ? [0, 30] : [0, 58] });
    var pn = 20, pr = 0.714, d = sunR + pr, slide = 0.3;
    var gearGeo = g.gear({ teeth: pn, r: pr, w: 0.3, bore: 0.08 }), stubGeo = g.cyl(0.08, 1.2, 10);
    var activeFoot = view.add(g.box(0.54,0.05,3.58),{pos:[0,0.265,0],color:'signal',edge:false});
    var outsN = outs.map(function (o, k) {
      var phi = (N === 1 ? 90 : wide ? 122 - k * (64 / (N - 1)) : 172 - k * (164 / (N - 1))) * PI / 180;
      var x = -half + 0.55 + k * ((len - 1.1) / Math.max(1, N - 1));
      var grp = view.group({ pos: [x, C[0], C[1]], pick: true, data: { k: k }, name: o.k });
      var gear = view.add(gearGeo, { parent: grp, rot: [0, PI / 2, 0], color: 'brass' });
      var stub = view.add(stubGeo, { parent: grp, rot: [0, 0, PI / 2], color: 'steel' });
      var lab = view.label(grp, '<b>' + o.k + '</b>' + (o.s ? '<small>' + o.s + '</small>' : ''), { at: wide ? [0, pr + 0.3 + (k % 3) * 0.64, 0] : [0, Math.sin(phi) * (pr + 0.28), Math.cos(phi) * (pr + 0.28)] });
      return { o: o, grp: grp, gear: gear, stub: stub, lab: lab, phi: phi, x: x, s: { x: 1, v: 0 }, dir: PI - phi, hold: 0 };
    });
    var cur = opt.selected == null ? 0 : opt.selected, th = 0, runTo = 1, run = 0, until = 0;
    function place(o2) {
      var r = d + o2.s.x * slide;
      o2.grp.pos[1] = C[0] + Math.sin(o2.phi) * r; o2.grp.pos[2] = C[1] + Math.cos(o2.phi) * r;
    }
    outsN.forEach(function (o2, k) { o2.s.x = k === cur ? 0 : 1; place(o2); });
    view.onFrame(function (dt, t) {
      var mv = false;
      if (t > until || view.reduce) runTo = 0;
      run += (runTo - run) * (1 - Math.pow(0.03, dt));
      if (!view.reduce) th += dt * 1.25 * run;   /* reduced motion: the gears do not turn */
      if (run > 0.01 && !view.reduce) mv = true;
      sun.rot[2] = th; fly.rot[2] = th;
      outsN.forEach(function (o2, k) {
        if (view.reduce) { o2.s.x = k === cur ? 0 : 1; o2.s.v = 0; } else if (S.spring(o2.s, k === cur ? 0 : 1, dt, 70, 11)) mv = true;
        place(o2);
        if (o2.s.x < 0.12) { o2.gear.rot[2] = S.meshAngle(th, sunN, pn, o2.dir); o2.hold = o2.gear.rot[2]; }
        else o2.gear.rot[2] = o2.hold;
      });
      return mv;
    });
    function paint() {
      activeFoot.pos[0] = outsN[cur].x;
      outsN.forEach(function (o2, k) {
        var on = k === cur;
        o2.gear.glowTo = on ? 0.75 : 0; o2.gear.dimTo = on ? 0 : 0.42; o2.stub.dimTo = on ? 0 : 0.42;
        o2.lab.el.classList.toggle('is-on', on);
      });
    }
    function select(k, silent) {
      cur = clamp(k, 0, N - 1); paint(); runTo = 1; until = view.t + 7; view.kick(7);
      if (!silent) ev.emit('select', cur);
    }
    view.on('pick', function (nd) { if (nd && nd.data) select(nd.data.k); });
    view.on('hover', function (nd) { outsN.forEach(function (o2, k) { if (k !== cur) o2.gear.glowTo = nd && nd.data && nd.data.k === k ? 0.3 : 0; }); });
    paint(); until = 6;
    function fit(instant) {
      view.setCamera({ target:[-0.4,2.05,0], dist:fitDist(view,half+1.45,3.1) }, instant);
    }
    view.onResize = function () { fit(true); };
    fit(true);
    inspection(view,'Reset the reporting engine view',function () {
      view.setCamera({yaw:wide?0.2:0.98,pitch:wide?0.2:0.26}); fit(false);
    },wide?0.2:0.26);
    if (opt.hint !== false) hint(host, opt.hint || 'click an output gear to engage it');
    void inLab;
    return { view: view, on: ev.on, select: select, outputs: outs };
  }

  /* ============================================================
     4. THE DATA MODEL — tables as drums, joins as lines
     ============================================================ */
  function graph(host, opt) {
    opt = opt || {};
    var nodes = opt.nodes || [], links = opt.links || [], groups = opt.groups || [];
    var view = S.create(host, {
      camera: { target: [0, 0.9, 0], dist: opt.dist || 19, yaw: 0.5, pitch: 0.56, fov: 0.52, minDist: 7, maxDist: 90 },
      grid: { size: 34, step: 1, y: 0 }, fog: [35, 98], autoRotate: 0
    });
    if (!view) return null;
    var ev = emitter(), byId = {}, gi = {}, R = opt.radius || (groups.length > 4 ? 6.6 : 5.6);
    groups.forEach(function (G, k) {
      var a = -PI / 2 + k / groups.length * TAU;
      gi[G.id] = { G: G, c: [Math.cos(a) * R, 0, Math.sin(a) * R], a: a, count: 0, k: k };
      if (G.center) gi[G.id].c = [0, 0, 0];
    });
    var backdrop = [], feet = [];
    var rim = g.ring(0.47,0.38,0.028,24);
    var drumG = g.cyl(0.46, 0.5, 22), drumS = g.cyl(0.36, 0.42, 18), glabs = [];
    nodes.forEach(function (nd) { if (gi[nd.group]) gi[nd.group].total = (gi[nd.group].total || 0) + 1; });
    groups.forEach(function (G) {
      var c = gi[G.id].c, pr2 = (gi[G.id].total || 1) > 7 ? 3.3 : 2.1;
      backdrop.push(view.add(g.ring(pr2, pr2 - 0.06, 0.04, 56), { pos: [c[0], 0.02, c[2]], color: 'steel', edge: 'border' }));
      /* the group name sits under the front of its ring (the side facing the camera), not in the middle where the drums stand */
      var GL = view.label([c[0], 0.1, c[2]], G.label, { cls: 'is-plain s3d-glabel', offset: [0, 22] });
      GL.priority = -1;
      glabs.push({ L: GL, c: c, r: pr2 });
    });
    nodes.forEach(function (nd) {
      var G = gi[nd.group] || { c: [0, 0, 0], count: 0, a: 0, G: {} }, k = G.count++;
      var tot = G.total || 1, per = tot <= 7 ? tot : 6, ring = Math.floor(k / per), idx = k % per;
      var inRing = ring === 0 ? Math.min(per, tot) : Math.min(per + 4, tot - per);
      var a = G.a + PI + idx / inRing * TAU + ring * 0.4, r = tot === 1 ? 0 : 1.3 + ring * 1.25;
      var p = nd.pos || [G.c[0] + Math.cos(a) * r, 0.4 + (nd.y != null ? nd.y : (k % 2) * 0.85 + ring * 0.5), G.c[2] + Math.sin(a) * r];
      var node = view.add(nd.small ? drumS : drumG, { pos: p, color: nd.color || G.G.color || 'navy', pick: true, data: { id: nd.id }, shadow: 0.55 });
      // Raised collars make the top and bottom faces distinct as the
      // camera crosses a steep angle. Picking resolves to the drum.
      var trim = view.add(rim, {parent:node, pos:[0,nd.small?0.21:0.25,0],
        scale:nd.small?0.79:1, color:'steel',edge:false});
      var band = view.add(rim, {parent:node, pos:[0,nd.small?-0.13:-0.16,0],
        scale:nd.small?0.79:1, color:'steelDark',edge:false});
      var lab = view.label(node, '<b>' + nd.id + '</b>' + (nd.s ? '<small>' + nd.s + '</small>' : ''), { at: [0, 0.42, 0] });
      lab.el.dataset.node = nd.id;
      byId[nd.id] = { d:nd, node:node, trim:trim, band:band, lab: lab, p: p, links: [] };
      // a leg down to the floor so height reads as depth, not floating
      feet.push(p[0], 0.05, p[2], p[0], p[1] - 0.25, p[2]);
    });
    view.onFrame(function () {
      var cy = view.cam ? view.cam.yaw : 0.5, sx = Math.sin(cy), sz = Math.cos(cy);
      glabs.forEach(function (o) { o.L.at[0] = o.c[0] + sx * o.r; o.L.at[2] = o.c[2] + sz * o.r; });
    });
    var seg = [];
    links.forEach(function (l) {
      var a = byId[l[0]], b = byId[l[1]];
      if (!a || !b) return;
      seg.push(a.p[0], a.p[1], a.p[2], b.p[0], b.p[1], b.p[2]);
      a.links.push(l); b.links.push(l);
    });
    backdrop.push(view.lines(feet,{color:'border',width:1,alpha:0.7}));
    backdrop.push(view.lines(seg.length ? seg : [0, 0, 0, 0, 0, 0], { color: 'edge', width: 1, alpha: 0.45 }));
    var hot = view.lines([0, 0, 0, 0, 0, 0], { color:'signal', width:2.6, alpha:0 });
    var pulse = view.add(g.sphere(0.16, 12), { pos: [0, -5, 0], color: 'gold', edge: false, visible: false });
    var indicator = view.add(g.ring(0.65,0.56,0.045,40), { color:'signal', edge:false, visible:false });
    var sel = null, path = null, pt = 0;
    // Keep only the explicit neighborhood or trace during inspection.
    // Dimmed cylinders behind the active joins may otherwise occlude them.
    function isolate() {
      var full = !sel && !path;
      backdrop.forEach(function (part) { part.visible = full; });
      glabs.forEach(function (o) { o.L.visible = full; });
      Object.keys(byId).forEach(function (key) {
        var item = byId[key];
        item.node.visible = item.lab.visible;
        item.node.pos = item.p.slice();
        item.lab.dx = item.lab.dy = 0;
        item.lab.at = [0,0.42,0];
        item.trim.color = full ? 'steel' : 'signal';
        item.band.color = full ? 'steelDark' : 'paper';
        if (path && item.node.visible) {
          var visits = [];
          path.forEach(function (id,i) { if (id === key) visits.push(i+1); });
          item.lab.el.dataset.step = visits.join('·');
        }
        else delete item.lab.el.dataset.step;
      });
      view.invalidateLabels();
      indicator.visible = !!sel;
      if (sel) indicator.pos = byId[sel].p.slice();
    }
    // The same parabola feeds both the drawn route and its moving signal.
    function arc(a,b,t) {
      var p = S.V.lerp(a,b,t);
      p[1] += 4*t*(1-t)*Math.min(0.92,0.14*S.V.len(S.V.sub(a,b)));
      return p;
    }
    function route(segments,a,b) {
      var prev = a;
      for (var n = 1; n <= 16; n++) {
        var next = arc(a,b,n/16);
        segments.push(prev[0],prev[1],prev[2],next[0],next[1],next[2]);
        prev = next;
      }
    }
    // Unfold a selected route in reading order. Small screens get a vertical
    // track. Longer paths wrap back along the next column or row. A return
    // visit shares its drum and carries both step numbers.
    function unfold() {
      var steps = Array.from(new Set(path)), narrow = view._cssW < 540;
      var limit = narrow ? 6 : 4, per = Math.ceil(steps.length/Math.ceil(steps.length/limit));
      steps.forEach(function (key,i) {
        var lane = Math.floor(i/per), index = lane%2 ? per-1-i%per : i%per;
        var it = byId[key];
        it.node.pos = narrow ? [lane*3.8,0.65,index*2.35] : [index*3.05,0.65,lane*3.7];
        if (narrow) {
          var side = steps.length <= limit ? (i%2 ? -1 : 1) : (lane ? 1 : -1);
          it.lab.at = [side*0.55,0.1,0];
          it.lab.dx = side * Math.min(60, view._cssW/5);
          it.lab.dy = 13;
        }
      });
      var segments = [];
      for (var i = 1; i < path.length; i++) route(segments,byId[path[i-1]].node.pos,byId[path[i]].node.pos);
      hot.update(segments);
    }

    // Fit the supplied model positions in the camera basis. Keep the user's
    // orientation through rotations and resize, including a selected subset.
    function fit(instant, reset) {
      var yaw = reset ? 0.5 : view.goal.yaw, pitch = reset ? 0.56 : view.goal.pitch;
      if (reset && path) { yaw = 0; pitch = 1.02; }
      var sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
      var keys = Object.keys(byId).filter(function (k) {
        return path ? path.indexOf(k) >= 0 : !sel || byId[k].lab.priority > 0;
      });
      var lo = [Infinity,Infinity,Infinity], hi = [-Infinity,-Infinity,-Infinity];
      keys.forEach(function (k) {
        byId[k].node.pos.forEach(function (v,i) { lo[i] = Math.min(lo[i],v); hi[i] = Math.max(hi[i],v); });
      });
      var target = lo.map(function (v,i) { return (v + hi[i])/2; });
      var aspect = view._cssW/Math.max(1,view._cssH);
      var tan = Math.tan(view.cam.fov/2*(path && aspect < 1 ? Math.min(1.9,0.92/aspect) : 1)), dist = path ? 10 : 12;
      var ax = tan * Math.max(0.18, (view._cssW - 38)/Math.max(1,view._cssH));
      var ay = tan * Math.max(0.3, 1 - (path ? 150 : 94)/Math.max(1,view._cssH));
      keys.forEach(function (k) {
        var p = byId[k].node.pos, x = p[0]-target[0], y = p[1]-target[1], z = p[2]-target[2];
        var along = sy*x + cy*z, depth = cp*along + sp*y;
        dist = Math.max(dist, depth + (Math.abs(cy*x - sy*z)+0.62)/ax,
          depth + (Math.abs(cp*y - sp*along)+0.85)/ay);
      });
      if (!instant) view.stopOrbit();
      view.setCamera({ target:target, yaw:yaw, pitch:pitch, dist:Math.min(view.cam.maxDist,dist) }, instant);
    }
    view.onResize = function () {
      if (path) { isolate(); unfold(); }
      fit(true);
    };
    function home() { fit(false,true); }
    fit(true,true);

    function focus(id, silent) {
      sel = byId[id] ? id : null; path = null; pulse.visible = false;
      var near = {}, hs = [];
      if (sel) {
        near[sel] = 1;
        byId[sel].links.forEach(function (l) { near[l[0]] = 1; near[l[1]] = 1; var a = byId[l[0]].p, b = byId[l[1]].p; route(hs,a,b); });
      }
      Object.keys(byId).forEach(function (k) {
        var it = byId[k], on = k === sel;
        it.lab.priority = near[k] ? 10 : 0;
        it.lab.visible = !sel || !!near[k];
        it.node.glowTo = on ? 0.9 : (sel && near[k] ? 0.35 : 0);
        it.node.dimTo = sel && !near[k] ? 0.62 : 0;
        it.lab.el.classList.toggle('is-on', on);
      });
      isolate();
      hot.update(hs.length ? hs : [0, 0, 0, 0, 0, 0]); hot.alpha = hs.length ? 0.95 : 0;
      fit(false);
      view.kick(1.5);
      if (!silent) ev.emit('select', sel);
    }
    function trace(ids) {
      var ok = ids.filter(function (i) { return byId[i]; });
      if (ok.length < 2) return;
      sel = null; path = ok; pt = 0;
      var on = {};
      ok.forEach(function (i2) { on[i2] = 1; });
      Object.keys(byId).forEach(function (k) { var it = byId[k]; it.lab.visible = !!on[k]; it.lab.priority = on[k] ? 20 : 0; it.node.glowTo = on[k] ? 0.6 : 0; it.node.dimTo = on[k] ? 0 : 0.62; it.lab.el.classList.toggle('is-on', !!on[k]); });
      isolate();
      unfold(); hot.alpha = 0.95;
      pulse.visible = !view.reduce;
      home();
      view.kick(ok.length * 1.4 + 1);
    }
    view.onFrame(function (dt) {
      if (!path || !pulse.visible) return false;
      if (view.reduce || pt >= path.length-1) { pulse.visible = false; return false; }
      pt += dt * 0.9;
      var n = path.length - 1, u = pt % (n + 0.6), i = Math.min(n - 1, Math.floor(u)), f = clamp(u - i, 0, 1);
      var a = byId[path[i]].node.pos, b = byId[path[i + 1]].node.pos, e = f * f * (3 - 2 * f);
      pulse.pos = arc(a,b,e);
      return true;
    });
    view.on('pick', function (nd) { if (nd && nd.data) focus(sel === nd.data.id ? null : nd.data.id); else if (!path) focus(null); });
    view.on('hover', function (nd) {
      if (sel || path) return;
      Object.keys(byId).forEach(function (k) { byId[k].node.glowTo = nd && nd.data && nd.data.id === k ? 0.5 : 0; });
    });
    if (opt.hint !== false) hint(host, opt.hint || 'Drag to orbit · select a node');
    function reset() { focus(null); home(); }
    inspection(view,'Reset the view',reset,0.56);
    return { view: view, on: ev.on, focus: focus, trace: trace, nodes: byId, reset: reset, fit: function () { fit(false); } };
  }

  window.SAPFig = { machine: machine, document: documentFig, engine: engine, graph: graph };
})();
