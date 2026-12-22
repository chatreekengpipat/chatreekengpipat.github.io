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

  /* ── Tech journey ───────────────────────────────────────────────────── */
  function journey(host) {
    const rail = host.querySelector('.tj-rail');
    const stops = [...host.querySelectorAll('.tj-stop')];
    const panels = stops.map(s => d.getElementById(s.getAttribute('aria-controls')));
    if (!rail || stops.length < 2 || panels.some(p => !p)) return;
    let current = -1, timer = 0, playing = false, touched = false;

    rail.setAttribute('role', 'tablist');
    stops.forEach((s, i) => { s.setAttribute('role', 'tab'); panels[i].setAttribute('role', 'tabpanel'); panels[i].tabIndex = 0; });
    panels.forEach(p => {
      p.querySelectorAll('.tj-flow li').forEach((li, i) => li.style.setProperty('--i', i));
      p.querySelectorAll('.tj-facts div').forEach((f, i) => f.style.setProperty('--i', i));
    });

    const bar = el('div', 'tj-bar');
    const prev = el('button'); prev.type = 'button'; prev.innerHTML = icon('M15 5l-7 7 7 7'); prev.setAttribute('aria-label', 'Previous stop');
    const count = el('span', 'tj-count'); count.setAttribute('aria-hidden', 'true');
    const next = el('button'); next.type = 'button'; next.innerHTML = icon('M9 5l7 7-7 7'); next.setAttribute('aria-label', 'Next stop');
    const play = el('button'); play.type = 'button'; play.setAttribute('aria-pressed', 'false');
    bar.append(prev, count, next, play);
    host.append(bar);

    function label() {
      play.textContent = playing ? 'Pause' : 'Play the journey';
      play.setAttribute('aria-pressed', String(playing));
    }
    function select(i, focus) {
      i = (i + stops.length) % stops.length;
      if (i === current) return;
      current = i;
      stops.forEach((s, k) => {
        const on = k === i;
        s.setAttribute('aria-selected', String(on));
        s.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('is-active', on);
      });
      host.style.setProperty('--tj-progress', (i / (stops.length - 1) * 100).toFixed(2) + '%');
      count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(stops.length).padStart(2, '0');
      /* keep the chosen stop in view on a scrolling rail, without moving the page */
      if (rail.scrollWidth > rail.clientWidth + 4) {
        const s = stops[i];
        rail.scrollTo({ left: s.offsetLeft - (rail.clientWidth - s.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
      }
      if (focus) stops[i].focus({ preventScroll: true });
    }
    function stop() { playing = false; clearTimeout(timer); label(); }
    function tick(delay) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!playing || d.hidden) return stop();
        if (current === stops.length - 1 && !tick.loop) return stop();
        tick.loop = false;
        select(current + 1);
        tick(delay);
      }, delay);
    }
    function start() {
      playing = true; label();
      tick.loop = current === stops.length - 1;
      if (tick.loop) { select(0); tick.loop = false; }
      tick(2600);
    }

    stops.forEach((s, i) => s.addEventListener('click', () => { touched = true; stop(); select(i); }));
    rail.addEventListener('keydown', e => {
      const map = { ArrowRight: current + 1, ArrowDown: current + 1, ArrowLeft: current - 1, ArrowUp: current - 1, Home: 0, End: stops.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault(); touched = true; stop(); select(map[e.key], true);
    });
    prev.addEventListener('click', () => { touched = true; stop(); select(current - 1); });
    next.addEventListener('click', () => { touched = true; stop(); select(current + 1); });
    play.addEventListener('click', () => { touched = true; playing ? stop() : start(); });
    d.addEventListener('visibilitychange', () => { if (d.hidden) stop(); });

    /* a sideways swipe on the open panel moves along the rail */
    const stage = host.querySelector('.tj-panels');
    let sx = 0, sy = 0, tracking = false;
    stage.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; tracking = true; sx = e.clientX; sy = e.clientY; }, { passive: true });
    stage.addEventListener('pointerup', e => {
      if (!tracking) return; tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.6) { touched = true; stop(); select(current + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    stage.addEventListener('pointercancel', () => { tracking = false; }, { passive: true });

    host.classList.add('is-live');
    select(stops.length - 1);
    label();

    /* first sight: the light runs the rail once, from 2019 to now; the open
       panel stays where it is */
    if ('IntersectionObserver' in window && !calm()) {
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        if (touched) return;
        let i = -1;
        const end = () => { clearInterval(run); stops.forEach(s => s.classList.remove('is-lit')); host.style.setProperty('--tj-progress', (current / (stops.length - 1) * 100).toFixed(2) + '%'); };
        host.style.setProperty('--tj-progress', '0%');
        const run = setInterval(() => {
          if (touched || d.hidden || ++i >= stops.length) return end();
          stops.forEach((s, k) => s.classList.toggle('is-lit', k === i));
          host.style.setProperty('--tj-progress', (i / (stops.length - 1) * 100).toFixed(2) + '%');
        }, 300);
      }, { threshold: .45 });
      io.observe(rail);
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
      if (e.pointerType !== 'mouse') { clearTimeout(aim.t); aim.t = setTimeout(() => { tx = ty = 0; wake(); }, 900); }
      wake();
    }
    const section = fig.closest('section') || fig;
    section.addEventListener('pointermove', aim, { passive: true });
    section.addEventListener('pointerdown', aim, { passive: true });
    section.addEventListener('pointerleave', () => { tx = ty = 0; wake(); }, { passive: true });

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
      const settling = Math.abs(tx - px) + Math.abs(ty - py) > .002;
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

  d.querySelectorAll('[data-tj]').forEach(journey);
  d.querySelectorAll('[data-ag]').forEach(crew);
  const fig = d.querySelector('.hero-figure');
  if (fig) stage(fig);
  decode(d.querySelector('.hero-seat'), 900);
  decode(d.querySelector('.hero-kicker span'), 620);
})();
