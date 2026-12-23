// Clearance proof of the shipped model: node prototypes/factory/test/clearance.mjs   (about 30 s)
// The real arm castings (assembly.js, a surface sample every 7 mm) are placed by CKFactory.state(t)
// and measured against the other arms, every machine envelope of plan.envelopes, the gantry, the
// shuttles, the vehicles and the units, every 0.04 s of one takt. 1 model unit = 100 mm.
// Options: DT=0.02 (time step), SPAN=24 (seconds), H=0.05 (sample spacing), LIM=0.8 (rows printed).
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const sandbox = { window: {}, console, Math };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
for (const f of ['sap-geometry.js', 'prototypes/robotics/kinematics.js', 'prototypes/robotics/assembly.js', 'prototypes/factory/factory.js']) vm.runInContext(fs.readFileSync(root + f, 'utf8'), sandbox, { filename: f });
const F = sandbox.window.CKFactory, arm = sandbox.window.InspectionArm, S = sandbox.window.SAPGeometry, M = S.M, V = S.V;
const { plan, state, model: L } = F;
const { T, FLEET, DECK, P, NEST, TRAY, CNC, LASER } = plan, E = plan.envelopes, mod = L.mod, f2 = v => v.toFixed(2);

/* ------------------------------------------------------------ the castings as point clouds */
const PARTS = ['bench', 'turn', 'arm', 'boom', 'hand', 'left', 'right'], HAND = 4;      /* parts from index 4 on are the gripper */
const shape = arm.build(S, 320), H = +(process.env.H || .07);
const cloud = {};
for (const key of PARTS) {
  const r = shape.ranges[key], first = r.offset / 2;
  let count = r.count;
  /* the bench range also holds the floor plate of the study: keep the pedestal only */
  if (key === 'bench') for (let i = 0; i < r.count; i++) { const v = shape.indices[first + i] * 10; if (Math.hypot(shape.vertices[v], shape.vertices[v + 2]) > 2) { count = i - (i % 3); break; } }
  const seen = new Set(), pts = [];
  const push = (x, y, z) => { const k = Math.round(x / (H * .6)) + ',' + Math.round(y / (H * .6)) + ',' + Math.round(z / (H * .6)); if (!seen.has(k)) { seen.add(k); pts.push(x, y, z); } };
  for (let i = 0; i < count; i += 3) {
    const Q = [0, 1, 2].map(j => { const v = shape.indices[first + i + j] * 10; return [shape.vertices[v], shape.vertices[v + 1], shape.vertices[v + 2]]; });
    const e = Math.max(V.len(V.sub(Q[0], Q[1])), V.len(V.sub(Q[1], Q[2])), V.len(V.sub(Q[2], Q[0])));
    const n = Math.max(1, Math.ceil(e / H));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
      const u = a / n, w = b / n;
      push(Q[0][0] + (Q[1][0] - Q[0][0]) * u + (Q[2][0] - Q[0][0]) * w, Q[0][1] + (Q[1][1] - Q[0][1]) * u + (Q[2][1] - Q[0][1]) * w, Q[0][2] + (Q[1][2] - Q[0][2]) * u + (Q[2][2] - Q[0][2]) * w);
    }
  }
  cloud[key] = new Float32Array(pts);
}
/* world cloud of one arm: base (x, z), heading in radians, pose from InspectionArm.solve */
function armWorld(x, z, heading, pose, parts = PARTS) {
  const base = M.trs([x, 0, z], [0, heading, 0], [1, 1, 1]), f = arm.frames(M, pose);
  let n = 0;
  for (const k of parts) n += cloud[k].length;
  const out = new Float32Array(n), part = new Uint8Array(n / 3), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  let o = 0;
  for (const k of parts) {
    const m = M.mul(base, f[k]), c = cloud[k], id = PARTS.indexOf(k);
    for (let i = 0; i < c.length; i += 3) {
      const X = m[0] * c[i] + m[4] * c[i + 1] + m[8] * c[i + 2] + m[12], Y = m[1] * c[i] + m[5] * c[i + 1] + m[9] * c[i + 2] + m[13], Z = m[2] * c[i] + m[6] * c[i + 1] + m[10] * c[i + 2] + m[14];
      out[o] = X; out[o + 1] = Y; out[o + 2] = Z; part[o / 3] = id; o += 3;
      if (X < box[0]) box[0] = X; if (Y < box[1]) box[1] = Y; if (Z < box[2]) box[2] = Z; if (X > box[3]) box[3] = X; if (Y > box[4]) box[4] = Y; if (Z > box[5]) box[5] = Z;
    }
  }
  return { p: out, part, box };
}
/* smallest distance between two world clouds, searched up to thr; `rest` is the same without gripper against gripper */
function minDist(A, B, thr = .6) {
  const lo = [0, 1, 2].map(i => Math.max(A.box[i], B.box[i]) - thr), hi = [0, 1, 2].map(i => Math.min(A.box[i + 3], B.box[i + 3]) + thr);
  if (lo[0] > hi[0] || lo[1] > hi[1] || lo[2] > hi[2]) return { d: Infinity };
  const inside = (p, i) => p[i] >= lo[0] && p[i] <= hi[0] && p[i + 1] >= lo[1] && p[i + 1] <= hi[1] && p[i + 2] >= lo[2] && p[i + 2] <= hi[2];
  const grid = new Map(), cell = thr, key = (a, b, c) => (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  for (let i = 0; i < B.p.length; i += 3) if (inside(B.p, i)) {
    const k = key(Math.floor(B.p[i] / cell), Math.floor(B.p[i + 1] / cell), Math.floor(B.p[i + 2] / cell));
    let g = grid.get(k);
    if (!g) grid.set(k, g = []);
    g.push(i);
  }
  let best = thr * thr, bi = -1, bj = -1, rest = thr * thr, ri = -1, rj = -1;
  for (let i = 0; i < A.p.length; i += 3) if (inside(A.p, i)) {
    const cx = Math.floor(A.p[i] / cell), cy = Math.floor(A.p[i + 1] / cell), cz = Math.floor(A.p[i + 2] / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const g = grid.get(key(cx + a, cy + b, cz + c));
      if (!g) continue;
      for (const j of g) { const dx = A.p[i] - B.p[j], dy = A.p[i + 1] - B.p[j + 1], dz = A.p[i + 2] - B.p[j + 2], d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; bi = i; bj = j; } if (d < rest && (A.part[i / 3] < HAND || B.part[j / 3] < HAND)) { rest = d; ri = i; rj = j; } }
    }
  }
  if (bi < 0) return { d: Infinity };
  return { d: Math.sqrt(best), a: PARTS[A.part[bi / 3]], b: PARTS[B.part[bj / 3]], at: [A.p[bi], A.p[bi + 1], A.p[bi + 2]].map(v => +v.toFixed(2)),
    rest: ri < 0 ? null : { d: Math.sqrt(rest), a: PARTS[A.part[ri / 3]], b: PARTS[B.part[rj / 3]], at: [A.p[ri], A.p[ri + 1], A.p[ri + 2]].map(v => +v.toFixed(2)) } };
}
/* signed distance from a world cloud to a box (centre c, full size s, yaw about y); negative = inside */
function boxDist(A, c, s, yaw = 0) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), p = A.p, n = p.length, c0 = +c[0], c1 = +c[1], c2 = +c[2], hx = s[0] / 2, hy = s[1] / 2, hz = s[2] / 2;
  let best = Infinity, bi = -1;
  for (let i = 0; i < n; i += 3) {
    const dx = p[i] - c0, dy = p[i + 1] - c1, dz = p[i + 2] - c2;
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;            // into the box frame (local x maps to (cos, -sin))
    const qx = Math.abs(lx) - hx, qy = Math.abs(dy) - hy, qz = Math.abs(lz) - hz;
    const ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0, out = Math.sqrt(ox * ox + oy * oy + oz * oz), d = out > 0 ? out : Math.max(qx, qy, qz);
    if (d < best) { best = d; bi = i; }
  }
  return bi < 0 ? { d: best, part: '', at: null } : { d: best, part: PARTS[A.part[bi / 3]], at: [p[bi], p[bi + 1], p[bi + 2]].map(v => +v.toFixed(2)) };
}
/* vertical cylinder (axis at x, z; radius r; from y0 to y1) */
function cylDist(A, x, z, r, y0, y1) {
  const p = A.p, n = p.length;
  let best = Infinity, bi = -1;
  for (let i = 0; i < n; i += 3) {
    const ax = p[i] - x, az = p[i + 2] - z, q = Math.sqrt(ax * ax + az * az) - r, qy = Math.max(y0 - p[i + 1], p[i + 1] - y1);
    const oq = q > 0 ? q : 0, oy = qy > 0 ? qy : 0, out = Math.sqrt(oq * oq + oy * oy), d = out > 0 ? out : Math.max(q, qy);
    if (d < best) { best = d; bi = i; }
  }
  return bi < 0 ? { d: best, part: '', at: null } : { d: best, part: PARTS[A.part[bi / 3]], at: [p[bi], p[bi + 1], p[bi + 2]].map(v => +v.toFixed(2)) };
}

