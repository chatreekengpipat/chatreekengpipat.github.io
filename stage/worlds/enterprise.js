/* ============================================================================
   CKStage world "enterprise" · the enterprise as a working model on a planning table
   A machined aluminium table with a slate inlay; every machine stands on its own cast
   plinth with a slate top. Concept models for a concept simulation, not a real system.

   CATALOGUE (scene authors: this comment is all you need)

   Units and layout
   - Deck height 0.6 for every part: in = [-0.8, 0.6, 0], work = [0, 0.6, 0],
     out = [0.8, 0.6, 0], top = [0, T, 0] (T is given per part).
   - A station's origin lies ON the product line (x runs along it). Each part is a plinth
     1.5 wide from z -0.78 to +0.48: legs, a steel body, a slate top at y 0.515, and a slate
     runway 1.6 x 0.62 at deck height between two steel lips (z +-0.33, up to 0.645) with
     brass inlay lines. The mechanism stands behind the runway (z < -0.3); in front there is
     only the engraved name plate (z 0.48) and a status beacon on the front right corner.
     For |x| >= 0.54 and |z| <= 0.3 nothing is higher than 0.7, so arms and gantries can
     reach the work point from either side.
   - opt.label on every part: the word on the front plate (10 characters at most; '' = no
     plate). opt.name is read when label is missing.
   - Every part has rest (0.6 s), idle(t) and glow(v). glow lights a band round the plinth.
     Acts HOLD their end picture until another act starts on that station.
   - Status beacon: off at rest, blue while an act runs, green when it ends well, amber or
     red in an exception act (named below).
   - "tri / draws" = triangles and draw calls of one part with its plinth, measured in the
     gallery, hidden pieces included.

   PARTS

   towers   organisation towers: two glass towers of stacked floors (the tall one with
            opt.floors, the other one floor less), a standing skybridge, a bridge that
            telescopes across, a lift car on the front of the tall tower, a mast.
            size [1.6, 2.0, 1.6] · top = roof + 0.42 (2.08 with 5 floors) · 3,088 tri / 10
            opt: floors 3..6 (5), floor 1..floors (3; the floor that gap and floor use), label 'ORG'.
            rise    2.2  the lift climbs floor by floor to the top, the floors light as it
                         passes: a signal goes up the reporting line.
            cascade 2.2  the light runs down from the top floor to the ground: what a unit oversees.
            bridge  1.8  the bridge telescopes across to the second tower and lights: a partner link.
            gap     1.8  floor opt.floor blinks amber and the bridge starts out and pulls back:
                         nobody holds that line. AMBER.
            floor   1.4  the lift goes to floor opt.floor and it lights. floor1 .. floor6 = floor N
                         (1 = ground; above floors it stays on the top floor).
            idle: the lift car rocks on its floor.

   vault    information vault: a glass-fronted strongbox with six cells (2 rows of 3), a navy
            entity cube with a brass label strip in each, relationship pipes on the roof with
            flanges, brass junction balls and a hand wheel.
            size [1.6, 1.7, 1.6] · top 1.72 · 3,418 tri / 10
            opt: cell 1..6 (5; the cube that moves, 1..3 top row), label 'ENTITIES'.
            store   1.8  a cube comes in from the runway and settles in its cell, the cell lights green.
            fetch   1.8  the cube slides out toward the runway, lifts, is read, and goes back.
            relate  2.0  a light bead leaves the cube and runs along a pipe to another cell,
                         both light: a relationship. relate1 .. relate3 = pipe route N.
            orphan  1.8  the bead runs out to a capped pipe end: no partner. AMBER.
            idle: the cube breathes in its cell.

   plates   operating-model plates: three thick plates on a column between two guide posts,
            engraved on the front edge, bottom to top brass, steel, navy.
            size [1.6, 1.75, 1.6] · top 1.9 · 3,476 tri / 11
            opt: tags (['TECH', 'PROCESS', 'PEOPLE'], bottom to top, 8 characters each),
                 plate 1..3 (3), label 'TOM'.
            stack    2.4  the plates part, each lights in turn, then they come down one on the
                          other and lock, green.
            lift     1.6  plate opt.plate rises, lights and settles. lift1 .. lift3 = plate N.
            misalign 2.0  the top plate lifts, turns off square and drops crooked: the three do
                          not line up. AMBER, it stays crooked until the next act.
            idle: the crown ring creeps round the column.

   spools   traceability spools: a bench of upright bobbins (navy flanges, brass thread), a
            header beam with one engraved tag per spool, eyelets joined by a dull thread; a lit
            gold thread is drawn over it with a brass shuttle bead.
            size [1.6, 1.6, 1.6] · top 1.5 · about 3,800 tri / 9 (6 spools)
            opt: count 3..6 (5), tags (['STR', 'CAP', 'PRC', 'SYS', 'REQ', 'TEST'], 4 characters
                 each), at 1..count-1 (min(3, count-1); where break stops), label 'TRACE'.
            draw    2.6  the thread is drawn from the first spool to the last, each spool rings
                         as it passes, green: strategy > ... > requirement, unbroken.
            climb   2.6  the same thread drawn back from the last spool to the first: its ancestry.
            trace   2.0  as draw, quicker. trace1 .. trace6 = stop at spool N.
            break   2.2  the thread reaches spool opt.at, the next span flashes red and stays
                         dark: a broken thread. RED.
            idle: the shuttle bead waits on the first eyelet and glints.

   rolodex  glossary index drum: a drum of 30 radial paper cards between navy discs on a steel
            axle, brass letter tabs on every fifth card, two cast standards, a pointer crossbar
            over the top, an 'A-Z' plate.
            size [1.6, 1.6, 1.6] · top 1.56 · 3,214 tri / 9
            opt: label 'GLOSSARY'.
            seek    2.0  the drum spins, clicks to a stop, and the card under the pointer pops up
                         lit, green: the term is found.
            file    1.6  a new card comes down into the top slot, the drum takes it and indexes on.
            miss    2.0  the drum spins a full turn and back with nothing under the pointer:
                         no entry. AMBER.
            idle: the drum turns slowly, a card at a time.

   rack     system cabinet: a steel cabinet with a glass door, five blades with handles and
            vents, an LED column, a header plate with the system name, a roof fan grille,
            cable glands on the side.
            size [1.6, 1.85, 1.6] · top 1.92 · 3,234 tri / 11
            opt: sys (header word, 'SYSTEM'), blade 1..5 (3), label 'SYSTEM'.
            write   1.8  a scan bar runs down the blades and the LEDs turn from blue to green:
                         the record is written.
            read    1.8  blade opt.blade slides out, lit, and goes back. read1 .. read5 = blade N.
            fault   1.8  the scan stops half way, the LEDs go red and stay red: the system
                         rejects it. RED.
            idle: the LED column ticks over.

   TOKENS (origin = middle of the underside; w x h x d for a mover's grip). opt.state sets
   the look; a step's `set: { state }` changes it at the end of that step's act.
   cube     information cube: a navy block with brass corner caps and a state dot.
            0.28 x 0.28 x 0.28, tag 0.62. 536 tri / 3. opt: color ('navy'), state:
            none, open (amber), linked (green), cleared (blue), error (red).
   tag      requirement tag: a paper luggage tag with an eyelet, opt.text engraved (6
            characters, 'REQ'), a band that shows the state. 0.48 x 0.03 x 0.26. 270 tri / 3.
            states: none, open (amber), traced (green), error (red).
   card     term card: an index card with a navy tab that shows the state.
            0.46 x 0.02 x 0.3. 148 tri / 3. states: none, open (amber), found (green), error (red).
   badge    role badge: a paper badge with a navy header, opt.text (4 characters, 'R'), a
            brass clip and a state stripe. 0.3 x 0.03 x 0.4. 544 tri / 4.
            states: none, active (gold), open (amber), ok (green), error (red).

   TRACKS
   thread   a slate channel on turned posts with a brass rod in a groove and gold beads that
            run along it (opt.speed, 0.4). A waypoint gets a round slate hub with a brass rim
            (corners turn with radius 0.3). lift 0. The posts, channel and rod are three draw
            calls per track; the beads add one per direction of travel.
   air      no geometry, the runtime hops the token in an arc. lift 0.9.

   BED      the planning table: an aluminium frame (y -0.16 to 0) round a slate inlay with
            a faint 1 m grid, a ruler along the front edge, brass corner bolts and a pad under
            every station. Bounds: station centres +-1.3 in x and +-1.7 in z, 0.8 beyond every
            track waypoint. Returns { size: [w, d], center: [x, z] }.
   ============================================================================ */
