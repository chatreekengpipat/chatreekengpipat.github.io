/* stage/worlds/fintrack.js : world "fintrack", the tracking office.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6.
   DECK HEIGHT 0.6 (the same as "taxline" and "ledger", so belts, arms and gantries may join the three).
   Every part is a machine on a bed with its own belt stub along x at z = 0. Anchors of every part:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   in and out are the outer ends of the stub. They are open from above, from the front and from the ends:
   for |x| >= 0.54 and |z| <= 0.3 nothing of a part is higher than 0.7 at rest, in idle and during every act.
   The mechanism stands behind the stub (z < -0.3). Token origin = middle of its underside.
   `flip: true` works with every part. A hub from the movers kit (`controller`) needs `opt: { deck: 0.6 }`.
   The boards (tracker, wall, gauge) are up to 2.1 tall: do not route an arm or gantry hop across one.

   COMMON TO EVERY PART
   opt.label : word engraved on the plate at the front of the bed, max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space (no "&"). Falls back to opt.name, then to the default
               named per part. `label: ''` = no plate.
   rest      : every part has it (0.6s). run(0) of every act is exactly the rest pose.
   An act's end pose stays until the next act starts on that station, so "fill1, fill2, fill3" build up.
   status lamp: off at rest, blue while an act runs, green when it ends well, red or amber in an exception act.
   idle(t)   : a light pulse travels along the base band and the lamp blips; plus the small motion named per part.
   glow(v)   : lights the edge band of the bed and the accent parts (page signal colour). 0 = off, 1 = full.
   Acts return nothing (no ride): the token stays on the deck at `work`.
   Numbers per part: declared height, top anchor, triangles, draw calls (gallery, default opts).

   PARTS
   intake    enrolment intake desk: a flatbed scanner bridge over the stub, a form tray, a small screen.
             Height 1.6, top 1.62. 2,388 tri, 11 draws.
             register 1.7s  the scan head sweeps over the form and back under a blue light curtain, the
                            screen brightens, lamp green.
             batch    2.3s  three passes; the stack of forms in the tray drops in three steps.
             refuse   1.5s  the head stops a third of the way and backs off, red blink (exception).
             opt: label 'INTAKE'. idle: the screen rows shimmer.
   hopper    course cost collectors: up to three labelled bins with a glass front over one chute.
             Height 2.15, top 1.9. 3,812 tri, 11 draws.
             fill     1.5s  a coin slug drops into bin opt.bin and its gold column rises. fill1 .. fill3 =
                            bin N; the bins before N are shown full, so fill1, fill2, fill3 add up.
             drop     1.7s  bin N sinks and a slug runs down the chute to the product. drop1 .. drop3.
             over     1.6s  bin N fills past its rim, a slug bounces off, red blink (exception). over1 .. over3.
             allocate 1.2 + 0.7 x bins (3.3s)  every bin starts full and empties in turn onto the product.
             opt: label 'COSTS', bins 1..3 (3), bin 1..bins (middle), names [..] (word on each bin, max 9
             characters, default LAB / MATERIAL / TRAVEL). idle: the loads glint in turn.
   gauge     budget gauge: a round dial on a column, zones green 0 to 0.6, amber to 0.8, red to 1, a brass
             limit mark at 0.8. The scale carries no numbers. Height 2.05, top 2.08. 3,180 tri, 10 draws.
             measure  1.8s  the needle swings to 0.42, the green zone lights, lamp green.
             warn     1.8s  the needle swings to 0.7, the amber zone lights, amber lamp.
             over     1.9s  the needle runs to 0.93 and trembles, the red zone blinks, red lamp (exception).
             zero     1.4s  the needle falls to the stop and the scale goes dark, amber lamp (no reading).
             opt: label 'BUDGET', unit (word under the hub, max 6, '%'), at 0..1 (needle at rest, 0.1).
             idle: the needle quivers.
   tracker   tracker board: a framed board of rows, each a tag, a progress bar and a state lamp.
             Height 1.95, top 1.98. 2,562 tri, 10 draws.
             scan     2.4s  a light line runs down the board, lamp green.
             open     1.2s  row opt.row gets a short amber stub. open1 .. open5 = row N.
             part     1.5s  the bar of row N runs to half and its lamp blinks amber. part1 .. part5.
             done     1.6s  the bar of row N runs to full and turns green. done1 .. done5.
             flag     1.5s  the bar of row N blinks red, red lamp (exception). flag1 .. flag5.
             opt: label 'TRACKER', rows 3..5 (4), row 1..rows (1), tags [..] (word per row, max 8),
             fills [..] (bar levels 0..1 at rest; they are a picture, not a measurement).
             idle: the navy frame breathes.
   wall      dashboard wall: a large screen on two posts with a column chart and a status ring.
             Height 2.1, top 2.12. 2,592 tri, 9 draws.
             refresh  2.0s  the columns sink and rise again, the ring flashes, lamp green.
             pick     1.5s  a gold column marks bar opt.bar. pick1 .. pick7 = bar N.
             blank    1.6s  the columns fall to a flat line, amber ring (no data).
             alert    1.5s  the ring blinks red, red lamp (exception).
             opt: label 'DASHBOARD', bars 3..7 (7), bar 1..bars (1), heights [..] (0..1 per column; give the
             page's own proportions or leave the default), title (word on the screen head, max 10, none).
             idle: the ring turns, the columns breathe.
   statement statement printer: a paper roll, a print head on a rail, a sloped out tray.
             Height 1.6, top 1.6. 2,964 tri, 10 draws.
             print    1.9s  the head runs three passes, the sheet steps out down the tray.
             run      2.8s  five passes, the whole sheet out, the ink lines glow (a period run).
             jam      1.7s  the sheet stops half out and shivers, amber lamp (exception).
             opt: label 'STATEMENT'. idle: the head drifts.
   approver  approver desk: a flat desk with a document pad, a stamp arm and a signal column.
             Height 1.75, top 1.78. 3,130 tri, 10 draws.
             approve  1.6s  the stamp arm swings down, a green seal ring stays on the pad, column green.
             reject   1.6s  the stamp stops short and shakes, red (exception).
             review   2.2s  a blue halo reads the document twice, then the column turns green.
             hold     1.4s  amber blink, nothing moves (waiting).
             opt: label 'APPROVE'. idle: the arm breathes.

   TOKENS (w x h x d; state via opt.state or a step's `set: { state }`)
   enrol    enrolment form on a clipboard. 0.40 x 0.06 x 0.48, 380 tri, up to 4 draws.
            states none | open | parked | posted | cleared | error (a round tab: amber, steel, green, blue, red).
   slip     cost slip, a narrow till slip with a torn edge. 0.26 x 0.03 x 0.50, 196 tri, 3 draws.
            states none | open | posted | error.
   receipt  receipt with a curl and a round seal. 0.32 x 0.07 x 0.44, 500 tri, 3 draws. states as enrol.
   report   bound report with a raised bar chart on the cover. 0.40 x 0.07 x 0.50, 472 tri, 4 draws.
            states none | open | posted | error.
   coin     stack of three coins. 0.32 x 0.13 x 0.32, 800 tri, 1 draw. states none | cleared (shines) | zero (steel).
   enrol, slip, receipt and report take opt.color for the ink or cover (default navy).

   TRACKS
   belt     slat conveyor at deck height; a waypoint (`via`) gets a turn unit. opt.speed 0.32 (slat drift).
   air      no geometry, the token flies 0.9 above the deck.
   Movers kit tracks (arm, amr, gantry) work between these parts at deck 0.6.

   BED
   Dark floor plate with a steel border, ledger rulings every 1.2, a brass margin line, a pad under every
   station and a service duct along the far edge. It reaches 1.3 beyond the outermost station centres in x,
   1.7 in z, 0.8 beyond every waypoint.

   BUDGET
   Whole gallery (7 parts, 5 tokens, 2 tracks): 171 draw calls, 38,408 triangles. A nine-station scene with
   one ledger table, an arm and a gantry measured 138 draw calls and 40,004 triangles on the page. */
