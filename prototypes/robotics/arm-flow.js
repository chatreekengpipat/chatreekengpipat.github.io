/* Cell to ledger · the diagram under the arm. For the scenario selected on the
   arm it traces one event down the automation stack (cell, PLC, MES, ERP) to
   the accounting entry it causes, or says why there is none. The diagram has
   its own slow clock, because the arm is usually off screen while this panel
   is in view. Scenario names come from scenarios.js through CKArmScenarios. */
(function () {
  'use strict';
  if (window.CKArmFlow) return;
  const figure = document.getElementById('ledger-flow');
  if (!figure) return;

  /* dr / cr: [account, account-determination key]. none: why nothing posts. */
  const FLOWS = [
    { id: 'inspect', name: 'Vision inspection',
      cell: 'camera.match = 0.98', plc: 'Insp_OK := TRUE', mes: 'RESULT · lot · pass',
      erp: ['QA11 · usage decision', 'mvt 321 · QALS'], post: 'stock type only',
      none: 'The quantity leaves quality inspection. Its value does not move.' },
    { id: 'pick', name: 'Pick and place',
      cell: 'tray.count = 3', plc: 'Tray_Full := TRUE', mes: 'SUPPLY · line · 3 pc',
      erp: ['MIGO · mvt 311', 'MATDOC'], post: 'no value change',
      none: 'Same plant, same valuation. Only the storage location changes.' },
    { id: 'pallet', name: 'Palletizing',
      cell: 'layer.cartons = 4', plc: 'Layer_Done := TRUE', mes: 'HU_CLOSED · 4 cartons',
      erp: ['MIGO · mvt 101', 'MATDOC → ACDOCA'], post: 'same update',
      dr: ['Finished goods stock', 'BSX'], cr: ['Factory output', 'GBB-AUF'], why: 'Valued at standard price.' },
    { id: 'tend', name: 'Machine tending',
      cell: 'spindle.cycle = 1.5 s', plc: 'Cycle_Done := TRUE', mes: 'CONFIRM · op 0010 · 1 pc',
      erp: ['CO11N · confirmation', 'AFRU → ACDOCA'], post: 'same update',
      dr: ['Production order', 'activity'], cr: ['Cost centre', 'activity'], why: 'Machine hours × activity price (KP26).' },
    { id: 'bead', name: 'Sealant bead',
      cell: 'bead.length = 201 mm', plc: 'Flow_Trace logged', mes: 'CURVE · speed · flow',
      erp: ['MIGO · mvt 261', 'MATDOC → ACDOCA'], post: 'same update',
      dr: ['Material consumption', 'GBB-VBR'], cr: ['Raw material stock', 'BSX'], why: 'Usage variance shows at period end (KKS2).' },
    { id: 'bolt', name: 'Fastening',
      cell: 'torque[1..4] = ok', plc: 'Torque_OK := TRUE', mes: 'CURVE · serial · 4 bolts',
      erp: ['QE51N · results', 'QAMR'], post: 'quality record',
      none: 'A torque record per serial number backs any later claim.' },
    { id: 'sort', name: 'AI sorting',
      cell: 'class = reject', plc: 'Reject_Count := 1', mes: 'DEFECT · code · 1 pc',
      erp: ['MIGO · mvt 551', 'MATDOC → ACDOCA'], post: 'same update',
      dr: ['Scrap expense', 'GBB-VNG'], cr: ['Stock', 'BSX'], why: 'Charged to the cost centre.' },
    { id: 'kit', name: 'Kitting',
      cell: 'kit.parts = 3', plc: 'Kit_Complete := TRUE', mes: 'KIT · order · 3 parts',
      erp: ['MIGO · mvt 261', 'MATDOC → ACDOCA'], post: 'same update',
      dr: ['Material consumption', 'GBB-VBR'], cr: ['Raw material stock', 'BSX'], why: 'The cost lands on the production order.' },
    { id: 'health', name: 'Health check',
      cell: 'motor.current trace', plc: 'Drift := 4 %', mes: 'ALERT · axis 2 · drift',
      erp: ['IW21 · notification', 'QMEL'], post: 'no posting yet',
      none: 'Cost arrives later, with the maintenance order (IW31).' },
    { id: 'twin', name: 'Twin calibration',
      cell: 'touch[1..3] latched', plc: 'Offset := (dx, dy)', mes: 'TWIN · offset updated',
      erp: ['CA02 → CK11N → CK24', 'PLPO · KEKO'], post: 'on release',
      dr: ['Stock', 'BSX'], cr: ['Revaluation', 'UMB'], why: 'Posts only for stock on hand. The sides swap when the price falls.' }
  ];
  const TIERS = [
    { key: 'cell', name: 'Cell', level: 'L0', via: 'I/O' },
    { key: 'plc', name: 'PLC', level: 'L1–2', via: 'OPC UA' },
    { key: 'mes', name: 'MES', level: 'L3', via: 'API · IDoc' },
    { key: 'erp', name: 'ERP', level: 'L4', via: '' },
    { key: 'fi', name: 'Ledger', level: 'FI · CO', via: '' }
  ];
  const STEP = 820, HOLD = 3000, REST = 520;   /* ms: one hop, the posted entry, the reset */

  const events = new AbortController();
  const on = (node, type, fn, opts) => node.addEventListener(type, fn, Object.assign({ signal: events.signal }, opts));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reduce.matches || document.documentElement.classList.contains('ck-lite');
  const two = n => (n < 10 ? '0' : '') + n;
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(d) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }

  /* ------------------------------------------------------------------ build */
  figure.textContent = '';
  const head = el('figcaption', 'lf-head');
  const title = el('span', 'lf-eyebrow', 'Cell to ledger');
  const nav = el('span', 'lf-nav');
  const prev = el('button', 'lf-step'), next = el('button', 'lf-step');
  prev.type = next.type = 'button';
  prev.setAttribute('aria-label', 'Previous scenario');
  next.setAttribute('aria-label', 'Next scenario');
  prev.appendChild(icon('m14 6-6 6 6 6'));
  next.appendChild(icon('m10 6 6 6-6 6'));
  const which = el('span', 'lf-which'), number = el('b'), name = el('span');
  which.setAttribute('aria-live', 'polite');
  which.appendChild(number);
  which.appendChild(name);
  [prev, which, next].forEach(n => nav.appendChild(n));
  head.appendChild(title);
  head.appendChild(nav);

  const tiers = el('ol', 'lf-tiers');
  tiers.setAttribute('aria-label', 'From the cell to the ledger');
  const spine = el('span', 'lf-spine'), pulse = el('span', 'lf-pulse');
  spine.setAttribute('aria-hidden', 'true');
  pulse.setAttribute('aria-hidden', 'true');
  const rows = TIERS.map((tier, i) => {
    const li = el('li', 'lf-tier lf-' + tier.key), dot = el('span', 'lf-dot');
    const who = el('button', 'lf-who'), what = el('div', 'lf-what');
    dot.setAttribute('aria-hidden', 'true');
    who.type = 'button';
    who.setAttribute('aria-label', 'Show the ' + tier.name + ' step');
    who.appendChild(el('b', '', tier.name));
    who.appendChild(el('i', '', tier.level));
    const via = el('span', 'lf-via');
    if (i < 3) who.appendChild(via);
    const code = el('code', 'lf-code'), sub = el('code', 'lf-sub');
    li.appendChild(dot);
    li.appendChild(who);
    li.appendChild(what);
    tiers.appendChild(li);
    on(who, 'click', () => jump(i));
    return { li, dot, who, what, code, sub, via };
  });
  rows.slice(0, 4).forEach(r => { r.what.appendChild(r.code); r.what.appendChild(r.sub); });
  /* The ledger row carries the entry itself, and says how ERP reaches it. */
  const post = el('span', 'lf-post');
  rows[4].who.appendChild(post);
  const journal = el('div', 'lf-journal');
  const debit = el('div', 'lf-side lf-dr'), credit = el('div', 'lf-side lf-cr');
  const sides = [debit, credit].map((side, i) => {
    const account = el('b'), key = el('code');
    side.appendChild(el('i', '', i ? 'Credit' : 'Debit'));
    side.appendChild(account);
    side.appendChild(key);
    journal.appendChild(side);
    return { account, key };
  });
  const zero = el('p', 'lf-zero');
  zero.appendChild(icon('M5 5l14 14M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16'));
  zero.appendChild(el('b', '', 'No accounting document'));
  const why = el('p', 'lf-why');
  [journal, zero, why].forEach(n => rows[4].what.appendChild(n));
  tiers.appendChild(spine);
  tiers.appendChild(pulse);

  const foot = el('p', 'lf-foot');
  foot.appendChild(el('span', '', 'Concept flow'));
  foot.appendChild(document.createTextNode('Standard SAP postings. No plant data.'));
  [head, tiers, foot].forEach(n => figure.appendChild(n));

  /* ------------------------------------------------------------------ state */
  let sel = 0, step = -1, timer = 0, seen = !window.IntersectionObserver, held = false;
  let spots = [0, 0, 0, 0, 0];
  function measure() {
    if (!tiers.offsetHeight) return;
    spots = rows.map(r => r.li.offsetTop + r.dot.offsetTop + r.dot.offsetHeight / 2);   /* the row is the offset parent */
    spine.style.top = spots[0] + 'px';
    spine.style.height = Math.max(0, spots[4] - spots[0]) + 'px';
    place();
  }
  function place() {
    const at = Math.max(0, step);
    pulse.style.transform = 'translate3d(0,' + spots[at].toFixed(1) + 'px,0)';
    spine.style.setProperty('--lf-done', spots[4] > spots[0] ? ((spots[at] - spots[0]) / (spots[4] - spots[0])).toFixed(4) : '0');
  }
  function show(value) {
    step = value;
    rows.forEach((r, i) => {
      r.li.classList.toggle('is-on', i <= step);
      r.li.classList.toggle('is-now', i === step);
    });
    figure.classList.toggle('is-posted', step >= 4);
    figure.classList.toggle('is-idle', step < 0);
    place();
  }
  function fill() {
    const flow = FLOWS[sel];
    number.textContent = two(sel + 1);
    name.textContent = flow.name;
    rows[0].code.textContent = flow.cell;
    rows[1].code.textContent = flow.plc;
    rows[2].code.textContent = flow.mes;
    rows[3].code.textContent = flow.erp[0];
    rows[3].sub.textContent = flow.erp[1];
    TIERS.forEach((tier, i) => { if (i < 3) rows[i].via.textContent = tier.via; });
    post.textContent = flow.post;
    const posts = !!flow.dr;
    figure.classList.toggle('is-none', !posts);
    journal.hidden = !posts;
    zero.hidden = posts;
    if (posts) {
      sides[0].account.textContent = flow.dr[0]; sides[0].key.textContent = flow.dr[1];
      sides[1].account.textContent = flow.cr[0]; sides[1].key.textContent = flow.cr[1];
    }
    why.textContent = posts ? flow.why : flow.none;
    figure.dataset.scenario = flow.id;
    measure();
  }

  /* One event walks down the stack, the entry holds, then the next event. */
  function stop() { clearTimeout(timer); timer = 0; }
  function tick() {
    timer = 0;
    if (!seen || document.hidden || calm() || held) return;
    if (step >= 4) { show(-1); timer = setTimeout(tick, REST); return; }
    show(step + 1);
    timer = setTimeout(tick, step >= 4 ? HOLD : STEP);
  }
  function run(from) {
    stop();
    if (calm()) { show(4); return; }
    if (from != null) show(from);
    if (seen && !document.hidden && !held) timer = setTimeout(tick, from === -1 ? 260 : STEP);
  }
  function jump(i) {
    stop();
    show(i);
    if (!calm() && seen) timer = setTimeout(tick, i >= 4 ? HOLD : 1300);
  }
  function select(i, tell) {
    sel = (i + FLOWS.length) % FLOWS.length;
    fill();
    run(-1);
    const deck = window.CKArmScenarios;
    if (tell && deck && deck.stats().selected !== FLOWS[sel].id) deck.select(FLOWS[sel].id);
  }
  on(prev, 'click', () => select(sel - 1, true));
  on(next, 'click', () => select(sel + 1, true));
  on(document, 'ck:arm-scenario-select', e => {
    const i = FLOWS.findIndex(f => f.id === (e.detail && e.detail.id));
    if (i >= 0 && i !== sel) select(i, false);
  });
  /* Resting a pointer or the focus on the diagram holds the current step. */
  on(tiers, 'pointerenter', e => { if (e.pointerType === 'mouse') { held = true; stop(); } });
  on(tiers, 'pointerleave', () => { if (held) { held = false; run(); } });
  on(document, 'visibilitychange', () => { if (document.hidden) stop(); else run(); });
  on(reduce, 'change', () => run(calm() ? 4 : -1));
  on(window, 'resize', measure);
  let sizer = null, seer = null;
  if (window.ResizeObserver) { sizer = new ResizeObserver(measure); sizer.observe(tiers); }
  if (window.IntersectionObserver) {
    seer = new IntersectionObserver(entries => {
      seen = entries[entries.length - 1].isIntersecting;
      if (seen) run(); else stop();
    }, { threshold: .15 });
    seer.observe(figure);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  on(window, 'pagehide', e => {
    if (e.persisted) return;
    stop();
    events.abort();
    if (sizer) sizer.disconnect();
    if (seer) seer.disconnect();
  });

  figure.classList.add('lf-ready');
  const deck = window.CKArmScenarios;
  const first = deck ? FLOWS.findIndex(f => f.id === deck.stats().selected) : 0;
  sel = first < 0 ? 0 : first;
  fill();
  run(calm() ? 4 : -1);
  window.CKArmFlow = {
    flows: FLOWS,
    select(id) { const i = typeof id === 'number' ? id - 1 : FLOWS.findIndex(f => f.id === id); if (i >= 0) select(i, true); },
    stats: () => ({ selected: FLOWS[sel].id, step, seen, running: !!timer, spots: spots.map(Math.round) })
  };
})();
