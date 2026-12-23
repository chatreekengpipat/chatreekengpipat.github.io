// Loop proof of the shipped model: node prototypes/factory/test/check.mjs
// Loads sap-geometry.js, kinematics.js and factory.js in a vm with a bare `window`
// (so Part A of factory.js cannot touch the document) and fails on any broken invariant.
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const sandbox = { window: {}, console, Math };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
for (const f of ['sap-geometry.js', 'prototypes/robotics/kinematics.js', 'prototypes/factory/factory.js']) vm.runInContext(fs.readFileSync(root + f, 'utf8'), sandbox, { filename: f });
const F = sandbox.window.CKFactory, arm = sandbox.window.InspectionArm, S = sandbox.window.SAPGeometry;
const { plan, schedule, state, view, camera, model: L } = F;
const { T, FLEET, LOOP, FLOW, DECK, GH, P, CNC, LASER, NEST, BELT0, TRAY, STROKE } = plan;
const rad = Math.PI / 180, mod = L.mod, f2 = v => v.toFixed(2);
let bad = 0;
const fail = m => { bad++; console.log('  FAIL', m); };
const ok = (cond, label, value) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${label}${value != null ? ' · ' + value : ''}`); if (!cond) bad++; };
const wrap = d => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

console.log('api');
ok(F.version === 1 && typeof F.mount === 'function' && Array.isArray(F.instances) && F.scene === null, 'CKFactory { version, plan, schedule, state, view, camera, scene: null, mount, instances }');
ok(Object.isFrozen(plan) && Object.isFrozen(plan.prog.M05.tip[0]) && Object.isFrozen(schedule[0]), 'plan and schedule are frozen');
console.log('layout');
for (const a of plan.arms) console.log(`  ${a.tag} base (${a.x.toFixed(3)}, ${a.z.toFixed(3)}) heading ${a.deg}`);
console.log(`  CNC (${CNC.x.toFixed(3)}, ${CNC.z.toFixed(3)})  LASER (${LASER.x.toFixed(3)}, ${LASER.z.toFixed(3)})  NEST (${NEST.x.toFixed(3)}, ${NEST.z.toFixed(3)})  BELT0 (${BELT0.x.toFixed(3)}, ${BELT0.z.toFixed(3)})  BELT1 x ${plan.BELT1.x.toFixed(3)}  DOCK_S x ${plan.DOCK_S.x.toFixed(3)}`);
{ const want = [[-3.237, -6.001], [-4, 0], [4, 0], [3.237, 6.001]]; ok(plan.arms.every((a, i) => Math.hypot(a.x - want[i][0], a.z - want[i][1]) < 6e-4) && Math.abs(CNC.x + 1.987) < 6e-4 && Math.abs(CNC.z + 2.985) < 6e-4 && Math.abs(NEST.x + .037) < 6e-4 && Math.abs(plan.DOCK_S.x + 3.763) < 6e-4 && Math.abs(plan.lane.total - 44.17) < .01 && Math.abs(plan.lane.north - 13.99) < .01, 'positions of the build spec, section 3', `lane ${plan.lane.total.toFixed(2)}, loaded leg ${plan.lane.north.toFixed(2)}`); }

// 1. every arm pose solves; joint ranges, margins, speeds. The model's own copy of solve agrees with kinematics.js.
console.log('arms (6,001 samples per arm per takt, real kinematics.js)');
{
  const st = {}, n = 6000; let worstMargin = 9e9, mismatch = 0;
  plan.arms.forEach((A, i) => {
    let nulls = 0, prev = null; const peak = [0, 0, 0, 0], lim = [[9e9, -9e9], [9e9, -9e9], [9e9, -9e9], [9e9, -9e9]];
    for (let s = 0; s <= n; s++) {
      const t = s * T / n, r = L.armRaw(i, t), p = arm.solve(r.yaw * rad, r.radius, r.tip, r.gap), q0 = L.solveLocal(r.yaw * rad, r.radius, r.tip, r.gap);
      if (!p) { nulls++; continue; }
      if (!q0 || q0.readings.some((v, j) => v !== p.readings[j])) mismatch++;
      const sp = state(t, st).arms[i].pose;
      if (!sp || sp.readings.some((v, j) => v !== p.readings[j])) mismatch++;
      const q = p.readings.slice(0, 4);
      if (prev) q.forEach((v, j) => peak[j] = Math.max(peak[j], Math.abs(v - prev[j]) / (T / n)));
      q.forEach((v, j) => { lim[j][0] = Math.min(lim[j][0], v); lim[j][1] = Math.max(lim[j][1], v); });
      prev = q;
    }
    const margin = Math.min(...lim.map((l, j) => Math.min(l[0] - arm.stops[j][0], arm.stops[j][1] - l[1])));
    worstMargin = Math.min(worstMargin, margin);
    console.log(`  ${A.tag} unsolved ${nulls} | peak deg/s ${peak.map(v => v.toFixed(0)).join(' ')} | range ${lim.map(l => l.map(v => v.toFixed(1)).join('..')).join('  ')} | nearest stop ${margin.toFixed(1)} deg`);
    if (nulls) fail(A.tag + ' has unsolved poses');
    const a = L.armRaw(i, 0), b = L.armRaw(i, T - 1e-9);
    if (Math.abs(a.yaw - b.yaw) > 1e-4 || Math.abs(a.tip - b.tip) > 1e-4 || Math.abs(a.gap - b.gap) > 1e-4 || Math.abs(a.radius - b.radius) > 1e-4) fail(A.tag + ' does not close the takt');
  });
  ok(worstMargin >= 3.5, 'nearest joint stop >= 3.5 deg', worstMargin.toFixed(2));
  ok(mismatch === 0, 'state().arms[].pose and the built-in solve equal InspectionArm.solve', mismatch + ' differences');
}

// 2. unit path through state(): position and heading continuity at 480 Hz over 4 loops; grip closed while carried
console.log('unit path (state(t) at 480 Hz over 4 loops of 24 s)');
{
  const dt = 1 / 480, st = {}, prev = new Map(), now = new Map();
  let maxStep = 0, where = '', maxTurn = 0, whereT = '', maxSpeed = 0, counts = new Set(), mismatch = 0, gapBad = 0, gantBad = 0, lampBad = 0, seen = 0;
  const t0 = 48, n = Math.round(4 * LOOP / dt);
  for (let i = 0; i <= n; i++) {
    const t = t0 + i * dt, s = state(t, st);
    now.clear();
    if (s.counts.inProcess !== s.units.length || s.counts.issued - s.counts.received !== s.units.length) mismatch++;
    counts.add(s.units.length);
    for (const tag of plan.tags) if (!/^(run|wait|handoff)$/.test(s.lamps[tag])) lampBad++;
    for (const u of s.units) {
      seen++;
      const p = prev.get(u.k);
      if (p) {
        const d = Math.hypot(u.x - p[0], u.y - p[1], u.z - p[2]), dy = Math.abs(u.yaw - p[3]);
        if (d > maxStep) { maxStep = d; where = `SN ${u.sn} age ${f2(u.age)} on ${plan.holders[u.hi].name}`; }
        if (dy > maxTurn) { maxTurn = dy; whereT = `SN ${u.sn} age ${f2(u.age)} on ${plan.holders[u.hi].name}`; }
        maxSpeed = Math.max(maxSpeed, d / dt);
      }
      now.set(u.k, [u.x, u.y, u.z, u.yaw]);
      const h = plan.holders[u.hi];
      if (h.arm != null) { const a = s.arms[h.arm]; if (Math.abs(a.gap - .26) > 1e-9 || a.holding !== u.k) gapBad++; }
      if (u.hi === 1 && s.m02.open > 1e-9) gantBad++;
      if (u.carried !== !!h.grip || u.holder !== h.tag) mismatch++;
    }
    prev.clear(); for (const [k, v] of now) prev.set(k, v);
  }
  console.log(`  ${seen} unit samples · peak speed ${f2(maxSpeed)} units/s`);
  ok(maxStep <= .02, 'position step <= 0.02 units', `${maxStep.toFixed(4)} at ${where}`);
  ok(maxTurn / rad <= 1.2, 'heading step <= 1.2 deg', `${(maxTurn / rad).toFixed(2)} at ${whereT}`);
  ok(gapBad === 0, 'gap is 0.26 for every sample in which an arm is the holder', gapBad + ' bad');
  ok(gantBad === 0, 'gantry fingers closed for every sample in which it is the holder', gantBad + ' bad');
  ok(mismatch === 0, 'counts.inProcess === units.length, holder and carried consistent', mismatch + ' bad');
  ok([...counts].sort().join(' or ') === '6 or 7', 'units on the floor', [...counts].sort().join(' or '));
  ok(lampBad === 0, 'lamps are run, wait or handoff for M01..M10');
}

// 3. grip alignment: jaw centre on a tenon, jaws square to the carrier
console.log('grips and releases');
{
  const k = 9, t0 = k * T, hs = plan.holders;
  let worstD = 0, worstSkew = 0;
  hs.forEach((h, i) => {
    if (h.arm == null) return;
    for (const [label, age] of [['grip', h.from], ['release', hs[i + 1].from]]) {
      const t = t0 + age, p = L.unit(k, t), r = L.armRaw(h.arm, t), A = plan.arms[h.arm], u = L.dir((A.deg + r.yaw) * rad);
      const tipx = A.x + r.radius * u[0], tipz = A.z + r.radius * u[1];
      const d = Math.min(...L.tenons(p).map(q => Math.hypot(q[0] - tipx, q[1] - tipz)));
      const sol = arm.solve(r.yaw * rad, r.radius, r.tip, r.gap), solOpen = arm.solve(r.yaw * rad, r.radius, r.tip, .52);
      const skew = mod((A.deg + r.yaw) - p.yaw / rad + 45, 90) - 45;
      worstD = Math.max(worstD, d); worstSkew = Math.max(worstSkew, Math.abs(skew));
      console.log(`  ${h.name.padEnd(13)} ${label.padEnd(7)} age ${age.toFixed(2).padStart(5)} phase ${mod(t, T).toFixed(2)}  yaw ${r.yaw.toFixed(1).padStart(6)}  radius ${(r.radius * 100).toFixed(0)} mm  tip ${(r.tip * 100).toFixed(0)} mm  joints ${sol ? sol.readings.slice(0, 4).map(v => v.toFixed(1)).join(' / ') : 'NULL'}  tenon ${(d * 100).toFixed(2)} mm  skew ${Math.abs(skew).toFixed(2)} deg  unit heading ${mod(p.yaw / rad, 360).toFixed(1)}`);
      if (!sol || !solOpen) fail(h.name + ' ' + label + ' unreachable with open or closed jaws');
      if (Math.abs(p.y - (r.tip - GH)) > 1e-9) fail(h.name + ' ' + label + ' height differs from the hand');
    }
  });
  // the second arm at the pass: M06 takes the far tenon while M05 still holds
  { const t = t0 + 18.05, p = L.unit(k, t), r = L.armRaw(2, t), A = plan.arms[2], u = L.dir((A.deg + r.yaw) * rad);
    const d = Math.min(...L.tenons(p).map(q => Math.hypot(q[0] - A.x - r.radius * u[0], q[1] - A.z - r.radius * u[1]))), skew = mod((A.deg + r.yaw) - p.yaw / rad + 45, 90) - 45;
    worstD = Math.max(worstD, d); worstSkew = Math.max(worstSkew, Math.abs(skew));
    const s = state(t);
    console.log(`  the pass, age 18.05: M05 gap ${f2(s.arms[1].gap)}, M06 gap ${f2(s.arms[2].gap)}, M06 tenon ${(d * 100).toFixed(2)} mm, unit at (${f2(p.x)}, ${f2(p.z)}) y ${f2(p.y)}`);
    ok(Math.abs(s.arms[1].gap - .26) < 1e-9 && Math.abs(s.arms[2].gap - .26) < 1e-9 && Math.hypot(p.x, p.z) < 1e-6 && Math.abs(p.y - plan.PASS_PT.y) < 1e-9, 'both grippers closed on one carrier at the pass point, y 1.96'); }
  ok(worstD <= .001, 'tenon to jaw centre <= 0.1 mm at the 8 grips and releases and at the pass', (worstD * 100).toFixed(3) + ' mm');
  ok(worstSkew <= .1, 'jaw skew <= 0.1 deg', worstSkew.toFixed(3));
  // both closed for the whole window 5.60 .. 6.20
  { let open = 0; for (let p = 5.6; p <= 6.2 + 1e-9; p += .01) { const s = state(60 + p); if (s.arms[1].gap > .2601 || s.arms[2].gap > .2601) open++; } ok(open === 0, 'M05 and M06 both closed for phase 5.60 to 6.20'); }
  // rest poses on fixed nests
  const expect = [[7, NEST.x, NEST.z], [13.0, CNC.x - STROKE, CNC.z], [15.1, CNC.x, CNC.z], [22.5, LASER.x + STROKE, LASER.z], [24.5, LASER.x, LASER.z], [28, BELT0.x, BELT0.z], [40.25, TRAY.x, TRAY.z]];
  let off = 0; for (const [a, x, z] of expect) { const p = L.unit(k, t0 + a); if (Math.hypot(p.x - x, p.z - z) > .01 || (a < 40 && Math.abs(p.y - DECK) > 1e-6)) off++; }
  ok(off === 0, 'unit sits on the nest, both chucks, the belt and the tray at rest');
  // heading along the route (spec section 5)
  const head = [[7, 90], [11.3, 34], [15.5, 56], [18.1, 0], [20.7, 56], [24.9, 34], [28, 90], [36, null], [40.5, 90]];
  let wrong = 0; for (const [a, deg] of head) { if (deg == null) continue; const p = L.unit(k, t0 + a); if (Math.abs(wrap((p.yaw - deg * rad) * 2) / 2) > 1e-6) wrong++; }
  ok(wrong === 0, 'unit heading 90 nest, 34 on M04, 56 at M05 grip, 0 at the pass, 56 on M07, 34 at M08 grip, 90 belt and tray');
}

// 4. named interlocks: supports at rest while a gripper closes or opens on them
console.log('interlocks');
{
  const still = (name, fn, a0, a1) => { const p0 = fn(a0); let m = 0; for (let a = a0; a <= a1; a += .005) m = Math.max(m, Math.abs(fn(a) - p0)); ok(m <= 1e-9, `${name} at rest ${a0} to ${a1}`, m > 1e-9 ? 'moves ' + m : null); };
  still('M04 chuck and shuttle (M03 lowers, opens, lifts clear)', t => L.cncAngle(t) + L.cncShut(t), 4.65, 5.75);
  still('M04 chuck and shuttle (M05 lowers, closes, lifts)', t => L.cncAngle(t) + L.cncShut(t), 8.9, 10.0);
  still('M07 chuck and shuttle (M06 lowers, opens, lifts clear)', t => L.lasAngle(t) + L.lasShut(t), 2.05, 3.05);
  still('M07 chuck and shuttle (M08 lowers, closes, lifts)', t => L.lasAngle(t) + L.lasShut(t), 6.15, 7.4);
  still('M04 chuck angle while the shuttle travels', L.cncAngle, 8.1, 8.9);
  still('M04 chuck angle while the shuttle travels out', L.cncAngle, 5.75, 6.4);
  still('M07 chuck angle while the shuttle travels', L.lasAngle, 5.45, 6.2);
  still('M07 chuck angle while the shuttle travels out', L.lasAngle, 3.05, 3.75);
  still('M09 belt (M08 lowers, opens, lifts clear)', L.beltS, 2.3, 3.5);
  still('M02 gantry x at the nest', L.gantX, 5.5, 6.6);
  still('M02 gantry x at the tray', L.gantX, 1.7, 3.3);
  for (const [a0, a1, nm] of [[32.2, 33.2, 'belt to vehicle'], [39.2, 40.2, 'vehicle to tray']]) {
    let mv = 0; const p0 = L.amr(0, a0 - .05); for (let a = a0 - .05; a <= a1 + .05; a += .01) { const p = L.amr(0, a); mv = Math.max(mv, Math.hypot(p.x - p0.x, p.z - p0.z)); }
    let tray = 0; if (nm[0] === 'v') for (let a = a0; a <= a1; a += .01) tray = Math.max(tray, Math.abs(L.trayY(a) - DECK));
    ok(mv <= 1e-9 && tray <= 1e-9, `vehicle at rest during the roller transfer ${nm}${nm[0] === 'v' ? ', tray at 0.51' : ''}`);
  }
  // chuck: monotone, exactly one turn per takt, continuous at the period boundary
  let jump = 0; for (const fn of [L.cncAngle, L.lasAngle]) { for (let t = 40; t < 64; t += .001) jump = Math.max(jump, Math.abs(fn(t + .001) - fn(t))); if (Math.abs(Math.abs(fn(47) - fn(41)) - 2 * Math.PI) > 1e-9) fail('chuck does not make one turn per takt'); }
  ok(jump / rad < .6, 'chucks never jump (largest change in 1 ms)', (jump / rad).toFixed(3) + ' deg');
}

// 5. purity: out-of-order sampling gives the same answer; the picture closes after 24 s
console.log('purity and period');
{
  const pick = s => JSON.stringify([s.phase, s.arms.map(a => [a.yaw, a.radius, a.tip, a.gap, a.holding, a.lamp]), s.m01, s.m02, s.m04, s.m07, s.m09, s.amr.map(a => [a.x, a.z, a.yaw, a.load]), s.units.map(u => [u.k, u.x, u.y, u.z, u.yaw, u.holder, u.cutP, u.weldP, u.stage]), s.lamps, s.counts, s.events.map(e => [e.id, e.since, e.k])]);
  const ts = []; for (let i = 0; i < 2000; i++) ts.push(50 + (i * 7919 % 9601) / 100);
  const a = ts.map(t => pick(state(t)));
  const order = ts.map((_, i) => i).sort((x, y) => (x * 7919 % 2003) - (y * 7919 % 2003));
  let diff = 0; const st = {};
  for (const i of order) if (pick(state(ts[i], st)) !== a[i]) diff++;
  ok(diff === 0, '2,000 samples taken in random order (reusing one object) equal the samples taken in order', diff + ' differ');
  ok(state(51, st) === st && st.arms.length === 4 && st.amr.length === FLEET, 'state(t, out) fills and returns the object it is given');
  let worst = 0, worstYaw = 0, shape = 0;
  for (let t = 60; t < 60 + LOOP; t += .037) {
    const p = state(t), q = state(t + LOOP);
    if (p.units.length !== q.units.length) { shape++; continue; }
    p.units.forEach((u, i) => { const v = q.units[i]; worst = Math.max(worst, Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z)); worstYaw = Math.max(worstYaw, Math.abs(wrap(u.yaw - v.yaw))); if (u.gold !== v.gold || u.holder !== v.holder || v.k !== u.k + FLEET) shape++; });
    p.amr.forEach((u, i) => { const v = q.amr[i]; worst = Math.max(worst, Math.hypot(u.x - v.x, u.z - v.z)); worstYaw = Math.max(worstYaw, Math.abs(wrap(u.yaw - v.yaw))); });
    p.arms.forEach((u, i) => { worst = Math.max(worst, Math.abs(u.yaw - q.arms[i].yaw), Math.abs(u.tip - q.arms[i].tip)); });
    worst = Math.max(worst, Math.abs(p.m02.x - q.m02.x), Math.abs(p.m04.x - q.m04.x), Math.abs(wrap(p.m04.angle - q.m04.angle)), Math.abs(wrap(p.m07.angle - q.m07.angle)), Math.abs(mod(p.m09.belt - q.m09.belt + .325, .65) - .325));
  }
  ok(worst <= 1e-9 && worstYaw <= 1e-9 && !shape, 'state(t + 24) equals state(t): position and heading <= 1e-9', `${worst.toExponential(2)}, ${worstYaw.toExponential(2)}`);
  let back = 0; for (let t = 80; t > 56; t -= .25) { const s = state(t), e = state(t + 6); if (e.counts.issued !== s.counts.issued + 1 || e.counts.received !== s.counts.received + 1) back++; }
  ok(back === 0, 'counters: one issue and one receipt per takt, in either direction of time');
}

// 6. signals
console.log('signals');
{
  ok(schedule.length === 14 && schedule.filter(e => e.level >= 2).length === 9 && schedule.filter(e => e.level >= 3).length === 6 && schedule.filter(e => e.level >= 4).length === 4, '14 signals, 9 reach MES, 6 reach ERP, 4 post a value');
  ok(schedule.every(e => Math.abs(mod(e.age - e.phase + 3, T) - 3) < 1e-9) && schedule.every((e, i) => !i || e.phase > schedule[i - 1].phase), 'every signal fires at its unit age, in phase order');
  ok(schedule.every(e => plan.ducts[e.duct] && plan.tags.includes(e.tag) && plan.tags.includes(e.from) && plan.tags.includes(e.to)), 'every signal has a duct and names real machines');
  let wrong = 0, total = 0;
  for (let t = 60; t < 66; t += .01) { const s = state(t); for (const e of s.events) { total++; const u = s.units.find(v => v.k === e.k), sc = schedule[e.index]; if (e.since < 0 || e.since >= plan.EVENT_LIFE) wrong++; if (sc.age < FLOW && sc.age > 0 && (!u || Math.abs(u.age - sc.age - e.since) > 1e-6)) wrong++; } }
  ok(wrong === 0 && total > 0, 'state().events name the unit whose age matches the signal', `${total} samples`);
  // the handoff times of the schedule are the holder switches
  const sw = plan.holders.map(h => h.from);
  ok([2.2, 9.2, 11.2, 15.5, 18.2, 20.6, 24.9, 26.75].every(a => sw.includes(a) && schedule.some(e => e.age === a)), 'handoff signals coincide with holder switches');
}

// 7. vehicles
console.log('vehicles');
{
  const rect = v => { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), out = []; for (const [a, b] of [[.95, .55], [.95, -.55], [-.95, -.55], [-.95, .55]]) out.push([v.x + a * c + b * s, v.z - a * s + b * c]); return out; };
  const sat = (A, B) => { let gap = -Infinity; for (const Pp of [A, B]) for (let i = 0; i < 4; i++) { const e = [Pp[(i + 1) % 4][0] - Pp[i][0], Pp[(i + 1) % 4][1] - Pp[i][1]], n = [e[1], -e[0]], l = Math.hypot(n[0], n[1]); n[0] /= l; n[1] /= l; const pa = A.map(p => p[0] * n[0] + p[1] * n[1]), pb = B.map(p => p[0] * n[0] + p[1] * n[1]); gap = Math.max(gap, Math.min(...pb) - Math.max(...pa), Math.min(...pa) - Math.max(...pb)); } return gap; };
  let g = 9, at = 0, snap = 0, vmax = 0; const st = {};
  for (let t = 0; t < LOOP; t += .01) {
    const s = state(t + 48, st);
    for (let i = 0; i < FLEET; i++) for (let j = i + 1; j < FLEET; j++) { const q = sat(rect(s.amr[i]), rect(s.amr[j])); if (q < g) { g = q; at = t; } }
    const a = L.amr(0, t), b = L.amr(0, t + .01); vmax = Math.max(vmax, Math.hypot(a.x - b.x, a.z - b.z) / .01); snap = Math.max(snap, Math.abs(wrap(b.yaw - a.yaw)) / rad);
  }
  ok(g >= 1, 'vehicle bodies apart >= 100 mm', `${(g * 100).toFixed(0)} mm at t ${f2(at)} · peak speed ${f2(vmax)} units/s`);
  ok(snap <= 1.5, 'vehicle heading change per 10 ms <= 1.5 deg', snap.toFixed(2));
  let near = 9;
  for (const A of plan.arms) { let dmin = 9e9; for (let t = 0; t < LOOP; t += .01) { const v = L.amr(0, t), c = Math.cos(v.yaw), s = Math.sin(v.yaw); for (let e = -.95; e <= .9501; e += .05) for (const sd of [-.55, .55]) dmin = Math.min(dmin, Math.hypot(v.x + e * c + sd * s - A.x, v.z - e * s + sd * c - A.z) - 1.13); } near = Math.min(near, dmin); console.log(`  vehicle body to ${A.tag} base ${(dmin * 100).toFixed(0)} mm`); }
  ok(near >= .55, 'vehicle body to arm bases >= 55 mm', (near * 100).toFixed(0) + ' mm');
  for (const [nm, c] of [['M04', CNC], ['M07', LASER]]) { let dmin = 9e9; for (let t = 0; t < LOOP; t += .01) for (const q of rect(L.amr(0, t))) dmin = Math.min(dmin, Math.hypot(q[0] - c.x, q[1] - c.z) - 1.0); if (dmin < 1.5) fail('vehicle too close to the ' + nm + ' table: ' + dmin); }
  // loaded vehicle under the pass at phase 0.02, during the two-gripper hold
  let worst = 0, loaded = 0;
  for (let n = 9; n < 13; n++) { const s = state(n * T + .02); let d = 9, v = null; for (const a of s.amr) { const q = Math.hypot(a.x, a.z); if (q < d) { d = q; v = a; } } worst = Math.max(worst, d); if (v.load != null && s.units.some(u => u.k === v.load && u.holder === 'M10' && Math.hypot(u.x - v.x, u.z - v.z) < 1e-6)) loaded++; }
  ok(worst <= .10 && loaded === 4, 'a loaded vehicle is within 0.10 of the pass point at phase 0.02, in each of the four takts', worst.toFixed(3));
  const s = state(plan.T_STILL); const under = Math.min(...s.amr.map(a => Math.hypot(a.x, a.z)));
  console.log(`  still frame t ${plan.T_STILL}: M05 gap ${f2(s.arms[1].gap)} M06 gap ${f2(s.arms[2].gap)}, nearest vehicle ${f2(under)} from the pass point, ${s.units.length} units`);
  ok(s.arms[1].gap < .2601 && s.arms[2].gap < .2601 && under < .6, 'still frame: both grippers closed, a vehicle arriving under the pass');
}

// 8. camera
console.log('camera');
{
  const rows = [[350, 392, 22], [320, 358, 20], [433, 549], [560, 516], [588, 356], [588, 676], [433, 541]];
  for (const [w, h, min] of rows) {
    const v = view(w, h);
    const line = `canvas ${w} x ${h}: safe ${v.safe.w.toFixed(0)} x ${v.safe.h.toFixed(0)}, bearing ${v.bearing.toFixed(1)}, elev ${v.elev.toFixed(1)}, frame ${v.frameW.toFixed(1)} x ${v.frameH.toFixed(1)}, ${v.scale.toFixed(1)} px per unit${v.oneRow ? ', one-row HUD' : ''}`;
    if (min) ok(v.scale >= min, `view(${w}, ${h}) >= ${min} px per unit`, line); else console.log('       ' + line);
    // every point of the fit set lands inside the safe rectangle
    // solids: inside the HUD bands and at least 3 px inside the canvas; floor paint (the duct trunk): on the canvas
    const c = camera(v, w, h), pts = L.points(), soft = L.points(true); let out = 0, edge = 1e9;
    for (let i = 0; i < pts.length; i += 3) { const q = c.project([pts[i], pts[i + 1], pts[i + 2]]); edge = Math.min(edge, q[0], w - q[0]); if (q[0] < 2.99 || q[0] > w - 2.99 || q[1] < v.safe.y - .01 || q[1] > v.safe.y + v.safe.h + .01) out++; }
    for (let i = 0; i < soft.length; i += 3) { const q = c.project([soft[i], soft[i + 1], soft[i + 2]]); if (q[0] < 2.99 || q[0] > w - 2.99 || q[1] < 0 || q[1] > h) out++; }
    if (out) fail(`${out} fit points fall outside the frame at ${w} x ${h}`); else console.log(`         all ${pts.length / 3} fit points inside the HUD bands, nearest ${edge.toFixed(1)} px from a side edge; duct trunk on the canvas`);
  }
  // project() agrees with vp, and with SAPGeometry's matrix product
  const v = view(350, 392), c = camera(v, 350, 392); let err = 0, depth = 0;
  for (const p of [[0, 1.96, 0], [6.1, 4.6, -5.351], [-6.35, 0, 6.99], [7.05, 0, 4.6], [-3.237, 1.55, -6.001]]) {
    const q = c.project(p), k = S.M.pt4(c.vp, p);
    err = Math.max(err, Math.abs((k[0] + 1) * 175 - q[0]), Math.abs((1 - k[1]) * 196 - q[1]), Math.abs(k[3] - 1)); depth = Math.max(depth, Math.abs(k[2]));
  }
  ok(err < 1e-9 && depth < 1, 'camera().project equals vp (column-major, y up), depth inside -1..1', `error ${err.toExponential(1)}, |z| ${depth.toFixed(2)}`);
  const n = S.V.cross(c.right, c.up);
  ok(Math.hypot(n[0] - c.back[0], n[1] - c.back[1], n[2] - c.back[2]) < 1e-12 && S.V.dot(c.eye, c.back) > 50 && c.back[2] > 0 && c.back[1] > 0, 'right, up unit and orthogonal; eye far along the view direction, south of and above the cell');
  const reuse = camera({ bearing: 20, elev: 30, scale: 20, cx: 0, cy: 0 }, 400, 300, c);
  ok(reuse === c && Math.abs(c.project([0, 0, 0])[0] - 200) < 1e-12, 'camera(cam, w, h, out) reuses the object');
}

console.log(bad ? `\n${bad} FAILURES` : '\nALL CHECKS PASS');
process.exit(bad ? 1 : 0);
