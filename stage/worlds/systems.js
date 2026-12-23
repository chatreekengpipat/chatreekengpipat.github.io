/* ============================================================================
   CKStage world "systems" · the delivery floor of an ERP programme
   A clean data-centre and control-room floor. Concept models, not a real system.

   CATALOGUE (scene authors: this comment is all you need)

   Units and layout
   - Deck height 0.62 for every part: in = [-0.8, 0.62, 0], out = [0.8, 0.62, 0].
     Both sit at the outer ends of an open dock, free from above and from the
     side. work = [0, 0.62, 0] unless a part says otherwise.
   - A station's origin lies ON the product line (x runs along it). The body of
     most parts stands behind the line (toward -z); their front limit is z +0.3.
     Parts the product passes through (gateway, gate, bin, bench, stamp, loader)
     straddle the line. Every part is 1.6 wide; size = [width, height, depth].
   - Default pitch between stations: 2.4. Colours follow the page tokens in both
     themes; lamps are fixed green / amber / red.
   - Every part has rest (0.6 s), idle(t) and glow(v). glow lights the dock lips
     and a frame on the floor round the station in gold. Acts HOLD their end
     picture until another act starts on that station, unless marked (returns).
   - opt on every part: accent (or color) = a SAP3D colour name or CSS colour for
     the coloured pieces, default 'navy'. Names are engraved in capitals, 12
     characters at most, A-Z 0-9 / - . + : _ & % # > < = * ( ).
   - "draws / tris" = draw calls and triangles of one part, hidden pieces included.

   PARTS

   tower    a system as a server rack: glass door, blade rows, two LED columns,
            name plate, roof fan, beacon, data port facing the line.
            size [1.6, 2.2, 1.3] · top [0, 2.16, -0.52] (tall: 2.38) · 10 draws / 2,350 tris
            opt: name ('SYSTEM'; e.g. 'S/4HANA', 'LEGACY', 'BANK', 'TAX PORTAL', 'MES', 'BW'),
                 tall (false; true = body 2.08 high instead of 1.86)
            process 2.4  a light bar sweeps the blades top to bottom three times, LEDs flicker, the fan spins up (returns)
            send    1.6  three rings pulse outward from the data port (returns)
            receive 1.6  three rings close in on the data port (returns)
            down    1.8  the fan runs down and stops, LEDs turn amber, the beacon blinks red and stays red
            idle: fan turns, a slow scan bar. A good hub: its glow is the lit dock and floor frame.

   gateway  integration gateway (API, middleware): a ring on the line with a six-blade iris,
            two collars with lugs, a status ring. AT REST THE IRIS IS CLOSED.
            size [1.6, 1.45, 1.4] · work [-0.56, 0.62, 0] (the product waits on the in side) · top [0, 1.61, 0] · 12 draws / 3,160 tris
            opt: name ('API')
            rest  0.6  the iris opens, green: the product just passes
            pass  1.4  the iris opens, the status ring turns green
            block 1.5  the iris twitches and stays shut, the ring blinks red and stays red
            map   2.2  the two collars counter-rotate half a turn (a field mapping), then the iris opens green
            idle: collars drift, status ring breathes.
            After block the product still leaves through the ring: make block the last step, or go on by air.

   queue    message queue: a tilted lane of slots behind the line with lit message blocks, a sign.
            size [1.6, 1.5, 1.25] · top [0, 1.62, -0.6] · 6 draws / 1,100 tris
            opt: name ('QUEUE'), slots 3..6 (5), fill 0..slots-1 (3) messages waiting at rest
            enqueue 1.3  one block drops into the next free slot (fill + 1 messages stay)
            drain   2.0  starts with fill + 1 messages; they lift out one by one from the head until the lane is empty
            stuck   1.6  the head message shakes, turns amber, blinks and stays amber
            idle: the messages breathe.

   station  landscape station (DEV, QAS, PRD): a sign gantry with a hoist over the line and a three-lamp signal.
            size [1.6, 2.2, 1.05] · top [0, 2.3, -0.3] · 6 draws / 1,830 tris
            opt: name ('DEV')
            import 2.6  the hoist comes down, grips the product, lifts it and sets it down; signal amber, then green
            hold   1.6  the hoist dips and stops; the signal blinks amber and stays amber
            idle: the red signal lamp breathes.

   monitor  monitor wall: screens with bar charts on a truss behind the line.
            size [1.6, 1.7, 1.25] · top [0, 1.86, -0.6] · 7 draws / 860 tris
            opt: screens 2..4 (3), alertAt 1..screens (2) = the screen that alerts
            alert 1.5  one screen gets a red frame and banner, blinking then steady
            clear 1.4  the red alert fades, then every bar and header turns green
            trend 2.0  the bars grow from low to full
            idle: the bars waver.

   bench    test bench: a cabinet with a table, two clamp jaws, a header with check lamps.
            size [1.6, 1.5, 1.15] · top [0, 1.62, -0.3] · 8 draws / 1,180 tris
            opt: checks 3..6 (4), failAt 1..checks (3) = the lamp that fails
            test   2.4  the jaws clamp the product, the lamps go green one by one, the jaws release
            fail   2.4  the jaws clamp; lamps go green up to failAt - 1, lamp failAt blinks red and stays red, the jaws stay shut
            retest 2.6  starts clamped with the red lamp; it clears, the remaining lamps go green, the jaws release
            idle: the panel light breathes.

   bin      defect bin: a glass pit in the line with two ramps, a hinged lid, a lamp mast, a label.
            AT REST THE LID IS OPEN.
            size [1.6, 1.25, 0.8] · work [0, 0.26, 0] (the pit floor: the product slides down into it) · top [0, 1.3, 0] · 7 draws / 1,420 tris
            opt: name ('DEFECT')
            drop   1.6  the lid shuts over the product, the lamp blinks red; the lid opens again at the end, the lamp stays red
            return 1.8  the lamp goes red, amber, green; green chevrons run up the out ramp (a fixed defect comes back)
            idle: the lamp breathes.
            The engine moves the hero product on to out after every act, so it climbs out by itself.
            To leave something in the bin, send it there with emit (it flies to top and disappears).

   stamp    sign-off press: column, head with a seal lamp, a die on a ram, an anvil.
            size [1.6, 2.0, 1.1] · top [0, 2.22, -0.1] · 6 draws / 1,750 tris
            opt: name ('SIGN-OFF')
            approve 1.5  the die comes down over the product, dwells and lifts; seal lamp and anvil frame turn green
            reject  1.5  the die stops half way, judders and goes back; the seal blinks red and stays red
            idle: the front strip breathes.

   gate     cutover gate: two pillars, a lintel with the name on both faces, a lift door of bars,
            a five-step countdown gauge, a beacon. AT REST THE DOOR IS CLOSED, beacon red.
            size [1.6, 2.05, 1.4] · work [-0.56, 0.62, 0] (the product waits on the in side) · top [0.1, 2.3, 0] · 7 draws / 1,570 tris
            opt: name ('CUTOVER')
            rest   0.6  the door lifts, beacon green: the product just passes
            open   2.6  the gauge counts down 5 to 0 in amber, the beacon blinks amber then green, the door lifts into the lintel
            close  1.4  starts open; the door drops shut, beacon red, the gauge refills
            freeze 1.6  the door rattles and stays shut, the gauge shows full amber, the beacon blinks amber and stays amber
            idle: the beacon breathes.
            After close or freeze the product still leaves through the door: make it the last step, or go on by air.

   loader   migration loader: a hopper with crates over a validator tunnel with a glass window,
            two gauge bars (upper = source, lower = target), a reject tray in front.
            size [1.6, 1.85, 1.1] · top [0, 1.98, 0] · 9 draws / 1,530 tris
            opt: name ('LOADER')
            load      2.2  a scan frame sweeps the tunnel and back, the target bar fills in five steps, both bars end green
            rejectRow 1.8  the scan frame stops over the product and flashes red, a red row slides out to the tray, the target bar stops short in amber
            reconcile 2.0  source and target bars start apart, wobble and settle level, then both turn green
            idle: the scan frame drifts along the tunnel.

   desk     workshop desk (specification, design, training): drawers, a document stand with a titled sheet,
            a page stack, a lamp, a small terminal.
            size [1.6, 1.4, 1.3] · top [0, 1.52, -0.6] · 10 draws / 1,230 tris
            opt: name ('SPEC') = title on the sheet, e.g. 'FD', 'DESIGN', 'TRAINING'
            write  2.0  pages stack up on the desk in six steps
            review 2.0  the stack stays; the lamp sweeps across with a light cone
            sign   1.4  the stack stays; a brass seal pops onto the sheet
            idle: the terminal lines breathe.

   board    planning board (register, backlog, tracker): a titled panel with card rows on a stand.
            size [1.6, 1.85, 1.3] · top [0, 1.98, -0.62] · 9 draws / 1,030 tris
            opt: name ('BACKLOG'), rows 3..5 (4), cols 3..4 (4)
            add  1.4  a card rises from the product and flies into the bottom-left cell
            move 1.4  keeps that card; the card in the second row moves one column to the right
            done 1.6  keeps both; the top row turns green
            idle: the header light breathes.

   vault    secure store (reference data, archive, evidence): a steel body, a round door with a wheel,
            a keypad, a label, lit cartridges on shelves inside.
            size [1.6, 1.75, 1.3] · top [0, 1.92, -0.5] · 9 draws / 1,830 tris
            opt: name ('VAULT')
            store 2.8  the wheel spins, the door swings open, a lit cartridge rises from the product and flies in, the door shuts, lamp green
            fetch 2.8  the same cycle; the cartridge comes out and lands on the product
            idle: the wheel sways, the lamp breathes.

   TOKENS (origin at the bottom centre, each fits 0.34 x 0.30 x 0.34)
   packet   a small data cartridge with a glowing core. opt: accent = core colour. top 0.42 · 2 draws / 364 tris
   crate    a transport crate with corner posts, skids and label plates. opt: accent = body colour ('brass'). top 0.5 · 2 draws / 264 tris
   ticket   a card on a base with a coloured band and tab. State: open = red, fixed = amber, closed = green, new = blue.
            opt: state ('open'), or states = one state per step, e.g. ['open', 'open', 'fixed', 'closed'].
            A step's set: { state: 'fixed' } changes it (the engine applies it half way through that step's act). top 0.5 · 3 draws / 118 tris
   idoc     a segmented document cartridge: four slabs on a tray. opt: accent = tray colour. top 0.46 · 2 draws / 252 tris
   doc      a paper sheet on a slanted clipboard. opt: accent = clipboard colour. top 0.44 · 2 draws / 168 tris

   TRACKS (kind in tracks[].kind; a run goes from one station's out to the next station's in,
   through any [x, z] waypoints given between the two ids; a waypoint gets a turntable, hub or elbow)
   rail     a floor transport rail on posts with travelling lights. opt: accent = light colour.
   belt     a conveyor on legs with moving cleats.
   pipe     a clear data pipe on short stands with travelling light rings; the product glides inside.
            It starts and ends 0.1 short of the anchors, so they stay free. opt: accent = ring colour.
   air      no geometry: the engine hops the product in an arc (lift 0.9).
   Cost: the frames of all rail, belt and pipe runs of a scene share at most 4 draw calls; every straight
   stretch adds 1 (its moving marks). A 2.2 long stretch: rail 500, belt 540, pipe 1,030 triangles.
   Do not look for arm, mobile robot or gantry here: they are in the movers kit.

   BED  a raised floor slab (top at y = 0) with tile seams and painted bay corners under this world's
   parts; it follows the stations and waypoints. 3 draws, about 300 triangles plus 96 per station.

   MEASURED  9 stations, 8 runs, 6 products on the line: about 100 draw calls and 20,500 triangles
   (budget 170 and 110,000). All 13 parts once: 106 draw calls, 20,850 triangles.
   ============================================================================ */
