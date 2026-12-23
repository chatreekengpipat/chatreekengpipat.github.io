/* Ten concept programs for the same four-axis arm.
   A program is a list of bench targets and visits. It compiles into three
   eased tracks: yaw with reach, tip height, jaw gap. Every pose still goes
   through InspectionArm.solve, so the joint stops and the reach limits hold.
   The scene is a pure function of time: the timeline scrubs both ways.
   The first program is the original inspection cycle, untouched.
   Load after kinematics.js and before study.js. */
(function (arm) {
  'use strict';
  if (!arm || arm.scenarios) return;
  const rad = Math.PI / 180, unit = [1, 1, 1], zero = [0, 0, 0];
  const DECK = arm.target.height;            // every platform top, 51 mm
  const HI = 1.46, GRIP = DECK + .09, OPEN = .52, SHUT = .24;
  const WIDTH = { puckB: .30, puckG: .30, puckS: .30, carton: .34 };
  const first = { pose: arm.pose, duration: arm.duration };
  const home = first.pose(0);
  const clamp = u => Math.min(1, Math.max(0, u));
  const ease = u => { u = clamp(u); return u * u * u * (10 + u * (6 * u - 15)); };
  // Constant speed between two short blends: a bead, or a sweep to measure.
  const cruise = u => {
    u = clamp(u);
    const a = .14, v = 1 / (1 - a);
    return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2);
  };

  /* ---------------------------------------------------------------- bench
     A prop stands at (yaw, radius). A target on it is given in its own frame:
     dr along the reach, dl across it. */
  const place = (yaw, radius) => ({ yaw: yaw * rad, radius });
  function spot(at, dr, dl, name) {
    const x = at.radius + (dr || 0);
    return { yaw: at.yaw - Math.atan2(dl || 0, x), radius: Math.hypot(x, dl || 0), name: name || '' };
  }
  const A = place(-24, 3.55), B = place(26, 3.36), S = place(5, 3.75), N = place(-8, 2.58);
  const RACK = place(-24, 3.4), PALLET = place(27, 3.35);
  const DATUM = [place(-24, 3.6), place(24, 3.4)];
  const belt = spot(A, 0, 0, 'belt'), station = spot(S, 0, 0, 'station');
  const slot = (at, k, name) => spot(at, (k - 1) * .56, 0, name + ' ' + (k + 1));
  const SIZE = {                              // half footprint on the bench, for contact shade
    belt: [1.3, .33, .85], tray: [.81, .3, 0], pallet: [.58, .48, 0], bin: [.3, .3, 0], post: [.2, .2, 0]
  };

  /* -------------------------------------------------------------- compiler */
  function value(track, time, start) {
    let seg = null;
    for (let i = 0; i < track.length && track[i].t0 <= time; i++) seg = track[i];
    if (!seg) return start;
    const s = seg.law(clamp((time - seg.t0) / (seg.t1 - seg.t0)));
    return seg.fn ? seg.fn(s) : seg.a.map((a, i) => a + (seg.b[i] - a) * s);
  }
  function compile(def) {
    const lat = [], ver = [], jaw = [], labels = [], steps = [], done = [], feeds = [];
    const cur = { yaw: home.yaw, radius: home.radius, tip: home.tip, gap: home.gap };
    const parts = (def.parts || []).map(p => ({
      states: [{ t: -1, mesh: p.mesh, spot: p.at, y: DECK, line: p.line }]
    }));
    let t = 0;
    const say = (at, text) => labels.push({ t: at, text });
    const meshOf = i => parts[i].states[parts[i].states.length - 1].mesh;
    function sweep(P, start, seconds, law) {
      const dy = Math.abs(P.yaw - cur.yaw) / rad, dr = Math.abs(P.radius - cur.radius);
      const L = seconds || Math.min(1.25, Math.max(.5, .45 + dy / 60 + dr * .22));
      lat.push({ t0: start, t1: start + L, a: [cur.yaw, cur.radius], b: [P.yaw, P.radius], law: law || ease });
      cur.yaw = P.yaw; cur.radius = P.radius;
      return start + L;
    }
    function lift(z, start, seconds) {
      const V = seconds || .26 + .2 * Math.abs(z - cur.tip);
      ver.push({ t0: start, t1: start + V, a: [cur.tip], b: [z], law: ease });
      cur.tip = z;
      return start + V;
    }
    function grip(g, start) {
      jaw.push({ t0: start, t1: start + .26, a: [cur.gap], b: [g], law: ease });
      cur.gap = g;
      return start + .26;
    }
    /* Lift, cross and lower, with the three moves blended at both corners. */
    function to(P, o) {
      const via = o.via == null ? HI : o.via;
      let go = t;
      if (cur.tip < via - .01) {
        const up = lift(via, t);
        say(t, 'Lift');
        go = t + (up - t) * .55;
      }
      const arrive = sweep(P, go, o.seconds);
      say(go, o.carry ? 'Carry' : 'Approach');
      let end = arrive;
      if (Math.abs(o.z - cur.tip) > .001) {
        const start = arrive - (arrive - go) * .25;
        say(start, 'Lower');
        end = Math.max(arrive, lift(o.z, start));
      }
      t = end;
    }
    const note = (P, z, act) => steps.push({ P, z, act });
    const api = {
      shut() { if (cur.gap !== SHUT) grip(SHUT, t); },
      pick(i, P) {
        if (cur.gap !== OPEN) grip(OPEN, t);
        to(P, { z: GRIP });
        say(t, 'Grip');
        const last = parts[i].states[parts[i].states.length - 1];
        if (last.line != null) feeds.push(t);
        const end = grip(WIDTH[meshOf(i)], t);
        parts[i].states.push({ t: end - .05, mesh: meshOf(i), hand: true });
        t = end;
        note(P, GRIP, 1);
      },
      put(i, P, staged) {
        to(P, { z: GRIP, carry: true });
        say(t, 'Release');
        parts[i].states.push({ t: t + .07, mesh: meshOf(i), spot: P, y: DECK });
        t = grip(OPEN, t);
        if (!staged) done.push(t);
        note(P, GRIP, 2);
      },
      drop(i, P) {
        to(P, { z: 1.02, carry: true });
        say(t, 'Drop');
        parts[i].states.push({ t: t + .07, mesh: meshOf(i), spot: P, y: .06, fall: 1.02 - (GRIP - DECK) });
        t = grip(OPEN, t);
        done.push(t + .3);
        note(P, 1.02, 2);
      },
      show(P, z, seconds, label) {
        to(P, { z, carry: true });
        say(t, label);
        t += seconds;
        note(P, z, 3);
      },
      touch(P, z, seconds, label, via) {
        to(P, { z, via });
        say(t, label);
        t += seconds;
        done.push(t);
        note(P, z, 4);
      },
      /* One closed or open path at one height and one speed. */
      path(at, seconds, label, z, n) {
        to(at(0), { z });
        say(t, label);
        lat.push({ t0: t, t1: t + seconds, law: cruise, fn: s => { const P = at(s); return [P.yaw, P.radius]; } });
        const P = at(1);
        cur.yaw = P.yaw; cur.radius = P.radius;
        api.bead = { t0: t, t1: t + seconds };
        for (let k = 0; k < n; k++) note(at(k / n), z, 5);
        t += seconds;
        done.push(t);
      },
      /* Reach and height together, for a sweep that exercises the joints. */
      sweep(P, z, seconds, label, law) {
        say(t, label);
        const end = sweep(P, t, seconds, law);
        if (Math.abs(z - cur.tip) > .001) lift(z, t, seconds);
        t = end;
        done.push(t);
        note(P, z, 5);
      },
      clear(seconds, label) {
        if (cur.tip < HI - .01) { say(t, 'Retract'); t = lift(HI, t); }
        say(t, label);
        t += seconds;
      },
      turn(i, mesh) {
        const last = parts[i].states[parts[i].states.length - 1];
        parts[i].states.push(Object.assign({}, last, { t, mesh }));
      },
      home() {
        let go = t;
        if (cur.tip < HI - .01) {
          const up = lift(HI, t);
          say(t, 'Lift');
          go = t + (up - t) * .55;
        }
        say(go, 'Return');
        const end = sweep({ yaw: home.yaw, radius: home.radius }, go);
        if (cur.gap !== OPEN) grip(OPEN, go);
        if (Math.abs(cur.tip - home.tip) > .001) lift(home.tip, Math.max(go, t), end - Math.max(go, t));
        t = end;
      }
    };
    def.run(api);
    labels.sort((a, b) => a.t - b.t);
    for (const track of [lat, ver, jaw]) track.sort((a, b) => a.t0 - b.t0);
    const duration = Math.ceil(t * 10) / 10;

    const raw = time => arm.solve(...value(lat, time, [home.yaw, home.radius]),
      value(ver, time, [home.tip])[0], value(jaw, time, [home.gap])[0]);
    let good = home;
    function pose(u) {
      const p = raw(clamp(u) * duration);
      if (p) good = p;
      return p || good;
    }
    function stage(u) {
      if (u <= 0) return 'At rest';
      if (u >= 1) return 'Complete';
      const time = u * duration;
      let text = 'Approach';
      for (let i = 0; i < labels.length && labels[i].t <= time; i++) text = labels[i].text;
      return text;
    }
    /* How far the belt has indexed: one pitch after every part it hands over. */
    const advance = time => feeds.reduce((sum, f) => sum + ease((time - f - .32) / .8), 0);
    let fixed = null, pads = null;
    function scene(u, M, frames) {
      const time = clamp(u) * duration;
      const stand = (P, y) => M.mul(M.trs(zero, [0, P.yaw, 0], unit), M.trs([P.radius, y, 0], zero, unit));
      if (!fixed) {
        fixed = (def.props || []).map(p => [p.mesh, stand(p.at, p.y || 0)]);
        pads = (def.props || []).filter(p => SIZE[p.mesh]).map(p => {
          const size = SIZE[p.mesh], c = Math.cos(p.at.yaw), s = Math.sin(p.at.yaw), r = p.at.radius + size[2];
          return [r * c, -r * s, c, s, size[0], size[1]];
        });
      }
      const items = fixed.slice();
      for (const part of parts) {
        let s = part.states[0];
        for (let i = 1; i < part.states.length && part.states[i].t <= time; i++) s = part.states[i];
        if (s.hand) {
          items.push([s.mesh, M.mul(frames.hand, M.trs([0, -arm.tool - (GRIP - DECK), 0], zero, unit))]);
          continue;
        }
        let radius = s.spot.radius, y = s.y;
        if (s.line != null) radius += (s.line - advance(time)) * def.pitch;
        if (s.fall != null) { const k = clamp((time - s.t) / .3); y = s.fall + (s.y - s.fall) * k * k; }
        items.push([s.mesh, stand({ yaw: s.spot.yaw, radius }, y)]);
      }
      return { items, pads };
    }
    function tracks(u) {
      const time = clamp(u) * duration, p = pose(u);
      let seg = null;
      for (let i = 0; i < lat.length && lat[i].t0 <= time; i++) seg = lat[i];
      return [seg ? seg.law(clamp((time - seg.t0) / (seg.t1 - seg.t0))) : 0,
        clamp((HI - p.tip) / (HI - GRIP)), clamp((OPEN - p.gap) / (OPEN - SHUT))];
    }
    const count = u => {
      const time = clamp(u) * duration;
      if (api.bead && def.length) return Math.round(def.length * cruise((time - api.bead.t0) / (api.bead.t1 - api.bead.t0)));
      return done.filter(d => d <= time + 1e-6).length;
    };
    return { duration, pose, raw, stage, scene, tracks, count, steps, total: def.length || done.length };
  }

  /* ------------------------------------------------------------ programs */
  const ring = (at, radius) => s => spot(at, radius * Math.cos(2 * Math.PI * s), radius * Math.sin(2 * Math.PI * s), 'bead');
  const BEAD = .32, COVER = DECK + .04;       // bead circle on the cover plate, and its top
  const DEFS = [
    {
      id: 'inspect', file: 's01_inspect.m', name: 'Vision inspection', chip: 'Inspect',
      line: 'The camera finds the mark. The tool holds 8 mm above it while the result is read.',
      units: ['feature', 'features'],
      thread: ['result bit', 'inspection result', 'QM · usage decision', 'stock released from QI']
    },
    {
      id: 'pick', file: 's02_pick_place.m', name: 'Pick and place', chip: 'Pick & place', zoom: 1, pitch: .5,
      line: 'Three parts leave the belt and land in the tray, one grip each.',
      units: ['part', 'parts'],
      thread: ['tray full', 'line supply logged', 'MM · transfer 311 to line', 'stock moves, value stays'],
      props: [{ mesh: 'belt', at: A }, { mesh: 'tray', at: B }],
      parts: [0, 1, 2].map(k => ({ mesh: 'puckB', at: belt, line: k })),
      run(p) { for (let k = 0; k < 3; k++) { p.pick(k, belt); p.put(k, slot(B, 2 - k, 'tray')); } p.home(); }
    },
    {
      id: 'pallet', file: 's03_palletize.m', name: 'Palletizing', chip: 'Palletize', zoom: 1, pitch: .6,
      line: 'Four cartons stacked two by two, closed as one handling unit.',
      units: ['carton', 'cartons'],
      thread: ['layer complete', 'handling unit labelled', 'PP · goods receipt 101', 'finished stock up'],
      props: [{ mesh: 'belt', at: A }, { mesh: 'pallet', at: PALLET }],
      parts: [0, 1, 2, 3].map(k => ({ mesh: 'carton', at: belt, line: k })),
      run(p) {
        [[.28, .21], [.28, -.21], [-.28, .21], [-.28, -.21]].forEach((d, k) => {
          p.pick(k, belt);
          p.put(k, spot(PALLET, d[0], d[1], 'pallet ' + (k + 1)));
        });
        p.home();
      }
    },
    {
      id: 'tend', file: 's04_tending.m', name: 'Machine tending', chip: 'Tend', zoom: 1,
      line: 'Load a blank, stand clear for the machine cycle, unload the finished part.',
      units: ['part', 'parts'],
      thread: ['cycle done', 'machine time logged', 'PP · confirmation CO11N', 'machine hours to the order'],
      props: [{ mesh: 'tray', at: RACK }, { mesh: 'tray', at: B }],
      parts: [0, 1, 2].map(k => ({ mesh: 'puckS', at: slot(RACK, k, 'blank') })).concat([{ mesh: 'puckB', at: slot(B, 2, 'done') }]),
      run(p) {
        p.pick(0, slot(RACK, 0, 'blank'));
        p.put(0, station, true);
        p.clear(1.5, 'Machine cycle');
        p.turn(0, 'puckB');
        p.pick(0, station);
        p.put(0, slot(B, 1, 'done'));
        p.home();
      }
    },
    {
      id: 'bead', file: 's05_bead.m', name: 'Sealant bead', chip: 'Seal', length: Math.round(2 * Math.PI * BEAD * 100),
      line: 'One closed path at one speed and one height. Speed and flow are logged together.',
      units: ['mm bead', 'mm bead'],
      thread: ['speed and flow trace', 'process curve stored', 'PP · actual quantity', 'usage variance shows'],
      props: [{ mesh: 'cover', at: S, y: DECK }],
      run(p) { p.shut(); p.path(ring(S, BEAD), 4.4, 'Dispense', COVER + .08, 8); p.home(); }
    },
    {
      id: 'bolt', file: 's06_fastening.m', name: 'Fastening', chip: 'Fasten',
      line: 'Four bolts in a cross pattern. Each one keeps its own torque record.',
      units: ['bolt', 'bolts'],
      thread: ['torque OK', 'curve per serial number', 'QM · results recorded', 'a claim traces to one unit'],
      props: [{ mesh: 'cover', at: S, y: DECK }],
      run(p) {
        p.shut();
        [[.3, .3], [-.3, -.3], [.3, -.3], [-.3, .3]].forEach((d, k) =>
          p.touch(spot(S, d[0], d[1], 'bolt ' + (k + 1)), COVER + .045, .55, 'Drive bolt ' + (k + 1), k ? .95 : HI));
        p.home();
      }
    },
    {
      id: 'sort', file: 's07_sort.m', name: 'AI sorting', chip: 'Sort', zoom: 1, pitch: .5,
      line: 'Each part passes the camera in the gripper. Good to the tray, reject to the bin.',
      units: ['part', 'parts'],
      thread: ['class per part', 'defect code logged', 'MM · scrap 551', 'scrap cost to the cost centre'],
      props: [{ mesh: 'belt', at: A }, { mesh: 'tray', at: B }, { mesh: 'bin', at: N }],
      parts: ['puckB', 'puckG', 'puckB'].map((mesh, k) => ({ mesh, at: belt, line: k })),
      run(p) {
        [slot(B, 2, 'good'), null, slot(B, 1, 'good')].forEach((good, k) => {
          p.pick(k, belt);
          p.show(station, 1.0, .45, 'Inspect');
          if (good) p.put(k, good); else p.drop(k, spot(N, 0, 0, 'reject'));
        });
        p.home();
      }
    },
    {
      id: 'kit', file: 's08_kitting.m', name: 'Kitting', chip: 'Kit', zoom: 1,
      line: 'Three different parts, one tray: a kit built for one order.',
      units: ['part', 'parts'],
      thread: ['kit complete', 'kit tied to the order', 'MM · goods issue 261', 'WIP up, stock down'],
      props: [{ mesh: 'tray', at: RACK }, { mesh: 'tray', at: B }],
      parts: ['puckB', 'puckG', 'puckS'].map((mesh, k) => ({ mesh, at: slot(RACK, k, 'rack') })),
      run(p) { for (let k = 2; k >= 0; k--) { p.pick(k, slot(RACK, k, 'rack')); p.put(k, slot(B, k, 'kit')); } p.home(); }
    },
    {
      id: 'health', file: 's09_health.m', name: 'Health check', chip: 'Health',
      line: 'The same sweep every shift. Drift from the baseline raises a notification.',
      units: ['move', 'moves'],
      thread: ['motor current trace', 'drift against baseline', 'PM · notification IW21', 'a planned stop, not a breakdown'],
      run(p) {
        const at = (yaw, radius, name) => ({ yaw: yaw * rad, radius, name });
        p.sweep(at(-28, 3.6, 'yaw low'), HI, 1.0, 'Yaw sweep');
        p.sweep(at(28, 3.6, 'yaw high'), HI, 2.0, 'Yaw sweep', cruise);
        p.sweep(at(0, 4.5, 'reach out'), 1.2, 1.3, 'Reach out');
        p.sweep(at(0, 2.75, 'reach in'), 1.9, 1.5, 'Reach in', cruise);
        p.sweep(at(0, 3.4, 'high'), 2.5, 1.0, 'Raise');
        p.sweep(at(0, 3.4, 'low'), .7, 1.5, 'Lower', cruise);
        p.home();
      }
    },
    {
      id: 'twin', file: 's10_twin.m', name: 'Twin calibration', chip: 'Calibrate', zoom: 1,
      line: 'Three touch points align the digital twin with the real cell.',
      units: ['point', 'points'],
      thread: ['positions latched', 'twin offset updated', 'PP · routing time CA02', 'new standard cost CK11N'],
      props: [{ mesh: 'post', at: DATUM[0] }, { mesh: 'post', at: DATUM[1] }],
      run(p) {
        p.shut();
        p.touch(spot(DATUM[0], 0, 0, 'datum 1'), .7, .4, 'Touch datum 1');
        p.touch(station, DECK + .08, .4, 'Touch mark');
        p.touch(spot(DATUM[1], 0, 0, 'datum 2'), .7, .4, 'Touch datum 2');
        p.home();
      }
    }
  ];

  /* ------------------------------------------------------ MATLAB listing
     The program on screen as two matrices: targets, and what to do there. */
  const ACTS = ['', 'pick', 'place', 'hover', 'touch', 'pass'];
  const pad = (v, n) => { const s = String(v); return ' '.repeat(Math.max(0, n - s.length)) + s; };
  function listing(def, steps) {
    const rows = [], order = [];
    for (const step of steps) {
      const row = [(step.P.yaw / rad).toFixed(1), Math.round(step.P.radius * 100), Math.round(step.z * 100)];
      let at = rows.findIndex(r => r.key === row.join());
      if (at < 0) { at = rows.length; rows.push({ key: row.join(), row, name: step.P.name }); }
      order.push((at + 1) + ' ' + step.act);
    }
    const used = [...new Set(steps.map(s => s.act))].sort().map(a => a + ' ' + ACTS[a]).join('   ');
    const out = ['% ' + def.file + '  -  program on screen, as two matrices',
      '% Rows of P are bench targets. Rows of S are [point action].',
      '%       yaw  radius     z       deg, mm, mm above the bench'];
    rows.forEach((r, i) => out.push((i ? '      ' : 'P = [ ') + pad(r.row[0], 5) + pad(r.row[1], 8) + pad(r.row[2], 6) +
      (i === rows.length - 1 ? ' ];' : '   ') + '   % ' + pad(i + 1, 2) + ' ' + r.name));
    out.push('% actions:  ' + used);
    for (let i = 0; i < order.length; i += 5) {
      const last = i + 5 >= order.length;
      out.push((i ? '      ' : 'S = [ ') + order.slice(i, i + 5).join(';  ') + (last ? ' ];' : ''));
    }
    out.push('Q = zeros(size(S, 1), 4);            % joint targets, rad',
      'for k = 1:size(S, 1)',
      '    p = P(S(k, 1), :);',
      '    Q(k, :) = ik_arm(deg2rad(p(1)), p(2), p(3));',
      'end');
    return out.join('\n');
  }

  /* ----------------------------------------------------------- the list */
  const list = DEFS.map((def, i) => {
    const built = def.run ? compile(def) : {
      duration: first.duration, pose: first.pose, raw: first.pose, stage: () => null, scene: null, tracks: () => null,
      count: u => (u >= .53 ? 1 : 0), total: 1,
      steps: [{ P: { yaw: arm.target.yaw, radius: arm.target.radius, name: 'mark' }, z: DECK + .08, act: 3 }]
    };
    const total = built.total;
    const path = [];
    for (let k = 0; k <= 180; k++) {
      const p = built.pose(k / 180);
      path.push([p.radius * Math.cos(p.yaw), p.tip, -p.radius * Math.sin(p.yaw)]);
    }
    let low = Infinity, tight = Infinity;
    for (let k = 0; k <= 400; k++) { const p = built.pose(k / 400); low = Math.min(low, p.tip); tight = Math.min(tight, p.gap); }
    const stops = [];
    for (const step of built.steps) {
      if (step.act === 5) continue;
      const key = step.P.yaw.toFixed(3) + step.P.radius.toFixed(3);
      if (!stops.some(s => s.key === key)) stops.push({ key, at: [step.P.radius * Math.cos(step.P.yaw), DECK, -step.P.radius * Math.sin(step.P.yaw)] });
    }
    return {
      id: def.id, index: i + 1, name: def.name, chip: def.chip, line: def.line, file: def.file,
      units: def.units, total, thread: def.thread, zoom: def.zoom || 0,
      duration: built.duration, pose: built.pose, raw: built.raw, stage: built.stage, scene: built.scene,
      tracks: built.tracks, count: u => Math.min(total, built.count(u)),
      path, stops: stops.map(s => s.at), code: listing(def, built.steps),
      clearance: Math.round((low - DECK) * 100), gap: Math.round(tight * 100)
    };
  });

  let active = list[0];
  arm.scenarios = list;
  arm.scenario = () => active;
  arm.pose = u => active.pose(u);
  arm.stage = u => active.stage(u);
  arm.scene = (u, M, frames) => (active.scene ? active.scene(u, M, frames) : null);
  arm.tracks = u => active.tracks(u);
  arm.zoom = 0;
  arm.zoomTarget = 0;
  arm.use = function (id, autoplay) {
    const next = list.find(s => s.id === id) || list[0];
    const changed = next !== active;
    active = next;
    arm.duration = next.duration;
    arm.zoomTarget = next.zoom;
    arm.bearingTarget = next.zoom ? 32 : 0;
    if (arm.restart) arm.restart(!!autoplay);
    if (changed) document.dispatchEvent(new CustomEvent('ck:arm-scenario', { detail: { id: next.id } }));
    return next;
  };
})(window.InspectionArm);
