/* ============================================================
   Scenario Stage · shell + runtime. Contract: SPEC v1 and its v1.1 addendum.
   One figure.ck-stage[data-stage="<key>"] per page. Nothing is fetched
   until the block is within 400 px of the viewport. Then scenes/<key>.js
   (the flow works as plain HTML), then sap-geometry, sap3d, the scene's
   world files and the kits it names, for the 3D view. A scene is a pure
   function of time: plan() makes the timeline and stateAt(t) reads it, so
   seek, the step buttons, reduced motion, the follower products and the
   tests all use the same two calls.
   Test switches on the figure: data-t, data-pause, data-lite, data-nogl,
   data-scenario, data-pad="<n>" (repeats the scenarios up to n chips).

   World "basic" (built in; also stands in for a missing world, part,
   token or track kind). Deck height 0.62: every in / out anchor sits there.
   A token is modelled resting on y = 0 of its root. Every part idles: a
   small beacon turns on its lamp mast.
   parts            size w h d      acts (what the visitor sees) · opt
     plinth  [1.4,1.6,1.4]  turntable. rest · spin: table and token turn
                            once · pulse: ring and lamp flash twice. opt color
     press   [1.4,2.2,1.3]  two columns and a ram. rest · stamp: ram drops
                            on the token and returns · hold: ram comes
                            down and stays. opt color
     gate    [1.4,2.05,1.3]  arch, scan bar, barrier. rest · scan: bar
                            sweeps down and up · open: barrier lifts and
                            stays · block: lamp turns red, barrier shakes
                            shut. opt color
     stack   [1.4,2.0,1.4]  record slabs behind the deck. rest · file: top
                            slab lifts out and settles · fan: slabs spread
                            and close · count: slabs light bottom to top.
                            opt color, slabs (2..5)
     core    [1.4,2.1,1.4]  the hub: a screen tower behind the deck. rest ·
                            sync: the three screen bars rise in turn · post:
                            a scan line crosses the screen and the deck ring
                            flashes. Its lamps blink while idle. opt color
   tokens   doc (sheet with a header band) · box (crate) · coin (disc). opt color
   tracks   belt (conveyor on legs with moving marks; the token rides it)
            air  (dashed arc between two emitters; the token flies it,
                  lift 0.9). opt color
   Every part has the anchors in, work, out and top.
   The movers (arm, amr, gantry) and the part "controller" come from the kit
   stage/worlds/movers.js, fetched when a scene names them. If that file does
   not arrive, a mover kind falls back to a belt and "controller" to "core".
   ============================================================ */
