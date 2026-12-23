/* Smart factory line · the WebGL scene. Geometry and renderer only: no model,
   no clock, no listeners, no frame loop. Every moving thing is drawn from the
   state object of CKFactory.state(t), so a paused or scrubbed frame is
   reproducible (sparks and flicker are seeded by floor(30 t)). Called only by
   the shell in factory.js:
     scene = CKFactory.scene.create(canvas, { M, V, geo, arm, dark, small })
     scene.resize(cssW, cssH, dpr) · scene.draw(state, camera, { dark, focus, follow, quality })
     scene.theme(dark) · scene.stats() · scene.dispose()
   dispose() also loses the context, so a later create() needs a new canvas.
   One frame: floor quad, shade sprites, solids from two buffers (arm, factory),
   light sprites. WebGL 1, no extension, no render target.

   1 unit = 100 mm. x east, z south (towards the camera), y up. Heading 0 = +x,
   positive towards -z. Vertex format as assembly.js: position, normal, rgb,
   reflectivity (above 1 the surface emits: 2 = status lamp, 3 = hot seam). */
(function () {
  'use strict';
  const PI = Math.PI, HALF = PI / 2, TAU = 2 * PI, RAD = PI / 180;
  // Palette of the inspection arm. Coated surfaces use a low reflectivity.
  const ivory = [.91, .935, .97, .09], white = [.985, .99, 1, .07];
  const edge = [.52, .59, .68, .49], steel = [.55, .61, .68, .94];
  const bright = [.78, .83, .88, .98], alloy = [.29, .35, .42, .85];
  const carbon = [.098, .13, .18, .28], seal = [.043, .058, .077, .06];
  const black = [.026, .036, .054, .14], blue = [.042, .285, .85, .38];
  const gold = [.88, .66, .34, .86], lamp = [.10, .89, 1, 2], hot = [1, .6, .2, 3];
  const ZERO = [0, 0, 0], ONE = [1, 1, 1], NONE = {}, EMPTY = [];

  /* ------------------------------------------------------------ layout (build spec, section 3) */
  const SW = 28 * RAD, P = .65, DECK = .51;
  const CNC = [-4 + 3.6 * Math.cos(2 * SW), -3.6 * Math.sin(2 * SW)];          // M04 load point
  const R1 = [CNC[0] - 3.2 * Math.cos(2 * SW) + P * Math.sin(2 * SW), CNC[1] - 3.2 * Math.sin(2 * SW) - P * Math.cos(2 * SW)];
  const NEST = [R1[0] + 3.2, R1[1] + P], N = NEST[1], S = -N;                  // z of the store row and of the conveyor row
  const BASES = [[R1[0], R1[1]], [-4, 0], [4, 0], [-R1[0], -R1[1]]];
  const DOCK_S = [-NEST[0] - 3.8, S], DOCK_N = [3.5, N], TRAY_X = 4.65, LCX = 5.7, LCZ = 4.6, TRUNK = 7.05;
  const HEAD_X = 1.8;                                                           // tool axis, from the load point
  const FLOOR = [-8.3, 7.9, -10.2, 8.9];                                        // x0, x1, z0, z1
  const SLAT_PITCH = .52, SLATS = 7, SLAT_X0 = -2.37;
  const ARM_PARTS = ['bench', 'turn', 'arm', 'boom', 'hand', 'left', 'right'];

  /* ------------------------------------------------------------ mesh builder
     Same helpers as assembly.js (at, part, box, drum, shell), written for a
     vertical axis. A triangle takes its winding from its vertex normals, so
     no helper can emit a back face. */
  function mesh(M) {
    const vs = [], is = [], ranges = {};
    let model = M.ident();
    function at(pos, angles, draw) {
      const parent = model;
      model = M.mul(parent, M.trs(pos, angles || ZERO, ONE));
      draw();
      model = parent;
    }
    function vertex(x, y, z, nx, ny, nz, c, k) {
      const m = model, i = vs.length / 10;
      if (k == null) k = 1;
      vs.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14],
        m[0] * nx + m[4] * ny + m[8] * nz, m[1] * nx + m[5] * ny + m[9] * nz, m[2] * nx + m[6] * ny + m[10] * nz,
        c[0] * k, c[1] * k, c[2] * k, c[3]);
      return i;
    }
    function tri(a, b, c) {
      const A = a * 10, B = b * 10, C = c * 10;
      const ux = vs[B] - vs[A], uy = vs[B + 1] - vs[A + 1], uz = vs[B + 2] - vs[A + 2];
      const wx = vs[C] - vs[A], wy = vs[C + 1] - vs[A + 1], wz = vs[C + 2] - vs[A + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (nx * nx + ny * ny + nz * nz < 1e-16) return;
      const d = nx * (vs[A + 3] + vs[B + 3] + vs[C + 3]) + ny * (vs[A + 4] + vs[B + 4] + vs[C + 4]) + nz * (vs[A + 5] + vs[B + 5] + vs[C + 5]);
      if (d >= 0) is.push(a, b, c); else is.push(a, c, b);
    }
    function strip(a, b) {
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        tri(a[i], b[i], b[j]);
        tri(a[i], b[j], a[j]);
      }
    }
    function fan(row, x, y, z, ny, c, k) {
      const centre = vertex(x, y, z, 0, ny, 0, c, k);
      for (let i = 0; i < row.length; i++) tri(centre, row[i], row[(i + 1) % row.length]);
    }
    /* cull: 1 drops faces that look straight down, 2 also those that look north.
       The camera stays south of the cell and above it, so neither is ever seen. */
    function part(key, draw, cull) {
      const first = is.length;
      draw();
      if (cull) {
        let w = first;
        for (let i = first; i < is.length; i += 3) {
          const a = is[i] * 10, b = is[i + 1] * 10, c = is[i + 2] * 10;
          if (vs[a + 4] < -.9 && vs[b + 4] < -.9 && vs[c + 4] < -.9) continue;
          if (cull > 1 && vs[a + 5] < -.9 && vs[b + 5] < -.9 && vs[c + 5] < -.9) continue;
          is[w++] = is[i]; is[w++] = is[i + 1]; is[w++] = is[i + 2];
        }
        is.length = w;
      }
      ranges[key] = { offset: first * 2, count: is.length - first };
    }
    /* Flat-shaded box, centred. lo shades the lower edge: a cheap contact gradient. */
    function box(x, y, z, w, h, d, c, lo) {
      const X = w / 2, Y = h / 2, Z = d / 2;
      if (lo == null) lo = .86;
      const face = (nx, ny, nz, p) => {
        const q = [];
        for (let i = 0; i < 4; i++) q.push(vertex(x + p[i][0] * X, y + p[i][1] * Y, z + p[i][2] * Z, nx, ny, nz, c, ny < 0 ? lo * .9 : p[i][1] < 0 ? lo : 1));
        tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
      };
      face(0, 0, 1, [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]);
      face(0, 0, -1, [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]);
      face(1, 0, 0, [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]);
      face(-1, 0, 0, [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]);
      face(0, 1, 0, [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]);
      face(0, -1, 0, [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]);
    }
    /* Rounded cast housing standing on y: plan w by d, corner radius r, top edge
       rolled over by b. o: n corner segments (1 = chamfer), cap colour or false,
       bot (close and roll the lower end too), lo (shade of the lower edge). */
    function slab(x, y, z, w, h, d, r, c, o) {
      o = o || NONE;
      const n = o.n || 2, top = o.cap === undefined ? c : o.cap, lo = o.lo == null ? .86 : o.lo;
      r = Math.min(r, w * .499, d * .499);
      const b = Math.min(o.b == null ? .03 : o.b, r * .92, h * .45);
      const ring = (yy, inset, nr, ny, k, colour) => {
        const row = [];
        for (let j = 0; j < 4; j++) {
          const cx = x + (j === 0 || j === 3 ? 1 : -1) * (w / 2 - r), cz = z + (j < 2 ? 1 : -1) * (d / 2 - r);
          for (let i = 0; i <= n; i++) {
            const a = (j + i / n) * HALF, u = Math.cos(a), v = Math.sin(a);
            row.push(vertex(cx + u * (r - inset), yy, cz + v * (r - inset), u * nr, ny, v * nr, colour, k));
          }
        }
        return row;
      };
      const rows = [];
      if (o.bot && b > 0) rows.push([y, b, 0, -1, lo], [y + .28 * b, .28 * b, .7, -.7, lo], [y + b, 0, 1, 0, lo]);
      else rows.push([y, 0, 1, 0, lo]);
      if (b > 0) rows.push([y + h - b, 0, 1, 0, 1], [y + h - .28 * b, .28 * b, .7, .7, 1], [y + h, b, 0, 1, 1]);
      else rows.push([y + h, 0, 1, 0, 1]);
      let prev = null, first = null;
      for (const q of rows) {
        const row = ring(q[0], q[1], q[2], q[3], q[4], c);
        if (prev) strip(prev, row); else first = row;
        prev = row;
      }
      if (top !== false) fan(b > 0 && top === c ? prev : ring(y + h, b, 0, 1, 1, top), x, y + h, z, 1, top, 1);
      if (o.bot) fan(b > 0 ? first : ring(y, 0, 0, -1, lo, c), x, y, z, -1, c, lo);
    }
    /* Lathe about y. o: n sides, b bevel, top radius, cap colour or false, bot. */
    function drum(x, y, z, r, h, c, o) {
      o = o || NONE;
      const n = o.n || 12, rt = o.top == null ? r : o.top, top = o.cap === undefined ? c : o.cap, lo = o.lo == null ? .9 : o.lo;
      const b = Math.min(o.b == null ? .012 : o.b, h * .45, rt * .42), slope = (r - rt) / h;
      const ring = (yy, rr, nr, ny, k, colour) => {
        const row = [];
        for (let i = 0; i < n; i++) {
          const a = TAU * i / n, u = Math.cos(a), v = Math.sin(a);
          row.push(vertex(x + rr * u, yy, z + rr * v, u * nr, ny, v * nr, colour, k));
        }
        return row;
      };
      const rows = [[y, r, 1, slope, lo]];
      if (b > 0) rows.push([y + h - b, rt, 1, slope, 1], [y + h - .28 * b, rt - .28 * b, .7, .7, 1], [y + h, rt - b, 0, 1, 1]);
      else rows.push([y + h, rt, 1, slope, 1]);
      let prev = null, first = null;
      for (const q of rows) {
        const row = ring(q[0], q[1], q[2], q[3], q[4], c);
        if (prev) strip(prev, row); else first = row;
        prev = row;
      }
      if (top !== false) fan(b > 0 && top === c ? prev : ring(y + h, rt - b, 0, 1, 1, top), x, y + h, z, 1, top, 1);
      if (o.bot) fan(ring(y, r, 0, -1, lo, c), x, y, z, -1, c, lo);
      return first;
    }
    const rodX = (x, y, z, r, len, c, n) => at([x, y, z], [0, 0, -HALF], () => drum(0, -len / 2, 0, r, len, c, { n: n || 8, b: 0, bot: true, lo: 1 }));
    const rodZ = (x, y, z, r, len, c, n) => at([x, y, z], [HALF, 0, 0], () => drum(0, -len / 2, 0, r, len, c, { n: n || 8, b: 0, bot: true, lo: 1 }));
    /* Flat arc on y, from heading a0 over `sweep` in n segments of six indices each:
       an index prefix of 6k draws the first k segments. */
    function arc(y, r0, r1, a0, sweep, n, c) {
      let pi = -1, po = -1;
      for (let i = 0; i <= n; i++) {
        const a = a0 + sweep * i / n, u = Math.cos(a), v = -Math.sin(a);
        const qi = vertex(r0 * u, y, r0 * v, 0, 1, 0, c), qo = vertex(r1 * u, y, r1 * v, 0, 1, 0, c);
        if (i) { tri(pi, po, qo); tri(pi, qo, qi); }
        pi = qi; po = qo;
      }
    }
    function done() {
      // Drop the vertices that culling left without a triangle.
      const map = new Int32Array(vs.length / 10).fill(-1), out = [];
      const indices = new Uint16Array(is.length);
      for (let i = 0; i < is.length; i++) {
        let k = map[is[i]];
        if (k < 0) { k = map[is[i]] = out.length / 10; for (let j = 0; j < 10; j++) out.push(vs[is[i] * 10 + j]); }
        indices[i] = k;
      }
      if (out.length / 10 > 65535) throw new RangeError('Factory exceeds the 16-bit vertex allocation');
      return { vertices: new Float32Array(out), indices, ranges };
    }
    return { at, part, box, slab, drum, rodX, rodZ, arc, done };
  }

  /* ------------------------------------------------------------ the factory buffer (build spec, section 6) */
  function factory(M) {
    const g = mesh(M), { at, part, box, slab, drum, rodX, rodZ, arc } = g;
    const feet = [], beacons = {};
    const foot = (x, z, w, d, k) => feet.push([x, z, w, d, k == null ? 1 : k]);
    // Status beacon: a stalk, a lamp drum, a cap. The lamp takes the machine's state colour.
    function beacon(tag, x, y, z) {
      drum(x, y, z, .035, .12, black, { n: 6, b: 0, cap: false });
      drum(x, y + .12, z, .078, .13, lamp, { n: 10, b: .02 });
      drum(x, y + .25, z, .085, .03, carbon, { n: 10, b: .01 });
      beacons[tag] = [x, y + .19, z];
    }

    // Product carrier. Origin: plate underside centre, x along the long axis.
    for (const [key, body] of [['unitA', blue], ['unitB', gold]]) part(key, () => {
      slab(0, 0, 0, 1.66, .08, .74, .12, carbon, { n: 1, b: .018 });
      slab(0, .08, 0, .78, .44, .62, .09, body, { n: 2, b: .045, lo: .9 });
      box(0, .512, 0, .6, .024, .46, ivory, 1);
      drum(0, .524, 0, .27, .006, seal, { n: 16, b: 0 });
      for (const s of [-1, 1]) {
        box(s * P, .105, 0, .42, .05, .42, steel);
        slab(s * P, .08, 0, .36, .48, .36, .06, alloy, { n: 1, b: .03 });
        slab(s * P, .56, 0, .26, .30, .26, .04, bright, { n: 1, b: .03, lo: 1 });
        box(0, .10, s * .335, 1.2, .04, .06, lamp, 1);
      }
    }, 1);
    // Machined groove and weld seam: they grow under the tool as the chuck turns 338 degrees.
    part('groove', () => arc(.538, .165, .228, -34 * RAD, 338 * RAD, 24, bright));
    part('seam', () => arc(.546, .178, .215, 124 * RAD, -338 * RAD, 24, hot));

    // M01 · flow rack with lift. Magazine tower, two open bays, two slots on the west face.
    part('M01', () => {
      const cx = 6.1, x0 = 5.3;
      slab(cx, 0, N, 1.6, .18, 3.4, .05, carbon, { n: 1, b: .025 });
      for (const [y0, y1] of [[.18, 1.96], [2.95, 3.36]]) box(6.04, (y0 + y1) / 2, N, 1.48, y1 - y0, 1.8, white, y0 < 1 ? .8 : .94);
      slab(cx, 4.35, N, 1.6, .25, 1.9, .07, white, { n: 2, b: .05, lo: .94 });  // cap
      box(6.84, 2.265, N, .12, 4.17, 1.8, white, .8);                          // back of the slots
      box(6.774, 3.155, N, .012, 2.39, 1.79, seal);
      for (const s of [-1, 1]) {
        box(cx, 2.265, N + s * .925, 1.6, 4.17, .05, white, .9);               // cheeks of the slots
        box(cx - .06, 3.155, N + s * .895, 1.42, 2.39, .012, seal);            // dark lining
        box(5.22, 2.2, N + s * 1.1, .12, 4.4, .12, alloy);                     // lift posts
        box(5.22, 4.43, N + s * 1.1, .16, .06, .16, carbon);
        box(5.22, .03, N + s * 1.1, .3, .06, .3, carbon);
        // open bay: uprights, three shelves, a roof with the blue fascia
        for (const x of [5.34, 6.86]) box(x, 2.39, N + s * 1.66, .08, 4.42, .08, carbon);
        for (const y of [1.5, 2.9]) box(cx, y, N + s * 1.325, 1.6, .08, .75, alloy);
        box(cx, 4.3, N + s * 1.325, 1.6, .08, .75, white);
        box(cx, 4.3, N + s * 1.706, 1.6, .16, .012, blue, 1);
        for (const [i, y] of [[0, .18], [1, 1.54], [2, 2.94]]) {               // static stock, simplified
          const body = s > 0 ? (i === 1 ? gold : blue) : (i === 0 ? gold : blue);
          box(cx, y + .035, N + s * 1.325, 1.16, .07, .56, carbon);
          box(cx, y + .26, N + s * 1.325, .62, .38, .46, body, .9);
          if (s > 0) for (const e of [-1, 1]) box(cx + e * .45, y + .22, N + s * 1.325, .2, .3, .2, bright);
        }
      }
      for (const y of [2, 3.4]) {                                              // slot decks and frames
        box(cx - .04, y - .02, N, 1.46, .04, 1.8, steel);
        box(x0 - .004, y - .03, N, .016, .06, 1.9, alloy, 1);
      }
      box(x0 - .008, 1.62, N, .012, .14, 1.9, blue, 1);
      box(cx, 3.72, N + .956, 1.6, .14, .012, blue, 1);                        // stripe on the tower, seen through the bay
      for (const y of [.9, 1.3]) box(cx, y, N + .956, 1.3, .02, .012, edge);
      beacon('M01', 5.5, 4.6, N + .7);
      foot(cx, N, 1.6, 3.4);
    }, 2);
    // Lift tray. Origin: centre of the top face, drawn at trayY.
    part('tray', () => {
      box(0, -.07, 0, 1.1, .06, 1.9, steel);
      for (let i = 0; i < 6; i++) rodZ(-.45 + i * .18, -.036, 0, .036, 1.78, bright, 8);
      for (const s of [-1, 1]) {
        box(0, -.05, s * .925, 1.1, .1, .05, carbon);
        box(.57, -.16, s * 1.1, .16, .26, .2, carbon);
        box(0, -.05, s * .952, .7, .03, .008, blue, 1);
      }
    }, 2);

    // M02 · gantry and buffer nest.
    part('M02', () => {
      at([2.33, 5.45, N], [0, 0, -HALF], () => slab(0, -2.97, 0, .3, 5.94, .4, .07, white, { n: 2, b: .03, bot: true, lo: 1 }));
      box(2.33, 5.39, N + .203, 5.7, .05, .014, alloy, 1);                     // running rail
      box(2.33, 5.52, N + .203, 5.94, .035, .012, blue, 1);
      box(2.75, 5.63, N - .08, 4.9, .06, .14, carbon);                         // cable chain
      for (const s of [-1, 1]) {
        slab(1.3, 0, N + s * 1.4, .3, 5.6, .3, .07, ivory, { n: 2, b: 0, cap: false, lo: .8 });
        box(1.3, 2.9, N + s * 1.4 + .152, .1, 4.6, .008, carbon, 1);
        slab(1.3, 0, N + s * 1.4, .56, .06, .56, .06, alloy, { n: 1, b: .015 });
        box(1.3, .5, N + s * 1.4, .31, .08, .31, blue, 1);
        foot(1.3, N + s * 1.4, .5, .5);
      }
      at([1.3, 5.75, N], [HALF, 0, 0], () => slab(0, -1.55, 0, .3, 3.1, .3, .07, white, { n: 2, b: .03, bot: true, lo: 1 }));
      box(5.4, 5.1, N, .2, 1, .4, carbon);                                     // bracket on the rack
      box(5.34, 5.45, N, .1, .34, .46, alloy);
      // buffer nest: plinth, body, deck, two locating rails
      const nx = NEST[0];
      slab(nx, 0, N, .84, .08, 1.74, .05, black, { n: 1, b: 0 });
      slab(nx, .06, N, .9, .37, 1.8, .08, ivory, { n: 2, b: .02 });
      slab(nx, .43, N, .9, .08, 1.8, .08, alloy, { n: 2, b: .02, lo: 1 });
      for (const s of [-1, 1]) box(nx + s * .42, .525, N, .04, .05, 1.5, bright, 1);
      box(nx, .26, N + .903, .5, .05, .012, blue, 1);
      box(nx + .34, .26, N + .903, .1, .05, .012, lamp, 1);
      beacon('M02', 1.3, 5.9, N + 1.38);
      foot(nx, N, .9, 1.8);
    }, 2);
    // Gantry carriage. Origin: its centre, at y 5.10 under the beam.
    part('carriage', () => {
      slab(0, -.2, 0, .8, .4, .7, .09, blue, { n: 2, b: .04, lo: .9 });
      for (const s of [-1, 1]) box(0, .31, s * .27, .7, .22, .1, carbon, 1);
      box(0, 0, .352, .5, .16, .012, ivory, 1);
      drum(0, -.26, 0, .15, .06, alloy, { n: 12, bot: true });
    }, 2);
    // Hoist rod, one unit long: drawn with a y scale from the gripper bar up to the carriage.
    part('hoist', () => box(0, .5, 0, .18, 1, .18, bright, 1), 2);
    // Gripper bar. Origin: the base of the unit it holds.
    part('gbar', () => {
      slab(0, .88, 0, .44, .22, 1.62, .06, carbon, { n: 1, b: .03, lo: 1 });
      box(0, 1.11, 0, .3, .03, .3, alloy, 1);
      for (const s of [-1, 1]) {
        box(0, .86, s * P, .56, .05, .26, alloy, 1);
        box(0, .99, s * .814, .14, .06, .012, lamp, 1);
        box(.224, .99, s * .4, .012, .06, .3, lamp, 1);
      }
    }, 2);
    // One pad of each finger pair; the two ranges travel 10 mm apart per unit of `open`.
    for (const [key, s] of [['fingerA', -1], ['fingerB', 1]]) part(key, () => {
      for (const e of [-1, 1]) box(s * .15, .75, e * P, .04, .24, .2, steel, 1);
    }, 2);

    // M04 machining centre and M07 laser cell: one design, M07 turned 180 degrees about the origin.
    function cell(tag, laser) {
      const cx = CNC[0], cz = CNC[1], bx = cx - 1.275, col = cx - 3.3, hx = cx - HEAD_X;
      slab(bx, 0, cz, 4.47, .1, 1.12, .04, black, { n: 1, b: 0, cap: false });
      slab(bx, .08, cz, 4.55, .22, 1.2, .08, ivory, { n: 2, b: .035 });
      box(bx, .306, cz, 4.3, .014, .36, carbon, 1);                            // way cover
      for (const s of [-1, 1]) {
        box(bx, .314, cz + s * .42, 4.3, .03, .1, bright, 1);                  // ways
        box(bx + .5, .19, cz + s * .603, 2.6, .05, .012, laser ? gold : blue, 1);
        // low guard rail beside the column end, under the overhang of the chuck
        for (const x of [cx - 3.45, cx - 2.6, cx - 1.75]) box(x, .2, cz + s * .74, .05, .4, .05, steel);
        box(cx - 2.6, .37, cz + s * .74, 1.8, .045, .045, carbon, 1);
      }
      slab(col, 0, cz, .4, 2.5, .5, .08, white, { n: 2, b: .05 });
      box(col, .07, cz, .46, .14, .56, black);
      box(col, 1.5, cz + .253, .28, .62, .012, seal, 1);                       // operator panel
      box(col, 1.64, cz + .262, .2, .15, .008, lamp, 1);
      for (const y of [1.3, 1.38, 1.46]) box(col, y, cz + .262, .2, .03, .008, edge, 1);
      box(col, 2.18, cz + .253, .4, .06, .012, laser ? gold : blue, 1);
      at([cx - 2.76, 2.2, cz], [0, 0, -HALF], () => slab(0, -.74, 0, .4, 1.48, .4, .08, white, { n: 2, b: .04, bot: true, lo: 1 }));
      box(cx - 2.76, 2.2, cz + .203, 1.0, .1, .012, carbon, 1);
      slab(hx, 1.62, cz, .43, .43, .43, .08, laser ? ivory : blue, { n: 2, b: .04, bot: true, lo: .92 });
      if (laser) box(hx, 1.79, cz, .44, .07, .44, gold, 1);
      else box(hx, 1.83, cz + .218, .22, .16, .008, ivory, 1);
      drum(hx, 1.585, cz, laser ? .12 : .1, .035, carbon, { n: 12, b: 0, cap: false });
      beacon(tag, col, 2.5, cz);
      foot(bx, cz, 4.55, 1.2);
    }
    part('M04', () => cell('M04', false), 2);
    part('M07', () => at(ZERO, [0, PI, 0], () => cell('M07', true)), 2);
    beacons.M07 = [-beacons.M07[0], beacons.M07[1], -beacons.M07[2]];
    feet[feet.length - 1][0] *= -1; feet[feet.length - 1][1] *= -1;
    // Shuttle table. Origin: its centre on the floor.
    part('shuttle', () => {
      slab(0, .3, 0, 1.3, .12, 1.3, .1, steel, { n: 2, b: .03, lo: 1 });
      for (const s of [-1, 1]) box(s * .66, .34, 0, .03, .06, .9, carbon, 1);
    }, 2);
    /* Rotary chuck. The unit sits along heading 34 degrees: two pins locate its
       plate, six slots and a gold index mark make the turn readable. */
    part('chuck', () => {
      drum(0, .42, 0, .92, .09, alloy, { n: 24, b: .022 });
      for (let i = 0; i < 6; i++) at(ZERO, [0, i * 60 * RAD + 4 * RAD, 0], () => box(.52, .509, 0, .62, .012, .05, black, 1));
      box(.8, .511, 0, .16, .014, .16, gold, 1);
      at(ZERO, [0, 34 * RAD, 0], () => { for (const s of [-1, 1]) drum(s * .5, .51, s * .43, .05, .06, bright, { n: 8, b: .012 }); });
    }, 1);
    // Quill, one unit long, cutter below: drawn with a y scale so the tip travels 58 mm.
    part('quill', () => { box(0, .57, 0, .12, .86, .12, bright, 1); box(0, .07, 0, .055, .14, .055, gold, 1); }, 2);
    // Laser optic. Origin: nozzle tip. It travels 20 mm out of the head.
    part('optic', () => {
      drum(0, 0, 0, .04, .09, alloy, { n: 10, b: 0, top: .1, cap: false });
      drum(0, .09, 0, .1, .11, gold, { n: 10, b: 0, cap: false });
    }, 1);

    // M09 · conveyor with vision tunnel.
    part('M09', () => {
      const xa = -NEST[0] - 3.15, xb = -NEST[0] + .95, mx = (xa + xb) / 2, len = xb - xa;
      for (const x of [xa + .3, mx, xb - .3]) for (const s of [-1, 1]) {
        box(x, .15, S + s * .8, .1, .3, .1, steel);
        box(x, .02, S + s * .8, .22, .04, .22, black);
      }
      box(mx, .36, S, len - .08, .23, 1.74, black, 1);                         // belt bed
      for (const s of [-1, 1]) {
        box(mx, .4, S + s * .905, len, .26, .09, alloy, .9);                   // side frames
        box(mx, .545, S + s * .905, len, .03, .09, carbon, 1);
        box(mx - .5, .4, S + s * .953, 2.6, .05, .008, blue, 1);
      }
      slab(xb - .22, .3, S, .44, .3, 1.9, .06, ivory, { n: 1, b: .04, lo: .9 });   // hood over the tail drum
      box(xb - .22, .45, S + .953, .2, .08, .008, lamp, 1);
      box(xa + .31, .44, S, .62, .06, 1.74, carbon, 1);                        // roller table to the vehicle
      for (let i = 0; i < 8; i++) rodZ(xa + .04 + i * .0786, .476, S, .034, 1.72, bright, 6);
      box(xa + .02, .42, S, .04, .2, 1.9, alloy);
      // vision tunnel: roof on two open frames, so the unit shows as it passes
      slab(-1.75, 1.95, S, 1.2, .2, 2.46, .09, white, { n: 2, b: .05, lo: .92 });
      for (const s of [-1, 1]) {
        const z = S + s * 1.15;
        for (const x of [-2.28, -1.22]) slab(x, 0, z, .14, 1.95, .16, .04, white, { n: 1, b: 0, cap: false });
        box(-1.75, 1.79, z, .92, .32, .1, white, .92);
        box(-1.75, 1.73, z + s * .053, .92, .06, .008, blue, 1);
        box(-1.75, 1.86, z + s * .053, .4, .04, .008, lamp, 1);
        box(-1.75, .2, z, .92, .4, .06, carbon);
        foot(-1.75, z, 1.2, .16);
      }
      box(-1.75, 1.85, S, .36, .2, .36, carbon, 1);                            // camera head
      drum(-1.75, 1.71, S, .09, .04, lamp, { n: 10, b: 0, bot: true });
      beacon('M09', -2.2, 2.15, S + 1.02);
      foot(mx, S, len, 1.9);
    }, 2);
    // Belt slats, one range: translated by -mod(belt, pitch). The wrap happens under the hood and the rollers.
    part('slats', () => {
      for (let i = 0; i < SLATS; i++) {
        box(SLAT_X0 + i * SLAT_PITCH, .485, S, .4, .02, 1.62, seal, 1);
        box(SLAT_X0 + i * SLAT_PITCH + .17, .4985, S, .035, .01, 1.62, alloy, 1);
      }
    }, 2);

    // M10 · mobile robot. Origin: on the floor under its centre, x forward.
    part('amr', () => {
      slab(0, .03, 0, 1.84, .1, 1.04, .22, black, { n: 3, b: 0, cap: false });
      slab(0, .1, 0, 1.9, .3, 1.1, .25, white, { n: 3, b: .05, lo: .82 });
      slab(0, .145, 0, 1.915, .04, 1.115, .257, lamp, { n: 3, b: 0, cap: false, lo: 1 });   // lamp strip round the skirt
      slab(0, .385, 0, 1.72, .07, .92, .17, carbon, { n: 2, b: .02, lo: 1 });
      for (const z of [-.345, -.115, .115, .345]) rodX(0, .46, z, .05, 1.5, bright, 8);
      box(.946, .27, 0, .02, .1, .56, black, 1);                               // scanner slot
      box(.958, .27, 0, .008, .03, .3, lamp, 1);
      drum(.8, .385, 0, .075, .1, carbon, { n: 10, b: .015 });                 // lidar turret
      box(-.946, .27, 0, .02, .07, .4, gold, 1);
    }, 1);

    // Line controller: cabinet, mast and the beacon every event lands on.
    part('LC', () => {
      slab(LCX, 0, LCZ, .86, .08, .56, .04, black, { n: 1, b: 0, cap: false });
      slab(LCX, .06, LCZ, .9, 1.74, .6, .07, carbon, { n: 2, b: .04 });
      box(LCX, 1.0, LCZ + .303, .76, 1.36, .012, seal, 1);
      box(LCX, 1.34, LCZ + .312, .5, .3, .008, lamp, 1);
      box(LCX, 1.62, LCZ + .312, .76, .04, .008, blue, 1);
      for (const y of [.5, .6, .7]) box(LCX, y, LCZ + .312, .5, .035, .008, edge, 1);
      slab(LCX, 1.8, LCZ, .12, 1.5, .12, .025, alloy, { n: 1, b: .01 });
      drum(LCX, 3.3, LCZ, .11, .16, lamp, { n: 12, b: .02 });
      drum(LCX, 3.46, LCZ, .12, .035, carbon, { n: 12, b: .012 });
      beacons.LC = [LCX, 3.38, LCZ];
      foot(LCX, LCZ, .9, .6);
    }, 2);
    const built = g.done();
    built.feet = feet;
    built.beacons = beacons;
    return built;
  }

  /* ------------------------------------------------------------ the arm buffer
     assembly.js as it is, with a geometry proxy that leaves out the fasteners a
     114 px arm cannot show, the bench cut after the plinth and the unused
     scenario props compacted away. */
  function armBuffer(env) {
    const real = env.geo, geo = Object.create(real);
    geo.cyl = function (r) { return r < .06 ? { tri: [] } : real.cyl.apply(real, arguments); };
    geo.ring = function (r) { return r < .096 ? { tri: [] } : real.ring.apply(real, arguments); };
    geo.box = function (w, h, d) { return Math.min(w, h, d) < .02 && Math.max(w, h, d) < .3 ? { tri: [] } : real.box.apply(real, arguments); };
    const shape = env.arm.build({ M: env.M, V: env.V, geo }, 320);
    const bench = shape.ranges.bench, first = bench.offset / 2;
    let cut = bench.count;
    for (let i = 0; i < bench.count; i++) {
      const v = shape.indices[first + i] * 10;
      if (Math.hypot(shape.vertices[v], shape.vertices[v + 2]) > 1.3) { cut = i - i % 3; break; }
    }
    const map = new Int32Array(shape.vertices.length / 10).fill(-1), out = [], is = [], ranges = {};
    for (const key of ARM_PARTS) {
      const r = shape.ranges[key], from = r.offset / 2, count = key === 'bench' ? cut : r.count, start = is.length;
      for (let i = 0; i < count; i++) {
        const old = shape.indices[from + i];
        let k = map[old];
        if (k < 0) { k = map[old] = out.length / 10; for (let j = 0; j < 10; j++) out.push(shape.vertices[old * 10 + j]); }
        is.push(k);
      }
      ranges[key] = { offset: start * 2, count };
    }
    return { vertices: new Float32Array(out), indices: new Uint16Array(is), ranges };
  }

  /* ------------------------------------------------------------ shaders
     The solid pass is the one of renderer.js. Its light rig is turned 180
     degrees about y, because this camera stands south of the cell and the
     hero camera north of the arm: the key light reaches the visible faces
     from the same side of the picture. The three contact terms are uniforms.
     Added to it: the lamp colour of a machine's state, the dimming of a machine
     out of focus, and the light of the cutter (fire) and of the weld (arc). */
  const solidVertex = `
    attribute vec3 position, normal;
    attribute vec4 material;
    uniform mat4 vp, model;
    uniform float dark;
    varying vec3 world, direction;
    varying vec4 finish;
    void main() {
      vec4 p = model * vec4(position,1.);
      world = p.xyz;
      direction = mat3(model) * normal;
      finish = material;
      // Tint only the saturated blue enamel, preserving metals and emissive LEDs.
      if (material.b - material.r > .6 && material.a < 1.) {
        finish.rgb = mix(material.rgb, vec3(.44,.815,1.), dark);
      }
      gl_Position = vp * p;
    }`;
  const solidFragment = `
    precision highp float;
    varying vec3 world, direction;
    varying vec4 finish;
    uniform vec3 eye, origin, joint, tool, haze;
    uniform vec4 lamp, fire, arc;
    uniform float foot, glow, dim;
    /* Light of a process: position and power. It wraps a little round the form,
       and it edges whatever stands between it and the eye. */
    vec3 spill(vec4 s, vec3 n, vec3 v, float rim, vec3 tint) {
      vec3 d = s.xyz-world;
      float q = dot(d,d)+.0001;
      d *= inversesqrt(q);
      float front = max(dot(n,d)+.35,0.)/(1.+1.2*q);
      float brim = rim*max(-dot(d,v),0.)*2.4/(1.+.16*q);
      return tint*(s.w*(front+brim));
    }
    float panel(float angle, float center, float width) {
      return 1. - smoothstep(width*.50,width,abs(angle-center));
    }
    void main() {
      vec3 n = normalize(direction);
      vec3 v = normalize(eye-world);
      vec3 r = reflect(-v,n);
      vec3 sun = normalize(vec3(-.64,.9,.52));
      vec3 back = normalize(vec3(.5,.75,-.46));
      float key = max(dot(n,sun),0.);
      float fill = max(dot(n,back),0.);
      float sky = n.y*.5+.5;
      float rim = pow(1.-clamp(dot(n,v),0.,1.),4.);
      vec3 base = finish.rgb;
      float m = min(finish.a,1.);
      // Large studio panels are reflected as soft bands on the machined shafts.
      float panels = panel(r.y,.62,.24)*.52 + panel(r.y,-.38,.14)*.27 +
                     panel(dot(r,normalize(vec3(-.89,.22,.41))),.72,.11)*.52;
      float gleam = pow(max(dot(r,sun),0.),16.);
      vec3 env = vec3(.65,.76,.92)*(.33+.36*sky) + vec3(.75*panels + gleam*.7);
      vec3 diffuse = vec3(.385,.425,.49) + sky*.214 + key*vec3(.59,.57,.52) + fill*.195;
      vec3 color = base * mix(diffuse, env*1.20, m);
      color += (.027+.085*m)*panels + (.103+.2*m)*gleam;
      color += rim * (.12+.19*m) * vec3(.66,.81,1.);
      color *= mix(.54,1.,smoothstep(.0,.4,world.y));
      // Rounded ambient contact at the base skirt of an arm, round its own origin.
      float a = length(world.xz-origin.xz);
      float skirt = smoothstep(.75,1.08,a) + smoothstep(.23,.41,world.y);
      color *= mix(1.,mix(.58,1.,min(1.,skirt+step(.65,world.y))),foot);
      float armShade = smoothstep(.35,.95,length(world-joint));
      float headShade = smoothstep(.23,.75,length(world-tool));
      color *= .56+.44*armShade*headShade;
      if (fire.w+arc.w > 0.) {
        float halo = pow(1.-clamp(dot(n,v),0.,1.),2.5);
        vec3 lit = spill(fire,n,v,halo,vec3(1.,.5,.16)) + spill(arc,n,v,halo,vec3(.42,.7,1.));
        color = color*(1.-.45*min(1.,max(lit.r,lit.b))) + (base*.85+.08)*lit;
      }
      if (finish.a>2.5) color = base*glow;
      else if (finish.a>1.5) color = lamp.rgb*lamp.a;
      else if (finish.a>1.) color = base+vec3(.25,.06,0.);
      gl_FragColor = vec4(mix(color,haze,dim),1.);
    }`;
  /* The floor is one quad with a painted texture. The page shows through it. */
  const floorVertex = `
    attribute vec2 position;
    uniform mat4 vp;
    uniform vec4 extent;
    varying vec2 uv;
    void main() {
      uv = position;
      gl_Position = vp * vec4(mix(extent.x,extent.y,position.x),-.002,mix(extent.z,extent.w,position.y),1.);
    }`;
  const floorFragment = `
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D paint;
    uniform vec3 haze;
    uniform vec2 margin;
    void main() {
      vec4 t = texture2D(paint,uv);
      vec2 e = smoothstep(vec2(0.),margin,uv) * smoothstep(vec2(0.),margin,1.-uv);
      // The texture is premultiplied; the canvas is not. Clear pixels keep the page tone.
      gl_FragColor = vec4((t.rgb+haze*.02)/(t.a+.02), t.a*e.x*e.y);
    }`;
  /* Shade and light sprites: soft quads, drawn in two batches from one buffer. */
  const spriteVertex = `
    attribute vec3 position;
    attribute vec2 coord;
    attribute vec4 tint;
    attribute float kind;
    uniform mat4 vp;
    varying vec2 uv;
    varying vec4 ink;
    varying float what;
    void main() {
      uv = coord; ink = tint; what = kind;
      gl_Position = vp * vec4(position,1.);
    }`;
  const spriteFragment = `
    precision mediump float;
    varying vec2 uv;
    varying vec4 ink;
    varying float what;
    void main() {
      float id = floor(what+.005), turn = what-id, r = length(uv), a;
      if (id < .5) { a = max(0.,1.-r); a *= a; }
      else if (id < 1.5) {
        // State ring: a thin band with a highlight that goes round once per takt.
        float band = 1.-smoothstep(.0,.05,abs(r-.92));
        float tail = 1.-fract(atan(uv.y,uv.x)/6.2831853-turn);
        a = band*(.34+.66*tail*tail*tail) + .05*(1.-smoothstep(.5,.92,r));
      }
      else if (id < 2.5) {
        // Comet: head at +x, tail fading towards -x.
        float s = uv.x*.5+.5, w = max(0.,1.-abs(uv.y)/(.25+.75*s));
        a = s*s*s*w*w*(1.-smoothstep(.86,1.,s)) + max(0.,1.-length(vec2((uv.x-.72)*3.5,uv.y)))*.9;
      }
      else if (id < 3.5) { a = max(0.,1.-r); a = a*a*a + .7*step(r,.22); }
      else if (id < 4.5) {
        // Cone of light under the camera head, apex at the top.
        float h = uv.y*.5+.5, x = abs(uv.x)/mix(1.,.14,h);
        a = (1.-smoothstep(.5,1.,x))*(.6+.4*sin((h+turn)*44.))*smoothstep(0.,.1,h);
      }
      else if (id < 5.5) { vec2 q = abs(uv); a = (1.-smoothstep(.42,1.,q.x))*(1.-smoothstep(.42,1.,q.y)); }
      else if (id < 6.5) a = 1.-smoothstep(.12,1.,r);
      else if (id < 7.5) {
        // Rounded outline round a vehicle.
        vec2 q = abs(uv)-vec2(.56);
        float d = length(max(q,0.))+min(max(q.x,q.y),0.);
        a = (1.-smoothstep(.0,.07,abs(d-.3))) + .22*(1.-smoothstep(-.2,.3,d));
      }
      else if (id < 8.5) {
        // Dashed ring under the unit that is followed.
        float band = 1.-smoothstep(.0,.07,abs(r-.88));
        a = band*step(.45,fract((atan(uv.y,uv.x)/6.2831853+turn)*12.));
      }
      else a = (1.-smoothstep(.0,.1,abs(r-.86))) + .3*max(0.,1.-r/.86);   // handover ring
      a = clamp(a,0.,1.)*ink.a;
      gl_FragColor = vec4(ink.rgb*a,a);
    }`;

  /* ------------------------------------------------------------ small helpers for the frame */
  const rand = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const mod = (a, n) => a - n * Math.floor(a / n);
  // base(o, x, y, z, yaw): M.trs([x,y,z],[0,yaw,0],[1,1,1]) without an allocation.
  function place(o, x, y, z, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    o[0] = c; o[1] = 0; o[2] = -s; o[3] = 0; o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
    o[8] = s; o[9] = 0; o[10] = c; o[11] = 0; o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
    return o;
  }
  // o = a * translate(x, y, 0) * rotateZ(pitch): one joint of kinematics.js frames().
  function joint(o, a, x, y, pitch) {
    const c = Math.cos(pitch), s = Math.sin(pitch);
    for (let i = 0; i < 3; i++) {
      const p = a[i], q = a[4 + i];
      o[i] = p * c + q * s; o[4 + i] = q * c - p * s; o[8 + i] = a[8 + i];
      o[12 + i] = p * x + q * y + a[12 + i];
    }
    o[3] = o[7] = o[11] = 0; o[15] = 1;
    return o;
  }
  const LIGHT = {
    haze: [.918, .937, .969], shade: [.024, .059, .11],
    lamp: [[.10, .89, 1, 1.12], [.22, .42, .85, .62], [1, .76, .36, 1.18]],     // run, wait, handoff: colour and gain
    ink: [[0, .6, .86, .8], [.34, .46, .68, .42], [.95, .6, .08, .95]],
    strip: [[.42, .52, .68, .55], [.16, .42, 1, 1], [.10, .89, 1, 1.1], [.74, .97, 1, 1.25]],
    spark: [1, .5, .06], flash: [.16, .56, 1], core: [1, .97, .86], scan: [0, .7, .95], pulse: [.95, .58, .05], seam: 1.05
  };
  const DARK = {
    haze: [.043, .067, .11], shade: [0, 0, 0],
    lamp: [[.10, .89, 1, 1.6], [.22, .42, .85, .72], [1, .76, .36, 1.9]],
    ink: [[.10, .89, 1, .95], [.22, .42, .85, .6], [1, .76, .36, 1]],
    strip: [[.42, .52, .68, .4], [.16, .42, 1, 1.5], [.10, .89, 1, 1.6], [.74, .97, 1, 1.9]],
    spark: [1, .66, .26], flash: [.4, .72, 1], core: [1, .98, .92], scan: [.1, .89, 1], pulse: [1, .76, .36], seam: 1.5
  };
  const lampIndex = s => s === 'handoff' ? 2 : s === 'run' ? 0 : 1;
  const DIM = .46;                                                              // how far a machine out of focus fades into the page

  /* ------------------------------------------------------------ the scene */
  function create(canvas, env) {
    const M = env.M, arm = env.arm;
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'low-power' });
    if (!gl) throw Error('WebGL unavailable');
    if (gl.isContextLost()) throw Error('WebGL context lost');
    const programs = [], buffers = [];
    let texture = null, alive = true;
    function dispose() {
      if (!alive) return;
      alive = false;
      try {
        for (const b of buffers.splice(0)) gl.deleteBuffer(b);
        gl.useProgram(null);
        for (const p of programs.splice(0)) gl.deleteProgram(p);
        if (texture) gl.deleteTexture(texture);
        texture = null;
        if (!gl.isContextLost()) { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
      } catch (_) { /* a lost context has nothing left to free */ }
    }
    function program(vs, fs, attributes, uniforms) {
      const p = gl.createProgram();
      programs.push(p);
      for (const [kind, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(p, shader);
        gl.deleteShader(shader);
      }
      attributes.forEach((name, i) => gl.bindAttribLocation(p, i, name));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const logs = (gl.getAttachedShaders(p) || []).map(shader => gl.getShaderInfoLog(shader));
        throw Error(logs.join('\n') || gl.getProgramInfoLog(p) || 'Shader link failed');
      }
      const locations = { program: p };
      for (const name of uniforms) locations[name] = gl.getUniformLocation(p, name);
      return locations;
    }
    function buffer(target, data, usage) {
      const b = gl.createBuffer();
      buffers.push(b);
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, usage || gl.STATIC_DRAW);
      return b;
    }

    const SPRITES = 80, SHADES = 10, LIGHTS = 64;
    const sprite = new Float32Array(SPRITES * 40);
    let solid, ground, glowing, armV, armI, facV, facI, quadV, spriteV, spriteI, armR, R, feet, beacons, beaconTags, vertices = 0;
    let ownFrames = true;
    try {
      solid = program(solidVertex, solidFragment, ['position', 'normal', 'material'],
        ['vp', 'model', 'eye', 'dark', 'origin', 'joint', 'tool', 'haze', 'lamp', 'fire', 'arc', 'foot', 'glow', 'dim']);
      ground = program(floorVertex, floorFragment, ['position'], ['vp', 'extent', 'paint', 'haze', 'margin']);
      glowing = program(spriteVertex, spriteFragment, ['position', 'coord', 'tint', 'kind'], ['vp']);
      const a = armBuffer(env), f = factory(M);
      armR = a.ranges; R = f.ranges; feet = f.feet; beacons = f.beacons; beaconTags = Object.keys(beacons);
      vertices = (a.vertices.length + f.vertices.length) / 10;
      armV = buffer(gl.ARRAY_BUFFER, a.vertices);
      armI = buffer(gl.ELEMENT_ARRAY_BUFFER, a.indices);
      facV = buffer(gl.ARRAY_BUFFER, f.vertices);
      facI = buffer(gl.ELEMENT_ARRAY_BUFFER, f.indices);
      quadV = buffer(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 1, 0, 1, 1]));
      spriteV = buffer(gl.ARRAY_BUFFER, sprite, gl.DYNAMIC_DRAW);
      const order = new Uint16Array(SPRITES * 6);
      for (let i = 0; i < SPRITES; i++) order.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      spriteI = buffer(gl.ELEMENT_ARRAY_BUFFER, order);
      texture = gl.createTexture();
      gl.enable(gl.CULL_FACE);
      gl.depthFunc(gl.LEQUAL);
      // The joint chain is rebuilt here without allocation; fall back to kinematics.js if the two ever differ.
      const probe = arm.solve(.3, 3.1, 1.4, .4), want = arm.frames(M, probe), got = chain(new Float32Array(112), 0, 0, 0, probe);
      ARM_PARTS.forEach((key, k) => { for (let i = 0; i < 16; i++) if (Math.abs(want[key][i] - got[k * 16 + i]) > 1e-4) ownFrames = false; });
      if (gl.getError() !== gl.NO_ERROR) throw Error('Factory resources unavailable');
    } catch (error) {
      dispose();
      throw error;
    }

    /* The seven world matrices of one arm, in ARM_PARTS order, 16 floats each. */
    function chain(o, x, z, head, p) {
      const turn = o.subarray(16, 32), up = o.subarray(32, 48), boom = o.subarray(48, 64), hand = o.subarray(64, 80);
      place(o, x, 0, z, head);
      place(turn, x, 0, z, head + p.yaw);
      joint(up, turn, 0, arm.base, p.shoulder);
      joint(boom, up, arm.upper, 0, p.elbow);
      joint(hand, boom, arm.fore, 0, p.wrist);
      joint(o.subarray(80, 96), hand, -p.gap / 2, 0, 0);
      joint(o.subarray(96, 112), hand, p.gap / 2, 0, 0);
      return o;
    }
    // Four arms, seven matrices each, with fixed views so a frame allocates nothing.
    const armM = [], armViews = [];
    for (let i = 0; i < 4; i++) {
      const o = new Float32Array(112), views = [];
      for (let k = 0; k < 7; k++) views.push(o.subarray(k * 16, k * 16 + 16));
      armM.push(o); armViews.push(views);
    }
    function frames(i, a) {
      const o = armM[i], v = armViews[i], p = a.pose;
      if (!ownFrames) {
        const f = arm.frames(M, p), b = M.trs([a.x, 0, a.z], [0, a.head, 0], ONE);
        for (let k = 0; k < 7; k++) v[k].set(M.mul(b, f[ARM_PARTS[k]]));
        return;
      }
      place(v[0], a.x, 0, a.z, a.head);
      place(v[1], a.x, 0, a.z, a.head + p.yaw);
      joint(v[2], v[1], 0, arm.base, p.shoulder);
      joint(v[3], v[2], arm.upper, 0, p.elbow);
      joint(v[4], v[3], arm.fore, 0, p.wrist);
      joint(v[5], v[4], -p.gap / 2, 0, 0);
      joint(v[6], v[4], p.gap / 2, 0, 0);
    }

    /* ---------------------------------------------------------- floor texture */
    const plan = (window.CKFactory && window.CKFactory.plan) || null;
    let lane = null, route = null, ducts = null, nodes = null, north = 0, painted = null;
    const size = env.small ? 512 : 1024;
    // Lane and unit route: from the plan when the model publishes them, else sampled from state(t).
    function paths() {
      const F = window.CKFactory;
      if (plan && plan.lane && plan.lane.pts && plan.route) {
        lane = plan.lane.pts; route = plan.route;
        north = Math.round(plan.lane.north / plan.lane.total * (lane.length - 1));
      } else if (F && F.state) {
        lane = []; route = [];
        let s = F.state(48), was = false;
        for (let t = 48; t < 72.001; t += .05) {
          s = F.state(t, s);
          const v = s.amr[0], l = lane[lane.length - 1];
          if (!l || Math.hypot(v.x - l[0], v.z - l[1]) > .06) lane.push([v.x, v.z]);
          if (was && v.load == null && !north) north = lane.length - 1;
          was = v.load != null;
        }
        for (let t = 48; t < 89.4; t += .05) {
          s = F.state(t, s);
          for (let i = 0; i < s.units.length; i++) if (s.units[i].k === 8) {
            const u = s.units[i], l = route[route.length - 1];
            if (!l || Math.hypot(u.x - l[0], u.z - l[1]) > .04) route.push([u.x, u.z]);
          }
        }
      }
      // Ducts: from each anchor east to the trunk, along it, west to the controller.
      ducts = {}; nodes = [];
      const run = (key, x, z, r) => {
        const pts = [[x, z], [TRUNK, z], [TRUNK, LCZ], [LCX + .45, LCZ]];
        let len = 0;
        for (let i = 1; i < 4; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        ducts[key] = { pts, len };
        if (r) nodes.push([key, x, z, r]);
      };
      if (plan && plan.ducts && plan.machines) {
        for (const key of Object.keys(plan.ducts)) ducts[key] = plan.ducts[key];
        for (const m of plan.machines) if (m.kind !== 'arm' && m.kind !== 'amr') nodes.push([m.tag, m.duct[0], m.duct[1], m.ring || .42]);
      } else {
        ['M03', 'M05', 'M06', 'M08'].forEach((tag, i) => run(tag, BASES[i][0], BASES[i][1], 0));
        run('M01', 6.1, -3.2, .42); run('M02', -.04, -6.9, .42); run('M04', -5.29, -2, .42);
        run('M07', 5.29, 2, .42); run('M09', -1, 6.75, .42);
        run('M10S', DOCK_S[0], DOCK_S[1] + 1.05, 0); run('M10N', DOCK_N[0], DOCK_N[1] + 1.05, 0);
        ducts.M10 = ducts.M10S;
      }
      return !!lane;
    }
    function paint(dark) {
      if (!lane) paths();
      const W = FLOOR[1] - FLOOR[0], D = FLOOR[3] - FLOOR[2];
      const sheet = res => {
        const c = document.createElement('canvas');
        c.width = c.height = res;
        const g = c.getContext('2d');
        g.setTransform(res / W, 0, 0, res / D, -FLOOR[0] * res / W, -FLOOR[2] * res / D);
        return g;
      };
      const g = sheet(size), c = g.canvas;
      g.lineJoin = g.lineCap = 'round';
      const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
      const rect = (g, x, z, w, d, r) => {
        const x0 = x - w / 2, z0 = z - d / 2;
        r = Math.min(r, w / 2, d / 2);
        g.beginPath();
        g.moveTo(x0 + r, z0); g.arcTo(x0 + w, z0, x0 + w, z0 + d, r); g.arcTo(x0 + w, z0 + d, x0, z0 + d, r);
        g.arcTo(x0, z0 + d, x0, z0, r); g.arcTo(x0, z0, x0 + w, z0, r); g.closePath();
      };
      /* A soft shade is drawn small and doubled up to the texture: each doubling
         is a tent filter, so the edge comes out smooth on every browser. */
      const soft = (res, alpha, draw) => {
        let small = sheet(res);
        draw(small);
        while (small.canvas.width < size) {
          const next = document.createElement('canvas');
          next.width = next.height = small.canvas.width * 2;
          const n = next.getContext('2d');
          n.imageSmoothingEnabled = true;
          n.drawImage(small.canvas, 0, 0, next.width, next.height);
          small = n;
        }
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha;
        g.drawImage(small.canvas, 0, 0, size, size);
        g.restore();
      };
      const disc = (g, x, z, r) => { g.beginPath(); g.arc(x, z, r, 0, TAU); g.fill(); };
      const line = (pts, from, to, close) => {
        g.beginPath();
        for (let i = from; i <= to; i++) { const p = pts[i % pts.length]; if (i === from) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); }
        if (close) g.closePath();
      };
      const shade = dark ? [0, 0, 0] : [6, 15, 28];
      // Lights out: a near-black floor under the cell, fading into the page.
      if (dark) soft(32, .66, s => { s.fillStyle = rgba([3, 7, 14], 1); rect(s, -.3, -.5, 14.2, 17, 3); s.fill(); });
      // Broad shade under the cell, as under the hero arm.
      soft(32, dark ? .34 : .24, s => {
        s.fillStyle = rgba(shade, 1);
        for (const f of feet) { rect(s, f[0], f[1], f[2] + .9, f[3] + .9, .5); s.fill(); }
        for (const b of BASES) disc(s, b[0], b[1], 1.75);
      });
      if (lane) {
        // AMR lane: a faint fill, two edge lines, the loaded leg stronger.
        const tone = dark ? [70, 190, 255] : [28, 84, 200];
        line(lane, 0, lane.length - 1, true);
        g.lineWidth = 1.34; g.strokeStyle = rgba(tone, dark ? .075 : .06); g.stroke();
        const side = (k, from, to, alpha, width) => {
          g.beginPath();
          const n = lane.length;
          for (let i = from; i <= to; i++) {
            const p = lane[i % n], a = lane[(i + n - 1) % n], b = lane[(i + 1) % n];
            let tx = b[0] - a[0], tz = b[1] - a[1];
            const l = Math.hypot(tx, tz) || 1;
            tx /= l; tz /= l;
            const x = p[0] - tz * k, z = p[1] + tx * k;
            if (i === from) g.moveTo(x, z); else g.lineTo(x, z);
          }
          g.lineWidth = width; g.strokeStyle = rgba(tone, alpha); g.stroke();
        };
        for (const k of [-.67, .67]) {
          if (dark) side(k, 0, lane.length, .16, .2);
          side(k, 0, lane.length, dark ? .5 : .3, .045);
          side(k, 0, north, dark ? .95 : .62, .055);
        }
        g.setLineDash([.28, .34]);
        line(lane, north, lane.length, false);
        g.lineWidth = .05; g.strokeStyle = rgba(tone, dark ? .5 : .32); g.stroke();
        g.setLineDash([]);
      }
      // Ducts to the line controller, with a node at each anchor.
      const wire = dark ? [255, 196, 96] : [168, 124, 44];
      for (const key of Object.keys(ducts)) {
        const d = ducts[key];
        line(d.pts, 0, d.pts.length - 1, false);
        if (dark) { g.lineWidth = .16; g.strokeStyle = rgba(wire, .1); g.stroke(); }
        g.lineWidth = .05; g.strokeStyle = rgba(wire, dark ? .46 : .34); g.stroke();
        g.fillStyle = rgba(wire, dark ? .8 : .6);
        g.fillRect(d.pts[0][0] - .07, d.pts[0][1] - .07, .14, .14);
      }
      g.lineWidth = .1; g.strokeStyle = rgba(wire, dark ? .5 : .38);
      g.beginPath(); g.moveTo(TRUNK, -6.9); g.lineTo(TRUNK, LCZ); g.stroke();
      if (route) {
        // The route of one unit through all ten machines.
        const tone = dark ? [56, 150, 255] : [22, 92, 232];
        line(route, 0, route.length - 1, false);
        if (dark) { g.lineWidth = .36; g.strokeStyle = rgba(tone, .16); g.stroke(); }
        g.lineWidth = .12; g.strokeStyle = rgba(tone, dark ? .9 : .7); g.stroke();
      }
      // Dock boxes.
      const mark = dark ? [120, 210, 255] : [30, 70, 150];
      g.lineWidth = .05; g.strokeStyle = rgba(mark, dark ? .7 : .5);
      for (const d of [DOCK_S, DOCK_N]) {
        rect(g, d[0], d[1], 1.44, 2.3, .2); g.stroke();
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(d[0] - .5, d[1] + s * 1.0); g.lineTo(d[0] + .5, d[1] + s * 1.0); g.stroke(); }
      }
      // Contact shade under every static footprint.
      soft(128, dark ? .7 : .62, s => {
        for (const f of feet) { s.fillStyle = rgba(shade, f[4]); rect(s, f[0], f[1], f[2] + .16, f[3] + .16, .12); s.fill(); }
        s.fillStyle = rgba(shade, 1);
        for (const b of BASES) disc(s, b[0], b[1], 1.2);
      });

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      c.width = c.height = 1;                                // release the 2D backing store
      painted = !!dark;
      complete = !!lane;
    }
    let complete = false;
    try { paint(!!env.dark); } catch (error) { dispose(); throw error; }

    /* ---------------------------------------------------------- sprites */
    let count = 0, cam = null;
    function quad(x, y, z, ax, ay, az, bx, by, bz, c, alpha, kind) {
      if (count >= SPRITES) return;
      let o = count++ * 40;
      for (let i = 0; i < 4; i++) {
        const u = i === 0 || i === 3 ? -1 : 1, v = i < 2 ? -1 : 1;
        sprite[o] = x + ax * u + bx * v; sprite[o + 1] = y + ay * u + by * v; sprite[o + 2] = z + az * u + bz * v;
        sprite[o + 3] = u; sprite[o + 4] = v;
        sprite[o + 5] = c[0]; sprite[o + 6] = c[1]; sprite[o + 7] = c[2]; sprite[o + 8] = alpha;
        sprite[o + 9] = kind;
        o += 10;
      }
    }
    // Flat on the floor: hx along the heading, hz across it.
    function flat(x, y, z, hx, hz, yaw, c, alpha, kind) {
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      quad(x, y, z, cs * hx, 0, -sn * hx, -sn * hz, 0, -cs * hz, c, alpha, kind);
    }
    /* Facing the camera. lift moves it towards the eye, which leaves it where it
       is on the screen and brings it in front of the parts that stand round it. */
    let ex = 0, ey = 0, ez = 1;
    function facing(x, y, z, hw, hh, c, alpha, kind, lift) {
      const r = cam.right, u = cam.up;
      if (lift) { x += ex * lift; y += ey * lift; z += ez * lift; }
      quad(x, y, z, r[0] * hw, r[1] * hw, r[2] * hw, u[0] * hh, u[1] * hh, u[2] * hh, c, alpha, kind);
    }
    // A spark: a comet in the picture plane, flying along `angle` (0 = screen right, HALF = up).
    function streak(x, y, z, angle, far, len, wide, c, alpha, lift) {
      const r = cam.right, u = cam.up, cs = Math.cos(angle), sn = Math.sin(angle), drop = .3 * far * far;
      const ax = r[0] * cs + u[0] * sn, ay = r[1] * cs + u[1] * sn, az = r[2] * cs + u[2] * sn;
      const bx = u[0] * cs - r[0] * sn, by = u[1] * cs - r[1] * sn, bz = u[2] * cs - r[2] * sn;
      x += ex * lift + ax * far - u[0] * drop; y += ey * lift + ay * far - u[1] * drop; z += ez * lift + az * far - u[2] * drop;
      quad(x, y, z, ax * len, ay * len, az * len, bx * wide, by * wide, bz * wide, c, alpha, 2);
    }
    // Upright, turned to the camera about y, from y0 to y1.
    function upright(x, y0, y1, z, hw, c, alpha, kind) {
      const r = cam.right;
      quad(x, (y0 + y1) / 2, z, r[0] * hw, 0, r[2] * hw, 0, (y1 - y0) / 2, 0, c, alpha, kind);
    }
    const spot = [0, 0, 0];
    function along(d, s) {
      const pts = d.pts;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s <= l || i === pts.length - 1) {
          const u = l ? Math.min(1, s / l) : 0;
          spot[0] = a[0] + (b[0] - a[0]) * u; spot[1] = a[1] + (b[1] - a[1]) * u;
          spot[2] = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
          return spot;
        }
        s -= l;
      }
      return spot;
    }

    /* ---------------------------------------------------------- one frame */
    const mm = new Float32Array(16), IDENT = place(new Float32Array(16), 0, 0, 0, 0), lampNow = [0, 0, 0, 0];
    let draws = 0, triangles = 0, lastDim = -1, lastGlow = -1, fireP = 0, arcP = 0;
    const stats = { draws: 0, triangles: 0, vertices };
    function put(r, n) {
      if (n == null) n = r.count;
      if (!n) return;
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, r.offset);
      draws++; triangles += n / 3;
    }
    function setLamp(c, gain) {
      if (lampNow[0] === c[0] && lampNow[1] === c[1] && lampNow[2] === c[2] && lampNow[3] === gain) return;
      lampNow[0] = c[0]; lampNow[1] = c[1]; lampNow[2] = c[2]; lampNow[3] = gain;
      gl.uniform4f(solid.lamp, c[0], c[1], c[2], gain);
    }
    function setDim(v) { if (v !== lastDim) gl.uniform1f(solid.dim, lastDim = v); }
    // The focus, the lamps and the theme of the frame being drawn.
    let focusNow = null, lampsNow = NONE, kit = LIGHT;
    function dimOf(tag) { return focusNow && focusNow !== tag ? DIM : 0; }
    function lampOf(tag, name) { const l = kit.lamp[lampIndex(name || lampsNow[tag])]; setLamp(l, l[3]); }
    function setGlow(v) { if (v !== lastGlow) gl.uniform1f(solid.glow, lastGlow = v); }
    function at(x, y, z, yaw) { gl.uniformMatrix4fv(solid.model, false, place(mm, x, y, z, yaw || 0)); }
    function pointers(stride2) {
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
      if (stride2) {
        gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 40, 12);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 20);
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 40, 36);
      } else {
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
      }
    }

    function draw(state, camera, opts) {
      if (!alive || !state || !camera) return;
      opts = opts || NONE;
      const dark = !!opts.dark, K = dark ? DARK : LIGHT, focus = opts.focus || null, follow = opts.follow, quality = opts.quality | 0;
      if (painted !== dark || (!complete && window.CKFactory && window.CKFactory.state)) paint(dark);
      cam = camera;
      { const e = camera.eye, l = Math.hypot(e[0], e[1], e[2]) || 1; ex = e[0] / l; ey = e[1] / l; ez = e[2] / l; }
      draws = triangles = 0; lastDim = lastGlow = -1; lampNow[3] = -1;
      const lamps = state.lamps || NONE, arms = state.arms, amr = state.amr, units = state.units, t = state.t;
      focusNow = focus; lampsNow = lamps; kit = K;

      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(K.haze[0], K.haze[1], K.haze[2], 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1 · floor: straight alpha, no depth
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      gl.useProgram(ground.program);
      gl.uniformMatrix4fv(ground.vp, false, camera.vp);
      gl.uniform4f(ground.extent, FLOOR[0], FLOOR[1], FLOOR[2], FLOOR[3]);
      gl.uniform3f(ground.haze, K.haze[0], K.haze[1], K.haze[2]);
      gl.uniform2f(ground.margin, .8 / (FLOOR[1] - FLOOR[0]), .8 / (FLOOR[3] - FLOOR[2]));
      gl.uniform1i(ground.paint, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadV);
      gl.enableVertexAttribArray(0);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      draws++; triangles += 2;

      // Arm matrices first: the shade under each hand needs them.
      for (let i = 0; i < 4; i++) frames(i, arms[i]);

      // 2 · sprites: moving shade first, then every light, in one upload
      count = 0;
      for (let i = 0; i < 4; i++) {
        const h = armViews[i][4], y = h[13];
        flat(h[12], .004, h[14], .85 + .1 * y, .85 + .1 * y, 0, K.shade, .34 / (1 + .35 * y), 6);
      }
      for (let j = 0; j < amr.length && j < 4; j++) flat(amr[j].x, .004, amr[j].z, 1.3, .9, amr[j].yaw, K.shade, .62, 5);
      flat(state.m02.x, .004, N, .7, 1.25, 0, K.shade, .3 / (1 + .3 * state.m02.y), 5);
      flat(TRAY_X, .004, N, .85, 1.25, 0, K.shade, .42 / (1 + .5 * state.m01.trayY), 5);
      const shades = count;
      const cut = state.m04.cut, weld = state.m07.weld, frame = Math.floor(30 * t);
      if (quality < 2) {
        const turn = mod(state.phase / 6, 1) * .98;
        // state rings: arms, fixed machines, vehicles
        for (let i = 0; i < 4; i++) { const k = K.ink[lampIndex(lamps[arms[i].tag])]; flat(arms[i].x, .012, arms[i].z, 1.47, 1.47, 0, k, k[3], 1 + turn); }
        for (let i = 0; i < nodes.length; i++) { const q = nodes[i], k = K.ink[lampIndex(lamps[q[0]])]; flat(q[1], .012, q[2], q[3] * 1.09, q[3] * 1.09, 0, k, k[3], 1 + turn); }
        for (let j = 0; j < amr.length && j < 4; j++) {
          const v = amr[j], k = K.ink[lampIndex(v.lamp || lamps.M10)];
          flat(v.x, .012, v.z, 1.42, 1.02, v.yaw, k, k[3] * (dark ? .9 : .7), 7);
        }
        // unit comets on the floor, and the marker of the unit that is followed
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (u.y > DECK + .02) flat(u.x, .014, u.z, .62, .62, 0, u.gold ? K.pulse : K.ink[0], dark ? .5 : .34, 0);
          if (follow != null && u.k === follow) {
            // the unit that is followed: a reticle round it, and its mark on the floor while it is in the air
            const spin = mod(t * .08, 1) * .98;
            if (u.y > DECK + .02) {
              flat(u.x, .016, u.z, .8, .8, 0, K.ink[2], .8, 8 + spin);
              upright(u.x, .02, u.y, u.z, .03, K.ink[2], .45, 5);
            }
            facing(u.x, u.y + .42, u.z, 1.5, 1.5, K.ink[2], dark ? .3 : .22, 0, 1.5);
            facing(u.x, u.y + .42, u.z, 1.22, 1.22, K.ink[2], 1, 8 + spin, 1.6);
          }
        }
        // duct pulses, then the beacon of the line controller
        const events = state.events || EMPTY;
        for (let i = 0; i < events.length; i++) {
          const e = events[i], d = ducts[e.duct] || ducts[e.tag];
          if (!d || e.since >= .6) continue;
          const p = along(d, d.len * e.since / .6);
          flat(p[0] - Math.cos(p[2]) * .8, .018, p[1] + Math.sin(p[2]) * .8, 1.15, .24, p[2], K.pulse, 1, 2);
        }
        // handover: a ring opens round the unit that changed hands
        for (let i = 0; i < events.length; i++) {
          const e = events[i];
          if (e.level !== 1 || e.since >= .5) continue;
          for (let j = 0; j < units.length; j++) if (units[j].k === e.k) {
            const u = units[j], w = e.since / .5, r = .55 + .95 * Math.sqrt(w);
            facing(u.x, u.y + .4, u.z, r, r, K.pulse, (1 - w) * (1 - w), 9, 1.6);
          }
        }
        // beacon halos
        for (let i = 0; i < beaconTags.length; i++) {
          const tag = beaconTags[i], b = beacons[tag], k = K.lamp[tag === 'LC' ? (landed(state) ? 2 : 0) : lampIndex(lamps[tag])];
          facing(b[0], b[1], b[2], dark ? .42 : .3, dark ? .42 : .3, k, (dark ? .5 : .28) * (focus && focus !== tag ? .4 : 1), 0);
        }
        // vision tunnel: a cone of light while a unit is under the camera
        const scan = +state.m09.scan || 0;
        if (scan > 0) upright(-1.75, DECK + .06, 1.72, S, .62, K.scan, scan * (dark ? .55 : .4), 4 + mod(t * .9, 1) * .98);
      }
      /* M04 and M07. From the south the arm that tends each cell stands before its
         tool, so the process shows as light: a halo behind the arm, sparks that fly
         out past it, a wash on the floor and (in the solid pass) on the parts round it. */
      fireP = arcP = 0;
      if (cut) {
        const x = CNC[0] - HEAD_X, z = CNC[1], f = rand(frame * 1.3), g = .75 + .25 * f;
        fireP = (dark ? 2.8 : 1.9) * g;
        if (quality < 2) flat(x, .02, z + .6, 3.8, 2.8, 0, K.spark, (dark ? .7 : .42) * g, 0);
        facing(x, 1.07, z, 2.4 + .3 * f, 2.4 + .3 * f, K.spark, (dark ? .7 : .6) * g, 6, .9);
        facing(x, 1.07, z, 1 + .2 * f, 1 + .2 * f, K.core, (dark ? .7 : .6) * g, 6, .92);
        facing(x, 1.07, z, 1.7, 1.7, K.spark, (dark ? .4 : .32) * g, 6, 12);                      // glare
        for (let i = 0; i < 12; i++) {
          const n = frame * 12 + i, a = (i & 1 ? .03 + .3 * rand(n) : .67 + .3 * rand(n)) * PI, l = rand(n + .37);
          streak(x, 1.07, z, a, .3 + 2.2 * l, .25 + .25 * l, .08, K.spark, 1 - .4 * l, 1);
        }
        facing(x, 1.07, z, .22, .22, K.core, 1, 3, 1.05);
      }
      if (weld) {
        const x = -CNC[0] + HEAD_X, z = -CNC[1], f = rand(frame * 3.7), g = .7 + .3 * f;
        arcP = (dark ? 3.6 : 2.4) * g;
        if (quality < 2) flat(x, .02, z + .6, 5, 3.6, 0, K.flash, (dark ? .9 : .5) * g, 0);
        facing(x, 1.08, z, 4.2 + .6 * f, 4.2 + .6 * f, K.flash, (dark ? .95 : .62) * g, 6, .9);
        facing(x, 1.08, z, 1.8 + .4 * f, 1.8 + .4 * f, K.core, (dark ? .95 : .85) * g, 6, .92);
        facing(x, 1.08, z, 2.2, 2.2, K.flash, (dark ? .5 : .3) * g, 6, 12);                      // glare
        facing(x, 1.26, z, .035, .19, K.core, .95, 5, .95);
        for (let i = 0; i < 10; i++) {
          const n = frame * 10 + i + 71, a = (i & 1 ? .03 + .32 * rand(n) : .65 + .32 * rand(n)) * PI, l = rand(n + .37);
          streak(x, 1.08, z, a, .3 + 2.4 * l, .25 + .25 * l, .075, i % 3 ? K.spark : K.core, 1 - .4 * l, 1);
        }
        facing(x, 1.08, z, .3 + .08 * f, .3 + .08 * f, K.core, 1, 3, 1.05);
      }
      const lights = Math.min(count - shades, LIGHTS);
      for (let i = count * 40; i < SPRITES * 40; i++) sprite[i] = 0;
      gl.useProgram(glowing.program);
      gl.uniformMatrix4fv(glowing.vp, false, camera.vp);
      gl.bindBuffer(gl.ARRAY_BUFFER, spriteV);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, sprite);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spriteI);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3);
      pointers(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawElements(gl.TRIANGLES, shades * 6, gl.UNSIGNED_SHORT, 0);
      draws++; triangles += shades * 2;

      // 3 · solids
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      gl.disableVertexAttribArray(3);
      gl.useProgram(solid.program);
      gl.uniformMatrix4fv(solid.vp, false, camera.vp);
      gl.uniform3f(solid.eye, camera.eye[0], camera.eye[1], camera.eye[2]);
      gl.uniform1f(solid.dark, dark ? 1 : 0);
      gl.uniform3f(solid.haze, K.haze[0], K.haze[1], K.haze[2]);
      gl.uniform1f(solid.foot, 1);
      gl.uniform4f(solid.fire, CNC[0] - HEAD_X, 1.12, CNC[1], fireP);
      gl.uniform4f(solid.arc, -CNC[0] + HEAD_X, 1.14, -CNC[1], arcP);
      setGlow(1);
      gl.bindBuffer(gl.ARRAY_BUFFER, armV);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, armI);
      pointers(false);
      for (let i = 0; i < 4; i++) {
        const a = arms[i], v = armViews[i];
        gl.uniform3f(solid.origin, a.x, 0, a.z);
        gl.uniform3f(solid.joint, v[3][12], v[3][13], v[3][14]);
        gl.uniform3f(solid.tool, v[4][12], v[4][13], v[4][14]);
        lampOf(a.tag); setDim(dimOf(a.tag));
        for (let k = 0; k < 7; k++) {
          gl.uniformMatrix4fv(solid.model, false, v[k]);
          put(armR[ARM_PARTS[k]]);
        }
      }
      gl.uniform1f(solid.foot, 0);
      gl.uniform3f(solid.joint, 1e3, 1e3, 1e3);
      gl.uniform3f(solid.tool, 1e3, 1e3, 1e3);
      gl.bindBuffer(gl.ARRAY_BUFFER, facV);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, facI);
      pointers(false);
      // static machines
      gl.uniformMatrix4fv(solid.model, false, IDENT);
      lampOf('M01'); setDim(dimOf('M01')); put(R.M01);
      lampOf('M02'); setDim(dimOf('M02')); put(R.M02);
      lampOf('M04'); setDim(dimOf('M04')); put(R.M04);
      lampOf('M07'); setDim(dimOf('M07')); put(R.M07);
      lampOf('M09'); setDim(dimOf('M09')); put(R.M09);
      const hit = landed(state);
      lampOf('LC', hit ? 'handoff' : 'run'); setDim(focus ? DIM : 0); put(R.LC);
      // M09 belt
      lampOf('M09'); setDim(dimOf('M09'));
      at(-mod(state.m09.belt, SLAT_PITCH), 0, 0); put(R.slats);
      // M01 tray
      setDim(dimOf('M01'));
      at(TRAY_X, state.m01.trayY, N); put(R.tray);
      // M02 carriage, hoist, gripper bar, fingers
      const gx = state.m02.x, gy = state.m02.y, open = state.m02.open;
      lampOf('M02'); setDim(dimOf('M02'));
      at(gx, 5.1, N); put(R.carriage);
      place(mm, gx, gy + 1.1, N, 0); mm[5] = Math.max(.001, 4.9 - gy - 1.1);
      gl.uniformMatrix4fv(solid.model, false, mm); put(R.hoist);
      at(gx, gy, N); put(R.gbar);
      at(gx - .1 * open, gy, N); put(R.fingerA);
      at(gx + .1 * open, gy, N); put(R.fingerB);
      // M04: shuttle, chuck, quill
      lampOf('M04'); setDim(dimOf('M04'));
      at(state.m04.x, 0, CNC[1]); put(R.shuttle);
      at(state.m04.x, 0, CNC[1], state.m04.angle); put(R.chuck);
      const reach = .58 * state.m04.quill;
      if (reach > .002) {
        place(mm, CNC[0] - HEAD_X, 1.62 - reach, CNC[1], 0); mm[5] = reach;
        gl.uniformMatrix4fv(solid.model, false, mm); put(R.quill);
      }
      // M07: shuttle, chuck (the unit sits 22 degrees further round than on M04), optic
      lampOf('M07'); setDim(dimOf('M07'));
      at(state.m07.x, 0, -CNC[1]); put(R.shuttle);
      at(state.m07.x, 0, -CNC[1], state.m07.angle + 22 * RAD); put(R.chuck);
      at(-CNC[0] + HEAD_X, 1.62 - .2 * state.m07.optic, -CNC[1]); put(R.optic);
      // M10 vehicles
      for (let j = 0; j < amr.length && j < 4; j++) {
        const v = amr[j];
        lampOf('M10', v.lamp || (v.load != null ? 'run' : lamps.M10)); setDim(dimOf('M10'));
        at(v.x, 0, v.z, v.yaw); put(R.amr);
      }
      // units: body, then the groove and the seam as far as they have grown
      setDim(0);
      for (let i = 0; i < units.length; i++) {
        const u = units[i], strip = K.strip[u.stage | 0] || K.strip[0], mine = follow != null && u.k === follow;
        setLamp(strip, strip[3] * (mine ? 1.25 : 1));
        at(u.x, u.y, u.z, u.yaw);
        put(u.gold ? R.unitB : R.unitA);
        const grooves = Math.floor(24 * u.cutP + 1e-6), seams = Math.floor(24 * u.weldP + 1e-6);
        if (grooves > 0) put(R.groove, Math.min(24, grooves) * 6);
        if (seams > 0) {
          setGlow(K.seam * (u.weldP < 1 ? 1.35 : 1));
          put(R.seam, Math.min(24, seams) * 6);
        }
      }

      // 4 · lights: read the depth, write none
      if (lights > 0) {
        gl.enable(gl.BLEND); gl.depthMask(false);
        // Laid over, not added: a glow then tints the white enamel it crosses instead of vanishing on it.
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(glowing.program);
        gl.bindBuffer(gl.ARRAY_BUFFER, spriteV);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, spriteI);
        gl.enableVertexAttribArray(3);
        pointers(true);
        gl.drawElements(gl.TRIANGLES, lights * 6, gl.UNSIGNED_SHORT, shades * 12);
        draws++; triangles += lights * 2;
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      stats.draws = draws; stats.triangles = triangles;
    }
    // A pulse takes 0.6 s to reach the line controller; its beacon answers for the rest of the event.
    function landed(state) {
      const events = state.events;
      if (!events) return false;
      for (let i = 0; i < events.length; i++) if (events[i].since >= .6 && events[i].since < 1.0) return true;
      return false;
    }

    return {
      resize(cssW, cssH, dpr) {
        const w = Math.max(1, Math.round(cssW * (dpr || 1))), h = Math.max(1, Math.round(cssH * (dpr || 1)));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        if (alive) gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      },
      draw,
      theme(dark) { if (alive) paint(!!dark); },
      stats() { return { draws: stats.draws, triangles: stats.triangles, vertices: stats.vertices }; },
      dispose
    };
  }

  if (window.CKFactory) window.CKFactory.scene = { create };
})();
