/* stage/worlds/rl.js : world "rl", a reinforcement-learning training floor around a rolling road.
   Registered with CKStage.world('rl', { deck, bed, parts, tokens, tracks, customs }). No page text here:
   every word on a machine comes from the scene (opt.label, opt.head, opt.cap).

   FRAME      Station-local, x = flow, z toward the camera, deck 0.6. Every part: size [1.6, h, 1.4],
              anchors in [-0.8, 0.6, 0], work [0, 0.6, 0], out [0.8, 0.6, 0], top as listed.
              The mechanism stands behind the line (z about -0.76), the dock carries the token.
   FURNITURE  Every part shares one build: plinth, cabinet, accent belt, side louvres, a leaning
              fascia with the engraved word (opt.label, or opt.name; 10 characters at most) and a
              glow strip, a roller dock and a status lamp. The lamp is off at rest, blue while an act
              runs, and ends green (ok), amber (warn) or red (bad). Acts are pure in k; each part has
              rest (0.6 s), idle(t) and glow(v).

   PARTS      name    h     top              tris  draws  what it is, opt keys, acts (seconds)
   sim        2.2   [0, 2.3, -0.6]   1,696  11   Simulator tower, the hub: screen with road lines, an
              ego blip and a moving lead blip, step-slot tick, roof fan (turns in idle). opt.head
              (plate, default ENV). Acts: step 1.4 (the tick steps along its slot), reset 1.6 (the tick
              runs back, frame blinks amber), crash 1.6 (bad: the lead blip closes on the ego, frame
              flashes red), evaluate 1.6 (frame holds green).
   state      1.75  [0, 1.9, -0.76]  1,802  13   State assembler: seven bars behind glass in four lit
              groups (1-3, 4, 5-6, 7 gold) and a binning disc that turns in idle. opt.head (default S).
              Acts: pack7 2.0 (seven bars rise in order), pack4 1.8 (four bars), last 1.4 (starts from
              the pack7 pose, bar 7 pulses gold), fault 1.5 (warn: bars flicker out of step, amber).
   actor      1.85  [0, 2.05, -0.76] 3,546  12   Policy network: lattice 3-5-5-4-1 in a glass case and
              an action scale -1 to +1 with a gold pointer. opt.head (default PI(S)). Acts: forward 1.6
              (wave input to output, pointer settles), brake 1.5 (pointer to the low end), smooth 1.5
              (pointer moves a little), jerk 1.5 (warn: pointer snaps to the other side), learn 1.8 (gold
              wave output to input).
   critic     1.75  [0, 1.95, -0.76] 3,776  13   Value network: a state branch and an action branch
              that join, and a Q column gauge with a gold target ring. opt.head (default Q(S A)).
              Acts: score 1.6 (wave, level rises), fit 2.0 (gold wave back through the lattice, the
              level closes on the ring), diverge 1.6 (bad: lattice blinks red, level runs to the top).
   buffer     1.7   [0, 1.95, -0.76] 1,810  10   Replay drum: rotor with fifteen paper fins and one
              gold card, fill gauge. Depth 1.46. opt.cap (engraved, default 100K), opt.fill 0.05 to 1
              (default 0.35). Acts: store 1.4 (one notch, gauge up), sample 2.0 (drum spins, gold card
              lifts out), warmup 2.0 (warn: one slow turn, gauge fills in amber), evict 1.5 (warn:
              gauge full and blinking, the card lifts out amber).
   reward     1.9   [0, 2.1, -0.76]  1,902   9   Reward dial: ticks, '-10' and '+1', green and red
              arcs, needle. Acts: high 1.4 (green arc lights), mid 1.4, low 1.4 (warn), crash 1.6
              (bad: needle swings to the red end, red arc blinks).
   noise      1.5   [0, 1.7, -0.76]  2,900   8   Noise generator: a modulated gold helix turning in a
              glass tube, spout with a lit tip. opt.head (default OU). Acts: mix 1.6 (helix speeds up,
              tip lights), fade 1.8 (amplitude shrinks), off 1.4 (helix stops, tip dark), wild 1.8
              (warn: large amplitude).
   target     1.6   [0, 1.85, -0.76] 2,198  10   Target copier: two glass columns (NET blue, target
              gold), link pipe, valve handwheel, travelling bead. opt.head (plate of the second
              column, default TARGET). Acts: soft 1.8 (valve cracks open, the gold level creeps toward
              the blue), hold 1.4 (valve shut, levels settle), drift 1.6 (warn: the NET level runs
              away from the target).

   TOKENS     card   0.30 x 0.27 x 0.17, 226 tris, 3 draws. A transition card with a fill bar in
                     quarters. States: none, s, sa, sar, full, stored (green), sampled, open (amber),
                     error (red).
              batch  0.32 x 0.24 x 0.23, 152 tris, 3 draws. A stack of cards with a band. States:
                     none, hot, error.
              grad   0.31 x 0.28 x 0.12, 80 tris, 1 draw. A gold arrow. States: none, error.

   TRACKS     belt, rail, pipe: the frames of world "systems" at deck 0.6, with opt.trim [start, end]
              to shorten a run at either end (for a run that starts at a custom anchor) and
              opt.accent or opt.color for the marks of rail and pipe. air: an arc, lift 0.9, for emits.
              Movers (arm, gantry) come from the movers kit.

   BED        Floor slab with tile seams, a painted gold border and bay corners. It reaches 1.3 (x)
              and 1.7 (z) beyond stations with `at`, 0.8 beyond waypoints, and 3.9 by 1.1 round the
              rig when the scene has custom "road".

   CUSTOM     road: a rolling-road rig 7.04 long, centred on def.road.at [x, z]. Asphalt deck with
              edge lines and scrolling centre dashes, end cowls, an outfeed tray. Two sedans built
              from lofted sections: the ego (def.road.ego, default paper) with a roof rack, a spinning
              LiDAR housing, three translucent scan fans, steerable front wheels and brake lamps; the
              lead car (def.road.lead, default navy). A gold reference path, a gap bar and an impact
              flash. Not measured on its own (the gallery lists parts only).
              Anchor: ego (the outfeed tray; in = work = out). Acts on it: scan 1.6, range 1.4,
              bump 1.4, rest. The three fans light while an act runs at ego.
              Each scenario picks what the road shows with its own key `drive` (def.road.drive is
              the default, else cruise):
                car following   cruise, follow (gap bar settles), brake (lead brakes, then the ego),
                                crash (the ego closes and hits at the step whose act is bump), sweep
                                (gap opens and closes), stall (both stop)
                steering        steer, challenge (tighter path), jerk (wheels snap), explore (wanders),
                                offtrack (drifts off the path), wild (large swings). The lead car and
                                the gap bar are hidden, the path is shown.

   BUDGET     The eight parts once each: 86 draws, 19,630 triangles. Scene senior-project on the
              study page: 141 to 156 draws, about 34,000 to 36,000 triangles. */