(function () {
  'use strict';
  if (!window.CKStage || !CKStage.world) return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, enterprise)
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
  function arc(cx, cy, r, a0, a1, n) { var o = [], i; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }

  var GLASS = { alpha: 0.24, metal: 0, rough: 0.08, cast: false };

  /* engraved plate on a face that looks along +z: dark plate, pale lettering, four rivets */
  function plate(K, txt, x, y, z, w, h, max) {
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* the word on the plate: opt.label, else opt.name, else the part's own word; '' = no plate */
  function lab(opt, word) { var v = opt.label != null ? opt.label : opt.name; return v == null ? word : v; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }
  /* a list of short words from opt (array or 'A,B,C'), padded with the defaults */
  function words(v, n, dflt, max) {
    var a = Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [], o = [], i;
    for (i = 0; i < n; i++) o.push(String(a[i] != null ? a[i] : dflt[i] != null ? dflt[i] : '').trim().toUpperCase().slice(0, max));
    return o;
  }
  /* a point on a polyline, u 0..1 by length, written into out (no allocation) */
  function along(P, u, out) {
    var L = P.len, d = cl(u) * L, i;
    for (i = 0; i < P.seg.length; i++) {
      var s = P.seg[i];
      if (d <= s.l || i === P.seg.length - 1) { var f = s.l > 0 ? cl(d / s.l) : 1; out[0] = s.a[0] + (s.b[0] - s.a[0]) * f; out[1] = s.a[1] + (s.b[1] - s.a[1]) * f; out[2] = s.a[2] + (s.b[2] - s.a[2]) * f; return out; }
      d -= s.l;
    }
    return out;
  }
  function path(pts) {
    var seg = [], L = 0, i;
    for (i = 0; i + 1 < pts.length; i++) { var a = pts[i], b = pts[i + 1], l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])); seg.push({ a: a, b: b, l: l }); L += l; }
    return { seg: seg, len: L };
  }

  /* The plinth of the planning table model: levelling feet, a cast body with a slate top, the
     slate runway the product rides at DECK height between two steel lips, inlaid brass lines,
     a beacon on the front right corner and an engraved plate. Models stand on the slate top
     (y 0.515) behind the runway (z < -0.35). Returns the beacon. */
  var BZ0 = -0.78, BZ1 = 0.48, TOPY = 0.515;
  function base(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = BZ0, z1 = BZ1, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.12), fz = zc + c[1] * (d / 2 - 0.12);
      dk.cyl(fx, 0.018, fz, 0.07, 0.036, { seg: 8, cap: 1 });
      st.cyl(fx, 0.07, fz, 0.024, 0.07, { seg: 6, cap: 0 });
    });
    dk.box(0, 0.12, zc, w - 0.12, 0.05, d - 0.12, 0);
    st.slab(0, 0.14, zc, w, 0.34, d, 0.09, { bev: 0.035 });
    dk.slab(0, 0.48, zc, w - 0.07, 0.035, d - 0.07, 0.07, { bev: 0.012 });
    /* the runway: slate deck, steel lips, brass inlay */
    dk.box(0, 0.555, 0, 1.6, 0.09, 0.62, 0.014, true);
    [-1, 1].forEach(function (s) {
      st.box(0, 0.62, s * 0.33, 1.6, 0.05, 0.03, 0.008, true);
      br.box(0, 0.6015, s * 0.2, 1.56, 0.003, 0.012, 0);
      for (i = -1; i <= 1; i += 2) br.bolt(i * 0.72, 0.645, s * 0.33, 'y', 0.012);
    });
    for (i = 0; i < 4; i++) dk.box(-0.62 + i * 0.045, 0.31, z1 + 0.002, 0.02, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.31, z1, 0.84, 0.2);
    /* beacon on the front right corner */
    dk.box(0.6, 0.53, 0.415, 0.2, 0.04, 0.1, 0.012);
    st.cyl(0.64, 0.585, 0.415, 0.018, 0.08, { seg: 8, cap: 0 });
    K.beacon = K.lamp(0.64, 0.635, 0.415, 0.048);
    K.band = K.own(cached('entBand', function (m) {
      [[0.2, 0.05], [0.452, 0.018]].forEach(function (b) {
        m.box(0, b[0], z1 + 0.003, w - 0.16, b[1], 0.012, 0); m.box(0, b[0], z0 - 0.003, w - 0.16, b[1], 0.012, 0);
        m.box(w / 2 + 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0); m.box(-w / 2 - 0.003, b[0], zc, 0.012, b[1], d - 0.16, 0);
      });
    }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
    K.lit(0);
    return K.beacon;
  }

  /* ---------------------------------------------------------------- towers */
  PARTS.towers = {
    size: [1.6, 2.0, 1.6],
    acts: ['rest', 'rise', 'cascade', 'floor', 'bridge', 'gap'].concat(names('floor', 6)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass'), nv = K.m('navy'), gl = K.m('accentSoft', null, GLASS);
      var F = int(opt.floors, 3, 6, 5), pick = int(opt.floor, 1, F, Math.min(3, F)) - 1;
      var Y0 = TOPY + 0.04, H = F > 5 ? 0.2 : 0.22, ZC = -0.56, SB = F >= 4 ? 1 : 0, MB = F - 2;
      var A = { x: -0.34, w: 0.5, d: 0.36 }, B = { x: 0.42, w: 0.38, d: 0.3 };
      base(K, { label: lab(opt, 'ORG') });
      function fy(f) { return Y0 + f * H + H / 2; }
      function tower(T, n) {
        var x = T.x, w = T.w, d = T.d, top = Y0 + n * H, mid = (Y0 + top) / 2, j;
        dk.box(x, TOPY + 0.02, ZC, w + 0.1, 0.04, d + 0.1, 0.012);
        for (j = 0; j < n; j++) {
          var y = Y0 + j * H;
          st.box(x, y + 0.012, ZC, w + 0.034, 0.024, d + 0.034, 0.006);
          dk.box(x, y + H / 2 + 0.012, ZC, w - 0.07, H - 0.024, d - 0.07, 0);
          gl.box(x, y + H / 2 + 0.012, ZC, w - 0.012, H - 0.026, d - 0.012, 0);
        }
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { st.box(x + c[0] * (w / 2 - 0.01), mid, ZC + c[1] * (d / 2 - 0.01), 0.024, n * H, 0.024, 0.005); });
        [-1, 1].forEach(function (s) {
          st.box(x + s * w / 4, mid, ZC + d / 2 - 0.004, 0.012, n * H, 0.012, 0);
          st.box(x + s * (w / 2 - 0.004), mid, ZC, 0.012, n * H, 0.012, 0);
        });
        nv.slab(x, top, ZC, w + 0.05, 0.05, d + 0.05, 0.02, { bev: 0.012 });
        dk.box(x - w * 0.16, top + 0.09, ZC - 0.03, w * 0.34, 0.08, d * 0.42, 0.01);
        for (j = 0; j < 3; j++) st.box(x - w * 0.16, top + 0.135, ZC - 0.03 - d * 0.14 + j * d * 0.14, w * 0.3, 0.008, 0.012, 0);
        return top;
      }
      var topA = tower(A, F), topB = tower(B, F - 1);
      /* the mast on the tall tower: the top of the reporting line */
      st.cyl(A.x + 0.12, topA + 0.16, ZC + 0.05, 0.012, 0.28, { seg: 6, cap: 0 });
      br.ball(A.x + 0.12, topA + 0.3, ZC + 0.05, 0.022, { seg: 8, rings: 2 });
      /* the standing bridge between the two towers */
      var x0 = A.x + A.w / 2, x1 = B.x - B.w / 2, ys = fy(SB);
      st.box((x0 + x1) / 2, ys - H * 0.3, ZC, x1 - x0 + 0.02, 0.022, 0.13, 0.006);
      st.box((x0 + x1) / 2, ys + H * 0.26, ZC, x1 - x0 + 0.02, 0.018, 0.13, 0.006);
      gl.box((x0 + x1) / 2, ys, ZC, x1 - x0, H * 0.54, 0.11, 0);
      /* lift rails on the front of the tall tower */
      var LX = A.x + 0.14, LZ = ZC + A.d / 2 + 0.03;
      [-1, 1].forEach(function (s) { st.box(LX + s * 0.05, (Y0 + topA) / 2, LZ - 0.012, 0.01, topA - Y0, 0.01, 0); });
      dk.box(LX, topA + 0.03, LZ - 0.01, 0.14, 0.04, 0.05, 0.008);
      /* moving pieces: the lift car, the lit floor, the bridge that reaches out */
      var car = K.own(cached('twrCar', function (m) { m.box(0, 0, 0, 0.085, 0.1, 0.04, 0.01); m.box(0, 0.06, 0, 0.03, 0.02, 0.01, 0); }), 'brass', [LX, fy(0), LZ], null, { cast: false });
      var hl = K.own(cached('twrHL' + H, function (m) { m.box(0, 0, 0, A.w - 0.04, H - 0.05, A.d - 0.04, 0.004); }), OFF, [A.x, fy(0), ZC], null, { cast: false, visible: false });
      var bg = K.grp([x0, fy(MB), ZC]), bm = K.m('navy', bg);
      bm.box((x1 - x0) / 2, -0.035, 0, x1 - x0, 0.026, 0.12, 0.006);
      [-1, 1].forEach(function (s) { bm.box((x1 - x0) / 2, 0.02, s * 0.055, x1 - x0, 0.01, 0.01, 0); for (var q = 0; q < 4; q++) bm.box(0.02 + q * (x1 - x0 - 0.04) / 3, -0.008, s * 0.055, 0.008, 0.05, 0.008, 0); });
      K.flush();
      bm.node.glowColor = 'signal';
      function pose(cf, hf, hc, hv, bx, bv, lc, lv) {
        car.pos[1] = fy(cf);
        hl.pos[1] = fy(hf); light(hl, hc, hv); hl.visible = hv > 0.02;
        bg.scale[0] = 0.06 + 0.94 * cl(bx); shine(bm.node, bv);
        K.status(lc, lv);
      }
      function floor(n) {
        return { dur: 1.4, run: function (k) {
          var u = ss(seg(k, 0.04, 0.5));
          pose(n * u, n, k < 0.5 ? BLUE : GREEN, k <= 0 ? 0 : eo(seg(k, 0.3, 0.5)) * (0.75 + 0.25 * Math.cos(seg(k, 0.5, 1) * TAU * 2)), 0, 0, k < 0.5 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, 0, 0, OFF, 0); } },
        /* the lift climbs the tall tower floor by floor: a signal goes up the reporting line */
        rise: { dur: 2.2, run: function (k) {
          var f = ss(seg(k, 0.05, 0.8)) * (F - 1);
          pose(f, Math.round(f), k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : k < 0.8 ? 0.8 : 0.7 + 0.3 * bump(k, 0.8, 1), 0, 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the light runs down from the top floor to the ground: what a unit oversees */
        cascade: { dur: 2.2, run: function (k) {
          var c = k < 0.16 ? ss(seg(k, 0, 0.16)) * (F - 1) : (F - 1) * (1 - ss(seg(k, 0.16, 0.86))), h = Math.round((F - 1) * (1 - seg(k, 0.12, 0.86)));
          pose(c, h, k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 0.85, 0, 0, k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the bridge telescopes across to the second tower and lights: a partner link */
        bridge: { dur: 1.8, run: function (k) {
          var e = back(seg(k, 0.08, 0.55));
          pose(0, MB, GREEN, k <= 0 ? 0 : eo(seg(k, 0.5, 0.7)) * 0.8, k <= 0 ? 0 : e, k <= 0 ? 0 : 0.2 + 0.8 * eo(seg(k, 0.5, 0.75)), k < 0.55 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* one floor blinks amber and the bridge pulls back: nobody holds that line */
        gap: { dur: 1.8, run: function (k) {
          pose(pick * ss(seg(k, 0.04, 0.4)), pick, AMBER, k <= 0 ? 0 : k < 0.75 ? blink(k, 7) : 1, k <= 0 ? 0 : 0.5 * bump(k, 0.15, 0.85), 0, k < 0.2 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.75 ? blink(k, 7) : 1);
        } },
        floor: floor(pick)
      };
      for (var i = 0; i < 6; i++) acts['floor' + (i + 1)] = floor(Math.min(i, F - 1));
      acts.rest.run(0);
      return { anchors: anchors(topA + 0.42), acts: K.wrap(acts), glow: K.glow,
        /* the lift car rocks on its floor while the towers wait */
        idle: function (t) { K.idle(t); if (K.live) car.pos[1] = fy(0) + 0.012 * Math.sin(t * 1.3 + K.ph); } };
    }
  };

  /* ----------------------------------------------------------------- vault */
  PARTS.vault = {
    size: [1.6, 1.7, 1.6],
    acts: ['rest', 'store', 'fetch', 'relate', 'orphan'].concat(names('relate', 3)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass'), nv = K.m('navy'), gl = K.m('accentSoft', null, GLASS);
      var cell = int(opt.cell, 1, 6, 5) - 1, ZC = -0.57, ZF = -0.37, YB = TOPY, YT = 1.36, CX = [-0.4, 0, 0.4], CY = [1.16, 0.81], PY = 1.52, CS = 0.2, i, j;
      base(K, { label: lab(opt, 'ENTITIES') });
      function cx(c) { return CX[c % 3]; }
      function cyy(c) { return CY[c < 3 ? 0 : 1]; }
      /* the strongbox: back, roof, floor, walls, dividers, a shelf; glass in front */
      dk.box(0, (YB + YT) / 2, -0.755, 1.28, YT - YB, 0.03, 0.006);
      st.slab(0, YT - 0.06, ZC, 1.34, 0.08, 0.44, 0.04, { bev: 0.02, bot: true });
      st.box(0, YB + 0.04, ZC, 1.3, 0.08, 0.42, 0.012);
      [-1, 1].forEach(function (s) {
        st.box(s * 0.63, (YB + YT) / 2, ZC, 0.05, YT - YB - 0.04, 0.42, 0.012);
        st.box(s * 0.2, (YB + YT) / 2, ZC + 0.02, 0.024, YT - YB - 0.1, 0.38, 0);
        [0.66, 0.98, 1.24].forEach(function (y) { br.bolt(s * 0.66, y, ZC + 0.12, s > 0 ? 'x' : '-x', 0.014); });
      });
      st.box(0, 0.985, ZC + 0.02, 1.22, 0.024, 0.38, 0);
      gl.box(0, (YB + YT) / 2 + 0.02, ZF, 1.22, YT - YB - 0.12, 0.012, 0);
      st.box(0, YT - 0.1, ZF + 0.01, 1.26, 0.03, 0.02, 0.004);
      st.box(0, YB + 0.085, ZF + 0.01, 1.26, 0.03, 0.02, 0.004);
      /* the entity cubes, one per cell, each with a brass label strip */
      for (i = 0; i < 6; i++) {
        if (i === cell) continue;
        nv.box(cx(i), cyy(i), ZC, CS, CS, CS, 0.022);
        br.box(cx(i), cyy(i) - CS / 2 - 0.006, ZC + 0.07, 0.12, 0.012, 0.03, 0);
      }
      /* relationship pipes on the roof: a main, three drops, flanges, a hand wheel, a riser down the back */
      st.cyl(0, PY, ZC, 0.028, 0.92, { ax: 'x', seg: 10 });
      for (j = 0; j < 3; j++) {
        st.cyl(CX[j], (YT + PY) / 2, ZC, 0.024, PY - YT, { seg: 10, cap: 0 });
        br.ball(CX[j], PY, ZC, 0.048, { seg: 10, rings: 3 });
        br.tube(CX[j], YT + 0.012, ZC, 0.05, 0.024, 0.024, { seg: 12 });
      }
      [-1, 1].forEach(function (s) { br.cyl(s * 0.47, PY, ZC, 0.04, 0.03, { ax: 'x', seg: 10 }); });
      br.tube(0.2, PY, ZC + 0.06, 0.07, 0.055, 0.016, { ax: 'z', seg: 14 });
      br.box(0.2, PY, ZC + 0.06, 0.13, 0.012, 0.012, 0); br.box(0.2, PY, ZC + 0.06, 0.012, 0.13, 0.012, 0);
      st.cyl(0.2, PY, ZC + 0.03, 0.012, 0.06, { ax: 'z', seg: 6, cap: 0 });
      /* moving pieces: the cube of opt.cell, the light bead in the pipes, the cell light */
      var cubeGeo = cached('vaultCube', function (m) { m.box(0, 0, 0, CS, CS, CS, 0.022); m.box(0, -CS / 2 - 0.006, 0.07, 0.12, 0.012, 0.03, 0); });
      var cube = K.own(cubeGeo, 'navy', [cx(cell), cyy(cell), ZC]);
      cube.glowColor = 'signal';
      var bead = K.own(cached('vaultBead', function (m) { m.ball(0, 0, 0, 0.045, { seg: 10, rings: 3 }); }), BLUE, [0, PY, ZC], null, { cast: false, visible: false });
      var lit = K.own(cached('vaultLit', function (m) { m.box(0, 0, 0, 0.34, 0.3, 0.012, 0.004); }), BLUE, [cx(cell), cyy(cell), -0.735], null, { cast: false, visible: false });
      K.flush();
      var routes = [], tmp = [0, 0, 0];
      for (j = 0; j < 3; j++) routes.push(path([[cx(cell), cyy(cell), ZC], [cx(cell), PY, ZC], [CX[j], PY, ZC], [CX[j], CY[0], ZC]]));
      var dead = path([[cx(cell), cyy(cell), ZC], [cx(cell), PY, ZC], [cx(cell) > 0.1 ? -0.47 : 0.47, PY, ZC]]);
      var C0 = [cx(cell), cyy(cell), ZC];
      function pose(out, up, tint, tv, bu, broute, bc, lx, ly, lc, lv, sc, sv) {
        cube.pos[0] = C0[0]; cube.pos[1] = C0[1] + up; cube.pos[2] = C0[2] + out;
        cube.color = tint || 'navy'; cube.glowColor = tint || 'signal'; shine(cube, tv);
        bead.visible = bu >= 0 && bc !== OFF;
        if (bead.visible) { along(broute, bu, tmp); bead.pos[0] = tmp[0]; bead.pos[1] = tmp[1]; bead.pos[2] = tmp[2]; bead.color = bead.glowColor = bc; shine(bead, 1); }
        lit.pos[0] = lx; lit.pos[1] = ly; light(lit, lc, lv); lit.visible = lv > 0.02;
        K.status(sc, sv);
      }
      function relate(n) {
        return { dur: 2.0, run: function (k) {
          var u = seg(k, 0.12, 0.8), fin = k >= 0.8;
          pose(0, 0, null, k <= 0 ? 0 : 0.5 * bump(k, 0, 0.3) + (fin ? 0.4 : 0), k > 0.1 && k < 0.82 ? u : -1, routes[n], BLUE, CX[n], CY[0], GREEN, fin ? eo(seg(k, 0.8, 0.9)) * 0.9 : 0, fin ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, null, 0, -1, routes[0], OFF, C0[0], C0[1], OFF, 0, OFF, 0); } },
        /* a cube comes in from the runway and settles in its cell, the cell lights green */
        store: { dur: 1.8, run: function (k) {
          var u = k <= 0 ? 0 : 1 - ss(seg(k, 0.06, 0.62));
          pose(0.5 * u, 0.12 * u, null, k <= 0 ? 0 : 0.4 * (1 - seg(k, 0.6, 1)), -1, routes[0], OFF, C0[0], C0[1], GREEN, eo(seg(k, 0.6, 0.75)) * 0.9, k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the cube slides out toward the runway, lifts, is read, and goes back */
        fetch: { dur: 1.8, run: function (k) {
          var u = k < 0.5 ? ss(seg(k, 0.04, 0.4)) : 1 - ss(seg(k, 0.66, 0.96));
          pose(0.42 * u, 0.1 * u, null, 0.7 * bump(k, 0.3, 0.75), -1, routes[0], OFF, C0[0], C0[1], BLUE, 0.7 * bump(k, 0.04, 0.9), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        relate: relate(cell % 3 === 1 ? 0 : 1),
        /* the bead leaves the cube and runs out to a capped pipe end: no partner, amber */
        orphan: { dur: 1.8, run: function (k) {
          pose(0, 0, k <= 0 ? null : AMBER, k <= 0 ? 0 : k < 0.7 ? 0.3 + 0.5 * blink(k, 6) : 0.6, k > 0.08 ? Math.min(seg(k, 0.08, 0.66), 1) : -1, dead, AMBER, C0[0], C0[1], AMBER, k > 0.66 ? 0.7 : 0, k < 0.3 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.7 ? blink(k, 7) : 1);
        } }
      };
      for (i = 0; i < 3; i++) acts['relate' + (i + 1)] = relate(i);
      acts.rest.run(0);
      return { anchors: anchors(1.72), acts: K.wrap(acts), glow: K.glow,
        /* the cube breathes in its cell while the vault waits */
        idle: function (t) { K.idle(t); if (K.live) shine(cube, 0.12 + 0.1 * Math.sin(t * 1.4 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- plates */
  PARTS.plates = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'stack', 'lift', 'misalign'].concat(names('lift', 3)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass');
      var T = words(opt.tags, 3, ['TECH', 'PROCESS', 'PEOPLE'], 8), pick = int(opt.plate, 1, 3, 3) - 1;
      var ZC = -0.56, PW = 1.12, PD = 0.34, PH = 0.085, Y0 = TOPY + 0.12, GAP = PH + 0.012, SPREAD = 0.32, i;
      base(K, { label: lab(opt, 'TOM') });
      /* pedestal, column, crown */
      dk.cyl(0, TOPY + 0.05, ZC, 0.2, 0.1, { seg: 18 });
      st.cyl(0, Y0 - 0.005, ZC, 0.15, 0.03, { seg: 18 });
      st.cyl(0, 1.12, ZC, 0.035, 1.2, { seg: 12 });
      br.cyl(0, 1.72, ZC, 0.06, 0.05, { seg: 14 });
      br.tube(0, Y0 + 3 * GAP + 0.02, ZC, 0.07, 0.036, 0.03, { seg: 14 });
      /* two guide posts and their brackets keep the plates square */
      [-1, 1].forEach(function (s) {
        st.cyl(s * 0.6, 1.08, ZC - 0.12, 0.016, 1.1, { seg: 8 });
        dk.box(s * 0.6, TOPY + 0.03, ZC - 0.12, 0.08, 0.05, 0.08, 0.01);
        dk.box(s * 0.3, 1.66, ZC - 0.12, 0.62, 0.04, 0.05, 0.01);
        br.bolt(s * 0.6, 1.69, ZC - 0.12, 'y', 0.016);
      });
      /* the three plates: one group each, the word engraved on the front edge */
      var FIN = ['brass', 'steel', 'navy'], INK = ['steelDark', 'navy', 'paper'], P = [];
      for (i = 0; i < 3; i++) {
        var g = K.grp([0, Y0 + i * GAP, ZC]), m = K.m(FIN[i], g), ink = K.m(INK[i], g);
        m.slab(0, 0, 0, PW, PH, PD, 0.07, { bev: 0.018, bot: true });
        [-1, 1].forEach(function (s) { m.tube(s * 0.6, PH / 2, -0.12, 0.034, 0.018, PH + 0.004, { seg: 10 }); });
        ink.text(T[i], -0.18, PH / 2, PD / 2 + 0.002, 0.046, { align: 'c' });
        ink.box(0.34, PH / 2, PD / 2 + 0.002, 0.18, 0.012, 0.004, 0);
        P.push(g);
      }
      K.flush();
      var nodes = [];
      for (i = 0; i < 3; i++) nodes.push(K.m(FIN[i], P[i]).node);
      function pose(h, r, gl, lc, lv) {
        for (var j = 0; j < 3; j++) {
          P[j].pos[1] = Y0 + j * GAP + h[j];
          P[j].rot[1] = r[j];
          nodes[j].glowColor = gl[j] < 0 ? AMBER : 'signal'; shine(nodes[j], Math.abs(gl[j]));
        }
        K.status(lc, lv);
      }
      var H3 = [0, 0, 0], R3 = [0, 0, 0], G3 = [0, 0, 0];
      function lift(n) {
        return { dur: 1.6, run: function (k) {
          var u = k < 0.5 ? back(seg(k, 0.04, 0.4)) : 1 - ss(seg(k, 0.62, 0.95));
          for (var j = 0; j < 3; j++) { H3[j] = j < n ? 0 : j === n ? 0.22 * u : 0.42 * u; R3[j] = 0; G3[j] = j === n ? (k <= 0 ? 0 : 0.85 * bump(k, 0.1, 0.95)) : 0; }
          pose(H3, R3, G3, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { H3[0] = H3[1] = H3[2] = 0; R3[0] = R3[1] = R3[2] = 0; G3[0] = G3[1] = G3[2] = 0; pose(H3, R3, G3, OFF, 0); } },
        /* the plates part, each lights in turn, then they come down one on the other and lock: green */
        stack: { dur: 2.4, run: function (k) {
          var open = ss(seg(k, 0.04, 0.3));
          for (var j = 0; j < 3; j++) {
            var dn = ss(seg(k, 0.42 + j * 0.12, 0.58 + j * 0.12));
            H3[j] = j * SPREAD * open * (1 - dn) + (j === 0 ? 0 : 0);
            R3[j] = (j - 1) * 0.12 * open * (1 - dn);
            G3[j] = k <= 0 ? 0 : 0.8 * bump(k, 0.2 + j * 0.08, 0.5 + j * 0.12) + (k > 0.84 ? 0.5 * bump(k, 0.84, 1) : 0);
          }
          pose(H3, R3, G3, k < 0.84 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        lift: lift(pick),
        /* the top plate lifts, turns off square and drops crooked, amber: the three do not line up */
        misalign: { dur: 2.0, run: function (k) {
          var up = bump(k, 0.04, 0.7), tw = ss(seg(k, 0.2, 0.55));
          H3[0] = 0; H3[1] = 0; H3[2] = 0.3 * up;
          R3[0] = 0; R3[1] = 0; R3[2] = tw * 0.32 + 0.05 * swing(seg(k, 0.6, 1), 3, 3);
          G3[0] = G3[1] = 0; G3[2] = k <= 0 ? 0 : -(k < 0.6 ? 0.3 : 0.5 + 0.4 * blink(k, 6));
          pose(H3, R3, G3, k < 0.55 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.8 ? blink(k, 8) : 1);
        } }
      };
      for (i = 0; i < 3; i++) acts['lift' + (i + 1)] = lift(i);
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* the crown ring creeps round the column while the stack waits */
        idle: function (t) { K.idle(t); if (K.live) P[2].pos[1] = Y0 + 2 * GAP + 0.006 * Math.sin(t * 1.2 + K.ph); } };
    }
  };

  /* ---------------------------------------------------------------- spools */
  PARTS.spools = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'draw', 'climb', 'trace', 'break'].concat(names('trace', 6)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass'), nv = K.m('navy');
      var N = int(opt.count, 3, 6, 5), T = words(opt.tags, N, ['STR', 'CAP', 'PRC', 'SYS', 'REQ', 'TEST'], 4), at = int(opt.at, 1, N - 1, Math.min(3, N - 1)) - 1;
      var ZC = -0.56, YS = TOPY + 0.05, SH = 0.34, R = N > 5 ? 0.088 : 0.1, TY = 1.16, HY = 1.36, xs = [], i;
      base(K, { label: lab(opt, 'TRACE') });
      for (i = 0; i < N; i++) xs.push(-0.56 + i * 1.12 / (N - 1));
      /* bench rail, end standards, header beam with the engraved layer tags */
      dk.box(0, TOPY + 0.025, ZC, 1.42, 0.05, 0.3, 0.012);
      [-1, 1].forEach(function (s) {
        st.box(s * 0.73, (TOPY + HY) / 2, ZC - 0.1, 0.05, HY - TOPY, 0.06, 0.01);
        br.bolt(s * 0.73, HY - 0.02, ZC - 0.065, 'z', 0.014);
      });
      st.box(0, HY, ZC - 0.1, 1.52, 0.1, 0.06, 0.012, true);
      for (i = 0; i < N; i++) {
        var x = xs[i];
        dk.box(x, HY, ZC - 0.066, 0.2, 0.07, 0.01, 0.003);
        st.text(T[i], x, HY, ZC - 0.058, 0.036);
        /* bobbin: flanges, the wound thread, the spindle with an eyelet on top */
        nv.cyl(x, YS + 0.015, ZC, R + 0.02, 0.03, { seg: 14, cap: 1 });
        nv.cyl(x, YS + SH - 0.015, ZC, R + 0.02, 0.03, { seg: 14, cap: 1 });
        br.cyl(x, YS + SH / 2, ZC, R - 0.012, SH - 0.03, { seg: 14, cap: 0 });
        br.tube(x, YS + SH / 2, ZC, R - 0.004, R - 0.012, 0.016, { seg: 12, inner: false, bev: 0 });
        st.cyl(x, (YS + TY) / 2 + 0.02, ZC, 0.012, TY - YS + 0.04, { seg: 6, cap: 0 });
        st.tube(x, TY, ZC, 0.03, 0.016, 0.016, { ax: 'x', seg: 8, bev: 0 });
        /* the leader from the bobbin up to its eyelet */
        st.rod([x + R - 0.01, YS + SH - 0.06, ZC + 0.02], [x + 0.012, TY - 0.02, ZC], 0.006);
      }
      /* the thread: dull steel at rest; the lit thread is drawn over it */
      st.cyl((xs[0] + xs[N - 1]) / 2, TY, ZC, 0.005, xs[N - 1] - xs[0], { ax: 'x', seg: 6, cap: 0 });
      var lit = K.own(cached('spoolLit', function (m) { m.cyl(0.5, 0, 0, 0.018, 1, { ax: 'x', seg: 8, cap: 0 }); }), 'gold', [xs[0], TY, ZC], null, { cast: false, visible: false });
      lit.glowColor = 'gold';
      var shut = K.own(cached('spoolShut', function (m) { m.ball(0, 0, 0, 0.032, { seg: 10, rings: 3 }); }), 'brass', [xs[0], TY, ZC], null, { cast: false, visible: false });
      var ring = K.own(cached('spoolRing' + R, function (m) { m.tube(0, 0, 0, R + 0.05, R + 0.03, 0.02, { seg: 16, inner: false, bev: 0 }); m.tube(0, SH - 0.02, 0, R + 0.05, R + 0.03, 0.02, { seg: 16, inner: false, bev: 0 }); }), BLUE, [xs[0], YS + 0.01, ZC], null, { cast: false, visible: false });
      K.flush();
      function pose(a, b, ri, rc, rv, sc, sv, lc, lv) {
        var on = b - a > 0.005;
        lit.visible = on; lit.pos[0] = a; lit.scale[0] = on ? b - a : 0.01; shine(lit, on ? 1 : 0);
        ring.visible = rv > 0.02 && ri >= 0; if (ri >= 0) ring.pos[0] = xs[ri]; light(ring, rc, rv);
        shut.visible = sv > 0; shut.pos[0] = sc; shut.color = shut.glowColor = sv > 1 ? RED : 'gold'; shine(shut, sv > 0 ? 0.7 : 0);
        K.status(lc, lv);
      }
      function upto(f) { var i0 = Math.floor(f), fr = f - i0; return i0 >= N - 1 ? xs[N - 1] : xs[i0] + (xs[i0 + 1] - xs[i0]) * fr; }
      function trace(n) {
        return { dur: 2.0, run: function (k) {
          var f = ss(seg(k, 0.06, 0.78)) * n, x = upto(f), done = k >= 0.78;
          pose(xs[0], x, Math.round(f), done ? GREEN : BLUE, k <= 0 ? 0 : done ? 0.9 : 0.6, x, k <= 0 ? 0 : 1, done ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, -1, OFF, 0, 0, 0, OFF, 0); } },
        /* the thread is drawn from the first spool to the last, each spool rings as it passes */
        draw: { dur: 2.6, run: function (k) {
          var f = ss(seg(k, 0.05, 0.82)) * (N - 1), x = upto(f), done = k >= 0.82;
          pose(xs[0], x, Math.round(f), done ? GREEN : BLUE, k <= 0 ? 0 : done ? 0.9 : 0.6, x, k <= 0 || done ? 0 : 1, done ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } },
        /* the same thread drawn back from the last spool to the first: its ancestry */
        climb: { dur: 2.6, run: function (k) {
          var f = (N - 1) * (1 - ss(seg(k, 0.05, 0.82))), x = upto(f), done = k >= 0.82;
          pose(x, k <= 0 ? x : xs[N - 1], Math.round(f), done ? GREEN : BLUE, k <= 0 ? 0 : done ? 0.9 : 0.6, x, k <= 0 || done ? 0 : 1, done ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } },
        trace: trace(N - 1),
        /* the thread reaches spool opt.at, the next span flashes red and stays dark: a broken thread */
        'break': { dur: 2.2, run: function (k) {
          var f = ss(seg(k, 0.05, 0.6)) * at, x = upto(f), bad = k >= 0.62, xb = upto(at + 0.45 * ss(seg(k, 0.6, 0.7)));
          pose(xs[0], x, bad ? at + 1 : Math.round(f), bad ? RED : BLUE, k <= 0 ? 0 : bad ? (k < 0.9 ? blink(k, 8) : 1) : 0.6, bad ? xb : x, k <= 0 ? 0 : bad ? 2 : 1, bad ? RED : BLUE, k <= 0 ? 0 : bad && k < 0.9 ? blink(k, 8) : 1);
        } }
      };
      for (i = 0; i < 6; i++) acts['trace' + (i + 1)] = trace(Math.min(i, N - 1));
      acts.rest.run(0);
      return { anchors: anchors(1.5), acts: K.wrap(acts), glow: K.glow,
        /* the shuttle bead waits on the first eyelet and glints */
        idle: function (t) { K.idle(t); if (K.live) { shut.visible = true; shut.pos[0] = xs[0]; shine(shut, 0.15 + 0.15 * Math.sin(t * 1.6 + K.ph)); } } };
    }
  };

  /* --------------------------------------------------------------- rolodex */
  PARTS.rolodex = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'seek', 'file', 'miss'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass');
      var CY = 1.1, CZ = -0.5, R0 = 0.07, R1 = 0.3, CW = 0.74, NC = 30, PITCH = TAU / NC, i;
      base(K, { label: lab(opt, 'GLOSSARY') });
      /* end standards with bearing bosses, a back tie, the reading pointer at the top */
      var std = [[-0.1, 0], [0.26, 0], [0.09, CY - TOPY - 0.2]].concat(arc(0, CY - TOPY, 0.075, -0.4, PI + 0.4, 7), [[-0.09, CY - TOPY - 0.2]]), YP = CY + R1 + 0.07, ZP = CZ - 0.17;
      [-1, 1].forEach(function (s) {
        st.at([s * 0.47, TOPY, CZ], [0, HALF, 0], function (m) { m.prism(std, 0.06); });
        st.box(s * 0.47, (TOPY + YP) / 2 + 0.1, ZP, 0.04, YP - TOPY - 0.2, 0.04, 0.008);
        br.tube(s * 0.505, CY, CZ, 0.075, 0.03, 0.03, { ax: 'x', seg: 14 });
        br.bolt(s * 0.5, TOPY + 0.06, CZ - 0.2, s > 0 ? 'x' : '-x', 0.016);
      });
      dk.box(0, TOPY + 0.07, CZ - 0.28, 0.9, 0.1, 0.06, 0.012);
      st.cyl(0, CY, CZ, 0.026, 1.04, { ax: 'x', seg: 10 });
      br.cyl(0.56, CY, CZ, 0.05, 0.06, { ax: 'x', seg: 14 });
      br.cyl(0.6, CY, CZ, 0.034, 0.05, { ax: 'x', seg: 6, flat: true });
      st.box(0, YP, ZP, 1.0, 0.045, 0.05, 0.01, true);
      dk.box(0, YP, ZP + 0.03, 0.12, 0.06, 0.012, 0.004);
      br.at([0, YP - 0.02, ZP + 0.06], [-0.5, 0, 0], function (m) { m.prism([[-0.035, 0.02], [0.035, 0.02], [0, -0.05]], 0.02); });
      plate(K, 'A-Z', 0, TOPY + 0.12, CZ + 0.27, 0.3, 0.1, 4);
      /* the drum: discs, radial cards, letter tabs on every fifth card */
      var g = K.grp([0, CY, CZ]), cd = K.m('paper', g), dn = K.m('navy', g), tb = K.m('brass', g);
      [-1, 1].forEach(function (s) { dn.cyl(s * (CW / 2 + 0.02), 0, 0, 0.17, 0.03, { ax: 'x', seg: 24 }); });
      dn.cyl(0, 0, 0, R0, CW + 0.02, { ax: 'x', seg: 16, cap: 0 });
      for (i = 0; i < NC; i++) {
        (function (a, j) {
          cd.at([0, 0, 0], [a, 0, 0], function (m) { m.box(0, (R0 + R1) / 2, 0, CW, R1 - R0, 0.008, 0); });
          if (j % 5 === 0) tb.at([0, 0, 0], [a, 0, 0], function (m) { m.box(-CW / 2 + 0.08 + (j / 5) * 0.11, R1 + 0.018, 0, 0.08, 0.04, 0.01, 0); });
        })(i * PITCH, i);
      }
      /* the card that pops out at the top, and the light under the pointer */
      var card = K.own(cached('rdxCard', function (m) { m.box(0, (R0 + R1) / 2, 0, CW, R1 - R0, 0.01, 0.002); m.box(0.22, R1 + 0.015, 0, 0.1, 0.04, 0.012, 0); }), 'paper', [0, CY, CZ], null, { visible: false });
      card.glowColor = 'signal';
      K.flush();
      function pose(a, cv, cy, cc, cg, lc, lv) {
        g.rot[0] = a + K.cr;
        card.visible = cv; card.pos[1] = CY + cy; card.glowColor = cc || 'signal'; shine(card, cg);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, false, 0, null, 0, OFF, 0); } },
        /* the drum spins, clicks to a stop, and the card under the pointer pops up lit: the term is found */
        seek: { dur: 2.0, run: function (k) {
          var u = seg(k, 0.04, 0.62), turns = 1.5, a = k <= 0 ? 0 : Math.round(eo(u) * turns * NC) * PITCH, up = back(seg(k, 0.64, 0.82));
          pose(-a, k >= 0.62, 0.17 * up, GREEN, 0.7 * eo(seg(k, 0.64, 0.8)), k < 0.62 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a new card comes down into the top slot, the drum takes it and indexes one card on */
        file: { dur: 1.6, run: function (k) {
          var dn = ss(seg(k, 0.04, 0.5)), a = ss(seg(k, 0.55, 0.85)) * PITCH * 3;
          pose(-a, k > 0 && k < 0.55, 0.45 * (1 - dn), 'paper', 0.4 * bump(k, 0, 0.55), k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the drum spins a full turn and back with nothing under the pointer: amber, no entry */
        miss: { dur: 2.0, run: function (k) {
          var a = k <= 0 ? 0 : Math.round(Math.sin(seg(k, 0.04, 0.7) * PI) * 1.1 * NC) * PITCH;
          pose(-a, false, 0, null, 0, k < 0.6 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.6 ? 1 : k < 0.9 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        /* while it waits the drum turns slowly, a card at a time */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.2); if (K.live) g.rot[0] = c; } };
    }
  };

  /* ------------------------------------------------------------------ rack */
  PARTS.rack = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'write', 'read', 'fault'].concat(names('read', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), dk = K.m('steelDark'), br = K.m('brass'), nv = K.m('navy'), gl = K.m('accentSoft', null, GLASS);
      var pick = int(opt.blade, 1, 5, 3) - 1, ZC = -0.57, ZF = -0.35, YB = TOPY, YT = 1.72, BY = [1.48, 1.31, 1.14, 0.97, 0.8], i;
      var sys = opt.sys == null ? 'SYSTEM' : String(opt.sys);
      base(K, { label: lab(opt, 'SYSTEM') });
      /* cabinet: shell, plinth, crown, a header plate with the system name, fan grille on the roof */
      st.slab(0, YB, ZC, 0.92, YT - YB, 0.42, 0.05, { bev: 0.025 });
      dk.box(0, YB + 0.03, ZC + 0.2, 0.86, 0.06, 0.04, 0.008);
      nv.slab(0, YT, ZC, 0.96, 0.06, 0.46, 0.05, { bev: 0.018 });
      plate(K, sys, 0, 1.62, ZF + 0.012, 0.74, 0.11, 10);
      st.tube(0.18, YT + 0.065, ZC, 0.13, 0.11, 0.012, { seg: 20 });
      for (i = 0; i < 4; i++) st.at([0.18, YT + 0.065, ZC], [0, i * PI / 4, 0], function (m) { m.box(0, 0, 0, 0.22, 0.006, 0.02, 0); });
      dk.cyl(0.18, YT + 0.062, ZC, 0.03, 0.012, { seg: 10 });
      /* blades behind the door: face, handle, vents */
      for (i = 0; i < 5; i++) {
        if (i === pick) continue;
        dk.box(-0.03, BY[i], ZF - 0.005, 0.74, 0.13, 0.03, 0.008);
        st.box(-0.34, BY[i], ZF + 0.012, 0.04, 0.09, 0.01, 0);
        for (var v = 0; v < 6; v++) st.box(-0.2 + v * 0.07, BY[i], ZF + 0.011, 0.04, 0.07, 0.006, 0);
      }
      /* door frame and glass, brass handle, cable glands on the side */
      gl.box(0, (YB + 1.56) / 2 + 0.03, ZF + 0.045, 0.82, 1.56 - YB - 0.06, 0.01, 0);
      [-1, 1].forEach(function (s) { st.box(s * 0.42, (YB + 1.56) / 2 + 0.03, ZF + 0.045, 0.03, 1.56 - YB - 0.04, 0.03, 0.006); });
      st.box(0, 1.555, ZF + 0.045, 0.86, 0.03, 0.03, 0.006); st.box(0, YB + 0.05, ZF + 0.045, 0.86, 0.03, 0.03, 0.006);
      br.box(0.38, 1.12, ZF + 0.075, 0.025, 0.2, 0.025, 0.006);
      [0.75, 1.0, 1.25].forEach(function (y) { br.cyl(0.475, y, ZC - 0.08, 0.03, 0.04, { ax: 'x', seg: 6, flat: true }); dk.cyl(0.51, y, ZC - 0.08, 0.016, 0.06, { ax: 'x', seg: 8, cap: 0 }); });
      /* moving pieces: the blade of opt.blade, the LED column, the scan bar */
      var blade = K.grp([0, BY[pick], 0]), bd = K.m('steelDark', blade), bs = K.m('steel', blade);
      bd.box(-0.03, 0, ZF - 0.005, 0.74, 0.13, 0.03, 0.008);
      bd.box(-0.03, 0, ZF - 0.12, 0.7, 0.1, 0.2, 0.008);
      bs.box(-0.34, 0, ZF + 0.012, 0.04, 0.09, 0.01, 0);
      for (i = 0; i < 6; i++) bs.box(-0.2 + i * 0.07, 0, ZF + 0.011, 0.04, 0.07, 0.006, 0);
      var leds = K.own(cached('rackLeds', function (m) { for (var j = 0; j < 5; j++) { m.box(0.31, BY[j] + 0.03, ZF + 0.013, 0.05, 0.022, 0.008, 0); m.box(0.31, BY[j] - 0.02, ZF + 0.013, 0.05, 0.022, 0.008, 0); } }), OFF, null, null, { cast: false });
      var scan = K.own(cached('rackScan', function (m) { m.box(0, 0, 0, 0.78, 0.014, 0.01, 0.003); }), BLUE, [0, BY[0] + 0.08, ZF + 0.03], null, { cast: false, visible: false });
      K.flush();
      function pose(out, lc, lv, sy, sv, bc, bv) {
        blade.pos[2] = out;
        light(leds, lc, lv);
        scan.visible = sv > 0.02; scan.pos[1] = sy; shine(scan, sv);
        K.status(bc, bv);
      }
      function read(n) {
        return { dur: 1.8, run: function (k) {
          var u = k < 0.5 ? ss(seg(k, 0.04, 0.38)) : 1 - ss(seg(k, 0.66, 0.96));
          if (n !== pick) u = 0;
          pose(0.28 * u, BLUE, k <= 0 ? 0 : 0.4 + 0.5 * blink(k, 10), BY[n], k <= 0 ? 0 : 0.9 * bump(k, 0.1, 0.9), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, OFF, 0, BY[0], 0, OFF, 0); } },
        /* a scan bar runs down the blades and the LEDs turn from blue to green: the record is written */
        write: { dur: 1.8, run: function (k) {
          var y = BY[0] + 0.08 - (BY[0] - BY[4] + 0.16) * ss(seg(k, 0.06, 0.72));
          pose(0, k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : k < 0.72 ? 0.4 + 0.5 * blink(k, 12) : 0.9, y, k <= 0 ? 0 : 1 - seg(k, 0.7, 0.8), k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        read: read(pick),
        /* the scan stops half way, the LEDs go red and the beacon stays red: the system rejects it */
        fault: { dur: 1.8, run: function (k) {
          var y = BY[0] + 0.08 - (BY[0] - BY[4] + 0.16) * 0.5 * ss(seg(k, 0.06, 0.45));
          pose(0, k < 0.45 ? BLUE : RED, k <= 0 ? 0 : k < 0.45 ? 0.6 : k < 0.85 ? blink(k, 8) : 1, y, k <= 0 ? 0 : k < 0.45 ? 1 : 0.6 * blink(k, 8), k < 0.45 ? BLUE : RED, k <= 0 ? 0 : k < 0.85 && k > 0.45 ? blink(k, 8) : 1);
        } }
      };
      for (i = 0; i < 5; i++) acts['read' + (i + 1)] = read(i);
      acts.rest.run(0);
      return { anchors: anchors(1.92), acts: K.wrap(acts), glow: K.glow,
        /* the LED column ticks over while the system waits */
        idle: function (t) { K.idle(t); if (K.live) light(leds, GREEN, 0.25 + 0.2 * Math.max(0, Math.sin(t * 2.1 + K.ph))); } };
    }
  };

  /* ================================ tokens ================================
     Origin = middle of the underside. set(p) gets the token's own opt and, from the middle of a
     step's act on, what that step's `set` says ({ state: 'linked' }). */
  var STATE = { open: AMBER, linked: GREEN, traced: GREEN, found: GREEN, ok: GREEN, cleared: BLUE, active: 'gold', error: RED };
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  function tint(n, s, dflt, glow) {
    var c = STATE[s];
    if (!c) { n.visible = dflt !== false; if (dflt && dflt !== true) { n.color = dflt; n.glowColor = dflt; } n.glow = n.glowTo = 0; return; }
    n.visible = true; n.color = c; n.glowColor = c; n.glow = n.glowTo = glow == null ? 0.6 : glow;
  }
  var INFO = ['none', 'open', 'linked', 'cleared', 'error'];
  TOKENS.cube = {
    states: INFO,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), S = 0.28;
      K.own(cached('cubeBody', function (m) { m.box(0, S / 2, 0, S, S, S, 0.03); }), opt.color || 'navy');
      K.own(cached('cubeTrim', function (m) {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
          m.box(c[0] * (S / 2 - 0.028), S - 0.026, c[1] * (S / 2 - 0.028), 0.066, 0.058, 0.066, 0.01);
          m.box(c[0] * (S / 2 - 0.028), 0.026, c[1] * (S / 2 - 0.028), 0.066, 0.058, 0.066, 0.01);
        });
        m.box(0, S + 0.002, 0, S - 0.12, 0.006, S - 0.12, 0.002);
      }), 'brass');
      var dot = K.own(cached('cubeDot', function (m) { m.cyl(0, S + 0.01, 0, 0.04, 0.014, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.62, set: setter(opt, function (s) { tint(dot, s, false); }) };
    }
  };
  TOKENS.tag = {
    states: ['none', 'open', 'traced', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.48, D = 0.26, T = 0.026, txt = String(opt.text == null ? 'REQ' : opt.text).toUpperCase().slice(0, 6);
      K.own(cached('tagCard', function (m) {
        m.at([0, T / 2, 0], [-HALF, 0, 0], function (q) { q.prism([[-W / 2 + 0.09, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2 + 0.09, D / 2], [-W / 2, 0.05], [-W / 2, -0.05]], T); });
      }), 'paper');
      K.own(cached('tagInk' + txt, function (m) {
        var y = T + 0.002;
        m.tube(-W / 2 + 0.075, T + 0.004, 0, 0.034, 0.018, 0.01, { seg: 12 });
        m.text(txt, 0.06, y, -0.045, 0.06, { rot: [-HALF, 0, 0] });
        m.box(0.04, y, 0.035, 0.26, 0.004, 0.012, 0);
        m.box(0.0, y, 0.075, 0.18, 0.004, 0.012, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var band = K.own(cached('tagBand', function (m) { m.box(W / 2 - 0.03, T + 0.004, 0, 0.04, 0.008, D - 0.02, 0); }), 'steel', null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tint(band, s, 'steel'); }) };
    }
  };
  TOKENS.card = {
    states: ['none', 'open', 'found', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.46, D = 0.3, T = 0.02;
      K.own(cached('termCard', function (m) { m.box(0, T / 2, 0.02, W, T, D, 0.004); }), 'paper');
      K.own(cached('termInk', function (m) {
        var y = T + 0.002, j;
        m.box(-0.04, y, -0.09, W - 0.14, 0.004, 0.03, 0);
        for (j = 0; j < 4; j++) m.box(0, y, -0.03 + j * 0.045, W - 0.06, 0.004, 0.008, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var tab = K.own(cached('termTab', function (m) { m.box(0.12, 0.03, -D / 2 - 0.0, 0.12, 0.06, 0.012, 0.003); }), 'navy', null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tint(tab, s, 'navy'); }) };
    }
  };
  TOKENS.badge = {
    states: ['none', 'active', 'open', 'ok', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.3, D = 0.4, T = 0.026, txt = String(opt.text == null ? 'R' : opt.text).toUpperCase().slice(0, 4);
      K.own(cached('badgeCard', function (m) { m.slab(0, 0, 0.02, W, T, D, 0.04, { bev: 0.008, bot: true }); }), 'paper');
      K.own(cached('badgeInk' + txt, function (m) {
        var y = T + 0.002;
        m.box(0, y, -D / 2 + 0.1, W - 0.03, 0.004, 0.1, 0.002);
        m.tube(-0.06, y, 0.06, 0.055, 0.044, 0.004, { seg: 16 });
        m.text(txt, 0.065, y + 0.001, 0.06, 0.07, { rot: [-HALF, 0, 0] });
        m.box(0, y, 0.17, W - 0.1, 0.004, 0.012, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      K.own(cached('badgeClip', function (m) { m.box(0, T + 0.01, -D / 2 + 0.035, 0.1, 0.02, 0.05, 0.006); m.tube(0, T + 0.012, -D / 2 - 0.0, 0.03, 0.016, 0.012, { seg: 10 }); }), 'brass');
      var stripe = K.own(cached('badgeStripe', function (m) { m.box(0, T + 0.003, D / 2 - 0.015, W - 0.06, 0.006, 0.03, 0); }), 'steel', null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tint(stripe, s, 'steel', s === 'active' ? 0.9 : 0.6); }) };
    }
  };

  /* ================================ tracks ================================ */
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
  /* turned posts under a run: one every metre or so, with a foot */
  function posts(m, h, len, sl) {
    var n = Math.max(1, Math.round(len / 1.0)), ch = Math.sqrt(1 - sl * sl), i;
    if (len < 0.45) return;
    for (i = 0; i < n; i++) {
      var d = len * (i + 0.5) / n, x = d * ch, up = d * sl, H = h + up;
      if (H < 0.3) continue;
      m.cyl(x, up - H / 2 - 0.05, 0, 0.04, H - 0.1, { seg: 10, cap: 0 });
      m.cyl(x, up - H + 0.015, 0, 0.11, 0.03, { seg: 12, cap: 1 });
      m.box(x, up - 0.115, 0, 0.08, 0.03, 0.4, 0.006);
    }
  }
  /* the hub at a waypoint: a round slate table with a brass rim and a pulley boss */
  function hub(dk, st, br, c) {
    var h = c[1];
    dk.cyl(c[0], h - 0.05, c[2], TURN - 0.01, 0.1, { seg: 24 });
    br.tube(c[0], h + 0.012, c[2], TURN, TURN - 0.03, 0.03, { seg: 24 });
    st.cyl(c[0], h + 0.004, c[2], 0.07, 0.012, { seg: 14 });
    if (h > 0.3) { st.cyl(c[0], h / 2 - 0.05, c[2], 0.06, h - 0.1, { seg: 10, cap: 0 }); dk.cyl(c[0], 0.015, c[2], 0.16, 0.03, { seg: 14, cap: 1 }); }
  }
  TRACKS.thread = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), speed = opt.speed == null ? 0.4 : +opt.speed || 0, runs = [], P = 0.3, byDir = {};
      /* the beads of every leg that runs the same way share one moving group: one draw call per direction */
      hops(pts).forEach(function (h) {
        if (h.turn) hub(dk, st, br, h.turn);
        if (h.len < 0.12) return;
        var n = Math.max(1, Math.floor((h.len - 0.1) / P)), key = h.dir.map(function (v) { return Math.round(v * 50); }).join(','), r = byDir[key];
        if (!r) { var g = K.grp(); r = byDir[key] = { g: g, dir: h.dir, bd: K.m('gold', g, { cast: false }) }; runs.push(r); }
        var bd = r.bd;
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.055, 0, h.len, 0.11, 0.48, 0.016);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, 0.012, s * 0.245, h.len, 0.044, 0.03, 0.008, true); });
        });
        st.at(h.a, h.rot, function (m) {
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.06, s * 0.243, h.len - 0.02, 0.012, 0.004, 0); });
        });
        br.at(h.a, h.rot, function (m) { m.cyl(h.len / 2, -0.016, 0, 0.013, h.len, { ax: 'x', seg: 8, cap: 0 }); });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { posts(m, h.a[1], h.len, h.dir[1]); });
        bd.at(h.a, h.rot, function (m) { for (var j = 0; j < n; j++) m.box(0.04 + j * P, -0.004, 0, 0.06, 0.012, 0.034, 0.004); });
      });
      K.flush();
      runs.forEach(function (r) { if (r.bd.node) shine(r.bd.node, 0.5); });
      return { tick: function (t) {
        for (var i = 0; i < runs.length; i++) {
          var r = runs[i], s = ((t * speed) % P + P) % P, p = r.g.pos;
          p[0] = r.dir[0] * s; p[1] = r.dir[1] * s; p[2] = r.dir[2] * s;
        }
      } };
    }
  };
  TRACKS.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ================================= bed =================================
     The planning table: a machined aluminium frame round a slate inlay with a faint grid,
     a ruler along the front edge, brass corner bolts and a pad under every station. */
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, RIM = 0.2, x, z;
    st.slab(cx, -0.16, cz, w, 0.16, d, 0.22, { seg: 4, bev: 0.04 });
    dk.slab(cx, -0.02, cz, w - 2 * RIM, 0.026, d - 2 * RIM, 0.1, { seg: 3, bev: 0.008 });
    /* the grid engraved in the slate, every metre */
    var gx0 = Math.ceil(cx - w / 2 + RIM + 0.2), gx1 = cx + w / 2 - RIM - 0.2, gz0 = Math.ceil(cz - d / 2 + RIM + 0.2), gz1 = cz + d / 2 - RIM - 0.2;
    for (x = gx0; x <= gx1; x += 1) st.box(x, 0.0075, cz, 0.008, 0.002, d - 2 * RIM - 0.08, 0);
    for (z = gz0; z <= gz1; z += 1) st.box(cx, 0.0075, z, w - 2 * RIM - 0.08, 0.002, 0.008, 0);
    /* ruler ticks along the front rim, bolts in the corners */
    for (x = cx - w / 2 + 0.4; x <= cx + w / 2 - 0.4; x += 0.25) dk.box(x, 0.002, cz + d / 2 - 0.07, 0.012, 0.004, Math.abs(Math.round((x - cx) * 4)) % 4 === 0 ? 0.08 : 0.04, 0);
    [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.1), 0.004, cz + q * (d / 2 - 0.1), 'y', 0.03); }); });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.15, 1.62, 0.012, 1.4, 0.09, { bev: 0.005 }); });
    });
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('enterprise', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