/* ------------------------------------------------------------ the scene at time t, from state() */
/* plain copies: the plan's own arrays are frozen objects of another context */
const fixed = E.fixed.map(f => [f[0], [...f[1]], [...f[2]]]), UNIT = E.unit.map(u => [...u]), AMR = [...E.amr], headX = E.headX;
function unitCloud(u) {
  const pts = [], c = Math.cos(u.yaw), s = Math.sin(u.yaw), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const [, cx, cy, cz, sx, sy, sz] of UNIT) for (let a = -1; a <= 1; a += .2) for (let b = -1; b <= 1; b += .2) for (const e of [-1, 1]) for (const [lx, ly, lz] of [[a * sx / 2, e * sy / 2, b * sz / 2], [e * sx / 2, a * sy / 2, b * sz / 2], [a * sx / 2, b * sy / 2, e * sz / 2]]) {
    const x = cx + lx, z = cz + lz, X = u.x + x * c + z * s, Y = u.y + cy + ly, Z = u.z - x * s + z * c;
    pts.push(X, Y, Z);
    if (X < box[0]) box[0] = X; if (Y < box[1]) box[1] = Y; if (Z < box[2]) box[2] = Z; if (X > box[3]) box[3] = X; if (Y > box[4]) box[4] = Y; if (Z > box[5]) box[5] = Z;
  }
  return { p: new Float32Array(pts), part: new Uint8Array(pts.length / 3), box };
}
/* envelopes that move: [label, centre, size, yaw] */
function moving(s) {
  const out = [], gx = s.m02.x, gy = s.m02.y, open = s.m02.open;
  out.push(['M02 carriage', [gx, 5.1, NEST.z], [.8, .4, .7], 0], ['M02 hoist rod', [gx, (gy + 1.1 + 4.9) / 2, NEST.z], [.18, 4.9 - gy - 1.1, .18], 0], ['M02 gripper bar', [gx, gy + .99, NEST.z], [.44, .22, 1.62], 0]);
  for (const sgn of [-1, 1]) out.push(['M02 gripper fingers', [gx, gy + .76, NEST.z + sgn * P], [.34 + .2 * open, .26, .2], 0]);
  out.push(['M04 chuck carriage', [s.m04.x, .36, CNC.z], [1.3, .12, 1.3], 0], ['M07 chuck carriage', [s.m07.x, .36, LASER.z], [1.3, .12, 1.3], 0]);
  out.push(['M04 quill', [CNC.x - headX, 1.62 - .29 * s.m04.quill, CNC.z], [.12, .58 * s.m04.quill + .02, .12], 0], ['M07 optic', [LASER.x + headX, 1.62 - .1 * s.m07.optic, LASER.z], [.2, .2 * s.m07.optic + .02, .2], 0]);
  out.push(['M01 tray', [TRAY.x, s.m01.trayY - .05, TRAY.z], [1.1, .1, 1.9], 0]);
  for (let j = 0; j < FLEET; j++) { const v = s.amr[j]; out.push(['M10 vehicle body', [v.x, DECK / 2, v.z], AMR, v.yaw]); }
  return out;
}
/* what a unit may touch: the support it sits on, and the machines it is handed between */
const SKIP = { 'M01 store out': /M01 tray|M02 (grip|hoist)|M01 rack/, 'M02 gantry': /M02 (grip|hoist|carriage)|M01 tray|M02 nest/, 'M02 nest': /M02 nest|M02 grip/, 'M04 machining': /M04 (chuck|rotary|quill)/, 'M07 laser': /M07 (chuck|rotary|optic)/, 'M09 conveyor': /M09 conveyor|M10/, 'M10 AMR': /M10|M01 tray/, 'M01 store in': /M01 (tray|rack)|M10/, 'M03 arm': /M02 nest|M04 chuck/, 'M05 arm': /M04 chuck/, 'M06 arm': /M07 chuck/, 'M08 arm': /M07 chuck|M09 conveyor/ };

