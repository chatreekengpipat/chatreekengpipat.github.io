/* stage/worlds/library.js : world "library", the knowledge works (a reading room).
   Concept models for a concept simulation: a term press, an index drum, a book shelf, reading-path
   stops, a dataset vault and an API gate, with term cards, books, datasets and pages as tokens.

   CATALOGUE (this comment is the whole interface; scene authors need not read the code)

   Conventions (as the other worlds)
   - Footprint 1.6 x 1.6 on a machined plinth; the product channel runs along local x at deck 0.6
     between steel guide rails. anchors: in [-0.8, 0.6, 0], work [0, 0.6, 0], out [0.8, 0.6, 0],
     top [0, <top>, 0]. Nothing above 0.7 in the dock zones (|x| >= 0.54, |z| <= 0.3).
   - Every machine stands behind the channel (-z) or reaches over it; its engraved plate is on the
     front face (+z). opt.label is the plate word (opt.name works too), in capitals, max 10.
   - rest 0.6 s; run(0) of every act is the rest pose. Exception acts end red or amber and stay.
   - idle(t): a light pulse runs along the plinth band and the beacon blips, plus the motion named below.
   - glow(v): lights the plinth band and the accent parts (page signal colour). 0 = off, 1 = full.
   Numbers per part: triangles and draw calls as built with default opts (every mesh, hidden effect
   meshes included), measured.

   PARTS
   termpress  platen press that prints a term card. Top 2.12. 3,614 tri, 10 draws.
              compose 1.8s  the type forme slides up out of the platen and drops back, locked: a term is set.
              print   1.6s  the platen swings down onto the card at work, dwells, lifts; the flywheel turns once; green.
              jam     1.6s  the platen stops half way, judders and goes back; red lamp, stays red.
              opt: label 'TERM', head (word on the type face, max 6, 'TERM'). idle: flywheel creeps, platen breathes.
   indexer    index drum (a card wheel): two navy wheels, thirty cards, A to Z round the right wheel.
              Top 1.98. 3,588 tri, 9 draws.
              seek    2.3s  the drum turns until opt.letter is at the top; a card lifts out, green.
              seek2   2.3s  the same for opt.letter2.
              file    1.8s  a card drops into the drum and the drum indexes one notch on, green.
              miss    2.1s  a full turn and nothing lifts: amber, stays amber (no entry under that letter).
              opt: label 'INDEX', letter 'O', letter2 'R' (A to Z). idle: the drum turns slowly.
   shelf      a book case with three shelves behind the channel, a picture lamp. Top 2.12. 2,744 tri, 10 draws.
              pull    1.9s  a book slides out of shelf opt.row, the strip under its slot lights. pull1 .. pull3 = shelf N.
              shelve  1.6s  a book slides back into its slot, green.
              gap     1.6s  the slot is empty: the strip blinks amber and stays amber.
              opt: label 'SHELF', row 1..3 (2), tags [three words, max 6 each, on the shelf boards].
              idle: the picture lamp breathes.
   stop       a reading-path stop: milestone pillar with a number disc, finger post, lectern with an open book,
              reading lamp. Top 2.02. 2,584 tri, 10 draws.
              read    2.4s  the lamp comes on and three pages turn.
              mark    1.5s  a ribbon drops into the book; the ring round the number turns green and stays.
              skip    1.4s  the lamp stays dark and the ring blinks amber, stays amber.
              opt: label 'STOP', n (number on the disc, max 2 characters, '1'). idle: the lamp glows faintly.
   datavault  a dataset vault: glass cylinder with six navy platters, a light ring, a reader arm with a nozzle
              over the work position, a "{ tag }" plaque on top. Top 2.08. 3,596 tri, 10 draws.
              read    2.2s  the light ring rises through the stack, then the nozzle comes down to read; green.
              read1 .. read6  2.2s  the ring stops at layer N (1 = bottom) and blinks there, then the nozzle reads.
              write   2.0s  the ring runs down to layer opt.layer and blinks green. write1 .. write6 = layer N.
              lock    1.8s  the glass glows red and the nozzle stays up: the dataset cannot be served. Stays red.
              opt: label 'DATASET', tag (max 5, 'DATA'), layer 1..6 (4). idle: the platters turn behind the glass.
   api        an API gate: a column behind the channel, a beam over it, a crest with { } and three port lamps,
              a beacon. work [-0.3, 0.6, 0]. Top 2.12. 2,750 tri, 11 draws.
              pass    1.4s  a scan bar runs down the portal and back: the request passes, green.
              fanout  2.0s  the three ports light one after the other: one dataset, several consumers.
              block   1.5s  a shutter of bars drops, judders and stays down; beacon red, stays red.
              opt: label 'API'. idle: the ports blip in turn.
              After block the product still leaves through the gate: make block the last step, or go on by air.

   TOKENS (origin = middle of the underside). State: opt.state at build, later a step's set: { state }.
   Every token takes any of: draft, open, skipped, stale (amber) · defined, read, live, posted (green) ·
   linked, reading (blue) · error (red); anything else = none. opt.color sets the ink / cover / platters.
   card     index card with a tab and printed rules. 0.44 x 0.022 x 0.35, top 0.42. 204 tri, 3 draws.
   book     closed book, cover, pages, a ribbon (the state light). 0.42 x 0.1 x 0.3, top 0.46. 324 tri, 3 draws.
   dataset  three platters on a brass spindle, a status ring. 0.34 x 0.22 x 0.34, top 0.5. 864 tri, 3 draws.
   page     a sheet with a folded corner, printed lines, a status dot. 0.36 x 0.024 x 0.46, top 0.44. 185 tri, 3 draws.

   TRACKS
   path     the reading rail: a navy runner between two brass rails on low posts, signal-blue light marks
            running along it (opt.speed, 0.4). lift 0. A waypoint gets a round milestone plate.
            Run of 3.2: 840 tri, 4 draws. One waypoint: 1,788 tri, 5 draws.
   air      no geometry, the runtime hops the token in an arc. lift 0.9.

   BED
   Dark slab with a matt tile field (0.6 pitch), a brass inlay border and steel pads under each station;
   1.3 beyond the outer stations in x, 1.7 in z, 0.8 beyond every waypoint. 12.2 x 6.8: 2,680 tri, 4 draws.

   BUDGET CHECK (measured in the gallery): the six parts, four tokens and the bed: 144 draws, 38,473 tri
   for the whole gallery page. Scenes: knowledge-hub (10 stations, mixed with taxline) about 149 draws,
   39,500 tri. */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.world !== 'function') return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger)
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
  var WARM = [1.35, 1.1, 0.62];
  function arc(cx, cy, r, a0, a1, n) { var o = [], i; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }
  function word(v, dflt, max) { v = v == null ? dflt : v; return String(v).toUpperCase().slice(0, max); }
  /* the engraved plate: opt.label (opt.name as a fallback), the part's own word when none is given, '' for no plate */
  function lab(opt, w) { var v = opt.label != null ? opt.label : opt.name; return v == null ? w : v; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* engraved plate on a face that looks along +z: dark plate, pale lettering, four rivets */
  function plate(K, txt, x, y, z, w, h, max) {
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* a curly brace drawn with square bars, on a face that looks along +z. dir 1 = '{', -1 = '}' */
  function brace(m, x, y, z, s, dir, t) {
    var p = [[x + dir * 0.36 * s, y + s], [x + dir * 0.1 * s, y + 0.86 * s], [x, y + 0.6 * s], [x, y + 0.18 * s], [x - dir * 0.24 * s, y], [x, y - 0.18 * s], [x, y - 0.6 * s], [x + dir * 0.1 * s, y - 0.86 * s], [x + dir * 0.36 * s, y - s]];
    for (var i = 0; i + 1 < p.length; i++) m.rod([p[i][0], p[i][1], z], [p[i + 1][0], p[i + 1][1], z], t);
  }

  /* The reading desk every station stands on: brass-shod feet, a kick, a cast body, the felt-lined channel
     the token rides through at DECK height between two guide rails, an engraved plate, a beacon on a pod at
     the front right (o.nobeacon: the part brings its own status light) and the light band round the foot.
     Mechanisms mount on the body top (y 0.5) behind the channel (z < -0.34). */
  function plinth(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.13), fz = zc + c[1] * (d / 2 - 0.13);
      br.cyl(fx, 0.02, fz, 0.072, 0.04, { seg: 8, cap: 1 });
      dk.cyl(fx, 0.07, fz, 0.034, 0.07, { seg: 8, cap: 0 });
    });
    dk.box(0, 0.125, zc, w - 0.1, 0.07, d - 0.1, 0);
    st.slab(0, 0.16, zc, w, 0.34, d, 0.07, { bev: 0.03 });
    br.box(0, 0.468, z1 + 0.003, w - 0.24, 0.016, 0.008, 0);
    /* channel: tray, felt bed, guide rails with brass end caps, four brass studs on the felt */
    dk.box(0, 0.53, 0, 1.6, 0.06, 0.66, 0.012);
    dk.box(0, 0.58, 0, 1.56, 0.04, 0.52, 0.006);
    [-1, 1].forEach(function (s) { br.box(0, 0.6, s * 0.2, 1.5, 0.003, 0.014, 0); });
    [-1, 1].forEach(function (s) {
      st.box(0, 0.612, s * 0.3, 1.52, 0.075, 0.032, 0.01, true);
      [-0.77, 0.77].forEach(function (x) { br.box(x, 0.612, s * 0.3, 0.06, 0.082, 0.042, 0); });
      [-0.4, 0.4].forEach(function (x) { br.bolt(x, 0.652, s * 0.3, 'y', 0.012); });
    });
    for (i = 0; i < 4; i++) br.cyl(-0.6 + i * 0.4, 0.601, 0, 0.032, 0.004, { seg: 8, bev: 0, cap: 1 });
    /* front face: louvres, plate */
    for (i = 0; i < 5; i++) dk.box(-0.6 + i * 0.05, 0.33, z1 + 0.002, 0.022, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.33, z1, 0.84, 0.2);
    if (!o.nobeacon) {
      dk.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
      br.cyl(0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
      st.cyl(0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
      K.beacon = K.lamp(0.65, 0.655, 0.42, 0.05);
    }
    K.band = K.own(cached('libBand', function (m) {
      [[0.2, 0.05], [0.462, 0.018]].forEach(function (b) {
        m.box(0, b[0], z1 + 0.003, w - 0.16, b[1], 0.012, 0); m.box(0, b[0], z0 - 0.003, w - 0.16, b[1], 0.012, 0);
        m.box(w / 2 + 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0); m.box(-w / 2 - 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0);
      });
    }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
    K.lit(0);
  }

  /* ------------------------------------------------------------- termpress */
  PARTS.termpress = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'compose', 'print', 'jam'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var HY = 1.02, HZ = -0.56, REST = -1.25, PZ = 0.56, PY = -0.335, i;
      plinth(K, { label: lab(opt, 'TERM') });
      /* two cast cheeks carry the platen hinge; a tie bar and the hinge shaft join them */
      var cheek = [[-0.18, 0], [0.22, 0], [0.12, 0.4]].concat(arc(0, HY - 0.5, 0.1, -0.25, PI + 0.25, 6), [[-0.1, 0.4]]);
      [-1, 1].forEach(function (s) {
        st.at([s * 0.4, 0.5, HZ], [0, HALF, 0], function (m) { m.prism(cheek, 0.07); });
        br.tube(s * 0.445, HY, HZ, 0.07, 0.036, 0.03, { ax: 'x', seg: 10, bev: 0 });
        br.bolt(s * 0.436, 0.6, HZ + 0.1, s > 0 ? 'x' : '-x', 0.016);
              });
      st.cyl(0, HY, HZ, 0.034, 0.96, { ax: 'x', seg: 10 });
      dk.box(0, 0.74, HZ - 0.13, 0.74, 0.07, 0.06, 0.012);
      /* the column at the back carries the round ink disc and its two rollers */
      st.slab(0, 0.5, -0.73, 0.16, 1.06, 0.07, 0.03, { bev: 0.02 });
      st.cyl(0, 1.73, -0.69, 0.214, 0.035, { ax: 'z', seg: 20, bev: 0 });
      nv.cyl(0, 1.73, -0.668, 0.18, 0.012, { ax: 'z', seg: 20, bev: 0, cap: 1 });
      br.tube(0, 1.73, -0.69, 0.232, 0.2, 0.05, { ax: 'z', seg: 20 });
      br.cyl(0, 1.73, -0.655, 0.04, 0.03, { ax: 'z', seg: 10 });
      [1.62, 1.84].forEach(function (y) {
        dk.cyl(0, y, -0.625, 0.034, 0.34, { ax: 'x', seg: 8 });
        [-1, 1].forEach(function (s) { br.cyl(s * 0.185, y, -0.625, 0.022, 0.03, { ax: 'x', seg: 6, bev: 0 }); st.rod([s * 0.2, y, -0.625], [s * 0.2, y, -0.71], 0.022); });
      });
      /* flywheel on the right with its shaft; it turns while the press prints */
      st.cyl(0.55, 0.96, HZ, 0.03, 0.22, { ax: 'x', seg: 8 });
      dk.box(0.47, 0.73, HZ, 0.07, 0.46, 0.1, 0.012);
      var fw = K.grp([0.66, 0.96, HZ]), fm = K.m('steelDark', fw);
      fm.tube(0, 0, 0, 0.235, 0.198, 0.05, { ax: 'x', seg: 20 });
      fm.cyl(0, 0, 0, 0.055, 0.08, { ax: 'x', seg: 10 });
      for (i = 0; i < 5; i++) fm.at(ZERO, [i * TAU / 5, 0, 0], function (m) { m.box(0, 0.13, 0, 0.026, 0.16, 0.034, 0); });
      fm.cyl(0.04, 0.17, 0, 0.022, 0.07, { ax: 'x', seg: 8 });
      /* the platen: two arms from the hinge, the platen plate; the type forme sits under it */
      var pg = K.grp([0, HY, HZ]), pm = K.m('steel', pg);
      [-1, 1].forEach(function (s) {
        pm.rod([s * 0.3, 0, 0], [s * 0.3, PY + 0.02, PZ - 0.2], 0.05);
        pm.cyl(s * 0.3, 0, 0, 0.062, 0.06, { ax: 'x', seg: 10 });
      });
      pm.box(0, PY, PZ, 0.64, 0.05, 0.5, 0.022);
      pm.box(0, PY + 0.04, PZ, 0.3, 0.04, 0.22, 0.012);
      var fg = K.grp([0, PY - 0.035, PZ], null, pg), face = K.m('navy', fg), type = K.m('brass', fg);
      face.box(0, 0, 0, 0.56, 0.02, 0.42, 0.006);
      [-1, 1].forEach(function (s) { type.box(s * 0.255, -0.002, 0, 0.03, 0.024, 0.4, 0.006); });
      type.text(word(opt.head, 'TERM', 6), 0, -0.0105, 0.02, 0.12, { rot: [HALF, 0, 0] });
      type.box(0, -0.0105, -0.12, 0.4, 0.002, 0.018, 0);
      type.box(0, -0.0105, 0.14, 0.3, 0.002, 0.012, 0);
      K.flush();
      function pose(th, fo, hot, fa, lc, lv) {
        pg.rot[0] = th; fg.pos[2] = PZ + fo * 0.42;
        shine(face.node, hot * 0.7); shine(type.node, hot);
        fw.rot[0] = fa + K.cr;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(REST, 0, 0, 0, OFF, 0); } },
        /* the forme slides up out of the platen and drops back in, locked: a new term is set */
        compose: { dur: 1.8, run: function (k) {
          var fo = k < 0.45 ? ss(seg(k, 0.04, 0.32)) : 1 - back(seg(k, 0.45, 0.8));
          pose(REST, fo, eo(seg(k, 0.78, 0.9)) * (1 - seg(k, 0.94, 1) * 0.5), 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the platen comes down on the card at work, dwells, lifts; the flywheel turns once */
        print: { dur: 1.6, run: function (k) {
          var c = k < 0.4 ? ei(seg(k, 0.04, 0.36)) : 1 - ss(seg(k, 0.62, 0.94));
          pose(REST * (1 - c), 0, bump(k, 0.32, 0.72), TAU * ss(seg(k, 0.02, 0.94)), k < 0.4 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the platen stops half way, judders and goes back: red lamp */
        jam: { dur: 1.6, run: function (k) {
          var c = k < 0.34 ? 0.55 * ei(seg(k, 0.04, 0.34)) : 0.55 * (1 - ss(seg(k, 0.66, 0.96))) + 0.05 * swing(seg(k, 0.34, 0.66), 4, 3);
          pose(REST * (1 - c), 0, 0, 0.7 * ss(seg(k, 0.02, 0.34)), k < 0.34 ? BLUE : RED, k <= 0 ? 0 : k < 0.34 ? 1 : k < 0.8 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.12), acts: K.wrap(acts), glow: K.glow,
        /* the flywheel creeps round and the platen breathes on its hinge */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.45); if (K.live) { fw.rot[0] = c; pg.rot[0] = REST + 0.012 * Math.sin(t * 1.1 + K.ph); } } };
    }
  };

  /* --------------------------------------------------------------- indexer */
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function letterAt(v, dflt) { var i = ABC.indexOf(String(v == null ? dflt : v).toUpperCase().charAt(0)); return i < 0 ? ABC.indexOf(dflt) : i; }
  PARTS.indexer = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'seek', 'seek2', 'file', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var AY = 1.13, AZ = -0.52, R = 0.37, RW = 0.41, XW = 0.45, NC = 30, i;
      var L1 = letterAt(opt.letter, 'O'), L2 = letterAt(opt.letter2, 'R');
      plinth(K, { label: lab(opt, 'INDEX') });
      /* two cradle frames, the axle, a pointer over the letter wheel */
      var frame = [[-0.2, 0], [0.24, 0], [0.09, AY - 0.62]].concat(arc(0, AY - 0.5, 0.09, -0.3, PI + 0.3, 6), [[-0.09, AY - 0.62]]);
      [-1, 1].forEach(function (s) {
        st.at([s * 0.56, 0.5, AZ], [0, HALF, 0], function (m) { m.prism(frame, 0.06); });
        br.tube(s * 0.6, AY, AZ, 0.08, 0.035, 0.035, { ax: 'x', seg: 10, bev: 0 });
        br.bolt(s * 0.592, 0.58, AZ + 0.08, s > 0 ? 'x' : '-x', 0.016);
        br.bolt(s * 0.592, 0.58, AZ - 0.16, s > 0 ? 'x' : '-x', 0.016);
      });
      st.cyl(0, AY, AZ, 0.03, 1.26, { ax: 'x', seg: 10 });
      dk.box(0, 0.62, AZ - 0.16, 1.0, 0.06, 0.06, 0.012);
      st.rod([0.56, AY + 0.06, AZ], [0.5, AY + RW + 0.12, AZ], 0.03);
      br.at([0.49, AY + RW + 0.07, AZ], [0, HALF, 0], function (m) { m.prism([[-0.05, 0.04], [0.05, 0.04], [0, -0.04]], 0.03); });
      /* the drum: two navy wheels with knurled brass rims, the hub, thirty cards, tabs, A to Z round the right wheel */
      var dg = K.grp([0, AY, AZ]), wn = K.m('navy', dg), wp = K.m('paper', dg), wb = K.m('brass', dg);
      [-1, 1].forEach(function (s) {
        wn.cyl(s * XW, 0, 0, RW, 0.04, { ax: 'x', seg: 24, bev: 0 });
        wb.tube(s * XW, 0, 0, RW + 0.012, RW - 0.022, 0.05, { ax: 'x', seg: 24, inner: false, bev: 0 });
      });
      wn.cyl(0, 0, 0, 0.1, XW * 2, { ax: 'x', seg: 14, cap: 0 });
      for (i = 0; i < NC; i++) (function (a, j) {
        wp.at(ZERO, [a, 0, 0], function (m) { m.box(0, 0.105 + (R - 0.105) / 2, 0, 0.84, R - 0.105, 0.008, 0); });
        if (j % 3 === 0) wb.at(ZERO, [a, 0, 0], function (m) { m.box(-0.32 + (j / 3 % 5) * 0.16, R + 0.012, 0, 0.09, 0.03, 0.01, 0); });
      })(i / NC * TAU, i);
      for (i = 0; i < 26; i++) (function (a, ch) {
        wb.at(ZERO, [a, 0, 0], function (m) { m.text(ch, XW + 0.0215, 0.305, 0, 0.062, { rot: [0, HALF, 0] }); });
      })(i / 26 * TAU, ABC.charAt(i));
      /* the crank on the right turns with the drum */
      wb.box(0.62, 0.09, 0, 0.03, 0.2, 0.04, 0.008);
      wb.cyl(0.66, 0.17, 0, 0.022, 0.09, { ax: 'x', seg: 8 });
      /* the card that lifts out of the drum when a letter is found */
      var card = K.own(cached('idxCard', function (m) {
        m.box(0, 0.13, 0, 0.84, 0.26, 0.012, 0.004);
        m.box(-0.2, 0.275, 0, 0.12, 0.04, 0.012, 0.004);
      }), 'paper', [0, AY + 0.1, AZ], null, { visible: false });
      card.glowColor = 'gold';
      K.flush();
      function pose(a, lift, hl, lc, lv) {
        dg.rot[0] = a;
        card.visible = lift > 0.004; card.pos[1] = AY + 0.1 + lift * 0.36; shine(card, hl);
        K.status(lc, lv);
      }
      /* the turn that brings letter n to the top, at least most of a turn */
      function target(n) { var d = -n / 26 * TAU - K.cr; d -= Math.floor(d / TAU) * TAU; if (d < 2) d += TAU; return d; }
      function seek(n) {
        return { dur: 2.3, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var u = eo(seg(k, 0.52, 0.66)) - ss(seg(k, 0.86, 0.98));
          pose(K.cr + target(n) * ss(seg(k, 0.03, 0.5)), u, u > 0 ? 0.6 + 0.3 * Math.sin(k * 40) * (k < 0.8 ? 0 : 1) : 0, k < 0.52 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(K.cr, 0, 0, OFF, 0); } },
        seek: seek(L1),
        seek2: seek(L2),
        /* a card drops into the drum and the drum indexes one notch on */
        file: { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(K.cr + TAU / NC * 2 * back(seg(k, 0.42, 0.75)), 1 - ss(seg(k, 0.04, 0.38)), 0.5, k < 0.75 ? BLUE : GREEN, 1);
        } },
        /* a full turn and nothing lifts: amber, no entry under that letter */
        miss: { dur: 2.1, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(K.cr + TAU * ss(seg(k, 0.03, 0.62)), 0, 0, k < 0.62 ? BLUE : AMBER, k < 0.62 ? 1 : k < 0.9 ? blink(k, 10) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.98), acts: K.wrap(acts), glow: K.glow,
        /* while it waits the drum turns slowly */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.14); if (K.live) dg.rot[0] = c; } };
    }
  };

  /* ----------------------------------------------------------------- shelf */
  PARTS.shelf = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'pull', 'pull1', 'pull2', 'pull3', 'shelve', 'gap'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pp = K.m('paper');
      var row = int(opt.row, 1, 3, 2) - 1, B = [0.552, 1.012, 1.472], SX = [0.38, -0.22, 0.12], ZB = -0.75, BZ = -0.6, rnd = rng(7), i, r;
      var tags = opt.tags || [];
      plinth(K, { label: lab(opt, 'SHELF') });
      /* the case: back, two sides, three boards, a cornice; all behind the channel */
      dk.box(0, 1.24, -0.77, 1.44, 1.46, 0.03, 0.008);
      [-1, 1].forEach(function (s) {
        st.box(s * 0.72, 1.24, -0.57, 0.04, 1.48, 0.42, 0.012);
        br.bolt(s * 0.742, 0.6, -0.42, s > 0 ? 'x' : '-x', 0.014);
      });
      for (i = 0; i < 3; i++) {
        st.box(0, B[i] - 0.014, -0.57, 1.42, 0.028, 0.42, 0.008, true);
        br.box(0, B[i] - 0.014, -0.358, 1.4, 0.028, 0.006, 0);
      }
      st.box(0, 1.94, -0.57, 1.52, 0.05, 0.46, 0.014, true);
      st.box(0, 1.985, -0.57, 1.44, 0.04, 0.42, 0.01);
      /* books: random widths and heights, colours in turn, one slot left free per row */
      var cols = [nv, br, dk, pp, nv, st, pp, br];
      for (r = 0; r < 3; r++) {
        var x = -0.68, n = 0;
        while (x < 0.64) {
          var bw = 0.05 + rnd() * 0.05, bh = 0.25 + rnd() * 0.13, bd = 0.25 + rnd() * 0.06;
          if (Math.abs(x + bw / 2 - SX[r]) < bw / 2 + 0.05) { x = SX[r] + 0.05; continue; }
          if (x + bw > 0.68) break;
          var cm = cols[(n * 3 + r * 5 + Math.floor(rnd() * 3)) % cols.length];
          if (x > 0.5 && r === 1) cm.at([x + bw / 2 + 0.03, B[r], ZB + bd / 2], [0, 0, -0.2], function (m) { m.box(0, bh / 2, 0, bw, bh, bd, 0); });
          else cm.box(x + bw / 2, B[r] + bh / 2, ZB + bd / 2, bw - 0.004, bh, bd, 0);
          if (cm === nv || cm === dk) br.box(x + bw / 2, B[r] + bh * 0.78, ZB + bd + 0.001, bw * 0.7, 0.014, 0.004, 0);
          x += bw; n++;
        }
        if (tags[r]) plate(K, word(tags[r], '', 6), 0.48, B[r] - 0.014, -0.358, 0.26, 0.06, 6);
      }
      /* the picture lamp over the case */
      br.rod([0, 1.99, -0.5], [0, 2.05, -0.38], 0.022);
      br.cyl(0, 2.05, -0.36, 0.035, 0.6, { ax: 'x', seg: 10 });
      var lamp = K.own(cached('shelfLamp', function (m) { m.box(0, 0, 0, 0.56, 0.02, 0.03, 0.006); }), OFF, [0, 2.03, -0.33], null, { cast: false });
      /* the book that is taken out, and the light strip under its slot */
      var bk = K.own(cached('shelfBook', function (m) {
        m.box(0, 0.17, 0.15, 0.08, 0.34, 0.3, 0.008);
        m.box(0, 0.27, 0.301, 0.06, 0.016, 0.004, 0); m.box(0, 0.08, 0.301, 0.06, 0.016, 0.004, 0);
      }), 'navy', [SX[row], B[row], ZB], null, { glowColor: 'gold' });
      var mark = K.own(cached('shelfMark', function (m) { m.box(0, 0, 0, 0.1, 0.012, 0.012, 0); }), OFF, [SX[row], B[row] - 0.014, -0.35], null, { cast: false });
      K.flush();
      var lampI = 0, lampA = 0;
      function lit() { light(lamp, WARM, Math.max(lampI, lampA)); }
      function pose(n, out, tilt, hide, mv, mc, lv, lc) {
        bk.pos[0] = SX[n]; bk.pos[1] = B[n]; bk.pos[2] = ZB + out * 0.3; bk.rot[0] = tilt * 0.42; bk.visible = !hide;
        shine(bk, out > 0.02 ? 0.25 + out * 0.4 : 0);
        mark.pos[0] = SX[n]; mark.pos[1] = B[n] - 0.014; light(mark, mc, mv);
        lampA = lv > 0 && lc !== RED && lc !== AMBER ? 0.8 : 0; lit();
        K.status(lc, lv);
      }
      function pull(n) {
        return { dur: 1.9, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var out = ss(seg(k, 0.04, 0.34)) - ss(seg(k, 0.76, 0.98)), tilt = ss(seg(k, 0.3, 0.44)) - ss(seg(k, 0.62, 0.76));
          pose(n, out, tilt, false, 1, k < 0.5 ? BLUE : GREEN, 1, k < 0.5 ? BLUE : GREEN);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(row, 0, 0, false, 0, OFF, 0, OFF); } },
        pull: pull(row),
        /* a book comes back and slides into its slot, green */
        shelve: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(row, 1 - ss(seg(k, 0.12, 0.7)), 0.4 * (1 - ss(seg(k, 0.02, 0.2))), false, 1, k < 0.7 ? BLUE : GREEN, 1, k < 0.7 ? BLUE : GREEN);
        } },
        /* the slot is empty: the strip under it blinks amber and stays amber */
        gap: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(row, 0, 0, true, k < 0.7 ? blink(k, 8) : 1, AMBER, k < 0.7 ? blink(k, 8) : 1, AMBER);
        } }
      };
      for (i = 0; i < 3; i++) acts['pull' + (i + 1)] = pull(i);
      acts.rest.run(0);
      return { anchors: anchors(2.12), acts: K.wrap(acts), glow: K.glow,
        /* the picture lamp breathes */
        idle: function (t) { K.idle(t); lampI = K.live ? 0.25 + 0.1 * Math.sin(t * 0.8 + K.ph) : 0; lit(); } };
    }
  };

  /* ------------------------------------------------------------------ stop */
  PARTS.stop = {
    size: [1.6, 2.0, 1.6],
    acts: ['rest', 'read', 'mark', 'skip'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pp = K.m('paper');
      var num = word(opt.n, '1', 2), PX = -0.46, PZ = -0.58, DY = 1.72, LX = 0.18, LY = 1.0, LZ = -0.52, TILT = 0.5;
      plinth(K, { label: lab(opt, 'STOP'), nobeacon: true });
      /* the milestone: pillar, capital, number disc with a brass rim, a finger post pointing down the path */
      st.slab(PX, 0.5, PZ, 0.18, 1.0, 0.18, 0.04, { bev: 0.02 });
      br.box(PX, 1.52, PZ, 0.24, 0.04, 0.24, 0.01);
      dk.box(PX, 1.56, PZ, 0.1, 0.06, 0.1, 0.01);
      nv.cyl(PX, DY, PZ, 0.2, 0.05, { ax: 'z', seg: 24 });
      br.tube(PX, DY, PZ, 0.214, 0.192, 0.06, { ax: 'z', seg: 24 });
      st.text(num, PX, DY, PZ + 0.0262, num.length > 1 ? 0.15 : 0.18);
      br.at([PX + 0.2, 1.3, PZ], ZERO, function (m) { m.prism([[-0.12, -0.045], [0.2, -0.045], [0.26, 0], [0.2, 0.045], [-0.12, 0.045]], 0.03); });
      /* the lectern: column, foot, the slanted desk with an open book */
      br.cyl(LX, 0.52, LZ, 0.13, 0.03, { seg: 14 });
      st.cyl(LX, 0.75, LZ, 0.045, 0.46, { seg: 10, cap: 0 });
      var desk = K.grp([LX, LY, LZ], [TILT, 0, 0]);
      st.at([LX, LY, LZ], [TILT, 0, 0], function (m) { m.box(0, -0.02, 0, 0.64, 0.03, 0.42, 0.01, true); m.box(0, 0.005, 0.2, 0.64, 0.03, 0.02, 0.006); });
      nv.at([LX, LY, LZ], [TILT, 0, 0], function (m) { m.box(0, 0.002, 0, 0.58, 0.012, 0.36, 0.004); });
      pp.at([LX, LY, LZ], [TILT, 0, 0], function (m) {
        m.at([-0.004, 0.006, 0], [0, 0, 0.07], function (q) { q.box(-0.13, 0.014, 0, 0.26, 0.026, 0.33, 0.004); });
        m.at([0.004, 0.006, 0], [0, 0, -0.07], function (q) { q.box(0.13, 0.014, 0, 0.26, 0.026, 0.33, 0.004); });
      });
      var leaf = K.own(cached('stopLeaf', function (m) { m.box(0.125, 0.002, 0, 0.25, 0.004, 0.32, 0.001); }), 'paper', [0, 0.045, 0], desk, { cast: false });
      var rib = K.own(cached('stopRibbon', function (m) { m.box(0, 0.002, 0.05, 0.022, 0.004, 0.36, 0); m.box(0, -0.05, 0.232, 0.022, 0.1, 0.004, 0); }), 'gold', [0.004, 0.05, 0], desk, { cast: false, visible: false, glowColor: 'gold' });
      /* the reading lamp: an arm from the pillar, a shade, the bulb */
      br.rod([PX + 0.06, 1.5, PZ], [0.02, 1.64, -0.46], 0.024);
      br.rod([0.02, 1.64, -0.46], [0.12, 1.5, -0.42], 0.024);
      nv.cyl(0.14, 1.46, -0.41, 0.11, 0.1, { seg: 14, r2: 0.04, cap: 1, bev: 0 });
      var bulb = K.own(cached('stopBulb', function (m) { m.dome(0, 0, 0, 0.05, { ax: '-y', seg: 10, rings: 3 }); }), OFF, [0.14, 1.41, -0.41], null, { cast: false });
      /* the ring round the number disc is the status light */
      K.beacon = K.own(cached('stopRing', function (m) { m.tube(0, 0, 0, 0.248, 0.222, 0.022, { ax: 'z', seg: 24 }); }), OFF, [PX, DY, PZ + 0.012], null, { cast: false });
      K.flush();
      var bA = 0, bI = 0;
      function lit() { light(bulb, WARM, Math.max(bA, bI)); }
      function pose(bv, ph, rb, lc, lv) {
        bA = bv; lit();
        leaf.rot[2] = ph;
        rib.visible = rb > 0.002; rib.pos[1] = 0.05 + (1 - rb) * 0.45; shine(rib, rb > 0.9 ? 0.4 : 0);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, OFF, 0); } },
        /* the lamp comes on and three pages turn */
        read: { dur: 2.4, run: function (k) {
          var u = seg(k, 0.12, 0.88) * 3, f = u - Math.floor(u);
          pose(k <= 0 ? 0 : eo(seg(k, 0, 0.12)), u >= 3 ? PI : PI * ss(f * 1.15), 0, k < 0.88 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a ribbon drops into the book; the ring turns green and stays: this stop is read */
        mark: { dur: 1.5, run: function (k) {
          pose(k <= 0 ? 0 : 0.7, 0, eo(seg(k, 0.06, 0.5)), GREEN, k <= 0 ? 0 : k < 0.55 ? 0.5 : k < 0.8 ? 0.5 + 0.5 * blink(k, 8) : 1);
        } },
        /* the lamp stays dark and the ring blinks amber: this stop was skipped */
        skip: { dur: 1.4, run: function (k) {
          pose(k <= 0 ? 0 : 0.5 * blink(seg(k, 0, 0.3), 3) * (1 - seg(k, 0, 0.3)), 0, 0, AMBER, k <= 0 ? 0 : k < 0.7 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.02), acts: K.wrap(acts), glow: K.glow,
        /* the reading lamp glows faintly */
        idle: function (t) { K.idle(t); bI = K.live ? 0.18 + 0.07 * Math.sin(t * 0.9 + K.ph) : 0; lit(); } };
    }
  };

  /* ------------------------------------------------------------- datavault */
  PARTS.datavault = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'read', 'write', 'lock'].concat(names('read', 6), names('write', 6)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var CZ = -0.58, GR = 0.26, N = 6, Y0 = 0.74, DY = 0.15, pick = int(opt.layer, 1, N, 4) - 1, i;
      plinth(K, { label: lab(opt, 'DATASET') });
      /* foot ring, spindle, four ribs, the cap with a dome; a plaque on top shows { tag } */
      br.cyl(0, 0.56, CZ, 0.29, 0.12, { seg: 24 });
      dk.cyl(0, 0.63, CZ, 0.27, 0.02, { seg: 24, bev: 0, cap: 1 });
      st.cyl(0, 1.12, CZ, 0.028, 1.0, { seg: 8, cap: 0 });
      for (i = 0; i < 4; i++) st.cyl(Math.cos(PI / 4 + i * HALF) * (GR + 0.016), 1.12, CZ + Math.sin(PI / 4 + i * HALF) * (GR + 0.016), 0.016, 1.0, { seg: 8, cap: 0 });
      st.cyl(0, 1.66, CZ, 0.29, 0.08, { seg: 24 });
      br.dome(0, 1.7, CZ, 0.15, { seg: 16, rings: 3 });
      [-0.17, 0.17].forEach(function (x) { st.cyl(x, 1.78, CZ, 0.016, 0.16, { seg: 6, cap: 0 }); });
      nv.box(0, 1.97, CZ, 0.62, 0.22, 0.035, 0.012);
      brace(br, -0.26, 1.97, CZ + 0.022, 0.08, 1, 0.018);
      brace(br, 0.26, 1.97, CZ + 0.022, 0.08, -1, 0.018);
      st.text(word(opt.tag, 'DATA', 5), 0, 1.97, CZ + 0.0185, 0.075);
      /* the reader arm reaches over the work position; its nozzle comes down to read */
      br.box(0, 1.66, -0.15, 0.08, 0.06, 0.34, 0.01);
      st.box(0, 1.62, 0, 0.18, 0.12, 0.18, 0.02);
      st.tube(0, 1.5, 0, 0.062, 0.046, 0.12, { seg: 12 });
      var ng = K.grp([0, 1.55, 0]), nz = K.m('brass', ng);
      nz.cyl(0, -0.035, 0, 0.04, 0.31, { seg: 12 });
      nz.cyl(0, -0.2, 0, 0.055, 0.03, { seg: 12 });
      /* the platters behind the glass turn slowly; the glass; the light ring that runs through the stack */
      var pg = K.grp([0, 0, CZ]), pm = K.m('navy', pg);
      for (i = 0; i < N; i++) {
        pm.cyl(0, Y0 + i * DY, 0, 0.21, 0.04, { seg: 20, bev: 0 });
        pm.box(0.2, Y0 + i * DY + 0.028, 0, 0.05, 0.016, 0.03, 0);
      }
      pm.cyl(0, Y0 + 2.5 * DY, 0, 0.06, DY * 6, { seg: 10, cap: 0 });
      var glass = K.own(cached('vaultGlass', function (m) { m.cyl(0, 0, 0, GR, 1.0, { seg: 28, bev: 0 }); }), 'steel', [0, 1.13, CZ], null, { alpha: 0.2, rough: 0.08, cast: false, glowColor: 'gold' });
      var ring = K.own(cached('vaultRing', function (m) { m.tube(0, 0, 0, GR - 0.012, 0.222, 0.026, { seg: 24, bev: 0 }); }), BLUE, [0, Y0, CZ], null, { cast: false, visible: false });
      K.flush();
      function pose(ry, rc, rv, nd, nv2, gv, lc, lv) {
        ring.visible = rv > 0.01; ring.pos[1] = ry; light(ring, rc, rv);
        ng.pos[1] = 1.55 - nd * 0.18; nz.node.glowColor = 'signal'; shine(nz.node, nv2);
        glass.glowColor = RED; shine(glass, gv);
        K.status(lc, lv);
      }
      function write(n) {
        return { dur: 2.0, run: function (k) {
          var y = Y0 + 5 * DY + 0.1 - (5 * DY + 0.1 - n * DY) * ss(seg(k, 0.05, 0.45));
          pose(y, GOLDL, k <= 0 ? 0 : k < 0.45 ? 0.8 : 0.55 + 0.45 * blink(seg(k, 0.45, 1), 3), 0, 0, 0, k < 0.45 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var GOLDL = [1.25, 0.95, 0.35];
      var acts = {
        rest: { dur: 0.6, run: function () { pose(Y0, BLUE, 0, 0, 0, 0, OFF, 0); } },
        /* the light ring rises through the stack, then the nozzle comes down over the work position */
        read: { dur: 2.2, run: function (k) {
          var d = ss(seg(k, 0.5, 0.66)) - ss(seg(k, 0.84, 0.98));
          pose(Y0 - 0.06 + (5 * DY + 0.12) * ss(seg(k, 0.04, 0.5)), BLUE, k <= 0 ? 0 : 1 - seg(k, 0.5, 0.6), d, d * 0.9, 0, k < 0.66 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        write: write(pick),
        /* the glass glows red and the nozzle stays up: the dataset cannot be served */
        lock: { dur: 1.8, run: function (k) {
          pose(Y0, RED, 0, -0.15 * ss(seg(k, 0.04, 0.3)), 0, k <= 0 ? 0 : k < 0.7 ? 0.35 + 0.35 * blink(k, 9) : 0.6, RED, k <= 0 ? 0 : k < 0.7 ? blink(k, 9) : 1);
        } }
      };
      /* readN: the light ring stops at layer N and blinks there, then the nozzle reads */
      function readAt(n) {
        return { dur: 2.2, run: function (k) {
          var d = ss(seg(k, 0.55, 0.7)) - ss(seg(k, 0.86, 0.98)), on = k <= 0 ? 0 : k < 0.42 ? 0.9 : 0.6 + 0.4 * blink(seg(k, 0.42, 0.86), 3);
          pose(Y0 - 0.06 + (n * DY + 0.06) * ss(seg(k, 0.04, 0.42)), BLUE, on * (1 - seg(k, 0.86, 1)), d, d * 0.9, 0, k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      for (i = 0; i < 6; i++) { acts['write' + (i + 1)] = write(Math.min(i, N - 1)); acts['read' + (i + 1)] = readAt(Math.min(i, N - 1)); }
      acts.rest.run(0);
      return { anchors: anchors(2.08), acts: K.wrap(acts), glow: K.glow,
        /* the platters turn behind the glass */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.35); if (K.live) pg.rot[1] = c; } };
    }
  };

  /* ------------------------------------------------------------------- api */
  PARTS.api = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'pass', 'fanout', 'block'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var GX = 0.18, TY = 1.5, i;
      plinth(K, { label: lab(opt, 'API'), nobeacon: true });
      /* the gate: a column behind the channel, a beam that reaches over it, a crest with { } and three port lamps */
      st.slab(GX, 0.5, -0.52, 0.26, TY - 0.5, 0.2, 0.05, { bev: 0.025 });
      dk.box(GX + 0.132, 1.0, -0.52, 0.006, 0.72, 0.1, 0);
      br.box(GX, 0.52, -0.52, 0.32, 0.04, 0.26, 0.01);
      st.rod([GX, 1.08, -0.42], [GX, TY + 0.01, -0.12], 0.05);
      nv.slab(GX, TY, -0.1, 0.28, 0.18, 1.06, 0.05, { bev: 0.025, bot: true });
      [-0.5, 0.3].forEach(function (z) { br.bolt(GX, TY + 0.18, z, 'y', 0.02); });
      br.box(GX, TY + 0.09, 0.432, 0.22, 0.12, 0.016, 0.006);
      st.box(GX, 1.86, -0.04, 0.62, 0.3, 0.05, 0.016);
      dk.box(GX, 1.86, -0.012, 0.56, 0.24, 0.012, 0.004);
      brace(br, GX - 0.22, 1.86, -0.003, 0.09, 1, 0.02);
      brace(br, GX + 0.22, 1.86, -0.003, 0.09, -1, 0.02);
      st.box(GX, 1.69, -0.04, 0.12, 0.08, 0.04, 0.01);
      var ports = [];
      for (i = 0; i < 3; i++) ports.push(K.lamp(GX - 0.1 + i * 0.1, 1.86, -0.006, 0.032, 'z'));
      /* three cables leave the lintel and run down the back pillar: one source, several consumers */
      for (i = 0; i < 3; i++) {
        dk.rod([GX - 0.06 + i * 0.06, TY + 0.02, -0.57], [GX - 0.06 + i * 0.06, 0.52, -0.6], 0.022);
        br.cyl(GX - 0.06 + i * 0.06, TY + 0.02, -0.57, 0.02, 0.04, { seg: 8 });
      }
      st.cyl(GX, 2.02, -0.04, 0.018, 0.04, { seg: 8 });
      K.beacon = K.lamp(GX, 2.06, -0.04, 0.045);
      /* the scan bar and the shutter of bars that drops when a request is refused */
      var scan = K.own(cached('apiScan', function (m) { m.box(0, 0, 0, 0.24, 0.018, 0.74, 0.004); }), BLUE, [GX, TY - 0.02, -0.02], null, { cast: false, visible: false });
      var sg = K.grp([GX, TY, -0.02]), sm = K.m('steel', sg, { glowColor: RED });
      for (i = 0; i < 7; i++) sm.cyl(0, -0.43, -0.33 + i * 0.11, 0.014, 0.86, { seg: 6, cap: 1 });
      sm.box(0, -0.86, 0, 0.05, 0.04, 0.76, 0.01);
      K.flush();
      sg.scale[1] = 0.02; sm.node.visible = false;
      function pose(sy, sv, p, shut, hot, lc, lv) {
        scan.visible = sv > 0.01; scan.pos[1] = sy; light(scan, BLUE, sv);
        for (var j = 0; j < 3; j++) light(ports[j], GREEN, p[j]);
        sg.scale[1] = Math.max(0.02, shut); sm.node.visible = shut > 0.03; shine(sm.node, hot);
        K.status(lc, lv);
      }
      var P0 = [0, 0, 0], P = [0, 0, 0];
      var acts = {
        rest: { dur: 0.6, run: function () { pose(TY, 0, P0, 0, 0, OFF, 0); } },
        /* the scan bar runs down the portal and back: the request is checked and passes */
        pass: { dur: 1.4, run: function (k) {
          var u = ss(seg(k, 0.04, 0.45)) - ss(seg(k, 0.5, 0.9));
          pose(TY - 0.04 - 0.84 * u, k <= 0 ? 0 : 0.9 * (1 - seg(k, 0.88, 1)), P0, 0, 0, k < 0.88 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the three ports light one after the other: one dataset, served to several consumers */
        fanout: { dur: 2.0, run: function (k) {
          for (var j = 0; j < 3; j++) P[j] = k <= 0 ? 0 : eo(seg(k, 0.12 + j * 0.2, 0.26 + j * 0.2));
          pose(TY, 0, P, 0, 0, k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the shutter of bars drops, judders and stays down; the beacon turns red */
        block: { dur: 1.5, run: function (k) {
          var s = k <= 0 ? 0 : back(seg(k, 0.06, 0.4)) + 0.04 * swing(seg(k, 0.4, 0.8), 3, 3);
          pose(TY, 0, P0, s, k <= 0 ? 0 : 0.5, k < 0.35 ? BLUE : RED, k <= 0 ? 0 : k < 0.35 ? 1 : k < 0.8 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.12, [-0.3, DECK, 0]), acts: K.wrap(acts), glow: K.glow,
        /* the ports blip in turn */
        idle: function (t) {
          K.idle(t);
          if (!K.live) return;
          var u = t * 0.5 + K.ph * 0.1; u -= Math.floor(u);
          for (var j = 0; j < 3; j++) light(ports[j], GREEN, Math.abs(u - j * 0.2 - 0.1) < 0.05 ? 0.45 : 0.08);
        } };
    }
  };

  /* ================================ tokens ================================
     A token's origin is the middle of its underside: the runtime puts that point on an anchor. set(p) is given
     the token's own opt and, from the middle of a step's act on, what that step's `set` says. */
  var STATE = { draft: AMBER, open: AMBER, defined: GREEN, read: GREEN, live: GREEN, posted: GREEN, linked: BLUE, reading: BLUE, skipped: AMBER, stale: AMBER, error: RED };
  function tab(n, state) {
    var c = STATE[state];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; n.glow = n.glowTo = 0.55; }
  }
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  TOKENS.card = {
    states: ['none', 'draft', 'stale', 'defined', 'linked', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.44, D = 0.3, T = 0.022;
      K.own(cached('libCard', function (m) {
        m.box(0, T / 2, 0, W, T, D, 0.004);
        m.box(-W / 2 + 0.1, T / 2, -D / 2 - 0.024, 0.12, T, 0.05, 0.004);
      }), 'paper');
      K.own(cached('libCardInk', function (m) {
        var y = T + 0.002, i;
        m.box(0, y, -D / 2 + 0.05, W - 0.05, 0.004, 0.05, 0);
        for (i = 0; i < 4; i++) m.box(-0.03 - (i % 2) * 0.03, y, -0.03 + i * 0.045, W - 0.12 - (i % 2) * 0.06, 0.004, 0.012, 0);
        m.box(-W / 2 + 0.1, y, -D / 2 - 0.02, 0.07, 0.004, 0.016, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('libCardTab', function (m) { m.box(W / 2 - 0.06, T + 0.005, -D / 2 + 0.05, 0.06, 0.008, 0.045, 0.003); }), GREEN, null, null, { cast: false });
      return { top: 0.42, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.book = {
    states: ['none', 'reading', 'read', 'skipped', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.42, H = 0.1, D = 0.3;
      K.own(cached('libBookCover', function (m) {
        m.box(0, 0.006, 0, W, 0.012, D, 0.004);
        m.box(0, H - 0.006, 0, W, 0.012, D, 0.004);
        m.box(0, H / 2, -D / 2 + 0.01, W, H, 0.024, 0.01);
        [-0.15, 0.15].forEach(function (x) { m.box(x, H / 2, -D / 2 - 0.004, 0.018, H + 0.004, 0.012, 0.003); });
      }), opt.color || 'navy');
      K.own(cached('libBookPages', function (m) {
        m.box(0, H / 2, 0.006, W - 0.024, H - 0.022, D - 0.03, 0.003);
        for (var i = 0; i < 3; i++) m.box(0, 0.03 + i * 0.02, D / 2 - 0.008, W - 0.03, 0.002, 0.002, 0);
      }), 'paper');
      var rb = K.own(cached('libBookRibbon', function (m) {
        m.box(0.1, H + 0.001, 0.06, 0.026, 0.003, D - 0.1, 0);
        m.box(0.1, H * 0.45, D / 2 + 0.004, 0.026, H * 1.05, 0.004, 0);
      }), GREEN, null, null, { cast: false });
      return { top: 0.46, set: setter(opt, function (s) { tab(rb, s); }) };
    }
  };
  TOKENS.dataset = {
    states: ['none', 'live', 'stale', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('libSetFrame', function (m) {
        m.cyl(0, 0.012, 0, 0.17, 0.024, { seg: 14 });
        m.cyl(0, 0.115, 0, 0.026, 0.19, { seg: 8 });
        m.cyl(0, 0.21, 0, 0.05, 0.016, { seg: 12 });
        [[0.15, 0], [-0.075, 0.13], [-0.075, -0.13]].forEach(function (p) { m.cyl(p[0], 0.11, p[1], 0.012, 0.18, { seg: 6 }); });
      }), 'brass');
      K.own(cached('libSetPlatters', function (m) {
        for (var i = 0; i < 3; i++) m.cyl(0, 0.05 + i * 0.05, 0, 0.14, 0.03, { seg: 14, bev: 0.005 });
      }), opt.color || 'navy');
      var rg = K.own(cached('libSetRing', function (m) { m.tube(0, 0.2, 0, 0.12, 0.08, 0.012, { seg: 14, bev: 0 }); }), GREEN, null, null, { cast: false });
      return { top: 0.5, set: setter(opt, function (s) { tab(rg, s); }) };
    }
  };
  TOKENS.page = {
    states: ['none', 'draft', 'read', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.36, D = 0.46, T = 0.014, C = 0.08;
      K.own(cached('libPage', function (m) {
        m.at([0, T / 2, 0], [-HALF, 0, 0], function (q) { q.prism([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2 - C], [W / 2 - C, D / 2], [-W / 2, D / 2]], T); });
        m.tri([W / 2 - C, T + 0.01, -D / 2 + C], UP, [W / 2, T + 0.001, -D / 2 + C], UP, [W / 2 - C, T + 0.001, -D / 2], UP);
      }), 'paper');
      K.own(cached('libPageInk', function (m) {
        var y = T + 0.002, lens = [0.2, 0.26, 0.16, 0.24, 0.2, 0.12], i;
        m.box(-0.03, y, -D / 2 + 0.06, 0.22, 0.004, 0.04, 0);
        for (i = 0; i < 6; i++) m.box(-W / 2 + 0.04 + lens[i] / 2, y, -D / 2 + 0.14 + i * 0.045, lens[i], 0.004, 0.012, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('libPageDot', function (m) { m.cyl(-W / 2 + 0.05, T + 0.004, D / 2 - 0.05, 0.028, 0.008, { seg: 10 }); }), GREEN, null, null, { cast: false });
      return { top: 0.44, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };

  /* ================================ tracks ================================
     The reading path: a navy runner between two brass rails on low posts, light marks running along it.
     A waypoint gets a round milestone plate the runs butt against. */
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
  function posts(m, h, len, sl) {
    var n = Math.max(1, Math.round(len / 0.9)), ch = Math.sqrt(1 - sl * sl), i;
    if (len < 0.4) return;
    for (i = 0; i < n; i++) {
      var d = len * (i + 0.5) / n, x = d * ch, up = d * sl, H = h + up;
      if (H < 0.3) continue;
      m.box(x, up - H / 2 - 0.05, 0, 0.09, H - 0.1, 0.09, 0.012);
      m.cyl(x, -h + 0.012, 0, 0.13, 0.024, { seg: 10, cap: 1 });
    }
  }
  function milestone(dk, br, nv, c) {
    var h = c[1];
    dk.at(c, ZERO, function (m) {
      m.cyl(0, -0.07, 0, 0.36, 0.05, { seg: 24 });
      if (h > 0.3) { m.cyl(0, -h / 2 - 0.05, 0, 0.09, h - 0.1, { seg: 12, cap: 0 }); m.cyl(0, -h + 0.015, 0, 0.22, 0.03, { seg: 16, cap: 1 }); }
    });
    nv.at(c, ZERO, function (m) { m.cyl(0, -0.025, 0, 0.32, 0.04, { seg: 24 }); });
    br.at(c, ZERO, function (m) {
      m.tube(0, -0.02, 0, 0.345, 0.318, 0.05, { seg: 24 });
      for (var i = 0; i < 4; i++) m.cyl(Math.cos(i * HALF + PI / 4) * 0.22, -0.004, Math.sin(i * HALF + PI / 4) * 0.22, 0.022, 0.006, { seg: 8 });
    });
  }
  TRACKS.path = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), br = K.m('brass'), nv = K.m('navy'), speed = opt.speed == null ? 0.4 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        if (h.turn) milestone(dk, br, nv, h.turn);
        if (h.len < 0.12) return;
        var P = 0.3, n = Math.max(1, Math.floor((h.len - 0.12) / P)), g = K.grp(), lm = K.m(BLUE, g, { cast: false });
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.065, 0, h.len, 0.05, 0.5, 0.01);
          m.box(0.02, -0.03, 0, 0.04, 0.05, 0.56, 0.008);
          m.box(h.len - 0.02, -0.03, 0, 0.04, 0.05, 0.56, 0.008);
        });
        nv.at(h.a, h.rot, function (m) { m.box(h.len / 2, -0.022, 0, h.len - 0.04, 0.034, 0.42, 0.004); });
        br.at(h.a, h.rot, function (m) {
          [-1, 1].forEach(function (s) { m.cyl(h.len / 2, 0.006, s * 0.25, 0.017, h.len - 0.04, { ax: 'x', seg: 6, cap: 0 }); });
          for (var x = 0.25; x < h.len - 0.1; x += 0.5) [-1, 1].forEach(function (s) { m.box(x, -0.02, s * 0.25, 0.03, 0.04, 0.03, 0); });
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { posts(m, h.a[1], h.len, h.dir[1]); });
        lm.at(h.a, h.rot, function (m) { for (var j = 0; j < n; j++) m.box(0.1 + j * P, -0.0035, 0, 0.09, 0.006, 0.05, 0); });
        runs.push({ g: g, lm: lm, dir: h.dir, P: P });
      });
      K.flush();
      runs.forEach(function (r) { if (r.lm.node) { r.lm.node.glowColor = BLUE; shine(r.lm.node, 0.55); } });
      return { tick: function (t) {
        for (var i = 0; i < runs.length; i++) {
          var r = runs[i], s = ((t * speed) % r.P + r.P) % r.P, p = r.g.pos;
          p[0] = r.dir[0] * s; p[1] = r.dir[1] * s; p[2] = r.dir[2] * s;
        }
      } };
    }
  };
  TRACKS.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ================================= bed ================================= */
  /* A reading-room floor: dark slab, a field of matt floor tiles with a brass inlay border, a pad under every
     station. It reaches 1.3 beyond the outermost station centres in x, 1.7 in z, 0.8 beyond every waypoint. */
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), tl = K.m('steelDark', null, { metal: 0.05, rough: 0.7 });
    var b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, P = 0.6, x, z;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    /* tiles laid in a herringbone-like alternation of long and short */
    var nx = Math.floor((w - 0.7) / P), nz = Math.floor((d - 0.7) / P), ox = cx - nx * P / 2, oz = cz - nz * P / 2;
    for (x = 0; x < nx; x++) for (z = 0; z < nz; z++) tl.box(ox + (x + 0.5) * P, 0.004, oz + (z + 0.5) * P, P - 0.024, 0.008, P - 0.024, 0);
    [-1, 1].forEach(function (s) {
      br.box(cx, 0.006, cz + s * (nz * P / 2 + 0.06), nx * P + 0.14, 0.008, 0.024, 0);
      br.box(cx + s * (nx * P / 2 + 0.06), 0.006, cz, 0.024, 0.008, nz * P + 0.14, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.17), 0.004, cz + q * (d / 2 - 0.17), 'y', 0.03); });
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0.008, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
    });
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('library', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
