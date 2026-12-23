/* stage/worlds/ledger.js : world "ledger", the tables hall.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6.
   DECK HEIGHT 0.6 for the whole world (world "taxline" uses 0.6 too, so rails and belts may join the two).
   Every part stands on a plinth with its own rail stub along x at z = 0. Anchors of every part:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   in and out are the outer ends of the stub, offsets -0.8 and +0.8 from the station centre. They are open from
   above, from the front and from the ends: for |x| >= 0.54 and |z| <= 0.3 nothing of the part is higher than 0.7
   (deck + 0.1) at rest, in idle and during every act. The body stands behind the stub (z < -0.3).
   Token origin = middle of its underside, so a token placed on an anchor lies on the deck.
   `flip: true` on a station works with every part.
   A hub from the movers kit (`controller`) needs `opt: { deck: 0.6 }` beside these parts.

   COMMON TO EVERY PART
   opt.name  : word engraved on the name plate (opt.label is read as a fallback), max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space. Default per part below. `name: ''` = no plate.
   rest      : every part has it. run(0) of every act is exactly the rest pose.
   status lamp: off at rest, blue while an act runs, green when it ends well, amber in an exception act.
   idle(t)   : a light pulse travels along the base band and the lamp blips; plus the small motion named per part.
   glow(v)   : lights the edge band of the plinth and the accent parts (page signal colour). 0 = off, 1 = full.
   Acts return nothing (no ride): the token stays on the deck at `work`.
   Numbers per part: triangles, then draw calls at rest / at its busiest (defaults; larger opts noted).

   PARTS
   table    a database table: a machined stack of row bands with an engraved name plate. Height 1.85, top 1.9.
            3,146 tri, 6 / 8 (3 rows 2,426 tri; 8 rows 3,610 tri).
            write  1.7s  a row slides in, band opt.row lights.
            read   1.7s  band opt.row lights and a row lifts out.
            scan   3.0s  a light sweeps all bands slowly, one after the other: a full scan.
            key    0.8s  band opt.row snaps bright at once: a key hit.
            miss   1.4s  band opt.row blinks amber and goes dark, amber lamp: no row for that key.
            opt: name 'TABLE' (for example BKPF), rows 3..8 (6), row 1..rows (middle). idle: top spindle turns.
   slabs    the Universal Journal as strata, one slab per ledger or currency. Height 2.0,
            top = just above the top slab (about 1.7 with 3 layers). 1,806 tri, 7 / 8
            (2 layers 1,622 tri, 6 / 7; 5 layers 2,448 tri, 9 / 10).
            write  1.8s  a row goes into the top slab and the light runs down through every layer.
            fan    1.8s  the slabs separate to show the layers, each lights in turn. Stays fanned while held.
            read   1.7s  layer opt.layer lights and a row lifts out. read1 .. read5 = layer N.
            opt: name 'ACDOCA', layers 2..5 (3), layer 1..layers (1), tags [..] (one word per slab, max 4
            characters each, none by default). idle: the layer lights breathe.
   cabinet  index cabinet with twelve drawers (4 columns). Height 1.55, top 1.56. 2,626 tri, 7 / 9.
            seek   1.5s  a marker runs along the front and stops at drawer opt.drawer.
            open   1.6s  drawer opt.drawer slides out.
            seek2 / open2  the same for drawer opt.drawer2 (a second index).
            opt: name 'INDEX', drawer 1..12 (6), drawer2 1..12 (11). idle: the marker light pulses.
   console  SE16N-style query console on a pedestal: screen, keyboard. Height 1.6, top 1.68.
            1,988 tri, 6 / 7 (6 rows 2,036 tri).
            type   1.3s  the input line fills on the screen.
            run    1.6s  continues from type: the screen flashes and the result rows appear. Use after type.
            empty  1.6s  continues from type: no rows, an amber notice. Use after type.
            opt: name 'SE16N', rows 1..6 (4 result rows). idle: the cursor blinks.
   bridge   join bridge between two tables. Height 1.8, top 1.87. 2,006 tri, 7 / 7 (2,494 tri with plates).
            join   1.5s  two key lights run in from the two ends and meet in the middle, green.
            miss   1.6s  the two lights stop short of each other, amber.
            opt: name 'JOIN', left, right (table names on the two end plates, max 5 characters, none by
            default), key (field name on the middle plate, max 8, none by default). idle: the two lights alternate.
   exploder sheet exploder, one document opens into header, lines, tax lines. Height 1.75, top 1.8.
            2,776 tri, 7 / 7.
            open   1.6s  the three plates lift apart one after the other, each with its tag.
            close  1.4s  continues from open: the plates come back together. Use right after open.
            opt: name 'DOCUMENT', tags ['BKPF','BSEG','BSET'] (three words, max 4 characters each).
            idle: the top plate hovers.
   archive  a deep store with a shutter and a hand wheel. Height 1.75, top 1.8. 2,718 tri, 7 / 8.
            store  2.1s  the wheel turns, the shutter opens, a row goes in, the shutter closes.
            fetch  2.1s  the wheel turns, the shutter opens, a row comes out, the shutter closes.
            opt: name 'ARCHIVE'. idle: the wheel mark pulses.

   TOKENS (origin = middle of the underside; size is w x h x d, for a mover's grip)
   State: `opt.state` at build, later a step's `set: { state: '...' }`, which reaches the token from the middle
   of that step's act. Unknown or missing state = 'none'. The def lists its states in `states`.
   row      a thin slab with a key cell. 0.52 x 0.044 x 0.17, tag height 0.42. 140 tri, up to 3 draw calls.
            states: none, hit (green), open (amber), cleared (blue), error (red). opt: state, color ('navy').
   key      a gold key. 0.52 x 0.044 x 0.20, tag 0.42. 388 tri, 1 draw.
            states: none, hit (glows), miss (steel). opt: state.
   doc      FI document sheet with printed line rules and a state tab. 0.52 x 0.04 x 0.39, tag 0.45.
            832 tri, up to 3 draws. states: none, open (amber tab), parked (steel), posted (green),
            cleared (blue), error (red). opt: lines 1..6 (3), state, color (ink, 'navy').
            set({ lines, state }) : lines changes the number of printed lines.

   TRACKS (built by the runtime between out of one station and in of the next; `via` waypoints supported)
   rail     a floor light rail: dark beam on posts with light dashes that run along it, tick(t) moves them.
            lift 0 (the token glides on the rail). A waypoint gets a round junction hub and the runs stop 0.3
            short of it. opt: speed (0.55). Run of 1.4: 416 tri, 2 draws. One waypoint: 1,306 tri, 4 draws.
            Two waypoints: 2,344 tri, 5 draws.
   air      no geometry, the runtime hops the token in an arc. lift 0.9.

   BED
   Tiled dark hall floor with a steel pad under every station, sized to the scene: 1.3 beyond the outermost
   station centres in x, 1.7 in z, 0.8 beyond every track waypoint. Returns { size: [w, d], center: [x, z] }.
   About 1,000 tri, 2 draws.

   BUDGET CHECK (measured): 10 stations + 9 rail runs + bed + 3 row tokens =
   30,906 triangles, 96 draw calls at rest, 106 if every station were at its busiest. */
