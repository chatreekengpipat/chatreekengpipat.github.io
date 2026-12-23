/* CKStage kit "movers": the machines that carry a product from station to station
   (robot arm, mobile robot, overhead gantry) and the line-controller cabinet that a
   scene uses as its hub. Concept models for a concept simulation.
   Loaded when a scene names arm / amr / gantry / controller, lists kits: ['movers'],
   or uses a qualified name such as 'movers:arm'.

   CATALOGUE (this comment is the whole interface; scene authors need not read the code)

   Conventions
   - Units are scene units. `span` is the distance between the two stations centre to
     centre. The mover itself works from seg.from (out anchor of station a) to seg.to
     (in anchor of station b), which are about one station width closer together.
   - Deck heights (0.5 to 0.9) are read from the two anchors; they may differ.
   - "Left of travel": stand on `from`, look at `to`. For a line that runs left to right
     on screen (+x) the left of travel is the far side (-z), behind the stations.
   - Every mover: u = 0 and u = 1 are the same parked pose. The product rests on `from`
     until it is gripped, rides the tool, and rests on `to` from `release` on. A cycle
     starts when the product reaches `from`, so it waits there while the mover comes
     over (the arm takes about 1 s).
   - Shared opt keys: accent (colour name of the painted trim, default 'navy'),
     speed (0.4 to 3, default 1; dur divides by it), floor (bed height; the runtime
     passes it).
   - Gripper keys (arm, gantry): grip = width of the product across the jaws (default
     0.36, range 0.1 to 0.6), tall = product height when above 0.28, turn = jaw yaw in
     radians (default 0: the two fingers close along world z, right for any flow that
     runs along x; use 1.5708 for a flow that runs along z).
     Typical grip: box 0.36, coin 0.38, doc or form 0.4 to 0.5, a thin strip 0.16.

   TRACK arm      span [1.2, 3.4]   dur 2.9 to 4.8 s (3.4 s with anchors 1.4 apart)   release 0.76 to 0.78
     Sees: a white six-axis robot arm on a bolted base swings over the product, lowers,
       closes two fingers on it, lifts it in an arc 1.0 above the deck and sets it down
       on the next station; a lamp on the wrist turns gold while it carries.
     opt: side (1 default = base on the left of travel, -1 = on the right),
       base [x, z] (exact base centre, instead of side),
       clear (arc height above the higher deck, default 1), grip, tall, turn,
       accent (joint rings), speed.
     Floor: one base about 0.62 square. Its centre is beside the midpoint of from/to,
       1.15 away (closing to 0.72 when the anchors are more than 1.9 apart), on `side`.
       Keep stations 0.45 clear of that centre. Parked, the arm reaches from its base
       toward the line with the tool raised over the gap between the two stations;
       it stands 2.0 high parked and sweeps up to 2.3 (2.6 over a 0.9 deck).
       Reach is 2.0 from the base centre: with opt.base further away the arm stretches
       as far as it can and the product still lands exactly on the anchor.
       Decks above 0.62 put the arm on a riser by itself.
     13 draw nodes, 3428 triangles (2868 on phones).

   TRACK amr      span [3, 12]   dur 9.5 s (anchors 3.2 apart) to 17.4 s (12 apart)   release 0.46 to 0.49
     Sees: a low white mobile robot waits in front of `from`, raises its lift plate to
       take the product, lowers it, drives to `to` facing its direction of travel,
       raises the plate to hand over, turns round and drives back empty (the second
       half of the cycle). Its light band is gold while it carries.
     opt: lane (sideways offset of the driven path, positive = left of travel; the
       robot still docks in line with the anchors, drives out to the lane and back in),
       via [[x, z], ...] (waypoints with rounded corners; replaces lane; a track's
       seg.via is used the same way), radius (corner radius, default 0.6),
       inset (distance from each anchor to its dock along the path, default 0.54),
       accent, speed.
     Floor: the body is 0.87 long, 0.6 wide and 0.28 high (the plate rises to deck
       height at the docks). It needs a strip 0.9 wide along its whole path and a
       circle of radius 0.55 at each dock to turn round. Without lane or via the path
       is the straight line between the two anchors, so that floor must stay empty.
       With lane 1.4 over anchors 5 apart the cycle is 14.9 s.
     Short hops: with anchors less than 2.1 apart it shuttles forward and backs home
       without turning (about 4.1 s, release 0.68). It reads best from 4.5 centre to
       centre upward. For a U-turn between two rows give two via points beyond the
       row ends.
     8 draw nodes, 1492 triangles (1308 on phones).

   TRACK gantry   span [2.4, 9]   dur 4.4 to 11 s (6.6 s with anchors 3.4 apart)   release 0.61 to 0.72
     Sees: an overhead beam on two legs beside the line; a trolley runs out, the hoist
       lowers a two-finger gripper, lifts the product 0.9 to 1.2 above the deck,
       traverses, lowers and releases; a beacon on the trolley turns gold while it
       carries.
     opt: side (1 default = legs on the left of travel, -1 = on the right),
       off (distance of the legs from the from/to line, default 1.15, range 0.5 to 2.4),
       base [x, z] (foot of the leg at the `from` end, placed exactly),
       height (beam height above the floor, default 2.45, at most 3.2),
       grip, tall, turn, accent, speed.
     Floor: only two feet, each about 0.4 square: 0.32 beyond its anchor along the
       from/to line and `off` to the side. The beam hangs over the line at 2.45 and
       the frame tops out at 2.84, so a station under the beam should stay below 1.5.
     10 draw nodes, 2170 triangles.

   PART controller   size [1.4, 1.85, 0.95]   7 draw nodes, 1364 triangles
     Sees: the line-controller floor cabinet: slate body, a screen with scrolling rows,
       a three-tier stack light, door handle, louvres, an engraved name plate, a shelf
       at deck height on the front and a cable tray leaving at floor level on both sides.
       The front (screen and shelf) faces +z.
     anchors: in [-0.3, deck, 0.47], work [0, deck, 0.47], out [0.3, deck, 0.47]
       (all three on the front shelf), top [0, 1.95, 0].
     opt: name (text on the plate, upper-cased, at most 14 characters, default
       'LINE CONTROL'), deck (shelf height 0.5 to 0.9, default 0.62: give the world's
       deck), accent (stripe under the roof, default 'navy').
     acts: rest 0.6 s (normal screen, green lamp), log 0.9 s (a new row scrolls onto
       the screen), post 1.0 s (screen and green lamp flash twice: an event was
       accepted), alarm 1.3 s (red lamp blinks then stays on, the screen goes amber,
       until the next rest, log or post).
     glow(v): the screen brightens toward white, the green lamp and the stripe light up.
     idle: the green lamp breathes.

   Notes
   - move(u) is a pure function of u and returns one of 8 reused arrays: copy it if
     you keep it (the runtime does). Nothing is allocated per frame.
   - Each mover carries a zero-size guard edge (Mesh.pin) so that the engine's bevel
     pass always has a buffer bound; see the report on sap3d.js. */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.kit !== 'function') return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, atan2 = Math.atan2;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AX = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  /* fifth-order ease: no velocity and no acceleration at either end */
  function q5(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * x * (10 + x * (6 * x - 15)); }
  function ramp(t, a, b) { return q5((t - a) / (b - a)); }
  /* a drive: soft start, constant speed, soft stop (a = share of the time spent on each blend) */
  function cruise(x, a) {
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    var k = 1 / (1 - a), e;
    if (x < a) { e = x / a; return k * a * e * e * e * (1 - e / 2); }
    if (x > 1 - a) { e = (1 - x) / a; return 1 - k * a * e * e * e * (1 - e / 2); }
    return k * (x - a / 2);
  }
  function wrap(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }

  /* ==========================================================================
     Mesh · many shapes of one finish baked into one geometry (one draw call).
     Edges are real bevels with blended normals, so they catch the softboxes
     like a machined radius and no drafted edge lines are needed.
     ========================================================================== */
  function trs(p, r) {   // rotation order as the engine: R = Ry · Rx · Rz
    var cx = cos(r[0]), sx = sin(r[0]), cy = cos(r[1]), sy = sin(r[1]), cz = cos(r[2]), sz = sin(r[2]);
    return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0,
      sy * cx, -sx, cy * cx, 0, p[0], p[1], p[2], 1];
  }
  function mul(a, b) {
    var o = new Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    return o;
  }
  function Mesh() { this.t = []; this.e = []; this.m = null; }
  var mp = Mesh.prototype;
  mp.at = function (pos, rot, fn) {
    var prev = this.m, loc = trs(pos, rot || ZERO);
    this.m = prev ? mul(prev, loc) : loc;
    fn(this);
    this.m = prev;
    return this;
  };
  mp.v = function (p, n) {
    var m = this.m, t = this.t;
    if (m) t.push(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
      m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]);
    else t.push(p[0], p[1], p[2], n[0], n[1], n[2]);
  };
  function same(a, b) { return abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 1e-7; }
  mp.tri = function (a, na, b, nb, c, nc) {
    if (same(a, b) || same(b, c) || same(a, c)) return;
    this.v(a, na); this.v(b, nb); this.v(c, nc);
  };
  mp.quad = function (a, b, c, d, n) { this.tri(a, n, b, n, c, n); this.tri(a, n, c, n, d, n); };
  mp.squad = function (a, na, b, nb, c, nc, d, nd) { this.tri(a, na, b, nb, c, nc); this.tri(a, na, c, nc, d, nd); };
  /* box centred on x y z, bevel r (0 = sharp, 12 triangles; else 44) */
  mp.box = function (x, y, z, w, h, d, r) {
    var X = w / 2, Y = h / 2, Z = d / 2, me = this, s = [-1, 1], i, j, k, a, b, c;
    r = min(r == null ? 0.012 : r, X * 0.6, Y * 0.6, Z * 0.6);
    function px(a, b, c) { return [x + a * X, y + b * (Y - r), z + c * (Z - r)]; }
    function py(a, b, c) { return [x + a * (X - r), y + b * Y, z + c * (Z - r)]; }
    function pz(a, b, c) { return [x + a * (X - r), y + b * (Y - r), z + c * Z]; }
    for (i = 0; i < 2; i++) {
      a = s[i];
      me.quad(px(a, -1, -1), px(a, 1, -1), px(a, 1, 1), px(a, -1, 1), [a, 0, 0]);
      me.quad(py(-1, a, -1), py(1, a, -1), py(1, a, 1), py(-1, a, 1), [0, a, 0]);
      me.quad(pz(-1, -1, a), pz(1, -1, a), pz(1, 1, a), pz(-1, 1, a), [0, 0, a]);
    }
    if (r < 0.0005) return this;
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
      a = s[i]; b = s[j];
      me.squad(px(a, b, -1), [a, 0, 0], px(a, b, 1), [a, 0, 0], py(a, b, 1), [0, b, 0], py(a, b, -1), [0, b, 0]);
      me.squad(py(-1, a, b), [0, a, 0], py(1, a, b), [0, a, 0], pz(1, a, b), [0, 0, b], pz(-1, a, b), [0, 0, b]);
      me.squad(px(a, -1, b), [a, 0, 0], px(a, 1, b), [a, 0, 0], pz(a, 1, b), [0, 0, b], pz(a, -1, b), [0, 0, b]);
      for (k = 0; k < 2; k++) { c = s[k]; me.tri(px(a, b, c), [a, 0, 0], py(a, b, c), [0, b, 0], pz(a, b, c), [0, 0, c]); }
    }
    return this;
  };
  /* lathe: base centre on x y z, running h along `ax` ('y' '-y' 'x' '-x' 'z' '-z').
     o: seg, r2 (far radius), bev, top (false = open far end), bot (close the near end too) */
  mp.cyl = function (x, y, z, r, h, o) {
    o = o || NONE;
    var me = this, n = o.seg || 16, r2 = o.r2 == null ? r : o.r2, b = o.top === false ? 0 : (o.bev == null ? min(0.012, h * 0.3, r2 * 0.35) : o.bev);
    var bb = o.bot ? min(b || 0.008, r * 0.35, h * 0.3) : 0, sl = (r - r2) / h, l = Math.sqrt(1 + sl * sl), q = r2 - b, p = r - bb;
    return this.at([x, y, z], AX[o.ax || 'y'], function () {
      for (var i = 0; i < n; i++) {
        var a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
        var n0 = [c0 / l, sl / l, s0 / l], n1 = [c1 / l, sl / l, s1 / l];
        me.squad([r * c0, bb, r * s0], n0, [r2 * c0, h - b, r2 * s0], n0, [r2 * c1, h - b, r2 * s1], n1, [r * c1, bb, r * s1], n1);
        if (o.top !== false) {
          if (b > 0) me.squad([r2 * c0, h - b, r2 * s0], n0, [q * c0, h, q * s0], UP, [q * c1, h, q * s1], UP, [r2 * c1, h - b, r2 * s1], n1);
          me.tri([0, h, 0], UP, [q * c0, h, q * s0], UP, [q * c1, h, q * s1], UP);
        }
        if (o.bot) {
          if (bb > 0) me.squad([r * c0, bb, r * s0], n0, [p * c0, 0, p * s0], DOWN, [p * c1, 0, p * s1], DOWN, [r * c1, bb, r * s1], n1);
          me.tri([0, 0, 0], DOWN, [p * c0, 0, p * s0], DOWN, [p * c1, 0, p * s1], DOWN);
        }
      }
    });
  };
  /* ring / washer: as cyl, with a bore. The near end stays open. */
  mp.tube = function (x, y, z, ro, ri, h, o) {
    o = o || NONE;
    var me = this, n = o.seg || 16, b = o.bev == null ? min(0.008, h * 0.35, (ro - ri) * 0.3) : o.bev, q = ro - b;
    return this.at([x, y, z], AX[o.ax || 'y'], function () {
      for (var i = 0; i < n; i++) {
        var a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = cos(a0), s0 = sin(a0), c1 = cos(a1), s1 = sin(a1);
        var n0 = [c0, 0, s0], n1 = [c1, 0, s1];
        me.squad([ro * c0, 0, ro * s0], n0, [ro * c0, h - b, ro * s0], n0, [ro * c1, h - b, ro * s1], n1, [ro * c1, 0, ro * s1], n1);
        if (b > 0) me.squad([ro * c0, h - b, ro * s0], n0, [q * c0, h, q * s0], UP, [q * c1, h, q * s1], UP, [ro * c1, h - b, ro * s1], n1);
        me.quad([q * c0, h, q * s0], [q * c1, h, q * s1], [ri * c1, h, ri * s1], [ri * c0, h, ri * s0], UP);
        if (o.inner !== false) me.squad([ri * c0, 0, ri * s0], [-c0, 0, -s0], [ri * c0, h, ri * s0], [-c0, 0, -s0], [ri * c1, h, ri * s1], [-c1, 0, -s1], [ri * c1, 0, ri * s1], [-c1, 0, -s1]);
      }
    });
  };
  /* cast housing standing on y: plan w by d with corner radius cr, rolled top edge.
     x z = centre, y = underside. o: seg (per corner), bev, top (false = open), bot */
  mp.slab = function (x, y, z, w, h, d, cr, o) {
    o = o || NONE;
    var me = this, n = o.seg || 3, P = [], i, j, a, yt = y + h;
    cr = min(cr == null ? 0.05 : cr, w * 0.499, d * 0.499);
    var b = o.top === false ? 0 : min(o.bev == null ? 0.02 : o.bev, cr * 0.9, h * 0.45);
    for (j = 0; j < 4; j++) {
      var ox = x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - cr), oz = z + (j < 2 ? 1 : -1) * (d / 2 - cr);
      for (i = 0; i <= n; i++) { a = (j + i / n) * HALF; P.push([ox, oz, cos(a), sin(a)]); }
    }
    function pt(p, yy, ins) { return [p[0] + p[2] * (cr - ins), yy, p[1] + p[3] * (cr - ins)]; }
    for (i = 0; i < P.length; i++) {
      var p = P[i], q = P[(i + 1) % P.length], np = [p[2], 0, p[3]], nq = [q[2], 0, q[3]];
      me.squad(pt(p, y, 0), np, pt(p, yt - b, 0), np, pt(q, yt - b, 0), nq, pt(q, y, 0), nq);
      if (o.top !== false) {
        if (b > 0) me.squad(pt(p, yt - b, 0), np, pt(p, yt, b), UP, pt(q, yt, b), UP, pt(q, yt - b, 0), nq);
        me.tri([x, yt, z], UP, pt(p, yt, b), UP, pt(q, yt, b), UP);
      }
      if (o.bot) me.tri([x, y, z], DOWN, pt(p, y, 0), DOWN, pt(q, y, 0), DOWN);
    }
    return this;
  };
  /* robot link casting in the local xy plane: a round end of radius r0 on the
     origin, a round end r1 on (L, 0), tangent flanks, extruded z0..z1 with rolled
     faces. o: n0, n1 (segments on each end), bev, front / back (false = open face) */
  mp.link = function (L, r0, r1, z0, z1, o) {
    o = o || NONE;
    var me = this, b = o.bev == null ? 0.018 : o.bev, n0 = o.n0 || 10, n1 = o.n1 || 8, al = Math.acos(clamp((r0 - r1) / L, -1, 1)), P = [], i, a;
    var F = [0, 0, 1], B = [0, 0, -1], cx = L * 0.5, bf = o.front === false ? 0 : b, bk = o.back === false ? 0 : b;
    var b1 = b * r1 / r0;
    for (i = 0; i <= n0; i++) { a = al + (TAU - 2 * al) * i / n0; P.push([0, r0, cos(a), sin(a), b]); }
    for (i = 0; i <= n1; i++) { a = -al + 2 * al * i / n1; P.push([L, r1, cos(a), sin(a), b1]); }
    function pt(p, zz, ins) { return [p[0] + p[2] * (p[1] - ins), p[3] * (p[1] - ins), zz]; }
    for (i = 0; i < P.length; i++) {
      var p = P[i], q = P[(i + 1) % P.length], np = [p[2], p[3], 0], nq = [q[2], q[3], 0], bp = p[4], bq = q[4];
      me.squad(pt(p, z0 + (bk ? bp : 0), 0), np, pt(p, z1 - (bf ? bp : 0), 0), np, pt(q, z1 - (bf ? bq : 0), 0), nq, pt(q, z0 + (bk ? bq : 0), 0), nq);
      if (o.front !== false) {
        me.squad(pt(p, z1 - bp, 0), np, pt(p, z1, bp), F, pt(q, z1, bq), F, pt(q, z1 - bq, 0), nq);
        me.tri([cx, 0, z1], F, pt(p, z1, bp), F, pt(q, z1, bq), F);
      }
      if (o.back !== false) {
        me.squad(pt(p, z0 + bp, 0), np, pt(p, z0, bp), B, pt(q, z0, bq), B, pt(q, z0 + bq, 0), nq);
        me.tri([cx, 0, z0], B, pt(p, z0, bp), B, pt(q, z0, bq), B);
      }
    }
    return this;
  };
  /* round hose along sampled points (a cable loop) */
  mp.hose = function (pts, r, sides) {
    var me = this, n = pts.length, k = sides || 5, prev = null, i, j;
    for (i = 0; i < n; i++) {
      var a = pts[max(0, i - 1)], c = pts[min(n - 1, i + 1)], p = pts[i];
      var tx = c[0] - a[0], ty = c[1] - a[1], tz = c[2] - a[2], tl = hyp(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      /* u = z × t (the curve lies in a plane of constant z), w = t × u */
      var ux = -ty, uy = tx, uz = 0, ul = hyp(ux, uy) || 1; ux /= ul; uy /= ul;
      var wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, ring = [];
      for (j = 0; j < k; j++) {
        var an = j / k * TAU, ca = cos(an), sa = sin(an), nx = ux * ca + wx * sa, ny = uy * ca + wy * sa, nz = uz * ca + wz * sa;
        ring.push([[p[0] + nx * r, p[1] + ny * r, p[2] + nz * r], [nx, ny, nz]]);
      }
      if (prev) for (j = 0; j < k; j++) {
        var j1 = (j + 1) % k;
        me.squad(prev[j][0], prev[j][1], ring[j][0], ring[j][1], ring[j1][0], ring[j1][1], prev[j1][0], prev[j1][1]);
      }
      prev = ring;
    }
    return this;
  };
  function bezier(p0, p1, p2, p3, n) {
    var o = [], i, t, s;
    for (i = 0; i <= n; i++) {
      t = i / n; s = 1 - t;
      o.push([s * s * s * p0[0] + 3 * s * s * t * p1[0] + 3 * s * t * t * p2[0] + t * t * t * p3[0],
        s * s * s * p0[1] + 3 * s * s * t * p1[1] + 3 * s * t * t * p2[1] + t * t * t * p3[1],
        s * s * s * p0[2] + 3 * s * s * t * p1[2] + 3 * s * t * t * p2[2] + t * t * t * p3[2]]);
    }
    return o;
  }
  /* 5 × 7 engraving, flat quads on the local xy plane facing +z, centred on x y z. hgt = cap height */
  var FONT = {};
  ('A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E ' +
    'J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 ' +
    'S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W11111115151B11 X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E ' +
    '1040C040404040E 20E11010204081F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C ' +
    '-0000001F000000 _0000000000001F /01010204081010 .00000000000C0C +0004041F040400 :000C0C000C0C00').split(' ').forEach(function (g) {
    var rows = [], i;
    for (i = 0; i < 7; i++) rows.push(parseInt(g.substr(1 + i * 2, 2), 16));
    FONT[g.charAt(0)] = rows;
  });
  mp.text = function (str, x, y, z, hgt) {
    var me = this, s = hgt / 7, n = str.length, x0 = -(n * 6 - 1) * s / 2, F = [0, 0, 1];
    for (var ci = 0; ci < n; ci++) {
      var g = FONT[str.charAt(ci)];
      if (!g) continue;
      for (var row = 0; row < 7; row++) {
        var bits = g[row], col = 0;
        while (col < 5) {
          if (!(bits & (16 >> col))) { col++; continue; }
          var c0 = col;
          while (col < 5 && (bits & (16 >> col))) col++;
          var xl = x + x0 + (ci * 6 + c0) * s, xr = x + x0 + (ci * 6 + col) * s, yt = y + (3.5 - row) * s, yb = yt - s;
          me.quad([xl, yb, z], [xr, yb, z], [xr, yt, z], [xl, yt, z], F);
        }
      }
    }
    return this;
  };
  /* one drafted edge that draws nothing (no face meets it, so it gets no highlight).
     The engine's bevel pass leaves its vertex arrays valid only when some visible
     node carries an edge buffer; each mover brings its own, so a scene made of this
     kit alone still draws. */
  mp.pin = function () { this.e.push(0, 0.01, 0, 0, 0.012, 0); return this; };
  mp.done = function () {
    var t = this.t, r = 0, i, d;
    for (i = 0; i < t.length; i += 6) { d = t[i] * t[i] + t[i + 1] * t[i + 1] + t[i + 2] * t[i + 2]; if (d > r) r = d; }
    return { tri: new Float32Array(t), edge: new Float32Array(this.e), r: Math.sqrt(r) };
  };

  /* geometry shared by every instance on the page: built once, uploaded once */
  var CACHE = {};
  function shape(key, fn) { var g = CACHE[key]; if (!g) { var m = new Mesh(); fn(m); g = CACHE[key] = m.done(); } return g; }
  function fresh(fn) { var m = new Mesh(); fn(m); return m.done(); }
  function put(view, g, parent, color, o) {
    var q = { parent: parent, color: color, edge: g.edge.length ? 'edge' : false }, k;
    if (o) for (k in o) q[k] = o[k];
    return view.add(g, q);
  }
  function lit(n, v) { n.glow = n.glowTo = v < 0 ? 0 : v > 1 ? 1 : v; }

  /* finishes. Painted castings follow the page (paper, with an enamel sheen);
     rubber and lamps are their own colour in both themes. */
  var ENAMEL = { rough: 0.34, metal: 0 }, RUBBER = { rough: 0.55, metal: 0 }, GLASS = { rough: 0.18, metal: 0 };
  var CARBON = [0.085, 0.1, 0.13], CYAN = [0.2, 0.86, 1.0], GOLD = [1.15, 0.74, 0.2], GREEN = [0.22, 1.0, 0.5], RED = [1.2, 0.22, 0.18], AMBER = [1.2, 0.66, 0.1];

  /* ==========================================================================
     Parallel gripper · the tool of the arm and of the gantry.
     Origin: the mounting face, tool axis −y. Jaws slide along the local z.
     ========================================================================== */
  var TIP = 0.4;                        // mounting face down to the finger tips
  function gripper(view, parent, grip, led) {
    var open = grip + 0.11, len = open + 0.15, key = 'grip' + len.toFixed(2);
    var rail = put(view, shape(key, function (m) {
      m.cyl(0, 0, 0, 0.078, 0.032, { ax: '-y', seg: 14, top: false });                 // flange
      m.box(0, -0.072, 0, 0.132, 0.086, len, 0.02);                                    // body
      m.box(0, -0.034, 0, 0.16, 0.014, 0.2, 0.005);                                    // adapter plate
      m.box(0.068, -0.072, 0, 0.006, 0.03, len - 0.07, 0);                             // guide slots
      m.box(-0.068, -0.072, 0, 0.006, 0.03, len - 0.07, 0);
    }), parent, 'steelDark');
    var fg = shape('finger', function (m) {
      m.box(0, -0.146, 0.036, 0.15, 0.062, 0.058, 0.012);                              // carriage under the body
      m.box(0, -0.287, 0.02, 0.104, 0.226, 0.028, 0.008);                              // blade
      m.box(0, -0.372, 0.01, 0.112, 0.056, 0.02, 0.006);                               // pad at the tip, gripping face on z = 0
    });
    var a = put(view, fg, parent, 'steel', { pos: [0, 0, open / 2] });
    var b = put(view, fg, parent, 'steel', { pos: [0, 0, -open / 2], rot: [0, PI, 0] });
    var lamp = null;
    if (led !== false) {
      lamp = put(view, shape(key + 'led', function (m) {
        m.cyl(0, -0.008, 0, 0.082, 0.016, { ax: '-y', seg: 14, top: false });          // status ring at the flange
        m.box(0, -0.072, len / 2 + 0.002, 0.07, 0.022, 0.004, 0);
        m.box(0, -0.072, -len / 2 - 0.002, 0.07, 0.022, 0.004, 0);
      }), parent, CYAN, { cast: false });
      lit(lamp, 0.6);
    }
    return { rail: rail, a: a, b: b, lamp: lamp, open: open, shut: grip,
      set: function (gap) { a.pos[2] = gap / 2; b.pos[2] = -gap / 2; } };
  }

  /* ==========================================================================
     ARM · six-axis look, four solved axes (yaw, shoulder, elbow, wrist) plus a
     flange roll that keeps the jaws square to the world while the base turns.
     ========================================================================== */
  var AH = 0.76, A1 = 0.08, L1 = 1.0, L2 = 1.06, TW = 0.15, TF = TW + TIP, DMAX = L1 + L2 - 0.035, DKNEE = 0.1, DMIN = 0.38;
  var UZ0 = 0.02, UZ1 = 0.26, FZ0 = -0.25, FZ1 = -0.04, CZ0 = -0.19, CZ1 = -0.05;   // where each casting sits across the arm
  var UR0 = 0.16, UR1 = 0.125, FR0 = 0.125, FR1 = 0.085;                            // casting radii: shoulder, elbow, elbow, wrist
  function armShapes(d) {
    function N(n) { return max(6, Math.round(n * d / 2) * 2); }
    var k = 'arm' + d + ':', um = (UZ0 + UZ1) / 2, fm = (FZ0 + FZ1) / 2;
    return {
      /* bolted flange and pedestal; `lift` makes the pedestal a riser for a high deck */
      base: function (lift) {
        return shape(k + 'base' + lift.toFixed(3), function (m) {
          m.cyl(0, 0, 0, 0.31, 0.05, { seg: N(28), bev: 0.014 });
          for (var i = 0; i < 8; i++) { var a = (i + 0.5) / 8 * TAU; m.cyl(0.263 * cos(a), 0.048, 0.263 * sin(a), 0.027, 0.026, { seg: 6, bev: 0 }); }
          m.cyl(0, 0.05, 0, 0.242, 0.152 + lift, { seg: N(24), r2: 0.224, top: false });
          m.pin();
        });
      },
      turretW: shape(k + 'turretW', function (m) {
        m.cyl(0, 0.25, 0, 0.216, 0.2, { seg: N(24), r2: 0.19, bev: 0.03 });
        m.at([0.02, 0.5, 0], [0, 0, atan2(AH - 0.5, A1 - 0.02)], function () { m.link(hyp(A1 - 0.02, AH - 0.5), 0.16, 0.165, CZ0, CZ1, { n0: N(8), n1: N(12), bev: 0.036 }); });
      }),
      turretA: shape(k + 'turretA', function (m) {
        m.cyl(0, 0.2, 0, 0.234, 0.052, { seg: N(24), top: false });
        m.tube(A1, AH, CZ0, 0.132, 0.07, 0.022, { ax: '-z', seg: N(20), inner: false });
        m.tube(A1, AH, UZ1, 0.118, 0.062, 0.018, { ax: 'z', seg: N(18), inner: false });
      }),
      upperW: shape(k + 'upperW', function (m) { m.link(L1, UR0, UR1, UZ0, UZ1, { n0: N(12), n1: N(10), bev: 0.045 }); }),
      upperD: shape(k + 'upperD', function (m) {
        var i;
        m.cyl(0, 0, CZ1, 0.112, UZ0 - CZ1, { ax: 'z', seg: N(16), top: false });               // shoulder spacer
        m.cyl(0, 0, CZ0, 0.074, 0.032, { ax: '-z', seg: N(14) });                              // hub centres, stepped
        m.cyl(0, 0, CZ0 - 0.032, 0.042, 0.014, { ax: '-z', seg: N(10), bev: 0.005 });
        m.cyl(0, 0, UZ1, 0.066, 0.028, { ax: 'z', seg: N(14) });
        m.cyl(0, 0, UZ1 + 0.028, 0.036, 0.013, { ax: 'z', seg: N(10), bev: 0.005 });
        m.cyl(L1, 0, UZ1, 0.05, 0.028, { ax: 'z', seg: N(12) });
        m.cyl(L1, 0, UZ1 + 0.028, 0.028, 0.012, { ax: 'z', seg: N(10), bev: 0.005 });
        m.cyl(L1, 0, FZ1, 0.094, UZ0 - FZ1, { ax: 'z', seg: N(16), top: false });              // elbow spacer
        m.box(0.5, 0, UZ1 + 0.0015, 0.42, 0.056, 0.005, 0);                                    // inlay along the casting
        /* dress pack: two hoses along the back of the link, clamped at both ends and in the middle */
        for (i = -1; i <= 1; i += 2) m.hose(bezier([0.1, 0.175, um + i * 0.032], [0.35, 0.235, um + i * 0.032], [0.65, 0.215, um + i * 0.032], [0.9, 0.135, um + i * 0.032], N(10)), 0.019, 4);
        m.box(0.1, 0.168, um, 0.08, 0.062, 0.13, 0.012);
        m.box(0.9, 0.136, um, 0.08, 0.062, 0.13, 0.012);
        m.box(0.5, 0.178, um, 0.04, 0.09, 0.118, 0);
      }),
      foreW: shape(k + 'foreW', function (m) { m.link(L2, FR0, FR1, FZ0, FZ1, { n0: N(12), n1: N(8), bev: 0.04 }); }),
      foreA: shape(k + 'foreA', function (m) {
        var rb = FR0 - (FR0 - FR1) * 0.67 / L2;
        m.tube(0, 0, FZ0, 0.09, 0.05, 0.02, { ax: '-z', seg: N(18), inner: false });
        m.tube(0, 0, UZ1, 0.094, 0.048, 0.018, { ax: 'z', seg: N(18), inner: false });
        m.box(0.67, 0, fm, 0.074, rb * 2 + 0.012, FZ1 - FZ0 + 0.012, 0.04 * rb / FR0 + 0.004);   // roll joint band
        m.tube(L2, 0, FZ0, 0.062, 0.032, 0.016, { ax: '-z', seg: N(14), inner: false });
        m.tube(L2, 0, 0.07, 0.07, 0.034, 0.014, { ax: 'z', seg: N(14), inner: false });
      }),
      foreD: shape(k + 'foreD', function (m) {
        m.cyl(0, 0, FZ0, 0.052, 0.03, { ax: '-z', seg: N(12) });
        m.cyl(0, 0, FZ0 - 0.03, 0.03, 0.012, { ax: '-z', seg: N(10), bev: 0.005 });
        m.cyl(L2, 0, FZ0, 0.034, 0.026, { ax: '-z', seg: N(10) });
        m.cyl(L2, 0, 0.07, 0.036, 0.024, { ax: 'z', seg: N(10) });
        m.box(0.36, 0, FZ0 - 0.0015, 0.3, 0.04, 0.005, 0);                                     // inlay on the outer face
        for (var i = -1; i <= 1; i += 2) m.hose(bezier([0.09, 0.14, fm + i * 0.029], [0.24, 0.2, fm + i * 0.029], [0.42, 0.185, fm + i * 0.029], [0.55, 0.118, fm + i * 0.029], N(8)), 0.017, 4);
        m.box(0.09, 0.134, fm, 0.072, 0.056, 0.116, 0.011);
        m.box(0.55, 0.114, fm, 0.072, 0.056, 0.116, 0.011);
        m.box(0.32, 0.148, fm, 0.036, 0.076, 0.104, 0);
      }),
      wristW: shape(k + 'wristW', function (m) {
        m.cyl(0, 0, -0.06, 0.08, 0.13, { ax: 'z', seg: N(14), bev: 0.016, bot: true });
        m.cyl(0, -0.03, 0, 0.064, TW - 0.03, { ax: '-y', seg: N(12), r2: 0.072, top: false });
      })
    };
  }

  var ARM = {
    mover: true, span: [1.2, 3.4],
    build: function (ctx, seg, opt) {
      opt = opt || NONE;
      var v = ctx.view, G = armShapes(ctx.phone ? 0.75 : 1), F = seg.from, T = seg.to, fy = opt.floor || 0;
      var dx = T[0] - F[0], dz = T[2] - F[2], len = hyp(dx, dz) || 0.001, side = opt.side === -1 ? -1 : 1;
      var mx = (F[0] + T[0]) / 2, mz = (F[2] + T[2]) / 2, half = len / 2;
      /* the base stands beside the gap, where both ends are a comfortable reach away */
      var off = clamp(Math.sqrt(max(0, 2.25 - half * half)), 0.72, 1.15);
      var bx = opt.base ? opt.base[0] : mx + dz / len * side * off, bz = opt.base ? opt.base[1] : mz - dx / len * side * off;
      var dmid = hyp(mx - bx, mz - bz) || 0.001, psi0 = atan2(-(mz - bz), mx - bx);
      function polar(p) { var ex = p[0] - bx, ez = p[2] - bz; return [wrap(atan2(-ez, ex) - psi0), hyp(ex, ez)]; }
      var pF = polar(F), pT = polar(T), acc = opt.accent || 'navy', grip = clamp(opt.grip || 0.36, 0.1, 0.6), turn = opt.turn || 0;
      var hold = max(0.012, (opt.tall || 0) - 0.2), clear = opt.clear == null ? 1 : opt.clear;
      var zF = F[1] + hold, zT = T[1] + hold, zA = max(F[1], T[1]) + clear + hold, zH = (F[1] + T[1]) / 2 + 0.7 + hold;
      var rhoH = clamp(dmid * 0.8, 0.62, 0.95), tuck = clamp(((pF[1] + pT[1]) / 2 - dmid) * 0.5, 0, max(0, (pF[1] + pT[1]) / 2 - 0.62));
      /* a deck above 0.62 gets a riser under the robot, so its poses stay the same */
      var lift = clamp(max(F[1], T[1]) - fy - 0.62, 0, 0.6), SH = AH + lift;

      var base = v.group({ parent: ctx.root, pos: [bx, fy, bz], rot: [0, psi0, 0] });
      put(v, G.base(lift), base, 'steelDark');
      var turret = v.group({ parent: base, pos: [0, lift, 0] });
      put(v, G.turretW, turret, 'paper', ENAMEL); put(v, G.turretA, turret, acc);
      var upper = v.group({ parent: turret, pos: [A1, AH, 0] });
      put(v, G.upperW, upper, 'paper', ENAMEL); put(v, G.upperD, upper, CARBON, RUBBER);
      var fore = v.group({ parent: upper, pos: [L1, 0, 0] });
      put(v, G.foreW, fore, 'paper', ENAMEL); put(v, G.foreA, fore, acc); put(v, G.foreD, fore, CARBON, RUBBER);
      var wrist = v.group({ parent: fore, pos: [L2, 0, 0] });
      put(v, G.wristW, wrist, 'paper', ENAMEL);
      var tool = v.group({ parent: wrist, pos: [0, -TW, 0] }), jaw = gripper(v, tool, grip);

      /* the cycle, in seconds: fetch, grip, carry over an arch, release, home */
      var k = 1 / clamp(opt.speed || 1, 0.4, 3);
      var A = clamp(0.36 + abs(pF[0]) * 0.32 + abs(pF[1] - rhoH) * 0.42, 0.55, 0.95) * k;
      var tV0 = A * 0.4, tG0 = max(A, tV0 + 0.52 * k), tG1 = tG0 + 0.2 * k, tAt = tG1 - 0.03 * k;
      var C = clamp(0.7 + len * 0.36 + abs(pT[0] - pF[0]) * 0.2, 1.1, 2.6) * k;
      var tM = tG1 + C / 2, tP = tG1 + C, tC0 = tG1 + C * 0.17, tC1 = tG1 + C * 0.83, lead = C * 0.045;
      var tO0 = tP + 0.03 * k, tO1 = tO0 + 0.2 * k, tRel = tO0 + 0.15 * k, tR0 = tO0 + 0.1 * k, tR1 = tR0 + 0.5 * k;
      var Hd = clamp(0.34 + abs(pT[0]) * 0.3 + abs(pT[1] - rhoH) * 0.4, 0.5, 0.9) * k, tH0 = tR0 + 0.16 * k, tH1 = tH0 + Hd;
      var dur = max(tH1, tR1) + 0.05 * k;

      var tcp = [0, 0, 0], outs = [], oi = 0, i;
      for (i = 0; i < 8; i++) outs.push([0, 0, 0]);
      /* yaw + a planar two-link solve from the tool point; a target out of reach is pulled in along its own ray */
      function pose(yaw, rho, z, gap) {
        var rw = rho - A1, hw = z + TF - fy - SH, d = hyp(rw, hw), s = 1;
        if (d > DMAX - DKNEE) s = (DMAX - DKNEE * Math.exp((DMAX - DKNEE - d) / DKNEE)) / d;      // never quite straight
        else if (d < DMIN) { if (d < 1e-4) { rw = DMIN; d = DMIN; } else s = DMIN / d; }
        rw *= s; hw *= s; d *= s;
        var q2 = -Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
        var q1 = atan2(hw, rw) - atan2(L2 * sin(q2), L1 + L2 * cos(q2)), psi = psi0 + yaw, ar = rw + A1;
        turret.rot[1] = yaw; upper.rot[2] = q1; fore.rot[2] = q2; wrist.rot[2] = -(q1 + q2); tool.rot[1] = turn - psi;
        jaw.set(gap);
        tcp[0] = bx + ar * cos(psi); tcp[1] = fy + SH + hw - TF; tcp[2] = bz - ar * sin(psi);
      }
      /* how far each end is from what the arm can reach: zero unless a base was placed too far away */
      pose(pF[0], pF[1], zF, jaw.open);
      var eF = [F[0] - tcp[0], zF - tcp[1], F[2] - tcp[2]];
      pose(pT[0], pT[1], zT, jaw.open);
      var eT = [T[0] - tcp[0], zT - tcp[1], T[2] - tcp[2]];

      function move(u) {
        var t = clamp(u, 0, 1) * dur, yaw, rho, z, gap, s, r, o = outs[oi = (oi + 1) & 7];
        if (t < tG0) {            // out to the pick point: the reach leads, the yaw follows
          s = ramp(t, A * 0.08, A); r = ramp(t, 0, A * 0.92);
          yaw = pF[0] * s; rho = rhoH + (pF[1] - rhoH) * r; z = zH + (zF - zH) * ramp(t, tV0, tG0);
        } else if (t < tP) {      // up, over and down: one arch
          s = ramp(t, tC0, tC1); r = ramp(t, tC0 - lead, tC1 - lead);
          yaw = pF[0] + (pT[0] - pF[0]) * s;
          rho = pF[1] + (pT[1] - pF[1]) * r - tuck * sin(PI * r) * sin(PI * r);
          z = t < tM ? zF + (zA - zF) * ramp(t, tG1, tM) : zA + (zT - zA) * ramp(t, tM, tP);
        } else {                  // let go, lift, fold home
          s = ramp(t, tH0 + Hd * 0.08, tH1); r = ramp(t, tH0, tH1 - Hd * 0.08);
          yaw = pT[0] * (1 - s); rho = pT[1] + (rhoH - pT[1]) * r; z = zT + (zH - zT) * ramp(t, tR0, tR1);
        }
        gap = t < tP ? jaw.open + (jaw.shut - jaw.open) * ramp(t, tG0, tG1) : jaw.shut + (jaw.open - jaw.shut) * ramp(t, tO0, tO1);
        pose(yaw, rho, z, gap);
        jaw.lamp.color = t >= tG0 && t < tO1 ? GOLD : CYAN;
        if (t < tAt) { o[0] = F[0]; o[1] = F[1]; o[2] = F[2]; }
        else if (t >= tP) { o[0] = T[0]; o[1] = T[1]; o[2] = T[2]; }
        else {
          s = ramp(t, tC0, tC1);
          o[0] = tcp[0] + eF[0] + (eT[0] - eF[0]) * s; o[1] = tcp[1] - hold + eF[1] + (eT[1] - eF[1]) * s; o[2] = tcp[2] + eF[2] + (eT[2] - eF[2]) * s;
        }
        return o;
      }
      move(0);
      var ph = (seg.index || 0) * 1.7;
      return { dur: dur, release: tRel / dur, pick: tAt / dur, move: move, base: [bx, bz],
        idle: function (t) { lit(jaw.lamp, 0.62 + 0.3 * sin(t * 2.4 + ph)); } };
    }
  };

  /* ==========================================================================
     AMR · low mobile robot with a lifting roller plate
     ========================================================================== */
  var WR = 0.078, PLT = 0.047, PL0 = 0.236;   // wheel radius, plate underside to roller top, plate underside at rest
  function amrShapes(d) {
    function N(n) { return max(6, Math.round(n * d / 2) * 2); }
    var k = 'amr' + d + ':', cs = d < 1 ? 3 : 4;
    return {
      shell: shape(k + 'shell', function (m) {
        m.slab(0, 0.052, 0, 0.84, 0.172, 0.54, 0.13, { seg: cs, bev: 0.036 });
        m.cyl(0.33, 0.2, 0, 0.066, 0.036, { seg: N(12), r2: 0.058, bev: 0.01 });                // lidar plinth
        m.pin();
      }),
      dark: shape(k + 'dark', function (m) {
        m.slab(0, 0.02, 0, 0.87, 0.05, 0.55, 0.14, { seg: cs, bev: 0.012, bot: true });         // bumper
        m.slab(-0.03, 0.221, 0, 0.6, 0.012, 0.47, 0.06, { seg: 2, bev: 0.004 });                // deck well
        m.cyl(0.33, 0.236, 0, 0.042, 0.03, { seg: N(12), bev: 0.008 });                         // lidar
        m.box(0.4185, 0.142, 0, 0.008, 0.046, 0.3, 0.003);                                      // scanner slot
        m.box(-0.4185, 0.15, 0, 0.008, 0.06, 0.24, 0.003);
        m.cyl(0, 0.098, 0.262, 0.096, 0.012, { ax: 'z', seg: N(16), bev: 0.003 });              // wheel wells
        m.cyl(0, 0.098, -0.262, 0.096, 0.012, { ax: '-z', seg: N(16), bev: 0.003 });
      }),
      band: shape(k + 'band', function (m) {
        m.slab(0, 0.074, 0, 0.848, 0.014, 0.548, 0.134, { seg: cs, top: false });
        m.box(0.4235, 0.142, 0, 0.004, 0.012, 0.2, 0);
      }),
      trim: shape(k + 'trim', function (m) {
        m.box(-0.4235, 0.15, 0, 0.004, 0.022, 0.16, 0);
        m.box(0.02, 0.168, 0.2705, 0.3, 0.02, 0.004, 0); m.box(0.02, 0.168, -0.2705, 0.3, 0.02, 0.004, 0);
        m.box(-0.33, 0.168, 0.2705, 0.07, 0.02, 0.004, 0); m.box(-0.33, 0.168, -0.2705, 0.07, 0.02, 0.004, 0);
      }),
      /* roller frame: the dark deck shows between the rollers. Origin = its underside */
      plate: shape(k + 'plate', function (m) {
        for (var i = 0; i < 6; i++) m.cyl(-0.215 + i * 0.086, 0.03, -0.21, 0.017, 0.42, { ax: 'z', seg: 8, top: false });
        m.box(0, 0.024, 0.218, 0.56, 0.046, 0.018, 0.005); m.box(0, 0.024, -0.218, 0.56, 0.046, 0.018, 0.005);
        m.box(0.272, 0.018, 0, 0.016, 0.034, 0.42, 0); m.box(-0.272, 0.018, 0, 0.016, 0.034, 0.42, 0);
        m.box(0, 0.006, 0, 0.24, 0.012, 0.42, 0);
      }),
      column: shape(k + 'column', function (m) {
        m.cyl(0, 0, 0, 0.085, 1, { seg: N(14), top: false });
        m.box(0, 0.5, 0, 0.36, 1, 0.05, 0); m.box(0, 0.5, 0, 0.05, 1, 0.3, 0);
      }),
      tyres: shape(k + 'tyres', function (m) {
        m.cyl(0, 0, 0.24, WR, 0.05, { ax: 'z', seg: N(18), bev: 0.012, bot: true });
        m.cyl(0, 0, -0.24, WR, 0.05, { ax: '-z', seg: N(18), bev: 0.012, bot: true });
      }),
      hubs: shape(k + 'hubs', function (m) {
        [1, -1].forEach(function (s) {
          var ax = s > 0 ? 'z' : '-z';
          m.cyl(0, 0, s * 0.29, 0.03, 0.007, { ax: ax, seg: 10, bev: 0.002 });
          for (var i = 0; i < 3; i++) m.at([0, 0, s * 0.2925], [0, 0, i * TAU / 3], function () { m.box(0.033, 0, 0, 0.05, 0.02, 0.005, 0); });
        });
      })
    };
  }
  /* floor path through points [x, z] with rounded corners, resampled at even steps: x, z, heading */
  function route(pts, R) {
    var X = [], Z = [], Hd = [], D = [], n = pts.length, i, j, len = 0, head = 0, first = true;
    function add(x, z, h) {
      if (X.length) len += hyp(x - X[X.length - 1], z - Z[Z.length - 1]);
      X.push(x); Z.push(z); Hd.push(h); D.push(len);
    }
    var cur = pts[0];
    for (i = 1; i < n; i++) {
      var p = pts[i], ax = p[0] - cur[0], az = p[1] - cur[1], al = hyp(ax, az);
      if (al < 1e-4) continue;
      ax /= al; az /= al;
      var h = atan2(-az, ax);
      head = first ? h : head + wrap(h - head); first = false;
      add(cur[0], cur[1], head);
      var nx = i + 1 < n ? pts[i + 1] : null, cut = 0;
      if (nx) {
        var bx = nx[0] - p[0], bz = nx[1] - p[1], bl = hyp(bx, bz);
        if (bl > 1e-4) {
          bx /= bl; bz /= bl;
          var turn = wrap(atan2(-bz, bx) - h), th = abs(turn);
          if (th > 0.02 && th < PI - 0.05) {
            /* what is left of this leg, and half of the next one unless it is the last */
            cut = min(R * Math.tan(th / 2), al, i + 1 === n - 1 ? bl : bl * 0.5);
            var rad = cut / Math.tan(th / 2), sx = p[0] - ax * cut, sz = p[1] - az * cut;
            /* centre: to the side the path turns to */
            var ox = -az, oz = ax;
            if (ox * bx + oz * bz < 0) { ox = az; oz = -ax; }
            var cx = sx + ox * rad, cz = sz + oz * rad, steps = max(2, Math.ceil(th / 0.14));
            for (j = 0; j <= steps; j++) {
              /* the radius turns with the heading (heading grows when +x swings towards -z) */
              var c = cos(turn * j / steps), s = sin(turn * j / steps), vx = sx - cx, vz = sz - cz;
              add(cx + vx * c + vz * s, cz - vx * s + vz * c, head + turn * j / steps);
            }
            head += turn;
            cur = [p[0] + bx * cut, p[1] + bz * cut];
            continue;
          }
        }
      }
      add(p[0], p[1], head);
      cur = p;
    }
    if (!X.length) add(pts[0][0], pts[0][1], 0);
    var m = max(3, Math.ceil(len / 0.06) + 1), ds = len / (m - 1), RX = [], RZ = [], RH = [], k = 1, q, f, e;
    for (i = 0; i < m; i++) {
      q = i * ds;
      while (k < X.length - 1 && D[k] < q) k++;
      e = min(k, X.length - 1); j = max(0, e - 1);
      f = D[e] > D[j] ? clamp((q - D[j]) / (D[e] - D[j]), 0, 1) : 0;
      RX.push(X[j] + (X[e] - X[j]) * f); RZ.push(Z[j] + (Z[e] - Z[j]) * f); RH.push(Hd[j] + (Hd[e] - Hd[j]) * f);
    }
    return { x: RX, z: RZ, h: RH, n: m, len: len, ds: ds };
  }
  /* a drive along a route, from rest to rest: held to a cruise speed, to a turn rate in
     the corners and to an acceleration, so it slows for a corner and brakes into the dock */
  function timing(P, vmax, wmax, acc) {
    var n = P.n, ds = max(P.ds, 1e-4), v = [], t = [0], i, a, b, k;
    for (i = 0; i < n; i++) {
      a = max(0, i - 1); b = min(n - 1, i + 1);
      k = abs(P.h[b] - P.h[a]) / ((b - a) * ds);
      v.push(k * vmax > wmax ? wmax / k : vmax);
    }
    v[0] = v[n - 1] = 0;
    for (i = 1; i < n; i++) v[i] = min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * acc * ds));
    for (i = n - 2; i >= 0; i--) v[i] = min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * acc * ds));
    for (i = 1; i < n; i++) t.push(t[i - 1] + 2 * ds / (v[i] + v[i - 1]));
    return { v: v, t: t, T: t[n - 1] };
  }
  /* where the drive is at time tau: o = [x, z, heading, distance] */
  function driveAt(P, Q, tau, o) {
    var t = Q.t, lo = 0, hi = P.n - 1, mid;
    tau = clamp(tau, 0, Q.T);
    while (hi - lo > 1) { mid = (lo + hi) >> 1; if (t[mid] <= tau) lo = mid; else hi = mid; }
    var dt = t[hi] - t[lo], e = tau - t[lo], v0 = Q.v[lo], v1 = Q.v[hi];
    var f = dt > 0 ? clamp((v0 * e + 0.5 * (v1 - v0) / dt * e * e) / max(P.ds, 1e-4), 0, 1) : 0;
    o[0] = P.x[lo] + (P.x[hi] - P.x[lo]) * f; o[1] = P.z[lo] + (P.z[hi] - P.z[lo]) * f;
    o[2] = P.h[lo] + (P.h[hi] - P.h[lo]) * f; o[3] = (lo + f) * P.ds;
  }

  var SPOKE = TAU / 3;
  function unit2(ax, az, bx, bz) { var x = bx - ax, z = bz - az, l = hyp(x, z); return l < 1e-4 ? null : [x / l, z / l]; }
  var AMR = {
    mover: true, span: [3, 12],
    build: function (ctx, seg, opt) {
      opt = opt || NONE;
      var v = ctx.view, G = amrShapes(ctx.phone ? 0.75 : 1), F = seg.from, T = seg.to, fy = opt.floor || 0, i;
      var via = [], raw = opt.via || seg.via || [];
      for (i = 0; i < raw.length; i++) via.push(raw[i].length > 2 ? [raw[i][0], raw[i][2]] : [raw[i][0], raw[i][1]]);
      var len = hyp(T[0] - F[0], T[2] - F[2]) || 0.001, lane = via.length ? 0 : opt.lane || 0;
      /* it docks on its own path: a body length out from each anchor */
      var dF = unit2(F[0], F[2], via.length ? via[0][0] : T[0], via.length ? via[0][1] : T[2]) || [1, 0];
      var dT = unit2(T[0], T[2], via.length ? via[via.length - 1][0] : F[0], via.length ? via[via.length - 1][1] : F[2]) || [-1, 0];
      var inset = opt.inset == null ? 0.54 : opt.inset;
      if (!via.length) inset = min(inset, max(0.1, len / 2 - 0.02));
      var A0 = [F[0] + dF[0] * inset, F[2] + dF[1] * inset], B0 = [T[0] + dT[0] * inset, T[2] + dT[1] * inset], pts = [A0];
      for (i = 0; i < via.length; i++) pts.push(via[i]);
      if (abs(lane) > 0.05) { pts.push([A0[0] + dF[1] * lane, A0[1] - dF[0] * lane]); pts.push([B0[0] + dF[1] * lane, B0[1] - dF[0] * lane]); }
      pts.push(B0);
      var P = route(pts, opt.radius || 0.6), L = max(P.len, 0.001), sp = clamp(opt.speed || 1, 0.4, 3);
      var Q = timing(P, clamp(1.25 + 0.11 * L, 1.4, 2.4) * sp, 2.3 * sp, 1.8 * sp * sp);

      var body = v.group({ parent: ctx.root, pos: [A0[0], fy, A0[1]], rot: [0, P.h[0], 0] });
      put(v, G.shell, body, 'paper', ENAMEL); put(v, G.dark, body, CARBON, RUBBER);
      var band = put(v, G.band, body, CYAN, { cast: false });
      put(v, G.trim, body, opt.accent || 'navy', { cast: false });
      var plate = put(v, G.plate, body, 'steel', { pos: [0, PL0, 0] });
      var column = put(v, G.column, body, 'steelDark', { pos: [0, 0.19, 0], scale: [1, 0.05, 1] });
      var axle = v.group({ parent: body, pos: [0, WR, 0] });
      put(v, G.tyres, axle, CARBON, RUBBER); put(v, G.hubs, axle, 'steel', { cast: false });

      /* the cycle, in seconds: plate up, take, drive, plate up, hand over, turn, drive back, turn.
         A hop shorter than 1 is a shuttle: it backs home without turning round. */
      var k = 1 / sp, EA = 0.12, PV = 1.25 * k, shuttle = L < 1;
      var hiF = max(PL0, F[1] - fy - PLT), hiT = max(PL0, T[1] - fy - PLT);
      var upF = (0.26 + 0.5 * (hiF - PL0)) * k, upT = (0.26 + 0.5 * (hiT - PL0)) * k;       // the plate takes longer to a high deck
      var tL0 = 0.05 * k, tL1 = tL0 + upF, tS1 = tL1 + 0.5 * k, tD0 = tS1 + 0.14 * k;
      var W = Q.T / (1 - EA), Wb = shuttle ? W : W * 0.92, tD1 = tD0 + W, tU0 = tD1 + max(0.2 * k, 0.35 * upT + 0.04 * k), tU1 = tU0 + 0.5 * k;
      var tV0 = tU1 + 0.22 * k, tV1 = tV0 + (shuttle ? 0.12 * k : PV), tB1 = tV1 + Wb, tW1 = tB1 + (shuttle ? 0 : PV), dur = tW1 + 0.04 * k;
      var spin = max(1, Math.round(2 * L / WR / SPOKE)) * SPOKE;      // whole spokes over the round trip, so the cycle closes
      var at = [0, 0, 0, 0], outs = [], oi = 0, state = 0;
      for (i = 0; i < 8; i++) outs.push([0, 0, 0]);

      function move(u) {
        var t = clamp(u, 0, 1) * dur, tau, hd = 0, back = 0, lift, o = outs[oi = (oi + 1) & 7], e;
        if (t < tD0) tau = 0;
        else if (t < tD1) tau = Q.T * cruise((t - tD0) / W, EA);
        else if (t < tV1) { tau = Q.T; if (!shuttle) hd = PI * ramp(t, tV0, tV1); }
        else if (t < tB1) { tau = Q.T * (1 - cruise((t - tV1) / Wb, EA)); back = 1; if (!shuttle) hd = PI; }
        else { tau = 0; back = 1; if (!shuttle) hd = PI * (1 - ramp(t, tB1, tW1)); }
        driveAt(P, Q, tau, at);
        body.pos[0] = at[0]; body.pos[2] = at[1]; body.rot[1] = at[2] + hd;
        if (shuttle) axle.rot[2] = -at[3] / WR;
        else { e = (back ? L + L - at[3] : at[3]) / (L + L); axle.rot[2] = -(e - Math.floor(e)) * spin; }
        /* the plate: up to the deck to take the product, down to travel, up again to hand it over */
        lift = PL0 + (hiF - PL0) * (ramp(t, tL0, tL1) - ramp(t, tS1 + 0.04 * k, tS1 + 0.04 * k + upF))
          + (hiT - PL0) * (ramp(t, tD1 - 0.65 * upT, tD1 + 0.35 * upT) - ramp(t, tU1 + 0.08 * k, tU1 + 0.08 * k + upT));
        plate.pos[1] = lift; column.scale[1] = max(0.02, lift - 0.19);
        state = t >= tL1 && t < tU1 ? (t > tD0 && t < tD1 ? 2 : 1) : (t > tV1 && t < tB1 ? 3 : 0);
        band.color = state === 1 || state === 2 ? GOLD : CYAN;
        if (t < tL1) { o[0] = F[0]; o[1] = F[1]; o[2] = F[2]; }
        else if (t < tS1) { e = ramp(t, tL1, tS1); o[0] = F[0] + (A0[0] - F[0]) * e; o[1] = F[1] + (fy + hiF + PLT - F[1]) * e; o[2] = F[2] + (A0[1] - F[2]) * e; }
        else if (t < tU0) { o[0] = at[0]; o[1] = fy + lift + PLT; o[2] = at[1]; }
        else if (t < tU1) { e = ramp(t, tU0, tU1); o[0] = B0[0] + (T[0] - B0[0]) * e; o[1] = fy + hiT + PLT + (T[1] - fy - hiT - PLT) * e; o[2] = B0[1] + (T[2] - B0[1]) * e; }
        else { o[0] = T[0]; o[1] = T[1]; o[2] = T[2]; }
        return o;
      }
      move(0);
      var ph = (seg.index || 0) * 1.3;
      return { dur: dur, release: tU1 / dur, pick: tL1 / dur, move: move, path: pts,
        idle: function (t) { lit(band, state >= 2 ? 0.6 + 0.4 * (0.5 + 0.5 * sin(t * 7 + ph)) : 0.55 + 0.25 * sin(t * 2 + ph)); } };
    }
  };

  /* ==========================================================================
     GANTRY · two legs beside the line, a beam over it, trolley and hoist
     ========================================================================== */
  var GANTRY = {
    mover: true, span: [2.4, 9],
    build: function (ctx, seg, opt) {
      opt = opt || NONE;
      var v = ctx.view, F = seg.from, T = seg.to, fy = opt.floor || 0, d = ctx.phone ? 0.75 : 1;
      var dx = T[0] - F[0], dz = T[2] - F[2], len = hyp(dx, dz) || 0.001, side = opt.side === -1 ? -1 : 1, head = atan2(-dz, dx);
      var Hc = clamp(opt.height || 2.45, max(F[1], T[1]) - fy + 1.25, 3.2), acc = opt.accent || 'navy';
      var zl = -side * clamp(opt.off == null ? 1.15 : opt.off, 0.5, 2.4), lx = len / 2 + 0.32;
      if (opt.base) {            // the foot of the leg at the `from` end, placed exactly
        var ex = opt.base[0] - (F[0] + T[0]) / 2, ez = opt.base[1] - (F[2] + T[2]) / 2, c = cos(head), s = sin(head);
        zl = ex * s + ez * c; lx = clamp(abs(ex * c - ez * s), len / 2 + 0.1, len / 2 + 1.2);
        if (abs(zl) < 0.45) zl = zl < 0 ? -0.45 : 0.45;
      }
      var Lb = lx * 2 + 0.2, az = abs(zl), sg = zl < 0 ? -1 : 1, top = Hc + 0.24;
      var grip = clamp(opt.grip || 0.36, 0.1, 0.6), turn = opt.turn || 0, hold = max(0.012, (opt.tall || 0) - 0.2);
      var frame = v.group({ parent: ctx.root, pos: [(F[0] + T[0]) / 2, fy, (F[2] + T[2]) / 2], rot: [0, head, 0] });
      put(v, fresh(function (m) {
        m.box(0, Hc + 0.12, 0, Lb, 0.24, 0.2, 0.03);
        [-1, 1].forEach(function (e) {
          m.box(e * lx, top / 2 + 0.018, zl, 0.17, top - 0.036, 0.17, 0.028);
          m.box(e * lx, Hc + 0.13, zl / 2 - sg * 0.02, 0.16, 0.2, az - 0.1, 0.028);
        });
        m.pin();
      }), frame, 'paper', ENAMEL);
      put(v, fresh(function (m) {
        var n = min(22, max(3, Math.round((Lb - 0.8) / 0.16))), i;
        m.box(0, Hc - 0.014, 0, Lb - 0.16, 0.028, 0.075, 0.006);                                   // running rail
        m.box(0.06, top + 0.03, 0.045, Lb - 0.62, 0.06, 0.085, 0.012);                             // cable chain
        for (i = 0; i <= n; i++) m.box(0.06 + (i / n - 0.5) * (Lb - 0.8), top + 0.062, 0.045, 0.05, 0.008, 0.09, 0);
        [-1, 1].forEach(function (e) {
          m.slab(e * lx, 0, zl, 0.38, 0.036, 0.38, 0.05, { seg: 2, bev: 0.01 });
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (b) { m.cyl(e * lx + b[0] * 0.14, 0.034, zl + b[1] * 0.14, 0.024, 0.022, { seg: 6, bev: 0 }); });
          m.at([e * lx, Hc - 0.2, zl - sg * 0.2], [sg * PI / 4, 0, 0], function () { m.box(0, 0, 0, 0.05, 0.05, 0.6, 0.008); });   // brace
          m.box(e * lx, top / 2 - 0.1, zl + 0.0865, 0.075, top - 0.9, 0.004, 0); m.box(e * lx, top / 2 - 0.1, zl - 0.0865, 0.075, top - 0.9, 0.004, 0);
          m.box(e * (Lb / 2 - 0.05), Hc - 0.03, 0, 0.05, 0.07, 0.11, 0.008);                       // end stop
        });
        m.cyl(-lx, top, zl, 0.026, 0.07, { seg: 8, top: false });                                  // beacon stalk
      }), frame, 'steelDark');
      put(v, fresh(function (m) {
        m.box(0, Hc + 0.14, 0.1015, Lb - 0.3, 0.036, 0.005, 0); m.box(0, Hc + 0.14, -0.1015, Lb - 0.3, 0.036, 0.005, 0);
        [-1, 1].forEach(function (e) { m.box(e * lx, 0.32, zl, 0.186, 0.075, 0.186, 0.01); });
      }), frame, acc, { cast: false });
      var beacon = put(v, shape('gBeacon' + d, function (m) { m.cyl(0, 0, 0, 0.05, 0.078, { seg: d < 1 ? 10 : 12, bev: 0.016 }); }), frame, CYAN, { pos: [-lx, top + 0.07, zl], cast: false });

      var trolley = v.group({ parent: frame, pos: [-len / 2, Hc, 0] });
      put(v, shape('gCar', function (m) {
        m.box(0, -0.078, 0, 0.38, 0.13, 0.31, 0.032);
        m.box(0, -0.078, 0.158, 0.2, 0.06, 0.006, 0);
      }), trolley, acc);
      put(v, shape('gCarD' + d, function (m) {
        [-1, 1].forEach(function (e) {
          m.box(0, 0.11, e * 0.128, 0.32, 0.22, 0.05, 0.012);
          m.cyl(-0.1, 0.19, e * 0.1, 0.035, 0.06, { ax: e > 0 ? 'z' : '-z', seg: 10, bev: 0.006 });
          m.cyl(0.1, 0.19, e * 0.1, 0.035, 0.06, { ax: e > 0 ? 'z' : '-z', seg: 10, bev: 0.006 });
        });
        m.cyl(0.12, -0.07, -0.155, 0.055, 0.12, { ax: '-z', seg: 12, bev: 0.012 });                // drive motor
        m.cyl(0, -0.143, 0, 0.09, 0.03, { ax: '-y', seg: 14, bev: 0.008 });
      }), trolley, 'steelDark');
      var rod = put(v, shape('gRod', function (m) {
        m.cyl(-0.045, 0, 0, 0.02, 1, { ax: '-y', seg: 8, top: false }); m.cyl(0.045, 0, 0, 0.02, 1, { ax: '-y', seg: 8, top: false });
      }), trolley, 'steel', { pos: [0, -0.17, 0], scale: [1, 0.05, 1] });
      var headG = v.group({ parent: trolley, pos: [0, -0.22, 0], rot: [0, turn - head, 0] }), jaw = gripper(v, headG, grip, false);

      /* the cycle, in seconds: lower, grip, raise, traverse, lower, release, raise, traverse back */
      var yTop = fy + Hc - 0.22, zHi = yTop - TIP;                       // tip height with the hoist up
      var zF = F[1] + hold, zT = T[1] + hold, k = 1 / clamp(opt.speed || 1, 0.4, 3);
      var d1 = (0.36 + (zHi - zF) * 0.36) * k, d2 = (0.36 + (zHi - zT) * 0.36) * k, Tt = clamp(0.6 + len / 2.1, 1, 4.6) * k, Tr = Tt * 0.85;
      var tA0 = 0.06 * k, tA1 = tA0 + d1, tG1 = tA1 + 0.22 * k, tAt = tG1 - 0.03 * k, tU1 = tG1 + d1;
      var tX0 = tG1 + d1 * 0.5, tX1 = tX0 + Tt, tB0 = tX1 - d2 * 0.4, tP = tB0 + d2;
      var tO0 = tP + 0.03 * k, tO1 = tO0 + 0.2 * k, tRel = tO0 + 0.15 * k, tR0 = tO0 + 0.12 * k, tR1 = tR0 + d2 * 0.9;
      var tY0 = tR0 + d2 * 0.45, tY1 = tY0 + Tr, dur = max(tY1, tR1) + 0.05 * k;
      var outs = [], oi = 0, i, c0 = cos(head), s0 = sin(head), busy = 0;
      for (i = 0; i < 8; i++) outs.push([0, 0, 0]);

      function move(u) {
        var t = clamp(u, 0, 1) * dur, x, z, gap, o = outs[oi = (oi + 1) & 7];
        x = t < tP ? cruise((t - tX0) / Tt, 0.32) : 1 - cruise((t - tY0) / Tr, 0.32);
        if (t < tG1) z = zHi + (zF - zHi) * ramp(t, tA0, tA1);
        else if (t < tB0) z = zF + (zHi - zF) * ramp(t, tG1, tU1);
        else if (t < tR0) z = zHi + (zT - zHi) * ramp(t, tB0, tP);
        else z = zT + (zHi - zT) * ramp(t, tR0, tR1);
        gap = t < tP ? jaw.open + (jaw.shut - jaw.open) * ramp(t, tA1, tG1) : jaw.shut + (jaw.open - jaw.shut) * ramp(t, tO0, tO1);
        var px = (x - 0.5) * len, drop = yTop - (z + TIP);
        trolley.pos[0] = px; headG.pos[1] = -0.22 - drop; rod.scale[1] = max(0.02, drop + 0.05);
        jaw.set(gap);
        busy = t >= tA1 && t < tO1 ? 1 : 0;
        beacon.color = busy ? GOLD : CYAN;
        if (t < tAt) { o[0] = F[0]; o[1] = F[1]; o[2] = F[2]; }
        else if (t >= tP) { o[0] = T[0]; o[1] = T[1]; o[2] = T[2]; }
        else { o[0] = (F[0] + T[0]) / 2 + px * c0; o[1] = z - hold; o[2] = (F[2] + T[2]) / 2 - px * s0; }
        return o;
      }
      move(0);
      var ph = (seg.index || 0) * 1.1;
      return { dur: dur, release: tRel / dur, pick: tAt / dur, move: move, legs: [lx, zl],
        idle: function (t) { lit(beacon, busy ? 0.75 + 0.25 * sin(t * 9 + ph) : 0.5 + 0.3 * sin(t * 2.2 + ph)); } };
    }
  };

  /* ==========================================================================
     CONTROLLER · the line-controller cabinet, the hub every signal lands on
     ========================================================================== */
  var SCR0 = [0.3, 0.62, 0.88], SCR1 = [0.96, 0.99, 1.0], SCRG = [0.5, 1.0, 0.7], SCRA = [1.15, 0.62, 0.1], INK0 = [0.04, 0.09, 0.19], INKA = [0.32, 0.1, 0.02];
  var CONTROLLER = {
    size: [1.4, 1.85, 0.95],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var v = ctx.view, root = ctx.root, deck = clamp(opt.deck == null ? 0.62 : opt.deck, 0.5, 0.9);
      var name = String(opt.name == null ? 'LINE CONTROL' : opt.name).toUpperCase().slice(0, 14);
      var SX = -0.05, SY = 1.1, SW = 0.5, SHt = 0.3, PITCH = 0.055, ty0 = 1.612, tp = 0.066, px = 0.3, pz = -0.14;
      put(v, shape('lcBody', function (m) {
        var i;
        m.slab(0, 0, 0, 0.82, 0.07, 0.5, 0.02, { seg: 1, top: false });                            // plinth
        m.slab(0, 0.065, 0, 0.9, 1.4, 0.58, 0.05, { seg: 3, bev: 0.028 });                         // cabinet
        m.slab(0, 1.465, 0, 0.94, 0.042, 0.62, 0.06, { seg: 3, bev: 0.016 });                      // roof
        m.box(0, 0.775, 0.296, 0.8, 1.3, 0.012, 0.006);                                            // door leaf
        for (i = 0; i < 5; i++) m.at([0, 0.19 + i * 0.05, 0.306], [0.5, 0, 0], function () { m.box(0, 0, 0, 0.46, 0.008, 0.03, 0); });   // louvres
        [-1, 1].forEach(function (e) {                                                             // cable tray leaving on both sides
          m.box(e * 0.57, 0.03, -0.028, 0.26, 0.06, 0.012, 0); m.box(e * 0.57, 0.03, -0.212, 0.26, 0.06, 0.012, 0);
        });
        m.pin();
      }), root, 'steelDark');
      put(v, fresh(function (m) {
        m.box(0.355, 1.1, 0.332, 0.03, 0.26, 0.02, 0.008);                                         // handle
        m.box(0.355, 1.0, 0.314, 0.03, 0.03, 0.024, 0); m.box(0.355, 1.2, 0.314, 0.03, 0.03, 0.024, 0);
        m.cyl(-0.405, 0.3, 0.3, 0.014, 0.1, { seg: 6 }); m.cyl(-0.405, 1.2, 0.3, 0.014, 0.1, { seg: 6 });   // hinges
        m.box(SX, 1.345, 0.3055, 0.5, 0.09, 0.007, 0.003);                                         // name plate
        m.slab(0, deck - 0.026, 0.47, 0.86, 0.026, 0.34, 0.03, { seg: 2, bev: 0.006, bot: true }); // shelf at deck height
        [-1, 1].forEach(function (e) { m.at([e * 0.3, deck - 0.1, 0.39], [0.62, 0, 0], function () { m.box(0, 0, 0, 0.022, 0.022, 0.22, 0); }); });
        m.cyl(px, 1.507, pz, 0.019, ty0 - 1.507, { seg: 8, top: false });                          // stack light pole and cap
        m.cyl(px, ty0 + tp * 3, pz, 0.052, 0.02, { seg: 10, bev: 0.008 });
        [-1, 1].forEach(function (e) { m.box(e * 0.52, 0.064, -0.12, 0.016, 0.01, 0.2, 0); m.box(e * 0.64, 0.064, -0.12, 0.016, 0.01, 0.2, 0); });   // tray rungs
      }), root, 'steel');
      put(v, fresh(function (m) {
        var i, w = name.length * 6 - 1;
        m.box(0, 0.29, 0.3035, 0.5, 0.27, 0.004, 0);                                               // vent well
        m.box(SX, SY + SHt / 2 + 0.0275, 0.314, SW + 0.11, 0.055, 0.024, 0.006);                   // screen hood
        m.box(SX, SY - SHt / 2 - 0.0275, 0.314, SW + 0.11, 0.055, 0.024, 0.006);
        m.box(SX - SW / 2 - 0.0275, SY, 0.314, 0.055, SHt, 0.024, 0); m.box(SX + SW / 2 + 0.0275, SY, 0.314, 0.055, SHt, 0.024, 0);
        m.text(name, SX, 1.345, 0.3095, min(0.056, 0.44 * 7 / w));
        for (i = 0; i < 3; i++) m.cyl(px, ty0 + i * tp, pz, 0.043, tp - 0.004, { seg: 10, bev: 0.004 });   // unlit tiers
        [-1, 1].forEach(function (e) { m.box(e * 0.57, 0.045, -0.15, 0.26, 0.03, 0.036, 0); m.box(e * 0.57, 0.04, -0.09, 0.26, 0.024, 0.03, 0); });   // cables in the tray
      }), root, CARBON, RUBBER);
      var stripe = put(v, shape('lcStripe', function (m) {
        m.box(0, 1.425, 0.3035, 0.8, 0.026, 0.004, 0);
        m.box(0.4505, 1.425, 0, 0.004, 0.026, 0.5, 0); m.box(-0.4505, 1.425, 0, 0.004, 0.026, 0.5, 0);
      }), root, opt.accent || 'navy', { cast: false });
      var scol = [SCR0[0], SCR0[1], SCR0[2]], icol = [INK0[0], INK0[1], INK0[2]];
      var screen = put(v, shape('lcScreen', function (m) {
        m.quad([SX - SW / 2, SY - SHt / 2, 0.3035], [SX + SW / 2, SY - SHt / 2, 0.3035], [SX + SW / 2, SY + SHt / 2, 0.3035], [SX - SW / 2, SY + SHt / 2, 0.3035], [0, 0, 1]);
      }), root, scol, { cast: false, rough: 0.2, metal: 0 });
      var rows = put(v, shape('lcRows', function (m) {
        var w = [0.34, 0.26, 0.4, 0.2, 0.32, 0.37], i, y, x0 = SX - SW / 2 + 0.03, x1 = SX + SW / 2 - 0.03;
        for (i = 0; i < 6; i++) {
          y = SY - SHt / 2 - 0.02 + i * PITCH;
          m.quad([x0, y - 0.01, 0.3052], [x0 + w[i], y - 0.01, 0.3052], [x0 + w[i], y + 0.01, 0.3052], [x0, y + 0.01, 0.3052], [0, 0, 1]);
          m.quad([x1 - 0.03, y - 0.01, 0.3052], [x1, y - 0.01, 0.3052], [x1, y + 0.01, 0.3052], [x1 - 0.03, y + 0.01, 0.3052], [0, 0, 1]);
        }
      }), root, icol, { cast: false });
      var lens = put(v, shape('lcLens', function (m) { m.cyl(0, 0, 0, 0.047, tp - 0.004, { seg: 10, bev: 0.004 }); }), root, GREEN, { pos: [px, ty0, pz], cast: false, rough: 0.2, metal: 0 });
      stripe.glowColor = 'gold'; screen.glowColor = 'gold';

      /* one painter for acts, idle and glow, so they never fight over a lamp */
      var S = { log: 0, post: 0, alarm: 0, glow: 0, t: 0 };
      function mix3(o, a, b, t) { o[0] = a[0] + (b[0] - a[0]) * t; o[1] = a[1] + (b[1] - a[1]) * t; o[2] = a[2] + (b[2] - a[2]) * t; }
      function paint() {
        var al = S.alarm, g = clamp(S.glow, 0, 1), p = S.post, fl = p > 0 && p < 1 ? sin(p * TAU) * sin(p * TAU) : 0, bl;
        rows.pos[1] = PITCH * q5(S.log);
        if (al > 0) {                       // red tier blinks, the screen goes amber
          bl = al < 1 ? 0.5 + 0.5 * cos(al * TAU * 3) : 1;
          lens.pos[1] = ty0 + tp * 2; lens.color = lens.glowColor = RED; lit(lens, 0.2 + 0.8 * bl);
          mix3(scol, SCRA, SCR1, g * 0.6); mix3(icol, INKA, INKA, 0); screen.glowColor = AMBER; lit(screen, max(g, 0.4 + 0.45 * bl));
          lit(stripe, g);
          return;
        }
        lens.pos[1] = ty0; lens.color = lens.glowColor = GREEN; lit(lens, max(fl, g, 0.4 + 0.14 * sin(S.t * 2)));
        mix3(scol, SCR0, SCRG, fl * 0.8); mix3(scol, scol, SCR1, g); mix3(icol, INK0, INK0, 0);
        screen.glowColor = fl > g ? GREEN : 'gold'; lit(screen, max(g, fl, 0.22));
        lit(stripe, max(g, fl * 0.7));
      }
      function act(key, dur) { return { dur: dur, run: function (k) { S.log = S.post = S.alarm = 0; if (key) S[key] = clamp(k, 0, 1); paint(); } }; }
      paint();
      return {
        anchors: { 'in': [-0.3, deck, 0.47], work: [0, deck, 0.47], out: [0.3, deck, 0.47], top: [0, 1.95, 0] },
        acts: { rest: act(null, 0.6), log: act('log', 0.9), post: act('post', 1.0), alarm: act('alarm', 1.3) },
        idle: function (t) { S.t = t; paint(); },
        glow: function (x) { S.glow = x || 0; paint(); }
      };
    }
  };

  CKStage.kit('movers', {
    deck: 0.62,
    parts: { controller: CONTROLLER },
    tokens: {},
    tracks: { arm: ARM, amr: AMR, gantry: GANTRY }
  });
})();
