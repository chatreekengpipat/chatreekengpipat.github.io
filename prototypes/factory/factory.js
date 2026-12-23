/* Smart factory line · concept simulation. One file, two parts.

   Part A · the model. No DOM, no WebGL: it also runs in Node (test/check.mjs).
   Everything is a pure function of the time t in seconds.
     1 unit = 100 mm. x east, z south (towards the camera), y up.
     Heading 0 = +x, positive towards -z (the arm's yaw sign): the direction of
     heading a is (cos a, -sin a) in (x, z); base matrix M.trs([x,0,z],[0,a,0],[1,1,1]).

   Units of CKFactory.state(t):
     RADIANS  arms[].head, arms[].yaw, amr[].yaw, units[].yaw, m04.angle, m07.angle,
              and every angle inside arms[].pose (what InspectionArm.solve returned)
     0..1     m02.open (1 = fingers open), m04.quill (1 = down, travel 0.58),
              m07.optic (1 = down, travel 0.20), m09.scan, units[].cutP, units[].weldP
     units    x, y, z, radius, tip, gap, m01.trayY (tray top face), m02.x (carriage),
              m02.y (height of the base of a unit in the gripper), m04.x / m07.x
              (shuttle centre; z is plan.CNC.z / plan.LASER.z), m09.belt (surface travel)
     boolean  m04.cut, m07.weld, units[].carried, units[].gold
     k | null arms[].holding, amr[].load: the serial index k of the unit, null when empty
              (compare with != null: k may be 0)
   The tables in plan.prog are in DEGREES (yaw) and units, as in the build spec.
   CKFactory.view() and the cam object of CKFactory.camera() use DEGREES for
   bearing and elev (0 looks north, positive turns the camera east).

   Part B · the shell: DOM, loader, frame loop, input, HUD. It drives the WebGL
   scene of factory-scene.js only through CKFactory.scene.create(). */
