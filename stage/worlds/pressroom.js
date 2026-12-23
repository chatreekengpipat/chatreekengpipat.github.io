/* stage/worlds/pressroom.js : world "pressroom", the print shop.
   Machines that set, check, count, weigh and print the figures and pages of a
   site: every number reconciles, a quiz asks and scores, a résumé travels its
   career stops. Concept models for a concept simulation.

   CATALOGUE (this comment is the whole interface; scene authors need not read the code)

   Frame and deck
   - Every part is 1.6 wide (x) and stands on a cast base 1.5 x 1.26 (z -0.76 .. 0.5)
     with levelling feet, ribbed sides, a machined bed plate and a short rubber belt
     whose top is the DECK, 0.6. Anchors: in [-0.8, 0.6, 0], work [0, 0.6, 0],
     out [0.8, 0.6, 0], top [0, h, 0]. The product moves along +x.
   - The mechanism stands behind the belt (z < -0.3); nothing above 0.7 within the
     docks (|x| >= 0.54, |z| <= 0.3). An engraved plate on the front face carries
     opt.label (else opt.name, else the part's word), at most 10 characters.
   - A beacon on the front corner says what the act says: blue working, green done,
     amber, red. A glow band runs round the base. idle: a slow pulse along the line.
   - Text on the machines: A-Z 0-9 - – _ / . % + : = < > * # ? only (upper case).
   - Acts are pure functions of k; run(0) is the rest pose; every part has rest 0.6 s.
     The runtime holds the last act at k = 1, so a flap stays turned, a needle stays.

   PARTS  (height · triangles · draw calls · acts (s) · opt)
   typecase  1.47 · 3616 · 10 · set 2.2, pull 1.6, empty 1.6, pull1..pull6 1.6
     Sees: a cabinet of six numbered drawers under a slanted case of type; a drawer
       slides out, the composing stick gathers a line of type and sets it on the
       product (set); pull = the opt.drawer drawer slides out full, green; empty =
       it comes out empty, amber. pull1..pull6 are the same as pull (one drawer moves).  opt: drawer 1..6 (default 2), label.
   gate      1.77 · 3516 · 13 · scan 1.8, pass 1.0, hold 1.7
     Sees: two navy pillars across the belt with a light curtain and a lintel sign on
       both side faces; a scan bar sweeps down and a check lamp on the front pillar
       lights per check (scan); pass = a green flash through; hold = the bar stops,
       check failAt turns red and a red and white barrier drops across the belt.
     opt: checks 2..4 (default 3), failAt 1..checks (default the last), sign (lintel,
       10 characters, default the label), label.
   redactor  1.68 · 3092 · 13 · redact 2.2, clear 1.6, stop 1.7
     Sees: a carriage on a beam over a navy ink housing; its scanner eye reads the
       product and a black roller lays bars (redact); clear = it reads and lifts
       across with the roller up, green; stop = the eye turns red and a STOP sign
       rises from behind the housing.
     The bars on the product are the page token's state 'redacted': set it.  opt: label.
   platen    1.70 · 3682 · 10 · print 1.8, ink 1.4, jam 1.7
     Sees: a clamshell platen press hinged at the back with an ink disc and a
       flywheel on its shaft; print = the platen closes on the product and opens;
       ink = make-ready: the disc and flywheel turn, the platen stays open; jam = it
       stops half way and judders, amber.
     opt: label.
   rack      2.14 · 3004 · 11 · post 2.0, refuse 1.8, post1..post3 2.0
     Sees: a board with three windows on a mast; a copy flies up into the free
       window opt.slot and the mast lamp turns green (post; post1..post3 are the same);
       refuse = the copy rises half way, the window flashes red, the copy drops back.  opt: slot 1..3 (default 2), sign
       (board header, default 'LIVE'), label.
   proof     1.52 · 3190 · 13 · read 2.2, mark 1.6, pass 1.4
     Sees: a light table with three master proofs and a boom carriage with a brass
       loupe and a ring light; read = the table lights, the loupe reads left to right;
       mark = the loupe stops, the ring turns red, a red flag rises on the proof;
       pass = a short look, a green tick lights.  opt: label.
   counter   1.41 · 3524 · 14 · count 2.0, tally 2.4, short 2.2, count2, count3 2.0,
             tally2, tally3 2.4
     Sees: a housing with three paper number wheels behind a window and a brass
       crank; the wheels spin and stop on the value from left to right (count);
       tally = the same, then the '=' bar lights green: it ties; short = the right
       wheel stops between two digits, amber. count2/tally2 and count3/tally3 show
       the second and third value.  opt: values [a, b, c] 0..999 (or value), label.
   scale     1.69 · 3652 · 11 · weigh 2.4, tilt 2.2, tiltL 2.2, tiltR 2.2
     Sees: a glass-cased balance; the door slides, the product is weighed against
       the headline weight and the beam settles level, green (weigh); tilt = it
       swings and stays tilted, amber, toward opt.side; tiltL / tiltR name the side.  opt: side
       'left' | 'right' (default right), label.
   quiz      1.87 · 3016 · 14 · ask 1.6, right 1.4, wrong 1.8, right1..right4 1.4,
             wrong1..wrong4 1.8
     Sees: a desk with four answer lamps A to D and a card on a shaft in a window;
       ask = the card flips from '?' to opt.text and the lamps chase blue; rightN =
       lamp N green and the bell lamp; wrongN = lamp N blinks red and stays, then
       the opt.answer lamp lights green. right / wrong use opt.answer / opt.pick.
     opt: answer 1..4 (default 2), pick 1..4 (default 1), text (6), label.
   gauge     1.95 · 3550 · 11 · rise 1.8, rise2 1.8, best 1.6, score1..score4 1.8
     Sees: a round dial on a pedestal with a paper face, four coloured bands
       (brass, steel, navy, green) split at opt.marks, figures at the band edges, a
       needle, a brass best marker and a star lamp; rise / rise2 = the needle swings
       to value / value2; best = the marker climbs to opt.best and the star lights
       gold; scoreN = the needle into band N (1 = lowest).
     opt: value, value2, best (0..100), marks [50, 70, 90], bands (false = one navy
       arc and the figures 0 / 50 / 100), label.
   stop      1.86 · 3120 · 10 · arrive 1.4, award 1.6, hold 1.6
     Sees: a career stop: two posts, a navy sign with the stop's name and a date
       flap on brackets; arrive = the flap turns over and shows the date, green;
       award = the same, then a brass arm brings a ring down on the product and a
       gold ring flashes (a skill added); hold = the arm stops half way, amber.
     opt: date (up to 20 characters; over 12 it breaks into two lines at the space
       nearest the middle), label.

   TOKENS  (origin = middle of the underside · set(p) takes p.state, and the keys noted)
   page    336 tris  · a printed sheet; states none, proof, approved, published,
           redacted (black bars), error.
   figure  146 tris  · a steel type block with brass figures; opt.text (5); states
           none, tied, short, error.
   card    274 tris  · a question card; states none, right, wrong.
   badge   608 tris  · a brass medal on a ribbon; states none, best, low.
   skill  1000 tris  · a steel puck that takes up to five brass rings: opt.rings and
           set({ rings: 0..5 }); states none, earned (rings glow), progress (the top
           ring amber).

   TRACKS
   feed   a roller table with a moving set of brass index marks and a turn unit at
          each corner (2548 tris, 7 draws for a 4.9 run); opt.speed (default 0.3).
   air    nothing on the floor: the product flies 0.9 above the deck.

   BED    a dark board floor with steel seams, a brass walkway line along the
          front, a steel pad with brass corner marks under every machine.

   BUDGET  a part 3000 to 3700 triangles and 10 to 14 draw calls; a scene of ten
           stations with two feeds and movers stays under 170 draw calls. */
