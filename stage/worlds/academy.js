/* stage/worlds/academy.js : world "academy", a learning business at work (the loyalty side).

   CATALOGUE
   =========
   CKStage.world('academy'): 9 parts, 5 tokens, 3 tracks, a bed. Use: world: 'academy'.
   Mixes with the "movers" kit (arm, amr, gantry dock on the same belt seats).

   FRAME (every part)
     deck 0.6. Station frame: x = flow, z = toward the camera, y = up.
     Footprint 1.6 x 1.6; the roller dock runs through at deck height, the
     machine stands behind it (z < -0.33) and may reach over the belt above 0.95.
     Anchors: in [-0.8, 0.6, 0], work [0, 0.6, 0], out [0.8, 0.6, 0], top [0, T, 0].
     For |x| >= 0.54 and |z| <= 0.3 nothing is higher than 0.7 (belts and grippers pass).
     Every part: opt.label = the engraved plate on the base front (ASCII, 10 at most;
     opt.name works too; '' = no plate), a status lamp on the dock (blue busy,
     green done, amber held, red refused), act "rest", idle(t), glow(v).
     Acts are pure functions of k: run(0) is the rest pose, run(1) is held.
     Lettering is engraved geometry: ASCII capitals, digits and . - / + only.

   PARTS                         (triangles / draw calls, measured in the gallery)
   reader     top 1.90   2,900 / 11   plate FRONT DESK
     A front desk: a counter with a screen and a bell, and a card reader on a
     column whose head hangs over the product.
     scan 1.5   the head sweeps a blue beam across the card, screen and lamp green
     enrol 1.9  the head presses down on the card, its window turns gold
                (a new member is stamped), screen and lamp green
     deny 1.6   half a sweep, then the beam blinks red and the head shakes
     idle: the screen breathes.
   importer   top 1.78   2,318 / 10   plate IMPORT
     A sheet panel (header A to E, a grid of rows) and a reading bridge over the line.
     opt.rows 3..8 (6) = rows shown; opt.bad 1..rows (4) = the row a fault lands on.
     import 2.4  the bridge reads, every row turns green in order, lamp green
     skip 2.4    the silent failure: the first row turns green, the others
                 never do, and the lamp still goes green
     flag 2.4    rows turn green, row opt.bad blinks amber, lamp amber
     dup 2.0     an amber marker runs down the rows, none is written, lamp amber
     reject 1.6  the header blinks red, no row is read, lamp red
     idle: the bridge strip glows softly.
   engine     top 1.84   3,800 / 12   plate POINTS
     The points engine: a 20-tooth and a 12-tooth gear in mesh on a back plate
     drive a three-wheel counter. opt.count 0..999 (24) = the number at rest;
     opt.add 1..9 (1) = the steps of one award.
     count 1.8    one gear turn, the units wheel clicks add steps forward
     double 2.2   two turns, 2 x add steps, a gold flash
     reverse 2.0  shows count + add first, then the gears run back to count
     stall 1.7    part of a turn, then the gears jam and judder, lamp blinks red
     Only the units wheel turns (no carry): keep count % 10 + add <= 9
     (2 x add for double). idle: the gears creep.
   dispenser  top 2.06   3,158 / 10   plate STARS
     The star dispenser: a glass tube of brass stars over the product, a gate under it.
     drop 1.4   the gate opens, one star falls to the product
     burst 2.3  three stars fall in a row
     take 1.5   a star rises from the product back into the tube
     skip 1.4   the gate twitches and stays shut, lamp blinks amber
     idle: the stack glimmers.
   ladder     top 2.20   2,592 / 10   plate RANK
     The tier ladder: four rungs in their metals between two uprights (bottom
     to top) and a brass carriage with a star that climbs beside them.
     opt.tier 1..4 (1) = the rung lit at rest; opt.names = four words, 8
     letters at most (BRONZE SILVER GOLD PLATINUM).
     Every act first brings the carriage to the rung it starts from.
     up 1.8 / down 1.8   one rung from opt.tier; the new rung lights
     hold 1.5            the carriage tries the next rung and settles back
     lag 1.7             the next rung blinks red, the carriage has not moved
     tier1..tier4 1.8    from opt.tier to that rung
     hold1..hold4 1.5    hold on that rung
     up12 up23 up34 up13 up24 up14 1.8    from the first rung named to the second
     down21 down32 down43 1.8             the same, downward
     lag12 lag23 lag34 1.7                should have climbed and has not
     idle: the lit rung breathes.
   shelf      top 2.02   3,426 / 10   plate REWARDS
     The reward shelf: prizes on two shelves, under them a redemption hatch
     with a roller shutter and a drawer.
     redeem 2.2  the shutter rolls up, the drawer brings a gift out, it is
                 taken, bar and lamp green
     refuse 1.6  the shutter lifts a little, rattles and drops, lamp blinks red
     used 2.0    the drawer comes out empty (already given), lamp blinks amber
     idle: the hatch lamp breathes.
   beacon     top 2.24   3,714 / 11   plate CAMPAIGN
     The campaign beacon: a mast with a sign board and a lantern that turns.
     opt.sign = the word on the board, 6 letters at most (X2).
     fire 1.9    the lantern lights gold and turns once, two rings spread, the sign lights
     double 2.3  two turns, the rings spread twice, lantern and sign flash
     end 1.5     two amber blinks, then the lantern goes dark
     twice 2.0   fires, then a second ring spreads red: one event, two firings
     idle: the lantern cage turns slowly.
   notifier   top 1.84   2,844 / 10   plate NOTIFY
     A console with an out slot and two speech bubbles on stalks, one per target.
     opt.names = two words (STUDENT PARENT); opt.miss 'right' | 2 = the
     target the plain "lapse" act loses (left by default).
     send 1.8     two messages fly up, both bubbles turn green, lamp green
     lapse 2.0    both fly, one bubble blinks amber, the other turns green
     lapseL 2.0 / lapseR 2.0   the same with the losing side named
     idle: lamp only.
   hub        top 2.12   3,360 / 11   plate CRM HUB
     The CRM hub cabinet: a screen with the transaction log, and on top a
     card file of member records that turns.
     log 1.1     the rows move up one line and a new green row is written
     post 1.7    the card file makes a full turn, the gold record card
                 lights, then the new row is written, lamp green
     find 1.4    the file turns and the record card lights blue: found,
                 nothing is written
     refuse 1.5  the file starts to turn and jerks back, the rows blink red
     idle: the card file creeps.

   TOKENS (all: set(props) with state; opt.color for the accent)
   card     274 / 3   a member card. States none open parked posted cleared error.
                      opt.tier or set({tier}) = bronze | silver | gold | platinum
                      colours the band.
   star     174 / 1   a brass five-point star. States none posted zero error.
   box      344 / 2   a reward box with a ribbon. States none posted error. top 0.62.
   message  224 / 3   a chat bubble slip. States as card.
   sheet    324 / 3   a spreadsheet page. States as card. opt.ext = the corner
                      word, 4 letters at most (XLSX).

   TRACKS
   belt   slat conveyor on legs with turn units at the bends (opt.speed, 0.32).
   lane   a polished floor guide with running chevrons (opt.speed, 0.5).
   air    no geometry: the token flies an arc, lift 0.9.

   BED
   A dark slab with a steel inlay line, a pad under every station and a brass
   star in each corner. It reaches 1.3 (x) and 1.7 (z) past the stations and
   0.8 past the waypoints.

   BUDGET
   Parts 2,318 to 3,800 triangles and 10 to 12 draw calls each; a ten-station
   scene with one arm and one AMR from "movers" measured 153 draw calls and
   about 46,500 triangles at its busiest.

   The mesh kit below (boxes, tubes, gears, engraved text, the part helpers
   and the timing functions) is the same block as in taxline.js. */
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
  function arc(cx, cy, r, a0, a1, n) { var o = [], i; for (i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }
  function word(v, dflt, max) { return String(v == null ? dflt : v).toUpperCase().slice(0, max); }
  /* a lit surface that is not a lamp: it keeps its colour when it is dark */
  function lit(n, col, v) { if (!n) return; n.color = col; n.glowColor = col; n.glow = n.glowTo = v < 0 ? 0 : v > 1 ? 1 : v; }

  /* tier metals: bronze, silver, gold, platinum (their own finish, so both themes show them alike) */
  var BRONZE = [0.78, 0.47, 0.24], SILVER = [0.80, 0.83, 0.87], PLAT = [0.66, 0.86, 1.0];
  var TIERS = ['bronze', 'silver', 'gold', 'platinum'], TIERC = { bronze: BRONZE, silver: SILVER, gold: 'gold', platinum: PLAT };

  /* outline of a star in the plane: n points, outer radius R, inner radius r, first point up */
  function starPts(R, r, n, rot) {
    var o = [], i;
    n = n || 5;
    for (i = 0; i < n * 2; i++) { var a = (rot == null ? HALF : rot) + i * PI / n, q = i % 2 ? r : R; o.push([Math.cos(a) * q, Math.sin(a) * q]); }
    return o;
  }
  /* a cut star lying flat: underside on y, a rim h high, ten facets rising to an apex H above y */
  function starFlat(m, x, y, z, R, h, H, rot) {
    var P = starPts(R, R * 0.44, 5, rot), n = P.length, i;
    for (i = 0; i < n; i++) {
      var p = P[i], q = P[(i + 1) % n];
      var a = [x + p[0], y + h, z - p[1]], b = [x + q[0], y + h, z - q[1]], c = [x, y + H, z];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nn = unit([uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]);
      if (nn[1] < 0) nn = [-nn[0], -nn[1], -nn[2]];
      m.tri(a, nn, b, nn, c, nn);
      var sn = unit([-(b[2] - a[2]), 0, b[0] - a[0]]);
      if (sn[0] * (a[0] + b[0] - 2 * x) + sn[2] * (a[2] + b[2] - 2 * z) < 0) sn = [-sn[0], 0, -sn[2]];
      m.quad([a[0], y, a[2]], [b[0], y, b[2]], b, a, sn);
    }
  }

  /* The plinth every station stands on (the same bed as the taxline and ledger
     worlds, so the three join): levelling feet, kick, cast body, the roller
     channel the token rides through at DECK height, a beacon at the front
     right corner and an engraved plate. Mechanisms mount on the body top
     (y 0.5) behind the channel (z < -0.34). */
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
    dk.box(0, 0.525, 0, 1.6, 0.07, 0.68, 0.012);
    for (x = -0.72; x < 0.74; x += 0.16) st.cyl(x, 0.57, 0, 0.03, 0.56, { ax: 'z', seg: 8, cap: 0 });
    [-1, 1].forEach(function (s) {
      st.box(0, 0.605, s * 0.31, 1.6, 0.09, 0.035, 0.01, true);
      for (i = -1; i <= 1; i++) br.bolt(i * 0.6, 0.655, s * 0.31, 'y', 0.013);
    });
    for (i = 0; i < 5; i++) dk.box(-0.6 + i * 0.05, 0.33, z1 + 0.002, 0.022, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.33, z1, 0.84, 0.2);
    dk.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    st.cyl(0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(0.65, 0.655, 0.42, 0.05);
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
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* the engraved plate: opt.label (opt.name as a fallback), the part's own word when none is given, '' for no plate */
  function lab(opt, dflt) { return opt.label != null ? opt.label : opt.name != null ? opt.name : dflt; }
  function anchors(top) { return { 'in': [-0.8, DECK, 0], work: [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* ---------------------------------------------------------------- reader
     the front desk: a counter with a screen and a bell, and a card reader on
     a column whose head hangs over the product */
  PARTS.reader = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'scan', 'enrol', 'deny'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      base(K, { label: lab(opt, 'FRONT DESK') });
      /* counter: front with three panels, a top that overhangs toward the line */
      nv.slab(0, 0.5, -0.57, 1.36, 0.4, 0.32, 0.05, { bev: 0.02 });
      st.box(0, 0.915, -0.55, 1.44, 0.03, 0.4, 0.012, true);
      for (i = -1; i <= 1; i++) { dk.box(i * 0.42, 0.7, -0.407, 0.34, 0.26, 0.008, 0.003); br.bolt(i * 0.42, 0.8, -0.4, 'z', 0.012); }
      /* screen on the left, turned toward the visitor */
      st.cyl(-0.45, 0.945, -0.6, 0.08, 0.03, { seg: 12 });
      st.box(-0.45, 1.03, -0.62, 0.05, 0.16, 0.04, 0.008);
      var SR = [-0.2, 0.22, 0];
      dk.at([-0.45, 1.2, -0.58], SR, function (m) { m.box(0, 0, 0, 0.46, 0.32, 0.04, 0.014); });
      st.at([-0.45, 1.2, -0.58], SR, function (m) {
        m.cyl(-0.13, 0.05, 0.027, 0.04, 0.006, { ax: 'z', seg: 12, cap: 1 });
        m.box(-0.13, -0.045, 0.027, 0.12, 0.05, 0.006, 0);
        for (var j = 0; j < 3; j++) m.box(0.08, 0.07 - j * 0.06, 0.027, 0.2 - j * 0.04, 0.022, 0.006, 0);
      });
      var scr = K.own(cached('rdScreen', function (m) { m.box(0, 0, 0.0215, 0.4, 0.26, 0.004, 0); }), 'signal', [-0.45, 1.2, -0.58], null, { rot: SR, cast: false, metal: 0, rough: 0.3 });
      /* bell and a tray of blank cards on the right */
      br.dome(0.5, 0.93, -0.6, 0.07, { seg: 12 });
      dk.cyl(0.5, 1.005, -0.6, 0.014, 0.02, { seg: 8 });
      dk.box(0.5, 0.94, -0.45, 0.24, 0.02, 0.15, 0.006);
      for (i = 0; i < 3; i++) st.box(0.5 + i * 0.006, 0.956 + i * 0.012, -0.45 + i * 0.004, 0.2, 0.01, 0.12, 0.002);
      /* reader column, arm over the line, the guide the head slides in */
      st.slab(0, 0.93, -0.6, 0.18, 0.62, 0.16, 0.04, { bev: 0.02 });
      nv.box(0, 1.5, -0.3, 0.14, 0.09, 0.72, 0.025);
      br.tube(0, 1.5, 0, 0.085, 0.036, 0.13, { seg: 14 });
      [-0.42, -0.18].forEach(function (z) { br.bolt(0, 1.548, z, 'y', 0.016); });
      dk.box(0, 1.2, -0.515, 0.1, 0.3, 0.012, 0.003);
      /* the head: a rod, a pad with a reading window underneath */
      var head = K.grp(), hd = K.m('steelDark', head), hs = K.m('steel', head);
      hs.cyl(0, 1.4, 0, 0.03, 0.9, { seg: 10 });
      hd.slab(0, 0.9, 0, 0.46, 0.075, 0.36, 0.06, { bev: 0.02, bot: true });
      hs.box(0, 0.985, 0, 0.3, 0.02, 0.2, 0.008);
      var win = K.own(cached('rdWin', function (m) { m.box(0, 0, 0, 0.36, 0.008, 0.045, 0); }), BLUE, [0, 0.896, 0], head, { cast: false });
      var beam = K.own(cached('rdBeam', function (m) { m.box(0, 0, 0, 0.36, 0.27, 0.008, 0); }), BLUE, [0, 0.757, 0], null, { cast: false, alpha: 0.34, edge: false, metal: 0, rough: 0.5 });
      K.flush();
      function pose(dy, dx, bz, bv, bc, sc, sv, lc, lv) {
        head.pos[1] = -dy * 0.235; head.pos[0] = dx;
        win.pos[2] = bz; lit(win, bc, 0.25 + 0.75 * Math.max(bv, sv * 0.4));
        beam.visible = bv > 0.02; beam.pos[2] = bz; beam.alpha = 0.34 * bv; lit(beam, bc, bv);
        lit(scr, sc, sv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, BLUE, BLUE, 0.3, OFF, 0); } },
        scan: { dur: 1.5, run: function (k) {
          var on = k <= 0 ? 0 : seg(k, 0.06, 0.14) * (1 - seg(k, 0.7, 0.78)), ok = k >= 0.72;
          pose(0, 0, 0.13 * Math.sin(seg(k, 0.1, 0.72) * TAU * 1.5), on, BLUE, ok ? GREEN : BLUE, k <= 0 ? 0.3 : ok ? 0.9 : 0.55, ok ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } },
        enrol: { dur: 1.9, run: function (k) {
          var d = k < 0.4 ? ei(seg(k, 0.08, 0.36)) : 1 - ss(seg(k, 0.62, 0.9)), ok = k >= 0.4;
          pose(d, 0, 0, 0, ok ? 'gold' : BLUE, ok ? GREEN : BLUE, k <= 0 ? 0.3 : ok ? 0.9 : 0.5 + 0.4 * bump(k, 0.36, 0.7), ok ? GREEN : BLUE, k <= 0 ? 0 : 1);
          if (k > 0) lit(win, ok ? 'gold' : BLUE, 0.3 + 0.7 * bump(k, 0.34, 0.74));
        } },
        deny: { dur: 1.6, run: function (k) {
          var bad = k >= 0.42, on = k <= 0 ? 0 : bad ? (k < 0.86 ? blink(k, 8) : 0) : seg(k, 0.06, 0.14);
          pose(0, bad ? 0.03 * swing(seg(k, 0.42, 0.9), 5, 2.5) : 0, 0.13 * Math.sin(seg(k, 0.1, 0.42) * TAU), on, bad ? RED : BLUE, bad ? RED : BLUE, k <= 0 ? 0.3 : bad ? 0.55 + 0.4 * blink(k, 8) : 0.55, bad ? RED : BLUE, k <= 0 ? 0 : bad && k < 0.86 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* the screen breathes while the desk waits */
        idle: function (t) { K.idle(t); if (K.live) shine(scr, 0.26 + 0.1 * Math.sin(t * 1.3 + K.ph)); } };
    }
  };

  /* --------------------------------------------------------------- importer
     the bulk import: a sheet panel with a header and rows, and a reading
     bridge over the line */
  PARTS.importer = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'import', 'skip', 'flag', 'dup', 'reject'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var rows = int(opt.rows, 3, 8, 6), bad = int(opt.bad, 1, rows, Math.min(4, rows)) - 1, i;
      var PP = [0, 1.2, -0.52], PR = [-0.3, 0, 0], W = 1.08, H = 0.72, Y0 = 0.3, rh = H / rows;
      base(K, { label: lab(opt, 'IMPORT') });
      /* the sheet panel leans back on two struts */
      [-1, 1].forEach(function (s) {
        st.rod([s * 0.42, 0.5, -0.71], [s * 0.42, 1.5, -0.645], 0.055);
        dk.box(s * 0.42, 0.525, -0.7, 0.16, 0.05, 0.12, 0.012);
        st.box(s * 0.42, 0.62, -0.43, 0.06, 0.24, 0.06, 0.012);
        br.bolt(s * 0.42, 0.555, -0.655, 'y', 0.014);
      });
      st.box(0, 0.86, -0.69, 0.9, 0.04, 0.04, 0.008);
      dk.at(PP, PR, function (m) { m.box(0, 0, 0, W + 0.14, 1.0, 0.06, 0.022); });
      st.at(PP, PR, function (m) {
        m.box(0, 0, 0.026, W + 0.04, 0.9, 0.012, 0.004);
        for (i = 0; i < 5; i++) m.text('ABCDE'.charAt(i), -W / 2 + (i + 0.5) * W / 5, Y0 + 0.07, 0.0445, 0.07);
      });
      dk.at(PP, PR, function (m) {
        /* the grid: row and column rules stand proud of the cells */
        for (i = 0; i <= rows; i++) m.box(0, Y0 - i * rh, 0.04, W, 0.012, 0.012, 0);
        for (i = 0; i <= 5; i++) m.box(-W / 2 + i * W / 5, Y0 - H / 2 + 0.06, 0.04, 0.012, H + 0.12, 0.012, 0);
        m.box(0, Y0 + 0.13, 0.04, W, 0.012, 0.012, 0);
      });
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (c) { br.at(PP, PR, function (m) { m.bolt(c[0] * (W / 2 + 0.04), c[1] * 0.46, 0.03, 'z', 0.014); }); });
      var G = K.grp(PP, PR);
      var head = K.own(cached('imHead', function (m) { m.box(0, 0, 0, W, 0.11, 0.006, 0); }), 'navy', [0, Y0 + 0.068, 0.034], G, { cast: false });
      var fill = K.own(cached('imFill', function (m) { m.box(0, -H / 2, 0, W, H, 0.006, 0); }), GREEN, [0, Y0, 0.034], G, { cast: false, metal: 0, rough: 0.5 });
      var warn = K.own(cached('imWarn' + rows, function (m) { m.box(0, -rh / 2, 0, W, rh, 0.008, 0); }), AMBER, [0, Y0, 0.035], G, { cast: false, metal: 0, rough: 0.5 });
      /* the reading bridge: two posts and a beam across the line, a light strip underneath */
      [-0.37, 0.37].forEach(function (z) { st.box(0, 0.72, z, 0.1, 0.44, 0.05, 0.012); dk.box(0, 0.52, z, 0.18, 0.04, 0.09, 0.008); });
      nv.box(0, 0.955, 0, 0.16, 0.08, 0.86, 0.025);
      br.bolt(0, 0.998, -0.37, 'y', 0.016); br.bolt(0, 0.998, 0.37, 'y', 0.016);
      var strip = K.own(cached('imStrip', function (m) { m.box(0, 0, 0, 0.09, 0.008, 0.6, 0); }), BLUE, [0, 0.912, 0], null, { cast: false });
      K.flush();
      function pose(n, wr, wc, wv, hc, hv, sv, lc, lv) {
        fill.visible = n > 0; fill.scale[1] = Math.max(0.001, n / rows); shine(fill, n > 0 ? 0.6 : 0);
        warn.visible = wr >= 0 && wv > 0.02; warn.pos[1] = Y0 - Math.max(0, wr) * rh; lit(warn, wc, wv);
        lit(head, hc, hv);
        lit(strip, BLUE, 0.2 + 0.8 * sv);
        K.status(lc, lv);
      }
      function read(k, a, b) { return k <= a || k >= b ? 0 : 0.5 + 0.5 * Math.sin((k - a) / (b - a) * TAU * 5); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, -1, AMBER, 0, 'navy', 0, 0, OFF, 0); } },
        'import': { dur: 2.4, run: function (k) {
          pose(k <= 0 ? 0 : Math.ceil(seg(k, 0.12, 0.84) * rows), -1, AMBER, 0, 'navy', 0, read(k, 0.06, 0.86), k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the silent failure: the first row is written, the others never are, and the lamp still turns green */
        skip: { dur: 2.4, run: function (k) {
          pose(k > 0.2 ? 1 : 0, -1, AMBER, 0, 'navy', 0, read(k, 0.06, 0.86), k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        flag: { dur: 2.4, run: function (k) {
          var n = k <= 0 ? 0 : Math.ceil(seg(k, 0.12, 0.84) * rows), hit = n > bad;
          pose(n, hit ? bad : -1, AMBER, hit ? (k < 0.86 ? 0.45 + 0.55 * blink(k, 9) : 1) : 0, 'navy', 0, read(k, 0.06, 0.86), k < 0.86 ? BLUE : AMBER, k <= 0 ? 0 : 1);
        } },
        dup: { dur: 2.0, run: function (k) {
          var u = seg(k, 0.12, 0.8) * rows, r = Math.min(rows - 1, Math.floor(u));
          pose(0, k > 0.12 && k < 0.8 ? r : -1, AMBER, 0.9, 'navy', 0, read(k, 0.06, 0.8), k < 0.8 ? BLUE : AMBER, k <= 0 ? 0 : 1);
        } },
        reject: { dur: 1.6, run: function (k) {
          var badk = k >= 0.3;
          pose(0, -1, AMBER, 0, badk ? RED : 'navy', badk ? (k < 0.85 ? 0.4 + 0.6 * blink(k, 7) : 0.9) : 0, read(k, 0.06, 0.3), badk ? RED : BLUE, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.78), acts: K.wrap(acts), glow: K.glow,
        /* the reading strip breathes while the import waits */
        idle: function (t) { K.idle(t); if (K.live) shine(strip, 0.2 + 0.14 * Math.sin(t * 1.7 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- engine
     the points engine: a gear pair on a back plate drives a three-wheel counter */
  PARTS.engine = {
    size: [1.6, 1.9, 1.6],
    acts: ['rest', 'count', 'double', 'reverse', 'stall'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pa = K.m('paper');
      var count = int(opt.count, 0, 999, 24), add = int(opt.add, 1, 9, 1), dg = [Math.floor(count / 100), Math.floor(count / 10) % 10, count % 10];
      var GY = 0.87, GZ = -0.4, CY = 1.5, CZ = -0.46, R = 0.2, TILT = -0.55, STEP = TAU / 10, i;
      base(K, { label: lab(opt, 'POINTS') });
      /* back plate, bearing bosses, the gear pair */
      dk.box(0, 0.87, -0.5, 1.26, 0.74, 0.07, 0.02);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { br.bolt(c[0] * 0.56, 0.87 + c[1] * 0.3, -0.462, 'z', 0.016); });
      st.cyl(-0.26, GY, -0.455, 0.07, 0.03, { ax: 'z', seg: 8, cap: 1 });
      st.cyl(0.14, GY, -0.455, 0.055, 0.03, { ax: 'z', seg: 8, cap: 1 });
      var gA = K.own(cached('enGearA', function (m) { m.gear(0, 0, 0, { teeth: 20, r: 0.25, w: 0.07, bore: 0.05, back: false }); for (var j = 0; j < 5; j++) m.cyl(Math.cos(j * TAU / 5) * 0.14, Math.sin(j * TAU / 5) * 0.14, 0.036, 0.04, 0.006, { ax: 'z', seg: 6, cap: 1, bev: 0 }); }), 'navy', [-0.26, GY, GZ]);
      var gB = K.own(cached('enGearB', function (m) { m.gear(0, 0, 0, { teeth: 12, r: 0.15, w: 0.07, bore: 0.04, back: false }); }), 'brass', [0.14, GY, GZ]);
      /* drive up to the counter: a chain case on the right */
      st.box(0.47, 1.1, -0.47, 0.12, 0.5, 0.1, 0.03);
      br.cyl(0.47, 0.9, -0.412, 0.04, 0.02, { ax: 'z', seg: 10, cap: 1 });
      /* counter cradle: shelf, two cheeks, a cowl over the back of the wheels */
      st.box(0, 1.255, CZ, 1.06, 0.05, 0.4, 0.014, true);
      [-1, 1].forEach(function (s) {
        st.at([s * 0.5, 1.28, CZ], [0, HALF, 0], function (m) { m.prism([[-0.19, 0], [0.19, 0], [0.19, 0.2]].concat(arc(0, 0.22, 0.14, 0.2, PI - 0.2, 4), [[-0.19, 0.2]]), 0.06); });
        br.tube(s * 0.535, CY, CZ, 0.07, 0.03, 0.03, { ax: 'x', seg: 10 });
      });
      st.cyl(0, CY, CZ, 0.03, 1.12, { ax: 'x', seg: 8 });
      nv.tube(0, CY, CZ, R + 0.055, R + 0.02, 0.93, { ax: 'x', seg: 12, arc: 0.36, a0: 2.72, bev: 0.008 });
      /* hundreds and tens stand still; the units wheel is the one that turns */
      for (i = 0; i < 2; i++) {
        var wx = -0.29 + i * 0.29;
        pa.cyl(wx, CY, CZ, R, 0.26, { ax: 'x', seg: 16, bev: 0.02 });
        [-1, 0, 1].forEach(function (o) {
          dk.at([wx, CY, CZ], [TILT + o * STEP, 0, 0], function (m) { m.text(String((dg[i] + o + 10) % 10), 0, 0, R + 0.003, 0.11); });
        });
      }
      var unitW = K.grp([0.29, CY, CZ]), up = K.m('paper', unitW), ud = K.m('steelDark', unitW);
      up.cyl(0, 0, 0, R, 0.26, { ax: 'x', seg: 16, bev: 0.02 });
      for (i = 0; i < 10; i++) (function (d) { ud.at([0, 0, 0], [d * STEP, 0, 0], function (m) { m.text(String(d), 0, 0, R + 0.003, 0.11); }); })(i);
      /* the reading line across the three wheels, and the double lamp on the right cheek */
      br.at([0, CY, CZ], [TILT, 0, 0], function (m) { m.box(0, 0.085, R + 0.03, 0.96, 0.012, 0.012, 0); m.box(0, -0.085, R + 0.03, 0.96, 0.012, 0.012, 0); });
      var dbl = K.lamp(0.5, 1.66, CZ, 0.05);
      K.flush();
      function pose(a, w, dv, lc, lv) {
        gA.rot[2] = a + K.cr; gB.rot[2] = meshAngle(gA.rot[2], 20, 12, 0);
        unitW.rot[0] = TILT - (dg[2] + w) * STEP;
        light(dbl, 'gold', dv);
        K.status(lc, lv);
      }
      /* the wheel steps like a ratchet: n clicks between a and b */
      function clicks(k, a, b, n) { var u = seg(k, a, b) * n, f = Math.floor(u); return f >= n ? n : f + back(cl((u - f) * 1.7)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, OFF, 0); } },
        count: { dur: 1.8, run: function (k) { pose(k <= 0 ? 0 : ss(seg(k, 0.05, 0.82)) * TAU, k <= 0 ? 0 : clicks(k, 0.16, 0.8, add), 0, k < 0.82 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        'double': { dur: 2.2, run: function (k) { pose(k <= 0 ? 0 : ss(seg(k, 0.05, 0.84)) * TAU * 2, k <= 0 ? 0 : clicks(k, 0.14, 0.82, add * 2), k <= 0 ? 0 : seg(k, 0.04, 0.1), k < 0.84 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* the wheel first shows the award (count + add), then the train runs back and takes it off again */
        reverse: { dur: 2.0, run: function (k) { pose(k <= 0 ? 0 : -ss(seg(k, 0.24, 0.84)) * TAU, k <= 0 ? 0 : add * ss(seg(k, 0.03, 0.18)) - clicks(k, 0.32, 0.82, add), 0, k < 0.84 ? BLUE : AMBER, k <= 0 ? 0 : 1); } },
        stall: { dur: 1.7, run: function (k) {
          var bad = k >= 0.26;
          pose(k <= 0 ? 0 : 0.42 * ei(seg(k, 0.05, 0.26)) + 0.07 * swing(seg(k, 0.26, 0.8), 5, 3), 0.22 * bump(k, 0.14, 0.42), 0, bad ? RED : BLUE, k <= 0 ? 0 : bad && k < 0.85 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.84), acts: K.wrap(acts), glow: K.glow,
        /* the gear pair creeps while the engine waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.14); if (K.live) { gA.rot[2] = c; gB.rot[2] = meshAngle(c, 20, 12, 0); } } };
    }
  };

  /* ------------------------------------------------------------- dispenser
     the star dispenser: a glass tube of stars over the product, a gate under it */
  PARTS.dispenser = {
    size: [1.6, 2.05, 1.6],
    acts: ['rest', 'drop', 'burst', 'take', 'skip'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var Y1 = 1.0, Y0 = DECK + 0.05;
      base(K, { label: lab(opt, 'STARS') });
      /* column at the back, two collars that hold the tube */
      st.slab(0, 0.5, -0.57, 0.46, 1.46, 0.3, 0.07, { bev: 0.03 });
      dk.box(0, 0.86, -0.415, 0.3, 0.44, 0.012, 0.004);
      for (i = 0; i < 5; i++) st.box(0, 0.7 + i * 0.08, -0.408, 0.22, 0.026, 0.01, 0);
      [1.24, 1.84].forEach(function (y) {
        nv.tube(0, y, 0, 0.265, 0.2, 0.09, { seg: 22 });
        nv.box(0, y, -0.33, 0.2, 0.07, 0.24, 0.02);
        [-1, 1].forEach(function (s) { br.bolt(s * 0.232, y + 0.046, 0, 'y', 0.014); });
      });
      dk.cyl(0, 1.915, 0, 0.23, 0.06, { seg: 22 });
      br.cyl(0, 1.965, 0, 0.06, 0.04, { seg: 12 });
      /* funnel and gate housing under the tube */
      br.cyl(0, 1.135, 0, 0.13, 0.12, { r2: 0.2, seg: 18, cap: 0 });
      dk.tube(0, 1.062, 0, 0.16, 0.125, 0.03, { seg: 18 });
      dk.box(0, 1.062, -0.26, 0.2, 0.03, 0.3, 0.008);
      var glass = K.own(cached('dsGlass', function (m) { m.tube(0, 0, 0, 0.2, 0.188, 0.52, { seg: 22, bev: 0 }); }), 'accentSoft', [0, 1.54, 0], null, { alpha: 0.24, metal: 0, rough: 0.08, cast: false, edge: false });
      var stack = K.own(cached('dsStack', function (m) { for (var j = 0; j < 6; j++) starFlat(m, 0, 1.2 + j * 0.085, 0, 0.165, 0.03, 0.07, HALF + j * 0.42); }), 'gold');
      var gate = K.own(cached('dsGate', function (m) { m.box(0, 0, 0, 0.28, 0.018, 0.28, 0.006); m.box(0, 0, -0.2, 0.06, 0.018, 0.16, 0); }), 'steel', [0, 1.038, 0]);
      var fall = K.own(cached('dsFall', function (m) { starFlat(m, 0, -0.02, 0, 0.15, 0.03, 0.07); }), 'gold', [0, Y1, 0], null, { visible: false });
      K.flush();
      /* one star on its way down: f 0..1 = leaves the gate, lands, sinks into the product */
      function drop(f) {
        if (f <= 0 || f >= 1) { fall.visible = false; return; }
        var d = ei(seg(f, 0, 0.62)), s = 1 - ss(seg(f, 0.8, 1));
        fall.visible = true;
        fall.pos[1] = Y1 + (Y0 - Y1) * d; fall.rot[1] = d * 2.2; fall.rot[0] = 0.5 * Math.sin(d * PI);
        fall.scale[0] = fall.scale[1] = fall.scale[2] = Math.max(0.001, s);
        shine(fall, 0.25 + 0.75 * bump(f, 0.55, 1));
      }
      function pose(g, sg, lc, lv) {
        gate.pos[2] = -0.26 * g;
        shine(stack, sg);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0.12, OFF, 0); drop(0); } },
        drop: { dur: 1.4, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.06, 0.2)) * (1 - ss(seg(k, 0.36, 0.5))), 0.12 + 0.5 * bump(k, 0.05, 0.5), k < 0.62 ? BLUE : GREEN, k <= 0 ? 0 : 1);
          drop(seg(k, 0.16, 0.92));
        } },
        burst: { dur: 2.3, run: function (k) {
          var u = seg(k, 0.1, 0.94) * 3, n = Math.min(2, Math.floor(u));
          pose(k <= 0 ? 0 : ss(seg(k, 0.04, 0.12)) * (1 - ss(seg(k, 0.72, 0.82))), 0.12 + 0.5 * bump(k, 0.04, 0.8), k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
          drop(k <= 0.1 ? 0 : u - n);
        } },
        /* a star goes back up: stars leave the balance (a redemption, a reversal) */
        take: { dur: 1.5, run: function (k) {
          var f = seg(k, 0.14, 0.64);
          pose(k <= 0 ? 0 : ss(seg(k, 0.06, 0.2)) * (1 - ss(seg(k, 0.66, 0.8))), 0.12 + 0.4 * bump(k, 0.5, 0.95), k < 0.66 ? BLUE : GREEN, k <= 0 ? 0 : 1);
          if (f <= 0 || f >= 1) fall.visible = false;
          else {
            fall.visible = true; fall.pos[1] = Y0 + (Y1 - Y0) * ss(f); fall.rot[1] = -f * 2.2; fall.rot[0] = 0;
            fall.scale[0] = fall.scale[1] = fall.scale[2] = Math.max(0.001, ss(seg(f, 0, 0.2)));
            shine(fall, 0.5);
          }
        } },
        skip: { dur: 1.4, run: function (k) {
          pose(k <= 0 ? 0 : 0.16 * ss(seg(k, 0.08, 0.2)) * (1 - seg(k, 0.6, 0.7)) + 0.05 * swing(seg(k, 0.2, 0.6), 5, 2), 0.12, k < 0.3 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.3 || k > 0.84 ? 1 : blink(k, 8));
          drop(0);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.06), acts: K.wrap(acts), glow: K.glow,
        /* the stars in the tube glint while the dispenser waits */
        idle: function (t) { K.idle(t); if (K.live) shine(stack, 0.14 + 0.1 * Math.sin(t * 1.4 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- ladder
     the tier ladder: four rungs in their metals between two uprights, a brass
     carriage with a star that climbs beside them */
  PARTS.ladder = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'up', 'down', 'hold', 'lag'].concat(names('tier', 4), names('hold', 4), ['up12', 'up23', 'up34', 'up13', 'up24', 'up14', 'down21', 'down32', 'down43', 'lag12', 'lag23', 'lag34']),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var tier = int(opt.tier, 1, 4, 1) - 1, nm = opt.names || ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'], COL = [BRONZE, SILVER, 'gold', PLAT], rungs = [], i;
      var Z = -0.5, RY = function (p) { return 0.8 + p * 0.345; };
      base(K, { label: lab(opt, 'RANK') });
      [-1, 1].forEach(function (s) {
        st.box(s * 0.5, 1.3, Z, 0.07, 1.6, 0.11, 0.018);
        dk.box(s * 0.5, 0.53, Z, 0.2, 0.06, 0.24, 0.014);
        [-1, 1].forEach(function (q) { br.bolt(s * 0.5 + q * 0.07, 0.565, Z + 0.08, 'y', 0.013); });
        /* brace down to the back of the plinth */
        st.rod([s * 0.5, 1.25, Z - 0.05], [s * 0.5, 0.5, Z - 0.22], 0.04);
      });
      st.box(0, 2.11, Z, 1.14, 0.06, 0.14, 0.02, true);
      dk.box(0, 0.62, Z, 0.94, 0.05, 0.06, 0.01);
      /* the rail the carriage runs on, outside the right upright */
      dk.box(0.6, 1.3, Z, 0.03, 1.5, 0.05, 0.006);
      for (i = 0; i < 4; i++) {
        rungs.push(K.own(cached('ldRung', function (m) { m.box(0, 0, 0, 0.9, 0.25, 0.09, 0.024); }), COL[i], [0, RY(i), Z], null, { metal: 0.85, rough: 0.3, glowColor: COL[i] }));
        var w = word(nm[i], '', 8), hgt = Math.min(0.12, 0.74 * 7 / Math.max(1, w.length * 6 - 1));
        dk.text(w, 0, RY(i), Z + 0.0465, hgt);
        [-1, 1].forEach(function (s) { dk.bolt(s * 0.41, RY(i) + 0.085, Z + 0.046, 'z', 0.012); });
      }
      var car = K.grp([0.6, 0, Z]), cm = K.m('brass', car);
      cm.box(0, 0, 0, 0.11, 0.16, 0.13, 0.02);
      cm.at([-0.06, 0, 0.02], ZERO, function (m) { m.prism([[0, 0.05], [0, -0.05], [-0.06, 0]], 0.06); });
      cm.at([0.02, 0, 0.075], ZERO, function (m) { m.prism(starPts(0.105, 0.046), 0.03); });
      K.flush();
      function pose(p, hi, hv, wr, wv, lc, lv) {
        car.pos[1] = RY(p);
        for (var j = 0; j < 4; j++) {
          var n = rungs[j], red = j === wr && wv > 0.02;
          n.color = red ? RED : COL[j]; n.glowColor = red ? RED : COL[j];
          shine(n, red ? wv : j === hi ? hv : 0);
        }
        shine(cm.node, 0.15 + 0.6 * hv);
        K.status(lc, lv);
      }
      /* every act first brings the carriage to the rung it starts from (a short run when it rests elsewhere) */
      function seek(k, a) { return tier + (a - tier) * (k <= 0 ? 0 : ss(seg(k, 0.02, 0.16))); }
      function move(a, b, col) {
        return { dur: 1.8, run: function (k) {
          var there = k >= 0.6;
          pose(seek(k, a) + (b - a) * ss(seg(k, 0.24, 0.66)), k <= 0 ? tier : there ? b : a, k <= 0 ? 0.3 : there ? 0.3 + 0.7 * eo(seg(k, 0.6, 0.76)) * (0.8 + 0.2 * Math.cos(seg(k, 0.76, 1) * TAU * 2)) : 0.3 * (1 - seg(k, 0.24, 0.4)), -1, 0, there ? col : BLUE, k <= 0 ? 0 : 1);
        } };
      }
      /* stays where it is: the carriage tries the next rung and settles back */
      function hold(a) {
        return { dur: 1.5, run: function (k) {
          pose(seek(k, a) + (a < 3 ? 0.34 : -0.2) * bump(k, 0.22, 0.66), k <= 0 ? tier : a, k <= 0 ? 0.3 : 0.3 + 0.5 * seg(k, 0.62, 0.78), -1, 0, k < 0.66 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      /* the rank lags: rung b should have lit and blinks red, the carriage is still on a */
      function lag(a, b) {
        return { dur: 1.7, run: function (k) {
          var bad = k >= 0.28;
          pose(seek(k, a) + 0.05 * swing(seg(k, 0.28, 0.8), 4, 3), k <= 0 ? tier : a, 0.3, bad ? b : -1, k < 0.86 ? 0.35 + 0.65 * blink(k, 8) : 0.9, bad ? RED : BLUE, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(tier, tier, 0.3, -1, 0, OFF, 0); } },
        up: move(tier, Math.min(3, tier + 1), GREEN),
        down: move(tier, Math.max(0, tier - 1), AMBER),
        hold: hold(tier),
        lag: lag(tier, Math.min(3, tier + 1))
      };
      for (i = 0; i < 4; i++) { acts['tier' + (i + 1)] = move(tier, i, GREEN); acts['hold' + (i + 1)] = hold(i); }
      [[1, 2], [2, 3], [3, 4], [1, 3], [2, 4], [1, 4]].forEach(function (p) { acts['up' + p[0] + p[1]] = move(p[0] - 1, p[1] - 1, GREEN); });
      [[2, 1], [3, 2], [4, 3]].forEach(function (p) { acts['down' + p[0] + p[1]] = move(p[0] - 1, p[1] - 1, AMBER); acts['lag' + p[1] + p[0]] = lag(p[1] - 1, p[0] - 1); });
      acts.rest.run(0);
      return { anchors: anchors(2.2), acts: K.wrap(acts), glow: K.glow,
        /* the rung the member stands on glints while the ladder waits */
        idle: function (t) { K.idle(t); if (K.live) shine(rungs[tier], 0.3 + 0.12 * Math.sin(t * 1.2 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- shelf
     the reward shelf: prizes on two shelves, and under them a redemption
     hatch with a roller shutter and a drawer that brings a gift out */
  function gift(m, y) {
    m.box(0, y + 0.085, 0, 0.24, 0.17, 0.24, 0.016);
    m.box(0, y + 0.185, 0, 0.27, 0.04, 0.27, 0.012);
    m.box(0, y + 0.105, 0, 0.05, 0.215, 0.276, 0.004); m.box(0, y + 0.105, 0, 0.276, 0.215, 0.05, 0.004);
    [-1, 1].forEach(function (s) { m.at([s * 0.045, y + 0.235, 0], [0, 0, s * 0.6], function (q) { q.box(0, 0, 0, 0.1, 0.05, 0.05, 0.012); }); });
  }
  PARTS.shelf = {
    size: [1.6, 2.0, 1.6],
    acts: ['rest', 'redeem', 'refuse', 'used'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var ZF = -0.38, HY = 1.06, HH = 0.3;   // hatch: top edge and height (opening y 0.76 .. 1.06)
      base(K, { label: lab(opt, 'REWARDS') });
      /* carcass */
      dk.box(0, 1.21, -0.73, 1.26, 1.42, 0.04, 0.01);
      [-1, 1].forEach(function (s) { st.box(s * 0.62, 1.21, -0.56, 0.05, 1.42, 0.38, 0.014); });
      st.box(0, 1.935, -0.56, 1.34, 0.05, 0.42, 0.016, true);
      [1.2, 1.56].forEach(function (y) { st.box(0, y, -0.56, 1.2, 0.03, 0.36, 0.006); });
      /* fascia round the hatch, a sill the drawer runs over */
      [-1, 1].forEach(function (s) { nv.box(s * 0.44, 0.85, ZF, 0.32, 0.7, 0.04, 0.012); });
      nv.box(0, 1.125, ZF, 0.56, 0.13, 0.04, 0.012);
      nv.box(0, 0.63, ZF, 0.56, 0.26, 0.04, 0.012);
      st.box(0, 0.752, ZF + 0.02, 0.6, 0.016, 0.07, 0.004);
      [-1, 1].forEach(function (s) { br.bolt(s * 0.52, 1.13, ZF + 0.021, 'z', 0.014); br.bolt(s * 0.52, 0.58, ZF + 0.021, 'z', 0.014); });
      /* prizes: boxes with ribbons, a cup, a framed certificate, a star on a foot */
      [[-0.4, 1.215, 0.2], [0.42, 1.215, 0.17], [0.08, 1.575, 0.22]].forEach(function (p) {
        nv.box(p[0], p[1] + p[2] / 2, -0.56, p[2], p[2], p[2], 0.014);
        br.box(p[0], p[1] + p[2] / 2, -0.56, 0.04, p[2] + 0.008, p[2] + 0.008, 0.003);
        br.box(p[0], p[1] + p[2] / 2, -0.56, p[2] + 0.008, p[2] + 0.008, 0.04, 0.003);
      });
      br.cyl(-0.1, 1.235, -0.56, 0.07, 0.04, { seg: 12 });
      br.cyl(-0.1, 1.28, -0.56, 0.02, 0.06, { seg: 8, cap: 0 });
      br.cyl(-0.1, 1.385, -0.56, 0.05, 0.16, { r2: 0.1, seg: 14, cap: 0 });
      st.at([0.16, 1.34, -0.6], [-0.2, 0, 0], function (m) { m.box(0, 0, 0, 0.2, 0.25, 0.02, 0.006); });
      dk.at([0.16, 1.34, -0.6], [-0.2, 0, 0], function (m) { for (i = 0; i < 4; i++) m.box(0, 0.07 - i * 0.045, 0.012, 0.13 - (i % 2) * 0.03, 0.012, 0.004, 0); });
      br.cyl(-0.36, 1.585, -0.56, 0.07, 0.02, { seg: 12 });
      br.cyl(-0.36, 1.62, -0.56, 0.016, 0.06, { seg: 8, cap: 0 });
      br.at([-0.36, 1.76, -0.56], ZERO, function (m) { m.prism(starPts(0.13, 0.057), 0.04); });
      br.box(0.42, 1.6, -0.56, 0.2, 0.05, 0.14, 0.01); br.box(0.42, 1.65, -0.56, 0.16, 0.05, 0.12, 0.01);
      /* shutter (rolls up: it shortens toward its top edge), drawer, gift, the light over the hatch */
      var shut = K.own(cached('shShut', function (m) { for (var j = 0; j < 6; j++) m.box(0, -(j + 0.5) * HH / 6, 0, 0.56, HH / 6 - 0.006, 0.022, 0.006); }), 'steel', [0, HY, ZF + 0.004]);
      var tray = K.grp([0, 0, 0]), tm = K.m('steelDark', tray);
      tm.box(0, 0.775, -0.59, 0.5, 0.024, 0.36, 0.006);
      tm.box(0, 0.8, -0.415, 0.5, 0.05, 0.02, 0.006);
      var gf = K.own(cached('shGift', function (m) { gift(m, 0); }), 'gold', [0, 0.787, -0.57], tray);
      var lampS = K.own(cached('shStrip', function (m) { m.box(0, 0, 0, 0.5, 0.045, 0.012, 0.004); }), OFF, [0, 1.125, ZF + 0.024], null, { cast: false });
      K.flush();
      function pose(o, d, gv, gs, gy, sc, sv, lc, lv) {
        shut.scale[1] = Math.max(0.04, 1 - o);
        tray.pos[2] = d * 0.5;
        gf.visible = gs > 0.01; gf.scale[0] = gf.scale[1] = gf.scale[2] = Math.max(0.001, gs); gf.pos[1] = 0.787 + gy; shine(gf, gv);
        light(lampS, sc, sv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 1, 0, OFF, 0, OFF, 0); } },
        redeem: { dur: 2.2, run: function (k) {
          var ok = k >= 0.4;
          pose(k <= 0 ? 0 : ss(seg(k, 0.04, 0.18)) * (1 - ss(seg(k, 0.88, 1))), k <= 0 ? 0 : eo(seg(k, 0.18, 0.4)) * (1 - ss(seg(k, 0.7, 0.88))), bump(k, 0.36, 0.62) * 0.9,
            k < 0.5 ? 1 : 1 - ss(seg(k, 0.5, 0.62)), 0.3 * ss(seg(k, 0.46, 0.62)), ok ? GREEN : BLUE, k <= 0 ? 0 : 1, ok ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } },
        refuse: { dur: 1.6, run: function (k) {
          var bad = k >= 0.2;
          pose(k <= 0 ? 0 : 0.24 * ss(seg(k, 0.06, 0.2)) * (1 - ei(seg(k, 0.56, 0.64))) + 0.05 * swing(seg(k, 0.2, 0.56), 5, 2), 0, 0, 1, 0, bad ? RED : BLUE, k <= 0 ? 0 : bad && k < 0.85 ? blink(k, 8) : 1, bad ? RED : BLUE, k <= 0 ? 0 : 1);
        } },
        /* the drawer comes out empty: this reward was already given */
        used: { dur: 2.0, run: function (k) {
          var bad = k >= 0.42;
          pose(k <= 0 ? 0 : ss(seg(k, 0.04, 0.2)) * (1 - ss(seg(k, 0.86, 1))), k <= 0 ? 0 : eo(seg(k, 0.2, 0.42)) * (1 - ss(seg(k, 0.68, 0.86))), 0, k <= 0 ? 1 : 0, 0, bad ? AMBER : BLUE, k <= 0 ? 0 : bad && k < 0.8 ? blink(k, 7) : 1, bad ? AMBER : BLUE, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.02), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) light(lampS, BLUE, 0.16 + 0.12 * Math.sin(t * 1.1 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- beacon
     the campaign beacon: a mast with a sign board and a lantern that turns */
  PARTS.beacon = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'fire', 'double', 'end', 'twice'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var Z = -0.5, LY = 1.86, sign = word(opt.sign, 'X2', 6);
      base(K, { label: lab(opt, 'CAMPAIGN') });
      /* foot, mast, stays, junction box and conduit */
      dk.cyl(0, 0.53, Z, 0.24, 0.06, { seg: 18 });
      for (i = 0; i < 6; i++) br.bolt(Math.cos(i * TAU / 6) * 0.19, 0.565, Z + Math.sin(i * TAU / 6) * 0.19, 'y', 0.016);
      st.cyl(0, 1.1, Z, 0.055, 1.1, { seg: 12, cap: 0 });
      st.cyl(0, 0.62, Z, 0.09, 0.12, { r2: 0.055, seg: 12, cap: 0 });
      [-1, 1].forEach(function (s) { st.rod([s * 0.5, 0.5, Z - 0.1], [s * 0.03, 1.36, Z], 0.03); dk.box(s * 0.5, 0.515, Z - 0.1, 0.12, 0.03, 0.12, 0.006); });
      dk.box(0.16, 0.74, Z, 0.16, 0.2, 0.12, 0.016);
      st.cyl(0.16, 1.2, Z, 0.016, 0.72, { seg: 6, cap: 0 });
      /* the sign board */
      nv.box(0, 1.14, Z + 0.09, 1.0, 0.4, 0.06, 0.02);
      st.box(0, 1.14, Z + 0.122, 0.9, 0.3, 0.006, 0.002);
      dk.box(0, 1.14, Z + 0.126, 0.86, 0.26, 0.004, 0);
      [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (c) { br.bolt(c[0] * 0.46, 1.14 + c[1] * 0.16, Z + 0.121, 'z', 0.014); });
      var wd = K.own(cached('bcWord' + sign, function (m) { m.text(sign, 0, 0, 0, Math.min(0.19, 0.76 * 7 / Math.max(1, sign.length * 6 - 1))); }), 'steel', [0, 1.14, Z + 0.1295], null, { cast: false, glowColor: 'gold' });
      /* lantern: gallery, lamp core, a cage with two reflector vanes that turns, a cap */
      dk.cyl(0, 1.67, Z, 0.2, 0.05, { seg: 18 });
      st.tube(0, 1.705, Z, 0.2, 0.17, 0.03, { seg: 18 });
      var core = K.own(cached('bcCore', function (m) { m.cyl(0, 0, 0, 0.1, 0.26, { seg: 14, bev: 0.03 }); }), OFF, [0, LY, Z], null, { cast: false, rough: 0.25 });
      var cage = K.grp([0, LY, Z]), cg = K.m('brass', cage);
      for (i = 0; i < 6; i++) cg.box(Math.cos(i * TAU / 6) * 0.165, 0, Math.sin(i * TAU / 6) * 0.165, 0.018, 0.3, 0.018, 0);
      cg.tube(0, -0.15, 0, 0.185, 0.15, 0.024, { seg: 18 });
      cg.tube(0, 0.15, 0, 0.185, 0.15, 0.024, { seg: 18 });
      [-1, 1].forEach(function (s) { cg.at([s * 0.125, 0, 0], [0, s * 0.5, 0], function (m) { m.box(0, 0, 0, 0.012, 0.24, 0.15, 0); }); });
      nv.cyl(0, LY + 0.2, Z, 0.21, 0.08, { r2: 0.07, seg: 18 });
      br.ball(0, LY + 0.27, Z, 0.035, { seg: 8 });
      var ringGeo = cached('bcRing', function (m) { m.tube(0, 0, 0, 0.26, 0.238, 0.014, { seg: 28, bev: 0 }); });
      var r1 = K.own(ringGeo, 'gold', [0, LY, Z], null, { cast: false, visible: false, edge: false }), r2 = K.own(ringGeo, 'gold', [0, LY, Z], null, { cast: false, visible: false, edge: false });
      K.flush();
      function ring(n, f, col) {
        if (f <= 0 || f >= 1) { n.visible = false; return; }
        var s = 1 + 2.1 * eo(f);
        n.visible = true; n.scale[0] = n.scale[2] = s; n.alpha = 1 - f * f; lit(n, col || 'gold', 1 - f);
      }
      function pose(a, cc, cv, wv, lc, lv) {
        cage.rot[1] = a + K.cr;
        light(core, cc, cv);
        lit(wd, cv > 0.02 && wv > 0.02 ? 'gold' : 'steel', wv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, OFF, 0, 0, OFF, 0); ring(r1, 0); ring(r2, 0); } },
        fire: { dur: 1.9, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.08, 0.86)) * TAU, 'gold', k <= 0 ? 0 : seg(k, 0.04, 0.14), k <= 0 ? 0 : 0.85 * seg(k, 0.1, 0.24), k < 0.14 ? BLUE : GREEN, k <= 0 ? 0 : 1);
          ring(r1, seg(k, 0.14, 0.6)); ring(r2, seg(k, 0.4, 0.9));
        } },
        'double': { dur: 2.3, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.06, 0.9)) * TAU * 2, 'gold', k <= 0 ? 0 : seg(k, 0.04, 0.12) * (0.7 + 0.3 * blink(k, 6)), k <= 0 ? 0 : seg(k, 0.08, 0.2) * (0.6 + 0.4 * blink(k, 6)), k < 0.12 ? BLUE : GREEN, k <= 0 ? 0 : 1);
          ring(r1, k < 0.5 ? seg(k, 0.1, 0.44) : seg(k, 0.54, 0.9)); ring(r2, k < 0.6 ? seg(k, 0.26, 0.6) : seg(k, 0.66, 0.98));
        } },
        /* the campaign is over: two amber blinks, then the lantern goes dark */
        end: { dur: 1.5, run: function (k) {
          pose(k <= 0 ? 0 : -0.5 * ss(seg(k, 0.1, 0.4)) * (1 - ss(seg(k, 0.5, 0.9))), AMBER, k <= 0 ? 0 : k < 0.6 ? 0.9 * blink(seg(k, 0.06, 0.6), 2) : 0, 0, AMBER, k <= 0 ? 0 : 1);
          ring(r1, 0); ring(r2, 0);
        } },
        /* fires twice on one event: the second ring is red */
        twice: { dur: 2.0, run: function (k) {
          var bad = k >= 0.5;
          pose(k <= 0 ? 0 : ss(seg(k, 0.06, 0.46)) * TAU + (bad ? 0.2 * swing(seg(k, 0.5, 0.95), 4, 2.5) : 0), bad ? RED : 'gold', k <= 0 ? 0 : bad ? (k < 0.86 ? 0.5 + 0.5 * blink(k, 8) : 1) : seg(k, 0.04, 0.12), bad ? 0 : 0.85 * seg(k, 0.1, 0.2), bad ? RED : BLUE, k <= 0 ? 0 : 1);
          ring(r1, seg(k, 0.12, 0.48)); ring(r2, seg(k, 0.52, 0.92), RED);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.24), acts: K.wrap(acts), glow: K.glow,
        /* the cage turns slowly while the beacon waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.3); if (K.live) cage.rot[1] = c; } };
    }
  };

  /* -------------------------------------------------------------- notifier
     the notifier: a console with an out slot and two speech bubbles on
     stalks, one per target (student, parent) */
  PARTS.notifier = {
    size: [1.6, 1.8, 1.6],
    acts: ['rest', 'send', 'lapse', 'lapseL', 'lapseR'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var miss = opt.miss === 'right' || opt.miss === 2 ? 1 : 0, nm = opt.names || ['STUDENT', 'PARENT'], Z = -0.54, BY = 1.46, bub = [], chip = [], i;
      base(K, { label: lab(opt, 'NOTIFY') });
      /* console with a sloped top and the out slot */
      nv.slab(0, 0.5, Z, 0.56, 0.46, 0.34, 0.06, { bev: 0.03 });
      dk.box(0, 0.966, Z, 0.4, 0.012, 0.2, 0.004);
      st.box(0, 0.974, Z, 0.3, 0.008, 0.05, 0.002);
      [-1, 1].forEach(function (s) { br.bolt(s * 0.17, 0.974, Z + 0.07, 'y', 0.012); br.bolt(s * 0.17, 0.974, Z - 0.07, 'y', 0.012); });
      dk.box(0, 0.74, Z + 0.172, 0.36, 0.22, 0.008, 0.003);
      for (i = 0; i < 4; i++) st.box(0, 0.67 + i * 0.045, Z + 0.178, 0.26, 0.018, 0.006, 0);
      /* aerial behind the console */
      st.cyl(0, 1.3, Z - 0.12, 0.014, 0.7, { seg: 6, cap: 1 });
      br.ball(0, 1.66, Z - 0.12, 0.03, { seg: 8 });
      [0, 1].forEach(function (j) {
        var s = j ? 1 : -1, x = s * 0.42;
        /* stalk and its foot */
        dk.cyl(x, 0.525, Z, 0.1, 0.05, { seg: 12 });
        st.cyl(x, 0.9, Z, 0.03, 0.72, { seg: 8, cap: 0 });
        br.tube(x, 1.25, Z, 0.045, 0.03, 0.04, { seg: 10 });
        bub.push(K.own(cached('ntBub' + j, function (m) {
          m.at([0, 0, -0.04], [HALF, 0, 0], function (q) { q.slab(0, 0, 0, 0.5, 0.08, 0.36, 0.1, { bev: 0.02, bot: true }); });
          m.at([-s * 0.1, -0.18, 0], ZERO, function (q) { q.prism([[-0.06, 0.006], [0.06, 0.006], [-s * 0.07, -0.1]], 0.07); });
        }), 'paper', [x, BY, Z], null, { metal: 0, rough: 0.5 }));
        var w = word(nm[j], '', 8);
        dk.text(w, x, BY + 0.03, Z + 0.042, Math.min(0.085, 0.4 * 7 / Math.max(1, w.length * 6 - 1)));
        dk.box(x, BY - 0.07, Z + 0.042, 0.3, 0.016, 0.004, 0);
        chip.push(K.own(cached('ntChip', function (m) { m.box(0, 0, 0, 0.17, 0.11, 0.02, 0.006); m.box(0, 0.012, 0.012, 0.11, 0.012, 0.004, 0); m.box(-0.015, -0.02, 0.012, 0.08, 0.012, 0.004, 0); }), 'paper', [0, 1, Z], null, { cast: false, visible: false, glowColor: BLUE }));
      });
      K.flush();
      /* a chip leaves the slot and flies an arc to bubble j */
      function fly(j, f) {
        var n = chip[j], s = j ? 1 : -1;
        if (f <= 0 || f >= 1) { n.visible = false; return; }
        var e = ss(f);
        n.visible = true;
        n.pos[0] = s * 0.42 * e; n.pos[1] = 0.98 + (BY - 0.98) * e + 0.26 * Math.sin(e * PI); n.pos[2] = Z + 0.1 * Math.sin(e * PI) + 0.05 * e;
        n.rot[2] = -s * 0.5 * (1 - e);
        n.scale[0] = n.scale[1] = n.scale[2] = Math.max(0.001, Math.min(1, f * 5) * (1 - ss(seg(f, 0.84, 1))));
        shine(n, 0.5);
      }
      function pose(f0, f1, c0, v0, c1, v1, lc, lv) {
        fly(0, f0); fly(1, f1);
        lit(bub[0], v0 > 0.02 ? c0 : 'paper', v0); lit(bub[1], v1 > 0.02 ? c1 : 'paper', v1);
        K.status(lc, lv);
      }
      function lapse(m) {
        return { dur: 2.0, run: function (k) {
          var hit = k >= 0.5, av = hit ? (k < 0.86 ? 0.4 + 0.6 * blink(k, 8) : 0.9) : 0, gv = hit ? 0.75 : 0;
          pose(seg(k, 0.08, 0.5), seg(k, 0.14, 0.56), m ? GREEN : AMBER, k <= 0 ? 0 : m ? gv : av, m ? AMBER : GREEN, k < 0.56 ? 0 : m ? av : gv, hit ? AMBER : BLUE, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, GREEN, 0, GREEN, 0, OFF, 0); } },
        send: { dur: 1.8, run: function (k) {
          pose(seg(k, 0.08, 0.52), seg(k, 0.16, 0.6), GREEN, k < 0.5 ? 0 : 0.75 * eo(seg(k, 0.5, 0.62)), GREEN, k < 0.58 ? 0 : 0.75 * eo(seg(k, 0.58, 0.7)), k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        lapse: lapse(miss), lapseL: lapse(0), lapseR: lapse(1)
      };
      acts.rest.run(0);
      return { anchors: anchors(1.84), acts: K.wrap(acts), glow: K.glow, idle: function (t) { K.idle(t); } };
    }
  };

  /* ------------------------------------------------------------------- hub
     the CRM hub cabinet: a screen with the transaction log, and on top a
     card file of member records that turns */
  PARTS.hub = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'log', 'post', 'find', 'refuse'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var Z = -0.56, ZF = -0.38, FY = 1.74, N = 16, SX = -0.2, P = 0.1, RY0 = 1.19;
      base(K, { label: lab(opt, 'CRM HUB') });
      /* cabinet: body, plinth strip, screen bezel, service door with louvres and a handle */
      nv.slab(0, 0.5, Z, 1.34, 0.94, 0.36, 0.06, { bev: 0.03 });
      dk.box(0, 0.53, ZF + 0.004, 1.2, 0.05, 0.01, 0);
      dk.box(SX, 1.0, ZF + 0.006, 0.82, 0.66, 0.02, 0.01);
      st.box(SX, 1.0, ZF + 0.017, 0.74, 0.58, 0.004, 0);
      dk.box(SX, 1.0, ZF + 0.02, 0.7, 0.54, 0.004, 0);
      dk.box(0.44, 1.0, ZF + 0.006, 0.3, 0.66, 0.02, 0.01);
      for (i = 0; i < 5; i++) st.box(0.44, 0.8 + i * 0.05, ZF + 0.018, 0.2, 0.02, 0.006, 0);
      br.box(0.36, 1.18, ZF + 0.026, 0.03, 0.14, 0.02, 0.008);
      st.cyl(0.5, 1.2, ZF + 0.02, 0.03, 0.01, { ax: 'z', seg: 10, cap: 1 });
      [-1, 1].forEach(function (s) { br.bolt(s * 0.62, 1.38, ZF + 0.002, 'z', 0.014); br.bolt(s * 0.62, 0.62, ZF + 0.002, 'z', 0.014); });
      /* the log on the screen: four rows that move down, a new one that comes in on top */
      var rowsN = K.own(cached('hbRows', function (m) { [0.56, 0.4, 0.5, 0.34].forEach(function (w, j) { m.box(-0.31 + w / 2, -j * P, 0, w, 0.05, 0.004, 0); m.box(0.26, -j * P, 0, 0.1, 0.05, 0.004, 0); }); }), BLUE, [SX, RY0, ZF + 0.024], null, { cast: false, metal: 0, rough: 0.4 });
      var newN = K.own(cached('hbNew', function (m) { m.box(0.24, 0, 0, 0.48, 0.05, 0.004, 0); m.box(0.57, 0, 0, 0.1, 0.05, 0.004, 0); }), GREEN, [SX - 0.31, RY0, ZF + 0.024], null, { cast: false, visible: false, metal: 0, rough: 0.4 });
      /* the card file on top: two cradles, a spindle, discs and record cards */
      st.box(0, 1.455, Z, 1.1, 0.03, 0.3, 0.01, true);
      [-1, 1].forEach(function (s) {
        st.at([s * 0.47, 1.47, Z], [0, HALF, 0], function (m) { m.prism([[-0.13, 0], [0.13, 0], [0.05, 0.27], [-0.05, 0.27]], 0.05); });
        br.tube(s * 0.5, FY, Z, 0.06, 0.028, 0.03, { ax: 'x', seg: 12 });
      });
      st.cyl(0, FY, Z, 0.028, 1.04, { ax: 'x', seg: 8 });
      var file = K.grp([0, FY, Z]), fp = K.m('paper', file), fb = K.m('brass', file);
      [-1, 1].forEach(function (s) { fb.cyl(s * 0.4, 0, 0, 0.17, 0.03, { ax: 'x', seg: 18 }); });
      fb.cyl(0, 0, 0, 0.06, 0.78, { ax: 'x', seg: 10, cap: 0 });
      for (i = 1; i < N; i++) (function (a) { fp.at([0, 0, 0], [a, 0, 0], function (m) { m.box(0, 0.16, 0, 0.72, 0.2, 0.012, 0.003); }); })(i * TAU / N);
      var hi = K.own(cached('hbCard', function (m) { m.box(0, 0.17, 0, 0.74, 0.22, 0.014, 0.004); m.box(-0.2, 0.2, 0.009, 0.2, 0.05, 0.004, 0); m.box(0.1, 0.2, 0.009, 0.3, 0.02, 0.004, 0); m.box(0.06, 0.15, 0.009, 0.22, 0.02, 0.004, 0); }), 'gold', null, file, { glowColor: 'gold' });
      K.flush();
      var A0 = -0.5;   // at rest the gold record card stands toward the visitor
      function pose(a, hc, hv, sh, nw, rc, rv, lc, lv) {
        file.rot[0] = A0 + a + K.cr;
        lit(hi, hc, hv);
        rowsN.pos[1] = RY0 - sh * P; lit(rowsN, rc, rv);
        newN.visible = nw > 0.02; newN.scale[0] = Math.max(0.001, nw); shine(newN, 0.8);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 'gold', 0.1, 0, 0, BLUE, 0.4, OFF, 0); } },
        log: { dur: 1.1, run: function (k) { pose(0, 'gold', 0.1, k <= 0 ? 0 : ss(seg(k, 0.06, 0.4)), k <= 0 ? 0 : eo(seg(k, 0.3, 0.7)), BLUE, 0.4 + 0.3 * bump(k, 0.05, 0.6), k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        post: { dur: 1.7, run: function (k) { pose(k <= 0 ? 0 : -ss(seg(k, 0.06, 0.7)) * TAU, 'gold', k <= 0 ? 0.1 : 0.1 + 0.9 * eo(seg(k, 0.62, 0.8)), k <= 0 ? 0 : ss(seg(k, 0.5, 0.74)), k <= 0 ? 0 : eo(seg(k, 0.66, 0.9)), BLUE, 0.4 + 0.3 * bump(k, 0.5, 1), k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        find: { dur: 1.4, run: function (k) { pose(k <= 0 ? 0 : -ss(seg(k, 0.06, 0.72)) * TAU, k <= 0 ? 'gold' : BLUE, k <= 0 ? 0.1 : 0.3 + 0.7 * seg(k, 0.6, 0.76), 0, 0, BLUE, 0.4 + 0.4 * bump(k, 0.1, 0.9), k < 0.74 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        refuse: { dur: 1.5, run: function (k) {
          var bad = k >= 0.24;
          pose(k <= 0 ? 0 : -0.5 * ei(seg(k, 0.05, 0.24)) * (1 - ss(seg(k, 0.5, 0.8))) + 0.12 * swing(seg(k, 0.24, 0.8), 4, 3), 'gold', 0.1, 0, 0, bad ? RED : BLUE, bad ? (k < 0.85 ? 0.4 + 0.6 * blink(k, 8) : 0.9) : 0.4, bad ? RED : BLUE, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.12), acts: K.wrap(acts),
        /* as a hub the whole screen brightens when an event lands */
        glow: function (v) { K.glow(v); if (K.live) shine(rowsN, 0.4 + 0.6 * v); },
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.2); if (K.live) file.rot[0] = A0 + c; } };
    }
  };

  /* ================================ tokens ================================
     A token's origin is the middle of its underside. set(p) is given the
     token's own opt and, from the middle of a step's act on, what the steps
     so far have set ({ state: 'posted' }). 'none' is the plain token. */
  var STATE = { open: AMBER, parked: 'steel', posted: GREEN, cleared: BLUE, error: RED };
  var TABS = ['none', 'open', 'parked', 'posted', 'cleared', 'error'];
  function tab(n, state) {
    var c = STATE[state];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; n.glow = n.glowTo = c === 'steel' ? 0 : 0.55; }
  }
  function setter(opt, apply, more) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    if (more) more(opt);
    return function (p) {
      if (!p) return;
      if (more) more(p);
      if (p.state !== undefined) go(p.state);
    };
  }
  /* member card: a white card with a tier band, a chip and a star, a state dot */
  TOKENS.card = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.5, D = 0.32, T = 0.03, cur;
      K.own(cached('cdBody', function (m) { m.slab(0, 0, 0, W, T, D, 0.05, { bev: 0.007, seg: 3 }); }), 'paper');
      var band = K.own(cached('cdBand', function (m) {
        m.box(0, T + 0.002, -D / 2 + 0.07, W - 0.012, 0.004, 0.085, 0);
        m.box(-0.14, T + 0.005, 0.045, 0.1, 0.01, 0.075, 0.003);
        starFlat(m, 0.13, T, 0.045, 0.075, 0.003, 0.02);
        m.box(-0.05, T + 0.002, D / 2 - 0.035, 0.3, 0.004, 0.014, 0);
      }), 'navy', null, null, { cast: false });
      var st = K.own(cached('cdTab', function (m) { m.cyl(W / 2 - 0.055, T + 0.006, D / 2 - 0.05, 0.034, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      function tier(v) {
        v = TIERC[v] ? v : TIERC[opt.tier] ? opt.tier : '';
        if (v === cur) return;
        cur = v;
        band.color = v ? TIERC[v] : (opt.color || 'navy');
        band.metal = v ? 0.85 : undefined; band.rough = v ? 0.28 : undefined;
        band.glowColor = v ? TIERC[v] : 'gold'; shine(band, v && v !== 'bronze' ? 0.25 : 0);
      }
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }, function (p) { if ('tier' in p) tier(p.tier); else if (cur === undefined) tier(''); }) };
    }
  };
  /* star: a cut gold star on a coin foot */
  TOKENS.star = {
    states: ['none', 'posted', 'zero', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('tkStar', function (m) { m.cyl(0, 0.013, 0, 0.16, 0.026, { seg: 18, bev: 0.006 }); starFlat(m, 0, 0.026, 0, 0.215, 0.034, 0.1); }), 'gold');
      return { top: 0.45, set: setter(opt, function (s) {
        n.color = s === 'zero' ? 'steel' : s === 'error' ? RED : 'gold';
        n.glowColor = s === 'error' ? RED : 'gold';
        shine(n, s === 'posted' ? 0.7 : s === 'error' ? 0.5 : 0);
      }) };
    }
  };
  /* reward box: a navy box with a lid, a ribbon and a bow */
  TOKENS.box = {
    states: ['none', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('tkBox', function (m) { m.box(0, 0.11, 0, 0.3, 0.22, 0.3, 0.018); m.box(0, 0.245, 0, 0.33, 0.05, 0.33, 0.014); }), opt.color || 'navy');
      var rb = K.own(cached('tkRibbon', function (m) {
        m.box(0, 0.137, 0, 0.06, 0.274, 0.336, 0.004); m.box(0, 0.137, 0, 0.336, 0.274, 0.06, 0.004);
        [-1, 1].forEach(function (s) { m.at([s * 0.055, 0.3, 0], [0, 0, s * 0.6], function (q) { q.box(0, 0, 0, 0.12, 0.06, 0.06, 0.014); }); });
        m.ball(0, 0.285, 0, 0.03, { seg: 8 });
      }), 'brass', null, null, { glowColor: 'gold' });
      return { top: 0.62, set: setter(opt, function (s) {
        var bad = s === 'error';
        rb.color = bad ? RED : 'brass'; rb.glowColor = bad ? RED : 'gold';
        shine(rb, bad ? 0.55 : s === 'posted' ? 0.6 : 0);
      }) };
    }
  };
  /* message: a speech bubble lying flat, three lines of text, a state dot */
  TOKENS.message = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.46, D = 0.3, T = 0.04;
      K.own(cached('msBody', function (m) {
        m.slab(0, 0, -0.02, W, T, D, 0.08, { bev: 0.01, seg: 3 });
        m.at([-0.1, T / 2, D / 2 - 0.03], [-HALF, 0, 0], function (q) { q.prism([[-0.06, 0.01], [0.06, 0.01], [-0.08, -0.1]], T); });
      }), 'paper');
      K.own(cached('msInk', function (m) { [0.3, 0.24, 0.16].forEach(function (w, j) { m.box(-W / 2 + 0.07 + w / 2, T + 0.002, -0.11 + j * 0.065, w, 0.004, 0.022, 0); }); }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('msTab', function (m) { m.cyl(W / 2 - 0.07, T + 0.006, 0.06, 0.036, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* sheet: the import file, a spreadsheet with a header row and a grid */
  TOKENS.sheet = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.5, D = 0.38, T = 0.032, ext = word(opt.ext, 'XLSX', 4);
      K.own(cached('shtBody', function (m) {
        m.at([0, 0.008, 0], [0, -0.06, 0], function (q) { q.box(0, 0, 0, W, 0.014, D, 0.004); });
        m.box(0, 0.023, 0, W, 0.018, D, 0.005);
      }), 'paper');
      K.own(cached('shtInk' + ext, function (m) {
        var y = T + 0.002, j;
        m.box(0, y, -D / 2 + 0.05, W - 0.04, 0.004, 0.06, 0);
        for (j = 0; j < 5; j++) m.box(0, y, -D / 2 + 0.115 + j * 0.045, W - 0.04, 0.004, 0.008, 0);
        for (j = 0; j < 6; j++) m.box(-W / 2 + 0.02 + j * (W - 0.04) / 5, y, -0.01, 0.008, 0.004, 0.21, 0);
        m.text(ext, -0.06, y + 0.002, D / 2 - 0.045, 0.055, { rot: [-HALF, 0, 0] });
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('shtTab', function (m) { m.box(W / 2 - 0.07, T + 0.006, D / 2 - 0.045, 0.09, 0.008, 0.05, 0); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };

  /* ================================ tracks ================================
     The runtime hands a conveyor one polyline per pair of stations: the out
     anchor of one, the scene's waypoints if it has any, the in anchor of the
     next. One straight run per pair of points; at a waypoint the two runs are
     cut back and a turn unit carries the token round the corner. */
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
  /* belt: the slat conveyor of the taxline world, so the two worlds join without a seam */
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
  /* lane: a counter lane, a polished guide with a line of light chevrons that run along it */
  TRACKS.lane = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), speed = opt.speed == null ? 0.5 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, st, h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        var n = Math.max(1, Math.round(h.len / 0.3)), P = h.len / n, g = K.grp(), ch = K.m('signal', g, { cast: false, glowColor: 'signal', metal: 0, rough: 0.4 });
        st.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.03, 0, h.len, 0.04, 0.5, 0.01, true);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, 0.0, s * 0.27, h.len, 0.07, 0.03, 0.012, true); });
        });
        dk.at(h.a, h.rot, function (m) { m.box(h.len / 2, -0.075, 0, h.len - 0.04, 0.05, 0.36, 0.01); m.box(h.len / 2, -0.008, 0, h.len - 0.02, 0.006, 0.12, 0); });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
        ch.at(h.a, h.rot, function (m) { for (var j = 0; j < n - 0.5; j++) m.at([0.04 + j * P, -0.004, 0], [-HALF, 0, 0], function (q) { q.prism([[0, 0.05], [0.07, 0], [0, -0.05]], 0.004, { rim: false }); }); });
        runs.push({ g: g, dir: h.dir, P: P, n: ch });
      });
      K.flush();
      runs.forEach(function (r) { shine(r.n.node, 0.7); });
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
  /* a hall floor: a dark plate with a steel inlay line, a pad under every station and a brass star set
     into each corner */
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.34, { seg: 5, bev: 0.035 });
    [-1, 1].forEach(function (s) {
      st.box(cx, 0.002, cz + s * (d / 2 - 0.2), w - 1.3, 0.006, 0.022, 0);
      st.box(cx + s * (w / 2 - 0.2), 0.002, cz, 0.022, 0.006, d - 1.3, 0);
      [-1, 1].forEach(function (q) { starFlat(br, cx + s * (w / 2 - 0.34), 0, cz + q * (d / 2 - 0.34), 0.2, 0.004, 0.03); });
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
    });
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('academy', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
