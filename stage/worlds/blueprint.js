/* ============================================================================
   CKStage world "blueprint" · the enterprise as a working model on a planning table
   Machined desk models of business-architecture artefacts: capability blocks,
   stage gates on a value-stream line, a strategy beacon, an initiative crane,
   a KPI gauge and a heat-map plate. Concept models; the page supplies the words.

   CATALOGUE (scene authors: this comment is all you need)

   Frame and deck
   - Deck height 0.6. Anchors on every part: in [-0.8, 0.6, 0], work [0, 0.6, 0]
     (gate: [-0.4, 0.6, 0]), out [0.8, 0.6, 0], top [0, T, 0] (T per part below).
   - Every part stands on the same pedestal: a machined steel block 1.5 x 1.28 on
     the table (y 0 to 0.5), a deck stub along x at z = 0 (tray, deck plate with its
     top at 0.6, two guide rails at z +-0.305 with brass bolts, a brass centre
     inlay with ticks), louvres and a tick scale on the front face, an engraved
     plate (opt.label), a control pod with the status lamp at the front right.
     The mechanism stands behind the line (z < -0.3); for |x| >= 0.54, |z| <= 0.3
     nothing is higher than 0.7 at rest, in idle or in any act.
   - Footprint 1.6 x 1.6 (pedestal 1.5 x 1.28), height 2.2 at most.
   - Status lamp: off at rest, blue while an act runs, green when it ends well,
     amber or red in an exception act. glow(v) lights the signal band round the
     pedestal foot and shoulder. Acts are pure functions of k; run(0) = rest.
   - opt on every part: label = the word on the plate, 10 characters at most
     (opt.name is accepted as a fallback). Defaults are given per part.
   - "tris / draws" = triangles and draw calls of one part, hidden pieces included
     (measured in the gallery).

   PARTS

   block    a capability as a building: a glazed five-floor tower that telescopes out
            of a sleeve in the pedestal (one floor per level), a ruler beside it with
            the levels 1..5 engraved, lit floors, one frame that serves as the blue
            scan ring and the amber priority frame.
            size [1.6, 2.1, 1.6] · top 0.56 + 0.25 x max(level, priority) + 0.32
            (2.13 at level 3, priority 5) · 2,912 tris / 10 draws
            opt: label ('CAPABILITY'), level 1..5 (3) = maturity, floors standing at
                 rest, priority 1..5 (min(5, level + 2)) = where the gap frame lands
            grow        2.0  the tower rises one floor and the floors light gold: maturity + 1
            assess      2.4  a blue ring of light climbs the tower to its roof and back; lamp green
            gap         1.8  an amber frame drops in at the priority height, a translucent amber
                             volume fills the missing floors, the frame blinks; lamp amber
                             (exception: priority outpaces maturity)
            rise1..rise5 2.0  the tower telescopes to N floors (up or down) and the floors light
                             one by one; lamp green. Use N = a count the page gives (1..5).
            idle: the lit floors breathe.

   gate     a stage gate on the value-stream line: two pillars, a lintel engraved on both
            faces, two paper booms hinged on the pillars, three criteria lamps on the
            lintel (entrance, value, exit). At rest the booms stand up: the line is open.
            size [1.6, 1.85, 1.6] · work [-0.4, 0.6, 0] · top 1.86 · 2,958 tris / 11 draws
            opt: label ('STAGE'), word (none) = the lintel text, 9 characters at most
            pass   2.0  the booms close, the three lamps light green in turn, the booms lift
            check  1.5  the booms stay up; the three lamps light green in turn (criteria read)
            hold   1.8  the booms close and stay shut, two lamps green, the exit lamp blinks
                        amber and stays amber (exception). The product still leaves: make
                        hold the last step of a scenario.
            idle: the booms tremble a hair.

   beacon   the strategy beacon: a banded tapering mast, three goal collars, a gallery
            with a brass railing, a glass lantern with a turning brass lens that throws
            two gold beams, a navy roof and finial.
            size [1.6, 2.2, 1.6] · top 2.24 · 3,846 tris / 12 draws
            opt: label ('STRATEGY')
            beam   2.0  the lens spins up one and a half turns, two gold beams sweep the table
            align  2.4  the three goal rings light gold from the foot to the top, then the
                        lantern flashes: strategy cascades
            dark   1.8  the lantern flickers and goes out, the lamp blinks red and stays red
                        (exception: no direction)
            idle: the lens turns slowly.

   crane    the initiative crane: a brass lattice tower crane at the back right (mast,
            slewing jib with lacing, counter-jib and weight, tower head, cab, trolley,
            hoist cable, hook block) and a building site at the back left where a navy
            block stands, floor by floor.
            size [1.6, 2.2, 1.6] · top 2.24 · 3,488 tris / 12 draws
            opt: label ('INITIATIVE'), level 0..3 (1) = floors on the site at rest
            build  3.6  slew to the product, lower the hook, take a floor module, hoist,
                        swing to the site, set it down: the site block grows one floor; green
            lift   1.8  slew to the product, dip the hook to it and back (scope surveyed)
            halt   2.6  the same pick, then the swing stops half way and the load sways;
                        lamp amber (exception: the initiative is blocked)
            idle: the hook sways a little.

   gauge    a KPI gauge: a round dial on a tilted pedestal mount, 240 degrees of scale,
            numerals 1 to 5, three zones (red, amber, green), a brass target mark,
            a navy needle.
            size [1.6, 1.85, 1.6] · top 1.92 · 3,260 tris / 10 draws
            opt: label ('KPI'), value 0..1 (0.55) = needle at rest, target 0..1 (0.8) =
                 the brass mark, face (none) = a word on the dial, 8 characters at most.
                 On the scale, reading N (1..5) sits at 0.1 + 0.2 x (N - 1).
            measure     2.2  the needle drops to zero, sweeps up into the green and settles;
                             the green zone lights
            low         2.0  the needle falls into the red and wavers there; the red zone
                             blinks, lamp amber (exception: off track)
            read1..read5 1.6  the needle swings to reading N and its zone lights; lamp green
                             for N >= 3, amber below
            idle: the needle quivers on its value.

   heatmap  the heat-map plate: a tilted board on an easel, 4 rows x 6 columns of bars;
            a bar's height is its rating (1..5), its colour its class (1-2 red, 3 orange,
            4-5 green); a brass cell frame; a blue light sheet.
            size [1.6, 1.45, 1.6] · top 1.56 · 3,486 tris / 10 draws
            opt: label ('HEAT MAP'), data 'maturity' | 'priority' ('maturity'; built-in
                 ratings of a 22-capability reference map in rows of 4, 6, 6, 6),
                 cells = your own rows of ratings (4 rows, up to 6 values, 0 = empty),
                 cell [row 1..4, col 1..6] ([4, 4]) = the cell that pick and gap frame
            heat  2.4  the bars sink, then rise class by class: red, orange, green
            scan  1.8  a blue sheet of light sweeps across the columns
            pick  1.4  the brass frame drops round the chosen cell; lamp green
            gap   1.8  the frame drops round the cell, blinks red and stays amber; lamp
                       amber (exception: an investment target)
            idle: the three classes breathe in turn.

   TOKENS (origin at the bottom centre; set({ state }) switches the state)
   states: none, open (amber), approved / delivered / posted (green), cleared (blue),
           blocked / error (red)
   crate  initiative crate: a navy slatted crate on skids, brass corner posts and lid
          rim, a paper flag that takes the state colour. 0.38 x 0.44 x 0.30 · top 0.56 ·
          572 tris / 3 draws
   value  value item: a cut gold gem on a cushion tray; the tray ring takes the state
          colour, the gem lights when the state is green. 0.34 x 0.23 x 0.34 · top 0.46 ·
          600 tris / 3 draws
   need   need tag: a tilted paper tag with printed lines and an eyelet, standing in a
          puck; its stripe takes the state colour. 0.36 x 0.26 x 0.33 · top 0.42 ·
          472 tris / 4 draws

   TRACKS (kind in tracks[].kind)
   stream  the value-stream line: a dark channel on legs with steel side rails and a row
           of navy chevrons, lit in the signal colour, that run along it (opt speed, 0.3).
           A waypoint gets a round turn hub. The product rides it (lift 0). A 4.9 long run:
           1,308 tris / 6 draws.
   air     no geometry: the engine hops the product in an arc (lift 0.9).
   Movers (arm, gantry, amr) come from the movers kit; this world has none of its own.

   BED  the planning table: a graphite table top with a blueprint grid (signal lines,
   one every unit), a steel margin line, a footprint drawn round every station, a
   drafting rule with ticks along the front edge, brass corner clamps and a title
   block. It extends 1.3 beyond the outer station centres in x, 1.7 in z, 0.8 beyond
   waypoints. 4 draws (one per finish).

   MEASURED  the gallery (6 parts, 3 tokens, 2 tracks): 146 draws, 39,942 tris.
   Scenes of 9 to 10 stations with 3 to 4 track runs and the systems world mixed in:
   142 to 156 draws, 35,000 to 46,000 tris on the study page.
   ============================================================================ */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.world !== 'function') return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;
  var ZERO = [0, 0, 0], NONE = {}, UP = [0, 1, 0], DOWN = [0, -1, 0];
  var AXES = { y: ZERO, '-y': [PI, 0, 0], x: [0, 0, -HALF], '-x': [0, 0, HALF], z: [HALF, 0, 0], '-z': [-HALF, 0, 0] };

  /* ==========================================================================
     KIT · the same block opens every world file of this family (taxline, ledger, blueprint)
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
  function names(b, n) { var o = [], i; for (i = 1; i <= n; i++) o.push(b + i); return o; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function num(v, lo, hi, dflt) { v = v == null || isNaN(v) ? dflt : +v; return v < lo ? lo : v > hi ? hi : v; }
  /* a bar from (x0, z0) to (x1, z1) at height y, in plan */
  function bar(m, x0, z0, x1, z1, y, h, t, r) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    m.at([(x0 + x1) / 2, y, (z0 + z1) / 2], [0, Math.atan2(-dz, dx), 0], function (q) { q.box(0, 0, 0, len, h, t, r == null ? 0.006 : r); });
  }
  /* show one node of a set of variants (index 0 = none); returns the shown index */
  function pick(list, cur, n) {
    if (n === cur) return cur;
    if (cur && list[cur]) list[cur].visible = false;
    if (n && list[n]) list[n].visible = true;
    return n;
  }

  /* The pedestal every model stands on: a machined block that sits flat on the
     table (no feet, so a telescoping body can sink into it), a deck stub at DECK
     with two guide rails and a brass centre inlay, a beacon on the front right
     shoulder and an engraved plate. Mechanisms mount on its top (y 0.5) behind
     the deck (z < -0.32). Returns the beacon node. */
  function base(K, o) {
    o = o || NONE;
    var w = 1.5, z0 = -0.78, z1 = 0.5, d = z1 - z0, zc = (z0 + z1) / 2, i;
    var dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
    dk.slab(0, 0, zc, w + 0.06, 0.05, d + 0.06, 0.1, { bev: 0.02 });
    st.slab(0, 0.05, zc, w, 0.45, d, 0.08, { bev: 0.035 });
    /* deck stub: dark tray, a flat deck plate with its top at DECK, two guide rails */
    dk.box(0, 0.53, 0, 1.6, 0.06, 0.68, 0.012);
    st.box(0, 0.58, 0, 1.6, 0.04, 0.5, 0.006);
    [-1, 1].forEach(function (s) {
      st.box(0, 0.605, s * 0.305, 1.6, 0.05, 0.04, 0.01, true);
      for (i = -2; i <= 2; i++) br.bolt(i * 0.36, 0.632, s * 0.305, 'y', 0.012);
    });
    br.box(0, 0.6015, 0, 1.48, 0.003, 0.018, 0);
    for (i = -3; i <= 3; i++) br.box(i * 0.22, 0.6015, 0, 0.012, 0.003, 0.11, 0);
    /* front face: louvres, plate, a scale of ticks along the shoulder */
    for (i = 0; i < 5; i++) dk.box(-0.6 + i * 0.05, 0.3, z1 + 0.002, 0.022, 0.15, 0.008, 0);
    for (i = 0; i < 13; i++) dk.box(-0.6 + i * 0.1, 0.47, z1 + 0.002, 0.008, i % 4 ? 0.025 : 0.045, 0.006, 0);
    if (o.label) plate(K, o.label, 0.08, 0.28, z1, 0.84, 0.2);
    /* control pod and beacon on the front right shoulder */
    dk.box(0.6, 0.525, 0.42, 0.2, 0.05, 0.11, 0.012);
    br.cyl(0.55, 0.557, 0.42, 0.016, 0.014, { seg: 8 });
    st.cyl(0.65, 0.6, 0.42, 0.018, 0.1, { seg: 8, cap: 0 });
    K.beacon = K.lamp(0.65, 0.655, 0.42, 0.05);
    /* the light band round the foot and the shoulder */
    K.band = K.own(cached('bpBand', function (m) {
      [[0.115, 0.04], [0.43, 0.014]].forEach(function (b) {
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
  function lab(opt, word) { return opt.label == null ? (opt.name == null ? word : opt.name) : opt.label; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* ----------------------------------------------------------------- block
     A capability as a building: a glazed tower that telescopes out of a sleeve
     in the pedestal, one floor per maturity level (1..5), a ruler beside it with
     the levels engraved, lit floors, and a priority frame that shows a gap. */
  var FL = 0.25, SLV = 0.56;
  /* the lit glazing: one band of unit height, scaled over the top n floors (the slabs stand proud of it) */
  function litBand(TW, TD) {
    return cached('bpLitBand', function (m) {
      var gw = TW - 0.06, gd = TD - 0.06;
      m.box(0, 0.5, gd / 2 + 0.004, gw - 0.04, 1, 0.006, 0); m.box(0, 0.5, -gd / 2 - 0.004, gw - 0.04, 1, 0.006, 0);
      m.box(gw / 2 + 0.004, 0.5, 0, 0.006, 1, gd - 0.04, 0); m.box(-gw / 2 - 0.004, 0.5, 0, 0.006, 1, gd - 0.04, 0);
    });
  }
  function frameGeo(key, w, d, t, h) {
    return cached(key, function (m) {
      m.box(0, 0, d / 2, w + t, h, t, 0.004); m.box(0, 0, -d / 2, w + t, h, t, 0.004);
      m.box(w / 2, 0, 0, t, h, d - t, 0.004); m.box(-w / 2, 0, 0, t, h, d - t, 0.004);
    });
  }
  PARTS.block = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'grow', 'assess', 'gap'].concat(names('rise', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), br = K.m('brass');
      var L0 = int(opt.level, 1, 5, 3), P0 = int(opt.priority, 1, 5, Math.min(5, L0 + 2)), TZ = -0.54, TW = 0.6, TD = 0.4, RX = 0.44, RZ = -0.43, i;
      base(K, { label: lab(opt, 'CAPABILITY') });
      /* the sleeve, and the maturity ruler with its five marks */
      dk.box(0, 0.53, TZ, TW + 0.1, 0.06, TD + 0.1, 0.014);
      dk.box(RX, 0.53, RZ, 0.11, 0.06, 0.1, 0.01);
      K.m('steel').box(RX, SLV + 2.5 * FL, RZ, 0.05, 5 * FL, 0.04, 0.008);
      for (i = 1; i <= 5; i++) {
        br.box(RX - 0.04, SLV + i * FL - 0.004, RZ, 0.04, 0.012, 0.036, 0);
        dk.text(String(i), RX, SLV + i * FL - 0.07, RZ + 0.0205, 0.05);
      }
      /* the tower: five floors, slabs, glazing, corner columns, fins, a roof with plant */
      var tg = K.grp([0, 0, TZ]), ts = K.m('steel', tg), tgl = K.m('steelDark', tg, { rough: 0.16, metal: 0.55 });
      for (i = 0; i < 5; i++) {
        ts.box(0, i * FL + 0.018, 0, TW, 0.036, TD, 0.008);
        tgl.box(0, i * FL + 0.036 + (FL - 0.036) / 2, 0, TW - 0.06, FL - 0.036, TD - 0.06, 0.004);
      }
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { ts.box(c[0] * (TW / 2 - 0.025), 2.5 * FL, c[1] * (TD / 2 - 0.025), 0.05, 5 * FL, 0.05, 0.008); });
      for (i = -1; i <= 1; i++) { ts.box(i * 0.14, 2.5 * FL, TD / 2 - 0.022, 0.018, 5 * FL, 0.03, 0); ts.box(i * 0.14, 2.5 * FL, -TD / 2 + 0.022, 0.018, 5 * FL, 0.03, 0); }
      [-1, 1].forEach(function (s) { ts.box(s * (TW / 2 - 0.022), 2.5 * FL, 0, 0.03, 5 * FL, 0.018, 0); });
      ts.box(0, 5 * FL + 0.03, 0, TW + 0.03, 0.06, TD + 0.03, 0.012);
      ts.box(0.1, 5 * FL + 0.1, -0.04, 0.18, 0.08, 0.16, 0.01);
      for (i = 0; i < 3; i++) tgl.box(0.04 + i * 0.06, 5 * FL + 0.145, -0.04, 0.04, 0.012, 0.12, 0);
      ts.box(-0.15, 5 * FL + 0.09, 0.06, 0.14, 0.06, 0.12, 0.01);
      ts.cyl(-0.21, 5 * FL + 0.18, -0.11, 0.008, 0.2, { seg: 6 });
      var lit = K.own(litBand(TW, TD), 'gold', [0, 0, 0], tg, { cast: false, visible: false, glowColor: 'gold', metal: 0, rough: 0.3 });
      /* one frame serves as the blue scan ring and as the amber priority frame */
      var ring = K.own(frameGeo('bpMark', TW + 0.12, TD + 0.12, 0.026, 0.03), AMBER, [0, SLV, TZ], null, { cast: false, visible: false });
      var ghost = K.own(cached('bpGhost', function (m) { m.box(0, 0.5, 0, TW + 0.02, 1, TD + 0.02, 0); }), AMBER, [0, 0, TZ], null, { cast: false, visible: false, alpha: 0.2 });
      K.flush();
      var shown = 0;
      function pose(h, n, lv, sy, sv, mv, mc, lc, lvl) {
        tg.pos[1] = SLV + (h - 5) * FL;
        shown = n; lit.visible = n > 0;
        if (n) { lit.pos[1] = (5 - n) * FL + 0.06; lit.scale[1] = n * FL - 0.074; shine(lit, lv); }
        ring.visible = mv > 0.01 || sv > 0.01;
        if (mv > 0.01) { ring.pos[1] = SLV + P0 * FL + 0.01; ring.color = mc; ring.glowColor = mc; shine(ring, mv); }
        else if (sv > 0.01) { ring.pos[1] = sy; ring.color = BLUE; ring.glowColor = BLUE; shine(ring, sv); }
        ghost.visible = mv > 0.01 && P0 > h + 0.05;
        if (ghost.visible) { ghost.pos[1] = SLV + h * FL; ghost.scale[1] = (P0 - h) * FL; ghost.alpha = 0.08 + 0.16 * mv; }
        K.status(lc, lvl);
      }
      function rise(N) {
        return { dur: 2.0, run: function (k) {
          var h = L0 + (N - L0) * ss(seg(k, 0.06, 0.55)), n;
          if (k <= 0) n = L0;
          else if (N >= L0) n = k < 0.55 ? L0 : Math.min(N, L0 + Math.floor(seg(k, 0.55, 0.85) * (N - L0 + 1)));
          else n = Math.min(L0, Math.max(N, Math.ceil(h - 0.001)));
          pose(h, n, k <= 0 ? 0.35 : 0.35 + 0.45 * bump(k, 0.55, 1) + (k > 0.85 ? 0.15 : 0), SLV, 0, 0, AMBER, k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(L0, L0, 0.35, SLV, 0, 0, AMBER, OFF, 0); } },
        grow: rise(Math.min(5, L0 + 1)),
        /* a ring of light climbs the tower and comes back down: the level is read */
        assess: { dur: 2.4, run: function (k) {
          var top = SLV + L0 * FL + 0.04, y = k < 0.5 ? lerp(SLV, top, ss(seg(k, 0.05, 0.5))) : lerp(top, SLV, ss(seg(k, 0.5, 0.9)));
          pose(L0, L0, 0.35 + 0.45 * bump(k, 0.1, 0.95), y, k <= 0 ? 0 : bump(k, 0.02, 0.94) * 0.9 + 0.1 * (k < 0.94 ? 1 : 0), 0, AMBER, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the priority frame lands above the roof and blinks amber: priority outpaces maturity */
        gap: { dur: 1.8, run: function (k) {
          var v = k <= 0 ? 0 : k < 0.3 ? ss(seg(k, 0.02, 0.3)) : k < 0.8 ? 0.35 + 0.65 * blink(k, 6) : 0.85;
          pose(L0, L0, 0.35, SLV, 0, v, AMBER, k < 0.3 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.3 ? 1 : k < 0.8 ? blink(k, 6) : 1);
        } }
      };
      for (i = 1; i <= 5; i++) acts['rise' + i] = rise(i);
      acts.rest.run(0);
      return { anchors: anchors(Math.max(SLV + L0 * FL, SLV + P0 * FL) + 0.32), acts: K.wrap(acts), glow: K.glow,
        /* the lit floors breathe while the block waits */
        idle: function (t) { K.idle(t); if (K.live && shown) shine(lit, 0.33 + 0.06 * Math.sin(t * 0.9 + K.ph)); } };
    }
  };

  /* ------------------------------------------------------------------ gate
     A stage gate on the value-stream line: two pillars and a lintel over the
     deck, two booms hinged on the pillars, three criteria lamps on the lintel
     (entrance, value, exit). At rest the booms stand up: the line is open. */
  function gateLamps(key, from, to) {
    return cached(key, function (m) { for (var i = from; i < to; i++) m.dome(0, 1.752, 0.2 - 0.2 * i, 0.05, { seg: 10, rings: 3 }); });
  }
  PARTS.gate = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'pass', 'check', 'hold'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      base(K, { label: lab(opt, 'STAGE') });
      [-1, 1].forEach(function (s) {
        st.slab(0, 0.5, s * 0.43, 0.17, 1.04, 0.14, 0.035, { bev: 0.02 });
        nv.box(0, 1.27, s * 0.43, 0.18, 0.05, 0.15, 0.008);
        dk.cyl(0, 0.95, s * 0.35, 0.05, 0.03, { ax: 'z', seg: 12 });
        br.cyl(0, 0.95, s * 0.33, 0.022, 0.02, { ax: 'z', seg: 8 });
        [0.66, 1.42].forEach(function (y) { br.bolt(0.087, y, s * 0.43, 'x', 0.013); br.bolt(-0.087, y, s * 0.43, '-x', 0.013); });
      });
      nv.slab(0, 1.54, 0, 0.22, 0.16, 1.04, 0.04, { bev: 0.025 });
      dk.box(0, 1.725, 0, 0.14, 0.05, 0.64, 0.012);
      [-0.2, 0, 0.2].forEach(function (z) { dk.dome(0, 1.752, z, 0.045, { seg: 10, rings: 3 }); });
      /* the word on both faces of the lintel */
      if (opt.word) [1, -1].forEach(function (s) {
        var w = String(opt.word).slice(0, 9);
        dk.at([s * 0.112, 1.62, 0], [0, s * HALF, 0], function (m) { m.box(0, 0, 0, 0.9, 0.1, 0.008, 0.003); });
        st.at([s * 0.117, 1.62, 0], [0, s * HALF, 0], function (m) { m.text(w, 0, 0, 0, Math.min(0.06, 0.8 * 7 / Math.max(1, w.length * 6 - 1))); });
      });
      /* the booms: a bar with a tip cap, hinged at the pillars */
      var bf = K.grp([0, 0.95, 0.335]), bb = K.grp([0, 0.95, -0.335]);
      [[bf, -1], [bb, 1]].forEach(function (b) {
        var m = K.m('paper', b[0]), s = b[1];
        m.box(0, 0, s * 0.165, 0.05, 0.05, 0.31, 0.012);
        m.box(0, 0, s * 0.015, 0.08, 0.08, 0.03, 0.01);
        for (var j = 0; j < 3; j++) m.box(0, 0, s * (0.08 + j * 0.09), 0.056, 0.056, 0.03, 0.004);
      });
      var lamps = [null];
      for (var i = 1; i <= 3; i++) lamps.push(K.own(gateLamps('bpGateLamp' + i, i - 1, i), GREEN, null, null, { cast: false, visible: false, rough: 0.2 }));
      K.flush();
      function pose(c, n, lc0, wv, lc, lv) {
        bf.rot[0] = HALF * (1 - c); bb.rot[0] = -HALF * (1 - c);
        for (var j = 1; j <= 3; j++) {
          var on = j <= n, w = !on && j === 3 && wv > 0.01, L = lamps[j];
          L.visible = on || w;
          if (on) { L.color = lc0; L.glowColor = lc0; shine(L, 0.9); }
          else if (w) { L.color = AMBER; L.glowColor = AMBER; shine(L, wv); }
        }
        K.status(lc, lv);
      }
      function count(k, a, b, c) { return k < a ? 0 : k < b ? 1 : k < c ? 2 : 3; }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, GREEN, 0, OFF, 0); } },
        /* the booms close, the three criteria lamps light green in turn, the booms lift: the value item passes */
        pass: { dur: 2.0, run: function (k) {
          var c = k < 0.5 ? ss(seg(k, 0.03, 0.22)) : 1 - ss(seg(k, 0.68, 0.9));
          pose(c, count(k, 0.28, 0.42, 0.56), GREEN, 0, k < 0.68 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* booms stay up; the lamps read entrance, value and exit criteria */
        check: { dur: 1.5, run: function (k) { pose(0, count(k, 0.15, 0.38, 0.6), GREEN, 0, k < 0.65 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* the booms close and stay shut; two lamps green, the exit lamp blinks amber */
        hold: { dur: 1.8, run: function (k) {
          var c = ss(seg(k, 0.03, 0.22)) + 0.06 * swing(seg(k, 0.22, 0.55), 3, 3);
          pose(c, Math.min(2, count(k, 0.3, 0.46, 2)), GREEN, k < 0.6 ? 0 : k < 0.9 ? 0.25 + 0.75 * blink(k, 7) : 1, k < 0.6 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.6 ? 1 : k < 0.9 ? blink(k, 7) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.86, [-0.4, DECK, 0]), acts: K.wrap(acts), glow: K.glow,
        /* the booms tremble a hair while the gate waits */
        idle: function (t) { K.idle(t); if (K.live) { var w = 0.012 * Math.sin(t * 1.3 + K.ph); bf.rot[0] = HALF + w; bb.rot[0] = -HALF - w; } } };
    }
  };

  /* ---------------------------------------------------------------- beacon
     The strategy beacon: a banded mast, a gallery, a lantern with a turning
     brass lens that throws two short beams, three goal rings on the mast. */
  PARTS.beacon = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'beam', 'align', 'dark'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var BZ = -0.5, GY = [0.8, 1.15, 1.5], i;
      function rad(y) { return 0.2 - (y - 0.55) * 0.048; }
      base(K, { label: lab(opt, 'STRATEGY') });
      dk.cyl(0, 0.53, BZ, 0.26, 0.06, { seg: 12 });
      st.cyl(0, 0.75, BZ, 0.2, 0.4, { r2: rad(0.95), seg: 12, cap: 0 });
      nv.cyl(0, 1.15, BZ, rad(0.95), 0.4, { r2: rad(1.35), seg: 12, cap: 0 });
      st.cyl(0, 1.52, BZ, rad(1.35), 0.34, { r2: rad(1.69), seg: 12, cap: 0 });
      dk.box(0, 0.66, BZ + 0.2, 0.09, 0.16, 0.02, 0.004);
      [0.98, 1.4].forEach(function (y) { dk.box(0, y, BZ + rad(y) - 0.004, 0.05, 0.08, 0.02, 0.003); });
      GY.forEach(function (y) { dk.tube(0, y, BZ, rad(y) + 0.026, rad(y) - 0.004, 0.04, { seg: 12, inner: false }); });
      /* gallery, railing, lantern frame, roof and finial */
      dk.cyl(0, 1.71, BZ, 0.25, 0.04, { seg: 16 });
      br.tube(0, 1.82, BZ, 0.245, 0.232, 0.014, { seg: 16, inner: false });
      for (i = 0; i < 8; i++) br.cyl(Math.cos(i * TAU / 8) * 0.238, 1.77, BZ + Math.sin(i * TAU / 8) * 0.238, 0.006, 0.1, { seg: 3, cap: 0, bev: 0 });
      for (i = 0; i < 6; i++) dk.box(Math.cos(i * TAU / 6 + 0.3) * 0.13, 1.84, BZ + Math.sin(i * TAU / 6 + 0.3) * 0.13, 0.014, 0.22, 0.014, 0);
      nv.cyl(0, 1.97, BZ, 0.16, 0.04, { seg: 14 });
      nv.dome(0, 1.99, BZ, 0.13, { seg: 14, rings: 3 });
      br.cyl(0, 2.12, BZ, 0.01, 0.06, { seg: 6 });
      br.ball(0, 2.16, BZ, 0.026, { seg: 8, rings: 2 });
      /* the lens turns inside the glass; the beams turn with it */
      var lg = K.grp([0, 1.84, BZ]), lb = K.m('brass', lg);
      lb.cyl(0, 0, 0, 0.045, 0.18, { seg: 10 });
      lb.cyl(0.058, 0, 0, 0.066, 0.022, { ax: 'x', seg: 12 });
      lb.cyl(-0.058, 0, 0, 0.066, 0.022, { ax: '-x', seg: 12 });
      var beam = K.own(cached('bpBeam', function (m) {
        m.cyl(0.3, 0, 0, 0.05, 0.42, { ax: 'x', r2: 0.14, seg: 10, cap: 0 });
        m.cyl(-0.3, 0, 0, 0.05, 0.42, { ax: '-x', r2: 0.14, seg: 10, cap: 0 });
      }), 'gold', null, lg, { cast: false, alpha: 0.3, glowColor: 'gold', visible: false, metal: 0 });
      var glass = K.own(cached('bpLantern', function (m) { m.cyl(0, 0, 0, 0.13, 0.22, { seg: 14, cap: 0, bev: 0 }); }), 'steel', [0, 1.84, BZ], null, { cast: false, alpha: 0.32, glowColor: 'gold', rough: 0.1 });
      var rings = [null];
      for (i = 1; i <= 3; i++) rings.push(K.own(cached('bpGoal' + i, function (m) {
        for (var j = 0; j < i; j++) m.tube(0, GY[j], 0, rad(GY[j]) + 0.03, rad(GY[j]) + 0.018, 0.046, { seg: 12, inner: false });
      }), 'gold', [0, 0, BZ], null, { cast: false, visible: false, glowColor: 'gold' }));
      K.flush();
      var shown = 0;
      function pose(ang, bv, n, gv, lc, lv) {
        lg.rot[1] = ang;
        beam.visible = bv > 0.01; beam.alpha = 0.1 + 0.3 * bv; shine(beam, bv);
        shine(glass, gv);
        shown = pick(rings, shown, n);
        if (n) shine(rings[n], 0.85);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(K.cr, 0, 0, 0.3, OFF, 0); } },
        /* the lens spins up and the beams sweep the table: direction is set */
        beam: { dur: 2.0, run: function (k) {
          var bv = k <= 0 ? 0 : eo(seg(k, 0.04, 0.3)) * (1 - 0.45 * seg(k, 0.85, 1));
          pose(K.cr + TAU * 1.5 * ss(seg(k, 0.04, 0.88)), bv, 0, 0.3 + 0.6 * bv, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the goal rings light from the foot to the top, then the lantern flashes: strategy cascades */
        align: { dur: 2.4, run: function (k) {
          var bv = bump(k, 0.62, 1);
          pose(K.cr + 0.9 * ss(k), bv, k < 0.12 ? 0 : k < 0.32 ? 1 : k < 0.52 ? 2 : 3, 0.3 + 0.6 * bv, k < 0.62 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the lantern flickers and goes out, red lamp: no sponsor, no direction */
        dark: { dur: 1.8, run: function (k) {
          var f = k <= 0 ? 0.3 : k < 0.55 ? (0.2 + 0.5 * blink(k, 11)) * (1 - seg(k, 0.15, 0.55)) : 0;
          pose(K.cr, k > 0.02 && k < 0.55 ? f : 0, 0, f, k < 0.2 ? BLUE : RED, k <= 0 ? 0 : k < 0.2 ? 1 : k < 0.75 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.24), acts: K.wrap(acts), glow: K.glow,
        /* the lens turns slowly while the beacon waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.45); if (K.live) lg.rot[1] = c; } };
    }
  };

  /* ----------------------------------------------------------------- crane
     The initiative crane: a lattice tower crane at the back right with a jib,
     a counter-jib, a trolley and a hook; a building site at the back left where
     the block it builds stands, floor by floor. */
  PARTS.crane = {
    size: [1.6, 2.2, 1.6],
    acts: ['rest', 'build', 'lift', 'halt'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var L0 = int(opt.level, 0, 3, 1), L1 = Math.min(4, L0 + 1), MX = 0.5, MZ = -0.58, TOP = 1.8, SX = -0.36, SZ = -0.5, MH = 0.12, i, j;
      base(K, { label: lab(opt, 'INITIATIVE') });
      /* mast: footing, four chords and lacing on every face */
      dk.box(MX, 0.53, MZ, 0.28, 0.06, 0.28, 0.012);
      var c = 0.065, y0 = 0.56, y1 = TOP - 0.03, n = 6;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { br.rod([MX + q[0] * c, y0, MZ + q[1] * c], [MX + q[0] * c, y1, MZ + q[1] * c], 0.024); });
      for (j = 0; j < n; j++) {
        var ya = y0 + (y1 - y0) * j / n, yb = y0 + (y1 - y0) * (j + 1) / n;
        br.rod([MX - c, ya, MZ + c], [MX + c, yb, MZ + c], 0.012); br.rod([MX + c, ya, MZ - c], [MX - c, yb, MZ - c], 0.012);
        br.rod([MX + c, ya, MZ + c], [MX + c, yb, MZ - c], 0.012); br.rod([MX - c, ya, MZ - c], [MX - c, yb, MZ + c], 0.012);
      }
      dk.box(MX, TOP - 0.025, MZ, 0.2, 0.04, 0.2, 0.01);
      /* the building site: a pad and four scaffold poles */
      dk.box(SX, 0.53, SZ, 0.4, 0.06, 0.32, 0.012);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { st.cyl(SX + q[0] * 0.185, 0.82, SZ + q[1] * 0.145, 0.008, 0.52, { seg: 6 }); });
      st.box(SX, 1.075, SZ + 0.145, 0.38, 0.01, 0.01, 0); st.box(SX, 1.075, SZ - 0.145, 0.38, 0.01, 0.01, 0);
      /* the site block: four floors that rise out of the pedestal, n of them above the pad */
      var site = K.own(cached('bpSite', function (m) {
        for (var f = 0; f < 4; f++) {
          m.box(0, 0.56 + f * MH + (MH - 0.02) / 2, 0, 0.28, MH - 0.02, 0.22, 0);
          m.box(0, 0.56 + f * MH + MH - 0.01, 0, 0.32, 0.02, 0.26, 0);
        }
      }), 'navy', [SX, 0, SZ], null, { visible: false });
      /* the slewing part: ring, jib lattice, counter-jib and weight, tower head, cab */
      var sg = K.grp([MX, TOP, MZ]), sb = K.m('brass', sg), sd = K.m('steelDark', sg);
      var J0 = 0.06, J1 = 0.98, jy = 0.04, jt = 0.15, jz = 0.045;
      function topY(x) { return jt + (jy + 0.03 - jt) * (x - J0) / (J1 - 0.06 - J0); }
      sd.cyl(0, 0.015, 0, 0.1, 0.04, { seg: 14 });
      sb.rod([J0, jy, -jz], [J1, jy, -jz], 0.018); sb.rod([J0, jy, jz], [J1, jy, jz], 0.018);
      sb.rod([J0, jt, 0], [J1 - 0.06, jy + 0.03, 0], 0.016);
      for (var x = J0; x < J1 - 0.12; x += 0.14) {
        sb.rod([x, jy, -jz], [x + 0.07, topY(x + 0.07), 0], 0.01); sb.rod([x, jy, jz], [x + 0.07, topY(x + 0.07), 0], 0.01);
        sb.rod([x + 0.07, topY(x + 0.07), 0], [x + 0.14, jy, -jz], 0.01); sb.rod([x + 0.07, topY(x + 0.07), 0], [x + 0.14, jy, jz], 0.01);
      }
      sb.box(J1, jy, 0, 0.03, 0.03, 0.1, 0.006);
      sb.box(-0.14, jy, 0, 0.24, 0.03, 0.12, 0.006);
      sd.box(-0.21, jy - 0.03, 0, 0.1, 0.12, 0.14, 0.01);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { sb.rod([q[0] * 0.05, 0.03, q[1] * 0.05], [0, 0.31, 0], 0.014); });
      sb.rod([0, 0.31, 0], [0.72, topY(0.72), 0], 0.007); sb.rod([0, 0.31, 0], [-0.25, jy + 0.015, 0], 0.007);
      sb.box(0.09, -0.02, 0.1, 0.12, 0.1, 0.09, 0.012);
      sd.box(0.152, -0.01, 0.1, 0.012, 0.06, 0.07, 0);
      /* trolley on the jib, hoist cable, hook block (and the floor module it carries) */
      var tg = K.grp([0.6, 0, 0], null, sg), td = K.m('steelDark', tg);
      td.box(0, 0.012, 0, 0.09, 0.03, 0.12, 0.008);
      [-1, 1].forEach(function (s) { td.cyl(s * 0.03, jy + 0.012, -jz, 0.014, 0.012, { ax: 'z', seg: 8 }); td.cyl(s * 0.03, jy + 0.012, jz, 0.014, 0.012, { ax: 'z', seg: 8 }); });
      var cb = K.own(cached('bpCable', function (m) { m.box(0, -0.5, 0, 0.01, 1, 0.01, 0); }), 'steelDark', null, tg, { cast: false });
      var hg = K.grp([0, -0.2, 0], null, tg);
      function hook(m) {
        m.box(0, -0.035, 0, 0.07, 0.07, 0.06, 0.012);
        m.box(0, -0.08, 0, 0.012, 0.03, 0.012, 0);
        m.tube(0, -0.108, 0, 0.026, 0.014, 0.012, { ax: 'z', seg: 10, arc: 0.75, a0: 0.8 });
      }
      var hookOnly = K.own(cached('bpHook', hook), 'navy', null, hg);
      var hookMod = K.own(cached('bpHookMod', function (m) {
        hook(m);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { m.rod([0, -0.12, 0], [q[0] * 0.12, -0.2, q[1] * 0.095], 0.006); });
        m.box(0, -0.26, 0, 0.28, 0.1, 0.22, 0.008);
        m.box(0, -0.205, 0, 0.32, 0.02, 0.26, 0.005);
      }), 'navy', null, hg, { visible: false });
      K.flush();
      /* yaw and reach for a point on the table: the jib runs along the group's +x */
      function aim(x, z) { var dx = x - MX, dz = z - MZ; return [Math.atan2(-dz, dx), Math.sqrt(dx * dx + dz * dz)]; }
      var W = aim(0, 0), S = aim(SX, SZ), R = [S[0] + 0.62, 0.5];
      var D_REST = 0.18, D_PICK = 1.82 - 0.32 - (DECK + 0.45), D_UP = 0.3, D_SITE = 1.82 - 0.32 - (0.56 + MH * L0);
      function pose(a, d, carry, n, sw, lc, lv) {
        sg.rot[1] = a[0]; tg.pos[0] = a[1];
        cb.scale[1] = Math.max(0.02, d); hg.pos[1] = -d; hg.rot[0] = sw;
        hookOnly.visible = !carry; hookMod.visible = !!carry;
        site.visible = n > 0; site.pos[1] = -(4 - n) * MH;
        K.status(lc, lv);
      }
      var tmp = [0, 0];
      function mix(a, b, u) { tmp[0] = lerp(a[0], b[0], u); tmp[1] = lerp(a[1], b[1], u); return tmp; }
      /* the first half of build and halt: slew to the item, lower, take the module, hoist */
      function fetch(k) {
        if (k < 0.18) return [mix(R, W, ss(seg(k, 0.02, 0.18))), D_REST, false];
        if (k < 0.3) return [W, lerp(D_REST, D_PICK, ss(seg(k, 0.18, 0.3))), false];
        if (k < 0.34) return [W, D_PICK, k >= 0.31];
        return [W, lerp(D_PICK, D_UP, ss(seg(k, 0.34, 0.48))), true];
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(R, D_REST, false, L0, 0, OFF, 0); } },
        /* slew to the item, take a floor module, swing to the site, set it down: the block grows one floor */
        build: { dur: 3.6, run: function (k) {
          var f;
          if (k < 0.48) { f = fetch(k); pose(f[0], f[1], f[2], L0, 0.04 * swing(seg(k, 0.34, 0.5), 1, 2), BLUE, k <= 0 ? 0 : 1); return; }
          if (k < 0.68) { pose(mix(W, S, ss(seg(k, 0.48, 0.68))), D_UP, true, L0, -0.14 * bump(k, 0.48, 0.68), BLUE, 1); return; }
          if (k < 0.8) { pose(S, lerp(D_UP, D_SITE, ss(seg(k, 0.68, 0.79))), k < 0.79, k < 0.79 ? L0 : L1, 0.06 * swing(seg(k, 0.68, 0.79), 1.5, 3), BLUE, 1); return; }
          pose(mix(S, R, ss(seg(k, 0.86, 1))), lerp(D_SITE, D_REST, ss(seg(k, 0.8, 0.9))), false, L1, 0, GREEN, 1);
        } },
        /* slew to the item, dip the hook to it and back: the scope is surveyed */
        lift: { dur: 1.8, run: function (k) {
          var a = k < 0.25 ? mix(R, W, ss(seg(k, 0.02, 0.25))) : k < 0.72 ? W : mix(W, R, ss(seg(k, 0.72, 1)));
          var d = k < 0.25 ? D_REST : k < 0.48 ? lerp(D_REST, D_PICK + 0.17, ss(seg(k, 0.25, 0.45))) : lerp(D_PICK + 0.17, D_REST, ss(seg(k, 0.5, 0.7)));
          pose(a, d, false, L0, 0, k < 0.72 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the same pick, then the swing stops half way and the load sways: amber, the initiative is blocked */
        halt: { dur: 2.6, run: function (k) {
          var f;
          if (k < 0.48) { f = fetch(k); pose(f[0], f[1], f[2], L0, 0, BLUE, k <= 0 ? 0 : 1); return; }
          var u = 0.42 * eo(seg(k, 0.48, 0.6));
          pose(mix(W, S, u), D_UP, true, L0, -0.3 * swing(seg(k, 0.58, 1), 3, 2.2), k < 0.6 ? BLUE : AMBER, k < 0.6 ? 1 : k < 0.9 ? blink(k, 8) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.24), acts: K.wrap(acts), glow: K.glow,
        /* the hook sways a little while the crane waits */
        idle: function (t) { K.idle(t); if (K.live) hg.rot[0] = 0.03 * Math.sin(t * 1.3 + K.ph); } };
    }
  };

  /* ----------------------------------------------------------------- gauge
     The KPI gauge: a round dial on a pedestal with a needle, 240 degrees of
     scale, numerals 1 to 5, three zones (red, amber, green) and a target mark. */
  PARTS.gauge = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'measure', 'low'].concat(names('read', 5)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), pp = K.m('paper');
      var V0 = num(opt.value, 0, 1, 0.55), VT = num(opt.target, 0, 1, 0.8), C = [0, 1.3, -0.52], TILT = [-0.18, 0, 0], R = 0.46, i;
      function ang(v) { return (210 - 240 * v) * PI / 180; }
      base(K, { label: lab(opt, 'KPI') });
      st.slab(0, 0.5, -0.6, 0.2, 0.38, 0.12, 0.04, { bev: 0.02 });
      dk.box(0, 0.52, -0.6, 0.34, 0.04, 0.24, 0.01);
      st.at(C, TILT, function (m) { m.cyl(0, 0, -0.07, R + 0.02, 0.1, { ax: 'z', seg: 32, bev: 0.02 }); });
      br.at(C, TILT, function (m) {
        m.tube(0, 0, 0.004, R + 0.02, R - 0.022, 0.05, { ax: 'z', seg: 32 });
        m.cyl(0, 0, 0.032, 0.022, 0.012, { ax: 'z', seg: 12 });
        var a = ang(VT);
        m.at([Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), 0.03], [0, 0, a + HALF], function (q) { q.prism([[-0.028, 0], [0.028, 0], [0, 0.05]], 0.014); });
      });
      pp.at(C, TILT, function (m) { m.cyl(0, 0, -0.012, R - 0.02, 0.02, { ax: 'z', seg: 32 }); });
      dk.at(C, TILT, function (m) {
        for (i = 0; i <= 20; i++) {
          var a = ang(i / 20), major = i % 4 === 2, len = major ? 0.06 : 0.03, r = R - 0.065 - len / 2;
          m.at([Math.cos(a) * r, Math.sin(a) * r, 0.001], [0, 0, a - HALF], function (q) { q.box(0, 0, 0, major ? 0.014 : 0.007, len, 0.004, 0); });
        }
        for (i = 1; i <= 5; i++) { var b = ang(0.1 + 0.2 * (i - 1)); m.text(String(i), Math.cos(b) * 0.25, Math.sin(b) * 0.25, 0.001, 0.05); }
        if (opt.face) m.text(String(opt.face).slice(0, 8), 0, -0.2, 0.001, 0.04);
      });
      /* the three zones, each its own node so the one the needle reads can light */
      var zc = [['danger', RED, 0, 0.4], ['gold', AMBER, 0.4, 0.6], ['success', GREEN, 0.6, 1]], zones = [];
      zc.forEach(function (z) {
        zones.push(K.own(cached('bpZone' + z[2], function (m) {
          m.tube(0, 0, 0.003, 0.335, 0.3, 0.006, { ax: 'z', seg: Math.max(4, Math.round(40 * (z[3] - z[2]))), a0: -ang(z[2]), arc: 240 * (z[3] - z[2]) / 360, bev: 0 });
        }), z[0], C, null, { rot: TILT, cast: false, glowColor: z[1], metal: 0, rough: 0.5 }));
      });
      var ng = K.grp(C, TILT), nr = K.grp([0, 0, 0.016], null, ng), nm = K.m('navy', nr);
      nm.prism([[-0.016, -0.07], [0.016, -0.07], [0.005, 0.37], [-0.005, 0.37]], 0.01);
      nm.cyl(0, 0, 0.004, 0.036, 0.016, { ax: 'z', seg: 14 });
      K.flush();
      function zone(v) { return v < 0.4 ? 0 : v < 0.6 ? 1 : 2; }
      function pose(v, zi, zv, lc, lv) {
        nr.rot[2] = ang(v < -0.03 ? -0.03 : v > 1.03 ? 1.03 : v) - HALF;
        for (var j = 0; j < 3; j++) shine(zones[j], j === zi ? zv : 0.06);
        K.status(lc, lv);
      }
      function read(N) {
        var vt = 0.1 + 0.2 * (N - 1), zi = zone(vt);
        return { dur: 1.6, run: function (k) { pose(lerp(V0, vt, back(seg(k, 0.05, 0.6))), zi, k <= 0 ? 0 : 0.85 * ss(seg(k, 0.45, 0.65)), k < 0.6 ? BLUE : N >= 3 ? GREEN : AMBER, k <= 0 ? 0 : 1); } };
      }
      var VH = Math.max(0.82, V0), acts = {
        rest: { dur: 0.6, run: function () { pose(V0, -1, 0, OFF, 0); } },
        /* the needle drops to zero, sweeps up into the green and settles: the measure is on target */
        measure: { dur: 2.2, run: function (k) {
          var v = k < 0.2 ? lerp(V0, 0.02, ss(seg(k, 0, 0.2))) : lerp(0.02, VH, back(seg(k, 0.2, 0.75)));
          pose(v, 2, k <= 0 ? 0 : 0.85 * ss(seg(k, 0.6, 0.8)), k < 0.75 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the needle falls into the red and wavers there, amber lamp: the measure is off track */
        low: { dur: 2.0, run: function (k) {
          var v = lerp(V0, 0.16, ss(seg(k, 0.05, 0.4))) + 0.04 * swing(seg(k, 0.4, 1), 3, 2.5);
          pose(v, 0, k < 0.45 ? 0 : k < 0.85 ? 0.3 + 0.6 * blink(k, 6) : 0.85, k < 0.45 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.45 ? 1 : k < 0.85 ? blink(k, 6) : 1);
        } }
      };
      for (i = 1; i <= 5; i++) acts['read' + i] = read(i);
      acts.rest.run(0);
      return { anchors: anchors(1.92), acts: K.wrap(acts), glow: K.glow,
        /* the needle quivers on its reading while the gauge waits */
        idle: function (t) { K.idle(t); if (K.live) nr.rot[2] = ang(V0 + 0.012 * Math.sin(t * 2.1 + K.ph) + 0.005 * Math.sin(t * 5.3)) - HALF; } };
    }
  };

  /* --------------------------------------------------------------- heatmap
     The heat-map plate: a tilted board on an easel, 4 rows (the tiers) x 6
     columns of bars whose height is the rating (1..5) and whose colour is its
     class (1-2 red, 3 amber, 4-5 green), a cell frame, a scanning light sheet. */
  var HEAT = {
    maturity: [[4, 3, 3, 2], [4, 3, 3, 4, 2, 3], [4, 3, 4, 3, 3, 2], [4, 3, 3, 2, 3, 3]],
    priority: [[5, 4, 5, 4], [5, 4, 3, 4, 3, 4], [4, 4, 3, 4, 3, 3], [4, 3, 4, 5, 2, 2]]
  };
  function cellX(c) { return -0.3875 + c * 0.155; }
  function cellY(r) { return 0.2 - r * 0.135; }
  function barH(v) { return 0.03 + 0.048 * v; }
  PARTS.heatmap = {
    size: [1.6, 1.45, 1.6],
    acts: ['rest', 'heat', 'scan', 'pick', 'gap'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel');
      var rows = Array.isArray(opt.cells) ? opt.cells : HEAT[opt.data === 'priority' ? 'priority' : 'maturity'];
      var cell = Array.isArray(opt.cell) ? opt.cell : [4, 4], CR = int(cell[0], 1, 4, 4) - 1, CC = int(cell[1], 1, 6, 4) - 1;
      var PC = [0, 1.02, -0.6], TILT = [-0.6, 0, 0], r, c, i;
      base(K, { label: lab(opt, 'HEAT MAP') });
      /* easel: two brackets and a cross bar */
      [-1, 1].forEach(function (s) { st.box(s * 0.42, 0.78, -0.66, 0.06, 0.56, 0.08, 0.012); dk.box(s * 0.42, 0.53, -0.66, 0.14, 0.06, 0.16, 0.01); });
      st.box(0, 0.62, -0.66, 0.84, 0.05, 0.05, 0.01);
      st.at(PC, TILT, function (m) { m.box(0, 0, -0.03, 1.1, 0.66, 0.05, 0.02); });
      dk.at(PC, TILT, function (m) {
        m.box(0, 0, -0.004, 1.04, 0.6, 0.01, 0.004);
        for (r = 0; r < 4; r++) for (c = 0; c < 6; c++) m.box(cellX(c), cellY(r), 0.0015, 0.139, 0.114, 0.003, 0);
      });
      st.at(PC, TILT, function (m) { for (r = 0; r < 4; r++) for (c = 0; c < 6; c++) m.box(cellX(c), cellY(r), 0.0025, 0.127, 0.102, 0.003, 0); });
      /* the bars, one node per class: low (red), developing (amber), strong (green) */
      var cls = [], meshes = [], cols = [['danger', RED], [[0.93, 0.6, 0.16], AMBER], ['success', GREEN]];
      for (i = 0; i < 3; i++) { cls.push(K.grp(PC, TILT)); meshes.push(K.m(cols[i][0], cls[i], { glowColor: cols[i][1], cast: true })); }
      for (r = 0; r < 4; r++) for (c = 0; c < 6; c++) {
        var v = rows[r] && rows[r][c] ? int(rows[r][c], 0, 5, 0) : 0;
        if (!v) continue;
        meshes[v <= 2 ? 0 : v === 3 ? 1 : 2].box(cellX(c), cellY(r), barH(v) / 2, 0.118, 0.094, barH(v), 0.012);
      }
      var cv = rows[CR] && rows[CR][CC] ? int(rows[CR][CC], 0, 5, 0) : 0;
      var fg = K.grp(PC, TILT);
      var frame = K.own(frameGeo('bpCellFrame', 0.15, 0.125, 0.016, 0.03), 'brass', [cellX(CC), cellY(CR), 0.4], fg, { cast: false, visible: false, rot: [HALF, 0, 0] });
      var sheet = K.own(cached('bpSheet', function (m) { m.box(0, 0, 0.16, 0.012, 0.6, 0.32, 0); }), BLUE, [0, 0, 0], fg, { cast: false, visible: false, alpha: 0.4 });
      K.flush();
      var FZ = 0.016;
      function pose(s0, s1, s2, g0, g1, g2, fz, fv, fc, sx, sv, lc, lv) {
        var s = [s0, s1, s2], g = [g0, g1, g2], j;
        for (j = 0; j < 3; j++) { cls[j].scale[2] = s[j] < 0.04 ? 0.04 : s[j]; shine(meshes[j].node, g[j]); }
        frame.visible = fv > 0.01; frame.pos[2] = fz;
        if (frame.visible) { frame.color = fc; frame.glowColor = fc === 'brass' ? 'gold' : fc; shine(frame, fv); }
        sheet.visible = sv > 0.01; sheet.pos[0] = sx; shine(sheet, sv);
        K.status(lc, lv);
      }
      function grow(k, a, b) { return k < 0.15 ? 1 - 0.94 * ss(seg(k, 0.02, 0.15)) : k < a ? 0.06 : 0.06 + 0.94 * back(seg(k, a, b)); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(1, 1, 1, 0.12, 0.12, 0.12, FZ, 0, 'brass', 0, 0, OFF, 0); } },
        /* the bars sink, then rise class by class, red, amber, green: the heat-map is drawn */
        heat: { dur: 2.4, run: function (k) {
          pose(grow(k, 0.15, 0.4), grow(k, 0.35, 0.6), grow(k, 0.55, 0.8),
            0.12 + 0.7 * bump(k, 0.15, 0.5) + (k > 0.4 ? 0.2 : 0), 0.12 + 0.7 * bump(k, 0.35, 0.7) + (k > 0.6 ? 0.2 : 0), 0.12 + 0.7 * bump(k, 0.55, 0.9) + (k > 0.8 ? 0.2 : 0),
            FZ, 0, 'brass', 0, 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a sheet of light sweeps across the columns */
        scan: { dur: 1.8, run: function (k) {
          var b = 0.12 + 0.35 * bump(k, 0.1, 0.9);
          pose(1, 1, 1, b, b, b, FZ, 0, 'brass', lerp(-0.52, 0.52, ss(seg(k, 0.08, 0.86))), k <= 0 ? 0 : bump(k, 0.04, 0.92), k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a brass frame drops round one cell (opt.cell) */
        pick: { dur: 1.4, run: function (k) {
          pose(1, 1, 1, 0.12, 0.12, 0.12, lerp(0.42, FZ, back(seg(k, 0.06, 0.5))), k <= 0 ? 0 : 0.75, 'brass', 0, 0, k < 0.5 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* the frame drops round the cell and blinks red, then stays amber: an investment target */
        gap: { dur: 1.8, run: function (k) {
          var col = k < 0.85 ? RED : AMBER;
          pose(1, 1, 1, 0.12, 0.12, 0.12, lerp(0.42, FZ, ss(seg(k, 0.04, 0.25))), k <= 0 ? 0 : k < 0.3 ? 0.6 : k < 0.85 ? 0.3 + 0.7 * blink(k, 6) : 0.85, col, 0, 0, k < 0.3 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.3 ? 1 : k < 0.85 ? blink(k, 6) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow, cell: cv,
        /* the classes breathe in turn while the plate waits */
        idle: function (t) { K.idle(t); if (K.live) for (var j = 0; j < 3; j++) shine(meshes[j].node, 0.1 + 0.06 * Math.sin(t * 1.1 + j * 2.1 + K.ph)); } };
    }
  };

  /* ================================ tokens ================================ */
  var STATE = { open: AMBER, approved: GREEN, delivered: GREEN, posted: GREEN, cleared: BLUE, blocked: RED, error: RED };
  var STATES = ['none', 'open', 'approved', 'delivered', 'posted', 'cleared', 'blocked', 'error'];
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  function paint(n, s, off, offGlow) {
    var c = STATE[s];
    n.color = c || off; n.glowColor = c || offGlow || 'gold';
    shine(n, c ? (c === BLUE ? 0.45 : 0.6) : 0);
  }
  /* initiative crate: a navy crate on skids, brass corner posts and lid rim, a flag that shows the state */
  TOKENS.crate = {
    states: STATES,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.38, H = 0.26, D = 0.3;
      K.own(cached('bpCrateBody', function (m) {
        m.box(0, 0.02 + H / 2, 0, W - 0.03, H, D - 0.03, 0.01);
        for (var i = 0; i < 3; i++) [1, -1].forEach(function (s) {
          m.box(0, 0.075 + i * 0.075, s * (D / 2 - 0.012), W - 0.07, 0.04, 0.012, 0);
          m.box(s * (W / 2 - 0.012), 0.075 + i * 0.075, 0, 0.012, 0.04, D - 0.07, 0);
        });
      }), 'navy');
      K.own(cached('bpCrateFrame', function (m) {
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { m.box(c[0] * (W / 2 - 0.02), 0.02 + H / 2, c[1] * (D / 2 - 0.02), 0.04, H + 0.01, 0.04, 0.008); });
        [1, -1].forEach(function (s) { m.box(0, 0.01, s * 0.1, W, 0.02, 0.05, 0); m.box(0, H + 0.025, s * (D / 2 - 0.012), W, 0.014, 0.024, 0); m.box(s * (W / 2 - 0.012), H + 0.025, 0, 0.024, 0.014, D, 0); });
        m.box(0.06, 0.15, D / 2 + 0.001, 0.13, 0.07, 0.006, 0.002);
        m.cyl(-W / 2 + 0.05, H + 0.1, -D / 2 + 0.05, 0.007, 0.16, { seg: 6 });
      }), 'brass');
      var flag = K.own(cached('bpCrateFlag', function (m) { m.box(-W / 2 + 0.11, H + 0.145, -D / 2 + 0.05, 0.11, 0.065, 0.006, 0.002); }), 'paper', null, null, { cast: false });
      return { top: 0.56, set: setter(opt, function (s) { paint(flag, s, 'paper'); }) };
    }
  };
  /* value item: a cut gem on a cushion tray; the ring round the tray shows the state, the gem lights when delivered */
  TOKENS.value = {
    states: STATES,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('bpTray', function (m) {
        m.cyl(0, 0.025, 0, 0.16, 0.05, { seg: 20, bev: 0.01 });
        m.cyl(0, 0.058, 0, 0.12, 0.016, { seg: 20, bev: 0.006 });
      }), 'steelDark');
      var gem = K.own(cached('bpGem', function (m) {
        m.cyl(0, 0.12, 0, 0.012, 0.1, { r2: 0.13, seg: 8, flat: true, cap: 0, bev: 0 });
        m.cyl(0, 0.2, 0, 0.13, 0.06, { r2: 0.08, seg: 8, flat: true, cap: 1, bev: 0 });
      }), 'gold', null, null, { glowColor: 'gold' });
      var ring = K.own(cached('bpTrayRing', function (m) { m.tube(0, 0.03, 0, 0.168, 0.15, 0.024, { seg: 20 }); }), 'steel', null, null, { cast: false });
      return { top: 0.46, set: setter(opt, function (s) {
        paint(ring, s, 'steel');
        gem.color = STATE[s] === RED ? 'steel' : 'gold';
        shine(gem, STATE[s] === GREEN ? 0.65 : STATE[s] === BLUE ? 0.3 : 0);
      }) };
    }
  };
  /* need tag: a luggage-style tag standing in a puck, an eyelet, printed lines, a state stripe */
  TOKENS.need = {
    states: STATES,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('bpPuck', function (m) { m.cyl(0, 0.025, 0, 0.17, 0.05, { seg: 18, bev: 0.01 }); m.box(0, 0.052, 0.03, 0.34, 0.008, 0.03, 0.002); }), 'steelDark');
      K.own(cached('bpTag', function (m) {
        m.at([0, 0.05, 0.03], [-0.42, 0, 0], function (q) { q.prism([[-0.18, 0], [0.12, 0], [0.18, 0.06], [0.18, 0.17], [0.12, 0.23], [-0.18, 0.23]], 0.016); });
      }), 'paper');
      K.own(cached('bpTagInk', function (m) {
        m.at([0, 0.05, 0.03], [-0.42, 0, 0], function (q) {
          [1, -1].forEach(function (s) { for (var i = 0; i < 3; i++) q.box(-0.04 - i * 0.012, 0.055 + i * 0.05, s * 0.0095, 0.2 - i * 0.03, 0.016, 0.003, 0); });
          q.tube(0.125, 0.115, 0, 0.026, 0.013, 0.022, { ax: 'z', seg: 12 });
        });
      }), 'navy', null, null, { cast: false });
      var band = K.own(cached('bpTagBand', function (m) { m.at([0, 0.05, 0.03], [-0.42, 0, 0], function (q) { q.box(-0.15, 0.115, 0, 0.04, 0.22, 0.022, 0.003); }); }), 'steel', null, null, { cast: false });
      return { top: 0.42, set: setter(opt, function (s) { paint(band, s, 'steel'); }) };
    }
  };

  /* ================================ tracks ================================
     stream: the value-stream line. A dark channel on legs with steel side rails
     and a row of lit chevrons that run along it. A waypoint gets a round hub. */
  var TURN = 0.36;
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
      var dd = len * (i + 0.5) / n, x = dd * ch, up = dd * sl, H = h + up;
      if (H < 0.3) continue;
      [-1, 1].forEach(function (s) { m.box(x, up - H / 2 - 0.05, s * 0.24, 0.05, H - 0.1, 0.05, 0.008); m.cyl(x, -h + 0.015, s * 0.24, 0.06, 0.03, { seg: 8, cap: 1 }); });
      m.box(x, up - H * 0.62, 0, 0.03, 0.03, 0.48, 0);
    }
  }
  function hub(dk, st, c) {
    var h = c[1], i;
    dk.cyl(c[0], h - 0.075, c[2], 0.37, 0.09, { seg: 24 });
    st.cyl(c[0], h - 0.019, c[2], 0.31, 0.022, { seg: 24 });
    st.tube(c[0], h - 0.012, c[2], 0.36, 0.315, 0.05, { seg: 24 });
    for (i = 0; i < 6; i++) st.bolt(c[0] + Math.cos(i * TAU / 6) * 0.2, h - 0.006, c[2] + Math.sin(i * TAU / 6) * 0.2, 'y', 0.016);
    if (h > 0.3) { dk.box(c[0], (h - 0.12) / 2, c[2], 0.16, h - 0.12, 0.16, 0.012); dk.cyl(c[0], 0.015, c[2], 0.22, 0.03, { seg: 12 }); }
  }
  TRACKS.stream = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), speed = opt.speed == null ? 0.3 : +opt.speed || 0, runs = [], P = 0.3;
      hops(pts).forEach(function (h) {
        if (h.turn) hub(dk, st, h.turn);
        if (h.len < 0.12) return;
        dk.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.07, 0, h.len, 0.1, 0.62, 0.014);
          m.box(0.03, -0.01, 0, 0.06, 0.02, 0.56, 0.004); m.box(h.len - 0.03, -0.01, 0, 0.06, 0.02, 0.56, 0.004);
        });
        st.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.022, 0, h.len - 0.1, 0.006, 0.5, 0);
          [-1, 1].forEach(function (s) { m.box(h.len / 2, -0.005, s * 0.29, h.len, 0.06, 0.04, 0.01, true); });
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
        var n = Math.floor((h.len - 0.34) / P), g = K.grp(), cv = K.m('navy', g, { cast: false, glowColor: 'signal', metal: 0.2 }), j;
        if (n < 1) return;
        cv.at(h.a, h.rot, function (m) {
          for (j = 0; j < n; j++) { var x = 0.16 + j * P; bar(m, x + 0.07, 0, x - 0.06, 0.17, -0.014, 0.008, 0.045, 0); bar(m, x + 0.07, 0, x - 0.06, -0.17, -0.014, 0.008, 0.045, 0); }
        });
        runs.push({ g: g, dir: h.dir, cv: cv });
      });
      K.flush();
      runs.forEach(function (r) { shine(r.cv.node, 0.4); });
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
     The planning table: a graphite table top with a blueprint grid, a footprint
     drawn round every station, a drafting rule along the front edge, brass
     clamps at the corners and a title block. */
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), ln = K.m('signal', null, { cast: false, alpha: 0.5, metal: 0, rough: 0.6 });
    var b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz, x, z, i;
    dk.slab(cx, -0.16, cz, w, 0.16, d, 0.22, { seg: 4, bev: 0.03 });
    /* blueprint grid: a line every unit, inside a margin */
    for (x = Math.ceil(cx - w / 2 + 0.35); x <= cx + w / 2 - 0.35; x += 1) ln.box(x, 0.0015, cz, 0.012, 0.003, d - 0.5, 0);
    for (z = Math.ceil(cz - d / 2 + 0.35); z <= cz + d / 2 - 0.35; z += 1) ln.box(cx, 0.0015, z, w - 0.5, 0.003, 0.012, 0);
    st.box(cx, 0.002, cz - d / 2 + 0.2, w - 0.4, 0.004, 0.02, 0); st.box(cx, 0.002, cz + d / 2 - 0.2, w - 0.4, 0.004, 0.02, 0);
    st.box(cx - w / 2 + 0.2, 0.002, cz, 0.02, 0.004, d - 0.4, 0); st.box(cx + w / 2 - 0.2, 0.002, cz, 0.02, 0.004, d - 0.4, 0);
    /* a footprint drawn round every station */
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      ln.at([s.at[0], 0.003, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) {
        m.box(0, 0, 0.66, 1.78, 0.003, 0.014, 0); m.box(0, 0, -0.92, 1.78, 0.003, 0.014, 0);
        m.box(0.89, 0, -0.13, 0.014, 0.003, 1.58, 0); m.box(-0.89, 0, -0.13, 0.014, 0.003, 1.58, 0);
      });
    });
    /* drafting rule along the front edge, with ticks */
    var rz = cz + d / 2 - 0.1;
    st.box(cx, 0.014, rz, w - 0.6, 0.028, 0.11, 0.006);
    for (x = -(w - 0.7) / 2, i = 0; x <= (w - 0.7) / 2 + 0.001; x += 0.25, i++) dk.box(cx + x, 0.0285, rz - 0.035, 0.01, 0.003, i % 4 ? 0.03 : 0.06, 0);
    /* corner clamps */
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      br.box(cx + sx * (w / 2 - 0.12), 0.02, cz + sz * (d / 2 - 0.12), 0.2, 0.04, 0.2, 0.012);
      br.bolt(cx + sx * (w / 2 - 0.12), 0.045, cz + sz * (d / 2 - 0.12), 'y', 0.03);
    }); });
    /* title block, bottom right */
    var tx = cx + w / 2 - 1.15, tz = cz + d / 2 - 0.5;
    ln.box(tx, 0.003, tz - 0.2, 1.5, 0.003, 0.014, 0); ln.box(tx, 0.003, tz + 0.2, 1.5, 0.003, 0.014, 0);
    ln.box(tx - 0.75, 0.003, tz, 0.014, 0.003, 0.41, 0); ln.box(tx + 0.75, 0.003, tz, 0.014, 0.003, 0.41, 0);
    ln.box(tx + 0.2, 0.003, tz, 1.1, 0.003, 0.01, 0); ln.box(tx - 0.35, 0.003, tz, 0.01, 0.003, 0.4, 0);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('blueprint', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