const best = {}, note = (k, d, t, extra) => { if (!best[k] || d < best[k].d) best[k] = { d, t, extra }; };
const far = (W, c, s, thr) => { const r = Math.hypot(s[0], s[1], s[2]) / 2 + thr; return c[0] + r < W.box[0] || c[0] - r > W.box[3] || c[1] + r < W.box[1] || c[1] - r > W.box[4] || c[2] + r < W.box[2] || c[2] - r > W.box[5]; };
const test = (label, W, c, s, yaw, t, who) => { if (far(W, c, s, .8)) return; const r = boxDist(W, c, s, yaw); note(label + ' | ' + who, r.d, t, (r.part || '') + ' at ' + r.at); };
const dt = +(process.env.DT || .04), T0 = 96, SPAN = +(process.env.SPAN || T), started = Date.now();
let steps = 0, unsolved = 0;
const hd = {}, h1 = {}, h2 = {}, PASS = plan.PASS_PT;
for (let n = 0; T0 + n * dt < T0 + SPAN - 1e-9; n++) {
  const t = T0 + n * dt, s = state(t), W = [];
  steps++;
  for (let i = 0; i < 4; i++) {
    const a = s.arms[i], real = arm.solve(a.yaw, a.radius, a.tip, a.gap);
    if (!real) unsolved++;
    W[i] = armWorld(a.x, a.z, a.head, a.pose);
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const r = minDist(W[i], W[j], .8);
    if (!Number.isFinite(r.d)) continue;
    /* "at the pass": both hands within 1.2 of the pass point, the one place where two arms work together */
    L.hand(i, t, h1); L.hand(j, t, h2);
    const pass = Math.hypot(h1.x - PASS.x, h1.z - PASS.z) < 1.2 && Math.hypot(h2.x - PASS.x, h2.z - PASS.z) < 1.2;
    const pair = 'arm ' + s.arms[i].tag + ' to arm ' + s.arms[j].tag + (pass ? ' at the pass' : '');
    note(pair, r.d, t, r.a + '/' + r.b + ' at ' + r.at);
    if (pass && r.rest) note(pair + ', wrists and links', r.rest.d, t, r.rest.a + '/' + r.rest.b + ' at ' + r.rest.at);
  }
  const mv = moving(s), us = s.units.filter(u => u.age > .3 && u.age < 41.1), uc = us.map(unitCloud);
  for (let i = 0; i < 4; i++) {
    const a = s.arms[i], tag = a.tag;
    for (const [label, c, sz] of fixed) test(label, W[i], c, sz, 0, t, tag);
    for (const [label, c, sz, yaw] of mv) test(label, W[i], c, sz, yaw, t, tag);
    for (const [nm, q] of [['M04 rotary top', [s.m04.x, CNC.z]], ['M07 rotary top', [s.m07.x, LASER.z]]]) {
      if (Math.hypot(q[0] - a.x, q[1] - a.z) > 6) continue;
      const r = cylDist(W[i], q[0], q[1], .92, .42, DECK);
      note(nm + ' | ' + tag, r.d, t, r.part + ' at ' + r.at);
    }
    const h = L.hand(i, t, hd);
    for (const u of us) {
      if (plan.holders[u.hi].arm === i) continue;                 // its own load
      for (const [nm, cx, cy, cz, sx, sy, sz] of UNIT) {
        const c = Math.cos(u.yaw), sn = Math.sin(u.yaw), ctr = [u.x + cx * c + cz * sn, u.y + cy, u.z - cx * sn + cz * c];
        if (far(W[i], ctr, [sx, sy, sz], .5)) continue;
        /* the lug this arm is about to grip or has just released touches the jaws by design */
        const reaching = Math.hypot(h.x - ctr[0], h.z - ctr[2]) < .2 && (nm === 'tenon' || nm === 'pillar');
        const r = boxDist(W[i], ctr, [sx, sy, sz], u.yaw);
        note(`unit ${nm}${reaching ? ' (own lug, by design)' : ''} on ${plan.holders[u.hi].name} | ${tag}`, r.d, t, r.part + ' at ' + r.at + ' age ' + u.age.toFixed(2));
      }
    }
  }
  /* carried or travelling units against every envelope (not the support they sit on) and each other */
  us.forEach((u, n1) => {
    const name = plan.holders[u.hi].name, skip = SKIP[name];
    for (const [label, c, sz, yaw] of [...fixed.map(f => [...f, 0]), ...mv]) {
      if (skip && skip.test(label)) continue;
      if (far(uc[n1], c, sz, .6)) continue;
      const r = boxDist(uc[n1], c, sz, yaw);
      note(`UNIT on ${name} to ${label}`, r.d, t, 'at ' + r.at + ' age ' + u.age.toFixed(2));
    }
    for (let m = n1 + 1; m < us.length; m++) { const r = minDist(uc[n1], uc[m], .8); if (Number.isFinite(r.d)) note(`UNIT on ${name} to UNIT on ${plan.holders[us[m].hi].name}`, r.d, t, 'at ' + r.at); }
  });
}

