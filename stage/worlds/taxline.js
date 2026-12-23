/* stage/worlds/taxline.js : world "taxline", the tax machine.
   CATALOGUE. Scene authors: everything you may rely on is in this comment.

   FRAME AND DECK
   Station-local frame: x = flow (left to right), y = up, z = toward the camera. Footprint of every part 1.6 x 1.6.
   DECK HEIGHT 0.6 for the whole world (world "ledger" uses 0.6 too, so belts and rails may join the two).
   Every part is a machine on a bed with its own belt stub along x at z = 0. Anchors of every part unless stated:
     in [-0.8, 0.6, 0]   work [0, 0.6, 0]   out [0.8, 0.6, 0]   top [0, T, 0]  (T is given per part)
   in and out are the outer ends of the stub, offsets -0.8 and +0.8 from the station centre. They are open from
   above, from the front and from the ends: for |x| >= 0.54 and |z| <= 0.3 nothing of the part is higher than 0.7
   (deck + 0.1) at rest, in idle and during every act. The mechanism stands behind the stub (z < -0.3).
   Token origin = middle of its underside, so a token placed on an anchor lies on the deck.
   `flip: true` on a station works with every part (printer and splitter stay directional, see there).
   A hub from the movers kit (`controller`) needs `opt: { deck: 0.6 }` beside these parts.

   COMMON TO EVERY PART
   opt.label : word engraved on the name plate at the front of the bed, max 10 characters of
               A-Z 0-9 - _ / . % + : = < > * # and space. Default per part below. `label: ''` = no plate.
   rest      : every part has it. run(0) of every act is exactly the rest pose.
   status lamp: off at rest, blue while an act runs, green when it ends well, red or amber in an exception act.
   idle(t)   : a light pulse travels along the base band and the lamp blips; plus the small motion named per part.
   glow(v)   : lights the edge band of the bed and the accent parts (page signal colour). 0 = off, 1 = full.
   Acts return nothing (no ride): the token stays on the deck at `work`.
   Numbers per part: triangles, then draw calls at rest / at its busiest (defaults; larger opts noted).

   PARTS
   drum     procedure drum (calculation procedure, configuration). Height 1.8, top 1.85. 3,632 tri, 8 / 9.
            spin   1.9s  the drum turns and indexes to the next step.
            select 1.3s  one ring lights (opt.ring). select1 .. select7 light ring N.
            opt: label 'PROCEDURE', steps 3..7 (5 rings; 7 = 3,778 tri), ring 1..steps (middle). idle: drum creeps.
   press    posting press. Height 2.1, top 2.17. 2,474 tri, 7 / 8.
            stamp  1.5s  the ram comes down on the document at work, a flash, lamp green.
            reject 1.5s  the ram stops short of the document, red lamp.
            opt: label 'POST', head 'POST' (word on the head plate, max 5). idle: ram breathes.
   gears    tax-code gear train, base amount in, tax amount out. Height 1.85, top 1.92. 3,522 tri, 8 / 8.
            run    2.0s  the train turns two turns, input gear drives output gear.
            ratio  2.6s  the other gear pair engages (a different rate), then the train turns.
            zero   2.2s  the train turns but the output gear stays idle (a 0% code).
            opt: label 'TAX CODE', pair 'a' | 'b' (pair engaged at rest, 'a'). idle: train creeps.
   splitter splitter gate (document splitting, segment or profit-centre derivation). Height 1.25, top 1.3.
            2,096 tri, 7 / 10 (2 lanes: 1,900 tri, 7 / 9).
            ANCHORS DIFFER: in [-0.8, 0.6, 0], work [-0.46, 0.6, 0], out [0.8, 0.6, z of opt.lane],
            plus lane1 .. laneN [0.8, 0.6, z]. Lane z: 3 lanes -0.5, 0, 0.5; 2 lanes -0.34, 0.34.
            Lane 1 is the far lane (z minus), lane N the near one.
            split  1.9s  the flap swings and the one lane fans into all lanes, the lane lights come on.
            route  1.2s  the flap sends the token down lane opt.lane. route1 .. route3 = lane N.
            opt: label 'SPLIT', lanes 2 | 3 (3), lane 1..lanes (2). idle: flap sways.
            With flip it becomes a merger. The runtime starts the outgoing track at `out`, the end of lane
            opt.lane; the lane anchors are extra points for customs.
   gearbox  report gearbox, one program, several outputs. Height 2.05, top 2.1. 3,358 tri, 9 / 10
            (2 outputs 3,006 tri; 4 outputs 3,712 tri, 10 / 11).
            select 2.2s  output shaft opt.pick lifts into mesh, then turns. select1 .. select4 = output N.
            run    2.0s  continues from select: the engaged output keeps turning. run1 .. run4 = output N.
                         Use it right after the matching select.
            opt: label 'REPORT', outputs 2..4 (3), pick 1..outputs (1). idle: program shaft creeps.
   printer  print rollers (forms, certificates, attachments). Height 1.45, top 1.48. 2,934 tri, 7 / 9.
            print  1.9s  the rollers turn and a sheet feeds out toward local +x.
            jam    1.7s  the rollers stop with the sheet half out, amber lamp.
            opt: label 'PRINT'. idle: rollers creep. With flip the sheet still feeds toward local +x.
   dial     filing dial, period calendar. Height 2.0, top 2.05. 3,090 tri, 10 / 10 (16 periods 3,262 tri).
            advance 1.4s the hand steps one period on.
            close   1.6s the lock bar comes down, the period light turns red: period closed.
            blocked 1.5s continues from close: the hand tries, falls back, red lamp blinks. A posting into a
                         closed period. Use it right after close.
            opt: label 'PERIOD', periods 4..16 (12), period 1..periods (1, where the hand rests). idle: bead pulses.
   slot     e-filing slot, authority gateway. Height 2.15, top 2.2. 2,856 tri, 9 / 10.
            accept 1.9s  the shutter opens, the token goes in, green.
            bounce 1.7s  the shutter stays shut, red.
            opt: label 'GATEWAY', sign 'E-FILE' (word above the slot, max 8). idle: mast light pulses.
   balance  reconciliation balance with two pans. Height 1.85, top 1.9. 3,168 tri, 8 / 8.
            weigh  2.2s  the beam swings and settles level, green.
            tilt   2.0s  one side goes down and stays, amber (opt.side). tiltL / tiltR = left / right.
            opt: label 'RECON', side 'left' | 'right' ('right'). idle: beam sways.
   clamp    clearing clamp, a payment clears an open item. Height 1.1, top 1.18. 2,080 tri, 7 / 8.
            clear  1.6s  the two jaws close over work, a green seam lights: the two items are one.
            reset  1.5s  continues from clear: amber blink, the jaws let go (a reversal). Use right after clear.
            opt: label 'CLEAR'. idle: jaws breathe.
   rollers  three-currency rollers (document, local, group currency). Height 1.65, top 1.72. 3,640 tri, 8 / 10.
            convert 2.4s three rollers turn at three speeds, three read-outs light in turn.
            adjust  1.6s continues from convert: roller opt.roller nudges (an FX adjustment).
                         adjust1 .. adjust3 = roller N.
            opt: label 'FX', names ['DOC','LC','GRP'] (three tags, max 4 characters each), roller 1..3 (3).
            idle: the three rollers turn slowly.
   desk     reviewer desk with a lamp and a magnifier arm (validation, review). Height 1.6, top 1.66.
            1,954 tri, 10 / 10.
            inspect 2.4s the lamp comes up and the magnifier arm sweeps over the document.
            flag    1.4s a red tab rises.
            opt: label 'REVIEW'. idle: lamp breathes.

   TOKENS (origin = middle of the underside; size is w x h x d, for a mover's grip)
   State: `opt.state` at build, later a step's `set: { state: '...' }`, which reaches the token from the middle
   of that step's act. Unknown or missing state = 'none'. The def lists its states in `states`.
   doc      FI document sheet with printed line rules and a state tab. 0.52 x 0.04 x 0.39, tag height 0.45.
            832 tri, up to 3 draw calls. states: none, open (amber tab), parked (steel), posted (green),
            cleared (blue), error (red). opt: lines 1..6 (3), state, color (ink, 'navy').
            set({ lines, state }) : lines changes the number of printed lines.
   taxline  gold strip. 0.50 x 0.065 x 0.14, tag 0.45. 106 tri, 1 draw.
            states: none, posted (glows), zero (steel), error (red). opt: state.
   form     printed form with a header band. 0.40 x 0.034 x 0.48 (0.05 with seal), tag 0.45. 420 tri, up to 2 draws.
            states: none, signed (brass seal), error (red seal). opt: state, color (ink, 'navy').
   coin     stack of coins. 0.32 x 0.125 x 0.32, tag 0.5. 800 tri, 1 draw.
            states: none, cleared (glows), zero (steel). opt: state.
   file     text-file card with a folded corner. 0.40 x 0.042 x 0.48, tag 0.45. 171 tri, up to 3 draws.
            states: none, open, parked, posted, cleared, error (corner tab, colours as doc).
            opt: ext (word on the card, max 4, 'TXT'), state, color (ink, 'navy').

   TRACKS (built by the runtime between out of one station and in of the next; `via` waypoints supported)
   belt     conveyor with moving slats on legs, tick(t) moves the slats. lift 0 (the token rides the belt).
            A waypoint gets a turn unit (0.68 square) and the runs stop 0.34 short of it. opt: speed (0.32).
            Run of 1.4: 764 tri, 2 draws. One waypoint: 2,136 tri, 4 draws. Two waypoints: 3,908 tri, 5 draws.
   chute    steel slide tray with side walls, tick(t) does nothing. lift 0. Level between two stations of this
            world; it slopes only when its two ends differ in height. Run of 1.4: 376 tri, 2 draws.
   air      no geometry, the runtime hops the token in an arc. lift 0.9.

   BED
   Dark machine floor plate with a steel rim, sized to the scene: 1.3 beyond the outermost station centres in x,
   1.7 in z, 0.8 beyond every track waypoint. Returns { size: [w, d], center: [x, z] }. About 1,600 tri, 3 draws.

   BUDGET CHECK (measured): 10 of the heaviest parts + 9 belt runs + bed + 3 doc tokens =
   41,718 triangles, 111 draw calls at rest, 122 if every station were at its busiest. */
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
  /* the engraved plate: opt.label, the part's own word when none is given, '' for no plate */
  function lab(opt, word) { return opt.label == null ? word : opt.label; }
  function anchors(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: [0, top, 0] }; }

  /* ------------------------------------------------------------------ drum */
  PARTS.drum = {
    size: [1.6, 1.8, 1.6],
    acts: ['rest', 'spin', 'select'].concat(names('select', 7)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), br = K.m('brass');
      var steps = int(opt.steps, 3, 7, 5), pick = int(opt.ring, 1, steps, Math.ceil(steps / 2)) - 1;
      var CY = 1.3, CZ = -0.38, R = 0.375, L = 0.9, AX = 0.505, TILT = [-0.7, 0, 0], xs = [], rnd = rng(11 + steps), i;
      base(K, { label: lab(opt, 'PROCEDURE') });
      for (i = 0; i < steps; i++) xs.push(-L / 2 + 0.1 + i * (L - 0.2) / (steps - 1));
      /* cheeks stand behind the channel and rise to the bearings; the comb arms hang off the shaft inside them */
      var cheek = [[-0.02, 0], [0.34, 0], [0.075, 0.7]].concat(arc(0, CY - 0.5, 0.075, -0.3, PI + 0.3, 7), [[-0.075, 0.7]]);
      [-1, 1].forEach(function (s) {
        st.at([s * 0.66, 0.5, CZ], [0, HALF, 0], function (m) { m.prism(cheek, 0.08); });
        br.tube(s * 0.715, CY, CZ, 0.072, 0.05, 0.04, { ax: 'x', seg: 12 });
        [0.28, 0.1].forEach(function (p) { br.bolt(s * 0.66 + s * 0.041, 0.58, CZ - p, s > 0 ? 'x' : '-x', 0.016); });
        st.at([0, CY, CZ], TILT, function (m) { m.box(s * AX, 0, 0.33, 0.05, 0.04, 0.6, 0.008); });
        st.tube(s * AX, CY, CZ, 0.075, 0.05, 0.06, { ax: 'x', seg: 12 });
      });
      st.cyl(0, CY, CZ, 0.05, 1.5, { ax: 'x', seg: 10 });
      st.cyl(0, 0.64, CZ - 0.24, 0.028, 1.3, { ax: 'x', seg: 8, cap: 0 });
      /* the reading comb: a bar across the drum, one finger per step ring */
      br.at([0, CY, CZ], TILT, function (m) {
        m.box(0, 0, R + 0.2, AX * 2 + 0.05, 0.05, 0.06, 0.012);
        for (var j = 0; j < steps; j++) m.box(xs[j], 0, R + 0.105, 0.028, 0.02, 0.15, 0);
      });
      /* the drum: step rings and program pegs turn with it */
      var g = K.grp([0, CY, CZ]), dn = K.m('navy', g), db = K.m('brass', g);
      dn.cyl(0, 0, 0, R, L, { ax: 'x', seg: 24, bev: 0.03 });
      db.cyl(L / 2 + 0.012, 0, 0, 0.15, 0.03, { ax: 'x', seg: 14, cap: 1 });
      db.cyl(-L / 2 - 0.012, 0, 0, 0.15, 0.03, { ax: '-x', seg: 14, cap: 1 });
      for (i = 0; i < steps; i++) db.tube(xs[i], 0, 0, R + 0.03, R - 0.02, 0.05, { ax: 'x', seg: 16, inner: false, bev: 0 });
      for (i = 0; i < steps - 1; i++) for (var a = 0; a < 12; a++) {
        if (rnd() > 0.36) continue;
        (function (xg, ang) { db.at([xg, 0, 0], [ang, 0, 0], function (m) { m.box(0, R + 0.02, 0, 0.05, 0.05, 0.05, 0); }); })((xs[i] + xs[i + 1]) / 2, a / 12 * TAU);
      }
      /* selector on the comb bar, and the ring of light it calls up */
      var gs = K.grp([0, CY, CZ], TILT), car = K.grp([0, 0, 0], null, gs), sm = K.m('steelDark', car);
      sm.box(xs[pick], 0, R + 0.2, 0.11, 0.1, 0.11, 0.014);
      sm.box(xs[pick], 0, R + 0.1, 0.04, 0.04, 0.12, 0);
      var ring = K.own(cached('drumRing', function (m) { m.tube(0, 0, 0, R + 0.05, R, 0.075, { ax: 'x', seg: 20, inner: false, bev: 0 }); }), BLUE, [xs[pick], CY, CZ], null, { cast: false });
      K.flush();
      function pose(ang, dip, sel, hl, lc, lv) {
        g.rot[0] = ang + K.cr;
        car.pos[0] = xs[sel] - xs[pick]; car.pos[2] = -dip * 0.055;
        ring.visible = hl > 0.01; ring.pos[0] = xs[sel]; shine(ring, hl);
        K.status(lc, lv);
      }
      function select(n) {
        return { dur: 1.3, run: function (k) {
          pose(0, k <= 0 ? 0 : back(seg(k, 0.05, 0.3)), k <= 0 ? pick : n, k <= 0 ? 0 : eo(seg(k, 0.22, 0.5)) * (0.75 + 0.25 * Math.cos(seg(k, 0.5, 1) * TAU * 2)), GREEN, k >= 0.3 ? 1 : 0);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, pick, 0, OFF, 0); } },
        /* one full turn in twelve ratchet clicks, so it stops where it started */
        spin: { dur: 1.9, run: function (k) {
          var u = seg(k, 0.06, 0.84) * 12, n = Math.floor(u), f = u - n;
          pose(k <= 0 ? 0 : (n + back(cl(f * 1.5))) * TAU / 12, k <= 0 ? 0 : k < 0.84 ? -0.6 * ss(seg(k, 0, 0.06)) : -0.6 + 1.6 * back(seg(k, 0.84, 0.96)), pick, bump(k, 0.86, 1) * 0.9, k < 0.86 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        select: select(pick)
      };
      for (i = 0; i < 7; i++) acts['select' + (i + 1)] = select(Math.min(i, steps - 1));
      acts.rest.run(0);
      return { anchors: anchors(1.85), acts: K.wrap(acts), glow: K.glow,
        /* while it waits the drum turns slowly under the comb */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.16); if (K.live) g.rot[0] = c; } };
    }
  };

  /* ----------------------------------------------------------------- press */
  PARTS.press = {
    size: [1.6, 2.1, 1.6],
    acts: ['rest', 'stamp', 'reject'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var TRAVEL = 0.5;
      base(K, { label: lab(opt, 'POST') });
      /* C-frame: column at the back, head over the channel, cylinder on top */
      st.slab(0, 0.5, -0.56, 0.66, 0.92, 0.32, 0.07, { bev: 0.03 });
      dk.box(0, 0.9, -0.395, 0.4, 0.5, 0.012, 0.004);
      for (var i = 0; i < 4; i++) st.box(0, 0.74 + i * 0.1, -0.388, 0.3, 0.03, 0.01, 0);
      nv.slab(0, 1.38, -0.2, 0.78, 0.42, 1.0, 0.09, { bev: 0.04, bot: true });
      st.cyl(0, 1.92, 0, 0.15, 0.24, { seg: 18 });
      dk.cyl(0, 2.06, 0, 0.17, 0.05, { seg: 18 });
      br.cyl(0.15, 1.92, 0, 0.03, 0.08, { ax: 'x', seg: 8 });
      st.cyl(0.2, 1.87, -0.24, 0.02, 0.5, { ax: 'z', seg: 6, cap: 0 });
      [[-0.3, 0.2], [0.3, 0.2], [-0.3, -0.6], [0.3, -0.6]].forEach(function (p) { br.bolt(p[0], 1.81, p[1], 'y', 0.02); });
      /* gauge on the head */
      dk.cyl(-0.2, 1.6, 0.302, 0.085, 0.02, { ax: 'z', seg: 16, cap: 1 });
      st.cyl(-0.2, 1.6, 0.31, 0.066, 0.012, { ax: 'z', seg: 16, cap: 1 });
      dk.at([-0.2, 1.6, 0.318], [0, 0, 0.7], function (m) { m.box(0, 0.025, 0, 0.012, 0.06, 0.004, 0); });
      plate(K, opt.head == null ? 'POST' : opt.head, 0.13, 1.6, 0.298, 0.36, 0.13, 5);
      /* the ram: rod and die in one piece */
      var ram = K.grp(), rm = K.m('brass', ram);
      rm.cyl(0, 1.66, 0, 0.07, 0.82, { seg: 12, cap: 0 });
      rm.box(0, 1.2, 0, 0.58, 0.1, 0.42, 0.02);
      rm.box(0, 1.27, 0, 0.3, 0.05, 0.24, 0.012);
      var flash = K.own(cached('pressFlash', function (m) { m.box(0, 0, 0, 0.74, 0.014, 0.52, 0.004); }), BLUE, [0, DECK + 0.004, 0], null, { cast: false });
      K.flush();
      function pose(d, fl, lc, lv, hot) {
        ram.pos[1] = -d * TRAVEL;
        flash.visible = fl > 0.01; shine(flash, fl);
        shine(rm.node, hot);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, OFF, 0, 0); } },
        stamp: { dur: 1.5, run: function (k) {
          var d = k < 0.4 ? ei(seg(k, 0.08, 0.4)) : 1 - ss(seg(k, 0.56, 0.9));
          pose(d, bump(k, 0.38, 0.72), k < 0.4 ? BLUE : GREEN, k <= 0 ? 0 : 1, bump(k, 0.38, 0.8) * 0.8);
        } },
        reject: { dur: 1.5, run: function (k) {
          var d = k < 0.32 ? 0.62 * ei(seg(k, 0.08, 0.32)) : 0.62 * (1 - ss(seg(k, 0.62, 0.95))) + 0.03 * swing(seg(k, 0.32, 0.62), 4, 3);
          pose(d, 0, k < 0.32 ? BLUE : RED, k <= 0 ? 0 : k < 0.32 ? 1 : k < 0.8 ? blink(k, 9) : 1, 0);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.17), acts: K.wrap(acts), glow: K.glow,
        /* the ram breathes on its cylinder while the press waits */
        idle: function (t) { K.idle(t); if (K.live) ram.pos[1] = 0.012 * Math.sin(t * 1.1 + K.ph); } };
    }
  };

  /* a bar from (x0, z0) to (x1, z1) at height y, in plan */
  function bar(m, x0, z0, x1, z1, y, h, t, r) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    m.at([(x0 + x1) / 2, y, (z0 + z1) / 2], [0, Math.atan2(-dz, dx), 0], function (q) { q.box(0, 0, 0, len, h, t, r == null ? 0.008 : r); });
  }

  /* ----------------------------------------------------------------- gears */
  PARTS.gears = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'run', 'ratio', 'zero'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      base(K, { label: lab(opt, 'TAX CODE') });
      var X1 = -0.3, X2 = 0.36, CY = 1.2, ZB = -0.67, SL = 0.15, GW = 0.07, P0 = opt.pair === 'b' ? 1 : 0, P1 = 1 - P0;
      var NA = [20, 15], NB = [10, 15], MOD = 0.044;
      /* back plate with round shoulders, gussets, shaft bearings: the whole train stays behind the channel */
      st.at([0, 0.5, -0.74], ZERO, function (m) { m.prism([[-0.72, 0], [0.72, 0]].concat(arc(0.5, 1.1, 0.22, 0, HALF, 4), arc(-0.5, 1.1, 0.22, HALF, PI, 4)), 0.04); });
      [-1, 1].forEach(function (s) {
        st.at([s * 0.66, 0.5, -0.72], [0, HALF, 0], function (m) { m.prism([[0, 0], [-0.16, 0], [0, 0.3]], 0.04); });
        br.bolt(s * 0.62, 1.5, -0.719, 'z', 0.02); br.bolt(s * 0.3, 0.6, -0.719, 'z', 0.02);
      });
      [X1, X2].forEach(function (x) {
        st.cyl(x, CY, -0.51, 0.032, 0.42, { ax: 'z', seg: 10 });
        br.tube(x, CY, -0.71, 0.08, 0.032, 0.03, { ax: 'z', seg: 12 });
      });
      st.cyl(X1, CY + 0.6, -0.53, 0.02, 0.4, { ax: 'z', seg: 8 });
      dk.box(X1, CY + 0.6, -0.715, 0.09, 0.07, 0.04, 0.01);
      /* sliding cluster on the left shaft: A1 (20 teeth) and A2 (15), with its shift fork */
      var sl = K.grp([X1, CY, 0]), cg = K.grp(null, null, sl), nv = K.m('navy', cg), fk = K.m('steelDark', sl);
      nv.gear(0, 0, ZB, { teeth: NA[0], r: MOD * NA[0] / 2, w: GW, bore: 0, back: false, hub: false });
      nv.gear(0, 0, ZB + SL, { teeth: NA[1], r: MOD * NA[1] / 2, w: GW, bore: 0.032, back: false });
      nv.cyl(0, 0, ZB + SL / 2, 0.075, SL, { ax: 'z', seg: 12, cap: 0 });
      fk.box(0, 0.33, ZB + SL / 2, 0.045, 0.54, 0.04, 0.008);
      fk.box(0, 0.6, ZB + SL / 2, 0.1, 0.09, 0.11, 0.014);
      fk.tube(0, 0, ZB + SL / 2, 0.1, 0.075, 0.04, { ax: 'z', seg: 12 });
      /* fixed pair on the right shaft: B1 (10 teeth) behind, B2 (15) in front */
      function phi(p, th) { return meshAngle(th, NA[p], NB[p], 0); }
      var PH0 = phi(P0, 0), og = K.grp([X2, CY, 0]), ob = K.m('brass', og);
      ob.at(ZERO, [0, 0, PH0], function (m) {   // modelled in mesh with the cluster, so the node stands unturned at rest
        m.gear(0, 0, ZB, { teeth: NB[0], r: MOD * NB[0] / 2, w: GW, bore: 0.032, back: false });
        m.gear(0, 0, ZB + SL * 2, { teeth: NB[1], r: MOD * NB[1] / 2, w: GW, bore: 0.032, back: false });
        m.cyl(0, 0, ZB + SL, 0.06, SL * 2, { ax: 'z', seg: 10, cap: 0 });
      });
      K.flush();
      var pitch = TAU / NB[P1];
      function pose(th, s, ph, lc, lv) {
        cg.rot[2] = th; sl.pos[2] = s * SL; og.rot[2] = ph - PH0;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(K.cr, P0, phi(P0, K.cr), OFF, 0); } },
        run: { dur: 2.0, run: function (k) { var th = K.cr + TAU * 2 * ss(k); pose(th, P0, phi(P0, th), k < 1 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        ratio: { dur: 2.6, run: function (k) {
          /* the cluster shifts half a turn in; off keeps the new pair in mesh where the old one let go */
          var TM = K.cr + PI, off = Math.round((phi(P0, TM) - phi(P1, TM)) / pitch) * pitch;
          var th = K.cr + TAU * (0.5 * ss(seg(k, 0, 0.26)) + 1.5 * ss(seg(k, 0.52, 1))), u = ss(seg(k, 0.28, 0.5)), a = phi(P0, th), b = phi(P1, th) + off;
          pose(th, P0 + (P1 - P0) * u, k < 0.28 ? a : k > 0.5 ? b : a + (b - a) * u, k < 0.28 ? BLUE : k < 0.52 ? AMBER : k < 1 ? BLUE : GREEN, k <= 0 ? 0 : k > 0.28 && k < 0.52 ? blink(k, 14) : 1);
        } },
        zero: { dur: 2.2, run: function (k) {
          pose(K.cr + TAU * 2 * ss(seg(k, 0.3, 0.96)), P0 + (0.5 - P0) * ss(seg(k, 0.06, 0.28)), phi(P0, K.cr), AMBER, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.92), acts: K.wrap(acts), glow: K.glow,
        /* while it waits the train turns over slowly, in mesh */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.22); if (K.live) { cg.rot[2] = c; og.rot[2] = phi(P0, c) - PH0; } } };
    }
  };

  /* -------------------------------------------------------------- splitter */
  PARTS.splitter = {
    size: [1.6, 1.25, 1.6],
    acts: ['rest', 'split', 'route', 'route1', 'route2', 'route3'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var N = int(opt.lanes, 2, 3, 3), ZS = N === 3 ? [-0.5, 0, 0.5] : [-0.34, 0.34], pick = int(opt.lane, 1, N, 2) - 1;
      var GX = -0.14, EX = 0.8, PX = GX + 0.02, half = N === 3 ? 0.78 : 0.62, ang = [], i;
      base(K, { label: lab(opt, 'SPLIT'), chan: [-0.8, GX], pod: -1 });
      for (i = 0; i < N; i++) ang.push(Math.atan2(-ZS[i], EX - PX));
      /* the fan deck: one lane in, N out, numbered at the far end */
      dk.at([0, 0.56, 0], [-HALF, 0, 0], function (m) { m.prism([[GX, -0.4], [EX, -half], [EX, half], [GX, 0.4]], 0.08); });
      [-1, 1].forEach(function (s) { bar(st, GX, s * 0.36, EX, s * (half - 0.02), 0.645, 0.09, 0.035, 0.01); });
      /* short fins part the lanes where they leave; two brackets carry the deck where it overhangs the front */
      if (N === 3) [-1, 1].forEach(function (s) { bar(st, 0.68, s * 0.228, EX, s * 0.25, 0.63, 0.06, 0.018, 0.006); });
      else st.at([0, 0.63, 0], [-HALF, 0, 0], function (m) { m.prism([[0.3, 0], [EX, -0.05], [EX, 0.05]], 0.06); });
      [0.42, 0.72].forEach(function (x) {
        var reach = 0.4 + (half - 0.4) * (x - GX) / (EX - GX) - 0.03;
        st.at([x, 0, 0], [0, -HALF, 0], function (m) { m.prism([[0.5, 0.52], [reach, 0.52], [0.5, 0.52 - (reach - 0.5) * 1.1]], 0.04); });
      });
      for (i = 0; i < N; i++) st.text(String(i + 1), 0.5, 0.6035, ZS[i] * (0.5 - PX) / (EX - PX), 0.11, { rot: [-HALF, 0, 0] });
      /* the gate: two posts, a housing, the pivot */
      [-1, 1].forEach(function (s) { st.box(GX - 0.06, 0.76, s * 0.44, 0.07, 0.52, 0.07, 0.012); });
      nv.slab(GX - 0.06, 1.0, 0, 0.26, 0.2, 0.98, 0.06, { bev: 0.03, bot: true });
      st.cyl(PX, 0.93, 0, 0.03, 0.16, { seg: 8, cap: 0 });
      [-0.36, 0.36].forEach(function (z) { br.bolt(GX - 0.06, 1.2, z, 'y', 0.02); });
      dk.box(GX + 0.072, 1.1, 0, 0.01, 0.1, 0.5, 0.003);
      for (i = 0; i < N; i++) st.text(String(i + 1), GX + 0.079, 1.1, (N === 3 ? [-0.17, 0, 0.17] : [-0.1, 0.1])[i], 0.06, { rot: [0, HALF, 0] });
      /* selector arm with a hanging vane: it points down the chosen lane, tokens pass under it */
      var g = K.grp([PX, 0, 0]), am = K.m('brass', g);
      am.cyl(0, 0.85, 0, 0.06, 0.07, { seg: 12 });
      am.box(0.25, 0.855, 0, 0.5, 0.035, 0.05, 0.01);
      am.box(0.3, 0.8, 0, 0.34, 0.11, 0.022, 0.006);
      am.at([0.5, 0.855, 0], [-HALF, 0, 0], function (m) { m.prism([[0, -0.06], [0.12, 0], [0, 0.06]], 0.035); });
      /* what the other lanes receive in a split, and the light across the lane ends */
      var chips = [], chipGeo = cached('splitChip', function (m) { m.box(0, 0.022, 0, 0.26, 0.044, 0.14, 0.012); m.box(0, 0.05, 0, 0.19, 0.012, 0.085, 0.004); });
      for (i = 0; i < N; i++) {
        if (i === pick) continue;
        var cg = K.grp([PX, DECK, 0], [0, ang[i], 0]);
        chips.push({ n: K.own(chipGeo, 'gold', null, cg), len: Math.sqrt((EX - PX) * (EX - PX) + ZS[i] * ZS[i]) });
      }
      var beam = K.own(cached('splitBeam', function (m) { m.box(0, 0, 0, 0.05, 0.012, 1, 0.003); }), BLUE, [EX - 0.05, DECK + 0.005, 0], null, { cast: false });
      K.flush();
      function pose(a, slide, lit, lane, lc, lv) {
        g.rot[1] = a;
        for (var j = 0; j < chips.length; j++) {
          var u = eo(seg(slide, j * 0.18, 0.82 + j * 0.18));
          chips[j].n.visible = slide > 0.001; chips[j].n.pos[0] = 0.16 + (chips[j].len - 0.34) * u;
        }
        beam.visible = lit > 0.01; shine(beam, lit);
        beam.scale[2] = lane < 0 ? 2 * half - 0.12 : 0.4; beam.pos[2] = lane < 0 ? 0 : ZS[lane];
        K.status(lc, lv);
      }
      function route(n) {
        return { dur: 1.2, run: function (k) { pose(k <= 0 ? 0 : ang[n] * back(seg(k, 0.06, 0.5)) + (n === (N - 1) / 2 ? 0.16 * swing(seg(k, 0.06, 0.6), 2, 2) : 0), 0, eo(seg(k, 0.42, 0.62)), k <= 0 ? -1 : n, k < 0.5 ? BLUE : GREEN, k <= 0 ? 0 : 1); } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, -1, OFF, 0); } },
        split: { dur: 1.9, run: function (k) { pose(k <= 0 ? 0 : ang[0] * Math.sin(seg(k, 0.04, 0.6) * TAU) * (1 - seg(k, 0.04, 0.6)), seg(k, 0.2, 0.9), eo(seg(k, 0.78, 0.95)), -1, k < 0.85 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        route: route(pick)
      };
      for (i = 0; i < 3; i++) acts['route' + (i + 1)] = route(Math.min(i, N - 1));
      acts.rest.run(0);
      var an = { 'in': [-0.8, DECK, 0], work: [-0.46, DECK, 0], out: [EX, DECK, ZS[pick]], top: [0, 1.3, 0] };
      for (i = 0; i < N; i++) an['lane' + (i + 1)] = [EX, DECK, ZS[i]];
      return { anchors: an, acts: K.wrap(acts), glow: K.glow,
        /* the vane hunts a little either side of straight on while the gate waits */
        idle: function (t) { K.idle(t); if (K.live) g.rot[1] = 0.07 * Math.sin(t * 0.9 + K.ph); } };
    }
  };

  /* --------------------------------------------------------------- gearbox */
  PARTS.gearbox = {
    size: [1.6, 2.05, 1.6],
    acts: ['rest', 'select', 'run'].concat(names('select', 4), names('run', 4)),
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var N = int(opt.outputs, 2, 4, 3), pick = int(opt.pick, 1, N, 1) - 1;
      var CY = 1.0, CZ = -0.45, A = 1.72, U = [Math.sin(A), Math.cos(A)], TILT = [-A, 0, 0];
      var NS = 12, RS = 0.2, NP = 14, RP = RS * NP / NS, D = RS + RP, LIFT = 0.115, GR = 0.9, xs = [], i;
      base(K, { label: lab(opt, 'REPORT') });
      for (i = 0; i < N; i++) xs.push(-0.39 + i * 0.78 / (N - 1));
      /* end frames: a foot behind the channel round the sun bearing, an arm up to the gantry */
      [-1, 1].forEach(function (s) {
        st.at([s * 0.64, 0.5, CZ], [0, HALF, 0], function (m) { m.prism([[-0.09, 0], [0.29, 0], [0.13, 0.4]].concat(arc(0, CY - 0.5, 0.13, -0.4, PI + 0.4, 7), [[-0.13, 0.4]]), 0.06); });
        st.at([s * 0.64, CY, CZ], TILT, function (m) { m.box(0, 0, GR / 2 + 0.03, 0.055, 0.1, GR - 0.06, 0.012); });
        br.tube(s * 0.68, CY, CZ, 0.085, 0.04, 0.035, { ax: 'x', seg: 12 });
        br.bolt(s * 0.64 + s * 0.031, 0.57, CZ - 0.06, s > 0 ? 'x' : '-x', 0.016); br.bolt(s * 0.64 + s * 0.031, 0.57, CZ - 0.24, s > 0 ? 'x' : '-x', 0.016);
      });
      st.cyl(0, CY, CZ, 0.04, 1.4, { ax: 'x', seg: 10 });
      br.cyl(-0.725, CY, CZ, 0.12, 0.04, { ax: '-x', seg: 12, cap: 2 });
      /* gantry: the outputs hang from it, each on its own rod, with a number tag */
      st.at([0, CY, CZ], TILT, function (m) { m.box(0, 0, GR, 1.34, 0.07, 0.07, 0.014, true); });
      for (i = 0; i < N; i++) {
        (function (x, n) {
          st.at([x - 0.115, CY, CZ], TILT, function (m) { m.cyl(0, 0, 0.6, 0.016, 0.56, { ax: 'z', seg: 6, cap: 0 }); });
          dk.box(x - 0.115, CY + U[0] * GR + 0.085, CZ + U[1] * GR + 0.036, 0.14, 0.11, 0.012, 0.004);
          st.text(String(n + 1), x - 0.115, CY + U[0] * GR + 0.085, CZ + U[1] * GR + 0.0435, 0.075);
        })(xs[i], i);
      }
      /* the sun: one long pinion */
      var sg = K.grp([0, CY, CZ], [0, HALF, 0]);
      K.m('navy', sg).gear(0, 0, 0, { teeth: NS, r: RS, w: 1.06, bore: 0, hub: false });
      /* output gears: each drops along its rod into mesh */
      var outs = [];
      for (i = 0; i < N; i++) {
        var pg = K.grp([xs[i], CY, CZ], [0, HALF, 0]), pm = K.m('brass', pg);
        pm.gear(0, 0, 0, { teeth: NP, r: RP, w: 0.085, bore: 0, back: false, hub: 'plain' });
        pm.cyl(0, 0, -0.085, 0.035, 0.09, { ax: '-z', seg: 8, cap: 1 });
        outs.push(pg);
      }
      var tile = K.own(cached('gbTile', function (m) { m.box(0, 0, 0, 0.14, 0.035, 0.02, 0.006); }), BLUE, [0, CY + U[0] * GR + 0.008, CZ + U[1] * GR + 0.04], null, { cast: false });
      K.flush();
      var PITCH = TAU / NP, BASE = meshAngle(0, NS, NP, PI - A);
      function pose(th, n, drop, lit, lc, lv) {
        /* a lifted output waits at the nearest angle that meshes with the pinion as it stands */
        var q = -K.cr * NS / NP, la = BASE + q - Math.round(q / PITCH) * PITCH;
        sg.rot[2] = th + K.cr;
        for (var j = 0; j < N; j++) {
          var d = D + (j === n ? (1 - drop) * LIFT : LIFT), o = outs[j];
          o.pos[1] = CY + U[0] * d; o.pos[2] = CZ + U[1] * d;
          o.rot[2] = j === n && drop > 0.97 ? la - th * NS / NP : la;
        }
        tile.visible = lit > 0.01; tile.pos[0] = xs[n] - 0.115; shine(tile, lit);
        K.status(lc, lv);
      }
      function select(n) {
        return { dur: 2.2, run: function (k) { pose(TAU * 2 * ss(seg(k, 0.3, 1)), n, k <= 0 ? 0 : back(seg(k, 0.04, 0.3)), k <= 0 ? 0 : eo(seg(k, 0.2, 0.36)), k < 1 ? BLUE : GREEN, k <= 0 ? 0 : 1); } };
      }
      function run(n) {
        /* starts with output n already in mesh, as select leaves it */
        return { dur: 2.0, run: function (k) {
          if (k <= 0) return pose(0, pick, 0, 0, OFF, 0);
          pose(TAU * 2 * ss(k), n, 1, 1, k < 1 ? BLUE : GREEN, 1);
        } };
      }
      var acts = { rest: { dur: 0.6, run: function () { pose(0, pick, 0, 0, OFF, 0); } }, select: select(pick), run: run(pick) };
      for (i = 0; i < 4; i++) { acts['select' + (i + 1)] = select(Math.min(i, N - 1)); acts['run' + (i + 1)] = run(Math.min(i, N - 1)); }
      acts.rest.run(0);
      return { anchors: anchors(2.1), acts: K.wrap(acts), glow: K.glow,
        /* while it waits the pinion turns slowly under the lifted outputs */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.3); if (K.live) sg.rot[2] = c; } };
    }
  };

  /* --------------------------------------------------------------- printer */
  PARTS.printer = {
    size: [1.6, 1.45, 1.6],
    acts: ['rest', 'print', 'jam'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var RX = -0.2, RY = 1.0, R = 0.22, IX = -0.39, IY = 1.226, TX = -0.01, TY = 1.08, SLOPE = -0.2, TL = 0.52;
      base(K, { label: lab(opt, 'PRINT') });
      /* roll stand: two slim cheeks either side of the channel, the shaft, an inking roller on arms, its trough */
      [-1, 1].forEach(function (s) {
        st.at([RX, 0.5, s * 0.4], ZERO, function (m) { m.prism([[-0.15, 0], [0.15, 0], [0.09, 0.36]].concat(arc(0, RY - 0.5, 0.1, -0.4, PI + 0.4, 7), [[-0.09, 0.36]]), 0.06); });
        br.cyl(RX, RY, s * 0.445, 0.06, 0.03, { ax: s > 0 ? 'z' : '-z', seg: 12, cap: 1 });
        st.rod([RX, RY, s * 0.4], [IX, IY, s * 0.4], 0.045);
        st.cyl(IX, IY, s * 0.4, 0.04, 0.06, { ax: 'z', seg: 8 });
      });
      st.cyl(RX, RY, 0, 0.04, 0.9, { ax: 'z', seg: 10 });
      dk.cyl(IX, IY, 0, 0.07, 0.7, { ax: 'z', seg: 14 });
      dk.box(IX, IY + 0.105, 0, 0.15, 0.08, 0.6, 0.02);
      br.cyl(IX, IY + 0.16, 0.18, 0.025, 0.03, { seg: 8 });
      br.cyl(IX, IY + 0.16, -0.18, 0.025, 0.03, { seg: 8 });
      /* delivery tray over the middle of the channel: it stops short of the way out */
      st.at([TX, TY, 0], [0, 0, SLOPE], function (m) {
        m.box(TL / 2, -0.012, 0, TL, 0.016, 0.52, 0.004, true);
        [-1, 1].forEach(function (s) { m.box(TL / 2, 0.016, s * 0.265, TL, 0.05, 0.012, 0.004); });
        m.box(TL + 0.004, 0.02, 0, 0.012, 0.07, 0.54, 0.004);
      });
      [0.2, 0.46].forEach(function (x) {
        var y = TY + Math.tan(SLOPE) * (x - TX) - 0.03;
        st.box(x, (0.5 + y) / 2, -0.37, 0.04, y - 0.5, 0.04, 0.008);
        st.box(x, y, -0.2, 0.035, 0.03, 0.38, 0.006);
      });
      /* impression roller with four type bars */
      var rg = K.grp([RX, RY, 0]), rn = K.m('navy', rg), rb = K.m('brass', rg);
      rn.cyl(0, 0, 0, R, 0.58, { ax: 'z', seg: 24, bev: 0.02 });
      for (var i = 0; i < 4; i++) (function (a) { rb.at(ZERO, [0, 0, a], function (m) { m.box(0, R + 0.003, 0, 0.075, 0.018, 0.5, 0.005); }); })(i * HALF);
      rb.cyl(0, 0, 0.292, 0.09, 0.012, { ax: 'z', seg: 12, cap: 1 });
      /* the sheet it prints */
      var tg = K.grp([TX, TY, 0], [0, 0, SLOPE]), sh = K.grp(null, null, tg);
      K.m('paper', sh).box(0, 0.006, 0, 0.36, 0.012, 0.44, 0.003);
      var ink = K.m('navy', sh, { cast: false });
      ink.box(0, 0.0135, -0.15, 0.3, 0.003, 0.07, 0);
      for (i = 0; i < 4; i++) ink.box(-0.03, 0.0135, -0.06 + i * 0.06, 0.24, 0.003, 0.016, 0);
      ink.cyl(0.1, 0.0135, 0.16, 0.035, 0.003, { seg: 10, bev: 0 });
      K.flush();
      function pose(turn, s, skew, lc, lv) {
        rg.rot[2] = -turn * TAU - K.cr;
        sh.visible = s > 0.001; sh.pos[0] = -0.16 + s * 0.5; sh.rot[1] = skew; sh.pos[1] = Math.abs(skew) * 0.12;
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, OFF, 0); } },
        print: { dur: 1.9, run: function (k) { pose(2 * ss(seg(k, 0.04, 0.86)), ss(seg(k, 0.26, 0.9)), 0, k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        jam: { dur: 1.7, run: function (k) {
          var j = seg(k, 0.36, 1);
          pose(0.62 * ei(seg(k, 0.04, 0.36)) - (k >= 0.36 ? 0.05 * eo(seg(k, 0.36, 0.44)) - 0.015 * swing(j, 5, 4) : 0), 0.5 * ei(seg(k, 0.14, 0.36)) + (k >= 0.36 ? 0.02 * swing(j, 5, 4) : 0), k >= 0.36 ? 0.24 * eo(seg(k, 0.36, 0.5)) : 0, k < 0.36 ? BLUE : AMBER, k <= 0 ? 0 : k < 0.36 ? 1 : k < 0.85 ? blink(k, 10) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.48), acts: K.wrap(acts), glow: K.glow,
        /* the impression roller turns over slowly while the printer waits */
        idle: function (t) { K.idle(t); var c = K.creep(t, 0.3); if (K.live) rg.rot[2] = -c; } };
    }
  };

  /* ------------------------------------------------------------------ dial */
  PARTS.dial = {
    size: [1.6, 2, 1.6],
    acts: ['rest', 'advance', 'close', 'blocked'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy');
      var N = int(opt.periods, 4, 16, 12), P = int(opt.period, 1, N, 1) - 1;
      var C = [0, 1.3, -0.52], R = 0.56, TILT = [-0.3, 0, 0], OPEN = -1.4;
      base(K, { label: lab(opt, 'PERIOD') });
      /* pedestal, yoke, the dial body with its bezel and printed face */
      st.slab(0, 0.5, -0.56, 0.74, 0.2, 0.36, 0.06, { bev: 0.025 });
      [-0.28, 0.28].forEach(function (x) { br.bolt(x, 0.7, -0.44, 'y', 0.018); });
      st.at(C, TILT, function (m) {
        m.box(0, -0.31, -0.13, 0.32, 0.7, 0.1, 0.02);
        m.cyl(0, 0, -0.04, R, 0.08, { ax: 'z', seg: 28 });
        m.box(R + 0.04, 0, 0, 0.1, 0.16, 0.12, 0.016);
      });
      nv.at(C, TILT, function (m) {
        m.tube(0, 0, 0.025, R, R - 0.09, 0.05, { ax: 'z', seg: 28 });
        for (var j = 0; j < N; j++) {
          var a = HALF - j * TAU / N, c = Math.cos(a), s = Math.sin(a);
          (function (aa) { m.at([c * 0.425, s * 0.425, 0.0215], [0, 0, aa - HALF], function (q) { q.box(0, 0, 0, 0.014, 0.05, 0.003, 0); }); })(a);
          m.text(String(j + 1), c * 0.33, s * 0.33, 0.0215, N > 12 ? 0.055 : 0.07);
        }
      });
      K.m('paper').at(C, TILT, function (m) { m.cyl(0, 0, 0.012, R - 0.08, 0.016, { ax: 'z', seg: 28, cap: 1, bev: 0 }); });
      br.at(C, TILT, function (m) { m.cyl(0, 0, 0.075, 0.04, 0.03, { ax: 'z', seg: 12, cap: 1 }); });
      /* the hand and the bead it carries round the bezel */
      var dg = K.grp(C, TILT), hg = K.grp(null, null, dg), hm = K.m('steelDark', hg);
      hm.at([0, 0, 0.05], ZERO, function (m) { m.prism([[-0.035, -0.1], [0.035, -0.1], [0.012, 0.41], [-0.012, 0.41]], 0.02, { rim: false }); });
      hm.cyl(0, -0.1, 0.05, 0.05, 0.02, { ax: 'z', seg: 10, cap: 1, bev: 0 });
      var bead = K.lamp(0, R - 0.045, 0.05, 0.036, 'z', hg);
      /* the latch: a bar from the right of the bezel that drops over the hub */
      var lg = K.grp([R + 0.04, 0, 0.075], [0, 0, OPEN], dg), lm = K.m('brass', lg);
      lm.box(-0.3, 0, 0, 0.5, 0.05, 0.026, 0.008);
      lm.cyl(0, 0, 0, 0.055, 0.04, { ax: 'z', seg: 12 });
      lm.tube(-(R + 0.04), 0, 0, 0.085, 0.05, 0.03, { ax: 'z', seg: 14 });
      K.flush();
      function pose(p, latch, bc, bv, lc, lv) {
        hg.rot[2] = -p * TAU / N; lg.rot[2] = OPEN * (1 - latch);
        light(bead, bc, bv); K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(P, 0, BLUE, 0.3, OFF, 0); } },
        advance: { dur: 1.4, run: function (k) { pose(k <= 0 ? P : P + back(seg(k, 0.1, 0.6)), 0, BLUE, 0.3 + 0.7 * bump(k, 0.45, 0.95), k < 0.6 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        close: { dur: 1.6, run: function (k) {
          pose(P, k <= 0 ? 0 : k < 0.5 ? ei(seg(k, 0.08, 0.5)) : 1 - 0.07 * bump(k, 0.5, 0.66), k < 0.5 ? BLUE : RED, k < 0.5 ? 0.3 : 1, k < 0.66 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a posting that meets a closed period: starts locked, the hand tries and falls back */
        blocked: { dur: 1.5, run: function (k) {
          if (k <= 0) return pose(P, 0, BLUE, 0.3, OFF, 0);
          pose(P + 0.2 * bump(k, 0.08, 0.34) + 0.12 * bump(k, 0.4, 0.6), 1, RED, 1, RED, k < 0.8 ? blink(k, 9) : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.05), acts: K.wrap(acts), glow: K.glow,
        idle: function (t) { K.idle(t); if (K.live) light(bead, BLUE, 0.32 + 0.22 * Math.sin(t * 2.1)); } };
    }
  };

  /* ------------------------------------------------------------------ slot */
  PARTS.slot = {
    size: [1.6, 2.15, 1.6],
    acts: ['rest', 'accept', 'bounce'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), FZ = -0.4, i;
      base(K, { label: lab(opt, 'GATEWAY') });
      /* the gateway: a navy block between two pilasters under a cornice */
      nv.slab(0, 0.5, -0.58, 1.1, 1.14, 0.36, 0.04, { bev: 0.02 });
      [-1, 1].forEach(function (s) {
        st.box(s * 0.6, 1.07, -0.57, 0.14, 1.14, 0.42, 0.02);
        st.box(s * 0.6, 0.54, -0.56, 0.19, 0.08, 0.44, 0.012);
      });
      st.slab(0, 1.64, -0.57, 1.44, 0.07, 0.46, 0.03, { bev: 0.02 });
      st.slab(0, 1.71, -0.57, 1.2, 0.05, 0.38, 0.03, { bev: 0.02 });
      /* the mouth: guides either side, the hood the shutter rises into, the sign, the seal */
      [-1, 1].forEach(function (s) { st.box(s * 0.42, 0.78, FZ + 0.035, 0.06, 0.36, 0.07, 0.012); });
      st.box(0, 1.11, FZ + 0.045, 0.9, 0.34, 0.09, 0.02);
      plate(K, opt.sign == null ? 'E-FILE' : opt.sign, 0, 1.11, FZ + 0.09, 0.72, 0.2, 8);
      br.tube(0, 1.46, FZ + 0.008, 0.115, 0.08, 0.02, { ax: 'z', seg: 18 });
      br.cyl(0, 1.46, FZ + 0.008, 0.045, 0.024, { ax: 'z', seg: 10, cap: 1 });
      /* uplink mast */
      st.cyl(0.44, 1.93, -0.6, 0.018, 0.34, { seg: 6, cap: 0 });
      st.box(0.44, 1.98, -0.6, 0.2, 0.014, 0.014, 0); st.box(0.44, 1.9, -0.6, 0.13, 0.014, 0.014, 0);
      var mast = K.lamp(0.44, 2.1, -0.6, 0.04);
      var throat = K.own(cached('slotThroat', function (m) { m.box(0, 0, 0, 0.78, 0.36, 0.012, 0.004); }), 'steelDark', [0, 0.77, FZ + 0.005], null, { cast: false });
      var sg = K.grp(), sm = K.m('steel', sg);
      sm.box(0, 0.77, FZ + 0.03, 0.78, 0.34, 0.02, 0.006);
      for (i = 0; i < 4; i++) sm.box(0, 0.67 + i * 0.07, FZ + 0.043, 0.72, 0.024, 0.01, 0.004);
      sm.box(0, 0.625, FZ + 0.05, 0.3, 0.024, 0.024, 0.006);
      var ghost = K.own(cached('slotGhost', function (m) { m.box(0, 0, 0, 0.32, 0.016, 0.24, 0.005); }), BLUE, [0, 0.7, 0], null, { cast: false });
      K.flush();
      function pose(open, shake, gz, gs, tc, tv, lc, lv, mc, mv) {
        sg.pos[1] = open * 0.31; sg.pos[0] = shake;
        ghost.visible = gs > 0.01; ghost.pos[1] = 0.68 + 0.09 * cl(gz * 5); ghost.pos[2] = -gz * 0.56;
        ghost.scale[0] = ghost.scale[2] = Math.max(0.001, gs); shine(ghost, 0.5 + 0.5 * gs);
        throat.color = tv > 0.02 ? tc : 'steelDark'; throat.glowColor = tc; shine(throat, tv);
        K.status(lc, lv); light(mast, mc, mv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, BLUE, 0, OFF, 0, BLUE, 0.4); } },
        accept: { dur: 1.9, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          pose(ss(seg(k, 0.04, 0.26)) - ss(seg(k, 0.76, 0.96)), 0, ei(seg(k, 0.26, 0.66)), k < 0.66 ? eo(seg(k, 0.14, 0.26)) : 0,
            k < 0.64 ? BLUE : GREEN, k < 0.64 ? 0.7 * ss(seg(k, 0.1, 0.26)) : 1 - 0.75 * ss(seg(k, 0.76, 0.96)), k < 0.64 ? BLUE : GREEN, 1, k < 0.64 ? BLUE : GREEN, k < 0.64 ? blink(k, 12) : 1);
        } },
        bounce: { dur: 1.7, run: function (k) {
          if (k <= 0) return acts.rest.run(0);
          var hit = 0.42;
          pose(0, k > 0.36 ? 0.014 * swing(seg(k, 0.36, 0.7), 5, 3) : 0, k < 0.36 ? hit * ei(seg(k, 0.12, 0.36)) : hit * (1 - eo(seg(k, 0.36, 0.6))), k < 0.6 ? eo(seg(k, 0.04, 0.12)) : 1 - seg(k, 0.6, 0.72),
            RED, 0, k < 0.36 ? BLUE : RED, k < 0.36 ? 1 : k < 0.8 ? blink(k, 9) : 1, k < 0.36 ? BLUE : RED, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(2.2), acts: K.wrap(acts), glow: K.glow,
        /* the uplink lamp breathes while the gateway waits */
        idle: function (t) { K.idle(t); if (K.live) light(mast, BLUE, 0.45 + 0.3 * Math.sin(t * 2.4)); } };
    }
  };

  /* --------------------------------------------------------------- balance */
  PARTS.balance = {
    size: [1.6, 1.85, 1.6],
    acts: ['rest', 'weigh', 'tilt', 'tiltL', 'tiltR'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var PY = 1.62, PZ = -0.56, ARM = 0.5, HANG = 0.66, MAX = 0.2;
      var sgn = /^l/i.test(String(opt.side || 'right')) ? 1 : -1, i;
      base(K, { label: lab(opt, 'RECON') });
      /* column, bearing, finial and the scale the needle reads against */
      st.slab(0, 0.5, PZ - 0.1, 0.5, 0.09, 0.2, 0.06, { bev: 0.025 });
      st.cyl(0, 0.63, PZ - 0.1, 0.085, 0.1, { seg: 12, r2: 0.055 });
      st.cyl(0, (0.66 + PY + 0.05) / 2, PZ - 0.1, 0.05, PY + 0.05 - 0.66, { seg: 12 });
      st.box(0, PY, PZ - 0.06, 0.1, 0.13, 0.08, 0.016);
      br.ball(0, PY + 0.14, PZ - 0.1, 0.05, { seg: 10 });
      dk.at([0, PY, PZ - 0.045], ZERO, function (m) { m.prism(arc(0, 0, 0.5, -HALF - 0.4, -HALF + 0.4, 6).concat(arc(0, 0, 0.36, -HALF + 0.4, -HALF - 0.4, 6)), 0.014, { rim: false }); });
      for (i = -2; i <= 2; i++) (function (j) { st.at([0, PY, PZ - 0.036], [0, 0, j * 0.16], function (m) { m.box(0, -0.44, 0, j ? 0.01 : 0.018, j ? 0.06 : 0.09, 0.004, 0); }); })(i);
      /* beam with its needle; the pans hang level whatever the beam does */
      var bg = K.grp([0, PY, PZ]), bm = K.m('brass', bg);
      bm.box(0, 0, 0, ARM * 2 + 0.1, 0.055, 0.04, 0.014);
      bm.cyl(0, 0, 0, 0.075, 0.07, { ax: 'z', seg: 14 });
      bm.prism([[-0.016, 0], [0.016, 0], [0.006, -0.42], [0, -0.46], [-0.006, -0.42]], 0.012, { rim: false });
      [-1, 1].forEach(function (s) { bm.cyl(s * ARM, 0, 0, 0.035, 0.07, { ax: 'z', seg: 10 }); });
      function pan(m) {
        for (var j = 0; j < 3; j++) { var a = j / 3 * TAU + 0.5; m.rod([0, -0.02, 0], [Math.cos(a) * 0.2, -HANG + 0.04, Math.sin(a) * 0.2], 0.012); }
        m.ball(0, -0.02, 0, 0.028, { seg: 6, rings: 2 });
        m.cyl(0, -HANG + 0.012, 0, 0.23, 0.024, { seg: 16, bev: 0 });
        m.tube(0, -HANG + 0.035, 0, 0.24, 0.205, 0.03, { seg: 16 });
      }
      /* left pan: the books (navy). right pan: the weights (brass) */
      var pl = K.grp(), pr = K.grp();
      K.own(cached('balPanL', function (m) {
        pan(m);
        m.box(0, -HANG + 0.075, 0, 0.28, 0.09, 0.22, 0.012); m.box(0.012, -HANG + 0.16, -0.01, 0.25, 0.075, 0.2, 0.012);
        m.box(-0.01, -HANG + 0.23, 0.005, 0.22, 0.06, 0.18, 0.01);
      }), 'navy', null, pl);
      K.own(cached('balPanR', function (m) {
        pan(m);
        [[-0.07, 0.03, 0.095, 0.15], [0.09, -0.04, 0.07, 0.11], [0.05, 0.1, 0.05, 0.08]].forEach(function (w) {
          m.cyl(w[0], -HANG + 0.03 + w[3] / 2, w[1], w[2], w[3], { seg: 10, cap: 1 });
          m.cyl(w[0], -HANG + 0.03 + w[3] + 0.02, w[1], w[2] * 0.4, 0.045, { seg: 6, cap: 1 });
        });
      }), 'brass', null, pr);
      K.flush();
      function swing2(th) {
        var c = Math.cos(th) * ARM, s = Math.sin(th) * ARM;
        bg.rot[2] = th;
        pl.pos[0] = -c; pl.pos[1] = PY - s; pl.pos[2] = PZ;
        pr.pos[0] = c; pr.pos[1] = PY + s; pr.pos[2] = PZ;
      }
      function pose(th, lc, lv) { swing2(th); K.status(lc, lv); }
      function tilt(sg) {
        return { dur: 2.0, run: function (k) {
          pose(k <= 0 ? 0 : sg * MAX * (eo(seg(k, 0.05, 0.5)) + 0.45 * swing(seg(k, 0.05, 0.96), 3, 2.5)), k < 0.5 ? BLUE : AMBER, k <= 0 ? 0 : k > 0.5 && k < 0.85 ? blink(k, 10) : 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, OFF, 0); } },
        weigh: { dur: 2.2, run: function (k) { pose(k <= 0 ? 0 : MAX * 1.5 * swing(seg(k, 0.04, 0.9), 3, 2.2), k < 0.9 ? BLUE : GREEN, k <= 0 ? 0 : 1); } },
        tilt: tilt(sgn), tiltL: tilt(1), tiltR: tilt(-1)
      };
      acts.rest.run(0);
      return { anchors: anchors(1.9), acts: K.wrap(acts), glow: K.glow,
        /* a waiting balance is never quite still */
        idle: function (t) { K.idle(t); if (K.live) swing2(0.014 * Math.sin(t * 1.3 + K.ph)); } };
    }
  };

  /* ----------------------------------------------------------------- clamp */
  PARTS.clamp = {
    size: [1.6, 1.1, 1.6],
    acts: ['rest', 'clear', 'reset'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), st = K.m('steel'), br = K.m('brass'), RY = 0.98, ZO = 0.385, ZC = 0.25;
      base(K, { label: lab(opt, 'CLEAR') });
      /* frame: back block, front posts and tie bar, two guide rods across the channel, lead screw, handwheel */
      st.box(0, 0.79, -0.67, 0.92, 0.58, 0.12, 0.02);
      [-1, 1].forEach(function (s) {
        st.box(s * 0.4, 0.79, 0.47, 0.07, 0.58, 0.06, 0.012);
        st.cyl(s * 0.4, RY, -0.1, 0.024, 1.12, { ax: 'z', seg: 8, cap: 0 });
        br.bolt(s * 0.4, RY, 0.502, 'z', 0.034);
      });
      st.box(0, 1.045, 0.47, 0.87, 0.05, 0.06, 0.012);
      br.cyl(0, RY, -0.06, 0.02, 1.2, { ax: 'z', seg: 8, cap: 0 });
      br.tube(0, RY, 0.54, 0.1, 0.074, 0.026, { ax: 'z', seg: 16 });
      br.cyl(0, RY, 0.54, 0.032, 0.05, { ax: 'z', seg: 8, cap: 1 });
      br.box(0, RY, 0.54, 0.16, 0.018, 0.014, 0); br.box(0, RY, 0.54, 0.018, 0.16, 0.014, 0);
      /* two jaws, each carrying half of the pair: the open item (navy) and the payment (gold) */
      function jaw(s, color) {
        var g = K.grp([0, 0, s * ZO]), m = K.m(color, g), pts = [[-0.27, -s * 0.03], [0.27, -s * 0.03]], j;
        m.box(0, RY, 0, 0.94, 0.15, 0.09, 0.02);
        m.box(0, RY - 0.1, -s * 0.02, 0.5, 0.07, 0.05, 0.01);
        for (j = 0; j <= 5; j++) pts.push([0.27 - j * 0.108, s * ZC - (j % 2 ? -0.03 : 0.03)]);
        m.at([0, RY - 0.15, 0], [-HALF, 0, 0], function (q) { q.prism(pts, 0.03); });
        return g;
      }
      var jr = jaw(-1, 'navy'), jf = jaw(1, 'gold');
      var seam = K.own(cached('clampSeam', function (m) { m.box(0, 0, 0, 0.5, 0.012, 0.028, 0.004); }), GREEN, [0, RY - 0.129, 0], null, { cast: false });
      K.flush();
      function pose(c, sc, sv, lc, lv) {
        var z = ZO + (ZC - ZO) * c;
        jr.pos[2] = -z; jf.pos[2] = z;
        seam.visible = sv > 0.02; light(seam, sc, sv); K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, GREEN, 0, OFF, 0); } },
        clear: { dur: 1.6, run: function (k) {
          pose(k <= 0 ? 0 : k < 0.5 ? ei(seg(k, 0.08, 0.5)) : 1 - 0.07 * bump(k, 0.5, 0.64), GREEN, k < 0.64 ? 0 : 0.55 + 0.45 * Math.cos(seg(k, 0.64, 1) * TAU), k < 0.5 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        /* a reversal: starts clamped as clear leaves it, then lets go */
        reset: { dur: 1.5, run: function (k) {
          if (k <= 0) return pose(0, GREEN, 0, OFF, 0);
          pose(1 - ss(seg(k, 0.3, 0.82)), AMBER, k < 0.3 ? 0.4 + 0.6 * blink(k, 10) : 0, AMBER, 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.18), acts: K.wrap(acts), glow: K.glow,
        /* open and waiting, the jaws breathe a few millimetres on the screw */
        idle: function (t) { K.idle(t); if (K.live) { var z = ZO - 0.008 + 0.008 * Math.sin(t * 1.4 + K.ph); jr.pos[2] = -z; jf.pos[2] = z; } } };
    }
  };

  /* --------------------------------------------------------------- rollers */
  PARTS.rollers = {
    size: [1.6, 1.65, 1.6],
    acts: ['rest', 'convert', 'adjust', 'adjust1', 'adjust2', 'adjust3'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass');
      var RR = [0.22, 0.17, 0.13], XS = [-0.36, 0.03, 0.33], COL = ['navy', 'brass', 'steel'], WW = 0.25, X0 = XS[0] - WW / 2;
      var AY = 1.0, AZ = -0.55, LEN = 0.28, HY = 1.52, tags = opt.names || ['DOC', 'LC', 'GRP'], pick = int(opt.roller, 1, 3, 3) - 1, R = [], A = [0, 0, 0], i;
      base(K, { label: lab(opt, 'FX') });
      /* read-out header on two posts: one long light behind three windows */
      [-1, 1].forEach(function (s) { st.box(s * 0.69, 1.05, -0.7, 0.05, 1.1, 0.07, 0.012); });
      dk.box(0, HY, -0.69, 1.44, 0.24, 0.07, 0.02);
      dk.box((XS[0] + XS[1]) / 2, HY + 0.04, -0.646, XS[1] - XS[0] - WW, 0.09, 0.016, 0);
      dk.box((XS[1] + XS[2]) / 2, HY + 0.04, -0.646, XS[2] - XS[1] - WW, 0.09, 0.016, 0);
      for (i = 0; i < 3; i++) {
        (function (x, r, n) {
          /* pillow blocks either end of the roller, brass caps */
          [-1, 1].forEach(function (s) {
            st.box(x, (0.5 + AY) / 2 + 0.03, AZ + s * (LEN / 2 + 0.05), 0.1, AY - 0.5 + 0.06, 0.04, 0.01);
            br.cyl(x, AY, AZ + s * (LEN / 2 + 0.075), 0.035, 0.02, { ax: s > 0 ? 'z' : '-z', seg: 8, cap: 1 });
          });
          var g = K.grp([x, AY, AZ]), m = K.m(COL[n], g), bars = n === 0 ? 8 : n === 1 ? 6 : 5;
          m.cyl(0, 0, 0, r, LEN, { ax: 'z', seg: 22, bev: 0.016 });
          for (var b = 0; b < bars; b++) (function (a) { m.at(ZERO, [0, 0, a], function (q) { q.box(0, r + 0.004, 0, 0.04, 0.02, LEN - 0.07, 0.005); }); })(b / bars * TAU);
          m.box(0, 0, LEN / 2 + 0.004, r * 1.5, 0.036, 0.012, 0.004);
          R.push(g);
          /* its window in the header, the currency under it */
          st.box(x, HY + 0.091, -0.648, WW + 0.02, 0.012, 0.014, 0); st.box(x, HY - 0.011, -0.648, WW + 0.02, 0.012, 0.014, 0);
          st.text(String(tags[n] == null ? '' : tags[n]).slice(0, 4), x, HY - 0.068, -0.6545, 0.055);
        })(XS[i], RR[i], i);
      }
      var barN = K.own(cached('rollBar', function (m) { m.box(0.5, 0, 0, 1, 0.076, 0.006, 0); }), BLUE, [X0, HY + 0.04, -0.653], null, { cast: false });
      var mark = K.own(cached('rollMark', function (m) { m.box(0, 0, 0, WW, 0.076, 0.006, 0); }), AMBER, [0, HY + 0.04, -0.649], null, { cast: false });
      K.flush();
      function pose(th, n, nudge, v0, v1, v2, amber, lc, lv) {
        var len = WW * v0 + (XS[1] + WW / 2 - X0 - WW) * v1 + (XS[2] - XS[1]) * v2;
        A[0] = th; A[1] = -th * RR[0] / RR[1]; A[2] = th * RR[0] / RR[2];
        A[n] += nudge;
        R[0].rot[2] = A[0]; R[1].rot[2] = A[1]; R[2].rot[2] = A[2];
        barN.visible = len > 0.004; barN.scale[0] = Math.max(0.004, len); shine(barN, 0.8);
        mark.visible = amber > 0.02; mark.pos[0] = XS[n]; light(mark, AMBER, amber);
        K.status(lc, lv);
      }
      function adjust(n) {
        return { dur: 1.6, run: function (k) {
          if (k <= 0) return pose(0, 0, 0, 0, 0, 0, 0, OFF, 0);
          pose(0, n, 0.55 * back(seg(k, 0.18, 0.6)) + 0.12 * swing(seg(k, 0.18, 0.8), 4, 3), 1, 1, 1, k < 0.18 ? 0 : k < 0.7 ? 0.35 + 0.65 * blink(k, 9) : 1, k < 0.7 ? AMBER : GREEN, 1);
        } };
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(0, 0, 0, 0, 0, 0, 0, OFF, 0); } },
        convert: { dur: 2.4, run: function (k) {
          pose(TAU * ss(seg(k, 0.04, 0.96)), 0, 0, eo(seg(k, 0.14, 0.28)), eo(seg(k, 0.4, 0.54)), eo(seg(k, 0.66, 0.8)), 0, k < 0.96 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        adjust: adjust(pick)
      };
      for (i = 0; i < 3; i++) acts['adjust' + (i + 1)] = adjust(i);
      acts.rest.run(0);
      return { anchors: anchors(1.72), acts: K.wrap(acts), glow: K.glow,
        /* rates never stand still: the three rollers creep in ratio all the time */
        idle: function (t) { K.idle(t); var d = t * 0.16; R[0].rot[2] = A[0] + d; R[1].rot[2] = A[1] - d * RR[0] / RR[1]; R[2].rot[2] = A[2] + d * RR[0] / RR[2]; } };
    }
  };

  /* ------------------------------------------------------------------ desk */
  PARTS.desk = {
    size: [1.6, 1.6, 1.6],
    acts: ['rest', 'inspect', 'flag'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), nv = K.m('navy'), WARM = [1.35, 1.1, 0.62];
      var PV = [0.55, 1.06, -0.6], PARK = PI, OVER = PI + 0.829, bulbA = 0, bulbG = 0, bulbI = 0;
      base(K, { label: lab(opt, 'REVIEW'), flat: true });
      /* the raised back of the desk, the blotter, the slot the flag lives in */
      st.slab(0, 0.5, -0.57, 1.46, 0.24, 0.34, 0.05, { bev: 0.025 });
      nv.box(0, 0.6, 0, 0.78, 0.006, 0.5, 0.003);
      dk.box(0.14, 0.741, -0.68, 0.3, 0.006, 0.05, 0);
      /* desk lamp: foot, two arms, shade */
      br.cyl(-0.52, 0.755, -0.57, 0.095, 0.03, { seg: 14 });
      br.rod([-0.52, 0.77, -0.57], [-0.6, 1.3, -0.62], 0.03);
      br.ball(-0.6, 1.3, -0.62, 0.04, { seg: 8, rings: 2 });
      br.rod([-0.6, 1.3, -0.62], [-0.3, 1.52, -0.22], 0.03);
      nv.cyl(-0.28, 1.46, -0.2, 0.17, 0.15, { seg: 16, r2: 0.055, cap: 1, bev: 0 });
      var bulb = K.own(cached('deskBulb', function (m) { m.dome(0, 0, 0, 0.065, { ax: '-y', seg: 10, rings: 3 }); }), OFF, [-0.28, 1.43, -0.2], null, { cast: false });
      /* magnifier on a swing arm, parked along the back of the desk */
      st.cyl(PV[0], 0.9, PV[2], 0.04, 0.32, { seg: 10 });
      var ag = K.grp(PV, [0, PARK, 0]), am = K.m('brass', ag);
      am.cyl(0, 0, 0, 0.055, 0.06, { seg: 12 });
      am.rod([0, 0, 0], [0.7, -0.22, 0], 0.03);
      am.tube(0.82, -0.24, 0, 0.14, 0.108, 0.03, { seg: 18 });
      var lens = K.own(cached('deskLens', function (m) { m.cyl(0, 0, 0, 0.108, 0.01, { seg: 18, bev: 0 }); }), BLUE, [0.82, -0.24, 0], ag, { cast: false, alpha: 0.34, rough: 0.1 });
      /* the flag: a red tab on a mast, down inside the desk until it is raised */
      st.cyl(0.04, 1.15, -0.68, 0.016, 0.82, { seg: 6, cap: 1 });
      var fg = K.grp(), flag = K.m('danger', fg, { cast: false });
      flag.box(0.14, 0, -0.68, 0.22, 0.14, 0.016, 0.005);
      flag.box(0.04, 0, -0.68, 0.05, 0.16, 0.05, 0.01);
      K.flush();
      function lit() { light(bulb, WARM, Math.max(bulbA, bulbG * 0.8, bulbI)); }
      function pose(a, lg, bv, up, fv, lc, lv) {
        ag.rot[1] = a; shine(lens, lg);
        bulbA = bv; lit();
        fg.pos[1] = 0.66 + up * 0.78; flag.node.glowColor = RED; shine(flag.node, fv);
        K.status(lc, lv);
      }
      var acts = {
        rest: { dur: 0.6, run: function () { pose(PARK, 0, 0, 0, 0, OFF, 0); } },
        inspect: { dur: 2.4, run: function (k) {
          pose(PARK + (OVER - PARK) * (ss(seg(k, 0.05, 0.3)) - ss(seg(k, 0.78, 0.98))) + 0.27 * Math.sin(seg(k, 0.3, 0.76) * TAU), 0.9 * bump(k, 0.22, 0.84), k <= 0 ? 0 : 1, 0, 0, k < 0.8 ? BLUE : GREEN, k <= 0 ? 0 : 1);
        } },
        flag: { dur: 1.4, run: function (k) {
          pose(PARK, 0, k <= 0 ? 0 : 0.7, k <= 0 ? 0 : back(seg(k, 0.08, 0.45)), k <= 0 ? 0 : k < 0.8 ? 0.45 + 0.4 * blink(k, 8) : 0.85, RED, k <= 0 ? 0 : 1);
        } }
      };
      acts.rest.run(0);
      return { anchors: anchors(1.66), acts: K.wrap(acts), glow: function (v) { K.glow(v); bulbG = v; lit(); },
        /* the desk lamp is never quite off */
        idle: function (t) { K.idle(t); bulbI = K.live ? 0.22 + 0.08 * Math.sin(t * 0.9 + K.ph) : 0; lit(); } };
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
  TOKENS.taxline = {
    states: ['none', 'posted', 'zero', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx);
      var n = K.own(cached('taxStrip', function (m) {
        m.box(0, 0.026, 0, 0.5, 0.052, 0.14, 0.014);
        m.box(0, 0.058, 0, 0.4, 0.014, 0.085, 0.005);
        m.text('%', -0.15, 0.0655, 0, 0.06, { rot: [-HALF, 0, 0] });
      }), 'gold');
      return { top: 0.45, set: setter(opt, function (s) {
        n.color = s === 'zero' ? 'steel' : s === 'error' ? RED : 'gold';
        n.glowColor = s === 'error' ? RED : 'gold';
        shine(n, s === 'posted' ? 0.7 : s === 'error' ? 0.5 : 0);
      }) };
    }
  };
  TOKENS.form = {
    states: ['none', 'signed', 'error'],
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.48, T = 0.03;
      K.own(cached('formSheet', function (m) { m.box(0, T / 2, 0, W, T, D, 0.005); }), 'paper');
      K.own(cached('formInk', function (m) {
        var y = T + 0.002, i;
        m.box(0, y, -D / 2 + 0.065, W - 0.05, 0.004, 0.075, 0);
        for (i = 0; i < 3; i++) { m.box(-0.09, y, -0.07 + i * 0.07, 0.17, 0.004, 0.012, 0); m.box(0.1, y, -0.07 + i * 0.07, 0.14, 0.004, 0.04, 0); }
        m.box(-0.06, y, D / 2 - 0.05, 0.22, 0.004, 0.01, 0);
      }), opt.color || 'navy', null, null, { cast: false });
      var seal = K.own(cached('formSeal', function (m) { m.cyl(0.11, T + 0.008, D / 2 - 0.075, 0.055, 0.014, { seg: 14 }); m.tube(0.11, T + 0.017, D / 2 - 0.075, 0.04, 0.028, 0.006, { seg: 14 }); }), 'brass', null, null, { cast: false });
      /* the seal: brass when the form is signed, red when it is refused */
      return { top: 0.45, set: setter(opt, function (s) {
        var bad = s === 'error';
        seal.visible = bad || s === 'signed';
        seal.color = bad ? RED : 'brass'; seal.glowColor = bad ? RED : 'gold';
        shine(seal, bad ? 0.55 : seal.visible ? 0.3 : 0);
      }) };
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
  TOKENS.file = {
    states: TABS,
    build: function (ctx, opt) {
      opt = opt || NONE;
      var K = kit(ctx), W = 0.4, D = 0.48, T = 0.03, C = 0.11, ext = String(opt.ext == null ? 'TXT' : opt.ext).slice(0, 4);
      K.own(cached('fileCard', function (m) {
        /* a card with its far right corner folded over */
        m.at([0, T / 2, 0], [-HALF, 0, 0], function (q) { q.prism([[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2 - C], [W / 2 - C, D / 2], [-W / 2, D / 2]], T); });
        m.tri([W / 2 - C, T + 0.012, -D / 2 + C], UP, [W / 2, T + 0.002, -D / 2 + C], UP, [W / 2 - C, T + 0.002, -D / 2], UP);
      }), 'paper');
      K.own(cached('fileInk' + ext, function (m) {
        var y = T + 0.002, lens = [0.2, 0.27, 0.16, 0.24, 0.19], i;
        m.box(W / 2 - C / 2, T + 0.008, -D / 2 + C, C, 0.004, 0.012, 0);
        m.box(W / 2 - C, T + 0.008, -D / 2 + C / 2, 0.012, 0.004, C, 0);
        for (i = 0; i < 5; i++) m.box(-W / 2 + 0.05 + lens[i] / 2, y, -D / 2 + 0.15 + i * 0.045, lens[i], 0.004, 0.014, 0);
        m.text(ext, 0, y + 0.002, D / 2 - 0.08, 0.075, { rot: [-HALF, 0, 0] });
      }), opt.color || 'navy', null, null, { cast: false });
      var st = K.own(cached('fileTab', function (m) { m.box(-W / 2 + 0.03, T + 0.006, -D / 2 + 0.05, 0.035, 0.008, 0.06, 0); }), GREEN, null, null, { cast: false });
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
  TRACKS.chute = {
    lift: 0,
    build: function (ctx, pts, opt) {
      var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel');
      hops(pts).forEach(function (h) {
        if (h.turn) turn(dk, st, h.turn, h.rot[1]);
        if (h.len < 0.12) return;
        st.at(h.a, h.rot, function (m) {
          m.box(h.len / 2, -0.022, 0, h.len, 0.02, 0.56, 0.004, true);
          /* side walls fall away towards the far end, so the slide reads as a drop */
          [-1, 1].forEach(function (s) { m.at([0, -0.012, s * 0.295], ZERO, function (q) { q.prism([[0, 0], [h.len, 0], [h.len, 0.05], [0, 0.2]], 0.024); }); });
        });
        dk.at(h.a, h.rot, function (m) {
          for (var x = 0.14; x < h.len - 0.06; x += 0.13) m.box(x, -0.008, 0, 0.012, 0.008, 0.5, 0);
        });
        dk.at(h.a, [0, h.rot[1], 0], function (m) { legs(m, h.a[1], h.len, h.dir[1]); });
      });
      K.flush();
      return { tick: function () {} };
    }
  };
  TRACKS.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ================================= bed ================================= */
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
    var K = kit(ctx), dk = K.m('steelDark'), st = K.m('steel'), br = K.m('brass'), b = bounds(def), w = b.w, d = b.d, cx = b.cx, cz = b.cz;
    dk.slab(cx, -0.14, cz, w, 0.14, d, 0.3, { seg: 5, bev: 0.035 });
    /* inlaid border, corner bolts, a pad under every station */
    [-1, 1].forEach(function (s) {
      st.box(cx, 0.002, cz + s * (d / 2 - 0.17), w - 0.6, 0.006, 0.022, 0);
      st.box(cx + s * (w / 2 - 0.17), 0.002, cz, 0.022, 0.006, d - 0.6, 0);
      [-1, 1].forEach(function (q) { br.bolt(cx + s * (w / 2 - 0.17), 0.004, cz + q * (d / 2 - 0.17), 'y', 0.03); });
    });
    ((def && def.stations) || []).forEach(function (s) {
      if (!s.at) return;
      var r = s.rot || 0;
      st.at([s.at[0], 0, s.at[1]], [0, Math.abs(r) > 6.3 ? r * PI / 180 : r, 0], function (m) { m.slab(0, 0, -0.13, 1.62, 0.014, 1.4, 0.09, { bev: 0.006 }); });
    });
    /* service duct along the back edge */
    dk.box(cx, 0.03, cz - d / 2 + 0.36, w - 1.1, 0.06, 0.16, 0.012);
    for (var x = -(w - 1.5) / 2; x <= (w - 1.5) / 2 + 0.01; x += 0.8) st.box(cx + x, 0.064, cz - d / 2 + 0.36, 0.3, 0.008, 0.1, 0.002);
    K.flush();
    return { size: [+w.toFixed(2), +d.toFixed(2)], center: [+cx.toFixed(3), +cz.toFixed(3)] };
  }

  CKStage.world('taxline', { deck: DECK, bed: bed, parts: PARTS, tokens: TOKENS, tracks: TRACKS, customs: {} });
})();
