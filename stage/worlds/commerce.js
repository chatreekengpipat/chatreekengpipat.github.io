/* stage/worlds/commerce.js : world "commerce" for CKStage 1.1
   The warehouse side of a procure-to-pay plant: a receiving dock with its truck,
   a goods-receipt gate, a pallet rack, a stock column, a three-way-match desk, a
   supplier portal kiosk, a bank and a two-level approval press, with cartons,
   pallets, purchase orders, invoices and coins on a roller conveyor.
   Loaded when a scene lists world: ['commerce', ...]. Mixes with `ledger` (a table
   as the system of record) and the `movers` kit (arm, gantry, controller).

   CATALOGUE (written from the code; triangles and draw calls measured in the gallery,
   ?world=commerce, 1288 wide)

   FRAME   station-local: x = flow (in at -0.8, out at +0.8), y up, z toward the camera.
           deck 0.6. Every part stands on the same platform: levelling feet, a cast
           body (top y 0.5, z -0.76 to 0.5), the roller channel the product rides
           through, a status beacon on the front right corner, a light band round the
           foot and an engraved plate on the front face. For |x| >= 0.54 and |z| <= 0.3
           nothing stands higher than 0.7, so belts, arms and gantries reach the docks.
           Mechanisms stand behind the channel (z < -0.34).
   ANCHORS in [-0.8, 0.6, 0], work [0, 0.6, 0], out [0.8, 0.6, 0], top [0, T, 0]
           (T is given per part below).
   COMMON  opt.label, else opt.name: the engraved plate, at most 10 characters
           ('' = no plate). Every part has `rest` (0.6 s, the pose it is built in) and
           glow(v) (the foot band lights up). An act is a pure function of its progress
           k; run(0) is the rest pose; the end pose stays until the next act.
           Beacon: blue while working, green accepted, amber waiting, red refused.

   PART dock      size [1.6, 2.2, 1.6]   top 2.2   3878 triangles, 11 draw calls
     Sees: a dock leveller wall with yellow door guides, a navy header with a sign
       plate, a slatted roller door, a bay traffic light and a box truck with cartons
       on its bed. The truck stands BEHIND the station on the bed's apron: with it the
       part measures 1.60 x 2.13 x 2.47 (z down to -1.95 parked away, -1.61 docked).
       `size` is the station footprint, so the gallery flags "larger than size". Keep
       1.4 of floor free behind a dock (the bed draws an apron there).
     acts: receive 2.6 s (the truck backs in, the bay light turns green, the door
       rolls up and stays up: cartons show), refuse 2.6 s (the truck backs in, the
       door starts up, stops, comes down, the light blinks red, the truck leaves).
     opt: sign (header plate, default 'BAY 01', at most 8 characters).
     idle: the truck's engine trembles, the bay light breathes red (bay closed).

   PART gate      size [1.6, 2.2, 1.6]   top 2.2   2444 triangles, 8 draw calls
     Sees: a portal over the channel, a count display on the beam with a bar and a
       tick at "ordered", a light curtain between the posts and a red boom.
     acts: scan 1.8 s (the curtain sweeps twice, the bar fills exactly to the tick,
       green: received = ordered), partial 1.9 s (the bar stops short of the tick,
       amber: a short delivery is accepted), block 1.7 s (the bar runs past the tick,
       the boom drops across the channel, red: the receipt is refused).
     opt: unit (word on the display, default 'QTY', at most 5 characters).
     idle: a faint standby curtain drifts across the opening.

   PART rack      size [1.6, 2.1, 1.6]   top 2.1   2870 triangles, 10 draw calls
     Sees: a pallet rack of navy uprights and yellow beams, three levels with
       cartons and two totes, one bay empty, and a stacker mast with a lift table.
     acts: store 2.6 s (a carton comes up on the table, the mast runs to the empty
       bay, the table reaches in and leaves it there), full 2.4 s (the same trip to
       a bay that is taken: the table stops at its mouth, shakes and brings the
       carton back, amber), count 2.6 s (a cycle count: the mast sweeps the columns
       while the lit table runs up and down every bay).
     idle: the lift table breathes just above its low stop.

   PART stock     size [1.6, 2.15, 1.6]  top 2.15  3616 triangles, 10 draw calls
     Sees: a glass column with a coloured fill, a graduated staff, a yellow ring and
       pointer at the reorder point, a brass ring and pointer at the maximum, a scan
       ring and a beacon on the cap.
     acts: fill 1.8 s (the level rises to between the marks, green), drop 2.0 s (the
       level falls under the reorder mark, the fill turns amber, the cap beacon
       flashes), over 1.8 s (the level climbs past the maximum mark, amber), count
       2.2 s (the scan ring travels up the column and back).
     opt: marks (two plate words, default ['ROP', 'MAX'], at most 4 characters each).
       The marks stand at 30% and 80% of the column: a picture, not a measurement.
     idle: the level trembles.

   PART match     size [1.6, 2.1, 1.6]   top 2.1   3476 triangles, 9 draw calls
     Sees: a desk frame with three trays on runners, one above the other (navy,
       kraft, paper), each with a ring in its floor, tag plates beside them and a
       brass pin in the header above the rings.
     acts: match 2.2 s (the three trays slide into line one after the other, the pin
       drops through all three rings, the trays glow green), mismatch 2.2 s (the
       two upper trays line up, the lowest stops out of line, the pin comes down,
       lands and bounces, that tray glows red), park 1.9 s (the upper and the
       lowest tray line up, the middle tray has not come, the pin only nods, the
       lowest tray glows amber: waiting).
     opt: tags (three plate words from the top tray down, default ['PO', 'GR',
       'INV'], at most 4 characters each).
     idle: the middle tray drifts on its runner.

   PART kiosk     size [1.6, 2.1, 1.6]   top 2.08  2864 triangles, 9 draw calls
     Sees: a navy pedestal with a keypad, a tilted screen with text rows, a paper
       slot and an antenna with a signal ring.
     acts: send 1.8 s (the rows fill in, two signal rings leave the antenna, green),
       issue 1.8 s (a sheet feeds out of the slot: a document comes in from the
       other party), deny 1.5 s (the screen turns red and blinks).
     idle: the screen breathes.

   PART bank      size [1.6, 1.9, 1.6]   top 1.9   3876 triangles, 9 draw calls
     Sees: a small vault: navy body, steel pediment, brass pilasters, a round door
       with a brass hand wheel, a pay-out chute with a light bar.
     acts: pay 1.9 s (the wheel turns, a gold coin drops down the chute, the bar
       turns green), hold 1.7 s (the wheel turns a little and sticks, the bar turns
       red: payment blocked).
     idle: the hand wheel creeps.

   PART approve   size [1.6, 2.05, 1.6]  top 2.1   3584 triangles, 9 draw calls
     Sees: a twin stamping press: a navy head with two cylinders, two brass rams,
       a lamp and a plate for each level.
     acts: level1 1.5 s (the left ram stamps, its lamp turns green), level2 1.5 s
       (the right ram stamps; the left lamp stays green: use it after level1), both
       2.6 s (left, then right), reject 1.5 s (the left ram starts, stops short,
       shudders and goes back; its lamp blinks red and stays red).
     opt: levels (two plate words, default ['LEVEL 1', 'LEVEL 2'], at most 9
       characters each).
     idle: the rams breathe out of step.

   TOKENS  origin = the middle of the underside. States for carton, pallet, po and
           invoice: none, open (amber seal), parked (grey), posted (green), cleared
           (blue), error (red); a round seal on top shows the state.
     carton    0.37 x 0.28 x 0.31, top 0.62, 328 triangles, 3 draw calls. A taped
               kraft carton with a shipping label.
     pallet    0.56 x 0.28 x 0.44, top 0.64, 824 triangles, 4 draw calls. A wooden
               pallet with four strapped cartons. Give an arm grip 0.5.
     po        0.52 x 0.05 x 0.39, top 0.45, 462 triangles, 3 draw calls. A printed
               sheet on a second, turned sheet. opt: word (heading, default 'PO',
               at most 3 characters), color (ink, default navy).
     invoice   0.40 x 0.05 x 0.48, top 0.45, 482 triangles, 3 draw calls. A tear-off
               slip with a cut corner. opt: word (default 'INV'), color (ink).
     coin      0.32 x 0.13 x 0.32, top 0.5, 800 triangles, 1 draw call. Three gold
               coins. States: none, cleared (glows), zero (steel: nothing to pay).

   TRACKS
     belt   lift 0. A roller conveyor: dark side frames on legs, bright rollers that
            run. One straight run between two points (2 draw calls a run); at a
            waypoint the runs meet on a ball-table turn unit. opt: speed (roller
            speed, default 0.32, 0 = still).
     air    lift 0.9. No geometry: the token flies an arc. For a document that is
            relayed, not carried.

   BED     A dark warehouse floor with a yellow border line and a pale pad under each
           station; aisle dashes on the centre line when no station stands within
           1.2 of it; behind every station whose part is `dock`, an apron with wheel
           guides and chevrons. It reaches 1.3 beyond the outermost station centres
           in x, 1.7 in z, 0.8 beyond every track waypoint, and round each apron.

   BUDGET  Ten stations of this world with two arms and nine conveyor runs draw 129
           to 139 calls and 42,500 to 44,200 triangles (scene project1, measured).
   COLOURS SAP3D names, plus kraft, wood, safety yellow and tape as RGB. The platform
           and plates use no brass, so only stock, match, bank and approve pay for a
           brass mesh. */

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
  /* own colours of this world: kraft board, pallet wood, safety yellow, packing tape. Like the lamps they are
     not page tokens: cardboard is cardboard in both themes. */
  var CARD = [0.74, 0.56, 0.36], WOOD = [0.82, 0.68, 0.48], SAFE = [0.98, 0.74, 0.1], TAPE = [0.95, 0.9, 0.78];
  var MATT = { rough: 0.8, metal: 0 };
  function names(base, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(base + i); return o; }

  /* The platform every station stands on: levelling feet, kick, cast body, the roller channel the product
     rides through at DECK height, a beacon on a front corner and an engraved plate. Mechanisms mount on the
     body top (y 0.5) behind the channel (z < -0.34). */
  function base(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), i, x;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.13), fz = zc + c[1] * (d / 2 - 0.13);
      dk.cyl(fx, 0.02, fz, 0.075, 0.04, { seg: 6, cap: 1 });
      st.cyl(fx, 0.07, fz, 0.026, 0.07, { seg: 6, cap: 0 });
    });
    dk.box(0, 0.125, zc, w - 0.1, 0.07, d - 0.1, 0);
    st.slab(0, 0.16, zc, w, 0.34, d, 0.07, { bev: 0.03 });
    /* channel: tray, half-sunk rollers, guide rails */
    dk.box(0, 0.525, 0, 1.6, 0.07, 0.68, 0.012);
    for (x = -0.72; x < 0.74; x += 0.16) st.cyl(x, 0.57, 0, 0.03, 0.56, { ax: 'z', seg: 8, cap: 0 });
    [-1, 1].forEach(function (s) {
      st.box(0, 0.605, s * 0.31, 1.6, 0.09, 0.035, 0.01, true);
      for (i = -1; i <= 1; i++) dk.bolt(i * 0.6, 0.655, s * 0.31, 'y', 0.013);
    });
    /* front face: louvres, plate */
    for (i = 0; i < 5; i++) dk.box(-0.6 + i * 0.05, 0.33, z1 + 0.002, 0.022, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.33, z1, 0.84, 0.2);
    /* control pod and beacon on the front right corner */
    dk.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    st.cyl(0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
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
  /* engraved plate on a face that looks along +z: dark plate, pale lettering, four rivets. The platform and
     the plates use no brass, so a part pays for a brass mesh only when its own mechanism has brass in it. */
  function plate(K, txt, x, y, z, w, h, max, parent) {
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark', parent).box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel', parent).text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('steel', parent).bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* the engraved plate: opt.label, then opt.name, the part's own word when none is given, '' for no plate */
  function lab(opt, word) { return opt.label != null ? opt.label : opt.name != null ? opt.name : word; }
  function anchors(top) { return { 'in': [-0.8, DECK, 0], work: [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }
  /* a kraft carton with a tape strip, origin = middle of the underside (tape goes to another mesh) */
  function carton(m, tp, x, y, z, w, h, d) {
    m.box(x, y + h / 2, z, w, h, d, 0.012);
    if (tp) tp.box(x, y + h + 0.001, z, w * 0.22, 0.004, d + 0.004, 0);
  }

  /* ------------------------------------------------------------------ dock */
  /* the hero part of this world. size is the footprint of the station; the truck stands behind it on the
     apron and reaches back to z = -1.95 (-1.61 when it is docked) */
  PARTS.dock = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'receive', 'refuse'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy'), sf = K.m(SAFE);
      var WZ = -0.56, AWAY = 0.34, lampI = 0, lampA = 0, lampC = RED;
      base(K, { label: lab(opt, 'DOCK') });
      /* the dock wall: two pillars, yellow door guides, rubber bumpers, a header with the bay sign */
      [-1, 1].forEach(function (s) {
        st.box(s * 0.6, 1.07, WZ, 0.3, 1.14, 0.14, 0.02);
        sf.box(s * 0.47, 1.06, WZ + 0.075, 0.04, 1.1, 0.024, 0.005);
        sf.box(s * 0.6, 0.56, WZ + 0.075, 0.2, 0.1, 0.02, 0.004);
        dk.box(s * 0.6, 0.82, WZ - 0.1, 0.16, 0.3, 0.06, 0.015);
        dk.bolt(s * 0.66, 0.74, WZ + 0.072, 'z', 0.016); dk.bolt(s * 0.66, 1.52, WZ + 0.072, 'z', 0.016);
      });
      nv.box(0, 1.87, WZ, 1.5, 0.46, 0.2, 0.03);
      st.box(0, 2.115, WZ, 1.54, 0.03, 0.24, 0.008, true);
      plate(K, opt.sign == null ? 'BAY 01' : opt.sign, 0, 1.88, WZ + 0.1, 0.84, 0.22, 8);
      /* the leveller lip between the truck floor and the channel */
      st.box(0, 0.592, -0.42, 0.84, 0.018, 0.17, 0.004, true);
      sf.box(0, 0.603, -0.345, 0.84, 0.006, 0.02, 0);
      /* the bay light beside the door: red until a truck is docked */
      dk.box(0.6, 1.3, WZ + 0.075, 0.13, 0.22, 0.02, 0.006);
      var bay = K.lamp(0.6, 1.3, WZ + 0.088, 0.045, 'z');
      /* roller door: one slatted curtain that rolls up into the header */
      var door = K.own(cached('dockDoor', function (m) {
        for (var i = 0; i < 8; i++) m.box(0, -0.07 - i * 0.1375, 0, 0.9, 0.122, 0.03, 0.012);
        m.box(0, -1.085, 0.012, 0.92, 0.05, 0.05, 0.012);
      }), 'steel', [0, 1.62, WZ]);
      /* the truck: the open rear of a box body backed up to the door, cartons inside */
      var tg = K.grp(), tp = K.m('paper', tg), td = K.m('steelDark', tg), tc = K.m(CARD, tg, MATT);
      tp.box(0, 0.575, -1.14, 1.2, 0.05, 0.92, 0.008);
      tp.box(0, 1.79, -1.14, 1.26, 0.05, 0.94, 0.016);
      [-1, 1].forEach(function (s) {
        tp.box(s * 0.6, 1.18, -1.14, 0.04, 1.2, 0.92, 0.008);
        tp.box(s * 0.645, 1.18, -0.96, 0.022, 1.14, 0.5, 0.006);          // rear door folded back along the side
        td.box(s * 0.6, 1.18, -0.69, 0.07, 1.26, 0.035, 0.008);
        td.cyl(s * 0.5, 0.24, -1.3, 0.24, 0.2, { ax: 'x', seg: 16, bev: 0.03 });
        td.box(s * 0.5, 0.5, -1.3, 0.22, 0.03, 0.6, 0.008);
        td.box(s * 0.52, 0.47, -0.71, 0.12, 0.07, 0.02, 0.004);
      });
      tp.box(0, 1.18, -1.59, 1.2, 1.2, 0.03, 0.008);
      td.box(0, 1.8, -0.69, 1.26, 0.07, 0.035, 0.008);
      td.box(0, 0.47, -1.14, 0.5, 0.12, 0.9, 0.012);
      td.box(0, 0.42, -0.7, 1.22, 0.08, 0.05, 0.012);
      td.cyl(0, 0.24, -1.3, 0.05, 1.0, { ax: 'x', seg: 8, cap: 0 });
      carton(tc, null, -0.3, 0.6, -0.98, 0.4, 0.34, 0.36); carton(tc, null, 0.19, 0.6, -0.98, 0.44, 0.3, 0.36);
      carton(tc, null, -0.27, 0.94, -1.0, 0.36, 0.28, 0.34); carton(tc, null, 0.2, 0.9, -1.0, 0.36, 0.3, 0.34);
      carton(tc, null, -0.02, 1.22, -1.03, 0.42, 0.24, 0.3); carton(tc, null, 0, 0.6, -1.37, 1.04, 0.86, 0.32);
      K.flush();
      function bayLamp() { var v = Math.max(lampA, lampI); light(bay, lampA > 0 ? lampC : RED, v); }
      function pose(tz, open, bc, bv, lc, lv) {
        tg.pos[2] = -AWAY * (1 - tz); tg.pos[1] = 0;
        door.scale[1] = 1 - 0.9 * cl(open);
        lampC = bc; lampA = bv; bayLamp();
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, RED, 0, OFF, 0); } },
        /* the truck backs in, the bay light turns green, the door rolls up and stays up */
        receive: { dur: 2.6, run: function (k) {
          var tz = k <= 0 ? 0 : eo(seg(k, 0.04, 0.36)) - 0.05 * bump(k, 0.36, 0.48);
          pose(tz, k <= 0 ? 0 : ss(seg(k, 0.4, 0.76)), k < 0.38 ? RED : GREEN, k <= 0 ? 0 : 1, k < 0.76 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the truck backs in, the door starts up, stops, comes down again and the truck is sent away */
        refuse: { dur: 2.6, run: function (k) {
          var tz = k <= 0 ? 0 : eo(seg(k, 0.04, 0.3)) - ss(seg(k, 0.74, 0.98));
          var op = k <= 0 ? 0 : 0.42 * (ss(seg(k, 0.3, 0.44)) - ss(seg(k, 0.56, 0.7))) + 0.03 * swing(seg(k, 0.44, 0.56), 3, 2);
          pose(tz, op, RED, k <= 0 ? 0 : k < 0.44 ? 0.5 : k < 0.9 ? blink(k, 9) : 1, k < 0.44 ? BLUE : RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.2), acts: K.wrap(acts), glow: K.glow,
        /* the waiting truck idles on its springs and the bay light breathes red */
        idle: function (t) { K.idle(t); if (K.live) { tg.pos[1] = 0.004 * Math.sin(t * 7 + K.ph); lampI = 0.3 + 0.12 * Math.sin(t * 1.3 + K.ph); } else lampI = 0; bayLamp(); } };
    }
  };

  /* ------------------------------------------------------------------ gate */
  PARTS.gate = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'scan', 'partial', 'block'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy');
      var SLOT = 0.6, TICK = 5 / 6, BX = -0.3, i;
      base(K, { label: lab(opt, 'GOODS IN') });
      /* the portal: a post behind and a post in front of the channel, a beam across, scanner heads looking in */
      [[-0.47, 0.14], [0.425, 0.11]].forEach(function (p, j) {
        st.box(0, 1.08, p[0], 0.17, 1.16, p[1], 0.03);
        dk.box(0, 0.54, p[0], 0.26, 0.08, p[1] + 0.05, 0.012);
        var zi = p[0] + (j ? -1 : 1) * (p[1] / 2 + 0.018);
        dk.box(0, 1.14, zi, 0.11, 0.56, 0.036, 0.01);
        for (i = 0; i < 3; i++) st.cyl(0, 0.94 + i * 0.2, zi + (j ? -0.02 : 0.02), 0.026, 0.012, { ax: j ? '-z' : 'z', seg: 10, cap: 1 });
        [-1, 1].forEach(function (s) { st.bolt(s * 0.105, 0.585, p[0], 'y', 0.014); });
      });
      nv.box(0, 1.725, -0.02, 0.26, 0.15, 1.1, 0.04);
      /* the count display on the beam: a bar that fills up to the ordered quantity (the tick) */
      st.box(0, 1.83, 0, 0.14, 0.08, 0.08, 0.012);
      nv.box(0, 2.0, 0, 0.8, 0.3, 0.1, 0.025);
      dk.box(0, 2.0, 0.051, 0.7, 0.21, 0.006, 0.002);
      st.box(0, 1.955, 0.055, SLOT + 0.03, 0.012, 0.004, 0);
      st.text(opt.unit == null ? 'QTY' : String(opt.unit).slice(0, 5), -0.3, 2.068, 0.0545, 0.042, { align: 'l' });
      st.box(BX + SLOT * TICK, 1.99, 0.056, 0.014, 0.1, 0.006, 0);
      var bar = K.own(cached('gateBar', function (m) { m.box(0.5, 0, 0, 1, 0.062, 0.006, 0); }), BLUE, [BX, 1.992, 0.056], null, { cast: false });
      /* the light curtain between the two heads */
      var cur = K.own(cached('gateCurtain', function (m) { m.box(0, 0, 0, 0.012, 1.0, 0.72, 0); }), BLUE, [0, 1.15, -0.02], null, { cast: false, alpha: 0.3 });
      /* the barrier: a boom on the back post, upright while the gate is open */
      dk.box(0.15, 1.1, -0.47, 0.14, 0.13, 0.12, 0.015);
      var bg = K.grp([0.22, 1.1, -0.47]), bm = K.m(RED, bg);
      bm.box(0, 0, 0.46, 0.05, 0.055, 0.96, 0.012);
      bm.cyl(0, 0, 0, 0.055, 0.07, { ax: 'x', seg: 12 });
      K.flush();
      function pose(cx, cv, len, bc, up, lc, lv) {
        cur.visible = cv > 0.01; cur.pos[0] = cx; shine(cur, cv);
        bar.visible = len > 0.004; bar.scale[0] = Math.max(0.004, len * SLOT); bar.color = bc; bar.glowColor = bc; shine(bar, len > 0.004 ? 0.75 : 0);
        bg.rot[0] = -HALF * up;
        shine(bm.node, up < 0.5 ? 0.6 : 0);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, BLUE, 1, OFF, 0); } },
        /* the curtain sweeps twice, the bar fills exactly to the tick: received = ordered */
        scan: { dur: 1.8, run: function (k) {
          var u = seg(k, 0.05, 0.75);
          pose(0.34 * Math.sin(u * TAU), k <= 0 ? 0 : 0.8 * (1 - seg(k, 0.75, 0.9)), k <= 0 ? 0 : TICK * ss(seg(k, 0.1, 0.7)), k < 0.72 ? BLUE : GREEN, 1, k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the bar stops short of the tick: fewer than ordered, amber */
        partial: { dur: 1.9, run: function (k) {
          var u = seg(k, 0.05, 0.6);
          pose(0.34 * Math.sin(u * TAU), k <= 0 ? 0 : 0.8 * (1 - seg(k, 0.6, 0.78)), k <= 0 ? 0 : TICK * (0.8 * ss(seg(k, 0.1, 0.56)) + 0.03 * swing(seg(k, 0.56, 0.9), 3, 3)), k < 0.58 ? BLUE : AMBER, 1, k < 0.58 ? BLUE : AMBER, k <= 0 ? 0 : 1);
        } },
        /* the bar runs past the tick, the boom drops across the line, red */
        block: { dur: 1.7, run: function (k) {
          var dn = k <= 0 ? 0 : back(seg(k, 0.44, 0.66));
          pose(0.34 * Math.sin(seg(k, 0.05, 0.4) * PI), k <= 0 ? 0 : 0.8 * (1 - seg(k, 0.4, 0.5)), k <= 0 ? 0 : ss(seg(k, 0.08, 0.42)), k < 0.42 ? BLUE : RED, 1 - dn, k < 0.42 ? BLUE : RED, k <= 0 ? 0 : k < 0.42 ? 1 : k < 0.86 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.2), acts: K.wrap(acts), glow: K.glow,
        /* a faint standby curtain drifts across the opening while the gate waits */
        idle: function (t) { K.idle(t); if (K.live) { cur.visible = true; cur.pos[0] = 0.3 * Math.sin(t * 0.8 + K.ph); shine(cur, 0.18); } } };
    }
  };

  /* ------------------------------------------------------------------ rack */
  PARTS.rack = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'store', 'full', 'count'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy'), sf = K.m(SAFE), cd = K.m(CARD, null, MATT);
      var ZF = -0.5, ZB = -0.79, ZS = (ZF + ZB) / 2, MZ = -0.385, COL = [-0.44, 0, 0.44], LV = [0.5, 1.015, 1.475], LOW = 0.67, i;
      base(K, { label: lab(opt, 'RACK') });
      /* frame: four navy uprights with bracing, yellow beams, wire decks */
      [-1, 1].forEach(function (s) {
        [ZF, ZB].forEach(function (z) { nv.box(s * 0.69, 1.26, z, 0.055, 1.52, 0.05, 0.01); st.box(s * 0.69, 0.508, z, 0.11, 0.016, 0.1, 0.003); });
        for (i = 0; i < 3; i++) nv.rod([s * 0.69, 0.58 + i * 0.46, i % 2 ? ZB : ZF], [s * 0.69, 1.02 + i * 0.46, i % 2 ? ZF : ZB], 0.022);
      });
      [0.96, 1.42, 1.9].forEach(function (y, j) {
        [ZF, ZB].forEach(function (z) { sf.box(0, y, z, 1.33, 0.075, 0.036, 0.008); });
        if (j < 2) dk.box(0, y + 0.045, ZS, 1.3, 0.016, 0.27, 0);
      });
      /* what is already on the shelves: cartons and two navy totes. One bay is empty (level 2, right) */
      carton(cd, null, COL[0], LV[0], ZS, 0.36, 0.3, 0.25); carton(cd, null, COL[1], LV[0], ZS, 0.38, 0.36, 0.25);
      carton(cd, null, COL[0], LV[1], ZS, 0.34, 0.27, 0.25);
      carton(cd, null, COL[1] - 0.02, LV[1], ZS, 0.32, 0.16, 0.24); carton(cd, null, COL[1] + 0.02, LV[1] + 0.16, ZS, 0.26, 0.14, 0.22);
      carton(cd, null, COL[0], LV[2], ZS, 0.36, 0.28, 0.25); carton(cd, null, COL[2], LV[2], ZS, 0.3, 0.3, 0.25);
      [[COL[2], LV[0]], [COL[1], LV[2]]].forEach(function (p) {
        nv.box(p[0], p[1] + 0.11, ZS, 0.36, 0.22, 0.25, 0.02);
        dk.box(p[0], p[1] + 0.222, ZS, 0.3, 0.006, 0.19, 0);
        st.box(p[0], p[1] + 0.12, ZS + 0.127, 0.16, 0.07, 0.006, 0.002);
      });
      /* the stacker: a mast on a floor rail in front of the rack, a yellow lift table that reaches into a bay */
      dk.box(0, 0.515, MZ, 1.36, 0.03, 0.075, 0.006);
      var mg = K.grp(), mm = K.m('steel', mg);
      mm.box(0, 1.24, MZ, 0.07, 1.4, 0.06, 0.014);
      mm.box(0, 0.565, MZ, 0.24, 0.07, 0.11, 0.014);
      mm.box(0, 1.96, MZ, 0.13, 0.05, 0.1, 0.012);
      var table = K.own(cached('rackTable', function (m) {
        m.box(0, 0.008, 0, 0.3, 0.016, 0.26, 0.004);
        [-1, 1].forEach(function (s) { m.box(s * 0.142, 0.03, 0, 0.016, 0.044, 0.26, 0.004); });
        m.box(0, 0.03, 0.122, 0.3, 0.044, 0.016, 0.004);
      }), SAFE, [0, LOW, MZ + 0.05], mg);
      var load = K.own(cached('rackLoad', function (m) { m.box(0, 0.12, 0, 0.28, 0.24, 0.22, 0.012); }), CARD, [0, 0, 0], null, MATT);
      K.flush();
      /* x = mast, y = table height, ext = table reach (minus = into the rack), c = 0 no carton, 1 on the table, 2 in the bay */
      function pose(x, y, ext, c, grow, bay, hot, lc, lv) {
        mg.pos[0] = x; table.pos[1] = y; table.pos[2] = MZ + 0.05 + ext;
        load.visible = c > 0 && grow > 0.02;
        if (c === 2) { load.pos[0] = COL[bay[0]]; load.pos[1] = LV[bay[1]]; load.pos[2] = ZS; }
        else { load.pos[0] = x; load.pos[1] = y + 0.018; load.pos[2] = MZ + 0.05 + ext; }
        load.scale[0] = load.scale[1] = load.scale[2] = Math.max(0.02, grow);
        table.glowColor = BLUE; shine(table, hot);
        K.status(lc, lv);
      }
      var S = [2, 1], F = [0, 1], IN = ZS - MZ - 0.05;
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, LOW, 0, 0, 0, S, 0, OFF, 0); } },
        /* a carton comes up on the table, the mast runs to the empty bay, the table reaches in and leaves it there */
        store: { dur: 2.6, run: function (k) {
          var go = ss(seg(k, 0.12, 0.42)), home = ss(seg(k, 0.78, 1)), set = k >= 0.62;
          pose(COL[S[0]] * (go - home), LOW + (LV[S[1]] + 0.03 - LOW) * (go - home) - 0.028 * ss(seg(k, 0.56, 0.62)), IN * (ss(seg(k, 0.42, 0.56)) - ss(seg(k, 0.64, 0.76))),
            k <= 0 ? 0 : set ? 2 : 1, back(seg(k, 0.02, 0.12)), S, 0, k < 0.62 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the same trip to a bay that is taken: the table stops at its mouth, shakes and brings the carton back, amber */
        full: { dur: 2.4, run: function (k) {
          var go = ss(seg(k, 0.12, 0.42)), home = ss(seg(k, 0.72, 0.98));
          pose(COL[F[0]] * (go - home), LOW + (LV[F[1]] + 0.03 - LOW) * (go - home), IN * (0.34 * (ss(seg(k, 0.42, 0.52)) - ss(seg(k, 0.62, 0.7))) + 0.05 * swing(seg(k, 0.52, 0.64), 3, 2)),
            k <= 0 ? 0 : 1, back(seg(k, 0.02, 0.12)), F, 0, k < 0.52 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.52 ? 1 : k < 0.8 ? blink(k, 8) : 1);
        } },
        /* a cycle count: the mast sweeps the three columns while the lit table runs up and down every bay */
        count: { dur: 2.6, run: function (k) {
          var u = seg(k, 0.04, 0.94);
          pose(k <= 0 ? 0 : 0.44 * Math.sin(u * TAU), k <= 0 ? LOW : LOW + (LV[2] - LOW) * (0.5 - 0.5 * Math.cos(u * TAU * 3)), 0, 0, 0, S, k <= 0 ? 0 : 0.9 * bump(k, 0.02, 0.96), k < 0.94 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.1), acts: K.wrap(acts), glow: K.glow,
        /* the lift table breathes on the mast while the stacker waits */
        idle: function (t) { K.idle(t); if (K.live) table.pos[1] = LOW + 0.03 * (1 + Math.sin(t * 0.9 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- stock */
  PARTS.stock = {
    size: [1.6, 2.15, 1.6],
    acts: ['rest', 'fill', 'drop', 'over', 'count'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), sf = K.m(SAFE);
      var CZ = -0.55, Y0 = 0.62, H = 1.2, MIN = 0.3, MAX = 0.8, REST = 0.52, marks = opt.marks || NONE, i;
      function yl(v) { return Y0 + v * H; }
      base(K, { label: lab(opt, 'STOCK') });
      /* the column: a flanged foot, a glass tube, a cap; the level inside is the on-hand quantity */
      dk.cyl(0, 0.53, CZ, 0.31, 0.06, { seg: 18 });
      br.tube(0, 0.585, CZ, 0.275, 0.2, 0.05, { seg: 18 });
      for (i = 0; i < 6; i++) br.bolt(Math.cos(i * TAU / 6) * 0.29, 0.565, CZ + Math.sin(i * TAU / 6) * 0.29, 'y', 0.016);
      dk.cyl(0, Y0 + H + 0.045, CZ, 0.245, 0.09, { seg: 18 });
      st.cyl(0, Y0 + H + 0.13, CZ, 0.05, 0.08, { seg: 10 });
      [-1, 1].forEach(function (s) { st.cyl(s * 0.245, Y0 + H / 2, CZ - 0.02, 0.016, H, { seg: 6, cap: 0 }); });
      /* the two marks: a yellow ring and pointer at the reorder point, a brass ring and pointer at the maximum */
      sf.tube(0, yl(MIN), CZ, 0.222, 0.2, 0.026, { seg: 18, inner: false });
      br.tube(0, yl(MAX), CZ, 0.222, 0.2, 0.026, { seg: 18, inner: false });
      sf.at([0.24, yl(MIN), CZ + 0.06], ZERO, function (m) { m.prism([[0, 0], [0.1, 0.05], [0.1, -0.05]], 0.03); });
      br.at([0.24, yl(MAX), CZ + 0.06], ZERO, function (m) { m.prism([[0, 0], [0.1, 0.05], [0.1, -0.05]], 0.03); });
      plate(K, marks[0] == null ? 'ROP' : marks[0], 0.5, yl(MIN), CZ + 0.07, 0.3, 0.12, 4);
      plate(K, marks[1] == null ? 'MAX' : marks[1], 0.5, yl(MAX), CZ + 0.07, 0.3, 0.12, 4);
      /* the graduated staff beside the tube */
      dk.box(-0.33, Y0 + H / 2, CZ + 0.05, 0.09, H, 0.02, 0.006);
      st.box(-0.33, Y0 - 0.04, CZ + 0.05, 0.13, 0.08, 0.05, 0.01);
      for (i = 0; i <= 10; i++) st.box(-0.33 + (i % 5 ? 0.012 : 0), yl(i / 10) - (i === 10 ? 0.006 : 0) + (i ? 0 : 0.006), CZ + 0.062, i % 5 ? 0.04 : 0.066, 0.008, 0.004, 0);
      var fill = K.own(cached('stockFill', function (m) { m.cyl(0, 0.5, 0, 0.168, 1, { seg: 18, bev: 0.004 }); }), 'navy', [0, Y0, CZ]);
      var glass = K.own(cached('stockGlass', function (m) { m.tube(0, 0, 0, 0.2, 0.188, H, { seg: 18, bev: 0 }); }), 'signal', [0, Y0 + H / 2, CZ], null, { cast: false, alpha: 0.2, rough: 0.08 });
      var ring = K.own(cached('stockRing', function (m) { m.tube(0, 0, 0, 0.25, 0.212, 0.05, { seg: 18, bev: 0.006 }); }), BLUE, [0, Y0, CZ], null, { cast: false });
      /* the reorder beacon on top */
      var top = K.lamp(0, Y0 + H + 0.17, CZ, 0.085);
      K.flush();
      function pose(v, fc, fv, bc, bv, ry, rv, lc, lv) {
        fill.scale[1] = Math.max(0.02, v * H);
        fill.color = fc; fill.glowColor = fc === 'navy' ? 'signal' : fc; shine(fill, fv);
        light(top, bc, bv);
        ring.visible = rv > 0.01; ring.pos[1] = yl(ry); shine(ring, rv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(REST, 'navy', 0, AMBER, 0, 0, 0, OFF, 0); } },
        /* the level rises and settles between the two marks, green */
        fill: { dur: 1.8, run: function (k) {
          pose(REST + (0.7 - REST) * back(seg(k, 0.1, 0.72)), k < 0.72 ? 'navy' : GREEN, k <= 0 ? 0 : 0.5 * seg(k, 0.72, 0.9), AMBER, 0, 0, 0, k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the level falls under the yellow mark, the column turns amber and the beacon on top flashes: reorder */
        drop: { dur: 2.0, run: function (k) {
          var v = REST - (REST - 0.17) * ss(seg(k, 0.06, 0.6)), low = v < MIN && k > 0;
          pose(v, low ? AMBER : 'navy', low ? 0.55 : 0, AMBER, low ? (k < 0.95 ? 0.25 + 0.75 * blink(k, 7) : 1) : 0, 0, 0, low ? AMBER : BLUE, k <= 0 ? 0 : 1);
        } },
        /* the level climbs past the brass mark and stays there, amber lamp: overstock */
        over: { dur: 1.8, run: function (k) {
          var v = REST + (0.94 - REST) * ss(seg(k, 0.06, 0.62)), hi = v > MAX && k > 0;
          pose(v, hi ? 'signal' : 'navy', hi ? 0.7 : 0, AMBER, 0, 0, 0, hi ? AMBER : BLUE, k <= 0 ? 0 : 1);
        } },
        /* a count: a ring of light runs up the column and back, the level does not move, green */
        count: { dur: 2.2, run: function (k) {
          pose(REST, 'navy', k <= 0 ? 0 : 0.3 * bump(k, 0, 1), AMBER, 0, Math.sin(seg(k, 0.05, 0.85) * PI), k <= 0 ? 0 : bump(k, 0.02, 0.9), k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.15), acts: K.wrap(acts), glow: K.glow,
        /* the level drifts a little while the column waits */
        idle: function (t) { K.idle(t); if (K.live) fill.scale[1] = (REST + 0.012 * Math.sin(t * 0.7 + K.ph)) * H; } };
    }
  };

  /* ----------------------------------------------------------------- match */
  PARTS.match = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'match', 'mismatch', 'park'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy');
      var CZ = -0.57, TY = [1.22, 1.02, 0.82], OFFS = [-0.2, 0.2, -0.09], UP = 1.33, DOWN = 0.85, tags = opt.tags || NONE, dflt = ['PO', 'GR', 'INV'], i;
      base(K, { label: lab(opt, 'MATCH') });
      /* the desk back, two posts with runners for three trays, a header with the pin guide */
      st.slab(0, 0.5, CZ, 1.46, 0.16, 0.36, 0.05, { bev: 0.025 });
      [-1, 1].forEach(function (s) {
        st.box(s * 0.68, 1.03, CZ, 0.07, 0.76, 0.3, 0.015);
        dk.bolt(s * 0.68, 0.675, CZ + 0.1, 'y', 0.014); dk.bolt(s * 0.68, 0.675, CZ - 0.1, 'y', 0.014);
      });
      for (i = 0; i < 3; i++) {
        [-1, 1].forEach(function (s) { dk.box(0, TY[i] - 0.026, CZ + s * 0.12, 1.3, 0.018, 0.024, 0); });
        plate(K, tags[i] == null ? dflt[i] : tags[i], -0.6, TY[i] + 0.035, CZ + 0.15, 0.22, 0.09, 4);
      }
      nv.box(0, 1.45, CZ, 1.46, 0.1, 0.34, 0.03);
      st.tube(0, 1.51, CZ, 0.07, 0.03, 0.04, { seg: 14 });
      /* three trays, top to bottom: order, receipt, invoice. Each carries a target ring the pin must pass */
      var tray = cached('matchTray', function (m) {
        m.box(0, 0, 0, 0.5, 0.026, 0.3, 0.008);
        [-1, 1].forEach(function (s) { m.box(s * 0.242, 0.028, 0, 0.016, 0.05, 0.3, 0); m.box(0, 0.028, s * 0.142, 0.5, 0.05, 0.016, 0); });
        m.tube(0, 0.02, 0, 0.075, 0.045, 0.016, { seg: 12, bev: 0.003 });
        m.box(0.2, 0.02, 0.11, 0.07, 0.012, 0.05, 0.002);
      });
      var T = [K.own(tray, 'navy', [OFFS[0], TY[0], CZ]), K.own(tray, CARD, [OFFS[1], TY[1], CZ]), K.own(tray, 'paper', [OFFS[2], TY[2], CZ])];
      /* the pin: it only goes through when the three rings stand in line */
      var pg = K.grp([0, UP, CZ]), pm = K.m('brass', pg);
      pm.cyl(0, 0.34, 0, 0.022, 0.62, { seg: 10, cap: 1 });
      pm.cyl(0, 0.015, 0, 0.022, 0.03, { seg: 10, r2: 0.022, bev: 0 });
      pm.cyl(0, -0.012, 0, 0.004, 0.03, { seg: 10, r2: 0.022, cap: 0, bev: 0 });
      pm.ball(0, 0.68, 0, 0.045, { seg: 10, rings: 3 });
      pm.cyl(0, 0.6, 0, 0.05, 0.02, { seg: 12 });
      K.flush();
      function pose(a, b, c, pin, cols, gv, lc, lv) {
        T[0].pos[0] = a; T[1].pos[0] = b; T[2].pos[0] = c;
        pg.pos[1] = UP - pin * (UP - DOWN);
        for (var j = 0; j < 3; j++) { T[j].glowColor = cols[j] || GREEN; shine(T[j], cols[j] ? gv : 0); }
        K.status(lc, lv);
      }
      var ALL = [GREEN, GREEN, GREEN], BAD = [null, null, RED], WAIT = [null, null, AMBER], NO = [null, null, null];
      var acts = {
        rest: { dur: 0.6, run: function () { pose(OFFS[0], OFFS[1], OFFS[2], 0, NO, 0, OFF, 0); } },
        /* the three trays slide into line one after the other, the pin drops through all three, green */
        match: { dur: 2.2, run: function (k) {
          pose(OFFS[0] * (1 - ss(seg(k, 0.04, 0.26))), OFFS[1] * (1 - ss(seg(k, 0.2, 0.42))), OFFS[2] * (1 - ss(seg(k, 0.36, 0.58))), k <= 0 ? 0 : ei(seg(k, 0.6, 0.76)), k < 0.76 ? NO : ALL, 0.6, k < 0.76 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* order and receipt line up, the invoice tray stops out of line: the pin lands on it and bounces, red */
        mismatch: { dur: 2.2, run: function (k) {
          var hit = (TY[1] - 0.05 - DOWN) / (UP - DOWN);
          pose(OFFS[0] * (1 - ss(seg(k, 0.04, 0.26))), OFFS[1] * (1 - ss(seg(k, 0.2, 0.42))), OFFS[2] + (0.13 - OFFS[2]) * ss(seg(k, 0.36, 0.56)) + (k > 0 ? 0.012 * swing(seg(k, 0.72, 1), 5, 3) : 0),
            k <= 0 ? 0 : (1 - hit) * (ei(seg(k, 0.6, 0.72)) - 0.16 * bump(k, 0.72, 0.9)), k < 0.72 ? NO : BAD, 0.7, k < 0.72 ? BLUE : RED, k <= 0 ? 0 : k < 0.72 ? 1 : k < 0.92 ? blink(k, 9) : 1);
        } },
        /* order and invoice wait in line, the receipt tray has not come: the pin stays up, amber. Parked */
        park: { dur: 1.9, run: function (k) {
          pose(OFFS[0] * (1 - ss(seg(k, 0.04, 0.3))), OFFS[1] + (k > 0 ? 0.02 * swing(seg(k, 0.5, 1), 2, 2) : 0), OFFS[2] * (1 - ss(seg(k, 0.24, 0.5))), k <= 0 ? 0 : 0.12 * bump(k, 0.52, 0.8), k < 0.6 ? NO : WAIT, 0.6, k < 0.6 ? BLUE : AMBER, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.1), acts: K.wrap(acts), glow: K.glow,
        /* the receipt tray drifts on its runners while the desk waits */
        idle: function (t) { K.idle(t); if (K.live) T[1].pos[0] = OFFS[1] + 0.02 * Math.sin(t * 0.8 + K.ph); } };
    }
  };

  /* ----------------------------------------------------------------- kiosk */
  PARTS.kiosk = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'send', 'issue', 'deny'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy');
      var CZ = -0.57, TILT = [-0.38, 0, 0], HY = 1.6, HZ = CZ + 0.02, TS = Math.sin(0.38), TC = Math.cos(0.38), AX = 0.44, AY = 1.98, scrG = 0, scrA = 0.3, scrC = 'signal', i;
      base(K, { label: lab(opt, 'PORTAL') });
      /* pedestal with a paper slot and a keypad shelf, a tilted screen head, an antenna mast */
      nv.slab(0, 0.5, CZ, 0.7, 0.78, 0.34, 0.09, { bev: 0.035 });
      st.box(0, 1.3, CZ, 0.3, 0.1, 0.2, 0.02);
      dk.box(0, 1.07, CZ + 0.172, 0.5, 0.05, 0.012, 0.004);
      st.box(0, 1.035, CZ + 0.19, 0.5, 0.014, 0.05, 0.004, true);
      dk.at([0, 0.86, CZ + 0.19], [-0.5, 0, 0], function (m) { m.box(0, 0, 0, 0.34, 0.016, 0.16, 0.005); });
      for (i = 0; i < 12; i++) (function (cx, cy) { st.at([0, 0.86, CZ + 0.19], [-0.5, 0, 0], function (m) { m.box(-0.1 + cx * 0.065, 0.012, -0.045 + cy * 0.045, 0.04, 0.01, 0.028, 0.003); }); })(i % 4, Math.floor(i / 4));
      dk.at([0, HY, HZ], TILT, function (m) { m.box(0, 0, 0, 0.86, 0.56, 0.08, 0.03); m.box(0, -0.3, -0.03, 0.2, 0.1, 0.05, 0.012); });
      /* a point of the tilted head, in station coordinates */
      function onHead(x, z) { return [x, HY + TS * z, HZ + TC * z]; }
      var scr = K.own(cached('kioskScreen', function (m) { m.box(0, 0, 0, 0.76, 0.46, 0.008, 0.004); }), 'signal', onHead(0, 0.042), null, { rot: TILT.slice(), cast: false, glowColor: 'signal', metal: 0, rough: 0.3 });
      var rows = K.own(cached('kioskRows', function (m) {
        m.box(0.24, 0.15, 0, 0.48, 0.05, 0.004, 0);
        [0.3, 0.42, 0.24, 0.36].forEach(function (w, j) { m.box(w / 2, 0.06 - j * 0.07, 0, w, 0.028, 0.004, 0); m.box(0.6, 0.06 - j * 0.07, 0, 0.1, 0.028, 0.004, 0); });
      }), 'paper', onHead(-0.33, 0.049), null, { rot: TILT.slice(), cast: false });
      st.cyl(AX, 1.6, CZ - 0.08, 0.016, 0.66, { seg: 8, cap: 0 });
      dk.box(AX, 1.25, CZ - 0.08, 0.1, 0.06, 0.1, 0.012);
      st.ball(AX, AY - 0.04, CZ - 0.08, 0.04, { seg: 10, rings: 3 });
      st.box(AX - 0.09, 1.27, CZ - 0.08, 0.18, 0.03, 0.03, 0.006);
      var wave = K.own(cached('kioskWave', function (m) { m.tube(0, 0, 0, 0.12, 0.098, 0.014, { seg: 24, bev: 0.003 }); }), BLUE, [AX, AY - 0.04, CZ - 0.08], null, { cast: false });
      /* the sheet that feeds out of the slot */
      var sheet = K.own(cached('kioskSheet', function (m) {
        m.box(0, 0, 0.13, 0.42, 0.008, 0.26, 0.003);
      }), 'paper', [0, 1.07, CZ - 0.09]);
      K.flush();
      function screen() { scr.color = scrC; scr.glowColor = scrC; shine(scr, Math.max(scrA, scrG * 0.8)); }
      function pose(typed, sc, sv, w, out, lc, lv) {
        rows.visible = typed > 0.01; rows.scale[0] = Math.max(0.02, typed);
        scrC = sc; scrA = sv; screen();
        var u = w - Math.floor(w), on = w > 0.001;
        wave.visible = on; if (on) { wave.scale[0] = wave.scale[2] = 1 + 2.6 * u; wave.pos[1] = AY - 0.04 + 0.1 * u; shine(wave, 1 - u); wave.alpha = 1 - u * 0.9; }
        sheet.pos[2] = CZ - 0.09 + out * 0.26; sheet.visible = out > 0.03;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 'signal', 0.3, 0, 0, OFF, 0); } },
        /* the lines fill in on the screen, then two rings of signal leave the antenna: sent */
        send: { dur: 1.8, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.05, 0.36)), 'signal', k <= 0 ? 0.3 : 0.5 + 0.4 * bump(k, 0.36, 0.5), k < 0.42 || k > 0.96 ? 0 : seg(k, 0.42, 0.96) * 2, 0, k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the screen shows the document and a printed sheet feeds out of the slot */
        issue: { dur: 1.8, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.05, 0.3)), 'signal', k <= 0 ? 0.3 : 0.6, 0, k <= 0 ? 0 : ss(seg(k, 0.32, 0.8)), k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the screen turns red and blinks: this partner or document is blocked */
        deny: { dur: 1.5, run: function (k) {
          pose(k <= 0 ? 0 : ss(seg(k, 0.05, 0.3)), k < 0.34 ? 'signal' : RED, k <= 0 ? 0.3 : k < 0.34 ? 0.6 : k < 0.86 ? 0.35 + 0.6 * blink(k, 7) : 0.9, 0, 0, k < 0.34 ? BLUE : RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.08), acts: K.wrap(acts), glow: function (v) { K.glow(v); scrG = v; screen(); },
        /* the screen breathes while the kiosk waits */
        idle: function (t) { K.idle(t); if (K.live) { scrA = 0.26 + 0.1 * Math.sin(t * 1.1 + K.ph); screen(); } } };
    }
  };

  /* ------------------------------------------------------------------ bank */
  PARTS.bank = {
    size: [1.6, 1.9, 1.6],
    acts: ['rest', 'pay', 'hold'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var CZ = -0.57, FZ = CZ + 0.18, WX = -0.2, WY = 0.99, PX = 0.38, Y1 = 1.27, Y2 = 0.86, i;
      base(K, { label: lab(opt, 'BANK') });
      /* a small bank front: vault body, four brass pilasters, cornice and pediment */
      nv.slab(0, 0.5, CZ, 1.2, 0.9, 0.36, 0.05, { bev: 0.025 });
      st.box(0, 0.53, CZ + 0.02, 1.3, 0.06, 0.42, 0.012);
      st.box(0, 1.43, CZ, 1.34, 0.07, 0.44, 0.014, true);
      st.at([0, 1.465, CZ], ZERO, function (m) { m.prism([[-0.64, 0], [0.64, 0], [0, 0.3]], 0.4); });
      nv.at([0, 1.5, CZ + 0.202], ZERO, function (m) { m.prism([[-0.46, 0], [0.46, 0], [0, 0.2]], 0.006, { rim: false }); });
      br.ball(0, 1.79, CZ, 0.045, { seg: 10, rings: 3 });
      [-0.555, 0.155, 0.565].forEach(function (x) {
        br.cyl(x, 0.98, FZ + 0.012, 0.038, 0.8, { seg: 10, cap: 0 });
        st.box(x, 0.58, FZ + 0.012, 0.11, 0.05, 0.1, 0.008); st.box(x, 1.375, FZ + 0.012, 0.11, 0.05, 0.1, 0.008);
      });
      /* the vault door with its hand wheel */
      dk.cyl(WX, WY, FZ + 0.012, 0.27, 0.03, { ax: 'z', seg: 22 });
      st.tube(WX, WY, FZ + 0.03, 0.27, 0.235, 0.024, { ax: 'z', seg: 22 });
      for (i = 0; i < 8; i++) br.bolt(WX + Math.cos(i * TAU / 8) * 0.252, WY + Math.sin(i * TAU / 8) * 0.252, FZ + 0.044, 'z', 0.014);
      var wg = K.grp([WX, WY, FZ + 0.05]), wm = K.m('brass', wg);
      wm.tube(0, 0, 0.02, 0.17, 0.135, 0.03, { ax: 'z', seg: 18 });
      wm.cyl(0, 0, 0.012, 0.05, 0.05, { ax: 'z', seg: 12 });
      for (i = 0; i < 4; i++) (function (a) {
        wm.at([0, 0, 0.02], [0, 0, a], function (m) { m.box(0.09, 0, 0, 0.12, 0.026, 0.018, 0.004); });
        wm.ball(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.03, 0.03, { seg: 8, rings: 2 });
      })(i * HALF + 0.4);
      /* the pay-out: a hooded slot, a dark chute and a brass cup; the coin falls from one to the other */
      dk.box(PX, (Y1 + Y2) / 2, FZ + 0.004, 0.24, Y1 - Y2 + 0.2, 0.012, 0.004);
      st.box(PX, Y1 + 0.08, FZ + 0.03, 0.28, 0.12, 0.06, 0.016);
      br.box(PX, Y2 - 0.1, FZ + 0.04, 0.28, 0.03, 0.08, 0.008);
      [-1, 1].forEach(function (s) { br.box(PX + s * 0.132, Y2 - 0.06, FZ + 0.04, 0.016, 0.07, 0.08, 0.004); });
      br.box(PX, Y2 - 0.06, FZ + 0.076, 0.28, 0.07, 0.012, 0.004);
      var coin = K.own(cached('bankCoin', function (m) {
        m.cyl(0, 0, 0, 0.085, 0.024, { ax: 'z', seg: 20, bev: 0.006 });
        m.tube(0, 0, 0.012, 0.066, 0.052, 0.006, { ax: 'z', seg: 20, bev: 0.002 });
      }), 'gold', [PX, Y1, FZ + 0.03], null, { cast: false });
      var bar = K.own(cached('bankBar', function (m) { m.box(0, 0, 0, 0.22, 0.03, 0.008, 0.003); }), RED, [PX, Y1 + 0.08, FZ + 0.062], null, { cast: false });
      K.flush();
      function pose(ang, drop, cv, bc, bv, lc, lv) {
        wg.rot[2] = ang + K.cr;
        coin.visible = drop > 0.02; coin.pos[1] = Y1 - (Y1 - Y2) * drop; coin.rot[2] = drop * 5; shine(coin, cv);
        light(bar, bc, bv); bar.visible = true;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, GREEN, 0, OFF, 0); } },
        /* the wheel turns a full turn, the slot lights green and a coin falls into the cup */
        pay: { dur: 1.9, run: function (k) {
          var d = k <= 0 ? 0 : ei(seg(k, 0.5, 0.7)) - 0.12 * bump(k, 0.7, 0.82) - 0.04 * bump(k, 0.82, 0.9);
          pose(-TAU * ss(seg(k, 0.05, 0.56)), d, k < 0.7 ? 0 : 0.7, GREEN, k < 0.46 ? 0 : 1, k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the wheel tries, sticks and springs back; the slot stays shut behind a red bar: nothing is paid */
        hold: { dur: 1.7, run: function (k) {
          pose(k <= 0 ? 0 : -0.5 * (ss(seg(k, 0.06, 0.3)) - ss(seg(k, 0.5, 0.74))) + 0.06 * swing(seg(k, 0.3, 0.52), 4, 2), 0, 0, RED, k <= 0 ? 0 : k < 0.3 ? 0.4 : k < 0.86 ? blink(k, 8) : 1, k < 0.3 ? BLUE : RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* the hand wheel creeps while the bank waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.12); if (K.live) wg.rot[2] = c; } };
    }
  };

  /* --------------------------------------------------------------- approve */
  PARTS.approve = {
    size: [1.6, 2.05, 1.6],
    acts: ['rest', 'level1', 'level2', 'both', 'reject'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), nv = K.m('navy');
      var RX = 0.23, TRAVEL = 0.5, words = opt.levels || NONE, dflt = ['LEVEL 1', 'LEVEL 2'], rams = [], lamps = [];
      base(K, { label: lab(opt, 'APPROVAL') });
      /* a twin press: one column, one head over the channel, two release stamps side by side */
      st.slab(0, 0.5, -0.56, 0.9, 0.9, 0.32, 0.07, { bev: 0.03 });
      dk.box(0, 0.92, -0.395, 0.6, 0.5, 0.012, 0.004);
      for (var i = 0; i < 4; i++) st.box(0, 0.76 + i * 0.1, -0.388, 0.48, 0.03, 0.01, 0);
      nv.slab(0, 1.38, -0.2, 1.04, 0.4, 1.0, 0.09, { bev: 0.04, bot: true });
      [-1, 1].forEach(function (s, j) {
        st.cyl(s * RX, 1.89, 0, 0.12, 0.22, { seg: 16 });
        dk.cyl(s * RX, 2.01, 0, 0.135, 0.04, { seg: 16 });
        dk.cyl(s * RX, 1.89, 0.12, 0.024, 0.06, { ax: 'z', seg: 8 });
        plate(K, words[j] == null ? dflt[j] : words[j], s * 0.235, 1.5, 0.298, 0.4, 0.12, 9);
        lamps.push(K.lamp(s * 0.235, 1.66, 0.3, 0.05, 'z'));
        var g = K.grp([s * RX, 0, 0]), m = K.m('brass', g);
        m.cyl(0, 1.5, 0, 0.055, 0.56, { seg: 12, cap: 0 });
        m.cyl(0, 1.2, 0, 0.14, 0.09, { seg: 18, bev: 0.02 });
        m.cyl(0, 1.26, 0, 0.09, 0.05, { seg: 14 });
        rams.push({ g: g, m: m });
      });
      [[-0.44, 0.22], [0.44, 0.22], [-0.44, -0.62], [0.44, -0.62]].forEach(function (p) { st.bolt(p[0], 1.79, p[1], 'y', 0.02); });
      K.flush();
      /* d1 d2 = how far each stamp is down, c1 c2 = lamp colours, v1 v2 = lamp levels */
      function pose(d1, d2, c1, v1, c2, v2, lc, lv) {
        rams[0].g.pos[1] = -d1 * TRAVEL; rams[1].g.pos[1] = -d2 * TRAVEL;
        shine(rams[0].m.node, d1 > 0.9 ? 0.7 : 0); shine(rams[1].m.node, d2 > 0.9 ? 0.7 : 0);
        light(lamps[0], c1, v1); light(lamps[1], c2, v2);
        K.status(lc, lv);
      }
      function hit(k, a, b) { return k <= a ? 0 : k < a + (b - a) * 0.42 ? ei(seg(k, a, a + (b - a) * 0.42)) : 1 - ss(seg(k, a + (b - a) * 0.6, b)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, OFF, 0, OFF, 0); } },
        /* the first stamp comes down on the document, its lamp turns green: released at level 1 */
        level1: { dur: 1.5, run: function (k) {
          pose(hit(k, 0.08, 0.9), 0, k < 0.42 ? BLUE : GREEN, k <= 0 ? 0 : 1, OFF, 0, k < 0.42 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* continues from level1: the first lamp stays green, the second stamp comes down, both green */
        level2: { dur: 1.5, run: function (k) {
          pose(0, hit(k, 0.08, 0.9), GREEN, k <= 0 ? 0 : 1, k < 0.42 ? BLUE : GREEN, k <= 0 ? 0 : 1, k < 0.42 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the two stamps in turn, first one, then two: a sequential release in one act */
        both: { dur: 2.6, run: function (k) {
          pose(hit(k, 0.05, 0.5), hit(k, 0.5, 0.95), k < 0.24 ? BLUE : GREEN, k <= 0 ? 0 : 1, k < 0.5 ? OFF : k < 0.69 ? BLUE : GREEN, k < 0.5 ? 0 : 1, k < 0.69 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the first stamp starts down, stops short and goes back; its lamp blinks red: not released */
        reject: { dur: 1.5, run: function (k) {
          var d = k <= 0 ? 0 : k < 0.32 ? 0.6 * ei(seg(k, 0.08, 0.32)) : 0.6 * (1 - ss(seg(k, 0.62, 0.95))) + 0.03 * swing(seg(k, 0.32, 0.62), 4, 3);
          pose(d, 0, k < 0.32 ? BLUE : RED, k <= 0 ? 0 : k < 0.32 ? 1 : k < 0.8 ? blink(k, 9) : 1, OFF, 0, k < 0.32 ? BLUE : RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.1), acts: K.wrap(acts), glow: K.glow,
        /* the two stamps breathe out of step while the station waits */
        idle: function (t) { K.idle(t); if (K.live) { rams[0].g.pos[1] = 0.012 * Math.sin(t * 1.1 + K.ph); rams[1].g.pos[1] = 0.012 * Math.sin(t * 1.1 + K.ph + 2); } } };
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
  /* a round state seal lying on top of a token at height y */
  function seal(K, key, x, y, z, r) {
    return K.own(cached('seal' + key, function (m) { m.cyl(x, y + 0.006, z, r, 0.012, { seg: 14 }); m.tube(x, y + 0.014, z, r * 0.8, r * 0.56, 0.005, { seg: 14, bev: 0 }); }), GREEN, null, null, { cast: false });
  }
  TOKENS.carton = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.36, H = 0.26, D = 0.3;
      K.own(cached('tokCarton', function (m) {
        m.box(0, H / 2, 0, W, H, D, 0.012);
        m.box(0, H - 0.004, 0, W + 0.006, 0.008, 0.012, 0);      // the seam of the two top flaps, a hair proud
      }), CARD, null, null, MATT);
      K.own(cached('tokCartonTape', function (m) {
        m.box(0, H + 0.002, 0, 0.075, 0.004, D + 0.004, 0);
        m.box(0, H - 0.05, D / 2 + 0.002, 0.075, 0.1, 0.004, 0); m.box(0, H - 0.05, -D / 2 - 0.002, 0.075, 0.1, 0.004, 0);
        m.box(-0.09, 0.1, D / 2 + 0.002, 0.12, 0.09, 0.004, 0);   // the shipping label
      }), TAPE, null, null, { cast: false, rough: 0.6, metal: 0 });
      var st = seal(K, 'carton', 0.11, H, -0.07, 0.048);
      return { top: 0.62, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.pallet = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.56, D = 0.44, PH = 0.066, CH = 0.2;
      K.own(cached('tokPallet', function (m) {
        [-0.19, 0, 0.19].forEach(function (z) { m.box(0, 0.021, z, W, 0.042, 0.06, 0.004); });
        for (var i = 0; i < 5; i++) m.box(-W / 2 + 0.05 + i * (W - 0.1) / 4, 0.054, 0, 0.09, 0.024, D, 0.004);
      }), WOOD, null, null, MATT);
      K.own(cached('tokPalletLoad', function (m) {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { m.box(c[0] * 0.132, PH + CH / 2, c[1] * 0.104, 0.25, CH, 0.195, 0.01); });
      }), CARD, null, null, MATT);
      K.own(cached('tokPalletStrap', function (m) {
        [-0.132, 0.132].forEach(function (x) {
          m.box(x, PH + CH + 0.002, 0, 0.03, 0.004, 0.41, 0);
          m.box(x, PH + CH / 2, 0.204, 0.03, CH, 0.004, 0); m.box(x, PH + CH / 2, -0.204, 0.03, CH, 0.004, 0);
        });
      }), TAPE, null, null, { cast: false, rough: 0.6, metal: 0 });
      var st = seal(K, 'pallet', 0, PH + CH, 0, 0.05);
      return { top: 0.64, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* the printed side of a sheet: a word, a rule under it, n lines with an amount column, a total box */
  function sheetInk(key, word, W, D, T, n, box) {
    return cached('ink' + key + word, function (m) {
      var y = T + 0.002, z0 = -D / 2 + 0.07, i;
      m.text(word, -W / 2 + 0.035, y, z0, 0.075, { rot: [-HALF, 0, 0], align: 'l' });
      m.box(0, y, z0 + 0.06, W - 0.06, 0.004, 0.01, 0);
      for (i = 0; i < n; i++) { m.box(-0.06, y, z0 + 0.1 + i * 0.04, W - 0.2, 0.004, 0.012, 0); m.box(W / 2 - 0.07, y, z0 + 0.1 + i * 0.04, 0.08, 0.004, 0.012, 0); }
      if (box) { m.box(W / 2 - 0.1, y, D / 2 - 0.085, 0.15, 0.004, 0.008, 0); m.box(W / 2 - 0.1, y, D / 2 - 0.04, 0.15, 0.004, 0.008, 0); m.box(W / 2 - 0.075, y, D / 2 - 0.0625, 0.09, 0.004, 0.02, 0); }
    });
  }
  function word(opt, dflt, max) { return String(opt.word == null ? dflt : opt.word).toUpperCase().slice(0, max); }
  TOKENS.po = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.5, D = 0.36, T = 0.036;
      K.own(cached('poSheet', function (m) {
        m.at([0, 0.008, 0], [0, 0.07, 0], function (q) { q.box(0, 0, 0, W, 0.016, D, 0.004); });
        m.box(0, 0.026, 0, W, 0.02, D, 0.005);
      }), 'paper');
      K.own(sheetInk('po', word(opt, 'PO', 3), W, D, T, 4, false), opt.color || 'navy', null, null, { cast: false });
      var st = seal(K, 'po', W / 2 - 0.075, T, -D / 2 + 0.07, 0.05);
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.invoice = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.48, T = 0.03;
      K.own(cached('invSheet', function (m) {
        /* a long sheet with the near right corner cut, like a tear-off slip */
        m.at([0, T / 2, 0], [-HALF, 0, 0], function (q) { q.prism([[-W / 2, -D / 2], [W / 2 - 0.07, -D / 2], [W / 2, -D / 2 + 0.07], [W / 2, D / 2], [-W / 2, D / 2]], T); });
      }), 'paper');
      K.own(sheetInk('inv', word(opt, 'INV', 3), W, D, T, 5, true), opt.color || 'navy', null, null, { cast: false });
      var st = seal(K, 'inv', W / 2 - 0.07, T, -D / 2 + 0.065, 0.045);
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.coin = {
    states: ['none', 'cleared', 'zero'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('coins', function (m) {
        [[0, 0, 0], [0.012, 1, -0.008], [-0.006, 2, 0.01]].forEach(function (c) {
          m.cyl(c[0], 0.02 + c[1] * 0.04, c[2], 0.15, 0.038, { seg: 20, bev: 0.008 });
        });
        m.tube(-0.006, 0.122, 0.01, 0.125, 0.1, 0.008, { seg: 20, bev: 0.002 });
        m.cyl(-0.006, 0.121, 0.01, 0.05, 0.008, { seg: 10 });
      }), 'gold');
      return { top: 0.5, set: setter(opt, function (s) { n.color = s === 'zero' ? 'steel' : 'gold'; shine(n, s === 'cleared' ? 0.6 : 0); }) };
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
  /* legs under a run, upright and down to the floor. m is the run's frame without its slope */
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
  /* the turn unit under a waypoint: a frame the two runs butt against, a ball table on a pedestal */
  function turn(dk, st, c, yaw) {
    var h = c[1], i, j;
    dk.at(c, [0, yaw, 0], function (m) {
      m.box(0, -0.085, 0, TURN * 2, 0.07, TURN * 2, 0.012);
      m.box(0, -0.031, 0, 0.6, 0.038, 0.6, 0);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { m.box(q[0] * 0.318, -0.02, q[1] * 0.318, 0.044, 0.13, 0.044, 0.01); });
      if (h > 0.3) { m.box(0, -h / 2 - 0.05, 0, 0.14, h - 0.1, 0.14, 0.012); m.cyl(0, -h + 0.015, 0, 0.2, 0.03, { seg: 12, cap: 1 }); }
    });
    st.at(c, [0, yaw, 0], function (m) {
      for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) m.cyl(i * 0.115, -0.008, j * 0.115, 0.03, 0.012, { seg: 6, cap: 1, bev: 0.004 });
    });
  }
  /* a roller conveyor: dark side frames on legs, a bed of bright rollers that run */
  TRACKS.belt = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), speed = opt.speed == null ? 0.32 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, K.m('steel'), h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        var n = Math.max(1, Math.round((h.len - 0.06) / 0.115)), P = (h.len - 0.06) / n, g = K.grp(), rl = K.m('steel', g);
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.1, 0, h.len, 0.05, 0.56, 0.01);
          [-1, 1].forEach(function (s) {
            m.box(h.len / 2, -0.03, s * 0.305, h.len, 0.15, 0.04, 0.012, true);
            m.box(h.len / 2, 0.052, s * 0.305, h.len, 0.016, 0.07, 0.005);
          });
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
        rl.at(h.a, h.rot, function (m) { for (var j = 0; j < n; j++) m.cyl(0.03 + j * P, -0.031, 0, 0.029, 0.56, { ax: 'z', seg: 6, cap: 0, bev: 0 }); });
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

  /* ================================= bed ================================= */
  /* a warehouse floor: 1.3 beyond the outermost station centres in x and 1.7 in z (room for a mover beside
     the line), 0.8 beyond every waypoint of a track, and an apron behind every dock for its truck */
  function isDock(s) { return /(^|:)dock$/.test(String(s.part || '')); }
  function yaw(s) { var r = +s.rot || 0; return Math.abs(r) > 6.3 ? r * PI / 180 : r; }
  function bounds(def) {
    var s = (def && def.stations) || [], t = (def && def.tracks) || [], x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, j;
    function grow(x, z, mx, mz) { x0 = Math.min(x0, x - mx); x1 = Math.max(x1, x + mx); z0 = Math.min(z0, z - mz); z1 = Math.max(z1, z + mz); }
    for (i = 0; i < s.length; i++) if (s[i].at) {
      grow(+s[i].at[0], +s[i].at[1], 1.3, 1.7);
      if (isDock(s[i])) { var r = yaw(s[i]); grow(+s[i].at[0] - 1.5 * Math.sin(r), +s[i].at[1] - 1.5 * Math.cos(r), 1.15, 1.15); }
    }
    for (i = 0; i < t.length; i++) for (j = 0; t[i].via && j < t[i].via.length; j++) {
      var p = t[i].via[j];
      if (p && typeof p !== 'string' && p.length > 1) grow(+p[0], +p[p.length - 1], 0.8, 0.8);
    }
    if (x0 > x1) { x0 = -5.3; x1 = 5.3; z0 = -2.7; z1 = 2.7; }
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  }
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), sf = K.m(SAFE, null, { cast: false, rough: 0.6, metal: 0 });
    var b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, S = (def && def.stations) || [], x;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    /* painted safety line round the floor, a pad under every station */
    [-1, 1].forEach(function (s) {
      sf.box(cx, 0.002, cz + s * (d / 2 - 0.2), w - 0.7, 0.005, 0.045, 0);
      sf.box(cx + s * (w / 2 - 0.2), 0.002, cz, 0.045, 0.005, d - 0.7, 0);
    });
    S.forEach(function (s) {
      if (!s.at) return;
      var r = yaw(s);
      st.at([s.at[0], 0, s.at[1]], [0, r, 0], function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
      if (!isDock(s)) return;
      /* the truck apron: wheel guides and chevrons that point at the door */
      st.at([s.at[0], 0, s.at[1]], [0, r, 0], function (m) { [-1, 1].forEach(function (q) { m.box(q * 0.78, 0.03, -1.5, 0.05, 0.06, 1.1, 0.012); }); });
      sf.at([s.at[0], 0, s.at[1]], [0, r, 0], function (m) {
        for (var i = 0; i < 3; i++) [-1, 1].forEach(function (q) { m.at([q * 0.17, 0.003, -1.1 - i * 0.36], [0, q * 0.7, 0], function (n) { n.box(0, 0, 0, 0.46, 0.005, 0.06, 0); }); });
      });
    });
    /* dashes down the aisle when the floor has two rows with room between them */
    if (!S.some(function (s) { return s.at && Math.abs(s.at[1] - cz) < 1.2; }))
      for (x = -(w - 2.4) / 2; x <= (w - 2.4) / 2 + 0.01; x += 0.9) sf.box(cx + x, 0.002, cz, 0.42, 0.005, 0.04, 0);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('commerce', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
