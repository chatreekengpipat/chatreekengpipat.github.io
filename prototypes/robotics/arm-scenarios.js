/* Industrial scenarios for the arm: a deck of ten programs under the model, a
   card that follows the running program from the cell to the ledger, and the
   tool path drawn over the render. The programs live in scenarios.js and the
   clock in study.js; this file is only the view. It follows every drawn pose
   through InspectionArm.onframe, after arm-code.js. */
(function () {
  'use strict';
  if (window.CKArmScenarios) return;
  const arm = window.InspectionArm, code = window.CKArmCode;
  const figure = document.getElementById('arm-study'), root = document.getElementById('arm-code');
  if (!arm || !arm.scenarios || !code || !figure || !root) return;
  const art = figure.querySelector('.art'), drawing = figure.querySelector('.drawing');
  const anchor = figure.querySelector('.ac-bar') || figure.querySelector('.controls');
  if (!art || !drawing || !anchor) return;
  const { M } = code.maths.space, list = arm.scenarios;
  const NODES = ['Cell', 'PLC', 'MES', 'ERP', 'Finance'];
  const WHOLE = { bead: 1, health: 1, twin: 1 };
  const NS = 'http://www.w3.org/2000/svg';
  const events = new AbortController();
  const on = (node, type, fn) => node.addEventListener(type, fn, { signal: events.signal });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stills = () => figure.hasAttribute('data-stills');
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svg(tag, cls) {
    const e = document.createElementNS(NS, tag);
    if (cls) e.setAttribute('class', cls);
    return e;
  }
  const two = n => (n < 10 ? '0' : '') + n;

  /* When each step of the thread has happened, as a share of the cycle: the
     cell works until its last unit, then the record travels on the way home. */
  const marks = list.map(sc => {
    let done = 1;
    for (let k = 0; k <= 400; k++) if (sc.count(k / 400) >= sc.total) { done = k / 400; break; }
    const rest = (1 - done) / 3;
    return [0, done, done + rest, done + 2 * rest, 1];
  });

  /* ------------------------------------------------------------------ deck */
  const deck = el('div', 'sc-deck');
  deck.setAttribute('data-kin-off', '');
  const deckHead = el('p', 'sc-deck-k');
  deckHead.appendChild(el('span', '', 'Industrial scenarios'));
  deckHead.appendChild(el('i', '', list.length + ' concept programs'));
  const keys = el('div', 'sc-keys');
  keys.setAttribute('role', 'group');
  keys.setAttribute('aria-label', 'Industrial scenarios');
  const buttons = list.map((sc, i) => {
    const b = el('button', 'sc-key');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Scenario ' + (i + 1) + ', ' + sc.name);
    b.title = sc.name;
    b.tabIndex = i ? -1 : 0;
    b.appendChild(el('b', '', two(i + 1)));
    b.appendChild(el('span', '', sc.chip));
    keys.appendChild(b);
    on(b, 'click', () => select(i, true));
    return b;
  });
  on(keys, 'keydown', e => {
    const i = buttons.indexOf(e.target), n = buttons.length;
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const to = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % n :
      e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i + n - 1) % n :
      e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    buttons[i].tabIndex = -1;
    buttons[to].tabIndex = 0;
    buttons[to].focus();
  });
  deck.appendChild(deckHead);
  deck.appendChild(keys);
  anchor.insertAdjacentElement('afterend', deck);

  /* ------------------------------------------------------------------ card */
  const card = el('div', 'sc-card');
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', 'Scenario');
  const eyebrow = el('p', 'sc-eyebrow'), number = el('b'), of = el('span', '', 'of ' + two(list.length));
  eyebrow.appendChild(number);
  eyebrow.appendChild(of);
  eyebrow.appendChild(el('i', '', 'Concept program'));
  const name = el('h4', 'sc-name'), line = el('p', 'sc-line');
  const thread = el('ol', 'sc-thread');
  thread.setAttribute('aria-label', 'From the cell to the ledger');
  const nodes = NODES.map(label => {
    const li = el('li'), value = el('b');
    li.appendChild(el('span', '', label));
    li.appendChild(value);
    thread.appendChild(li);
    return { li, value };
  });
  const kpis = el('dl', 'sc-kpis');
  const figures = ['cycle', 'per cycle', 'simulated rate'].map(label => {
    const box = el('div'), dd = el('dd'), value = document.createTextNode(''), unit = el('span');
    dd.appendChild(value);
    dd.appendChild(unit);
    box.appendChild(el('dt', '', label));
    box.appendChild(dd);
    kpis.appendChild(box);
    return { value, unit };
  });
  const program = el('details', 'sc-prog'), summary = el('summary');
  const fileName = el('code');
  summary.appendChild(el('span', '', 'Program as two matrices'));
  summary.appendChild(fileName);
  program.appendChild(summary);
  const listing = el('div', 'sc-listing');
  program.appendChild(listing);
  const still = el('p', 'sc-still', 'Motion is off. The picture stays on the inspection pose.');
  const note = el('p', 'sc-note', 'Concept program on this model. The ERP step names the standard SAP posting for that event.');
  const status = el('p', 'sc-sr');
  status.setAttribute('role', 'status');
  const head = el('div', 'sc-head');
  [eyebrow, name, line].forEach(n => head.appendChild(n));
  [head, thread, kpis, program, still, note, status].forEach(n => card.appendChild(n));
  const fallback = root.querySelector('.sc-list');
  if (fallback) fallback.remove();
  root.insertBefore(card, root.firstChild);

  /* ----------------------------------------------------------------- trace */
  const layer = el('div', 'sc-trace');
  layer.setAttribute('aria-hidden', 'true');
  const lines = svg('svg'), plan = svg('polyline', 'sc-plan'), made = svg('polyline', 'sc-made');
  const stops = svg('g', 'sc-stops'), tip = svg('circle', 'sc-tip');
  tip.setAttribute('r', '4');
  [plan, stops, made, tip].forEach(n => lines.appendChild(n));
  layer.appendChild(lines);
  drawing.appendChild(layer);

  let sel = 0, position = 0, bearing = 0, pose = arm.pose(0);
  let width = 0, height = 0, seen = !window.IntersectionObserver;
  let flat = [], drawn = '', lit = -2, cellText = '';
  const fix = v => v.toFixed(1);
  function project(points) {
    const vp = code.maths.camera(bearing).vp;
    return points.map(p => { const n = M.pt(vp, p); return [(n[0] + 1) * .5 * width, (1 - n[1]) * .5 * height]; });
  }
  function measure() {
    width = art.offsetWidth; height = art.offsetHeight;
    if (!width || !height) return;
    layer.style.cssText = 'left:' + art.offsetLeft + 'px;top:' + art.offsetTop + 'px;width:' + width + 'px;height:' + height + 'px';
    lines.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    drawn = '';
    trace();
  }
  /* The planned path only moves when the camera does. */
  function trace() {
    if (!width || !height) return;
    const sc = arm.scenario(), key = sc.id + '|' + bearing.toFixed(2) + '|' + (arm.zoom || 0).toFixed(3) + '|' + width;
    if (key !== drawn) {
      drawn = key;
      flat = project(sc.path);
      plan.setAttribute('points', flat.map(p => fix(p[0]) + ',' + fix(p[1])).join(' '));
      const dots = project(sc.stops);
      while (stops.childNodes.length > dots.length) stops.removeChild(stops.lastChild);
      while (stops.childNodes.length < dots.length) stops.appendChild(svg('circle'));
      dots.forEach((d, i) => {
        const c = stops.childNodes[i];
        c.setAttribute('cx', fix(d[0])); c.setAttribute('cy', fix(d[1])); c.setAttribute('r', '3.5');
      });
    }
    const here = project([[pose.radius * Math.cos(pose.yaw), pose.tip, -pose.radius * Math.sin(pose.yaw)]])[0];
    const upto = Math.min(flat.length, Math.floor(position * (flat.length - 1)) + 1);
    made.setAttribute('points', flat.slice(0, upto).map(p => fix(p[0]) + ',' + fix(p[1])).join(' ') + ' ' + fix(here[0]) + ',' + fix(here[1]));
    tip.setAttribute('cx', fix(here[0]));
    tip.setAttribute('cy', fix(here[1]));
  }
  /* The thread and the count rewrite only when their text changes. */
  function follow() {
    const sc = list[sel], engine = arm.scenario();
    const u = engine === sc ? position : 0, at = marks[sel];
    let reached = -1;
    if (u > 0) for (let k = 0; k < at.length; k++) if (u >= at[k] - 1e-6) reached = k;
    if (reached !== lit) {
      lit = reached;
      nodes.forEach((n, k) => {
        n.li.classList.toggle('is-on', k <= reached);
        n.li.classList.toggle('is-now', k === reached && u < 1);
      });
    }
    const text = sc.count(u) + ' / ' + sc.total + ' ' + sc.units[sc.total === 1 ? 0 : 1];
    if (text !== cellText) { cellText = text; nodes[0].value.textContent = text; }
  }
  function frame(p, t, degrees) {
    pose = p; position = t; bearing = degrees;
    if (seen) trace();
    follow();
  }
  const inner = arm.onframe;
  arm.onframe = function (p, t, degrees) {
    if (inner) inner(p, t, degrees);
    frame(p, t, degrees);
  };

  /* --------------------------------------------------------------- actions */
  function render() {
    const sc = list[sel];
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === sel));
      b.tabIndex = i === sel ? 0 : -1;
    });
    number.textContent = two(sc.index);
    name.textContent = sc.name;
    line.textContent = sc.line;
    sc.thread.forEach((text, k) => { nodes[k + 1].value.textContent = text; });
    /* A bead, a sweep and a calibration are counted as whole cycles. */
    const hourly = WHOLE[sc.id] ? [Math.round(3600 / sc.duration), ' cycles / h'] : [Math.round(sc.total * 3600 / sc.duration), ' ' + sc.units[1] + ' / h'];
    [[String(+sc.duration.toFixed(1)), ' s'], [String(sc.total), ' ' + sc.units[sc.total === 1 ? 0 : 1]],
      [hourly[0].toLocaleString('en-US'), hourly[1]]].forEach((pair, i) => {
      figures[i].value.nodeValue = pair[0];
      figures[i].unit.textContent = pair[1];
    });
    fileName.textContent = sc.file;
    listing.textContent = '';
    const host = root.__ckArmCode;
    if (host && host.codeBox) listing.appendChild(host.codeBox({ file: sc.file, code: sc.code }));
    card.classList.toggle('is-still', stills() && sel > 0);
    figure.dataset.scenario = sc.id;
    lit = -2; cellText = '';
    follow();
    drawn = '';
    trace();
  }
  function select(i, user) {
    sel = i;
    const sc = list[i];
    /* The two still pictures only show the inspection cycle. */
    arm.use(stills() ? list[0].id : sc.id, !!user && !reduce.matches);
    position = 0;
    pose = arm.pose(0);
    render();
    if (user) status.textContent = 'Scenario ' + sc.index + ' of ' + list.length + '. ' + sc.name + '. ' + sc.line;
    /* The engine event is silent while motion is off, so the choice has its own. */
    document.dispatchEvent(new CustomEvent('ck:arm-scenario-select', { detail: { id: sc.id, index: sc.index } }));
    const b = buttons[i];
    if (keys.scrollWidth > keys.clientWidth) {
      keys.scrollTo({ left: b.offsetLeft - (keys.clientWidth - b.offsetWidth) / 2, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
  }
  const watcher = new MutationObserver(() => {
    const engine = arm.scenario(), want = stills() ? list[0] : list[sel];
    if (engine !== want) arm.use(want.id, false);
    card.classList.toggle('is-still', stills() && sel > 0);
    drawn = '';
    trace();
    follow();
  });
  watcher.observe(figure, { attributes: true, attributeFilter: ['data-stills'] });
  on(window, 'resize', measure);
  let sizer = null, seer = null;
  if (window.ResizeObserver) { sizer = new ResizeObserver(measure); sizer.observe(art); }
  if (window.IntersectionObserver) {
    seer = new IntersectionObserver(entries => { seen = entries[entries.length - 1].isIntersecting; if (seen) trace(); });
    seer.observe(art);
  }
  on(window, 'pagehide', e => {
    if (e.persisted) return;
    events.abort();
    watcher.disconnect();
    if (sizer) sizer.disconnect();
    if (seer) seer.disconnect();
  });

  figure.classList.add('sc-on');
  root.classList.add('sc-ready');
  const now = arm.stats ? arm.stats() : null;
  if (now) { position = now.position; bearing = now.bearing || 0; pose = arm.pose(position); }
  measure();
  render();
  window.CKArmScenarios = {
    select(id) {
      const i = typeof id === 'number' ? id - 1 : list.findIndex(s => s.id === id);
      if (i >= 0 && i < list.length) select(i, true);
    },
    stats: () => ({ selected: list[sel].id, engine: arm.scenario().id, position, lit, cell: cellText, size: [width, height] })
  };
})();
