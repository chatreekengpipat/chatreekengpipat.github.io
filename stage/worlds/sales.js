/* stage/worlds/sales.js : world "sales", the shop office: price to cash.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6.
   DECK HEIGHT 0.6 (the same as "taxline" and "ledger", so belts and rails may join them; a `controller` hub
   of the movers kit needs `opt: { deck: 0.6 }`).
   Every part is a machine on a bed with its own belt stub along x at z = 0. Anchors of every part:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   The docks are open from above, from the front and from the ends: for |x| >= 0.54 and |z| <= 0.3 nothing of
   a part is higher than 0.7 at rest, in idle and during every act. The mechanism stands behind the stub
   (z < -0.3), so arms, gantries and AMRs of the movers kit can pick and place at in / out.
   `flip: true` on a station works with every part (it swaps in and out; the part still faces +z).
   Token origin = middle of its underside, so a token placed on an anchor lies on the deck.

   COMMON TO EVERY PART
   opt.label : word engraved on the name plate at the front of the bed, max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space. `opt.name` is read when label is absent.
               Default per part below. `label: ''` = no plate.
   rest      : every part has it (0.6 s). run(0) of every act is exactly the rest pose.
   status lamp: off at rest, blue while an act runs, green when it ends well, red or amber in an exception act.
   idle(t)   : a light pulse travels along the base band and the lamp blips; plus the small motion named per part.
   glow(v)   : lights the edge band of the bed and the accent parts (page signal colour). 0 = off, 1 = full.
   Acts return nothing (no ride): the token stays on the deck at `work`.
   A numbered act (flip2, turn3, age4, send1 ...) names the row, stop, bucket or level it works on, counted
   from 1; a number beyond what the part has means its last one. The plain act uses the opt default.
   Numbers per part: measured size w x h x d, triangles, draw calls (gallery, default opts).

   PARTS

   board     price board. A dark board on two posts, tilted back; one row per tier: the tier's name engraved
             on the left, a flap on two pins on the right (navy face; turned over it shows a gold bar).
             top T = 2.1 · 1.60 x 2.00 x 1.32 · 3,006 triangles · 9 draw calls
             opt.label 'PRICE LIST' · opt.head 'PRICE' (word at the top of the board, max 8)
             opt.tiers  2 to 5 words, max 8 characters each (default LIST, TIER 1, TIER 2, TIER 3)
             opt.tier   the row the plain acts work on, from 1 (default 2)
             flip, flip1..flip5   1.4 s  that row's flap turns over and stays gold: this price applies.
             scan                 1.9 s  a nod runs down the board, flap after flap, none turns: all rows read.
             stuck, stuck1..5     1.6 s  EXCEPTION. the flap starts over, stops half way, falls back; lamp red.
             idle: the flaps rock a little on their pins.

   dial      discount dial. A console with a sloped face: navy bezel, dark face with a tick and a mark per
             stop, a navy knob with a brass pointer, a lamp at the stop that holds; beside it a price slide
             whose brass marker drops as the stop rises.
             top T = 1.6 · 1.60 x 1.45 x 1.30 · 3,202 triangles · 10 draw calls
             opt.label 'DISCOUNT' · opt.stops 3 to 6 (default 4) · opt.stop default stop, from 1 (default 2)
             opt.marks  one mark per stop, max 2 characters each (default the digits 0, 1, 2 ...)
             turn, turn1..turn6   1.3 s  the pointer steps to that stop, its lamp lights, the marker follows.
             best                 2.3 s  the pointer sweeps over every stop to the last, then settles on
                                         opt.stop: several rules were read, one applies.
             stuck                1.7 s  EXCEPTION. the pointer reaches the second stop and cannot step
                                         past it; lamp red.
             idle: the lamp of the first stop breathes.

   printer   quotation / invoice printer. Navy body, a paper roll on a spindle, a sign on two posts, a brass
             head carriage on a guide rod, a sloped tray down to the line; the sheet grows out of the slot.
             top T = 1.66 · 1.60 x 1.61 x 1.29 · 3,044 triangles · 10 draw calls
             opt.label 'PRINT' · opt.head 'QUOTE' (word on the sign, max 8; '' for a blank sign)
             print     1.9 s  the carriage runs, the roll turns, one sheet comes out and slides to the line.
             copies    2.8 s  the same twice: two sheets, one after the other.
             jam       1.7 s  EXCEPTION. the sheet stops half out, the carriage stutters; lamp amber.
             void      1.8 s  EXCEPTION. the sheet comes out and is drawn back in: nothing was issued; red.
             idle: the roll creeps on its spindle.

   terminal  payment terminal. A pedestal, a navy head with a sloped face (screen, keys, card slot with a
             gold card), and a glass coin column with a ring at the full mark; the gold stack is the amount paid.
             top T = 1.72 · 1.60 x 1.62 x 1.29 · 3,654 triangles · 10 draw calls
             opt.label 'PAYMENT'
             pay       1.8 s  the card dips, the column fills to the full mark, the screen turns green.
             partial   1.8 s  the column fills to half and stays there; amber (a share is paid, the rest open).
             decline   1.5 s  EXCEPTION. the card dips and comes back, the column stays empty; red.
             short     1.7 s  EXCEPTION. the column stops just under the full mark: a remainder is open; amber.
             settle    1.3 s  continues from `short`: the last of the column closes to the mark; green.
             idle: the screen stands by.

   shelf     AR ageing shelf. A cabinet with one bay per bucket: tag plates on the fascia, a navy bin with
             a brass card holder and standing papers in every bay, one light bar over the bucket in use
             (green, blue, amber, red as the bucket gets older), one item folder that moves between bays.
             top T = 1.56 · 1.60 x 1.48 x 1.29 · 3,000 triangles · 9 draw calls
             opt.label 'AGEING' · opt.buckets 3 to 5 (default 4) · opt.bucket default bucket, from 1 (default 2)
             opt.tags   one tag per bucket, max 5 characters (defaults: 0 / 1-15 / 16-30 / >30 for four,
                        0 / 1-30 / >30 for three, 0 / 1-15 / 16-30 / 31-60 / >60 for five). Give the
                        page's own bucket names when they differ.
             age, age1..age5      1.5 s  the item leaves through the open front, moves over and drops into
                                         that bucket; the bar over it lights in the bucket's colour.
                                         The status lamp ends green in the first bucket, amber in a
                                         middle one, red in the last.
             scan                 2.0 s  the light runs over every bucket in its own colour: the run reads all.
             clear, clear1..5     1.4 s  the item is lifted out of that bucket and leaves; the bar goes green.
             misfile              1.6 s  EXCEPTION. the item drops into the first bucket while the bucket
                                         where it belongs (opt.bucket) blinks red.
             idle: a dim light walks the buckets.

   mailer    dunning mailer. Navy body with louvres, a sloped feed tray with an envelope, a brass franking
             roller, a column with one lens per dunning level, a red mailbox flag.
             top T = 1.56 · 1.60 x 1.30 x 1.29 · 3,190 triangles · 10 draw calls
             opt.label 'DUNNING' · opt.levels 2 to 4 (default 3) · opt.level default level, from 1 (default 1)
             send, send1..send4   1.7 s  the roller franks the letter, it leaves, that level's lens lights
                                         (first blue, middle amber, top red); on the top level the flag stays up.
             skip                 1.4 s  the roller lifts clear, the letter is nudged and stays: nothing is
                                         sent; lamp green.
             misfire              1.6 s  EXCEPTION. a letter leaves that should not have: every level
                                         flashes red.
             idle: the franking roller turns slowly.

   desk      credit-note desk. A flat desk with a raised back, a blotter, an ink pad, a spike file with
             cancelled papers and a brass stamp on a hinged arm; the stamp leaves a broad red minus.
             top T = 2.06 · 1.60 x 1.99 x 1.34 · 2,002 triangles · 10 draw calls
             opt.label 'CREDIT'
             credit    1.6 s  the arm comes down, the minus mark stays on the blotter: a credit note is issued.
             reverse   2.1 s  stamped, then the cancelled paper flies onto the spike.
             refuse    1.5 s  EXCEPTION. the stamp stops half way and goes back: no credit; lamp red.
             idle: the stamp arm breathes on its hinge.

   TOKENS  (opt.state or a step's `set: { state }`; 'none' is the plain token; opt.color recolours the ink)
   invoice   (the default token) a tall sheet with a header band, item lines with amounts, a total box and a
             round state tab. states none, open (amber), parked (steel), posted (green), cleared (blue),
             error (red). 0.40 x 0.04 x 0.50 · 284 triangles · 3 draw calls · top 0.45
   quote     a quotation on a navy clipboard with a brass clip and one bold price box.
             states none, open, posted, error (the tab). 316 triangles · 4 draw calls · top 0.46
   coin      a stack of three gold coins. states none, cleared (shines), zero (steel: nothing was paid).
             800 triangles · 1 draw call · top 0.5
   credit    a credit note: a sheet with a broad minus bar across its head. states none (red bar),
             open (amber, lit), posted (green, lit), error (red, lit). 172 triangles · 3 draw calls · top 0.45
   letter    an envelope with its flap lines and a seal that carries the dunning level. states none (brass),
             l1 (blue), l2 (amber), l3 (red), sent (green), error (red). 188 triangles · 3 draw calls · top 0.45
   report    a bound pad with a bar chart on its cover and a square state tab.
             states none, open, posted, error. 304 triangles · 3 draw calls · top 0.47

   TRACKS
   belt      lift 0. A roller conveyor between two docks at deck height, on legs; one straight run per pair
             of points, a turn unit under every waypoint (`via` points of a leg). tick(t) moves the rollers.
             1,448 triangles and 5 draw calls for a run of 4.9.
   air       lift 0.9. No geometry: the token flies an arc (for a document that is sent, not carried).
   Movers of the kit (arm, gantry, amr) stand beside these parts without changes; give an arm or a gantry
   `opt: { grip: 0.5 }` for the flat tokens of this world.

   BED
   A dark slab with a brass and a steel inlaid border, a steel mat with a brass waiting line under every
   station, a cable duct along the back. It reaches 1.3 beyond the outermost station centres in x, 1.7 in z
   and 0.8 beyond every waypoint.

   BUDGET, MEASURED
   All seven parts, six tokens and both tracks in the gallery: 153 draw calls, 40,178 triangles.
   Scene "project2" (six parts of this world, ledger:table as the hub, two belts, two arms, one gantry):
   129 to 141 draw calls, about 40,700 to 43,100 triangles.

   The mesh kit and the belt below are the "taxline" family's, copied so that this file stands alone. */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.world !== 'function') return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, sales)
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

  /* The plinth every station stands on: levelling feet, kick, cast body, the
     roller channel the token rides through at DECK height, a beacon at the
     front right corner and an engraved plate. Mechanisms mount on the body top
     (y 0.5) behind the channel (z < -0.34). Returns the beacon node. */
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
    /* channel: tray, half-sunk rollers, guide rails (flat: a desk top instead) */
    var c0 = o.chan ? o.chan[0] : -0.8, c1 = o.chan ? o.chan[1] : 0.8, ps = o.pod || 1;
    if (o.flat) dk.box(0, 0.55, 0, 1.6, 0.1, 0.72, 0.014, true);
    else {
      dk.box((c0 + c1) / 2, 0.525, 0, c1 - c0, 0.07, 0.68, 0.012);
      for (x = c0 + 0.08; x < c1 - 0.06; x += 0.16) st.cyl(x, 0.57, 0, 0.03, 0.56, { ax: 'z', seg: 8, cap: 0 });
      [-1, 1].forEach(function (s) {
        st.box((c0 + c1) / 2, 0.605, s * 0.31, c1 - c0, 0.09, 0.035, 0.01, true);
        for (i = -1; i <= 1; i++) if (i * 0.6 > c0 && i * 0.6 < c1) br.bolt(i * 0.6, 0.655, s * 0.31, 'y', 0.013);
      });
    }
    /* front face: louvres, plate */
    for (i = 0; i < 5; i++) dk.box(-0.6 + i * 0.05, 0.33, z1 + 0.002, 0.022, 0.16, 0.008, 0);
    if (o.label) plate(K, o.label, 0.06, 0.33, z1, 0.84, 0.2);
    /* control pod and beacon on a front corner (pod: 1 right, -1 left) */
    dk.box(ps * 0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(ps * 0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    st.cyl(ps * 0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(ps * 0.65, 0.655, 0.42, 0.05);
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
    txt = String(txt).slice(0, max || 10);
    var hgt = Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    K.m('steelDark').box(x, y, z + 0.004, w, h, 0.012, 0.004);
    K.m('steel').text(txt, x, y, z + 0.0112, hgt);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { K.m('brass').bolt(x + c[0] * (w / 2 - 0.028), y + c[1] * (h / 2 - 0.028), z + 0.012, 'z', 0.011); });
  }
  /* the engraved plate: opt.label (opt.name as a fallback), the part's own word when none is given, '' for no plate */
  function lab(opt, word) { return opt.label != null ? opt.label : opt.name != null ? opt.name : word; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* a plate inside a frame: on(mesh, fn) puts the mesh into that frame (a tilted face, a board).
     Dark plate, pale lettering; hgt = a fixed letter height, or it is fitted to the plate */
  function sign(K, on, txt, x, y, z, w, h, max, hgt) {
    txt = String(txt == null ? '' : txt).toUpperCase().slice(0, max || 10);
    hgt = hgt || Math.min(h * 0.52, (w - 0.1) * 7 / Math.max(1, txt.length * 6 - 1));
    on(K.m('steelDark'), function (m) { m.box(x, y, z + 0.004, w, h, 0.012, 0.004); });
    on(K.m('steel'), function (m) { m.text(txt, x, y, z + 0.0112, hgt); });
  }
  function words(v, dflt, lo, hi, max) {
    var a = Array.isArray(v) && v.length >= lo ? v : dflt;
    return a.slice(0, hi).map(function (w) { return String(w == null ? '' : w).toUpperCase().slice(0, max); });
  }
  function lerp(a, b, e) { return a + (b - a) * e; }

  /* ----------------------------------------------------------------- board */
  PARTS.board = {
    size: [1.6, 2.05, 1.6],
    acts: ['rest', 'flip', 'scan', 'stuck'].concat(names('flip', 5), names('stuck', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var tiers = words(opt.tiers, ['LIST', 'TIER 1', 'TIER 2', 'TIER 3'], 2, 5, 8), n = tiers.length, pick = int(opt.tier, 1, n, 2) - 1;
      var O = [0, 0.5, -0.5], TILT = [-0.16, 0, 0], H = 1.5, Y1 = 1.2, Y0 = 0.14, P = (Y1 - Y0) / n, FH = P * 0.76, FX = 0.33, FW = 0.5;
      var ys = [], flaps = [], A = [], G = [], i, longest = 1;
      base(K, { label: lab(opt, 'PRICE LIST') });
      function on(m, fn) { m.at(O, TILT, fn); }
      for (i = 0; i < n; i++) { ys.push(Y1 - P * (i + 0.5)); A.push(0); G.push(0); longest = Math.max(longest, tiers[i].length); }
      /* two posts, a top rail, a dark back panel, feet */
      on(st, function (m) {
        [-1, 1].forEach(function (s) { m.box(s * 0.63, H / 2, 0, 0.07, H, 0.08, 0.014); });
        m.box(0, H - 0.03, 0, 1.36, 0.09, 0.13, 0.02, true);
        m.box(0, 0.07, 0, 1.2, 0.05, 0.05, 0.01);
      });
      on(dk, function (m) {
        m.box(0, 0.78, -0.014, 1.2, 1.34, 0.024, 0.006);
        [-1, 1].forEach(function (s) { m.box(s * 0.63, 0.03, 0.02, 0.15, 0.06, 0.26, 0.012); });
      });
      on(br, function (m) {
        [-1, 1].forEach(function (s) { m.bolt(s * 0.63, H - 0.03, 0.068, 'z', 0.018); m.bolt(s * 0.63, 0.2, 0.043, 'z', 0.014); });
      });
      sign(K, on, opt.head == null ? 'PRICE' : opt.head, 0, 1.31, 0, 0.7, 0.13, 8);
      /* one row per tier: its name engraved on the left, a flap on two pins on the right */
      var hgt = Math.min(FH * 0.5, 0.46 * 7 / (longest * 6 - 1));
      ys.forEach(function (y, j) {
        sign(K, on, tiers[j], -0.3, y, 0, 0.56, FH, 8, hgt);
        on(br, function (m) { [-1, 1].forEach(function (s) { m.cyl(FX + s * (FW / 2 + 0.02), y, 0.03, 0.02, 0.03, { ax: s > 0 ? 'x' : '-x', seg: 8, cap: 1 }); }); });
      });
      var T = K.grp(O, TILT);
      var geo = cached('boardFlap' + n, function (m) {
        m.box(0, 0, 0, FW, FH, 0.034, 0.008);
        /* front: three figures in relief; back: one long bar (the price that applies) */
        [-0.15, 0, 0.15].forEach(function (x) { m.box(x, 0, 0.019, 0.1, FH * 0.46, 0.006, 0); });
        m.box(0, 0, -0.019, FW - 0.1, FH * 0.3, 0.006, 0);
      });
      for (i = 0; i < n; i++) flaps.push(K.own(geo, 'navy', [FX, ys[i], 0.03], T));
      K.flush();
      function zero() { for (var j = 0; j < n; j++) { A[j] = 0; G[j] = 0; } }
      function pose(gc, lc, lv) {
        for (var j = 0; j < n; j++) {
          var f = flaps[j], over = Math.cos(A[j]) < 0;
          f.rot[0] = A[j];
          f.color = over ? 'gold' : 'navy'; f.glowColor = over ? 'gold' : gc; shine(f, G[j]);
        }
        K.status(lc, lv);
      }
      function flip(q) {
        return { dur: 1.4, run: function (k) {
          zero();
          if (k > 0) { A[q] = PI * back(seg(k, 0.08, 0.6)); G[q] = 0.75 * seg(k, 0.34, 0.6); }
          pose(BLUE, k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      function stuck(q) {
        return { dur: 1.6, run: function (k) {
          zero();
          if (k > 0) {
            A[q] = k < 0.3 ? 1.25 * ei(seg(k, 0.06, 0.3)) : 1.25 * (1 - ss(seg(k, 0.66, 0.92))) + 0.16 * swing(seg(k, 0.3, 0.66), 5, 2.5);
            G[q] = k < 0.3 ? 0 : k < 0.85 ? 0.75 * blink(k, 8) : 0.6;
          }
          pose(RED, k < 0.3 ? BLUE : RED, k <= 0 ? 0 : k < 0.3 ? 1 : k < 0.85 ? blink(k, 8) : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { zero(); pose(BLUE, OFF, 0); } },
        flip: flip(pick),
        /* a nod runs down the board, one flap after the other */
        scan: { dur: 1.9, run: function (k) {
          zero();
          if (k > 0) for (var j = 0; j < n; j++) { var b = bump(k, 0.06 + j * 0.62 / n, 0.06 + j * 0.62 / n + 0.28); A[j] = -0.55 * b; G[j] = 0.8 * b; }
          pose(BLUE, k < 0.88 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        stuck: stuck(pick)
      };
      for (i = 0; i < 5; i++) { acts['flip' + (i + 1)] = flip(Math.min(i, n - 1)); acts['stuck' + (i + 1)] = stuck(Math.min(i, n - 1)); }
      acts.rest.run(0);
      return { anchors: anchors(2.1), acts: K.wrap(acts), glow: K.glow,
        /* the flaps rock a little on their pins while the board waits */
        idle: function (t) { K.idle(t); if (K.live) for (var j = 0; j < n; j++) flaps[j].rot[0] = 0.06 * Math.sin(t * 1.2 + j * 0.9 + K.ph); } };
    }
  };

  /* ------------------------------------------------------------------ dial */
  PARTS.dial = {
    size: [1.6, 1.55, 1.6],
    acts: ['rest', 'turn', 'best', 'stuck'].concat(names('turn', 6)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var n = int(opt.stops, 3, 6, 4), pick = int(opt.stop, 1, n, 2) - 1, marks = Array.isArray(opt.marks) ? opt.marks : null;
      var FC = [0, 1.035, -0.49], FT = [-0.2815, 0, 0], DX = -0.13, R = 0.37, A0 = 3.75, A1 = -0.61, SX = 0.52, th = [], i;
      base(K, { label: lab(opt, 'DISCOUNT') });
      for (i = 0; i < n; i++) th.push(A0 + (A1 - A0) * i / (n - 1));
      function on(m, fn) { m.at(FC, FT, fn); }
      /* a console with a sloped face: outline in the z y plane, drawn out along x */
      st.at([0, 0.5, -0.56], [0, HALF, 0], function (m) { m.prism([[-0.19, 0], [-0.19, 0.12], [0.05, 0.95], [0.19, 0.95], [0.19, 0]], 1.36); });
      dk.box(0, 0.515, -0.56, 1.42, 0.03, 0.44, 0.008);
      for (i = 0; i < 6; i++) dk.box(-0.3 + i * 0.12, 1.1, -0.752, 0.06, 0.4, 0.008, 0);
      /* the dial: navy bezel, dark face, pale ticks and figures, a brass stud at every stop */
      on(nv, function (m) { m.tube(DX, 0, 0.022, R + 0.045, R - 0.03, 0.044, { ax: 'z', seg: 28 }); });
      on(dk, function (m) {
        m.cyl(DX, 0, 0.006, R - 0.03, 0.012, { ax: 'z', seg: 28, cap: 1, bev: 0 });
        m.box(SX, 0, 0.004, 0.12, 0.72, 0.012, 0.004);
      });
      th.forEach(function (a, j) {
        on(st, function (m) {
          m.at([DX + Math.cos(a) * 0.285, Math.sin(a) * 0.285, 0.015], [0, 0, a], function (q) { q.box(0, 0, 0, 0.075, 0.024, 0.006, 0); });
          m.text(marks && marks[j] != null ? String(marks[j]).slice(0, 2) : String(j), DX + Math.cos(a) * 0.205, Math.sin(a) * 0.205, 0.0125, 0.07);
          if (j + 1 < n) [1, 2].forEach(function (f) { var b = a + (th[j + 1] - a) * f / 3; m.at([DX + Math.cos(b) * 0.3, Math.sin(b) * 0.3, 0.015], [0, 0, b], function (q) { q.box(0, 0, 0, 0.04, 0.012, 0.006, 0); }); });
        });
        on(br, function (m) { m.cyl(DX + Math.cos(a) * (R + 0.008), Math.sin(a) * (R + 0.008), 0.046, 0.02, 0.012, { ax: 'z', seg: 8, cap: 1 }); });
      });
      /* the price slide beside it: a scale and a brass marker that drops as the discount grows */
      on(st, function (m) { for (var j = 0; j < 8; j++) m.box(SX + 0.035, 0.3 - j * 0.085, 0.011, j % 2 ? 0.025 : 0.045, 0.01, 0.004, 0); });
      var F = K.grp(FC, FT), KG = K.grp([DX, 0, 0.012], [0, 0, A0 - HALF], F), kn = K.m('navy', KG), kb = K.m('brass', KG);
      kn.cyl(0, 0, 0.05, 0.11, 0.1, { ax: 'z', seg: 20, cap: 1, bev: 0.016 });
      for (i = 0; i < 10; i++) (function (b) { kn.at([0, 0, 0.05], [0, 0, b], function (q) { q.box(0.11, 0, 0, 0.028, 0.04, 0.086, 0.008); }); })(i / 10 * TAU + 0.31);
      kb.cyl(0, 0, 0.106, 0.045, 0.016, { ax: 'z', seg: 14, cap: 1 });
      kb.box(0, 0.07, 0.106, 0.034, 0.14, 0.014, 0.004);
      kb.box(0, 0.19, 0.02, 0.03, 0.13, 0.016, 0.004);
      var lampN = K.own(cached('dialLamp', function (m) { m.dome(0, 0, 0, 0.032, { ax: 'z', seg: 10, rings: 3 }); }), OFF, [0, 0, 0.05], F, { cast: false, rough: 0.2 });
      var mark = K.own(cached('dialMark', function (m) { m.box(0, 0, 0, 0.16, 0.05, 0.03, 0.008); m.box(-0.095, 0, 0, 0.035, 0.02, 0.02, 0); }), 'brass', [SX, 0.28, 0.026], F);
      K.flush();
      function fr(x) { x = x < 0 ? 0 : x > n - 1 ? n - 1 : x; return x / (n - 1) * 0.86; }
      /* pos = where the pointer stands, in stops (0 = the first stop; fractions are in between) */
      function pose(pos, li, col, v, lc, lv) {
        KG.rot[2] = A0 + (A1 - A0) * pos / (n - 1) - HALF;
        lampN.pos[0] = DX + Math.cos(th[li]) * (R + 0.008); lampN.pos[1] = Math.sin(th[li]) * (R + 0.008);
        light(lampN, col, v);
        mark.pos[1] = 0.28 - 0.56 * fr(pos);
        K.status(lc, lv);
      }
      function turn(q) {
        return { dur: 1.3, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(q ? q * back(seg(k, 0.08, 0.55)) : -0.22 * bump(k, 0.08, 0.5), q, GREEN, k < 0.5 ? 0 : 1, k < 0.55 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, BLUE, 0, OFF, 0); } },
        turn: turn(pick),
        /* over every stop to the last one, then back to the one that applies */
        best: { dur: 2.3, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var pos = (n - 1) * ss(seg(k, 0.05, 0.45)) + (pick - (n - 1)) * back(seg(k, 0.56, 0.86)), near = Math.round(pos < 0 ? 0 : pos > n - 1 ? n - 1 : pos);
          pose(pos, near, k < 0.86 ? BLUE : GREEN, k < 0.86 ? 0.85 : 1, k < 0.86 ? BLUE : GREEN, 1);
        } },
        /* it reaches the second stop and cannot step past it */
        stuck: { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var pos = k < 0.3 ? back(seg(k, 0.06, 0.3)) : 1 + 0.34 * Math.abs(swing(seg(k, 0.3, 0.82), 4, 1.6)), on = k < 0.3 ? 0 : k < 0.85 ? blink(k, 9) : 1;
          pose(pos, 1, RED, on, k < 0.3 ? BLUE : RED, k < 0.3 ? 1 : on);
        } }
      };
      for (i = 0; i < 6; i++) acts['turn' + (i + 1)] = turn(Math.min(i, n - 1));
      acts.rest.run(0);
      return { anchors: anchors(1.6), acts: K.wrap(acts), glow: K.glow,
        /* the lamp of the first stop breathes while the dial waits */
        idle: function (t) { K.idle(t); if (K.live) light(lampN, BLUE, 0.3 + 0.22 * Math.sin(t * 1.7 + K.ph)); } };
    }
  };

  /* --------------------------------------------------------------- printer */
  PARTS.printer = {
    size: [1.6, 1.62, 1.6],
    acts: ['rest', 'print', 'copies', 'jam', 'void'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), TR = 0.725, TC = [0, 0.835, -0.25], i;
      base(K, { label: lab(opt, 'PRINT') });
      /* body, roll cheeks with the spindle, the sign on two posts */
      nv.slab(0, 0.5, -0.56, 1.24, 0.5, 0.38, 0.06, { bev: 0.03 });
      [-1, 1].forEach(function (s) {
        st.box(s * 0.45, 1.16, -0.6, 0.05, 0.34, 0.24, 0.02);
        br.cyl(s * 0.482, 1.24, -0.6, 0.05, 0.03, { ax: s > 0 ? 'x' : '-x', seg: 10, cap: 1 });
        st.box(s * 0.45, 1.42, -0.7, 0.04, 0.22, 0.04, 0.008);
        for (var j = 0; j < 4; j++) dk.box(s * 0.622, 0.66 + j * 0.07, -0.56, 0.008, 0.03, 0.24, 0);
      });
      st.cyl(0, 1.24, -0.6, 0.03, 0.98, { ax: 'x', seg: 8 });
      st.box(0, 1.52, -0.7, 1.04, 0.17, 0.04, 0.012);
      plate(K, opt.head == null ? 'QUOTE' : opt.head, 0, 1.52, -0.68, 0.94, 0.13, 8);
      /* print bridge with a guide rod; the output tray slopes down to the line; a few keys */
      st.box(0, 1.03, -0.42, 1.1, 0.06, 0.08, 0.012);
      br.cyl(0, 1.1, -0.42, 0.014, 1.02, { ax: 'x', seg: 6 });
      [-1, 1].forEach(function (s) { st.box(s * 0.52, 1.085, -0.42, 0.04, 0.09, 0.06, 0.008); });
      dk.box(0, 0.972, -0.372, 0.72, 0.03, 0.03, 0.006);
      st.at(TC, [TR, 0, 0], function (m) {
        m.box(0, 0, 0, 0.64, 0.014, 0.36, 0.004, true);
        [-1, 1].forEach(function (s) { m.box(s * 0.32, 0.014, 0, 0.012, 0.034, 0.36, 0.003); });
      });
      dk.box(0.47, 1.006, -0.62, 0.2, 0.012, 0.14, 0.004);
      for (i = 0; i < 3; i++) br.cyl(0.41 + i * 0.06, 1.018, -0.62, 0.018, 0.014, { seg: 8, cap: 1 });
      /* the roll (a seam so the turn reads), the head carriage, the sheet that grows out of the slot */
      var roll = K.own(cached('printRoll', function (m) {
        m.cyl(0, 0, 0, 0.17, 0.76, { ax: 'x', seg: 20, bev: 0.012 });
        m.box(0, 0.168, 0, 0.76, 0.012, 0.035, 0.003);
      }), 'paper', [0, 1.24, -0.6]);
      var CG = K.grp(), cm = K.m('brass', CG);
      cm.box(0, 1.1, -0.41, 0.17, 0.12, 0.14, 0.02);
      cm.box(0, 1.03, -0.34, 0.06, 0.05, 0.04, 0.008);
      var SG = K.grp([TC[0], TC[1], TC[2]], [TR, 0, 0]), SH = K.grp([0, 0.012, -0.17], null, SG);
      K.own(cached('printSheet', function (m) { m.box(0, 0, 0.17, 0.46, 0.008, 0.34, 0.002); }), 'paper', null, SH, { cast: false });
      K.own(cached('printInk', function (m) {
        m.box(0, 0.006, 0.05, 0.4, 0.004, 0.05, 0);
        for (var j = 0; j < 4; j++) { m.box(-0.07, 0.006, 0.12 + j * 0.045, 0.24, 0.004, 0.014, 0); m.box(0.14, 0.006, 0.12 + j * 0.045, 0.1, 0.004, 0.014, 0); }
        m.box(0.12, 0.006, 0.305, 0.14, 0.004, 0.028, 0);
      }), 'navy', null, SH, { cast: false });
      K.flush();
      /* cx = carriage, ra = roll angle, f = sheet out of the slot 0..1, d = sheet handed to the line 0..1 */
      function pose(cx, ra, f, d, lc, lv) {
        var s = 1 - d;
        CG.pos[0] = cx; roll.rot[0] = ra + K.cr;
        SH.visible = f > 0.01 && s > 0.02;
        SH.scale[2] = Math.max(0.001, f * (0.4 + 0.6 * s)); SH.scale[0] = Math.max(0.001, 0.3 + 0.7 * s);
        SH.pos[2] = -0.17 + 0.3 * d;
        K.status(lc, lv);
      }
      function sheet(k, a, b) {   // one sheet printed between a and b of the act
        var u = seg(k, a, b);
        pose(0.38 * Math.sin(seg(u, 0.04, 0.74) * TAU * 3), -u * 5, ss(seg(u, 0.08, 0.74)), ei(seg(u, 0.8, 1)), u < 0.8 ? BLUE : GREEN, 1);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(-0.38, 0, 0, 0, OFF, 0); } },
        print: { dur: 1.9, run: function (k) { if (k <= 0) return acts.rest.run(0); sheet(k, 0, 1); } },
        copies: { dur: 2.8, run: function (k) { if (k <= 0) return acts.rest.run(0); if (k < 0.5) sheet(k, 0, 0.5); else sheet(k, 0.5, 1); } },
        jam: { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var j = k < 0.4 ? 0 : swing(seg(k, 0.4, 0.9), 6, 2);
          pose(k < 0.4 ? 0.38 * Math.sin(seg(k, 0.04, 0.4) * TAU * 1.25) : 0.38 + 0.02 * j, -seg(k, 0, 0.4) * 2, 0.55 * ss(seg(k, 0.06, 0.4)) + 0.04 * j, 0, k < 0.4 ? BLUE : AMBER, k < 0.4 ? 1 : k < 0.85 ? blink(k, 9) : 1);
        } },
        /* the sheet comes out and is drawn back in: nothing was issued */
        'void': { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(0.38 * Math.sin(seg(k, 0.04, 0.4) * TAU * 1.5), -seg(k, 0, 0.4) * 3 + seg(k, 0.56, 0.9) * 3, ss(seg(k, 0.06, 0.4)) - ss(seg(k, 0.56, 0.9)), 0, k < 0.46 ? BLUE : RED, k < 0.46 ? 1 : k < 0.86 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.66), acts: K.wrap(acts), glow: K.glow,
        /* the roll creeps on its spindle while the printer waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.25); if (K.live) roll.rot[0] = c; } };
    }
  };

  /* -------------------------------------------------------------- terminal */
  PARTS.terminal = {
    size: [1.6, 1.68, 1.6],
    acts: ['rest', 'pay', 'partial', 'decline', 'short', 'settle'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var HX = 0.12, FC = [HX, 1.36, -0.47], FT = [-0.4, 0, 0], TX = -0.56, TZ = -0.56, CH = 0.84, i, j;
      base(K, { label: lab(opt, 'PAYMENT') });
      function on(m, fn) { m.at(FC, FT, fn); }
      /* pedestal, a head with a sloped face: screen bezel, keys, the card slot */
      st.slab(HX, 0.5, -0.58, 0.56, 0.5, 0.3, 0.06, { bev: 0.03 });
      nv.at([HX, 1.0, -0.56], [0, HALF, 0], function (m) { m.prism([[-0.2, 0], [-0.2, 0.1], [0.02, 0.62], [0.17, 0.62], [0.17, 0]], 0.8); });
      on(dk, function (m) {
        m.box(0, 0.13, 0.004, 0.68, 0.25, 0.012, 0.004);
        m.box(0.26, -0.14, 0.004, 0.16, 0.22, 0.012, 0.004);
      });
      on(st, function (m) {
        for (i = 0; i < 4; i++) for (j = 0; j < 3; j++) if (!(i === 3 && j === 2)) m.box(-0.27 + i * 0.105, -0.06 - j * 0.078, 0.011, 0.082, 0.054, 0.022, 0.006);
        m.box(0.26, -0.14, 0.011, 0.12, 0.014, 0.004, 0);
      });
      on(br, function (m) { m.box(-0.27 + 3 * 0.105, -0.06 - 2 * 0.078, 0.011, 0.082, 0.054, 0.022, 0.006); });
      /* the coin column: a glass tube between two brass collars, fed from the head, a ring at the full mark */
      br.cyl(TX, 0.535, TZ, 0.115, 0.07, { seg: 16 });
      br.cyl(TX, 0.56 + CH + 0.075, TZ, 0.115, 0.05, { seg: 16 });
      dk.cyl(TX, 0.56 + CH + 0.115, TZ, 0.075, 0.03, { seg: 12 });
      br.tube(TX, 0.56 + CH, TZ, 0.107, 0.096, 0.014, { seg: 16, inner: false });
      st.cyl((TX + HX - 0.4) / 2, 1.3, -0.6, 0.032, HX - 0.4 - TX, { ax: 'x', seg: 8, cap: 0 });
      st.cyl(TX, 1.3, -0.6, 0.05, 0.08, { ax: 'x', seg: 8 });
      [-1, 1].forEach(function (s) { st.cyl(TX + s * 0.1, 0.56 + CH / 2 + 0.04, TZ - 0.03, 0.012, CH + 0.08, { seg: 6, cap: 0 }); });
      var F = K.grp(FC, FT);
      var screen = K.own(cached('termScreen', function (m) { m.box(0, 0, 0, 0.6, 0.18, 0.01, 0.003); }), OFF, [0, 0.13, 0.012], F, { cast: false, rough: 0.2 });
      var card = K.own(cached('termCard', function (m) { m.box(0, 0, 0.075, 0.1, 0.008, 0.15, 0.002); m.box(0.02, 0.006, 0.11, 0.03, 0.004, 0.03, 0); }), 'gold', [0.26, -0.14, 0.16], F, { cast: false });
      var coins = K.own(cached('termCoins', function (m) { for (var q = 0; q < 14; q++) m.cyl(0, 0.03 + q * 0.06, 0, 0.074, 0.054, { seg: 12, bev: 0.009, cap: 1 }); }), 'gold', [TX, 0.57, TZ], null, { cast: false });
      K.own(cached('termGlass', function (m) { m.cyl(0, 0, 0, 0.096, CH + 0.04, { seg: 16, cap: 0, bev: 0 }); }), 'steel', [TX, 0.57 + CH / 2 + 0.01, TZ], null, { cast: false, alpha: 0.24, rough: 0.08 });
      K.flush();
      /* fill = how much of the amount is in the column, dip = the card in its slot (-1 = no card) */
      function pose(fill, fg, dip, sc, sv, lc, lv) {
        coins.visible = fill > 0.004; coins.scale[1] = Math.max(0.001, fill); shine(coins, fg);
        card.visible = dip >= 0; card.pos[2] = 0.17 - 0.15 * (dip < 0 ? 0 : dip);
        light(screen, sc, sv);
        K.status(lc, lv);
      }
      function dipAt(k, a, b) { return k < a || k > b ? -1 : ss(seg(k, a, a + 0.16)) - ss(seg(k, b - 0.16, b)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, -1, BLUE, 0.22, OFF, 0); } },
        pay: { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(ss(seg(k, 0.3, 0.8)), bump(k, 0.6, 1) * 0.5, dipAt(k, 0.03, 0.86), k < 0.8 ? BLUE : GREEN, k < 0.8 ? 0.5 + 0.4 * blink(k, 10) : 1, k < 0.8 ? BLUE : GREEN, 1);
        } },
        partial: { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(0.5 * ss(seg(k, 0.3, 0.7)), 0, dipAt(k, 0.03, 0.86), k < 0.7 ? BLUE : AMBER, k < 0.7 ? 0.5 + 0.4 * blink(k, 10) : 1, k < 0.7 ? BLUE : AMBER, 1);
        } },
        decline: { dur: 1.5, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var on = k < 0.34 ? 1 : k < 0.84 ? blink(k, 9) : 1;
          pose(0, 0, k < 0.9 ? ss(seg(k, 0.04, 0.24)) * (1 - back(seg(k, 0.34, 0.6))) : -1, k < 0.34 ? BLUE : RED, on, k < 0.34 ? BLUE : RED, on);
        } },
        /* the column stops just under the full mark: a small remainder is still open */
        'short': { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var on = k < 0.7 ? 1 : k < 0.9 ? blink(k, 14) : 1;
          pose(0.88 * ss(seg(k, 0.28, 0.7)), 0, dipAt(k, 0.03, 0.8), k < 0.7 ? BLUE : AMBER, on, k < 0.7 ? BLUE : AMBER, on);
        } },
        settle: { dur: 1.3, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(0.88 + 0.12 * ss(seg(k, 0.12, 0.5)), bump(k, 0.3, 1) * 0.6, -1, k < 0.5 ? AMBER : GREEN, 1, k < 0.5 ? AMBER : GREEN, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.72), acts: K.wrap(acts), glow: K.glow,
        /* the screen stands by */
        idle: function (t) { K.idle(t); if (K.live) light(screen, BLUE, 0.2 + 0.1 * Math.sin(t * 1.4 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- shelf */
  PARTS.shelf = {
    size: [1.6, 1.5, 1.6],
    acts: ['rest', 'age', 'scan', 'clear', 'misfile'].concat(names('age', 5), names('clear', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pp = K.m('paper');
      var n = int(opt.buckets, 3, 5, 4), pick = int(opt.bucket, 1, n, 2) - 1;
      var tags = words(opt.tags, n === 4 ? ['0', '1-15', '16-30', '>30'] : n === 3 ? ['0', '1-30', '>30'] : ['0', '1-15', '16-30', '31-60', '>60'], n, n, 5);
      var W = 1.4, BW = W / n, ZC = -0.56, IY = 0.6, IZ = -0.47, xs = [], i, longest = 1;
      base(K, { label: lab(opt, 'AGEING') });
      for (i = 0; i < n; i++) { xs.push(-W / 2 + BW * (i + 0.5)); longest = Math.max(longest, tags[i].length); }
      /* carcass: back, floor, top, dividers, the fascia that carries the bucket tags */
      dk.box(0, 0.98, -0.735, W + 0.04, 0.9, 0.03, 0.006);
      st.box(0, 0.53, ZC, W + 0.06, 0.06, 0.38, 0.012);
      st.slab(0, 1.4, ZC, W + 0.1, 0.08, 0.42, 0.04, { bev: 0.02 });
      for (i = 0; i <= n; i++) st.box(-W / 2 + BW * i, 0.98, ZC, 0.03, 0.86, 0.36, 0.006);
      st.box(0, 1.31, -0.375, W + 0.04, 0.17, 0.02, 0.006);
      var hgt = Math.min(0.06, (BW - 0.13) * 7 / (longest * 6 - 1));
      xs.forEach(function (x, j) {
        dk.box(x, 1.33, -0.362, BW - 0.07, 0.1, 0.008, 0.003);
        st.text(tags[j], x, 1.33, -0.3572, hgt);
        /* the bucket: a navy bin with a brass card holder, papers standing in it (fewer as they age) */
        nv.box(x, 0.66, -0.4, BW - 0.07, 0.19, 0.022, 0.006);
        nv.box(x, 0.572, ZC, BW - 0.07, 0.02, 0.32, 0);
        br.box(x, 0.66, -0.387, Math.min(0.12, BW * 0.4), 0.06, 0.006, 0.002);
        for (var q = 0, c = Math.max(1, 3 - j); q < c; q++) (function (z, h) {
          pp.at([x + (q - 1) * 0.012, 0.585, z], [-0.1 - q * 0.03, 0, 0], function (m) { m.box(0, h / 2, 0, BW - 0.14, h, 0.014, 0.003); });
        })(-0.66 + q * 0.05, 0.36 - q * 0.06 - j * 0.02);
      });
      [-1, 1].forEach(function (s) { br.bolt(s * (W / 2 + 0.02), 1.44, -0.345, 'z', 0.014); });
      var bar = K.own(cached('shelfBar' + n, function (m) { m.box(0, 0, 0, BW - 0.09, 0.032, 0.012, 0.004); }), OFF, [xs[0], 1.248, -0.36], null, { cast: false, rough: 0.2 });
      var item = K.own(cached('shelfItem', function (m) {
        m.box(0, 0.16, 0, 0.23, 0.32, 0.03, 0.006);
        m.box(0.065, 0.335, 0, 0.09, 0.05, 0.03, 0.004);
      }), 'paper', [0, IY, IZ], null, { visible: false });
      item.rot[0] = -0.1;
      K.flush();
      function sev(j) { return j === 0 ? GREEN : j === n - 1 ? RED : j === n - 2 ? AMBER : BLUE; }
      /* the item: where it is, how large, how lit; the bar: over which bucket, colour, how bright */
      function pose(x, y, z, s, ig, ic, bi, bc, bv, lc, lv) {
        item.visible = s > 0.01;
        item.pos[0] = x; item.pos[1] = y; item.pos[2] = z;
        item.scale[0] = item.scale[1] = item.scale[2] = Math.max(0.001, s);
        item.glowColor = ic; shine(item, ig);
        bar.pos[0] = xs[bi]; light(bar, bc, bv);
        K.status(lc, lv);
      }
      /* from the line into the first bucket, or one bucket on: out through the open front, over, back in */
      function hop(q, e, o) {
        var up = Math.sin(e * PI);
        if (q === 0) { o[0] = lerp(0, xs[0], e); o[1] = lerp(0.64, IY, e) + 0.42 * up; o[2] = lerp(0, IZ, e); o[3] = 0.3 + 0.7 * e; }
        else { o[0] = lerp(xs[q - 1], xs[q], e); o[1] = IY + 0.3 * up; o[2] = IZ + 0.3 * up; o[3] = 1; }
        return o;
      }
      var H = [0, 0, 0, 0];
      function age(q) {
        return { dur: 1.5, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var e = ss(seg(k, 0.1, 0.66)), late = k >= 0.6, c = sev(q), end = q === 0 ? GREEN : q === n - 1 ? RED : AMBER;
          hop(q, e, H);
          pose(H[0], H[1], H[2], H[3], late ? 0.5 : 0, c, late || q === 0 ? q : q - 1, late ? c : sev(Math.max(0, q - 1)), late ? 1 : q === 0 ? 0 : 0.6, late ? end : BLUE, 1);
        } };
      }
      function clear(q) {
        return { dur: 1.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var e = ei(seg(k, 0.12, 0.7));
          pose(xs[q], IY + 0.5 * e, IZ + 0.34 * e, 1 - e, 0.7, GREEN, q, GREEN, k < 0.12 ? 0.6 : 1 - 0.6 * seg(k, 0.7, 1), k < 0.6 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, IY, IZ, 0, 0, GREEN, 0, OFF, 0, OFF, 0); } },
        age: age(pick),
        /* the light runs over every bucket in its own colour: the ageing run reads them all */
        scan: { dur: 2.0, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var q = Math.min(n - 1, Math.floor(seg(k, 0.06, 0.9) * n));
          pose(0, IY, IZ, 0, 0, GREEN, q, sev(q), k < 0.9 ? 1 : 0.5, k < 0.9 ? BLUE : GREEN, 1);
        } },
        clear: clear(pick),
        /* the item drops into the first bucket while the bucket where it belongs blinks red */
        misfile: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var on = k < 0.5 ? 0 : k < 0.86 ? blink(k, 9) : 1;
          hop(0, ss(seg(k, 0.08, 0.5)), H);
          pose(H[0], H[1], H[2], H[3], k < 0.5 ? 0 : 0.5, RED, pick || n - 1, RED, on, k < 0.5 ? BLUE : RED, k < 0.5 ? 1 : on);
        } }
      };
      for (i = 0; i < 5; i++) { acts['age' + (i + 1)] = age(Math.min(i, n - 1)); acts['clear' + (i + 1)] = clear(Math.min(i, n - 1)); }
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        /* a dim light walks the buckets while the shelf waits */
        idle: function (t) {
          K.idle(t);
          if (K.live) { var u = t * 0.45 + K.ph * 0.2; bar.pos[0] = xs[((Math.floor(u) % n) + n) % n]; light(bar, BLUE, 0.3); }
        } };
    }
  };

  /* ---------------------------------------------------------------- mailer */
  PARTS.mailer = {
    size: [1.6, 1.5, 1.6],
    acts: ['rest', 'send', 'skip', 'misfire'].concat(names('send', 4)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var n = int(opt.levels, 2, 4, 3), pick = int(opt.level, 1, n, 1) - 1;
      var BX = -0.08, TC = [BX, 1.06, -0.54], TR = [0.5, 0, 0], LX = 0.6, LZ = -0.58, LY = 1.0, LP = 0.115, FX = -0.66, i;
      base(K, { label: lab(opt, 'DUNNING') });
      /* body with louvres, the sloped feed tray on a wedge, two brackets for the franking roller */
      nv.slab(BX, 0.5, -0.56, 0.98, 0.42, 0.38, 0.06, { bev: 0.03 });
      for (i = 0; i < 6; i++) dk.box(BX - 0.3 + i * 0.07, 0.7, -0.368, 0.035, 0.2, 0.008, 0);
      st.box(BX, 0.96, -0.62, 0.5, 0.12, 0.14, 0.014);
      st.at(TC, TR, function (m) {
        m.box(0, 0, 0, 0.6, 0.014, 0.4, 0.004, true);
        [-1, 1].forEach(function (s) { m.box(s * 0.3, 0.02, 0, 0.012, 0.05, 0.4, 0.003); m.box(s * 0.3, 0.1, -0.02, 0.02, 0.2, 0.05, 0.006); });
        m.box(0, 0.016, 0.193, 0.6, 0.03, 0.014, 0.003);
      });
      br.at(TC, TR, function (m) { [-1, 1].forEach(function (s) { m.bolt(s * 0.312, 0.15, -0.02, s > 0 ? 'x' : '-x', 0.016); }); });
      /* the level column: one lens per dunning level, the lit one is its own node */
      dk.cyl(LX, 0.515, LZ, 0.075, 0.03, { seg: 12 });
      st.cyl(LX, 0.74, LZ, 0.022, 0.44, { seg: 8, cap: 0 });
      for (i = 0; i < n; i++) { st.cyl(LX, LY + i * LP, LZ, 0.05, 0.086, { seg: 12, bev: 0.006 }); dk.cyl(LX, LY + i * LP - LP / 2, LZ, 0.058, 0.03, { seg: 12 }); }
      dk.cyl(LX, LY + (n - 1) * LP + 0.058, LZ, 0.058, 0.03, { seg: 12 });
      /* the post of the flag */
      st.box(FX, 0.71, -0.56, 0.05, 0.42, 0.05, 0.01);
      br.cyl(FX, 0.92, -0.56, 0.04, 0.09, { ax: 'x', seg: 10 });
      var TG = K.grp(TC, TR), EG = K.grp([0, 0.02, 0], null, TG);
      var env = K.own(cached('mailEnv', function (m) {
        m.box(0, 0.012, 0, 0.44, 0.024, 0.28, 0.005);
        [-1, 1].forEach(function (s) { m.at([s * 0.108, 0.026, -0.045], [0, s * 0.62, 0], function (q) { q.box(0, 0, 0, 0.27, 0.006, 0.014, 0); }); });
        m.box(0.14, 0.026, 0.08, 0.07, 0.006, 0.05, 0);
      }), 'paper', null, EG);
      var roller = K.own(cached('mailRoller', function (m) {
        m.cyl(0, 0, 0, 0.05, 0.5, { ax: 'x', seg: 14, bev: 0.008 });
        for (var q = 0; q < 4; q++) (function (a) { m.at([0, 0, 0], [a, 0, 0], function (w) { w.box(0, 0.05, 0, 0.44, 0.01, 0.02, 0); }); })(q * HALF);
      }), 'brass', [0, 0.16, -0.02], TG);
      var lampN = K.own(cached('mailLamp', function (m) { m.cyl(0, 0, 0, 0.056, 0.088, { seg: 12, bev: 0.006 }); }), OFF, [LX, LY, LZ], null, { cast: false, rough: 0.2, visible: false });
      var FG = K.grp([FX, 0.92, -0.56]), flag = K.m('danger', FG, { cast: false });
      flag.box(0, 0, 0.11, 0.026, 0.026, 0.22, 0.004);
      flag.box(0.07, 0, 0.165, 0.16, 0.016, 0.1, 0.004);
      K.flush();
      function lev(j) { return j === n - 1 ? RED : j === 0 ? BLUE : AMBER; }
      /* fly = the letter leaving 0..1, born = the next one arriving in the tray 0..1 (1 = lying there),
         nudge = pushed up the tray and back, press = roller down (below 0 = lifted clear) */
      function pose(fly, born, nudge, press, spin, li, lcol, lvv, fl, lc, lv) {
        var s = fly > 0 ? 1 - 0.9 * fly : born;
        EG.pos[1] = 0.02 + (fly > 0 ? 0.08 + 0.95 * fly : 0); EG.pos[2] = (fly > 0 ? -0.62 * fly : 0) - 0.06 * nudge;
        EG.rot[0] = fly > 0 ? -1.1 * fly : 0;
        env.visible = s > 0.02 && fly < 0.99;
        EG.scale[0] = EG.scale[1] = EG.scale[2] = Math.max(0.001, s);
        roller.pos[1] = 0.16 - 0.066 * press; roller.rot[0] = spin + K.cr;
        lampN.visible = lvv > 0.02; lampN.pos[1] = LY + li * LP; light(lampN, lcol, lvv);
        FG.rot[0] = -HALF * fl;
        K.status(lc, lv);
      }
      function send(q) {
        var top = q === n - 1;
        return { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var gone = k >= 0.8;
          pose(gone ? 0 : ei(seg(k, 0.34, 0.76)), gone ? ss(seg(k, 0.82, 0.98)) : 1, 0, bump(k, 0.04, 0.36), k * 9, q, lev(q), k < 0.3 ? 0 : 1,
            top ? back(seg(k, 0.4, 0.7)) : bump(k, 0.36, 0.96), k < 0.76 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 1, 0, 0, 0, 0, OFF, 0, 0, OFF, 0); } },
        send: send(pick),
        /* the roller lifts clear, the letter is nudged and stays: nothing is sent */
        skip: { dur: 1.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(0, 1, bump(k, 0.2, 0.62), -0.6 * ss(seg(k, 0.05, 0.3)), 0, 0, OFF, 0, 0, k < 0.62 ? BLUE : GREEN, 1);
        } },
        /* a letter leaves that should not have: every level flashes red */
        misfire: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var gone = k >= 0.62, on = k < 0.2 ? 1 : k < 0.86 ? blink(k, 9) : 1;
          pose(gone ? 0 : ei(seg(k, 0.2, 0.6)), gone ? 0 : 1, 0, bump(k, 0.02, 0.22), k * 9, k < 0.86 ? Math.floor(k * 14) % n : n - 1, RED, k < 0.2 ? 0 : 1,
            k < 0.2 ? 0 : 0.8 + 0.2 * swing(seg(k, 0.2, 0.8), 4, 2), k < 0.2 ? BLUE : RED, on);
        } }
      };
      for (i = 0; i < 4; i++) acts['send' + (i + 1)] = send(Math.min(i, n - 1));
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        /* the franking roller turns slowly while the mailer waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.5); if (K.live) roller.rot[0] = c; } };
    }
  };

  /* ------------------------------------------------------------------ desk */
  PARTS.desk = {
    size: [1.6, 2.02, 1.6],
    acts: ['rest', 'credit', 'reverse', 'refuse'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pp = K.m('paper');
      var PV = [0, 1.16, -0.6], UPA = -0.9, DN = 0.633, L = 0.744, SP = [0.5, 0.78, -0.57];
      base(K, { label: lab(opt, 'CREDIT'), flat: true });
      /* the raised back of the desk, the blotter, the ink pad, a tray with papers */
      st.slab(0, 0.5, -0.57, 1.46, 0.22, 0.34, 0.05, { bev: 0.025 });
      nv.box(0, 0.6, 0, 0.78, 0.006, 0.5, 0.003);
      dk.box(-0.48, 0.735, -0.57, 0.34, 0.03, 0.22, 0.008);
      nv.box(-0.48, 0.752, -0.57, 0.28, 0.008, 0.16, 0);
      /* the spike file: cancelled papers end up on it */
      dk.cyl(SP[0], 0.735, SP[2], 0.1, 0.03, { seg: 14 });
      st.cyl(SP[0], 0.94, SP[2], 0.01, 0.4, { seg: 6, r2: 0.002, cap: 0 });
      pp.at([SP[0], 0.76, SP[2]], [0, 0.35, 0], function (m) { m.box(0, 0, 0, 0.27, 0.01, 0.19, 0.002); });
      pp.at([SP[0], 0.775, SP[2]], [0.03, -0.25, 0.02], function (m) { m.box(0, 0, 0, 0.27, 0.01, 0.19, 0.002); });
      /* the stamp: a post, a hinge, an arm with the die; the die is set so that it lands flat */
      st.cyl(0, 0.94, -0.6, 0.05, 0.44, { seg: 12 });
      dk.cyl(0, 0.735, -0.6, 0.11, 0.03, { seg: 14 });
      st.cyl(0, PV[1], PV[2], 0.03, 0.22, { ax: 'x', seg: 8 });
      var AG = K.grp(PV, [UPA, 0, 0]), am = K.m('brass', AG);
      am.cyl(0, 0, 0, 0.075, 0.12, { ax: 'x', seg: 12 });
      am.rod([0, 0, 0.04], [0, 0, L - 0.04], 0.05);
      am.at([0, 0, L], [-DN, 0, 0], function (m) {
        m.box(0, -0.03, 0, 0.38, 0.1, 0.25, 0.02);
        m.box(0, 0.03, 0, 0.2, 0.04, 0.14, 0.012);
        m.cyl(0, 0.11, 0, 0.04, 0.13, { seg: 10, cap: 0 });
        m.ball(0, 0.2, 0, 0.065, { seg: 10, rings: 3 });
      });
      /* the mark the stamp leaves: a broad minus */
      var mark = K.own(cached('deskMark', function (m) { m.box(0, 0, 0, 0.34, 0.008, 0.1, 0.002); }), 'danger', [0, 0.65, 0], null, { cast: false, visible: false });
      var sheet = K.own(cached('deskSheet', function (m) { m.box(0, 0, 0, 0.3, 0.01, 0.22, 0.002); }), 'paper', [0, 0.66, 0], null, { visible: false });
      K.flush();
      /* a = arm angle, mv = mark, f = the sheet on its way to the spike (-1 = no sheet) */
      function pose(a, mc, mv, f, lc, lv) {
        AG.rot[0] = a;
        mark.visible = mv > 0.02; mark.color = mc; mark.glowColor = mc; shine(mark, mv);
        sheet.visible = f >= 0;
        if (f >= 0) {
          sheet.pos[0] = lerp(0, SP[0], f); sheet.pos[1] = lerp(0.67, 0.84, f) + 0.42 * Math.sin(f * PI); sheet.pos[2] = lerp(0, SP[2], f);
          sheet.rot[1] = 1.9 * f; sheet.rot[0] = 0.5 * Math.sin(f * PI);
        }
        K.status(lc, lv);
      }
      function strike(k, a, b) { return lerp(UPA, DN, ei(seg(k, a, a + (b - a) * 0.36)) - ss(seg(k, a + (b - a) * 0.56, b))); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(UPA, 'danger', 0, -1, OFF, 0); } },
        credit: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(strike(k, 0.06, 0.9), 'danger', k < 0.36 ? 0 : 0.55 + 0.4 * bump(k, 0.36, 0.8), -1, k < 0.4 ? BLUE : GREEN, 1);
        } },
        /* stamped, then the cancelled paper flies onto the spike */
        reverse: { dur: 2.1, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(strike(k, 0.04, 0.5), 'danger', k < 0.2 ? 0 : 0.7, k < 0.46 ? -1 : ss(seg(k, 0.5, 0.9)), k < 0.9 ? BLUE : GREEN, 1);
        } },
        /* the stamp stops half way and goes back: no credit */
        refuse: { dur: 1.5, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var on = k < 0.3 ? 1 : k < 0.84 ? blink(k, 9) : 1;
          pose(lerp(UPA, DN, k < 0.3 ? 0.56 * ei(seg(k, 0.06, 0.3)) : 0.56 * (1 - ss(seg(k, 0.6, 0.92))) + 0.03 * swing(seg(k, 0.3, 0.6), 4, 3)), RED, 0, -1, k < 0.3 ? BLUE : RED, on);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.06), acts: K.wrap(acts), glow: K.glow,
        /* the stamp arm breathes on its hinge */
        idle: function (t) { K.idle(t); if (K.live) AG.rot[0] = UPA + 0.025 * Math.sin(t * 1.1 + K.ph); } };
    }
  };

  /* ================================ tokens ================================
     A token's origin is the middle of its underside: the runtime puts that
     point on an anchor. set(p) is given the token's own opt and, from the
     middle of a step's act on, what that step's `set` says ({ state: 'posted' }).
     <token>.states lists every state by name; 'none' is the plain token. */
  var STATE = { open: AMBER, parked: 'steel', posted: GREEN, cleared: BLUE, error: RED, l1: BLUE, l2: AMBER, l3: RED, sent: GREEN };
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
  /* an invoice: a tall sheet with a header band, item lines with amounts, a total box, a state tab */
  TOKENS.invoice = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.5, T = 0.03;
      K.own(cached('invSheet', function (m) { m.box(0, T / 2, 0, W, T, D, 0.005); }), 'paper');
      K.own(cached('invInk', function (m) {
        var y = T + 0.002, j;
        m.box(-0.05, y, -D / 2 + 0.07, W - 0.16, 0.004, 0.07, 0);
        m.box(W / 2 - 0.05, y, -D / 2 + 0.07, 0.05, 0.004, 0.07, 0);
        for (j = 0; j < 4; j++) { m.box(-0.065, y, -0.1 + j * 0.05, 0.2, 0.004, 0.014, 0); m.box(0.125, y, -0.1 + j * 0.05, 0.09, 0.004, 0.014, 0); }
        m.box(0.02, y, 0.115, W - 0.1, 0.004, 0.006, 0);
        m.box(0.105, y, D / 2 - 0.08, 0.13, 0.004, 0.045, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('invTab', function (m) { m.cyl(-W / 2 + 0.085, T + 0.006, D / 2 - 0.08, 0.052, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  /* a quotation on a clipboard: navy board, paper sheet, brass clip, one bold price box */
  TOKENS.quote = {
    states: ['none', 'open', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.42, D = 0.52;
      K.own(cached('quoteBoard', function (m) {
        var y = 0.036, j;
        m.box(0, 0.011, 0, W, 0.022, D, 0.006);
        for (j = 0; j < 3; j++) m.box(-0.03, y, -0.09 + j * 0.05, 0.24, 0.004, 0.014, 0);
        m.box(0, y, 0.12, 0.26, 0.004, 0.075, 0);
      }), opt.color || 'navy');
      K.own(cached('quoteSheet', function (m) { m.box(0, 0.028, 0.012, W - 0.07, 0.012, D - 0.09, 0.003); }), 'paper', null, null, { cast: false });
      K.own(cached('quoteClip', function (m) { m.box(0, 0.042, -D / 2 + 0.05, 0.17, 0.028, 0.06, 0.008); m.cyl(0, 0.058, -D / 2 + 0.035, 0.022, 0.012, { seg: 8, cap: 1 }); }), 'brass', null, null, { cast: false });
      var st = K.own(cached('quoteTab', function (m) { m.cyl(W / 2 - 0.085, 0.04, D / 2 - 0.09, 0.045, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.46, set: setter(opt, function (s) { tab(st, s); }) };
    }
  };
  TOKENS.coin = {
    states: ['none', 'cleared', 'zero'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('coins', function (m) {
        [[0, 0, 0], [0.012, 1, -0.008], [-0.006, 2, 0.01]].forEach(function (c) { m.cyl(c[0], 0.02 + c[1] * 0.04, c[2], 0.15, 0.038, { seg: 20, bev: 0.008 }); });
        m.tube(-0.006, 0.122, 0.01, 0.125, 0.1, 0.008, { seg: 20, bev: 0.002 });
        m.cyl(-0.006, 0.121, 0.01, 0.05, 0.008, { seg: 10 });
      }), 'gold');
      return { top: 0.5, set: setter(opt, function (s) { n.color = s === 'zero' ? 'steel' : 'gold'; shine(n, s === 'cleared' ? 0.6 : 0); }) };
    }
  };
  /* a credit note: a sheet with a broad minus bar across its head */
  TOKENS.credit = {
    states: ['none', 'open', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.46, T = 0.028;
      K.own(cached('credSheet', function (m) { m.box(0, T / 2, 0, W, T, D, 0.005); }), 'paper');
      K.own(cached('credInk', function (m) {
        var y = T + 0.002, j;
        for (j = 0; j < 3; j++) { m.box(-0.06, y, 0.0 + j * 0.05, 0.2, 0.004, 0.014, 0); m.box(0.125, y, 0.0 + j * 0.05, 0.09, 0.004, 0.014, 0); }
        m.box(0, y, D / 2 - 0.045, W - 0.08, 0.004, 0.008, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var bar = K.own(cached('credBar', function (m) { m.box(0, T + 0.004, -D / 2 + 0.105, W - 0.12, 0.008, 0.07, 0.002); }), 'danger', null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) {
        var c = s === 'posted' ? GREEN : s === 'open' ? AMBER : 'danger';
        bar.color = c; bar.glowColor = c; shine(bar, s === 'none' ? 0 : 0.5);
      }) };
    }
  };
  /* a letter: an envelope with its flap and a seal that carries the dunning level */
  TOKENS.letter = {
    states: ['none', 'l1', 'l2', 'l3', 'sent', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.5, D = 0.32, T = 0.03;
      K.own(cached('letEnv', function (m) { m.box(0, T / 2, 0, W, T, D, 0.006); }), 'paper');
      K.own(cached('letInk', function (m) {
        var y = T + 0.002;
        [-1, 1].forEach(function (s) { m.at([s * 0.122, y, -0.055], [0, s * 0.62, 0], function (q) { q.box(0, 0, 0, 0.3, 0.004, 0.012, 0); }); });
        m.box(-0.1, y, 0.09, 0.16, 0.004, 0.012, 0); m.box(-0.12, y, 0.115, 0.12, 0.004, 0.012, 0);
      }), opt.color || 'steelDark', null, null, { cast: false });
      var seal = K.own(cached('letSeal', function (m) { m.cyl(0, T + 0.007, 0.015, 0.05, 0.014, { seg: 12 }); }), 'brass', null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) {
        var c = STATE[s];
        seal.color = c || 'brass'; seal.glowColor = c || 'gold'; shine(seal, c ? 0.6 : 0);
      }) };
    }
  };
  /* a report: a bound pad with a bar chart on its cover */
  TOKENS.report = {
    states: ['none', 'open', 'posted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.44, D = 0.5;
      K.own(cached('repPad', function (m) {
        m.at([0, 0.008, 0], [0, 0.05, 0], function (q) { q.box(0, 0, 0, W, 0.016, D, 0.004); });
        m.at([0, 0.024, 0], [0, -0.03, 0], function (q) { q.box(0, 0, 0, W, 0.016, D, 0.004); });
        m.box(0, 0.042, 0, W, 0.02, D, 0.005);
      }), 'paper');
      K.own(cached('repInk', function (m) {
        var y = 0.054, hs = [0.08, 0.14, 0.2, 0.11, 0.17], j;
        m.box(-W / 2 + 0.03, 0.05, 0, 0.05, 0.012, D, 0.003);
        for (j = 0; j < 5; j++) m.box(-0.1 + j * 0.062, y, 0.15 - hs[j] / 2, 0.04, 0.004, hs[j], 0);
        m.box(0.03, y, 0.165, 0.3, 0.004, 0.008, 0);
        m.box(0.03, y, -D / 2 + 0.06, 0.26, 0.004, 0.04, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('repTab', function (m) { m.box(W / 2 - 0.05, 0.056, -D / 2 + 0.06, 0.06, 0.008, 0.06, 0.002); }), GREEN, null, null, { cast: false });
      return { top: 0.47, set: setter(opt, function (s) { tab(st, s); }) };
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
  /* legs under a run of track, upright and down to the floor. m is the run's frame without its slope:
     h = height of the run's start, sl = rise per unit length */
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
  /* the turn unit under a waypoint: a frame the two runs butt against, four corner posts, a turntable */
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
  TRACKS.belt = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), speed = opt.speed == null ? 0.32 : +opt.speed || 0, runs = [];
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, K.m('steel'), h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        /* dark frame, bed, rails and end plates stand still; the bright slats are one moving node */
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

  /* ================================= bed ================================= */
  /* the floor reaches 1.3 beyond the outermost station centres in x and 1.7 in z (room for a mover beside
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    /* a brass line let into the floor all round, a steel one inside it, studs at the corners */
    [-1, 1].forEach(function (s) {
      br.box(cx, 0.002, cz + s * (d / 2 - 0.17), w - 0.6, 0.006, 0.02, 0);
      br.box(cx + s * (w / 2 - 0.17), 0.002, cz, 0.02, 0.006, d - 0.6, 0);
      st.box(cx, 0.002, cz + s * (d / 2 - 0.26), w - 0.9, 0.005, 0.01, 0);
      st.box(cx + s * (w / 2 - 0.26), 0.002, cz, 0.01, 0.005, d - 0.9, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.17), 0.004, cz + q * (d / 2 - 0.17), 'y', 0.03); });
    });
    /* a mat under every station, with a brass waiting line along its front */
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0, rot = [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], at = [s.at[0], 0, s.at[1]];
      st.at(at, rot, function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
      br.at(at, rot, function (m) { m.box(0, 0.016, 0.5, 1.2, 0.004, 0.022, 0); });
    });
    /* a cable duct with covers along the back edge */
    dk.box(cx, 0.03, cz - d / 2 + 0.38, w - 1.1, 0.06, 0.16, 0.012);
    for (x = -(w - 1.5) / 2; x <= (w - 1.5) / 2 + 0.01; x += 0.8) st.box(cx + x, 0.064, cz - d / 2 + 0.38, 0.3, 0.008, 0.1, 0.002);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('sales', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