(function () {
  'use strict';
  if (!window.CKStage || typeof CKStage.world !== "function") return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.6;                                    // the one deck height of this world (as taxline and ledger)
  /* lamp colours: a lit lamp is its own light, so these are not page tokens */
  var OK = '#2fd27c', BAD = '#ff4b3e', WARN = '#ffb224', LIT = 'signal', INK = '#0b1422', OFF = '#27303c';
  var GEO = null;
  function use(ctx) { GEO = ctx.geo || (ctx.S && ctx.S.geo) || window.SAP3D.geo; }

  /* ==========================================================================
     KIT · shapes are merged into one geometry per finish, so a part costs one
     draw call per finish plus one per moving piece. Housings carry real
     chamfers with blended normals; no drafted edge lines are emitted.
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
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ss(x) { x = c01(x); return x * x * (3 - 2 * x); }
  function ramp(k, a, b) { return c01((k - a) / (b - a)); }           // linear 0..1 between a and b
  function ease(k, a, b) { return ss((k - a) / (b - a)); }            // smooth 0..1 between a and b
  function bump(k, a, b, c, d) { return ease(k, a, b) * (1 - ease(k, c, d)); }   // up, hold, down
  function frac(x) { return x - Math.floor(x); }
  function blink(k, n) { return frac(k * n) < 0.5 ? 1 : 0.25; }
  function lit(n, color, v) { n.color = color; n.glowColor = color; n.glow = n.glowTo = v; }
  /* a point given in a frame that is tilted about x by T at the origin o */
  function tilt(o, T, x, y, z) { return [o[0] + x, o[1] + y * Math.cos(T) - z * Math.sin(T), o[2] + y * Math.sin(T) + z * Math.cos(T)]; }

  /* one triangle; the winding follows the normals */
  function T3(t, a, b, c, na, nb, nc) {
    nb = nb || na; nc = nc || na;
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * gx + gy * gy + gz * gz < 1e-16) return;
    if (gx * (na[0] + nb[0] + nc[0]) + gy * (na[1] + nb[1] + nc[1]) + gz * (na[2] + nb[2] + nc[2]) >= 0)
      t.push(a[0], a[1], a[2], na[0], na[1], na[2], b[0], b[1], b[2], nb[0], nb[1], nb[2], c[0], c[1], c[2], nc[0], nc[1], nc[2]);
    else t.push(a[0], a[1], a[2], na[0], na[1], na[2], c[0], c[1], c[2], nc[0], nc[1], nc[2], b[0], b[1], b[2], nb[0], nb[1], nb[2]);
  }
  function Q4(t, a, b, c, d, na, nb, nc, nd) { T3(t, a, b, c, na, nb || na, nc || na); T3(t, a, c, d, na, nc || na, nd || na); }
  function mk(t) {
    var r = 0, i, d;
    for (i = 0; i < t.length; i += 6) { d = t[i] * t[i] + t[i + 1] * t[i + 1] + t[i + 2] * t[i + 2]; if (d > r) r = d; }
    return { tri: new Float32Array(t), edge: new Float32Array(0), r: Math.sqrt(r) };
  }

  /* box with every edge chamfered by c; the chamfers blend the two face normals */
  function cbox(w, h, d, c) {
    var t = [], H = [w / 2, h / 2, d / 2], SG = [-1, 1], a, b2, c2, i, j, k;
    c = Math.min(c, H[0] * 0.8, H[1] * 0.8, H[2] * 0.8);
    function V(full, s) { return [s[0] * (H[0] - (full === 0 ? 0 : c)), s[1] * (H[1] - (full === 1 ? 0 : c)), s[2] * (H[2] - (full === 2 ? 0 : c))]; }
    function S3(ax, sa, bx, sb, cx, sc) { var s = [0, 0, 0]; s[ax] = sa; s[bx] = sb; s[cx] = sc; return s; }
    function N1(ax, s) { var n = [0, 0, 0]; n[ax] = s; return n; }
    for (a = 0; a < 3; a++) {
      b2 = (a + 1) % 3; c2 = (a + 2) % 3;
      for (i = 0; i < 2; i++) {
        Q4(t, V(a, S3(a, SG[i], b2, 1, c2, 1)), V(a, S3(a, SG[i], b2, -1, c2, 1)), V(a, S3(a, SG[i], b2, -1, c2, -1)), V(a, S3(a, SG[i], b2, 1, c2, -1)), N1(a, SG[i]));
        for (j = 0; j < 2; j++) {
          var p = S3(a, SG[i], b2, SG[j], c2, 1), q = S3(a, SG[i], b2, SG[j], c2, -1), na = N1(a, SG[i]), nb = N1(b2, SG[j]);
          Q4(t, V(a, p), V(a, q), V(b2, q), V(b2, p), na, na, nb, nb);
        }
      }
    }
    for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) for (k = 0; k < 2; k++) {
      var s = [SG[i], SG[j], SG[k]];
      T3(t, V(0, s), V(1, s), V(2, s), [s[0], 0, 0], [0, s[1], 0], [0, 0, s[2]]);
    }
    return { tri: t };
  }
  /* a flat rectangle facing +z: decals, slots, lamps, font pixels */
  function quadG(w, h) {
    var x = w / 2, y = h / 2;
    return { tri: [-x, -y, 0, 0, 0, 1, x, -y, 0, 0, 0, 1, x, y, 0, 0, 0, 1, -x, -y, 0, 0, 0, 1, x, y, 0, 0, 0, 1, -x, y, 0, 0, 0, 1] };
  }
  /* surface of revolution about y. prof = [[r, y], ...] traced bottom to top on the outside */
  function lathe(prof, seg, smooth) {
    var t = [], n = seg || 16, m = prof.length, cs = [], sn = [], bn = [], pn = [], i, j, a;
    for (i = 0; i <= n; i++) { a = i / n * TAU; cs.push(Math.cos(a)); sn.push(Math.sin(a)); }
    for (j = 0; j < m - 1; j++) {
      var dr = prof[j + 1][0] - prof[j][0], dy = prof[j + 1][1] - prof[j][1], l = Math.sqrt(dr * dr + dy * dy) || 1;
      bn.push([dy / l, -dr / l]);
    }
    for (j = 0; j < m; j++) {
      var p = bn[Math.max(0, j - 1)], q = bn[Math.min(m - 2, j)], sx = p[0] + q[0], sy = p[1] + q[1], sl = Math.sqrt(sx * sx + sy * sy) || 1;
      pn.push([sx / sl, sy / sl]);
    }
    for (j = 0; j < m - 1; j++) {
      var r0 = prof[j][0], y0 = prof[j][1], r1 = prof[j + 1][0], y1 = prof[j + 1][1], na = smooth ? pn[j] : bn[j], nb = smooth ? pn[j + 1] : bn[j];
      for (i = 0; i < n; i++) {
        Q4(t, [r0 * cs[i], y0, r0 * sn[i]], [r1 * cs[i], y1, r1 * sn[i]], [r1 * cs[i + 1], y1, r1 * sn[i + 1]], [r0 * cs[i + 1], y0, r0 * sn[i + 1]],
          [na[0] * cs[i], na[1], na[0] * sn[i]], [nb[0] * cs[i], nb[1], nb[0] * sn[i]], [nb[0] * cs[i + 1], nb[1], nb[0] * sn[i + 1]], [na[0] * cs[i + 1], na[1], na[0] * sn[i + 1]]);
      }
    }
    return { tri: t };
  }
  /* round tube along a polyline (parallel transport frame) */
  function tube(pts, r, seg) {
    var t = [], n = seg || 8, rings = [], u = null, i, j;
    for (i = 0; i < pts.length; i++) {
      var p = pts[i], a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], tg = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), d, v, ring = [];
      if (!u) { u = cross([0, 1, 0], tg); if (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] < 0.01) u = cross([1, 0, 0], tg); }
      else { d = u[0] * tg[0] + u[1] * tg[1] + u[2] * tg[2]; u = [u[0] - tg[0] * d, u[1] - tg[1] * d, u[2] - tg[2] * d]; }
      u = unit(u); v = cross(tg, u);
      for (j = 0; j <= n; j++) {
        var an = j / n * TAU, ca = Math.cos(an), sa = Math.sin(an), nn = [u[0] * ca + v[0] * sa, u[1] * ca + v[1] * sa, u[2] * ca + v[2] * sa];
        ring.push([[p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r], nn]);
      }
      rings.push(ring);
    }
    for (i = 0; i < rings.length - 1; i++) for (j = 0; j < n; j++) {
      var A = rings[i][j], B = rings[i + 1][j], C = rings[i + 1][j + 1], D = rings[i][j + 1];
      Q4(t, A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]);
    }
    return { tri: t };
  }

  /* 5 x 7 plate lettering, one number per row (bit 4 = left column) */
  var FONT = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
    E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
    4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
    8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    '/': [1, 1, 2, 4, 8, 16, 16], '-': [0, 0, 0, 31, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], '+': [0, 4, 4, 31, 4, 4, 0],
    ':': [0, 12, 12, 0, 12, 12, 0], '_': [0, 0, 0, 0, 0, 0, 31], '&': [12, 18, 20, 8, 21, 18, 13], '%': [24, 25, 2, 4, 8, 19, 3],
    '#': [10, 10, 31, 10, 31, 10, 10], '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2], '=': [0, 0, 31, 0, 31, 0, 0],
    '*': [0, 4, 21, 14, 21, 4, 0], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8]
  };

  function Bag() { this.k = {}; this.m = null; }
  var bp = Bag.prototype;
  /* add a geometry to the finish `key`, placed at x y z and turned by rx ry rz */
  bp.put = function (key, g, x, y, z, rx, ry, rz) {
    var m = trs([x || 0, y || 0, z || 0], [rx || 0, ry || 0, rz || 0]);
    if (this.m) m = mul(this.m, m);
    var o = this.k[key] || (this.k[key] = []), t = g.tri, i, px, py, pz;
    for (i = 0; i < t.length; i += 6) {
      px = t[i]; py = t[i + 1]; pz = t[i + 2];
      o.push(m[0] * px + m[4] * py + m[8] * pz + m[12], m[1] * px + m[5] * py + m[9] * pz + m[13], m[2] * px + m[6] * py + m[10] * pz + m[14]);
      px = t[i + 3]; py = t[i + 4]; pz = t[i + 5];
      o.push(m[0] * px + m[4] * py + m[8] * pz, m[1] * px + m[5] * py + m[9] * pz, m[2] * px + m[6] * py + m[10] * pz);
    }
    return this;
  };
  bp.at = function (x, y, z, rx, ry, rz, fn) {
    var prev = this.m, loc = trs([x, y, z], [rx, ry, rz]);
    this.m = prev ? mul(prev, loc) : loc;
    fn(this);
    this.m = prev;
    return this;
  };
  bp.box = function (key, w, h, d, x, y, z, rx, ry, rz) { return this.put(key, GEO.box(w, h, d), x, y, z, rx, ry, rz); };
  bp.cb = function (key, w, h, d, c, x, y, z, rx, ry, rz) { return this.put(key, cbox(w, h, d, c), x, y, z, rx, ry, rz); };
  bp.cyl = function (key, r, h, seg, x, y, z, rx, ry, rz) { return this.put(key, GEO.cyl(r, h, seg), x, y, z, rx, ry, rz); };
  bp.ring = function (key, ro, ri, h, seg, x, y, z, rx, ry, rz) { return this.put(key, GEO.ring(ro, ri, h, seg), x, y, z, rx, ry, rz); };
  bp.ext = function (key, pts, depth, x, y, z, rx, ry, rz) { return this.put(key, GEO.extrude(pts, depth), x, y, z, rx, ry, rz); };
  bp.fr = function (key, wb, db, wt, dt, h, x, y, z, rx, ry, rz) { return this.put(key, GEO.frustum(wb, db, wt, dt, h), x, y, z, rx, ry, rz); };
  bp.lathe = function (key, prof, seg, x, y, z, rx, ry, rz, smooth) { return this.put(key, lathe(prof, seg, smooth), x, y, z, rx, ry, rz); };
  bp.tube = function (key, pts, r, seg) { return this.put(key, tube(pts, r, seg), 0, 0, 0); };
  bp.q = function (key, w, h, x, y, z, rx, ry, rz) { return this.put(key, quadG(w, h), x, y, z, rx, ry, rz); };
  /* plate lettering centred on cx cy in the plane z, fitted into maxW x maxH */
  bp.text = function (key, str, cx, cy, z, maxW, maxH) {
    str = String(str == null ? '' : str).toUpperCase().slice(0, 12);
    var n = str.length, i, r, c, row, run, gl;
    if (!n) return this;
    var cols = n * 6 - 1, px = Math.min(maxW / cols, maxH / 7), x0 = cx - cols * px / 2, y0 = cy + 3.5 * px;
    for (i = 0; i < n; i++) {
      gl = FONT[str.charAt(i)];
      if (!gl) continue;
      for (r = 0; r < 7; r++) {
        row = gl[r]; c = 0;
        while (c < 5) {
          if (row & (16 >> c)) {
            run = c;
            while (c < 5 && (row & (16 >> c))) c++;
            this.q(key, (c - run) * px, px, x0 + (i * 6 + (run + c) / 2) * px, y0 - (r + 0.5) * px, z);
          } else c++;
        }
      }
    }
    return this;
  };
  /* one node from the finish `key` */
  bp.node = function (ctx, key, color, o) {
    var t = this.k[key];
    if (!t || !t.length) return null;
    o = o || {};
    o.parent = o.parent || ctx.root; o.color = color; o.edge = false; o.cast = !!o.cast;
    return ctx.view.add(mk(t), o);
  };
  /* the standing finishes of a part: s steel · d graphite · n accent · k black glass · p paper · l lit · g glass ·
     e the light band that glow(v) switches on (hidden until then) */
  bp.nodes = function (ctx, accent) {
    return {
      s: this.node(ctx, 's', 'steel', { cast: true, metal: 0.32, rough: 0.4 }),
      d: this.node(ctx, 'd', 'steelDark', { cast: true }),
      n: this.node(ctx, 'n', accent || 'navy', {}),
      k: this.node(ctx, 'k', INK, { metal: 0, rough: 0.22 }),
      p: this.node(ctx, 'p', 'paper', {}),
      l: this.node(ctx, 'l', LIT, {}),
      g: this.node(ctx, 'g', 'accentSoft', { alpha: 0.2, metal: 0, rough: 0.08 }),
      e: this.node(ctx, 'e', 'gold', { metal: 0, rough: 0.5, visible: false })
    };
  };
  /* a moving piece: its own small bag with one finish */
  function piece(ctx, color, o, fn) { var b = new Bag(); fn(b); return b.node(ctx, 'x', color, o || {}); }
  /* geometry that every instance shares (tokens, iris blades): built once per page */
  var SHARED = {};
  function shared(key, fn) {
    var g = SHARED[key], b, k;
    if (!g) { b = new Bag(); fn(b); g = SHARED[key] = {}; for (k in b.k) g[k] = mk(b.k[k]); }
    return g;
  }

  /* SAP3D draws nothing at all while no visible mesh carries drafted edges: its two edge passes then leave
     vertex arrays enabled without a buffer, and every draw call of the frame is refused. One speck with a
     bevel edge, buried in solid metal, keeps a floor of this world drawing. One per view is enough. */
  var KEEP = typeof WeakMap === 'function' ? new WeakMap() : null;
  function keep(ctx, at) {
    var v = ctx.view, n = KEEP && KEEP.get(v);
    if (n && (!v.nodes || v.nodes.indexOf(n) >= 0)) return;
    n = v.add(GEO.box(0.006, 0.006, 0.006), { parent: ctx.root, pos: at, color: 'steelDark', cast: false });
    if (KEEP) KEEP.set(v, n);
  }

  /* ---- part scaffolding ---- */
  function begin(ctx, solid) { use(ctx); keep(ctx, solid); return new Bag(); }
  function phaseOf(ctx) { var p = ctx.root && ctx.root.pos; return p ? frac(p[0] * 0.371 + p[2] * 0.217) : 0; }
  function accOf(opt) { return opt.accent || opt.color || 'navy'; }
  function io(top, work) { return { 'in': [-0.8, DECK, 0], work: work || [0, DECK, 0], out: [0.8, DECK, 0], top: top }; }
  /* glow(v): the dock lips and the frame on the floor light up, the accent warms */
  function glowOf(N) {
    return function (v) {
      v = c01(v);
      var e = N.e;
      if (e) { e.visible = v > 0.012; e.alpha = Math.min(1, v * 1.6); e.glow = e.glowTo = v * 1.7; }
      if (N.n) N.n.glow = N.n.glowTo = v * 0.5;
    };
  }
  function breathe(N, t, ph) { if (N.l) N.l.glow = N.l.glowTo = 0.2 + 0.16 * Math.sin(t * 1.7 + ph * TAU); }

  /* ---- shared furniture ---- */
  /* the short dock every station carries on the token line: plate top at DECK. legs: 0 none, [x...] or auto */
  function dock(b, x0, x1, legs) {
    var L = x1 - x0, cx = (x0 + x1) / 2, h = DECK - 0.048, xs = legs, i, x;
    b.cb('d', L, 0.046, 0.44, 0.012, cx, DECK - 0.025, 0);
    b.cb('s', L, 0.04, 0.03, 0.008, cx, DECK - 0.004, 0.225);
    b.cb('s', L, 0.04, 0.03, 0.008, cx, DECK - 0.004, -0.225);
    b.box('e', L - 0.016, 0.046, 0.037, cx, DECK - 0.004, 0.225);
    b.box('e', L - 0.016, 0.046, 0.037, cx, DECK - 0.004, -0.225);
    if (xs === 0) return;
    if (!xs) xs = L < 0.9 ? [cx] : [x0 + 0.14, x1 - 0.14];
    for (i = 0; i < xs.length; i++) {
      x = xs[i];
      b.box('d', 0.04, h, 0.04, x, h / 2, 0.17); b.box('d', 0.04, h, 0.04, x, h / 2, -0.17);
      b.box('d', 0.028, 0.028, 0.34, x, 0.2, 0);
      b.cyl('d', 0.044, 0.014, 8, x, 0.007, 0.17); b.cyl('d', 0.044, 0.014, 8, x, 0.007, -0.17);
    }
  }
  /* the light frame on the floor round a station (part of the glow band) */
  function bay(b, z0, z1) {
    var w = 0.05, zc = (z0 + z1) / 2, d = z1 - z0;
    b.box('e', 1.6, 0.012, w, 0, 0.008, z0 + w / 2); b.box('e', 1.6, 0.012, w, 0, 0.008, z1 - w / 2);
    b.box('e', w, 0.012, d - 2 * w, -0.775, 0.008, zc); b.box('e', w, 0.012, d - 2 * w, 0.775, 0.008, zc);
  }
  /* a name plate facing +z: graphite plate, bright lettering */
  function plate(b, str, cx, cy, z, w, h) {
    b.cb('d', w, h, 0.016, 0.004, cx, cy, z);
    b.text('s', str, cx, cy, z + 0.011, w * 0.86, h * 0.58);
  }
  function dome(b, key, r, x, y, z, rx, ry, rz) { b.lathe(key, [[r, 0], [r, r * 0.35], [r * 0.74, r * 0.86], [0, r * 1.08]], 12, x, y, z, rx, ry, rz, true); }
  function hex(b, key, r, h, x, y, z, rx, ry, rz) { b.lathe(key, [[r, 0], [r, h], [0, h]], 6, x, y, z, rx, ry, rz); }

  var P = {}, T = {}, TR = {}, C = {};
  var ASPH = '#20242b', TYRE = '#14171b', DIMRED = '#5a1512';
  var ZM = -0.76;                    // where the mechanism stands, behind the product line
  var FT = -0.62;                    // lean of the fascia that carries the name plate and the lamp
  var D2R = PI / 180;

  /* ---- what every machine shares: plinth, cabinet, leaning fascia with the engraved word, dock, bay ---- */
  function mach(ctx, word) {
    var b = begin(ctx, [0, 0.3, -0.67]), sx, j;
    b.cb('d', 1.3, 0.07, 0.74, 0.012, 0, 0.035, -0.67);
    b.cb('s', 1.22, 0.47, 0.66, 0.022, 0, 0.305, -0.67);
    b.box('n', 1.226, 0.028, 0.666, 0, 0.47, -0.67);
    for (sx = -1; sx <= 1; sx += 2) for (j = 0; j < 4; j++) b.q('d', 0.36, 0.02, sx * 0.612, 0.17 + j * 0.05, -0.67, 0, sx * HALF, 0);
    b.at(0, 0.54, -0.36, FT, 0, 0, function () {
      b.cb('d', 1.0, 0.2, 0.03, 0.006, 0, 0.1, 0);
      if (word) b.text('s', word, -0.07, 0.1, 0.0165, 0.7, 0.095);
      b.cyl('s', 0.047, 0.02, 14, 0.41, 0.1, 0.02, HALF, 0, 0);
      b.box('e', 0.98, 0.016, 0.012, 0, 0.196, 0.012);
    });
    b.cb('d', 0.5, 0.05, 0.1, 0.012, 0, DECK - 0.03, -0.275);
    dock(b, -0.8, 0.8);
    bay(b, -1.06, 0.3);
    return b;
  }
  function word(opt, dflt) { var w = opt.label != null ? opt.label : opt.name != null ? opt.name : dflt; return String(w).slice(0, 10); }
  function fin(ctx, b, opt) {
    var N = b.nodes(ctx, accOf(opt));
    N.lamp = piece(ctx, OFF, { pos: tilt([0, 0.54, -0.36], FT, 0.41, 0.1, 0.03), rot: [HALF + FT, 0, 0] }, function (q) { dome(q, 'x', 0.037, 0, 0, 0); });
    return N;
  }
  /* the status lamp: off at rest, blue while an act runs (an exception act blinks in its colour), then green, amber or red */
  function lamp(N, kind, k) {
    var c = kind === 'bad' ? BAD : kind === 'warn' ? WARN : OK;
    if (k <= 0) lit(N.lamp, OFF, 0);
    else if (k < 1) lit(N.lamp, kind === 'ok' ? LIT : c, kind === 'ok' ? 0.9 : 0.3 + blink(k, 5));
    else lit(N.lamp, c, 1.1);
  }
  function act(dur, kind, N, reset, fn) { return { dur: dur, run: function (k) { reset(); lamp(N, kind, k); if (k > 0) fn(k >= 1 ? 1 : k); } }; }
  function rest(N, reset) { return { dur: 0.6, run: function () { reset(); lamp(N, 'ok', 0); } }; }
  var BAYZ = [-1.06, 0.3];

  /* ============================== PARTS ============================== */

  /* ---- sim: the simulator tower (the hub) ---- */
  P.sim = { size: [1.6, 2.2, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'SIMULATOR')), Y = 1.5, ZF = -0.53, zs = ZF + 0.0275, i;
    b.cb('s', 1.06, 1.42, 0.46, 0.024, 0, 1.25, ZM);
    b.cb('n', 1.08, 0.035, 0.48, 0.012, 0, 1.977, ZM);
    b.cb('d', 0.94, 0.68, 0.03, 0.01, 0, Y, ZF + 0.004);
    b.box('k', 0.86, 0.6, 0.012, 0, Y, ZF + 0.02);
    b.q('l', 0.8, 0.012, 0, Y + 0.13, zs); b.q('l', 0.8, 0.012, 0, Y - 0.13, zs);            // the road on the screen
    for (i = 0; i < 6; i++) b.q('s', 0.07, 0.008, -0.35 + i * 0.14, Y, zs);
    b.q('l', 0.12, 0.06, -0.2, Y - 0.065, zs);                                               // the ego blip
    for (i = 0; i < 12; i++) b.q('d', 0.045, 0.03, -0.33 + i * 0.06, 1.1, ZF + 0.001);       // simulation step slots
    plate(b, opt.head || 'ENV', 0, 1.875, ZF, 0.7, 0.11);
    for (i = 0; i < 5; i++) b.q('d', 0.7, 0.018, 0, 0.68 + i * 0.045, ZF + 0.001);
    b.ring('s', 0.2, 0.165, 0.03, 24, 0, 2.01, ZM); b.cyl('d', 0.165, 0.006, 24, 0, 1.998, ZM);
    b.box('s', 0.39, 0.008, 0.014, 0, 2.028, ZM); b.box('s', 0.014, 0.008, 0.39, 0, 2.028, ZM);
    var N = fin(ctx, b, opt);
    var fan = piece(ctx, 'steel', { pos: [0, 2.012, ZM] }, function (q) {
      for (var f = 0; f < 5; f++) q.box('x', 0.115, 0.006, 0.056, 0.092 * Math.cos(f * TAU / 5), 0, -0.092 * Math.sin(f * TAU / 5), 0.42, f * TAU / 5, 0);
      q.cyl('x', 0.036, 0.02, 10, 0, 0, 0);
    });
    var lead = piece(ctx, 'gold', { pos: [0.12, Y - 0.065, zs + 0.001] }, function (q) { q.q('x', 0.12, 0.06, 0, 0, 0); });
    var frame = piece(ctx, LIT, { pos: [0, Y, ZF + 0.024] }, function (q) {
      q.box('x', 0.9, 0.016, 0.012, 0, 0.308, 0); q.box('x', 0.9, 0.016, 0.012, 0, -0.308, 0);
      q.box('x', 0.016, 0.6, 0.012, -0.442, 0, 0); q.box('x', 0.016, 0.6, 0.012, 0.442, 0, 0);
    });
    var tick = piece(ctx, LIT, { pos: [-0.33, 1.1, ZF + 0.004] }, function (q) { q.q('x', 0.045, 0.03, 0, 0, 0); });
    var st = { free: 1, boost: 0 }, ph = phaseOf(ctx);
    lead.glow = lead.glowTo = 0.6; tick.glow = tick.glowTo = 0.9;
    function reset() { st.free = 1; st.boost = 0; lead.pos[0] = 0.12; lit(frame, LIT, 0.25); tick.pos[0] = -0.33; }
    function idle(t) {
      fan.rot[1] = -(t * 2.4 + st.boost);
      if (st.free) { lead.pos[0] = 0.12 + 0.03 * Math.sin(t * 0.8 + ph * TAU); tick.pos[0] = -0.33 + 0.06 * (Math.floor(t * 1.5) % 12); }
    }
    var acts = {
      rest: rest(N, reset),
      step: act(1.4, 'ok', N, reset, function (k) {
        st.free = 0; st.boost = ss(k) * TAU * 2;
        tick.pos[0] = -0.33 + 0.06 * Math.min(11, Math.floor(k * 12));
        lead.pos[0] = 0.12 + 0.05 * Math.sin(k * PI);
        lit(frame, k < 1 ? LIT : OK, k < 1 ? 0.4 + 0.9 * bump(k, 0, 0.15, 0.6, 1) : 0.9);
      }),
      reset: act(1.6, 'ok', N, reset, function (k) {
        st.free = 0;
        tick.pos[0] = -0.33 + 0.66 * (1 - ease(k, 0, 0.7));
        lead.pos[0] = 0.12 + 0.2 * bump(k, 0, 0.3, 0.55, 0.9);
        lit(frame, k < 1 ? WARN : LIT, k < 1 ? 0.5 + 0.5 * blink(k, 4) : 0.5);
      }),
      crash: act(1.6, 'bad', N, reset, function (k) {
        st.free = 0;
        lead.pos[0] = 0.12 - 0.2 * ease(k, 0, 0.45);
        lit(frame, k < 0.45 ? LIT : BAD, k < 0.45 ? 0.4 : k < 1 ? 0.4 + 0.9 * blink(k, 6) : 1.3);
      }),
      evaluate: act(1.6, 'ok', N, reset, function (k) {
        st.free = 0;
        tick.pos[0] = -0.33 + 0.06 * Math.min(11, Math.floor(k * 12));
        lit(frame, OK, 0.5 + 0.4 * ease(k, 0, 0.3));
      })
    };
    reset(); idle(0);
    return { anchors: io([0, 2.3, -0.6]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- state: the state assembler, sensor bins become a state vector ---- */
  P.state = { size: [1.6, 1.75, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'STATE')), HS = [0.62, 0.4, 0.5, 0.3, 0.7, 0.24, 0.55], GR = [0, 0, 0, 1, 2, 2, 3], XS = [], i;
    for (i = 0; i < 7; i++) XS.push(-0.42 + i * 0.14);
    b.cb('d', 1.12, 0.06, 0.4, 0.012, 0, 0.57, ZM);
    b.cb('s', 1.12, 0.98, 0.07, 0.014, 0, 1.09, -0.955);
    for (i = 0; i < 7; i++) { b.box('k', 0.1, 0.84, 0.012, XS[i], 1.04, -0.914); b.q('s', 0.05, 0.012, XS[i], 0.585, ZM + 0.201); }
    b.box('g', 1.06, 0.86, 0.3, 0, 1.03, ZM + 0.02);
    b.box('d', 0.03, 0.9, 0.03, -0.535, 1.05, -0.585); b.box('d', 0.03, 0.9, 0.03, 0.535, 1.05, -0.585);
    b.cb('s', 1.12, 0.06, 0.42, 0.014, 0, 1.52, ZM);
    b.ring('d', 0.2, 0.17, 0.05, 24, -0.3, 1.575, ZM);
    for (i = 0; i < 3; i++) b.q('l', 0.1, 0.03, 0.12 + i * 0.16, 1.52, ZM + 0.2105);
    b.cb('d', 0.5, 0.05, 0.16, 0.01, 0.28, 1.575, ZM); b.text('s', opt.head || 'S', 0.28, 1.575, ZM + 0.081, 0.44, 0.032);
    var N = fin(ctx, b, opt), bars = [], st = { free: 1 };
    function grp(g) {
      return piece(ctx, g === 3 ? 'gold' : LIT, { pos: [0, 0.6, ZM - 0.04] }, function (q) { for (var j = 0; j < 7; j++) if (GR[j] === g) q.cb('x', 0.09, HS[j], 0.09, 0.01, XS[j], HS[j] / 2, 0); });
    }
    for (i = 0; i < 4; i++) bars.push(grp(i));
    var disc = piece(ctx, 'steel', { pos: [-0.3, 1.585, ZM] }, function (q) {
      q.cyl('x', 0.16, 0.02, 20, 0, 0, 0);
      for (var j = 0; j < 3; j++) q.box('x', 0.15, 0.024, 0.03, 0.08 * Math.cos(j * TAU / 3), 0.014, -0.08 * Math.sin(j * TAU / 3), 0, j * TAU / 3, 0);
      q.cyl('x', 0.035, 0.05, 10, 0, 0.02, 0);
    });
    function rise(g, e, c) { bars[g].scale[1] = 0.05 + 0.95 * e; lit(bars[g], c || (g === 3 ? 'gold' : LIT), 0.25 + 0.6 * e); }
    function reset() { st.free = 1; for (var g = 0; g < 4; g++) rise(g, 0); }
    var acts = {
      rest: rest(N, reset),
      pack7: act(2.0, 'ok', N, reset, function (k) { rise(0, ease(k, 0, 0.28)); rise(1, ease(k, 0.22, 0.45)); rise(2, ease(k, 0.4, 0.68)); rise(3, ease(k, 0.62, 0.9)); }),
      pack4: act(1.8, 'ok', N, reset, function (k) { rise(0, ease(k, 0, 0.4)); rise(1, ease(k, 0.35, 0.75)); }),
      last: act(1.4, 'ok', N, reset, function (k) {
        for (var g = 0; g < 4; g++) rise(g, 1);
        var e = bump(k, 0, 0.3, 0.55, 1);
        bars[3].scale[1] = 1 + 0.22 * e; lit(bars[3], 'gold', 1 + 0.8 * e);
      }),
      fault: act(1.5, 'warn', N, reset, function (k) { for (var g = 0; g < 4; g++) rise(g, 0.25 + 0.45 * Math.abs(Math.sin(k * TAU * 3 + g * 1.3)), WARN); })
    };
    reset();
    return { anchors: io([0, 1.9, ZM]), acts: acts, idle: function (t) { disc.rot[1] = t * 1.2; }, glow: glowOf(N) };
  } };

  /* ---- a lattice of nodes in a glass case: the two networks share it ---- */
  function netcase(b, title) {
    b.cb('d', 1.18, 0.05, 0.38, 0.012, 0, 0.565, ZM);
    b.cb('s', 1.18, 0.07, 0.38, 0.014, 0, 1.585, ZM);
    b.box('g', 1.12, 0.97, 0.3, 0, 1.065, ZM);
    for (var sx = -1; sx <= 1; sx += 2) { b.box('d', 0.028, 0.97, 0.028, sx * 0.56, 1.065, ZM + 0.15); b.box('d', 0.028, 0.97, 0.028, sx * 0.56, 1.065, ZM - 0.15); }
    b.box('k', 1.14, 0.97, 0.012, 0, 1.065, ZM - 0.16);
    plate(b, title, -0.32, 1.585, ZM + 0.19, 0.44, 0.06);
  }
  function ys(n) { var o = [], i; for (i = 0; i < n; i++) o.push(1.065 + (i - (n - 1) / 2) * 0.165); return o; }
  function links(b, cols, mask) {
    var c, i, j, x0, y0, x1, y1, dx, dy;
    for (c = 0; c + 1 < cols.length; c++) for (i = 0; i < cols[c][1].length; i++) for (j = 0; j < cols[c + 1][1].length; j++) {
      if (mask && !mask(c, i, j)) continue;
      x0 = cols[c][0]; y0 = cols[c][1][i]; x1 = cols[c + 1][0]; y1 = cols[c + 1][1][j]; dx = x1 - x0; dy = y1 - y0;
      b.box('d', Math.sqrt(dx * dx + dy * dy), 0.007, 0.007, (x0 + x1) / 2, (y0 + y1) / 2, ZM, 0, 0, Math.atan2(dy, dx));
    }
  }
  function layers(ctx, cols) {
    var out = [], c;
    function one(a, z) { return piece(ctx, LIT, {}, function (q) { for (var k = a; k <= z; k++) for (var i = 0; i < cols[k][1].length; i++) q.put('x', GEO.sphere(0.05, 7), cols[k][0], cols[k][1][i], ZM); }); }
    for (c = 0; c < cols.length - 2; c++) out.push(one(c, c));
    out.push(one(cols.length - 2, cols.length - 1));
    return out;
  }
  /* a wave of activation through the layers between k = a and k = z; rev runs it output to input */
  function wave(L, k, a, z, col, rev) {
    var n = L.length, c, i, s, e;
    for (c = 0; c < n; c++) {
      i = rev ? n - 1 - c : c; s = a + (z - a) * 0.72 * i / (n - 1);
      e = bump(k, s, s + (z - a) * 0.1, s + (z - a) * 0.18, s + (z - a) * 0.28);
      lit(L[c], col, k >= 1 ? 0.5 : 0.12 + 1.4 * e);
    }
  }

  /* ---- actor: the policy network, state in, one continuous action out ---- */
  P.actor = { size: [1.6, 1.85, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'ACTOR')), cols = [[-0.42, ys(3)], [-0.21, ys(5)], [0, ys(5)], [0.21, ys(4)], [0.42, ys(1)]], i;
    netcase(b, opt.head || 'PI(S)');
    links(b, cols);
    b.cb('d', 0.92, 0.13, 0.05, 0.008, 0, 1.685, ZM + 0.1);                                  // the action scale, -1 to +1
    b.q('k', 0.8, 0.05, 0, 1.67, ZM + 0.126);
    for (i = 0; i < 9; i++) b.q('s', 0.008, i % 4 ? 0.02 : 0.04, -0.36 + i * 0.09, 1.67, ZM + 0.127);
    b.text('s', '-1', -0.39, 1.725, ZM + 0.126, 0.07, 0.028); b.text('s', '+1', 0.39, 1.725, ZM + 0.126, 0.07, 0.028);
    var N = fin(ctx, b, opt), L = layers(ctx, cols), st = { free: 1 };
    var ptr = piece(ctx, 'gold', { pos: [0, 1.67, ZM + 0.145] }, function (q) { q.cb('x', 0.03, 0.15, 0.05, 0.006, 0, 0, 0); });
    ptr.glow = ptr.glowTo = 0.5;
    function val(v) { ptr.pos[0] = clamp(v, -1, 1) * 0.36; }
    function reset() { st.free = 1; val(0); for (var c = 0; c < L.length; c++) lit(L[c], LIT, 0.12); }
    var acts = {
      rest: rest(N, reset),
      forward: act(1.6, 'ok', N, reset, function (k) { st.free = 0; wave(L, k, 0, 0.8, LIT); val(0.3 * ease(k, 0.6, 0.95)); }),
      brake: act(1.5, 'ok', N, reset, function (k) { st.free = 0; wave(L, k, 0, 0.75, LIT); val(-0.55 * ease(k, 0.5, 0.95)); }),
      smooth: act(1.5, 'ok', N, reset, function (k) { st.free = 0; wave(L, k, 0, 0.75, LIT); val(0.3 + 0.12 * ease(k, 0.4, 0.95)); }),
      jerk: act(1.5, 'warn', N, reset, function (k) {
        st.free = 0; wave(L, k, 0, 0.6, WARN);
        val(0.3 - 1.0 * ease(k, 0.35, 0.5) + (k > 0.5 ? 0.1 * Math.sin(k * 40) * (1 - k) : 0));
      }),
      learn: act(1.8, 'ok', N, reset, function (k) { st.free = 0; wave(L, k, 0, 0.9, k < 1 ? 'gold' : LIT, true); val(0.3); })
    };
    reset();
    return { anchors: io([0, 2.05, ZM]), acts: acts, glow: glowOf(N), idle: function (t) {
      if (st.free) for (var c = 0; c < L.length; c++) L[c].glow = L[c].glowTo = 0.14 + 0.1 * Math.sin(t * 1.3 + c * 1.1);
    } };
  } };

  /* ---- critic: the value network, a state branch and an action branch, one Q out ---- */
  P.critic = { size: [1.6, 1.75, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'CRITIC')), QX = 0.7, Q0 = 0.6, QH = 0.96;
    var cols = [[-0.42, [1.395, 1.23, 1.065, 0.735]], [-0.21, [1.395, 1.23, 1.065, 0.82, 0.65]], [0, ys(5)], [0.21, ys(4)], [0.42, ys(1)]];
    netcase(b, opt.head || 'Q(S A)');
    links(b, cols, function (c, i, j) { return c > 0 || (i < 3) === (j < 3); });
    b.cyl('d', 0.078, 0.05, 14, QX, 0.565, ZM); b.cyl('s', 0.074, 0.04, 14, QX, Q0 + QH + 0.02, ZM);
    b.put('g', tube([[QX, Q0, ZM], [QX, Q0 + QH, ZM]], 0.056, 12), 0, 0, 0);
    b.box('d', 0.1, 0.03, 0.03, 0.63, 1.2, ZM);
    var N = fin(ctx, b, opt), L = layers(ctx, cols), st = { free: 1 };
    var lvl = piece(ctx, LIT, { pos: [QX, Q0, ZM] }, function (q) { q.cyl('x', 0.042, 1, 12, 0, 0.5, 0); });
    var mark = piece(ctx, 'gold', { pos: [QX, Q0, ZM], visible: false }, function (q) { q.ring('x', 0.082, 0.058, 0.022, 16, 0, 0, 0); });
    mark.glow = mark.glowTo = 0.9;
    function Q(v, c) { lvl.scale[1] = Math.max(0.02, QH * v); lit(lvl, c || LIT, 0.7); }
    function reset() { st.free = 1; Q(0.2); mark.visible = false; for (var c = 0; c < L.length; c++) lit(L[c], LIT, 0.12); }
    var acts = {
      rest: rest(N, reset),
      score: act(1.6, 'ok', N, reset, function (k) { st.free = 0; wave(L, k, 0, 0.8, LIT); Q(0.2 + 0.35 * ease(k, 0.6, 0.95)); }),
      fit: act(2.0, 'ok', N, reset, function (k) {
        st.free = 0; wave(L, k, 0.1, 0.95, k < 1 ? 'gold' : LIT, true);
        mark.visible = true; mark.pos[1] = Q0 + QH * 0.8;
        Q(0.55 + 0.24 * ease(k, 0.3, 0.9), k >= 1 ? OK : LIT);
      }),
      diverge: act(1.6, 'bad', N, reset, function (k) {
        st.free = 0;
        for (var c = 0; c < L.length; c++) lit(L[c], BAD, 0.3 + 0.7 * blink(k + c * 0.07, 5));
        Q(0.55 + 0.45 * ease(k, 0, 0.4) - (k > 0.4 && k < 1 ? 0.08 * Math.abs(Math.sin(k * 30)) : 0), BAD);
      })
    };
    reset();
    return { anchors: io([0, 1.95, ZM]), acts: acts, glow: glowOf(N), idle: function (t) {
      if (st.free) for (var c = 0; c < L.length; c++) L[c].glow = L[c].glowTo = 0.14 + 0.1 * Math.sin(t * 1.1 + c * 1.3 + 2);
    } };
  } };

  /* ---- buffer: the replay buffer, a drum of transition cards ---- */
  P.buffer = { size: [1.6, 1.7, 1.5], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'REPLAY')), AY = 1.12, F0 = opt.fill == null ? 0.35 : clamp(+opt.fill, 0.05, 1), i, sx;
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.12, 0.74, 0.42, 0.016, sx * 0.52, 0.91, ZM);
      b.cyl('d', 0.075, 0.03, 16, sx * 0.59, AY, ZM, 0, 0, HALF);
      b.cyl('s', 0.04, 0.012, 6, sx * 0.607, AY, ZM, 0, 0, HALF);
    }
    b.cyl('d', 0.03, 1.0, 10, 0, AY, ZM, 0, 0, HALF);
    b.cb('d', 0.9, 0.15, 0.03, 0.008, 0, 0.655, -0.548);
    b.text('s', opt.cap || '100K', 0, 0.655, -0.532, 0.5, 0.075);
    b.box('k', 0.05, 0.52, 0.012, -0.52, 1.0, ZM + 0.212);
    var N = fin(ctx, b, opt), st = { free: 1 };
    var rotor = ctx.view.group({ parent: ctx.root, pos: [0, AY, ZM] });
    piece(ctx, 'steelDark', { parent: rotor, cast: true }, function (q) {
      q.cyl('x', 0.2, 0.84, 20, 0, 0, 0, 0, 0, HALF); q.cyl('x', 0.4, 0.025, 28, -0.42, 0, 0, 0, 0, HALF); q.cyl('x', 0.4, 0.025, 28, 0.42, 0, 0, 0, 0, HALF);
    });
    piece(ctx, 'paper', { parent: rotor }, function (q) {
      function fin1() { q.box('x', 0.78, 0.17, 0.012, 0, 0.285, 0); }
      for (i = 1; i < 16; i++) q.at(0, 0, 0, i * TAU / 16, 0, 0, fin1);
    });
    var hot = piece(ctx, 'gold', { parent: rotor, pos: [0, 0.285, 0] }, function (q) { q.box('x', 0.78, 0.17, 0.016, 0, 0, 0); });
    var lvl = piece(ctx, LIT, { pos: [-0.52, 0.75, ZM + 0.22] }, function (q) { q.box('x', 0.036, 0.5, 0.008, 0, 0.25, 0); });
    function fill(v, c) { lvl.scale[1] = clamp(v, 0.03, 1); lit(lvl, c || LIT, 0.6); }
    function reset() { st.free = 1; rotor.rot[0] = 0; hot.pos[1] = 0.285; lit(hot, 'gold', 0.25); fill(F0); }
    var acts = {
      rest: rest(N, reset),
      store: act(1.4, 'ok', N, reset, function (k) { rotor.rot[0] = TAU / 16 * ease(k, 0.1, 0.8); fill(F0 + 0.07 * ease(k, 0.5, 0.9)); }),
      sample: act(2.0, 'ok', N, reset, function (k) {
        var e = ease(k, 0.62, 0.85);
        rotor.rot[0] = TAU * 2 * ease(k, 0, 0.7); hot.pos[1] = 0.285 + 0.2 * e; lit(hot, 'gold', 0.25 + 1.2 * e);
      }),
      warmup: act(2.0, 'warn', N, reset, function (k) { rotor.rot[0] = TAU * ease(k, 0, 1); fill(0.06 + 0.4 * k, WARN); }),
      evict: act(1.5, 'warn', N, reset, function (k) {
        var e = ease(k, 0.2, 0.5);
        fill(1, WARN); lvl.glow = lvl.glowTo = k < 1 ? 0.4 + 0.8 * blink(k, 5) : 1;
        rotor.rot[0] = -TAU / 16 * ease(k, 0, 0.3); hot.pos[1] = 0.285 + 0.2 * e; lit(hot, WARN, 0.3 + e);
      })
    };
    reset();
    return { anchors: io([0, 1.95, ZM]), acts: acts, glow: glowOf(N), idle: function (t) { if (st.free) lvl.glow = lvl.glowTo = 0.5 + 0.2 * Math.sin(t * 1.9); } };
  } };

  /* ---- reward: the reward gauge, one needle from -10 to +1 ---- */
  function arcBand(r0, r1, a0, a1, n) {
    var t = [], i, a, c0, s0, c1, s1, NZ = [0, 0, 1];
    for (i = 0; i < n; i++) {
      a = a0 + (a1 - a0) * i / n; c0 = Math.cos(a); s0 = Math.sin(a);
      a = a0 + (a1 - a0) * (i + 1) / n; c1 = Math.cos(a); s1 = Math.sin(a);
      Q4(t, [r0 * c0, r0 * s0, 0], [r1 * c0, r1 * s0, 0], [r1 * c1, r1 * s1, 0], [r0 * c1, r0 * s1, 0], NZ);
    }
    return { tri: t };
  }
  P.reward = { size: [1.6, 1.9, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'REWARD')), CY = 1.34, ZF = ZM + 0.09, zf = ZF + 0.004, A0 = 210 * D2R, A1 = -30 * D2R, i, a;
    b.cb('s', 0.34, 0.44, 0.3, 0.02, 0, 0.75, ZM);
    b.cyl('s', 0.46, 0.18, 40, 0, CY, ZM, HALF, 0, 0);
    b.ring('d', 0.478, 0.41, 0.04, 40, 0, CY, ZF, HALF, 0, 0);
    b.cyl('k', 0.41, 0.012, 40, 0, CY, ZF - 0.004, HALF, 0, 0);
    for (i = 0; i <= 11; i++) { a = A0 + (A1 - A0) * i / 11; b.q('s', i % 11 ? 0.04 : 0.07, 0.012, 0.36 * Math.cos(a), CY + 0.36 * Math.sin(a), zf, 0, 0, a); }
    b.text('s', '-10', -0.19, CY - 0.26, zf, 0.15, 0.048); b.text('s', '+1', 0.2, CY - 0.26, zf, 0.1, 0.048);
    b.cyl('d', 0.05, 0.036, 16, 0, CY, ZF + 0.014, HALF, 0, 0);
    for (i = 0; i < 6; i++) hex(b, 'd', 0.016, 0.012, 0.444 * Math.cos(i * TAU / 6 + 0.5), CY + 0.444 * Math.sin(i * TAU / 6 + 0.5), ZF + 0.018, HALF, 0, 0);
    var N = fin(ctx, b, opt), st = { free: 1 };
    var zg = piece(ctx, OK, { pos: [0, CY, zf] }, function (q) { q.put('x', arcBand(0.25, 0.31, A1, A1 + 44 * D2R, 8), 0, 0, 0); });
    var zr = piece(ctx, BAD, { pos: [0, CY, zf] }, function (q) { q.put('x', arcBand(0.25, 0.31, A0 - 44 * D2R, A0, 8), 0, 0, 0); });
    var nd = piece(ctx, 'paper', { pos: [0, CY, ZF + 0.022] }, function (q) { q.cb('x', 0.37, 0.024, 0.012, 0.004, 0.135, 0, 0); });
    function to(deg, c) { nd.rot[2] = deg * D2R; lit(nd, c || 'paper', 0.3); }
    function reset() { st.free = 1; to(90); zg.glow = zg.glowTo = 0.3; zr.glow = zr.glowTo = 0.3; }
    function swing(k, deg, a, z) { var e = ease(k, a, z); return 90 + (deg - 90) * e + (k > z && k < 1 ? 5 * Math.sin((k - z) * 34) * (1 - k) : 0); }
    var acts = {
      rest: rest(N, reset),
      high: act(1.4, 'ok', N, reset, function (k) { st.free = 0; to(swing(k, -16, 0.1, 0.55)); zg.glow = zg.glowTo = 0.3 + 1.1 * ease(k, 0.3, 0.6); }),
      mid: act(1.4, 'ok', N, reset, function (k) { st.free = 0; to(swing(k, 38, 0.1, 0.55)); }),
      low: act(1.4, 'warn', N, reset, function (k) { st.free = 0; to(swing(k, 148, 0.1, 0.5), WARN); }),
      crash: act(1.6, 'bad', N, reset, function (k) { st.free = 0; to(swing(k, 204, 0.05, 0.3), BAD); zr.glow = zr.glowTo = k < 0.3 ? 0.3 : k < 1 ? 0.5 + 0.9 * blink(k, 6) : 1.4; })
    };
    reset();
    return { anchors: io([0, 2.1, ZM]), acts: acts, glow: glowOf(N), idle: function (t) { if (st.free) nd.rot[2] = (90 + 1.5 * Math.sin(t * 1.1)) * D2R; } };
  } };

  /* ---- noise: the exploration-noise generator, a wobbling screw in a glass tube ---- */
  P.noise = { size: [1.6, 1.5, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'OU NOISE')), AY = 1.04, sx, i;
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.14, 0.76, 0.46, 0.016, sx * 0.53, 0.92, ZM);
      b.cyl('d', 0.09, 0.03, 16, sx * 0.61, AY, ZM, 0, 0, HALF);
      for (i = 0; i < 4; i++) hex(b, 'd', 0.016, 0.012, sx * 0.6, AY + 0.14 * Math.sin(i * HALF + 0.785), ZM + 0.14 * Math.cos(i * HALF + 0.785), 0, 0, -sx * HALF);
    }
    b.put('g', tube([[-0.46, AY, ZM], [0.46, AY, ZM]], 0.21, 20), 0, 0, 0);
    b.cyl('d', 0.012, 0.94, 8, 0, AY, ZM, 0, 0, HALF);
    b.cb('s', 1.2, 0.06, 0.3, 0.012, 0, 1.33, ZM - 0.06);
    plate(b, opt.head || 'OU', 0, 1.33, ZM + 0.092, 0.62, 0.052);
    b.tube('s', [[0, AY - 0.2, ZM + 0.04], [0, 0.84, ZM + 0.2], [0, 0.8, ZM + 0.4]], 0.03, 8);
    b.cyl('d', 0.046, 0.04, 12, 0, 0.8, ZM + 0.41, HALF, 0, 0);
    var N = fin(ctx, b, opt), st = { stop: 0, boost: 0 };
    var hx = piece(ctx, 'gold', { pos: [0, AY, ZM] }, function (q) {
      var pts = [], n = 110, s, r, a2;
      for (i = 0; i <= n; i++) {
        s = i / n; a2 = s * TAU * 5.5;
        r = 0.165 * (0.3 + 0.7 * Math.abs(Math.sin(s * 7.9 + 0.4)) * (0.6 + 0.4 * Math.sin(s * 23 + 1))) * Math.sqrt(Math.sin(PI * s));
        pts.push([-0.43 + 0.86 * s, r * Math.cos(a2), r * Math.sin(a2)]);
      }
      q.put('x', tube(pts, 0.02, 6), 0, 0, 0);
    });
    var tip = piece(ctx, LIT, { pos: [0, 0.8, ZM + 0.434] }, function (q) { q.cyl('x', 0.03, 0.012, 12, 0, 0, 0, HALF, 0, 0); });
    function amp(v) { hx.scale[1] = hx.scale[2] = Math.max(0.03, v); }
    function reset() { st.stop = 0; st.boost = 0; amp(0.6); lit(tip, LIT, 0.25); lit(hx, 'gold', 0.15); }
    function idle(t) { if (!st.stop) hx.rot[0] = t * 1.5 + st.boost; }
    var acts = {
      rest: rest(N, reset),
      mix: act(1.6, 'ok', N, reset, function (k) { amp(0.6 + 0.4 * ease(k, 0, 0.3)); st.boost = ss(k) * TAU * 2; lit(tip, 'gold', 0.3 + 1.2 * bump(k, 0.2, 0.4, 0.8, 1)); }),
      fade: act(1.8, 'ok', N, reset, function (k) { amp(1 - 0.72 * ease(k, 0.1, 0.9)); }),
      off: act(1.4, 'ok', N, reset, function (k) { amp(0.6 - 0.57 * ease(k, 0, 0.6)); st.stop = k > 0.6 ? 1 : 0; lit(tip, OFF, 0); }),
      wild: act(1.8, 'warn', N, reset, function (k) { amp(1.1 + 0.2 * Math.sin(k * 31)); st.boost = k * TAU * 5; lit(tip, WARN, 1); lit(hx, WARN, 0.5); })
    };
    reset(); idle(0);
    return { anchors: io([0, 1.7, ZM]), acts: acts, glow: glowOf(N), idle: idle };
  } };

  /* ---- target: the target-network copier, two columns and a metering valve ---- */
  P.target = { size: [1.6, 1.6, 1.4], bay: BAYZ, build: function (ctx, opt) {
    opt = opt || {};
    var b = mach(ctx, word(opt, 'TARGET')), Y0 = 0.6, HC = 0.84, PZ = ZM + 0.27, sx, i;
    for (sx = -1; sx <= 1; sx += 2) {
      b.cyl('d', 0.2, 0.06, 20, sx * 0.3, 0.57, ZM);
      b.put('g', tube([[sx * 0.3, Y0, ZM], [sx * 0.3, Y0 + HC, ZM]], 0.16, 18), 0, 0, 0);
      b.cyl('s', 0.185, 0.05, 20, sx * 0.3, Y0 + HC + 0.025, ZM);
      b.box('d', 0.02, HC, 0.012, sx * 0.49, Y0 + HC / 2, ZM + 0.02);
      for (i = 1; i < 6; i++) b.box('s', 0.04, 0.008, 0.014, sx * 0.49, Y0 + HC * i / 6, ZM + 0.022);
      b.tube('s', [[sx * 0.3, 0.63, ZM + 0.15], [sx * 0.3, 0.63, PZ]], 0.028, 8);
    }
    b.cb('s', 0.98, 0.07, 0.22, 0.012, 0, 1.525, ZM);
    plate(b, 'NET', -0.3, 1.525, ZM + 0.112, 0.3, 0.052); plate(b, opt.head || 'TARGET', 0.3, 1.525, ZM + 0.112, 0.36, 0.052);
    b.cyl('s', 0.028, 0.66, 8, 0, 0.63, PZ, 0, 0, HALF);
    b.cyl('d', 0.06, 0.09, 14, 0, 0.63, PZ, HALF, 0, 0);
    var N = fin(ctx, b, opt), st = { free: 1 };
    var la = piece(ctx, LIT, { pos: [-0.3, Y0, ZM] }, function (q) { q.cyl('x', 0.14, 1, 16, 0, 0.5, 0); });
    var lb = piece(ctx, 'gold', { pos: [0.3, Y0, ZM] }, function (q) { q.cyl('x', 0.14, 1, 16, 0, 0.5, 0); });
    var wheel = piece(ctx, accOf(opt), { pos: [0, 0.63, PZ + 0.06] }, function (q) {
      q.ring('x', 0.085, 0.066, 0.016, 18, 0, 0, 0, HALF, 0, 0); q.box('x', 0.15, 0.016, 0.012, 0, 0, 0); q.box('x', 0.016, 0.15, 0.012, 0, 0, 0);
    });
    var bead = piece(ctx, 'gold', { pos: [-0.3, 0.63, PZ], visible: false }, function (q) { q.put('x', GEO.sphere(0.046, 8), 0, 0, 0); });
    bead.glow = bead.glowTo = 1.2; lb.glow = lb.glowTo = 0.35;
    function A(v, c) { la.scale[1] = HC * clamp(v, 0.03, 1); lit(la, c || LIT, 0.5); }
    function B(v) { lb.scale[1] = HC * clamp(v, 0.03, 1); }
    function reset() { st.free = 1; A(0.78); B(0.4); wheel.rot[2] = 0; bead.visible = false; }
    var acts = {
      rest: rest(N, reset),
      soft: act(1.8, 'ok', N, reset, function (k) {
        st.free = 0; A(0.78); wheel.rot[2] = HALF * ease(k, 0.05, 0.3);
        bead.visible = k > 0.2 && k < 0.8; bead.pos[0] = -0.3 + 0.6 * ramp(k, 0.2, 0.8);
        B(0.4 + 0.07 * ease(k, 0.5, 0.95));
      }),
      hold: act(1.4, 'ok', N, reset, function (k) { st.free = 0; A(0.78 + 0.05 * Math.sin(k * TAU * 2) * (1 - k)); B(0.4); }),
      drift: act(1.6, 'warn', N, reset, function (k) { st.free = 0; A(0.78 + 0.17 * ease(k, 0, 0.4) + (k < 1 ? 0.03 * Math.sin(k * 40) * (1 - k) : 0), WARN); B(0.4); })
    };
    reset();
    return { anchors: io([0, 1.85, ZM]), acts: acts, glow: glowOf(N), idle: function (t) { if (st.free) la.scale[1] = HC * (0.78 + 0.02 * Math.sin(t * 2.3)); } };
  } };

  /* ============================== TOKENS ==============================
     Origin at the middle of the underside. */
  function tnode(ctx, g, color, cast) { return ctx.view.add(g, { parent: ctx.root, color: color, edge: false, cast: !!cast }); }

  T.card = { states: ['none', 's', 'sa', 'sar', 'full', 'stored', 'sampled', 'open', 'error'], build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('card', function (b) {
      b.cb('a', 0.3, 0.035, 0.17, 0.008, 0, 0.0175, 0);
      b.at(0, 0.03, 0.035, -0.3, 0, 0, function () {
        b.box('b', 0.28, 0.21, 0.014, 0, 0.105, 0);
        b.q('a', 0.262, 0.1, 0, 0.085, 0.0075);
        b.text('a', 'S A R S', 0, 0.167, 0.0075, 0.24, 0.032);
        b.box('f', 0.26, 0.09, 0.006, 0.13, 0.085, 0.0105);
        for (var i = 1; i < 4; i++) b.box('a', 0.008, 0.1, 0.006, -0.13 + i * 0.065, 0.085, 0.0145);
        b.cb('a', 0.08, 0.05, 0.018, 0.004, 0.1, 0.225, 0);
      });
    });
    var FILL = { s: 1, sa: 2, sar: 3, full: 4, stored: 4, sampled: 4, open: 2, error: 4 }, TINT = { stored: OK, open: WARN, error: BAD };
    var first = opt.state || 'none', fill;
    tnode(ctx, G.a, 'steelDark', true); tnode(ctx, G.b, 'paper', false);
    fill = tnode(ctx, G.f, LIT, false); fill.pos[0] = -0.13;
    function apply(s) {
      var n = FILL[s] || 0;
      fill.visible = n > 0; fill.scale[0] = n ? n / 4 : 0.01; lit(fill, TINT[s] || LIT, 0.8);
    }
    apply(first);
    return { top: 0.42, set: function (p) { apply((p && p.state) || first); } };
  } };

  T.batch = { states: ['none', 'hot', 'error'], build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('batch', function (b) {
      b.cb('a', 0.32, 0.04, 0.22, 0.008, 0, 0.02, 0);
      for (var i = 0; i < 7; i++) b.box('b', 0.26, 0.19, 0.011, 0, 0.135, -0.081 + i * 0.027);
      b.box('c', 0.05, 0.2, 0.226, 0, 0.14, 0); b.box('c', 0.05, 0.012, 0.226, 0, 0.236, 0);
    });
    var first = opt.state || 'none', band;
    tnode(ctx, G.a, 'steelDark', true); tnode(ctx, G.b, 'paper', false);
    band = tnode(ctx, G.c, 'gold', false);
    function apply(s) { lit(band, s === 'error' ? BAD : 'gold', s === 'hot' ? 1.2 : s === 'error' ? 0.9 : 0.15); }
    apply(first);
    return { top: 0.46, set: function (p) { apply((p && p.state) || first); } };
  } };

  T.grad = { states: ['none', 'error'], build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('grad', function (b) {
      b.cb('c', 0.2, 0.03, 0.12, 0.008, 0, 0.015, 0);
      b.box('c', 0.03, 0.06, 0.03, 0, 0.06, 0);
      b.ext('c', [[-0.15, -0.035], [0.02, -0.035], [0.02, -0.095], [0.16, 0], [0.02, 0.095], [0.02, 0.035], [-0.15, 0.035]], 0.05, 0, 0.185, 0);
    });
    var first = opt.state || 'none', arrow;
    arrow = tnode(ctx, G.c, 'gold', true);
    function apply(s) { lit(arrow, s === 'error' ? BAD : 'gold', 0.9); }
    apply(first);
    return { top: 0.44, set: function (p) { apply((p && p.state) || first); } };
  } };

  /* ============================== TRACKS ============================== */
  var RUNS = typeof WeakMap === 'function' ? new WeakMap() : null;
  function P3(p) { return p.length > 2 ? [+p[0], +p[1], +p[2]] : [+p[0], DECK, +p[1]]; }
  function leg(p0, p1) {
    var a = P3(p0), b = P3(p1), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    return { a: a, b: b, L: L, dir: L > 1e-6 ? [dx / L, dy / L, dz / L] : [1, 0, 0], yaw: Math.atan2(-dz, dx), roll: L > 1e-6 ? Math.asin(clamp(dy / L, -1, 1)) : 0 };
  }
  function posts(b, g, pitch, w, drop) {            // legs from the frame down to the floor
    if (g.L < 0.34) return;
    var n = Math.max(1, Math.round(g.L / pitch)), h = g.a[1] - drop, i, x;
    if (h < 0.06) return;
    for (i = 0; i < n; i++) {
      x = g.L * (i + 0.5) / n;
      if (w) {
        b.box('d', 0.04, h, 0.04, x, -drop - h / 2, w); b.box('d', 0.04, h, 0.04, x, -drop - h / 2, -w);
        b.box('d', 0.028, 0.028, w * 2, x, -drop - h * 0.62, 0);
        b.cyl('d', 0.044, 0.014, 8, x, -g.a[1] + 0.007, w); b.cyl('d', 0.044, 0.014, 8, x, -g.a[1] + 0.007, -w);
      } else {
        b.cb('d', 0.07, h, 0.07, 0.01, x, -drop - h / 2, 0);
        b.cyl('d', 0.1, 0.02, 12, x, -g.a[1] + 0.01, 0);
        b.cb('s', 0.12, 0.024, 0.19, 0.006, x, -drop + 0.004, 0);
      }
    }
  }
  var FRAME = {
    rail: function (b, g) {
      b.at(g.a[0], g.a[1], g.a[2], 0, g.yaw, g.roll, function () {
        var L = g.L, c = Math.min(0.1, L / 2);
        b.cb('d', L, 0.07, 0.15, 0.01, L / 2, -0.06, 0);
        b.cb('s', L, 0.028, 0.034, 0.006, L / 2, -0.016, 0.068); b.cb('s', L, 0.028, 0.034, 0.006, L / 2, -0.016, -0.068);
        b.box('s', c, 0.02, 0.102, c / 2, -0.014, 0); b.box('s', c, 0.02, 0.102, L - c / 2, -0.014, 0);
        posts(b, g, 1.0, 0, 0.095);
      });
    },
    belt: function (b, g) {
      b.at(g.a[0], g.a[1], g.a[2], 0, g.yaw, g.roll, function () {
        var L = g.L, c = Math.min(0.1, L / 2);
        b.cb('s', L, 0.075, 0.028, 0.006, L / 2, -0.034, 0.214); b.cb('s', L, 0.075, 0.028, 0.006, L / 2, -0.034, -0.214);
        b.box('k', L - 0.04, 0.016, 0.4, L / 2, -0.012, 0);
        b.box('d', L - 0.06, 0.03, 0.34, L / 2, -0.07, 0);
        b.cyl('d', 0.03, 0.4, 10, 0.03, -0.034, 0, HALF, 0, 0); b.cyl('d', 0.03, 0.4, 10, L - 0.03, -0.034, 0, HALF, 0, 0);
        b.box('s', c, 0.01, 0.4, c / 2, -0.006, 0); b.box('s', c, 0.01, 0.4, L - c / 2, -0.006, 0);
        posts(b, g, 1.1, 0.19, 0.072);
      });
    },
    pipe: function (b, g) {
      b.at(g.a[0], g.a[1], g.a[2], 0, g.yaw, g.roll, function () {
        var L = g.L, m = Math.min(0.1, L * 0.25), R = 0.262, cy = 0.15, fl = [[R - 0.004, -0.035], [R + 0.034, -0.035], [R + 0.034, 0.035], [R - 0.004, 0.035]], n = Math.max(1, Math.round((L - 2 * m) / 0.9)), h = g.a[1] - 0.13, i, x;
        b.put('g', tube([[m, cy, 0], [L - m, cy, 0]], R, 20), 0, 0, 0);
        b.lathe('s', fl, 20, m, cy, 0, 0, 0, -HALF); b.lathe('s', fl, 20, L - m, cy, 0, 0, 0, -HALF);
        if (L < 0.34 || h < 0.06) return;
        for (i = 0; i < n; i++) {
          x = m + (L - 2 * m) * (i + 0.5) / n;
          b.cb('d', 0.11, 0.05, 0.38, 0.01, x, cy - R - 0.012, 0);
          b.cb('d', 0.07, h, 0.07, 0.01, x, -0.13 - h / 2, 0);
          b.cyl('d', 0.1, 0.02, 12, x, -g.a[1] + 0.01, 0);
        }
      });
    }
  };
  /* where a run turns at a waypoint: a turntable, a rail hub, a pipe elbow */
  var JOINT = {
    rail: function (b, p) { b.cyl('d', 0.115, 0.07, 16, p[0], p[1] - 0.06, p[2]); b.cyl('s', 0.09, 0.02, 16, p[0], p[1] - 0.014, p[2]); },
    belt: function (b, p) { b.cyl('s', 0.262, 0.07, 24, p[0], p[1] - 0.037, p[2]); b.cyl('k', 0.2, 0.012, 24, p[0], p[1] - 0.0065, p[2]); },
    pipe: function (b, p) { b.put('g', GEO.sphere(0.268, 16), p[0], p[1] + 0.15, p[2]); b.cyl('d', 0.07, p[1] - 0.1, 10, p[0], (p[1] - 0.1) / 2, p[2]); }
  };
  /* the frame meshes of a view: every new leg is merged in and the meshes are built again */
  function lay(ctx, fn) {
    var view = ctx.view, can = RUNS && typeof view.remove === 'function' && view.nodes, r = can ? RUNS.get(view) : null, n, k;
    if (r && r.list.length && view.nodes.indexOf(r.list[0]) < 0) r = null;            // that scene has been torn down
    if (!r) { r = { bag: new Bag(), list: [], root: ctx.root }; if (can) RUNS.set(view, r); }
    fn(r.bag);
    for (k = 0; k < r.list.length; k++) view.remove(r.list[k]);
    r.list = [];
    n = r.bag.nodes({ view: view, root: r.root });
    for (k in n) if (n[k]) r.list.push(n[k]);
  }
  /* the pattern that travels along a leg: marks from under one end cap to under the other, at pitch p */
  var MARK = {
    rail: { color: LIT, glow: 0.7, speed: 0.55, cap: 0.1, len: 0.1, want: 0.34, put: function (q, x) { q.box('x', 0.1, 0.006, 0.062, x + 0.05, -0.022, 0); } },
    belt: { color: 'steel', glow: 0, speed: 0.42, cap: 0.1, len: 0.024, want: 0.2, put: function (q, x) { q.box('x', 0.024, 0.006, 0.37, x + 0.012, -0.005, 0); } },
    pipe: { color: LIT, glow: 0.8, speed: 0.7, cap: 0.1, len: 0.05, want: 0.6, put: function (q, x) { q.ring('x', 0.258, 0.236, 0.05, 20, x + 0.025, 0.15, 0, 0, 0, -HALF); } }
  };
  function marks(ctx, kind, g, color) {
    var M = MARK[kind], c = Math.min(M.cap, g.L * 0.25), span = g.L - 2 * c + (kind === 'pipe' ? 0 : M.len);
    if (span < 0.12) return null;
    var n = Math.max(1, Math.round(span / M.want)), p = span / n, x0 = kind === 'pipe' ? c - M.len / 2 : c - M.len, node, i;
    node = piece(ctx, color || M.color, { pos: g.a.slice(), rot: [0, g.yaw, g.roll] }, function (q) { for (i = 0; i < n; i++) M.put(q, x0 + i * p); });
    if (M.glow) { node.glowColor = node.color; node.glow = node.glowTo = M.glow; }
    return { node: node, a: g.a, dir: g.dir, p: p, speed: M.speed };
  }
  function cut(pts, i, j, d) {
    if (!(d > 0)) return;
    var a = pts[i], b = pts[j], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (L > d + 0.1) pts[i] = [a[0] + dx / L * d, a[1] + dy / L * d, a[2] + dz / L * d];
  }
  function track(kind) {
    return { lift: 0, build: function (ctx, points, opt) {
      use(ctx); opt = opt || {};
      var legs = [], mv = [], pts = (points || []).map(P3), n = pts.length, tr = opt.trim || [0, 0], i, g, m;
      if (n > 1) { cut(pts, 0, 1, +tr[0] || 0); cut(pts, n - 1, n - 2, +tr[1] || 0); }
      for (i = 0; i + 1 < n; i++) { g = leg(pts[i], pts[i + 1]); if (g.L >= 0.05) legs.push(g); }
      if (legs.length) lay(ctx, function (b) {
        for (i = 0; i < legs.length; i++) { FRAME[kind](b, legs[i]); if (i) JOINT[kind](b, legs[i].a); }
      });
      for (i = 0; i < legs.length; i++) { m = marks(ctx, kind, legs[i], kind === 'belt' ? null : opt.accent || opt.color); if (m) mv.push(m); }
      function tick(t) {
        for (var j = 0; j < mv.length; j++) {
          var o = mv[j], u = frac(t * o.speed / o.p) * o.p, nd = o.node;
          nd.pos[0] = o.a[0] + o.dir[0] * u; nd.pos[1] = o.a[1] + o.dir[1] * u; nd.pos[2] = o.a[2] + o.dir[2] * u;
        }
      }
      tick(0);
      return { tick: tick };
    } };
  }
  TR.belt = track('belt');
  TR.rail = track('rail');
  TR.pipe = track('pipe');
  TR.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ============================== THE ROAD RIG ==============================
     customs.road: a rolling road on a machined bed with the ego sedan and a lead car. */
  var RIG = { RY: 0.25, TX: -3.2, TZ: -0.85, EX: -2.5, GAP: 0.7, HL: 0.575 };
  var STEER = { steer: 1, challenge: 1, jerk: 1, explore: 1, offtrack: 1, wild: 1 };

  /* a smooth skin over rounded cross-sections. secs = [[x, half width, y0, y1, corner radius], ...] */
  function skin(secs, ns) {
    var t = [], R = [], n = secs.length, i, j, c, s, a, M;
    for (i = 0; i < n; i++) {
      var S = secs[i], hw = S[1], y0 = S[2], y1 = S[3], r = Math.min(S[4], hw, (y1 - y0) / 2), ring = [];
      var cz = [hw - r, r - hw, r - hw, hw - r], cy = [y1 - r, y1 - r, y0 + r, y0 + r];
      for (c = 0; c < 4; c++) for (s = 0; s <= ns; s++) { a = (c + s / ns) * HALF; ring.push([[S[0], cy[c] + r * Math.sin(a), cz[c] + r * Math.cos(a)], [0, Math.sin(a), Math.cos(a)]]); }
      R.push(ring);
    }
    M = R[0].length;
    for (i = 0; i < n; i++) for (j = 0; j < M; j++) {
      var A = R[Math.max(0, i - 1)][j][0], B = R[Math.min(n - 1, i + 1)][j][0], tx = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], nn = R[i][j][1];
      var d = (nn[0] * tx[0] + nn[1] * tx[1] + nn[2] * tx[2]) / (tx[0] * tx[0] + tx[1] * tx[1] + tx[2] * tx[2] || 1);
      R[i][j][1] = unit([nn[0] - tx[0] * d, nn[1] - tx[1] * d, nn[2] - tx[2] * d]);
    }
    for (i = 0; i + 1 < n; i++) for (j = 0; j < M; j++) {
      var p = R[i][j], q = R[i + 1][j], r2 = R[i + 1][(j + 1) % M], s2 = R[i][(j + 1) % M];
      Q4(t, p[0], q[0], r2[0], s2[0], p[1], q[1], r2[1], s2[1]);
    }
    for (c = 0; c < 2; c++) {
      var E = R[c ? n - 1 : 0], S2 = secs[c ? n - 1 : 0], mid = [S2[0], (S2[2] + S2[3]) / 2, 0], nx = [c ? 1 : -1, 0, 0];
      for (j = 0; j < M; j++) T3(t, mid, E[j][0], E[(j + 1) % M][0], nx);
    }
    return { tri: t };
  }
  /* a sedan, nose toward +x, wheels on y = 0: c paint, k glass, t tyres, m bright metal, r tail lamps, w one front wheel */
  function carGeo() {
    return shared('car', function (b) {
      var sz, sx;
      b.put('c', skin([[-0.575, 0.17, 0.115, 0.205, 0.04], [-0.55, 0.212, 0.09, 0.232, 0.045], [-0.44, 0.23, 0.07, 0.243, 0.05], [0.22, 0.23, 0.07, 0.238, 0.05],
        [0.43, 0.226, 0.07, 0.218, 0.05], [0.545, 0.208, 0.088, 0.198, 0.045], [0.575, 0.16, 0.115, 0.18, 0.035]], 3), 0, 0, 0);
      b.put('k', skin([[-0.43, 0.2, 0.2, 0.25, 0.02], [-0.27, 0.186, 0.2, 0.352, 0.05], [-0.12, 0.184, 0.2, 0.368, 0.05], [0.02, 0.186, 0.2, 0.362, 0.05],
        [0.2, 0.198, 0.2, 0.262, 0.03], [0.26, 0.2, 0.2, 0.236, 0.02]], 3), 0, 0, 0);
      b.put('c', skin([[-0.285, 0.188, 0.336, 0.357, 0.012], [-0.12, 0.186, 0.352, 0.373, 0.012], [0.035, 0.188, 0.346, 0.367, 0.012]], 2), 0, 0, 0);
      b.box('c', 0.03, 0.125, 0.374, -0.115, 0.295, 0);
      b.box('t', 0.012, 0.03, 0.2, 0.573, 0.118, 0);
      for (sz = -1; sz <= 1; sz += 2) {
        b.cb('c', 0.04, 0.024, 0.04, 0.006, 0.17, 0.262, sz * 0.222);
        b.box('m', 0.018, 0.03, 0.085, 0.558, 0.17, sz * 0.135);
        b.box('r', 0.018, 0.03, 0.1, -0.563, 0.19, sz * 0.13);
        b.cyl('t', 0.088, 0.07, 16, -0.36, 0.088, sz * 0.205, HALF, 0, 0);
        b.cyl('m', 0.05, 0.074, 12, -0.36, 0.088, sz * 0.205, HALF, 0, 0);
        b.put("m", GEO.sphere(0.046, 8), 0.36, 0.088, sz * 0.205);
      }
      for (sx = -1; sx <= 1; sx += 2) b.cyl('t', 0.108, 0.464, 16, sx * 0.36, 0.1, 0, HALF, 0, 0);
      b.cyl('w', 0.088, 0.07, 16, 0, 0, 0, HALF, 0, 0);
      b.cyl('v', 0.088, 0.07, 16, 0.36, 0.088, 0.205, HALF, 0, 0); b.cyl('v', 0.088, 0.07, 16, 0.36, 0.088, -0.205, HALF, 0, 0);
      /* the roof rack and the sensor housing of the ego car */
      b.box('l', 0.02, 0.014, 0.32, -0.2, 0.378, 0); b.box('l', 0.02, 0.014, 0.32, -0.04, 0.378, 0);
      b.cyl('l', 0.052, 0.03, 14, -0.12, 0.398, 0);
      b.cyl('s', 0.046, 0.045, 14, 0, 0.0225, 0); b.box('s', 0.02, 0.03, 0.094, 0.03, 0.025, 0);
    });
  }
  function sector(r, a0, a1, n) {
    var t = [], i, a, b2, UPN = [0, 1, 0];
    for (i = 0; i < n; i++) { a = a0 + (a1 - a0) * i / n; b2 = a0 + (a1 - a0) * (i + 1) / n; T3(t, [0, 0, 0], [r * Math.cos(a), 0, r * Math.sin(a)], [r * Math.cos(b2), 0, r * Math.sin(b2)], UPN); }
    return mk(t);
  }

  C.road = { build: function (ctx, def) {
    use(ctx); def = def || {};
    var cfg = def.road || {}, at = cfg.at || [0, 0], root = ctx.root, view = ctx.view, b = new Bag(), RY = RIG.RY, TX = RIG.TX, TZ = RIG.TZ, EX = RIG.EX, i, sx, sz;
    var modes = {}, sc = def.scenarios || [];
    var hitAt = {}, j2;
    for (i = 0; i < sc.length; i++) {
      modes[sc[i].id] = sc[i].drive || cfg.drive || 'cruise'; hitAt[sc[i].id] = 1;
      for (j2 = 0; j2 < (sc[i].steps || []).length; j2++) if (sc[i].steps[j2].act === 'bump') { hitAt[sc[i].id] = j2; break; }
    }
    root.pos[0] = +at[0] || 0; root.pos[2] = +at[1] || 0;
    keep(ctx, [0, 0.1, 0]);
    /* the bed of the rig */
    b.cb('d', 7.04, 0.17, 1.22, 0.02, 0, 0.105, 0);
    for (i = 0; i < 6; i++) for (sz = -1; sz <= 1; sz += 2) b.cyl('d', 0.07, 0.02, 10, -3.2 + i * 1.28, 0.01, sz * 0.5);
    for (sz = -1; sz <= 1; sz += 2) {
      b.cb('s', 6.24, 0.09, 0.07, 0.012, 0, 0.215, sz * 0.6);
      for (i = 0; i < 9; i++) hex(b, 'd', 0.018, 0.012, -2.8 + i * 0.7, 0.26, sz * 0.6);
      b.box('p', 6.2, 0.004, 0.03, 0, 0.251, sz * 0.47);
    }
    b.box('a', 6.3, 0.02, 1.14, 0, 0.24, 0);
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.42, 0.22, 1.3, 0.03, sx * 3.31, 0.29, 0);
      for (i = 0; i < 5; i++) b.box('d', 0.3, 0.004, 0.03, sx * 3.31, 0.401, -0.4 + i * 0.2);
      b.cyl('d', 0.1, 1.32, 14, sx * 3.31, 0.2, 0, HALF, 0, 0);
    }
    /* the outfeed tray beside the ego car: where a reading leaves the rig */
    b.cb('d', 0.44, 0.04, 0.44, 0.01, TX, 0.58, TZ);
    b.box('s', 0.03, 0.03, 0.44, TX - 0.215, 0.6, TZ); b.box('s', 0.03, 0.03, 0.44, TX + 0.215, 0.6, TZ);
    b.cb('d', 0.07, 0.56, 0.07, 0.01, TX, 0.28, TZ - 0.12); b.cyl('d', 0.09, 0.02, 12, TX, 0.01, TZ - 0.12);
    b.node(ctx, 'd', 'steelDark', { cast: true });
    b.node(ctx, 's', 'steel', { cast: true, metal: 0.32, rough: 0.4 });
    b.node(ctx, 'a', ASPH, { metal: 0, rough: 0.86 });
    b.node(ctx, 'p', 'paper', {});
    var dashes = piece(ctx, 'paper', { pos: [0, 0, 0] }, function (q) { for (i = 0; i <= 16; i++) q.box('x', 0.2, 0.004, 0.036, -3.0 + i * 0.4, 0.2512, 0); });
    var path = piece(ctx, 'gold', { pos: [EX + 0.62, RY + 0.004, 0], visible: false }, function (q) {
      var t = [], x0, x1, z0, z1, w = 0.032, UPN = [0, 1, 0];
      for (i = 0; i < 13; i++) { x0 = i * 0.15; x1 = x0 + 0.13; z0 = -0.1 * x0 * x0; z1 = -0.1 * x1 * x1; Q4(t, [x0, 0, z0 - w], [x1, 0, z1 - w], [x1, 0, z1 + w], [x0, 0, z0 + w], UPN); }
      q.put('x', { tri: t }, 0, 0, 0);
    });
    var gap = piece(ctx, OK, { pos: [EX + RIG.HL, RY + 0.004, 0] }, function (q) { q.box('x', 1, 0.004, 0.08, 0.5, 0, 0); });
    var star = piece(ctx, BAD, { pos: [0, RY + 0.3, 0.3], visible: false }, function (q) {
      var pts = [], a;
      for (i = 0; i < 16; i++) { a = i * TAU / 16; pts.push([(i % 2 ? 0.08 : 0.2) * Math.cos(a), (i % 2 ? 0.08 : 0.2) * Math.sin(a)]); }
      q.ext('x', pts, 0.03, 0, 0, 0);
    });
    star.glow = star.glowTo = 1.4; path.glow = path.glowTo = 0.8; gap.glow = gap.glowTo = 0.8;

    var G = carGeo();
    function add(g, par, color, o) { o = o || {}; o.parent = par; o.color = color; o.edge = false; o.cast = !!o.cast; return view.add(g, o); }
    function car(x, color, fixed) {
      var g = view.group({ parent: root, pos: [x, RY, 0] }), o = { g: g, nodes: [] }, k;
      o.nodes.push(add(G.c, g, color, { cast: true, metal: 0.55, rough: 0.28 }));
      o.nodes.push(add(G.k, g, INK, { metal: 0, rough: 0.16 }));
      o.nodes.push(add(G.t, g, TYRE, { cast: true, metal: 0, rough: 0.85 }));
      o.nodes.push(add(G.m, g, 'steel', { metal: 0.7, rough: 0.25 }));
      o.brake = add(G.r, g, DIMRED, {}); o.brake.glowColor = BAD; o.nodes.push(o.brake);
      o.wheels = [];
      if (fixed) o.nodes.push(add(G.v, g, TYRE, { metal: 0, rough: 0.85 }));
      else for (k = -1; k <= 1; k += 2) { o.wheels.push(add(G.w, g, TYRE, { pos: [0.36, 0.088, k * 0.205], metal: 0, rough: 0.85 })); o.nodes.push(o.wheels[o.wheels.length - 1]); }
      return o;
    }
    var ego = car(EX, cfg.ego || 'paper'), lead = car(EX + 2 * RIG.HL + RIG.GAP * 2, cfg.lead || 'navy', true);
    add(G.l, ego.g, 'steelDark', { cast: true });
    var spin = add(G.s, ego.g, LIT, { pos: [-0.12, 0.413, 0] });
    spin.glow = spin.glowTo = 0.7;
    var LX = -0.12, LY = 0.44, fans = [sector(1, -15 * D2R, 15 * D2R, 6), sector(1.5, -60 * D2R, -15 * D2R, 8), sector(1.5, 15 * D2R, 60 * D2R, 8)].map(function (g) {
      var n = add(g, ego.g, LIT, { pos: [LX, LY, 0], alpha: 0.14, metal: 0, rough: 0.6 });
      n.glowColor = LIT; n.glow = n.glowTo = 0.6;
      return n;
    });
    function show(o, on) { for (var k = 0; k < o.nodes.length; k++) o.nodes[k].visible = on; }

    function update(cs) {
      var m = modes[cs.scenario] || 'cruise', p = c01(+cs.progress || 0), t = +cs.t || 0, clock = +cs.clock || 0, acc = !STEER[m];
      var g = 2, lb = 0, eb = 0, hit = 0, run = t * 0.9, bend = 0, de = 0, ze = 0, warn = 0, a, lx, len, sb, k, f;
      if (m === 'follow') g = 3.3 - 1.35 * ease(p, 0.08, 0.7) + 0.04 * Math.sin(t * 1.3);
      else if (m === 'brake') { lb = bump(p, 0.08, 0.14, 0.5, 0.56); eb = bump(p, 0.3, 0.37, 0.66, 0.74); g = 2 - 0.85 * bump(p, 0.08, 0.36, 0.5, 0.86); }
      else if (m === 'crash') { a = c01((+cs.step + (cs.phase === 'travel' ? 0.3 * c01(+cs.u || 0) : cs.phase === 'act' ? 0.3 + 0.5 * c01(+cs.k || 0) : 1)) / (hitAt[cs.scenario] + 0.4)); g = 2 * (1 - ease(a, 0.05, 1)); hit = a >= 1 ? 1 : 0; lb = ease(a, 0.1, 0.25); if (hit) run = 0; }
      else if (m === 'sweep') g = 2 + 1.1 * Math.cos(TAU * p) * (1 - ease(p, 0.75, 1));
      else if (m === 'stall') { run = 18 * (p < 0.5 ? p - p * p : 0.25); g = 2 + 2.3 * ease(p, 0.15, 0.6); eb = ease(p, 0.05, 0.15); }
      else if (acc) g = 2 + 0.05 * Math.sin(t * 0.9);
      else {
        bend = 0.9 * Math.sin(t * 0.7); de = 0.9 * Math.sin(t * 0.7 - 0.3); ze = 0.04 * Math.sin(t * 0.7 - 0.9);
        if (m === 'challenge') { bend = Math.sin(t * 1.05) * (0.65 + 0.35 * Math.sin(t * 0.37)); de = Math.sin(t * 1.05 - 0.3) * (0.65 + 0.35 * Math.sin(t * 0.37)); ze = 0.05 * Math.sin(t * 1.05 - 0.9); }
        else if (m === 'jerk') { a = bump(p, 0.3, 0.33, 0.58, 0.62); de += a * 0.6 * (Math.sin(t * 9) > 0 ? 1 : -1); ze += a * 0.05 * Math.sin(t * 9); warn = a; }
        else if (m === 'explore') { a = 1 - ease(p, 0.15, 0.8); de += a * (0.5 * Math.sin(t * 7.3) + 0.4 * Math.sin(t * 11.1 + 1)); ze += a * 0.17 * Math.sin(t * 2.3); warn = a > 0.5 ? 1 : 0; }
        else if (m === 'offtrack') { ze = 0.54 * ease(p, 0.15, 0.6); de = 0.5 * bump(p, 0.15, 0.4, 0.5, 0.6); bend = 0.15; hit = p >= 0.6 ? 2 : 0; run = 18 * Math.min(p, 0.6); warn = ease(p, 0.3, 0.55); }
        else if (m === 'wild') { de = 0.8 * (frac(Math.sin(Math.floor(t * 3) * 12.9898) * 43758.5453) * 2 - 1); ze = 0.18 * Math.sin(t * 1.7) + 0.08 * Math.sin(t * 4.3); warn = 1; }
      }
      dashes.pos[0] = -frac(run / 0.4) * 0.4;
      ego.g.pos[2] = ze; ego.g.rot[1] = acc ? 0 : 0.14 * de;
      ego.wheels[0].rot[1] = ego.wheels[1].rot[1] = 0.45 * de;
      /* the lead car, the gap bar on the road, the brake lamps */
      show(lead, acc);
      lx = EX + 2 * RIG.HL + RIG.GAP * Math.max(0, g);
      lead.g.pos[0] = lx;
      gap.visible = acc; gap.scale[0] = Math.max(0.004, RIG.GAP * g);
      lit(gap, hit ? BAD : Math.abs(g - 2) < 0.3 ? OK : WARN, 0.8);
      lit(lead.brake, lb > 0.05 ? BAD : DIMRED, 1.5 * lb);
      lit(ego.brake, eb > 0.05 || hit ? BAD : DIMRED, hit ? 1.2 : 1.5 * eb);
      /* the reference path of the steering task */
      path.visible = !acc; path.pos[2] = 0; path.scale[2] = Math.abs(bend) < 0.04 ? 0.04 : bend;
      lit(path, hit === 2 ? BAD : warn > 0.5 ? WARN : 'gold', 0.8);
      star.visible = hit > 0;
      if (hit) {
        star.pos[0] = hit === 1 ? EX + RIG.HL : EX; star.pos[2] = hit === 1 ? 0.3 : ze + 0.3;
        star.scale[0] = star.scale[1] = 1 + 0.22 * Math.sin(clock * 9); lit(star, hit === 1 ? BAD : WARN, 1.4);
      }
      /* the sensor: the housing spins, three zones breathe in turn, a scan step lights them hard */
      spin.rot[1] = clock * 9;
      sb = cs.at === 'ego' && cs.phase === 'act' ? Math.sin(PI * c01(+cs.k || 0)) : 0;
      len = acc ? clamp(lx - RIG.HL - (EX + LX), 0.3, 2.6) : 1.5;
      fans[0].scale[0] = fans[0].scale[2] = len;
      for (k = 0; k < 3; k++) {
        f = 0.5 + 0.5 * Math.sin(clock * 3.2 - k * 2.1);
        a = cs.act === 'range' && k ? 0 : sb;
        fans[k].visible = acc ? k === 0 || !!sb : true;
        fans[k].alpha = 0.1 + 0.1 * f + 0.34 * a; fans[k].glow = fans[k].glowTo = 0.5 + 0.9 * a;
      }
    }
    update({ scenario: sc[0] && sc[0].id, progress: 0, t: 0, clock: 0 });
    var noop = function () {};
    return {
      size: [7.04, 0.75, 1.5],
      anchors: { ego: [root.pos[0] + TX, DECK, root.pos[2] + TZ] },
      acts: { ego: { rest: { dur: 0.6, run: noop }, scan: { dur: 1.6, run: noop }, range: { dur: 1.4, run: noop }, bump: { dur: 1.4, run: noop } } },
      update: update
    };
  } };

  /* ============================== BED ============================== */
  function mine(s) {
    if (!s || !s.part) return null;
    var n = String(s.part).replace(/^rl:/, '');
    return n.indexOf(':') < 0 && P[n] ? P[n] : null;
  }
  function bed(ctx, def) {
    use(ctx); def = def || {};
    var b = new Bag(), st = def.stations || [], tr = def.tracks || [], n = st.length, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, j, w, d, cx, cz, x, z, v, a;
    function see(px, pz, mx, mz) { if (px - mx < x0) x0 = px - mx; if (px + mx > x1) x1 = px + mx; if (pz - mz < z0) z0 = pz - mz; if (pz + mz > z1) z1 = pz + mz; }
    for (i = 0; i < n; i++) if (st[i].at) see(+st[i].at[0], +st[i].at[1], 1.3, 1.7);
    for (i = 0; i < tr.length; i++) for (v = tr[i].via || [], j = 0; j < v.length; j++) if (v[j] && typeof v[j] !== 'string' && v[j].length > 1) see(+v[j][0], +v[j][v[j].length - 1], 0.8, 0.8);
    if (def.custom === 'road' || def.custom === 'rl:road') { a = (def.road && def.road.at) || [0, 0]; see(+a[0] || 0, +a[1] || 0, 3.9, 1.1); }
    if (x0 > x1) { x0 = z0 = -2; x1 = z1 = 2; }
    w = x1 - x0; d = z1 - z0; cx = (x0 + x1) / 2; cz = (z0 + z1) / 2;
    keep(ctx, [cx, -0.05, cz]);
    b.cb('f', w, 0.1, d, 0.018, cx, -0.05, cz);
    b.cb('d', w + 0.16, 0.08, d + 0.16, 0.02, cx, -0.13, cz);
    for (x = Math.ceil((cx - w / 2 + 0.3) / 1.2) * 1.2; x < cx + w / 2 - 0.3; x += 1.2) b.box('d', 0.012, 0.003, d - 0.06, x, 0.0005, cz);
    for (z = Math.ceil((cz - d / 2 + 0.3) / 1.2) * 1.2; z < cz + d / 2 - 0.3; z += 1.2) b.box('d', w - 0.06, 0.003, 0.012, cx, 0.0005, z);
    for (i = 0; i < 4; i++) {                                                          // a painted border, as on a test floor
      x = i < 2 ? cx : cx + (i === 2 ? -1 : 1) * (w / 2 - 0.16); z = i < 2 ? cz + (i ? 1 : -1) * (d / 2 - 0.16) : cz;
      b.box('m', i < 2 ? w - 0.28 : 0.04, 0.004, i < 2 ? 0.04 : d - 0.28, x, 0.002, z);
    }
    for (i = 0; i < n; i++) if (st[i].at) corner(st[i], st[i].at);
    function corner(s, at) {
      var p = mine(s), r = +s.rot || 0;
      if (!p) return;
      if (Math.abs(r) > 6.3) r = r * PI / 180;
      b.at(+at[0], 0, +at[1], 0, r, 0, function () {
        var L = 0.2, t = 0.04, sx, k, zz;
        for (sx = -1; sx <= 1; sx += 2) for (k = 0; k < 2; k++) {
          zz = p.bay[k] + (k ? -t / 2 : t / 2);
          b.box('m', L, 0.004, t, sx * (0.8 - L / 2), 0.002, zz);
          b.box('m', t, 0.004, L - t, sx * (0.8 - t / 2), 0.002, zz + (k ? -1 : 1) * L / 2);
        }
      });
    }
    b.node(ctx, 'f', 'surface2', { cast: true, metal: 0.05, rough: 0.72 });
    b.node(ctx, 'm', 'gold', { metal: 0, rough: 0.6 });
    b.node(ctx, 'd', 'steelDark', { cast: true });
    return { size: [w, d], center: [cx, cz], y: 0 };
  }

  CKStage.world('rl', { deck: DECK, bed: bed, parts: P, tokens: T, tracks: TR, customs: C });
})();