(function () {
  'use strict';
  if (!window.CKStage || !CKStage.world) return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, pressroom)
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
     hgt = cap height. o: rot, align ('l' 'c' 'r'). A–Z 0–9 - – _ / . % + : = < > * # ? only. */
  var FONT = {}, GLYPHS = 'A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W11111115151B11 X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010204081F 31F02040201110E 402060A121F0202 51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C -0000001F000000 _0000000000001F /01010204081010 .00000000000C0C %18190204081303 +0004041F040400 :000C0C000C0C00 =00001F001F0000 <02040810080402 >08040201020408 *0004150E150400 #0A0A1F0A1F0A0A ?0E110102040004 –0000001F000000';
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
  /* printer's black: the same in both themes, so a redaction is a redaction */
  var INK = [0.045, 0.05, 0.06], CREAM = [1.3, 1.25, 1.12];

  /* The cast press-room base every machine stands on: levelling feet, a ribbed
     cast body, a machined bed plate, and a short rubber belt between two drums
     whose top is the DECK (0.6). A beacon on a front corner, an engraved plate.
     Mechanisms mount on the bed plate (y 0.5) behind the belt (z < -0.3). */
  function base(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.76, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var fx = c[0] * (w / 2 - 0.12), fz = zc + c[1] * (d / 2 - 0.12);
      st.cyl(fx, 0.016, fz, 0.072, 0.032, { seg: 10 });
      dk.cyl(fx, 0.07, fz, 0.032, 0.08, { seg: 8, cap: 0 });
    });
    dk.slab(0, 0.1, zc, w, 0.3, d, 0.1, { bev: 0.04 });
    st.slab(0, 0.4, zc, w + 0.03, 0.1, d + 0.03, 0.1, { bev: 0.03 });
    [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) dk.box(s * (w / 2 + 0.008), 0.25, z0 + 0.28 + i * 0.36, 0.026, 0.24, 0.05, 0); });
    var c0 = o.chan ? o.chan[0] : -0.8, c1 = o.chan ? o.chan[1] : 0.8, cm = (c0 + c1) / 2, cl = c1 - c0;
    if (o.flat) st.box(0, 0.55, 0, 1.6, 0.1, 0.66, 0.014, true);
    else {
      st.box(cm, 0.525, 0, cl - 0.04, 0.05, 0.5, 0.01);
      dk.box(cm, 0.577, 0, cl - 0.06, 0.046, 0.46, 0.014);
      [c0 + 0.045, c1 - 0.045].forEach(function (x) { st.cyl(x, 0.556, 0, 0.044, 0.5, { ax: 'z', seg: 12 }); });
      [-1, 1].forEach(function (s) {
        st.box(cm, 0.585, s * 0.285, cl, 0.11, 0.036, 0.012, true);
        for (i = -1; i <= 1; i++) br.bolt(cm + i * cl * 0.36, 0.641, s * 0.285, 'y', 0.012);
      });
    }
    for (i = 0; i < 4; i++) dk.box(-0.62 + i * 0.05, 0.26, z1 + 0.004, 0.022, 0.13, 0.008, 0);
    if (o.label) plate(K, o.label, 0.07, 0.25, z1, 0.86, 0.19);
    var ps = o.pod || 1;
    st.box(ps * 0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(ps * 0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    dk.cyl(ps * 0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(ps * 0.65, 0.655, 0.42, 0.05);
    K.band = K.own(cached('prBand', function (m) {
      [[0.16, 0.04], [0.386, 0.014]].forEach(function (b) {
        m.box(0, b[0], z1 + 0.004, w - 0.18, b[1], 0.012, 0); m.box(0, b[0], z0 - 0.004, w - 0.18, b[1], 0.012, 0);
        m.box(w / 2 + 0.004, b[0], zc, 0.012, b[1], d - 0.18, 0); m.box(-w / 2 - 0.004, b[0], zc, 0.012, b[1], d - 0.18, 0);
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
  function lab(opt, word) { return opt.label == null ? (opt.name == null ? word : opt.name) : opt.label; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }
  /* a few lamps that each need their own colour */
  function lamps(arr, cols, vals) { for (var i = 0; i < arr.length; i++) light(arr[i], cols[i], vals[i]); }

  /* -------------------------------------------------------------- typecase */
  PARTS.typecase = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'set', 'pull', 'empty'].concat(names('pull', 6)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var pick = int(opt.drawer, 1, 6, 2) - 1, rnd = rng(17), FZ = -0.35, DX = [-0.33, 0, 0.33], DY = [0.97, 0.73];
      base(K, { label: lab(opt, 'SOURCE') });
      /* the cabinet: six drawers in two rows that face the line, a slanted case of type on top */
      st.slab(0, 0.5, -0.56, 1.18, 0.66, 0.42, 0.05, { bev: 0.025 });
      for (i = 0; i < 6; i++) {
        var x = DX[i % 3], y = DY[Math.floor(i / 3)];
        dk.box(x, y, FZ + 0.004, 0.31, 0.21, 0.01, 0);
        if (i === pick) continue;
        nv.box(x, y, FZ + 0.014, 0.29, 0.19, 0.022, 0.008);
        br.cyl(x, y + 0.035, FZ + 0.034, 0.012, 0.12, { ax: 'x', seg: 6 });
        st.text(String(i + 1), x - 0.1, y - 0.05, FZ + 0.0262, 0.045);
      }
      var TC = [0, 1.27, -0.56], TT = [0.55, 0, 0];
      st.at(TC, TT, function (m) {
        m.box(0, 0, 0, 1.24, 0.05, 0.5, 0.012);
        [-1, 1].forEach(function (s) { m.box(s * 0.605, 0.045, 0, 0.03, 0.09, 0.5, 0.008); m.box(0, 0.045, s * 0.235, 1.24, 0.09, 0.03, 0.008); });
      });
      br.at(TC, TT, function (m) {
        for (var c = 1; c < 10; c++) m.box(-0.6 + c * 0.12, 0.05, 0, 0.008, 0.05, 0.44, 0);
        for (var r = 1; r < 4; r++) m.box(0, 0.05, -0.22 + r * 0.11, 1.18, 0.05, 0.008, 0);
      });
      dk.at(TC, TT, function (m) {
        for (var c = 0; c < 10; c++) for (var r = 0; r < 4; r++) {
          if (rnd() < 0.25) continue;
          m.box(-0.54 + c * 0.12 + (rnd() - 0.5) * 0.03, 0.04, -0.165 + r * 0.11, 0.07, 0.03, 0.06, 0);
        }
      });
      [-1, 1].forEach(function (s) { st.at([s * 0.56, 1.16, -0.56], [0, -HALF, 0], function (m) { m.prism([[-0.2, 0], [0.2, 0], [0.2, 0.22], [-0.2, 0.02]], 0.04); }); });
      /* the moving drawer, with the sorts it holds */
      var dg = K.grp([DX[pick % 3], DY[Math.floor(pick / 3)], FZ]), dm = K.m('navy', dg);
      dm.box(0, 0, 0.012, 0.29, 0.19, 0.022, 0.008);
      dm.box(0, -0.04, -0.13, 0.27, 0.1, 0.26, 0.006);
      dm.cyl(0, 0.035, 0.034, 0.012, 0.12, { ax: 'x', seg: 6 });
      var slug = K.own(cached('caseSlug', function (m) { for (var q = 0; q < 4; q++) m.box(-0.09 + q * 0.06, 0, 0, 0.045, 0.05, 0.18, 0); }), 'gold', [0, 0.035, -0.13], dg, { cast: false });
      /* the composing stick on its rest at the front of the cabinet, and the line of type it gathers */
      var SY = 1.2, SZ = -0.27, sg = K.grp([0, SY, SZ]), sm = K.m('navy', sg);
      sm.box(0, 0, 0, 0.56, 0.03, 0.09, 0.008);
      sm.box(0, 0.035, -0.04, 0.56, 0.05, 0.012, 0.004);
      sm.box(-0.27, 0.04, 0, 0.03, 0.06, 0.09, 0.006);
      sm.box(0.22, 0.045, 0, 0.04, 0.07, 0.1, 0.008);
      st.box(0, 1.16, -0.31, 0.6, 0.06, 0.1, 0.01);
      var line = K.own(cached('caseLine', function (m) { for (var q = 0; q < 7; q++) m.box(0.06 + q * 0.055, 0.035, 0, 0.045, 0.05, 0.07, 0); }), 'brass', [-0.25, 0.015, 0], sg, { cast: false });
      K.flush();
      function pose(out, sv, lit, sx, ln, sy, sz, lc, lv) {
        dg.pos[2] = FZ + out * 0.25;
        slug.visible = sv; shine(slug, lit);
        sg.pos[0] = sx; sg.pos[1] = sy; sg.pos[2] = sz;
        line.visible = ln > 0.01; line.scale[0] = ln > 0.01 ? ln : 1;
        K.status(lc, lv);
      }
      function pull(full) {
        return { dur: 1.6, run: function (k) {
          if (k <= 0) return pose(0, true, 0, 0, 0, SY, SZ, OFF, 0);
          var o = back(seg(k, 0.05, 0.45)) - ss(seg(k, 0.82, 1)) * 0.3;
          if (full) pose(o, true, eo(seg(k, 0.3, 0.5)) * 0.9, 0, 0, SY, SZ, k < 0.45 ? BLUE : GREEN, 1);
          else pose(o, false, 0, 0, 0, SY, SZ, k < 0.45 ? BLUE : AMBER, k < 0.45 ? 1 : k < 0.85 ? blink(k, 9) : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, true, 0, 0, 0, SY, SZ, OFF, 0); } },
        /* type is gathered sort by sort, the stick carries it over the product, sets it down and goes back */
        set: { dur: 2.2, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var ln = Math.min(1, Math.ceil(seg(k, 0.04, 0.42) * 7) / 7), go = ss(seg(k, 0.44, 0.62)), dn = ss(seg(k, 0.6, 0.7)), up = ss(seg(k, 0.74, 0.8)), home = ss(seg(k, 0.8, 0.96));
          var z = SZ + (0 - SZ) * (go - home), y = SY + (0.7 - SY) * (go - home) - 0.04 * (dn - up);
          pose(0, true, 0, 0, k < 0.74 ? Math.max(0.02, ln) : 0, y, z, k < 0.8 ? BLUE : GREEN, 1);
        } },
        pull: pull(true), empty: pull(false)
      };
      for (i = 0; i < 6; i++) acts['pull' + (i + 1)] = pull(true);
      acts.rest.run(0);
      return { anchors: anchors(1.62), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) shine(slug, 0.12 + 0.1 * Math.sin(t * 1.7 + K.ph)); } };
    }
  };

  /* ------------------------------------------------------------------ gate */
  PARTS.gate = {
    size: [1.6, 1.8, 1.6],
    acts: ['rest', 'scan', 'pass', 'hold'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), j;
      var N = int(opt.checks, 2, 4, 3), FAIL = int(opt.failAt, 1, N, N) - 1, H0 = 0.66, H1 = 1.5, PZ = 0.4;
      var sign = String(opt.sign == null ? lab(opt, 'VERIFY') : opt.sign).slice(0, 10);
      base(K, { label: lab(opt, 'VERIFY') });
      /* two pillars either side of the belt carry the light curtain; a lintel with the sign on both faces */
      [-1, 1].forEach(function (s) {
        nv.slab(0, 0.5, s * PZ, 0.2, 1.08, 0.14, 0.04, { bev: 0.02 });
        st.box(0, 0.53, s * PZ, 0.3, 0.06, 0.2, 0.012);
        dk.box(0, (H0 + H1) / 2, s * (PZ - 0.074), 0.07, H1 - H0, 0.012, 0.004);
        for (j = 0; j < 9; j++) st.box(0, H0 + 0.04 + j * 0.1, s * (PZ - 0.082), 0.03, 0.03, 0.006, 0);
        br.bolt(0.06, 0.56, s * PZ + 0.08, 'y', 0.014); br.bolt(-0.06, 0.56, s * PZ - 0.08, 'y', 0.014);
      });
      st.slab(0, 1.58, 0, 0.32, 0.14, 1.02, 0.05, { bev: 0.02 });
      nv.slab(0, 1.72, 0, 0.22, 0.05, 0.86, 0.03, { bev: 0.015 });
      [-1, 1].forEach(function (s) {
        dk.at([s * 0.162, 1.65, 0], [0, s * HALF, 0], function (m) { m.box(0, 0, 0, 0.84, 0.1, 0.006, 0.003); });
        st.at([s * 0.167, 1.65, 0], [0, s * HALF, 0], function (m) { m.text(sign, 0, 0, 0, Math.min(0.055, 0.74 * 7 / Math.max(1, sign.length * 6 - 1))); });
      });
      /* the check lamps on the front pillar */
      var lp = [];
      for (j = 0; j < N; j++) lp.push(K.lamp(0, 1.32 - j * 0.17, PZ + 0.07, 0.042, 'z'));
      var curtain = K.own(cached('gateCurtain', function (m) { m.box(0, 0, 0, 0.012, H1 - H0, 0.64, 0); }), BLUE, [0, (H0 + H1) / 2, 0], null, { cast: false, alpha: 0.2, rough: 0.2 });
      var bar = K.own(cached('gateBar', function (m) { m.box(0, 0, 0, 0.05, 0.022, 0.66, 0.006); }), BLUE, [0, H1, 0], null, { cast: false });
      /* the barrier: stands up beside the lintel, swings down across the belt on a hold */
      var bg = K.grp([0.2, 0.86, -PZ + 0.02]), bd = K.m('danger', bg), bp = K.m('paper', bg);
      bd.box(0, 0.44, 0, 0.04, 0.84, 0.05, 0.012);
      for (j = 0; j < 3; j++) bp.box(0, 0.2 + j * 0.24, 0, 0.044, 0.08, 0.054, 0.006);
      st.cyl(0.16, 0.86, -PZ + 0.02, 0.045, 0.14, { ax: 'x', seg: 10 });
      K.flush();
      var C = [], V = [];
      function pose(bv, by, cv, cc, n, red, rv, dn, lc, lv) {
        bar.visible = bv > 0.01; bar.pos[1] = by; bar.color = cc; bar.glowColor = cc; shine(bar, bv);
        curtain.visible = cv > 0.01; curtain.color = cc; curtain.glowColor = cc; shine(curtain, cv * 0.6);
        for (var i = 0; i < N; i++) { C[i] = i === red ? RED : GREEN; V[i] = i === red ? rv : i < n ? 1 : 0; }
        lamps(lp, C, V);
        bg.rot[0] = dn * HALF; shine(bd.node, dn > 0.5 ? rv * 0.5 : 0);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, H1, 0, BLUE, 0, -1, 0, 0, OFF, 0); } },
        /* the bar sweeps down through the product; a check lamp lights each time it passes one */
        scan: { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var u = ss(seg(k, 0.06, 0.78)), y = H1 + (H0 - H1) * u;
          pose(1 - seg(k, 0.82, 0.95), y, 0.7 * (1 - seg(k, 0.8, 0.95)), k < 0.8 ? BLUE : GREEN, Math.floor(u * N + 0.0001), -1, 0, 0, k < 0.8 ? BLUE : GREEN, 1);
        } },
        pass: { dur: 1.0, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(0, H1, bump(k, 0.05, 0.7), GREEN, N, -1, 0, 0, k < 0.4 ? BLUE : GREEN, 1);
        } },
        /* the bar stops on the product, one check turns red, the barrier drops across the belt */
        hold: { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var u = ss(seg(k, 0.06, 0.4)) * (FAIL + 0.5) / N, red = k > 0.4;
          pose(1, H1 + (H0 - H1) * u, red ? 0.7 : 0.5, red ? RED : BLUE, Math.min(FAIL, Math.floor(u * N)), red ? FAIL : -1, k < 0.85 ? blink(k, 9) : 1, back(seg(k, 0.42, 0.66)), red ? RED : BLUE, red && k < 0.85 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.82), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) bg.rot[0] = 0.03 * Math.sin(t * 0.8 + K.ph); } };
    }
  };

  /* -------------------------------------------------------------- redactor */
  PARTS.redactor = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'redact', 'clear', 'stop'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var BY = 1.32, BZ = -0.5, PARK = -0.42, UP = 0.98, DN = 0.71;
      base(K, { label: lab(opt, 'CONFIDENT') });
      /* the ink housing at the back, a beam on top that the carriage runs along */
      nv.slab(0, 0.5, -0.58, 1.24, 0.58, 0.36, 0.05, { bev: 0.025 });
      for (i = 0; i < 5; i++) dk.box(-0.4 + i * 0.2, 0.86, -0.396, 0.12, 0.34, 0.01, 0.004);
      st.cyl(0.45, 0.82, -0.39, 0.07, 0.03, { ax: 'z', seg: 14, cap: 1 });
      dk.cyl(0.45, 0.82, -0.37, 0.05, 0.012, { ax: 'z', seg: 14, cap: 1 });
      [-1, 1].forEach(function (s) { st.box(s * 0.6, 1.12, BZ, 0.08, 0.44, 0.1, 0.012); br.bolt(s * 0.6, 1.345, BZ, 'y', 0.018); });
      st.box(0, BY, BZ, 1.3, 0.07, 0.12, 0.014, true);
      dk.box(0, BY - 0.06, BZ + 0.05, 1.2, 0.03, 0.02, 0);
      /* the carriage: a block on the beam, an arm over the belt, a fork with the black roller */
      var cg = K.grp([PARK, 0, 0]), cm = K.m('steelDark', cg);
      cm.box(0, BY, BZ, 0.2, 0.14, 0.2, 0.02);
      cm.box(0, BY - 0.02, -0.25, 0.08, 0.05, 0.42, 0.01);
      var rg = K.grp([0, UP, 0], null, cg), rm = K.m('steel', rg);
      rm.box(0, 0.37, -0.06, 0.05, 0.66, 0.05, 0.008);
      [-1, 1].forEach(function (s) { rm.box(0, 0.05, s * 0.27, 0.05, 0.12, 0.022, 0.006); });
      rm.box(0, 0.1, 0, 0.05, 0.03, 0.58, 0.006);
      var roll = K.own(cached('redRoll', function (m) { m.cyl(0, 0, 0, 0.06, 0.5, { ax: 'z', seg: 16, bev: 0.012 }); }), INK, null, rg, { rough: 0.6, metal: 0 });
      var eye = K.lamp(0.08, BY - 0.02, BZ + 0.1, 0.036, 'z', cg);
      /* black bars that the roller lays over the product's lines */
      var bars = K.own(cached('redBars', function (m) { [-0.12, -0.04, 0.04, 0.12].forEach(function (z, q) { m.box(0, 0, z, q % 2 ? 0.6 : 0.5, 0.008, 0.05, 0); }); }), INK, [0, DECK + 0.036, 0], null, { cast: false, rough: 0.7, metal: 0 });
      /* the stop sign that rises from behind the housing */
      var sgn = K.grp([0, 0, -0.66]), sd = K.m('danger', sgn), sp = K.m('paper', sgn);
      sd.box(0, 0.9, 0, 0.6, 0.26, 0.03, 0.01);
      sp.text('STOP', 0, 0.9, 0.017, 0.12);
      K.flush();
      function pose(x, y, b0, b1, ec, ev, sv, lc, lv) {
        cg.pos[0] = x; rg.pos[1] = y; roll.rot[2] = -(x - PARK) / 0.06;
        bars.visible = b1 - b0 > 0.005; bars.pos[0] = (b0 + b1) / 2; bars.scale[0] = Math.max(0.01, (b1 - b0) / 0.6);
        light(eye, ec, ev);
        sgn.pos[1] = sv * 0.62; shine(sd.node, sv * 0.5);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(PARK, UP, 0, 0, BLUE, 0, 0, OFF, 0); } },
        /* the roller comes down, runs across the product and leaves black bars where names were */
        redact: { dur: 2.2, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var a = ss(seg(k, 0.04, 0.18)), d = ss(seg(k, 0.18, 0.28)), r = ss(seg(k, 0.28, 0.7)), u = ss(seg(k, 0.7, 0.8)), h = ss(seg(k, 0.82, 0.98));
          var x = PARK + (-0.3 - PARK) * a + 0.6 * r + (PARK - 0.3) * h;
          pose(x, UP + (DN - UP) * (d - u), -0.3, k < 0.28 || k > 0.9 ? -0.3 : -0.3 + 0.6 * r, k < 0.8 ? BLUE : GREEN, 0.8, 0, k < 0.8 ? BLUE : GREEN, 1);
        } },
        /* the carriage runs across with the roller up: nothing to hide, green */
        clear: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var x = PARK + 0.84 * ss(seg(k, 0.05, 0.5)) - 0.84 * ss(seg(k, 0.55, 0.95));
          pose(x, UP, 0, 0, k < 0.55 ? BLUE : GREEN, k < 0.55 ? blink(k, 10) * 0.9 : 1, 0, k < 0.55 ? BLUE : GREEN, 1);
        } },
        /* the eye finds something that may not go out: it turns red and the stop sign rises */
        stop: { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var x = PARK + 0.42 * ss(seg(k, 0.05, 0.35)), bad = k > 0.36;
          pose(x, UP, 0, 0, bad ? RED : BLUE, bad && k < 0.85 ? blink(k, 9) : 1, back(seg(k, 0.38, 0.62)), bad ? RED : BLUE, bad && k < 0.85 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.6), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) rg.pos[1] = UP + 0.012 * Math.sin(t * 1.2 + K.ph); } };
    }
  };

  /* ---------------------------------------------------------------- platen */
  PARTS.platen = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'print', 'ink', 'jam'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
      var PY = 0.7, PZ = -0.36, FW = [0.6, 1.0, -0.56];
      base(K, { label: lab(opt, 'PRESS') });
      /* two cast cheeks with the hinge shaft between them */
      var cheek = [[-0.8, 0], [-0.3, 0], [-0.3, 0.3], [-0.42, 0.52], [-0.5, 0.98], [-0.8, 0.98]];
      [-1, 1].forEach(function (s) {
        dk.at([s * 0.4, 0.5, 0], [0, -HALF, 0], function (m) { m.prism(cheek, 0.08); });
        st.cyl(s * 0.45, PY, PZ, 0.06, 0.03, { ax: 'x', seg: 12 });
        br.bolt(s * 0.445, 0.62, -0.6, s > 0 ? 'x' : '-x', 0.016); br.bolt(s * 0.445, 1.3, -0.68, s > 0 ? 'x' : '-x', 0.016);
      });
      st.cyl(0, PY, PZ, 0.035, 0.94, { ax: 'x', seg: 10 });
      dk.box(0, 1.47, -0.65, 0.88, 0.06, 0.3, 0.012);
      /* ink disc on a column, two inking rollers over it */
      st.cyl(0, 1.53, -0.6, 0.04, 0.12, { seg: 10 });
      [-1, 1].forEach(function (s) { dk.cyl(s * 0.08, 1.67, -0.6, 0.03, 0.4, { ax: 'z', seg: 10 }); st.box(s * 0.08, 1.63, -0.8, 0.02, 0.1, 0.02, 0); });
      var disc = K.grp([0, 1.6, -0.6], [0.2, 0, 0]), dm = K.m('brass', disc);
      dm.cyl(0, 0, 0, 0.26, 0.03, { seg: 24, bev: 0.008 });
      dm.box(0.13, 0.017, 0, 0.18, 0.004, 0.03, 0);
      /* flywheel at the back right */
      var fw = K.grp(FW), fm = K.m('steelDark', fw);
      fm.tube(0, 0, 0, 0.24, 0.2, 0.06, { ax: 'x', seg: 22 });
      fm.cyl(0, 0, 0, 0.05, 0.09, { ax: 'x', seg: 10 });
      for (i = 0; i < 5; i++) (function (a) { fm.at(ZERO, [a, 0, 0], function (m) { m.box(0, 0.12, 0, 0.03, 0.17, 0.03, 0.006); }); })(i / 5 * TAU);
      fm.cyl(0.05, 0.16, 0, 0.018, 0.08, { ax: 'x', seg: 8 });
      st.cyl(0.5, FW[1], FW[2], 0.03, 0.2, { ax: 'x', seg: 10 });
      /* the platen: a heavy plate on the hinge, tympan and type facing the camera while it stands open */
      var pg = K.grp([0, PY, PZ]), pn = K.m('navy', pg), pp = K.m('paper', pg);
      pn.box(0, 0.36, 0.03, 0.62, 0.66, 0.06, 0.016);
      [-0.2, 0, 0.2].forEach(function (x) { pn.box(x, 0.36, -0.015, 0.04, 0.6, 0.03, 0.006); });
      pp.box(0, 0.36, 0.063, 0.54, 0.58, 0.006, 0.002);
      pn.box(0, 0.58, 0.067, 0.4, 0.004, 0.06, 0);
      for (i = 0; i < 5; i++) pn.box(-0.04, 0.48 - i * 0.07, 0.067, 0.38, 0.004, 0.022, 0);
      pn.box(0.0, 0.69, 0.03, 0.66, 0.03, 0.07, 0.008);
      var flash = K.own(cached('platFlash', function (m) { m.box(0, 0, 0, 0.66, 0.012, 0.6, 0.004); }), BLUE, [0, DECK + 0.004, 0], null, { cast: false });
      K.flush();
      function pose(a, f, dsk, fl, lc, lv) {
        pg.rot[0] = a * HALF; fw.rot[0] = -f * TAU - K.cr; disc.rot[1] = dsk * TAU + K.cr * 0.3;
        flash.visible = fl > 0.01; shine(flash, fl);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, OFF, 0); } },
        /* the platen swings shut on the sheet, dwells for the impression and swings open */
        print: { dur: 1.8, run: function (k) {
          var a = k < 0.45 ? ei(seg(k, 0.08, 0.42)) : 1 - ss(seg(k, 0.58, 0.9));
          pose(a, ss(k), seg(k, 0, 1) / 6, bump(k, 0.4, 0.62), k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* make-ready: the disc turns under the rollers, the flywheel turns, the platen stays open */
        ink: { dur: 1.4, run: function (k) { pose(0.12 * bump(k, 0.1, 0.9), ss(k) * 0.5, ss(k) * 0.5, 0, k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* the platen stops half way, judders, amber */
        jam: { dur: 1.7, run: function (k) {
          var j = seg(k, 0.36, 1);
          pose(0.55 * ei(seg(k, 0.06, 0.36)) + (k > 0.36 ? 0.03 * swing(j, 5, 4) : 0), 0.4 * ss(seg(k, 0, 0.36)), 0, 0, k < 0.36 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.36 ? 1 : k < 0.85 ? blink(k, 10) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.75), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.4); if (K.live) { fw.rot[0] = -c; disc.rot[1] = c * 0.3; } } };
    }
  };

  /* ------------------------------------------------------------------ rack */
  PARTS.rack = {
    size: [1.6, 2.15, 1.6],
    acts: ['rest', 'post', 'refuse'].concat(names('post', 3)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pa = K.m('paper'), i;
      var pick = int(opt.slot, 1, 3, 2) - 1, SX = [-0.38, 0, 0.38], SY = 1.32, BZ = -0.55, FZ = BZ + 0.035;
      base(K, { label: lab(opt, 'PUBLISH') });
      /* two posts, the board with three windows, a header with the sign, a mast lamp */
      [-1, 1].forEach(function (s) {
        st.box(s * 0.64, 1.24, BZ, 0.06, 1.48, 0.06, 0.01);
        st.box(s * 0.64, 0.53, BZ, 0.18, 0.06, 0.24, 0.01);
        br.bolt(s * 0.64, 0.565, BZ + 0.08, 'y', 0.014);
      });
      dk.box(0, 1.34, BZ, 1.24, 1.0, 0.06, 0.016);
      for (i = 0; i < 3; i++) {
        var x = SX[i];
        nv.box(x, SY + 0.23, FZ, 0.33, 0.025, 0.012, 0); nv.box(x, SY - 0.23, FZ, 0.33, 0.025, 0.012, 0);
        nv.box(x - 0.165, SY, FZ, 0.025, 0.48, 0.012, 0); nv.box(x + 0.165, SY, FZ, 0.025, 0.48, 0.012, 0);
        br.bolt(x, SY + 0.26, FZ + 0.004, 'z', 0.01);
        if (i === pick) continue;
        pa.box(x, SY, FZ - 0.004, 0.27, 0.4, 0.008, 0.002);
        nv.box(x, SY + 0.14, FZ + 0.001, 0.2, 0.04, 0.004, 0);
        for (var q = 0; q < 4; q++) dk.box(x - 0.01, SY + 0.05 - q * 0.06, FZ + 0.001, 0.2, 0.014, 0.004, 0);
      }
      dk.box(0, 0.98, BZ + 0.05, 1.1, 0.04, 0.06, 0.008);
      nv.slab(0, 1.84, BZ, 1.38, 0.16, 0.14, 0.03, { bev: 0.015 });
      plate(K, opt.sign == null ? 'LIVE' : String(opt.sign), 0, 1.92, BZ + 0.07, 0.62, 0.11, 8);
      st.cyl(0.56, 2.04, BZ, 0.016, 0.08, { seg: 6, cap: 0 });
      var mast = K.lamp(0.56, 2.08, BZ, 0.042);
      var frame = K.own(cached('rackFrame', function (m) { m.box(0, 0.235, 0, 0.34, 0.02, 0.01, 0); m.box(0, -0.235, 0, 0.34, 0.02, 0.01, 0); m.box(-0.17, 0, 0, 0.02, 0.49, 0.01, 0); m.box(0.17, 0, 0, 0.02, 0.49, 0.01, 0); }), BLUE, [SX[pick], SY, FZ + 0.012], null, { cast: false });
      /* the copy that goes up: it lifts off the product and stands in the free window */
      var fg = K.grp(), fp = K.m('paper', fg, { cast: false }), fn = K.m('navy', fg, { cast: false });
      fp.box(0, 0, 0, 0.27, 0.4, 0.008, 0.002);
      fn.box(0, 0.14, 0.005, 0.2, 0.04, 0.004, 0);
      for (i = 0; i < 4; i++) fn.box(-0.01, 0.05 - i * 0.06, 0.005, 0.2, 0.014, 0.004, 0);
      K.flush();
      var T = [SX[pick], SY, FZ - 0.004];
      function place(u, h) {
        /* u 0 = flat on the product, 1 = upright in its window; h lifts it on the way */
        var a = ss(u);
        fg.pos[0] = T[0] * a; fg.pos[1] = DECK + 0.03 + (T[1] - DECK - 0.03) * a + h; fg.pos[2] = T[2] * a;
        fg.rot[0] = -HALF * (1 - a);
      }
      function pose(fv, u, h, fc, fl, mc, mv, lc, lv) {
        fg.visible = fv; place(u, h);
        frame.color = fc; frame.glowColor = fc; frame.visible = fl > 0.01; shine(frame, fl);
        light(mast, mc, mv); K.status(lc, lv);
      }
      function post() {
        return { dur: 2.0, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(true, seg(k, 0.12, 0.72), 0.25 * bump(k, 0.12, 0.72), k < 0.72 ? BLUE : GREEN, k < 0.72 ? 0.3 : 1, k < 0.72 ? BLUE : GREEN, k < 0.72 ? blink(k, 8) * 0.7 : 1, k < 0.72 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(false, 0, 0, BLUE, 0, BLUE, 0.35, OFF, 0); } },
        post: post(),
        /* the copy rises half way, the window flashes red, the copy drops back: not published */
        refuse: { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var bad = k > 0.4;
          pose(k < 0.92, 0.42 * (ss(seg(k, 0.1, 0.4)) - ss(seg(k, 0.5, 0.8))), 0.18 * bump(k, 0.1, 0.8), bad ? RED : BLUE, bad ? (k < 0.85 ? blink(k, 9) : 1) : 0.3, bad ? RED : BLUE, 1, bad ? RED : BLUE, bad && k < 0.85 ? blink(k, 9) : 1);
        } }
      };
      for (i = 0; i < 3; i++) acts['post' + (i + 1)] = post();
      acts.rest.run(0);
      return { anchors: anchors(2.14), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) light(mast, BLUE, 0.3 + 0.2 * Math.sin(t * 2.2 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- proof */
  PARTS.proof = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'read', 'mark', 'pass'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pa = K.m('paper'), i;
      var RY = 1.42, RZ = -0.66, PARK = -0.3, LY = 0.9, TC = [0, 0.86, -0.56], TT = [0.62, 0, 0];
      base(K, { label: lab(opt, 'PROOF') });
      /* the light table: a cabinet, a slanted glass top with the master proof on it */
      st.slab(0, 0.5, -0.56, 1.3, 0.3, 0.4, 0.05, { bev: 0.025 });
      dk.at(TC, TT, function (m) {
        m.box(0, -0.02, 0, 1.3, 0.05, 0.44, 0.012);
        [-1, 1].forEach(function (s) { m.box(s * 0.63, 0.015, 0, 0.04, 0.03, 0.44, 0.006); m.box(0, 0.015, s * 0.21, 1.3, 0.03, 0.03, 0.006); });
      });
      var glass = K.own(cached('proofGlass', function (m) { m.box(0, 0, 0, 1.2, 0.012, 0.38, 0.002); }), 'steel', null, null, { cast: false, metal: 0, rough: 0.25 });
      glass.pos = [TC[0], TC[1] + 0.012 * Math.cos(TT[0]), TC[2] + 0.012 * Math.sin(TT[0])]; glass.rot = TT.slice();
      pa.at(TC, TT, function (m) { [-0.36, 0, 0.36].forEach(function (x) { m.box(x, 0.022, 0, 0.3, 0.006, 0.32, 0.002); }); });
      nv.at(TC, TT, function (m) {
        [-0.36, 0, 0.36].forEach(function (x) {
          m.box(x, 0.027, -0.11, 0.22, 0.004, 0.04, 0);
          for (var q = 0; q < 4; q++) m.box(x - 0.01, 0.027, -0.04 + q * 0.045, 0.22, 0.004, 0.014, 0);
        });
      });
      var flag = K.own(cached('proofFlag', function (m) { m.box(0, 0.06, 0, 0.012, 0.12, 0.012, 0); m.box(0.045, 0.1, 0, 0.08, 0.05, 0.008, 0.003); }), 'danger', null, null, { cast: false });
      var tick = K.own(cached('proofTick', function (m) { m.at([0, 0, 0], [-HALF, 0, 0], function (q) { q.prism([[-0.07, 0.0], [-0.04, -0.03], [0, 0.02], [0.09, -0.08], [0.11, -0.05], [0, 0.07]], 0.014); }); }), 'success', null, null, { cast: false });
      function onTable(n, x, lift) {
        var c = Math.cos(TT[0]), s = Math.sin(TT[0]), h = 0.03 + lift;
        n.pos = [TC[0] + x, TC[1] + h * c, TC[2] + h * s]; n.rot = TT.slice();
      }
      onTable(flag, 0.1, 0); onTable(tick, 0.36, 0.006);
      /* the boom: two posts and a rail at the back, a carriage, an arm with a ring loupe */
      [-1, 1].forEach(function (s) { st.box(s * 0.64, 1.0, RZ, 0.06, 1.0, 0.06, 0.01); br.bolt(s * 0.64, 1.51, RZ, 'y', 0.016); });
      st.box(0, RY, RZ, 1.34, 0.06, 0.08, 0.012, true);
      var cg = K.grp([PARK, 0, 0]), cm = K.m('steelDark', cg);
      cm.box(0, RY, RZ, 0.16, 0.13, 0.14, 0.018);
      var ag = K.grp([0, 0, 0], null, cg), am = K.m('brass', ag), ab = am;
      am.box(0, RY - 0.02, RZ + 0.25, 0.05, 0.04, 0.5, 0.008);
      am.box(0, (RY + LY) / 2, RZ + 0.5, 0.03, RY - LY, 0.03, 0.006);
      ab.tube(0, LY, RZ + 0.5, 0.13, 0.105, 0.04, { seg: 20 });
      ab.box(0, LY + 0.04, RZ + 0.5, 0.03, 0.05, 0.03, 0.006);
      var ring = K.own(cached('proofRing', function (m) { m.tube(0, 0, 0, 0.104, 0.085, 0.012, { seg: 20, bev: 0 }); }), BLUE, [0, LY - 0.024, RZ + 0.5], ag, { cast: false });
      K.flush();
      var reach = -RZ - 0.5;
      function pose(x, ext, rc, rv, gl, fu, tv, lc, lv) {
        cg.pos[0] = x; ag.pos[2] = ext * reach;
        light(ring, rc, rv);
        glass.color = gl > 0.02 ? CREAM : 'steel'; glass.glowColor = CREAM; shine(glass, gl);
        flag.visible = fu > 0.01; flag.scale[1] = Math.max(0.01, fu);
        tick.visible = tv > 0.01; shine(tick, tv * 0.6);
        K.status(lc, lv);
      }
      function reachIn(k, a, b) { return ss(seg(k, a, b)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(PARK, 0, BLUE, 0, 0, 0, 0, OFF, 0); } },
        /* the table lights, the loupe comes over the product and reads it left to right and back */
        read: { dur: 2.2, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var e = reachIn(k, 0.04, 0.2) - reachIn(k, 0.84, 0.98), sw = Math.sin(seg(k, 0.2, 0.84) * TAU) * 0.28;
          pose(PARK * (1 - e) + sw * e, e, k < 0.84 ? BLUE : GREEN, 0.9, 0.85 * bump(k, 0.02, 1.0) + (k > 0.9 ? 0.3 : 0), 0, 0, k < 0.84 ? BLUE : GREEN, 1);
        } },
        /* the loupe stops on a line, its ring turns red and a red flag rises on the master proof */
        mark: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var e = reachIn(k, 0.04, 0.25), bad = k > 0.4;
          pose(PARK * (1 - e) + 0.1 * e, e, bad ? RED : BLUE, bad && k < 0.85 ? blink(k, 9) : 1, 0.6, back(seg(k, 0.4, 0.62)), 0, bad ? AMBER : BLUE, bad && k < 0.85 ? blink(k, 9) : 1);
        } },
        /* a short look, the ring turns green and a green tick lights on the master proof */
        pass: { dur: 1.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var e = reachIn(k, 0.04, 0.3) - reachIn(k, 0.75, 0.95);
          pose(PARK * (1 - e), e, k < 0.4 ? BLUE : GREEN, 1, 0.5, 0, eo(seg(k, 0.4, 0.6)), k < 0.4 ? BLUE : GREEN, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) cg.pos[0] = PARK + 0.03 * Math.sin(t * 0.7 + K.ph); } };
    }
  };

  /* --------------------------------------------------------------- counter */
  PARTS.counter = {
    size: [1.6, 1.55, 1.6],
    acts: ['rest', 'count', 'tally', 'short', 'count2', 'count3', 'tally2', 'tally3'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var VALS = (opt.values && opt.values.length ? opt.values : [opt.value == null ? 7 : opt.value]).slice(0, 3).map(function (v) { return int(v, 0, 999, 7); }), WY = 1.02, WZ = -0.5, R = 0.17, XS = [-0.21, 0, 0.21], STEP = TAU / 10;
      base(K, { label: lab(opt, 'COUNT') });
      /* the counting head: a cast housing, a window of three number wheels, a crank, a tape */
      st.slab(0, 0.5, -0.56, 0.86, 0.2, 0.4, 0.05, { bev: 0.025 });
      dk.slab(0, 0.7, -0.53, 0.8, 0.66, 0.36, 0.08, { bev: 0.04 });
      nv.box(0, WY, -0.345, 0.72, 0.3, 0.03, 0.012);
      dk.box(0, WY, -0.328, 0.64, 0.2, 0.006, 0);
      [-1, 1].forEach(function (s) { br.bolt(s * 0.33, WY + 0.12, -0.328, 'z', 0.012); br.bolt(s * 0.33, WY - 0.12, -0.328, 'z', 0.012); });
      st.cyl(0, WY, WZ, 0.025, 0.7, { ax: 'x', seg: 8 });
      nv.box(0, 0.79, -0.345, 0.5, 0.07, 0.03, 0.01);
      st.at([0, 1.36, -0.6], [-0.5, 0, 0], function (m) { m.box(0, 0, 0, 0.16, 0.008, 0.2, 0.002); });
      dk.box(0, 1.36, -0.56, 0.22, 0.03, 0.06, 0.008);
      /* three wheels: paper drums with the ten digits round their rims */
      var drum = cached('ctrDrum', function (m) { m.cyl(0, 0, 0, R, 0.17, { ax: 'x', seg: 20, bev: 0.01 }); });
      var digits = cached('ctrDigits', function (m) {
        for (var d = 0; d < 10; d++) (function (a, dd) { m.at([0, Math.sin(a) * (R + 0.002), Math.cos(a) * (R + 0.002)], [-a, 0, 0], function (q) { q.text(String(dd), 0, 0, 0, 0.075); }); })(d * STEP, d);
      });
      var wheels = XS.map(function (x) { var g = K.grp([x, WY, WZ]); K.own(drum, 'paper', null, g, { rough: 0.5 }); K.own(digits, 'navy', null, g, { cast: false }); return g; });
      /* the crank on the right cheek */
      var cr = K.grp([0.42, WY, WZ]), cm = K.m('brass', cr);
      cm.cyl(0, 0, 0, 0.09, 0.03, { ax: 'x', seg: 14 });
      cm.box(0.03, 0.1, 0, 0.025, 0.2, 0.03, 0.006);
      cm.cyl(0.07, 0.19, 0, 0.022, 0.08, { ax: 'x', seg: 8 });
      /* the '=' bar under the window: it lights when the count ties */
      var eq = K.own(cached('ctrEq', function (m) { m.box(0, 0.016, 0, 0.36, 0.018, 0.012, 0.003); m.box(0, -0.016, 0, 0.36, 0.018, 0.012, 0.003); }), OFF, [0, 0.79, -0.326], null, { cast: false });
      K.flush();
      function pose(w, cv, ec, ev, lc, lv) {
        for (var j = 0; j < 3; j++) wheels[j].rot[0] = w[j] * STEP;
        cr.rot[0] = -cv * TAU;
        light(eq, ec, ev); K.status(lc, lv);
      }
      var W = [0, 0, 0];
      /* each wheel spins on, the right one longest, and stops on its digit from left to right */
      function roll(k, off, v) {
        var dig = [Math.floor(v / 100) % 10, Math.floor(v / 10) % 10, v % 10];
        for (var j = 0; j < 3; j++) {
          var target = dig[j] + (j === 2 ? off : 0), turns = (j + 1) * 10;
          W[j] = (target + turns) * ss(seg(k, 0.04, 0.5 + j * 0.12));
        }
        return W;
      }
      function count(v) { return { dur: 2.0, run: function (k) { if (k <= 0) return acts.rest.run(0); pose(roll(k, 0, v), ss(seg(k, 0, 0.74)) * 3, GREEN, 0.5 * eo(seg(k, 0.76, 0.9)), k < 0.75 ? BLUE : GREEN, 1); } }; }
      /* the count, then the '=' bar lights green: the parts add up to the total */
      function tally(v) {
        return { dur: 2.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(roll(seg(k, 0, 0.8), 0, v), ss(seg(k, 0, 0.6)) * 3, GREEN, k < 0.66 ? 0 : k < 0.9 ? 0.6 + 0.4 * blink(k, 7) : 1, k < 0.66 ? BLUE : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose([0, 0, 0], 0, OFF, 0, OFF, 0); } },
        count: count(VALS[0]), tally: tally(VALS[0]),
        /* the right wheel stops between two digits, the '=' bar blinks amber: it does not tie */
        short: { dur: 2.2, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(roll(seg(k, 0, 0.8), -0.5, VALS[0]), ss(seg(k, 0, 0.6)) * 3, AMBER, k < 0.7 ? 0 : k < 0.9 ? blink(k, 10) : 1, k < 0.7 ? BLUE : AMBER, k < 0.7 ? 1 : k < 0.9 ? blink(k, 10) : 1);
        } }
      };
      for (i = 2; i <= 3; i++) { acts['count' + i] = count(VALS[Math.min(i, VALS.length) - 1]); acts['tally' + i] = tally(VALS[Math.min(i, VALS.length) - 1]); }
      acts.rest.run(0);
      return { anchors: anchors(1.42), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.25); if (K.live) cr.rot[0] = -c; } };
    }
  };

  /* ----------------------------------------------------------------- scale */
  PARTS.scale = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'weigh', 'tilt', 'tiltL', 'tiltR'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), i;
      var PY = 1.36, PZ = -0.53, ARM = 0.4, HANG = 0.48, MAX = 0.2, G0 = 0.64, G1 = 1.6;
      var sgn = /^l/i.test(String(opt.side || 'right')) ? 1 : -1;
      base(K, { label: lab(opt, 'AUDIT') });
      /* the case: a plinth, four posts, a roof with a read-out; glass on three sides, a sliding front door */
      st.slab(0, 0.5, PZ, 1.24, 0.14, 0.48, 0.05, { bev: 0.025 });
      [[-0.6, -0.75], [0.6, -0.75], [-0.6, -0.31], [0.6, -0.31]].forEach(function (p) { st.box(p[0], (G0 + G1) / 2, p[1], 0.04, G1 - G0, 0.04, 0.008); });
      dk.slab(0, G1, PZ, 1.28, 0.09, 0.52, 0.04, { bev: 0.02 });
      dk.box(0, G1 + 0.045, -0.262, 0.5, 0.07, 0.012, 0.004);
      st.text('= 0.00', -0.02, G1 + 0.045, -0.255, 0.04);
      var panes = K.own(cached('scalePanes', function (m) {
        m.box(0, (G0 + G1) / 2, -0.752, 1.16, G1 - G0 - 0.02, 0.008, 0);
        m.box(-0.6, (G0 + G1) / 2, PZ, 0.008, G1 - G0 - 0.02, 0.4, 0); m.box(0.6, (G0 + G1) / 2, PZ, 0.008, G1 - G0 - 0.02, 0.4, 0);
      }), 'steel', null, null, { cast: false, alpha: 0.16, rough: 0.06, metal: 0 });
      var door = K.own(cached('scaleDoor', function (m) { m.box(0, 0, 0, 1.16, G1 - G0 - 0.02, 0.008, 0); m.box(0, -(G1 - G0) / 2 + 0.03, 0.01, 0.3, 0.02, 0.02, 0.006); }), 'steel', [0, (G0 + G1) / 2, -0.3], null, { cast: false, alpha: 0.16, rough: 0.06, metal: 0 });
      /* inside: column, bearing, the pointer scale */
      st.cyl(0, (G0 + PY) / 2, PZ - 0.1, 0.04, PY - G0, { seg: 12 });
      st.box(0, PY, PZ - 0.08, 0.09, 0.1, 0.06, 0.014);
      dk.at([0, PY - 0.06, PZ - 0.06], ZERO, function (m) { m.prism(arc(0, 0, 0.36, -HALF - 0.35, -HALF + 0.35, 6).concat(arc(0, 0, 0.27, -HALF + 0.35, -HALF - 0.35, 6)), 0.012, { rim: false }); });
      for (i = -2; i <= 2; i++) (function (j) { st.at([0, PY - 0.06, PZ - 0.052], [0, 0, j * 0.15], function (m) { m.box(0, -0.31, 0, j ? 0.008 : 0.016, j ? 0.05 : 0.08, 0.004, 0); }); })(i);
      var bg = K.grp([0, PY, PZ]), bm = K.m('brass', bg);
      bm.box(0, 0, 0, ARM * 2 + 0.08, 0.04, 0.035, 0.012);
      bm.cyl(0, 0, 0, 0.055, 0.06, { ax: 'z', seg: 12 });
      bm.prism([[-0.012, 0], [0.012, 0], [0.005, -0.32], [0, -0.35], [-0.005, -0.32]], 0.01, { rim: false });
      function pan(m) {
        for (var j = 0; j < 3; j++) { var a = j / 3 * TAU + 0.5; m.rod([0, -0.02, 0], [Math.cos(a) * 0.15, -HANG + 0.03, Math.sin(a) * 0.15], 0.01); }
        m.cyl(0, -HANG + 0.01, 0, 0.17, 0.02, { seg: 14, bev: 0 });
        m.tube(0, -HANG + 0.028, 0, 0.18, 0.155, 0.025, { seg: 14 });
      }
      var pl = K.grp(), pr = K.grp();
      K.own(cached('scalePanL', function (m) { pan(m); m.box(0, -HANG + 0.06, 0, 0.2, 0.06, 0.16, 0.01); m.box(0.01, -HANG + 0.12, -0.005, 0.18, 0.05, 0.15, 0.01); }), 'navy', null, pl);
      K.own(cached('scalePanR', function (m) {
        pan(m);
        [[-0.05, 0.02, 0.07, 0.11], [0.07, -0.03, 0.05, 0.08]].forEach(function (w) {
          m.cyl(w[0], -HANG + 0.02 + w[3] / 2, w[1], w[2], w[3], { seg: 10 });
          m.cyl(w[0], -HANG + 0.02 + w[3] + 0.016, w[1], w[2] * 0.4, 0.035, { seg: 6 });
        });
      }), 'brass', null, pr);
      var read = K.lamp(0.36, G1 + 0.045, -0.262, 0.03, 'z');
      K.flush();
      function beam(th) {
        var c = Math.cos(th) * ARM, s = Math.sin(th) * ARM;
        bg.rot[2] = th; pl.pos[0] = -c; pl.pos[1] = PY - s; pl.pos[2] = PZ; pr.pos[0] = c; pr.pos[1] = PY + s; pr.pos[2] = PZ;
      }
      function pose(th, dr, rc, rv, lc, lv) { beam(th); door.pos[1] = (G0 + G1) / 2 + dr * 0.62; light(read, rc, rv); K.status(lc, lv); }
      function tilt(sg) {
        return { dur: 2.2, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var bad = k > 0.55;
          pose(sg * MAX * (eo(seg(k, 0.15, 0.55)) + 0.4 * swing(seg(k, 0.15, 0.95), 3, 2.5)), ss(seg(k, 0.02, 0.15)) - ss(seg(k, 0.85, 1)), bad ? AMBER : BLUE, bad && k < 0.9 ? blink(k, 10) : 1, bad ? AMBER : BLUE, bad && k < 0.9 ? blink(k, 10) : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, OFF, 0); } },
        /* the door lifts, the beam swings and settles level, the door shuts: the two sides agree */
        weigh: { dur: 2.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(MAX * 1.4 * swing(seg(k, 0.12, 0.85), 3, 2.2), ss(seg(k, 0.02, 0.14)) - ss(seg(k, 0.84, 0.98)), k < 0.8 ? BLUE : GREEN, 1, k < 0.8 ? BLUE : GREEN, 1);
        } },
        tilt: tilt(sgn), tiltL: tilt(1), tiltR: tilt(-1)
      };
      acts.rest.run(0);
      return { anchors: anchors(1.72), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) beam(0.012 * Math.sin(t * 1.3 + K.ph)); } };
    }
  };

  /* ------------------------------------------------------------------ quiz */
  PARTS.quiz = {
    size: [1.6, 1.9, 1.6],
    acts: ['rest', 'ask', 'right', 'wrong'].concat(names('right', 4), names('wrong', 4)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var ANS = int(opt.answer, 1, 4, 2) - 1, PICK = int(opt.pick, 1, 4, 1) - 1, TXT = String(opt.text == null ? 'Q' : opt.text).slice(0, 6);
      var DC = [0, 1.0, -0.47], DT = [0.62, 0, 0], FC = [0, 1.5, -0.6], CZ = -0.4;
      base(K, { label: lab(opt, 'QUIZ') });
      /* the console: a cabinet with a sloped desk of four answer buttons, a backboard with the card window */
      nv.slab(0, 0.5, -0.57, 1.3, 0.44, 0.4, 0.06, { bev: 0.03 });
      dk.at(DC, DT, function (m) { m.box(0, 0, 0, 1.3, 0.06, 0.36, 0.016); });
      st.at(DC, DT, function (m) {
        m.box(0, 0.034, 0, 1.24, 0.01, 0.3, 0.004);
        ['A', 'B', 'C', 'D'].forEach(function (c, j) { m.text(c, -0.45 + j * 0.3, 0.04, 0.1, 0.06, { rot: [-HALF, 0, 0] }); });
      });
      var dg = K.grp(DC, DT), lp = [];
      for (i = 0; i < 4; i++) lp.push(K.lamp(-0.45 + i * 0.3, 0.05, -0.03, 0.07, 'y', dg));
      dk.slab(0, 1.0, -0.66, 1.2, 0.78, 0.18, 0.05, { bev: 0.025 });
      st.box(0, FC[1], -0.565, 0.7, 0.44, 0.012, 0.004);
      nv.box(0, FC[1], -0.556, 0.62, 0.36, 0.012, 0.004);
      [-1, 1].forEach(function (s) { br.bolt(s * 0.32, FC[1] + 0.19, -0.557, 'z', 0.012); br.bolt(s * 0.32, FC[1] - 0.19, -0.557, 'z', 0.012); });
      st.cyl(0, FC[1], CZ, 0.012, 0.64, { ax: 'x', seg: 6 });
      [-1, 1].forEach(function (s) { st.box(s * 0.33, FC[1], (CZ - 0.57) / 2, 0.04, 0.05, -0.57 - CZ, 0.008); });
      /* the card flips over on a shaft across the window: '?' at rest, the question's word behind */
      var cg = K.grp([0, FC[1], CZ]), cp = K.m('paper', cg), cn = K.m('navy', cg);
      cp.box(0, 0, 0, 0.52, 0.3, 0.014, 0.004);
      cn.text('?', 0, 0, 0.0085, 0.2);
      cn.text(TXT, 0, 0, -0.0085, Math.min(0.12, 0.44 * 7 / Math.max(1, TXT.length * 6 - 1)), { rot: [PI, 0, 0] });
      cn.box(0, 0.12, -0.0085, 0.46, 0.022, 0.003, 0); cn.box(0, -0.12, -0.0085, 0.46, 0.022, 0.003, 0);
      var bell = K.lamp(0, 1.8, -0.66, 0.06);
      K.flush();
      var C = [OFF, OFF, OFF, OFF], V = [0, 0, 0, 0];
      function pose(flip, chase, g, gv, r, rv, bc, bv, lc, lv) {
        cg.rot[0] = flip * PI;
        for (var j = 0; j < 4; j++) {
          if (j === r) { C[j] = RED; V[j] = rv; }
          else if (j === g) { C[j] = GREEN; V[j] = gv; }
          else if (chase >= 0) { C[j] = BLUE; V[j] = Math.floor(chase) % 4 === j ? 0.9 : 0.12; }
          else { C[j] = OFF; V[j] = 0; }
        }
        lamps(lp, C, V); light(bell, bc, bv); K.status(lc, lv);
      }
      function right(n) {
        return { dur: 1.4, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(1, k < 0.3 ? seg(k, 0, 0.3) * 8 : -1, k < 0.3 ? -1 : n, k < 0.3 ? 0 : 1, -1, 0, GREEN, k > 0.3 ? 0.6 + 0.4 * bump(k, 0.3, 0.7) : 0, k < 0.3 ? BLUE : GREEN, 1);
        } };
      }
      /* the chosen lamp blinks red and stays red; then the right one lights green */
      function wrong(n) {
        return { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var bad = k > 0.25, show = k > 0.62 && n !== ANS;
          pose(1, k < 0.25 ? seg(k, 0, 0.25) * 8 : -1, show ? ANS : -1, show ? eo(seg(k, 0.62, 0.75)) : 0, bad ? n : -1, bad && k < 0.6 ? blink(k, 10) : 1, RED, bad ? (k < 0.6 ? blink(k, 10) : 0.8) : 0, bad ? RED : BLUE, bad && k < 0.6 ? blink(k, 10) : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, -1, -1, 0, -1, 0, OFF, 0, OFF, 0); } },
        /* the card flips over to the question, the four buttons light in turn: choose */
        ask: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(back(seg(k, 0.05, 0.45)), seg(k, 0.3, 1) * 8, -1, 0, -1, 0, BLUE, 0.4 * bump(k, 0, 0.5), k < 0.9 ? BLUE : GREEN, 1);
        } },
        right: right(ANS), wrong: wrong(PICK)
      };
      for (i = 0; i < 4; i++) { acts['right' + (i + 1)] = right(i); acts['wrong' + (i + 1)] = wrong(i); }
      acts.rest.run(0);
      return { anchors: anchors(1.82), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) { var u = t * 0.8 + K.ph; for (var j = 0; j < 4; j++) { C[j] = BLUE; V[j] = Math.floor(u) % 4 === j ? 0.28 : 0.05; } lamps(lp, C, V); } } };
    }
  };

  /* ----------------------------------------------------------------- gauge */
  PARTS.gauge = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'rise', 'rise2', 'best'].concat(names('score', 4)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), pa = K.m('paper'), ok = K.m('success'), i;
      var C = [0, 1.32, -0.5], TILT = [-0.22, 0, 0], R = 0.5;
      function pct(v, d) { v = v == null || isNaN(v) ? d : +v; return (v < 0 ? 0 : v > 100 ? 100 : v) / 100; }
      var VAL = pct(opt.value, 95), VAL2 = pct(opt.value2, VAL * 100), BEST = pct(opt.best, VAL * 100), BANDS = opt.bands !== false;
      var MARK = (opt.marks && opt.marks.length ? opt.marks : [50, 70, 90]).slice(0, 3).map(function (v) { return int(v, 1, 99, 50) / 100; });
      var REP = [MARK[0] * 0.6, (MARK[0] + MARK[1]) / 2, (MARK[1] + MARK[2]) / 2, (MARK[2] + 1) / 2];
      function ang(p) { return 1.25 * PI - 1.5 * PI * p; }
      base(K, { label: lab(opt, 'SCORE') });
      /* pedestal, a round housing, a paper face with four bands, figures at the band edges */
      st.slab(0, 0.5, -0.56, 0.6, 0.18, 0.36, 0.05, { bev: 0.025 });
      st.at(C, TILT, function (m) {
        m.box(0, -0.42, -0.1, 0.26, 0.5, 0.12, 0.02);
        m.cyl(0, 0, -0.045, R, 0.09, { ax: 'z', seg: 32 });
      });
      nv.at(C, TILT, function (m) { m.tube(0, 0, 0.02, R, R - 0.06, 0.06, { ax: 'z', seg: 32 }); });
      pa.at(C, TILT, function (m) { m.cyl(0, 0, 0.004, R - 0.05, 0.02, { ax: 'z', seg: 32, cap: 1, bev: 0 }); });
      function band(m, p0, p1) { var a1 = ang(p0), a0 = ang(p1); m.at(C, TILT, function (q) { q.tube(0, 0, 0.016, R - 0.075, R - 0.125, 0.008, { ax: 'z', seg: Math.max(3, Math.round((a1 - a0) * 8)), a0: -a1, arc: (a1 - a0) / TAU, bev: 0, inner: false }); }); }
      if (BANDS) { band(br, 0, MARK[0]); band(st, MARK[0], MARK[1]); band(nv, MARK[1], MARK[2]); band(ok, MARK[2], 1); }
      else band(nv, 0, 1);
      nv.at(C, TILT, function (m) {
        for (var j = 0; j <= 20; j++) { var a = ang(j / 20); (function (aa, big) { m.at([Math.cos(aa) * (R - 0.16), Math.sin(aa) * (R - 0.16), 0.017], [0, 0, aa - HALF], function (q) { q.box(0, 0, 0, big ? 0.012 : 0.006, big ? 0.05 : 0.026, 0.003, 0); }); })(a, j % 5 === 0); }
        (BANDS ? [0].concat(MARK, [1]) : [0, 0.5, 1]).forEach(function (p) { var a = ang(p); m.text(String(Math.round(p * 100)), Math.cos(a) * (R - 0.25), Math.sin(a) * (R - 0.25), 0.017, 0.05); });
        m.text('%', 0, -0.2, 0.017, 0.05);
      });
      /* the needle, and the brass best marker that rides the rim */
      var dg = K.grp(C, TILT), ng = K.grp([0, 0, 0.04], null, dg), nm = K.m('steelDark', ng);
      nm.at(ZERO, ZERO, function (m) { m.prism([[-0.022, -0.09], [0.022, -0.09], [0.008, R - 0.11], [-0.008, R - 0.11]], 0.014, { rim: false }); });
      nm.cyl(0, 0, 0, 0.045, 0.03, { ax: 'z', seg: 12, cap: 1 });
      br.at(C, TILT, function (m) { m.cyl(0, 0, 0.06, 0.022, 0.02, { ax: 'z', seg: 10, cap: 1 }); });
      var mg = K.grp([0, 0, 0.05], null, dg), mm = K.m('brass', mg);
      mm.at([0, R - 0.035, 0], ZERO, function (m) { m.prism([[-0.04, 0.03], [0.04, 0.03], [0, -0.04]], 0.03); });
      var star = K.lamp(0, C[1] + R + 0.06, C[2] - 0.08, 0.055);
      K.flush();
      function pose(p, b, sc, sv, lc, lv) {
        ng.rot[2] = ang(p) - HALF; mg.rot[2] = ang(b) - HALF;
        light(star, sc, sv); K.status(lc, lv);
      }
      function to(p, good) {
        return { dur: 1.8, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var u = eo(seg(k, 0.05, 0.6)) + 0.06 * swing(seg(k, 0.45, 0.95), 2, 3);
          pose(p * u, 0, OFF, 0, k < 0.6 ? BLUE : good ? GREEN : AMBER, k < 0.6 ? 1 : good || k > 0.9 ? 1 : blink(k, 8));
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, OFF, 0); } },
        rise: to(VAL, !BANDS || VAL >= MARK[0]), rise2: to(VAL2, !BANDS || VAL2 >= MARK[0]),
        /* the needle stands at the score, the brass marker climbs to it and the star lamp lights gold */
        best: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(VAL, BEST * ss(seg(k, 0.1, 0.7)), [1.3, 1.0, 0.3], k < 0.7 ? 0 : 0.7 + 0.3 * bump(k, 0.7, 1), k < 0.7 ? BLUE : GREEN, 1);
        } }
      };
      for (i = 0; i < 4; i++) acts['score' + (i + 1)] = to(REP[i], i > 0);
      acts.rest.run(0);
      return { anchors: anchors(1.95), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) ng.rot[2] = ang(0.012 + 0.008 * Math.sin(t * 1.9 + K.ph)) - HALF; } };
    }
  };

  /* ------------------------------------------------------------------ stop */
  PARTS.stop = {
    size: [1.6, 1.95, 1.6],
    acts: ['rest', 'arrive', 'award', 'hold'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var DATE = String(opt.date == null ? '2026' : opt.date).toUpperCase().slice(0, 20), BZ = -0.56, FY = 1.2, HY = 1.04, HZ = -0.4;
      var word = lab(opt, 'STOP');
      base(K, { label: word });
      /* a station sign: two posts, a board with the stop's name, a date box with a flap below it */
      [-1, 1].forEach(function (s) {
        st.cyl(s * 0.56, 1.18, BZ, 0.035, 1.36, { seg: 10 });
        st.cyl(s * 0.56, 0.53, BZ, 0.07, 0.06, { seg: 10 });
      });
      nv.slab(0, 1.48, BZ, 1.24, 0.3, 0.1, 0.04, { bev: 0.02 });
      plate(K, String(word).slice(0, 10), 0, 1.63, BZ + 0.05, 1.0, 0.2);
      dk.box(0, FY, BZ, 0.92, 0.26, 0.14, 0.02);
      st.box(0, FY, BZ + 0.072, 0.84, 0.2, 0.004, 0);
      var FZ = -0.37, fg = K.grp([0, FY, FZ]), fn = K.m('navy', fg), fp = K.m('paper', fg);
      fn.box(0, 0, 0, 0.8, 0.18, 0.016, 0.004);
      fp.text('- - -', 0, 0, 0.0085, 0.07);
      /* the date on the back of the flap; a long one (over 12) breaks at the space nearest the middle */
      var LN = [DATE];
      if (DATE.length > 12 && DATE.indexOf(' ') > 0) {
        var cut = -1;
        for (var c = 0; c < DATE.length; c++) if (DATE[c] === ' ' && (cut < 0 || Math.abs(c - DATE.length / 2) < Math.abs(cut - DATE.length / 2))) cut = c;
        LN = [DATE.slice(0, cut), DATE.slice(cut + 1)];
      }
      var LH = Math.min(LN.length > 1 ? 0.062 : 0.1, 0.72 * 7 / Math.max(1, Math.max(LN[0].length, LN[LN.length - 1].length) * 6 - 1));
      /* the flap turns over, so the first line sits on the lower half of the group */
      LN.forEach(function (l, j) { fp.text(l, 0, LN.length > 1 ? (j ? 0.042 : -0.042) : 0, -0.0085, LH, { rot: [PI, 0, 0] }); });
      st.cyl(0, FY, FZ, 0.01, 0.9, { ax: 'x', seg: 6 });
      [-1, 1].forEach(function (s) { st.box(s * 0.44, FY, (FZ + BZ + 0.07) / 2, 0.03, 0.05, BZ + 0.07 - FZ, 0.006); });
      /* the award head: an arm on a pivot at the back, a brass ring that comes down on the product */
      dk.box(0, HY - 0.25, HZ - 0.06, 0.12, 0.5, 0.1, 0.014);
      var hg = K.grp([0, HY, HZ]), hm = K.m('brass', hg);
      hm.cyl(0, 0, 0, 0.05, 0.14, { ax: 'x', seg: 10 });
      hm.box(0, 0, 0.24, 0.05, 0.04, 0.48, 0.008);
      hm.tube(0, -0.06, 0.48, 0.13, 0.1, 0.06, { seg: 18 });
      hm.box(0, -0.01, 0.48, 0.06, 0.06, 0.06, 0.008);
      var ring = K.own(cached('stopRing', function (m) { m.tube(0, 0, 0, 0.2, 0.17, 0.012, { seg: 22, bev: 0 }); }), 'gold', [0, DECK + 0.01, 0], null, { cast: false });
      K.flush();
      var DROP = 0.36;
      function pose(f, d, rg, tc, tv, lc, lv) {
        fg.rot[0] = f * PI; hg.rot[0] = d * DROP;
        ring.visible = rg > 0.01; ring.scale[0] = ring.scale[2] = 0.6 + 0.6 * rg; shine(ring, rg);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, BLUE, 0.2, OFF, 0); } },
        /* the flap turns over and shows the date of this stop */
        arrive: { dur: 1.4, run: function (k) { if (k <= 0) return acts.rest.run(0); pose(back(seg(k, 0.08, 0.55)), 0, 0, k < 0.55 ? BLUE : GREEN, 1, k < 0.55 ? BLUE : GREEN, 1); } },
        /* continues from arrive: the head comes down on the product, a gold ring flashes: a skill added */
        award: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(1, k < 0.45 ? ei(seg(k, 0.06, 0.4)) : 1 - ss(seg(k, 0.55, 0.9)), bump(k, 0.36, 0.9), [1.3, 1.0, 0.3], k < 0.4 ? 0.3 : 1, k < 0.6 ? BLUE : GREEN, 1);
        } },
        /* continues from arrive: the head stops half way, amber: in progress */
        hold: { dur: 1.6, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(1, 0.5 * ei(seg(k, 0.06, 0.4)) + 0.04 * swing(seg(k, 0.4, 0.9), 3, 3), 0, AMBER, k < 0.4 ? 0.3 : k < 0.85 ? blink(k, 8) : 1, k < 0.4 ? BLUE : AMBER, k < 0.4 ? 1 : k < 0.85 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.92), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) hg.rot[0] = 0.04 * Math.sin(t * 1.1 + K.ph); } };
    }
  };

  /* ================================ tokens ================================
     Origin = the middle of the underside. set(p) gets the token's own opt and,
     from the middle of a step's act on, what that step's `set` says. */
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
  var TAB = { open: AMBER, proof: AMBER, short: AMBER, progress: AMBER, approved: GREEN, tied: GREEN, right: GREEN, earned: GREEN, published: BLUE, best: GREEN, error: RED, wrong: RED };
  function tab(n, s) {
    var c = TAB[s];
    n.visible = !!c;
    if (c) { n.color = c; n.glowColor = c; shine(n, 0.6); }
  }
  /* page: a printed page with a header band, two text columns and a state tab */
  TOKENS.page = {
    states: ['none', 'proof', 'approved', 'published', 'redacted', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.48, T = 0.026;
      K.own(cached('pageSheet', function (m) { m.box(0, 0.008, 0, W + 0.01, 0.016, D + 0.01, 0.004); m.box(0, 0.02, 0, W, 0.012, D, 0.004); }), 'paper');
      K.own(cached('pageInk', function (m) {
        var y = T + 0.002, i;
        m.box(0, y, -D / 2 + 0.06, W - 0.06, 0.004, 0.05, 0);
        for (i = 0; i < 6; i++) { m.box(-0.085, y, -0.1 + i * 0.045, 0.15, 0.004, 0.014, 0); m.box(0.09, y, -0.1 + i * 0.045, 0.15, 0.004, 0.014, 0); }
        m.box(-0.1, y, D / 2 - 0.045, 0.12, 0.004, 0.01, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var bars = K.own(cached('pageBars', function (m) { [-0.055, 0.035, 0.125].forEach(function (z) { m.box(0, T + 0.005, z, W - 0.05, 0.006, 0.04, 0); }); }), INK, null, null, { cast: false, visible: false, metal: 0, rough: 0.7 });
      var tb = K.own(cached('pageTab', function (m) { m.box(W / 2 - 0.05, T + 0.007, -D / 2 + 0.045, 0.06, 0.008, 0.05, 0.002); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { bars.visible = s === 'redacted'; tab(tb, s === 'redacted' ? 'approved' : s); }) };
    }
  };
  /* figure: a block of metal type, its figure raised in brass on the top face */
  TOKENS.figure = {
    states: ['none', 'tied', 'short', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), txt = String(opt.text == null ? '123' : opt.text).toUpperCase().slice(0, 5);
      K.own(cached('figBlock', function (m) { m.box(0, 0.045, 0, 0.42, 0.09, 0.22, 0.012); m.box(0, 0.045, 0.111, 0.36, 0.02, 0.004, 0); }), 'steel');
      K.own(cached('figText' + txt, function (m) {
        var h = Math.min(0.12, 0.38 * 7 / Math.max(1, txt.length * 6 - 1));
        m.at([0, 0.0915, 0], [-HALF, 0, 0], function (q) { q.text(txt, 0, 0, 0, h); });
      }), 'brass', null, null, { cast: false });
      var tb = K.own(cached('figTab', function (m) { m.box(0, 0.03, 0.114, 0.3, 0.02, 0.006, 0.002); }), GREEN, null, null, { cast: false });
      return { top: 0.48, set: setter(opt, function (s) { tab(tb, s); }) };
    }
  };
  /* card: a question card with a '?' and four answer dots */
  TOKENS.card = {
    states: ['none', 'right', 'wrong'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.36, D = 0.46, T = 0.024;
      K.own(cached('cardBody', function (m) { m.box(0, T / 2, 0, W, T, D, 0.008); }), 'paper');
      K.own(cached('cardInk', function (m) {
        var y = T + 0.002;
        m.box(0, y, -D / 2 + 0.05, W - 0.04, 0.004, 0.06, 0);
        m.at([0, y, -0.04], [-HALF, 0, 0], function (q) { q.text('?', 0, 0, 0, 0.14); });
        for (var j = 0; j < 4; j++) m.cyl(-0.12 + j * 0.08, y, 0.15, 0.022, 0.004, { seg: 10, bev: 0 });
      }), opt.color || 'navy', null, null, { cast: false });
      var tb = K.own(cached('cardTab', function (m) { m.box(0, T + 0.004, D / 2 - 0.03, W - 0.06, 0.006, 0.03, 0.002); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { tab(tb, s); }) };
    }
  };
  /* badge: a brass medal with a raised star and a ribbon */
  TOKENS.badge = {
    states: ['none', 'best', 'low'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), star = [], i;
      for (i = 0; i < 10; i++) { var a = HALF + i * PI / 5, r = i % 2 ? 0.045 : 0.105; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
      K.own(cached('badgeRibbon', function (m) {
        m.at([-0.06, 0.012, 0.1], [0, 0.35, 0], function (q) { q.box(0, 0, 0.08, 0.09, 0.012, 0.2, 0.003); });
        m.at([0.06, 0.012, 0.1], [0, -0.35, 0], function (q) { q.box(0, 0, 0.08, 0.09, 0.012, 0.2, 0.003); });
      }), 'navy');
      var disc = K.own(cached('badgeDisc', function (m) {
        m.cyl(0, 0.03, 0, 0.17, 0.04, { seg: 24, bev: 0.01 });
        m.tube(0, 0.054, 0, 0.17, 0.145, 0.012, { seg: 24 });
        m.at([0, 0.058, 0], [-HALF, 0, 0], function (q) { q.prism(star, 0.012); });
      }), 'brass');
      return { top: 0.45, set: setter(opt, function (s) { disc.color = s === 'low' ? 'steel' : 'brass'; disc.glowColor = 'gold'; shine(disc, s === 'best' ? 0.65 : 0); }) };
    }
  };
  /* skill: a puck that gains one brass ring per stop. set({ rings: 0..5 }) */
  TOKENS.skill = {
    states: ['none', 'earned', 'progress'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), rings = [], cur = -1, n, st = 'none';
      K.own(cached('skillPuck', function (m) { m.cyl(0, 0.025, 0, 0.17, 0.05, { seg: 22, bev: 0.012 }); m.cyl(0, 0.052, 0, 0.11, 0.008, { seg: 18, bev: 0 }); }), 'steel');
      K.own(cached('skillCore', function (m) { m.cyl(0, 0.06, 0, 0.05, 0.03, { seg: 14 }); }), 'navy');
      for (n = 0; n < 5; n++) rings[n] = K.own(cached('skillRing' + n, function (m) {
        m.tube(0, 0.064 + n * 0.026, 0, 0.15 - n * 0.018, 0.1 - n * 0.014, 0.022, { seg: 16, bev: 0 });
      }), 'brass', null, null, { visible: false });
      function paint() {
        for (var j = 0; j < 5; j++) {
          var r = rings[j];
          r.visible = j < cur;
          r.color = st === 'progress' && j === cur - 1 ? AMBER : 'brass'; r.glowColor = st === 'progress' ? AMBER : 'gold';
          shine(r, st === 'earned' ? 0.55 : st === 'progress' && j === cur - 1 ? 0.6 : 0);
        }
      }
      function count(v) { v = int(v, 0, 5, 1); if (v !== cur) { cur = v; paint(); } }
      count(opt.rings);
      return { top: 0.45, set: setter(opt, function (s) { st = s; paint(); }, function (p) { if (p.rings != null) count(p.rings); }) };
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
      [-1, 1].forEach(function (s) { m.box(x, up - H / 2 - 0.05, s * 0.24, 0.06, H - 0.1, 0.06, 0.01); m.box(x, -h + 0.02, s * 0.24, 0.14, 0.04, 0.14, 0.008); });
      m.box(x, up - H * 0.55, 0, 0.04, 0.04, 0.48, 0.006);
    }
  }
  function turn(dk, st, br, c, yaw) {
    var h = c[1];
    dk.at(c, [0, yaw, 0], function (m) {
      m.box(0, -0.08, 0, TURN * 2, 0.06, TURN * 2, 0.014);
      if (h > 0.3) { m.box(0, -h / 2 - 0.05, 0, 0.16, h - 0.1, 0.16, 0.014); m.box(0, -h + 0.02, 0, 0.36, 0.04, 0.36, 0.01); }
    });
    st.at(c, [0, yaw, 0], function (m) { for (var j = 0; j < 5; j++) m.cyl(-0.24 + j * 0.12, -0.03, 0, 0.032, 0.56, { ax: 'z', seg: 8, cap: 1 }); });
    br.at(c, [0, yaw, 0], function (m) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { m.bolt(q[0] * 0.29, -0.046, q[1] * 0.29, 'y', 0.016); }); });
  }
  /* feed: a roller table with side guides; brass index marks run along the guides */
  TRACKS.feed = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), speed = opt.speed == null ? 0.3 : +opt.speed || 0, runs = [], byDir = {};
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, st, br, h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        /* one fixed pitch, so every leg that runs the same way shares one moving set of marks */
        var P = 0.2, n = Math.max(1, Math.floor((h.len - 0.12) / P)), dk2 = h.dir.map(function (v) { return Math.round(v * 100); }).join(','), r = byDir[dk2];
        if (!r) { r = byDir[dk2] = { g: K.grp(), dir: h.dir, P: P }; r.mk = K.m('brass', r.g, { cast: false }); runs.push(r); }
        var mk = r.mk;
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.085, 0, h.len, 0.07, 0.56, 0.014);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.012, s * 0.29, h.len, 0.12, 0.03, 0.01, true); });
        });
        st.at(h.a, h.rot, function (m) {
          for (var x = 0.07; x < h.len - 0.04; x += 0.11) m.cyl(x, -0.032, 0, 0.03, 0.52, { ax: 'z', seg: 8, cap: 1 });
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
        mk.at(h.a, h.rot, function (m) { for (var j = 0; j < n; j++) [-1, 1].forEach(function (s) { m.box(0.06 + j * P, 0.05, s * 0.29, 0.05, 0.008, 0.034, 0.002); }); });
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
  /* the press-room floor: a dark plate laid in boards, a steel rim, a painted
     walkway along the front, a pad with corner marks under every machine */
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x, z;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.24, { seg: 4, bev: 0.035 });
    for (z = cz - d / 2 + 0.55; z < cz + d / 2 - 0.4; z += 0.55) st.box(cx, 0.001, z, w - 0.5, 0.004, 0.012, 0);
    for (x = cx - w / 2 + 1.2; x < cx + w / 2 - 0.5; x += 2.1) for (z = cz - d / 2 + 0.55; z < cz + d / 2 - 0.4; z += 1.1) st.box(x + (Math.round(z * 3) % 2) * 0.9, 0.001, z + 0.275, 0.012, 0.004, 0.55, 0);
    br.box(cx, 0.003, cz + d / 2 - 0.32, w - 0.7, 0.006, 0.06, 0);
    br.box(cx, 0.003, cz + d / 2 - 0.2, w - 0.7, 0.006, 0.02, 0);
    [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.16), 0.004, cz + q * (d / 2 - 0.16), 'y', 0.03); }); });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) {
        m.slab(0, 0, -0.13, 1.66, 0.012, 1.44, 0.06, { bev: 0.005 });
      });
      br.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { m.box(c[0] * 0.74, 0.016, -0.13 + c[1] * 0.63, 0.12, 0.004, 0.025, 0); m.box(c[0] * 0.79, 0.016, -0.13 + c[1] * 0.58, 0.025, 0.004, 0.12, 0); });
      });
    });
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('pressroom', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