/* ------------------------------------------------------------ report and limits */
const rows = Object.entries(best).sort((a, b) => a[1].d - b[1].d), LIM = +(process.env.LIM || .12), mm = d => (d * 100).toFixed(0);
console.log(`castings sampled every ${(H * 100).toFixed(0)} mm (${PARTS.map(k => cloud[k].length / 3).reduce((a, b) => a + b, 0)} points per arm), ${steps} time steps of ${dt} s, ${((Date.now() - started) / 1000).toFixed(0)} s`);
let hits = 0;
for (const [k, v] of rows) if (v.d < LIM) {
  const design = /by design/.test(k), hit = v.d < -.005 && !design;
  if (hit) hits++;
  console.log(` ${hit ? 'HIT ' : '    '} ${k.padEnd(64)} ${mm(v.d).padStart(5)} mm  phase ${f2(mod(v.t, T))}  ${v.extra}`);
}
console.log(` (rows above: everything closer than ${LIM * 100} mm; negative = inside)`);
/* a class of rows, its smallest distance and the limit it must keep */
let bad = 0;
const ok = (cond, label, value) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${label}${value != null ? ' · ' + value : ''}`); if (!cond) bad++; };
function least(pick) { let m = null; for (const [k, v] of rows) if (pick(k) && (!m || v.d < m.d)) m = { k, d: v.d, t: v.t, extra: v.extra }; return m; }
function limit(label, pick, lim) {
  const m = least(pick);
  ok(!m || m.d >= lim - 1e-9, `${label} >= ${(lim * 100).toFixed(0)} mm`, m ? `${mm(m.d)} mm (${m.k.trim()}, phase ${f2(mod(m.t, T))}, ${m.extra})` : 'never within 80 mm');
}
const armRow = k => !/^(unit|UNIT|arm) /.test(k) && / \| M\d\d$/.test(k);
console.log('limits');
ok(unsolved === 0, 'every arm pose of the takt solves', `${unsolved} unsolved`);
ok(hits === 0, 'no penetration (jaws on their own lug excepted)', hits ? hits + ' HITS' : 'NO PENETRATION');
limit('arm to arm, away from the pass', k => /^arm .* to arm M\d\d$/.test(k), .60);
limit('the two hands at the pass', k => /^arm .* at the pass$/.test(k), .30);
{ const m = least(k => /wrists and links$/.test(k)); if (m) console.log(`  note the same two arms at the pass, gripper against gripper left out · ${mm(m.d)} mm (${m.extra}, phase ${f2(mod(m.t, T))})`); }
limit('arm to a fixed machine, shuttle, quill or tray', k => armRow(k) && !/^M10 vehicle|^M02 gripper/.test(k), .55);
limit('arm to a vehicle', k => armRow(k) && /^M10 vehicle/.test(k), .55);
limit('arm to the gantry gripper', k => armRow(k) && /^M02 gripper/.test(k), .60);
limit('a unit to anything that is not its holder', k => /^UNIT /.test(k), .15);
console.log(bad ? `\n${bad} FAILURE(S)` : '\nALL CLEAR');
process.exit(bad ? 1 : 0);