(function () {
  'use strict';
  if (!window.CKStage || !CKStage.world) return;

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
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }
  /* the engraved plate: opt.name (or opt.label), the part's own word when none is given, '' for no plate */
  function lab(opt, word) { var t = opt.name != null ? opt.name : opt.label; return t == null ? word : t; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* engraved plate on a face that looks along +z: bright plate, dark lettering, four rivets */
  function plate(K, txt, x, y, z, w, h, max) {
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1)), dk = K.m('steelDark');
    K.m('steel').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    dk.text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { dk.bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* The plinth every unit of the hall stands on: levelling feet, a dark cast
     body, the glass light rail the token glides over at DECK height, a beacon
     on the front right corner and an engraved plate. Units mount on the body
     top (y 0.5) behind the rail (z < -0.34). */
  function plinth(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), i;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.13), fz = zc + c[1] * (d / 2 - 0.13);
      st.cyl(fx, 0.02, fz, 0.075, 0.04, { seg: 6, cap: 1 });
      st.cyl(fx, 0.07, fz, 0.026, 0.07, { seg: 6, cap: 0 });
    });
    st.box(0, 0.125, zc, w - 0.1, 0.07, d - 0.1, 0);
    dk.slab(0, 0.16, zc, w, 0.34, d, 0.07, { bev: 0.03 });
    /* the rail stub: steel bed with a rim, the dark beam of the rail; its two light lines belong to the band */
    st.box(0, 0.53, 0, 1.6, 0.06, 0.66, 0.012, true);
    dk.box(0, 0.578, 0, 1.6, 0.04, 0.46, 0.008);
    for (i = -3; i <= 3; i++) st.box(i * 0.22, 0.563, 0, 0.03, 0.012, 0.6, 0);
    /* front face: vents, plate */
    for (i = 0; i < 5; i++) st.box(-0.6 + i * 0.05, 0.33, z1 + 0.002, 0.022, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.33, z1, 0.84, 0.2);
    /* pod and beacon */
    st.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    st.cyl(0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(0.65, 0.655, 0.42, 0.05);
    K.band = K.own(cached('hallBand', function (m) {
      [[0.2, 0.05], [0.462, 0.018]].forEach(function (b) {
        m.box(0, b[0], z1 + 0.003, w - 0.16, b[1], 0.012, 0); m.box(0, b[0], z0 - 0.003, w - 0.16, b[1], 0.012, 0);
        m.box(w / 2 + 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0); m.box(-w / 2 - 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0);
      });
      [-1, 1].forEach(function (s) { m.box(0, 0.5975, s * 0.11, 1.6, 0.007, 0.03, 0); });
    }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
    K.lit(0);
  }

  /* a row on its way between a unit and the token: FRONT is the point over the work anchor */
  var FRONT = [0, 0.84, -0.06];
  function rowProp(K) {
    var n = K.own(cached('hallRow', function (m) { m.box(0, 0, 0, 0.46, 0.04, 0.17, 0.008); }), BLUE, FRONT.slice(), null, { cast: false });
    shine(n, 0.7);
    return n;
  }
  /* u 0 = inside the unit at point a, 1 = over the work anchor; s = its size */
  function fly(n, a, u, s) {
    n.visible = s > 0.02;
    n.pos[0] = a[0] + (FRONT[0] - a[0]) * u; n.pos[1] = a[1] + (FRONT[1] - a[1]) * u + 0.1 * Math.sin(u * PI); n.pos[2] = a[2] + (FRONT[2] - a[2]) * u;
    n.scale[0] = n.scale[1] = n.scale[2] = Math.max(0.001, s);
  }

  /* ----------------------------------------------------------------- table */
  PARTS.table = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'write', 'read', 'scan', 'key', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), nv = K.m('navy');
      var N = int(opt.rows, 3, 8, 6), pick = int(opt.row, 1, N, Math.ceil(N / 2)) - 1;
      var CZ = -0.44, R = 0.38, PX = 0.48, Y0 = 0.86, H = 0.86, P = H / N, A = [0, 0, CZ], i, j;
      function rowY(r) { return Y0 + (N - 0.5 - r) * P; }
      plinth(K, { label: lab(opt, 'TABLE') });
      /* drive: pedestal, spindle core, two posts and a bridge with the top bearing */
      st.cyl(0, 0.68, CZ, 0.105, 0.36, { seg: 14, r2: 0.09 });
      st.cyl(0, 0.515, CZ - 0.06, 0.16, 0.03, { seg: 14 });
      nv.cyl(0, Y0 + H / 2, CZ, 0.19, H, { seg: 14, cap: 0 });
      [-1, 1].forEach(function (s) { st.box(s * PX, 1.16, CZ, 0.06, 1.32, 0.1, 0.014); });
      st.box(0, 1.8, CZ, PX * 2 + 0.08, 0.06, 0.14, 0.016);
      nv.cyl(0, 1.745, CZ, 0.12, 0.05, { seg: 12 });
      /* a read finger in every gap, on a comb down the right post */
      nv.box(PX - 0.045, Y0 + H / 2, CZ + 0.07, 0.03, H, 0.03, 0.006);
      for (i = 1; i < N; i++) nv.box(PX - 0.1, Y0 + i * P, CZ + 0.07, 0.14, 0.014, 0.03, 0);
      /* the pack: one platter per row, turning slowly all the time; lugs make the turn visible */
      var pg = K.grp([0, 0, CZ]), pm = K.m('steel', pg);
      for (i = 0; i < N; i++) {
        pm.cyl(0, Y0 + (i + 0.5) * P, 0, R, P * 0.62, { seg: 24, bev: 0.012 });
        for (j = 0; j < 3; j++) (function (y, a) { pm.at([0, y, 0], [0, a, 0], function (q) { q.box(R + 0.002, 0, 0, 0.03, P * 0.36, 0.08, 0); }); })(Y0 + (i + 0.5) * P, j * TAU / 3 + i * 0.7);
      }
      var ring = K.own(cached('tblRing', function (m) { m.tube(0, 0, 0, R + 0.045, R + 0.006, 1, { seg: 24, inner: false, bev: 0 }); }), BLUE, [0, rowY(pick), CZ], null, { cast: false });
      ring.scale[1] = P * 0.66;
      var row = rowProp(K);
      K.flush();
      function pose(r, rc, rv, u, s, lc, lv) {
        ring.visible = rv > 0.02; ring.pos[1] = rowY(r); light(ring, rc, rv);
        A[1] = rowY(pick); fly(row, A, u, s);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(pick, BLUE, 0, 0, 0, OFF, 0); } },
        write: { dur: 1.7, run: function (k) {
          pose(pick, BLUE, k <= 0 ? 0 : eo(seg(k, 0.62, 0.74)) * (0.75 + 0.25 * Math.cos(seg(k, 0.74, 1) * TAU)), 1 - ss(seg(k, 0.2, 0.72)), k <= 0 || k > 0.74 ? 0 : eo(seg(k, 0.04, 0.2)), k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        read: { dur: 1.7, run: function (k) {
          pose(pick, BLUE, k <= 0 ? 0 : eo(seg(k, 0.06, 0.2)), ss(seg(k, 0.24, 0.76)), k <= 0.24 ? 0 : 1 - seg(k, 0.84, 0.98), k < 0.76 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        scan: { dur: 3.0, run: function (k) { pose((N - 1) * ss(seg(k, 0.06, 0.92)), BLUE, k <= 0 ? 0 : 0.8, 0, 0, k < 0.92 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        key: { dur: 0.8, run: function (k) { pose(pick, BLUE, k <= 0 ? 0 : 1, 0, 0, GREEN, k <= 0 ? 0 : 1); } },
        miss: { dur: 1.4, run: function (k) { pose(pick, AMBER, k <= 0 ? 0 : k < 0.7 ? blink(k, 7) : 0, 0, 0, AMBER, k <= 0 ? 0 : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* the pack never stops turning */
        idle: function (t) { K.idle(t); pg.rot[1] = t * 0.45; } };
    }
  };

  /* ----------------------------------------------------------------- slabs */
  PARTS.slabs = {
    size: [1.6, 2, 1.6],
    acts: ['rest', 'write', 'fan', 'read'].concat(names('read', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel');
      var L = int(opt.layers, 2, 5, 3), pick = int(opt.layer, 1, L, 1) - 1, tags = opt.tags || [];
      var CZ = -0.55, W = 1.12, D = 0.4, TH = L > 3 ? 0.13 : 0.17, GAP = 0.022, Y0 = 0.655, RISE = L > 3 ? 0.13 : 0.17;
      var FIN = ['navy', 'steel', 'gold', 'paper', 'brass'], S = [], act = [0, 0, 0, 0, 0], gv = 0, A = [0, 0, CZ], i;
      function restY(n) { return Y0 + (L - 1 - n) * (TH + GAP); }
      var TOPY = restY(0) + TH + (L - 1) * RISE + 0.08;
      plinth(K, { label: lab(opt, 'ACDOCA') });
      /* cradle and the two guide posts the strata ride on */
      st.slab(0, 0.5, CZ, W + 0.12, 0.15, D + 0.02, 0.05, { bev: 0.02 });
      [-1, 1].forEach(function (s) { st.cyl(s * (W / 2 - 0.09), (0.65 + TOPY) / 2, CZ - 0.11, 0.024, TOPY - 0.65, { seg: 8, cap: 1 }); });
      /* optional legend: the layer names, top to bottom */
      if (tags.length) {
        var lh = L * 0.085 + 0.05;
        st.box(0.655, 0.66 + lh / 2, -0.35, 0.2, lh, 0.012, 0.004);
        for (i = 0; i < L; i++) if (tags[i] != null) dk.text(String(tags[i]).slice(0, 4), 0.655, 0.66 + lh - 0.065 - i * 0.085, -0.3435, 0.045);
      }
      var geo = cached('stratum' + TH, function (m) {
        m.slab(0, 0, 0, W, TH, D, 0.05, { bev: 0.022, bot: true });
        [-1, 1].forEach(function (s) { m.box(s * (W / 2 - 0.2), TH / 2, D / 2 + 0.006, 0.16, TH * 0.34, 0.016, 0.005); });
      });
      for (i = 0; i < L; i++) S.push(K.own(geo, FIN[i], [0, restY(i), CZ], null, { glowColor: BLUE }));
      var row = rowProp(K);
      K.flush();
      function paint(t) {
        for (var j = 0; j < L; j++) shine(S[j], Math.max(act[j], gv * 0.6, K.live && t != null ? 0.16 * Math.max(0, Math.sin(t * 1.3 - j * 0.9)) : 0));
      }
      function pose(f, n, u, s, lc, lv) {
        for (var j = 0; j < L; j++) S[j].pos[1] = restY(j) + (L - 1 - j) * RISE * back(seg(f, 0.04 + 0.09 * j, 0.62 + 0.09 * j));
        A[1] = restY(n) + TH / 2; fly(row, A, u, s);
        K.status(lc, lv); paint();
      }
      function read(n) {
        return { dur: 1.7, run: function (k) {
          for (var j = 0; j < L; j++) act[j] = j === n && k > 0 ? 0.9 * eo(seg(k, 0.05, 0.2)) : 0;
          pose(0, n, ss(seg(k, 0.24, 0.76)), k <= 0.24 ? 0 : 1 - seg(k, 0.84, 0.98), k < 0.76 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { for (var j = 0; j < L; j++) act[j] = 0; pose(0, pick, 0, 0, OFF, 0); } },
        /* one posting lands in every layer: the row goes into the top stratum and the light runs down */
        write: { dur: 1.8, run: function (k) {
          for (var j = 0; j < L; j++) act[j] = k <= 0 ? 0 : Math.max(0.9 * bump(k, 0.44 + 0.09 * j, 0.74 + 0.09 * j), 0.3 * seg(k, 0.82, 1));
          pose(0, 0, 1 - ss(seg(k, 0.16, 0.5)), k <= 0 || k > 0.52 ? 0 : eo(seg(k, 0.03, 0.16)), k < 0.82 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        fan: { dur: 1.8, run: function (k) {
          for (var j = 0; j < L; j++) act[j] = k <= 0 ? 0 : 0.3 * seg(k, 0.1 + 0.09 * j, 0.6 + 0.09 * j);
          pose(k, pick, 0, 0, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        read: read(pick)
      };
      for (i = 0; i < 5; i++) acts['read' + (i + 1)] = read(Math.min(i, L - 1));
      acts.rest.run(0);
      return { anchors: anchors(TOPY + 0.08), acts: K.wrap(acts),
        glow: function (v) { K.glow(v); gv = v; paint(); },
        /* a slow light runs down the strata while the journal waits */
        idle: function (t) { K.idle(t); paint(t); } };
    }
  };

  /* --------------------------------------------------------------- cabinet */
  PARTS.cabinet = {
    size: [1.6, 1.55, 1.6],
    acts: ['rest', 'seek', 'open', 'seek2', 'open2'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), nv = K.m('navy');
      var COLS = 4, DW = 0.27, DH = 0.2, FZ = -0.38, picks = [int(opt.drawer, 1, 12, 6) - 1, int(opt.drawer2, 1, 12, 11) - 1], dyn = [], i;
      if (picks[1] === picks[0]) picks[1] = (picks[0] + 5) % 12;
      function cx(n) { return (n % COLS - 1.5) * DW; }
      function cy(n) { return 1.31 - Math.floor(n / COLS) * (DH + 0.01); }
      plinth(K, { label: lab(opt, 'INDEX') });
      /* carcass on a toe base, cornice; twelve drawer fronts, two of them real drawers */
      st.slab(0, 0.5, -0.57, 1.06, 0.26, 0.3, 0.04, { bev: 0.02 });
      st.slab(0, 0.76, -0.57, 1.2, 0.68, 0.38, 0.035, { bev: 0.02 });
      st.slab(0, 1.44, -0.57, 1.26, 0.04, 0.42, 0.03, { bev: 0.015 });
      function front(m, x, y) {
        m.box(x, y, FZ + 0.012, DW - 0.035, DH - 0.03, 0.024, 0.008);
        m.box(x, y - 0.04, FZ + 0.034, 0.1, 0.024, 0.022, 0.007);
        m.box(x, y + 0.035, FZ + 0.026, 0.13, 0.05, 0.006, 0);
      }
      for (i = 0; i < 12; i++) if (i !== picks[0] && i !== picks[1]) front(nv, cx(i), cy(i));
      picks.forEach(function (n) {
        var g = K.grp([cx(n), cy(n), 0]), m = K.m('navy', g);
        front(m, 0, 0);
        m.box(0, -0.02, FZ - 0.14, DW - 0.07, DH - 0.09, 0.3, 0);
        dyn.push(g);
      });
      var mark = K.own(cached('cabMark', function (m) {
        var a = DW - 0.02, b = DH - 0.016;
        m.box(0, b / 2, 0, a, 0.016, 0.012, 0); m.box(0, -b / 2, 0, a, 0.016, 0.012, 0);
        m.box(a / 2, 0, 0, 0.016, b, 0.012, 0); m.box(-a / 2, 0, 0, 0.016, b, 0.012, 0);
      }), BLUE, [0, 0, FZ + 0.03], null, { cast: false });
      var card = K.own(cached('cabCard', function (m) { m.box(0, 0, 0, 0.2, 0.17, 0.012, 0.004); m.box(0.06, 0.1, 0, 0.07, 0.035, 0.012, 0.004); }), 'paper', null, null, { cast: false });
      K.flush();
      function pose(cell, mc, mv, j, out, up, lc, lv) {
        mark.visible = mv > 0.02; mark.pos[0] = cx(cell); mark.pos[1] = cy(cell); mark.pos[2] = FZ + 0.03 + (cell === picks[j] ? out * 0.3 : 0); light(mark, mc, mv);
        dyn[0].pos[2] = j === 0 ? out * 0.3 : 0; dyn[1].pos[2] = j === 1 ? out * 0.3 : 0;
        card.visible = up > 0.02; card.pos[0] = cx(picks[j]); card.pos[1] = cy(picks[j]) - 0.06 + 0.17 * up; card.pos[2] = FZ - 0.12 + out * 0.3;
        K.status(lc, lv);
      }
      function seek(j) {
        return { dur: 1.5, run: function (k) {
          pose(Math.round(picks[j] * ss(seg(k, 0.05, 0.74))), k < 0.74 ? BLUE : GREEN, k <= 0 ? 0 : k < 0.74 ? 0.75 : 0.6 + 0.4 * Math.cos(seg(k, 0.74, 1) * TAU * 2), j, 0, 0, k < 0.74 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      function open(j) {
        return { dur: 1.6, run: function (k) {
          if (k <= 0) return pose(0, BLUE, 0, j, 0, 0, OFF, 0);
          pose(picks[j], GREEN, 0.8, j, back(seg(k, 0.08, 0.5)), eo(seg(k, 0.5, 0.82)), k < 0.82 ? BLUE : GREEN, 1);
        } };
      }
      var acts = { rest: { dur: 0.6, run: function () { pose(0, BLUE, 0, 0, 0, 0, OFF, 0); } }, seek: seek(0), open: open(0), seek2: seek(1), open2: open(1) };
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        /* while the cabinet waits, a dim marker steps from drawer to drawer */
        idle: function (t) {
          K.idle(t);
          if (!K.live) return;
          var u = t * 0.55 + K.ph, c = Math.floor(u), f = u - c, n = ((c * 5) % 12 + 12) % 12;
          mark.visible = true; mark.pos[0] = cx(n); mark.pos[1] = cy(n); mark.pos[2] = FZ + 0.03; light(mark, BLUE, 0.1 + 0.3 * Math.sin(f * PI));
        } };
    }
  };

  /* --------------------------------------------------------------- console */
  PARTS.console = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'type', 'run', 'empty'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel');
      var NR = int(opt.rows, 1, 6, 4), SC = [0, 1.3, -0.6], TILT = [-0.14, 0, 0], KB = [0.32, 0, 0], INK = [0.016, 0.03, 0.07], PALE = [0.82, 0.9, 1.0], FULL = 0.56, i, j;
      plinth(K, { label: lab(opt, 'SE16N') });
      /* pedestal, keyboard shelf with its keys, monitor on a neck */
      st.slab(0, 0.5, -0.57, 0.62, 0.3, 0.32, 0.06, { bev: 0.025 });
      st.at([0, 0.85, -0.5], KB, function (m) { m.box(0, 0, 0, 0.84, 0.045, 0.3, 0.014); });
      dk.at([0, 0.85, -0.5], KB, function (m) {
        for (i = 0; i < 3; i++) for (j = 0; j < 11; j++) m.box(-0.35 + j * 0.07, 0.029, -0.095 + i * 0.068, 0.05, 0.014, 0.048, 0);
        m.box(0, 0.029, 0.112, 0.32, 0.014, 0.04, 0);
      });
      st.box(0, 1.0, -0.69, 0.14, 0.36, 0.07, 0.014);
      dk.at(SC, TILT, function (m) { m.box(0, 0, -0.04, 1.02, 0.62, 0.08, 0.022); });
      st.at(SC, TILT, function (m) {
        m.box(0, -0.325, -0.04, 0.5, 0.03, 0.1, 0.01);
        /* the selection field's frame */
        m.box(0, 0.212, 0.006, 0.86, 0.008, 0.008, 0); m.box(0, 0.128, 0.006, 0.86, 0.008, 0.008, 0);
        m.box(-0.43, 0.17, 0.006, 0.008, 0.092, 0.008, 0); m.box(0.43, 0.17, 0.006, 0.008, 0.092, 0.008, 0);
      });
      var sg = K.grp(SC, TILT);
      var screen = K.own(cached('conScreen', function (m) { m.box(0, 0, 0.002, 0.94, 0.54, 0.004, 0); }), INK, null, sg, { cast: false, metal: 0, rough: 0.25, glowColor: BLUE });
      var input = K.own(cached('conInput', function (m) { m.box(0.5, 0, 0, 1, 0.05, 0.004, 0); }), BLUE, [-0.4, 0.17, 0.008], sg, { cast: false });
      var rows = K.own(cached('conRows' + NR, function (m) {
        for (var r = 0; r < NR; r++) { m.box(-0.13, -0.025 - r * 0.058, 0, 0.54, 0.034, 0.004, 0); m.box(0.3, -0.025 - r * 0.058, 0, 0.2, 0.034, 0.004, 0); }
      }), PALE, [0, 0.09, 0.008], sg, { cast: false });
      var none = K.own(cached('conNone', function (m) { m.text('NO ROWS', 0, 0, 0, 0.075); }), AMBER, [0, -0.07, 0.008], sg, { cast: false });
      K.flush();
      function pose(len, sv, rv, nv, lc, lv) {
        input.visible = true; input.scale[0] = len; shine(input, 0.6);
        shine(screen, sv);
        rows.visible = rv > 0.02; rows.scale[1] = Math.max(0.02, rv); shine(rows, 0.5);
        none.visible = nv > 0.02; light(none, AMBER, nv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0.045, 0.12, 0, 0, OFF, 0); } },
        type: { dur: 1.3, run: function (k) { pose(k <= 0 ? 0.045 : 0.045 + (FULL - 0.045) * Math.min(1, Math.floor(k * 11) / 10), k <= 0 ? 0.12 : 0.4, 0, 0, BLUE, k <= 0 ? 0 : 1); } },
        /* run and empty start with the selection typed in, as type leaves it */
        run: { dur: 1.6, run: function (k) {
          if (k <= 0) return pose(0.045, 0.12, 0, 0, OFF, 0);
          pose(FULL, 0.4 + 0.6 * bump(k, 0, 0.24), back(seg(k, 0.2, 0.62)), 0, k < 0.62 ? BLUE : GREEN, 1);
        } },
        empty: { dur: 1.6, run: function (k) {
          if (k <= 0) return pose(0.045, 0.12, 0, 0, OFF, 0);
          pose(FULL, 0.4 + 0.6 * bump(k, 0, 0.24), 0, k < 0.24 ? 0 : k < 0.76 ? blink(k, 8) : 1, k < 0.24 ? BLUE : AMBER, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.68), acts: K.wrap(acts), glow: K.glow,
        /* the cursor blinks while the console waits */
        idle: function (t) { K.idle(t); if (K.live) input.visible = Math.sin(t * 5.2) > -0.2; } };
    }
  };

  /* ---------------------------------------------------------------- bridge */
  PARTS.bridge = {
    size: [1.6, 1.8, 1.6],
    acts: ['rest', 'join', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy');
      var TX = 0.57, CZ = -0.55, DY = 1.02, TOP = 1.74, HOME = 0.36, RB = 0.052, BY = DY + 0.045 + RB, i;
      plinth(K, { label: lab(opt, 'JOIN') });
      [-1, 1].forEach(function (s) {
        /* a tower for each table, its name on the front */
        nv.slab(s * TX, 0.5, CZ, 0.24, TOP - 0.5, 0.3, 0.05, { bev: 0.02 });
        st.slab(s * TX, TOP, CZ, 0.3, 0.05, 0.36, 0.04, { bev: 0.015 });
        st.box(s * TX, 0.54, CZ, 0.3, 0.08, 0.36, 0.014);
        var name = s < 0 ? opt.left : opt.right;
        if (name) plate(K, name, s * TX, 0.82, CZ + 0.15, 0.22, 0.11, 5);
        /* cables from the tower top to the middle of the deck, two hangers */
        [-1, 1].forEach(function (q) { st.rod([s * (TX - 0.1), TOP - 0.03, CZ + q * 0.1], [s * 0.05, DY + 0.06, CZ + q * 0.1], 0.016); });
        for (i = 1; i <= 2; i++) {
          var f = i / 3, hx = s * (TX - 0.1 - (TX - 0.15) * f), hy = TOP - 0.03 - (TOP - 0.09 - DY) * f;
          st.rod([hx, hy, CZ + 0.1], [hx, DY + 0.04, CZ + 0.1], 0.012);
        }
      });
      /* deck girder with a truss under it; the join key is engraved on its face */
      st.box(0, DY, CZ, (TX - 0.12) * 2, 0.09, 0.24, 0.012, true);
      st.box(0, DY - 0.2, CZ + 0.1, (TX - 0.12) * 2, 0.03, 0.03, 0.006);
      for (i = 0; i < 8; i++) {
        var x0 = -(TX - 0.12) + i * (TX - 0.12) / 4, x1 = x0 + (TX - 0.12) / 4;
        st.rod([i % 2 ? x1 : x0, DY - 0.045, CZ + 0.1], [i % 2 ? x0 : x1, DY - 0.2, CZ + 0.1], 0.02);
      }
      if (opt.key) dk.text(String(opt.key).slice(0, 8), 0, DY, CZ + 0.1212, 0.05);
      st.tube(0, BY, CZ, RB + 0.04, RB + 0.014, 0.03, { ax: 'x', seg: 14 });
      st.box(0, DY + 0.05, CZ, 0.03, 0.03, 0.14, 0);
      /* the two key lights */
      var bead = cached('bead', function (m) { m.ball(0, 0, 0, RB, { seg: 10, rings: 3 }); });
      var bl = K.own(bead, 'gold', [-HOME, BY, CZ], null, { cast: false }), bq = K.own(bead, 'gold', [HOME, BY, CZ], null, { cast: false });
      K.flush();
      function tint(n, col, v) { if (col) light(n, col, v); else { n.color = 'gold'; n.glowColor = 'gold'; shine(n, v); } }
      function pose(x, col, v, lc, lv) {
        bl.pos[0] = -x; bq.pos[0] = x;
        tint(bl, col, v); tint(bq, col, v);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(HOME, null, 0.2, OFF, 0); } },
        join: { dur: 1.5, run: function (k) {
          pose(k <= 0 ? HOME : HOME + (RB - HOME) * (k < 0.55 ? ei(seg(k, 0.08, 0.55)) : 1 - 0.14 * bump(k, 0.55, 0.72)), k < 0.55 ? null : GREEN, k <= 0 ? 0.2 : k < 0.55 ? 0.6 : 1, k < 0.55 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        miss: { dur: 1.6, run: function (k) {
          pose(k <= 0 ? HOME : HOME + (0.16 - HOME) * eo(seg(k, 0.08, 0.5)) + 0.025 * swing(seg(k, 0.5, 0.9), 4, 3), k < 0.5 ? null : AMBER, k <= 0 ? 0.2 : k < 0.5 ? 0.6 : 1, k < 0.5 ? BLUE : AMBER, k <= 0 ? 0 : k > 0.5 && k < 0.85 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.87), acts: K.wrap(acts), glow: K.glow,
        /* the two key lights pulse in turn while the bridge waits */
        idle: function (t) { K.idle(t); if (K.live) { shine(bl, 0.3 + 0.3 * Math.sin(t * 2)); shine(bq, 0.3 - 0.3 * Math.sin(t * 2)); } } };
    }
  };

  /* -------------------------------------------------------------- exploder */
  PARTS.exploder = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'open', 'close'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel');
      var CZ = -0.55, W = 0.94, D = 0.4, TP = 0.05, FIN = ['navy', 'paper', 'gold'], OPENY = [1.52, 1.17, 0.82], tags = opt.tags || ['BKPF', 'BSEG', 'BSET'], PL = [], i;
      function shut(n) { return 0.71 + (2 - n) * (TP + 0.004); }
      plinth(K, { label: lab(opt, 'DOCUMENT') });
      /* cradle, two guide rods and their tie, a post with the three table names at the open heights */
      st.slab(0, 0.5, CZ, W + 0.14, 0.2, D + 0.02, 0.05, { bev: 0.02 });
      [-1, 1].forEach(function (s) { st.cyl(s * (W / 2 - 0.07), 1.2, CZ - 0.13, 0.022, 1.0, { seg: 8, cap: 0 }); });
      st.box(0, 1.71, CZ - 0.13, W - 0.04, 0.04, 0.06, 0.01);
      st.box(0.665, 1.13, CZ - 0.02, 0.035, 0.9, 0.035, 0.008);
      for (i = 0; i < 3; i++) if (tags[i]) plate(K, tags[i], 0.64, OPENY[i] + TP / 2, CZ, 0.22, 0.1, 5);
      var geo = cached('sheetPlate', function (m) {
        m.slab(0, 0, 0, W, TP, D, 0.04, { bev: 0.014, bot: true });
        [-1, 1].forEach(function (s) { m.cyl(s * (W / 2 - 0.07), TP / 2, -0.13, 0.045, TP + 0.03, { seg: 10 }); });
        /* a header band and line rules in relief */
        m.box(-0.06, TP + 0.003, -0.11, W - 0.34, 0.006, 0.06, 0);
        for (var j = 0; j < 3; j++) m.box(-0.1, TP + 0.003, -0.02 + j * 0.06, W - 0.42, 0.006, 0.018, 0);
      });
      for (i = 0; i < 3; i++) PL.push(K.own(geo, FIN[i], [0, shut(i), CZ], null, { glowColor: BLUE }));
      K.flush();
      function pose(o0, o1, o2, g, hover, lc, lv) {
        PL[0].pos[1] = shut(0) + (OPENY[0] - shut(0)) * o0 + hover; PL[1].pos[1] = shut(1) + (OPENY[1] - shut(1)) * o1; PL[2].pos[1] = shut(2) + (OPENY[2] - shut(2)) * o2;
        shine(PL[0], g * o0); shine(PL[1], g * o1); shine(PL[2], g * o2);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, 0, OFF, 0); } },
        open: { dur: 1.6, run: function (k) { pose(back(seg(k, 0.06, 0.6)), back(seg(k, 0.16, 0.7)), back(seg(k, 0.26, 0.8)), k <= 0 ? 0 : 0.3 + 0.5 * bump(k, 0.6, 1), 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* starts open, as open leaves it, and shuts from the bottom up */
        close: { dur: 1.4, run: function (k) {
          if (k <= 0) return pose(0, 0, 0, 0, 0, OFF, 0);
          pose(1 - ss(seg(k, 0.26, 0.86)), 1 - ss(seg(k, 0.16, 0.76)), 1 - ss(seg(k, 0.06, 0.66)), 0.3, 0, k < 0.86 ? BLUE : GREEN, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.8), acts: K.wrap(acts), glow: K.glow,
        /* shut and waiting, the top sheet floats a hair above the others */
        idle: function (t) { K.idle(t); if (K.live) PL[0].pos[1] = shut(0) + 0.012 + 0.01 * Math.sin(t * 1.7); } };
    }
  };

  /* --------------------------------------------------------------- archive */
  PARTS.archive = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'store', 'fetch'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), FZ = -0.38, CY = 1.12, HX = -0.42, OPEN = -1.2, INK = [0.02, 0.03, 0.06], IN = [0, CY - 0.04, -0.62], OUT = [0, 0.92, -0.05], i;
      plinth(K, { label: lab(opt, 'ARCHIVE') });
      /* the vault: a cast block, a ring round the opening, eight bolts, the hinge */
      st.slab(0, 0.5, -0.57, 1.32, 1.22, 0.38, 0.06, { bev: 0.03 });
      st.tube(0, CY, FZ + 0.01, 0.45, 0.39, 0.03, { ax: 'z', seg: 24 });
      for (i = 0; i < 8; i++) st.bolt(Math.cos(i * TAU / 8 + 0.39) * 0.53, CY + Math.sin(i * TAU / 8 + 0.39) * 0.53, FZ + 0.008, 'z', 0.026);
      st.box(HX - 0.03, CY, FZ + 0.03, 0.07, 0.5, 0.06, 0.012);
      var throat = K.own(cached('arcThroat', function (m) { m.cyl(0, 0, 0, 0.39, 0.006, { ax: 'z', seg: 24, cap: 1, bev: 0 }); }), INK, [0, CY, FZ + 0.004], null, { cast: false, metal: 0, rough: 0.3, glowColor: BLUE });
      /* the door on its hinge, the handwheel on the door */
      var dg = K.grp([HX, CY, FZ + 0.04]), dm = K.m('navy', dg);
      dm.cyl(-HX, 0, 0, 0.385, 0.06, { ax: 'z', seg: 24, bev: 0.014 });
      dm.tube(-HX, 0, 0.034, 0.3, 0.24, 0.02, { ax: 'z', seg: 20 });
      dm.box(0.03, 0.17, 0, 0.1, 0.09, 0.05, 0.01); dm.box(0.03, -0.17, 0, 0.1, 0.09, 0.05, 0.01);
      var wg = K.grp([-HX, 0, 0.05], null, dg), wm = K.m('gold', wg, { cast: false });
      wm.tube(0, 0, 0.02, 0.16, 0.128, 0.03, { ax: 'z', seg: 16 });
      wm.cyl(0, 0, 0.02, 0.045, 0.05, { ax: 'z', seg: 10, cap: 1 });
      for (i = 0; i < 3; i++) (function (a) { wm.at([0, 0, 0.02], [0, 0, a], function (q) { q.box(0.075, 0, 0, 0.13, 0.024, 0.02, 0.006); }); })(i * TAU / 3);
      var box = K.own(cached('arcBox', function (m) {
        m.box(0, 0, 0, 0.3, 0.2, 0.22, 0.012); m.box(0, 0.08, 0, 0.32, 0.06, 0.24, 0.012); m.box(0, -0.02, 0.112, 0.11, 0.04, 0.008, 0.003);
      }), 'paper', OUT.slice(), null, { cast: false });
      K.flush();
      /* door 0..1, wheel turns, box: u 0 inside .. 1 over the work anchor, s its size */
      function pose(door, wheel, u, s, tv, lc, lv) {
        dg.rot[1] = OPEN * door; wg.rot[2] = wheel * TAU;
        box.visible = s > 0.02;
        box.pos[0] = IN[0] + (OUT[0] - IN[0]) * u; box.pos[1] = IN[1] + (OUT[1] - IN[1]) * u; box.pos[2] = IN[2] + (OUT[2] - IN[2]) * u;
        box.scale[0] = box.scale[1] = box.scale[2] = Math.max(0.001, s);
        shine(throat, tv); shine(wm.node, 0);
        K.status(lc, lv);
      }
      function door(k) { return ss(seg(k, 0.2, 0.4)) - ss(seg(k, 0.72, 0.9)); }
      function wheel(k) { return ss(seg(k, 0.04, 0.22)) - ss(seg(k, 0.86, 0.99)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, 0, OFF, 0); } },
        store: { dur: 2.1, run: function (k) { pose(door(k), wheel(k), 1 - ss(seg(k, 0.4, 0.68)), k <= 0 || k > 0.7 ? 0 : eo(seg(k, 0.08, 0.22)), 0.9 * door(k), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        fetch: { dur: 2.1, run: function (k) { pose(door(k), wheel(k), ss(seg(k, 0.38, 0.68)), k <= 0.36 ? 0 : 1 - seg(k, 0.82, 0.97), 0.9 * door(k), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.8), acts: K.wrap(acts), glow: K.glow,
        /* the handwheel glints while the vault waits */
        idle: function (t) { K.idle(t); if (K.live) shine(wm.node, 0.2 + 0.2 * Math.sin(t * 1.3 - K.ph)); } };
    }
  };

  /* ================================ tokens ================================
     A token's origin is the middle of its underside: the runtime puts that
     point on an anchor. set(p) is given the token's own opt and, from the
     middle of a step's act on, what that step's `set` says ({ state: 'hit' }).
     <token>.states lists every state by name; 'none' is the plain token. */
  var STATE = { open: AMBER, parked: 'steel', posted: GREEN, cleared: BLUE, error: RED, hit: GREEN };
  var TABS = ['none', 'open', 'parked', 'posted', 'cleared', 'error'];
  function tab(n, state) {
    var c = STATE[state];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; n.glow = n.glowTo = c === 'steel' ? 0 : 0.55; }
  }
  /* set() of a token: apply(state) runs only when the state really changes */
  function setter(opt, apply, more) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) {
      if (!p) return;
      if (more) more(p);
      if (p.state !== undefined) go(p.state);
    };
  }
  TOKENS.row = {
    states: ['none', 'hit', 'open', 'cleared', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.52, D = 0.17, T = 0.04;
      K.own(cached('rowSlab', function (m) { m.box(0, T / 2, 0, W, T, D, 0.008); }), 'paper');
      /* the key field is filled in, the other fields are ruled off */
      K.own(cached('rowInk', function (m) {
        m.box(-W / 2 + 0.07, T + 0.002, 0, 0.1, 0.004, D - 0.05, 0);
        for (var i = 0; i < 3; i++) { m.box(-0.11 + i * 0.12, T + 0.002, 0, 0.008, 0.004, D - 0.04, 0); m.box(-0.05 + i * 0.12, T + 0.002, 0, 0.07, 0.004, 0.016, 0); }
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('rowTab', function (m) { m.box(W / 2 - 0.03, T + 0.005, 0, 0.03, 0.008, D - 0.06, 0); }), GREEN, null, null, { cast: false });
      return { top: 0.42, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.key = {
    states: ['none', 'hit', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('goldKey', function (m) {
        m.tube(-0.15, 0.022, 0, 0.1, 0.055, 0.044, { seg: 16 });
        m.box(0.07, 0.022, 0, 0.34, 0.036, 0.04, 0.01);
        m.box(0.16, 0.022, 0.045, 0.04, 0.036, 0.06, 0.006); m.box(0.215, 0.022, 0.036, 0.03, 0.036, 0.04, 0.006);
        m.cyl(0.245, 0.022, 0, 0.022, 0.036, { seg: 8 });
      }), 'gold');
      return { top: 0.42, set: setter(opt, function (s) { n.color = s === 'miss' ? 'steel' : 'gold'; shine(n, s === 'hit' ? 0.7 : 0); }) };
    }
  };
  function docRules(n, W, D, T) {
    return cached('docRules' + n, function (m) {
      m.box(-0.05, T + 0.002, -D / 2 + 0.062, W - 0.16, 0.004, 0.05, 0); m.box(W / 2 - 0.04, T + 0.002, -D / 2 + 0.062, 0.07, 0.004, 0.05, 0);
      for (var j = 0; j < n; j++) { var z = -D / 2 + 0.125 + j * 0.038; m.box(-0.07, T + 0.002, z, W - 0.2, 0.004, 0.013, 0); m.box(W / 2 - 0.06, T + 0.002, z, 0.085, 0.004, 0.013, 0); }
    });
  }
  TOKENS.doc = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.5, D = 0.36, T = 0.036, rules = [], cur = 0, n;
      K.own(cached('docSheet', function (m) {
        m.at([0, 0.008, 0], [0, 0.07, 0], function (q) { q.box(0, 0, 0, W, 0.016, D, 0.004); });
        m.box(0, 0.026, 0, W, 0.02, D, 0.005);
      }), 'paper');
      var st = K.own(cached('docTab', function (m) { m.cyl(W / 2 - 0.075, T + 0.006, D / 2 - 0.07, 0.05, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      /* the printed rules for 1 to 6 lines are all built here: set() only shows another set */
      for (n = 1; n <= 6; n++) rules[n] = K.own(docRules(n, W, D, T), opt.color || 'navy', null, null, { cast: false, visible: false });
      function lines(v) { v = int(v, 1, 6, 3); if (v !== cur) { if (cur) rules[cur].visible = false; rules[v].visible = true; cur = v; } }
      lines(opt.lines);
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }, function (p) { if (p.lines != null) lines(p.lines); }) };
    }
  };

  /* ================================ tracks ================================
     The runtime hands a track one polyline per pair of stations: the out
     anchor of one, the scene's waypoints if it has any, the in anchor of the
     next. One straight run per pair of points; at a waypoint the two runs are
     cut back and meet in a round junction. */
  var TURN = 0.3;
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
  TRACKS.rail = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), speed = opt.speed == null ? 0.55 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        var c = h.turn, i;
        /* the junction under a waypoint: a round dark hub on a post, a bright cap in its middle */
        if (c) {
          dk.cyl(c[0], c[1] - 0.05, c[2], TURN + 0.02, 0.08, { seg: 24, bev: 0.014 });
          if (c[1] > 0.3) { dk.cyl(c[0], c[1] / 2 - 0.04, c[2], 0.07, c[1] - 0.1, { seg: 10, cap: 0 }); dk.cyl(c[0], 0.015, c[2], 0.2, 0.03, { seg: 14, cap: 1 }); }
          K.m('steel').tube(c[0], c[1] - 0.008, c[2], 0.2, 0.17, 0.006, { seg: 24, bev: 0 });
        }
        if (h.len < 0.12) return;
        /* a dark beam on posts with two grooves; the lights that run along them are one moving node */
        var n = Math.max(1, Math.round((h.len - 0.16) / 0.42)), P = (h.len - 0.16) / n, g = K.grp(), lm = K.m(BLUE, g, { cast: false }), ps = Math.max(1, Math.round(h.len / 1.2));
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.05, 0, h.len, 0.08, 0.46, 0.014, true);
          m.box(0.06, -0.002, 0, 0.12, 0.022, 0.42, 0.005); m.box(h.len - 0.06, -0.002, 0, 0.12, 0.022, 0.42, 0.005);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.008, s * 0.215, h.len, 0.03, 0.03, 0.006); });
        });
        /* posts stand upright under a sloping run */
        if (h.len > 0.5) dk.at(h.a, [0, h.rot[1], 0], function (m) {
          for (i = 0; i < ps; i++) {
            var q = h.len * (i + 0.5) / ps, x = q * Math.sqrt(1 - h.dir[1] * h.dir[1]), up = q * h.dir[1], H = h.a[1] + up;
            if (H < 0.3) continue;
            m.box(x, up - H / 2 - 0.04, 0, 0.09, H - 0.09, 0.09, 0.014);
            m.slab(x, -h.a[1], 0, 0.34, 0.03, 0.3, 0.05, { bev: 0.01 });
          }
        });
        lm.at(h.a, h.rot, function (m) { for (i = 0; i < n; i++) [-1, 1].forEach(function (s) { m.box(0.03 + i * P, -0.007, s * 0.11, 0.1, 0.008, 0.03, 0); }); });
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
     The hall floor: a dark plate laid out in raised-floor tiles, a bright pad
     under every unit. */
  /* the plate reaches 1.3 beyond the outermost station centres in x and 1.7 in z (room for a mover beside
     the line), and 0.8 beyond every waypoint of a track */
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x, z;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.22, { seg: 4, bev: 0.03 });
    for (x = Math.ceil((-w / 2 + 0.35) / 1.2) * 1.2; x <= w / 2 - 0.35; x += 1.2) st.box(cx + x, 0.001, cz, 0.006, 0.003, d - 0.5, 0);
    for (z = Math.ceil((-d / 2 + 0.35) / 1.2) * 1.2; z <= d / 2 - 0.35; z += 1.2) st.box(cx, 0.001, cz + z, w - 0.5, 0.003, 0.006, 0);
    [-1, 1].forEach(function (s) {
      st.box(cx, 0.002, cz + s * (d / 2 - 0.2), w - 0.4, 0.006, 0.02, 0);
      st.box(cx + s * (w / 2 - 0.2), 0.002, cz, 0.02, 0.006, d - 0.4, 0);
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.13, 1.66, 0.012, 1.44, 0.05, { bev: 0.005 }); });
    });
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('ledger', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
