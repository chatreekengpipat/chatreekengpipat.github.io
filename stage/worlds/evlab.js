/* stage/worlds/evlab.js : world "evlab", the EV integration bay.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.
   Concept models for a concept simulation: no vehicle firmware, no measured data.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6.
   DECK HEIGHT 0.6 (the same as worlds "taxline" and "ledger": belts and rails may join their parts to these).
   Every part stands on a plinth with its own roller stub along x at z = 0. Anchors of every part:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   For |x| >= 0.54 and |z| <= 0.3 nothing is higher than 0.7 at rest, in idle and during every act: an arm or a
   gantry may set a product down on in and out. The mechanism stands behind the stub (z < -0.3).
   `flip: true` works with every part. The movers hub `controller` needs `opt: { deck: 0.6 }` beside these parts.

   COMMON TO EVERY PART
   opt.label : word engraved on the plate at the front of the plinth, max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space. Default per part below. `label: ''` = no plate.
   rest      : 0.6 s, every part has it. run(0) of every act is the rest pose unless it says "continues".
   status lamp (front right corner): off at rest, blue while an act runs, green when it ends well, amber or red
               in an exception act. An act's end pose stays until the scenario starts again.
   idle(t)   : a light pulse travels along the foot band and the lamp blips; plus the motion named per part.
   glow(v)   : lights the foot band and the navy and brass parts. 0 = off, 1 = full.
   Numbers per part: triangles, draw nodes (measured in the gallery).

   PARTS
   lever    brake-lever sensor rig: a brass lever on a pivot with an angular sensor, a master cylinder and a
            read-out dial. Height 1.56, top 1.66. 2,696 tri, 8 nodes.
            press  1.6s  the lever goes down about half way and the needle follows it smoothly. Green.
            full   1.2s  the lever goes to full travel fast, the needle to the end of the scale. Green.
            step   1.6s  the lever goes down smoothly but the needle waits, then jumps in one step. Amber
                         (an on/off signal).
            sweep  2.6s  the lever is worked down and up twice, the needle with it; ends up. Green.
            fault  1.6s  the lever goes down, the needle flutters and falls to zero. Red, blinking.
            opt: label 'BRAKE'. idle: the needle trembles.
   vcu      controller bench: a card cage with a scope on top. Height 1.76, top 1.82. 3,266 tri, 9 drawn at most.
            band1  1.9s  the scope draws a STEP curve under a dashed limit line, a green dot runs along it.
            band2  1.9s  the same with a rounded CURVE.
            band3  1.9s  the same with a straight RAMP.
            calib  2.4s  a green fitted curve, the dot runs its whole length.
            block  1.5s  a flat amber line at zero, blinking then steady. Amber (request refused).
            fault  1.5s  a flat red line, blinking. Red.
            opt: label 'VCU'. idle: the screen breathes. glow(v) also brightens the screen: a good hub.
   inverter motor controller: finned housing, fan, two capacitors, three phase sockets U V W with bus bars and a
            knife contactor. Height 1.4, top 1.56. 3,268 tri, 9 nodes.
            drive  2.1s  a gold bar runs U, V, W three times, the fan spins up. Green.
            regen  2.1s  the gold bar runs W, V, U (the other way). Green.
            cut    1.4s  the knife contactor swings open and stays open. Amber.
            trip   1.4s  the V socket blinks red, the contactor snaps open. Red.
            opt: label 'INVERTER'. idle: the fan turns slowly.
   motor    traction motor on a cradle: ribbed navy barrel, terminal box, shaft with coupling and a brake disc
            under a caliper. Height 1.28, top 1.38 (low: a gantry beam may pass over it). 3,996 tri, 10 nodes.
            spin   2.0s  the shaft and disc turn four turns. Green.
            regen  2.4s  the shaft runs down to a stop while a gold ring round the barrel pulses. Green.
            brake  1.6s  the disc stops within one turn, the caliper drops on it and glows amber. Amber.
            stall  1.4s  the shaft twitches and stays. Red, blinking.
            opt: label 'MOTOR'. idle: the shaft creeps.
   battery  battery pack on a cart: navy case, terminals, service plug, push handle, a ten-segment state-of-
            charge gauge with a brass mark at 90%. Height 1.22, top 1.36. 2,606 tri, 7 nodes.
            charge    1.8s  the gauge grows by one segment, gold and pulsing, then green. Green.
            discharge 1.8s  the gauge shrinks by one segment, blue, then green. Green.
            full      1.6s  the gauge runs up past the 90% mark and turns amber, blinking. Amber.
            fault     1.4s  the gauge blinks red. Red.
            opt: label 'BATTERY', soc 0.1 .. 0.85 (gauge at rest, 0.6). idle: the gauge breathes.
   logger   data logger: body with a card slot and knobs, a strip-chart recorder on top. Height 1.52, top 1.6.
            2,458 tri, 9 nodes.
            log    1.8s  the pen crosses the paper and leaves a rising trace. Green.
            pull   1.6s  the trace is complete and the data card slides out of its slot toward the front. Green.
            flag   1.4s  the trace is drawn in red and blinks. Red.
            opt: label 'LOGGER'. idle: the pen trembles.
   fixture  ergonomics fitting fixture: a seat on a post, a jointed leg (thigh, shin, foot on a pedal plate)
            with a lamp on the knee and on the ankle, a protractor, a brass rest pad. Height 1.55, top 1.68.
            2,880 tri, 11 nodes.
            steep    1.6s  the leg folds a little on the steep pedal, both joint lamps amber. Amber.
            fit      2.0s  the knee opens and the foot flattens, the joint lamps turn from amber to green. Green.
            restfoot 1.7s  continues from fit: the foot lifts off the pedal and stretches toward the rest pad.
                           Use it right after fit.
            screen   2.6s  the leg tries three poses with red joint lamps, then settles in the fourth, green.
            opt: label 'ERGO FIT'. idle: the foot taps.

   TOKENS (origin = middle of the underside; size w x h x d)
   State: `opt.state` at build, later a step's `set: { state: '...' }`. Unknown or missing = 'none'.
   cell     cartridge: two steel caps and a core that carries the state colour. 0.40 x 0.19 x 0.17, tag 0.5.
            536 tri, 2 nodes. states: none (dark), signal (blue), energy (gold, bright), stored (green),
            blocked (amber), error (red). One product can be a signal first and energy later.
            Mover grip 0.18.
   kit      parts tray with a brass lever, a pad and a bracket. 0.47 x 0.06 x 0.34, tag 0.45. 628 tri, 3 nodes.
            states: none, open (amber tab), pass (green), fitted (blue), fail (red). Mover grip 0.34.
   card     data card with brass contacts. 0.30 x 0.04 x 0.40, tag 0.45. 184 tri, 3 nodes.
            states: none, logged (green tab), error (red). Mover grip 0.3.

   TRACKS
   bus      the energy bus: a roller tray with moving slats on legs, a brass lead clipped along each side.
            lift 0 (the product rides it). `via` waypoints get a turn unit (0.68 square); keep 0.8 of bed
            round them. opt: speed (0.32). Run of 1.4: about 900 tri, 3 nodes; two waypoints: 5 nodes.
   air      no geometry, the runtime hops the token in an arc. lift 0.9.

   CUSTOM bay   (scene: `custom: 'bay'`, `vehicle: { at: [x, z], id: 'veh', label: 'DYNO 01' }`)
   An electric tuk-tuk on a roller dynamometer, the hero of the world: single front wheel in a fork with
   handlebar and headlamp, front shield and glass, driver seat, passenger bench, canopy on six posts, battery
   box under the floor, rear axle with the traction motor standing on two drums. About 9,000 triangles,
   17 nodes. It gives ONE anchor, named by vehicle.id (default 'veh'): the point [x, 0.6, z] of vehicle.at,
   which is in, work and out at once (end a `bus` there, pick from it with a gantry or an arm). List that id
   in `stations` without a part. The model stands BEHIND that point: it covers x - 2.5 .. x + 0.85 and
   z - 2.1 .. z - 0.5, 1.95 high, nose toward -x, rear axle level with the anchor. Keep that floor free; a
   gantry at the anchor should stand on the +x side (side 1 for a hop toward +z). vehicle.label is engraved
   on the deck plate (max 10). A scenario camera's `at` sees only the anchor point: add `fit` of about 0.6
   to keep the vehicle in the picture.
   Acts of the anchor:
     drive    2.4s  the rear wheels and the drums spin up, the headlamp is on, gold beads run along the sill
                    lead from the battery box to the motor. Green.
     coast    2.2s  continues from drive: the wheels slow to half speed, beads run back toward the battery
                    at half strength, no brake lamp. Green.
     regen    2.6s  continues from drive: brake lamps on, the wheels run down smoothly to a stop, beads run
                    from the motor back to the battery. Green.
     fullstop 1.8s  continues from drive: brake lamps on, the nose dips, the wheels stop fast, a short burst
                    of beads. Amber, then green.
     friction 2.2s  continues from drive: brake lamps on, the wheels stop, NO beads. Amber.
     fault    1.8s  continues from drive: the brake lamps blink, the wheels only slow down, no beads. Red.
     rest     0.6s  standing, lamps off.
   Before the vehicle's first act in a scenario it stands still, or, when that first act is one of the five
   that continue from drive, it is already driving (wheels turning, headlamp on, beads toward the motor).
   The mast lamp at the rear right of the deck is its status lamp; the deck's edge band is its glow.

   BED
   Dark workshop floor with a steel rim, tie-down pots and a pad under every station: 1.3 beyond the outermost
   station centres in x, 1.7 in z, 0.8 beyond every waypoint, and grown to hold the vehicle bay, which gets a
   dashed brass line painted round it. Returns { size: [w, d], center: [x, z] }. About 1,900 tri, 3 nodes.

   BUDGET CHECK (measured, scene "muvmi"): 7 parts + the bay + 9 bus runs with two turn units + an arm + a
   gantry + bed + 3 tokens = 44,900 triangles, 135 draw calls at its busiest. */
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

  var PARTS = {}, TOKENS = {}, TRACKS = {}, CUSTOMS = {};
  var DEG = PI / 180, GOLD = 'gold';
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
  /* the engraved plate: opt.label, the part's own word when none is given, '' for no plate */
  function lab(opt, word) { return opt.label == null ? word : opt.label; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* a polyline of thin bars on the local xy plane (scope traces, chart traces) */
  function trace(m, pts, t, z) {
    for (var i = 0; i + 1 < pts.length; i++) (function (a, b) {
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
      if (len < 1e-4) return;
      m.at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z || 0], [0, 0, Math.atan2(dy, dx)], function (q) { q.box(0, 0, 0, len + t * 0.8, t, 0.006, 0); });
    })(pts[i], pts[i + 1]);
  }
  /* the point at fraction f of a polyline's length, written into out */
  function alongPts(pts, f, out) {
    var tot = 0, i, d = [];
    for (i = 0; i + 1 < pts.length; i++) { d.push(Math.sqrt(Math.pow(pts[i + 1][0] - pts[i][0], 2) + Math.pow(pts[i + 1][1] - pts[i][1], 2))); tot += d[i]; }
    var want = cl(f) * tot;
    for (i = 0; i < d.length; i++) { if (want <= d[i] || i === d.length - 1) { var q = d[i] > 0 ? cl(want / d[i]) : 0; out[0] = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q; out[1] = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q; return out; } want -= d[i]; }
    return out;
  }
  function tint(n, col, v) { if (!n) return; n.color = col; n.glowColor = col; n.glow = n.glowTo = v < 0 ? 0 : v > 1 ? 1 : v; }

  /* ----------------------------------------------------------------- lever */
  PARTS.lever = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'press', 'full', 'step', 'sweep', 'fault'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), pa = K.m('paper');
      var PX = -0.44, PY = 1.2, PZ = -0.52, R0 = 0.32, GX = 0.36, GY = 1.02, GZ = -0.66, i;
      base(K, { label: lab(opt, 'BRAKE') });
      /* foot plate, upright, bearing block */
      st.slab(-0.05, 0.5, -0.56, 1.2, 0.07, 0.36, 0.05, { bev: 0.02 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { br.bolt(-0.05 + c[0] * 0.52, 0.575, -0.56 + c[1] * 0.12, 'y', 0.018); });
      st.box(PX, 0.88, PZ - 0.08, 0.15, 0.66, 0.13, 0.025);
      dk.box(PX, PY, PZ - 0.08, 0.24, 0.24, 0.15, 0.03);
      /* the angular position sensor on the pivot: brass can, plug, lead */
      br.cyl(PX, PY, PZ + 0.045, 0.09, 0.1, { ax: 'z', seg: 14, cap: 1 });
      dk.cyl(PX, PY, PZ + 0.105, 0.04, 0.03, { ax: 'z', seg: 10, cap: 1 });
      dk.rod([PX - 0.07, PY - 0.05, PZ + 0.05], [PX - 0.2, 0.6, PZ + 0.02], 0.026);
      /* master cylinder and reservoir on the foot plate */
      st.cyl(0.1, 0.66, -0.56, 0.065, 0.5, { ax: 'x', seg: 12 });
      dk.cyl(0.38, 0.66, -0.56, 0.035, 0.12, { ax: 'x', seg: 8 });
      br.cyl(0.0, 0.76, -0.56, 0.055, 0.1, { seg: 10 });
      dk.cyl(0.0, 0.82, -0.56, 0.06, 0.025, { seg: 10 });
      /* read-out dial on a stem */
      st.box(GX, 0.74, GZ - 0.02, 0.07, 0.4, 0.05, 0.012);
      dk.cyl(GX, GY, GZ, 0.34, 0.05, { ax: 'z', seg: 26, cap: 1 });
      pa.cyl(GX, GY, GZ + 0.028, 0.3, 0.012, { ax: 'z', seg: 26, cap: 1, bev: 0 });
      for (i = 0; i <= 8; i++) (function (a, big) {
        dk.at([GX - Math.sin(a) * 0.24, GY + Math.cos(a) * 0.24, GZ + 0.036], [0, 0, a], function (m) { m.box(0, 0, 0, big ? 0.022 : 0.012, big ? 0.07 : 0.045, 0.004, 0); });
      })(2.09 - i / 8 * 4.19, i % 4 === 0);
      br.at([GX - Math.sin(-1.67) * 0.24, GY + Math.cos(-1.67) * 0.24, GZ + 0.037], [0, 0, -1.67], function (m) { m.box(0, 0, 0, 0.03, 0.08, 0.004, 0); });
      /* needle */
      var nd = K.grp([GX, GY, GZ + 0.045]), nm = K.m('navy', nd);
      nm.box(0, 0.1, 0, 0.028, 0.27, 0.01, 0.003);
      nm.cyl(0, 0, 0, 0.045, 0.02, { ax: 'z', seg: 12, cap: 1 });
      /* the lever: boss, bar, pad */
      var arm = K.grp([PX, PY, PZ + 0.13]), am = K.m('brass', arm);
      am.cyl(0, 0, 0, 0.075, 0.06, { ax: 'z', seg: 14 });
      am.box(0.4, 0, 0, 0.8, 0.055, 0.04, 0.012);
      am.at([0.84, -0.005, -0.04], [0, 0, -0.35], function (m) { m.box(0, 0, 0, 0.2, 0.04, 0.2, 0.012); for (var j = -1; j <= 1; j++) m.box(j * 0.06, 0.024, 0, 0.02, 0.012, 0.18, 0); });
      K.flush();
      var tr = 0;
      function pose(d, v, lc, lv) { arm.rot[2] = R0 - d * 0.8; nd.rot[2] = 2.09 - cl(v + tr) * 4.19; K.status(lc, lv); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0); } },
        press: { dur: 1.6, run: function (k) { var d = 0.55 * ss(seg(k, 0.08, 0.6)); pose(d, d, k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        full: { dur: 1.2, run: function (k) { var d = back(seg(k, 0.06, 0.4)); pose(Math.min(d, 1.04), cl(d), k < 0.4 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* the old sensor: the lever moves smoothly, the reading jumps in one step */
        step: { dur: 1.6, run: function (k) { var d = 0.55 * ss(seg(k, 0.08, 0.6)); pose(d, k < 0.44 ? 0 : 0.9 + 0.1 * swing(seg(k, 0.44, 0.7), 2, 3), AMBER, k <= 0 ? 0 : 1); } },
        sweep: { dur: 2.6, run: function (k) { var d = 0.5 - 0.5 * Math.cos(seg(k, 0.05, 0.92) * TAU * 2); pose(d, d, k < 0.92 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        fault: { dur: 1.6, run: function (k) {
          var d = 0.55 * ss(seg(k, 0.08, 0.5)), v = k < 0.3 ? d : (0.3 + 0.3 * Math.sin(k * 61)) * (1 - seg(k, 0.3, 0.75));
          pose(d, v, RED, k <= 0 ? 0 : k < 0.75 ? blink(k, 5) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.66), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) { tr = 0.012 + 0.012 * Math.sin(t * 2.3 + K.ph); nd.rot[2] = 2.09 - tr * 4.19; } else tr = 0; } };
    }
  };

  /* ------------------------------------------------------------------- vcu */
  var SCOPE = [
    [[0, 0], [0.3, 0], [0.3, 0.9], [1, 0.9]],
    (function () { var o = [], i; for (i = 0; i <= 10; i++) o.push([i / 10, 0.9 * (1 - Math.pow(1 - i / 10, 2.4))]); return o; })(),
    [[0, 0], [0.1, 0], [0.9, 0.9], [1, 0.9]],
    (function () { var o = [], i, u; for (i = 0; i <= 10; i++) { u = i / 10; o.push([u, 0.06 + 0.62 * u + 0.26 * u * u * u]); } return o; })(),
    [[0, 0.02], [1, 0.02]]
  ];
  PARTS.vcu = {
    size: [1.6, 1.75, 1.6],
    acts: ['rest', 'band1', 'band2', 'band3', 'calib', 'block', 'fault'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var SX = -0.37, SW = 0.74, SY = 1.12, SH = 0.4, SZ = -0.4;
      base(K, { label: lab(opt, 'VCU') });
      /* card cage */
      st.slab(0, 0.5, -0.55, 1.26, 0.42, 0.38, 0.05, { bev: 0.022 });
      for (i = 0; i < 7; i++) { nv.box(-0.5 + i * 0.105, 0.71, -0.357, 0.08, 0.3, 0.012, 0.004); br.box(-0.5 + i * 0.105, 0.82, -0.349, 0.035, 0.02, 0.008, 0); dk.box(-0.5 + i * 0.105, 0.6, -0.349, 0.05, 0.03, 0.008, 0); }
      dk.box(0.41, 0.71, -0.357, 0.34, 0.3, 0.012, 0.004);
      for (i = 0; i < 3; i++) { br.cyl(0.31 + i * 0.1, 0.76, -0.344, 0.03, 0.03, { ax: 'z', seg: 10, cap: 1 }); st.cyl(0.31 + i * 0.1, 0.65, -0.346, 0.018, 0.02, { ax: 'z', seg: 8, cap: 1 }); }
      /* scope housing with a hood, carry handle */
      dk.slab(0, 0.94, -0.57, 1.02, 0.72, 0.3, 0.06, { bev: 0.03 });
      st.box(0, 1.32, -0.416, 0.92, 0.6, 0.014, 0.01);
      st.rod([-0.3, 1.66, -0.57], [-0.3, 1.74, -0.57], 0.03); st.rod([0.3, 1.66, -0.57], [0.3, 1.74, -0.57], 0.03); st.rod([-0.32, 1.74, -0.57], [0.32, 1.74, -0.57], 0.035);
      for (i = 0; i < 4; i++) br.cyl(-0.33 + i * 0.22, 1.065, -0.403, 0.022, 0.02, { ax: 'z', seg: 8, cap: 1 });
      /* axes on the glass */
      st.box(SX - 0.012, SY + SH / 2 + 0.02, SZ + 0.006, 0.006, SH + 0.08, 0.004, 0);
      st.box(0, SY - 0.012, SZ + 0.006, SW + 0.04, 0.006, 0.004, 0);
      var scr = K.own(cached('vcuScreen', function (m) { m.box(0, 0, 0, 0.84, 0.52, 0.01, 0.004); }), [0.02, 0.05, 0.09], [0, 1.345, SZ], null, { cast: false, rough: 0.2, glowColor: 'signal' });
      var trs = SCOPE.map(function (pts, n) {
        return K.own(cached('vcuTrace' + n, function (m) {
          trace(m, pts.map(function (p) { return [SX + p[0] * SW, SY + p[1] * SH]; }), 0.016, 0);
          for (var j = 0; j < 6; j++) m.box(SX + (j + 0.5) / 6 * SW, SY + 0.9 * SH + 0.03, 0, SW / 14, 0.007, 0.004, 0);
        }), BLUE, [0, 0, SZ + 0.009], null, { cast: false, visible: false });
      });
      var dot = K.own(cached('vcuDot', function (m) { m.ball(0, 0, 0, 0.03, { seg: 8, rings: 3 }); }), GREEN, [0, 0, SZ + 0.02], null, { cast: false, visible: false });
      K.flush();
      var pt = [0, 0], gl = 0, sv = 0;
      function pose(n, col, tv, f, lc, lv) {
        for (var j = 0; j < trs.length; j++) trs[j].visible = j === n && tv > 0.01;
        if (n >= 0) tint(trs[n], col, tv);
        dot.visible = n >= 0 && f >= 0;
        if (dot.visible) { alongPts(SCOPE[n], f, pt); dot.pos[0] = SX + pt[0] * SW; dot.pos[1] = SY + pt[1] * SH; tint(dot, GREEN, 1); }
        sv = tv * 0.35; shine(scr, Math.max(sv, gl * 0.5));
        K.status(lc, lv);
      }
      function band(n, end) { return { dur: 1.9, run: function (k) { pose(k <= 0 ? -1 : n, BLUE, eo(seg(k, 0.04, 0.3)), k < 0.25 ? -1 : end * ss(seg(k, 0.25, 0.85)), k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1); } }; }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(-1, BLUE, 0, -1, OFF, 0); } },
        band1: band(0, 0.72), band2: band(1, 0.72), band3: band(2, 0.72),
        calib: { dur: 2.4, run: function (k) { pose(k <= 0 ? -1 : 3, GREEN, eo(seg(k, 0.04, 0.3)), k < 0.2 ? -1 : ss(seg(k, 0.2, 0.9)), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        block: { dur: 1.5, run: function (k) { pose(k <= 0 ? -1 : 4, AMBER, k < 0.6 ? 0.4 + 0.6 * blink(k, 5) : 1, -1, AMBER, k <= 0 ? 0 : 1); } },
        fault: { dur: 1.5, run: function (k) { pose(k <= 0 ? -1 : 4, RED, k < 0.7 ? blink(k, 6) : 1, -1, RED, k <= 0 ? 0 : k < 0.7 ? blink(k, 6) : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.82), acts: K.wrap(acts),
        glow: function (v) { gl = v; K.glow(v); shine(scr, Math.max(sv, v * 0.5)); },
        idle: function (t) { K.idle(t); if (K.live) shine(scr, Math.max(gl * 0.5, 0.06 + 0.05 * Math.sin(t * 1.1 + K.ph))); } };
    }
  };

  /* -------------------------------------------------------------- inverter */
  PARTS.inverter = {
    size: [1.6, 1.5, 1.6],
    acts: ['rest', 'drive', 'regen', 'cut', 'trip'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var PH = [-0.4, -0.16, 0.08], FX = -0.34, FY = 1.16;
      base(K, { label: lab(opt, 'INVERTER') });
      st.slab(0, 0.5, -0.55, 1.24, 0.62, 0.4, 0.05, { bev: 0.025 });
      /* fan in a shroud, two link capacitors, a fin stack */
      dk.tube(FX, FY, -0.55, 0.19, 0.165, 0.09, { seg: 20 });
      dk.box(FX, FY + 0.04, -0.55, 0.36, 0.012, 0.02, 0); dk.box(FX, FY + 0.04, -0.55, 0.02, 0.012, 0.36, 0);
      [0.0, 0.2].forEach(function (x) { nv.cyl(x, 1.25, -0.55, 0.085, 0.26, { seg: 16 }); br.cyl(x, 1.39, -0.52, 0.02, 0.03, { seg: 8 }); br.cyl(x, 1.39, -0.58, 0.02, 0.03, { seg: 8 }); });
      for (i = 0; i < 4; i++) st.box(0.37 + i * 0.07, 1.22, -0.55, 0.03, 0.2, 0.36, 0.006);
      /* front panel: three phase sockets, bus bars down to the deck, the contactor */
      dk.box(-0.02, 0.83, -0.346, 1.1, 0.42, 0.012, 0.004);
      PH.forEach(function (x, j) {
        st.box(x, 0.86, -0.339, 0.2, 0.09, 0.006, 0.003);
        st.text('UVW'.charAt(j), x, 0.97, -0.3385, 0.06);
        br.box(x, 0.62, -0.335, 0.07, 0.2, 0.022, 0.006);
        br.bolt(x, 0.69, -0.322, 'z', 0.016);
      });
      br.box(0.4, 0.99, -0.332, 0.07, 0.05, 0.03, 0.006); br.box(0.4, 0.7, -0.332, 0.09, 0.06, 0.03, 0.006);
      var bar = K.own(cached('invBar', function (m) { m.box(0, 0, 0, 0.18, 0.07, 0.008, 0.002); }), GOLD, [PH[0], 0.86, -0.334], null, { cast: false, visible: false });
      var kn = K.grp([0.4, 0.7, -0.31]), km = K.m('brass', kn);
      km.box(0, 0.15, 0, 0.035, 0.32, 0.016, 0.005); km.cyl(0, 0, 0, 0.03, 0.03, { ax: 'z', seg: 10 }); km.ball(0, 0.33, 0.01, 0.04, { seg: 8, rings: 2 });
      var fan = K.grp([FX, FY - 0.005, -0.55]), fm = K.m('steel', fan);
      fm.cyl(0, 0, 0, 0.045, 0.06, { seg: 10 });
      for (i = 0; i < 5; i++) (function (a) { fm.at([0, 0, 0], [0, a, 0], function (m) { m.at([0.095, 0, 0], [0.5, 0, 0], function (q) { q.box(0, 0, 0, 0.12, 0.008, 0.07, 0); }); }); })(i * TAU / 5);
      K.flush();
      function pose(ph, col, bv, open, turn, lc, lv) {
        bar.visible = ph >= 0 && bv > 0.01;
        if (bar.visible) { bar.pos[0] = PH[ph]; tint(bar, col, bv); }
        kn.rot[2] = -open * 0.95;
        fan.rot[1] = turn + K.cr;
        K.status(lc, lv);
      }
      function chase(dir) { return { dur: 2.1, run: function (k) {
        var n = Math.min(8, Math.floor(seg(k, 0.06, 0.9) * 9)), ph = dir > 0 ? n % 3 : 2 - n % 3;
        pose(k <= 0 ? -1 : ph, GOLD, 1, 0, ss(k) * TAU * 5, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1);
      } }; }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(-1, GOLD, 0, 0, 0, OFF, 0); } },
        drive: chase(1), regen: chase(-1),
        cut: { dur: 1.4, run: function (k) { pose(k > 0 && k < 0.2 ? 1 : -1, AMBER, 1, back(seg(k, 0.15, 0.5)), 0, AMBER, k <= 0 ? 0 : 1); } },
        trip: { dur: 1.4, run: function (k) { pose(k <= 0 ? -1 : 1, RED, k < 0.7 ? blink(k, 5) : 1, eo(seg(k, 0.05, 0.2)), 0, RED, k <= 0 ? 0 : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.56), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); var c = K.creep(t, 1.6); if (K.live) fan.rot[1] = c; } };
    }
  };

  /* ----------------------------------------------------------------- motor */
  PARTS.motor = {
    size: [1.6, 1.32, 1.6],
    acts: ['rest', 'spin', 'regen', 'brake', 'stall'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var CY = 0.93, CZ = -0.55, BX = -0.2;
      base(K, { label: lab(opt, 'MOTOR') });
      st.slab(0, 0.5, CZ, 1.3, 0.07, 0.42, 0.05, { bev: 0.02 });
      [-0.44, 0.04].forEach(function (x) { dk.box(x, 0.66, CZ, 0.1, 0.2, 0.38, 0.02); br.bolt(x, 0.6, CZ + 0.2, 'z', 0.016); });
      /* the motor: ribbed barrel, end bells, terminal box, gland */
      nv.cyl(BX, CY, CZ, 0.265, 0.6, { ax: 'x', seg: 22, bev: 0.03 });
      for (i = 0; i < 6; i++) st.tube(BX - 0.225 + i * 0.09, CY, CZ, 0.285, 0.255, 0.022, { ax: 'x', seg: 22, inner: false, bev: 0 });
      st.cyl(BX + 0.325, CY, CZ, 0.2, 0.06, { ax: 'x', seg: 18 });
      st.cyl(BX - 0.33, CY, CZ, 0.21, 0.07, { ax: '-x', seg: 18 });
      dk.box(BX, CY + 0.3, CZ, 0.28, 0.1, 0.2, 0.02);
      br.cyl(BX, CY + 0.3, CZ + 0.115, 0.03, 0.04, { ax: 'z', seg: 8, cap: 1 });
      dk.rod([BX, CY + 0.28, CZ + 0.13], [BX + 0.02, 0.58, CZ + 0.2], 0.03);
      /* outboard bearing and the caliper bracket */
      st.box(0.64, 0.74, CZ, 0.08, 0.4, 0.22, 0.015);
      br.tube(0.64, CY, CZ, 0.075, 0.045, 0.1, { ax: 'x', seg: 12 });
      st.box(0.44, 0.74, CZ - 0.2, 0.2, 0.4, 0.04, 0.01);
      /* the rotor: shaft, coupling with a key, brake disc with bolts */
      var rot = K.grp([0, CY, CZ]), rs = K.m('steel', rot), rb = K.m('brass', rot);
      rs.cyl(0.42, 0, 0, 0.042, 0.5, { ax: 'x', seg: 10 });
      rb.cyl(0.26, 0, 0, 0.09, 0.1, { ax: 'x', seg: 12 });
      rb.box(0.26, 0.095, 0, 0.07, 0.04, 0.05, 0.006);
      rs.tube(0.46, 0, 0, 0.27, 0.07, 0.03, { ax: 'x', seg: 26 });
      for (i = 0; i < 6; i++) rb.cyl(0.478, Math.cos(i * TAU / 6) * 0.15, Math.sin(i * TAU / 6) * 0.15, 0.024, 0.012, { ax: 'x', seg: 6, flat: true, bev: 0 });
      rb.box(0.478, 0.225, 0, 0.012, 0.05, 0.03, 0);
      var cal = K.own(cached('motCal', function (m) { m.box(0, 0, 0, 0.13, 0.15, 0.17, 0.025); m.box(0, -0.02, 0.09, 0.09, 0.07, 0.02, 0.006); }), 'steelDark', [0.46, CY + 0.25, CZ]);
      var ring = K.own(cached('motRing', function (m) { m.tube(0, 0, 0, 0.3, 0.262, 0.09, { ax: 'x', seg: 22, inner: false, bev: 0 }); }), GOLD, [BX, CY, CZ], null, { cast: false, visible: false });
      K.flush();
      function pose(a, rv, cv, lc, lv) {
        rot.rot[0] = a + K.cr;
        ring.visible = rv > 0.01; if (ring.visible) tint(ring, GOLD, rv);
        if (cv > 0.01) { tint(cal, AMBER, cv); cal.pos[1] = CY + 0.25 - 0.022 * cl(cv * 2); } else { cal.color = 'steelDark'; cal.glow = cal.glowTo = 0; cal.pos[1] = CY + 0.25; }
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, OFF, 0); } },
        spin: { dur: 2.0, run: function (k) { pose(ss(seg(k, 0.04, 0.96)) * TAU * 4, 0, 0, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        regen: { dur: 2.4, run: function (k) { pose(eo(seg(k, 0, 0.92)) * TAU * 3, k <= 0 ? 0 : (0.55 + 0.45 * Math.sin(k * TAU * 4)) * ss(seg(k, 0.02, 0.15)) * (1 - 0.6 * seg(k, 0.85, 1)), 0, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        brake: { dur: 1.6, run: function (k) { pose(eo(seg(k, 0, 0.5)) * TAU * 1, 0, k <= 0 ? 0 : ss(seg(k, 0.04, 0.2)) * (1 - 0.5 * seg(k, 0.6, 1)), AMBER, k <= 0 ? 0 : 1); } },
        stall: { dur: 1.4, run: function (k) { pose(0.2 * swing(k, 5, 3), 0, 0, RED, k <= 0 ? 0 : k < 0.7 ? blink(k, 5) : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.38), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.5); if (K.live) rot.rot[0] = c; } };
    }
  };

  /* --------------------------------------------------------------- battery */
  PARTS.battery = {
    size: [1.6, 1.3, 1.6],
    acts: ['rest', 'charge', 'discharge', 'full', 'fault'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), i;
      var s0 = opt.soc == null || isNaN(opt.soc) ? 0.6 : Math.max(0.1, Math.min(0.85, +opt.soc)), W = 0.78, X0 = 0.06 - W / 2, GY = 0.9, GZ = -0.368;
      base(K, { label: lab(opt, 'BATTERY') });
      /* the cart: casters, deck, push handle */
      [[-0.48, -0.13], [0.5, -0.13], [0.5, 0.13], [-0.48, 0.13]].forEach(function (c) { st.cyl(c[0], 0.548, -0.55 + c[1], 0.048, 0.04, { ax: 'z', seg: 10 }); dk.box(c[0], 0.585, -0.55 + c[1], 0.05, 0.03, 0.06, 0.006); });
      dk.box(0.01, 0.62, -0.55, 1.2, 0.045, 0.42, 0.012);
      st.rod([-0.58, 0.64, -0.72], [-0.7, 1.16, -0.72], 0.032); st.rod([-0.58, 0.64, -0.38], [-0.7, 1.16, -0.38], 0.032); st.rod([-0.7, 1.16, -0.74], [-0.7, 1.16, -0.36], 0.04);
      /* the pack: case, module seams, lid straps, terminals, service plug, lead */
      nv.slab(0.06, 0.642, -0.55, 0.98, 0.5, 0.36, 0.05, { bev: 0.025 });
      [-0.2, 0.06, 0.32].forEach(function (x) { dk.box(x, 1.0, -0.369, 0.012, 0.26, 0.006, 0); dk.box(x, 0.72, -0.369, 0.012, 0.12, 0.006, 0); });
      [-0.26, 0.38].forEach(function (x) { st.box(x, 1.146, -0.55, 0.06, 0.012, 0.37, 0.004); });
      br.cyl(0.24, 1.175, -0.5, 0.04, 0.06, { seg: 10 }); br.cyl(0.24, 1.175, -0.62, 0.04, 0.06, { seg: 10 });
      br.box(-0.1, 1.17, -0.55, 0.18, 0.06, 0.12, 0.015); dk.box(-0.1, 1.205, -0.55, 0.1, 0.02, 0.05, 0.006);
      dk.rod([0.24, 1.19, -0.5], [0.5, 1.12, -0.42], 0.03); dk.rod([0.5, 1.12, -0.42], [0.56, 0.66, -0.4], 0.03);
      /* state-of-charge gauge with a mark at 90% */
      dk.box(0.06, GY, GZ, W + 0.06, 0.15, 0.012, 0.004);
      for (i = 1; i < 10; i++) dk.box(X0 + i * W / 10, GY, GZ + 0.012, 0.012, 0.1, 0.004, 0);
      br.box(X0 + 0.9 * W, GY + 0.1, GZ + 0.004, 0.016, 0.05, 0.008, 0);
      st.text('90', X0 + 0.9 * W, GY + 0.165, GZ - 0.001, 0.05);
      var bar = K.own(cached('batBar', function (m) { m.box(0.5, 0, 0, 1, 0.1, 0.008, 0); }), GREEN, [X0, GY, GZ + 0.008], null, { cast: false });
      K.flush();
      var bv = 0.35, bc = GREEN;
      function pose(s, col, v, lc, lv) { bar.scale[0] = Math.max(0.02, s * W); bc = col; bv = v; tint(bar, col, v); K.status(lc, lv); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(s0, GREEN, 0.35, OFF, 0); } },
        charge: { dur: 1.8, run: function (k) { var e = ss(seg(k, 0.15, 0.8)); pose(s0 + 0.1 * e, k > 0 && k < 0.85 ? GOLD : GREEN, k <= 0 ? 0.35 : k < 0.85 ? 0.6 + 0.4 * Math.sin(k * TAU * 3) : 0.7, k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        discharge: { dur: 1.8, run: function (k) { var e = ss(seg(k, 0.15, 0.8)); pose(s0 - 0.1 * e, k > 0 && k < 0.85 ? BLUE : GREEN, k <= 0 ? 0.35 : 0.65, k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        full: { dur: 1.6, run: function (k) { pose(s0 + (0.93 - s0) * eo(seg(k, 0.04, 0.35)), k <= 0 ? GREEN : AMBER, k <= 0 ? 0.35 : k < 0.75 ? 0.4 + 0.6 * blink(k, 5) : 1, AMBER, k <= 0 ? 0 : 1); } },
        fault: { dur: 1.4, run: function (k) { pose(s0, k <= 0 ? GREEN : RED, k <= 0 ? 0.35 : k < 0.7 ? blink(k, 5) : 1, RED, k <= 0 ? 0 : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.36), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) tint(bar, bc, 0.3 + 0.12 * Math.sin(t * 1.3 + K.ph)); } };
    }
  };

  /* ---------------------------------------------------------------- logger */
  var CHART = (function () { var o = [], i, u; for (i = 0; i <= 18; i++) { u = i / 18; o.push([u * 0.6, 0.11 * u + 0.035 * Math.sin(u * 9) + 0.02 * Math.sin(u * 23 + 1)]); } return o; })();
  PARTS.logger = {
    size: [1.6, 1.55, 1.6],
    acts: ['rest', 'log', 'pull', 'flag'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), pa = K.m('paper'), i;
      var CX = -0.3, CYB = 1.17, CZ = -0.425;
      base(K, { label: lab(opt, 'LOGGER') });
      st.slab(0, 0.5, -0.55, 1.14, 0.5, 0.38, 0.05, { bev: 0.025 });
      /* front of the body: card slot, knobs, channel jacks */
      dk.box(0.28, 0.78, -0.357, 0.34, 0.07, 0.012, 0.004);
      [-0.4, -0.24].forEach(function (x) { br.cyl(x, 0.84, -0.345, 0.04, 0.03, { ax: 'z', seg: 12, cap: 1 }); dk.box(x, 0.84, -0.328, 0.01, 0.05, 0.006, 0); });
      for (i = 0; i < 4; i++) dk.cyl(-0.42 + i * 0.07, 0.66, -0.35, 0.018, 0.02, { ax: 'z', seg: 8, cap: 1 });
      /* chart recorder: housing, paper, two roll ends, guide bar */
      dk.slab(0, 1.0, -0.58, 0.92, 0.52, 0.3, 0.05, { bev: 0.03 });
      pa.box(0, 1.26, CZ - 0.004, 0.72, 0.38, 0.008, 0);
      for (i = 0; i < 5; i++) dk.box(0, 1.11 + i * 0.075, CZ + 0.001, 0.7, 0.003, 0.003, 0);
      [-1, 1].forEach(function (s) { st.cyl(s * 0.39, 1.46, CZ - 0.01, 0.045, 0.05, { ax: s > 0 ? 'x' : '-x', seg: 10 }); });
      st.cyl(0, 1.08, CZ + 0.02, 0.012, 0.76, { ax: 'x', seg: 6, cap: 0 });
      var tr = K.own(cached('logTrace', function (m) { trace(m, CHART, 0.014, 0); }), 'navy', [CX, CYB, CZ + 0.006], null, { cast: false, visible: false });
      var pen = K.grp([CX, CYB, CZ + 0.02]), pm = K.m('brass', pen);
      pm.box(0, -0.06, 0, 0.05, 0.07, 0.03, 0.008); pm.box(0, 0.02, 0, 0.014, 0.1, 0.012, 0); pm.cyl(0, 0.075, 0.004, 0.016, 0.014, { ax: 'z', seg: 8, cap: 1 });
      var card = K.grp([0.28, 0.78, -0.43]), cm = K.m('navy', card);
      cm.box(0, 0, 0, 0.28, 0.03, 0.2, 0.006); cm.box(0, 0, 0.105, 0.16, 0.045, 0.014, 0.004);
      K.flush();
      var pt = [0, 0], tw = 0;
      function pose(f, col, tv, out, lc, lv) {
        tr.visible = f > 0.02;
        if (tr.visible) { tr.scale[0] = f; tint(tr, col, tv); }
        alongPts(CHART, f, pt);
        pen.pos[0] = CX + pt[0] * 1; pen.pos[1] = CYB + pt[1] - 0.075 + tw;
        card.pos[2] = -0.43 + out * 0.22;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 'navy', 0, 0, OFF, 0); } },
        log: { dur: 1.8, run: function (k) { pose(ss(seg(k, 0.08, 0.9)), 'navy', 0.25, 0, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        pull: { dur: 1.6, run: function (k) { pose(k <= 0 ? 0 : 1, 'navy', 0.25, back(seg(k, 0.15, 0.6)), k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        flag: { dur: 1.4, run: function (k) { pose(ss(seg(k, 0.05, 0.5)), k <= 0 ? 'navy' : RED, k < 0.8 ? 0.4 + 0.6 * blink(k, 5) : 1, 0, RED, k <= 0 ? 0 : 1); } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.6), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) { tw = 0.008 * Math.sin(t * 3.1 + K.ph); pen.pos[1] = CYB - 0.075 + tw; } else tw = 0; } };
    }
  };

  /* --------------------------------------------------------------- fixture */
  PARTS.fixture = {
    size: [1.6, 1.62, 1.6],
    acts: ['rest', 'steep', 'fit', 'restfoot', 'screen'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var HX = -0.4, HY = 1.09, HZ = -0.55, L1 = 0.42, L2 = 0.42;
      base(K, { label: lab(opt, 'ERGO FIT') });
      /* jig plate with slots, seat on a post, backrest */
      st.slab(0, 0.5, -0.55, 1.34, 0.06, 0.42, 0.05, { bev: 0.02 });
      [-0.2, 0.1, 0.4].forEach(function (x) { dk.box(x, 0.561, -0.55, 0.2, 0.004, 0.03, 0); });
      st.box(-0.46, 0.75, HZ, 0.09, 0.38, 0.09, 0.015);
      dk.cyl(-0.46, 0.6, HZ, 0.1, 0.08, { seg: 12 });
      nv.slab(-0.42, 0.93, HZ, 0.44, 0.085, 0.36, 0.06, { bev: 0.035, bot: true });
      nv.at([-0.67, 1.0, HZ], [0, 0, 0.16], function (m) { m.slab(0, 0, 0, 0.09, 0.56, 0.36, 0.04, { bev: 0.035 }); });
      st.box(-0.64, 0.98, HZ, 0.05, 0.12, 0.2, 0.01);
      /* protractor behind the knee, pedal hinge, rest pad */
      br.tube(0.02, 1.04, HZ - 0.085, 0.25, 0.228, 0.012, { ax: 'z', seg: 22, arc: 0.36, a0: 0.2 });
      for (var q = 0; q <= 4; q++) br.at([0.02, 1.04, HZ - 0.085], [0, 0, -(0.2 + q * 0.565)], function (m) { m.box(0.2, 0, 0, 0.05, 0.01, 0.012, 0); });
      st.box(0.1, 0.59, HZ, 0.1, 0.06, 0.2, 0.012); br.cyl(0.1, 0.62, HZ, 0.02, 0.24, { ax: 'z', seg: 8 });
      st.box(0.44, 0.6, HZ, 0.05, 0.08, 0.05, 0.01);
      br.at([0.42, 0.655, HZ], [0, 0, 0.2], function (m) { m.box(0, 0, 0, 0.2, 0.03, 0.2, 0.01); m.box(-0.05, 0.02, 0, 0.02, 0.012, 0.18, 0); m.box(0.04, 0.02, 0, 0.02, 0.012, 0.18, 0); });
      /* the leg: thigh, shin, foot on its pedal plate; a lamp on the knee and on the ankle */
      var thigh = K.grp([HX, HY, HZ]), shin = K.grp([L1, 0, 0], null, thigh), foot = K.grp([L2, 0, 0], null, shin);
      var tm = K.m('steel', thigh), sm = K.m('steel', shin), fm = K.m('steel', foot);
      tm.cyl(0, 0, 0, 0.08, 0.15, { ax: 'z', seg: 12 }); tm.box(L1 / 2, 0, 0, L1, 0.105, 0.12, 0.04);
      sm.cyl(0, 0, 0, 0.072, 0.14, { ax: 'z', seg: 12 }); sm.box(L2 / 2, 0, 0, L2, 0.085, 0.1, 0.032);
      fm.cyl(0, 0, 0, 0.055, 0.12, { ax: 'z', seg: 10 }); fm.box(0.075, -0.045, 0, 0.27, 0.06, 0.11, 0.022); fm.box(0.09, -0.086, 0, 0.26, 0.018, 0.17, 0.005);
      var dome = cached('fixLamp', function (m) { m.dome(0, 0, 0, 0.042, { ax: 'z', seg: 10, rings: 3 }); });
      var kl = K.own(dome, OFF, [0, 0, 0.07], shin, { cast: false, rough: 0.2 }), al = K.own(dome, OFF, [0, 0, 0.06], foot, { cast: false, rough: 0.2 });
      K.flush();
      var A1 = -0.07, tap = 0;
      function pose(a1, kd, ad, col, v, lc, lv) {
        thigh.rot[2] = a1; shin.rot[2] = -(PI - kd * DEG); foot.rot[2] = PI - ad * DEG + tap;
        light(kl, col, v); light(al, col, v);
        K.status(lc, lv);
      }
      var TRY = [[96, 68], [120, 97], [103, 80]];
      var acts = {
        rest: { dur: 0.6, run: function () { pose(A1, 100, 75, OFF, 0, OFF, 0); } },
        steep: { dur: 1.6, run: function (k) { var w = 0.5 * bump(k, 0.1, 0.6); pose(A1 + 0.03 * w, 100 - 3 * w, 75 - 4 * w, AMBER, k <= 0 ? 0 : 1, AMBER, k <= 0 ? 0 : 1); } },
        fit: { dur: 2.0, run: function (k) { var e = ss(seg(k, 0.12, 0.7)); pose(A1 - 0.06 * e, 100 + 8 * e, 75 + 11 * e, k < 0.7 ? AMBER : GREEN, k <= 0 ? 0 : 1, k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        /* continues from fit: the foot leaves the pedal and settles on the rest pad */
        restfoot: { dur: 1.7, run: function (k) { var e = ss(seg(k, 0.1, 0.75)); pose(A1 - 0.06 + 0.05 * e + 0.05 * bump(k, 0.1, 0.75), 108 + 16 * e, 86 + 12 * e, GREEN, 1, k < 0.75 ? BLUE : GREEN, 1); } },
        screen: { dur: 2.6, run: function (k) {
          var u = seg(k, 0.04, 0.96) * 4, n = Math.min(3, Math.floor(u)), f = ss(cl((u - n) * 2.2)), a = n ? TRY[n - 1] : [100, 75], b = n < 3 ? TRY[n] : [108, 86], last = n === 3 && f > 0.9;
          pose(A1 - (n === 3 ? 0.06 * f : 0), a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, last ? GREEN : RED, k <= 0 ? 0 : last || u - n > 0.5 ? 1 : 0, last ? GREEN : BLUE, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.68), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) { tap = 0.03 * Math.max(0, Math.sin(t * 1.7 + K.ph)); foot.rot[2] = PI - 75 * DEG + tap; } else tap = 0; } };
    }
  };

  /* ================================ tokens ================================
     Origin = the middle of the underside. set(p) gets the token's own opt and,
     from the middle of a step's act on, that step's `set`. */
  function setter(opt, apply) {
    var cur;
    function go(s) { s = s == null || s === '' ? 'none' : String(s); if (s !== cur) { cur = s; apply(s); } }
    go(opt.state);
    return function (p) { if (p && p.state !== undefined) go(p.state); };
  }
  var CELL = { signal: BLUE, energy: GOLD, stored: GREEN, blocked: AMBER, error: RED };
  TOKENS.cell = {
    states: ['none', 'signal', 'energy', 'stored', 'blocked', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('cellBody', function (m) {
        m.box(0, 0.014, 0, 0.32, 0.028, 0.13, 0.008);
        [-1, 1].forEach(function (s) {
          m.cyl(s * 0.14, 0.105, 0, 0.085, 0.075, { ax: s > 0 ? 'x' : '-x', seg: 14 });
          m.cyl(s * 0.185, 0.105, 0, 0.035, 0.03, { ax: s > 0 ? 'x' : '-x', seg: 8 });
          m.box(s * 0.14, 0.04, 0, 0.06, 0.05, 0.1, 0.008);
        });
        m.box(0, 0.105, 0.072, 0.22, 0.014, 0.012, 0); m.box(0, 0.105, -0.072, 0.22, 0.014, 0.012, 0);
      }), 'steel');
      var core = K.own(cached('cellCore', function (m) { m.cyl(0, 0.105, 0, 0.066, 0.21, { ax: 'x', seg: 14, cap: 0 }); }), 'steelDark', null, null, { cast: false, rough: 0.25 });
      return { top: 0.5, set: setter(opt, function (s) { var c = CELL[s]; tint(core, c || 'steelDark', c ? (s === 'energy' ? 0.9 : 0.65) : 0); }) };
    }
  };
  var KIT = { open: AMBER, pass: GREEN, fitted: BLUE, fail: RED };
  TOKENS.kit = {
    states: ['none', 'open', 'pass', 'fitted', 'fail'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('kitTray', function (m) {
        m.box(0, 0.012, 0, 0.46, 0.024, 0.34, 0.008);
        [-1, 1].forEach(function (s) { m.box(0, 0.035, s * 0.163, 0.46, 0.03, 0.014, 0.004); m.box(s * 0.223, 0.035, 0, 0.014, 0.03, 0.32, 0.004); });
      }), 'steelDark');
      K.own(cached('kitParts', function (m) {
        m.at([-0.06, 0.045, -0.06], [0, 0.25, 0], function (q) { q.box(0, 0, 0, 0.3, 0.03, 0.035, 0.008); q.cyl(-0.15, 0, 0, 0.035, 0.036, { seg: 10 }); q.box(0.15, 0.004, 0.02, 0.07, 0.03, 0.09, 0.008); });
        m.box(0.08, 0.04, 0.08, 0.14, 0.022, 0.1, 0.006); m.box(0.08, 0.055, 0.08, 0.1, 0.01, 0.012, 0);
        m.box(-0.14, 0.045, 0.09, 0.06, 0.04, 0.05, 0.006); m.box(-0.14, 0.035, 0.09, 0.1, 0.014, 0.05, 0.004);
      }), 'brass');
      var st = K.own(cached('kitTab', function (m) { m.cyl(0.17, 0.045, -0.11, 0.04, 0.012, { seg: 12 }); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { var c = KIT[s]; st.visible = !!c; if (c) tint(st, c, 0.6); }) };
    }
  };
  TOKENS.card = {
    states: ['none', 'logged', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      K.own(cached('cardBody', function (m) { m.box(0, 0.016, 0, 0.3, 0.032, 0.4, 0.008); m.box(0, 0.036, 0.15, 0.2, 0.012, 0.05, 0.004); }), 'navy');
      K.own(cached('cardPins', function (m) { for (var i = 0; i < 6; i++) m.box(-0.1 + i * 0.04, 0.034, -0.16, 0.022, 0.006, 0.06, 0); m.box(0, 0.034, 0, 0.2, 0.006, 0.12, 0); }), 'brass', null, null, { cast: false });
      var st = K.own(cached('cardTab', function (m) { m.box(0.11, 0.038, 0.15, 0.04, 0.012, 0.04, 0); }), GREEN, null, null, { cast: false });
      return { top: 0.45, set: setter(opt, function (s) { var c = s === 'logged' ? GREEN : s === 'error' ? RED : null; st.visible = !!c; if (c) tint(st, c, 0.6); }) };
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
  /* the energy bus: a roller tray on legs with a heavy lead clipped to each side */
  TRACKS.bus = {
    lift: 0,
    build: function (ctx, pts, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), br = K.m('brass'), speed = opt.speed == null ? 0.32 : +opt.speed || 0, runs = [];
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
          for (var x = 0.12; x < h.len; x += 0.4) [-1, 1].forEach(function (s) { m.box(x, -0.1, s * 0.35, 0.03, 0.07, 0.05, 0.006); });
        });
        br.at(h.a, h.rot, function (m) { [-1, 1].forEach(function (s) { m.cyl(h.len / 2, -0.1, s * 0.355, 0.024, h.len, { ax: 'x', seg: 6, cap: 0 }); }); });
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

  /* ============================ the vehicle bay ============================
     customs.bay: an electric tuk-tuk on a roller dynamometer. Local origin =
     the floor under the dock (the scene's `vehicle.at`); the vehicle stands
     behind it, nose toward -x, its rear axle on the drums. */
  var BRAKING = { coast: 1, regen: 1, fullstop: 1, friction: 1, fault: 1 };
  CUSTOMS.bay = {
    build: function (ctx, def) {
      var V = (def && def.vehicle) || NONE, at = V.at || [0, 0], id = V.id || 'veh';
      var g0 = ctx.view.group({ pos: [+at[0], 0, +at[1]], parent: ctx.root });
      var K = kit({ view: ctx.view, root: g0 }), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var DY = 0.3, ZC = -1.28, AY = 0.236, FX = -1.85, i;
      /* ---- dynamometer: deck, tread plates, drum bearings, chocks, absorber, mast */
      dk.slab(-0.82, 0, ZC, 3.3, DY, 1.56, 0.08, { bev: 0.03 });
      st.box(-1.2, DY + 0.004, ZC, 1.7, 0.008, 0.34, 0.002);
      [-1, 1].forEach(function (s) {
        st.box(-0.82, DY + 0.004, ZC + s * 0.5, 0.7, 0.008, 0.3, 0.002);
        [-0.17, 0.17].forEach(function (x) { dk.box(x, DY + 0.035, ZC + s * 0.7, 0.16, 0.11, 0.07, 0.015); br.cyl(x, DY - 0.02 + 0.03, ZC + s * 0.74, 0.03, 0.02, { ax: s > 0 ? 'z' : '-z', seg: 8, cap: 1 }); });
        st.at([FX, DY, ZC], ZERO, function (m) { m.at([s * 0.26, 0, 0], [0, 0, 0], function (q) { q.prism([[-0.07, 0], [0.07, 0], [s > 0 ? -0.07 : 0.07, 0.13]], 0.3); }); });
        br.rod([0.42, DY + 0.34, ZC + s * 0.5], [0.7, DY + 0.01, ZC + s * 0.66], 0.022);
        dk.cyl(0.7, DY + 0.012, ZC + s * 0.66, 0.045, 0.024, { seg: 8, cap: 1 });
      });
      for (i = 0; i < 9; i++) br.box(-2.22 + i * 0.35, DY + 0.003, ZC + 0.74, 0.2, 0.006, 0.04, 0);
      st.slab(-2.12, DY, ZC - 0.5, 0.4, 0.34, 0.36, 0.05, { bev: 0.02 });
      for (i = 0; i < 4; i++) dk.box(-2.12, DY + 0.1 + i * 0.05, ZC - 0.318, 0.28, 0.02, 0.008, 0);
      st.cyl(0.7, 0.62, ZC + 0.7, 0.02, 0.64, { seg: 8, cap: 0 });
      plate(K, V.label == null ? 'DYNO 01' : V.label, -0.9, 0.15, ZC + 0.78, 0.9, 0.19);
      K.beacon = K.lamp(0.7, 0.955, ZC + 0.7, 0.055);
      K.band = K.own(cached('bayBand', function (m) {
        m.box(-0.82, 0.05, ZC + 0.783, 3.1, 0.03, 0.012, 0); m.box(-0.82, 0.05, ZC - 0.783, 3.1, 0.03, 0.012, 0);
        m.box(0.833, 0.05, ZC, 0.012, 0.03, 1.4, 0); m.box(-2.473, 0.05, ZC, 0.012, 0.03, 1.4, 0);
      }), K.bc, null, null, { cast: false, glowColor: 'signal', metal: 0, rough: 0.45 });
      /* the two drums under the rear wheels */
      var drums = [-0.17, 0.17].map(function (x) {
        var g = K.grp([x, DY - 0.03, ZC]), m = K.m('steel', g);
        m.cyl(0, 0, 0, 0.11, 1.3, { ax: 'z', seg: 16 });
        for (var j = 0; j < 4; j++) (function (a) { m.at([0, 0, 0], [0, 0, a], function (q) { q.box(0.108, 0, 0, 0.012, 0.03, 1.2, 0); }); })(j * HALF);
        return g;
      });
      /* ---- the tuk-tuk. car frame: x = 0 at the rear axle, y = 0 on the deck, z = 0 on the centre line */
      var car = K.grp([0, DY, ZC]), cdk = K.m('steelDark', car), cst = K.m('steel', car), cnv = K.m('navy', car), cbr = K.m('brass', car), cpa = K.m('paper', car);
      /* running gear: axle, differential, traction motor, springs, front wheel in its fork */
      cst.cyl(0, AY, 0, 0.034, 0.98, { ax: 'z', seg: 8 });
      cst.ball(0, AY, -0.06, 0.1, { seg: 10, rings: 3 });
      cnv.cyl(0, AY, 0.17, 0.105, 0.28, { ax: 'z', seg: 14 });
      cbr.tube(0, AY, 0.315, 0.11, 0.06, 0.02, { ax: 'z', seg: 14 });
      [-1, 1].forEach(function (s) {
        cdk.at([0, AY + 0.07, s * 0.34], ZERO, function (m) { m.box(0, 0, 0, 0.62, 0.022, 0.05, 0.006); m.box(0, -0.02, 0, 0.42, 0.018, 0.05, 0.006); });
        cst.rod([FX, 0.19, s * 0.075], [-1.63, 0.96, s * 0.055], 0.036);
        cst.box(-0.6, 0.255, s * 0.3, 2.1, 0.05, 0.05, 0.012);
      });
      cdk.tube(FX, 0.19, 0, 0.19, 0.105, 0.11, { ax: 'z', seg: 20 });
      cst.cyl(FX, 0.19, 0, 0.11, 0.085, { ax: 'z', seg: 12 });
      cbr.cyl(FX, 0.19, 0, 0.03, 0.17, { ax: 'z', seg: 8 });
      cnv.tube(FX, 0.19, 0, 0.24, 0.222, 0.15, { ax: 'z', seg: 22, arc: 0.42, a0: PI * 1.1 });
      /* steering head, handlebar with grips, headlamp shell */
      cst.cyl(-1.62, 0.99, 0, 0.035, 0.16, { seg: 8 });
      cdk.cyl(-1.6, 1.08, 0, 0.022, 0.66, { ax: 'z', seg: 8 });
      [-1, 1].forEach(function (s) { cbr.cyl(-1.6, 1.08, s * 0.3, 0.03, 0.1, { ax: 'z', seg: 8 }); });
      cnv.cyl(-1.66, 0.84, 0, 0.085, 0.09, { ax: '-x', seg: 14 });
      /* front shield, floor, side panels with a sill line, rear panel, bumper */
      cnv.at([-1.5, 0.3, 0], [0, 0, -0.16], function (m) { m.slab(0, 0, 0, 0.07, 0.66, 0.66, 0.035, { bev: 0.025, bot: true }); });
      cdk.box(-0.56, 0.3, 0, 2.02, 0.045, 0.94, 0.012);
      cst.box(-1.0, 0.326, 0, 0.9, 0.008, 0.6, 0.002);
      [-1, 1].forEach(function (s) {
        cnv.slab(-0.03, 0.32, s * 0.5, 0.98, 0.36, 0.06, 0.028, { bev: 0.02 });
        cbr.box(-0.03, 0.585, s * 0.532, 0.9, 0.022, 0.008, 0);
        cnv.at([-0.52, 0.32, s * 0.5], [0, 0, 0.5], function (m) { m.box(-0.02, 0.15, 0, 0.06, 0.34, 0.06, 0.02); });
      });
      cnv.slab(0.46, 0.32, 0, 0.07, 0.52, 1.06, 0.03, { bev: 0.02 });
      cst.box(0.53, 0.3, 0, 0.05, 0.07, 1.0, 0.02);
      /* driver seat, passenger bench */
      cst.box(-1.04, 0.41, 0, 0.26, 0.18, 0.3, 0.02);
      cdk.slab(-1.04, 0.5, 0, 0.38, 0.09, 0.42, 0.06, { bev: 0.035 });
      cdk.at([-0.86, 0.6, 0], [0, 0, -0.14], function (m) { m.slab(0, 0, 0, 0.08, 0.4, 0.42, 0.035, { bev: 0.03 }); });
      cnv.box(0.14, 0.42, 0, 0.42, 0.2, 0.86, 0.02);
      cdk.slab(0.12, 0.52, 0, 0.44, 0.1, 0.88, 0.06, { bev: 0.04 });
      cdk.at([0.37, 0.62, 0], [0, 0, -0.16], function (m) { m.slab(0, 0, 0, 0.085, 0.44, 0.88, 0.035, { bev: 0.03 }); });
      cst.rod([-0.74, 0.95, -0.5], [-0.74, 0.95, 0.5], 0.03);
      /* battery box and controller under the floor, the lead along the near sill */
      cnv.box(-0.78, 0.165, 0, 0.6, 0.17, 0.6, 0.02);
      cbr.box(-0.78, 0.165, 0.302, 0.34, 0.07, 0.008, 0);
      cst.box(-0.3, 0.18, 0.14, 0.2, 0.14, 0.3, 0.015);
      for (i = 0; i < 4; i++) cdk.box(-0.36 + i * 0.04, 0.18, 0.292, 0.014, 0.1, 0.008, 0);
      cdk.box(-0.5, 0.262, 0.565, 1.02, 0.04, 0.035, 0.008);
      /* canopy: roof, valance, six posts, a sign on the front edge */
      cpa.slab(-0.56, 1.52, 0, 2.3, 0.075, 1.14, 0.16, { seg: 4, bev: 0.035, bot: true });
      cnv.slab(-0.56, 1.482, 0, 2.34, 0.04, 1.18, 0.17, { seg: 4, bev: 0.01, bot: true });
      [-1, 1].forEach(function (s) {
        cst.rod([-1.585, 0.95, s * 0.31], [-1.5, 1.5, s * 0.47], 0.034);
        cst.rod([-0.74, 0.32, s * 0.5], [-0.74, 1.5, s * 0.5], 0.034);
        cst.rod([0.46, 0.82, s * 0.5], [0.46, 1.5, s * 0.5], 0.034);
      });
      cst.rod([-1.585, 0.95, -0.31], [-1.585, 0.95, 0.31], 0.03);
      cbr.box(-1.66, 1.63, 0, 0.07, 0.1, 0.46, 0.02);
      /* glass, lamps */
      K.own(cached('bayGlass', function (m) { m.at([-1.545, 1.22, 0], [0, 0, -0.153], function (q) { q.box(0, 0, 0, 0.012, 0.52, 0.72, 0); }); }), 'paper', null, car, { cast: false, alpha: 0.26, rough: 0.1 });
      var head = K.own(cached('bayHead', function (m) { m.dome(0, 0, 0, 0.07, { ax: '-x', seg: 12, rings: 3 }); }), OFF, [-1.705, 0.84, 0], car, { cast: false, rough: 0.2 });
      var tail = K.own(cached('bayTail', function (m) {
        [-1, 1].forEach(function (s) { m.box(0.5, 0.66, s * 0.4, 0.016, 0.08, 0.16, 0.004); m.box(0.4, 0.66, s * 0.535, 0.1, 0.08, 0.012, 0.004); });
        m.box(0.595, 1.5, 0, 0.014, 0.035, 0.6, 0.004);
      }), OFF, null, car, { cast: false, rough: 0.25 });
      /* energy along the sill lead: four beads, one node */
      var beads = K.own(cached('bayBeads', function (m) { for (var j = 0; j < 4; j++) m.box(-0.92 + j * 0.22, 0, 0, 0.09, 0.03, 0.02, 0.006); }), GOLD, [0, 0.262, 0.588], car, { cast: false, visible: false });
      /* rear wheels: tyres and rims with a cross so the turn reads */
      var rw = K.grp([0, AY, 0], null, car), wt = K.m('steelDark', rw), wr = K.m('steel', rw);
      [-1, 1].forEach(function (s) {
        wt.tube(0, 0, s * 0.5, 0.2, 0.115, 0.13, { ax: 'z', seg: 20 });
        wr.cyl(0, 0, s * 0.5, 0.12, 0.1, { ax: 'z', seg: 12 });
        wr.box(0, 0, s * 0.553, 0.21, 0.04, 0.012, 0); wr.box(0, 0, s * 0.553, 0.04, 0.21, 0.012, 0);
      });
      K.flush();
      var A = { s: 0, f: 0, b: 0, h: 0, d: 0 }, ang = 0, ph = 0, lt = null, cruise = {};
      ((def && def.scenarios) || []).forEach(function (s) { var f = null; (s.steps || []).forEach(function (x) { if (!f && x.at === id) f = x.act; }); cruise[s.id] = !!BRAKING[f]; });
      function pose(s, f, b, h, d, lc, lv) { A.s = s; A.f = f; A.b = b; A.h = h; A.d = d; K.status(lc, lv); }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, 0, OFF, 0); } },
        drive: { dur: 2.4, run: function (k) { var s = ss(seg(k, 0.05, 0.7)); pose(s, k <= 0 ? 0 : 0.6 + 0.4 * (1 - seg(k, 0.7, 1)), 0, k <= 0 ? 0 : 1, -0.012 * bump(k, 0.05, 0.6), k < 0.7 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        coast: { dur: 2.2, run: function (k) { pose(1 - 0.5 * ss(k), -0.55 * ss(seg(k, 0.08, 0.35)), 0, 1, 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        regen: { dur: 2.6, run: function (k) { pose(1 - ss(seg(k, 0.1, 0.92)), -ss(seg(k, 0.06, 0.22)) * (1 - ss(seg(k, 0.82, 0.96))), k <= 0 ? 0 : 1, 1, 0.014 * bump(k, 0.08, 0.92), k < 0.92 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        fullstop: { dur: 1.8, run: function (k) { pose(1 - eo(seg(k, 0.05, 0.55)), -ss(seg(k, 0.04, 0.14)) * (1 - ss(seg(k, 0.42, 0.58))), k <= 0 ? 0 : 1, 1, 0.04 * bump(k, 0.04, 0.75), k < 0.58 ? AMBER : GREEN, k <= 0 ? 0 : 1); } },
        friction: { dur: 2.2, run: function (k) { pose(1 - ss(seg(k, 0.1, 0.8)), 0, k <= 0 ? 0 : 1, 1, 0.02 * bump(k, 0.08, 0.8), AMBER, k <= 0 ? 0 : 1); } },
        fault: { dur: 1.8, run: function (k) { pose(1 - 0.65 * ss(k), 0, k <= 0 ? 0 : blink(k, 5), 1, 0, RED, k <= 0 ? 0 : k < 0.7 ? blink(k, 5) : 1); } }
      };
      K.wrap(acts);
      acts.rest.run(0);
      var out = { size: [3.3, 1.95, 1.56], anchors: {}, acts: {},
        update: function (cs) {
          var t = (cs && cs.clock) || 0, dt = lt == null ? 0 : t - lt, wait = K.live, on = wait && cs && cruise[cs.scenario];
          lt = t; if (dt < 0 || dt > 0.5) dt = 0;
          var S = wait ? (on ? 1 : 0) : A.s, F = wait ? (on ? 0.5 : 0) : A.f, m = Math.abs(F);
          ang += S * 8.5 * dt; ph += m * 4.2 * dt;
          rw.rot[2] = ang; drums[0].rot[2] = drums[1].rot[2] = -ang * 1.82;
          car.rot[2] = wait ? 0 : A.d;
          beads.visible = m > 0.03;
          if (beads.visible) { var o = (ph - Math.floor(ph)) * 0.22; beads.pos[0] = F > 0 ? o : 0.22 - o; tint(beads, GOLD, 0.35 + 0.65 * m); }
          light(tail, RED, wait ? 0 : A.b); light(head, [1.2, 1.1, 0.8], wait ? (on ? 1 : 0) : A.h);
          K.glow((cs && cs.glow && cs.glow[id]) || 0); K.idle(t);
        } };
      out.anchors[id] = [+at[0], DECK, +at[1]];
      out.acts[id] = acts;
      return out;
    }
  };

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
  function bed(ctx, def) {
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), V = def && def.vehicle, va = V && V.at, x, z;
    var x0 = b.cx - b.w / 2, x1 = b.cx + b.w / 2, z0 = b.cz - b.d / 2, z1 = b.cz + b.d / 2;
    if (va) { x0 = Math.min(x0, +va[0] - 3.1); x1 = Math.max(x1, +va[0] + 1.75); z0 = Math.min(z0, +va[1] - 2.4); z1 = Math.max(z1, +va[1] + 1.0); }
    var w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    [-1, 1].forEach(function (s) {
      st.box(cx, 0.002, cz + s * (d / 2 - 0.17), w - 0.6, 0.006, 0.022, 0);
      st.box(cx + s * (w / 2 - 0.17), 0.002, cz, 0.022, 0.006, d - 0.6, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.17), 0.004, cz + q * (d / 2 - 0.17), 'y', 0.03); });
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at || !s.part) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
    });
    /* tie-down pots in the floor */
    for (x = x0 + 1.1; x < x1 - 0.8; x += 2.2) for (z = z0 + 0.75; z < z1 - 0.6; z += 2.05) st.cyl(x, 0.003, z, 0.055, 0.006, { seg: 8, cap: 1 });
    /* the vehicle bay: a dashed line painted round the dynamometer */
    if (va) {
      var bx0 = +va[0] - 2.72, bx1 = +va[0] + 1.08, bz0 = +va[1] - 2.26, bz1 = +va[1] - 0.36;
      for (x = bx0 + 0.15; x < bx1; x += 0.42) { br.box(x, 0.003, bz0, 0.24, 0.006, 0.05, 0); br.box(x, 0.003, bz1, 0.24, 0.006, 0.05, 0); }
      for (z = bz0 + 0.2; z < bz1 - 0.1; z += 0.42) { br.box(bx0, 0.003, z, 0.05, 0.006, 0.24, 0); br.box(bx1, 0.003, z, 0.05, 0.006, 0.24, 0); }
    }
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('evlab', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: CUSTOMS });
})();