(function () {
  'use strict';
  if (window.CKFactory) return;
  const script = typeof document !== 'undefined' ? document.currentScript : null;

  /* ====================================================================
     Part A · model
     ==================================================================== */
  const rad = Math.PI / 180;
  const T = 6, FLEET = 4, LOOP = T * FLEET, FLOW = 41.4, T_START = 52, T_STILL = 53.95;
  const DECK = .51, GH = .64, P = .65, UNIT_H = .86, GRIP = DECK + GH, LOW = 1.6, HOVER = 2.4, PASS = 2.6, OPEN = .52, SHUT = .26, SW = 28;
  const LC = 3.6, R1R = 3.2, R_TAB = LC - P, R_PASS = 4 - P, STROKE = 2.0, Y_OUT = 3.4, Y_IN = 2.0, G_CARRY = 3.7;
  const clamp = u => Math.min(1, Math.max(0, u));
  const ease = u => { u = clamp(u); return u * u * u * (10 + u * (6 * u - 15)); };
  const cruise = u => { u = clamp(u); const a = .18, v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2); };
  const mod = (a, n) => a - n * Math.floor(a / n);          /* never ((a % n) + n) % n: it rounds to 0 at the period */
  const lerp = (a, b, u) => a + (b - a) * u;
  const dir = a => [Math.cos(a), -Math.sin(a)];             /* heading -> (x, z) */
  const cw = a => [Math.sin(a), Math.cos(a)];               /* clockwise normal, seen from above */
  const LAWS = { ease, cruise };
  /* A track holds its last value between segments and repeats every takt. */
  function track(segs) {
    const all = [];
    for (const s of segs) for (const k of [-2, -1, 0, 1]) all.push([s[0] + k * T, s[1] + k * T, s[2], s[3], LAWS[s[4]] || ease]);
    all.sort((a, b) => a[0] - b[0]);
    const n = all.length;
    return t => {
      const p = mod(t, T);
      let seg = all[0];
      for (let i = 0; i < n; i++) { if (all[i][0] <= p) seg = all[i]; else break; }
      return seg[2] + (seg[3] - seg[2]) * seg[4]((p - seg[0]) / (seg[1] - seg[0]));
    };
  }

  /* ---------------------------------------------------------------- layout */
  const R2 = { x: -4, z: 0 };
  const dC = dir(2 * SW * rad);
  const CNC = { x: R2.x + LC * dC[0], z: R2.z + LC * dC[1] };
  const a1 = -2 * SW * rad, d1 = dir(a1), c1 = cw(a1);
  const R1 = { x: CNC.x - R1R * d1[0] - P * c1[0], z: CNC.z - R1R * d1[1] - P * c1[1] };
  const ARMS = [
    { id: 'R1', tag: 'M03', x: R1.x, z: R1.z, deg: -SW },
    { id: 'R2', tag: 'M05', x: R2.x, z: R2.z, deg: SW },
    { id: 'R3', tag: 'M06', x: -R2.x, z: 0, deg: 180 + SW },
    { id: 'R4', tag: 'M08', x: -R1.x, z: -R1.z, deg: 180 - SW }
  ];
  for (const a of ARMS) a.head = a.deg * rad;
  const LASER = { x: -CNC.x, z: -CNC.z };
  const NEST = { x: R1.x + R1R, z: R1.z + P };              /* unit centre on the nest; M03 grips the north tenon */
  const BELT0 = { x: -NEST.x, z: -NEST.z };
  const BELT_RUN = 2.6, ROLL = 1.2;
  const BELT1 = { x: BELT0.x - BELT_RUN, z: BELT0.z };
  const DOCK_S = { x: BELT1.x - ROLL, z: BELT0.z };
  const DOCK_N = { x: 3.5, z: NEST.z }, TRAY = { x: 4.65, z: NEST.z }, SLOT = { x: 5.95, z: NEST.z };
  const PASS_PT = { x: 0, y: PASS - GH, z: 0 }, LCTRL = { x: 5.7, z: 4.6 }, TRUNK_X = 7.05;

  /* ------------------------------------------------- programs (phase in the takt)
     [t0, t1, from, to, law]: yaw in degrees, radius, tip and gap in units. */
  const PROG = {
    M03: { yaw: [[3.8, 5.0, SW, -SW], [6.7, 8.1, -SW, SW]], radius: R1R,
           tip: [[2.4, 2.9, LOW, GRIP], [3.2, 3.65, GRIP, LOW], [4.75, 5.2, LOW, GRIP], [5.45, 5.8, GRIP, LOW]],
           gap: [[2.9, 3.2, OPEN, SHUT], [5.2, 5.45, SHUT, OPEN]] },
    M05: { yaw: [[3.75, 5.1, SW, -SW], [6.7, 8.3, -SW, SW]], radius: [[3.75, 4.7, R_TAB, R_PASS], [6.7, 8.3, R_PASS, R_TAB]],
           tip: [[2.6, 3.2, HOVER, GRIP], [3.5, 4.0, GRIP, PASS], [6.5, 6.8, PASS, PASS + .3], [7.3, 8.3, PASS + .3, HOVER]],
           gap: [[3.2, 3.5, OPEN, SHUT], [6.2, 6.5, SHUT, OPEN]] },
    M06: { yaw: [[7.0, 8.35, -SW, SW], [9.3, 10.9, SW, -SW]], radius: [[7.4, 8.35, R_PASS, R_TAB], [9.3, 10.9, R_TAB, R_PASS]],
           tip: [[8.1, 8.6, PASS, GRIP], [8.9, 9.35, GRIP, PASS]],
           gap: [[5.3, 5.6, OPEN, SHUT], [8.6, 8.9, SHUT, OPEN]] },
    M08: { yaw: [[1.1, 2.3, -SW, SW], [3.9, 5.3, SW, -SW]], radius: R1R,
           tip: [[.3, .65, LOW, GRIP], [.9, 1.35, GRIP, LOW], [2.3, 2.75, LOW, GRIP], [3.05, 3.5, GRIP, LOW]],
           gap: [[.65, .9, OPEN, SHUT], [2.75, 3.05, SHUT, OPEN]] }
  };
  const TRACKS = {
    trayY: [[2.4, 3.1, Y_OUT, DECK], [4.3, 4.9, DECK, Y_IN], [5.4, 5.9, Y_IN, Y_OUT]],
    gantX: [[3.3, 5.5, TRAY.x, NEST.x], [6.6, 7.7, NEST.x, TRAY.x, 'cruise']],
    gantY: [[1.75, 1.95, G_CARRY, Y_OUT], [2.2, 2.4, Y_OUT, G_CARRY], [5.0, 6.0, G_CARRY, DECK], [6.3, 7.1, DECK, G_CARRY]],
    gantGap: [[1.95, 2.2, 1, 0], [6.0, 6.3, 0, 1]],                 /* 1 open, 0 closed */
    cncShut: [[5.75, 6.4, 0, 1], [8.15, 8.9, 1, 0]],                /* table x = load point -/+ STROKE * s */
    lasShut: [[3.05, 3.75, 0, 1], [5.5, 6.15, 1, 0]],
    cncQuill: [[6.4, 6.5, 0, 1], [8.05, 8.15, 1, 0]],
    lasQuill: [[3.75, 3.85, 0, 1], [5.4, 5.5, 1, 0]]
  };
  /* Rotary tables: monotone, exactly one turn per takt. Local clock starts at `start`. */
  const ROTARY = { M04: { start: 4.65, a: 1.85, b: 3.4, c: 5.45, d: 5.95, big: 338, sign: -1 },
                   M07: { start: 2.05, a: 1.8, b: 3.35, c: 5.45, d: 5.95, big: 338, sign: 1 } };
  const WORK = { cut: [.5, 2.05], weld: [3.85, 5.4], belt: [5.0, 7.8], rollOut: [2.2, 3.2], rollIn: [3.2, 4.2],
                 slideOut: [0, .6], pushIn: [4.9, 5.4], bothClosed: [5.6, 6.2] };
  const AMR = { t0: 32.0, waitS: 1.25, runN: 5.5, waitN: 1.55 };    /* t0: unit age at which its vehicle stops at the south dock */

  const armTrack = ARMS.map(a => {
    const p = PROG[a.tag], fix = v => typeof v === 'number' ? (() => v) : track(v);
    return { yaw: fix(p.yaw), radius: fix(p.radius), tip: fix(p.tip), gap: fix(p.gap) };
  });
  const trayY = track(TRACKS.trayY), gantX = track(TRACKS.gantX), gantY = track(TRACKS.gantY), gantGap = track(TRACKS.gantGap);
  const cncShut = track(TRACKS.cncShut), lasShut = track(TRACKS.lasShut), cncQuill = track(TRACKS.cncQuill), lasQuill = track(TRACKS.lasQuill);
  function rotary(r) {
    return t => {
      const n = Math.floor((t - r.start) / T), u = mod(t - r.start, T);
      const p = u < r.c ? r.big * ease((u - r.a) / (r.b - r.a)) : r.big + (360 - r.big) * ease((u - r.c) / (r.d - r.c));
      return r.sign * (360 * n + p) * rad;
    };
  }
  const cncAngle = rotary(ROTARY.M04), lasAngle = rotary(ROTARY.M07);
  const within = (t, w) => { const p = mod(t, T); return p >= w[0] && p <= w[1]; };
  const cutOn = t => within(t, WORK.cut), weldOn = t => within(t, WORK.weld);
  const beltS = t => BELT_RUN * (Math.floor((t - 5.0) / T) + ease(mod(t - 5.0, T) / 2.8));

  /* i = 0..3. Raw targets (yaw in degrees) and the hand: where the unit base hangs. */
  function armRaw(i, t, o) {
    const p = armTrack[i];
    o = o || {};
    o.yaw = p.yaw(t); o.radius = p.radius(t); o.tip = p.tip(t); o.gap = p.gap(t);
    return o;
  }
  const rawScratch = {};
  function hand(i, t, o) {
    const a = ARMS[i], r = armRaw(i, t, rawScratch), d = (a.deg + r.yaw) * rad;
    o = o || {};
    o.x = a.x + r.radius * Math.cos(d); o.z = a.z + r.radius * -Math.sin(d); o.y = r.tip - GH; o.yaw = d; o.gap = r.gap;
    return o;
  }

  /* The arm's inverse kinematics is InspectionArm.solve (kinematics.js). This copy
     of the same formulas is used only where that script has not loaded yet (the
     overlay tags on the poster); test/check.mjs asserts the two agree. */
  const KIN = { base: 1.55, upper: 2.96, fore: 3.94, tool: 1.59, stops: [[-32, 32], [68, 125], [-137, -82], [-12, 52]] };
  function solveLocal(yaw, radius, tip, gap) {
    const h = tip + KIN.tool - KIN.base, reach = Math.hypot(radius, h);
    if (reach <= Math.abs(KIN.upper - KIN.fore) + .05 || reach >= KIN.upper + KIN.fore - .05 ||
        radius <= 0 || gap < .18 || gap > .56 || tip < .51 + .075) return null;
    const cosine = (reach * reach - KIN.upper * KIN.upper - KIN.fore * KIN.fore) / (2 * KIN.upper * KIN.fore);
    const elbow = -Math.acos(Math.max(-1, Math.min(1, cosine)));
    const shoulder = Math.atan2(h, radius) - Math.atan2(KIN.fore * Math.sin(elbow), KIN.upper + KIN.fore * Math.cos(elbow));
    const wrist = -shoulder - elbow, angles = [yaw, shoulder, elbow, wrist];
    if (!angles.every((v, i) => v >= KIN.stops[i][0] * rad && v <= KIN.stops[i][1] * rad) || !Number.isFinite(gap)) return null;
    return { yaw, shoulder, elbow, wrist, gap, tip, radius, readings: [...angles.map(v => v / rad), gap * 100] };
  }
  const solve = (yaw, radius, tip, gap) => {
    const arm = window.InspectionArm;
    return arm && arm.solve ? arm.solve(yaw, radius, tip, gap) : solveLocal(yaw, radius, tip, gap);
  };
  let warned = false;
  const lastGood = [null, null, null, null];

  /* ---------------------------------------- AMR lane: lines and fillet arcs, analytic tangent */
  const LANE = (function () {
    const zN = -8.3, xW = -6.35, ru = (DOCK_S.x - xW) / 2, zS = DOCK_S.z + .35 + ru;
    const k = DOCK_N.x / DOCK_S.x;                          /* the diagonal passes through the origin */
    const A1z = 3.0;
    const way = [[DOCK_S.x, DOCK_S.z, 0], [DOCK_S.x, A1z, 1.6], [DOCK_N.x, A1z * k, 1.6], [DOCK_N.x, DOCK_N.z, 0], [DOCK_N.x, zN, 1.2], [xW, zN, 1.2], [xW, zS, ru], [DOCK_S.x, zS, ru]];
    const n = way.length, segs = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = v => Math.hypot(v[0], v[1]), unit = v => { const l = len(v); return [v[0] / l, v[1] / l]; };
    const cut = way.map((p, i) => {                         /* tangent points of each fillet */
      const a = way[(i + n - 1) % n], b = way[(i + 1) % n], u = unit(sub(a, p)), v = unit(sub(b, p)), r = p[2];
      if (!r) return { in: p, out: p };
      const ang = Math.acos(u[0] * v[0] + u[1] * v[1]), tl = r / Math.tan(ang / 2);
      const pin = [p[0] + u[0] * tl, p[1] + u[1] * tl], pout = [p[0] + v[0] * tl, p[1] + v[1] * tl];
      const bis = unit([u[0] + v[0], u[1] + v[1]]), c = [p[0] + bis[0] * r / Math.sin(ang / 2), p[1] + bis[1] * r / Math.sin(ang / 2)];
      const a0 = Math.atan2(pin[1] - c[1], pin[0] - c[0]), a1 = Math.atan2(pout[1] - c[1], pout[0] - c[0]);
      let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      return { in: pin, out: pout, c, r, a0, d };
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = cut[i].out, b = cut[j].in, L = len(sub(b, a));
      if (L > 1e-9) segs.push({ kind: 'line', a, b, L });
      if (cut[j].r) segs.push({ kind: 'arc', c: cut[j].c, r: cut[j].r, a0: cut[j].a0, d: cut[j].d, L: Math.abs(cut[j].d) * cut[j].r });
    }
    let total = 0; for (const s of segs) { s.s0 = total; total += s.L; }
    function at(s, o) {
      s = mod(s, total); let g = segs[0]; for (let i = 0; i < segs.length; i++) { if (segs[i].s0 <= s) g = segs[i]; else break; }
      const u = (s - g.s0) / g.L;
      o = o || {};
      if (g.kind === 'line') { o.x = g.a[0] + (g.b[0] - g.a[0]) * u; o.z = g.a[1] + (g.b[1] - g.a[1]) * u; o.yaw = Math.atan2(-(g.b[1] - g.a[1]), g.b[0] - g.a[0]); return o; }
      const a = g.a0 + g.d * u, tx = -Math.sin(a) * Math.sign(g.d), tz = Math.cos(a) * Math.sign(g.d);
      o.x = g.c[0] + g.r * Math.cos(a); o.z = g.c[1] + g.r * Math.sin(a); o.yaw = Math.atan2(-tz, tx);
      return o;
    }
    let north = 0, centre = 0, b1 = 1e9, b2 = 1e9; const q = {};
    for (let s = 0; s < total; s += .002) { at(s, q); const e1 = Math.hypot(q.x - DOCK_N.x, q.z - DOCK_N.z), e2 = Math.hypot(q.x, q.z); if (e1 < b1) { b1 = e1; north = s; } if (e2 < b2) { b2 = e2; centre = s; } }
    return { at, total, north, centre, segs, way };
  })();
  function amrS(tau) {
    tau = mod(tau, LOOP);
    const a = AMR.waitS, b = a + AMR.runN, c = b + AMR.waitN;
    if (tau < a) return 0;
    if (tau < b) return LANE.north * cruise((tau - a) / AMR.runN);
    if (tau < c) return LANE.north;
    return LANE.north + (LANE.total - LANE.north) * cruise((tau - c) / (LOOP - c));
  }
  /* Vehicle j (0..3). tau = 0 when it stops at the south dock. */
  function amr(j, t, o) { o = LANE.at(amrS(t - AMR.t0 - j * T), o); o.y = DECK; return o; }
  const amrMoving = (j, t) => { const tau = mod(t - AMR.t0 - j * T, LOOP), b = AMR.waitS + AMR.runN; return tau >= AMR.waitS && (tau < b || tau >= b + AMR.waitN); };

  /* ---------------------------------------- the unit: one holder at a time
     Holder i is active from unit age `from` until the next one starts. */
  const HOLD = [
    { from: 0, name: 'M01 store out', tag: 'M01', grip: 0 },
    { from: 2.2, name: 'M02 gantry', tag: 'M02', grip: 1 },
    { from: 6.0, name: 'M02 nest', tag: 'M02', grip: 0 },
    { from: 9.2, name: 'M03 arm', tag: 'M03', grip: 1, arm: 0 },
    { from: 11.2, name: 'M04 machining', tag: 'M04', grip: 0 },
    { from: 15.5, name: 'M05 arm', tag: 'M05', grip: 1, arm: 1 },
    { from: 18.2, name: 'M06 arm', tag: 'M06', grip: 1, arm: 2 },
    { from: 20.6, name: 'M07 laser', tag: 'M07', grip: 0 },
    { from: 24.9, name: 'M08 arm', tag: 'M08', grip: 1, arm: 3 },
    { from: 26.75, name: 'M09 conveyor', tag: 'M09', grip: 0 },
    { from: 33.2, name: 'M10 AMR', tag: 'M10', grip: 0 },
    { from: 39.2, name: 'M01 store in', tag: 'M01', grip: 0 }
  ];
  function holderPose(i, k, t, o) {
    const a = t - k * T;
    switch (i) {
      case 0: o.x = lerp(SLOT.x, TRAY.x, ease(a / .6)); o.z = TRAY.z; o.y = trayY(t); o.yaw = 0; break;
      case 1: o.x = gantX(t); o.z = TRAY.z; o.y = gantY(t); o.yaw = 0; break;
      case 2: o.x = NEST.x; o.z = NEST.z; o.y = DECK; o.yaw = 0; break;
      case 3: hand(0, t, o); break;
      case 4: o.x = CNC.x - STROKE * cncShut(t); o.z = CNC.z; o.y = DECK; o.yaw = cncAngle(t); break;
      case 5: hand(1, t, o); break;
      case 6: hand(2, t, o); break;
      case 7: o.x = LASER.x + STROKE * lasShut(t); o.z = LASER.z; o.y = DECK; o.yaw = lasAngle(t); break;
      case 8: hand(3, t, o); break;
      case 9: o.x = lerp(BELT0.x, BELT1.x, ease((a - 29.0) / 2.8)) + lerp(0, DOCK_S.x - BELT1.x, ease((a - 32.2) / 1.0)); o.z = BELT0.z; o.y = DECK; o.yaw = 0; break;
      case 10: { const veh = mod(k, FLEET); amr(veh, t + (veh - k) * T, o); break; }
      default: o.x = lerp(DOCK_N.x, TRAY.x, ease((a - 39.2) / 1.0)) + lerp(0, SLOT.x - TRAY.x, ease((a - 40.9) / .5)); o.z = TRAY.z; o.y = trayY(t); o.yaw = 0;
    }
    return o;
  }
  /* The offset of each holder is captured once per unit from the pose under the
     previous holder at the switch time, never per frame: no authored jump is possible. */
  const chains = new Map();
  function chain(k) {
    let offs = chains.get(k);
    if (offs) return offs;
    offs = [];
    const h = {}, t0 = k * T;
    let px = SLOT.x, pz = TRAY.z, py = Y_OUT, pyaw = Math.PI / 2;
    for (let i = 0; i < HOLD.length; i++) {
      const ts = t0 + HOLD[i].from;
      if (i) {                                               /* pose under the previous holder at the switch */
        const q = holderPose(i - 1, k, ts, h), o = offs[i - 1], c = Math.cos(q.yaw), s = Math.sin(q.yaw);
        px = q.x + o.a * c + o.b * s; pz = q.z - o.a * s + o.b * c; py = q.y + o.y; pyaw = q.yaw + o.yaw;
      }
      const q = holderPose(i, k, ts, h), c = Math.cos(q.yaw), s = Math.sin(q.yaw), dx = px - q.x, dz = pz - q.z;
      offs.push({ a: dx * c - dz * s, b: dx * s + dz * c, y: py - q.y, yaw: pyaw - q.yaw });
    }
    if (chains.size >= 32) chains.delete(chains.keys().next().value);
    chains.set(k, offs);
    return offs;
  }
  const holdScratch = {};
  /* Unit k at time t, or null outside 0 <= age < FLOW. Fills o with x, y, z, yaw, age, hi (holder index). */
  function unit(k, t, o) {
    const a = t - k * T;
    if (a < 0 || a >= FLOW) return null;
    const offs = chain(k);
    let i = 0;
    for (let j = 1; j < HOLD.length; j++) if (HOLD[j].from <= a) i = j;
    const h = holderPose(i, k, t, holdScratch), f = offs[i], c = Math.cos(h.yaw), s = Math.sin(h.yaw);
    o = o || {};
    o.k = k; o.age = a; o.hi = i;
    o.x = h.x + f.a * c + f.b * s; o.z = h.z - f.a * s + f.b * c; o.y = h.y + f.y; o.yaw = h.yaw + f.yaw;
    return o;
  }
  const tenons = p => { const u = dir(p.yaw); return [[p.x + P * u[0], p.z + P * u[1]], [p.x - P * u[0], p.z - P * u[1]]]; };

  /* ---------------------------------------- integration layer: the 14 signals of one takt
     level: how far the signal travels (index into plan.levels). tag: the machine whose
     duct carries the pulse; from / to: the machines whose lamps show the handoff. */
  const LEVELS = ['CELL', 'PLC', 'MES', 'ERP', 'FINANCE'];
  const SCHEDULE = [
    { id: 'issue', phase: 0.00, age: 0.0, from: 'M01', to: 'M01', tag: 'M01', duct: 'M01', level: 4, stamp: '261', line: 'M01 · goods issue 261 · raw stock -1, production order debited' },
    { id: 'pass', phase: 0.20, age: 18.2, from: 'M05', to: 'M06', tag: 'M05', duct: 'M05', level: 1, line: 'M05 > M06 · handover in mid-air' },
    { id: 'nest', phase: 0.30, age: 6.3, from: 'M02', to: 'M02', tag: 'M02', duct: 'M02', level: 1, line: 'M02 > nest' },
    { id: 'conf20', phase: 0.90, age: 24.9, from: 'M07', to: 'M08', tag: 'M07', duct: 'M07', level: 4, stamp: 'CO11N', line: 'M07 · CO11N operation 0020 · activity posted to the order' },
    { id: 'qm', phase: 1.80, age: 31.8, from: 'M09', to: 'M09', tag: 'M09', duct: 'M09', level: 3, stamp: 'QM', line: 'M09 · QM results recorded' },
    { id: 'pick', phase: 2.20, age: 2.2, from: 'M01', to: 'M02', tag: 'M01', duct: 'M01', level: 1, line: 'M01 > M02' },
    { id: 'task', phase: 2.45, age: 32.45, from: 'M09', to: 'M10', tag: 'M10', duct: 'M10S', level: 3, line: 'M10 · EWM warehouse task' },
    { id: 'start20', phase: 2.60, age: 20.6, from: 'M06', to: 'M07', tag: 'M07', duct: 'M07', level: 2, line: 'M07 · operation 0020 started' },
    { id: 'start30', phase: 2.75, age: 26.75, from: 'M08', to: 'M09', tag: 'M09', duct: 'M09', level: 2, line: 'M09 · operation 0030 started' },
    { id: 'load', phase: 3.20, age: 9.2, from: 'M02', to: 'M03', tag: 'M03', duct: 'M03', level: 1, line: 'nest > M03' },
    { id: 'conf10', phase: 3.50, age: 15.5, from: 'M04', to: 'M05', tag: 'M04', duct: 'M04', level: 4, stamp: 'CO11N', line: 'M04 · CO11N operation 0010 · activity posted to the order' },
    { id: 'store', phase: 3.90, age: 39.9, from: 'M10', to: 'M01', tag: 'M10', duct: 'M10N', level: 1, line: 'M10 > M01' },
    { id: 'start10', phase: 5.20, age: 11.2, from: 'M03', to: 'M04', tag: 'M04', duct: 'M04', level: 2, line: 'M04 · operation 0010 started' },
    { id: 'receipt', phase: 5.40, age: 41.4, from: 'M01', to: 'M01', tag: 'M01', duct: 'M01', level: 4, stamp: '101', line: 'M01 · CO11N final, goods receipt 101 · finished stock +1, order credited' }
  ];
  const EVENT_LIFE = 1.2, HANDOFF = .6;

  /* ---------------------------------------- machines: tags, anchors, ducts
     at: where the overlay tag sits (world). focus: where the camera centres on a tap.
     duct: floor anchor of its duct and state ring (x, z); ring: state ring radius. */
  const TAGS = ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10'];
  const armM = (i, role, sap) => { const a = ARMS[i]; return { tag: a.tag, type: 'Arm', kind: 'arm', arm: i, role, x: a.x, z: a.z, head: a.head, at: [a.x, 2.05, a.z], focus: [a.x, 1.6, a.z], duct: [a.x, a.z], ring: 1.35, sap }; };
  const MACHINES = [
    { tag: 'M01', type: 'Flow rack with lift', kind: 'store', role: 'Store: issues blanks and takes back finished units', x: 6.1, z: NEST.z, at: [6.1, 4.6, NEST.z], focus: [5.3, 2.3, NEST.z], duct: [6.1, -3.2], ring: .42, sap: 'Goods issue 261 and goods receipt 101' },
    { tag: 'M02', type: 'Gantry and buffer nest', kind: 'gantry', role: 'Carries each blank overhead from the store to the nest', x: 2.3, z: NEST.z, at: [2.3, 5.6, NEST.z], focus: [2.3, 3.2, NEST.z], duct: [-.04, -6.9], ring: .42, sap: '' },
    armM(0, 'Loads the machining centre from the nest', ''),
    { tag: 'M04', type: 'Machining centre', kind: 'cell', role: 'Operation 0010: cuts the groove', x: CNC.x, z: CNC.z, at: [CNC.x - 3.3, 2.5, CNC.z], focus: [CNC.x - 1.2, 1, CNC.z], duct: [-5.29, -2.0], ring: .42, sap: 'CO11N confirmation, operation 0010' },
    armM(1, 'Unloads the machining centre and hands over in mid-air', ''),
    armM(2, 'Takes the unit in mid-air and loads the laser cell', ''),
    { tag: 'M07', type: 'Laser cell', kind: 'cell', role: 'Operation 0020: welds the seam', x: LASER.x, z: LASER.z, at: [LASER.x + 3.3, 2.5, LASER.z], focus: [LASER.x + 1.2, 1, LASER.z], duct: [5.29, 2.0], ring: .42, sap: 'CO11N confirmation, operation 0020' },
    armM(3, 'Unloads the laser cell onto the conveyor', ''),
    { tag: 'M09', type: 'Conveyor with vision tunnel', kind: 'belt', role: 'Operation 0030: inspects, then feeds the vehicle', x: -1.063, z: BELT0.z, at: [-1.75, 2.15, BELT0.z], focus: [-1.3, .9, BELT0.z], duct: [-1.0, 6.75], ring: .42, sap: 'QM results recording, operation 0030' },
    { tag: 'M10', type: 'Mobile robot, one of four', kind: 'amr', role: 'Returns finished units to the store', x: DOCK_S.x, z: DOCK_S.z, at: [DOCK_S.x, .95, DOCK_S.z], focus: [DOCK_S.x, .6, DOCK_S.z], duct: [DOCK_S.x, DOCK_S.z], ring: .75, sap: 'EWM warehouse task' }
  ];
  const BY_TAG = {}; MACHINES.forEach((m, i) => { m.index = i; m.prev = TAGS[(i + 9) % 10]; m.next = TAGS[(i + 1) % 10]; BY_TAG[m.tag] = m; });
  /* Ducts: east along the anchor's own z to the trunk, along the trunk, west to the controller. */
  const DUCTS = {};
  const duct = (key, p) => { const pts = [[p[0], p[1]], [TRUNK_X, p[1]], [TRUNK_X, LCTRL.z], [LCTRL.x + .45, LCTRL.z]]; let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); DUCTS[key] = { pts, len }; };
  for (const m of MACHINES) if (m.tag !== 'M10') duct(m.tag, m.duct);
  duct('M10S', [DOCK_S.x, DOCK_S.z + 1.05]); duct('M10N', [DOCK_N.x, DOCK_N.z + 1.05]);

  /* ---------------------------------------- envelopes (the boxes the clearance proof uses)
     fixed: [label, centre xyz, size xyz]. unit: [label, cx, cy, cz, sx, sy, sz] in the unit frame. */
  const COL_X = 3.3, HEAD_X = STROKE - .2;
  const ENVELOPES = {
    fixed: [
      ['M04 bed', [CNC.x - 1.275, .15, CNC.z], [4.55, .30, 1.2]],
      ['M04 column', [CNC.x - COL_X, 1.25, CNC.z], [.4, 2.5, .5]], ['M04 overarm', [CNC.x - (COL_X + .2 + HEAD_X + .22) / 2, 2.2, CNC.z], [COL_X + .2 - HEAD_X - .22, .4, .4]], ['M04 spindle head', [CNC.x - HEAD_X, 1.835, CNC.z], [.44, .43, .44]],
      ['M07 bed', [LASER.x + 1.275, .15, LASER.z], [4.55, .30, 1.2]],
      ['M07 column', [LASER.x + COL_X, 1.25, LASER.z], [.4, 2.5, .5]], ['M07 overarm', [LASER.x + (COL_X + .2 + HEAD_X + .22) / 2, 2.2, LASER.z], [COL_X + .2 - HEAD_X - .22, .4, .4]], ['M07 laser head', [LASER.x + HEAD_X, 1.835, LASER.z], [.44, .43, .44]],
      ['M02 nest block', [NEST.x, DECK / 2, NEST.z], [.9, DECK, 1.8]],
      ['M02 beam', [(NEST.x - .6 + 5.3) / 2, 5.45, NEST.z], [5.3 - NEST.x + .6, .3, .4]],
      ['M02 portal leg N', [1.3, 2.875, NEST.z - 1.4], [.3, 5.75, .3]], ['M02 portal leg S', [1.3, 2.875, NEST.z + 1.4], [.3, 5.75, .3]], ['M02 portal crosshead', [1.3, 5.75, NEST.z], [.3, .3, 3.1]],
      ['M01 rack', [6.1, 2.3, NEST.z], [1.6, 4.6, 3.4]], ['M01 lift post N', [5.22, 2.2, NEST.z - 1.1], [.12, 4.4, .12]], ['M01 lift post S', [5.22, 2.2, NEST.z + 1.1], [.12, 4.4, .12]],
      ['M09 conveyor body', [(DOCK_S.x + .65 + BELT0.x + .95) / 2, DECK / 2, BELT0.z], [BELT0.x + .95 - DOCK_S.x - .65, DECK, 1.9]],
      ['M09 vision roof', [-1.75, 2.05, BELT0.z], [1.2, .2, 2.46]], ['M09 vision leg N', [-1.75, .975, BELT0.z - 1.15], [1.2, 1.95, .16]], ['M09 vision leg S', [-1.75, .975, BELT0.z + 1.15], [1.2, 1.95, .16]],
      ['LC cabinet', [LCTRL.x, .9, LCTRL.z], [.9, 1.8, .6]], ['LC mast', [LCTRL.x, 2.55, LCTRL.z], [.12, 1.5, .12]]
    ],
    unit: [['plate', 0, .04, 0, 1.66, .08, .74], ['product', 0, .30, 0, .78, .44, .62], ['pillar', P, .32, 0, .36, .48, .36], ['pillar', -P, .32, 0, .36, .48, .36], ['tenon', P, .71, 0, .26, .30, .26], ['tenon', -P, .71, 0, .26, .30, .26]],
    amr: [1.9, DECK, 1.1], colX: COL_X, headX: HEAD_X
  };

  /* ---------------------------------------- busy windows per machine (takt chart, lamps) */
  function spans(list) {                                    /* [[t0, t1], ...] -> merged, inside 0..T */
    const cut = [];
    for (const s of list) { let a = mod(s[0], T), b = a + (s[1] - s[0]); if (b > T) { cut.push([a, T], [0, b - T]); } else cut.push([a, b]); }
    cut.sort((p, q) => p[0] - q[0]);
    const out = [];
    for (const s of cut) { const l = out[out.length - 1]; if (l && s[0] <= l[1] + 1e-9) l[1] = Math.max(l[1], s[1]); else out.push([s[0], s[1]]); }
    return out;
  }
  const segsOf = (...tables) => tables.flatMap(tb => typeof tb === 'number' ? [] : tb.map(s => [s[0], s[1]]));
  const carry = tag => HOLD.map((h, i) => h.tag === tag && h.grip ? [h.from, HOLD[i + 1].from] : null).filter(Boolean);
  const rot = r => [[r.start + r.a, r.start + r.b], [r.start + r.c, r.start + r.d]];
  const BUSY = {
    M01: spans([...segsOf(TRACKS.trayY), WORK.slideOut, WORK.rollIn, WORK.pushIn]),
    M02: spans([...segsOf(TRACKS.gantX, TRACKS.gantY, TRACKS.gantGap), ...carry('M02')]),
    M04: spans([...segsOf(TRACKS.cncShut, TRACKS.cncQuill), ...rot(ROTARY.M04)]),
    M07: spans([...segsOf(TRACKS.lasShut, TRACKS.lasQuill), ...rot(ROTARY.M07)]),
    M09: spans([WORK.belt, WORK.rollOut]),
    M10: spans([WORK.rollOut, WORK.rollIn])
  };
  for (const a of ARMS) { const p = PROG[a.tag]; BUSY[a.tag] = spans([...segsOf(p.yaw, p.radius, p.tip, p.gap), ...carry(a.tag)]); }
  const busy = (tag, t) => { const p = mod(t, T), b = BUSY[tag]; for (let i = 0; i < b.length; i++) if (p >= b[i][0] && p < b[i][1]) return true; return false; };

  /* ---------------------------------------- state(t): everything the scene and the HUD need */
  function blank() {
    const s = { t: 0, phase: 0, arms: [], m01: { trayY: 0 }, m02: { x: 0, y: 0, open: 0 },
      m04: { x: 0, z: CNC.z, angle: 0, quill: 0, cut: false }, m07: { x: 0, z: LASER.z, angle: 0, optic: 0, weld: false },
      m09: { belt: 0, scan: 0 }, amr: [], units: [], lamps: {}, counts: { issued: 0, received: 0, inProcess: 0 }, events: [],
      pool: { units: [], events: [] } };
    for (const a of ARMS) s.arms.push({ tag: a.tag, x: a.x, z: a.z, head: a.head, yaw: 0, radius: 0, tip: 0, gap: 0, pose: null, holding: null, lamp: 'wait' });
    for (let j = 0; j < FLEET; j++) s.amr.push({ tag: 'M10·' + (j + 1), x: 0, y: DECK, z: 0, yaw: 0, load: null, lamp: 'wait', moving: false });
    for (let i = 0; i < 8; i++) s.pool.units.push({ k: 0, sn: 0, age: 0, x: 0, y: 0, z: 0, yaw: 0, hi: 0, holder: '', carried: false, gold: false, cutP: 0, weldP: 0, stage: 0 });
    for (const e of SCHEDULE) s.pool.events.push({ id: e.id, tag: e.tag, level: e.level, since: 0, k: 0, sn: 0, from: e.from, to: e.to, duct: e.duct, line: e.line, index: 0 });
    for (const tag of TAGS) s.lamps[tag] = 'wait';
    return s;
  }
  function state(t, out) {
    const s = !out ? blank() : out.pool ? out : Object.assign(out, blank());     /* any object given is filled, then reused */
    s.t = t; s.phase = mod(t, T);
    for (let i = 0; i < 4; i++) {
      const a = s.arms[i];
      armRaw(i, t, a);
      a.yaw *= rad;
      const p = solve(a.yaw, a.radius, a.tip, a.gap);
      if (p) lastGood[i] = a.pose = p;
      else {
        if (!warned && typeof console !== 'undefined') { warned = true; console.warn('factory: ' + a.tag + ' pose out of reach at t = ' + t); }
        a.pose = a.pose || lastGood[i] || solve(SW * rad, R1R, GRIP, OPEN);
      }
      a.holding = null;
    }
    s.m01.trayY = trayY(t);
    s.m02.x = gantX(t); s.m02.y = gantY(t); s.m02.open = gantGap(t);
    s.m04.x = CNC.x - STROKE * cncShut(t); s.m04.angle = cncAngle(t); s.m04.quill = cncQuill(t); s.m04.cut = cutOn(t);
    s.m07.x = LASER.x + STROKE * lasShut(t); s.m07.angle = lasAngle(t); s.m07.optic = lasQuill(t); s.m07.weld = weldOn(t);
    s.m09.belt = beltS(t); s.m09.scan = 0;
    for (let j = 0; j < FLEET; j++) { const v = s.amr[j]; amr(j, t, v); v.load = null; v.moving = amrMoving(j, t); }
    /* units: oldest first. 0 <= age < FLOW, so inProcess always equals the carriers on the floor. */
    const last = Math.floor(t / T), first = Math.floor((t - FLOW) / T) + 1;
    let n = 0;
    for (let k = first; k <= last; k++) {
      const u = s.pool.units[n] || (s.pool.units[n] = {});
      if (!unit(k, t, u)) continue;
      const h = HOLD[u.hi];
      u.sn = 1000 + k; u.holder = h.tag; u.carried = !!h.grip; u.gold = mod(k, FLEET) === 0;
      u.cutP = ease((u.age - 12.5) / 1.55); u.weldP = ease((u.age - 21.85) / 1.55);
      u.stage = u.age >= 31.8 ? 3 : u.age >= 23.4 ? 2 : u.age >= 14.05 ? 1 : 0;
      if (h.arm != null) s.arms[h.arm].holding = k;
      else if (u.hi === 10) s.amr[mod(k, FLEET)].load = k;
      else if (u.hi === 9 && u.age >= 29 && u.age <= 31.8) s.m09.scan = Math.max(s.m09.scan, ease((.8 - Math.abs(u.x + 1.75)) / .25));
      s.units[n++] = u;
    }
    s.units.length = n;
    s.counts.issued = last + 1; s.counts.received = first; s.counts.inProcess = last + 1 - first;
    /* events fired within the last EVENT_LIFE seconds, in schedule order */
    let m = 0;
    for (let i = 0; i < SCHEDULE.length; i++) {
      const e = SCHEDULE[i], since = mod(t - e.phase, T);
      if (since >= EVENT_LIFE) continue;
      const v = s.pool.events[i];
      v.since = since; v.index = i; v.k = Math.round((t - since - e.age) / T); v.sn = 1000 + v.k;
      s.events[m++] = v;
    }
    s.events.length = m;
    /* lamps: gold for HANDOFF seconds after an event that names the machine, else in cycle or waiting */
    for (let i = 0; i < 10; i++) { const tag = TAGS[i]; s.lamps[tag] = busy(tag, t) ? 'run' : 'wait'; }
    for (let j = 0; j < FLEET; j++) s.amr[j].lamp = s.amr[j].moving ? 'run' : 'wait';
    for (let i = 0; i < m; i++) {
      const v = s.events[i];
      if (v.since >= HANDOFF) continue;
      if (v.from !== 'M10') s.lamps[v.from] = 'handoff';
      if (v.to !== 'M10') s.lamps[v.to] = 'handoff';
      if (v.from === 'M10' || v.to === 'M10') s.amr[mod(v.k, FLEET)].lamp = 'handoff';
    }
    for (let i = 0; i < 4; i++) s.arms[i].lamp = s.lamps[s.arms[i].tag];
    s.lamps.M10 = s.amr[0].lamp;
    return s;
  }

  /* ---------------------------------------- camera: orthographic, written here so that the
     overlay tags, the Node test and the renderer use the same numbers. */
  let fitPoints = null, fitSoft = null;
  /* The fixed point set of the fit, so the frame never pumps. Solids: every envelope, the
     gantry in flight, the body of a vehicle anywhere on the lane, the foot and the five frame
     origins of each arm at 24 phases padded 0.5. Floor paint that must stay on the canvas
     but may use the side margin (the duct trunk) is kept apart: points(true). */
  function points(soft) {
    if (fitPoints) return soft ? fitSoft : fitPoints;
    const pts = [];
    const boxp = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pts.push(x, y, z); };
    for (const f of ENVELOPES.fixed) { const c = f[1], s = f[2]; boxp(c[0] - s[0] / 2, c[0] + s[0] / 2, c[1] - s[1] / 2, c[1] + s[1] / 2, c[2] - s[2] / 2, c[2] + s[2] / 2); }
    boxp(NEST.x - .5, TRAY.x + .55, G_CARRY, 5.3, NEST.z - .85, NEST.z + .85);
    const q = {}, hx = ENVELOPES.amr[0] / 2, hz = ENVELOPES.amr[2] / 2;
    for (let s = 0; s < LANE.total; s += .1) {
      LANE.at(s, q);
      const c = Math.cos(q.yaw), n = Math.sin(q.yaw);
      for (const g of [[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]]) { const x = q.x + g[0] * c + g[1] * n, z = q.z - g[0] * n + g[1] * c; pts.push(x, 0, z, x, DECK, z); }
    }
    for (let i = 0; i < 4; i++) {
      const a = ARMS[i], r = {};
      for (let g = 0; g < 360; g += 15) pts.push(a.x + 1.3 * Math.cos(g * rad), 0, a.z + 1.3 * Math.sin(g * rad));
      for (let n = 0; n < 24; n++) {
        armRaw(i, n * T / 24, r);
        const p = solveLocal(r.yaw * rad, r.radius, r.tip, r.gap);
        if (!p) continue;
        const d = a.head + p.yaw, ux = Math.cos(d), uz = -Math.sin(d);
        const er = KIN.upper * Math.cos(p.shoulder), ey = KIN.base + KIN.upper * Math.sin(p.shoulder);
        const wr = er + KIN.fore * Math.cos(p.shoulder + p.elbow), wy = ey + KIN.fore * Math.sin(p.shoulder + p.elbow);
        for (const o of [[0, .5], [0, KIN.base], [er, ey], [wr, wy], [wr, wy - KIN.tool]]) { const x = a.x + o[0] * ux, z = a.z + o[0] * uz; boxp(x - .5, x + .5, Math.max(0, o[1] - .5), o[1] + .5, z - .5, z + .5); }
      }
    }
    fitPoints = new Float64Array(pts);
    let z0 = 1e9, z1 = -1e9;
    for (const key of Object.keys(DUCTS)) { const z = DUCTS[key].pts[1][1]; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    fitSoft = new Float64Array([TRUNK_X, 0, z0, TRUNK_X, 0, z1]);
    return soft ? fitSoft : fitPoints;
  }
  /* Bounds on the view plane, in units: W, H, cx, cy of the solids; W2, cx2 the width and
     the centre once the floor paint is added. */
  function frame(bearing, elev, o) {
    const b = bearing * rad, e = elev * rad, pts = points(), soft = fitSoft;
    const rx = Math.cos(b), rz = -Math.sin(b), ux = -Math.sin(b) * Math.sin(e), uy = Math.cos(e), uz = -Math.cos(b) * Math.sin(e);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < pts.length; i += 3) {
      const x = rx * pts[i] + rz * pts[i + 2], y = ux * pts[i] + uy * pts[i + 1] + uz * pts[i + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    o = o || {};
    o.W = x1 - x0; o.H = y1 - y0; o.cx = (x0 + x1) / 2; o.cy = (y0 + y1) / 2;
    for (let i = 0; i < soft.length; i += 3) { const x = rx * soft[i] + rz * soft[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; }
    o.W2 = x1 - x0; o.cx2 = (x0 + x1) / 2;
    return o;
  }
  /* Pure fit for a canvas of w x h CSS pixels. hud (optional): { top, bottom, side } bands
     the overlay keeps; by default 40 px on top, 36 px below (0 on wide one-row canvases), 3 % a side.
     The solids fit the safe rectangle; the floor paint only has to stay EDGE px inside the canvas,
     and the picture is centred on both. Returns the cam of camera() plus: frameW, frameH
     (units), dy (px the safe rectangle sits below the canvas centre), safe, hud, oneRow. */
  const EDGE = 3;
  function view(w, h, hud) {
    const oneRow = w >= 540 && w / h >= 1.3;
    const top = hud && hud.top != null ? hud.top : 40, bottom = hud && hud.bottom != null ? hud.bottom : oneRow ? 0 : 36, side = hud && hud.side != null ? hud.side : .03;
    const safeW = w * (1 - 2 * side), safeH = Math.max(1, h - top - bottom), s = safeW / safeH;
    const bearing = Math.max(-6, Math.min(8, -6 + 35 * (s - 1.3)));
    const elev = Math.max(28, Math.min(40, 40 - 36 * (s - .90)));
    const f = frame(bearing, elev);
    const scale = Math.min(.98 * Math.min(safeW / f.W, safeH / f.H), (w - 2 * EDGE) / f.W2), dy = (top - bottom) / 2;
    return { bearing, elev, scale, cx: f.cx2, cy: f.cy + dy / scale, frameW: f.W, frameH: f.H, dy, oneRow,
      hud: { top, bottom, side }, safe: { x: w * side, y: top, w: safeW, h: safeH } };
  }
  /* cam { bearing, elev (degrees), scale (px per unit), cx, cy (view-plane point at the canvas
     centre, units) } -> { vp, eye, right, up, back, project }. Pass `out` to reuse the object.
     vp: column-major world -> clip, y up, depth -1..1 (near = -1). project([x,y,z], into) ->
     [px, py] in CSS pixels from the canvas top-left. */
  const DEPTH = 40, FAR = 60;
  function camera(cam, w, h, out) {
    const o = out && out.vp ? out : { vp: new Array(16).fill(0), eye: [0, 0, 0], right: [0, 0, 0], up: [0, 0, 0], back: [0, 0, 0], w: 0, h: 0, scale: 0, cx: 0, cy: 0, project: null };
    const b = cam.bearing * rad, e = cam.elev * rad, sb = Math.sin(b), cb = Math.cos(b), se = Math.sin(e), ce = Math.cos(e);
    const r = o.right, u = o.up, k = o.back, m = o.vp, sx = 2 * cam.scale / w, sy = 2 * cam.scale / h;
    r[0] = cb; r[1] = 0; r[2] = -sb;
    u[0] = -sb * se; u[1] = ce; u[2] = -cb * se;
    k[0] = sb * ce; k[1] = se; k[2] = cb * ce;
    m[0] = r[0] * sx; m[1] = u[0] * sy; m[2] = -k[0] / DEPTH; m[3] = 0;
    m[4] = r[1] * sx; m[5] = u[1] * sy; m[6] = -k[1] / DEPTH; m[7] = 0;
    m[8] = r[2] * sx; m[9] = u[2] * sy; m[10] = -k[2] / DEPTH; m[11] = 0;
    m[12] = -cam.cx * sx; m[13] = -cam.cy * sy; m[14] = 0; m[15] = 1;
    o.eye[0] = k[0] * FAR; o.eye[1] = k[1] * FAR; o.eye[2] = k[2] * FAR;
    o.w = w; o.h = h; o.scale = cam.scale; o.cx = cam.cx; o.cy = cam.cy;
    if (!o.project) o.project = (p, into) => {
      const q = into || [0, 0];
      q[0] = o.w / 2 + (o.right[0] * p[0] + o.right[2] * p[2] - o.cx) * o.scale;
      q[1] = o.h / 2 - (o.up[0] * p[0] + o.up[1] * p[1] + o.up[2] * p[2] - o.cy) * o.scale;
      return q;
    };
    return o;
  }

  /* ---------------------------------------- plan: every number of the layout, frozen */
  const route = (function () {                              /* floor trace of one unit, for the route strip */
    const pts = [], u = {};
    for (let a = 0; a < FLOW; a += .05) {
      unit(8, 48 + a, u);
      const l = pts[pts.length - 1];
      if (!l || Math.hypot(u.x - l[0], u.z - l[1]) > .04) pts.push([+u.x.toFixed(4), +u.z.toFixed(4)]);
    }
    return pts;
  })();
  const lanePts = (function () { const pts = [], q = {}; for (let s = 0; s <= LANE.total; s += .1) { LANE.at(s, q); pts.push([+q.x.toFixed(4), +q.z.toFixed(4)]); } return pts; })();
  const freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o) && !ArrayBuffer.isView(o)) { Object.freeze(o); for (const k of Object.keys(o)) freeze(o[k]); } return o; };
  const plan = freeze({
    T, FLEET, LOOP, FLOW, T_START, T_STILL, DECK, GH, P, UNIT_H, GRIP, LOW, HOVER, PASS, OPEN, SHUT, SW,
    LC, R1R, R_TAB, R_PASS, STROKE, Y_OUT, Y_IN, G_CARRY, BELT_RUN, ROLL, TRUNK_X, EVENT_LIFE, HANDOFF,
    arms: ARMS.map(a => ({ id: a.id, tag: a.tag, x: a.x, z: a.z, deg: a.deg, head: a.head })),
    CNC, LASER, NEST, BELT0, BELT1, DOCK_S, DOCK_N, TRAY, SLOT, PASS_PT, LCTRL,
    prog: PROG, tracks: TRACKS, rotary: ROTARY, work: WORK, amr: AMR, kin: KIN,
    lane: { way: LANE.way, total: LANE.total, north: LANE.north, centre: LANE.centre, pts: lanePts,
            segs: LANE.segs.map(s => s.kind === 'line' ? { kind: 'line', a: s.a, b: s.b, L: s.L, s0: s.s0 } : { kind: 'arc', c: s.c, r: s.r, a0: s.a0, d: s.d, L: s.L, s0: s.s0 }) },
    holders: HOLD, route, machines: MACHINES, tags: TAGS, ducts: DUCTS, levels: LEVELS, envelopes: ENVELOPES, busy: BUSY,
    floor: { x0: -8.3, x1: 7.9, z0: -10.2, z1: 8.9 }
  });
  const schedule = freeze(SCHEDULE);

  /* Internals for the tests and the takt chart. Not part of the scene contract. */
  const model = { rad, ease, cruise, mod, dir, armRaw, hand, solveLocal, trayY, gantX, gantY, gantGap, cncShut, lasShut, cncQuill, lasQuill,
    cncAngle, lasAngle, cutOn, weldOn, beltS, laneAt: LANE.at, amr, amrMoving, unit, chain, tenons, busy, machine: tag => BY_TAG[tag] || null, points };

  const api = window.CKFactory = { version: 1, plan, schedule, state, view, camera, frame, model, scene: null, mount: () => null, instances: [] };
  if (typeof document === 'undefined') return;

  /* ====================================================================
     Part B · shell
     ==================================================================== */
  const doc = document, html = doc.documentElement, NS = 'http://www.w3.org/2000/svg';
  const base = script && script.src ? new URL('.', script.src) : new URL('.', location.href);
  const reduceQ = matchMedia('(prefers-reduced-motion: reduce)'), plainQ = matchMedia('(forced-colors: active)');
  const mounted = new WeakMap();
  const POSTER_W = 350, POSTER_H = 392, WRAP = 240 * T, CHIP = .12, HOLD_CHIPS = 1.1, DOCK_H = 44, SHEET_H = 96;
  const isDark = () => html.dataset.theme === 'dark';
  const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const svgEl = (tag, attrs) => { const e = doc.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const ICON = { play: 'M8 5.5v13l11-6.5z', pause: 'M8.5 5v14M15.5 5v14', next: 'M6 5.5v13l9.5-6.5zM18 5v14',
    follow: 'M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7', tags: 'M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5zM8.4 8.4h.01', close: 'M6 6l12 12M18 6 6 18' };
  const icon = name => { const s = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }); s.appendChild(svgEl('path', { d: ICON[name] })); return s; };
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

  /* Load only what is missing, from the same URLs as the arm figure, so the cache is shared.
     A matching tag already in the document is awaited; ours is added only if it never delivers. */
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
      have.addEventListener('load', () => { if (!timer) return; clearTimeout(timer); timer = 0; if (ready()) resolve(); else add(); }, { once: true });
      have.addEventListener('error', () => { if (!timer) return; clearTimeout(timer); timer = 0; add(); }, { once: true });
    }));
  }
  let modules = null;
  function deps() {
    return modules || (modules = Promise.all([
      load('../../sap-geometry.js?v=1', () => !!window.SAPGeometry),
      load('../robotics/kinematics.js', () => !!window.InspectionArm)
    ]).then(() => load('../robotics/assembly.js?v=2', () => !!(window.InspectionArm && window.InspectionArm.build)))
      .then(() => load('factory-scene.js?v=1', () => !!(api.scene && api.scene.create)))
      .catch(err => { modules = null; throw err; }));
  }
  let posterCam = null;
  const posterView = () => posterCam || (posterCam = camera(view(POSTER_W, POSTER_H), POSTER_W, POSTER_H));

  function mount(figure, opts) {
    if (!figure || figure.nodeType !== 1) return null;
    if (mounted.has(figure)) return mounted.get(figure);
    opts = Object.assign({}, opts);
    const data = figure.dataset;
    if (opts.t == null && data.t) opts.t = +data.t;
    if (opts.paused == null && data.pause != null) opts.paused = true;
    if (opts.chart == null && data.chart != null) opts.chart = 'always';
    if (opts.speed == null && data.speed) opts.speed = +data.speed;
    const ac = new AbortController();
    const on = (node, type, fn, o) => node.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o));

    /* ------------------------------------------------------------ markup
       The page supplies the figure; anything it put inside (a no-script still) is replaced. */
    figure.textContent = '';
    figure.classList.add('factory-line');
    if (!figure.hasAttribute('role')) figure.setAttribute('role', 'group');
    if (!figure.hasAttribute('aria-label')) figure.setAttribute('aria-label', 'Smart factory line, concept simulation');
    const sticky = el('div', 'fl-sticky'), stage = el('div', 'fl-stage'), viewBox = el('div', 'fl-view');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', 'Factory view. Space plays or pauses, F follows one unit, T shows the machine tags, left and right turn the view, the square brackets step through the machines, Escape closes.');
    const poster = el('img', 'fl-poster');
    poster.alt = ''; poster.decoding = 'async'; poster.draggable = false;
    let canvas = el('canvas', 'fl-canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const thread = el('ol', 'fl-thread');
    thread.setAttribute('aria-label', 'How far a signal travels');
    const chips = LEVELS.map(name => thread.appendChild(el('li', '', name)));
    const eventLine = el('p', 'fl-event'), evTag = el('b'), evWhat = el('span'), evMore = el('i');
    eventLine.append(evTag, evWhat, evMore);
    const ledger = el('div', 'fl-ledger');
    ledger.setAttribute('role', 'group');
    ledger.setAttribute('aria-label', 'Stock in units, simulated');
    const counter = name => { const s = el('span', '', name + ' '), b = el('b', '', '0'); s.appendChild(b); ledger.appendChild(s); return b; };
    const nRaw = counter('RAW'), nWip = counter('IN PROCESS'), nFg = counter('FG');
    ledger.append(el('span', 'fl-rate', '600 units/h'), el('em', '', 'simulated'));
    const tagsBox = el('div', 'fl-tags');
    const tags = MACHINES.map((m, i) => {
      const b = el('button', 'fl-tag');
      b.type = 'button'; b.dataset.tag = m.tag; b.tabIndex = i ? -1 : 0;
      b.setAttribute('aria-label', m.tag + ', ' + m.type + '. Show its state');
      b.setAttribute('aria-expanded', 'false');
      b.appendChild(el('span', '', m.tag));
      return tagsBox.appendChild(b);
    });
    const pass = el('div', 'fl-pass'), passSn = el('b');
    pass.hidden = true;
    pass.appendChild(passSn);
    const stamps = ['261', 'CO11N', 'QM', '101'].map(s => pass.appendChild(el('span', 'fl-stamp', s)));
    const sheet = el('div', 'fl-sheet');
    sheet.hidden = true;
    sheet.setAttribute('role', 'region');
    sheet.setAttribute('aria-label', 'Machine state');
    const shTitle = el('p', 'fl-s-title'), shTag = el('b'), shType = el('span', 'fl-s-type'), shStatus = el('span', 'fl-s-status');
    shTitle.append(shTag, shType, shStatus);
    const shChain = el('p', 'fl-s-chain'), shPrev = el('span'), shSelf = el('b'), shNext = el('span'), leds = el('span', 'fl-leds'), ledPart = el('span', 'fl-led', 'part present'), ledNext = el('span', 'fl-led', 'next free');
    leds.append(ledPart, ledNext);
    shChain.append(shPrev, shSelf, shNext, leds);
    const shSap = el('p', 'fl-s-sap'), shSapText = el('span'), shLink = el('a', '', 'Same arm as above');
    shLink.href = '#arm-study';
    shSap.append(shSapText, shLink);
    const shClose = el('button', 'fl-s-close');
    shClose.type = 'button';
    shClose.setAttribute('aria-label', 'Close machine state');
    shClose.appendChild(icon('close'));
    sheet.append(shTitle, shChain, shSap, shClose);
    const startBtn = el('button', 'fl-start');
    startBtn.type = 'button'; startBtn.hidden = true;
    startBtn.append(icon('play'), el('span', '', 'Run simulation'));
    viewBox.append(poster, canvas, thread, eventLine, ledger, tagsBox, pass, sheet, startBtn);
    const takt = svgEl('svg', { class: 'fl-takt', role: 'img', 'aria-label': 'Takt chart: when each of the ten machines is busy inside one six second takt' });
    takt.setAttribute('hidden', '');
    const dock = el('div', 'fl-dock');
    const button = (cls, name, text) => { const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', text); b.title = text; b.appendChild(icon(name)); return dock.appendChild(b); };
    const playBtn = button('fl-play', 'play', 'Play'), followBtn = button('fl-follow', 'follow', 'Follow one unit'), tagsBtn = button('fl-tagsbtn', 'tags', 'Show machine tags');
    followBtn.setAttribute('aria-pressed', 'false'); tagsBtn.setAttribute('aria-pressed', 'false');
    const label = el('p', 'fl-label');
    label.append(el('span', '', 'Concept simulation'), el('span', 'fl-more', ' in your browser. '), el('span', '', 'Not a real plant'), el('span', 'fl-more', '.'));
    dock.appendChild(label);
    stage.append(viewBox, takt, dock);
    sticky.appendChild(stage);
    const alt = el('p', 'fl-alt', 'Concept simulation in your browser. Not a real plant. Ten machines pass one product carrier round a closed loop every six seconds; each handoff is reported to the line controller and, where it is a business event, to MES, ERP and Finance.');
    const steps = el('ol', 'fl-steps');
    steps.setAttribute('aria-label', 'The ten machines in route order');
    for (const m of MACHINES) steps.appendChild(el('li', '', m.tag + ', ' + m.type + '. ' + m.role + '. ' + (m.sap ? 'Raises: ' + m.sap + '.' : 'PLC signal only.')));
    const live = el('div', 'fl-live');
    live.setAttribute('aria-live', 'polite');
    figure.append(sticky, alt, steps, live);
    const say = text => { live.textContent = ''; live.textContent = text; };

    /* ------------------------------------------------------------ state */
    let t = plan.T_STILL, speed = opts.speed || 1, playing = !opts.paused, armed = false, parked = false;
    let scene = null, creating = false, failed = false, lost = false, stopped = false, cached = false, shown = false, error = '';
    let visible = !window.IntersectionObserver, near = !window.IntersectionObserver, idle = 0, glAbort = null;
    let W = 0, H = 0, dpr = 1, quality = 0, fit = null, cam3 = null, dark = isDark(), aimed = false;
    let raf = 0, last = 0, nextDraw = 0, interval = 0, tally = 0, slow = 0, skip = 12, frameMs = 0, frames = 0, sceneStats = null;
    let peek = 0, peekTo = 0, drag = null, springTimer = 0, opening = 0, swallow = false;
    let focusTag = null, focusVeh = 0, followK = null, stored = null, idleTimer = 0, pills = false, pillsSet = false, rove = 0;
    let blend = 1, aimX = 0, aimY = 0, zoom = 1, aimDy = 0;
    let taktHead = null, taktX = p => p, taktW = 0, taktH = 0, sizedW = 0, sizedH = 0, sizedR = 0;
    const from = { x: 0, y: 0, z: 1, dy: 0 }, cam = { bearing: 0, elev: 0, scale: 1, cx: 0, cy: 0 }, fr = {}, st = {}, drawOpts = { dark, focus: null, follow: null, quality: 0 };
    const tagPos = tags.map(() => ({ x: -1, y: -1, off: false, lamp: '' })), q2 = [0, 0], p3 = [0, 0, 0];
    const shownHud = { line: -1, fired: -1, chips: -1, raw: -1, wip: -1, fg: -1, t: NaN, pass: '', head: -1 };
    const calm = () => reduceQ.matches || plainQ.matches;
    const lite = () => { const c = navigator.connection || {}; return html.classList.contains('ck-lite') || !!c.saveData || /2g/.test(c.effectiveType || '') || navigator.deviceMemory <= 2; };
    const allowed = () => !stopped && !cached && !doc.hidden && visible;
    const run = () => playing && !!scene && shown && !parked && allowed() && !calm();
    const moving = () => !calm() && (opening > 0 || blend < 1 || Math.abs(peek - peekTo) > .01 || !!(drag && drag.moved));
    const limit = () => W < 500 ? 20 : 35;

    /* ------------------------------------------------------------ camera
       Home, focus (a machine at 1.5 x) and follow (one unit at 1.8 x) are targets on the view
       plane; a change of target blends from what is on screen. Settled, the follow centre is a
       function of t only. Peek turns the bearing and never refits the scale. */
    function retarget() { from.x = aimX; from.y = aimY; from.z = zoom; from.dy = aimDy; blend = calm() || !shown ? 1 : 0; }
    function aimCamera(s) {
      const u = Math.min(1, Math.abs(peek) / limit());
      const b = fit.bearing + peek + 10 * (1 - ease(1 - opening / 1600));
      frame(b, fit.elev, fr);
      let tx = fr.cx2, ty = fr.cy, tz = 1, dy = fit.dy, p = null;
      if (focusTag) {
        const m = BY_TAG[focusTag];
        if (m.kind === 'amr') { const v = s.amr[focusVeh]; p3[0] = v.x; p3[1] = .6; p3[2] = v.z; p = p3; } else p = m.focus;
        tz = 1.5; dy = (fit.hud.top - SHEET_H) / 2;
      } else if (followK != null) {
        for (const q of s.units) if (q.k === followK) { p3[0] = q.x; p3[1] = q.y + .4; p3[2] = q.z; p = p3; }
        tz = 1.8;
      }
      if (p) {
        const br = b * rad, er = fit.elev * rad, sb = Math.sin(br), cb = Math.cos(br), se = Math.sin(er);
        const px = cb * p[0] - sb * p[2], py = -sb * se * p[0] + Math.cos(er) * p[1] - cb * se * p[2];
        if (focusTag) { tx = px; ty = py; } else { tx = lerp(tx, px, .7); ty = lerp(ty, py, .7); }
      }
      const e = ease(blend);
      aimX = lerp(from.x, tx, e); aimY = lerp(from.y, ty, e); zoom = lerp(from.z, tz, e); aimDy = lerp(from.dy, dy, e);
      cam.bearing = b; cam.elev = fit.elev; cam.scale = fit.scale * (1 - .12 * u * u) * zoom; cam.cx = aimX; cam.cy = aimY + aimDy / cam.scale;
      cam3 = camera(cam, W, H, cam3);
    }

    /* ------------------------------------------------------------ HUD */
    function hudEvents(s, animate) {
      /* The latest signal; when several fired since the last frame the higher level wins. */
      let latest = -1, since = 9, fresh = -1;
      const gap = s.t - shownHud.t;
      for (let i = 0; i < schedule.length; i++) {
        const d = mod(s.t - schedule[i].phase, T);
        if (d < since) { since = d; latest = i; }
        if (gap > 0 && gap < 1 && d < gap && (fresh < 0 || schedule[i].level > schedule[fresh].level)) fresh = i;
      }
      if (fresh >= 0) latest = fresh;
      const fired = Math.floor((s.t - schedule[latest].phase) / T);
      shownHud.t = s.t;
      if (shownHud.line !== latest || shownHud.fired !== fired) {
        shownHud.line = latest; shownHud.fired = fired;
        const parts = schedule[latest].line.split(' · ');
        if (parts.length === 1) { const m = /^(\S+) > (\S+)$/.exec(parts[0]); setText(evTag, m ? m[1] : ''); setText(evWhat, m ? ' > ' + m[2] : parts[0]); setText(evMore, ''); }
        else { setText(evTag, parts[0]); setText(evWhat, ' · ' + parts[1]); setText(evMore, parts[2] ? ' · ' + parts[2] : ''); }
        eventLine.dataset.level = LEVELS[schedule[latest].level];
      }
      /* Chips light left to right, 120 ms each, once the pulse has reached the controller. */
      let mask = 0;
      if (animate) {
        for (let i = 0; i < schedule.length; i++) {
          const e = schedule[i], d = mod(s.t - e.phase, T) - HANDOFF;
          if (d < 0 || d > CHIP * e.level + HOLD_CHIPS) continue;
          for (let j = 0; j <= e.level; j++) if (d >= CHIP * j) mask |= 1 << j;
          if (e.level === 4 && d >= CHIP * 4) mask |= 32;
        }
      } else { const lv = schedule[latest].level; mask = ((2 << lv) - 1) | (lv === 4 ? 32 : 0); }
      if (shownHud.chips !== mask) {
        shownHud.chips = mask;
        for (let j = 0; j < 5; j++) chips[j].classList.toggle('is-on', !!(mask & 1 << j));
        chips[4].classList.toggle('is-post', !!(mask & 32));
      }
    }
    function unitWith(s, hi) { for (const q of s.units) if (q.hi === hi) return q; return null; }
    function statusOf(m, s) {
      let q;
      switch (m.kind) {
        case 'arm': { const a = s.arms[m.arm]; return a.holding != null ? 'carrying SN ' + (1000 + a.holding) : a.lamp === 'wait' ? 'waiting' : 'moving empty'; }
        case 'store': return (q = unitWith(s, 0)) ? 'issuing SN ' + q.sn : (q = unitWith(s, 11)) ? 'storing SN ' + q.sn : 'waiting';
        case 'gantry': return (q = unitWith(s, 1)) ? 'carrying SN ' + q.sn : (q = unitWith(s, 2)) ? 'SN ' + q.sn + ' on the nest' : s.lamps.M02 === 'wait' ? 'waiting' : 'returning';
        case 'cell': q = unitWith(s, m.tag === 'M04' ? 4 : 7); return !q ? 'waiting' : (m.tag === 'M04' ? (s.m04.cut ? 'cutting SN ' : 'holding SN ') : (s.m07.weld ? 'welding SN ' : 'holding SN ')) + q.sn;
        case 'belt': { let pick = null; for (const v of s.units) if (v.hi === 9 && (!pick || v.age < pick.age)) pick = v; return !pick ? 'waiting' : (s.m09.scan > .05 ? 'scanning SN ' : s.lamps.M09 === 'wait' ? 'holding SN ' : 'conveying SN ') + pick.sn; }
        default: { const v = s.amr[focusVeh]; return v.load != null ? 'carrying SN ' + (1000 + v.load) : v.moving ? 'returning empty' : 'docked'; }
      }
    }
    /* "Part present" for a machine; for the vehicles: no empty vehicle is waiting at the south dock. */
    function present(tag, s) {
      if (tag === 'M10') { for (const v of s.amr) if (!v.moving && v.load == null && Math.hypot(v.x - plan.DOCK_S.x, v.z - plan.DOCK_S.z) < .1) return false; return true; }
      for (const q of s.units) if (q.holder === tag) return true;
      return false;
    }
    function hudSheet(s) {
      const m = BY_TAG[focusTag];
      setText(shTag, m.kind === 'amr' ? s.amr[focusVeh].tag : m.tag);
      setText(shType, m.kind === 'amr' ? 'Mobile robot' : m.type);
      setText(shStatus, statusOf(m, s));
      setText(shPrev, m.prev + ' › '); setText(shSelf, m.tag); setText(shNext, ' › ' + m.next);
      ledPart.classList.toggle('is-on', m.kind === 'amr' ? s.amr[focusVeh].load != null : present(m.tag, s));
      ledNext.classList.toggle('is-on', !present(m.next, s));
      setText(shSapText, m.sap ? 'Raises: ' + m.sap : 'PLC signal only');
    }
    function hudPass(s) {
      let sn, age;
      if (stored && s.t >= stored.at && s.t < stored.at + .9) { sn = stored.sn; age = FLOW; }
      else { sn = 1000 + followK; age = s.t - followK * T; }
      const n = (age >= 15.5 ? 1 : 0) + (age >= 24.9 ? 1 : 0), key = sn + ':' + n + (age >= 31.8 ? 'q' : '') + (age >= FLOW ? 'r' : '');
      if (shownHud.pass === key) return;
      shownHud.pass = key;
      setText(passSn, 'SN ' + sn);
      stamps[0].className = 'fl-stamp is-on';
      stamps[1].className = 'fl-stamp' + (n === 2 ? ' is-on' : n ? ' is-half' : '');
      setText(stamps[1], n === 2 ? 'CO11N ×2' : 'CO11N');
      stamps[2].className = 'fl-stamp' + (age >= 31.8 ? ' is-on' : '');
      stamps[3].className = 'fl-stamp' + (age >= FLOW ? ' is-on' : '');
    }
    function hud(s) {
      hudEvents(s, shown && playing && !calm());
      const raw = 240 - mod(s.counts.issued, 240), fg = mod(s.counts.received, 240), wip = s.counts.inProcess;
      if (shownHud.raw !== raw) setText(nRaw, String(shownHud.raw = raw));
      if (shownHud.wip !== wip) setText(nWip, String(shownHud.wip = wip));
      if (shownHud.fg !== fg) setText(nFg, String(shownHud.fg = fg));
      /* Tags. On the poster they sit where the poster's own camera put the machines. */
      const k = shown ? 1 : Math.min(W / POSTER_W, H / POSTER_H), ox = shown ? 0 : (W - POSTER_W * k) / 2, oy = shown ? 0 : (H - POSTER_H * k) / 2, c = shown ? cam3 : posterView();
      const veh = focusTag === 'M10' ? focusVeh : 0, y0 = fit.hud.top + 4, y1 = H - (focusTag ? SHEET_H + 10 : fit.hud.bottom + 4);
      for (let i = 0; i < 10; i++) {
        const m = MACHINES[i], rec = tagPos[i];
        let p = m.at;
        if (m.kind === 'amr') { const v = s.amr[veh]; p3[0] = v.x; p3[1] = .95; p3[2] = v.z; p = p3; }
        c.project(p, q2);
        const x = Math.round((ox + k * q2[0]) * 2) / 2, y = Math.round((oy + k * q2[1]) * 2) / 2, off = x < 8 || x > W - 8 || y < y0 || y > y1, lamp = m.kind === 'amr' ? s.amr[veh].lamp : s.lamps[m.tag];
        if (rec.x !== x || rec.y !== y) { rec.x = x; rec.y = y; tags[i].style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; }
        if (rec.off !== off) { rec.off = off; tags[i].classList.toggle('is-off', off); }
        if (rec.lamp !== lamp) { rec.lamp = lamp; tags[i].dataset.lamp = lamp; }
      }
      if (focusTag) hudSheet(s);
      if (followK != null) hudPass(s);
      if (taktHead && shownHud.head !== s.phase && !takt.hasAttribute('hidden')) { shownHud.head = s.phase; taktHead.setAttribute('transform', 'translate(' + taktX(s.phase).toFixed(1) + ',0)'); }
    }

    /* ------------------------------------------------------------ takt chart
       Ten rows of busy bars from plan.busy under a playhead; the window in which M05 and
       M06 both hold the carrier is gold. */
    function buildTakt(w, h) {
      if (w === taktW && h === taktH) return;
      taktW = w; taktH = h;
      takt.textContent = '';
      takt.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      takt.setAttribute('width', w); takt.setAttribute('height', h);
      const left = 36, right = 10, top = 5, axis = 13, rowH = (h - top - axis) / 10, span = w - left - right, fs = Math.max(6, Math.min(9.5, rowH * 1.05)), bar = Math.max(1.5, rowH * .64);
      taktX = p => left + span * p / T;
      for (let i = 0; i <= T; i++) {
        takt.appendChild(svgEl('line', { class: 'fl-grid', x1: taktX(i), x2: taktX(i), y1: top, y2: h - axis + 2 }));
        const n = svgEl('text', { class: 'fl-axis', x: taktX(i), y: h - 3, 'text-anchor': i === T ? 'end' : i ? 'middle' : 'start', 'font-size': 8 });
        n.textContent = i + (i === T ? ' s' : '');
        takt.appendChild(n);
      }
      MACHINES.forEach((m, i) => {
        const y = top + rowH * i + rowH * .18, name = svgEl('text', { class: 'fl-row', x: 4, y: top + rowH * i + rowH / 2 + fs * .36, 'font-size': fs });
        name.textContent = m.tag;
        takt.appendChild(name);
        takt.appendChild(svgEl('rect', { class: 'fl-lane', x: left, y, width: span, height: bar, rx: 1.5 }));
        for (const b of plan.busy[m.tag]) takt.appendChild(svgEl('rect', { class: 'fl-bar', x: taktX(b[0]), y, width: Math.max(1, taktX(b[1]) - taktX(b[0])), height: bar, rx: 1.5 }));
        if (m.tag === 'M05' || m.tag === 'M06') for (const b of [[plan.work.bothClosed[0], T], [0, plan.work.bothClosed[1] - T]]) takt.appendChild(svgEl('rect', { class: 'fl-bar fl-gold', x: taktX(b[0]), y, width: taktX(b[1]) - taktX(b[0]), height: bar, rx: 1.5 }));
      });
      taktHead = svgEl('line', { class: 'fl-head', x1: 0, x2: 0, y1: top - 2, y2: h - axis + 2 });
      takt.appendChild(taktHead);
      shownHud.head = -1;
    }

    /* ------------------------------------------------------------ layout
       Stage = view + takt chart (only when at least 72 px are left over) + dock. */
    function layout() {
      if (stopped) return;
      const sw = stage.clientWidth, sh = stage.clientHeight;
      if (!sw || !sh) return;
      const avail = sh - DOCK_H, ideal = Math.round(sw / .8);
      let chart = 0;
      if (opts.chart === 'always') chart = Math.min(160, Math.max(72, opts.chartHeight || 136));
      else if (avail > ideal + 72) chart = Math.min(160, avail - ideal);
      if (chart) { takt.removeAttribute('hidden'); takt.style.height = chart + 'px'; buildTakt(sw, chart); }
      else takt.setAttribute('hidden', '');
      figure.classList.toggle('fl-wide', sw >= 480);
      if (!pillsSet && pills !== sw >= 480) { pills = sw >= 480; refresh(); }
      const w = viewBox.clientWidth, h = viewBox.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h;
      fit = view(W, H);
      figure.classList.toggle('fl-onerow', fit.oneRow);
      figure.classList.toggle('fl-tight', fit.oneRow && W < 620);
      if (!aimed) { aimed = true; frame(fit.bearing, fit.elev, fr); aimX = fr.cx2; aimY = fr.cy; aimDy = fit.dy; zoom = 1; retarget(); blend = 1; }
      sizeScene();
      invalidate();
    }
    /* Quality steps: Q0 min(dpr, 1.5); Q1 1.0 under 500 px, x 0.84 otherwise; Q2 x 0.65 on wide
       canvases (floor 0.9) and fewer lights; Q3 30 fps; Q4 stop. A still frame is always sharp. */
    function ratio() {
      const b = Math.min(window.devicePixelRatio || 1, 1.5), small = W < 500;
      if (opts.dpr) return opts.dpr;
      if (!quality || !(run() || moving())) return b;
      if (quality === 1) return small ? Math.min(b, 1) : b * .84;
      return small ? Math.min(b, 1) : Math.max(.9, b * .65);
    }
    function sizeScene() {
      if (!scene || !W || !H) return;
      const r = ratio();
      if (W === sizedW && H === sizedH && r === sizedR) return;
      sizedW = W; sizedH = H; sizedR = dpr = r;
      scene.resize(W, H, r);
    }

    /* ------------------------------------------------------------ frames */
    function paint() {
      if (!fit) return;
      const s = state(t, st);
      if (followK != null) {
        const age = t - followK * T;
        if (age < 0 || age >= FLOW) {                       /* stored: move on to the youngest unit */
          if (age >= FLOW && age < FLOW + 1.5) stored = { sn: 1000 + followK, at: followK * T + FLOW };
          followK = Math.floor(t / T);
          retarget();
        }
      }
      aimCamera(s);
      if (scene && !parked && allowed()) {
        sizeScene();
        drawOpts.dark = dark; drawOpts.focus = focusTag; drawOpts.follow = followK; drawOpts.quality = Math.min(3, quality);
        scene.draw(s, cam3, drawOpts);
        frames++;
        if (!shown) { shown = true; figure.classList.add('is-live'); }
      }
      hud(s);
    }
    function fault(err) {
      error = String(err && err.message || err);
      failed = true;
      dropScene();
      t = plan.T_STILL;
      refresh();
      try { paint(); } catch (_) {}
    }
    function safePaint() {
      try { paint(); }
      catch (err) { fault(err); }
    }
    function cancel() {
      if (raf) cancelAnimationFrame(raf);
      raf = last = nextDraw = interval = tally = slow = 0;
      skip = 12;
    }
    function invalidate() {
      if (stopped) return;
      if (scene && !parked && allowed()) { if (!raf) raf = requestAnimationFrame(tick); }
      else safePaint();
    }
    function tick(now) {
      raf = 0;
      if (!scene || parked || !allowed()) return;
      const going = run(), active = going || moving(), pace = 1000 / (quality >= 3 ? 30 : 60);
      /* Pace on fast panels; keep the full input rate while dragging. */
      if (!drag && last && now + .75 < nextDraw) { raf = requestAnimationFrame(tick); return; }
      nextDraw = last && !drag ? Math.max(now + 1, nextDraw + pace) : now + pace;
      const raw = last ? now - last : 0, dt = Math.min(raw || 16, 100);
      if (raw && active) {
        frameMs += (raw - frameMs) * (frameMs ? .1 : 1);
        if (skip) skip--;
        else {
          const budget = quality >= 3 ? 55 : W < 500 ? 34 : 19;
          interval += raw;
          if (raw > budget) slow++;
          if (++tally === 18) {
            /* The mean of 18 intervals, and not one hitch: a third of them must be late. */
            const late = interval / tally > budget && slow >= 6;
            tally = interval = slow = 0;
            if (late && going && !opts.steady) { setQuality(quality + 1); if (parked) return; }
          }
        }
        if (going) { t += dt / 1000 * speed; if (t >= 48 + WRAP) { t -= WRAP; if (followK != null) followK -= 240; stored = null; } }
      }
      if (calm()) { peek = peekTo; blend = 1; opening = 0; }
      else {
        if (opening) opening = Math.max(0, opening - dt);
        peek += (peekTo - peek) * (1 - Math.exp(-dt / (drag ? 32 : 110)));
        if (Math.abs(peekTo - peek) < .02) peek = peekTo;
        if (blend < 1) blend = Math.min(1, blend + dt / 520);
      }
      safePaint();
      if (!scene) return;
      const more = run() || moving();
      last = more ? now : 0;
      if (more) raf = requestAnimationFrame(tick);
      else { skip = 12; tally = interval = slow = 0; if (sizedR !== ratio()) raf = requestAnimationFrame(tick); }
    }
    function setQuality(q) {
      quality = Math.max(0, Math.min(4, q));
      if (quality < 4) { sizeScene(); return; }
      /* Too slow even at 30 fps: stop on the still. */
      playing = false; parked = true;
      cancel();
      shown = false;
      figure.classList.remove('is-live');
      t = plan.T_STILL; peek = peekTo = opening = 0; blend = 1;
      refresh();
      safePaint();
    }

    /* ------------------------------------------------------------ scene life */
    function dropScene() {
      if (glAbort) { glAbort.abort(); glAbort = null; }
      const old = scene;
      scene = null; sizedW = sizedH = sizedR = 0;
      cancel();
      if (old) { try { sceneStats = old.stats(); } catch (_) {} try { old.dispose(); } catch (_) {} }
      shown = false;
      figure.classList.remove('is-live');
    }
    function freshCanvas() {
      const c = el('canvas', 'fl-canvas');
      c.setAttribute('aria-hidden', 'true');
      canvas.replaceWith(c);
      canvas = c;
      glAbort = new AbortController();
      c.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; dropScene(); t = plan.T_STILL; refresh(); safePaint(); }, { signal: glAbort.signal });
      c.addEventListener('webglcontextrestored', () => { refresh(); }, { signal: glAbort.signal });
    }
    function ensureScene() {
      if (scene || creating || failed || stopped || cached || doc.hidden) return;
      if (!window.WebGLRenderingContext) { error = 'WebGL unavailable'; failed = true; refresh(); return; }   /* nothing is fetched */
      creating = true;
      refresh();
      deps().then(() => new Promise(resolve => { idle = window.requestIdleCallback ? requestIdleCallback(resolve, { timeout: 1200 }) : setTimeout(resolve, 60); })).then(() => {
        idle = 0;
        if (stopped) return;
        if (!W || !H) layout();
        freshCanvas();
        const S = window.SAPGeometry;
        scene = api.scene.create(canvas, { M: S.M, V: S.V, geo: S.geo, arm: window.InspectionArm, dark, small: W < 500 });
        lost = false; parked = false;
        if (calm()) t = plan.T_STILL;
        else { t = opts.t != null ? opts.t : plan.T_START; if (opts.t == null) opening = 1600; }
        skip = 12;
        sizeScene();
      }).catch(err => {
        error = String(err && err.message || err);
        failed = true;
        if (scene) dropScene();
      }).then(() => { creating = false; refresh(); invalidate(); });
    }
    function resume() {
      if (stopped) return;
      if (!scene && near && (armed || !lite())) ensureScene();
      if (!allowed()) { cancel(); drag = null; return; }
      if (scene) { skip = 12; invalidate(); }
    }

    /* ------------------------------------------------------------ controls */
    function refresh() {
      if (stopped) return;
      const still = calm(), wait = !scene && !creating && !failed && lite() && !armed;
      const text = failed ? '3D view unavailable' : still ? 'Next handoff' : playing && !parked && !lost && !wait ? 'Pause' : 'Play';
      playBtn.firstChild.firstChild.setAttribute('d', ICON[still ? 'next' : text === 'Pause' ? 'pause' : 'play']);
      playBtn.setAttribute('aria-label', text); playBtn.title = text;
      if (still || failed) playBtn.removeAttribute('aria-pressed'); else playBtn.setAttribute('aria-pressed', String(text === 'Pause'));
      playBtn.disabled = failed;
      playBtn.setAttribute('aria-busy', String(creating));
      followBtn.setAttribute('aria-pressed', String(followK != null));
      followBtn.disabled = failed || wait;
      tagsBtn.setAttribute('aria-pressed', String(pills));
      const offer = !failed && !creating && !still && (wait || parked || lost);
      startBtn.hidden = !offer;
      if (offer) setText(startBtn.lastChild, wait ? 'Run simulation' : 'Tap to play');
      figure.classList.toggle('fl-pills', pills);
      figure.classList.toggle('fl-busy', creating);
      figure.dataset.state = failed ? 'failed' : lost ? 'lost' : creating ? 'loading' : parked ? 'parked' : scene ? (playing && !still ? 'running' : 'paused') : 'poster';
    }
    function play() {
      if (stopped || failed) return;
      armed = true; lost = false;
      if (parked) { parked = false; quality = 2; }
      if (!calm()) playing = true;
      refresh();
      if (scene) { skip = 12; invalidate(); } else resume();
    }
    function pause() { playing = false; refresh(); invalidate(); }
    function seek(value) {
      if (!Number.isFinite(value)) return;
      t = value;
      if (followK != null && (t - followK * T < 0 || t - followK * T >= FLOW)) { followK = Math.floor(t / T); stored = null; }
      shownHud.t = NaN;
      invalidate();
    }
    /* Jump to the n-th next (or previous) of the 14 signal times, without a tween. */
    function step(n) {
      n = n == null ? 1 : Math.round(n);
      if (!n || stopped) return;
      const times = schedule.map(e => e.phase), eps = 1e-6;
      let lap = Math.floor(t / T), i;
      const p = t - lap * T;
      if (n > 0) { i = times.findIndex(v => v > p + eps); if (i < 0) { i = 0; lap++; } i += n - 1; }
      else { i = times.length - 1; while (i >= 0 && times[i] >= p - eps) i--; if (i < 0) { i = times.length - 1; lap--; } i += n + 1; }
      lap += Math.floor(i / times.length); i = mod(i, times.length);
      playing = false;
      shownHud.line = -1;
      seek(lap * T + times[i] + 1e-4);
      refresh();
      say(schedule[i].line + '. Reaches ' + LEVELS[schedule[i].level] + '.');
    }
    function setFollow(value) {
      const want = value == null ? followK == null : !!value;
      if (want === (followK != null) || stopped) return;
      if (want) {
        if (focusTag) setFocus(null, 0, true);
        followK = Math.floor(t / T); stored = null; shownHud.pass = '';
        pass.hidden = false;
        say('Following SN ' + (1000 + followK) + ' through the ten machines.');
      } else { followK = null; stored = null; pass.hidden = true; say('Follow off.'); }
      retarget();
      refresh();
      if (!scene) resume();
      invalidate();
    }
    function setFocus(tag, veh, quiet) {
      if (stopped) return;
      tag = tag && BY_TAG[tag] ? tag : null;
      veh = tag === 'M10' ? Math.max(0, Math.min(FLEET - 1, veh | 0)) : 0;
      clearTimeout(idleTimer);
      if (tag) idleTimer = setTimeout(() => setFocus(null), 6000);
      if (tag === focusTag && veh === focusVeh) return;
      const changed = tag !== focusTag;
      if (tag && followK != null) { followK = null; stored = null; pass.hidden = true; }
      focusTag = tag; focusVeh = veh;
      sheet.hidden = !tag;
      figure.classList.toggle('fl-sheet-open', !!tag);
      tags.forEach(b => { const hit = b.dataset.tag === tag; b.classList.toggle('is-focus', hit); b.setAttribute('aria-expanded', String(hit)); });
      if (tag) {
        rove = BY_TAG[tag].index;
        tags.forEach((b, i) => { b.tabIndex = i === rove ? 0 : -1; });
        shLink.hidden = BY_TAG[tag].kind !== 'arm' || !doc.getElementById('arm-study');
        if (fit) hudSheet(state(t, st));
      }
      retarget();
      refresh();
      if (!scene) resume();
      invalidate();
      if (tag && !quiet) { const m = BY_TAG[tag]; say(shTag.textContent + ', ' + m.type + ', ' + shStatus.textContent + '. ' + (m.sap ? 'Raises: ' + m.sap : 'PLC signal only') + '.'); }
      if (changed) figure.dispatchEvent(new CustomEvent('ck:factory-focus', { bubbles: true, detail: { tag } }));
    }
    const touch = () => { if (focusTag) { clearTimeout(idleTimer); idleTimer = setTimeout(() => setFocus(null), 6000); } };
    function setPills(value) { pillsSet = true; pills = value == null ? !pills : !!value; refresh(); say(pills ? 'Machine tags shown.' : 'Machine tags hidden.'); }
    function spring() { clearTimeout(springTimer); springTimer = setTimeout(() => { peekTo = 0; invalidate(); }, 1200); }
    function nudge(deg) { peekTo = Math.max(-limit(), Math.min(limit(), peekTo + deg)); spring(); invalidate(); }
    function cycle(dir) { const i = focusTag ? BY_TAG[focusTag].index : dir > 0 ? -1 : 0; setFocus(TAGS[mod(i + dir, 10)]); }

    on(playBtn, 'click', () => {
      touch();
      if (calm()) { armed = true; if (scene) step(1); else resume(); }
      else if (playing && !parked && (scene || creating)) { pause(); say('Paused.'); }
      else { play(); say('Playing.'); }
    });
    on(startBtn, 'click', () => { play(); stage.focus({ preventScroll: true }); });
    on(followBtn, 'click', () => { touch(); setFollow(); });
    on(tagsBtn, 'click', () => { touch(); setPills(); });
    on(shClose, 'click', () => { setFocus(null); stage.focus({ preventScroll: true }); });
    tags.forEach(b => on(b, 'click', () => { if (focusTag === b.dataset.tag) setFocus(null); else setFocus(b.dataset.tag, 0); }));
    on(sheet, 'pointerdown', e => { e.stopPropagation(); touch(); });

    /* Peek: a horizontal drag turns the view, and it springs back. Vertical drags scroll the page. */
    on(viewBox, 'pointerdown', e => {
      if (!e.isPrimary || e.button || (e.target.closest && e.target.closest('.fl-start'))) return;
      touch();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: peekTo, moved: false, tag: e.target.closest ? e.target.closest('.fl-tag') : null };
    });
    on(viewBox, 'pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy) || !scene || !shown) return;
        drag.moved = true;
        try { viewBox.setPointerCapture(e.pointerId); } catch (_) {}
        clearTimeout(springTimer);
        figure.classList.add('fl-drag');
      }
      peekTo = Math.max(-limit(), Math.min(limit(), drag.start - dx * limit() * 2.4 / Math.max(200, W)));
      invalidate();
    });
    const release = e => {
      if (!drag || (e && drag.id !== e.pointerId)) return;
      const d = drag;
      drag = null;
      figure.classList.remove('fl-drag');
      if (d.moved) { swallow = true; setTimeout(() => { swallow = false; }, 0); spring(); invalidate(); }
      else if (e && e.type === 'pointerup' && !d.tag) tap(e);
    };
    on(viewBox, 'pointerup', release);
    on(viewBox, 'pointercancel', release);
    on(viewBox, 'lostpointercapture', release);
    on(viewBox, 'click', e => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, { capture: true });
    /* A tap within 36 px of a machine opens its sheet; any of the four vehicles counts for M10. */
    function tap(e) {
      const box = viewBox.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      let best = 36, hit = null, veh = 0;
      tagPos.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < best && !p.off) { best = d; hit = TAGS[i]; veh = focusTag === 'M10' ? focusVeh : 0; } });
      if (shown && cam3 && st.amr) st.amr.forEach((v, j) => { p3[0] = v.x; p3[1] = .95; p3[2] = v.z; cam3.project(p3, q2); const d = Math.hypot(q2[0] - x, q2[1] - y); if (d < best) { best = d; hit = 'M10'; veh = j; } });
      if (hit && !(hit === focusTag && veh === focusVeh)) setFocus(hit, veh); else setFocus(null);
    }
    on(stage, 'keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = e.target.closest ? e.target.closest('.fl-tag') : null, control = e.target !== stage && !tag;
      let used = true;
      touch();
      switch (e.key) {
        case ' ': case 'Spacebar': if (control || tag) used = false; else playBtn.click(); break;
        case 'f': case 'F': if (followBtn.disabled) used = false; else setFollow(); break;
        case 't': case 'T': setPills(); break;
        case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown': case 'Home': case 'End': {
          const dir = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
          if (tag) {
            rove = e.key === 'Home' ? 0 : e.key === 'End' ? 9 : mod(rove + dir, 10);
            tags.forEach((b, i) => { b.tabIndex = i === rove ? 0 : -1; });
            tags[rove].focus({ preventScroll: true });
            if (focusTag) setFocus(TAGS[rove]);
          } else if (!control && scene && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) nudge(dir * -10);
          else used = false;
          break;
        }
        case '[': cycle(-1); break;
        case ']': cycle(1); break;
        case 'Escape': if (focusTag) setFocus(null); else if (followK != null) setFollow(false); else used = false; break;
        default: used = false;
      }
      if (used) e.preventDefault();
    });

    /* ------------------------------------------------------------ environment */
    function setPoster() {
      const src = new URL('poster-' + (dark ? 'dark' : 'light') + '.webp?v=1', base).href;
      if (poster.src !== src) poster.src = src;
    }
    on(poster, 'error', () => figure.classList.add('fl-noposter'));
    on(poster, 'load', () => figure.classList.remove('fl-noposter'));
    const themeWatch = new MutationObserver(() => {
      if (dark === isDark()) return;
      dark = isDark();
      setPoster();
      if (scene) { try { scene.theme(dark); } catch (err) { fault(err); } }
      invalidate();
    });
    themeWatch.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    const policy = () => {
      if (calm()) { cancel(); peek = peekTo = opening = 0; blend = 1; if (scene) t = plan.T_STILL; }
      refresh();
      resume();
    };
    on(reduceQ, 'change', policy);
    on(plainQ, 'change', policy);
    on(doc, 'visibilitychange', () => { resume(); refresh(); });
    on(window, 'pagehide', e => { if (e.persisted) { cached = true; cancel(); } else dispose(); });
    on(window, 'pageshow', e => { if (e.persisted) { cached = false; resume(); } });
    let sizer = null, seer = null, scout = null;
    if (window.ResizeObserver) { sizer = new ResizeObserver(layout); sizer.observe(stage); sizer.observe(viewBox); }
    else on(window, 'resize', layout);
    if (window.IntersectionObserver) {
      seer = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; resume(); refresh(); });
      seer.observe(viewBox);
      scout = new IntersectionObserver(entries => { near = entries[entries.length - 1].isIntersecting; if (near) resume(); }, { rootMargin: '400px' });
      scout.observe(viewBox);
    }

    function dispose() {
      if (stopped) return;
      clearTimeout(idleTimer); clearTimeout(springTimer);
      if (idle) { if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle); }
      dropScene();
      stopped = true;
      ac.abort();
      themeWatch.disconnect();
      if (sizer) sizer.disconnect();
      if (seer) seer.disconnect();
      if (scout) scout.disconnect();
      mounted.delete(figure);
      const i = api.instances.indexOf(instance);
      if (i >= 0) api.instances.splice(i, 1);
      figure.dataset.state = 'stopped';
    }
    /* One frame at a fixed size and time, as a data URL (the poster export of the standalone page).
       The frame is flattened on the stage colour, so the poster has no alpha channel to carry. */
    function snapshot(o) {
      o = Object.assign({ w: POSTER_W, h: POSTER_H, dpr: 2, t: plan.T_STILL, type: 'image/webp', quality: .8, flat: true }, o);
      if (!scene) return null;
      scene.resize(o.w, o.h, o.dpr);
      scene.draw(state(o.t), camera(view(o.w, o.h), o.w, o.h), { dark, focus: null, follow: null, quality: 0 });
      let url;
      if (o.flat) {
        const sheet2 = el('canvas'), g = sheet2.getContext('2d');
        sheet2.width = canvas.width; sheet2.height = canvas.height;
        g.fillStyle = o.background || getComputedStyle(viewBox).backgroundColor;
        g.fillRect(0, 0, sheet2.width, sheet2.height);
        g.drawImage(canvas, 0, 0);
        url = sheet2.toDataURL(o.type, o.quality);
      } else url = canvas.toDataURL(o.type, o.quality);
      sizedW = sizedH = sizedR = 0;
      sizeScene();
      safePaint();
      return url;
    }
    const instance = {
      figure, play, pause, seek, step, dispose, snapshot,
      follow: setFollow,
      focus: (tag, veh) => setFocus(tag || null, veh),
      tags: setPills,
      speed(v) { if (v > 0) speed = v; return speed; },
      stats() {
        const n = scene ? scene.stats() : sceneStats || {};
        return { running: run(), visible, quality, dpr: +dpr.toFixed(3), draws: n.draws || 0, triangles: n.triangles || 0, frameMs: +frameMs.toFixed(2), lost, t: +t.toFixed(3),
          vertices: n.vertices || 0, frames, playing, scene: !!scene, shown, failed, error, state: figure.dataset.state, calm: calm(), lite: lite(), focus: focusTag, follow: followK,
          width: W, height: H, bearing: +cam.bearing.toFixed(2), elev: +cam.elev.toFixed(2), scale: +cam.scale.toFixed(3), peek: +peek.toFixed(2), chart: !takt.hasAttribute('hidden'), loop: !!raf };
      }
    };
    mounted.set(figure, instance);
    api.instances.push(instance);
    setPoster();
    layout();
    refresh();
    safePaint();
    resume();
    return instance;
  }
  api.mount = mount;
  const auto = () => doc.querySelectorAll('figure#factory-line, figure[data-factory]').forEach(f => mount(f));
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', auto, { once: true });
  else auto();
})();