(function () {
  'use strict';
  if (!window.CKStage || !CKStage.world) return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, fintrack)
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
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }
  function word(v, max) { return String(v == null ? '' : v).toUpperCase().slice(0, max); }
  /* a quad whose normal is worked out from its corners and turned toward hint */
  function quadN(m, a, b, c, d, hint) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    var n = unit([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
    if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
    m.quad(a, b, c, d, n);
  }
  /* k split into n equal stairs with an eased riser: a paper feed, a ratchet */
  function stairs(u, n) { u = cl(u) * n; var f = Math.floor(u); return (Math.min(f, n) + ss(cl((u - f) * 1.8))) / n; }

  /* The plinth every station stands on (the same docks as taxline and ledger):
     levelling feet, kick, cast body, the roller channel the token rides through
     at DECK height, a beacon on a front corner and an engraved plate. Mechanisms
     mount on the body top (y 0.5) behind the channel (z < -0.34). */
  function base(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i, x;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.13), fz = zc + c[1] * (d / 2 - 0.13);
      dk.cyl(fx, 0.02, fz, 0.075, 0.04, { seg: 6, cap: 1 });
      st.cyl(fx, 0.07, fz, 0.026, 0.07, { seg: 6, cap: 0 });
    });
    dk.box(0, 0.125, zc, w - 0.1, 0.07, d - 0.1, 0);
    st.slab(0, 0.16, zc, w, 0.34, d, 0.07, { bev: 0.03 });
    if (o.flat) dk.box(0, 0.55, 0, 1.6, 0.1, 0.72, 0.014, true);
    else {
      dk.box(0, 0.525, 0, 1.6, 0.07, 0.68, 0.012);
      for (x = -0.72; x < 0.74; x += 0.16) st.cyl(x, 0.57, 0, 0.03, 0.56, { ax: 'z', seg: 8, cap: 0 });
      [-1, 1].forEach(function (s) {
        st.box(0, 0.605, s * 0.31, 1.6, 0.09, 0.035, 0.01, true);
        for (i = -1; i <= 1; i++) br.bolt(i * 0.6, 0.655, s * 0.31, 'y', 0.013);
      });
    }
    /* front face: a ledger-ruled grille, the plate */
    for (i = 0; i < 4; i++) dk.box(-0.57, 0.265 + i * 0.045, z1 + 0.002, 0.16, 0.018, 0.008, 0);
    if (o.label) plate(K, o.label, 0.08, 0.33, z1, 0.86, 0.2);
    /* control pod and beacon on the front right corner */
    dk.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    st.cyl(0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(0.65, 0.655, 0.42, 0.05);
    /* the light band round the foot */
    K.band = K.own(cached('footBand', function (m) {
      [[0.2, 0.05], [0.462, 0.018]].forEach(function (b) {
        m.box(0, b[0], z1 + 0.003, w - 0.16, b[1], 0.012, 0); m.box(0, b[0], z0 - 0.003, w - 0.16, b[1], 0.012, 0);
        m.box(w / 2 + 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0); m.box(-w / 2 - 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0);
      });
    }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
    K.lit(0);
    return K.beacon;
  }
  /* engraved plate on a face that looks along +z: dark plate, pale lettering, four rivets */
  function plate(K, txt, x, y, z, w, h, max) {
    txt = word(txt, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* the engraved word: opt.label, else opt.name, else the part's own word; '' = no plate */
  function lab(opt, dflt) { var v = opt.label != null ? opt.label : opt.name; return v == null ? dflt : v; }
  function anchors(top) { return { 'in': [-0.8, DECK, 0], work: [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }
  /* a colour that is shown dim at rest and lit by an act */
  function tint(n, dim, lit, v) {
    if (v > 0.02) { n.color = lit; n.glowColor = lit; n.glow = n.glowTo = v > 1 ? 1 : v; }
    else { n.color = dim; n.glow = n.glowTo = 0; }
  }

  /* ---------------------------------------------------------------- intake */
  PARTS.intake = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'register', 'batch', 'refuse'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var X0 = -0.4, X1 = 0.4, RY = 1.02, RZ = -0.6, TR = 0.3, i;
      base(K, { label: lab(opt, 'INTAKE') });
      /* the counter behind the channel */
      st.slab(0, 0.5, -0.57, 1.46, 0.2, 0.34, 0.05, { bev: 0.025 });
      for (i = 0; i < 6; i++) dk.box(-0.3 + i * 0.12, 0.6, -0.398, 0.07, 0.1, 0.008, 0);
      /* the in-tray: a sloped tray with a lip, the forms that wait in it */
      nv.at([-0.47, 0.76, -0.57], [TR, 0, 0], function (m) {
        m.box(0, 0.015, 0, 0.44, 0.03, 0.3, 0.008);
        m.box(0, 0.055, 0.145, 0.44, 0.08, 0.02, 0.006);
        m.box(-0.21, 0.055, 0, 0.02, 0.08, 0.3, 0.006); m.box(0.21, 0.055, 0, 0.02, 0.08, 0.3, 0.006);
      });
      var sg = K.grp([-0.47, 0.7887, -0.5611], [TR, 0, 0]), pm = K.m('paper', sg);
      for (i = 0; i < 5; i++) pm.at([0, 0, 0], [0, (i % 2 ? 0.05 : -0.04) * (i + 1) / 3, 0], function (m) { m.box(0, 0.011 + i * 0.022, 0, 0.36, 0.018, 0.25, 0.004); });
      /* the scan rail on two posts */
      [-1, 1].forEach(function (s) {
        st.box(s * 0.66, 0.86, RZ, 0.07, 0.34, 0.07, 0.012);
        br.bolt(s * 0.66, 1.06, RZ, 'y', 0.018);
      });
      dk.box(0, RY, RZ, 1.4, 0.07, 0.09, 0.014);
      st.box(0, RY + 0.04, RZ, 1.3, 0.012, 0.05, 0);
      /* the register screen above the right end of the rail */
      st.cyl(0.42, 1.14, RZ - 0.09, 0.024, 0.22, { seg: 8, cap: 0 });
      dk.at([0.42, 1.38, RZ - 0.07], [-0.25, 0, 0], function (m) { m.box(0, 0, 0, 0.52, 0.34, 0.05, 0.016); });
      nv.at([0.42, 1.38, RZ - 0.07], [-0.25, 0, 0], function (m) { m.box(0, 0, -0.03, 0.56, 0.38, 0.03, 0.012); });
      var rows = K.own(cached('inRows', function (m) {
        m.box(-0.05, 0.105, 0, 0.34, 0.03, 0.004, 0);
        [0.36, 0.28, 0.4, 0.22].forEach(function (l, j) { m.box(-0.22 + l / 2, 0.045 - j * 0.05, 0, l, 0.02, 0.004, 0); });
        m.box(0.19, -0.105, 0, 0.06, 0.03, 0.004, 0);
      }), BLUE, [0.42, 1.38 + 0.0067, RZ - 0.07 + 0.0262], null, { rot: [-0.25, 0, 0], cast: false });
      /* the scan head: a saddle on the rail and an arm that reaches over the channel */
      var cg = K.grp([X0, RY, RZ]), cm = K.m('navy', cg);
      cm.box(0, 0.02, 0, 0.2, 0.16, 0.17, 0.02);
      cm.box(0, -0.01, 0.42, 0.11, 0.07, 0.74, 0.018);
      cm.box(0, 0.03, 0.75, 0.13, 0.1, 0.06, 0.014);
      var lamp = K.own(cached('inScan', function (m) { m.box(0, 0, 0, 0.05, 0.012, 0.6, 0.003); }), OFF, [0, -0.051, 0.44], cg, { cast: false });
      var beam = K.own(cached('inBeam', function (m) { m.box(0, 0, 0, 0.022, 0.33, 0.56, 0); }), BLUE, [0, -0.22, 0.44], cg, { cast: false, alpha: 0.26, edge: false });
      K.flush();
      function pose(x, col, sc, stack, rv, lc, lv) {
        cg.pos[0] = x;
        light(lamp, col, sc);
        beam.visible = sc > 0.05;
        if (beam.visible) { beam.color = col; beam.glowColor = col; shine(beam, sc * 0.7); }
        pm.node.scale[1] = stack;
        shine(rows, rv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(X0, BLUE, 0, 1, 0.3, OFF, 0); } },
        register: { dur: 1.7, run: function (k) {
          if (k <= 0) return pose(X0, BLUE, 0, 1, 0.3, OFF, 0);
          pose(X0 + (X1 - X0) * (ss(seg(k, 0.08, 0.48)) - ss(seg(k, 0.54, 0.92))), BLUE, k < 0.93 ? 1 : 0, 1, 0.3 + 0.7 * seg(k, 0.4, 0.6), k < 0.9 ? BLUE : GREEN, 1);
        } },
        /* a whole session list: three forms leave the tray, three short passes */
        batch: { dur: 2.3, run: function (k) {
          if (k <= 0) return pose(X0, BLUE, 0, 1, 0.3, OFF, 0);
          var u = seg(k, 0.06, 0.9);
          pose(X0 + (X1 - X0) * (0.5 - 0.5 * Math.cos(u * TAU * 3)), BLUE, k < 0.92 ? 1 : 0, 1 - 0.8 * stairs(seg(k, 0.08, 0.86), 3), 0.3 + 0.7 * u, k < 0.9 ? BLUE : GREEN, 1);
        } },
        /* the head stops a third of the way: this form is not taken */
        refuse: { dur: 1.5, run: function (k) {
          if (k <= 0) return pose(X0, BLUE, 0, 1, 0.3, OFF, 0);
          pose(X0 + (X1 - X0) * 0.36 * (ss(seg(k, 0.06, 0.28)) - ss(seg(k, 0.72, 0.96))) + (k > 0.28 && k < 0.6 ? 0.012 * Math.sin(k * 120) : 0),
            k < 0.28 ? BLUE : RED, k < 0.28 ? 1 : k < 0.74 ? blink(k, 9) : 0, 1, 0.3, k < 0.28 ? BLUE : RED, k < 0.28 ? 1 : k < 0.8 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.62), acts: K.wrap(acts), glow: K.glow,
        /* the screen shimmers while the desk waits */
        idle: function (t) { K.idle(t); if (K.live) shine(rows, 0.3 + 0.12 * Math.sin(t * 2.3 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- hopper */
  PARTS.hopper = {
    size: [1.6, 2.15, 1.6],
    acts: ['rest', 'fill', 'drop', 'over', 'allocate'].concat(names('fill', 3), names('drop', 3), names('over', 3)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var n = int(opt.bins, 1, 3, 3), pick = int(opt.bin, 1, n, Math.ceil(n / 2)) - 1, nm = opt.names || ['LAB', 'MATERIAL', 'TRAVEL'];
      var pitch = n === 3 ? 0.46 : n === 2 ? 0.64 : 0, wt = n === 3 ? 0.4 : n === 2 ? 0.54 : 0.66, dt = 0.36, wb = 0.14, ZC = -0.56, Y0 = 1.16, Y1 = 1.7, xs = [], i;
      var REST = 0.45, FULL = 0.95, LOW = 0.08, SPAN = Y1 - Y0 - 0.05, HW = (n - 1) * pitch / 2 + 0.16, L = [0, 0, 0], cols = [];
      base(K, { label: lab(opt, 'COSTS') });
      for (i = 0; i < n; i++) xs.push((i - (n - 1) / 2) * pitch);
      /* two side frames carry the cross beams the bins hang from */
      [-1, 1].forEach(function (s) {
        st.slab(s * 0.71, 0.5, ZC, 0.06, 1.1, 0.32, 0.02, { bev: 0.012 });
        dk.box(s * 0.71, 0.56, ZC, 0.1, 0.12, 0.38, 0.016);
        [0.78, 1.1, 1.42].forEach(function (y) { br.bolt(s * 0.71 + s * 0.031, y, ZC, s > 0 ? 'x' : '-x', 0.018); });
      });
      [-0.19, 0.19].forEach(function (dz) { dk.box(0, 1.585, ZC + dz * 1.04, 1.48, 0.05, 0.04, 0.01); });
      xs.forEach(function (x, j) {
        var T = [[-wt / 2, -dt / 2], [wt / 2, -dt / 2], [wt / 2, dt / 2], [-wt / 2, dt / 2]], B = [[-wb / 2, -wb / 2], [wb / 2, -wb / 2], [wb / 2, wb / 2], [-wb / 2, wb / 2]];
        var H = [[0, -1], [1, 0], [0, 1], [-1, 0]], w;
        /* three steel walls, outside and inside; the front wall is glass */
        for (w = 0; w < 4; w++) {
          if (w === 2) continue;
          var q = (w + 1) % 4, a = [x + B[w][0], Y0, ZC + B[w][1]], b = [x + B[q][0], Y0, ZC + B[q][1]], c = [x + T[q][0], Y1, ZC + T[q][1]], d = [x + T[w][0], Y1, ZC + T[w][1]];
          quadN(st, a, b, c, d, [H[w][0], -0.3, H[w][1]]);
          var e = 0.014, ix = H[w][0] * e, iz = H[w][1] * e;
          quadN(dk, [a[0] - ix, a[1], a[2] - iz], [b[0] - ix, b[1], b[2] - iz], [c[0] - ix, c[1], c[2] - iz], [d[0] - ix, d[1], d[2] - iz], [-H[w][0], 0.3, -H[w][1]]);
        }
        /* rim: back and sides in steel, the front band carries the name */
        st.box(x, Y1 + 0.02, ZC - dt / 2, wt + 0.04, 0.05, 0.03, 0.008);
        [-1, 1].forEach(function (s) { st.box(x + s * wt / 2, Y1 + 0.02, ZC, 0.03, 0.05, dt + 0.03, 0.008); br.bolt(x + s * wt / 2, Y1 + 0.048, ZC - dt / 2, 'y', 0.014); });
        dk.box(x, Y1 - 0.02, ZC + dt / 2 + 0.006, wt + 0.04, 0.13, 0.03, 0.008);
        var txt = word(nm[j] == null ? '' : nm[j], 9);
        if (txt) st.text(txt, x, Y1 - 0.02, ZC + dt / 2 + 0.0222, Math.min(0.066, (wt - 0.04) * 7 / Math.max(1, txt.length * 6 - 1)));
        /* the glass corner posts, throat, slide gate */
        [-1, 1].forEach(function (s) { st.rod([x + s * wb / 2, Y0, ZC + wb / 2], [x + s * wt / 2, Y1 - 0.08, ZC + dt / 2], 0.018); });
        dk.cyl(x, Y0 - 0.05, ZC, 0.065, 0.12, { seg: 10 });
        st.box(x + 0.03, Y0 - 0.1, ZC, 0.2, 0.016, 0.15, 0.004);
        br.cyl(x + 0.14, Y0 - 0.1, ZC, 0.022, 0.04, { ax: 'x', seg: 8 });
        /* the load: a gold column behind the glass */
        cols.push(K.own(cached('hopCol', function (m) { m.cyl(0, 0.5, 0, 0.5, 1, { seg: 14, bev: 0, cap: 1 }); }), 'gold', [x, Y0 + 0.01, ZC], null, { scale: [0.2, 0.2, 0.2], cast: false }));
      });
      var pane = K.own(cached('hopPane' + n, function (m) {
        xs.forEach(function (x) { quadN(m, [x - wb / 2, Y0, ZC + wb / 2], [x + wb / 2, Y0, ZC + wb / 2], [x + wt / 2, Y1 - 0.08, ZC + dt / 2], [x - wt / 2, Y1 - 0.08, ZC + dt / 2], [0, -0.3, 1]); });
      }), 'steel', null, null, { alpha: 0.2, cast: false, edge: false, rough: 0.08 });
      /* the collecting tray under the gates, narrowing toward the channel */
      var yb = 0.98, yf = 0.75, zb = -0.66, zf = -0.2, hf = 0.17;
      quadN(st, [-HW, yb, zb], [HW, yb, zb], [hf, yf, zf], [-hf, yf, zf], [0, 1, 0.3]);
      [-1, 1].forEach(function (s) {
        st.rod([s * HW, yb + 0.03, zb], [s * hf, yf + 0.03, zf], 0.035);
        dk.rod([s * HW * 0.8, 0.5, -0.6], [s * HW * 0.8, yb - 0.02, -0.6], 0.035);
      });
      st.box(0, yb + 0.03, zb, HW * 2 + 0.03, 0.07, 0.03, 0.006);
      dk.box(0, 0.62, -0.42, 0.24, 0.24, 0.04, 0.012);
      nv.box(0, 0.74, -0.44, 0.3, 0.03, 0.08, 0.01);
      var slug = K.own(cached('hopSlug', function (m) {
        m.cyl(0, 0.02, 0, 0.07, 0.036, { seg: 12, bev: 0.008 }); m.cyl(0.01, 0.058, -0.006, 0.07, 0.036, { seg: 12, bev: 0.008 });
      }), 'gold', [0, 1, ZC], null, { cast: false, visible: false });
      K.flush();
      function show(lc, lv, hot) {
        for (var j = 0; j < n; j++) { var h = 0.02 + cl(L[j] / 1.2) * 1.2 * SPAN, w = 0.15 + 0.14 * cl(L[j]); cols[j].scale[0] = cols[j].scale[2] = w; cols[j].scale[1] = h; shine(cols[j], j === hot ? 0.55 : 0); cols[j].glowColor = 'gold'; }
        K.status(lc, lv);
      }
      function at(j, u) {   // the slug on its way from gate j down the tray to the token
        var x = xs[j], p = slug.pos;
        slug.visible = u > 0 && u < 1;
        if (u < 0.2) { var a = u / 0.2; p[0] = x; p[1] = Y0 - 0.12 - (Y0 - 0.12 - yb) * a * a; p[2] = ZC; }
        else if (u < 0.75) { var b = (u - 0.2) / 0.55; p[0] = x + (x * 0.3 - x) * b; p[1] = yb + (yf - yb) * b; p[2] = ZC + (zf - ZC) * b; }
        else { var c = (u - 0.75) / 0.25; p[0] = x * 0.3 * (1 - c); p[1] = yf - (yf - 0.66) * c * c; p[2] = zf + (0 - zf) * c; }
      }
      function rest() { L[0] = L[1] = L[2] = REST; slug.visible = false; show(OFF, 0, -1); }
      function fill(j) {
        return { dur: 1.5, run: function (k) {
          if (k <= 0) return rest();
          for (var q = 0; q < n; q++) L[q] = q < j ? FULL : REST;
          L[j] = REST + (FULL - REST) * ss(seg(k, 0.32, 0.8));
          var u = seg(k, 0.04, 0.34);
          slug.visible = u > 0 && u < 1; slug.pos[0] = xs[j]; slug.pos[1] = 2.06 - (2.06 - Y1 + 0.1) * u * u; slug.pos[2] = ZC;
          show(k < 0.8 ? BLUE : GREEN, 1, k > 0.3 && k < 0.9 ? j : -1);
        } };
      }
      function drop(j) {
        return { dur: 1.7, run: function (k) {
          if (k <= 0) return rest();
          L[0] = L[1] = L[2] = REST; L[j] = REST - (REST - LOW) * ss(seg(k, 0.08, 0.5));
          at(j, seg(k, 0.12, 0.8));
          show(k < 0.8 ? BLUE : GREEN, 1, k < 0.5 ? j : -1);
        } };
      }
      function over(j) {
        return { dur: 1.6, run: function (k) {
          if (k <= 0) return rest();
          L[0] = L[1] = L[2] = REST; L[j] = REST + (1.13 - REST) * back(seg(k, 0.06, 0.5)) + (k > 0.5 ? 0.012 * Math.sin(k * 70) : 0);
          var u = seg(k, 0.5, 0.95);
          slug.visible = u > 0 && u < 1; slug.pos[0] = xs[j] + 0.1 * u; slug.pos[1] = Y1 + 0.12 + 0.2 * Math.abs(Math.sin(u * PI * 2)) * (1 - u); slug.pos[2] = ZC + 0.1 * u;
          show(k < 0.4 ? BLUE : RED, k < 0.4 ? 1 : k < 0.85 ? blink(k, 9) : 1, j);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: rest },
        fill: fill(pick), drop: drop(pick), over: over(pick),
        /* every bin starts full and gives its share to the product, one after the other */
        allocate: { dur: 1.2 + 0.7 * n, run: function (k) {
          if (k <= 0) return rest();
          var w = 0.9 / n, hot = -1, j;
          slug.visible = false;
          for (j = 0; j < n; j++) {
            var a = 0.04 + j * w, u = seg(k, a + 0.02, a + w);
            L[j] = FULL - (FULL - LOW) * ss(seg(k, a, a + w * 0.7));
            if (u > 0 && u < 1) { at(j, u); hot = j; }
          }
          show(k < 0.94 ? BLUE : GREEN, 1, hot);
        } }
      };
      for (i = 0; i < 3; i++) { var b = Math.min(i, n - 1); acts['fill' + (i + 1)] = fill(b); acts['drop' + (i + 1)] = drop(b); acts['over' + (i + 1)] = over(b); }
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* the loads glint in turn while the bins wait */
        idle: function (t) { K.idle(t); if (K.live) for (var j = 0; j < n; j++) shine(cols[j], 0.1 + 0.1 * Math.sin(t * 1.3 + j * 2.1 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- gauge */
  var ZG = [0.1, 0.46, 0.28], ZA = [0.72, 0.46, 0.08], ZR = [0.66, 0.16, 0.12];
  PARTS.gauge = {
    size: [1.6, 2.05, 1.6],
    acts: ['rest', 'measure', 'warn', 'over', 'zero'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var CY = 1.42, CZ = -0.52, R = 0.54, ZF = CZ + 0.105, A0 = PI * 7 / 6, SW = PI * 4 / 3, V0 = opt.at == null ? 0.1 : cl(+opt.at), i;
      function ang(v) { return A0 - v * SW; }
      base(K, { label: lab(opt, 'BUDGET') });
      /* pedestal, neck, the round case */
      st.slab(0, 0.5, -0.56, 0.62, 0.34, 0.32, 0.06, { bev: 0.03 });
      [-1, 1].forEach(function (s) { br.bolt(s * 0.24, 0.845, -0.46, 'y', 0.018); dk.box(s * 0.5, 0.56, -0.56, 0.2, 0.12, 0.2, 0.02); });
      dk.cyl(0, 0.9, -0.56, 0.11, 0.14, { seg: 14 });
      dk.cyl(0, CY, CZ, R, 0.2, { ax: 'z', seg: 36, bev: 0.03 });
      nv.tube(0, CY, ZF + 0.012, R + 0.035, R - 0.04, 0.07, { ax: 'z', seg: 36, bev: 0.016 });
      st.cyl(0, CY, ZF, R - 0.04, 0.012, { ax: 'z', seg: 36, cap: 1, bev: 0 });
      for (i = 0; i < 8; i++) br.bolt(Math.cos(i * TAU / 8 + 0.39) * (R - 0.003), CY + Math.sin(i * TAU / 8 + 0.39) * (R - 0.003), ZF + 0.047, 'z', 0.016);
      /* scale: ticks every twelfth, a long one every quarter, a brass limit mark at 0.8 */
      for (i = 0; i <= 12; i++) (function (a, long) {
        dk.at([0, CY, ZF + 0.008], [0, 0, a], function (m) { m.box(R - 0.085 - (long ? 0.02 : 0), 0, 0, long ? 0.08 : 0.04, long ? 0.018 : 0.012, 0.005, 0); });
      })(ang(i / 12), i % 3 === 0);
      br.at([0, CY, ZF + 0.012], [0, 0, ang(0.8)], function (m) { m.prism([[R - 0.03, 0], [R + 0.03, 0.03], [R + 0.03, -0.03]], 0.02); });
      var unitTxt = word(opt.unit == null ? '%' : opt.unit, 6);
      if (unitTxt) dk.text(unitTxt, 0, CY - 0.25, ZF + 0.0065, Math.min(0.075, 0.3 * 7 / Math.max(1, unitTxt.length * 6 - 1)));
      dk.box(0, CY - 0.36, ZF + 0.008, 0.2, 0.05, 0.006, 0);
      /* the three zones of the scale */
      function zone(key, v0, v1, dim) {
        return K.own(cached('gz' + key, function (m) { m.tube(0, 0, 0, R - 0.14, R - 0.215, 0.01, { ax: 'z', seg: Math.max(4, Math.round((v1 - v0) * 26)), arc: (v1 - v0) * 2 / 3, a0: -ang(v0), bev: 0, inner: false }); }), dim, [0, CY, ZF + 0.011], null, { cast: false });
      }
      var zg = zone('g', 0, 0.6, ZG), za = zone('a', 0.6, 0.8, ZA), zr = zone('r', 0.8, 1, ZR);
      /* needle and its brass cap */
      var ng = K.grp([0, CY, ZF + 0.03], [0, 0, ang(V0)]), nm = K.m('danger', ng);
      nm.prism([[-0.12, -0.024], [-0.12, 0.024], [R - 0.13, 0.006], [R - 0.13, -0.006]], 0.014, { rim: false });
      nm.cyl(-0.12, 0, 0, 0.04, 0.014, { ax: 'z', seg: 10 });
      br.cyl(0, CY, ZF + 0.045, 0.055, 0.03, { ax: 'z', seg: 14, cap: 1 });
      /* conduit from the case down into the body */
      dk.cyl(0.34, 0.95, -0.6, 0.022, 0.5, { seg: 6, cap: 0 });
      br.cyl(0.34, 0.71, -0.6, 0.035, 0.03, { seg: 8 });
      K.flush();
      function pose(v, g, a, r, lc, lv) {
        ng.rot[2] = ang(v);
        tint(zg, ZG, GREEN, g); tint(za, ZA, AMBER, a); tint(zr, ZR, RED, r);
        K.status(lc, lv);
      }
      function to(T, k) { return V0 + (T - V0) * eo(seg(k, 0.06, 0.5)) + 0.05 * swing(seg(k, 0.5, 1), 3, 4); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(V0, 0, 0, 0, OFF, 0); } },
        measure: { dur: 1.8, run: function (k) { if (k <= 0) return pose(V0, 0, 0, 0, OFF, 0); pose(to(0.42, k), seg(k, 0.4, 0.6) * 0.8, 0, 0, k < 0.6 ? BLUE : GREEN, 1); } },
        warn: { dur: 1.8, run: function (k) { if (k <= 0) return pose(V0, 0, 0, 0, OFF, 0); pose(to(0.7, k), 0, seg(k, 0.4, 0.6) * 0.85, 0, k < 0.55 ? BLUE : AMBER, 1); } },
        over: { dur: 1.9, run: function (k) {
          if (k <= 0) return pose(V0, 0, 0, 0, OFF, 0);
          pose(to(0.93, k) + (k > 0.5 ? 0.012 * Math.sin(k * 95) : 0), 0, 0, k < 0.42 ? 0 : k < 0.86 ? 0.35 + 0.65 * blink(k, 10) : 1, k < 0.42 ? BLUE : RED, k < 0.42 ? 1 : k < 0.86 ? blink(k, 10) : 1);
        } },
        /* nothing to read: the needle falls to the stop and the scale goes dark */
        zero: { dur: 1.4, run: function (k) {
          if (k <= 0) return pose(V0, 0, 0, 0, OFF, 0);
          pose(V0 * (1 - eo(seg(k, 0.08, 0.4))) + 0.03 * bump(k, 0.4, 0.6), 0, 0, 0, AMBER, k < 0.8 ? blink(k, 7) : 1);
          zg.color = za.color = zr.color = OFF;
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.08), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) ng.rot[2] = ang(V0 + 0.012 * Math.sin(t * 1.7 + K.ph) + 0.005 * Math.sin(t * 5.3)); } };
    }
  };

  /* --------------------------------------------------------------- tracker */
  PARTS.tracker = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'scan', 'open', 'part', 'done', 'flag'].concat(names('open', 5), names('part', 5), names('done', 5), names('flag', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var n = int(opt.rows, 3, 5, 4), pick = int(opt.row, 1, n, 1) - 1, tags = opt.tags || [], fills = opt.fills || [0.62, 0.4, 0.85, 0.25, 0.5];
      var TILT = -0.16, BO = [0, 0.93, -0.53], BR = [TILT, 0, 0], H = 0.94, P = (H - 0.16) / n, BH = P * 0.5, XL = -0.2, BL = 0.76, ys = [], i;
      base(K, { label: lab(opt, 'TRACKER') });
      st.slab(0, 0.5, -0.57, 1.46, 0.1, 0.34, 0.05, { bev: 0.02 });
      [-1, 1].forEach(function (s) {
        st.box(s * 0.56, 0.78, -0.62, 0.08, 0.4, 0.08, 0.014);
        dk.box(s * 0.56, 0.62, -0.62, 0.16, 0.06, 0.16, 0.014);
        br.bolt(s * 0.56, 0.9, -0.578, 'z', 0.018);
      });
      for (i = 0; i < n; i++) ys.push(H - 0.1 - P * (i + 0.5));
      /* the board leans back a little; everything on it is laid out in its own frame */
      dk.at(BO, BR, function (m) {
        m.box(0, H / 2, -0.045, 1.4, H, 0.09, 0.022);
        for (var j = 0; j < n; j++) m.box(XL + BL / 2, ys[j], 0.002, BL + 0.03, BH + 0.03, 0.006, 0);
      });
      nv.at(BO, BR, function (m) {
        m.box(0, H + 0.01, -0.045, 1.46, 0.06, 0.13, 0.018);
        m.box(0, -0.005, -0.045, 1.46, 0.05, 0.13, 0.016);
        for (var j = 0; j < n; j++) m.box(XL + BL * cl(fills[j] == null ? 0.5 : fills[j]) / 2, ys[j], 0.012, BL * cl(fills[j] == null ? 0.5 : fills[j]), BH, 0.016, 0.005);
      });
      st.at(BO, BR, function (m) {
        m.box(0, H - 0.05, 0.003, 1.3, 0.008, 0.006, 0);
        for (var j = 0; j < n; j++) {
          var t = word(tags[j] == null ? '' : tags[j], 8), q;
          if (t) m.text(t, -0.66, ys[j], 0.003, Math.min(BH * 0.78, 0.42 * 7 / Math.max(1, t.length * 6 - 1)), { align: 'l' });
          else m.box(-0.46, ys[j], 0.004, 0.36, BH * 0.3, 0.006, 0);
          for (q = 0; q <= 4; q++) m.box(XL + BL * q / 4, ys[j] - BH / 2 - 0.022, 0.003, 0.008, q % 2 ? 0.014 : 0.024, 0.006, 0);
          m.box(XL + BL + 0.06, ys[j], 0.004, 0.06, BH + 0.02, 0.008, 0.004);
        }
      });
      br.at(BO, BR, function (m) { [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(function (c) { m.bolt(c[0] * 0.66, 0.035 + c[1] * (H - 0.07), 0.003, 'z', 0.016); }); });
      /* what an act moves: the bar of one row, the dark mask beyond it, its status light, the scan line */
      var bg = K.grp(BO, BR);
      var bar = K.own(cached('trBar', function (m) { m.box(BL / 2, 0, 0, BL, 1, 0.02, 0); }), BLUE, [XL, 0, 0.014], bg, { cast: false, visible: false, scale: [1, BH, 1] });
      var mask = K.own(cached('trMask', function (m) { m.box(-BL / 2, 0, 0, BL, 1, 0.018, 0); }), 'steelDark', [XL + BL + 0.002, 0, 0.014], bg, { cast: false, visible: false, edge: false, scale: [1, BH + 0.004, 1] });
      var pill = K.own(cached('trPill', function (m) { m.box(0, 0, 0, 0.044, 1, 0.012, 0); }), OFF, [XL + BL + 0.06, 0, 0.012], bg, { cast: false, visible: false, scale: [1, BH, 1] });
      var sweep = K.own(cached('trSweep', function (m) { m.box(0, 0, 0, 1.32, 0.014, 0.012, 0); }), BLUE, [0, 0, 0.03], bg, { cast: false, visible: false });
      K.flush();
      function f0(r) { return cl(fills[r] == null ? 0.5 : fills[r]); }
      function pose(r, f, col, gv, pv, sw, lc, lv) {
        var on = r >= 0;
        bar.visible = mask.visible = pill.visible = on;
        if (on) {
          bar.pos[1] = mask.pos[1] = pill.pos[1] = ys[r];
          f = cl(f); bar.scale[0] = Math.max(f, 0.002); mask.scale[0] = Math.max(1 - f, 0.002);
          bar.color = col; bar.glowColor = col; shine(bar, gv); light(pill, col, pv);
        }
        sweep.visible = sw >= 0;
        if (sweep.visible) { sweep.pos[1] = H - 0.07 - sw * (H - 0.12); shine(sweep, 0.9); }
        K.status(lc, lv);
      }
      function rest() { pose(-1, 0, BLUE, 0, 0, -1, OFF, 0); }
      function open(r) { return { dur: 1.2, run: function (k) { if (k <= 0) return rest(); pose(r, 0.12 * back(seg(k, 0.08, 0.45)), AMBER, 0.45 + 0.3 * bump(k, 0.45, 0.9), 1, -1, k < 0.6 ? BLUE : GREEN, 1); } }; }
      function part(r) { return { dur: 1.5, run: function (k) { if (k <= 0) return rest(); pose(r, 0.5 * eo(seg(k, 0.08, 0.6)), AMBER, 0.5, k < 0.6 ? 1 : 0.4 + 0.6 * blink(k, 6), -1, k < 0.6 ? BLUE : AMBER, 1); } }; }
      function done(r) { return { dur: 1.6, run: function (k) { if (k <= 0) return rest(); var g = k >= 0.68; pose(r, f0(r) + (1 - f0(r)) * eo(seg(k, 0.06, 0.68)), g ? GREEN : BLUE, g ? 0.5 + 0.4 * bump(k, 0.68, 1) : 0.5, 1, -1, g ? GREEN : BLUE, 1); } }; }
      function flag(r) { return { dur: 1.5, run: function (k) { if (k <= 0) return rest(); var b = k < 0.82 ? blink(k, 8) : 1; pose(r, f0(r), RED, 0.25 + 0.55 * b, b, -1, RED, b); } }; }
      var acts = {
        rest: { dur: 0.6, run: rest },
        /* a review of every row: the scan line runs down the board */
        scan: { dur: 2.4, run: function (k) { if (k <= 0) return rest(); pose(-1, 0, BLUE, 0, 0, k < 0.9 ? ss(seg(k, 0.05, 0.88)) : -1, k < 0.9 ? BLUE : GREEN, 1); } },
        open: open(pick), part: part(pick), done: done(pick), flag: flag(pick)
      };
      for (i = 0; i < 5; i++) { var r = Math.min(i, n - 1); acts['open' + (i + 1)] = open(r); acts['part' + (i + 1)] = part(r); acts['done' + (i + 1)] = done(r); acts['flag' + (i + 1)] = flag(r); }
      acts.rest.run(0);
      return { anchors: anchors(1.98), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (nv.node) shine(nv.node, Math.max(K.gv * 0.5, 0.1 + 0.08 * Math.sin(t * 1.1 + K.ph))); } };
    }
  };

  /* ------------------------------------------------------------------ wall */
  PARTS.wall = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'refresh', 'pick', 'blank', 'alert'].concat(names('pick', 7)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var n = int(opt.bars, 3, 7, 7), pick = int(opt.bar, 1, n, 1) - 1, hs = opt.heights || [0.55, 0.8, 0.62, 1, 0.7, 0.45, 0.85];
      var ZS = -0.6, ZF = ZS + 0.062, YB = 1.14, HM = 0.66, CX0 = -0.64, CW = 0.82, pitch = CW / n, cw = pitch * 0.62, DX = 0.45, DY = 1.66, xs = [], hh = [], i;
      for (i = 0; i < n; i++) { xs.push(CX0 + pitch * (i + 0.5)); hh.push(Math.max(0.05, cl(hs[i] == null ? 0.5 : +hs[i])) * HM); }
      base(K, { label: lab(opt, 'DASHBOARD') });
      /* two stout posts, a foot rail, the screen body */
      [-1, 1].forEach(function (s) {
        st.slab(s * 0.48, 0.5, -0.6, 0.14, 0.5, 0.14, 0.03, { bev: 0.015 });
        dk.box(s * 0.48, 0.56, -0.6, 0.26, 0.12, 0.24, 0.02);
        br.bolt(s * 0.48, 0.82, -0.528, 'z', 0.018);
      });
      dk.cyl(0, 0.74, -0.6, 0.025, 0.84, { ax: 'x', seg: 8, cap: 0 });
      nv.box(0, 1.5, ZS, 1.5, 1.06, 0.11, 0.035);
      dk.box(0, 1.5, ZF - 0.008, 1.4, 0.96, 0.012, 0.004);
      for (i = 0; i < 7; i++) dk.box(-0.48 + i * 0.16, 1.5, ZS - 0.058, 0.1, 0.5, 0.008, 0);
      /* chart axes and three grid lines, the KPI ring and three read-outs */
      st.box(CX0 + CW / 2, YB - 0.012, ZF, CW + 0.04, 0.012, 0.006, 0);
      st.box(CX0 - 0.016, YB + HM / 2, ZF, 0.008, HM + 0.03, 0.006, 0);
      for (i = 1; i <= 3; i++) st.box(CX0 + CW / 2, YB + HM * i / 3, ZF - 0.002, CW, 0.004, 0.004, 0);
      st.tube(DX, DY, ZF, 0.18, 0.13, 0.008, { ax: 'z', seg: 24, bev: 0, inner: false });
      [0.38, 0.26, 0.32].forEach(function (l, j) {
        st.box(DX - 0.19 + l / 2, 1.36 - j * 0.085, ZF, l, 0.03, 0.006, 0);
        br.box(DX + 0.2, 1.36 - j * 0.085, ZF, 0.03, 0.03, 0.006, 0);
      });
      var ttl = word(opt.title == null ? '' : opt.title, 10);
      if (ttl) st.text(ttl, CX0 - 0.02, 1.915, ZF, 0.055, { align: 'l' }); else st.box(CX0 + 0.14, 1.915, ZF, 0.32, 0.03, 0.006, 0);
      br.box(DX, 1.915, ZF, 0.42, 0.012, 0.006, 0);
      /* the columns rise together from the base line; one gold column marks a pick */
      var cols = K.own(cached('wlCols' + n + ':' + hh.join(','), function (m) { for (var j = 0; j < n; j++) m.box(xs[j], hh[j] / 2, 0, cw, hh[j], 0.03, 0.006); }), BLUE, [0, YB, ZF + 0.012], null, { cast: false, glowColor: 'signal' });
      var mark = K.own(cached('wlMark', function (m) { m.box(0, 0.5, 0, 1, 1, 0.04, 0); }), 'gold', [0, YB, ZF + 0.014], null, { cast: false, visible: false, scale: [cw + 0.016, 0.1, 1] });
      var ring = K.own(cached('wlRing', function (m) { m.tube(0, 0, 0, 0.18, 0.13, 0.014, { ax: 'z', seg: 20, arc: 0.72, a0: -HALF, bev: 0, inner: false }); }), GREEN, [DX, DY, ZF + 0.006], null, { cast: false });
      K.flush();
      function pose(sc, cg, p, ph, pg, rc, rv, lc, lv) {
        cols.scale[1] = Math.max(sc, 0.02); shine(cols, cg);
        mark.visible = p >= 0 && ph > 0.01;
        if (mark.visible) { mark.pos[0] = xs[p]; mark.scale[1] = Math.max(0.01, hh[p] * ph + 0.012); shine(mark, pg); }
        ring.color = rc; ring.glowColor = rc; shine(ring, rv);
        K.status(lc, lv);
      }
      function rest() { pose(1, 0.25, -1, 0, 0, GREEN, 0.3, OFF, 0); }
      function pk(p) { return { dur: 1.5, run: function (k) { if (k <= 0) return rest(); pose(1, 0.12, p, eo(seg(k, 0.08, 0.5)), 0.45 + 0.4 * bump(k, 0.4, 1), GREEN, 0.3 + 0.5 * bump(k, 0.4, 0.8), k < 0.5 ? BLUE : GREEN, 1); } }; }
      var acts = {
        rest: { dur: 0.6, run: rest },
        refresh: { dur: 2.0, run: function (k) {
          if (k <= 0) return rest();
          pose(1 - 0.96 * ei(seg(k, 0.05, 0.3)) + 0.96 * back(seg(k, 0.38, 0.8)), 0.25 + 0.6 * bump(k, 0.4, 0.95), -1, 0, 0, GREEN, 0.3 + 0.7 * bump(k, 0.7, 1), k < 0.8 ? BLUE : GREEN, 1);
        } },
        pick: pk(pick),
        /* the breakdown is gone: every column falls to one flat line and stays there */
        blank: { dur: 1.6, run: function (k) {
          if (k <= 0) return rest();
          pose(1 - 0.94 * ss(seg(k, 0.08, 0.5)), 0.1, -1, 0, 0, AMBER, k < 0.5 ? 0.3 : 0.4 + 0.6 * blink(k, 6), k < 0.5 ? BLUE : AMBER, 1);
        } },
        alert: { dur: 1.5, run: function (k) {
          if (k <= 0) return rest();
          var b = k < 0.84 ? blink(k, 9) : 1;
          pose(1, 0.12, -1, 0, 0, RED, 0.3 + 0.7 * b, RED, b);
        } }
      };
      for (i = 0; i < 7; i++) acts['pick' + (i + 1)] = pk(Math.min(i, n - 1));
      acts.rest.run(0);
      return { anchors: anchors(2.12), acts: K.wrap(acts), glow: K.glow,
        /* the ring turns slowly, the columns breathe */
        idle: function (t) { K.idle(t); ring.rot[2] = -K.creep(t, 0.5); if (K.live) shine(cols, 0.22 + 0.1 * Math.sin(t * 1.2 + K.ph)); } };
    }
  };

  /* ------------------------------------------------------------- statement */
  PARTS.statement = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'print', 'run', 'jam'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pp = K.m('paper');
      var SA = 0.536, SY = 0.86, SZ = -0.366, SL = 0.38, RC = [0, 1.3, -0.6], i;
      base(K, { label: lab(opt, 'STATEMENT') });
      /* the housing, its slot, the delivery tray that slopes to the channel */
      nv.slab(0, 0.5, -0.56, 1.16, 0.56, 0.38, 0.07, { bev: 0.035 });
      dk.box(0, SY, SZ - 0.002, 0.56, 0.04, 0.012, 0.004);
      st.at([0, SY - 0.012, SZ], [SA, 0, 0], function (m) {
        m.box(0, -0.008, 0.15, 0.56, 0.014, 0.3, 0.004);
        [-1, 1].forEach(function (s) { m.box(s * 0.275, 0.012, 0.15, 0.016, 0.05, 0.3, 0.005); });
      });
      /* the head rail and the control strip */
      dk.box(0, 0.965, SZ + 0.012, 0.9, 0.03, 0.03, 0.006);
      [-1, 1].forEach(function (s) { st.box(s * 0.46, 0.965, SZ + 0.006, 0.03, 0.07, 0.04, 0.006); });
      dk.box(0.36, 0.66, SZ + 0.002, 0.24, 0.1, 0.01, 0.003);
      br.cyl(0.3, 0.66, SZ + 0.012, 0.022, 0.014, { ax: 'z', seg: 10, cap: 1 });
      st.cyl(0.38, 0.66, SZ + 0.012, 0.022, 0.014, { ax: 'z', seg: 10, cap: 1 });
      for (i = 0; i < 5; i++) dk.box(-0.44 + i * 0.045, 0.66, SZ + 0.002, 0.02, 0.12, 0.008, 0);
      /* the paper roll on two cheeks, the web going down into the housing */
      [-1, 1].forEach(function (s) {
        st.at([s * 0.43, 1.06, RC[2]], [0, HALF, 0], function (m) { m.prism([[-0.16, 0], [0.16, 0], [0.06, 0.29], [-0.06, 0.29]], 0.035); });
        br.cyl(s * 0.46, RC[1], RC[2], 0.05, 0.03, { ax: s > 0 ? 'x' : '-x', seg: 12, cap: 1 });
        br.tube(s * 0.375, RC[1], RC[2], 0.21, 0.04, 0.02, { ax: 'x', seg: 18 });
      });
      pp.cyl(0, RC[1], RC[2], 0.185, 0.7, { ax: 'x', seg: 20, bev: 0.006 });
      pp.box(0, 1.17, RC[2] + 0.187, 0.6, 0.24, 0.006, 0);
      dk.box(0, 1.062, RC[2] + 0.187, 0.66, 0.012, 0.04, 0.004);
      /* the sheet leaves the slot and slides down the tray; the print head rides the rail */
      var shg = K.grp([0, SY, SZ], [SA, 0, 0]), fg = K.grp([0, 0, 0], null, shg);
      var sheet = K.own(cached('stSheet', function (m) { m.box(0, 0.003, -SL / 2 + 0.02, 0.46, 0.006, SL, 0.002); }), 'paper', null, fg);
      var ink = K.own(cached('stInk', function (m) {
        m.box(-0.06, 0.0075, -0.03, 0.3, 0.003, 0.03, 0);
        [0.36, 0.3, 0.38, 0.26, 0.34, 0.2].forEach(function (l, j) { m.box(-0.2 + l / 2, 0.0075, -0.075 - j * 0.042, l, 0.003, 0.014, 0); });
        m.box(0.15, 0.0075, -0.33, 0.12, 0.003, 0.022, 0);
      }), 'navy', null, fg, { cast: false, glowColor: 'gold' });
      var head = K.own(cached('stHead', function (m) { m.box(0, 0, 0, 0.13, 0.11, 0.09, 0.016); m.box(0, -0.065, 0.01, 0.05, 0.03, 0.05, 0.006); }), 'brass', [0, 0.955, SZ + 0.05], null, { glowColor: 'gold' });
      K.flush();
      function pose(f, hx, hg, ig, lc, lv) {
        fg.pos[2] = f; head.pos[0] = hx; shine(head, hg); shine(ink, ig);
        K.status(lc, lv);
      }
      function rest() { pose(0, -0.3, 0, 0, OFF, 0); }
      var acts = {
        rest: { dur: 0.6, run: rest },
        print: { dur: 1.9, run: function (k) {
          if (k <= 0) return rest();
          var u = seg(k, 0.06, 0.84);
          pose(0.2 * stairs(u, 3), -0.3 * Math.cos(u * TAU * 3), bump(k, 0.04, 0.88) * 0.7, 0, k < 0.86 ? BLUE : GREEN, 1);
        } },
        /* the long run: five passes, the whole sheet comes out and lies over the product */
        run: { dur: 2.8, run: function (k) {
          if (k <= 0) return rest();
          var u = seg(k, 0.05, 0.86);
          pose(0.345 * stairs(u, 5), -0.3 * Math.cos(u * TAU * 5), bump(k, 0.04, 0.9) * 0.7, bump(k, 0.84, 1) * 0.8, k < 0.88 ? BLUE : GREEN, 1);
        } },
        jam: { dur: 1.7, run: function (k) {
          if (k <= 0) return rest();
          var j = k > 0.3 && k < 0.78 ? Math.sin(k * 110) : 0;
          pose(0.1 * ss(seg(k, 0.06, 0.3)) + 0.006 * j, -0.3 * Math.cos(seg(k, 0.06, 0.3) * PI) + 0.012 * j, 0, 0, k < 0.3 ? BLUE : AMBER, k < 0.3 ? 1 : k < 0.82 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.6), acts: K.wrap(acts), glow: K.glow,
        /* the head drifts along its rail while the printer waits */
        idle: function (t) { K.idle(t); if (K.live) head.pos[0] = -0.3 + 0.05 * (1 + Math.sin(t * 0.7 + K.ph)); } };
    }
  };

  /* -------------------------------------------------------------- approver */
  PARTS.approver = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'approve', 'reject', 'review', 'hold'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var PV = [0, 0.98, -0.58], UPA = -0.9, LEN = 0.58, i;
      base(K, { label: lab(opt, 'APPROVE'), flat: true });
      /* the raised back of the desk, the blotter */
      st.slab(0, 0.5, -0.57, 1.46, 0.22, 0.34, 0.05, { bev: 0.025 });
      nv.box(0, 0.6, 0, 0.78, 0.006, 0.52, 0.003);
      /* the stamp column and its yoke */
      br.cyl(0, 0.735, PV[2], 0.11, 0.03, { seg: 14 });
      st.cyl(0, 0.86, PV[2], 0.05, 0.24, { seg: 10, cap: 0 });
      [-1, 1].forEach(function (s) { br.box(s * 0.105, PV[1], PV[2], 0.03, 0.15, 0.13, 0.012); });
      br.box(0, PV[1] - 0.075, PV[2], 0.24, 0.03, 0.13, 0.01);
      /* in and out trays on the left */
      [0.735, 0.83].forEach(function (y, j) {
        nv.box(-0.5, y, -0.57, 0.38, 0.022, 0.28, 0.006);
        nv.box(-0.5, y + 0.03, -0.705, 0.38, 0.06, 0.016, 0.005);
        [-1, 1].forEach(function (s) { nv.box(-0.5 + s * 0.185, y + 0.03, -0.57, 0.016, 0.06, 0.28, 0.005); });
        st.box(-0.5, y + 0.022 + j * 0.006, -0.56, 0.3, 0.022 + j * 0.012, 0.22, 0.004);
      });
      [[-0.68, -0.7], [-0.32, -0.7]].forEach(function (p) { dk.cyl(p[0], 0.8, p[1], 0.012, 0.12, { seg: 6, cap: 0 }); });
      /* the signal column on the right: one lens, green, amber or red */
      st.cyl(0.52, 0.94, -0.6, 0.03, 0.44, { seg: 8, cap: 0 });
      br.cyl(0.52, 0.735, -0.6, 0.07, 0.03, { seg: 12 });
      dk.cyl(0.52, 1.17, -0.6, 0.085, 0.03, { seg: 14 });
      dk.cyl(0.52, 1.445, -0.6, 0.085, 0.04, { seg: 14 });
      br.cyl(0.52, 1.48, -0.6, 0.03, 0.03, { seg: 8 });
      var lens = K.own(cached('apLens', function (m) { m.cyl(0, 0, 0, 0.072, 0.24, { seg: 14, bev: 0.01 }); }), OFF, [0.52, 1.305, -0.6], null, { cast: false, rough: 0.2 });
      /* the arm: barrel, beam, shaft, the stamp and its handle */
      var ag = K.grp(PV, [UPA, 0, 0]), am = K.m('navy', ag);
      am.cyl(0, 0, 0, 0.062, 0.17, { ax: 'x', seg: 12 });
      am.box(0, 0, LEN / 2, 0.075, 0.062, LEN + 0.06, 0.018);
      am.cyl(0, -0.13, LEN, 0.042, 0.26, { seg: 10, cap: 0 });
      am.cyl(0, -0.285, LEN, 0.13, 0.09, { seg: 18, bev: 0.02 });
      am.cyl(0, -0.225, LEN, 0.09, 0.04, { seg: 14, r2: 0.05, cap: 0, bev: 0 });
      am.cyl(0, 0.055, LEN, 0.04, 0.06, { seg: 10 });
      am.ball(0, 0.115, LEN, 0.06, { seg: 10, rings: 3 });
      var face = K.own(cached('apFace', function (m) { m.cyl(0, 0, 0, 0.118, 0.012, { seg: 18, bev: 0 }); }), OFF, [0, -0.334, LEN], ag, { cast: false });
      /* the mark the stamp leaves: a ring that lies just above the document */
      var seal = K.own(cached('apSeal', function (m) { m.tube(0, 0, 0, 0.15, 0.108, 0.008, { seg: 22, bev: 0 }); m.cyl(0, 0, 0, 0.05, 0.008, { seg: 10, bev: 0 }); }), GREEN, [0, DECK + 0.072, 0], null, { cast: false, visible: false });
      K.flush();
      function pose(a, fc, fv, sc, sv, ss2, tc, tv, lc, lv) {
        ag.rot[0] = a;
        light(face, fc, fv);
        seal.visible = sv > 0.01;
        if (seal.visible) { seal.color = sc; seal.glowColor = sc; shine(seal, sv); seal.scale[0] = seal.scale[2] = ss2; }
        light(lens, tc, tv);
        K.status(lc, lv);
      }
      function rest() { pose(UPA, GREEN, 0, GREEN, 0, 1, GREEN, 0, OFF, 0); }
      var acts = {
        rest: { dur: 0.6, run: rest },
        approve: { dur: 1.6, run: function (k) {
          if (k <= 0) return rest();
          var d = k < 0.4 ? ei(seg(k, 0.08, 0.38)) : 1 - ss(seg(k, 0.54, 0.9)), hit = k >= 0.38;
          pose(UPA * (1 - d), GREEN, hit ? 1 : 0, GREEN, hit ? 0.5 + 0.5 * bump(k, 0.38, 0.8) : 0, 1, hit ? GREEN : BLUE, 1, hit ? GREEN : BLUE, 1);
        } },
        /* the stamp stops short, shakes, goes back up: red */
        reject: { dur: 1.6, run: function (k) {
          if (k <= 0) return rest();
          var d = k < 0.3 ? 0.55 * ei(seg(k, 0.06, 0.3)) : 0.55 * (1 - ss(seg(k, 0.64, 0.94))) + 0.03 * swing(seg(k, 0.3, 0.64), 4, 3), b = k < 0.3 ? 0 : k < 0.82 ? blink(k, 9) : 1;
          pose(UPA * (1 - d), RED, b, RED, 0, 1, k < 0.3 ? BLUE : RED, k < 0.3 ? 1 : b, k < 0.3 ? BLUE : RED, k < 0.3 ? 1 : b);
        } },
        /* a halo reads the document twice, then the column turns green: checked */
        review: { dur: 2.2, run: function (k) {
          if (k <= 0) return rest();
          var u = seg(k, 0.06, 0.82), w = u * 2 - Math.floor(u * 2);
          pose(UPA + 0.14 * bump(k, 0.04, 0.84), BLUE, 0, BLUE, k < 0.84 ? 0.9 * (1 - w * 0.6) : 0, 0.7 + 0.9 * w, k < 0.84 ? BLUE : GREEN, 1, k < 0.84 ? BLUE : GREEN, 1);
        } },
        hold: { dur: 1.4, run: function (k) {
          if (k <= 0) return rest();
          var b = k < 0.8 ? blink(k, 6) : 1;
          pose(UPA, AMBER, 0, AMBER, 0, 1, AMBER, b, AMBER, b);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.78), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) ag.rot[0] = UPA + 0.025 * Math.sin(t * 0.9 + K.ph); } };
    }
  };

  /* ================================ tokens ================================
     A token's origin is the middle of its underside: the runtime puts that
     point on an anchor. set(p) is given the token's own opt and, from the
     middle of a step's act on, what that step's `set` says ({ state: 'posted' }).
     <token>.states lists every state by name; 'none' is the plain token. */
  var STATE = { open: AMBER, parked: 'steel', posted: GREEN, cleared: BLUE, error: RED };
  var TABS = ['none', 'open', 'parked', 'posted', 'cleared', 'error'];
  function tab(n, state) {
    var c = STATE[state];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; n.glow = n.glowTo = c === 'steel' ? 0 : 0.55; }
  }
  /* set() of a token: apply(state) runs only when the state really changes */
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  /* enrolment form on a clipboard: a clip, a header, four ticked lines */
  TOKENS.enrol = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.48;
      K.own(cached('enBoard', function (m) {
        m.box(0, 0.011, 0, W, 0.022, D, 0.008);
        m.box(0, 0.045, -D / 2 + 0.05, 0.2, 0.036, 0.07, 0.012);
        m.box(0, 0.034, -D / 2 + 0.085, 0.26, 0.014, 0.026, 0.004);
      }), opt.color || 'navy');
      K.own(cached('enPaper', function (m) { m.box(0, 0.029, 0.02, W - 0.05, 0.014, D - 0.07, 0.004); }), 'paper');
      K.own(cached('enInk', function (m) {
        var y = 0.038, i;
        m.box(-0.02, y, -0.105, 0.24, 0.004, 0.036, 0);
        for (i = 0; i < 4; i++) { m.box(-0.13, y, -0.045 + i * 0.058, 0.034, 0.004, 0.034, 0); m.box(0.035, y, -0.045 + i * 0.058, 0.2, 0.004, 0.012, 0); }
      }), 'steelDark', null, null, { cast: false });
      var st = K.own(cached('enTab', function (m) { m.cyl(W / 2 - 0.085, 0.041, D / 2 - 0.075, 0.048, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* cost slip: a narrow till slip with a torn lower edge, amounts and a total */
  TOKENS.slip = {
    states: ['none', 'open', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.26, D = 0.5, T = 0.024, i, pts = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2 - 0.02]];
      for (i = 0; i < 5; i++) pts.push([W / 2 - (i + 0.5) * W / 5, D / 2], [W / 2 - (i + 1) * W / 5, D / 2 - 0.02]);
      K.own(cached('slPaper', function (m) { m.at([0, T / 2, 0], [-HALF, 0, 0], function (q) { q.prism(pts, T); }); }), 'paper');
      K.own(cached('slInk', function (m) {
        var y = T + 0.002;
        m.box(0, y, -D / 2 + 0.05, W - 0.06, 0.004, 0.034, 0);
        for (i = 0; i < 4; i++) { m.box(-0.045, y, -0.12 + i * 0.05, 0.1, 0.004, 0.012, 0); m.box(0.075, y, -0.12 + i * 0.05, 0.06, 0.004, 0.012, 0); }
        m.box(0, y, 0.095, W - 0.05, 0.004, 0.006, 0);
        m.box(0.055, y, 0.135, 0.1, 0.004, 0.026, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('slTab', function (m) { m.box(-W / 2 + 0.045, T + 0.006, 0.135, 0.05, 0.008, 0.05, 0); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* receipt: a short sheet with a curl at the far end and a round seal */
  TOKENS.receipt = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.32, D = 0.44, T = 0.022, i;
      K.own(cached('rcPaper', function (m) {
        m.box(0, T / 2, 0.02, W, T, D - 0.04, 0.004);
        m.cyl(0, 0.036, -D / 2 + 0.036, 0.036, W, { ax: 'x', seg: 10, bev: 0.004 });
      }), 'paper');
      K.own(cached('rcInk', function (m) {
        var y = T + 0.002;
        m.box(0, y, -0.1, W - 0.07, 0.004, 0.03, 0);
        for (i = 0; i < 3; i++) { m.box(-0.05, y, -0.045 + i * 0.045, 0.14, 0.004, 0.012, 0); m.box(0.1, y, -0.045 + i * 0.045, 0.06, 0.004, 0.012, 0); }
        m.box(-0.055, y, 0.17, 0.14, 0.004, 0.02, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var seal = K.own(cached('rcSeal', function (m) { m.cyl(0.085, T + 0.007, 0.15, 0.055, 0.012, { seg: 14 }); m.tube(0.085, T + 0.015, 0.15, 0.04, 0.027, 0.006, { seg: 14 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(seal, s); }) };
    }
  };
  /* report: a bound booklet with a small bar chart raised on its cover */
  TOKENS.report = {
    states: ['none', 'open', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.5;
      K.own(cached('rpPages', function (m) { m.box(0.008, 0.026, 0, W - 0.03, 0.036, D - 0.02, 0.003); }), 'paper');
      K.own(cached('rpCover', function (m) {
        m.box(0, 0.004, 0, W, 0.008, D, 0.003); m.box(0, 0.05, 0, W, 0.01, D, 0.004);
        m.box(-W / 2 + 0.008, 0.027, 0, 0.016, 0.054, D, 0.006);
      }), opt.color || 'navy');
      K.own(cached('rpBars', function (m) {
        [0.07, 0.12, 0.09, 0.15].forEach(function (h, i) { m.box(-0.08 + i * 0.065, 0.06, 0.1 - h / 2, 0.04, 0.012, h, 0.003); });
        m.box(0.02, 0.058, 0.115, 0.28, 0.006, 0.008, 0);
        m.box(0.0, 0.058, -0.16, 0.22, 0.006, 0.03, 0);
      }), 'brass', null, null, { cast: false });
      var st = K.own(cached('rpTab', function (m) { m.cyl(W / 2 - 0.07, 0.059, D / 2 - 0.07, 0.042, 0.01, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.48, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.coin = {
    states: ['none', 'cleared', 'zero'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('ftCoins', function (m) {
        [[0, 0, 0], [0.012, 1, -0.008], [-0.006, 2, 0.01]].forEach(function (c) { m.cyl(c[0], 0.02 + c[1] * 0.04, c[2], 0.15, 0.038, { seg: 20, bev: 0.008 }); });
        m.tube(-0.006, 0.122, 0.01, 0.125, 0.1, 0.008, { seg: 20, bev: 0.002 });
        m.cyl(-0.006, 0.121, 0.01, 0.05, 0.008, { seg: 10 });
      }), 'gold');
      return { top: 0.5, set: setter(opt, function (s) { n.color = s === 'zero' ? 'steel' : 'gold'; shine(n, s === 'cleared' ? 0.6 : 0); }) };
    }
  };

  /* ================================ tracks ================================
     One polyline per pair of stations: the out anchor of one, the scene's
     waypoints if it has any, the in anchor of the next. One straight run per
     pair of points; at a waypoint the runs are cut back and a turn unit
     carries the token round the corner. */
  var TURN = 0.34;
  function hops(pts) {
    var o = [], n = pts ? pts.length : 0, i;
    for (i = 0; i + 1 < n; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 0.01) continue;
      var c0 = i > 0 ? TURN : 0, c1 = i + 2 < n ? TURN : 0, d = [dx / len, dy / len, dz / len];
      o.push({ a: [a[0] + d[0] * c0, a[1] + d[1] * c0, a[2] + d[2] * c0], len: len - c0 - c1, dir: d, rot: [0, Math.atan2(-dz, dx), Math.asin(dy / len)], turn: c1 ? b : null });
    }
    return o;
  }
  function legs(m, h, len, sl) {
    var n = Math.max(1, Math.round(len / 1.1)), ch = Math.sqrt(1 - sl * sl), i;
    if (len < 0.5) return;
    for (i = 0; i < n; i++) {
      var d = len * (i + 0.5) / n, x = d * ch, up = d * sl, H = h + up;
      if (H < 0.3) continue;
      [-1, 1].forEach(function (s) { m.box(x, up - H / 2 - 0.05, s * 0.25, 0.05, H - 0.1, 0.05, 0.008); m.cyl(x, -h + 0.015, s * 0.25, 0.06, 0.03, { seg: 8, cap: 1 }); });
      m.box(x, up - H * 0.62, 0, 0.03, 0.03, 0.5, 0);
    }
  }
  function turn(dk, st, c, yaw) {
    var h = c[1], i;
    dk.at(c, [0, yaw, 0], function (m) {
      m.box(0, -0.085, 0, TURN * 2, 0.07, TURN * 2, 0.012);
      m.box(0, -0.031, 0, 0.6, 0.038, 0.6, 0);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { m.box(q[0] * 0.318, -0.02, q[1] * 0.318, 0.044, 0.13, 0.044, 0.01); });
      if (h > 0.3) { m.box(0, -h / 2 - 0.05, 0, 0.14, h - 0.1, 0.14, 0.012); m.cyl(0, -h + 0.015, 0, 0.2, 0.03, { seg: 12, cap: 1 }); }
    });
    st.at(c, [0, yaw, 0], function (m) {
      m.cyl(0, -0.007, 0, 0.27, 0.01, { seg: 24, cap: 1 });
      for (i = 0; i < 6; i++) m.cyl(Math.cos(i * TAU / 6) * 0.17, -0.002, Math.sin(i * TAU / 6) * 0.17, 0.02, 0.003, { seg: 8, cap: 1 });
    });
  }
  /* slat conveyor: dark frame on legs, bright slats that move, a navy guard along both sides */
  TRACKS.belt = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), speed = opt.speed == null ? 0.32 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, K.m('steel'), h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        var n = Math.max(1, Math.round((h.len - 0.1) / 0.16)), P = (h.len - 0.1) / n, g = K.grp(), sl = K.m('steel', g);
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.085, 0, h.len, 0.07, 0.6, 0.012);
          m.box(h.len / 2, -0.031, 0, h.len, 0.038, 0.5, 0);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.02, s * 0.318, h.len, 0.13, 0.03, 0.01, true); });
          m.box(0.035, -0.008, 0, 0.07, 0.014, 0.56, 0.004);
          m.box(h.len - 0.035, -0.008, 0, 0.07, 0.014, 0.56, 0.004);
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
        sl.at(h.a, h.rot, function (m) { for (var j = 0; j < n; j++) m.box(0.05 + j * P, -0.008, 0, 0.034, 0.012, 0.46, 0.003); });
        runs.push({ g: g, dir: h.dir, P: P });
      });
      K.flush();
      return { tick: function (t) {
        for (var i = 0; i < runs.length; i++) {
          var r = runs[i], s = ((t * speed) % r.P + r.P) % r.P, p = r.g.pos;
          p[0] = r.dir[0] * s; p[1] = r.dir[1] * s; p[2] = r.dir[2] * s;
        }
      } };
    }
  };
  TRACKS.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ================================= bed =================================
     An office floor plate: 1.3 beyond the outermost station centres in x, 1.7
     in z (room for a mover beside the line), 0.8 beyond every waypoint. Ledger
     rulings are inlaid across it, a pad lies under every station. */
  function bounds(def) {
    var s = (def && def.stations) || [], t = (def && def.tracks) || [], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, j;
    function grow(x, z, mx, mz) { x0 = Math.min(x0, x - mx); x1 = Math.max(x1, x + mx); z0 = Math.min(z0, z - mz); z1 = Math.max(z1, z + mz); }
    for (i = 0; i < s.length; i++) if (s[i].at) grow(+s[i].at[0], +s[i].at[1], 1.3, 1.7);
    for (i = 0; i < t.length; i++) for (j = 0; t[i].via && j < t[i].via.length; j++) {
      var p = t[i].via[j];
      if (p && typeof p !== 'string' && p.length > 1) grow(+p[0], +p[p.length - 1], 0.8, 0.8);
    }
    if (x0 > x1) { x0 = -5.3; x1 = 5.3; z0 = -2.7; z1 = 2.7; }
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x, n, i;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    [-1, 1].forEach(function (s) {
      st.box(cx, 0.002, cz + s * (d / 2 - 0.17), w - 0.6, 0.006, 0.022, 0);
      st.box(cx + s * (w / 2 - 0.17), 0.002, cz, 0.022, 0.006, d - 0.6, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.17), 0.004, cz + q * (d / 2 - 0.17), 'y', 0.03); });
    });
    /* ledger rulings: a fine line every 1.2 across the plate, a double margin line on the left */
    n = Math.floor((w - 1.2) / 1.2);
    for (i = 0; i <= n; i++) { x = cx - n * 0.6 + i * 1.2; st.box(x, 0.001, cz, 0.008, 0.004, d - 0.7, 0); }
    br.box(cx - w / 2 + 0.34, 0.0015, cz, 0.012, 0.005, d - 0.7, 0);
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
    });
    dk.box(cx, 0.03, cz - d / 2 + 0.36, w - 1.1, 0.06, 0.16, 0.012);
    for (x = -(w - 1.5) / 2; x <= (w - 1.5) / 2 + 0.01; x += 0.8) st.box(cx + x, 0.064, cz - d / 2 + 0.36, 0.3, 0.008, 0.1, 0.002);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('fintrack', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