(function () {
  'use strict';
  if (window.CKStage) return;
  const doc = document, html = doc.documentElement, me = doc.currentScript, NS = 'http://www.w3.org/2000/svg';
  const src = me && me.src ? new URL(me.src, location.href) : null;
  const base = new URL('.', src || location.href), ver = src ? src.search : '';
  const TH = /^th/i.test(html.lang || ''), TAU = Math.PI * 2;
  const L = TH ? {
    play: 'เล่น', pause: 'หยุดชั่วคราว', next: 'ขั้นถัดไป', prev: 'ขั้นก่อนหน้า', replay: 'เล่นซ้ำ', tags: 'ป้ายกำกับ', copy: 'คัดลอก', copied: 'คัดลอกแล้ว',
    run: 'เริ่มสถานการณ์', steps: 'ขั้นตอน', code: 'โค้ด', result: 'ผลลัพธ์', deck: 'สถานการณ์', close: 'ปิด', thread: 'ระดับของขั้นตอน', busy: 'กำลังโหลดภาพ 3 มิติ',
    view: 'ภาพ 3 มิติ กด Space เพื่อเล่นหรือหยุด ลูกศรซ้ายขวาเพื่อหมุน T เพื่อเปิดปิดป้าย Escape เพื่อปิดแผ่นข้อมูล', open: 'ดูรายละเอียด',
    roster: 'แตะเครื่องจักร', hint: 'แถบแสดงว่าสัญญาณของเครื่องขึ้นไปถึงระดับใด: ', reach: 'ถึงระดับ ', unused: 'ไม่ใช้ในสถานการณ์นี้', sRun: 'กรณี', sStep: 'ขั้น', sLoop: 'รอบ', sim: 'จำลอง'
  } : {
    play: 'Play', pause: 'Pause', next: 'Next step', prev: 'Previous step', replay: 'Replay', tags: 'Tags', copy: 'Copy', copied: 'Copied',
    run: 'Run scenario', steps: 'Steps', code: 'Code', result: 'Result', deck: 'Scenarios', close: 'Close', thread: 'Where this step sits', busy: 'Loading the 3D view',
    view: '3D view. Space plays or pauses, left and right turn it, T shows or hides the tags, Escape closes the sheet.', open: 'Show details',
    roster: 'Tap a machine', hint: 'Bars show how far its signal climbs: ', reach: 'reaches ', unused: 'not used in this scenario', sRun: 'RUN', sStep: 'STEP', sLoop: 'LOOP', sim: 'SIMULATED'
  };
  const scenes = {}, worlds = {}, kits = {}, instances = [], mounted = new WeakMap();
  const calmQ = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (prefers-contrast: more)');
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, ease = x => x * x * (3 - 2 * x), two = n => (n < 10 ? '0' : '') + n;
  const mix3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  const arcPt = (a, b, lift, f) => { const p = mix3(a, b, f); p[1] += lift * 4 * f * (1 - f); return p; };
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const ICON = { play: 'M8 5.5v13l11-6.5z', pause: 'M8.5 5v14M15.5 5v14', next: 'M6 5.5v13l9.5-6.5zM18 5v14', prev: 'M18 5.5v13L8.5 12zM6 5v14',
    replay: 'M4 4v6h6M4 10a8.3 8.3 0 1 1 1 7', tags: 'M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5zM8.4 8.4h.01', close: 'M6 6l12 12M18 6 6 18', copy: 'M9 9h10v11H9zM5 15V4h10' };
  const icon = name => { const s = doc.createElementNS(NS, 'svg'), p = doc.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name]); s.appendChild(p); return s; };
  const btn = (cls, name, label, text) => { const b = el('button', cls); b.type = 'button'; if (name) b.appendChild(icon(name)); if (text) b.appendChild(el('span', '', text)); if (label) { b.setAttribute('aria-label', label); b.title = label; } return b; };
  const name = (b, label, ic) => { if (b.title !== label) { b.title = label; b.setAttribute('aria-label', label); } if (ic) b.firstChild.firstChild.setAttribute('d', ICON[ic]); };
  /* copies of several meshes as one mesh, each moved to p and turned by yaw about y: one draw call */
  function merge(list) {
    let nt = 0, ne = 0, o = 0, q = 0;
    list.forEach(a => { nt += a[0].tri.length; ne += a[0].edge ? a[0].edge.length : 0; });
    const tri = new Float32Array(nt), edge = new Float32Array(ne);
    list.forEach(a => {
      const g = a[0], p = a[1], c = Math.cos(a[2] || 0), s = Math.sin(a[2] || 0), e = g.edge || [];
      /* a vertex is a position and a normal, three floats each: both turn, only the position moves */
      for (let i = 0; i < g.tri.length; i += 3) { const x = g.tri[i], z = g.tri[i + 2], m = i % 6 ? 0 : 1; tri[o] = c * x + s * z + m * p[0]; tri[o + 1] = g.tri[i + 1] + m * p[1]; tri[o + 2] = c * z - s * x + m * p[2]; o += 3; }
      for (let i = 0; i < e.length; i += 3) { const x = e[i], z = e[i + 2]; edge[q] = c * x + s * z + p[0]; edge[q + 1] = e[i + 1] + p[1]; edge[q + 2] = c * z - s * x + p[2]; q += 3; }
    });
    return { tri, edge, r: 3 };
  }

  /* ---------------------------------------------------------------- loader
     Load only what is missing. A matching tag already in the page is awaited;
     ours is added only if that one never delivers. */
  const loading = {};
  function load(path, ready) {
    if (ready()) return Promise.resolve();
    const url = new URL(path, base);
    return loading[url.pathname] || (loading[url.pathname] = new Promise((resolve, reject) => {
      const fail = () => { delete loading[url.pathname]; reject(Error('could not load ' + url.pathname)); };
      const add = () => {
        const tag = doc.createElement('script');
        tag.src = url.href; tag.async = false;
        tag.addEventListener('load', () => ready() ? resolve() : fail(), { once: true });
        tag.addEventListener('error', fail, { once: true });
        doc.head.appendChild(tag);
      };
      let have = null;
      for (const s of doc.scripts) { try { if (s.src && new URL(s.src, location.href).pathname === url.pathname) { have = s; break; } } catch (_) {} }
      if (!have) { add(); return; }
      let timer = setTimeout(() => { timer = 0; if (ready()) resolve(); else add(); }, 4000);
      const settle = ok => () => { if (!timer) return; clearTimeout(timer); timer = 0; if (ok && ready()) resolve(); else add(); };
      have.addEventListener('load', settle(true), { once: true });
      have.addEventListener('error', settle(false), { once: true });
    }));
  }
  const deps = () => load('../sap-geometry.js?v=1', () => !!window.SAPGeometry).then(() => load('../sap3d.js?v=6', () => !!window.SAP3D));

  /* ------------------------------------------------------------------ names
     A part, token, track kind or custom by name: the scene's worlds in the
     order it lists them, then the kits, then the built-in world and its
     stand-ins. "world:name" picks one explicitly. */
  const KIT_OF = { arm: 'movers', amr: 'movers', gantry: 'movers', controller: 'movers' };
  const listOf = def => [].concat(def.world || 'basic');
  function find(def, type, nm) {
    if (!nm) return null;
    const q = String(nm).split(':'), B = worlds.basic, at = (o, n) => o && o[type] && o[type][n] || null;
    if (q.length > 1) return at(worlds[q[0]], q[1]) || at(kits[q[0]], q[1]);
    let hit = null;
    listOf(def).some(w => (hit = at(worlds[w], nm)));
    if (!hit) for (const k in kits) if ((hit = at(kits[k], nm))) break;
    return hit || at(B, nm) || at(B.spare, nm);
  }
  /* every name a scene uses, as [type, name] */
  function names(def) {
    const out = [];
    (def.stations || []).forEach(s => { if (s.part) out.push(['parts', s.part]); });
    (def.tracks || []).forEach(t => out.push(['tracks', t.kind]));
    (def.scenarios || []).forEach(s => {
      if (s.token) out.push(['tokens', s.token.part || s.token.token]);
      (s.steps || []).forEach(x => (x.emit || []).forEach(e => { out.push(['tokens', e.token || e.part]); if (e.kind) out.push(['tracks', e.kind]); }));
    });
    if (def.custom) out.push(['customs', def.custom]);
    return out;
  }
  /* the scene's world files first, then whatever a qualified name or a kit name still asks for; a missing file is not fatal */
  function fetchAll(def) {
    const file = nm => load('worlds/' + nm + '.js' + ver, () => !!(worlds[nm] || kits[nm])).catch(() => 0), list = listOf(def);
    return Promise.all(list.filter(w => !worlds[w]).map(file)).then(() => {
      const more = {};
      names(def).forEach(u => {
        const q = String(u[1] || '').split(':'), k = KIT_OF[q[0]];
        if (q.length > 1) { if (!worlds[q[0]] && !kits[q[0]]) more[q[0]] = 1; }
        else if (k && !kits[k] && !list.some(w => worlds[w] && worlds[w][u[0]] && worlds[w][u[0]][q[0]])) more[k] = 1;
      });
      (def.kits || []).forEach(k => { if (!kits[k]) more[k] = 1; });
      return Promise.all(Object.keys(more).map(file));
    });
  }

  /* -------------------------------------------------------------- timeline
     Per step: t0 travel starts, ta the act starts, tb it ends, t1 the product
     has left for the out anchor. With a hub, a light pulse leaves the station
     at ta, takes pd and lands at lit: then the thread lights. kit (from a built
     3D scene) gives real act durations and routes; without it the flat
     diagram uses the station coordinates. count followers trail the hero by
     gap seconds each, wrapped inside the loop. */
  const EXIT = .45, REST = 3, SPEED = 2.6;
  function plan(def, scn, kit) {
    const at = {}, hub = def.hub, duct = hub && def.ducts !== false, uses = [];
    (def.stations || []).forEach(s => { at[s.id] = s.at; });
    let t = 0, tail = 0;
    const steps = scn.steps.map((s, i) => {
      const p = i ? scn.steps[i - 1].at : null, a = at[p], b = at[s.at], r = kit ? kit.route(i) : null;
      const tr = r ? r.d : !i ? .6 : p === s.at ? .4 : clamp((a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 2.4) / SPEED, .7, 3), dur = kit ? kit.dur(s.at, s.act) : 1.1;
      const o = { t0: t, ta: t + tr, tb: t + tr + dur, t1: t + tr + dur + EXIT, r, pd: duct && hub !== s.at ? Math.min(.6, dur * .45) : 0 };
      o.lit = hub ? o.ta + o.pd : o.t0;
      if (r) r.pieces.forEach(pc => { if (pc.m) uses.push({ m: pc.m, t: t + pc.off }); });
      o.emit = (s.emit || []).map((e, j) => { const e0 = o.ta + dur * .5 + j * .35, e1 = e0 + (kit ? kit.fly(i, j) : 1.2); tail = Math.max(tail, e1 + .5); return { t0: e0, t1: e1 }; });
      t = o.t1;
      return o;
    });
    const total = Math.max(t, tail) + REST, sm = scn.stream || {}, count = !scn.token ? 0 : sm.count == null ? 2 : clamp(sm.count | 0, 0, 4);
    return { steps, uses, end: t, total, count, gap: count ? (+sm.gap > 0 ? Math.min(+sm.gap, total) : total / (count + 1)) : 0 };
  }
  function stateAt(pl, t, o) {
    o = o || {};
    const n = pl.steps.length, done = t >= pl.end;
    let i = n - 1;
    if (!done) for (i = 0; i < n - 1 && t >= pl.steps[i].t1; i++);
    const s = pl.steps[i];
    o.t = t; o.step = i; o.done = done;
    o.phase = done ? 'done' : t < s.ta ? 'travel' : t < s.tb ? 'act' : 'exit';
    o.u = clamp((t - s.t0) / (s.ta - s.t0), 0, 1);
    o.k = clamp((t - s.ta) / (s.tb - s.ta), 0, 1);
    o.x = clamp((t - s.tb) / (s.t1 - s.tb), 0, 1);
    return o;
  }
  const wrap = (t, m) => ((t % m) + m) % m;

  /* ---------------------------------------------------------------- camera
     The same look-at as sap3d, written out so that the fit and the tags of the
     flat diagram need no WebGL. */
  const FOV = .44;
  function aim(yaw, pitch) {
    const cp = Math.cos(pitch), sp = Math.sin(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
    return { e: [sy * cp, sp, cy * cp], r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp] };
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const tanV = asp => Math.tan(FOV * (asp < 1 ? Math.min(1.9, .92 / asp) : 1) / 2);
  /* The nearest camera that keeps every point of P inside w x h, less the pads (px: top, bottom, side). */
  function fit(P, w, h, yaw, pitch, pad) {
    const A = aim(yaw, pitch), asp = w / h, t = tanV(asp), fx = Math.max(.3, 1 - 2 * pad[2] / w) * t * asp, fy = Math.max(.3, 1 - (pad[0] + pad[1]) / h) * t;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], d = [0, 0, 0];
    P.forEach(p => { for (let a = 0; a < 3; a++) { if (p[a] < lo[a]) lo[a] = p[a]; if (p[a] > hi[a]) hi[a] = p[a]; } });
    const c = mix3(lo, hi, .5);
    let dist = 0;
    for (let it = 0; it < 5; it++) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      dist = 0;
      P.forEach(p => { d[0] = p[0] - c[0]; d[1] = p[1] - c[1]; d[2] = p[2] - c[2]; dist = Math.max(dist, dot(d, A.e) + Math.max(Math.abs(dot(d, A.r)) / fx, Math.abs(dot(d, A.u)) / fy)); });
      if (it === 4) break;
      /* then slide the target until what is seen sits in the middle */
      P.forEach(p => { d[0] = p[0] - c[0]; d[1] = p[1] - c[1]; d[2] = p[2] - c[2]; const z = dist - dot(d, A.e), x = dot(d, A.r) / z, y = dot(d, A.u) / z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
      const sx = (x0 + x1) / 2 * dist, sy = (y0 + y1) / 2 * dist;
      for (let a = 0; a < 3; a++) c[a] += A.r[a] * sx + A.u[a] * sy;
    }
    const lift = (pad[0] - pad[1]) * dist * t / h;
    return { yaw, pitch, dist, target: [c[0] + A.u[0] * lift, c[1] + A.u[1] * lift, c[2] + A.u[2] * lift] };
  }
  function project(c, p, w, h, o) {
    const A = c.A || (c.A = aim(c.yaw, c.pitch)), d = [p[0] - c.target[0], p[1] - c.target[1], p[2] - c.target[2]], z = c.dist - dot(d, A.e), t = tanV(w / h);
    o.x = (dot(d, A.r) / (z * t * w / h) * .5 + .5) * w; o.y = (.5 - dot(d, A.u) / (z * t) * .5) * h; o.behind = z <= .01;
    return o;
  }
  /* c = { yaw, pitch, fit, phone: {…} }: the scene's camera, or a scenario's own */
  function frame(c, P, w, h, wide) {
    c = c || {};
    const ph = w < 560 && c.phone || {}, pad = wide ? [56, 36, 26] : [30, 40, 16];
    const pitch = ph.pitch != null ? ph.pitch : c.pitch != null ? c.pitch : w < 560 ? .56 : .5, zoom = ph.fit || c.fit || 1;
    /* a view taller than it is wide turns the plant until it shows largest, unless camera.phone pins the yaw or turn is false */
    const y0 = c.yaw != null ? +c.yaw : .6, sg = y0 < 0 ? -1 : 1;
    const yaws = ph.yaw != null ? [ph.yaw] : w / h < 1.05 && c.turn !== false ? [y0].concat([.8, 1, 1.15, 1.3].filter(y => y > Math.abs(y0) + .05).map(y => y * sg)) : [y0];
    let best = null;
    yaws.forEach(y => { const f = fit(P, w, h, y, pitch, pad); if (!best || f.dist < best.dist * .97) best = f; });
    best.dist = Math.max(4, best.dist / zoom);
    return best;
  }

  /* ------------------------------------------------------------------ mount */
  function mount(fig) {
    if (!fig || fig.nodeType !== 1) return null;
    if (mounted.has(fig)) return mounted.get(fig);
    const key = fig.dataset.stage, opt = fig.dataset, uid = 'stg-' + key, ac = new AbortController();
    const on = (node, type, fn, o) => node.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o));
    let def = null, ui = null, sc = 0, scn = null, pl = null, T = 0, playing = opt.pause == null, armed = false, error = '', pin = null, loops = 1;
    let view = null, g3 = null, host = null, shown = false, failed = false, lost = false, still = false, building = false, stopped = false, booted = false, themed = false;
    let visible = !window.IntersectionObserver, near = visible, cached = false, frames = 0, frameMs = 0, last = 0, timer = 0, flatLast = 0, skip = 20, acc = 0, cnt = 0;
    let flatAt = [], pills = true, pillsSet = false, sheetId = null, queued = false, sig = '', homeTimer = 0, home = null, flatCam = null, wide = false, copyTimer = 0, fill = 0, mask = null, shownMask = null;
    let seer = null, scout = null, sizer = null, eye = null, vclock = 0;
    const st = {}, ix = {}, seen = { i: -2, sc: -1, lv: -2, lp: 0 }, pt = { x: 0, y: 0, behind: false };
    const dark = () => html.dataset.theme === 'dark';
    const calm = () => { if (view) return view.reduce; if (calmQ.matches || html.hasAttribute('data-depth-off')) return true; try { return localStorage.getItem('fx') === 'off' || localStorage.getItem('depth') === 'off'; } catch (_) { return false; } };
    const lite = () => { const c = navigator.connection || {}; return opt.lite != null || html.classList.contains('ck-lite') || !!c.saveData || /2g/.test(c.effectiveType || ''); };
    const quiet = () => calm() || still;
    const wait = () => lite() && !armed && !g3 && !failed;
    const has3d = () => !!g3 && shown && !lost;
    const live = () => has3d() && view._visible;
    const run = () => playing && !!pl && visible && !doc.hidden && !cached && !stopped && !quiet() && !wait() && !building;
    const stillAt = i => (pl.steps[i].ta + pl.steps[i].tb) / 2;
    const code = i => (def.tags || 'M') + two(i + 1);

    /* ---------------------------------------------------------------- markup */
    function buildUi() {
      const fb = fig.querySelector('.stage-fallback'), top = el('div', 'stage-top'), deck = el('div', 'stage-deck'), blurb = el('p', 'stage-blurb');
      if (fb) fb.hidden = true;
      def.stations.forEach((s, i) => { ix[s.id] = i; });
      mask = new Uint8Array(def.stations.length); shownMask = new Uint8Array(def.stations.length);
      fig.classList.toggle('is-many', def.scenarios.length > 5);
      deck.setAttribute('role', 'tablist'); deck.setAttribute('aria-label', L.deck);
      const tabs = def.scenarios.map((s, i) => {
        const b = el('button', 'stage-chip');
        b.type = 'button'; b.id = uid + '-t' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', uid + '-p');
        b.append(el('b', '', two(i + 1)), el('span', '', s.name));
        on(b, 'click', () => choose(i));
        return deck.appendChild(b);
      });
      top.append(deck, blurb);
      const main = el('div', 'stage-main'), screen = el('div', 'stage-screen'), box = el('div', 'stage-view'), tagBox = el('div', 'stage-tags');
      box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', L.view);
      const tags = def.stations.map((s, i) => {
        const b = el('button', 'stage-tag'), sp = el('span');
        b.type = 'button'; b.tabIndex = i ? -1 : 0; b.setAttribute('aria-expanded', 'false');
        b.setAttribute('aria-label', code(i) + ' ' + s.label + (s.sub ? ', ' + s.sub : '') + '. ' + L.open);
        sp.append(el('b', '', code(i)), el('span', '', s.label));
        if (s.sub) sp.appendChild(el('i', '', s.sub));
        b.appendChild(sp);
        on(b, 'click', () => focus(sheetId === s.id ? null : s.id));
        return tagBox.appendChild(b);
      });
      const tok = tagBox.appendChild(el('span', 'stage-tok'));
      const sheet = el('div', 'stage-sheet'), shT = el('p', 'stage-s-t'), shA = el('p', 'stage-s-a'), shX = btn('stage-s-x', 'close', L.close);
      sheet.hidden = true; sheet.setAttribute('role', 'region'); sheet.append(shT, shA, shX);
      on(shX, 'click', () => { const b = failed ? ui.chips[ix[sheetId]] : box; focus(null); if (b) b.focus({ preventScroll: true }); });
      const start = btn('stage-start', 'play', '', L.run);
      start.hidden = true;
      on(start, 'click', () => { play(); box.focus({ preventScroll: true }); });
      /* the status strip: which scenario runs, the step, the loop */
      const strip = el('p', 'stage-strip'), sR = el('b'), sS = el('b'), sL = el('b');
      strip.setAttribute('aria-hidden', 'true');
      [[L.sRun, sR], [L.sStep, sS], [L.sLoop, sL]].forEach(a => { const sp = el('span', '', a[0] + ' '); sp.appendChild(a[1]); strip.appendChild(sp); });
      strip.appendChild(el('i', '', L.sim));
      box.append(tagBox, el('span', 'stage-busy', L.busy), strip, start);
      screen.append(box, sheet);
      const thread = el('ol', 'stage-thread');
      thread.setAttribute('aria-label', L.thread);
      const levels = def.levels.map((n, i) => { const li = el('li', '', n); li.style.setProperty('--i', i); return thread.appendChild(li); });
      const cap = el('p', 'stage-cap'), capN = el('b'), capT = el('span');
      capT.setAttribute('aria-live', 'polite'); cap.append(capN, capT);
      const dock = el('div', 'stage-dock'), bar = el('i', 'stage-bar'), which = el('span', 'stage-which');
      const playB = btn('stage-play', 'play', L.play), prevB = btn('', 'prev', L.prev), nextB = btn('', 'next', L.next), againB = btn('', 'replay', L.replay), tagsB = btn('stage-tagsbtn', 'tags', L.tags);
      dock.append(bar, playB, prevB, nextB, againB, tagsB, which);
      on(playB, 'click', () => { if (quiet()) { armed = true; resume(); step(1); } else if (playing && !wait()) pause(); else play(); });
      on(prevB, 'click', () => step(-1));
      on(nextB, 'click', () => step(1));
      on(againB, 'click', () => { loops = 1; seek(0); play(); });
      on(tagsB, 'click', () => setPills());
      const group = (cls, label, open) => {
        const d = el('div', 'stage-group ' + cls), h = el('button', 'stage-g-h'), b = el('div', 'stage-g-b'), i = el('i');
        const set = v => { d.classList.toggle('is-open', v); h.setAttribute('aria-expanded', String(v)); b.hidden = !v; };
        h.type = 'button'; h.append(el('b', '', label), i); d.append(h, b); set(open);
        on(h, 'click', () => { set(b.hidden); seen.i = -2; invalidate(); });
        return { d, b, i };
      };
      /* the roster: one chip per station, with a bar per level of the thread */
      const gr = group('stage-g-roster', L.roster, true), list2 = el('ol', 'stage-roster');
      const chips = def.stations.map((s, i) => {
        const li = el('li'), b = el('button', 'stage-mc' + (s.id === def.hub ? ' is-hub' : '')), bars = el('i');
        b.type = 'button'; b.tabIndex = i ? -1 : 0; b.setAttribute('aria-pressed', 'false');
        bars.setAttribute('aria-hidden', 'true');
        def.levels.forEach(() => bars.appendChild(el('span')));
        b.append(el('b', '', code(i)), el('span', '', s.label), el('code', '', s.sub || ''), bars, el('small'));
        on(b, 'click', () => focus(sheetId === s.id ? null : s.id, true));
        li.appendChild(b); list2.appendChild(li);
        return b;
      });
      gr.b.append(el('p', 'stage-hint', L.hint + (TH ? def.levels.join(', ') : def.levels.join(', ').toLowerCase()) + '.'), list2);
      gr.i.textContent = String(chips.length);
      main.append(screen, thread, cap, dock, gr.d);
      const side = el('div', 'stage-side');
      side.id = uid + '-p'; side.setAttribute('role', 'tabpanel');
      const gs = group('stage-g-steps', L.steps, true), gc = group('stage-g-code', L.code, fig.clientWidth >= 720);
      const list = gs.b.appendChild(el('ol', 'stage-steps')), cd = el('div', 'stage-code'), lines = el('ol'), copyB = btn('stage-copy', 'copy', L.copy, L.copied);
      cd.tabIndex = 0; cd.setAttribute('role', 'region'); cd.appendChild(lines); gc.b.append(cd, copyB);
      on(copyB, 'click', copy);
      const result = el('div', 'stage-result');
      side.append(gs.d, gc.d);
      fig.prepend(top, main, side, result);
      ui = { top, deck, tabs, blurb, main, screen, view: box, tagBox, tags, tok, sheet, shT, shA, start, sR, sS, sL, thread, levels, cap, capN, capT, bar, which, playB, tagsB, chips, side, list, rows: [], gsN: gs.i, gcN: gc.i, code: cd, lines, codeLi: [], copyB, result, em: [] };

      const arrow = e => e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      on(deck, 'keydown', e => {
        const n = tabs.length, d = arrow(e), i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : d ? (sc + d + n) % n : -1;
        if (i < 0) return;
        e.preventDefault(); choose(i); tabs[i].focus({ preventScroll: true });
      });
      on(list, 'keydown', e => {
        const n = scn.steps.length, cur = ui.rows.indexOf(doc.activeElement), d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : d && cur >= 0 ? clamp(cur + d, 0, n - 1) : -1;
        if (i < 0) return;
        e.preventDefault(); go(i); ui.rows[i].focus();
      });
      /* left and right walk the chips, up and down move by a row */
      on(list2, 'keydown', e => {
        const n = chips.length, cur = chips.indexOf(doc.activeElement), cols = chips.filter(b => b.offsetTop === chips[0].offsetTop).length || 1;
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' ? cols : e.key === 'ArrowUp' ? -cols : 0;
        const i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : d && cur >= 0 && cur + d >= 0 && cur + d < n ? cur + d : -1;
        if (i < 0) return;
        e.preventDefault(); chips.forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; }); chips[i].focus();
      });
      on(box, 'keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const tag = e.target.closest('.stage-tag'), self = e.target === box, d = arrow(e);
        let used = true;
        if (e.key === ' ' && self) playB.click();
        else if ((e.key === 't' || e.key === 'T') && (self || tag)) setPills();
        else if (d && tag) { const n = tags.length, i = (tags.indexOf(tag) + d + n) % n; tags.forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; }); tags[i].focus({ preventScroll: true }); if (sheetId) focus(def.stations[i].id); }
        else if (d && self && live() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { view.orbit(d * -.22, 0); goHome(); }
        else used = false;
        if (used) e.preventDefault();
      });
      on(fig, 'keydown', e => { if (e.key === 'Escape' && sheetId) { e.preventDefault(); focus(null); } });
      on(box, 'pointerdown', () => clearTimeout(homeTimer));
      on(box, 'pointerup', goHome);
      on(box, 'pointercancel', goHome);
      if (window.ResizeObserver) { sizer = new ResizeObserver(layout); sizer.observe(fig); sizer.observe(main); } else on(window, 'resize', layout);
      if (window.IntersectionObserver) { eye = new IntersectionObserver(() => { if (def) drive(); }); eye.observe(box); }
      layout();
    }
    function layout() {
      if (stopped || !ui) return;
      wide = ui.main.clientWidth >= 560;
      fig.classList.toggle('is-wide', fig.clientWidth >= 860);
      fig.classList.toggle('is-vwide', wide);
      fig.classList.toggle('is-slim', ui.main.clientWidth < 350);
      flatCam = null; sig = '';
      if (!pillsSet && pills !== ui.view.clientWidth >= 480) { pills = !pills; fig.classList.toggle('st-pills', pills); ui.tagsB.setAttribute('aria-pressed', String(pills)); }
      if (!live()) place();
    }
    /* the active chip of a deck that scrolls sideways stays in sight; the page itself never scrolls for it */
    function keep() {
      const d = ui.deck, b = ui.tabs[sc];
      if (b && d.scrollWidth > d.clientWidth + 2 && d.scrollTo) d.scrollTo({ left: b.offsetLeft - (d.clientWidth - b.offsetWidth) / 2, behavior: quiet() ? 'auto' : 'smooth' });
    }
    function renderScenario() {
      const n = scn.steps.length, c = scn.code || { lines: [] }, r = scn.result, reach = {};
      ui.tabs.forEach((b, i) => { b.setAttribute('aria-selected', String(i === sc)); b.tabIndex = i === sc ? 0 : -1; });
      keep();
      ui.side.setAttribute('aria-labelledby', uid + '-t' + sc);
      ui.blurb.textContent = scn.blurb || '';
      ui.which.textContent = two(sc + 1) + ' · ' + scn.name;
      ui.gsN.textContent = String(n);
      ui.side.style.setProperty('--stg-n', n);
      ui.list.textContent = '';
      ui.rows = scn.steps.map((s, i) => {
        const li = el('li'), b = el('button');
        b.type = 'button'; b.tabIndex = i ? -1 : 0;
        b.append(el('b', '', two(i + 1)), el('i', '', (def.stations[ix[s.at]] || {}).label || s.at), el('span', '', s.say));
        on(b, 'click', () => go(i));
        li.appendChild(b); ui.list.appendChild(li);
        reach[s.at] = Math.max(reach[s.at] == null ? -1 : reach[s.at], s.level);
        (s.emit || []).forEach(e => { reach[e.to] = Math.max(reach[e.to] == null ? -1 : reach[e.to], s.level); });
        return b;
      });
      /* a bar per level, filled up to the highest level the station reaches in this scenario */
      def.stations.forEach((s, j) => {
        const b = ui.chips[j], top = reach[s.id], bars = b.children[3].children;
        b.classList.toggle('is-idle', top == null);
        for (let q = 0; q < bars.length; q++) bars[q].className = top != null && q <= top ? (q === bars.length - 1 ? 'is-on is-top' : 'is-on') : '';
        b.lastChild.textContent = top == null ? L.unused : L.reach + def.levels[top];
      });
      ui.gcN.textContent = (c.title || '') + (c.lang && c.lang !== 'text' ? ' · ' + c.lang.toUpperCase() : '');
      ui.code.setAttribute('aria-label', L.code + ': ' + (c.title || ''));
      ui.lines.textContent = '';
      ui.codeLi = c.lines.map(t => ui.lines.appendChild(el('li', '', t || ' ')));
      ui.code.scrollTop = 0;
      ui.result.textContent = '';
      ui.result.hidden = !r;
      if (r) {
        const tb = el('table'), hd = tb.appendChild(el('thead')).appendChild(el('tr')), bd = tb.appendChild(el('tbody')), sw = el('div', 'stage-scroll');
        (r.head || []).forEach(h => hd.appendChild(el('th', '', h)));
        (r.rows || []).forEach(row => { const tr = bd.appendChild(el('tr')); row.forEach(v => tr.appendChild(el('td', /^[-+(]?\d[\d,.\s%)-]*$/.test(v) ? 'is-num' : '', v))); });
        sw.appendChild(tb);
        ui.result.append(el('p', 'stage-r-t', (r.title || L.result)), sw);
        if (r.note) ui.result.appendChild(el('p', 'stage-r-n', r.note));
      }
      ui.em.forEach(e => e.remove());
      ui.em = [];
      scn.steps.forEach(s => (s.emit || []).forEach(e => ui.em.push(ui.tagBox.appendChild(el('span', 'stage-tok is-emit', e.label || '')))));
      ui.tok.textContent = scn.token && scn.token.label || '';
    }

    /* ------------------------------------------------------------------- HUD */
    function hud(s) {
      const n = scn.steps.length, k = s.step, i = s.done ? n : k, lv = s.done || s.t >= pl.steps[k].lit ? k : k - 1;
      ui.bar.style.transform = 'scaleX(' + clamp(s.t / pl.end, 0, 1).toFixed(4) + ')';
      if (i === seen.i && sc === seen.sc && lv === seen.lv && loops === seen.lp) return;
      seen.i = i; seen.sc = sc; seen.lv = lv; seen.lp = loops;
      /* the thread: the level of the last step whose signal has landed; the levels under it and the ones passed stay marked */
      const cur = scn.steps[k], lit = lv >= 0 ? scn.steps[lv].level : -1, past = {};
      for (let j = 0; j < lv; j++) past[scn.steps[j].level] = 1;
      ui.levels.forEach((li, j) => { li.classList.toggle('is-on', j === lit); li.classList.toggle('is-past', j !== lit && (!!past[j] || j < lit)); });
      const th = ui.thread, lvl = ui.levels[Math.max(0, lit)];
      if (lvl && th.scrollTo && th.scrollWidth > th.clientWidth + 2) th.scrollTo({ left: lvl.offsetLeft - (th.clientWidth - lvl.offsetWidth) / 2, behavior: quiet() ? 'auto' : 'smooth' });
      ui.capN.textContent = two(k + 1) + ' / ' + two(n);
      ui.capT.textContent = cur.say;
      ui.rows.forEach((b, j) => { b.parentNode.className = j < i ? 'is-done' : j === k ? 'is-on' : ''; b.tabIndex = j === k ? 0 : -1; if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      const c = cur.code, a = c == null ? 0 : Array.isArray(c) ? c[0] : c, b = c == null ? -1 : Array.isArray(c) ? c[1] : c;
      ui.codeLi.forEach((li, j) => li.classList.toggle('is-on', j + 1 >= a && j + 1 <= b));
      const first = ui.codeLi[a - 1], lastLi = ui.codeLi[b - 1];
      if (first && lastLi && ui.code.clientHeight) {
        const to = clamp(first.offsetTop - (ui.code.clientHeight - (lastLi.offsetTop + lastLi.offsetHeight - first.offsetTop)) / 2, 0, ui.code.scrollHeight);
        if (ui.code.scrollTo) ui.code.scrollTo({ top: to, behavior: quiet() ? 'auto' : 'smooth' }); else ui.code.scrollTop = to;
      }
      ui.result.classList.toggle('is-pending', !s.done);
      fig.classList.toggle('is-done', s.done);
      ui.sR.textContent = two(sc + 1); ui.sS.textContent = (k + 1) + '/' + n; ui.sL.textContent = String(loops);
      const was = {};
      for (let j = 0; j < i && j < n; j++) was[scn.steps[j].at] = 1;
      def.stations.forEach((x, j) => { const now = x.id === cur.at; ui.tags[j].classList.toggle('is-on', now); ui.tags[j].classList.toggle('is-done', !now && !!was[x.id]); ui.chips[j].classList.toggle('is-now', now); });
      sig = '';
    }
    /* a chip pings when its station gives a product away and when it takes one, for every product on the line */
    function ping() {
      const steps = scn.steps;
      mask.fill(0);
      if (!quiet()) for (let j = 0; j <= pl.count; j++) {
        const tj = j ? wrap(T - j * pl.gap, pl.total) : T;
        for (let i = 0; i < steps.length; i++) {
          const w = pl.steps[i], a = steps[i].at, p = i ? steps[i - 1].at : null;
          if (p === a) continue;
          if (p != null && tj >= w.t0 && tj < w.t0 + .5) mask[ix[p]] |= 1;
          if (tj >= w.ta - .1 && tj < w.ta + .4) mask[ix[a]] |= 2;
        }
      }
      for (let k = 0; k < mask.length; k++) if (mask[k] !== shownMask[k]) { shownMask[k] = mask[k]; ui.chips[k].classList.toggle('is-give', !!(mask[k] & 1)); ui.chips[k].classList.toggle('is-take', !!(mask[k] & 2)); }
    }

    /* ------------------------------------------------------------------ tags
       Each tag follows the projected top anchor of its station. In a live view
       this runs in a microtask queued by the frame, after sap3d has drawn, so
       the tags use the matrix of that very frame. */
    function flat() {
      if (flatCam) return flatCam;
      const P = [], n = def.stations.length;
      flatAt = def.stations.map((s, i) => { const a = s.at || [(i - (n - 1) / 2) * 1.9, 0]; for (let k = 0; k < 8; k++) P.push([a[0] + (k & 1 ? .8 : -.8), k & 2 ? 2.2 : 0, a[1] + (k & 4 ? .8 : -.8)]); return a; });
      return (flatCam = frame(def.camera, P, ui.view.clientWidth, ui.view.clientHeight, wide));
    }
    function place() {
      queued = false;
      if (!ui || stopped || !pl) return;
      const w = ui.view.clientWidth, h = ui.view.clientHeight, is3d = has3d();
      if (!w || !h) return;
      const cam = is3d ? null : flat(), to = (p, o) => { if (is3d) { const q = view.project(p); o.x = q.x; o.y = q.y; o.behind = q.behind; } else project(cam, p, w, h, o); return o; };
      const c = is3d ? view.cam : cam, now = (is3d ? 'g' : 'f') + [c.yaw, c.pitch, c.dist, c.target[0], c.target[2], w, h, pills, seen.i, sheetId].join();
      if (now !== sig) {
        sig = now;
        const list = def.stations.map((s, i) => {
          const b = ui.tags[i], p = to(is3d ? g3.stn[s.id].top : [flatAt[i][0], 1.9, flatAt[i][1]], pt), off = p.behind || p.x < 4 || p.y < 4 || p.x > w - 4 || p.y > h - 4;
          b.classList.toggle('is-off', off);
          b.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
          return { b, x: p.x, y: p.y, w: off ? 0 : b.firstChild.offsetWidth, lv: 0 };
        }).filter(a => a.w && pills).sort((a, b) => a.x - b.x);
        /* pills that would overlap step up one row at a time */
        list.forEach((a, i) => {
          for (let lv = 0; lv < 3; lv++) {
            a.lv = lv;
            if (!list.slice(0, i).some(b => Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 4 && Math.abs(a.y - a.lv * 22 - b.y + b.lv * 22) < 21)) break;
          }
          a.b.style.setProperty('--lv', a.lv);
        });
      }
      const show = (node, on, p) => { node.classList.toggle('is-off', !on); if (on) { to(p, pt); node.style.transform = 'translate3d(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px,0)'; } };
      if (is3d) { show(ui.tok, g3.tok.on && !!ui.tok.textContent, g3.tok.tag); g3.em.forEach((e, i) => show(ui.em[i], e.on && !!ui.em[i].textContent, e.pos)); }
      else { const a = flatAt[ix[scn.steps[st.step || 0].at]]; show(ui.tok, !!a && !!ui.tok.textContent, a ? [a[0], .9, a[1]] : [0, 0, 0]); ui.em.forEach(e => e.classList.add('is-off')); }
    }
    /* a station is in focus: its sheet is open, its tag and chip are lit, the camera has eased to it.
       The play jumps to the first step that uses it. null releases. */
    function focus(id, bring) {
      if (stopped || !ui) return;
      const s = id != null && def.stations[ix[id]] || null;
      sheetId = s ? s.id : null;
      ui.sheet.hidden = !s;
      fig.classList.toggle('is-focus', !!s);
      def.stations.forEach((x, j) => {
        const hit = x.id === sheetId;
        ui.tags[j].classList.toggle('is-focus', hit); ui.tags[j].setAttribute('aria-expanded', String(hit)); ui.chips[j].setAttribute('aria-pressed', String(hit));
        if (hit) { ui.tags.forEach((b, q) => { b.tabIndex = q === j ? 0 : -1; }); ui.chips.forEach((b, q) => { b.tabIndex = q === j ? 0 : -1; }); }
      });
      if (s) {
        ui.shT.textContent = '';
        ui.shT.append(el('b', '', code(ix[s.id]) + ' · ' + s.label), el('span', '', s.sub || ''));
        ui.shA.textContent = s.about || '';
        ui.sheet.setAttribute('aria-label', s.label);
        const i = scn.steps.findIndex(x => x.at === s.id);
        if (i >= 0 && scn.steps[st.step || 0].at !== s.id) go(i);
        if (bring && !failed) { const r = ui.screen.getBoundingClientRect(); if (r.top < 64 || r.bottom > window.innerHeight) ui.screen.scrollIntoView({ block: 'nearest', behavior: quiet() ? 'auto' : 'smooth' }); }
      }
      sig = '';
      if (g3 && view) g3.look(false);
      invalidate();
    }
    function setPills(v) { pillsSet = true; pills = v == null ? !pills : !!v; fig.classList.toggle('st-pills', pills); ui.tagsB.setAttribute('aria-pressed', String(pills)); sig = ''; invalidate(); }
    function copy() {
      const text = (scn.code && scn.code.lines || []).join('\n'), done = () => { const b = ui.copyB; b.classList.add('is-done'); name(b, L.copied); clearTimeout(copyTimer); copyTimer = setTimeout(() => { b.classList.remove('is-done'); name(b, L.copy); }, 1600); };
      const old = () => { const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; doc.body.appendChild(t); t.select(); try { doc.execCommand('copy'); done(); } catch (_) {} t.remove(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
    }

    /* ---------------------------------------------------------------- 3D scene */
    function make3d() {
      const S = window.SAP3D, M = S.M, B = worlds.basic, W0 = worlds[listOf(def)[0]] || B, n = def.stations.length;
      host = el('div', 'stage-gl is-bare');
      ui.view.insertBefore(host, ui.view.firstChild);
      const grid = { size: .02, step: 1, y: 0 };
      const v = S.create(host, { camera: { fov: FOV, minDist: 2, maxDist: 150, minPitch: .1, maxPitch: 1.35 }, grid, autoRotate: 0, fog: [70, 190] });
      if (!v) { host.remove(); host = null; throw Error('WebGL unavailable'); }
      view = v;
      const rand = seed => { let a = (seed | 0) % 2147483647 || 1; return () => ((a = a * 16807 % 2147483647) - 1) / 2147483646; };
      const ctx = root => ({ view: v, S, geo: S.geo, root, phone: fig.clientWidth < 560, rand, get theme() { themed = true; return dark() ? 'dark' : 'light'; } });
      const tw = (r, a) => { const c = Math.cos(r.rot[1]), s = Math.sin(r.rot[1]); return [r.pos[0] + c * a[0] + s * a[2], r.pos[1] + a[1], r.pos[2] - s * a[0] + c * a[2]]; };
      const guard = (what, fn) => { try { return fn() || {}; } catch (e) { if (window.console) console.warn('stage: ' + what, e); return {}; } };
      const copy3 = (o, p) => { o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; };
      const REST_ACT = { dur: .6, run() {} };
      /* a bespoke model may stand next to normal stations: a station without a part takes its anchor from it */
      const C = def.custom ? find(def, 'customs', def.custom) : null, cu = C ? guard('custom ' + def.custom, () => C.build(ctx(v.group({})), def)) : null;
      const bed = W0.bed && def.stations.some(s => s.at) ? guard('bed', () => W0.bed(ctx(v.group({})), def)) : {}, y0 = +bed.y || 0;
      const stn = {}, order = def.stations.map((s, i) => {
        const o = { id: s.id, part: false, acts: {}, h: {}, nodes: [], P: [], last: null, lk: -1, act: null, k: 0, pri: 0, who: -1, ride: null, g: 0, gv: -1, duct: null };
        const P = s.part ? find(def, 'parts', s.part) || B.parts.plinth : null, an = !P && cu && cu.anchors && cu.anchors[s.id];
        if (an) { o.in = o.work = o.out = an; o.top = [an[0], an[1] + .3, an[2]]; o.base = [an[0], 0, an[2]]; o.acts = (cu.acts || {})[s.id] || {}; }
        else {
          const Q = P || B.parts.plinth, a = s.at || [(i - (n - 1) / 2) * 2.4, 0], r = +s.rot || 0, n0 = v.nodes.length, z = Q.size || [1.4, 1.8, 1.4];
          const root = v.group({ pos: [a[0], y0, a[1]], rot: [0, Math.abs(r) > 6.3 ? r * Math.PI / 180 : r, 0], pick: true, data: s.id });
          const h = o.h = guard('part ' + s.part, () => Q.build(ctx(root), s.opt || {})), A = h.anchors || {};
          let I = A.in || [-z[0] / 2, .62, 0], O = A.out || [z[0] / 2, .62, 0];
          if (s.flip) { const x = I; I = O; O = x; }
          o.in = tw(root, I); o.out = tw(root, O); o.work = tw(root, A.work || mix3(I, O, .5)); o.top = tw(root, A.top || [0, z[1] + .1, 0]);
          o.base = [a[0], y0, a[1]]; o.part = true; o.acts = h.acts || {}; o.nodes = v.nodes.slice(n0);
        }
        return (stn[s.id] = o);
      });
      /* tracks: a conveyor kind lays one run per pair of stations; a mover kind builds one machine per pair.
         An [x, z] pair between two station ids in via is a waypoint of that run. */
      const kindOf = k => find(def, 'tracks', k) || B.tracks.belt, liftOf = (k, d) => { const K = k ? kindOf(k) : null; return d != null ? d : K && K.lift != null ? K.lift : /(^|:)air$/.test(k || '') ? .9 : 0; };
      const legs = {}, ticks = [], movers = [];
      (def.tracks || []).forEach(tr => {
        const K = kindOf(tr.kind), via = tr.via || [], count = Math.max(0, via.filter(x => typeof x === 'string').length - 1);
        let a = null, way = [], index = 0;
        via.forEach(x => {
          if (typeof x !== 'string') { if (a && x && x.length > 1) way.push([+x[0], a.out[1], +x[x.length - 1]]); return; }
          const b = stn[x];
          if (!b) return;
          if (a && a !== b) {
            const id = a.id + '>' + b.id;
            if (K.mover) {
              const h = guard('mover ' + tr.kind, () => K.build(ctx(v.group({})), { from: a.out, to: b.in, via: way, index, count, a: a.id, b: b.id }, Object.assign({ floor: y0 }, tr.opt)));
              if (typeof h.move === 'function') { const m = { h, dur: clamp(+h.dur || 2.6, .6, 20), rel: clamp(+h.release || .8, .15, .98), u: 0, w: 0, lu: -1 }; movers.push(m); legs[id] = { m, from: a.out, to: b.in }; }
              else legs[id] = { pts: [a.out, b.in], lift: .9 };
            } else {
              const pts = [a.out].concat(way, [b.in]), h = guard('track ' + tr.kind, () => K.build(ctx(v.group({})), pts, Object.assign({ from: a.id, to: b.id }, tr.opt)));
              legs[id] = { pts, lift: liftOf(tr.kind, tr.lift) };
              if (h.tick) ticks.push(h);
            }
            index++;
          }
          a = b; way = [];
        });
      });
      /* bounds of what was built: the camera fits them and the floor sits under them */
      const P = [], mats = new Map(), own = new Map();
      let floor = 1e9;
      order.forEach(o => o.nodes.forEach(nd => own.set(nd, o)));
      const wm = nd => { let m = mats.get(nd); if (!m) { m = M.trs(nd.pos, nd.rot, nd.scale); if (nd.parent) m = M.mul(wm(nd.parent), m); mats.set(nd, m); } return m; };
      v.nodes.forEach(nd => {
        if (!nd.geo || !nd.visible) return;
        const m = wm(nd), g = nd.gpu, o = own.get(nd);
        for (let k = 0; k < 8; k++) { const p = M.pt(m, [k & 1 ? g.hi[0] : g.lo[0], k & 2 ? g.hi[1] : g.lo[1], k & 4 ? g.hi[2] : g.lo[2]]); P.push(p); if (o) o.P.push(p); if (p[1] < floor) floor = p[1]; }
      });
      if (floor > 1e8) floor = 0;
      grid.y = floor;
      order.forEach(o => { if (!o.part) o.base[1] = floor; P.push(o.top); o.P.push(o.top, o.base); });

      /* signal ducts: a thin lit strip on the floor from every station to the hub, and one light bead per
         product that runs it when a step starts. Stations of the bed share a trunk; an anchor of a bespoke
         model gets a straight run. */
      const path = pts => { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])); return { p: pts, d, len: d[d.length - 1] }; };
      const along = (pa, f, o) => { const want = f * pa.len, d = pa.d; let i = 1; while (i < d.length - 1 && d[i] < want) i++; const q = d[i] > d[i - 1] ? (want - d[i - 1]) / (d[i] - d[i - 1]) : 0, a = pa.p[i - 1], b = pa.p[i]; o[0] = a[0] + (b[0] - a[0]) * q; o[1] = a[1] + (b[1] - a[1]) * q; o[2] = a[2] + (b[2] - a[2]) * q; };
      const hub = def.hub && stn[def.hub] || null, pulses = [];
      if (hub && def.ducts !== false) {
        const g = S.geo, hb = hub.base, y = hb[1] + .014, runs = [], seg = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz); if (len > .06) runs.push([g.box(len + .07, .026, .07), [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2], Math.atan2(-dz, dx)]); };
        /* the trunk runs along x at the hub's depth, or beside the row when stations stand on that line */
        let tz = hb[2], best = 1e9, x0 = hb[0], x1 = hb[0];
        if (hub.part) [0, 1.15, -1.15, 2.3, -2.3].forEach((d, q) => { const z = hb[2] + d, cost = q + 10 * order.filter(o => o !== hub && o.part && Math.abs(o.base[2] - z) < .85).length; if (cost < best) { best = cost; tz = z; } });
        order.forEach(o => {
          if (o === hub) return;
          const a = o.base, pts = [[a[0], y + .03, a[2]]];
          if (o.part && hub.part) {
            if (Math.abs(a[2] - tz) > .06) { seg(a, [a[0], 0, tz]); pts.push([a[0], y + .03, tz]); }
            if (Math.abs(a[0] - hb[0]) > .06) pts.push([hb[0], y + .03, tz]);
            x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]);
          } else seg(a, hb);
          pts.push([hb[0], y + .03, hb[2]]);
          o.duct = path(pts);
        });
        if (x1 - x0 > .06) seg([x0, 0, tz], [x1, 0, tz]);
        if (hub.part) seg([hb[0], 0, tz], hb);
        if (runs.length) { const d = v.add(merge(runs), { color: 'gold', edge: false, cast: false }); d.glow = d.glowTo = .3; }
      }
      const bead = () => { const p = v.add(S.geo.sphere(.1, 12), { color: 'gold', edge: false, cast: false, visible: false, scale: [1, .5, 1] }); p.glow = p.glowTo = 1; return p; };

      /* the camera: the scene's, or the scenario's own; "at" frames only the stations it names */
      const look = o => {
        const d = Math.min(home.dist, clamp(home.dist * .5, 6.5, 11)), A = aim(home.yaw, home.pitch), up = d * tanV(host.clientWidth / host.clientHeight) * (wide ? .12 : .3);
        const c = [(o.work[0] + o.base[0]) / 2, (o.base[1] + o.top[1]) / 2, (o.work[2] + o.base[2]) / 2];
        return { yaw: home.yaw, pitch: home.pitch, dist: d, target: [c[0] - A.u[0] * up, c[1] - A.u[1] * up, c[2] - A.u[2] * up] };
      };
      const lookAt = instant => { const o = sheetId && stn[sheetId]; if (home) v.setCamera(o ? look(o) : { yaw: home.yaw, pitch: home.pitch, dist: home.dist, target: home.target }, instant); };
      let fw = 0, fh = 0;
      function frameUp(instant) {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        fw = w; fh = h;
        const c = Object.assign({}, def.camera, scn && scn.camera), Q = [];
        [].concat(c.at || []).forEach(id => { if (stn[id]) stn[id].P.forEach(p => Q.push(p)); });
        const pts = Q.length ? Q : P;
        home = frame(c, pts, w, h, wide);
        let x0 = 1e9, x1 = -1e9;
        pts.forEach(p => { project(home, p, w, h, pt); if (pt.x < x0) x0 = pt.x; if (pt.x > x1) x1 = pt.x; });
        fill = (x1 - x0) / w;
        lookAt(instant);
      }
      /* a new scenario may change the height of the view: the ease to its camera is then already on its way */
      v.onResize = () => { if (host.clientWidth !== fw || host.clientHeight !== fh) frameUp(true); };
      frameUp(true);

      /* per scenario: one token per product, the route of every step, what the steps emit */
      const sets = {}, curve = (a, b, lift) => { const pts = []; for (let i = 0; i <= 14; i++) pts.push(arcPt(a, b, lift, i / 14)); return pts; };
      /* from station p to station c: the legs that join them, straight through any station in between */
      const chain = (p, c) => {
        const prev = {}, q = [p.id], out = [];
        prev[p.id] = 1;
        for (let i = 0; i < q.length && !prev[c.id]; i++) for (const k in legs) { const ab = k.split('>'); if (ab[0] === q[i] && !prev[ab[1]]) { prev[ab[1]] = q[i]; q.push(ab[1]); } }
        if (!prev[c.id]) return null;
        for (let b = c; b !== p;) { const a = stn[prev[b.id]]; out.unshift({ a, b, leg: legs[a.id + '>' + b.id] }); b = a; }
        return out;
      };
      /* the timed pieces of one step's travel: a run of conveyor (a polyline) or one mover cycle up to its release */
      const routeOf = (p, c) => {
        const pieces = [];
        let run = null, d = 0;
        const add = pc => { pc.off = d; d += pc.d; pieces.push(pc); }, close = () => { if (run) { const pa = path(run); add({ pa, d: clamp(pa.len / SPEED, .35, 3) }); run = null; } };
        if (!p) add({ pa: path([c.in, c.work]), d: .6 });
        else if (p === c) add({ pa: path([c.out, c.work]), d: .4 });
        else {
          const hops = chain(p, c);
          if (!hops) run = curve(p.out, c.in, p.part || c.part ? .9 : .5);
          else hops.forEach(h => {
            if (h.leg.m) {
              if (run) run.push(h.a.out); else if (h.a !== p) run = [h.a.in, h.a.out];
              close();
              add({ m: h.leg.m, from: h.leg.from, to: h.leg.to, d: h.leg.m.dur * h.leg.m.rel });
            } else {
              const pts = h.leg.lift ? curve(h.a.out, h.b.in, h.leg.lift) : h.leg.pts;
              run = run ? run.concat(pts) : h.a === p ? pts.slice() : [h.a.in].concat(pts);
            }
          });
          if (run) { run.push(c.work); close(); } else add({ pa: path([c.in, c.work]), d: .3 });
        }
        return { d, pieces };
      };
      const token = (t, hidden) => { const root = v.group({ visible: !hidden }), T0 = find(def, 'tokens', t.part || t.token) || B.tokens.doc; return { root, h: guard('token', () => T0.build(ctx(root), t.opt || {})) }; };
      const build = s => {
        const np = 1 + (pl && scn === s ? pl.count : plan(def, s).count), c = { toks: [], routes: [], emit: [], tags: [], props: [] };
        for (let j = 0; j < np; j++) c.toks.push(s.token ? token(s.token, true) : null);
        /* what the token is told from each step on: the token's own opt, then every step's set in turn */
        const keys = {}, first = Object.assign({}, s.token && s.token.opt);
        s.steps.forEach(x => { for (const k in x.set || {}) if (!(k in first)) keys[k] = null; });
        let acc = Object.assign(keys, first);
        s.steps.forEach((x, i) => {
          const at = stn[x.at] || order[0];
          c.routes.push(routeOf(i ? stn[s.steps[i - 1].at] || order[0] : null, at));
          c.props.push(Object.assign({ step: i, steps: s.steps.length, done: false }, acc));
          acc = Object.assign({}, acc, x.set);
        });
        c.props.push(Object.assign({ step: s.steps.length - 1, steps: s.steps.length, done: true }, acc));
        for (let j = 0; j < np; j++) c.emit.push(s.steps.map(x => (x.emit || []).map(e => {
          const f = stn[x.at] || order[0], to = stn[e.to] || f, pts = curve([f.work[0], f.work[1] + .3, f.work[2]], [to.top[0], to.top[1] - .3, to.top[2]], liftOf(e.kind) || .9);
          const o = Object.assign(token(e, true), { pa: path(pts), to, on: false, pos: [0, 0, 0], line: null });
          if (!j) { const sg = []; for (let q = 0; q < 14; q += 2) sg.push(pts[q][0], pts[q][1], pts[q][2], pts[q + 1][0], pts[q + 1][1], pts[q + 1][2]); o.line = v.lines(sg, { color: 'signal', width: 1.5, alpha: 0 }); c.tags.push(o); }
          return o;
        })));
        while (hub && def.ducts !== false && pulses.length < np) pulses.push(bead());
        return c;
      };
      let cur = null;
      const prod = [], api3 = { stn, tok: { on: false, pos: [0, 0, 0], tag: [0, 0, 0] }, em: [], prod, movers, look: lookAt, aim: frameUp };
      api3.kit = { dur: (at, act) => clamp(+(((stn[at] || {}).acts || {})[act] || {}).dur || .6, .2, 6), route: i => cur.routes[i], fly: (i, j) => clamp(cur.emit[0][i][j].pa.len / 3.2, .8, 1.7) };
      api3.scenario = s => {
        if (cur) { cur.toks.forEach(t => { if (t) t.root.visible = false; }); cur.emit.forEach(l => l.forEach(q => q.forEach(e => { e.root.visible = false; if (e.line) e.line.alpha = 0; }))); }
        cur = sets[s.id] || (sets[s.id] = build(s));
        api3.em = cur.tags;
        pulses.forEach(p => { p.visible = false; });
        prod.forEach(q => { q.si = -1; });
        order.forEach(o => { o.gv = -1; });
      };
      const cs = { glow: {} };
      api3.apply = (s, vt) => {
        const steps = scn.steps, n2 = steps.length, np = cur.toks.length, tot = pl.total, tk = api3.tok;
        order.forEach(o => { o.act = null; o.pri = 1e9; o.who = -1; o.g = 0; });
        movers.forEach(m => { m.u = 0; m.w = 1e9; });
        /* where every product is in its own time: followers first, so the hero has the last word */
        for (let j = np - 1; j >= 0; j--) {
          const q = prod[j] || (prod[j] = { s: {}, st: null, t: 0, pos: [0, 0, 0], si: -1 }), tj = q.t = j ? wrap(s.t - j * pl.gap, tot) : s.t, sj = q.st = j ? stateAt(pl, tj, q.s) : s;
          /* each station shows the latest act that has started on it; while the hero works there it is the hero's */
          for (let i = 0; i <= sj.step; i++) {
            const o = stn[steps[i].at], on2 = i === sj.step && sj.phase === 'act';
            if (!o || (i === sj.step && sj.phase === 'travel')) continue;
            const pri = on2 && !j ? -1 : tj - pl.steps[i].ta;
            if (pri <= o.pri) { o.pri = pri; o.act = o.acts[steps[i].act] || o.acts.rest || REST_ACT; o.k = on2 ? sj.k : 1; o.who = on2 ? j : -1; }
          }
          const here = stn[steps[sj.step].at];
          if (here && !sj.done) here.g = Math.max(here.g, (j ? .45 : 1) * (sj.phase === 'travel' ? clamp((sj.u - .7) / .3, 0, 1) : sj.phase === 'act' ? 1 : 1 - sj.x));
          for (let a = 0; a < pl.uses.length; a++) { const us = pl.uses[a], du = tj - us.t; if (du >= 0 && du < us.m.dur && (!j || du < us.m.w)) { us.m.u = du / us.m.dur; us.m.w = j ? du : -1; } }
        }
        order.forEach(o => {
          o.ride = null;
          if (o.last && o.last !== o.act) { o.last.run(0); o.lk = -1; }
          if (o.act && (o.act !== o.last || o.k !== o.lk || o.who >= 0)) { o.ride = o.act.run(o.k) || null; o.lk = o.k; }
          o.last = o.act;
        });
        /* the products, what they emit, and their signal to the hub */
        for (let j = 0; j < np; j++) {
          const q = prod[j], sj = q.st, tj = q.t, t = cur.toks[j], w = pl.steps[sj.step], here = stn[steps[sj.step].at] || order[0], pos = q.pos;
          if (sj.done) copy3(pos, here.out);
          else if (sj.phase === 'travel') {
            const ps = w.r.pieces, tt = tj - w.t0;
            let pc = ps[0];
            for (let a = 1; a < ps.length && tt >= ps[a].off; a++) pc = ps[a];
            const f = clamp((tt - pc.off) / pc.d, 0, 1);
            if (pc.m) { const u = f * pc.m.rel, p = pc.m.h.move(u); pc.m.lu = u; copy3(pos, p && p.length > 2 ? p : f < .5 ? pc.from : pc.to); }
            else along(pc.pa, ease(f), pos);
          } else if (sj.phase === 'act') copy3(pos, here.work);
          else { const e = ease(sj.x), a = here.work, b = here.out; pos[0] = a[0] + (b[0] - a[0]) * e; pos[1] = a[1] + (b[1] - a[1]) * e; pos[2] = a[2] + (b[2] - a[2]) * e; }
          if (!j) { tk.on = !!t; copy3(tk.tag, pos); tk.tag[1] += t && t.h.top || .5; }
          if (t) {
            const ride = here.who === j ? here.ride : null, show = Math.min(!sj.step && sj.phase === 'travel' ? ease(sj.u) : 1, clamp((tot - tj) / .4, 0, 1)), r = t.root, si = sj.done ? n2 : sj.phase === 'exit' || (sj.phase === 'act' && sj.k >= .5) ? sj.step + 1 : sj.step;
            r.visible = show > .001;
            r.pos[0] = pos[0]; r.pos[1] = pos[1] + (ride && +ride.y || 0); r.pos[2] = pos[2];
            r.rot[1] = ride && +ride.yaw || 0;
            r.scale[0] = r.scale[1] = r.scale[2] = Math.max(.001, show * (ride && ride.scale != null ? ride.scale : 1));
            if (t.h.set && q.si !== si) { q.si = si; t.h.set(cur.props[si]); }
          }
          const em = cur.emit[j];
          for (let i = 0; i < n2; i++) for (let a = 0; a < em[i].length; a++) {
            const e = em[i][a], ew = pl.steps[i].emit[a], f = (tj - ew.t0) / (ew.t1 - ew.t0), gone = (tj - ew.t1) / .3;
            e.on = f >= 0 && gone < 1;
            e.root.visible = e.on;
            if (e.line) e.line.alpha = f > 0 && f < 1 ? .7 * Math.sin(Math.PI * f) : 0;
            if (!e.on) continue;
            along(e.pa, ease(clamp(f, 0, 1)), e.pos);
            copy3(e.root.pos, e.pos);
            e.root.scale[0] = e.root.scale[1] = e.root.scale[2] = Math.max(.001, f < .15 ? f / .15 : gone > 0 ? 1 - gone : 1);
            if (f > .85) e.to.g = Math.max(e.to.g, (j ? .5 : 1) * (1 - clamp(gone, 0, 1)));
          }
          if (hub) {
            const dt = tj - w.ta, pu = pulses[j], fly = !!pu && w.pd > 0 && !!here.duct && dt >= 0 && dt < w.pd, f = (tj - w.lit) / .5;
            if (pu) { pu.visible = fly; if (fly) along(here.duct, dt / w.pd, pu.pos); }
            if (f >= 0 && f < 1) hub.g = Math.max(hub.g, (j ? .6 : 1) * (1 - f));
          }
        }
        /* a mover is posed by the product that uses it; at rest it stands in its home pose */
        movers.forEach(m => { if (m.u !== m.lu) { m.h.move(m.u); m.lu = m.u; } if (m.h.idle) m.h.idle(vt); });
        order.forEach(o => {
          cs.glow[o.id] = o.g;
          if (Math.abs(o.g - o.gv) >= .01 || (!o.g && o.gv)) { o.gv = o.g; if (o.h.glow) o.h.glow(o.g); else o.nodes.forEach(nd => { nd.glowTo = o.g * .3; }); }
          if (o.h.idle) o.h.idle(vt);
        });
        ticks.forEach(h => h.tick(vt));
        if (cu && cu.update) { cs.t = s.t; cs.clock = vt; cs.step = s.step; cs.steps = n2; cs.at = steps[s.step].at; cs.act = steps[s.step].act; cs.phase = s.phase; cs.k = s.k; cs.u = s.u; cs.done = s.done; cs.progress = clamp(s.t / pl.end, 0, 1); cs.token = prod[0].pos; cs.scenario = scn.id; cu.update(cs); }
      };
      return api3;
    }
    function build3d() {
      g3 = make3d();
      g3.scenario(scn);
      replan();
      if (pin != null) T = clamp(pin, 0, pl.total - .01);
      view.onFrame((dt, vt) => {
        const now = performance.now(), raw = last ? now - last : 0, go2 = run();
        last = go2 ? now : 0;
        if (go2 && raw) { advance(Math.min(raw, 100) / 1000); meter(raw); }
        frames++; vclock = vt;
        stateAt(pl, T, st);
        g3.apply(st, vt);
        hud(st); ping();
        if (!shown) { shown = true; fig.classList.add('is-live'); sig = ''; refresh(); }
        if (!queued) { queued = true; (window.queueMicrotask || setTimeout)(place); }
        return go2;
      });
      view.on('pick', (nd, e) => {
        let id = nd && nd.data, best = 34;
        if (!id && e) { const r = ui.view.getBoundingClientRect(); def.stations.forEach(s => { const p = view.project(g3.stn[s.id].top), d = Math.hypot(p.x - (e.clientX - r.left), p.y + 20 - (e.clientY - r.top)); if (d < best) { best = d; id = s.id; } }); }
        focus(id && id !== sheetId && ix[id] != null ? id : null);
      });
      view.on('motion', () => { if (calm()) seek(stillAt(st.step)); refresh(); drive(); });
      on(view.canvas, 'webglcontextlost', () => { lost = true; refresh(); drive(); invalidate(); });
      on(view.canvas, 'webglcontextrestored', () => { lost = host.classList.contains('s3d-nogl'); sig = ''; refresh(); drive(); invalidate(); });
    }
    function drop3d() {
      const v = view;
      view = g3 = null; shown = lost = false; last = 0; home = null;
      fig.classList.remove('is-live');
      if (v) { let x = null; try { x = v.gl.getExtension('WEBGL_lose_context'); } catch (_) {} try { v.dispose(); } catch (_) {} if (x) try { x.loseContext(); } catch (_) {} }
      if (host) host.remove();
      host = null; sig = '';
    }
    function ensure3d() {
      if (g3 || building || failed || stopped) return;
      if (opt.nogl != null || !window.WebGLRenderingContext) { failed = true; error = 'WebGL unavailable'; refresh(); return; }
      building = true; refresh();
      deps().then(() => fetchAll(def))
        .then(() => new Promise(r => { if (window.requestIdleCallback) requestIdleCallback(r, { timeout: 900 }); else setTimeout(r, 40); }))
        .then(() => { if (!stopped) build3d(); })
        .catch(err => { error = String(err && err.message || err); failed = true; drop3d(); if (window.console) console.warn('stage: 3D view', err); })
        .then(() => { building = false; if (stopped) return; if (failed) { pl = null; replan(); } if (quiet() && pl) T = stillAt(stateAt(pl, T, st).step); refresh(); drive(); invalidate(); });
    }
    function meter(raw) {
      frameMs += (raw - frameMs) * (frameMs ? .1 : 1);
      if (skip) { skip--; return; }
      acc += raw;
      if (++cnt < 24) return;
      const avg = acc / cnt;
      acc = cnt = 0;
      /* sap3d lowers the resolution and then drops the shadow pass by itself; a device that
         is slower still gets the shadows off at once, and then one still frame per step */
      if (avg > 110 && view.shadows) view.shadows = false;
      else if (avg > 58 && !view.shadows) { still = true; seek(stillAt(st.step)); refresh(); }
    }

    /* --------------------------------------------------------------- playback */
    function replan() {
      const old = pl, i = old ? stateAt(old, T, st).step : 0, a = old && old.steps[i];
      pl = plan(def, scn, g3 ? g3.kit : null);
      /* the same place in the same step, whatever the new durations are */
      if (old) { const b = pl.steps[i]; T = clamp(T >= old.end ? pl.end + (T - old.end) : b.t0 + (T - a.t0) / (a.t1 - a.t0) * (b.t1 - b.t0), 0, pl.total - .01); }
      seen.i = -2;
    }
    function advance(dt) { T += dt; if (T >= pl.total) { T -= pl.total; loops++; } }
    function render() { stateAt(pl, T, st); hud(st); ping(); }
    function invalidate() {
      if (stopped || !pl) return;
      if (live()) view.frame(); else { render(); place(); }
    }
    /* without a live view the steps advance on a timer */
    function drive() {
      const need = run() && !(g3 && !lost && view._visible);
      if (need && !timer) { flatLast = performance.now(); timer = setInterval(() => { const now = performance.now(); if (!run() || (g3 && !lost && view._visible)) { drive(); return; } advance(Math.min(now - flatLast, 400) / 1000); flatLast = now; render(); place(); }, 160); }
      else if (!need && timer) { clearInterval(timer); timer = 0; }
      if (live()) { last = 0; view.frame(); }
    }
    function refresh() {
      if (stopped || !ui) return;
      const q = quiet(), w = wait(), going = playing && !q && !w;
      name(ui.playB, q ? L.next : going ? L.pause : L.play, q ? 'next' : going ? 'pause' : 'play');
      if (q) ui.playB.removeAttribute('aria-pressed'); else ui.playB.setAttribute('aria-pressed', String(going));
      ui.playB.setAttribute('aria-busy', String(building));
      ui.tagsB.setAttribute('aria-pressed', String(pills));
      ui.start.hidden = !w || q;
      fig.classList.toggle('is-flat', failed);
      fig.classList.toggle('is-wait', w);
      fig.classList.toggle('is-busy', building);
      fig.classList.toggle('is-calm', q);
      fig.dataset.state = state();
    }
    const state = () => !def ? (booted && !failed ? 'loading' : 'idle') : building ? 'loading' : !has3d() ? 'flat' : quiet() ? 'still' : playing ? 'running' : 'paused';
    function resume() {
      if (stopped || !def) return;
      if (!g3 && near && !wait()) ensure3d();
      refresh(); drive();
    }
    function play() {
      if (stopped || !def) return;
      armed = true; pin = null;
      if (!quiet()) playing = true;
      if (st.done) { T = 0; loops++; }
      resume(); invalidate();
    }
    function pause() { playing = false; refresh(); drive(); invalidate(); }
    function seek(t) {
      if (!pl || !Number.isFinite(+t)) return;
      T = clamp(+t, 0, pl.total - .01);
      last = 0; pin = null;
      invalidate();
    }
    /* to step i: its start while playing, its still frame otherwise */
    function go(i) {
      if (!pl) return;
      i = clamp(Math.round(i), 0, pl.steps.length - 1);
      seek(playing && !quiet() && !wait() ? pl.steps[i].t0 : stillAt(i));
    }
    function step(d) {
      if (!pl) return;
      const n = pl.steps.length, s = stateAt(pl, T, st);
      if (s.done) { if (d > 0) go(0); else go(n - 1); }
      else if (d > 0 && s.step === n - 1) seek(pl.end);
      else go(s.step + d);
    }
    function choose(v, hold) {
      if (!def) return;
      const i = typeof v === 'number' ? v : def.scenarios.findIndex(s => s.id === v);
      if (i < 0 || i >= def.scenarios.length) return;
      focus(null);
      sc = i; scn = def.scenarios[i]; pin = null; loops = 1;
      renderScenario();
      if (g3) g3.scenario(scn);
      pl = null; replan();
      T = 0; seen.i = -2;
      if (g3) g3.aim(false);
      if (!hold && !quiet() && !wait()) playing = true;
      if (quiet() || !playing) T = stillAt(0);
      refresh(); drive(); invalidate();
    }
    function goHome() { clearTimeout(homeTimer); if (live() && home) homeTimer = setTimeout(() => { if (live() && home) view.setCamera({ yaw: home.yaw, pitch: home.pitch }); }, 2200); }

    /* ------------------------------------------------------------ environment */
    function boot() {
      if (booted || stopped) return;
      booted = true;
      fig.dataset.state = 'loading';
      load('scenes/' + key + '.js' + ver, () => !!scenes[key]).then(() => {
        if (stopped) return;
        def = scenes[key];
        const pad = Math.min(10, +opt.pad || 0), all = def.scenarios;
        if (pad > all.length) def = Object.assign({}, def, { scenarios: Array.from({ length: pad }, (_, i) => i < all.length ? all[i] : Object.assign({}, all[i % all.length], { id: all[i % all.length].id + '-' + i })) });
        buildUi();
        fig.classList.add('is-ready'); fig.classList.toggle('st-pills', pills);
        choose(opt.scenario ? Math.max(0, def.scenarios.findIndex(s => s.id === opt.scenario)) : 0, true);
        if (opt.t) { pin = +opt.t || 0; T = clamp(pin, 0, pl.total - .01); }
        resume(); invalidate();
      }).catch(err => { error = String(err && err.message || err); failed = true; def = pl = null; strip(); fig.classList.add('is-off'); fig.dataset.state = 'idle'; if (window.console) console.warn('stage: ' + key, err); });
    }
    const themeWatch = new MutationObserver(() => { if (themed && g3) { drop3d(); themed = false; ensure3d(); } else invalidate(); });
    themeWatch.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    on(calmQ, 'change', () => { if (pl && calm()) T = stillAt(stateAt(pl, T, st).step); refresh(); drive(); invalidate(); });
    on(doc, 'visibilitychange', () => { refresh(); drive(); });
    on(window, 'pagehide', e => { if (e.persisted) { cached = true; drive(); } else dispose(); });
    on(window, 'pageshow', e => { if (e.persisted) { cached = false; drive(); } });
    if (window.IntersectionObserver) {
      seer = new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (def) { refresh(); drive(); } });
      seer.observe(fig);
      scout = new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; if (near) { boot(); resume(); } }, { rootMargin: '400px' });
      scout.observe(fig);
    } else boot();

    function strip() {
      fig.querySelectorAll('.stage-top, .stage-main, .stage-side, .stage-result').forEach(n => n.remove());
      const fb = fig.querySelector('.stage-fallback');
      if (fb) fb.hidden = false;
      ui = null;
      fig.classList.remove('is-ready', 'is-live', 'is-flat', 'is-wide', 'is-vwide', 'is-slim', 'is-many', 'is-focus', 'st-pills', 'is-wait', 'is-busy', 'is-calm', 'is-done');
    }
    function dispose() {
      if (stopped) return;
      clearInterval(timer); clearTimeout(homeTimer); clearTimeout(copyTimer);
      drop3d();
      stopped = true;
      ac.abort();
      themeWatch.disconnect();
      if (seer) seer.disconnect();
      if (scout) scout.disconnect();
      [sizer, eye].forEach(o => { if (o) o.disconnect(); });
      strip();
      fig.dataset.state = 'stopped';
      mounted.delete(fig);
      const i = instances.indexOf(inst);
      if (i >= 0) instances.splice(i, 1);
    }
    const inst = {
      figure: fig, play, pause, seek, dispose,
      step(n) { if (n == null) step(1); else go(n); }, next: step,
      scenario(id) { if (id != null) choose(id); return scn ? scn.id : null; },
      tags: setPills, focus,
      /* where every product is at t (default: now), for tests: the same t always gives the same answer */
      probe(t) {
        if (!g3 || !pl) return null;
        if (t != null) seek(t);
        g3.apply(stateAt(pl, T, st), vclock);
        return { t: +T.toFixed(4), products: g3.prod.map(q => q.pos.map(x => +x.toFixed(4))), steps: g3.prod.map(q => q.st ? q.st.step : -1), phases: g3.prod.map(q => q.st ? q.st.phase : ''), movers: g3.movers.map(m => +m.u.toFixed(4)) };
      },
      stats() {
        let draws = 0, tris = 0;
        const vis = nd => nd.visible && (!nd.parent || vis(nd.parent));
        if (view) { view.nodes.forEach(nd => { if (nd.geo && vis(nd)) { draws++; tris += nd.gpu.n / 3; } }); view.lineSets.forEach(l => { if (l.visible && l.alpha > 0 && l.n && (!l.parent || vis(l.parent))) draws++; }); }
        const q = !view ? 0 : still ? 3 : !view.shadows ? 2 : view._dpr < Math.min(window.devicePixelRatio || 1, view._cssW < 540 ? 1.5 : 1.75, Math.sqrt(1750000 / Math.max(1, view._cssW * view._cssH))) - .01 ? 1 : 0;
        return { state: fig.dataset.state, running: run(), visible, scenario: scn ? scn.id : null, step: pl ? stateAt(pl, T, st).step : 0, t: +T.toFixed(3), frames, frameMs: +frameMs.toFixed(2), quality: q,
          lite: lite(), calm: calm(), failed, error, done: !!st.done, phase: st.phase, end: pl ? +pl.end.toFixed(3) : 0, total: pl ? +pl.total.toFixed(3) : 0, world: def ? listOf(def).join('+') : null, draws, triangles: Math.round(tris),
          loop: !!(view && view._raf) || !!timer, loops, products: pl ? pl.count + 1 : 0, gap: pl ? +pl.gap.toFixed(3) : 0, hub: def && def.hub || null, focus: sheetId, fill: +fill.toFixed(3) };
      }
    };
    mounted.set(fig, inst);
    instances.push(inst);
    fig.dataset.state = 'idle';
    return inst;
  }

  const api = window.CKStage = {
    version: '1.1.0', scenes, worlds, kits, instances, mount, plan, stateAt, find,
    define(key, def) { scenes[key] = def; },
    world(nm, w) { worlds[nm] = w; },
    kit(nm, k) { kits[nm] = k; },
    util: { load, deps, fetchAll, names, frame, fit, project, arcPt, ease, clamp, merge }
  };

  /* ------------------------------------------------------------ world: basic */
  api.world('basic', (function () {
    const D = .62, sin = Math.sin, PI = Math.PI;
    let seq = 0;
    const lit = (n, v) => { n.glow = n.glowTo = v; };
    /* foot with four bolts and the lamp mast, tapered body, deck cap (its top is the deck): three meshes,
       the lamp, and the beacon that turns on the mast while the station idles. x adds pieces to each of the
       three, so a whole station stays at seven to nine draw calls. */
    function body(c, o, w, d, lampAt, x) {
      const g = c.geo, v = c.view, r = c.root, bx = w / 2 - .11, bz = d / 2 - .11, bolt = g.cyl(.045, .05, 8), cup = g.cyl(.036, .05, 10), ph = seq++ * 1.7;
      v.add(merge([[g.box(w, .08, d), [0, .04, 0]], [bolt, [bx, .1, bz]], [bolt, [-bx, .1, bz]], [bolt, [bx, .1, -bz]], [bolt, [-bx, .1, -bz]],
        [g.cyl(.03, lampAt[1] - D, 8), [lampAt[0], (lampAt[1] + D) / 2, lampAt[2]]]].concat(x.dark || [])), { parent: r, color: 'steelDark' });
      v.add(merge([[g.frustum(w - .14, d - .14, w - .34, d - .34, .42), [0, .29, 0]]].concat(x.steel || [])), { parent: r, color: 'steel' });
      v.add(merge([[g.box(w - .24, .12, d - .24), [0, D - .06, 0]]].concat(x.cap || [])), { parent: r, color: o.color || 'navy' });
      const lamp = v.add(g.cyl(.07, .1, 14), { parent: r, pos: lampAt, color: 'signal', edge: false });
      const vane = v.add(merge([[g.box(.3, .016, .028), [0, 0, 0]], [cup, [.15, 0, 0]], [cup, [-.15, 0, 0]]]), { parent: r, pos: [lampAt[0], lampAt[1] + .09, lampAt[2]], color: 'brass', cast: false });
      return { lamp, idle(t) { vane.rot[1] = t * 1.4 + ph; } };
    }
    const rest = { dur: .6, run() {} }, io = top => ({ in: [-.7, D, 0], work: [0, D, 0], out: [.7, D, 0], top });
    const parts = {
      plinth: { size: [1.4, 1.6, 1.4], build(c, o) {
        const g = c.geo, v = c.view, r = c.root, K = body(c, o, 1.4, 1.4, [-.48, 1.3, -.48], {}), lamp = K.lamp;
        const tt = v.group({ parent: r, pos: [0, D, 0] });
        v.add(g.cyl(.44, .06, 36), { parent: tt, pos: [0, .03, 0], color: 'brass' });
        v.add(g.box(.09, .014, .26), { parent: tt, pos: [0, .066, .28], color: 'steelDark', edge: false, cast: false });
        const ring = v.add(g.ring(.56, .5, .02, 44), { parent: r, pos: [0, D + .01, 0], color: 'signal', edge: false, cast: false });
        const a = io([0, 1.7, 0]);
        a.work = [0, D + .06, 0];
        return { anchors: a, idle: K.idle, glow(x) { lit(lamp, x); lit(ring, x * .7); },
          acts: { rest, spin: { dur: 1.5, run(k) { const y = sin(k * PI) * .1, t = ease(k) * TAU; tt.rot[1] = t; tt.pos[1] = D + y; return { yaw: t, y }; } },
            pulse: { dur: 1.1, run(k) { const p = sin(k * TAU) ** 2; ring.scale[0] = ring.scale[2] = 1 + p * .18; lit(ring, .7 + p * .3); lit(lamp, 1); } } } };
      } },
      press: { size: [1.4, 2.2, 1.3], build(c, o) {
        const g = c.geo, v = c.view, r = c.root, col = g.cyl(.06, 1.34, 12);
        const K = body(c, o, 1.4, 1.3, [0, 2.08, -.42], { steel: [[col, [-.5, 1.29, -.42]], [col, [.5, 1.29, -.42]]], cap: [[g.box(1.26, .2, .92), [0, 1.98, -.14]]] }), lamp = K.lamp;
        const ram = v.group({ parent: r, pos: [0, 1.56, 0] });
        v.add(g.cyl(.07, .7, 12), { parent: ram, pos: [0, .2, 0], color: 'steel' });
        v.add(g.box(.6, .14, .46), { parent: ram, pos: [0, -.2, 0], color: 'brass' });
        const drop = x => { ram.pos[1] = 1.56 - x * .58; };
        return { anchors: io([0, 2.34, 0]), idle: K.idle, glow(x) { lit(lamp, x); },
          acts: { rest, stamp: { dur: 1.1, run(k) { drop(k < .4 ? ease(k / .4) : k < .6 ? 1 : 1 - ease((k - .6) / .4)); } }, hold: { dur: .9, run(k) { drop(ease(k)); } } } };
      } },
      gate: { size: [1.4, 2.05, 1.3], build(c, o) {
        const g = c.geo, v = c.view, r = c.root, post = g.box(.1, 1.1, .1);
        const K = body(c, o, 1.4, 1.3, [0, 1.9, 0], { dark: [[g.box(.12, .38, .12), [.46, .81, -.5]]], steel: [[post, [0, 1.17, .52]], [post, [0, 1.17, -.52]]], cap: [[g.box(.2, .14, 1.2), [0, 1.79, 0]]] }), lamp = K.lamp;
        const bar = v.add(g.box(.04, .04, .92), { parent: r, pos: [0, 1.64, 0], color: 'signal', edge: false, cast: false });
        const arm = v.group({ parent: r, pos: [.46, .98, -.5] });
        v.add(g.box(.06, .06, .96), { parent: arm, pos: [0, 0, .48], color: 'brass' });
        return { anchors: io([0, 2.12, 0]), idle: K.idle, glow(x) { lit(lamp, x); },
          acts: { rest, scan: { dur: 1.2, run(k) { bar.pos[1] = 1.64 - sin(k * PI) * .84; lit(bar, sin(k * PI)); } },
            open: { dur: .9, run(k) { arm.rot[0] = -ease(k) * 1.3; } },
            block: { dur: 1, run(k) { lamp.color = k > .02 ? 'danger' : 'signal'; arm.rot[0] = -Math.abs(sin(k * PI * 5)) * .09 * (1 - k); lit(lamp, k > .02 ? 1 : 0); } } } };
      } },
      stack: { size: [1.4, 2, 1.4], build(c, o) {
        const g = c.geo, v = c.view, r = c.root, n = clamp(o.slabs || 4, 2, 5), slab = g.box(.94, .17, .5), top = D + .16 + n * .21;
        const K = body(c, o, 1.4, 1.4, [.56, top + .04, -.56], { dark: [[g.box(1.04, .05, .58), [0, D + .025, -.3]]] }), lamp = K.lamp;
        const slabs = [];
        for (let i = 0; i < n; i++) slabs.push(v.add(slab, { parent: r, pos: [0, D + .15 + i * .21, -.3], color: i === n - 1 ? 'brass' : i % 2 ? 'steel' : o.color || 'navy' }));
        const a = io([0, top + .3, -.3]);
        a.work = [0, D, .3];
        return { anchors: a, idle: K.idle, glow(x) { lit(lamp, x); },
          acts: { rest, file: { dur: 1.2, run(k) { const s = slabs[n - 1], e = sin(k * PI); s.pos[1] = D + .15 + (n - 1) * .21 + e * .26; s.pos[2] = -.3 + e * .2; s.rot[0] = e * .28; } },
            fan: { dur: 1.3, run(k) { const e = sin(k * PI); slabs.forEach((s, i) => { s.pos[1] = D + .15 + i * (.21 + e * .1); }); } },
            count: { dur: 1.3, run(k) { slabs.forEach((s, i) => lit(s, k > 0 && k < 1 ? clamp(1 - Math.abs(k * (n + 1) - i - 1) * 1.2, 0, 1) : 0)); } } } };
      } },
      /* the hub: a console deck with a screen tower behind it */
      core: { size: [1.4, 2.1, 1.4], build(c, o) {
        const g = c.geo, v = c.view, r = c.root, ph = seq * .9, Z = -.2, base = [.2, .3, .24];
        const K = body(c, o, 1.4, 1.4, [.42, 1.9, -.42], { dark: [[g.box(.9, .62, .03), [0, 1.36, Z]], [g.box(1.1, .05, .5), [0, D + .025, -.42]]], cap: [[g.box(1.06, 1.2, .4), [0, D + .6, -.42]]], steel: [[g.box(1.12, .05, .46), [0, D + 1.225, -.42]]] }), lamp = K.lamp;
        const bar = merge([[g.box(.17, 1, .012), [0, .5, 0]]]), bars = base.map((h, i) => { const b = v.add(bar, { parent: r, pos: [(i - 1) * .26, 1.1, Z + .022], scale: [1, h, 1], color: 'signal', edge: false, cast: false }); lit(b, .5); return b; });
        const leds = v.add(merge([-2, -1, 0, 1, 2].map(i => [g.box(.07, .035, .012), [i * .17, 0, 0]])), { parent: r, pos: [0, .96, Z - .012], color: 'gold', edge: false, cast: false });
        const scan = v.add(g.box(.86, .016, .012), { parent: r, pos: [0, 1.64, Z + .03], color: 'signal', edge: false, cast: false });
        const ring = v.add(g.ring(.36, .31, .02, 40), { parent: r, pos: [0, D + .01, .2], color: 'signal', edge: false, cast: false });
        const a = io([0, 2.16, -.42]);
        a.work = [0, D, .2];
        return { anchors: a, idle(t) { K.idle(t); lit(leds, .35 + .5 * (sin(t * 2.6 + ph) > .2 ? 1 : 0)); }, glow(x) { lit(lamp, x); lit(ring, x * .8); lit(scan, .3 + x * .7); },
          acts: { rest, sync: { dur: 1.4, run(k) { bars.forEach((b, i) => { b.scale[1] = base[i] + .24 * sin(PI * clamp(k * 3 - i * .8, 0, 1)); }); } },
            post: { dur: 1.2, run(k) { const e = sin(k * PI); scan.pos[1] = 1.64 - e * .54; ring.scale[0] = ring.scale[2] = 1 + e * .16; lit(ring, e); } } } };
      } }
    };
    return {
      deck: D,
      bed(c, def) {
        const g = c.geo, v = c.view, pads = [];
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        (def.stations || []).forEach(s => { const a = s.at; if (!a) return; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); pads.push([g.box(1.56, .012, 1.56), [a[0], .006, a[1]]]); });
        if (x0 > x1) { x0 = z0 = -2; x1 = z1 = 2; }
        const w = Math.min(12, x1 - x0 + 2.6), d = Math.min(7, z1 - z0 + 2.6), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        v.add(g.box(w, .1, d), { parent: c.root, pos: [cx, -.05, cz], color: 'surface2', metal: .1, rough: .7 });
        v.add(g.box(w + .16, .06, d + .16), { parent: c.root, pos: [cx, -.13, cz], color: 'steelDark' });
        if (pads.length) v.add(merge(pads), { parent: c.root, color: 'steel', cast: false });
        v.lines([cx - w / 2 + .2, .006, cz + d / 2 - .2, cx + w / 2 - .2, .006, cz + d / 2 - .2, cx - w / 2 + .2, .006, cz - d / 2 + .2, cx + w / 2 - .2, .006, cz - d / 2 + .2], { parent: c.root, color: 'accent', width: 1.2, alpha: .35 });
        return { size: [w, d] };
      },
      parts,
      tokens: {
        doc: { build(c, o) { const g = c.geo, v = c.view; lit(v.add(g.box(.5, .04, .38), { parent: c.root, pos: [0, .02, 0], color: 'paper' }), .18); v.add(g.box(.5, .012, .09), { parent: c.root, pos: [0, .046, -.14], color: o.color || 'navy', edge: false, cast: false }); return { top: .42, set() {} }; } },
        box: { build(c, o) { const g = c.geo, v = c.view; v.add(g.box(.34, .28, .34), { parent: c.root, pos: [0, .14, 0], color: o.color || 'brass' }); v.add(g.box(.36, .06, .36), { parent: c.root, pos: [0, .14, 0], color: 'steelDark' }); return { top: .62, set() {} }; } },
        coin: { build(c, o) { const g = c.geo, v = c.view; lit(v.add(g.cyl(.19, .06, 28), { parent: c.root, pos: [0, .03, 0], color: o.color || 'gold' }), .2); v.add(g.ring(.15, .11, .012, 28), { parent: c.root, pos: [0, .066, 0], color: 'brass', edge: false, cast: false }); return { top: .4, set() {} }; } }
      },
      tracks: {
        /* one straight run per pair of points: bed, rails on legs, and three marks as one mesh that slides a third of the run */
        belt: { build(c, pts, o) {
          const g = c.geo, v = c.view, runs = [];
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), y = a[1];
            if (len < .12) continue;
            const r = v.group({ parent: c.root, pos: [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2], rot: [0, Math.atan2(-dz, dx), 0] }), rail = g.box(len, .07, .04), leg = g.box(.06, y - .07, .06), lx = Math.max(0, len / 2 - .12), ly = (y - .07) / 2, mark = g.box(.05, .008, .32);
            v.add(g.box(len, .05, .46), { parent: r, pos: [0, y - .035, 0], color: 'steelDark', metal: 0, rough: .85 });
            v.add(merge([[rail, [0, y - .02, .25]], [rail, [0, y - .02, -.25]], [leg, [lx, ly, .2]], [leg, [lx, ly, -.2]], [leg, [-lx, ly, .2]], [leg, [-lx, ly, -.2]]]), { parent: r, color: 'steel' });
            runs.push({ len, n: v.add(merge([0, 1, 2].map(q => [mark, [q * len / 3 - len / 2, 0, 0]])), { parent: r, pos: [0, y - .006, 0], color: o.color || 'signal', edge: false, cast: false }) });
          }
          const tick = t => runs.forEach(r => { r.n.pos[0] = (t * .5) % (r.len / 3); });
          tick(0);
          return { tick };
        } },
        air: { lift: .9, build(c, pts, o) {
          const g = c.geo, v = c.view, a = pts[0], b = pts[pts.length - 1], seg = [], cap = g.cyl(.07, .04, 14);
          for (let i = 0; i < 22; i += 2) { const p = arcPt(a, b, .9, i / 22), q = arcPt(a, b, .9, (i + 1) / 22); seg.push(p[0], p[1], p[2], q[0], q[1], q[2]); }
          const ls = v.lines(seg, { parent: c.root, color: o.color || 'signal', width: 1.6, alpha: .7 });
          v.add(merge([[cap, a], [cap, b]]), { parent: c.root, color: 'brass' });
          return { tick(t) { ls.alpha = .5 + .25 * sin(t * 3); } };
        } }
      },
      customs: {},
      spare: { parts: { controller: parts.core } }
    };
  })());

  const auto = () => doc.querySelectorAll('figure.ck-stage[data-stage]').forEach(f => mount(f));
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', auto, { once: true }); else auto();
})();