(function () {
  'use strict';
  if (!window.CKStage || !CKStage.world) return;

  var PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
  var DECK = 0.62;                                   // the one deck height of this world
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

  var P = {}, T = {}, TR = {};

  /* ============================== PARTS ============================== */

  /* ---- tower: a system as a server rack ---- */
  P.tower = { size: [1.6, 2.2, 1.3], bay: [-0.98, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.5, -0.62]), H = opt.tall ? 2.08 : 1.86, zc = -0.62, zf = -0.30, zb = -0.94, PORT = DECK + 0.17;
    var y0 = 0.90, y1 = H - 0.30, bh = y1 - y0, ym = (y0 + y1) / 2, n = Math.max(3, Math.round((bh - 0.03) / 0.105)), pt = (bh - 0.03) / n, i, j, y, sx;
    b.cb('d', 0.80, 0.08, 0.56, 0.012, 0, 0.04, zc);                                  // recessed plinth
    b.cb('s', 0.88, y0 - 0.08, 0.64, 0.02, 0, (y0 + 0.08) / 2, zc);                   // lower cabinet
    b.cb('s', 0.88, 0.30, 0.64, 0.02, 0, H - 0.15, zc);                               // header
    b.box('s', 0.78, bh, 0.03, 0, ym, zb + 0.016);                                    // back of the bay
    b.box('d', 0.775, bh, 0.012, 0, ym, zb + 0.04);
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.055, bh + 0.02, 0.64, 0.014, sx * 0.4125, ym, zc);                  // bay sides
      b.box('e', 0.026, bh, 0.014, sx * 0.4125, ym, zf + 0.004);
      for (j = 0; j < 6; j++) b.q('d', 0.42, 0.022, sx * 0.4425, 0.33 + j * 0.056, zc, 0, sx * HALF, 0);   // side vents
    }
    for (i = 0; i < n; i++) {                                                          // blades, handles, LED columns
      y = y0 + 0.015 + pt * (i + 0.5);
      b.cb('d', 0.75, pt - 0.02, 0.46, 0.006, 0, y, zc - 0.03);
      b.box('s', 0.026, pt - 0.045, 0.014, 0.335, y, -0.415);
      b.q('s', 0.05, pt * 0.34, 0.02, y, -0.417); b.q('s', 0.05, pt * 0.34, 0.1, y, -0.417); b.q('s', 0.05, pt * 0.34, 0.18, y, -0.417);
      b.q('l', 0.05, pt * 0.3, -0.3, y, -0.417); b.q('l', 0.05, pt * 0.3, -0.225, y, -0.417);
    }
    b.box('g', 0.77, bh - 0.02, 0.01, 0, ym, zf - 0.012);                             // glass door in its frame
    b.box('d', 0.03, bh, 0.024, -0.372, ym, zf - 0.006); b.box('d', 0.03, bh, 0.024, 0.372, ym, zf - 0.006);
    b.box('d', 0.774, 0.03, 0.024, 0, y0 + 0.015, zf - 0.006); b.box('d', 0.774, 0.03, 0.024, 0, y1 - 0.015, zf - 0.006);
    b.cb('s', 0.018, 0.22, 0.026, 0.005, 0.335, ym, zf + 0.014);
    plate(b, opt.name || 'SYSTEM', 0, H - 0.15, zf + 0.004, 0.76, 0.19);
    b.box('n', 0.886, 0.03, 0.646, 0, y1 + 0.028, zc);                                // accent belt and roof cap
    b.cb('n', 0.90, 0.035, 0.66, 0.012, 0, H + 0.0175, zc);
    b.ring('s', 0.2, 0.165, 0.03, 24, 0, H + 0.05, zc);                               // roof fan well and guard
    b.cyl('d', 0.165, 0.006, 24, 0, H + 0.038, zc);
    b.box('s', 0.39, 0.008, 0.014, 0, H + 0.068, zc); b.box('s', 0.014, 0.008, 0.39, 0, H + 0.068, zc);
    b.cyl('d', 0.052, 0.02, 12, 0.33, H + 0.045, zf - 0.09);                          // beacon collar
    for (i = 0; i < 4; i++) b.q('d', 0.5, 0.02, 0, 0.2 + i * 0.05, zf + 0.0025);
    b.lathe('d', [[0.078, 0], [0.112, 0], [0.112, 0.03], [0.078, 0.03]], 20, 0, PORT, zf, HALF, 0, 0);   // data port
    b.lathe('l', [[0.078, 0], [0, 0]], 20, 0, PORT, zf + 0.018, HALF, 0, 0);
    b.cb('d', 0.5, 0.05, 0.1, 0.012, 0, DECK - 0.03, -0.265);                         // bridge to the dock
    dock(b, -0.8, 0.8);
    bay(b, -0.98, 0.3);
    var N = b.nodes(ctx, opt.accent || opt.color);
    var fan = piece(ctx, 'steel', { pos: [0, H + 0.052, zc] }, function (q) {
      for (var f = 0; f < 5; f++) q.box('x', 0.115, 0.006, 0.056, 0.092 * Math.cos(f * TAU / 5), 0, -0.092 * Math.sin(f * TAU / 5), 0.42, f * TAU / 5, 0);
      q.cyl('x', 0.036, 0.02, 10, 0, 0, 0);
    });
    var wave = piece(ctx, LIT, { pos: [0, y1, -0.412] }, function (q) { q.box('x', 0.74, 0.06, 0.006, 0, 0, 0); });
    var ring = piece(ctx, LIT, { pos: [0, PORT, zf + 0.04], visible: false }, function (q) { q.ring('x', 0.11, 0.086, 0.008, 28, 0, 0, 0, HALF, 0, 0); });
    var lamp = piece(ctx, OK, { pos: [0.33, H + 0.055, zf - 0.09] }, function (q) { dome(q, 'x', 0.042, 0, 0, 0); });
    var st = { boost: 0, stop: 0, scan: 1, t: 0 }, ph = phaseOf(ctx);
    function leds(c, v) { if (N.l) { N.l.color = c; N.l.glow = N.l.glowTo = v; } }
    function reset() {
      st.boost = 0; st.stop = 0; st.scan = 1;
      wave.visible = true; wave.scale[1] = 0.3; wave.glow = wave.glowTo = 0.3;
      ring.visible = false; leds(LIT, 0.15); lit(lamp, OK, 0.6);
    }
    function idle(t) {
      st.t = t;
      if (!st.stop) fan.rot[1] = -(t * 2.6 + st.boost);
      if (st.scan) wave.pos[1] = y1 - 0.03 - frac(t * 0.16 + ph) * (bh - 0.06);
    }
    function ping(k, inward) {
      var u = frac(k * 3), e = bump(k, 0, 0.08, 0.92, 1), s = inward ? 3.2 - u * 2.2 : 1 + u * 2.2, a = (inward ? u : 1 - u) * e;
      ring.visible = a > 0.01; ring.scale[0] = ring.scale[1] = s; ring.alpha = a; ring.glow = ring.glowTo = 1.5 * a;
      leds(LIT, 0.15 + 0.75 * a);
    }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      process: { dur: 2.4, run: function (k) {
        reset();
        if (k <= 0 || k >= 1) return;
        var e = bump(k, 0, 0.1, 0.9, 1);
        st.scan = 0; st.boost = ss(k) * TAU * 4;
        wave.pos[1] = y1 - 0.04 - frac(k * 2.999) * (bh - 0.08); wave.scale[1] = 0.3 + 0.9 * e; wave.glow = wave.glowTo = 0.3 + 1.1 * e;
        leds(LIT, 0.15 + 0.85 * e * (0.55 + 0.45 * blink(k, 9)));
        fan.rot[1] = -(st.t * 2.6 + st.boost);
      } },
      send: { dur: 1.6, run: function (k) { reset(); if (k > 0 && k < 1) ping(k, false); } },
      receive: { dur: 1.6, run: function (k) { reset(); if (k > 0 && k < 1) ping(k, true); } },
      down: { dur: 1.8, run: function (k) {
        reset();
        if (k <= 0) return;
        var x = Math.min(1, k / 0.45);
        st.stop = 1; st.scan = 0; wave.visible = false;
        fan.rot[1] = -2.6 * 1.8 * (Math.min(k, 0.45) - 0.45 * (x * x * x - x * x * x * x / 2));   // the fan runs down and stops
        leds(k > 0.32 || frac(k * 16) < 0.5 ? WARN : LIT, 0.5);
        lit(lamp, BAD, k < 0.9 ? 0.4 + 1.0 * blink(k, 5) : 1.3);
      } }
    };
    reset(); idle(0);
    return { anchors: io([0, H + 0.3, zc + 0.1]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- gateway: an iris in a ring, on the line ---- */
  function bladeGeo() {
    if (SHARED.blade) return SHARED.blade;
    var t = [], A = 0.362, RP = 0.45, a0 = -0.14, a1 = 1.9, m = 12, j;
    function pt(r, a) { return [r * Math.cos(a) - RP, r * Math.sin(a), 0]; }
    function ro(f) { return 0.5 - (0.5 - A - 0.03) * ss((f - 0.5) / 0.5); }
    for (j = 0; j < m; j++) {
      var fa = j / m, fb = (j + 1) / m, aa = a0 + (a1 - a0) * fa, ab = a0 + (a1 - a0) * fb;
      Q4(t, pt(A, aa), pt(ro(fa), aa), pt(ro(fb), ab), pt(A, ab), [0, 0, 1]);
    }
    return (SHARED.blade = mk(t));
  }
  P.gateway = { size: [1.6, 1.45, 1.4], bay: [-0.68, 0.68], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.045, 0]), CY = DECK + 0.17, RO = 0.56, RI = 0.35, RP = 0.45, PHI = 0.86, acc = accOf(opt), blades = [], i, th;
    b.lathe('s', [[RI, -0.13], [RO - 0.02, -0.13], [RO, -0.11], [RO, 0.11], [RO - 0.02, 0.13], [RI, 0.13], [RI, 0.028], [0.52, 0.028], [0.52, -0.028], [RI, -0.028], [RI, -0.13]], 32, 0, CY, 0, 0, 0, -HALF);
    b.lathe('e', [[RO + 0.004, -0.03], [RO + 0.004, 0.03]], 32, 0, CY, 0, 0, 0, -HALF);
    b.cb('d', 0.44, 0.09, 1.2, 0.02, 0, 0.045, 0);                                    // cradle
    b.cb('d', 0.36, 0.44, 0.2, 0.025, 0, 0.29, 0.47); b.cb('d', 0.36, 0.44, 0.2, 0.025, 0, 0.29, -0.47);
    plate(b, opt.name || 'API', 0, 0.3, 0.574, 0.3, 0.13);
    dock(b, -0.8, -0.04, [-0.62]); dock(b, 0.04, 0.8, [0.62]);
    bay(b, -0.68, 0.68);
    var N = b.nodes(ctx, acc);
    function collar(sign) {
      return piece(ctx, acc, { pos: [sign * 0.086, CY, 0] }, function (q) {
        q.ring('x', 0.598, RO - 0.004, 0.05, 32, 0, 0, 0, 0, 0, -HALF);
        for (var j = 0; j < 12; j++) if (j % 6) q.cb('x', 0.05, 0.05, 0.09, 0.008, 0, 0.61 * Math.cos(j * TAU / 12), 0.61 * Math.sin(j * TAU / 12), j * TAU / 12, 0, 0);
      });
    }
    var c1 = collar(-1), c2 = collar(1), bg = bladeGeo();
    for (i = 0; i < 6; i++) {
      th = i * TAU / 6;
      blades.push(ctx.view.add(bg, { parent: ctx.root, pos: [(i - 2.5) * 0.007, CY + RP * Math.sin(th), -RP * Math.cos(th)], rot: [0, HALF, th + PHI], color: 'steelDark', metal: 0.55, rough: 0.3, edge: false, cast: false }));
    }
    var status = piece(ctx, LIT, { pos: [0, CY, 0] }, function (q) {
      q.lathe('x', [[0.418, 0], [0.368, 0]], 32, 0.1325, 0, 0, 0, 0, -HALF);
      q.lathe('x', [[0.418, 0], [0.368, 0]], 32, -0.1325, 0, 0, 0, 0, HALF);
    });
    var st = { map: 0, busy: 0, t: 0 }, ph = phaseOf(ctx);
    function iris(o) { var g = PHI * (1 - o), j; for (j = 0; j < 6; j++) blades[j].rot[2] = j * TAU / 6 + g; }
    function turn() { c1.rot[0] = st.t * 0.1 + st.map; c2.rot[0] = -st.t * 0.1 - st.map; }
    function reset() { st.map = 0; st.busy = 0; iris(0); lit(status, LIT, 0.35); turn(); }
    function idle(t) { st.t = t; turn(); if (!st.busy) status.glow = status.glowTo = 0.35 + 0.2 * Math.sin(t * 1.9 + ph * TAU); }
    var acts = {
      rest: { dur: 0.6, run: function (k) { reset(); if (k <= 0) return; st.busy = 1; iris(ease(k, 0, 0.75)); lit(status, OK, 0.3 + 0.4 * ease(k, 0, 0.5)); } },
      pass: { dur: 1.4, run: function (k) { reset(); if (k <= 0) return; st.busy = 1; iris(ease(k, 0.12, 0.62)); lit(status, OK, 0.5 + 0.8 * ease(k, 0.05, 0.3)); } },
      block: { dur: 1.5, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; iris(0.13 * bump(k, 0.04, 0.14, 0.16, 0.24) + 0.08 * bump(k, 0.4, 0.48, 0.5, 0.58));
        lit(status, BAD, k < 0.8 ? 0.5 + 0.9 * blink(k, 5) : 1.3);
      } },
      map: { dur: 2.2, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; st.map = ss(ramp(k, 0.04, 0.66)) * PI; turn(); iris(ease(k, 0.7, 0.95));
        if (k < 0.7) lit(status, LIT, 0.5 + 0.7 * blink(k, 8)); else lit(status, OK, 1.2);
      } }
    };
    reset();
    return { anchors: io([0, CY + 0.82, 0], [-0.56, DECK, 0]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- queue: a tilted lane of message slots behind the line ---- */
  P.queue = { size: [1.6, 1.5, 1.25], bay: [-0.9, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.52, 0.4, -0.64]), n = clamp(Math.round(opt.slots || 5), 3, 6), fill = clamp(opt.fill == null ? 3 : Math.round(opt.fill), 0, n - 1), W = 1.32, p = W / n, TL = 0.42, O = [0, 1.0, -0.56], i, sx;
    b.at(O[0], O[1], O[2], TL, 0, 0, function () {
      b.cb('s', W + 0.06, 0.04, 0.42, 0.01, 0, 0, 0);
      b.cb('s', W + 0.06, 0.075, 0.028, 0.006, 0, 0.05, 0.2); b.cb('s', W + 0.06, 0.075, 0.028, 0.006, 0, 0.05, -0.2);
      b.cb('d', 0.03, 0.1, 0.43, 0.006, -W / 2 - 0.02, 0.05, 0); b.cb('d', 0.03, 0.1, 0.43, 0.006, W / 2 + 0.02, 0.05, 0);
      for (i = 1; i < n; i++) b.box('d', 0.022, 0.084, 0.37, -W / 2 + p * i, 0.062, 0);
      b.q('d', W, 0.37, 0, 0.0225, 0, -HALF, 0, 0);
      b.q('l', 0.05, 0.05, W / 2 + 0.02, 0.1025, 0.12, -HALF, 0, 0);                  // head marker
    });
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('d', 0.06, 0.97, 0.06, 0.01, sx * 0.52, 0.485, -0.64);
      b.cb('d', 0.2, 0.03, 0.5, 0.008, sx * 0.52, 0.015, -0.62);
      b.box('d', 0.03, 0.36, 0.03, sx * 0.42, 1.24, -0.775);
    }
    b.box('d', 1.0, 0.04, 0.04, 0, 0.45, -0.64);
    plate(b, opt.name || 'QUEUE', 0, 1.38, -0.77, 0.84, 0.17);
    dock(b, -0.8, 0.8);
    bay(b, -0.9, 0.3);
    var N = b.nodes(ctx, accOf(opt));
    var bar = piece(ctx, LIT, { pos: [0, O[1], O[2]] }, function (q) { q.at(0, 0, 0, TL, 0, 0, function () { q.box('x', 1, 0.055, 0.3, 0.5, 0.05, 0); }); });
    var blk = piece(ctx, LIT, { pos: [0, O[1], O[2]], visible: false }, function (q) { q.at(0, 0, 0, TL, 0, 0, function () { q.cb('x', p - 0.045, 0.056, 0.3, 0.008, 0, 0.05, 0); }); });
    var st = { busy: 0 }, ph = phaseOf(ctx), cT = Math.cos(TL), sT = Math.sin(TL);
    function show(h, t) { var len = p * (t - h) - 0.03; bar.visible = len > 0.01; bar.pos[0] = W / 2 - p * t + 0.015; bar.scale[0] = Math.max(0.01, len); }
    function blkAt(j, lift, s) { blk.visible = s > 0.01; blk.pos[0] = W / 2 - p * (j + 0.5); blk.pos[1] = O[1] + lift * cT; blk.pos[2] = O[2] + lift * sT; blk.scale[0] = blk.scale[1] = blk.scale[2] = Math.max(0.01, s); }
    function reset() { st.busy = 0; show(0, fill); blk.visible = false; lit(blk, LIT, 0.5); bar.glow = bar.glowTo = 0.3; }
    function idle(t) { if (!st.busy) bar.glow = bar.glowTo = 0.3 + 0.2 * Math.sin(t * 2.1 + ph * TAU); breathe(N, t, ph); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      enqueue: { dur: 1.3, run: function (k) {
        reset();
        if (k <= 0) return;
        var f = ramp(k, 0.05, 0.7), drop = 1 - f * f;
        if (k < 0.72) { blkAt(fill, 0.36 * drop, 1); lit(blk, LIT, 0.6 + 0.6 * (1 - f)); }
        else { show(0, fill + 1); st.busy = 1; bar.glow = bar.glowTo = 0.3 + 0.9 * (1 - ramp(k, 0.72, 1)); }
      } },
      drain: { dur: 2.0, run: function (k) {
        reset();
        if (k <= 0) return;
        var m = fill + 1, u = ramp(k, 0.04, 0.96) * m, j = Math.min(m - 1, Math.floor(u)), f = u - j;
        if (k >= 0.96) { show(0, 0); return; }
        show(j + 1, m); blkAt(j, 0.3 * ease(f, 0, 0.8), 1 - ease(f, 0.45, 1)); lit(blk, LIT, 0.9);
      } },
      stuck: { dur: 1.6, run: function (k) {
        reset();
        if (k <= 0) return;
        show(1, fill + 1); blkAt(0, 0, 1);
        blk.pos[0] += Math.sin(k * 60) * 0.012 * (1 - ramp(k, 0.1, 0.7));
        lit(blk, WARN, k < 0.8 ? 0.5 + 0.8 * blink(k, 5) : 1.1);
      } }
    };
    reset();
    return { anchors: io([0, 1.62, -0.6]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- station: DEV / QAS / PRD, a sign gantry with a hoist and a signal ---- */
  P.station = { size: [1.6, 2.2, 1.05], bay: [-0.72, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.64, 0.9, -0.5]), zF = -0.5, HB = 1.84, G0 = 1.34, GD = DECK + 0.31, LX = 0.64, LYS = [1.37, 1.22, 1.07], LC = [BAD, WARN, OK], i, sx, sz;
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.1, HB, 0.1, 0.012, sx * 0.64, HB / 2, zF);
      b.cb('d', 0.26, 0.03, 0.3, 0.008, sx * 0.64, 0.015, zF);
      for (sz = -1; sz <= 1; sz += 2) hex(b, 's', 0.02, 0.016, sx * 0.64 + 0.09, 0.03, zF + sz * 0.11), hex(b, 's', 0.02, 0.016, sx * 0.64 - 0.09, 0.03, zF + sz * 0.11);
      b.ext('d', [[0, 0], [-sx * 0.22, 0], [0, -0.22]], 0.03, sx * 0.59, HB - 0.065, zF);
      b.box('d', 0.03, 0.1, 0.03, sx * 0.36, HB + 0.04, zF);
    }
    b.cb('s', 1.5, 0.13, 0.13, 0.014, 0, HB, zF);                                     // beam
    b.cb('d', 0.96, 0.26, 0.04, 0.01, 0, HB + 0.195, zF);                             // sign, above the beam
    b.text('s', opt.name || 'DEV', 0, HB + 0.205, zF + 0.0235, 0.8, 0.15);
    b.box('n', 0.964, 0.03, 0.044, 0, HB + 0.08, zF);
    b.cb('s', 0.11, 0.1, 0.62, 0.012, 0, HB, zF + 0.3);                               // jib over the line
    b.ext('d', [[0, 0], [0.28, 0], [0, -0.24]], 0.03, 0, HB - 0.05, zF + 0.065, 0, -HALF, 0);
    b.cb('d', 0.2, 0.12, 0.2, 0.012, 0, HB - 0.11, 0);                                // trolley
    b.cyl('d', 0.04, 0.1, 12, 0, HB - 0.22, 0);
    b.cb('d', 0.17, 0.5, 0.09, 0.012, LX, 1.22, zF + 0.095);                          // signal housing
    for (i = 0; i < 3; i++) {
      b.ring('s', 0.056, 0.043, 0.012, 14, LX, LYS[i], zF + 0.143, HALF, 0, 0);
      b.box('d', 0.12, 0.012, 0.05, LX, LYS[i] + 0.062, zF + 0.165);
    }
    dock(b, -0.8, 0.8);
    bay(b, -0.72, 0.3);
    var N = b.nodes(ctx, accOf(opt));
    var hoist = piece(ctx, accOf(opt), { pos: [0, G0, 0], cast: true }, function (q) {
      var s, t;
      q.cyl('x', 0.022, 0.62, 10, 0, 0.345, 0);
      q.cb('x', 0.46, 0.035, 0.46, 0.008, 0, 0.0175, 0);
      q.cb('x', 0.13, 0.05, 0.13, 0.008, 0, 0.06, 0);
      for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) q.cb('x', 0.036, 0.17, 0.036, 0.006, s * 0.205, -0.085, t * 0.205);
    });
    var lamp = piece(ctx, BAD, { pos: [LX, LYS[0], zF + 0.143] }, function (q) { q.lathe('x', [[0.043, 0], [0.034, 0.012], [0, 0.018]], 12, 0, 0, 0, HALF, 0, 0, true); });
    var st = { busy: 0, i: 0 }, ph = phaseOf(ctx), ride = { y: 0 };
    function sig(i, v) { st.i = i; lamp.pos[1] = LYS[i]; lit(lamp, LC[i], v); }
    function reset() { st.busy = 0; hoist.pos[1] = G0; ride.y = 0; sig(0, 0.7); }
    function idle(t) { if (!st.busy) lamp.glow = lamp.glowTo = 0.6 + 0.25 * Math.sin(t * 1.6 + ph * TAU); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      'import': { dur: 2.6, run: function (k) {
        reset();
        if (k <= 0) return ride;
        var g = bump(k, 0.02, 0.2, 0.84, 0.98), l = bump(k, 0.28, 0.46, 0.58, 0.76);
        st.busy = 1; ride.y = 0.36 * l; hoist.pos[1] = G0 - (G0 - GD) * g + ride.y;
        if (k < 0.84) sig(1, 0.6 + 0.6 * blink(k, 7)); else sig(2, 1.2);
        return ride;
      } },
      hold: { dur: 1.6, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; hoist.pos[1] = G0 - 0.1 * bump(k, 0.05, 0.25, 0.3, 0.5);
        sig(1, k < 0.75 ? 0.5 + 0.8 * blink(k, 5) : 1.1);
      } }
    };
    reset();
    return { anchors: io([0, 2.3, -0.3]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- monitor: a wall of screens on a truss ---- */
  P.monitor = { size: [1.6, 1.7, 1.25], bay: [-0.92, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.56, 0.8, -0.7]), n = clamp(Math.round(opt.screens || 3), 2, 4), TW = 1.44, gap = 0.03, w = (TW - gap * (n - 1)) / n, h = 0.36, O = [0, 1.32, -0.6], TL = -0.16;
    var at = clamp(Math.round(opt.alertAt || 2), 1, n) - 1, rnd = ctx.rand ? ctx.rand(11) : Math.random, i, sx;
    function sxOf(i) { return -TW / 2 + w / 2 + i * (w + gap); }
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('d', 0.07, 1.6, 0.07, 0.01, sx * 0.56, 0.8, -0.7);
      b.cb('d', 0.3, 0.03, 0.46, 0.008, sx * 0.56, 0.015, -0.66);
      b.box('s', 1.376, 0.02, 0.02, 0, 0.62, -0.7, 0, 0, sx * 0.62);
    }
    b.box('d', 1.2, 0.045, 0.045, 0, O[1] + 0.1, -0.69); b.box('d', 1.2, 0.045, 0.045, 0, O[1] - 0.1, -0.69);
    b.cb('d', 1.26, 0.06, 0.06, 0.01, 0, 1.62, -0.7);
    b.at(O[0], O[1], O[2], TL, 0, 0, function () {
      for (i = 0; i < n; i++) {
        b.cb('d', w, h, 0.04, 0.008, sxOf(i), 0, 0);
        b.q('k', w - 0.036, h - 0.036, sxOf(i), 0, 0.0225);
        b.q('l', w * 0.4, 0.018, sxOf(i) - w * 0.2, h / 2 - 0.05, 0.0255);
        b.q('l', w * 0.16, 0.018, sxOf(i) + w * 0.27, h / 2 - 0.05, 0.0255);
      }
    });
    dock(b, -0.8, 0.8);
    bay(b, -0.92, 0.3);
    var N = b.nodes(ctx, accOf(opt));
    var bars = piece(ctx, LIT, { pos: tilt(O, TL, 0, -h / 2 + 0.05, 0.0255), rot: [TL, 0, 0] }, function (q) {
      var j, bh;
      for (i = 0; i < n; i++) {
        q.q('x', w - 0.07, 0.008, sxOf(i), 0.004, 0);
        for (j = 0; j < 4; j++) { bh = (0.3 + 0.7 * rnd()) * (h - 0.17); q.q('x', w * 0.13, bh, sxOf(i) + (j - 1.5) * w * 0.19, bh / 2, 0); }
      }
    });
    var alert = piece(ctx, BAD, { pos: tilt(O, TL, sxOf(at), 0, 0.028), rot: [TL, 0, 0], visible: false }, function (q) {
      var gw = w - 0.036, gh = h - 0.036, t = 0.02;
      q.q('x', gw, t, 0, gh / 2 - t / 2, 0); q.q('x', gw, t, 0, -gh / 2 + t / 2, 0); q.q('x', t, gh, -gw / 2 + t / 2, 0, 0); q.q('x', t, gh, gw / 2 - t / 2, 0, 0);
      q.q('x', gw * 0.6, gh * 0.26, 0, 0, 0);
    });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function reset() { st.busy = 0; bars.color = LIT; bars.glowColor = LIT; bars.glow = bars.glowTo = 0.25; bars.scale[1] = 0.55; if (N.l) N.l.color = LIT; alert.visible = false; }
    function idle(t) { if (!st.busy) bars.scale[1] = 0.55 + 0.07 * Math.sin(t * 1.3 + ph * TAU) + 0.04 * Math.sin(t * 3.1 + ph); }
    function red(v) { alert.visible = v > 0.01; lit(alert, BAD, v); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      alert: { dur: 1.5, run: function (k) { reset(); if (k <= 0) return; st.busy = 1; bars.scale[1] = 0.55 + 0.4 * ease(k, 0, 0.25); red(k < 0.8 ? 0.45 + 0.95 * blink(k, 5) : 1.2); } },
      clear: { dur: 1.4, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; bars.scale[1] = 0.95 - 0.4 * ease(k, 0.1, 0.6);
        if (k < 0.3) { red(1.2 * (1 - ramp(k, 0, 0.3)) + 0.02); return; }
        lit(bars, OK, 0.4 + 0.8 * (1 - ramp(k, 0.3, 0.9))); if (N.l) N.l.color = OK;
      } },
      trend: { dur: 2.0, run: function (k) { reset(); if (k <= 0) return; st.busy = 1; bars.scale[1] = 0.22 + 0.78 * ease(k, 0.05, 0.9); bars.glow = bars.glowTo = 0.25 + 0.7 * bump(k, 0, 0.3, 0.8, 1); } }
    };
    reset();
    return { anchors: io([0, 1.86, -0.6]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- bench: a test fixture that clamps the token under a row of check lamps ---- */
  P.bench = { size: [1.6, 1.5, 1.15], bay: [-0.56, 0.56], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.3, 0]), n = clamp(Math.round(opt.checks || 4), 3, 6), failAt = clamp(Math.round(opt.failAt || 3), 1, n), O = [0, 1.3, -0.4], TL = -0.22, LW = 1.0, p = LW / n, acc = accOf(opt), i, sx;
    b.cb('d', 0.98, 0.06, 0.5, 0.01, 0, 0.03, 0);
    b.cb('s', 1.06, 0.5, 0.58, 0.02, 0, 0.31, 0);                                     // cabinet
    b.cb('d', 1.16, 0.058, 0.86, 0.012, 0, DECK - 0.031, 0);                          // table
    b.q('d', 0.006, 0.42, 0, 0.31, 0.2925);
    b.cb('s', 0.02, 0.14, 0.02, 0.005, -0.06, 0.34, 0.3); b.cb('s', 0.02, 0.14, 0.02, 0.005, 0.06, 0.34, 0.3);
    for (i = 0; i < 4; i++) b.q('d', 0.28, 0.018, 0.33, 0.2 + i * 0.04, 0.2925);
    b.q('l', 0.2, 0.07, -0.33, 0.43, 0.2925);
    for (i = 0; i < 5; i++) b.q('d', 0.36, 0.02, 0.5325, 0.2 + i * 0.05, 0, 0, HALF, 0);
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('d', 0.26, 0.13, 0.1, 0.012, 0, DECK + 0.063, sx * 0.375);                 // clamp drives
      b.cb('s', 0.05, O[1] - DECK, 0.05, 0.008, sx * 0.5, (O[1] + DECK) / 2 - 0.02, O[2] - 0.01);
    }
    b.at(O[0], O[1], O[2], TL, 0, 0, function () {
      b.cb('d', LW + 0.12, 0.2, 0.08, 0.012, 0, 0, 0);
      for (i = 0; i < n; i++) b.q('s', p - 0.05, 0.1, -LW / 2 + p * (i + 0.5), 0, 0.0425);
      for (i = 0; i <= n; i++) b.box('d', 0.04, 0.14, 0.022, -LW / 2 + p * i, 0, 0.05);
      b.box('d', LW + 0.04, 0.022, 0.022, 0, 0.07, 0.05); b.box('d', LW + 0.04, 0.022, 0.022, 0, -0.07, 0.05);
    });
    dock(b, -0.8, -0.58, 0); dock(b, 0.58, 0.8, 0);
    bay(b, -0.56, 0.56);
    var N = b.nodes(ctx, acc);
    function jaw(s) {
      return piece(ctx, acc, { pos: [0, DECK + 0.07, s * 0.29] }, function (q) {
        q.cb('x', 0.3, 0.12, 0.05, 0.008, 0, 0, 0);
        q.box('x', 0.26, 0.09, 0.014, 0, 0, -s * 0.03);
        q.cyl('x', 0.016, 0.16, 8, -0.08, 0, s * 0.09, HALF, 0, 0); q.cyl('x', 0.016, 0.16, 8, 0.08, 0, s * 0.09, HALF, 0, 0);
      });
    }
    var jA = jaw(1), jB = jaw(-1);
    var bar = piece(ctx, OK, { pos: tilt(O, TL, -LW / 2 + 0.02, 0, 0.047), rot: [TL, 0, 0], visible: false }, function (q) { q.box('x', 1, 0.11, 0.006, 0.5, 0, 0); });
    var red = piece(ctx, BAD, { pos: tilt(O, TL, -LW / 2 + p * (failAt - 0.5), 0, 0.049), rot: [TL, 0, 0], visible: false }, function (q) { q.box('x', p - 0.04, 0.11, 0.008, 0, 0, 0); });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function jaws(c) { jA.pos[2] = 0.29 - 0.075 * c; jB.pos[2] = -0.29 + 0.075 * c; }
    function lamps(m, v) { bar.visible = m > 0; bar.scale[0] = Math.max(0.01, m * p - 0.04); bar.glow = bar.glowTo = v; }
    function reset() { st.busy = 0; jaws(0); lamps(0, 0); red.visible = false; }
    function idle(t) { breathe(N, t, ph); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      test: { dur: 2.4, run: function (k) {
        reset();
        if (k <= 0) return;
        jaws(bump(k, 0.03, 0.15, 0.86, 0.98)); lamps(Math.floor(ramp(k, 0.2, 0.8) * n + 1e-6), 0.9);
      } },
      fail: { dur: 2.4, run: function (k) {
        reset();
        if (k <= 0) return;
        var s = ramp(k, 0.2, 0.8) * n;
        jaws(ease(k, 0.03, 0.15)); lamps(Math.min(failAt - 1, Math.floor(s + 1e-6)), 0.9);
        if (s >= failAt - 1) { red.visible = true; lit(red, BAD, k < 0.85 ? 0.5 + 0.9 * blink(k, 6) : 1.3); }
      } },
      retest: { dur: 2.6, run: function (k) {
        reset();
        if (k <= 0) return;
        var m = failAt - 1 + Math.floor(ramp(k, 0.3, 0.82) * (n - failAt + 1) + 1e-6);
        jaws(1 - ease(k, 0.86, 0.98)); lamps(m, 0.9);
        if (k < 0.3) { red.visible = true; lit(red, BAD, 1.2 * blink(k, 10)); }
      } }
    };
    reset();
    return { anchors: io([0, 1.62, -0.3]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- bin: a glass pit in the line with a lid; the token slides in on one ramp and leaves on the other ---- */
  P.bin = { size: [1.6, 1.25, 0.8], bay: [-0.42, 0.34], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.1, 0]), PY = 0.26, ang = Math.atan2(DECK - PY, 0.8), OPEN = 1.75, acc = accOf(opt), ca = Math.cos(ang), sa = Math.sin(ang), sz;
    function slope(sx) {
      b.at(sx * 0.8, DECK, 0, 0, 0, sx * ang, function () {
        var cx = -sx * 0.345;
        b.cb('d', 0.65, 0.04, 0.44, 0.01, cx, -0.022, 0);
        b.cb('s', 0.65, 0.04, 0.03, 0.008, cx, -0.004, 0.225); b.cb('s', 0.65, 0.04, 0.03, 0.008, cx, -0.004, -0.225);
        b.box('e', 0.634, 0.046, 0.037, cx, -0.004, 0.225); b.box('e', 0.634, 0.046, 0.037, cx, -0.004, -0.225);
      });
      b.box('d', 0.04, 0.52, 0.04, sx * 0.7, 0.26, 0.17); b.box('d', 0.04, 0.52, 0.04, sx * 0.7, 0.26, -0.17);
      b.cyl('d', 0.044, 0.014, 8, sx * 0.7, 0.007, 0.17); b.cyl('d', 0.044, 0.014, 8, sx * 0.7, 0.007, -0.17);
      b.cb('s', 0.03, 0.5, 0.03, 0.006, sx * 0.61, 0.45, 0.25); b.cb('s', 0.03, 0.5, 0.03, 0.006, sx * 0.61, 0.45, -0.25);
    }
    slope(-1); slope(1);
    b.cb('d', 0.42, 0.04, 0.44, 0.01, 0, PY - 0.022, 0);                               // floor of the pit
    b.cb('d', 0.92, 0.2, 0.56, 0.02, 0, 0.1, 0);                                       // bin body
    plate(b, opt.name || 'DEFECT', 0, 0.105, 0.284, 0.6, 0.13);
    for (sz = -1; sz <= 1; sz += 2) {
      b.box('g', 1.2, 0.47, 0.008, 0, 0.45, sz * 0.25);
      b.cb('s', 1.25, 0.03, 0.03, 0.006, 0, 0.7, sz * 0.25);
    }
    b.cyl('d', 0.014, 0.3, 8, 0.61, 0.86, -0.25); b.cyl('d', 0.045, 0.02, 12, 0.61, 1.02, -0.25);
    bay(b, -0.42, 0.34);
    var N = b.nodes(ctx, acc);
    var lid = piece(ctx, acc, { pos: [0, 0.722, -0.25], cast: true }, function (q) {
      q.cb('x', 0.62, 0.024, 0.5, 0.008, 0, 0.012, 0.25);
      q.cb('x', 0.3, 0.03, 0.03, 0.008, 0, 0.036, 0.44);
      q.cyl('x', 0.02, 0.12, 8, -0.2, 0.008, 0, 0, 0, HALF); q.cyl('x', 0.02, 0.12, 8, 0.2, 0.008, 0, 0, 0, HALF);
    });
    var lamp = piece(ctx, LIT, { pos: [0.61, 1.03, -0.25] }, function (q) { dome(q, 'x', 0.045, 0, 0, 0); });
    var chev = piece(ctx, OK, { visible: false }, function (q) {
      q.at(0.8, DECK, 0, 0, 0, ang, function () {
        for (var j = 0; j < 3; j++) { q.box('x', 0.1, 0.004, 0.024, -0.22 - j * 0.16, 0.002, 0.036, 0, 0.8, 0); q.box('x', 0.1, 0.004, 0.024, -0.22 - j * 0.16, 0.002, -0.036, 0, -0.8, 0); }
      });
    });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function lidAt(c) { lid.rot[0] = -OPEN * (1 - c); }
    function reset() { st.busy = 0; lidAt(0); lit(lamp, LIT, 0.3); chev.visible = false; chev.pos[0] = chev.pos[1] = 0; }
    function idle(t) { if (!st.busy) lamp.glow = lamp.glowTo = 0.3 + 0.2 * Math.sin(t * 1.5 + ph * TAU); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      drop: { dur: 1.6, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; lidAt(bump(k, 0.05, 0.22, 0.74, 0.95) - 0.06 * bump(k, 0.22, 0.27, 0.27, 0.34));
        lit(lamp, BAD, k < 0.74 ? 0.5 + 0.9 * blink(k, 5) : 1.1);
      } },
      'return': { dur: 1.8, run: function (k) {
        reset();
        if (k <= 0) return;
        var u = frac(k * 5) * 0.16;
        st.busy = 1;
        if (k < 0.3) lit(lamp, BAD, 1.0); else if (k < 0.5) lit(lamp, WARN, 0.5 + 0.7 * blink(k, 12)); else lit(lamp, OK, 1.2);
        if (k >= 0.45) { chev.visible = true; chev.pos[0] = ca * u; chev.pos[1] = sa * u; lit(chev, OK, 0.9); }
      } }
    };
    reset();
    return { anchors: io([0, 1.3, 0], [0, PY, 0]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- stamp: a sign-off press ---- */
  P.stamp = { size: [1.6, 2.0, 1.1], bay: [-0.66, 0.4], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.3, 0]), acc = accOf(opt), D0 = 1.24, DD = DECK + 0.31, i;
    b.cb('d', 0.8, 0.06, 0.92, 0.012, 0, 0.03, -0.14);
    b.cb('s', 0.86, 0.5, 0.62, 0.02, 0, 0.31, 0);                                      // bed
    b.cb('d', 0.7, 0.058, 0.56, 0.012, 0, DECK - 0.031, 0);                            // anvil
    b.cb('s', 0.4, 1.56, 0.26, 0.02, 0, 0.84, -0.45);                                  // column
    b.cb('s', 0.56, 0.36, 0.7, 0.025, 0, 1.56, -0.2);                                  // head
    b.cyl('s', 0.12, 0.2, 20, 0, 1.84, 0);                                             // ram cylinder
    b.cyl('d', 0.132, 0.03, 20, 0, 1.755, 0); b.cyl('d', 0.07, 0.03, 16, 0, 1.955, 0);
    b.cyl('d', 0.075, 0.05, 16, 0, 1.36, 0);
    b.ring('s', 0.105, 0.082, 0.014, 20, 0, 1.62, 0.153, HALF, 0, 0);
    plate(b, opt.name || 'SIGN-OFF', 0, 1.455, 0.154, 0.46, 0.1);
    for (i = 0; i < 4; i++) hex(b, 'd', 0.022, 0.014, 0.28, 1.47 + (i >> 1) * 0.18, -0.45 + (i & 1) * 0.5, 0, 0, -HALF);
    b.q('l', 0.3, 0.02, 0, 0.47, 0.3125);
    for (i = 0; i < 3; i++) b.q('d', 0.5, 0.018, 0, 0.2 + i * 0.045, 0.3125);
    for (i = 0; i < 5; i++) b.q('d', 0.4, 0.02, 0.4325, 0.2 + i * 0.05, 0, 0, HALF, 0);
    dock(b, -0.8, -0.44, [-0.7]); dock(b, 0.44, 0.8, [0.7]);
    bay(b, -0.66, 0.4);
    var N = b.nodes(ctx, acc);
    var die = piece(ctx, acc, { pos: [0, D0, 0], cast: true }, function (q) {
      q.cyl('x', 0.05, 0.5, 14, 0, 0.31, 0);
      q.cb('x', 0.46, 0.06, 0.46, 0.012, 0, 0.03, 0);
      q.box('x', 0.46, 0.12, 0.02, 0, -0.06, 0.22); q.box('x', 0.46, 0.12, 0.02, 0, -0.06, -0.22);
      q.box('x', 0.02, 0.12, 0.42, 0.22, -0.06, 0); q.box('x', 0.02, 0.12, 0.42, -0.22, -0.06, 0);
    });
    var seal = piece(ctx, OFF, {}, function (q) {
      q.lathe('x', [[0.08, 0], [0.06, 0.012], [0, 0.016]], 20, 0, 1.62, 0.156, HALF, 0, 0, true);
      q.box('x', 0.56, 0.006, 0.03, 0, DECK + 0.001, 0.265); q.box('x', 0.56, 0.006, 0.03, 0, DECK + 0.001, -0.265);
      q.box('x', 0.03, 0.006, 0.5, 0.265, DECK + 0.001, 0); q.box('x', 0.03, 0.006, 0.5, -0.265, DECK + 0.001, 0);
    });
    var ph = phaseOf(ctx);
    function reset() { die.pos[1] = D0; lit(seal, OFF, 0); }
    function idle(t) { breathe(N, t, ph); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      approve: { dur: 1.5, run: function (k) {
        reset();
        if (k <= 0) return;
        die.pos[1] = D0 - (D0 - DD) * bump(k, 0.08, 0.3, 0.5, 0.74);
        if (k >= 0.3) lit(seal, OK, 0.7 + 0.8 * (1 - ramp(k, 0.3, 0.9)));
      } },
      reject: { dur: 1.5, run: function (k) {
        reset();
        if (k <= 0) return;
        die.pos[1] = D0 - (D0 - DD) * (0.55 * bump(k, 0.08, 0.26, 0.36, 0.58) + 0.02 * Math.sin(k * 90) * bump(k, 0.24, 0.27, 0.34, 0.38));
        if (k >= 0.26) lit(seal, BAD, k < 0.8 ? 0.5 + 0.9 * blink(k, 6) : 1.2);
      } }
    };
    reset();
    return { anchors: io([0, 2.22, -0.1]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- gate: the cutover gate, a heavy lift door with a countdown ---- */
  P.gate = { size: [1.6, 2.05, 1.4], bay: [-0.68, 0.68], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.1, 1.62, 0]), GX = 0.1, GY = 0.98, acc = accOf(opt), name = opt.name || 'CUTOVER', i, sz;
    for (sz = -1; sz <= 1; sz += 2) {
      b.cb('s', 0.26, 1.3, 0.16, 0.016, GX, 0.65, sz * 0.52);                          // pillars
      b.cb('d', 0.34, 0.05, 0.24, 0.01, GX, 0.025, sz * 0.52);
      b.box('d', 0.1, 0.68, 0.02, GX, 0.96, sz * 0.432);                               // guides
    }
    b.cb('s', 0.3, 0.68, 1.24, 0.02, GX, 1.62, 0);                                     // lintel: the door lifts into it
    b.box('n', 0.306, 0.04, 1.246, GX, 1.31, 0);
    b.at(GX + 0.1505, 1.64, 0, 0, HALF, 0, function () { plate(b, name, 0, 0, 0.004, 0.9, 0.2); });
    b.at(GX - 0.1505, 1.64, 0, 0, -HALF, 0, function () { plate(b, name, 0, 0, 0.004, 0.9, 0.2); });
    b.cb('d', 0.15, 0.54, 0.02, 0.006, GX, GY, 0.606);                                 // countdown gauge
    for (i = 0; i < 5; i++) b.q('s', 0.1, 0.07, GX, GY - 0.19 + i * 0.095, 0.6185);
    b.cyl('d', 0.06, 0.025, 14, GX, 1.9725, 0.45);
    dock(b, -0.8, 0.8, [-0.62, 0.62]);
    bay(b, -0.68, 0.68);
    var N = b.nodes(ctx, acc);
    var door = piece(ctx, acc, { pos: [GX, 0.64, 0], cast: true }, function (q) {
      q.cb('x', 0.07, 0.66, 0.05, 0.008, 0, 0.33, 0.4); q.cb('x', 0.07, 0.66, 0.05, 0.008, 0, 0.33, -0.4);
      for (var j = 0; j < 5; j++) q.cb('x', 0.06, 0.07, 0.8, 0.012, 0, 0.045 + j * 0.1425, 0);
      q.cb('x', 0.09, 0.05, 0.84, 0.01, 0, 0.025, 0);
    });
    var bar = piece(ctx, LIT, { pos: [GX, GY - 0.23, 0.6205] }, function (q) { q.box('x', 0.1, 1, 0.004, 0, 0.5, 0); });
    var bcn = piece(ctx, BAD, { pos: [GX, 1.985, 0.45] }, function (q) { dome(q, 'x', 0.05, 0, 0, 0); });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function doorAt(o) { door.pos[1] = 0.64 + 0.63 * o; }
    function count(m, c) { bar.visible = m > 0; bar.scale[1] = Math.max(0.01, m * 0.095 - 0.015); lit(bar, c, 0.7); }
    function reset() { st.busy = 0; doorAt(0); count(5, LIT); lit(bcn, BAD, 0.6); }
    function idle(t) { if (!st.busy) bcn.glow = bcn.glowTo = 0.55 + 0.3 * Math.sin(t * 1.4 + ph * TAU); }
    var acts = {
      rest: { dur: 0.6, run: function (k) { reset(); if (k <= 0) return; st.busy = 1; doorAt(ease(k, 0, 0.75)); count(0, LIT); lit(bcn, OK, 0.8); } },
      open: { dur: 2.6, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; count(5 - Math.min(5, Math.floor(ramp(k, 0.04, 0.5) * 5 + 1e-6)), WARN);
        if (k < 0.5) lit(bcn, WARN, 0.5 + 0.8 * blink(k, 10)); else lit(bcn, OK, 1.2);
        doorAt(ease(k, 0.54, 0.9));
      } },
      close: { dur: 1.4, run: function (k) {
        reset();
        if (k <= 0) return;
        var x = ramp(k, 0.08, 0.42);
        st.busy = 1; doorAt(1 - x * x + 0.05 * Math.sin(PI * ramp(k, 0.42, 0.6)));
        lit(bcn, BAD, k < 0.8 ? 0.5 + 0.8 * blink(k, 5) : 1.2);
        count(Math.floor(ramp(k, 0.5, 0.95) * 5 + 1e-6), LIT);
      } },
      freeze: { dur: 1.6, run: function (k) {
        reset();
        if (k <= 0) return;
        st.busy = 1; doorAt(0.035 * bump(k, 0.05, 0.12, 0.14, 0.22) + 0.02 * bump(k, 0.3, 0.36, 0.38, 0.46));
        count(5, WARN); lit(bcn, WARN, k < 0.8 ? 0.5 + 0.8 * blink(k, 5) : 1.2);
      } }
    };
    reset();
    return { anchors: io([0.1, 2.3, 0], [-0.56, DECK, 0]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- loader: a migration loader, hopper over a validator tunnel ---- */
  P.loader = { size: [1.6, 1.85, 1.1], bay: [-0.42, 0.64], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.3, 0]), acc = accOf(opt), i, sx;
    b.cb('d', 0.74, 0.06, 0.6, 0.01, 0, 0.03, 0);
    b.cb('s', 0.84, 0.5, 0.68, 0.02, 0, 0.31, 0);                                      // base
    b.cb('d', 0.84, 0.058, 0.68, 0.012, 0, DECK - 0.031, 0);                           // deck
    b.cb('s', 0.84, 0.48, 0.07, 0.012, 0, 0.86, -0.305);                               // tunnel back
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.07, 0.48, 0.07, 0.01, sx * 0.385, 0.86, 0.305);
      b.cb('d', 0.7, 0.03, 0.04, 0.008, 0, 1.655, sx * 0.28); b.cb('d', 0.04, 0.03, 0.6, 0.008, sx * 0.33, 1.655, 0);
    }
    b.box('g', 0.7, 0.38, 0.01, 0, 0.9, 0.31);                                         // validator window
    b.box('s', 0.7, 0.02, 0.03, 0, 0.705, 0.31);
    b.cb('s', 0.84, 0.26, 0.68, 0.02, 0, 1.23, 0);                                     // roof block
    b.fr('s', 0.3, 0.3, 0.66, 0.56, 0.3, 0, 1.49, 0);                                  // hopper
    b.cb('n', 0.2, 0.2, 0.2, 0.012, -0.1, 1.64, 0.03, 0.2, 0.5, 0.15);                 // crates waiting in it
    b.cb('n', 0.17, 0.17, 0.17, 0.012, 0.13, 1.62, -0.06, -0.15, 0.2, -0.2);
    b.q('d', 0.64, 0.052, 0, 1.285, 0.3425); b.q('d', 0.64, 0.052, 0, 1.195, 0.3425);  // gauge tracks
    plate(b, opt.name || 'LOADER', 0, 0.39, 0.344, 0.5, 0.12);
    for (i = 0; i < 3; i++) b.q('d', 0.4, 0.018, 0, 0.18 + i * 0.04, 0.3425);
    for (i = 0; i < 5; i++) b.q('d', 0.4, 0.02, 0.4225, 0.2 + i * 0.05, 0, 0, HALF, 0);
    b.cb('s', 0.3, 0.02, 0.26, 0.006, 0.2, DECK - 0.012, 0.47);                        // reject tray
    b.box('s', 0.3, 0.03, 0.014, 0.2, DECK + 0.005, 0.597);
    dock(b, -0.8, -0.42, [-0.7]); dock(b, 0.42, 0.8, [0.7]);
    bay(b, -0.42, 0.64);
    var N = b.nodes(ctx, acc);
    function gauge(y) { return piece(ctx, LIT, { pos: [-0.3, y, 0.3445] }, function (q) { q.box('x', 1, 0.034, 0.004, 0.5, 0, 0); }); }
    var src = gauge(1.285), tgt = gauge(1.195);
    var hoop = piece(ctx, LIT, { pos: [-0.33, 0.85, 0] }, function (q) {
      q.box('x', 0.02, 0.02, 0.52, 0, 0.21, 0); q.box('x', 0.02, 0.02, 0.52, 0, -0.205, 0);
      q.box('x', 0.02, 0.42, 0.02, 0, 0, 0.25); q.box('x', 0.02, 0.42, 0.02, 0, 0, -0.25);
    });
    var chip = piece(ctx, BAD, { pos: [0.2, DECK + 0.022, 0.23], visible: false }, function (q) { q.cb('x', 0.2, 0.04, 0.1, 0.006, 0, 0, 0); });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function bars(s, t, cs, ct) {
      src.scale[0] = Math.max(0.005, 0.6 * s); tgt.scale[0] = Math.max(0.005, 0.6 * t); tgt.visible = t > 0.005;
      src.color = src.glowColor = cs; tgt.color = tgt.glowColor = ct;
    }
    function reset() { st.busy = 0; bars(1, 0, LIT, LIT); src.glow = src.glowTo = tgt.glow = tgt.glowTo = 0.3; hoop.pos[0] = -0.33; lit(hoop, LIT, 0.3); chip.visible = false; }
    function idle(t) { if (!st.busy) hoop.pos[0] = -0.33 * Math.cos(t * 0.9 + ph * TAU); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      load: { dur: 2.2, run: function (k) {
        reset();
        if (k <= 0) return;
        var t = Math.floor(ramp(k, 0.1, 0.85) * 5 + 1e-6) / 5;
        st.busy = 1; hoop.pos[0] = -0.33 * Math.cos(k * TAU); lit(hoop, LIT, 0.3 + 0.9 * bump(k, 0, 0.1, 0.9, 1));
        bars(1, t, t >= 1 ? OK : LIT, t >= 1 ? OK : LIT); tgt.glow = tgt.glowTo = src.glow = src.glowTo = t >= 1 ? 0.9 : 0.4;
      } },
      rejectRow: { dur: 1.8, run: function (k) {
        reset();
        if (k <= 0) return;
        var t = Math.floor(ramp(k, 0.05, 0.6) * 4 + 1e-6) / 5;
        st.busy = 1; hoop.pos[0] = -0.33 + 0.33 * ease(k, 0.02, 0.24) - 0.33 * ease(k, 0.72, 0.95);
        if (k > 0.24 && k < 0.72) lit(hoop, BAD, 0.5 + 0.8 * blink(k, 9)); else lit(hoop, LIT, 0.5);
        bars(1, t, LIT, k > 0.6 ? WARN : LIT);
        if (k > 0.3) { chip.visible = true; chip.pos[2] = 0.23 + 0.24 * ease(k, 0.34, 0.7); chip.scale[0] = chip.scale[1] = chip.scale[2] = Math.max(0.01, ease(k, 0.3, 0.44)); lit(chip, BAD, 0.9); }
      } },
      reconcile: { dur: 2.0, run: function (k) {
        reset();
        if (k <= 0) return;
        var e = ease(k, 0.05, 0.5), wob = 0.05 * Math.sin(k * 26) * (1 - ramp(k, 0.25, 0.8)), done = k >= 0.82;
        st.busy = 1; bars(1 - 0.1 * e - wob, 0.8 + 0.1 * e + wob, done ? OK : LIT, done ? OK : LIT);
        src.glow = src.glowTo = tgt.glow = tgt.glowTo = done ? 1.0 : 0.4;
      } }
    };
    reset();
    return { anchors: io([0, 1.98, 0]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- desk: a workshop desk with a document stand, a page stack and a lamp ---- */
  P.desk = { size: [1.6, 1.4, 1.3], bay: [-0.98, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.4, 0.49, -0.64]), TY = 0.76, zc = -0.64, E = [-0.3, TY, zc - 0.06], ET = -0.32, acc = accOf(opt), i, sx;
    b.cb('s', 1.34, 0.045, 0.6, 0.012, 0, TY - 0.0225, zc);                            // top
    for (sx = -1; sx <= 1; sx += 2) b.cb('d', 0.05, TY - 0.045, 0.52, 0.01, sx * 0.62, (TY - 0.045) / 2, zc);
    b.box('d', 1.19, 0.34, 0.02, 0, 0.5, zc - 0.24);
    b.cb('s', 0.36, 0.44, 0.5, 0.012, 0.4, 0.49, zc);                                  // drawers
    b.q('d', 0.32, 0.006, 0.4, 0.49, zc + 0.2525);
    b.cb('d', 0.12, 0.016, 0.016, 0.004, 0.4, 0.6, zc + 0.258); b.cb('d', 0.12, 0.016, 0.016, 0.004, 0.4, 0.38, zc + 0.258);
    b.at(E[0], E[1], E[2], ET, 0, 0, function () {                                     // document stand
      b.cb('d', 0.46, 0.56, 0.024, 0.008, 0, 0.29, 0);
      b.cb('d', 0.46, 0.03, 0.06, 0.006, 0, 0.02, 0.03);
      b.box('p', 0.38, 0.48, 0.006, 0, 0.3, 0.015);
      b.text('d', opt.name || 'SPEC', 0, 0.485, 0.0205, 0.3, 0.05);
      b.q('n', 0.32, 0.012, 0, 0.44, 0.0205);
      for (i = 0; i < 6; i++) b.q('d', i % 3 === 2 ? 0.2 : 0.32, 0.012, i % 3 === 2 ? -0.06 : 0, 0.395 - i * 0.045, 0.0205);
    });
    b.box('d', 0.03, 0.46, 0.03, E[0], TY + 0.2, E[2] - 0.17, 0.3, 0, 0);
    b.cyl('d', 0.07, 0.02, 16, 0.5, TY + 0.01, zc - 0.18);                             // lamp foot
    b.at(0.52, TY, zc + 0.16, -0.5, -0.35, 0, function () {                            // a small terminal
      b.cb('d', 0.2, 0.15, 0.014, 0.005, 0, 0.075, 0);
      b.q('l', 0.15, 0.014, 0, 0.11, 0.0095); b.q('l', 0.1, 0.014, -0.025, 0.08, 0.0095); b.q('l', 0.13, 0.014, -0.01, 0.05, 0.0095);
    });
    dock(b, -0.8, 0.8);
    bay(b, -0.98, 0.3);
    var N = b.nodes(ctx, acc);
    var stack = piece(ctx, 'paper', { pos: [0.1, TY, zc + 0.04] }, function (q) { q.box('x', 0.27, 1, 0.36, 0, 0.5, 0); });
    var lamp = piece(ctx, acc, { pos: [0.5, TY + 0.02, zc - 0.18] }, function (q) {
      q.tube('x', [[0, 0, 0], [0.07, 0.3, -0.03], [-0.24, 0.46, 0.13]], 0.013, 8);
      q.cyl('x', 0.024, 0.05, 10, 0.07, 0.3, -0.03, HALF, 0, 0);
      q.lathe('x', [[0.08, 0], [0.035, 0.07], [0.014, 0.085], [0, 0.085]], 14, -0.26, 0.385, 0.14);
    });
    var beam = piece(ctx, 'gold', { parent: lamp, alpha: 0.2, visible: false }, function (q) {
      q.lathe('x', [[0.2, 0], [0.07, 0.4]], 16, -0.26, -0.018, 0.14);
      q.lathe('x', [[0.07, 0], [0, 0]], 12, -0.26, 0.384, 0.14, PI, 0, 0);
    });
    var seal = piece(ctx, 'brass', { pos: tilt(E, ET, 0.11, 0.1, 0.021), rot: [ET, 0, 0], visible: false }, function (q) {
      q.lathe('x', [[0.058, 0], [0.047, 0.009], [0, 0.009]], 16, 0, 0, 0, HALF, 0, 0);
    });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function stackAt(v) { stack.scale[1] = 0.02 + 0.11 * v; }
    function reset() { st.busy = 0; stackAt(0); lamp.rot[1] = 0.1; beam.visible = false; seal.visible = false; }
    function idle(t) { breathe(N, t, ph); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      write: { dur: 2.0, run: function (k) {
        reset();
        if (k <= 0) return;
        var s = ramp(k, 0.06, 0.92) * 6, f = Math.floor(s);
        stackAt(Math.min(1, (f + ease(s - f, 0, 0.5)) / 6));
      } },
      review: { dur: 2.0, run: function (k) {
        reset();
        if (k <= 0) return;
        var a = bump(k, 0.02, 0.14, 0.86, 0.98);
        stackAt(1); lamp.rot[1] = 0.1 - 0.55 * Math.sin(k * TAU) * a;
        beam.visible = a > 0.01; beam.alpha = 0.24 * a; beam.glow = beam.glowTo = 1.1 * a;
      } },
      sign: { dur: 1.4, run: function (k) {
        reset();
        if (k <= 0) return;
        var s = 1.3 * ease(k, 0.2, 0.36) - 0.3 * ease(k, 0.36, 0.5);
        stackAt(1); seal.visible = s > 0.01; seal.scale[0] = seal.scale[1] = seal.scale[2] = Math.max(0.01, s);
        seal.glow = seal.glowTo = 0.3 + 1.1 * (1 - ramp(k, 0.3, 0.9));
      } }
    };
    reset();
    return { anchors: io([0, 1.52, -0.6]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- board: a planning board with card rows ---- */
  P.board = { size: [1.6, 1.85, 1.3], bay: [-0.98, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0.5, 0.65, -0.69]), rows = clamp(Math.round(opt.rows || 4), 3, 5), cols = clamp(Math.round(opt.cols || 4), 3, 4), BW = 1.36, BH = 0.94, O = [0, 1.28, -0.62], TL = -0.12, hh = 0.12;
    var cw = (BW - 0.1) / cols, ch = (BH - 0.08 - hh) / rows, hy = BH / 2 - 0.03 - (hh - 0.035) / 2, rnd = ctx.rand ? ctx.rand(7) : Math.random, acc = accOf(opt), r, c, sx;
    function cx(i) { return -BW / 2 + 0.05 + cw * (i + 0.5); }
    function cy(i) { return BH / 2 - 0.04 - hh - ch * (i + 0.5); }
    function card(q, key, x, y, z) { q.box(key, cw - 0.05, ch - 0.045, 0.008, x, y, z); }
    for (sx = -1; sx <= 1; sx += 2) {
      b.cb('s', 0.06, 1.3, 0.06, 0.01, sx * 0.5, 0.65, O[2] - 0.07);
      b.cb('d', 0.09, 0.04, 0.6, 0.01, sx * 0.5, 0.02, O[2] - 0.05);
    }
    b.box('s', 0.94, 0.04, 0.04, 0, 0.3, O[2] - 0.07);
    b.at(O[0], O[1], O[2], TL, 0, 0, function () {
      b.cb('s', BW + 0.05, BH + 0.05, 0.03, 0.01, 0, 0, -0.012);
      b.box('d', BW, BH, 0.03, 0, 0, 0);
      b.box('n', BW - 0.06, hh - 0.035, 0.008, 0, hy, 0.018);
      b.text('p', opt.name || 'BACKLOG', -0.06, hy, 0.0245, BW * 0.62, (hh - 0.035) * 0.62);
      b.q('l', 0.07, 0.03, BW / 2 - 0.1, hy, 0.0245);
      for (c = 1; c < cols; c++) b.q('s', 0.008, BH - hh - 0.09, -BW / 2 + 0.05 + cw * c, -hh / 2 + 0.005, 0.0175);
      b.cb('s', BW * 0.7, 0.03, 0.07, 0.006, 0, -BH / 2 - 0.02, 0.04);
      for (r = 1; r < rows; r++) for (c = 0; c < cols; c++) {
        if ((r === rows - 1 && c === 0) || (r === 1 && (c === 1 || c === 2))) continue;
        if (rnd() < 0.62) { card(b, 'p', cx(c), cy(r), 0.02); b.q('d', (cw - 0.05) * 0.6, 0.012, cx(c) - (cw - 0.05) * 0.12, cy(r) + 0.012, 0.0265); }
      }
    });
    dock(b, -0.8, 0.8);
    bay(b, -0.98, 0.3);
    var N = b.nodes(ctx, acc);
    var G = ctx.view.group({ parent: ctx.root, pos: O.slice(), rot: [TL, 0, 0] });
    var rowD = piece(ctx, 'paper', { parent: G }, function (q) { for (var i = 0; i < cols; i++) card(q, 'x', cx(i), cy(0), 0.02); });
    var cardM = piece(ctx, 'paper', { parent: G, pos: [cx(1), cy(1), 0.02] }, function (q) { card(q, 'x', 0, 0, 0); });
    var cardA = piece(ctx, 'paper', { parent: G, pos: [cx(0), cy(rows - 1), 0.02], visible: false }, function (q) { card(q, 'x', 0, 0, 0); });
    var ph = phaseOf(ctx), ax = cx(0), ay = cy(rows - 1), cT = Math.cos(TL), sT = Math.sin(TL);
    /* the new card starts above the token at work and flies to the board (S = that start point in the board's own frame) */
    var S = [0, (DECK + 0.4 - O[1]) * cT - O[2] * sT, -(DECK + 0.4 - O[1]) * sT - O[2] * cT];
    function addAt(v) {
      var e = ss(v), s = 0.35 + 0.65 * e;
      cardA.visible = v > 0; cardA.pos[0] = S[0] + (ax - S[0]) * e; cardA.pos[1] = S[1] + (ay - S[1]) * e + 0.1 * Math.sin(PI * e); cardA.pos[2] = S[2] + (0.02 - S[2]) * e + 0.08 * Math.sin(PI * e);
      cardA.scale[0] = cardA.scale[1] = cardA.scale[2] = s;
      cardA.glow = cardA.glowTo = v > 0 && v < 1 ? 0.5 : 0;
    }
    function moveAt(v) { var e = ss(v); cardM.pos[0] = cx(1) + (cx(2) - cx(1)) * e; cardM.pos[2] = 0.02 + 0.1 * Math.sin(PI * c01(v)); cardM.glow = cardM.glowTo = v > 0 && v < 1 ? 0.5 : 0; }
    function doneAt(v) { if (v > 0.3) lit(rowD, OK, 0.35 + 0.9 * (1 - ramp(v, 0.3, 0.9))); else { rowD.color = 'paper'; rowD.glow = rowD.glowTo = 0; } }
    function reset() { addAt(0); moveAt(0); doneAt(0); }
    function idle(t) { breathe(N, t, ph); }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      add: { dur: 1.4, run: function (k) { reset(); if (k > 0) addAt(ramp(k, 0.05, 0.85)); } },
      move: { dur: 1.4, run: function (k) { reset(); if (k > 0) { addAt(1); moveAt(ramp(k, 0.1, 0.9)); } } },
      done: { dur: 1.6, run: function (k) { reset(); if (k > 0) { addAt(1); moveAt(1); doneAt(k); } } }
    };
    reset();
    return { anchors: io([0, 1.98, -0.62]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ---- vault: a secure store with a round door ---- */
  P.vault = { size: [1.6, 1.75, 1.3], bay: [-0.98, 0.3], build: function (ctx, opt) {
    opt = opt || {};
    var b = begin(ctx, [0, 0.86, -0.66]), zc = -0.66, zf = -0.36, DC = 1.24, R = 0.27, HX = -(R + 0.035), acc = accOf(opt), i, a;
    var A = [0, DECK + 0.42, -0.02], B = [0, DC, zf - 0.03], CR = [[-0.15, DC - 0.03], [-0.07, DC - 0.03], [0.09, DC - 0.03], [-0.05, DC + 0.11], [0.05, DC + 0.11], [0.02, DC - 0.16], [0.1, DC - 0.16]];
    b.cb('d', 0.86, 0.1, 0.56, 0.012, 0, 0.05, zc);
    b.cb('s', 0.96, 1.52, 0.6, 0.03, 0, 0.86, zc);                                     // body
    b.lathe('d', [[R + 0.012, 0], [R + 0.09, 0], [R + 0.09, 0.03], [R + 0.06, 0.045], [R + 0.012, 0.045]], 28, 0, DC, zf, HALF, 0, 0);   // door frame
    for (i = 0; i < 8; i++) { a = i * TAU / 8 + 0.39; hex(b, 's', 0.02, 0.014, Math.cos(a) * (R + 0.062), DC + Math.sin(a) * (R + 0.062), zf + 0.04, HALF, 0, 0); }
    b.lathe('k', [[R + 0.012, 0], [0, 0]], 28, 0, DC, zf + 0.004, HALF, 0, 0);          // the dark inside, shelves, what is stored
    b.q('s', 0.44, 0.012, 0, DC - 0.085, zf + 0.007); b.q('s', 0.36, 0.012, 0, DC + 0.055, zf + 0.007); b.q('s', 0.3, 0.012, 0.03, DC - 0.215, zf + 0.007);
    for (i = 0; i < CR.length; i++) b.q('l', 0.06, 0.09, CR[i][0], CR[i][1], zf + 0.007);
    plate(b, opt.name || 'VAULT', 0, 0.78, zf + 0.004, 0.6, 0.13);
    b.cb('d', 0.1, 0.15, 0.02, 0.005, 0.39, 1.5, zf + 0.008);                          // keypad
    b.q('l', 0.06, 0.03, 0.39, 1.545, zf + 0.0205);
    for (i = 0; i < 6; i++) b.q('s', 0.018, 0.018, 0.365 + (i % 3) * 0.025, 1.5 - (i > 2 ? 0.03 : 0), zf + 0.0205);
    b.cyl('d', 0.05, 0.02, 12, -0.32, 1.63, zc + 0.14);
    b.cb('d', 0.5, 0.05, 0.14, 0.012, 0, DECK - 0.03, -0.295);
    dock(b, -0.8, 0.8);
    bay(b, -0.98, 0.3);
    var N = b.nodes(ctx, acc);
    var door = piece(ctx, acc, { pos: [HX, DC, zf + 0.04], cast: true }, function (q) {
      q.lathe('x', [[0, -0.028], [R, -0.028], [R, 0.02], [R - 0.03, 0.034], [0, 0.034]], 28, -HX, 0, 0, HALF, 0, 0);
      q.cb('x', 0.1, 0.09, 0.04, 0.008, 0.03, 0.12, 0); q.cb('x', 0.1, 0.09, 0.04, 0.008, 0.03, -0.12, 0);
    });
    var wheel = piece(ctx, 'steel', { parent: door, pos: [-HX, 0, 0.036] }, function (q) {
      q.ring('x', 0.15, 0.122, 0.024, 20, 0, 0, 0.034, HALF, 0, 0);
      q.cyl('x', 0.042, 0.06, 12, 0, 0, 0.02, HALF, 0, 0);
      for (var j = 0; j < 5; j++) q.box('x', 0.022, 0.13, 0.016, -0.075 * Math.sin(j * TAU / 5), 0.075 * Math.cos(j * TAU / 5), 0.034, 0, 0, j * TAU / 5);
    });
    var cart = piece(ctx, LIT, { pos: A.slice(), visible: false }, function (q) { q.cb('x', 0.1, 0.14, 0.06, 0.012, 0, 0, 0); });
    var lamp = piece(ctx, LIT, { pos: [-0.32, 1.64, zc + 0.14] }, function (q) { dome(q, 'x', 0.042, 0, 0, 0); });
    var st = { busy: 0 }, ph = phaseOf(ctx);
    function cartAt(f, s) {
      cart.visible = s > 0.01; cart.scale[0] = cart.scale[1] = cart.scale[2] = Math.max(0.01, s);
      cart.pos[0] = A[0] + (B[0] - A[0]) * f; cart.pos[1] = A[1] + (B[1] - A[1]) * f + 0.1 * Math.sin(PI * f); cart.pos[2] = A[2] + (B[2] - A[2]) * f;
      cart.glow = cart.glowTo = 0.9;
    }
    function reset() { st.busy = 0; door.rot[1] = 0; wheel.rot[2] = 0; cart.visible = false; lit(lamp, LIT, 0.3); }
    function idle(t) { breathe(N, t, ph); if (!st.busy) { wheel.rot[2] = 0.07 * Math.sin(t * 0.7 + ph * TAU); lamp.glow = lamp.glowTo = 0.3 + 0.2 * Math.sin(t * 1.3 + ph * TAU); } }
    function cycle(k) {
      st.busy = 1; wheel.rot[2] = -TAU * ease(k, 0.02, 0.2) + TAU * ease(k, 0.82, 0.98);
      door.rot[1] = -1.75 * bump(k, 0.18, 0.4, 0.64, 0.84);
      if (k < 0.84) lit(lamp, WARN, 0.5 + 0.6 * blink(k, 8)); else lit(lamp, OK, 1.1);
    }
    var acts = {
      rest: { dur: 0.6, run: function () { reset(); } },
      store: { dur: 2.8, run: function (k) { reset(); if (k <= 0) return; cycle(k); cartAt(ease(k, 0.4, 0.6), ease(k, 0.3, 0.4) * (1 - ease(k, 0.58, 0.64))); } },
      fetch: { dur: 2.8, run: function (k) { reset(); if (k <= 0) return; cycle(k); cartAt(1 - ease(k, 0.42, 0.62), ease(k, 0.36, 0.42) * (1 - ease(k, 0.6, 0.68))); } }
    };
    reset();
    return { anchors: io([0, 1.92, -0.5]), acts: acts, idle: idle, glow: glowOf(N) };
  } };

  /* ============================== TOKENS ==============================
     Origin at the bottom centre; every token fits 0.34 x 0.30 x 0.34. */
  function tnode(ctx, g, color, cast) { return ctx.view.add(g, { parent: ctx.root, color: color, edge: false, cast: !!cast }); }

  T.packet = { build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('packet', function (b) {
      var cap = [[0.094, 0], [0.094, 0.04], [0.078, 0.062], [0.04, 0.07], [0, 0.07]];
      b.cb('a', 0.24, 0.03, 0.2, 0.008, 0, 0.015, 0);
      b.box('a', 0.022, 0.06, 0.17, -0.085, 0.055, 0); b.box('a', 0.022, 0.06, 0.17, 0.085, 0.055, 0);
      b.lathe('a', cap, 16, 0.09, 0.135, 0, 0, 0, -HALF, true); b.lathe('a', cap, 16, -0.09, 0.135, 0, 0, 0, HALF, true);
      b.cyl('c', 0.084, 0.19, 18, 0, 0.135, 0, 0, 0, -HALF);
    });
    var c = opt.accent || opt.color || LIT, core;
    tnode(ctx, G.a, 'steelDark', true);
    core = tnode(ctx, G.c, c, false); core.glowColor = c; core.glow = core.glowTo = 0.8;
    return { top: 0.42, set: function () {} };
  } };

  T.crate = { build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('crate', function (b) {
      var s, t;
      b.cb('a', 0.3, 0.22, 0.3, 0.012, 0, 0.15, 0);
      for (s = -1; s <= 1; s += 2) for (t = -1; t <= 1; t += 2) b.cb('b', 0.045, 0.25, 0.045, 0.008, s * 0.135, 0.15, t * 0.135);
      b.box('b', 0.31, 0.03, 0.06, 0, 0.015, 0.09); b.box('b', 0.31, 0.03, 0.06, 0, 0.015, -0.09);
      b.box('b', 0.306, 0.014, 0.306, 0, 0.215, 0);
      b.q('b', 0.13, 0.075, 0, 0.13, 0.1525); b.q('b', 0.13, 0.075, 0.1525, 0.13, 0, 0, HALF, 0);
      b.q('b', 0.13, 0.075, 0, 0.13, -0.1525, 0, PI, 0); b.q('b', 0.13, 0.075, -0.1525, 0.13, 0, 0, -HALF, 0);
    });
    tnode(ctx, G.a, opt.accent || opt.color || 'brass', true);
    tnode(ctx, G.b, 'steel', false);
    return { top: 0.5, set: function () {} };
  } };

  T.ticket = { build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('ticket', function (b) {
      b.cb('a', 0.3, 0.04, 0.16, 0.01, 0, 0.02, 0);
      b.at(0, 0.03, 0.02, -0.26, 0, 0, function () {
        b.box('b', 0.28, 0.21, 0.014, 0, 0.105, 0);
        b.q('a', 0.16, 0.014, -0.04, 0.12, 0.0095); b.q('a', 0.2, 0.014, -0.02, 0.088, 0.0095); b.q('a', 0.12, 0.014, -0.06, 0.056, 0.0095);
        b.box('c', 0.284, 0.04, 0.018, 0, 0.172, 0);
        b.cb('c', 0.09, 0.05, 0.018, 0.004, 0.085, 0.225, 0);
      });
    });
    var STATE = { open: BAD, fixed: WARN, closed: OK, 'new': LIT }, states = opt.states && opt.states.length ? opt.states : null, first = opt.state || (states && states[0]) || 'open', tab;
    tnode(ctx, G.a, 'steelDark', true);
    tnode(ctx, G.b, 'paper', false);
    tab = tnode(ctx, G.c, BAD, false);
    function state(s) { var c = STATE[s] || BAD; if (tab.color !== c) { tab.color = c; tab.glowColor = c; } }
    tab.glow = tab.glowTo = 0.5; state(first);
    return { top: 0.5, set: function (p) {
      p = p || {};
      state(p.state || (states ? states[Math.min(states.length - 1, p.step | 0)] : null) || first);
    } };
  } };

  T.idoc = { build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('idoc', function (b) {
      b.cb('c', 0.32, 0.035, 0.2, 0.008, 0, 0.0175, 0);
      for (var i = 0; i < 4; i++) b.cb(i ? 'b' : 'c', 0.058, 0.2, 0.18, 0.008, -0.111 + i * 0.074, 0.135, 0);
      b.cyl('c', 0.014, 0.31, 8, 0, 0.2, 0, 0, 0, -HALF);
    });
    tnode(ctx, G.b, 'paper', true);
    tnode(ctx, G.c, opt.accent || opt.color || 'navy', false);
    return { top: 0.46, set: function () {} };
  } };

  T.doc = { build: function (ctx, opt) {
    use(ctx); opt = opt || {};
    var G = shared('doc', function (b) {
      b.cb('a', 0.26, 0.03, 0.12, 0.008, 0, 0.015, -0.07);
      b.box('a', 0.2, 0.15, 0.02, 0, 0.085, -0.1);
      b.at(0, 0.02, 0.13, -0.98, 0, 0, function () {
        b.cb('a', 0.27, 0.33, 0.014, 0.005, 0, 0.165, 0);
        b.box('b', 0.24, 0.3, 0.006, 0, 0.165, 0.01);
        b.cb('a', 0.1, 0.03, 0.02, 0.005, 0, 0.318, 0.014);
        b.q('a', 0.2, 0.022, 0, 0.275, 0.0135);
        for (var i = 0; i < 5; i++) b.q('a', i === 4 ? 0.1 : 0.19, 0.012, i === 4 ? -0.045 : 0, 0.235 - i * 0.04, 0.0135);
      });
    });
    tnode(ctx, G.a, opt.accent || opt.color || 'steelDark', true);
    tnode(ctx, G.b, 'paper', false);
    return { top: 0.44, set: function () {} };
  } };

  /* ============================== TRACKS ==============================
     build(ctx, points, opt): a run through the points, normally [out of one station, in of the next],
     with any waypoints between them. The frames of every rail, belt and pipe run on one view share
     one mesh per finish, so a run adds one draw call (its travelling marks) and no more. */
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
  function track(kind) {
    return { lift: 0, build: function (ctx, points, opt) {
      use(ctx); opt = opt || {};
      var legs = [], mv = [], n = points ? points.length : 0, i, g, m;
      for (i = 0; i + 1 < n; i++) { g = leg(points[i], points[i + 1]); if (g.L >= 0.05) legs.push(g); }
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
  TR.rail = track('rail');
  TR.belt = track('belt');
  TR.pipe = track('pipe');
  TR.air = { lift: 0.9, build: function () { return { tick: function () {} }; } };

  /* ============================== BED ==============================
     A raised floor under the stations and the painted bay corners of this world's parts. */
  function mine(s) {
    if (!s || !s.part) return null;
    var n = String(s.part).replace(/^systems:/, '');
    return n.indexOf(':') < 0 && P[n] ? P[n] : null;
  }
  function bed(ctx, def) {
    use(ctx); def = def || {};
    var b = new Bag(), st = def.stations || [], tr = def.tracks || [], n = st.length, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, i, j, w, d, cx, cz, x, z, v;
    function see(px, pz) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (pz < z0) z0 = pz; if (pz > z1) z1 = pz; }
    function at(s, k) { return s.at || [(k - (n - 1) / 2) * 2.4, 0]; }
    for (i = 0; i < n; i++) see(at(st[i], i)[0], at(st[i], i)[1]);
    for (i = 0; i < tr.length; i++) for (v = tr[i].via || [], j = 0; j < v.length; j++) if (v[j] && typeof v[j] !== 'string' && v[j].length > 1) see(+v[j][0], +v[j][v[j].length - 1]);
    if (x0 > x1) { x0 = z0 = -2; x1 = z1 = 2; }
    w = x1 - x0 + 2.7; d = z1 - z0 + 2.9; cx = (x0 + x1) / 2; cz = (z0 + z1) / 2 - 0.18;
    keep(ctx, [cx, -0.05, cz]);
    b.cb('f', w, 0.1, d, 0.018, cx, -0.05, cz);                                        // floor slab, top at y = 0
    b.cb('d', w + 0.16, 0.08, d + 0.16, 0.02, cx, -0.13, cz);                          // plinth under it
    for (x = Math.ceil((cx - w / 2 + 0.3) / 1.2) * 1.2; x < cx + w / 2 - 0.3; x += 1.2) b.box('d', 0.012, 0.003, d - 0.06, x, 0.0005, cz);   // tile seams
    for (z = Math.ceil((cz - d / 2 + 0.3) / 1.2) * 1.2; z < cz + d / 2 - 0.3; z += 1.2) b.box('d', w - 0.06, 0.003, 0.012, cx, 0.0005, z);
    for (i = 0; i < n; i++) corner(st[i], at(st[i], i));
    function corner(s, a) {                                                            // painted bay corners
      var p = mine(s), r = +s.rot || 0;
      if (!p) return;
      if (Math.abs(r) > 6.3) r = r * PI / 180;
      b.at(a[0], 0, a[1], 0, r, 0, function () {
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
    return { size: [w, d], y: 0 };
  }

  CKStage.world('systems', { deck: DECK, bed: bed, parts: P, tokens: T, tracks: TR, customs: {} });
})();
