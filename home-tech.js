/* Home only: tech journey, agent crew and the arrival stage.
   The page reads in full without this file; it adds selection, playback,
   pointer depth and the particles of the gate. No storage, no network. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const plain = matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const calm = () => reduce.matches || plain.matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (tag, cls, text) => { const n = d.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';

  /* ── Tech journey ─────────────────────────────────────────────────────
     Six stations on one route. Wide: the route is a curve drawn through the
     logos, a light travels to the open station and its panel hangs below.
     Narrow: the route runs downwards and each station opens in place.
     The calendar under it is the same six stops at true scale. */
  function journey(host) {
    const route = host.querySelector('.tj-route');
    const svg = host.querySelector('.tj-path');
    const stops = [...host.querySelectorAll('.tj-stop')];
    const panels = stops.map(s => d.getElementById(s.getAttribute('aria-controls')));
    if (!route || !svg || stops.length < 2 || panels.some(p => !p)) return;
    const NS = 'http://www.w3.org/2000/svg';
    const last = stops.length - 1;
    const two = n => String(n).padStart(2, '0');
    const listMode = () => getComputedStyle(route).getPropertyValue('--tj-mode').trim() === 'list';
    let current = -1, timer = 0, playing = false, touched = false;

    /* months since year 0, so spans can be compared and measured */
    const ym = s => { const p = s.split('-'); return p[0] * 12 + (p[1] - 1); };
    const today = new Date(), nowM = today.getFullYear() * 12 + today.getMonth();
    const spans = stops.map(s => {
      const from = ym(s.dataset.from), open = !s.dataset.to;
      return { from, to: open ? Math.max(nowM, from) : ym(s.dataset.to), open, lane: +s.dataset.lane || 0, name: s.dataset.short || '' };
    });
    const length = n => { const y = Math.floor(n / 12), m = n % 12; return [y ? y + ' yr' : '', m ? m + ' mo' : ''].filter(Boolean).join(' '); };
    const running = spans.find(s => s.open);
    if (running) host.querySelectorAll('[data-tj-now]').forEach(n => { n.textContent = length(running.to - running.from + 1); });

    stops.forEach((s, i) => { s.setAttribute('aria-expanded', 'false'); panels[i].setAttribute('role', 'region'); });
    panels.forEach(p => ['.tj-flow li', '.tj-facts div', '.tj-did ul li', '.tj-miles li'].forEach(q =>
      p.querySelectorAll(q).forEach((n, i) => n.style.setProperty('--i', i))));

    /* the drawn route */
    const mk = (tag, cls, attrs) => { const n = d.createElementNS(NS, tag); if (cls) n.setAttribute('class', cls); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
    const grad = mk('linearGradient', '', { id: 'tj-grad', gradientUnits: 'userSpaceOnUse', y1: 0, y2: 0 });
    grad.append(mk('stop', 'tj-g0', { offset: 0 }), mk('stop', 'tj-g1', { offset: 1 }));
    const defs = mk('defs'); defs.append(grad);
    const pBase = mk('path', 'tj-p-base'), pNext = mk('path', 'tj-p-next'), pGlow = mk('path', 'tj-p-glow');
    const pLit = mk('path', 'tj-p-lit', { stroke: 'url(#tj-grad)' });
    const pGlint = mk('path', 'tj-p-glint');
    const halo = mk('circle', 'tj-comet-halo', { r: 9 }), comet = mk('circle', 'tj-comet', { r: 5.5 });
    svg.append(defs, pBase, pNext, pGlow, pLit, pGlint, halo, comet);
    const legs = [...route.querySelectorAll('.tj-leg')].map(l => [l, stops.indexOf(l.nextElementSibling)]);
    let geo = null, pos = 0, raf = 0;

    function place(len) {
      if (!geo) return;
      pos = clamp(len, 0, geo.total);
      const off = (geo.total - pos).toFixed(1);
      pLit.style.strokeDashoffset = off; pGlow.style.strokeDashoffset = off;
      const p = pBase.getPointAtLength(pos);
      comet.setAttribute('cx', p.x.toFixed(1)); comet.setAttribute('cy', p.y.toFixed(1));
      halo.setAttribute('cx', p.x.toFixed(1)); halo.setAttribute('cy', p.y.toFixed(1));
      stops.forEach((s, k) => s.classList.toggle('is-past', k !== current && geo.lens[k] <= pos + 1));
    }
    function travel(i, ms) {
      cancelAnimationFrame(raf);
      if (!geo) return;
      const from = pos, to = geo.lens[i];
      if (calm() || Math.abs(to - from) < 1) return place(to);
      const t0 = performance.now(), span = ms || clamp(Math.abs(to - from) * 2.1, 420, 1150);
      const step = now => {
        const u = clamp((now - t0) / span, 0, 1);
        place(from + (to - from) * (1 - Math.pow(1 - u, 3)));
        if (u < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    function layout() {
      if (listMode()) {
        geo = null; cancelAnimationFrame(raf);
        stops.forEach((s, k) => s.classList.toggle('is-past', current >= 0 && k < current));
        return;
      }
      if (current < 0) { current = last; paint(); }
      const pts = stops.map(s => {
        const l = s.querySelector('.tj-logo');
        return [s.offsetLeft + l.offsetLeft + l.offsetWidth / 2, s.offsetTop + l.offsetTop + l.offsetHeight / 2];
      });
      const f = v => v.toFixed(1);
      const lead = Math.min(pts[0][0], 70);
      const lens = [];
      let path = 'M' + f(pts[0][0] - lead) + ' ' + f(pts[0][1]) + 'L' + f(pts[0][0]) + ' ' + f(pts[0][1]);
      pBase.setAttribute('d', path); lens.push(pBase.getTotalLength());
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], k = (b[0] - a[0]) * .5;
        path += 'C' + f(a[0] + k) + ' ' + f(a[1]) + ' ' + f(b[0] - k) + ' ' + f(b[1]) + ' ' + f(b[0]) + ' ' + f(b[1]);
        pBase.setAttribute('d', path); lens.push(pBase.getTotalLength());
      }
      const end = pts[last], total = lens[last];
      [pGlow, pLit].forEach(p => { p.setAttribute('d', path); p.style.strokeDasharray = f(total) + ' ' + f(total + 20); });
      pGlint.setAttribute('d', path);
      pNext.setAttribute('d', 'M' + f(end[0]) + ' ' + f(end[1]) + 'L' + f(route.clientWidth) + ' ' + f(end[1]));
      grad.setAttribute('x1', f(pts[0][0] - lead)); grad.setAttribute('x2', f(end[0]));
      geo = { pts, lens, total };
      host.style.setProperty('--tj-x', f(pts[current][0]) + 'px');
      svg.style.setProperty('--tj-pos', f(geo.lens[current]));
      place(geo.lens[current]);
    }

    /* the calendar and the controls */
    const start = Math.floor(Math.min(...spans.map(s => s.from)) / 12) * 12;
    const finish = (Math.floor(Math.max(nowM, ...spans.map(s => s.to)) / 12) + 1) * 12;
    const pct = n => (n / (finish - start) * 100).toFixed(3) + '%';
    const foot = el('div', 'tj-foot'), cal = el('div', 'tj-cal'), grid = el('div', 'tj-cal-grid'), years = el('ol', 'tj-cal-years');
    cal.setAttribute('aria-hidden', 'true');
    for (let m = start; m < finish; m += 12) { const li = el('li', '', String(m / 12)); li.style.left = pct(m - start); li.style.width = pct(12); years.append(li); }
    grid.append(years);
    const bars = spans.map((s, i) => {
      const b = el('span', 'tj-span');
      b.dataset.lane = s.lane;
      b.style.left = pct(s.from - start); b.style.width = pct(s.to - s.from + 1);
      b.append(el('b', '', two(i + 1)), el('span', '', s.name));
      b.addEventListener('click', () => {
        touched = true; stop(); select(i);
        if (listMode()) stops[i].scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
      });
      grid.append(b);
      return b;
    });
    const mark = el('i', 'tj-cal-now'); mark.style.left = pct(nowM - start + today.getDate() / 31); grid.append(mark);
    cal.append(el('p', 'tj-cal-h', 'Calendar · true scale'), grid);
    const bar = el('div', 'tj-bar');
    const prev = el('button'); prev.type = 'button'; prev.innerHTML = icon('M15 5l-7 7 7 7'); prev.setAttribute('aria-label', 'Previous stop');
    const count = el('span', 'tj-count'); count.setAttribute('aria-hidden', 'true');
    const next = el('button'); next.type = 'button'; next.innerHTML = icon('M9 5l7 7-7 7'); next.setAttribute('aria-label', 'Next stop');
    const play = el('button'); play.type = 'button'; play.setAttribute('aria-pressed', 'false');
    bar.append(prev, count, next, play);
    foot.append(cal, bar);
    foot.setAttribute('data-kin', '');
    host.append(foot);
    function fit() {
      bars.forEach((b, i) => {
        const w = b.offsetWidth;
        b.classList.toggle('is-slim', w < 17);
        b.classList.toggle('is-tight', w < 36 + spans[i].name.length * 6.8);
      });
    }

    function label() {
      play.textContent = playing ? 'Pause' : 'Play the journey';
      play.setAttribute('aria-pressed', String(playing));
    }
    function paint() {
      stops.forEach((s, k) => {
        const on = k === current;
        s.classList.toggle('is-on', on);
        s.setAttribute('aria-expanded', String(on));
        panels[k].classList.toggle('is-active', on);
        bars[k].classList.toggle('is-on', on);
        if (!geo) s.classList.toggle('is-past', current >= 0 && k < current);
      });
      legs.forEach(([l, at]) => l.classList.toggle('is-past', current >= 0 && at <= current));
      count.textContent = current < 0 ? '' : two(current + 1) + ' / ' + two(stops.length);
    }
    function select(i, focus) {
      i = (i + stops.length) % stops.length;
      if (i === current) return;
      /* opening one station closes another above it: keep the tapped one under the finger */
      const anchor = listMode() ? stops[i].getBoundingClientRect().top : null;
      current = i;
      paint();
      if (geo) { host.style.setProperty('--tj-x', geo.pts[i][0].toFixed(1) + 'px'); svg.style.setProperty('--tj-pos', geo.lens[i].toFixed(1)); travel(i); }
      if (anchor != null) {
        const shift = stops[i].getBoundingClientRect().top - anchor;
        if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
      }
      if (focus) stops[i].focus({ preventScroll: true });
    }
    function stop() { playing = false; clearTimeout(timer); label(); }
    function tick(delay) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!playing || d.hidden) return stop();
        if (current === last) return stop();
        select(current + 1);
        tick(delay);
      }, delay);
    }
    function start_() {
      playing = true; label();
      if (current === last) select(0);
      tick(3400);
    }

    stops.forEach((s, i) => s.addEventListener('click', () => {
      touched = true; stop();
      if (i === current && listMode()) { current = -1; paint(); return; }   /* tap again to fold it */
      select(i);
    }));
    route.addEventListener('keydown', e => {
      if (!e.target.classList || !e.target.classList.contains('tj-stop')) return;
      const at = stops.indexOf(e.target);
      const map = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: last };
      if (!(e.key in map)) return;
      e.preventDefault(); touched = true; stop(); select(map[e.key], true);
      stops[(map[e.key] + stops.length) % stops.length].focus({ preventScroll: true });
    });
    prev.addEventListener('click', () => { touched = true; stop(); select(current - 1); });
    next.addEventListener('click', () => { touched = true; stop(); select(current + 1); });
    play.addEventListener('click', () => { touched = true; playing ? stop() : start_(); });
    d.addEventListener('visibilitychange', () => { if (d.hidden) stop(); });

    /* wide layout: a sideways swipe on the open panel moves along the route */
    let sx = 0, sy = 0, tracking = false;
    route.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || listMode() || !e.target.closest || !e.target.closest('.tj-panel')) return;
      tracking = true; sx = e.clientX; sy = e.clientY;
    }, { passive: true });
    route.addEventListener('pointerup', e => {
      if (!tracking) return; tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) { touched = true; stop(); select(current + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    route.addEventListener('pointercancel', () => { tracking = false; }, { passive: true });

    host.classList.add('is-live');
    current = last;
    paint();
    label();
    layout();
    fit();
    if ('ResizeObserver' in window) {
      /* a panel opening changes the height, not the route: redraw on width only */
      let queued = 0, width = host.clientWidth;
      new ResizeObserver(() => {
        if (host.clientWidth === width) return;
        width = host.clientWidth;
        cancelAnimationFrame(queued); queued = requestAnimationFrame(() => { layout(); fit(); });
      }).observe(host);
    } else addEventListener('resize', () => { layout(); fit(); });
    addEventListener('load', () => { layout(); fit(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { layout(); fit(); });

    /* first sight: the light leaves 2019 and runs the whole route to now */
    if ('IntersectionObserver' in window && !calm()) {
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        if (touched || !geo) return;
        place(0);
        travel(current, 2400);
      }, { threshold: .4 });
      io.observe(route.querySelector('.tj-stop'));
    }
  }

  /* ── Agent crew ─────────────────────────────────────────────────────── */
  const AGENTS = {
    script: ['agents/script.yaml', [['agent', 'script'], ['reads', 'functional specification (FD), expected posting'], ['does', 'drafts test steps and test data'], ['hands', 'a script I read before any run']]],
    executor: ['agents/executor.yaml', [['agent', 'executor'], ['reads', 'the approved script'], ['does', 'runs each step in the test client'], ['limits', 'display and test access only']]],
    evidence: ['agents/evidence.yaml', [['agent', 'evidence'], ['does', 'captures every screen, marks the key fields'], ['hands', 'one evidence pack per step'], ['check', 'I open each capture before it is filed']]],
    analyst: ['agents/analyst.yaml', [['agent', 'analyst'], ['reads', 'posted lines, tax and currency amounts'], ['does', 'recomputes the arithmetic'], ['flags', 'any variance, with the numbers']]],
    reporter: ['agents/reporter.yaml', [['agent', 'reporter'], ['does', 'updates the tracker, drafts the finding'], ['hands', 'a draft for my review'], ['never', 'reports on its own']]],
    review: ['review-gate.yaml', [['role', 'reviewer (me)'], ['does', 'open the evidence, recheck the numbers'], ['then', 'sign off, or send it back'], ['rule', 'nothing is reported until I have checked it']]]
  };
  const CYCLE = [
    [null, '$ run cycle --scenario WHT-TH-07', 'dim'],
    ['script', 'script    12 steps drafted · waiting for approval'],
    ['review', 'cee       approved the script', 'me'],
    ['executor', 'executor  12 / 12 steps run in the test client'],
    ['evidence', 'evidence  12 screens captured · 3 marked up'],
    ['analyst', 'analyst   10,000.00 × 3% = 300.00 WHT · VAT 7% = 700.00 · match', 'ok'],
    ['reporter', 'reporter  tracker updated · 0 findings'],
    ['review', 'cee       reviewed 12 / 12 · signed off', 'me']
  ];
  function crew(host) {
    const nodes = [...host.querySelectorAll('.ag-agent')];
    const file = host.querySelector('[data-ag-file]'), code = host.querySelector('[data-ag-code]');
    const log = host.querySelector('[data-ag-log]'), run = host.querySelector('[data-ag-run]');
    if (!nodes.length || !file || !code || !log || !run) return;
    const byName = name => nodes.find(n => n.dataset.agent === name);
    let busy = false, timers = [];

    function show(name) {
      const spec = AGENTS[name]; if (!spec) return;
      nodes.forEach(n => n.setAttribute('aria-pressed', String(n.dataset.agent === name)));
      file.textContent = spec[0];
      code.replaceChildren();
      const width = Math.max(...spec[1].map(r => r[0].length)) + 2;
      spec[1].forEach(([k, v], i) => {
        code.append(el('span', 'k', (k + ':').padEnd(width)), v + (i < spec[1].length - 1 ? '\n' : ''));
      });
    }
    function line(text, tone) {
      const row = el('span', tone || '');
      const cut = text.indexOf(' ');
      if (!tone && cut > 0) { row.append(el('span', 'k', text.slice(0, cut)), text.slice(cut)); }
      else row.textContent = text;
      log.append(row, '\n');
    }
    function paint(upto) {
      log.replaceChildren();
      CYCLE.slice(0, upto).forEach(([, text, tone]) => line(text, tone));
    }
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      nodes.forEach(n => n.classList.remove('is-running', 'is-done'));
      busy = false; run.disabled = false;
      run.querySelector('span').textContent = 'Run a sample cycle';
    }
    function cycle() {
      if (busy) return;
      reset(); busy = true; run.disabled = true;
      run.querySelector('span').textContent = 'Running';
      if (calm()) { paint(CYCLE.length); nodes.forEach(n => n.classList.add('is-done')); busy = false; run.disabled = false; run.querySelector('span').textContent = 'Run again'; return; }
      log.replaceChildren();
      CYCLE.forEach(([who, text, tone], i) => {
        timers.push(setTimeout(() => {
          nodes.forEach(n => n.classList.remove('is-running'));
          const node = who && byName(who);
          if (node) { node.classList.add('is-running'); show(who); }
          line(text, tone);
          const before = CYCLE[i - 1] && byName(CYCLE[i - 1][0]);
          if (before && before !== node) before.classList.add('is-done');
          if (i === CYCLE.length - 1) {
            timers.push(setTimeout(() => {
              nodes.forEach(n => { n.classList.remove('is-running'); n.classList.add('is-done'); });
              busy = false; run.disabled = false;
              run.querySelector('span').textContent = 'Run again';
            }, 800));
          }
        }, 180 + i * 760));
      });
    }
    nodes.forEach(n => n.addEventListener('click', () => { if (!busy) show(n.dataset.agent); }));
    run.addEventListener('click', cycle);
    run.hidden = false;
    paint(CYCLE.length);
    show('script');
    d.addEventListener('visibilitychange', () => { if (d.hidden && busy) { reset(); paint(CYCLE.length); } });
  }

  /* ── Arrival stage: pointer depth and the particles of the gate ──────── */
  function stage(fig) {
    const canvas = fig.querySelector('.warp-sparks');
    const gate = fig.querySelector('.warp-gate'), cut = fig.querySelector('.hero-cut'), tags = fig.querySelector('.hero-tags');
    let px = 0, py = 0, tx = 0, ty = 0, raf = 0, seen = true, last = 0, born = performance.now();
    const boot = root.classList.contains('warp-boot');

    const name = d.querySelector('#ckSignature.nm');
    let nx = 0, ny = 0, tnx = 0, tny = 0, ox = 9, oy = 9, turned = false;
    function volume(now) {
      if (!name) return;
      nx += (tnx - nx) * .08; ny += (tny - ny) * .08;
      const t = now / 1000;
      const ex = clamp(.74 - nx * 1.05 + Math.cos(t * .55) * .17, -1.2, 1.2);   /* walls lean away from the pointer */
      const ey = clamp(.72 - ny * .42 + Math.sin(t * .55) * .12, .3, 1.15);
      if (Math.abs(ex - ox) + Math.abs(ey - oy) < .006) return;
      ox = ex; oy = ey;
      name.style.setProperty('--ex', ex.toFixed(3)); name.style.setProperty('--ey', ey.toFixed(3));
      if ((ex < 0) !== turned) { turned = ex < 0; name.classList.toggle('nm-rev', turned); }
      name.style.transform = 'rotateY(' + (nx * 5).toFixed(2) + 'deg) rotateX(' + (-ny * 4).toFixed(2) + 'deg)';
    }
    function lean() {
      if (cut) cut.style.transform = 'translate3d(' + (-px * 12).toFixed(2) + 'px,' + (-py * 7).toFixed(2) + 'px,0)';
      if (gate) gate.style.transform = 'translate3d(' + (px * 12).toFixed(2) + 'px,' + (py * 7).toFixed(2) + 'px,0)';
      if (tags) tags.style.transform = 'translate3d(' + (-px * 26).toFixed(2) + 'px,' + (-py * 16).toFixed(2) + 'px,0)';
    }
    function aim(e) {
      if (calm() || !e.isPrimary) return;
      const r = fig.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1.4, 1.4);
      ty = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1.2, 1.2);
      if (name) {
        const n = name.getBoundingClientRect();
        tnx = clamp(((e.clientX - n.left) / n.width - .5) * 2, -1.5, 1.5);
        tny = clamp(((e.clientY - n.top) / n.height - .5) * 2, -1.5, 1.5);
      }
      if (e.pointerType !== 'mouse') { clearTimeout(aim.t); aim.t = setTimeout(() => { tx = ty = tnx = tny = 0; wake(); }, 900); }
      wake();
    }
    const section = fig.closest('section') || fig;
    section.addEventListener('pointermove', aim, { passive: true });
    section.addEventListener('pointerdown', aim, { passive: true });
    section.addEventListener('pointerleave', () => { tx = ty = tnx = tny = 0; wake(); }, { passive: true });

    /* the halo's rays are painted once and turned by the compositor */
    const halo = fig.querySelector('.warp-halo');
    function rays() {
      if (!halo || plain.matches) return;
      const c = d.createElement('canvas'), g = c.getContext('2d');
      if (!g) return;
      c.width = c.height = 560;
      const tone = root.dataset.theme === 'dark' ? '146,220,255' : '27,84,197', R = 280;
      const fade = g.createRadialGradient(R, R, R * .16, R, R, R * .98);
      fade.addColorStop(0, 'rgba(' + tone + ',0)');
      fade.addColorStop(.3, 'rgba(' + tone + ',' + (root.dataset.theme === 'dark' ? .34 : .26) + ')');
      fade.addColorStop(1, 'rgba(' + tone + ',0)');
      g.fillStyle = fade;
      let seed = 7;
      const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 54; i++) {
        const a = i / 54 * 6.2832 + rnd() * .05, half = .004 + rnd() * .016;
        g.beginPath(); g.moveTo(R, R); g.arc(R, R, R, a - half, a + half); g.closePath(); g.fill();
      }
      try { halo.style.setProperty('--rays', 'url(' + c.toDataURL('image/png') + ')'); } catch (e) {}
    }
    rays();
    d.addEventListener('ck:themechange', rays);
    if (window.MutationObserver) new MutationObserver(rays).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    const ctx = canvas && canvas.getContext('2d');
    let w = 0, h = 0, ratio = 1, motes = [];
    function size() {
      if (!ctx) return;
      const r = canvas.getBoundingClientRect();
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    }
    function spawn(burst) {
      const a = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random());
      return {
        x: w * .5 + Math.cos(a) * rad * w * .34, y: h * .985 + Math.sin(a) * rad * h * .035,
        vy: -(18 + Math.random() * 58) * (burst ? 2.6 : 1), vx: (Math.random() - .5) * 10,
        life: 0, span: 2.2 + Math.random() * 3.4, r: .7 + Math.random() * 1.7, streak: burst ? 1 : Math.random() < .22 ? 1 : 0
      };
    }
    function draw(now) {
      raf = 0;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      px += (tx - px) * .09; py += (ty - py) * .09;
      lean();
      if (!calm()) volume(now);
      const settling = Math.abs(tx - px) + Math.abs(ty - py) + Math.abs(tnx - nx) + Math.abs(tny - ny) > .002;
      if (ctx && w && !calm() && !root.classList.contains('ck-lite')) {
        const dark = root.dataset.theme === 'dark';
        const want = w < 380 ? 34 : 60, age = (now - born) / 1000;
        const burst = boot && age < 1.5;
        while (motes.length < want + (burst ? 46 : 0)) motes.push(spawn(burst));
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
        const tone = dark ? '146,220,255' : '27,84,197';
        for (let i = motes.length - 1; i >= 0; i--) {
          const m = motes[i];
          m.life += dt; m.y += m.vy * dt; m.x += (m.vx + Math.sin(m.life * 2.1 + i) * 7) * dt;
          const k = m.life / m.span;
          if (k >= 1 || m.y < -8) { if (motes.length > want) motes.splice(i, 1); else motes[i] = spawn(false); continue; }
          const alpha = Math.sin(Math.PI * k) * (dark ? .85 : .6);
          if (m.streak) {
            ctx.strokeStyle = 'rgba(' + tone + ',' + (alpha * .8).toFixed(3) + ')';
            ctx.lineWidth = m.r * .8;
            ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x, m.y - m.vy * .16); ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(' + tone + ',' + alpha.toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.2832); ctx.fill();
          }
        }
        if (seen && !d.hidden) raf = requestAnimationFrame(draw);
      } else if (settling) raf = requestAnimationFrame(draw);
    }
    function wake() { if (!raf && seen && !d.hidden) { last = 0; raf = requestAnimationFrame(draw); } }
    function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; if (ctx && calm()) ctx.clearRect(0, 0, canvas.width, canvas.height); }
    size();
    if (window.ResizeObserver && canvas) new ResizeObserver(() => { size(); wake(); }).observe(canvas);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; seen ? wake() : halt(); }).observe(fig);
    d.addEventListener('visibilitychange', () => d.hidden ? halt() : wake());
    reduce.addEventListener?.('change', () => { tx = ty = px = py = 0; lean(); calm() ? halt() : wake(); });
    wake();
  }

  /* ── Mono lines resolve from noise during the arrival ────────────────── */
  function decode(node, delay) {
    if (!node || calm() || !root.classList.contains('warp-boot')) return;
    const text = node.textContent, glyphs = '01<>/=+*#ABCDEF';
    const shown = el('span'); shown.setAttribute('aria-hidden', 'true');
    const real = el('span'); real.textContent = text;
    real.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
    const keep = [...node.childNodes];
    node.replaceChildren(shown, real);
    const t0 = performance.now() + delay, span = 760;
    (function frame(now) {
      const k = clamp((now - t0) / span, 0, 1), cut = Math.floor(text.length * k);
      let out = text.slice(0, cut);
      for (let i = cut; i < text.length; i++) out += /\s/.test(text[i]) ? text[i] : glyphs[(Math.random() * glyphs.length) | 0];
      shown.textContent = out;
      if (k < 1 && !d.hidden) requestAnimationFrame(frame);
      else node.replaceChildren(...keep);
    })(performance.now());
  }

  /* ── Smart factory roster: a chip focuses its machine on the line, and
        lights when that machine hands a product on ───────────────────── */
  function roster(box) {
    const fig = d.getElementById('factory-line');
    if (!fig) return;
    const keys = [...box.querySelectorAll('button[data-machine]')];
    const byTag = Object.fromEntries(keys.map(k => [k.dataset.machine, k]));
    const line = () => { const F = window.CKFactory; return F && (F.instances || []).find(i => i.figure === fig); };
    let on = null, raf = 0, seen = false, last = -1;
    const mark = tag => { on = tag; keys.forEach(k => k.setAttribute('aria-pressed', String(k.dataset.machine === tag))); };
    box.addEventListener('click', e => {
      const k = e.target.closest('button[data-machine]');
      if (!k) return;
      const next = on === k.dataset.machine ? null : k.dataset.machine, inst = line();
      mark(next);
      if (inst && inst.focus) inst.focus(next);
      if (next && matchMedia('(max-width: 800px)').matches) fig.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    });
    fig.addEventListener('ck:factory-focus', e => mark((e.detail && e.detail.tag) || null));

    /* Echo the takt: every hand-off in the schedule lights the chip of the machine that gives (filled) and the one that takes (ring). */
    const ping = (tag, cls) => {
      const k = byTag[String(tag).slice(0, 3)];
      if (!k) return;
      k.classList.remove('is-give', 'is-take');
      k.classList.add(cls);
      clearTimeout(k._ping);
      k._ping = setTimeout(() => k.classList.remove('is-give', 'is-take'), 520);
    };
    function tick() {
      raf = 0;
      const F = window.CKFactory, inst = line();
      const st = inst && inst.stats ? inst.stats() : null;
      if (F && st && st.running && Array.isArray(F.schedule)) {
        const takt = (F.plan && F.plan.T) || 6, ph = ((st.t % takt) + takt) % takt;
        if (last >= 0 && ph !== last) {
          for (const ev of F.schedule) {
            const p = ev.phase, hit = ph >= last ? p > last && p <= ph : p > last || p <= ph;
            if (hit) { ping(ev.from || ev.tag, 'is-give'); if (ev.to && ev.to !== ev.from) ping(ev.to, 'is-take'); }
          }
        }
        last = ph;
      } else last = -1;
      if (seen && !d.hidden) raf = requestAnimationFrame(tick);
    }
    const wake = () => { if (!raf && seen && !d.hidden && !calm()) raf = requestAnimationFrame(tick); };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { seen = es[0].isIntersecting; wake(); }).observe(box);
    d.addEventListener('visibilitychange', wake);
  }

  d.querySelectorAll('[data-tj]').forEach(journey);
  d.querySelectorAll('.factory-roster').forEach(roster);
  d.querySelectorAll('[data-ag]').forEach(crew);
  const fig = d.querySelector('.hero-figure');
  if (fig) stage(fig);
  decode(d.querySelector('.hero-seat'), 900);
  decode(d.querySelector('.hero-kicker span'), 620);
})();
