/* stage/worlds/assembly.js : world "assembly", an automotive assembly cell.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6,
   except the hero part `vehicle` (see there). DECK HEIGHT 0.6 for the whole world, the same as "taxline" and
   "ledger", so their tracks may join. Anchors of every part unless stated:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   Every part stands on a station base with a roller lane along x at z = 0. For |x| >= 0.54 and |z| <= 0.3 nothing
   is higher than 0.7 at rest, in idle and during every act. The mechanism stands behind the lane (z < -0.3).
   Token origin = middle of its underside. `flip: true` works with every part.
   A hub from the movers kit (`controller`) needs `opt: { deck: 0.6 }` beside these parts.

   COMMON TO EVERY PART
   opt.label : word on the name plate at the front of the base, max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space. Default per part below. `label: ''` = no plate.
   rest      : every part has it (0.6 s). run(0) of every act is exactly the rest pose.
   status lamp: off at rest, blue while an act runs, green when it ends well, red or amber in an exception act.
   idle(t)   : a light pulse travels along the base band and the lamp blips; plus the small motion named per part.
   glow(v)   : lights the edge band of the base and the accent parts (page signal colour). 0 = off, 1 = full.
   Numbers per part: triangles, then draw calls, measured in the gallery with default opts.

   PARTS
   rack     flow rack for the product: sloped shelves with spare units, a pusher, a part-detect sensor and a
            no-part flag. The body ends at x = 0.45, so the pick end stays open for the base of the `assist`
            mover. Height 1.78, top 1.9. 3,294 tri, 10.
            present 1.5s  the pusher brings a unit to the pick point, the sensor lamp turns green.
            confirm 1.2s  the sensor lamp flashes and holds green (part detected, grip complete).
            empty   1.8s  EXCEPTION. No unit: the no-part flag swings up, lamp amber.
            block   1.8s  EXCEPTION. The sensor stays red, the pusher jogs and stops.
            opt: label 'FPDU RACK'. idle: the sensor lamp breathes.
   dock     kitting dock: roll-up door, tote shelves, a takt clock with a late zone. Height 2.14, top 2.2.
            3,004 tri, 12.
            load    1.8s  the door rolls up, a tote comes forward, the lamp turns green.
            late    2.2s  EXCEPTION. The clock hand runs into the red zone, the door stays shut, lamp amber.
            opt: label 'KITTING'. idle: the clock hand creeps.
   gauge    load gauge: a weighing plate under the work point and a large dial 0 to 25 with a red limit mark
            and a green rated mark. Height 1.91, top 1.98. 3,000 tri, 12. Its acts move the token (ride y).
            over    1.9s  EXCEPTION. The needle swings to opt.value, past the limit mark: lamp red.
            relief  1.8s  continues from `over`: the token lifts off the plate, the needle falls to zero.
            rated   1.9s  the needle goes to opt.value against the rated mark: lamp green.
            opt: label 'LOAD CHECK', value 16.5, limit 15, rated 18, max 25 (end of the dial). idle: the needle trembles.
   bench    sub-assembly bench: a jib with a spring balancer and a DC tool, and a wheel-tool dolly on a floor
            rail beside it. Height 1.9, top 1.98. 2,744 tri, 15.
            fetch   2.8s  the wheel-tool dolly runs out along its rail and back (the walk for the tools).
            fit     2.0s  the DC tool comes down on the product and turns, lamp green.
            miss    2.0s  EXCEPTION. The tool comes down, stalls and lifts again: lamp red.
            opt: label 'SUB-ASSY'. idle: the tool bobs on its balancer.
   board    score board: up to eight bars on a framed panel, a limit line, a heading. Height 2.04, top 2.12.
            2,072 tri, 15.
            score   2.6s  the bars rise one after the other to opt.values.
            select  1.6s  bar opt.pick lights, the others dim. select1 .. select8 light bar N.
            flag    1.7s  EXCEPTION. Every bar above opt.limit turns red, the limit line lights.
            drop    2.2s  continues from `flag`: the red bars fall to opt.to and turn green under the line.
            opt: label 'SQCDE', head (panel heading, max 12 characters; default the label), values (1 to 8 numbers; default
            15 14 17 14 15 15 13 13), to (values after `drop`), limit, max (top of the scale), base, pick 1..8
            (default: the highest bar),
            names (text under each bar instead of its value, max 4 characters each).
   vehicle  THE HERO PART, 3.27 x 2.2 x 1.68 (declared 3.4 x 2.2 x 1.7), top [-0.5, 1.62, 0]. 4,602 tri, 23.
            The front of a car on an assembly skid, nose toward +x, hood open on its prop rod, and in the
            engine bay a shelf for the product. Beside the bay a station post with a three-tier stack light,
            a work-instruction screen and a swing arm with a DC tool; a self-check light crosses the bay.
            ANCHORS: in = work = out = [0.95, 0.6, 0], the shelf. A product arrives there and stays there;
            give the vehicle no outgoing track. Keep 2.3 free on each side of its centre along x.
            seat    1.5s  the product settles on the shelf (ride y), the stack light stays green.
            fasten  2.6s  the swing arm comes over the bay, the DC tool comes down and turns: green.
            fault   2.6s  EXCEPTION. The tool comes down, stalls and backs off: stack light red.
            check   2.2s  the self-check light runs over the bay and back, then the stack light shows green.
            ng      2.2s  EXCEPTION. The self-check light stops over the product and turns red: stack light red.
            halt    2.0s  EXCEPTION. The stack light blinks amber, then holds red.
            resume  1.8s  continues from `halt`: red, then amber, then green.
            opt: label 'F01' (on a floor sign beside the skid). idle: the screen breathes.

   TOKENS (states none, open, posted, cleared, error on a small lamp; origin = underside middle)
   fpdu     the drive unit: a ribbed casting with two lifting lugs and an orange HV socket. 0.46 x 0.37 x 0.34,
            top 0.62. 1,060 tri, 5.
   sheet    a compare sheet on a clipboard; opt.tablet = true makes it a tablet with a lit screen.
            0.48 x 0.05 x 0.37. 304 tri, 3.
   card     a small call card for emits. 0.30 x 0.03 x 0.20. 80 tri, 2.

   TRACKS
   roller   roller conveyor on legs, lift 0; a waypoint gets a ball-transfer table.
   walk     a painted walkway on the floor with chevrons and a running light, lift 0. Nothing carries the
            product: it travels at deck height, in someone's hands. opt: speed, floor.
   air      no geometry, lift 0.9 (for emits).
   assist   THE HERO MOVER (mover kind, built once per leg). span 2.4 to 7 between the two anchors. 4,032 tri, 19.
            A yellow floor-mobile C-frame lifting dolly: fork base on casters, mast, air cylinder, a carriage
            with a boom (reach 1.4), a hanging plate with a short and a long hook, a barrier lamp and a grip
            lamp; on the floor its taped way, a line-side mark and floor stoppers.
            Cycle 8.8 s / speed, release at 0.72: slide the base under the pick point, lower the hooks, lock,
            lift on the air balance, back out, travel and turn, insert the base, lay the product down, unlock,
            go home to the mark beside the pick point.
            opt: pick [dx, dz] and lay [dx, dz] = direction from the product to the mast at each end (default
            square to the leg on `side`); side 1 or -1; park 0.3..1.2 (0.6: how far the device backs off);
            lift 0.15..0.4 (0.3); tall 0.1..0.45 (0.3); speed 0.4..3; floor.
            The space under the pick anchor on the mast side must be open (the `rack` leaves it open), and the
            place anchor must be reachable from above (the `vehicle` shelf is).

   BED
   A dark floor plate with a yellow aisle line, a pad under each station (a long one under the vehicle),
   anchor bolts at the corners and a service duct along the back edge.

   The world is a concept model of an assembly cell. It carries no plant data. */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.world !== 'function') return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, assembly)
     A Mesh collects many shapes of one finish into one geometry, so a part costs
     one draw call per finish plus one per moving piece. Edges are real bevels
     with blended normals (they catch the softboxes like a machined radius), so
     no drafted edge lines are emitted.
     ========================================================================== */
  function trs(p, r) {   // rotation order as the engine: R = Ry · Rx · Rz
    var cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
    return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, 0,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, 0,
      sy * cx, -sx, cy * cx, 0, p[0], p[1], p[2], 1];
  }
  function mul(a, b) {
    var o = new Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    return o;
  }
  function unit(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  function Mesh() { this.t = []; this.e = []; this.m = null; this.node = null; }
  var mp = Mesh.prototype;
  mp.at = function (pos, rot, fn) {
    var prev = this.m, loc = trs(pos, rot || ZERO);
    this.m = prev ? mul(prev, loc) : loc;
    fn(this);
    this.m = prev;
    return this;
  };
  /* one triangle with a normal per corner; the winding follows the normals */
  mp.tri = function (a, na, b, nb, c, nc) {
    var m = this.m, t = this.t;
    var ax = a[0], ay = a[1], az = a[2], bx = b[0], by = b[1], bz = b[2], cx = c[0], cy = c[1], cz = c[2];
    var n0 = na[0], n1 = na[1], n2 = na[2], n3 = nb[0], n4 = nb[1], n5 = nb[2], n6 = nc[0], n7 = nc[1], n8 = nc[2], x, y, z;
    if (m) {
      x = ax; y = ay; z = az; ax = m[0] * x + m[4] * y + m[8] * z + m[12]; ay = m[1] * x + m[5] * y + m[9] * z + m[13]; az = m[2] * x + m[6] * y + m[10] * z + m[14];
      x = bx; y = by; z = bz; bx = m[0] * x + m[4] * y + m[8] * z + m[12]; by = m[1] * x + m[5] * y + m[9] * z + m[13]; bz = m[2] * x + m[6] * y + m[10] * z + m[14];
      x = cx; y = cy; z = cz; cx = m[0] * x + m[4] * y + m[8] * z + m[12]; cy = m[1] * x + m[5] * y + m[9] * z + m[13]; cz = m[2] * x + m[6] * y + m[10] * z + m[14];
      x = n0; y = n1; z = n2; n0 = m[0] * x + m[4] * y + m[8] * z; n1 = m[1] * x + m[5] * y + m[9] * z; n2 = m[2] * x + m[6] * y + m[10] * z;
      x = n3; y = n4; z = n5; n3 = m[0] * x + m[4] * y + m[8] * z; n4 = m[1] * x + m[5] * y + m[9] * z; n5 = m[2] * x + m[6] * y + m[10] * z;
      x = n6; y = n7; z = n8; n6 = m[0] * x + m[4] * y + m[8] * z; n7 = m[1] * x + m[5] * y + m[9] * z; n8 = m[2] * x + m[6] * y + m[10] * z;
    }
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-16) return;
    if (gx * (n0 + n3 + n6) + gy * (n1 + n4 + n7) + gz * (n2 + n5 + n8) >= 0) t.push(ax, ay, az, n0, n1, n2, bx, by, bz, n3, n4, n5, cx, cy, cz, n6, n7, n8);
    else t.push(ax, ay, az, n0, n1, n2, cx, cy, cz, n6, n7, n8, bx, by, bz, n3, n4, n5);
  };
  mp.quad = function (a, b, c, d, n) { this.tri(a, n, b, n, c, n); this.tri(a, n, c, n, d, n); };
  /* an edge the engine may light as a chamfer: both ends must be mesh vertices */
  mp.seg = function (a, b) {
    var m = this.m, e = this.e;
    if (m) e.push(m[0] * a[0] + m[4] * a[1] + m[8] * a[2] + m[12], m[1] * a[0] + m[5] * a[1] + m[9] * a[2] + m[13], m[2] * a[0] + m[6] * a[1] + m[10] * a[2] + m[14], m[0] * b[0] + m[4] * b[1] + m[8] * b[2] + m[12], m[1] * b[0] + m[5] * b[1] + m[9] * b[2] + m[13], m[2] * b[0] + m[6] * b[1] + m[10] * b[2] + m[14]);
    else e.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  };
  mp.squad = function (a, na, b, nb, c, nc, d, nd) { this.tri(a, na, b, nb, c, nc); this.tri(a, na, c, nc, d, nd); };
  /* box centred on x y z; r = bevel (0 = sharp, 12 triangles; else 44); rim = light the top rim */
  mp.box = function (x, y, z, w, h, d, r, rim) {
    var X = w / 2, Y = h / 2, Z = d / 2, me = this, sx, sy, sz, s = [-1, 1], i, j, k;
    if (r == null) r = 0.018;
    r = Math.min(r, X * 0.7, Y * 0.7, Z * 0.7);
    function vx(a, b, c) { return [x + a * X, y + b * (Y - r), z + c * (Z - r)]; }
    function vy(a, b, c) { return [x + a * (X - r), y + b * Y, z + c * (Z - r)]; }
    function vz(a, b, c) { return [x + a * (X - r), y + b * (Y - r), z + c * Z]; }
    for (i = 0; i < 2; i++) {
      sx = s[i];
      me.quad(vx(sx, -1, -1), vx(sx, 1, -1), vx(sx, 1, 1), vx(sx, -1, 1), [sx, 0, 0]);
      me.quad(vy(-1, sx, -1), vy(1, sx, -1), vy(1, sx, 1), vy(-1, sx, 1), [0, sx, 0]);
      me.quad(vz(-1, -1, sx), vz(1, -1, sx), vz(1, 1, sx), vz(-1, 1, sx), [0, 0, sx]);
    }
    if (rim) { me.seg(vy(-1, 1, -1), vy(1, 1, -1)); me.seg(vy(1, 1, -1), vy(1, 1, 1)); me.seg(vy(1, 1, 1), vy(-1, 1, 1)); me.seg(vy(-1, 1, 1), vy(-1, 1, -1)); }
    if (r <= 0.0004) return this;
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
      sx = s[i]; sy = s[j];
      me.squad(vx(sx, sy, -1), [sx, 0, 0], vx(sx, sy, 1), [sx, 0, 0], vy(sx, sy, 1), [0, sy, 0], vy(sx, sy, -1), [0, sy, 0]);
      me.squad(vy(-1, sx, sy), [0, sx, 0], vy(1, sx, sy), [0, sx, 0], vz(1, sx, sy), [0, 0, sy], vz(-1, sx, sy), [0, 0, sy]);
      me.squad(vx(sx, -1, sy), [sx, 0, 0], vx(sx, 1, sy), [sx, 0, 0], vz(sx, 1, sy), [0, 0, sy], vz(sx, -1, sy), [0, 0, sy]);
      for (k = 0; k < 2; k++) { sz = s[k]; me.tri(vx(sx, sy, sz), [sx, 0, 0], vy(sx, sy, sz), [0, sy, 0], vz(sx, sy, sz), [0, 0, sz]); }
    }
    return this;
  };
  /* cylinder centred on x y z. o: ax (y x z -y -x -z), seg, r2 (taper), bev,
     cap (2 both ends · 1 far end only · 0 none), flat (faceted, for hex heads) */
  mp.cyl = function (x, y, z, r, h, o) {
    o = o || NONE;
    var me = this, n = o.seg || 16, r2 = o.r2 == null ? r : o.r2, cap = o.cap == null ? 2 : o.cap, Y = h / 2;
    var b = o.bev == null ? Math.min(0.012, r * 0.3, h * 0.3) : o.bev, sl = (r - r2) / h;
    this.at([x, y, z], AXES[o.ax || 'y'], function () {
      var yb = cap > 1 ? -Y + b : -Y, yt = cap > 0 ? Y - b : Y, i;
      for (i = 0; i < n; i++) {
        var a0 = i / n * TAU, a1 = (i + 1) / n * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var n0 = unit([c0, sl, s0]), n1 = unit([c1, sl, s1]);
        if (o.flat) n0 = n1 = unit([Math.cos((a0 + a1) / 2), sl, Math.sin((a0 + a1) / 2)]);
        me.squad([r * c0, yb, r * s0], n0, [r2 * c0, yt, r2 * s0], n0, [r2 * c1, yt, r2 * s1], n1, [r * c1, yb, r * s1], n1);
        if (cap > 0 && r2 > 0) {
          if (b > 0) me.squad([r2 * c0, yt, r2 * s0], n0, [(r2 - b) * c0, Y, (r2 - b) * s0], UP, [(r2 - b) * c1, Y, (r2 - b) * s1], UP, [r2 * c1, yt, r2 * s1], n1);
          me.tri([0, Y, 0], UP, [(r2 - b) * c0, Y, (r2 - b) * s0], UP, [(r2 - b) * c1, Y, (r2 - b) * s1], UP);
        }
        if (cap > 1 && r > 0) {
          if (b > 0) me.squad([r * c0, yb, r * s0], n0, [(r - b) * c0, -Y, (r - b) * s0], DOWN, [(r - b) * c1, -Y, (r - b) * s1], DOWN, [r * c1, yb, r * s1], n1);
          me.tri([0, -Y, 0], DOWN, [(r - b) * c0, -Y, (r - b) * s0], DOWN, [(r - b) * c1, -Y, (r - b) * s1], DOWN);
        }
      }
    });
    return this;
  };
  /* ring / collar / tube. o: ax, seg, bev, inner (false = no bore wall), arc (fraction of the turn), a0 (start angle) */
  mp.tube = function (x, y, z, ro, ri, h, o) {
    o = o || NONE;
    var me = this, n = o.seg || 20, Y = h / 2, b = o.bev == null ? Math.min(0.01, (ro - ri) * 0.4, h * 0.3) : o.bev;
    var arc = o.arc || 1, start = o.a0 || 0;
    this.at([x, y, z], AXES[o.ax || 'y'], function () {
      for (var i = 0; i < n; i++) {
        var a0 = start + i / n * TAU * arc, a1 = start + (i + 1) / n * TAU * arc, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var n0 = [c0, 0, s0], n1 = [c1, 0, s1], m0 = [-c0, 0, -s0], m1 = [-c1, 0, -s1], q = ro - b;
        me.squad([ro * c0, -Y + b, ro * s0], n0, [ro * c0, Y - b, ro * s0], n0, [ro * c1, Y - b, ro * s1], n1, [ro * c1, -Y + b, ro * s1], n1);
        if (b > 0) {
          me.squad([ro * c0, Y - b, ro * s0], n0, [q * c0, Y, q * s0], UP, [q * c1, Y, q * s1], UP, [ro * c1, Y - b, ro * s1], n1);
          me.squad([ro * c0, -Y + b, ro * s0], n0, [q * c0, -Y, q * s0], DOWN, [q * c1, -Y, q * s1], DOWN, [ro * c1, -Y + b, ro * s1], n1);
        }
        me.quad([q * c0, Y, q * s0], [q * c1, Y, q * s1], [ri * c1, Y, ri * s1], [ri * c0, Y, ri * s0], UP);
        me.quad([q * c0, -Y, q * s0], [q * c1, -Y, q * s1], [ri * c1, -Y, ri * s1], [ri * c0, -Y, ri * s0], DOWN);
        if (o.inner !== false) me.squad([ri * c0, -Y, ri * s0], m0, [ri * c0, Y, ri * s0], m0, [ri * c1, Y, ri * s1], m1, [ri * c1, -Y, ri * s1], m1);
      }
    });
    return this;
  };
  /* cast housing standing on y: plan w by d with corner radius cr, rolled top.
     x z = centre, y = underside. o: seg (per corner), bev, bot (close the underside) */
  mp.slab = function (x, y, z, w, h, d, cr, o) {
    o = o || NONE;
    var me = this, n = o.seg || 3, P = [], i, j;
    cr = Math.min(cr == null ? 0.05 : cr, w * 0.499, d * 0.499);
    var b = Math.min(o.bev == null ? 0.025 : o.bev, cr * 0.92, h * 0.45);
    for (j = 0; j < 4; j++) {
      var ox = x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - cr), oz = z + (j < 2 ? 1 : -1) * (d / 2 - cr);
      for (i = 0; i <= n; i++) { var a = (j + i / n) * HALF; P.push([ox, oz, Math.cos(a), Math.sin(a)]); }
    }
    function pt(p, yy, inset) { return [p[0] + p[2] * (cr - inset), yy, p[1] + p[3] * (cr - inset)]; }
    for (i = 0; i < P.length; i++) {
      var p = P[i], q = P[(i + 1) % P.length], np = [p[2], 0, p[3]], nq = [q[2], 0, q[3]], yt = y + h;
      me.squad(pt(p, y, 0), np, pt(p, yt - b, 0), np, pt(q, yt - b, 0), nq, pt(q, y, 0), nq);
      if (b > 0) me.squad(pt(p, yt - b, 0), np, pt(p, yt, b), UP, pt(q, yt, b), UP, pt(q, yt - b, 0), nq);
      me.tri([x, yt, z], UP, pt(p, yt, b), UP, pt(q, yt, b), UP);
      if (o.rim !== false) me.seg(pt(p, yt, b), pt(q, yt, b));
      if (o.bot) me.tri([x, y, z], DOWN, pt(p, y, 0), DOWN, pt(q, y, 0), DOWN);
    }
    return this;
  };
  /* flat prism: outline pts [[u, v] …] (convex, or star-shaped about its centroid),
     depth along the local z. Place and turn it with at(). o: smooth (shade the wall as one curve) */
  mp.prism = function (pts, depth, o) {
    o = o || NONE;
    var me = this, n = pts.length, Z = depth / 2, cu = 0, cv = 0, i;
    for (i = 0; i < n; i++) { cu += pts[i][0]; cv += pts[i][1]; }
    cu /= n; cv /= n;
    function wn(i) {
      var p = pts[(i + n) % n], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1];
      var nn = unit([dy, -dx, 0]), mx = (p[0] + q[0]) / 2 - cu, my = (p[1] + q[1]) / 2 - cv;
      return nn[0] * mx + nn[1] * my < 0 ? [-nn[0], -nn[1], 0] : nn;
    }
    for (i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n], n0 = wn(i), na = n0, nb = n0;
      if (o.smooth) { var pr = wn(i - 1), nx = wn(i + 1); na = unit([n0[0] + pr[0], n0[1] + pr[1], 0]); nb = unit([n0[0] + nx[0], n0[1] + nx[1], 0]); }
      me.tri([cu, cv, Z], [0, 0, 1], [p[0], p[1], Z], [0, 0, 1], [q[0], q[1], Z], [0, 0, 1]);
      me.tri([cu, cv, -Z], [0, 0, -1], [p[0], p[1], -Z], [0, 0, -1], [q[0], q[1], -Z], [0, 0, -1]);
      me.squad([p[0], p[1], -Z], na, [p[0], p[1], Z], na, [q[0], q[1], Z], nb, [q[0], q[1], -Z], nb);
      if (o.rim !== false) { me.seg([p[0], p[1], Z], [q[0], q[1], Z]); me.seg([p[0], p[1], -Z], [q[0], q[1], -Z]); }
    }
    return this;
  };
  /* spur gear, axis z, a tooth centred on angle 0 (the convention of SAP3D.meshAngle).
     o: teeth, r (pitch radius), w, bore, back (false = open back, for gears on a plate), hub */
  mp.gear = function (x, y, z, o) {
    var me = this, N = o.teeth, r = o.r, w = o.w || 0.12, bore = o.bore == null ? r * 0.2 : o.bore, Z = w / 2;
    var m = 2 * r / N, ra = r + m * 0.92, rf = r - m * 1.12, pitch = TAU / N, P = [], i;
    for (i = 0; i < N; i++) { var c = i * pitch; P.push([c - pitch * 0.29, rf], [c - pitch * 0.115, ra], [c + pitch * 0.115, ra], [c + pitch * 0.29, rf]); }
    this.at([x, y, z], ZERO, function () {
      var n = P.length, F = [0, 0, 1], B = [0, 0, -1];
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, a0 = P[i][0], a1 = P[j][0] + (j === 0 ? TAU : 0), r0 = P[i][1], r1 = P[j][1];
        var p0 = [Math.cos(a0) * r0, Math.sin(a0) * r0], p1 = [Math.cos(a1) * r1, Math.sin(a1) * r1];
        var h0 = [Math.cos(a0) * bore, Math.sin(a0) * bore], h1 = [Math.cos(a1) * bore, Math.sin(a1) * bore];
        me.quad([h0[0], h0[1], Z], [p0[0], p0[1], Z], [p1[0], p1[1], Z], [h1[0], h1[1], Z], F);
        if (o.back !== false) me.quad([h0[0], h0[1], -Z], [p0[0], p0[1], -Z], [p1[0], p1[1], -Z], [h1[0], h1[1], -Z], B);
        var wn = unit([p1[1] - p0[1], -(p1[0] - p0[0]), 0]);
        if (wn[0] * (p0[0] + p1[0]) + wn[1] * (p0[1] + p1[1]) < 0) wn = [-wn[0], -wn[1], 0];
        me.quad([p0[0], p0[1], -Z], [p1[0], p1[1], -Z], [p1[0], p1[1], Z], [p0[0], p0[1], Z], wn);
        if (bore > 0 && o.hub === false) me.squad([h0[0], h0[1], -Z], [-Math.cos(a0), -Math.sin(a0), 0], [h0[0], h0[1], Z], [-Math.cos(a0), -Math.sin(a0), 0], [h1[0], h1[1], Z], [-Math.cos(a1), -Math.sin(a1), 0], [h1[0], h1[1], -Z], [-Math.cos(a1), -Math.sin(a1), 0]);
      }
      if (o.hub !== false) {   // boss, shaft end and an off-centre key so the turn reads ('plain': boss and key only)
        var hb = bore || 0.03;
        me.cyl(0, 0, Z + 0.012, Math.max(hb * 1.9, r * 0.3), 0.03, { ax: 'z', seg: 12, cap: 1 });
        if (o.hub !== 'plain') me.cyl(0, 0, Z + 0.035, hb, 0.03, { ax: 'z', seg: 8, cap: 1 });
        me.box(hb * 1.25, 0, Z + (o.hub === 'plain' ? 0.03 : 0.036), hb * 0.9, hb * 0.5, 0.02, 0);
      }
    });
    return this;
  };
  /* dome (half sphere) standing on y, and a full ball */
  mp.dome = function (x, y, z, r, o) {
    o = o || NONE;
    var me = this, n = o.seg || 10, rings = o.rings || 3, full = !!o.full, i, j;
    function p(u, v) { var a = u * TAU, b = v * (full ? PI : HALF); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }
    this.at([x, y, z], AXES[o.ax || 'y'], function () {
      var m = full ? rings * 2 : rings;
      for (i = 0; i < n; i++) for (j = 0; j < m; j++) {
        var a = p(i / n, j / m), b = p((i + 1) / n, j / m), c = p((i + 1) / n, (j + 1) / m), d = p(i / n, (j + 1) / m);
        me.squad([a[0] * r, a[1] * r, a[2] * r], a, [b[0] * r, b[1] * r, b[2] * r], b, [c[0] * r, c[1] * r, c[2] * r], c, [d[0] * r, d[1] * r, d[2] * r], d);
      }
    });
    return this;
  };
  mp.ball = function (x, y, z, r, o) { o = o || NONE; return this.dome(x, y, z, r, { seg: o.seg || 10, rings: o.rings || 3, full: true }); };
  /* square bar from point a to point b, t thick, open ends */
  mp.rod = function (a, b, t) {
    var d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), f = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], h = t / 2, me = this, i;
    var u = unit([d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]]);
    var v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], c = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    function p(e, q) { return [e[0] + (u[0] * q[0] + v[0] * q[1]) * h, e[1] + (u[1] * q[0] + v[1] * q[1]) * h, e[2] + (u[2] * q[0] + v[2] * q[1]) * h]; }
    for (i = 0; i < 4; i++) {
      var q0 = c[i], q1 = c[(i + 1) % 4], sx = q0[0] + q1[0], sy = q0[1] + q1[1];
      me.quad(p(a, q0), p(a, q1), p(b, q1), p(b, q0), unit([u[0] * sx + v[0] * sy, u[1] * sx + v[1] * sy, u[2] * sx + v[2] * sy]));
    }
    return this;
  };
  /* hex head. ax = the way it faces */
  mp.bolt = function (x, y, z, ax, r) { r = r || 0.022; return this.cyl(x, y, z, r, r * 0.9, { ax: ax || 'y', seg: 6, flat: true, cap: 1, bev: 0 }); };
  /* 5 × 7 engraving, flat quads on the local xy plane facing +z, centred on x y z.
     hgt = cap height. o: rot, align ('l' 'c' 'r'). A–Z 0–9 - _ / . % + : = < > only. */
  var FONT = {}, GLYPHS = 'A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W11111115151B11 X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010204081F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C -0000001F000000 _0000000000001F /01010204081010 .00000000000C0C %18190204081303 +0004041F040400 :000C0C000C0C00 =00001F001F0000 <02040810080402 >08040201020408 *0004150E150400 #0A0A1F0A1F0A0A';
  GLYPHS.split(' ').forEach(function (g) {
    var rows = [], i;
    for (i = 0; i < 7; i++) rows.push(parseInt(g.substr(1 + i * 2, 2), 16));
    FONT[g.charAt(0)] = rows;
  });
  mp.text = function (str, x, y, z, hgt, o) {
    o = o || NONE;
    var me = this, s = hgt / 7, n, x0;
    str = String(str == null ? '' : str).toUpperCase();
    n = str.length;
    x0 = o.align === 'l' ? 0 : o.align === 'r' ? -(n * 6 - 1) * s : -(n * 6 - 1) * s / 2;
    this.at([x, y, z], o.rot || ZERO, function () {
      for (var ci = 0; ci < n; ci++) {
        var g = FONT[str.charAt(ci)];
        if (!g) continue;
        for (var row = 0; row < 7; row++) {
          var bits = g[row], col = 0;
          while (col < 5) {
            if (!(bits & (16 >> col))) { col++; continue; }
            var c0 = col;
            while (col < 5 && (bits & (16 >> col))) col++;
            var xl = x0 + (ci * 6 + c0) * s, xr = x0 + (ci * 6 + col) * s, yt = (3.5 - row) * s, yb = yt - s;
            me.quad([xl, yb, 0], [xr, yb, 0], [xr, yt, 0], [xl, yt, 0], [0, 0, 1]);
          }
        }
      }
    });
    return this;
  };
  mp.done = function () {
    var t = this.t, r = 0, i, d;
    for (i = 0; i < t.length; i += 6) { d = t[i] * t[i] + t[i + 1] * t[i + 1] + t[i + 2] * t[i + 2]; if (d > r) r = d; }
    return { tri: new Float32Array(t), edge: new Float32Array(this.e), r: Math.sqrt(r) };
  };

  /* geometry that every instance shares (tokens, lamps): built once per page */
  var CACHE = {};
  function cached(key, fn) { var g = CACHE[key]; if (!g) { var m = new Mesh(); fn(m); g = CACHE[key] = m.done(); } return g; }

  /* lamp colours: a lit lamp is its own light, so these are not page tokens */
  var OFF = 'steelDark', GREEN = [0.24, 1.0, 0.52], RED = [1.2, 0.25, 0.2], AMBER = [1.2, 0.7, 0.12], BLUE = 'signal';
  function light(n, col, v) {
    if (!n) return;
    if (v > 0.02) { n.color = col; n.glowColor = col; n.glow = n.glowTo = v > 1 ? 1 : v; }
    else { n.color = OFF; n.glow = n.glowTo = 0; }
  }
  function shine(n, v) { if (n) n.glow = n.glowTo = v < 0 ? 0 : v > 1 ? 1 : v; }

  /* per build: meshes by (parent, finish), groups, lamps; flush() makes the nodes */
  function kit(ctx) {
    var view = ctx.view, root = ctx.root, items = [];
    var K = {
      view: view, root: root, accents: [], band: null, bc: [0.02, 0.1, 0.3], gv: 0, pv: 0, cr: 0, lt: null, beacon: null, live: true,
      ph: root && root.pos ? root.pos[0] * 0.8 + root.pos[2] * 0.5 : 0,
      m: function (color, parent, o) {
        parent = parent || root;
        if (!o) for (var i = 0; i < items.length; i++) if (items[i].parent === parent && items[i].color === color && !items[i].o) return items[i].mesh;
        var it = { mesh: new Mesh(), parent: parent, color: color, o: o || null };
        items.push(it);
        return it.mesh;
      },
      grp: function (pos, rot, parent) { return view.group({ pos: pos || [0, 0, 0], rot: rot || [0, 0, 0], parent: parent || root }); },
      /* a node of its own from shared geometry */
      own: function (geo, color, pos, parent, o) {
        var q = { parent: parent || root, pos: pos || [0, 0, 0], color: color, edge: geo.edge.length ? 'edge' : false }, k;
        if (o) for (k in o) q[k] = o[k];
        return view.add(geo, q);
      },
      /* status lamp: collar in the static mesh, dome as its own node */
      lamp: function (x, y, z, r, ax, parent) {
        r = r || 0.05; ax = ax || 'y';
        K.m('steelDark', parent).cyl(x, y, z, r * 1.3, 0.03, { ax: ax, seg: 10 });
        var d = ax === 'z' ? [0, 0, 0.015] : ax === 'x' ? [0.015, 0, 0] : [0, 0.015, 0];
        return K.own(cached('dome' + r + ax, function (m) { m.dome(0, 0, 0, r, { ax: ax, seg: 10, rings: 3 }); }), OFF, [x + d[0], y + d[1], z + d[2]], parent, { cast: false, rough: 0.2 });
      },
      flush: function () {
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          if (!it.mesh.t.length) continue;
          var q = { parent: it.parent, color: it.color, edge: it.mesh.e.length ? 'edge' : false }, k;
          if (it.o) for (k in it.o) q[k] = it.o[k];
          it.mesh.node = view.add(it.mesh.done(), q);
          it.mesh.t = it.mesh.e = null;
          if (it.parent === root && !it.o && (it.color === 'navy' || it.color === 'brass')) K.accents.push(it.mesh.node);
        }
        return K;
      },
      /* the light lines round the foot and the shoulder of a station: the page's signal colour, dim to lamp-bright */
      lit: function (v) {
        var b = K.band, g = view.pal && view.pal.signal, c = K.bc, m = 0.3 + 1.3 * v;
        if (!b) return;
        if (g) { c[0] = g[0] * m; c[1] = g[1] * m; c[2] = g[2] * m; }
        b.glow = b.glowTo = v;
      },
      /* the beacon: what the act says (blue working, green done, amber, red). OFF = waiting */
      status: function (col, v) { light(K.beacon, col, v); },
      /* the acts of a part, wrapped so the kit knows when the station is waiting (rest, or k = 0) */
      wrap: function (acts) {
        Object.keys(acts).forEach(function (n) {
          var a = acts[n], run = a.run, rest = n === 'rest';
          a.run = function (k) { K.live = rest || !(k > 0); return run(k); };
        });
        return acts;
      },
      /* a slow turn that advances only while the station waits: pose() adds K.cr to a shaft angle,
         idle() calls this every frame. During an act it stands still, so the act stays a function of k. */
      creep: function (t, rate) {
        var dt = K.lt == null ? 0 : t - K.lt;
        K.lt = t;
        if (K.live && dt > 0 && dt < 0.5) K.cr += dt * rate;
        return K.cr;
      },
      /* glow(v) of a part: the band lights and the accents warm up while it is the active station */
      glow: function (v) {
        K.gv = v;
        for (var i = 0; i < K.accents.length; i++) shine(K.accents[i], v * 0.5);
        K.lit(v > K.pv ? v : K.pv);
      },
      /* idle(t) of a part: a pulse of light travels down the line through every band, and the beacon of a
         waiting station blips now and then */
      idle: function (t) {
        var w = Math.sin(t * 1.5 - K.ph);
        K.pv = 0.12 + (w > 0 ? 0.36 * w * w : 0);
        K.lit(K.gv > K.pv ? K.gv : K.pv);
        if (K.live && K.beacon) { var u = t * 0.36 - K.ph * 0.11; u -= Math.floor(u); light(K.beacon, BLUE, u < 0.06 ? 0.6 : 0); }
      }
    };
    return K;
  }

  /* timing helpers: every act is written as f(k), k 0..1 */
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(k, a, b) { return cl((k - a) / (b - a)); }
  function ss(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function eo(x) { x = 1 - cl(x); return 1 - x * x * x; }
  function ei(x) { x = cl(x); return x * x; }
  function back(x) { x = cl(x) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; }
  function swing(x, turns, damp) { return Math.sin(x * TAU * turns) * Math.exp(-x * damp) * (1 - x); }
  function bump(k, a, b) { return k <= a || k >= b ? 0 : Math.sin((k - a) / (b - a) * PI); }
  function blink(k, n) { return Math.sin(k * TAU * n) > 0 ? 1 : 0; }
  function int(v, lo, hi, dflt) { v = v == null || isNaN(v) ? dflt : Math.round(+v); return v < lo ? lo : v > hi ? hi : v; }
  function meshAngle(th, nA, nB, dir) { dir = dir || 0; return dir + PI - PI / nB - (th - dir) * nA / nB; }
  function rng(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  /* ============================ end of the kit ============================ */

  var PARTS = {}, TOKENS = {}, TRACKS = {};
  function num(v, lo, hi, dflt) { v = v == null || isNaN(v) ? dflt : +v; return v < lo ? lo : v > hi ? hi : v; }

  /* finishes of this shop. Painted steel and rubber are their own colour in both themes (as lamps are) */
  var YELLOW = [0.97, 0.66, 0.05], ORANGE = [1.05, 0.38, 0.05], RUBBER = [0.06, 0.07, 0.085], GLASS = [0.08, 0.12, 0.18], TAIL = [0.72, 0.08, 0.06], HEAD = [1.1, 1.06, 0.92], FLAG = [1.0, 0.56, 0.08];
  var ENAMEL = { rough: 0.34, metal: 0 }, MATT = { rough: 0.62, metal: 0 }, GLOSS = { rough: 0.14, metal: 0 }, PAINT = { rough: 0.7, metal: 0, cast: false };

  /* engraved plate on a face that looks along +z: dark plate, pale lettering, four rivets */
  function plate(K, txt, x, y, z, w, h, max) {
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  function lab(opt, word) { var l = opt.label == null ? opt.name : opt.label; return l == null ? word : l; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* The stand of every station: levelling feet, kick, cast body, the roller lane the product rides at DECK
     height, a hazard strip and an engraved plate on the front, a control pod with the beacon on a front
     corner, the light band round the foot. o.x0 / o.x1 shorten the body (the lane keeps its full 1.6 and
     overhangs), o.pod = -1 puts the pod on the left. Mechanisms mount on the body top (y 0.5) behind the
     lane (z < -0.34). */
  function stand(K, o) {
    o = o || NONE;
    var x0 = o.x0 == null ? -0.75 : o.x0, x1 = o.x1 == null ? 0.75 : o.x1, w = x1 - x0, xc = (x0 + x1) / 2, ps = o.pod || 1;
    var z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2, px = ps > 0 ? x1 - 0.15 : x0 + 0.15;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), yl = K.m(YELLOW, null, ENAMEL), i, x;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = xc + c[0] * (w / 2 - 0.13), fz = zc + c[1] * (d / 2 - 0.13);
      dk.cyl(fx, 0.02, fz, 0.075, 0.04, { seg: 6, cap: 1 });
      st.cyl(fx, 0.07, fz, 0.026, 0.07, { seg: 6, cap: 0 });
    });
    dk.box(xc, 0.125, zc, w - 0.1, 0.07, d - 0.1, 0);
    st.slab(xc, 0.16, zc, w, 0.34, d, 0.07, { bev: 0.03 });
    dk.box(0, 0.525, 0, 1.6, 0.07, 0.68, 0.012);
    for (x = -0.72; x < 0.74; x += 0.16) st.cyl(x, 0.57, 0, 0.03, 0.56, { ax: 'z', seg: 8, cap: 0 });
    [-1, 1].forEach(function (s) {
      st.box(0, 0.605, s * 0.31, 1.6, 0.09, 0.035, 0.01, true);
      for (i = -1; i <= 1; i++) br.bolt(i * 0.6, 0.655, s * 0.31, 'y', 0.013);
    });
    yl.box(xc, 0.275, z1 + 0.004, w - 0.2, 0.05, 0.01, 0);
    for (x = x0 + 0.18; x < x1 - 0.15; x += 0.14) dk.at([x, 0.275, z1 + 0.0095], [0, 0, 0.6], function (m) { m.box(0, 0, 0, 0.03, 0.058, 0.004, 0); });
    if (o.label) plate(K, o.label, xc + (ps > 0 ? -0.04 : 0.04), 0.385, z1, Math.min(0.84, w - 0.36), 0.13);
    dk.box(px, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(px - 0.05, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    st.cyl(px + 0.05, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(px + 0.05, 0.655, 0.42, 0.05);
    K.band = K.own(cached('footBand' + x0 + '_' + x1, function (m) {
      [[0.2, 0.05], [0.462, 0.018]].forEach(function (b) {
        m.box(xc, b[0], z1 + 0.003, w - 0.16, b[1], 0.012, 0); m.box(xc, b[0], z0 - 0.003, w - 0.16, b[1], 0.012, 0);
        m.box(x1 + 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0); m.box(x0 - 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0);
      });
    }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
    K.lit(0);
    return K.beacon;
  }

  /* a spare drive unit, simplified, for the rack shelves (m = steel mesh, q = dark mesh, both in the shelf frame) */
  function spare(m, q, x) {
    m.cyl(x - 0.02, 0.15, 0, 0.1, 0.24, { ax: 'x', seg: 10 });
    m.cyl(x + 0.13, 0.15, 0.01, 0.115, 0.07, { ax: 'x', seg: 10 });
    q.box(x - 0.02, 0.262, 0, 0.22, 0.04, 0.18, 0.008);
    q.box(x - 0.1, 0.04, 0, 0.05, 0.03, 0.22, 0); q.box(x + 0.1, 0.04, 0, 0.05, 0.03, 0.22, 0);
  }

  /* ------------------------------------------------------------------ rack */
  PARTS.rack = {
    size: [1.6, 1.9, 1.6],
    acts: ['rest', 'present', 'confirm', 'empty', 'block'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), yl = K.m(YELLOW, null, ENAMEL);
      stand(K, { x1: 0.45, pod: -1, label: lab(opt, 'FPDU RACK') });
      /* the pick end overhangs the body: an assist device slides its base under it */
      [-1, 1].forEach(function (s) { st.at([0.45, 0.49, s * 0.3], ZERO, function (m) { m.prism([[0, 0], [0.33, 0], [0, -0.2]], 0.03); }); });
      /* flow rack behind the lane: four uprights, two sloping roller shelves, spare units */
      [[-0.66, -0.4], [0.36, -0.4], [-0.66, -0.72], [0.36, -0.72]].forEach(function (p) { yl.box(p[0], 1.14, p[1], 0.06, 1.28, 0.06, 0.012); dk.box(p[0], 0.51, p[1], 0.12, 0.02, 0.12, 0); });
      [-0.4, -0.72].forEach(function (z) { yl.box(-0.15, 1.76, z, 1.1, 0.05, 0.05, 0.01); });
      [-0.66, 0.36].forEach(function (x) { yl.box(x, 1.76, -0.56, 0.05, 0.05, 0.32, 0.01); });
      [0.9, 1.34].forEach(function (y, j) {
        var fr = [-0.15, y, -0.56], tilt = [0.16, 0, 0];
        st.at(fr, tilt, function (m) {
          m.box(0, 0, 0, 1.0, 0.03, 0.4, 0.006, true);
          for (var x = -0.42; x <= 0.43; x += 0.14) m.cyl(x, 0.022, 0, 0.018, 0.36, { ax: 'z', seg: 6, cap: 0 });
          m.box(0, 0.04, 0.19, 1.0, 0.05, 0.02, 0);
        });
        st.at([fr[0], y + 0.03, fr[2]], tilt, function (m) { dk.at([fr[0], y + 0.03, fr[2]], tilt, function (q) { spare(m, q, -0.26); if (!j) spare(m, q, 0.22); }); });
      });
      /* part-detect sensor at the pick end, pusher on a rail behind the lane, the no-part flag */
      dk.box(0.36, 0.76, -0.36, 0.06, 0.05, 0.12, 0.01);
      br.cyl(0.36, 0.76, -0.29, 0.016, 0.03, { ax: 'z', seg: 8, cap: 1 });
      var sense = K.lamp(0.36, 0.795, -0.36, 0.035);
      st.cyl(-0.1, 0.74, -0.36, 0.02, 0.92, { ax: 'x', seg: 8 });
      dk.box(-0.58, 0.7, -0.36, 0.05, 0.14, 0.07, 0.01); dk.box(0.28, 0.7, -0.36, 0.05, 0.14, 0.07, 0.01);
      var push = K.grp(), pm = K.m('brass', push);
      pm.box(-0.46, 0.74, -0.36, 0.1, 0.09, 0.09, 0.014);
      pm.box(-0.46, 0.7, -0.2, 0.035, 0.05, 0.28, 0.008);
      var flag = K.grp([0.08, 0.66, -0.37], [-1.45, 0, 0]), fm = K.m(FLAG, flag, ENAMEL);
      fm.box(0, 0.1, 0, 0.17, 0.13, 0.012, 0.004); fm.box(0, 0.02, 0, 0.02, 0.05, 0.012, 0);
      K.flush();
      function pose(p, fl, sc, sv, lc, lv) {
        push.pos[0] = p * 0.2;
        flag.rot[0] = -1.45 * (1 - fl);
        light(sense, sc, sv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, OFF, 0); } },
        /* the pusher brings the unit to the pick position, the sensor sees it */
        present: { dur: 1.5, run: function (k) {
          pose(k <= 0 ? 0 : bump(k, 0.06, 0.7), 0, k < 0.45 ? BLUE : GREEN, k <= 0 ? 0 : 1, k < 0.45 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        confirm: { dur: 1.2, run: function (k) {
          var f = k <= 0 ? 0 : k < 0.7 ? blink(k / 0.7, 2) : 1;
          pose(0, 0, GREEN, f, GREEN, k <= 0 ? 0 : 1);
        } },
        /* nothing at the pick point: the pusher strokes on air and the flag comes up */
        empty: { dur: 1.8, run: function (k) {
          pose(k <= 0 ? 0 : bump(k, 0.05, 0.4) * 1.5, k <= 0 ? 0 : back(seg(k, 0.4, 0.62)), AMBER, k <= 0 ? 0 : k < 0.4 ? 0 : 0.6, AMBER, k <= 0 ? 0 : k < 0.75 ? blink(k, 6) : 1);
        } },
        /* the sensor does not confirm: no lift is released */
        block: { dur: 1.8, run: function (k) {
          pose(k <= 0 ? 0 : 0.12 * swing(seg(k, 0.05, 0.6), 5, 2), 0, RED, k <= 0 ? 0 : k < 0.75 ? blink(k, 7) : 1, RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) light(sense, BLUE, 0.25 + 0.2 * Math.sin(t * 1.7 + K.ph)); } };
    }
  };

  /* ------------------------------------------------------------------ dock */
  PARTS.dock = {
    size: [1.6, 2.15, 1.6],
    acts: ['rest', 'load', 'late'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), yl = K.m(YELLOW, null, ENAMEL), i;
      stand(K, { label: lab(opt, 'KITTING') });
      /* portal with a roll-up door; the kit shelves stand behind it */
      [-0.66, 0.66].forEach(function (x) { yl.box(x, 1.12, -0.5, 0.07, 1.24, 0.07, 0.012); dk.box(x, 0.51, -0.5, 0.13, 0.02, 0.13, 0); });
      dk.slab(0, 1.66, -0.54, 1.46, 0.2, 0.22, 0.05, { bev: 0.02 });
      dk.box(0, 1.1, -0.745, 1.3, 1.16, 0.02, 0);
      [0.53, 0.96, 1.3].forEach(function (y, j) {
        st.box(0, y - 0.015, -0.64, 1.22, 0.03, 0.2, 0.004);
        for (i = 0; i < 3; i++) if ((i + j) % 4 !== 3) nv.box(-0.38 + i * 0.38, y + 0.085, -0.64, 0.3, 0.17, 0.17, 0.02);
      });
      var door = K.own(cached('dockDoor', function (m) { for (var j = 0; j < 11; j++) m.box(0, -0.05 - j * 0.1, 0, 1.24, 0.09, 0.022, 0.005); m.box(0, -1.13, 0, 1.24, 0.05, 0.04, 0.01); }), 'steel', [0, 1.68, -0.5]);
      /* takt clock on the header: the last quarter of the dial is the late zone */
      var CX = 0.45, CYy = 1.97, CZ = -0.5;
      dk.cyl(CX, CYy, CZ, 0.175, 0.06, { ax: 'z', seg: 20 });
      K.m('paper').cyl(CX, CYy, CZ + 0.033, 0.15, 0.006, { ax: 'z', seg: 20, cap: 1, bev: 0 });
      K.own(cached('dockLate', function (m) { m.prism([[0, 0]].concat(arc(0, 0, 0.14, HALF, PI, 6)), 0.004, { rim: false }); }), TAIL, [CX, CYy, CZ + 0.039], null, { cast: false, rough: 0.6, metal: 0 });
      for (i = 0; i < 12; i++) dk.at([CX, CYy, CZ + 0.04], [0, 0, i * TAU / 12], function (m) { m.box(0, 0.125, 0, 0.01, 0.03, 0.004, 0); });
      br.cyl(CX, CYy, CZ + 0.05, 0.022, 0.02, { ax: 'z', seg: 8, cap: 1 });
      var hand = K.grp([CX, CYy, CZ + 0.046]), hm = K.m('steelDark', hand);
      hm.prism([[-0.012, -0.03], [0.012, -0.03], [0.004, 0.125], [-0.004, 0.125]], 0.006, { rim: false });
      K.flush();
      function pose(open, turn, lc, lv) {
        door.scale[1] = 1 - 0.86 * open;
        hand.rot[2] = -turn * TAU - K.cr;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0); } },
        /* the door rolls up, the kit is released */
        load: { dur: 1.8, run: function (k) { pose(k <= 0 ? 0 : ss(seg(k, 0.08, 0.6)), 0, k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* the hand runs into the late zone and the door stays shut */
        late: { dur: 2.2, run: function (k) {
          pose(k <= 0 ? 0 : 0.03 * bump(k, 0.55, 0.75), k <= 0 ? 0 : 0.86 * ss(seg(k, 0.04, 0.6)), AMBER, k <= 0 ? 0 : k < 0.45 ? 0 : k < 0.85 ? blink(k, 7) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.2), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); K.creep(t, 0.35); if (K.live) hand.rot[2] = -K.cr; } };
    }
  };

  /* ----------------------------------------------------------------- gauge */
  PARTS.gauge = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'over', 'relief', 'rated'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
      var MAX = num(opt.max, 5, 99, 25), VAL = num(opt.value, 0, MAX, 16.5), LIM = num(opt.limit, 0, MAX, 15), RATED = num(opt.rated, 0, MAX, 18);
      var CY = 1.42, CZ = -0.5, R = 0.44, A0 = 1.25 * PI, SW = 1.5 * PI, ZF = CZ + 0.04;
      function ang(v) { return A0 - cl(v / MAX) * SW; }
      stand(K, { label: lab(opt, 'LOAD CHECK') });
      st.slab(0, 0.5, -0.56, 0.36, 0.52, 0.3, 0.06, { bev: 0.025 });
      dk.box(0, 0.76, -0.405, 0.22, 0.3, 0.012, 0.004);
      dk.cyl(0, CY, CZ - 0.05, R + 0.05, 0.17, { ax: 'z', seg: 28 });
      K.m('paper').cyl(0, CY, ZF - 0.004, R, 0.006, { ax: 'z', seg: 28, cap: 1, bev: 0 });
      st.tube(0, CY, ZF, R + 0.05, R - 0.006, 0.03, { ax: 'z', seg: 28 });
      for (i = 0; i <= MAX; i++) (function (v) {
        var five = v % 5 === 0, len = five ? 0.075 : 0.035;
        dk.at([0, CY, ZF + 0.001], [0, 0, ang(v) - HALF], function (m) { m.box(0, R - 0.035 - len / 2, 0, five ? 0.014 : 0.007, len, 0.003, 0); });
        if (five) dk.text(String(v), Math.cos(ang(v)) * (R - 0.175), CY + Math.sin(ang(v)) * (R - 0.175), ZF + 0.001, 0.058);
      })(i);
      dk.text('KG', 0, CY - 0.17, ZF + 0.001, 0.05);
      /* the zone above the limit, the limit mark and the mark of the rated load */
      var zone = K.own(cached('gaugeZone' + MAX + '_' + LIM, function (m) { m.tube(0, 0, 0, R - 0.008, R - 0.03, 0.003, { ax: 'z', seg: 18, bev: 0, inner: false, arc: (ang(LIM) - ang(MAX)) / TAU, a0: -ang(LIM) }); }), TAIL, [0, CY, ZF + 0.002], null, { cast: false, rough: 0.5, metal: 0 });
      var mark = cached('gaugeMark', function (m) { m.prism([[-0.03, R + 0.075], [0.03, R + 0.075], [0, R + 0.012]], 0.02, { rim: false }); });
      var limit = K.own(mark, TAIL, [0, CY, ZF + 0.012], null, { rot: [0, 0, ang(LIM) - HALF], cast: false });
      var rated = K.own(mark, 'steel', [0, CY, ZF + 0.012], null, { rot: [0, 0, ang(RATED) - HALF], cast: false });
      dk.cyl(0, CY, ZF + 0.022, 0.05, 0.03, { ax: 'z', seg: 12, cap: 1 });
      var needle = K.grp([0, CY, ZF + 0.014], [0, 0, ang(0) - HALF]), nm = K.m('brass', needle);
      nm.prism([[-0.018, -0.07], [0.018, -0.07], [0.005, R - 0.075], [-0.005, R - 0.075]], 0.008, { rim: false });
      /* the weigh plate in the lane */
      var pan = K.own(cached('gaugePan', function (m) { m.box(0, 0, 0, 0.56, 0.02, 0.5, 0.006, true); }), 'steel', [0, 0.59, 0]);
      K.flush();
      function pose(v, sink, zv, rv, lc, lv) {
        needle.rot[2] = ang(v) - HALF;
        pan.pos[1] = 0.59 - 0.014 * sink;
        zone.color = zv > 0.02 ? RED : TAIL; zone.glowColor = RED; shine(zone, zv);
        limit.color = zv > 0.02 ? RED : TAIL; limit.glowColor = RED; shine(limit, zv);
        rated.color = rv > 0.02 ? GREEN : 'steel'; rated.glowColor = GREEN; shine(rated, rv);
        K.status(lc, lv);
        return sink;
      }
      var ride = { y: 0 };
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, OFF, 0); } },
        /* the needle swings past the limit mark and the zone lights red */
        over: { dur: 1.9, run: function (k) {
          var v = k <= 0 ? 0 : VAL * eo(seg(k, 0.06, 0.42)) + 1.3 * swing(seg(k, 0.42, 1), 3, 4), hot = VAL > LIM;
          ride.y = -0.014 * pose(v, k <= 0 ? 0 : eo(seg(k, 0.04, 0.3)), k < 0.4 || !hot ? 0 : k < 0.85 ? 0.35 + 0.65 * blink(k, 6) : 1, 0, hot ? RED : GREEN, k <= 0 ? 0 : k < 0.4 ? 0 : 1);
          return ride;
        } },
        /* continues from over: the load comes off, the needle falls back to zero */
        relief: { dur: 1.8, run: function (k) {
          var e = ss(seg(k, 0.1, 0.62));
          ride.y = -0.014 * pose(VAL * (1 - e), 1 - e, (1 - e) * (VAL > LIM ? 1 : 0), 0, k < 0.62 ? BLUE : GREEN, 1);
          return ride;
        } },
        /* the needle stops under the mark of the rated load, which lights green */
        rated: { dur: 1.9, run: function (k) {
          var v = k <= 0 ? 0 : VAL * eo(seg(k, 0.06, 0.42)) + 0.8 * swing(seg(k, 0.42, 1), 2, 5), ok = RATED >= VAL;
          ride.y = -0.014 * pose(v, k <= 0 ? 0 : eo(seg(k, 0.04, 0.3)), ok ? 0 : seg(k, 0.4, 0.5), k < 0.42 ? 0 : ok ? 0.55 + 0.45 * Math.cos(seg(k, 0.42, 1) * TAU * 2) : 0, k < 0.42 ? BLUE : ok ? GREEN : RED, k <= 0 ? 0 : 1);
          return ride;
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.98), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) needle.rot[2] = ang(0.25 + 0.25 * Math.sin(t * 2.3 + K.ph)) - HALF; } };
    }
  };

  /* ----------------------------------------------------------------- bench */
  PARTS.bench = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'fetch', 'fit', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), yl = K.m(YELLOW, null, ENAMEL);
      var T0 = 1.2, T1 = 0.94;
      stand(K, { label: lab(opt, 'SUB-ASSY') });
      /* table behind the lane with a rail for the wheel-tool dolly */
      st.box(0, 0.6, -0.56, 1.42, 0.04, 0.36, 0.01, true);
      [-0.62, 0.62].forEach(function (x) { dk.box(x, 0.54, -0.56, 0.05, 0.09, 0.3, 0); });
      dk.box(0, 0.626, -0.47, 1.3, 0.012, 0.03, 0); dk.box(0, 0.626, -0.65, 1.3, 0.012, 0.03, 0);
      /* jib with a spring balancer over the work point */
      yl.box(-0.68, 1.2, -0.72, 0.07, 1.4, 0.07, 0.012); dk.box(-0.68, 0.51, -0.72, 0.14, 0.02, 0.14, 0);
      yl.rod([-0.68, 1.87, -0.72], [0.05, 1.87, 0.05], 0.06);
      yl.rod([-0.68, 1.5, -0.72], [-0.3, 1.85, -0.34], 0.035);
      dk.cyl(0, 1.79, 0, 0.085, 0.06, { ax: 'z', seg: 14 });
      br.cyl(0, 1.79, 0.035, 0.03, 0.012, { ax: 'z', seg: 8, cap: 1 });
      var cable = K.own(cached('unitCable', function (m) { m.cyl(0, -0.5, 0, 0.008, 1, { seg: 5, cap: 0, bev: 0 }); }), 'steelDark', [0, 1.72, 0], null, { cast: false });
      /* the DC tool: body, grip, and a socket that turns */
      var tool = K.grp([0, T0, 0]), tn = K.m('navy', tool), td = K.m('steelDark', tool);
      tn.cyl(0, 0.2, 0, 0.042, 0.2, { seg: 12 });
      td.cyl(0, 0.325, 0, 0.034, 0.05, { seg: 10 });
      td.box(0.075, 0.23, 0, 0.11, 0.05, 0.045, 0.012);
      td.cyl(0, 0.075, 0, 0.022, 0.06, { seg: 8, cap: 0 });
      var sock = K.own(cached('toolSocket', function (m) { m.cyl(0, 0.025, 0, 0.032, 0.05, { seg: 6, flat: true }); m.box(0.02, 0.052, 0, 0.02, 0.006, 0.012, 0); }), 'brass', null, tool);
      /* the wheel-tool dolly on its rail: tray, handle, wheels, tools */
      var cart = K.grp([0.4, 0, 0]), cy = K.m(YELLOW, cart, ENAMEL), cd = K.m('steelDark', cart), cs = K.m('steel', cart), cb = K.m('brass', cart);
      cy.box(0, 0.72, -0.56, 0.36, 0.035, 0.27, 0.008, true);
      cy.box(0, 0.85, -0.56, 0.36, 0.03, 0.27, 0.008, true);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
        cs.box(c[0] * 0.165, 0.79, -0.56 + c[1] * 0.12, 0.022, 0.17, 0.022, 0);
        cd.cyl(c[0] * 0.13, 0.667, -0.56 + c[1] * 0.09, 0.035, 0.03, { ax: 'z', seg: 10 });
      });
      cs.rod([0.165, 0.86, -0.68], [0.23, 1.04, -0.68], 0.02); cs.rod([0.165, 0.86, -0.44], [0.23, 1.04, -0.44], 0.02);
      cd.cyl(0.23, 1.04, -0.56, 0.016, 0.28, { ax: 'z', seg: 8 });
      cb.cyl(-0.09, 0.895, -0.5, 0.03, 0.06, { seg: 6, flat: true }); cb.cyl(-0.01, 0.885, -0.5, 0.024, 0.04, { seg: 6, flat: true });
      cd.box(-0.06, 0.89, -0.63, 0.2, 0.05, 0.08, 0.008);
      cs.cyl(0.08, 0.89, -0.52, 0.026, 0.16, { ax: 'z', seg: 8 });
      K.flush();
      function pose(cx, down, spin, lc, lv) {
        cart.pos[0] = cx;
        tool.pos[1] = T0 - (T0 - T1) * down;
        cable.scale[1] = 1.72 - tool.pos[1] - 0.34;
        sock.rot[1] = spin;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0.4, 0, 0, OFF, 0); } },
        /* the dolly is fetched along its rail and walked back: the walk */
        fetch: { dur: 2.8, run: function (k) {
          var u = k <= 0 ? 0 : k < 0.5 ? ss(seg(k, 0.04, 0.44)) : 1 - ss(seg(k, 0.54, 0.94));
          pose(0.4 - 0.8 * u, 0, 0, k < 0.94 ? AMBER : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the tool comes down on its balancer, the socket runs, the tool goes up */
        fit: { dur: 2.0, run: function (k) {
          var d = k <= 0 ? 0 : k < 0.5 ? ss(seg(k, 0.05, 0.3)) : 1 - ss(seg(k, 0.74, 0.96));
          pose(0.4, d, k <= 0 ? 0 : ss(seg(k, 0.3, 0.74)) * TAU * 3, k < 0.74 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the socket stalls after half a turn: red */
        miss: { dur: 2.0, run: function (k) {
          var d = k <= 0 ? 0 : k < 0.5 ? ss(seg(k, 0.05, 0.3)) : 1 - ss(seg(k, 0.8, 0.97));
          pose(0.4, d, k <= 0 ? 0 : eo(seg(k, 0.3, 0.42)) * 2.2 + 0.25 * swing(seg(k, 0.42, 0.8), 6, 2), k < 0.42 ? BLUE : RED, k <= 0 ? 0 : k < 0.42 ? 1 : k < 0.85 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.98), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) { tool.pos[1] = T0 + 0.012 * Math.sin(t * 1.3 + K.ph); cable.scale[1] = 1.72 - tool.pos[1] - 0.34; } } };
    }
  };

  /* ----------------------------------------------------------------- board */
  PARTS.board = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'score', 'select', 'flag', 'drop'].concat(['select1', 'select2', 'select3', 'select4', 'select5', 'select6', 'select7', 'select8']),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), yl = K.m(YELLOW, null, ENAMEL), i;
      var vals = (opt.values && opt.values.length ? opt.values : [15, 14, 17, 14, 15, 15, 13, 13]).slice(0, 8).map(Number), n = vals.length;
      var to = opt.to && opt.to.length ? vals.map(function (v, j) { return opt.to[j] == null ? v : +opt.to[j]; }) : vals;
      var LIM = opt.limit == null ? null : +opt.limit, best = 0;
      for (i = 1; i < n; i++) if (vals[i] > vals[best]) best = i;
      var pick = int(opt.pick, 1, n, best + 1) - 1, top = Math.max.apply(null, vals.concat(to, LIM == null ? [] : [LIM]));
      var MAX = num(opt.max, top, 1e6, top * 1.12), BASE = num(opt.base, 0, top * 0.9, 0), Y0 = 0.8, H = 1.02, ZB = -0.56, W = 1.2, pitch = W / n, bw = Math.min(0.2, pitch * 0.62);
      function hgt(v) { return Math.max(0.012, H * cl((v - BASE) / (MAX - BASE))); }
      stand(K, { label: lab(opt, 'SQCDE') });
      [-0.7, 0.7].forEach(function (x) { yl.box(x, 1.26, ZB, 0.07, 1.52, 0.07, 0.012); dk.box(x, 0.51, ZB, 0.14, 0.02, 0.14, 0); });
      yl.box(0, 2.0, ZB, 1.5, 0.08, 0.09, 0.015);
      dk.box(0, 1.31, ZB - 0.02, 1.34, 1.3, 0.03, 0.006);
      dk.box(0, 0.74, ZB + 0.02, 1.34, 0.1, 0.05, 0.01);
      for (i = 1; i <= 4; i++) st.box(0, Y0 + H * i / 4, ZB - 0.002, 1.26, 0.006, 0.004, 0);
      st.text(String(opt.head == null ? lab(opt, 'SQCDE') : opt.head).slice(0, 12), 0, 2.0, ZB + 0.0455, 0.042);
      var bars = [], geo = cached('boardBar' + bw.toFixed(3), function (m) { m.box(0, 0.5, 0, bw, 1, 0.05, 0); });
      for (i = 0; i < n; i++) {
        var x = -W / 2 + pitch * (i + 0.5);
        bars.push(K.own(geo, 'navy', [x, Y0, ZB + 0.025], null, { scale: [1, hgt(vals[i]), 1] }));
        st.text(String(opt.names && opt.names[i] != null ? opt.names[i] : vals[i]).slice(0, 4), x, 0.74, ZB + 0.0455, Math.min(0.05, pitch * 0.2));
      }
      var line = LIM == null ? null : K.own(cached('boardLine', function (m) { m.box(0, 0, 0, 1.3, 0.014, 0.012, 0); }), TAIL, [0, Y0 + hgt(LIM), ZB + 0.06], null, { cast: false });
      K.flush();
      function bar(j, v, col, g) { var b = bars[j]; b.scale[1] = hgt(v); b.color = col; b.glowColor = col === 'navy' ? 'signal' : col; shine(b, g); }
      function lineOn(v) { if (line) { line.color = v > 0.02 ? RED : TAIL; line.glowColor = RED; shine(line, v); } }
      function over(j) { return LIM != null && vals[j] > LIM; }
      function select(p) {
        return { dur: 1.6, run: function (k) {
          for (var j = 0; j < n; j++) {
            if (k <= 0) bar(j, vals[j], 'navy', 0);
            else if (j === p) bar(j, vals[j], 'gold', eo(seg(k, 0.1, 0.4)) * (0.7 + 0.3 * Math.cos(seg(k, 0.4, 1) * TAU * 2)));
            else bar(j, vals[j], seg(k, 0.1, 0.3) > 0.5 ? 'steel' : 'navy', 0);
          }
          lineOn(0);
          K.status(GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { for (var j = 0; j < n; j++) bar(j, vals[j], 'navy', 0); lineOn(0); K.status(OFF, 0); } },
        /* the bars rise one after the other */
        score: { dur: 2.6, run: function (k) {
          for (var j = 0; j < n; j++) { var a = 0.06 + 0.58 * j / n, e = k <= 0 ? 1 : eo(seg(k, a, a + 0.3)); bar(j, BASE + (vals[j] - BASE) * e, 'navy', k <= 0 ? 0 : bump(k, a, a + 0.36) * 0.6); }
          lineOn(0);
          K.status(k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        select: select(pick),
        /* every bar above the limit line turns red */
        flag: { dur: 1.7, run: function (k) {
          var f = k <= 0 ? 0 : k < 0.2 ? 0 : k < 0.8 ? 0.4 + 0.6 * blink(k, 5) : 1;
          for (var j = 0; j < n; j++) { if (over(j) && f > 0) bar(j, vals[j], RED, f * 0.8); else bar(j, vals[j], 'navy', 0); }
          lineOn(f);
          K.status(RED, k <= 0 ? 0 : k < 0.2 ? 0 : 1);
        } },
        /* continues from flag: the red bars come down to their new value and turn green under the line */
        drop: { dur: 2.2, run: function (k) {
          var e = ss(seg(k, 0.12, 0.7));
          for (var j = 0; j < n; j++) {
            var v = vals[j] + (to[j] - vals[j]) * e;
            if (over(j)) bar(j, v, LIM != null && v > LIM ? RED : GREEN, 0.75);
            else bar(j, v, 'navy', 0);
          }
          lineOn(1 - e);
          K.status(k < 0.7 ? BLUE : GREEN, 1);
        } }
      };
      for (i = 0; i < 8; i++) acts['select' + (i + 1)] = select(Math.min(i, n - 1));
      acts.rest.run(0);
      return { anchors: anchors(2.12), acts: K.wrap(acts), glow: K.glow, idle: K.idle };
    }
  };

  function arc(cx, cy, r, a0, a1, n) { var o = [], i; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }

  /* --------------------------------------------------------------- vehicle
     THE HERO PART: the front of a plug-in hybrid on a skid, hood open, the shelf of the drive unit in the
     engine bay, and the station post behind it (stack light, work-instruction screen, a DC tool on a swing
     arm). The nose looks along local +x. The product is laid on the shelf from above and from the front. */
  var SHELF = 0.95;
  PARTS.vehicle = {
    size: [3.4, 2.2, 1.7],
    hero: true,
    acts: ['rest', 'seat', 'fasten', 'fault', 'check', 'ng', 'halt', 'resume'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), yl = K.m(YELLOW, null, ENAMEL);
      var wh = K.m('paper', null, ENAMEL), gl = K.m(GLASS, null, GLOSS), rb = K.m(RUBBER, null, MATT), og = K.m(ORANGE, null, ENAMEL);
      var WZ = 0.6, WR = 0.26, AY = 0.37, FX = SHELF, RX = -1.02, HW = 0.62, i;
      /* skid: two runners under the wheels, cross beams clear of the nose, chocks */
      [-1, 1].forEach(function (s) {
        st.box(-0.1, 0.07, s * WZ, 3.0, 0.08, 0.2, 0.014, true);
        [FX, RX].forEach(function (x) { [-1, 1].forEach(function (e) { yl.at([x + e * 0.31, 0.11, s * WZ], [0, e > 0 ? PI : 0, 0], function (m) { m.prism([[-0.07, 0], [0.07, 0], [0.07, 0.07]], 0.16, { rim: false }); }); }); });
      });
      [-1.35, -0.45].forEach(function (x) { dk.box(x, 0.06, 0, 0.14, 0.06, 1.2, 0.01); });
      [-1.5, -0.6, 0.3, 1.2].forEach(function (x) { [-1, 1].forEach(function (s) { dk.cyl(x, 0.015, s * WZ, 0.07, 0.03, { seg: 8, cap: 1 }); }); });
      /* wheels */
      [FX, RX].forEach(function (x) { [-1, 1].forEach(function (s) {
        var ax = s > 0 ? 'z' : '-z';
        rb.cyl(x, AY, s * WZ, WR, 0.17, { ax: ax, seg: 16, cap: 1, bev: 0.035 });
        st.cyl(x, AY, s * (WZ + 0.012), 0.165, 0.16, { ax: ax, seg: 12, cap: 1, bev: 0.02 });
        dk.cyl(x, AY, s * (WZ + 0.024), 0.05, 0.16, { ax: ax, seg: 6, cap: 1 });
        for (var q = 0; q < 5; q++) dk.at([x, AY, s * (WZ + 0.094)], [0, 0, q * TAU / 5], function (m) { m.box(0, 0.105, 0, 0.03, 0.1, 0.004, 0); });
        dk.tube(x, AY, s * (HW - 0.03), WR + 0.065, WR + 0.02, 0.1, { ax: 'z', seg: 14, arc: 0.5, a0: PI, inner: false, bev: 0 });
      }); });
      /* body: lower shell from the tail to the cowl, cabin glass, roof and pillars */
      wh.prism([[-1.64, 0.6], [-1.62, 0.4], [-1.5, 0.3], [0.42, 0.3], [0.42, 0.84], [-1.3, 0.86], [-1.6, 0.8]], HW * 2, { smooth: false });
      gl.prism([[0.4, 0.84], [-0.05, 1.335], [-0.95, 1.355], [-1.38, 0.86]], 1.12, { rim: false });
      wh.prism([[-0.02, 1.33], [-0.97, 1.35], [-0.93, 1.39], [-0.08, 1.375]], 1.16);
      [-1, 1].forEach(function (s) {
        var z = s * 0.565;
        wh.rod([0.42, 0.84, z], [-0.04, 1.345, z], 0.05);
        wh.rod([-0.04, 1.35, z], [-0.96, 1.365, z], 0.05);
        wh.rod([-0.95, 1.36, z], [-1.38, 0.86, z], 0.06);
        wh.rod([-0.47, 0.84, z], [-0.47, 1.35, z], 0.045);
        wh.box(0.3, 0.92, s * 0.67, 0.1, 0.06, 0.1, 0.02);
        dk.box(-0.47, 0.57, s * (HW + 0.002), 0.012, 0.48, 0.004, 0);
        dk.box(0.36, 0.57, s * (HW + 0.002), 0.012, 0.48, 0.004, 0);
        st.box(-0.58, 0.72, s * (HW + 0.006), 0.1, 0.02, 0.012, 0.004);
        st.box(0.24, 0.72, s * (HW + 0.006), 0.1, 0.02, 0.012, 0.004);
        dk.box(-0.55, 0.335, s * (HW - 0.005), 1.3, 0.05, 0.03, 0.008);
        /* front fender */
        wh.at([0, 0, s * 0.585], ZERO, function (m) { m.prism([[0.42, 0.3], [1.5, 0.34], [1.6, 0.5], [1.52, 0.7], [0.42, 0.83]], 0.07, { smooth: false }); });
        dk.cyl(SHELF, 0.6, s * 0.46, 0.075, 0.36, { seg: 10 });
        var hd = K.own(cached('carHead', function (m) { m.box(0, 0, 0, 0.07, 0.07, 0.2, 0.02); }), HEAD, [1.565, 0.62, s * 0.47], null, { cast: false, rough: 0.2, metal: 0 });
        hd.glow = hd.glowTo = 0.25;
      });
      dk.tube(-1.28, 0.66, HW + 0.002, 0.06, 0.05, 0.006, { ax: 'z', seg: 12, bev: 0, inner: false });   // the charging lid
      K.own(cached('carTail', function (m) { m.box(0, 0, -0.5, 0.03, 0.09, 0.2, 0.01); m.box(0, 0, 0.5, 0.03, 0.09, 0.2, 0.01); }), TAIL, [-1.63, 0.71, 0], null, { cast: false, rough: 0.3, metal: 0 });
      dk.box(-1.645, 0.5, 0, 0.012, 0.09, 0.36, 0);
      /* nose: bumper, slam panel, grille, radiator; the bay with the shelf */
      wh.box(1.54, 0.41, 0, 0.14, 0.24, 1.26, 0.05);
      dk.box(1.615, 0.43, 0, 0.012, 0.1, 0.72, 0);
      dk.box(1.47, 0.525, 0, 0.1, 0.03, 1.1, 0.008);
      dk.box(1.37, 0.46, 0, 0.05, 0.16, 0.92, 0.008);
      dk.box(0.94, 0.4, 0, 1.0, 0.04, 1.1, 0);
      dk.box(0.44, 0.6, 0, 0.03, 0.42, 1.1, 0);
      st.box(SHELF, 0.578, 0, 0.6, 0.04, 0.44, 0.008, true);
      [-0.17, 0.17].forEach(function (z) { dk.box(SHELF, 0.49, z, 0.52, 0.14, 0.04, 0.006); });
      [[-0.24, -0.17], [0.24, -0.17], [0.24, 0.17], [-0.24, 0.17]].forEach(function (p) { br.bolt(SHELF + p[0], 0.6, p[1], 'y', 0.016); });
      dk.box(0.6, 0.55, -0.4, 0.22, 0.22, 0.26, 0.02);                                   // battery box
      K.m('paper').cyl(0.58, 0.6, 0.42, 0.065, 0.16, { seg: 10 });                       // coolant reservoir
      og.rod([0.46, 0.66, 0.3], [0.66, 0.52, 0.28], 0.03); og.rod([0.46, 0.7, 0.2], [0.64, 0.52, 0.2], 0.03);
      /* hood, open on its prop rod */
      wh.at([0.42, 0.87, 0], [0, 0, 1.08], function (m) { m.box(0.57, 0, 0, 1.12, 0.035, 1.22, 0.014); });
      dk.at([0.42, 0.87, 0], [0, 0, 1.08], function (m) { m.box(0.57, -0.024, 0, 0.9, 0.012, 1.0, 0); });
      st.rod([1.42, 0.54, 0.52], [0.42 + 0.78 * Math.cos(1.08), 0.87 + 0.78 * Math.sin(1.08) - 0.03, 0.52], 0.018);
      /* the station post behind the nose: stack light, work-instruction screen, swing arm with the DC tool */
      var PX = SHELF, PZ = -0.77, AH = 1.5, AL = -PZ;
      yl.box(PX, 0.98, PZ, 0.09, 1.92, 0.09, 0.014); dk.box(PX, 0.02, PZ, 0.26, 0.04, 0.2, 0.008);
      dk.cyl(PX, 1.955, PZ, 0.03, 0.03, { seg: 8, cap: 0 });
      var stack = [RED, AMBER, GREEN].map(function (c, j) {
        return K.own(cached('carStack', function (m) { m.cyl(0, 0, 0, 0.052, 0.07, { seg: 12, bev: 0.008 }); }), OFF, [PX, 2.16 - j * 0.075, PZ], null, { cast: false, rough: 0.25 });
      });
      dk.box(PX + 0.02, 1.76, PZ + 0.06, 0.3, 0.2, 0.03, 0.012);
      var screen = K.own(cached('carScreen', function (m) { m.box(0, 0, 0, 0.25, 0.15, 0.006, 0); }), 'signal', [PX + 0.02, 1.76, PZ + 0.078], null, { cast: false, rough: 0.2 });
      var arm = K.grp([PX, AH, PZ], [0, PI, 0]), ay = K.m(YELLOW, arm, ENAMEL), ad = K.m('steelDark', arm);
      ad.cyl(0, 0, 0, 0.075, 0.12, { seg: 12 });
      ay.box(AL / 2, 0, 0, AL, 0.06, 0.07, 0.014);
      ad.cyl(AL, 0, 0, 0.05, 0.1, { seg: 10 });
      var tool = K.grp([AL, 0, 0], null, arm), tn = K.m('navy', tool), td = K.m('steelDark', tool);
      tn.cyl(0, -0.16, 0, 0.042, 0.2, { seg: 12 });
      td.cyl(0, -0.04, 0, 0.022, 0.08, { seg: 8, cap: 0 });
      td.box(0.07, -0.13, 0, 0.1, 0.05, 0.045, 0.012);
      td.cyl(0, -0.285, 0, 0.022, 0.05, { seg: 8, cap: 0 });
      var sock = K.own(cached('toolSocket', function (m) { m.cyl(0, 0.025, 0, 0.032, 0.05, { seg: 6, flat: true }); m.box(0.02, 0.052, 0, 0.02, 0.006, 0.012, 0); }), 'brass', [0, -0.36, 0], tool);
      /* the self-check light that runs over the bay */
      var scan = K.own(cached('carScan', function (m) { m.box(0, 0, 0, 0.03, 0.012, 1.02, 0); }), GREEN, [SHELF, 0.97, 0], null, { cast: false, visible: false });
      /* sign with the engraved plate, the light band on the runners */
      dk.box(-0.1, 0.17, 0.76, 0.04, 0.3, 0.03, 0.008); dk.box(-0.1, 0.015, 0.76, 0.2, 0.03, 0.1, 0.006);
      var word = lab(opt, 'F01');
      if (word) plate(K, word, -0.1, 0.25, 0.775, 0.5, 0.15);
      K.band = K.own(cached('carBand', function (m) { [-1, 1].forEach(function (s) { m.box(-0.1, 0.07, s * (WZ + 0.103), 2.8, 0.022, 0.008, 0); }); }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
      K.lit(0);
      K.flush();
      var ride = { y: 0 }, DROP = AH - 0.36 - (DECK + 0.33);
      /* sw: arm swung over the bay 0..1 · dn: tool down 0..1 · sc: the scan light, x 0..1 or -1 = off */
      function pose(sw, dn, spin, sc, scol, scr, r, a, g) {
        arm.rot[1] = PI + HALF * sw;
        tool.pos[1] = -DROP * dn;
        sock.rot[1] = spin;
        scan.visible = sc >= 0;
        if (sc >= 0) { scan.pos[0] = 0.5 + 0.86 * sc; scan.color = scol; scan.glowColor = scol; shine(scan, 1); }
        screen.color = scr; screen.glowColor = scr; shine(screen, scr === 'signal' ? 0.25 : 0.8);
        light(stack[0], RED, r); light(stack[1], AMBER, a); light(stack[2], GREEN, g);
      }
      function work(k, bad) {
        var sw = k < 0.5 ? ss(seg(k, 0.03, 0.26)) : 1 - ss(seg(k, 0.78, 0.98)), dn = k < 0.5 ? ss(seg(k, 0.26, 0.4)) : 1 - ss(seg(k, 0.68, 0.8));
        var spin = bad ? eo(seg(k, 0.4, 0.47)) * 1.9 + 0.22 * swing(seg(k, 0.47, 0.7), 6, 2) : ss(seg(k, 0.4, 0.68)) * TAU * 3;
        if (bad) pose(sw, dn, spin, -1, GREEN, k < 0.47 ? 'signal' : RED, k < 0.47 ? 0 : k < 0.85 ? blink(k, 8) : 1, 0, 0);
        else pose(sw, dn, spin, -1, GREEN, k < 0.68 ? 'signal' : GREEN, 0, 0, k < 0.68 ? 0 : 1);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, -1, GREEN, 'signal', 0, 0, 0); ride.y = 0; return ride; } },
        /* the unit settles on the shelf */
        seat: { dur: 1.5, run: function (k) {
          pose(0, 0, 0, -1, GREEN, k < 0.5 ? 'signal' : GREEN, 0, 0, k <= 0 ? 0 : k < 0.5 ? 0 : 1);
          ride.y = k <= 0 ? 0 : 0.03 * (1 - eo(seg(k, 0, 0.35))) + 0.008 * swing(seg(k, 0.35, 0.8), 2, 4);
          return ride;
        } },
        /* the arm swings over the bay, the DC tool comes down, the socket runs */
        fasten: { dur: 2.6, run: function (k) { if (k <= 0) pose(0, 0, 0, -1, GREEN, 'signal', 0, 0, 0); else work(k, false); ride.y = 0; return ride; } },
        /* the socket stalls: torque not reached, red */
        fault: { dur: 2.6, run: function (k) { if (k <= 0) pose(0, 0, 0, -1, GREEN, 'signal', 0, 0, 0); else work(k, true); ride.y = 0; return ride; } },
        /* the self-check light runs over the bay twice, the screen turns green */
        check: { dur: 2.2, run: function (k) {
          var u = seg(k, 0.06, 0.8) * 2, f = u < 1 ? u : 2 - u;
          pose(0, 0, 0, k <= 0 || k >= 0.8 ? -1 : ss(f), GREEN, k < 0.8 ? 'signal' : GREEN, 0, 0, k <= 0 ? 0 : k < 0.8 ? 0 : 1);
          ride.y = 0; return ride;
        } },
        /* the light stops over the unit and turns red */
        ng: { dur: 2.2, run: function (k) {
          var f = ss(seg(k, 0.06, 0.4)) * 0.52;
          pose(0, 0, 0, k <= 0 ? -1 : f, k < 0.4 ? GREEN : RED, k < 0.4 ? 'signal' : RED, k <= 0 ? 0 : k < 0.4 ? 0 : k < 0.85 ? blink(k, 7) : 1, 0, 0);
          ride.y = 0; return ride;
        } },
        /* the line is held: amber call, then red */
        halt: { dur: 2.0, run: function (k) {
          pose(0, 0, 0, -1, GREEN, k <= 0 ? 'signal' : k < 0.45 ? AMBER : RED, k < 0.45 ? 0 : 1, k <= 0 ? 0 : k < 0.45 ? blink(k / 0.45, 3) : 0, 0);
          ride.y = 0; return ride;
        } },
        /* the call is answered: amber, then green */
        resume: { dur: 1.8, run: function (k) {
          pose(0, 0, 0, -1, GREEN, k < 0.5 ? AMBER : GREEN, k <= 0 ? 1 : 0, k <= 0 ? 0 : k < 0.5 ? 1 : 0, k < 0.5 ? 0 : 1);
          ride.y = 0; return ride;
        } }
      };
      acts.rest.run(0);
      var sh = [SHELF, DECK, 0];
      return { anchors: { 'in': sh, work: sh, out: sh, top: [-0.5, 1.62, 0] }, acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) shine(screen, 0.2 + 0.14 * Math.sin(t * 1.4 + K.ph)); } };
    }
  };

  /* ================================ tokens ================================
     Origin = the middle of the underside. States as the other worlds: open amber, posted green,
     cleared blue, error red; 'none' is the plain token. */
  var STATE = { open: AMBER, posted: GREEN, cleared: BLUE, error: RED };
  var TABS = ['none', 'open', 'posted', 'cleared', 'error'];
  function tab(n, state) {
    var c = STATE[state];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; n.glow = n.glowTo = 0.6; }
  }
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  /* the drive unit: motor housing with ribs, gear case, inverter on top, two hanging lugs, an HV socket */
  TOKENS.fpdu = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('fpduCast', function (m) {
        m.box(-0.15, 0.02, 0, 0.06, 0.04, 0.3, 0.008); m.box(0.15, 0.02, 0, 0.06, 0.04, 0.3, 0.008);
        m.cyl(-0.04, 0.165, 0, 0.122, 0.3, { ax: 'x', seg: 14, bev: 0.02 });
        [-0.13, -0.04, 0.05].forEach(function (x) { m.tube(x, 0.165, 0, 0.136, 0.11, 0.022, { ax: 'x', seg: 12, inner: false, bev: 0 }); });
        m.cyl(0.185, 0.165, 0.015, 0.15, 0.1, { ax: 'x', seg: 14, bev: 0.02 });
        m.cyl(0.19, 0.12, 0.165, 0.05, 0.05, { ax: 'z', seg: 8, cap: 1 });
      }), 'steel');
      K.own(cached('fpduDark', function (m) {
        m.box(-0.045, 0.283, 0, 0.3, 0.05, 0.22, 0.012);
        m.cyl(-0.205, 0.165, 0, 0.085, 0.03, { ax: '-x', seg: 10, cap: 1 });
        for (var i = 0; i < 4; i++) m.box(-0.15 + i * 0.07, 0.31, 0, 0.012, 0.008, 0.2, 0);
      }), 'steelDark');
      K.own(cached('fpduLug', function (m) {
        [-0.155, 0.155].forEach(function (x) { m.tube(x, 0.335, 0, 0.034, 0.017, 0.024, { ax: 'z', seg: 8, bev: 0 }); m.box(x, 0.3, 0, 0.04, 0.03, 0.024, 0); });
      }), 'brass');
      K.own(cached('fpduHv', function (m) { m.box(-0.11, 0.25, 0.125, 0.08, 0.05, 0.04, 0.008); m.cyl(-0.11, 0.25, 0.155, 0.018, 0.03, { ax: 'z', seg: 6, cap: 1 }); m.box(0.02, 0.25, 0.125, 0.05, 0.04, 0.03, 0.006); }), ORANGE, null, null, ENAMEL);
      var st = K.own(cached('fpduTab', function (m) { m.cyl(0.04, 0.316, -0.06, 0.035, 0.014, { seg: 10 }); }), GREEN, null, null, { cast: false });
      return { top: 0.62, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* a sheet (compare sheet, tooling sheet) or, with opt.tablet, a tablet with a lit screen */
  TOKENS.sheet = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.46, D = 0.34, st;
      if (opt.tablet) {
        K.own(cached('tabBody', function (m) { m.box(0, 0.016, 0, 0.42, 0.032, 0.3, 0.012); }), 'steelDark');
        st = K.own(cached('tabScreen', function (m) { m.box(0, 0.034, 0, 0.37, 0.004, 0.25, 0); }), BLUE, null, null, { cast: false, rough: 0.2 });
        K.own(cached('tabInk', function (m) { for (var i = 0; i < 4; i++) { m.box(-0.13, 0.038, -0.08 + i * 0.055, 0.03, 0.003, 0.03, 0); m.box(0.03, 0.038, -0.08 + i * 0.055, 0.22, 0.003, 0.014, 0); } }), 'steelDark', null, null, { cast: false });
        return { top: 0.45, set: setter(opt, function (s) { var c = STATE[s] || BLUE; st.color = c; st.glowColor = c; shine(st, STATE[s] ? 0.75 : 0.35); }) };
      }
      K.own(cached('sheetPaper', function (m) {
        m.at([0, 0.008, 0], [0, 0.06, 0], function (q) { q.box(0, 0, 0, W, 0.016, D, 0.004); });
        m.box(0, 0.026, 0, W, 0.02, D, 0.005);
      }), 'paper');
      K.own(cached('sheetInk', function (m) {
        var y = 0.038, h = [0.6, 0.45, 0.85, 0.45, 0.6, 0.6, 0.3, 0.3], i;
        m.box(-0.04, y, -D / 2 + 0.05, W - 0.14, 0.004, 0.04, 0);
        for (i = 0; i < 8; i++) m.box(-W / 2 + 0.05 + i * 0.05, y, D / 2 - 0.045 - h[i] * 0.09, 0.03, 0.004, h[i] * 0.18, 0);
        m.box(0, y, D / 2 - 0.035, W - 0.06, 0.004, 0.008, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      st = K.own(cached('sheetTab', function (m) { m.cyl(W / 2 - 0.06, 0.042, -D / 2 + 0.06, 0.042, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* a call card: what a station sends to the line controller */
  TOKENS.card = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('cardBody', function (m) { m.box(0, 0.012, 0, 0.3, 0.024, 0.2, 0.006); }), 'paper');
      var st = K.own(cached('cardBand', function (m) { m.box(0, 0.026, -0.055, 0.3, 0.006, 0.07, 0); m.box(-0.07, 0.026, 0.045, 0.1, 0.004, 0.012, 0); m.box(0.02, 0.026, 0.07, 0.18, 0.004, 0.012, 0); }), AMBER, null, null, { cast: false });
      return { top: 0.4, set: setter(opt, function (s) { var c = STATE[s] || AMBER; st.color = c; st.glowColor = c; shine(st, 0.55); }) };
    }
  };

  /* ================================ tracks ================================ */
  var TURN = 0.34;
  function hops(pts) {
    var o = [], n = pts ? pts.length : 0, i;
    for (i = 0; i + 1 < n; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 0.01) continue;
      var c0 = i > 0 ? TURN : 0, c1 = i + 2 < n ? TURN : 0, d = [dx / len, dy / len, dz / len];
      o.push({ a: [a[0] + d[0] * c0, a[1] + d[1] * c0, a[2] + d[2] * c0], p: a, len: len - c0 - c1, full: len, dir: d, rot: [0, Math.atan2(-dz, dx), Math.asin(dy / len)], turn: c1 ? b : null });
    }
    return o;
  }
  /* roller conveyor on legs: the product rides it. A waypoint gets a ball-transfer table. */
  TRACKS.roller = {
    lift: 0,
    build: function (ctx, pts) {
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), yl = K.m(YELLOW, null, ENAMEL);
      hops(pts).forEach(function (h) {
        if (h.turn) {
          dk.at(h.turn, [0, h.rot[1], 0], function (m) {
            m.box(0, -0.06, 0, TURN * 2, 0.1, TURN * 2, 0.012);
            if (h.turn[1] > 0.3) { m.box(0, -h.turn[1] / 2 - 0.05, 0, 0.14, h.turn[1] - 0.1, 0.14, 0.012); m.cyl(0, -h.turn[1] + 0.015, 0, 0.2, 0.03, { seg: 12, cap: 1 }); }
          });
          st.at(h.turn, [0, h.rot[1], 0], function (m) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) m.cyl(i * 0.12, -0.008, j * 0.12, 0.022, 0.012, { seg: 6, cap: 1, bev: 0 }); });
        }
        if (h.len < 0.12) return;
        dk.at(h.a, h.rot, function (m) {
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.05, s * 0.3, h.len, 0.1, 0.035, 0.01, true); });
          m.box(h.len / 2, -0.09, 0, h.len, 0.02, 0.56, 0);
        });
        st.at(h.a, h.rot, function (m) { for (var x = 0.07; x < h.len - 0.04; x += 0.13) m.cyl(x, -0.03, 0, 0.028, 0.56, { ax: 'z', seg: 8, cap: 0 }); });
        var n = Math.max(1, Math.round(h.len / 1.1)), i;
        if (h.len >= 0.5) for (i = 0; i < n; i++) (function (x) {
          var H = h.a[1];
          dk.at(h.a, [0, h.rot[1], 0], function (m) { [-1, 1].forEach(function (s) { m.box(x, -H / 2 - 0.05, s * 0.27, 0.05, H - 0.1, 0.05, 0.008); m.cyl(x, -H + 0.015, s * 0.27, 0.06, 0.03, { seg: 8, cap: 1 }); }); m.box(x, -H * 0.62, 0, 0.03, 0.03, 0.54, 0); });
          yl.at(h.a, [0, h.rot[1], 0], function (m) { [-1, 1].forEach(function (s) { m.box(x, -H + 0.09, s * 0.27, 0.056, 0.1, 0.056, 0); }); });
        })(h.len * (i + 0.5) / n);
      });
      K.flush();
      return { tick: function () {} };
    }
  };
  /* walkway: a painted path on the floor. Nothing carries the product: it is in someone's hands, at deck
     height. A light runs along the path in the walking direction. */
  TRACKS.walk = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), pm = K.m('paper', null, PAINT), fy = (+opt.floor || 0) + 0.004, runs = [], total = 0;
      hops(pts).forEach(function (h) {
        var yaw = h.rot[1], x;
        pm.at([h.p[0], fy, h.p[2]], [0, yaw, 0], function (m) {
          [-1, 1].forEach(function (s) { m.box(h.full / 2, 0, s * 0.27, h.full, 0.004, 0.03, 0); });
          for (x = 0.16; x < h.full - 0.1; x += 0.3) m.at([x, 0, 0], [0, 0, 0], function (q) {
            q.at([0, 0, 0.085], [0, 0.6, 0], function (r) { r.box(0, 0, 0, 0.05, 0.004, 0.2, 0); });
            q.at([0, 0, -0.085], [0, -0.6, 0], function (r) { r.box(0, 0, 0, 0.05, 0.004, 0.2, 0); });
          });
        });
        runs.push({ p: h.p, dir: h.dir, len: h.full, off: total, yaw: yaw });
        total += h.full;
      });
      var dot = K.own(cached('walkDot', function (m) {
        m.at([0, 0, 0.085], [0, 0.6, 0], function (r) { r.box(0, 0, 0, 0.06, 0.006, 0.22, 0); });
        m.at([0, 0, -0.085], [0, -0.6, 0], function (r) { r.box(0, 0, 0, 0.06, 0.006, 0.22, 0); });
      }), BLUE, [0, fy + 0.003, 0], null, { cast: false, visible: total > 0.3 });
      dot.glow = dot.glowTo = 0.8;
      K.flush();
      var speed = num(opt.speed, 0, 4, 0.9);
      return { tick: function (t) {
        if (total <= 0.3) return;
        var s = (t * speed) % total, i = 0;
        while (i < runs.length - 1 && s > runs[i].off + runs[i].len) i++;
        var r = runs[i], d = s - r.off;
        dot.pos[0] = r.p[0] + r.dir[0] * d; dot.pos[2] = r.p[2] + r.dir[2] * d; dot.rot[1] = r.yaw;
      } };
    }
  };
  TRACKS.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ---------------------------------------------------------------- assist
     THE HERO MOVER: the assist device, a floor-mobile C-frame lifting dolly. Fork base on casters, mast
     with an air cylinder, a carriage with a boom, and under the boom tip a hanging plate with a short and a
     long hook. It waits at the line-side mark, slides its base under the pick point, locks two hooks,
     lifts on the air balance, travels its taped way, puts the base under the place point, lays the
     product down, unlocks and goes home. */
  function dirOf(v, nx, nz) {
    if (v && v.length > 1) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1]); if (l > 0.01) return [v[0] / l, v[1] / l]; }
    return [nx, nz];
  }
  function turnTo(a, b) { var d = b - a; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return a + d; }
  TRACKS.assist = {
    mover: true,
    span: [2.4, 7],
    build: function (ctx, sg, opt) {
      opt = opt || NONE;
      var K = kit(ctx), F = sg.from, T = sg.to, R = 1.4, HANG = 0.225;
      var dx = T[0] - F[0], dz = T[2] - F[2], L = Math.sqrt(dx * dx + dz * dz) || 1, side = opt.side === -1 ? -1 : 1;
      var p = dirOf(opt.pick, dz / L * side, -dx / L * side), l = dirOf(opt.lay, dz / L * side, -dx / L * side);
      var BK = num(opt.park, 0.3, 1.2, 0.6), LIFT = num(opt.lift, 0.15, 0.4, 0.3), TALL = num(opt.tall, 0.1, 0.45, 0.3), floor = +opt.floor || 0, speed = num(opt.speed, 0.4, 3, 1);
      var A0 = [F[0] + p[0] * (R + BK), F[2] + p[1] * (R + BK)], B0 = [T[0] + l[0] * (R + BK), T[2] + l[1] * (R + BK)];
      var dl = (B0[0] - A0[0]) * l[0] + (B0[1] - A0[1]) * l[1], C0 = [A0[0] + l[0] * dl, A0[1] + l[1] * dl];
      var yawP = Math.atan2(p[1], -p[0]), yawL = turnTo(yawP, Math.atan2(l[1], -l[0]));
      var gF = F[1] - floor + HANG + TALL, gT = T[1] - floor + HANG + TALL, UP2 = 0.14;
      /* the device */
      var G = K.grp([A0[0], floor, A0[1]], [0, yawP, 0]), gy = K.m(YELLOW, G, ENAMEL), gd = K.m('steelDark', G), gs = K.m('steel', G), gb = K.m('brass', G), gr = K.m(RUBBER, G, MATT);
      [-1, 1].forEach(function (s) {
        gy.box(0.55, 0.095, s * 0.2, 1.5, 0.07, 0.09, 0.016);
        gr.cyl(1.25, 0.045, s * 0.2, 0.045, 0.06, { ax: 'z', seg: 10 });
        gr.cyl(-0.2, 0.05, s * 0.36, 0.05, 0.045, { ax: 'z', seg: 10 });
        gd.box(-0.2, 0.105, s * 0.36, 0.09, 0.03, 0.08, 0.008);
        gy.at([0, 0.14, s * 0.085], ZERO, function (m) { m.prism([[0.07, 0], [0.42, 0], [0.07, 0.36]], 0.022, { rim: false }); });
        gs.rod([-0.07, 0.92, s * 0.2], [-0.3, 1.08, s * 0.2], 0.022);
      });
      gy.box(-0.2, 0.095, 0, 0.12, 0.07, 0.8, 0.016);
      gy.box(0, 0.145, 0, 0.3, 0.03, 0.52, 0.01);
      gy.slab(0, 0.13, 0, 0.15, 1.62, 0.15, 0.03, { bev: 0.02 });
      gd.box(0, 1.765, 0, 0.17, 0.03, 0.17, 0.008);
      gr.cyl(-0.3, 1.08, 0, 0.02, 0.5, { ax: 'z', seg: 8 });
      gb.box(-0.3, 0.06, 0.12, 0.1, 0.025, 0.07, 0.008);                                  // foot brake
      gs.cyl(0, 0.72, 0.125, 0.045, 0.96, { seg: 10 });                                   // air cylinder
      gd.cyl(0, 0.24, 0.125, 0.055, 0.05, { seg: 10 }); gd.cyl(0, 1.2, 0.125, 0.055, 0.05, { seg: 10 });
      [-0.05, 0.05].forEach(function (z) { gs.cyl(-0.115, 0.46, z, 0.034, 0.13, { seg: 8 }); gb.cyl(-0.115, 0.54, z, 0.026, 0.03, { seg: 8 }); });   // air treatment
      gd.box(-0.1, 0.36, 0, 0.07, 0.05, 0.2, 0.008);
      gd.box(-0.105, 1.3, 0, 0.07, 0.2, 0.17, 0.014);                                     // control console
      gb.cyl(-0.145, 1.34, -0.04, 0.016, 0.014, { ax: '-x', seg: 8, cap: 1 }); gb.cyl(-0.145, 1.34, 0.04, 0.016, 0.014, { ax: '-x', seg: 8, cap: 1 });
      var lampB = K.lamp(0.24, 0.165, 0, 0.032, 'y', G);
      var C = K.grp([0, gF + UP2, 0], null, G), cy = K.m(YELLOW, C, ENAMEL), cd = K.m('steelDark', C), cs = K.m('steel', C);
      cy.box(0.02, 0.01, 0, 0.26, 0.28, 0.25, 0.03);
      cy.box(0.76, 0.03, 0, 1.36, 0.1, 0.11, 0.02);
      cy.at([0, 0, 0], ZERO, function (m) { m.prism([[0.13, -0.13], [0.6, -0.02], [0.13, -0.02]], 0.03, { rim: false }); });
      cs.cyl(0, -0.4, 0.125, 0.017, 0.8, { seg: 6, cap: 0 });                              // piston rod
      cd.box(0.02, 0.01, 0.125, 0.1, 0.06, 0.07, 0.01);
      cs.cyl(R, -0.055, 0, 0.06, 0.07, { seg: 12 });                                      // rotary joint
      cd.cyl(R, -0.098, 0, 0.075, 0.018, { seg: 12 });
      cd.box(R, -0.12, 0, 0.46, 0.03, 0.2, 0.008, true);                                  // hanging plate
      cd.rod([R - 0.2, -0.1, 0.11], [R - 0.2, 0.0, 0.16], 0.02); cd.rod([R + 0.2, -0.1, 0.11], [R + 0.2, 0.0, 0.16], 0.02);
      cd.cyl(R, 0.0, 0.16, 0.014, 0.5, { ax: 'x', seg: 6 });                               // the operator's handle bar
      var lampG = K.lamp(R + 0.1, 0.082, 0, 0.034, 'y', C);
      var hookS = K.own(cached('hookS', function (m) { m.box(0, -0.035, 0, 0.026, 0.07, 0.06, 0.004); m.box(0.03, -0.079, 0, 0.086, 0.022, 0.06, 0.004); }), 'brass', [R - 0.155, -0.135, 0], C);
      var hookL = K.own(cached('hookL', function (m) { m.box(0, -0.035, 0, 0.026, 0.07, 0.06, 0.004); m.box(0.03, -0.079, 0, 0.086, 0.022, 0.06, 0.004); }), 'brass', [R + 0.155, -0.135, 0], C, { rot: [0, PI, 0] });
      /* the floor: the taped way, the line-side mark, stoppers at both ends */
      var tp = K.m(YELLOW, null, PAINT), sp = K.m(YELLOW, null, ENAMEL), fy = floor + 0.004, n = 14, i, prev = null;
      function way(t) { var a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; return [a * A0[0] + b * C0[0] + c * B0[0], a * A0[1] + b * C0[1] + c * B0[1]]; }
      for (i = 0; i <= n; i++) {
        var q = way(i / n);
        if (prev) (function (a, b) {
          var ex = b[0] - a[0], ez = b[1] - a[1], len = Math.sqrt(ex * ex + ez * ez);
          if (len > 0.02) tp.at([(a[0] + b[0]) / 2, fy, (a[1] + b[1]) / 2], [0, Math.atan2(-ez, ex), 0], function (m) { m.box(0, 0, 0.4, len + 0.03, 0.004, 0.035, 0); m.box(0, 0, -0.4, len + 0.03, 0.004, 0.035, 0); });
        })(prev, q);
        prev = q;
      }
      [[A0, p, yawP, F], [B0, l, yawL, T]].forEach(function (e) {
        var a = e[0], d = e[1];
        tp.at([a[0] - d[0] * 0.45, fy, a[1] - d[1] * 0.45], [0, e[2], 0], function (m) {
          m.box(0, 0, 0.47, 1.9, 0.004, 0.05, 0); m.box(0, 0, -0.47, 1.9, 0.004, 0.05, 0); m.box(-0.95, 0, 0, 0.05, 0.004, 0.99, 0);
        });
        [-1, 1].forEach(function (s) { sp.at([a[0] - d[0] * (BK - 0.11), floor, a[1] - d[1] * (BK - 0.11)], [0, e[2], 0], function (m) { m.box(0, 0.03, s * 0.36, 0.08, 0.06, 0.14, 0.012); }); });
      });
      K.flush();
      var out = [0, 0, 0], lu = -1;
      function move(u) {
        var a = 0, b = 0, tr = 0, h, grip, x, z, yaw, t2, w;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        if (u < 0.29) a = u < 0.07 ? ss(u / 0.07) : u < 0.22 ? 1 : 1 - ss((u - 0.22) / 0.07);
        else if (u < 0.55) tr = ss((u - 0.29) / 0.26);
        else if (u < 0.82) { tr = 1; b = u < 0.62 ? ss((u - 0.55) / 0.07) : u < 0.76 ? 1 : 1 - ss((u - 0.76) / 0.06); }
        else tr = 1 - ss((u - 0.82) / 0.15);
        w = way(tr);
        x = w[0] - p[0] * BK * a - l[0] * BK * b; z = w[1] - p[1] * BK * a - l[1] * BK * b;
        yaw = yawP + (yawL - yawP) * ss(tr / 0.62);
        t2 = gF + (gT - gF) * tr;
        if (u < 0.07) h = gF + UP2;
        else if (u < 0.13) h = gF + UP2 * (1 - ss((u - 0.07) / 0.06));
        else if (u < 0.145) h = gF;
        else if (u < 0.22) h = gF + LIFT * ss((u - 0.145) / 0.075);
        else if (u < 0.62) h = t2 + LIFT;
        else if (u < 0.715) h = gT + LIFT * (1 - ss((u - 0.62) / 0.095));
        else if (u < 0.73) h = gT;
        else if (u < 0.77) h = gT + UP2 * ss((u - 0.73) / 0.04);
        else h = t2 + UP2;
        grip = u < 0.105 ? 0 : u < 0.135 ? (u - 0.105) / 0.03 : u < 0.72 ? 1 : u < 0.75 ? 1 - (u - 0.72) / 0.03 : 0;
        G.pos[0] = x; G.pos[2] = z; G.rot[1] = yaw; C.pos[1] = h;
        hookS.rot[2] = -0.75 * (1 - grip); hookL.rot[2] = -0.75 * (1 - grip);
        light(lampB, BLUE, a > 0.96 || b > 0.96 ? 1 : 0);
        light(lampG, grip >= 1 ? GREEN : AMBER, grip >= 1 ? 1 : grip > 0 ? 0.7 : 0);
        lu = u;
        if (u < 0.135) { out[0] = F[0]; out[1] = F[1]; out[2] = F[2]; }
        else if (u >= 0.72) { out[0] = T[0]; out[1] = T[1]; out[2] = T[2]; }
        else { out[0] = x + Math.cos(yaw) * R; out[1] = floor + h - HANG - TALL; out[2] = z - Math.sin(yaw) * R; }
        return out;
      }
      move(0);
      return { dur: 8.8 / speed, release: 0.72, move: move,
        idle: function (t) { if (lu <= 0 || lu >= 1) light(lampB, BLUE, 0.2 + 0.2 * Math.sin(t * 1.6)); } };
    }
  };

  /* ================================= bed =================================
     The shop floor: a dark plate with a painted yellow aisle line, a pad under every station (a long
     one under the vehicle), anchor bolts at the corners and a service duct along the back edge. */
  function isHero(s) { return /(^|:)vehicle$/.test(String(s.part || '')); }
  function bounds(def) {
    var s = (def && def.stations) || [], t = (def && def.tracks) || [], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, j;
    function grow(x, z, mx, mz) { x0 = Math.min(x0, x - mx); x1 = Math.max(x1, x + mx); z0 = Math.min(z0, z - mz); z1 = Math.max(z1, z + mz); }
    for (i = 0; i < s.length; i++) if (s[i].at) grow(+s[i].at[0], +s[i].at[1], isHero(s[i]) ? 2.3 : 1.3, 1.7);
    for (i = 0; i < t.length; i++) for (j = 0; t[i].via && j < t[i].via.length; j++) {
      var p = t[i].via[j];
      if (p && typeof p !== 'string' && p.length > 1) grow(+p[0], +p[p.length - 1], 0.8, 0.8);
    }
    if (x0 > x1) { x0 = -5.3; x1 = 5.3; z0 = -2.7; z1 = 2.7; }
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), yl = K.m(YELLOW, null, PAINT), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    [-1, 1].forEach(function (s) {
      yl.box(cx, 0.003, cz + s * (d / 2 - 0.2), w - 0.7, 0.004, 0.05, 0);
      yl.box(cx + s * (w / 2 - 0.2), 0.003, cz, 0.05, 0.004, d - 0.7, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.2), 0.004, cz + q * (d / 2 - 0.2), 'y', 0.034); });
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0, hero = isHero(s);
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) {
        if (hero) m.slab(-0.05, 0, 0, 3.5, 0.012, 1.84, 0.1, { bev: 0.005 }); else m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 });
      });
    });
    dk.box(cx, 0.03, cz - d / 2 + 0.42, w - 1.2, 0.06, 0.16, 0.012);
    for (x = -(w - 1.6) / 2; x <= (w - 1.6) / 2 + 0.01; x += 0.8) st.box(cx + x, 0.064, cz - d / 2 + 0.42, 0.3, 0.008, 0.1, 0.002);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('assembly', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
