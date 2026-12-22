/* Autonomous racer study.
   A procedural open-wheel race car drawn with WebGL 2: lofted bodywork, PBR
   materials, a procedural studio and height-field contact shadows. Opening it
   separates the car into eight part groups that map to the code of the senior
   project. No dependencies. Assets resolve from this script's own URL.
   window.CKCarStudy = { mount(rootEl) } and auto-mount on #car-study. */
(function () {
  'use strict';
  if (window.CKCarStudy) return;
  var SCRIPT = document.currentScript;
  var BASE = new URL('.', SCRIPT && SCRIPT.src ? SCRIPT.src : location.href);
  var SITE = new URL('../../', BASE);

  /* ------------------------------------------------------------------ content
     Facts come from the senior project. The LLM lens is an analogy. */
  var LOOP = [
    { id: 'observe', label: 'Observe' },
    { id: 'decide', label: 'Decide' },
    { id: 'act', label: 'Act' },
    { id: 'score', label: 'Score' },
    { id: 'remember', label: 'Remember' },
    { id: 'train', label: 'train' }
  ];
  var HEADLINE = [
    { value: '0.613', unit: 'm', label: 'path error' },
    { value: '1.914', unit: 's', label: 'time gap (target 2.0 s)' },
    { value: '5,000', unit: '', label: 'episodes per task' }
  ];
  var PARTS = [
    {
      id: 'lidar', part: 'LiDAR unit', stage: 'Observe', loop: 'observe',
      rl: {
        file: 'carla_steer_env.py', what: '',
        facts: ['Ray-cast LiDAR, 20 m range',
          'Split into 3 zones: front, front-left −15° to −60°, front-right +15° to +60°',
          'Feeds a 7-value state'],
        lang: 'python',
        code: 'state = [lidar_front, lidar_front_left, lidar_front_right,\n' +
              '         angle_diff, dist_from_track, position_factor,\n' +
              '         last_action]            # 7-dim, all normalised'
      },
      llm: { title: 'Context in', text: 'The test script, the expected posting and the table extracts the agent reads before it acts.' }
    },
    {
      id: 'actor', part: 'Compute unit A', stage: 'Decide', loop: 'decide',
      rl: {
        file: 'ddpg_agent.py', what: 'Actor π(s) → a',
        facts: ['Dense 256 → 256 → 128, ReLU + BatchNorm',
          'tanh output scaled to the action bound',
          'Learning rate 1e-4'],
        lang: 'python',
        code: 'x = Dense(256, activation="relu")(state); x = BatchNormalization()(x)\n' +
              'x = Dense(256, activation="relu")(x);     x = BatchNormalization()(x)\n' +
              'x = Dense(128, activation="relu")(x)\n' +
              'action = Dense(action_dim, activation="tanh")(x) * action_bound'
      },
      llm: { title: 'The model plans', text: 'An LLM agent reads the context, plans the next step and calls a tool.' }
    },
    {
      id: 'critic', part: 'Compute unit B', stage: 'Judge', loop: 'score',
      rl: {
        file: 'ddpg_agent.py', what: 'Critic Q(s, a)',
        facts: ['State branch 256 → 128, action branch 128, concatenated',
          'Then 256 → 128 → 1',
          'Learning rate 1e-3, γ 0.99'],
        lang: 'python',
        code: 'y = r + gamma * target_critic([s2, target_actor(s2)])\n' +
              'critic_loss = mse(y, critic([s, a]))\n' +
              'actor_loss  = -mean(critic([s, actor(s)]))'
      },
      llm: { title: 'A second agent checks', text: 'A reviewer agent compares the result with the expected posting before anything is reported.' }
    },
    {
      id: 'buffer', part: 'Data logger', stage: 'Remember', loop: 'remember',
      rl: {
        file: 'ddpg_agent.py', what: 'ReplayBuffer and OU noise',
        facts: ['100,000 transitions, batches of 64',
          'Soft target update τ 0.005',
          'Exploration noise μ 0, θ 0.15, σ 0.2'],
        lang: 'python',
        code: 'class ReplayBuffer:\n' +
              '    def __init__(self, max_size=100000):\n' +
              '        self.buffer = deque(maxlen=max_size)\n' +
              '    def sample(self, batch_size):\n' +
              '        batch = random.sample(self.buffer, batch_size)\n' +
              '        return map(np.array, zip(*batch))'
      },
      llm: { title: 'Evidence log', text: 'Every step leaves a screenshot and a line in the run log, so a finding can be reproduced.' }
    },
    {
      id: 'steer', part: 'Front axle and steering', stage: 'Act · Task 1', loop: 'act',
      rl: {
        file: '', what: 'Smooth steering',
        facts: ['One continuous action in [−1, +1], throttle fixed',
          'Average path error 0.613 m on the training path',
          '0.693 m on an unseen path'],
        lang: 'python',
        code: 'action = actor(state) + ou_noise()      # steering in [-1, 1]\n' +
              'vehicle.apply_control(steer=float(action), throttle=FIXED)'
      },
      llm: { title: 'Act through tools', text: 'The agent runs the step in the test system with display and test access only.' }
    },
    {
      id: 'drive', part: 'Rear power unit', stage: 'Act · Task 2', loop: 'act',
      rl: {
        file: 'carla_acc_env.py', what: 'Adaptive cruise control',
        facts: ['4-value state: distance, distance change, time gap, speed',
          'Average time gap 1.914 s against a 2.0 s target (4.3% error)'],
        lang: 'python',
        code: 'state = [dist_obstacle, dist_change, dist_in_seconds, car_velocity]   # 4-dim\n' +
              '# one continuous action: throttle (+) or brake (−)'
      },
      llm: { title: 'Several agents in parallel', text: 'One writes the script, one executes, one captures evidence, one analyses. I assign the work and approve the result.' }
    },
    {
      id: 'reward', part: 'IMU and collision sensor', stage: 'Score', loop: 'score',
      rl: {
        file: '', what: 'Reward design',
        facts: ['Alignment minus drift',
          'A jerk penalty for sudden steering',
          'Hard penalties for a crash or leaving the track'],
        lang: 'python',
        code: 'if abs(action - last_action) >= 0.4:\n' +
              '    reward = -1.0                         # jerk penalty\n' +
              'else:\n' +
              '    reward = cos(phi) - 0.1 * dist_from_track\n' +
              '# collision: -10.0   off track (> 3 m): -5.0'
      },
      llm: { title: 'Acceptance criteria', text: 'The expected result is written first. It plays the part the reward function played.' }
    },
    {
      id: 'train', part: 'Telemetry mast', stage: 'Train and test', loop: 'train',
      rl: {
        file: 'train.py and test.py', what: '',
        facts: ['5,000 episodes per task',
          '1,000 warm-up steps of random actions',
          'Checkpoint every 500 episodes',
          '10 evaluation runs per model on a normal and a challenge case'],
        lang: 'shell',
        code: 'python train.py --task steer --episodes 5000\n' +
              'python train.py --task steer --resume models/steer_xxx/best_model\n' +
              'python test.py  --task steer        # 10 runs, path error in metres'
      },
      llm: { title: 'Rerun until it holds', text: 'A fix is retested until the finding passes, then it goes into the report.' }
    }
  ];
  var LENSES = {
    rl: {
      tab: '2022 · Deep RL',
      title: 'LiDAR-based autonomous driving with DDPG',
      stack: ['Python 3', 'TensorFlow 2.x', 'CARLA 0.9.9', '5 Python files', '5,000 episodes per task']
    },
    llm: {
      tab: '2026 · LLM agents',
      title: 'Same loop, new policy',
      text: 'An analogy, not part of the senior project. Today I direct several AI agents that test and verify SAP finance postings, and I review the results.'
    }
  };

  /* --------------------------------------------------------------------- maths */
  var PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function spow(v, e) { return v < 0 ? -Math.pow(-v, e) : Math.pow(v, e); }
  function vsub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vadd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vmul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function vdot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vcross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vnorm(a) { var l = Math.sqrt(vdot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function vlerp(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }

  /* Column-major 4x4. */
  function mIdent() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mMul(a, b) {
    var o = new Array(16), i, j;
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
      o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
    }
    return o;
  }
  function mTrans(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function mScale(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; }
  function mRotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function mRotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function mRotZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  /* Basis from three column vectors and an origin. */
  function mBasis(x, y, z, o) { return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, o[0], o[1], o[2], 1]; }
  function mPt(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  }
  function mDir(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
  }
  function mPersp(fovy, aspect, n, f) {
    var t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  }
  function mOrtho(l, r, b, t, n, f) {
    return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1];
  }
  function mLook(e, c, u) {
    var z = vnorm(vsub(e, c)), x = vnorm(vcross(u, z)), y = vcross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -vdot(x, e), -vdot(y, e), -vdot(z, e), 1];
  }

  /* Shape-preserving cubic through [x, y] stations (x ascending). */
  function curve(pts) {
    var n = pts.length, xs = [], ys = [], ms = [], d = [], i;
    for (i = 0; i < n; i++) { xs.push(pts[i][0]); ys.push(pts[i][1]); }
    for (i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    ms[0] = d[0]; ms[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) ms[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0;
      while (x > xs[k + 1]) k++;
      var h = xs[k + 1] - xs[k], t = (x - xs[k]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[k] + (t3 - 2 * t2 + t) * h * ms[k] + (-2 * t3 + 3 * t2) * ys[k + 1] + (t3 - t2) * h * ms[k + 1];
    };
  }
  /* Catmull-Rom resampling of a 3D polyline. */
  function spline(pts, samples) {
    var out = [], n = pts.length, i, k;
    for (i = 0; i < samples; i++) {
      var f = i / (samples - 1) * (n - 1), s = Math.min(n - 2, Math.floor(f)), t = f - s;
      var p0 = pts[Math.max(0, s - 1)], p1 = pts[s], p2 = pts[s + 1], p3 = pts[Math.min(n - 1, s + 2)], q = [];
      for (k = 0; k < 3; k++) {
        q.push(.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
      }
      out.push(q);
    }
    return out;
  }

  /* ---------------------------------------------------------------------- mesh
     Every primitive shares vertices inside itself, so area-weighted normals give
     smooth surfaces with crisp chamfers. Separate primitives keep hard edges. */
  function Mesh() {
    this.P = []; this.N = []; this.T = []; this.C = []; this.M = []; this.I = [];
    this.fixed = []; this.orient = []; this.ranges = {}; this.order = [];
    this.xf = mIdent(); this.stack = [];
    this.mat = null; this.zone = 0; this.ao = 1; this.open = null;
  }
  Mesh.prototype.count = function () { return this.P.length / 3; };
  Mesh.prototype.push = function (m) { this.stack.push(this.xf); this.xf = mMul(this.xf, m); };
  Mesh.prototype.pop = function () { this.xf = this.stack.pop(); };
  Mesh.prototype.use = function (mat, zone, ao) { this.mat = mat; this.zone = zone || 0; this.ao = ao == null ? 1 : ao; return this; };
  Mesh.prototype.begin = function (name) { this.open = { name: name, start: this.I.length, v0: this.count() }; };
  Mesh.prototype.end = function () {
    var o = this.open;
    this.ranges[o.name] = { start: o.start, count: this.I.length - o.start, v0: o.v0, v1: this.count() };
    this.order.push(o.name);
    this.open = null;
  };
  Mesh.prototype.vert = function (x, y, z, u, v, ao) {
    var p = mPt(this.xf, [x, y, z]), m = this.mat, i = this.count();
    this.P.push(p[0], p[1], p[2]);
    this.N.push(0, 0, 0);
    this.T.push(u == null ? 0 : u, v == null ? this.zone : v);
    this.C.push(m.c[0], m.c[1], m.c[2], Math.round(255 * (ao == null ? this.ao : ao)));
    this.M.push(Math.round(m.r * 255), Math.round((m.m || 0) * 255), Math.round((m.k || 0) * 255), m.t || 0);
    this.fixed.push(0);
    return i;
  };
  Mesh.prototype.vertN = function (x, y, z, nx, ny, nz, u, v, ao) {
    var i = this.vert(x, y, z, u, v, ao), n = vnorm(mDir(this.xf, [nx, ny, nz]));
    this.N[i * 3] = n[0]; this.N[i * 3 + 1] = n[1]; this.N[i * 3 + 2] = n[2];
    this.fixed[i] = 1;
    return i;
  };
  /* fn(i, j) returns [x, y, z, u, v, ao]. */
  Mesh.prototype.grid = function (nu, nv, fn, closeU, closeV) {
    var v0 = this.count(), i0 = this.I.length, i, j;
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var p = fn(i, j);
      this.vert(p[0], p[1], p[2], p[3], p[4], p[5]);
    }
    var mu = closeU ? nu : nu - 1, mv = closeV ? nv : nv - 1;
    for (j = 0; j < mv; j++) for (i = 0; i < mu; i++) {
      var a = v0 + j * nu + i, b = v0 + j * nu + (i + 1) % nu;
      var c = v0 + ((j + 1) % nv) * nu + (i + 1) % nu, d = v0 + ((j + 1) % nv) * nu + i;
      this.I.push(a, b, c, a, c, d);
    }
    this.orient.push([v0, this.count(), i0, this.I.length]);
  };
  /* Flat fan over a ring, normal given in local space. */
  Mesh.prototype.cap = function (ring, normal) {
    var c = [0, 0, 0], n = ring.length, i, first = this.count();
    for (i = 0; i < n; i++) c = vadd(c, ring[i]);
    c = vmul(c, 1 / n);
    for (i = 0; i < n; i++) this.vertN(ring[i][0], ring[i][1], ring[i][2], normal[0], normal[1], normal[2], ring[i][3], ring[i][4], ring[i][5]);
    var mid = this.vertN(c[0], c[1], c[2], normal[0], normal[1], normal[2], ring[0][3], ring[0][4], ring[0][5]);
    for (i = 0; i < n; i++) this.I.push(mid, first + i, first + (i + 1) % n);
  };
  function ringCentre(ring) {
    var c = [0, 0, 0], i;
    for (i = 0; i < ring.length; i++) c = vadd(c, ring[i]);
    return vmul(c, 1 / ring.length);
  }
  /* Closed rings swept into a skin. cap0 / cap1 close the ends flat. */
  Mesh.prototype.loft = function (rings, cap0, cap1) {
    var n = rings[0].length, last = rings.length - 1;
    this.grid(n, rings.length, function (i, j) { return rings[j][i]; }, true, false);
    if (cap0) this.cap(rings[0], vnorm(vsub(ringCentre(rings[0]), ringCentre(rings[1]))));
    if (cap1) this.cap(rings[last], vnorm(vsub(ringCentre(rings[last]), ringCentre(rings[last - 1]))));
  };
  /* Elliptical tube along a path. rx is the width across `up`, ry along it. */
  Mesh.prototype.tube = function (path, rx, ry, seg, up, caps) {
    var rings = [], n = path.length, i, k;
    up = up || [0, 1, 0];
    for (i = 0; i < n; i++) {
      var t = vnorm(vsub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]));
      var s = vcross(up, t);
      if (vdot(s, s) < 1e-6) s = vcross([1, 0, 0], t);
      s = vnorm(s);
      var u = vcross(t, s), f = n > 1 ? i / (n - 1) : 0;
      var a = typeof rx === 'function' ? rx(f) : rx, b = typeof ry === 'function' ? ry(f) : ry, ring = [];
      for (k = 0; k < seg; k++) {
        var ang = TAU * k / seg, cs = Math.cos(ang) * a, sn = Math.sin(ang) * b;
        ring.push([path[i][0] + s[0] * cs + u[0] * sn, path[i][1] + s[1] * cs + u[1] * sn, path[i][2] + s[2] * cs + u[2] * sn]);
      }
      rings.push(ring);
    }
    this.loft(rings, caps !== false, caps !== false);
  };
  /* Revolve [radius, axial] around local Y. uv carries (radius, axial). */
  Mesh.prototype.lathe = function (profile, seg, closed, uvScale) {
    var s = uvScale || 1;
    this.grid(seg, profile.length, function (i, j) {
      var a = TAU * i / seg, r = profile[j][0];
      return [r * Math.cos(a), profile[j][1], r * Math.sin(a), r, profile[j][1] * s];
    }, true, !!closed);
  };
  /* Replace sharp profile corners with a small chamfer. */
  function chamfer(profile, b, closed) {
    var out = [], n = profile.length, i;
    for (i = 0; i < n; i++) {
      var p = profile[i], prev = profile[(i + n - 1) % n], next = profile[(i + 1) % n];
      if (!closed && (i === 0 || i === n - 1)) { out.push(p); continue; }
      var a = vsub2(prev, p), c = vsub2(next, p), la = Math.hypot(a[0], a[1]), lc = Math.hypot(c[0], c[1]);
      var ba = Math.min(b, la * .45), bc = Math.min(b, lc * .45);
      out.push([p[0] + a[0] / la * ba, p[1] + a[1] / la * ba], [p[0] + c[0] / lc * bc, p[1] + c[1] / lc * bc]);
    }
    return out;
  }
  function vsub2(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  /* Rounded box centred on the origin, analytic normals. */
  Mesh.prototype.rbox = function (sx, sy, sz, r, s) {
    s = s || 3;
    r = Math.min(r, sx / 2, sy / 2, sz / 2);
    var a = sx / 2 - r, b = sy / 2 - r, c = sz / 2 - r, lats = [], lons = [], i, j, q;
    for (i = 0; i <= s; i++) lats.push([-PI / 2 + PI / 2 * i / s, -1]);
    for (i = 0; i <= s; i++) lats.push([PI / 2 * i / s, 1]);
    for (q = 0; q < 4; q++) for (i = 0; i <= s; i++) lons.push([q * PI / 2 + PI / 2 * i / s, q]);
    var sgx = [1, -1, -1, 1], sgz = [1, 1, -1, -1], nu = lons.length, nv = lats.length, v0 = this.count();
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var la = lats[j][0], lo = lons[i][0], qd = lons[i][1];
      var nx = Math.cos(la) * Math.cos(lo), ny = Math.sin(la), nz = Math.cos(la) * Math.sin(lo);
      this.vertN(nx * r + sgx[qd] * a, ny * r + lats[j][1] * b, nz * r + sgz[qd] * c, nx, ny, nz);
    }
    for (j = 0; j < nv - 1; j++) for (i = 0; i < nu; i++) {
      var p = v0 + j * nu + i, p1 = v0 + j * nu + (i + 1) % nu, p2 = v0 + (j + 1) * nu + (i + 1) % nu, p3 = v0 + (j + 1) * nu + i;
      this.I.push(p, p1, p2, p, p2, p3);
    }
    var top = v0 + (nv - 1) * nu, step = s + 1;
    this.I.push(top, top + step, top + 2 * step, top, top + 2 * step, top + 3 * step);
    this.I.push(v0, v0 + step, v0 + 2 * step, v0, v0 + 2 * step, v0 + 3 * step);
  };
  /* Rounded box placed by centre. */
  Mesh.prototype.block = function (cx, cy, cz, sx, sy, sz, r, s) {
    this.push(mTrans(cx, cy, cz));
    this.rbox(sx, sy, sz, r == null ? Math.min(sx, sy, sz) * .18 : r, s || 2);
    this.pop();
  };
  /* Ear clipping for a simple polygon. Returns index triples. */
  function triangulate(pts) {
    var n = pts.length, idx = [], out = [], area = 0, i, guard = 0;
    for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    for (i = 0; i < n; i++) idx.push(area > 0 ? i : n - 1 - i);
    function cross(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
    while (idx.length > 3 && guard++ < 5000) {
      var cut = false;
      for (i = 0; i < idx.length; i++) {
        var ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
        var a = pts[ia], b = pts[ib], c = pts[ic];
        if (cross(a, b, c) <= 1e-12) continue;
        var inside = false, k;
        for (k = 0; k < idx.length; k++) {
          var id = idx[k];
          if (id === ia || id === ib || id === ic) continue;
          var d = pts[id];
          if (cross(a, b, d) >= 0 && cross(b, c, d) >= 0 && cross(c, a, d) >= 0) { inside = true; break; }
        }
        if (inside) continue;
        out.push(ia, ib, ic);
        idx.splice(i, 1);
        cut = true;
        break;
      }
      if (!cut) idx.splice(0, 1);
    }
    if (idx.length === 3) out.push(idx[0], idx[1], idx[2]);
    return out;
  }
  /* Move each outline vertex inward by b along its mitre. */
  function inset(outline, b) {
    var n = outline.length, out = [], area = 0, i;
    for (i = 0; i < n; i++) { var p = outline[i], q = outline[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    var sign = area > 0 ? 1 : -1;
    for (i = 0; i < n; i++) {
      var a = outline[(i + n - 1) % n], c = outline[i], d = outline[(i + 1) % n];
      var e1 = vsub2(c, a), e2 = vsub2(d, c), l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      var n1 = [-e1[1] / l1 * sign, e1[0] / l1 * sign], n2 = [-e2[1] / l2 * sign, e2[0] / l2 * sign];
      var mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.hypot(mx, my) || 1;
      var k = b / Math.max(.4, (mx * n1[0] + my * n1[1]) / ml);
      out.push([c[0] + mx / ml * k, c[1] + my / ml * k]);
    }
    return out;
  }
  /* Extrude a 2D outline (local XY) along local Z with chamfered rims. */
  Mesh.prototype.plate = function (outline, thickness, bevel) {
    var h = thickness / 2, b = Math.min(bevel == null ? thickness * .3 : bevel, h * .9);
    var inner = inset(outline, b), n = outline.length, self = this;
    function ring(src, z) { return src.map(function (p) { return [p[0], p[1], z]; }); }
    var rings = [ring(inner, h), ring(outline, h - b), ring(outline, -h + b), ring(inner, -h)];
    this.grid(n, 4, function (i, j) { return rings[j][i]; }, true, false);
    var tri = triangulate(inner);
    [[h, 1], [-h, -1]].forEach(function (side) {
      var first = self.count(), i;
      for (i = 0; i < n; i++) self.vertN(inner[i][0], inner[i][1], side[0], 0, 0, side[1]);
      for (i = 0; i < tri.length; i += 3) self.I.push(first + tri[i], first + tri[i + 1], first + tri[i + 2]);
    });
  };
  /* Closed 2D outline with rounded corners. corners: [x, y, radius]. */
  function roundOutline(corners, steps) {
    var out = [], n = corners.length, i, k;
    steps = steps || 5;
    for (i = 0; i < n; i++) {
      var p = corners[i], a = corners[(i + n - 1) % n], c = corners[(i + 1) % n], r = p[2] || 0;
      if (r <= 0) { out.push([p[0], p[1]]); continue; }
      var d1 = vsub2(a, p), d2 = vsub2(c, p), l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
      r = Math.min(r, l1 * .48, l2 * .48);
      var s = [p[0] + d1[0] / l1 * r, p[1] + d1[1] / l1 * r], e = [p[0] + d2[0] / l2 * r, p[1] + d2[1] / l2 * r];
      for (k = 0; k <= steps; k++) {
        var t = k / steps, u = 1 - t;
        out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]);
      }
    }
    return out;
  }
  /* Inverted aerofoil section swept across span stations.
     station: { z, x, y, c: chord, a: incidence, t: thickness, k: camber }. */
  Mesh.prototype.wing = function (stations, np) {
    np = np || 12;
    var rings = stations.map(function (st) {
      var ring = [], ca = Math.cos(st.a), sa = Math.sin(st.a), i;
      function at(s, side) {
        var th = 5 * st.t * (.2969 * Math.sqrt(s) - .126 * s - .3516 * s * s + .2843 * s * s * s - .1036 * s * s * s * s);
        var n = -st.k * 4 * s * (1 - s) + side * th;
        return [st.x - ca * s * st.c + sa * n * st.c, st.y + sa * s * st.c + ca * n * st.c, st.z];
      }
      for (i = np; i > 0; i--) { var s1 = i / np; ring.push(at(s1 * s1, 1)); }
      for (i = 0; i < np; i++) { var s2 = i / np; ring.push(at(s2 * s2, -1)); }
      return ring;
    });
    this.loft(rings, true, true);
  };
  /* Normals, outward orientation and typed arrays. */
  Mesh.prototype.finish = function () {
    var P = this.P, N = this.N, I = this.I, fixed = this.fixed, i, k;
    for (i = 0; i < I.length; i += 3) {
      var a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      var vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (k = 0; k < 3; k++) {
        var v = I[i + k];
        if (!fixed[v]) { N[v * 3] += nx; N[v * 3 + 1] += ny; N[v * 3 + 2] += nz; }
      }
    }
    this.orient.forEach(function (o) {
      var cx = 0, cy = 0, cz = 0, n = o[1] - o[0], sum = 0, j;
      for (j = o[0]; j < o[1]; j++) { cx += P[j * 3]; cy += P[j * 3 + 1]; cz += P[j * 3 + 2]; }
      cx /= n; cy /= n; cz /= n;
      for (j = o[0]; j < o[1]; j++) sum += N[j * 3] * (P[j * 3] - cx) + N[j * 3 + 1] * (P[j * 3 + 1] - cy) + N[j * 3 + 2] * (P[j * 3 + 2] - cz);
      if (sum < 0) for (j = o[0] * 3; j < o[1] * 3; j++) N[j] = -N[j];
    });
    var count = this.count(), F = new Float32Array(count * 8), B = new Uint8Array(count * 8);
    for (i = 0; i < count; i++) {
      var x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2], l = Math.sqrt(x * x + y * y + z * z) || 1;
      F[i * 8] = P[i * 3]; F[i * 8 + 1] = P[i * 3 + 1]; F[i * 8 + 2] = P[i * 3 + 2];
      F[i * 8 + 3] = x / l; F[i * 8 + 4] = y / l; F[i * 8 + 5] = z / l;
      F[i * 8 + 6] = this.T[i * 2]; F[i * 8 + 7] = this.T[i * 2 + 1];
      for (k = 0; k < 4; k++) { B[i * 8 + k] = this.C[i * 4 + k]; B[i * 8 + 4 + k] = this.M[i * 4 + k]; }
    }
    var bounds = {}, self = this;
    this.order.forEach(function (name) {
      var r = self.ranges[name], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], j, q;
      for (j = r.v0; j < r.v1; j++) for (q = 0; q < 3; q++) {
        lo[q] = Math.min(lo[q], P[j * 3 + q]);
        hi[q] = Math.max(hi[q], P[j * 3 + q]);
      }
      bounds[name] = { lo: lo, hi: hi };
    });
    return { floats: F, bytes: B, indices: new Uint32Array(I), ranges: this.ranges, bounds: bounds, vertices: count, triangles: I.length / 3 };
  };

  /* ----------------------------------------------------------------- materials
     c: albedo (sRGB bytes), r: roughness, m: metallic, k: clearcoat, t: shader path. */
  var T_PAINT = 1, T_CARBON = 2, T_TYRE = 3, T_DISC = 4, T_GLASS = 5, T_EMIT = 6, T_ACCENT = 7;
  var MAT = {
    paint: { c: [240, 242, 245], r: .42, k: 1, t: T_PAINT },
    graphite: { c: [44, 48, 55], r: .36, k: 1, t: T_PAINT },
    accent: { c: [27, 84, 197], r: .36, k: 1, t: T_ACCENT },
    accentMetal: { c: [27, 84, 197], r: .30, m: 1, t: T_ACCENT },
    carbon: { c: [24, 25, 28], r: .28, k: .6, t: T_CARBON },
    carbonSatin: { c: [24, 25, 28], r: .52, k: .3, t: T_CARBON },
    rubber: { c: [17, 17, 18], r: .78, t: T_TYRE },
    alu: { c: [206, 209, 215], r: .28, m: 1 },
    aluSatin: { c: [168, 172, 180], r: .46, m: 1 },
    anod: { c: [56, 60, 68], r: .40, m: 1 },
    gun: { c: [96, 100, 108], r: .36, m: 1 },
    steel: { c: [150, 154, 160], r: .22, m: 1 },
    gold: { c: [214, 172, 96], r: .32, m: 1 },
    black: { c: [12, 12, 13], r: .62 },
    gloss: { c: [8, 8, 9], r: .10, k: 1 },
    glass: { c: [5, 6, 9], r: .05, t: T_GLASS },
    disc: { c: [46, 46, 49], r: .5, m: .4, t: T_DISC },
    orange: { c: [228, 104, 26], r: .5 },
    ledBlue: { c: [70, 180, 255], r: .3, t: T_EMIT },
    ledAmber: { c: [255, 176, 60], r: .3, t: T_EMIT },
    ledRed: { c: [255, 46, 40], r: .3, t: T_EMIT },
    ledGreen: { c: [90, 240, 150], r: .3, t: T_EMIT }
  };
  /* Paint zones tell the shader which livery to draw. 0 keeps the vertex colour. */
  var Z_HULL = 1, Z_POD = 2, Z_PLATE = 3, Z_FIN = 4;

  /* Name, part group (0 chassis, 1 to 8), exploded offset, start delay. */
  var NODES = [
    ['tub', 0, [0, 0, 0], 0],
    ['fwing', 0, [.80, 0, 0], .04],
    ['rwing', 0, [-.66, .14, 0], .04],
    ['cover', 0, [-.16, .62, 0], .10],
    ['halo', 0, [.02, .40, 0], .16],
    ['lidar', 1, [.16, .58, 0], .22],
    ['actor', 2, [.06, 1.00, -.27], .28],
    ['critic', 3, [.06, 1.00, .27], .32],
    ['buffer', 4, [-.30, 1.45, 0], .36],
    ['steerL', 5, [.30, 0, -.46], 0],
    ['steerR', 5, [.30, 0, .46], 0],
    ['driveL', 6, [-.30, 0, -.46], 0],
    ['driveR', 6, [-.30, 0, .46], 0],
    ['driveC', 6, [-.06, .05, 0], .08],
    ['nose', 7, [.42, 0, 0], .12],
    ['imu', 7, [.36, .34, 0], .24],
    ['mast', 8, [-.42, 1.10, 0], .26]
  ];
  /* Marker anchors in assembled coordinates: [node, x, y, z]. A second entry
     is the mirrored side, blended by which flank faces the camera. */
  var ANCHORS = [
    [['lidar', 1.0, .70, 0]],
    [['actor', .30, .73, -.098]],
    [['critic', .30, .73, .098]],
    [['buffer', -.125, .67, 0]],
    [['steerL', 1.55, .74, -.80], ['steerR', 1.55, .74, .80]],
    [['driveL', -1.55, .74, -.78], ['driveR', -1.55, .74, .78]],
    [['nose', 2.33, .27, 0]],
    [['mast', -.635, 1.14, 0]]
  ];

  function buildCar() {
    var m = new Mesh();

    /* Hull: one family of super-elliptic sections from tail to nose tip. */
    var yTop = curve([[-2.05, .33], [-1.8, .44], [-1.4, .625], [-1.0, .79], [-.62, .905], [-.45, .925], [-.35, .80], [-.27, .665],
      [.20, .640], [.62, .625], [.90, .585], [1.20, .525], [1.55, .445], [1.80, .385], [2.12, .305], [2.40, .215], [2.50, .172]]);
    var yBot = curve([[-2.05, .20], [-1.9, .10], [-1.7, .058], [.9, .058], [1.2, .085], [1.6, .122], [2.0, .135], [2.3, .122], [2.5, .108]]);
    var halfW = curve([[-2.05, .10], [-1.8, .15], [-1.4, .21], [-1.0, .27], [-.50, .33], [-.26, .36], [.20, .36], [.62, .335],
      [.90, .30], [1.20, .255], [1.55, .205], [1.80, .175], [2.12, .137], [2.42, .088], [2.50, .052]]);
    var waistF = curve([[-2.05, .45], [-1.4, .30], [-.5, .30], [-.26, .42], [.62, .45], [2.5, .5]]);
    var nTop = curve([[-2.05, 1.7], [-1.0, 1.45], [-.52, 1.5], [-.30, 2.4], [.62, 2.8], [1.5, 2.4], [2.5, 2.0]]);
    var nBot = curve([[-2.05, 2.2], [-1.7, 3.4], [.9, 4.0], [1.6, 2.6], [2.5, 2.0]]);
    var TUB_FLOOR = .41, TIP = 2.5, TIP_LEN = .042;
    function hullRing(x, n, notch) {
      var xx = Math.min(x, TIP), tip = x > TIP ? Math.sqrt(Math.max(0, 1 - Math.pow((x - TIP) / TIP_LEN, 2))) : 1;
      var yt = yTop(xx), yb = yBot(xx), hw = halfW(xx) * tip, yw = yb + (yt - yb) * waistF(xx), nt = nTop(xx), nb = nBot(xx), ring = [], i;
      if (tip < 1) { var mid = (yt + yb) / 2; yt = mid + (yt - mid) * tip; yb = mid + (yb - mid) * tip; yw = mid + (yw - mid) * tip; }
      for (i = 0; i < n; i++) {
        var ph = TAU * i / n, s = Math.sin(ph), c = Math.cos(ph), e = c >= 0 ? nt : nb;
        var z = hw * spow(s, 2 / e), y = yw + (c >= 0 ? yt - yw : yw - yb) * spow(c, 2 / e), w = 0;
        if (notch && c > 0) {
          var f = 1 - Math.pow(Math.pow(Math.abs((x - .165) / .44), 3.4) + Math.pow(Math.abs(z / .222), 3.4), 1 / 3.4);
          w = sstep(0, .17, f);
          y -= w * Math.max(0, y - TUB_FLOOR);
        }
        ring.push([x, y, z, w, undefined, 1 - .55 * w]);
      }
      return ring;
    }
    /* Half width of the hull at a given height, for mounting points. */
    function hullZ(x, y) {
      var yt = yTop(x), yb = yBot(x), yw = yb + (yt - yb) * waistF(x), up = y >= yw;
      var e = up ? nTop(x) : nBot(x), c = clamp(Math.abs(y - yw) / (up ? yt - yw : yw - yb), 0, 1);
      return halfW(x) * Math.pow(Math.max(0, 1 - Math.pow(c, e)), 1 / e);
    }
    function stations(a, b, step, fine) {
      var xs = [], x = a;
      while (x < b - 1e-5) {
        xs.push(x);
        var st = step;
        (fine || []).forEach(function (f) { if (Math.abs(x - f[0]) < f[1]) st = Math.min(st, f[2]); });
        x += st;
      }
      xs.push(b);
      return xs;
    }
    function hull(a, b, n, step, notch, fine, cap0, cap1) {
      m.use(MAT.paint, Z_HULL);
      var xs = stations(a, b, step, fine), rings = xs.map(function (x) { return hullRing(x, n, notch); }), v0 = m.count();
      m.grid(n, rings.length, function (i, j) { return rings[j][i]; }, true, false);
      /* Where two hull sections meet, both take the normal of the whole surface. */
      [[0, cap0], [rings.length - 1, cap1]].forEach(function (e) {
        if (!e[1]) return;
        var x = xs[e[0]], lo = hullRing(x - .02, n, notch), hi = hullRing(x + .02, n, notch), ring = rings[e[0]], i;
        for (i = 0; i < n; i++) {
          var nn = vnorm(vcross(vsub(ring[(i + 1) % n], ring[(i + n - 1) % n]), vsub(hi[i], lo[i]))), v = v0 + e[0] * n + i;
          m.N[v * 3] = nn[0]; m.N[v * 3 + 1] = nn[1]; m.N[v * 3 + 2] = nn[2]; m.fixed[v] = 1;
        }
      });
      m.use(MAT.black, 0, .5);
      if (cap0) m.cap(rings[0].map(function (p) { return [p[0], p[1], p[2]]; }), [-1, 0, 0]);
      if (cap1) m.cap(rings[rings.length - 1].map(function (p) { return [p[0], p[1], p[2]]; }), [1, 0, 0]);
    }
    function mirror(fn) {
      fn(1);
      m.push(mScale(1, 1, -1));
      fn(-1);
      m.pop();
    }
    /* Chamfered rectangle in the YZ plane, for thin swept panels. */
    function slabRing(x, y0, y1, hw) {
      var b = Math.min(.004, (y1 - y0) * .3);
      return [[x, y0, -hw + b], [x, y0, hw - b], [x, y0 + b, hw], [x, y1 - b, hw], [x, y1, hw - b], [x, y1, -hw + b], [x, y1 - b, -hw], [x, y0 + b, -hw]];
    }
    /* Sharp box from fixed-normal quads. */
    function box(cx, cy, cz, sx, sy, sz) {
      var x = sx / 2, y = sy / 2, z = sz / 2;
      [[[1, 0, 0], [0, 1, 0], [0, 0, 1], x, y, z], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], x, z, y],
        [[0, 1, 0], [0, 0, 1], [1, 0, 0], y, z, x], [[0, -1, 0], [1, 0, 0], [0, 0, 1], y, x, z],
        [[0, 0, 1], [1, 0, 0], [0, 1, 0], z, x, y], [[0, 0, -1], [0, 1, 0], [1, 0, 0], z, y, x]].forEach(function (f) {
        var n = f[0], u = f[1], v = f[2], first = m.count(), k;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) {
          var p = [cx, cy, cz];
          for (k = 0; k < 3; k++) p[k] += n[k] * f[3] + u[k] * q[0] * f[4] + v[k] * q[1] * f[5];
          m.vertN(p[0], p[1], p[2], n[0], n[1], n[2]);
        });
        m.I.push(first, first + 1, first + 2, first, first + 2, first + 3);
      });
    }
    /* Short cylinder along +X from a point (connectors, lenses). */
    function plug(x, y, z, r, len, mat, seg) {
      m.use(mat);
      m.push(mBasis([0, 0, 1], [1, 0, 0], [0, 1, 0], [x, y, z]));
      m.lathe(chamfer([[0, len], [r, len], [r, 0]], Math.min(r, len) * .22), seg || 16);
      m.pop();
    }

    /* ------------------------------------------------------------------ tub */
    m.begin('tub');
    hull(-.50, 2.12, 96, .045, true, [[.60, .12, .02], [-.27, .1, .02], [-.4, .12, .025]], true, true);
    /* Side pods: letterbox inlet, undercut, taper into the rear. */
    var spOut = curve([[-1.62, .20], [-1.3, .36], [-.9, .56], [-.4, .75], [.1, .82], [.52, .80]]);
    var spTop = curve([[-1.62, .15], [-1.2, .25], [-.7, .39], [-.2, .485], [.2, .515], [.52, .50]]);
    var spBot = curve([[-1.62, .062], [-.6, .062], [-.1, .10], [.25, .22], [.52, .33]]);
    function podRing(x, n, scale, at) {
      var zo = spOut(x), zi = Math.min(.24, halfW(x) - .05), yt = spTop(x), yb = spBot(x);
      var cz = (zo + zi) / 2, cy = (yt + yb) / 2, a = (zo - zi) / 2 * scale, b = (yt - yb) / 2 * scale, ring = [], i;
      for (i = 0; i < n; i++) {
        var ph = TAU * i / n;
        ring.push([at == null ? x : at, cy + b * spow(Math.cos(ph), 2 / 3.4), cz + a * spow(Math.sin(ph), 2 / 3.4)]);
      }
      return ring;
    }
    mirror(function () {
      var n = 48, rings = [podRing(.52, n, .86, .548), podRing(.52, n, .93, .552), podRing(.52, n, .985, .535), podRing(.52, n, 1, .50)];
      stations(-1.62, .46, .05).reverse().forEach(function (x) { rings.push(podRing(x, n, 1)); });
      m.use(MAT.paint, Z_POD);
      m.loft(rings, false, true);
      m.use(MAT.black, 0, .35);
      m.loft([podRing(.52, n, .86, .548), podRing(.52, n, .84, .52), podRing(.50, n, .78, .36)], false, true);
    });
    /* Floor with a splitter, and fences ahead of the side pods. */
    var half = roundOutline([[1.20, 0, 0], [1.18, .10, .05], [1.00, .17, .08], [.74, .23, .10], [.66, .40, .08], [.63, .865, .07],
      [-1.10, .865, .05], [-1.20, .62, .05], [-1.32, .57, .05], [-1.52, .56, 0], [-1.52, 0, 0]], 4);
    var outline = half.slice(0, -1).concat(half.slice(1).reverse().map(function (p) { return [p[0], -p[1]]; }));
    m.use(MAT.carbonSatin);
    m.push(mBasis([1, 0, 0], [0, 0, 1], [0, 1, 0], [0, .044, 0]));
    m.plate(outline, .028, .006);
    m.pop();
    mirror(function () {
      [[.44, -.10, .30], [.58, -.16, .34], [.72, -.22, .30]].forEach(function (f) {
        m.push(mMul(mTrans(.62, .058, f[0]), mRotY(f[1])));
        m.use(MAT.carbon);
        m.plate(roundOutline([[0, 0, 0], [0, .11, .03], [-.10, .12, .04], [-f[2], .02, .02], [-f[2], 0, 0]], 3), .008);
        m.pop();
      });
    });
    /* Diffuser ramp, strakes and side walls. */
    function ramp(x) { return .058 + .215 * Math.pow(sstep(-1.50, -2.10, x), 1.25); }
    m.use(MAT.carbonSatin);
    m.loft(stations(-2.04, -1.50, .045).map(function (x) { return slabRing(x, ramp(x), ramp(x) + .012, .555); }), true, true);
    [-.555, -.34, -.12, .12, .34, .555].forEach(function (z) {
      var pts = [[-1.50, .03]], x;
      for (x = -1.50; x > -2.045; x -= .09) pts.push([x, ramp(x) + .004]);
      pts.push([-2.04, ramp(-2.04) + .004], [-2.04, .03]);
      m.push(mTrans(0, 0, z));
      m.plate(pts, .008);
      m.pop();
    });
    /* Compute bay tray, side cameras, roll hoop camera bar and status light. */
    m.use(MAT.carbonSatin);
    m.block(.165, TUB_FLOOR + .008, 0, .78, .016, .38, .006, 1);
    mirror(function () {
      var zi = hullZ(.56, .56) - .012;
      m.use(MAT.carbon);
      m.tube([[.56, .555, zi], [.585, .585, zi + .07], [.60, .592, .47]], .016, .006, 10, [0, 1, 0]);
      m.use(MAT.accent);
      m.push(mTrans(.60, .598, .50));
      m.rbox(.115, .056, .074, .024, 3);
      m.pop();
      plug(.655, .598, .50, .021, .006, MAT.alu, 20);
      plug(.659, .598, .50, .016, .003, MAT.glass, 20);
    });
    m.use(MAT.gloss);
    m.push(mMul(mTrans(-.352, .812, 0), mRotZ(-.95)));
    m.rbox(.05, .03, .17, .012, 2);
    m.pop();
    [-.045, .045].forEach(function (z) {
      m.push(mMul(mTrans(-.346, .822, z), mRotZ(.62)));
      plug(0, 0, 0, .016, .008, MAT.alu, 16);
      plug(.008, 0, 0, .012, .003, MAT.glass, 16);
      m.pop();
    });
    m.use(MAT.ledBlue);
    m.block(-.468, yTop(-.468) + .004, 0, .06, .014, .085, .006, 2);
    m.end();

    /* ---------------------------------------------------------------- wings */
    m.begin('fwing');
    var FW = .935;
    [0, 1, 2, 3].forEach(function (k) {
      var st = [-1, -.93, -.78, -.56, -.34, -.18, -.08, 0, .08, .18, .34, .56, .78, .93, 1].map(function (u) {
        var f = Math.abs(u), up = sstep(.10, .55, f), tipDown = sstep(.72, 1, f);
        return {
          z: u * FW,
          x: 2.505 - .132 * k - .20 * Math.pow(f, 1.6) + .012 * k * f,
          y: .074 + .040 * k + .022 * f * f - .030 * k * tipDown * .6,
          c: [.215, .152, .142, .132][k] * (1 - .10 * f),
          a: (.04 + .125 * k) * (.5 + .5 * up) * (1 - .4 * tipDown),
          t: .085, k: .045 + .012 * k
        };
      });
      m.use(k === 3 ? MAT.paint : MAT.carbon);
      m.wing(st, 9);
    });
    mirror(function () {
      m.push(mTrans(0, 0, FW + .004));
      m.use(MAT.paint, Z_PLATE);
      m.plate(roundOutline([[2.34, .032, .02], [2.325, .125, .05], [2.10, .275, .10], [1.90, .285, .05], [1.89, .032, .02]], 5), .012, .003);
      m.pop();
      m.use(MAT.carbon);
      m.push(mTrans(0, 0, .075));
      m.plate([[2.42, .10], [2.44, .145], [2.26, .16], [2.24, .11]], .008);
      m.pop();
    });
    m.end();

    m.begin('rwing');
    function rwStations(x, y, c, a, t, k, dip) {
      return [-1, -.7, -.35, 0, .35, .7, 1].map(function (u) {
        return { z: u * .505, x: x, y: y - dip * (1 - u * u), c: c, a: a, t: t, k: k };
      });
    }
    m.use(MAT.carbon);
    m.wing(rwStations(-1.955, .805, .30, .20, .10, .07, .03), 10);
    m.use(MAT.paint);
    m.wing(rwStations(-2.245, .892, .17, .62, .09, .06, .012), 9);
    m.use(MAT.carbon);
    m.wing(rwStations(-2.07, .365, .155, .25, .09, .05, 0), 7);
    m.wing(rwStations(-2.205, .415, .115, .50, .09, .05, 0), 7);
    mirror(function () {
      m.push(mTrans(0, 0, .512));
      m.use(MAT.paint, Z_PLATE);
      m.plate(roundOutline([[-1.885, .99, .07], [-2.475, 1.0, .05], [-2.475, .25, .04], [-2.17, .25, .05], [-2.04, .55, .12], [-1.885, .62, .05]], 5), .014, .003);
      m.pop();
    });
    m.use(MAT.carbon);
    m.plate(roundOutline([[-1.90, .40, .02], [-1.985, .80, .02], [-2.13, .815, .02], [-2.06, .42, .02]], 3), .02, .005);
    m.end();

    /* --------------------------------------------------------- engine cover */
    m.begin('cover');
    hull(-2.05, -.50, 96, .045, false, null, true, true);
    var fin = [], fx;
    for (fx = -.86; fx > -1.88; fx -= .07) fin.push([fx, yTop(fx) - .03]);
    fin.push([-1.88, yTop(-1.88) - .03], [-1.895, .65], [-1.79, .735], [-1.02, .895]);
    m.use(MAT.paint, Z_FIN);
    m.plate(fin, .014, .004);
    m.use(MAT.ledRed);
    m.block(-2.056, .268, 0, .02, .085, .048, .008, 2);
    m.end();

    /* ----------------------------------------------------------------- halo */
    m.begin('halo');
    var arc = [[-.325, .595, .305], [-.21, .735, .30], [0, .835, .285], [.22, .866, .25], [.40, .862, .195], [.53, .850, .105], [.588, .846, 0]];
    var hoop = arc.concat(arc.slice(0, -1).reverse().map(function (p) { return [p[0], p[1], -p[2]]; }));
    m.use(MAT.carbon);
    m.tube(spline(hoop, 56), .031, .021, 16, [0, 1, 0]);
    m.tube([[.585, .842, 0], [.70, .722, 0], [.812, .596, 0]], function (f) { return .013 + .004 * f; }, function (f) { return .034 + .01 * f; }, 14, [0, 1, 0]);
    mirror(function () { m.block(-.33, .588, .305, .12, .045, .075, .018, 2); });
    m.end();

    /* ------------------------------------------------------------ 1 · LiDAR */
    m.begin('lidar');
    var ly = yTop(1.0) - .006;
    m.use(MAT.carbonSatin);
    m.block(1.0, ly + .004, 0, .17, .014, .15, .006, 2);
    m.push(mTrans(1.0, ly + .010, 0));
    m.use(MAT.aluSatin);
    m.lathe(chamfer([[.050, 0], [.068, 0], [.068, .030], [.060, .032]], .004), 48);
    m.use(MAT.glass);
    m.lathe([[.0605, .031], [.0605, .053]], 48);
    m.use(MAT.ledBlue);
    m.lathe([[.0607, .053], [.0607, .0565]], 48);
    m.use(MAT.glass);
    m.lathe([[.0605, .0565], [.0605, .081]], 48);
    m.use(MAT.anod);
    m.lathe(chamfer([[.060, .080], [.068, .082], [.068, .108], [0, .112]], .006), 48);
    m.pop();
    m.use(MAT.black);
    m.tube([[.93, ly + .02, .03], [.90, ly + .03, .05], [.86, ly + .012, .06]], .006, .006, 8);
    m.end();

    /* -------------------------------------------------- 2, 3 · compute units */
    function computeUnit(name, z, led) {
      m.begin(name);
      m.push(mTrans(.30, .552, z));
      m.use(MAT.gun);
      m.rbox(.36, .25, .16, .014, 2);
      m.use(MAT.aluSatin);
      for (var k = -3; k <= 3; k++) box(0, .142, k * .0195, .31, .036, .005);
      m.use(MAT.alu);
      m.block(.184, 0, 0, .012, .19, .13, .004, 1);
      plug(.19, -.04, -.04, .016, .016, MAT.steel);
      plug(.19, -.04, 0, .016, .016, MAT.steel);
      plug(.19, -.04, .04, .016, .016, MAT.gold);
      m.use(led);
      m.block(.192, .05, 0, .006, .014, .09, .003, 1);
      m.use(MAT.accent);
      m.block(-.184, 0, 0, .012, .21, .14, .004, 1);
      m.pop();
      m.end();
    }
    computeUnit('actor', -.098, MAT.ledBlue);
    computeUnit('critic', .098, MAT.ledAmber);

    /* -------------------------------------------------------- 4 · data logger */
    m.begin('buffer');
    m.push(mTrans(-.125, .548, 0));
    m.use(MAT.gloss);
    m.rbox(.17, .21, .27, .016, 2);
    m.use(MAT.gold);
    m.block(0, 0, .138, .15, .19, .012, .004, 1);
    m.block(0, 0, -.138, .15, .19, .012, .004, 1);
    [[-.09, MAT.ledGreen], [-.05, MAT.ledGreen], [-.01, MAT.ledGreen], [.03, MAT.ledAmber]].forEach(function (l) {
      m.use(l[1]);
      m.block(.03, .107, l[0], .018, .006, .022, .003, 1);
    });
    m.push(mBasis([0, 1, 0], [-1, 0, 0], [0, 0, 1], [-.04, .105, .085]));
    plug(0, 0, 0, .017, .018, MAT.steel);
    m.pop();
    m.pop();
    m.end();

    /* ---------------------------------------------------------------- wheels */
    function wheel(w, front) {
      var R = .36, Rr = .232, r0 = (R + Rr) / 2 - .004, hh = R - r0, prof = [], i, e = w / 2;
      for (i = 0; i < 36; i++) {
        var a = TAU * i / 36;
        prof.push([r0 + hh * spow(Math.sin(a), 2 / 2.3), e * spow(Math.cos(a), 2 / 6.5)]);
      }
      m.use(MAT.rubber);
      m.lathe(prof, 72, true, 1 / e);
      m.use(MAT.alu);
      m.lathe(chamfer([[.224, e - .016], [.241, e - .010], [.244, e - .024], [.236, e - .036], [.220, e - .042]], .003), 64);
      m.lathe(chamfer([[.224, -e + .016], [.241, -e + .010], [.244, -e + .024], [.236, -e + .036], [.220, -e + .042]], .003), 64);
      m.use(MAT.anod);
      m.lathe([[.220, e - .042], [.216, e - .08], [.216, -e + .08], [.220, -e + .042]], 64);
      var aRim = e - .046, aHub = e - .088;
      for (i = 0; i < 10; i++) {
        m.push(mRotY(TAU * i / 10));
        m.use(MAT.gun);
        m.loft([0, .25, .5, .75, 1].map(function (f) {
          var r = lerp(.048, .222, f), wt = lerp(.040, .022, f) / 2, dp = lerp(.026, .016, f) / 2, ax = lerp(aHub, aRim, Math.pow(f, 1.4)), b = .004;
          return [[r, ax + dp, -wt + b], [r, ax + dp, wt - b], [r, ax + dp - b, wt], [r, ax - dp + b, wt], [r, ax - dp, wt - b], [r, ax - dp, -wt + b], [r, ax - dp + b, -wt], [r, ax + dp - b, -wt]];
        }), false, false);
        m.pop();
      }
      m.use(MAT.aluSatin);
      m.lathe(chamfer([[0, aHub + .016], [.036, aHub + .016], [.058, aHub + .004], [.066, aHub - .016], [.066, aHub - .05]], .004), 40);
      m.use(MAT.accentMetal);
      m.lathe(chamfer([[0, aHub + .05], [.022, aHub + .05], [.027, aHub + .016]], .004), 6);
      var aDisc = aHub - .062;
      m.use(MAT.disc);
      m.lathe(chamfer([[.098, aDisc - .014], [.172, aDisc - .014], [.172, aDisc + .014], [.098, aDisc + .014]], .003, true), 56, true, 1);
      m.use(MAT.anod);
      m.lathe([[.066, aHub - .05], [.074, aDisc - .03], [.074, -e + .03], [.05, -e + .02], [0, -e + .02]], 28);
      var ca = front ? 2.55 : .6;
      m.push(mMul(mRotY(-ca), mTrans(.150, aDisc, 0)));
      m.use(MAT.accent);
      m.rbox(.07, .066, .12, .014, 2);
      m.pop();
      m.use(MAT.aluSatin);
      m.block(0, aDisc - .052, 0, .09, .05, .30, .016, 2);
    }
    function corner(name, x, side, w, front) {
      var zc = (front ? .80 : .78) * side;
      m.begin(name);
      m.push(mBasis([1, 0, 0], [0, 0, side], [0, 1, 0], [x, .36, zc]));
      wheel(w, front);
      m.pop();
      m.push(mScale(1, 1, side));
      var blade = function (a, b) { m.use(MAT.carbon); m.tube([a, vlerp(a, b, .5), b], .019, .0065, 10, [0, 1, 0]); };
      var rod = function (a, b, r, mat) { m.use(mat || MAT.carbon); m.tube([a, vlerp(a, b, .5), b], r, r, 10, [0, 1, 0]); };
      function inb(px, py, d) { return [px, py, Math.max(.04, hullZ(px, py) - (d || .015))]; }
      if (front) {
        blade(inb(1.77, .425), [1.55, .525, .715]);
        blade(inb(1.30, .475), [1.55, .525, .715]);
        blade(inb(1.80, .168), [1.55, .198, .72]);
        blade(inb(1.28, .125), [1.55, .198, .72]);
        rod([1.55, .225, .66], inb(1.50, .47), .012);
        rod(inb(1.69, .34), [1.665, .36, .71], .009, MAT.steel);
      } else {
        blade(inb(-1.27, .44), [-1.55, .525, .69]);
        blade(inb(-1.82, .37), [-1.55, .525, .69]);
        blade(inb(-1.22, .16), [-1.55, .198, .70]);
        blade(inb(-1.86, .17), [-1.55, .198, .70]);
        rod([-1.55, .50, .64], inb(-1.44, .22), .012);
        rod(inb(-1.86, .30), [-1.73, .36, .69], .009, MAT.steel);
        rod([-1.55, .345, .10], [-1.55, .36, .66], .019, MAT.steel);
      }
      m.pop();
      m.end();
    }
    corner('steerL', 1.55, -1, .305, true);
    corner('steerR', 1.55, 1, .305, true);
    corner('driveL', -1.55, -1, .385, false);
    corner('driveR', -1.55, 1, .385, false);

    /* ------------------------------------------- 6 · motor, gearbox, inverter */
    m.begin('driveC');
    m.use(MAT.aluSatin);
    m.block(-1.66, .27, 0, .52, .27, .22, .045, 3);
    for (var rib = 0; rib < 4; rib++) m.block(-1.50 - rib * .10, .27, 0, .018, .29, .24, .008, 1);
    m.push(mBasis([0, 0, 1], [-1, 0, 0], [0, 1, 0], [-.86, .285, 0]));
    var motor = [[0, 0], [.10, 0], [.12, .02]];
    for (var g = 0; g < 9; g++) motor.push([.158, .03 + g * .044], [.158, .048 + g * .044], [.146, .052 + g * .044], [.146, .070 + g * .044]);
    motor.push([.158, .43], [.158, .46], [.11, .50], [0, .50]);
    m.use(MAT.anod);
    m.lathe(chamfer(motor, .003), 48);
    m.pop();
    m.use(MAT.anod);
    m.block(-.69, .215, 0, .24, .27, .40, .02, 2);
    m.use(MAT.accent);
    m.block(-.69, .355, 0, .20, .012, .30, .004, 1);
    [-.07, 0, .07].forEach(function (z) {
      m.use(MAT.orange);
      m.tube(spline([[-.70, .36, z], [-.78, .44, z], [-.92, .47, z * .7], [-1.02, .43, z * .5]], 12), .011, .011, 8);
    });
    m.end();

    /* ------------------------------------- 7 · nose crash structure and IMU */
    m.begin('nose');
    hull(2.12, TIP + TIP_LEN, 96, .03, false, [[2.5, .06, .008]], true, false);
    m.end();
    m.begin('imu');
    var iy = yTop(1.86);
    m.use(MAT.gold);
    m.block(1.86, iy + .014, 0, .095, .042, .08, .008, 2);
    m.use(MAT.anod);
    m.block(1.86, iy + .037, 0, .06, .006, .05, .002, 1);
    m.push(mBasis([0, 1, 0], [-1, 0, 0], [0, 0, 1], [1.805, iy + .016, 0]));
    plug(0, 0, 0, .011, .014, MAT.steel, 12);
    m.pop();
    m.use(MAT.black);
    m.tube(spline([[1.79, iy + .016, 0], [1.75, iy + .022, .012], [1.71, yTop(1.71) + .002, .02]], 8), .005, .005, 8);
    m.end();

    /* ------------------------------------------------- 8 · telemetry mast */
    m.begin('mast');
    var my = yTop(-.60);
    m.use(MAT.carbonSatin);
    m.block(-.60, my, 0, .085, .014, .045, .006, 2);
    m.use(MAT.carbon);
    m.tube([[-.60, my, 0], [-.618, my + .09, 0], [-.635, my + .18, 0]], .0075, .024, 12, [0, 0, 1]);
    m.push(mTrans(-.635, my + .178, 0));
    m.use(MAT.anod);
    m.lathe(chamfer([[0, 0], [.05, 0], [.058, .010]], .003), 36);
    m.use(MAT.paint);
    m.lathe(chamfer([[.058, .010], [.058, .022], [.040, .036], [0, .040]], .005), 36);
    m.pop();
    m.use(MAT.black);
    m.tube([[-.71, yTop(-.71) - .005, 0], [-.74, yTop(-.71) + .14, 0], [-.785, yTop(-.71) + .30, 0]], function (f) { return .0045 - .002 * f; }, function (f) { return .0045 - .002 * f; }, 8, [0, 0, 1]);
    m.use(MAT.steel);
    m.block(-.71, yTop(-.71) + .004, 0, .03, .016, .03, .006, 2);
    m.end();

    var built = m.finish();
    built.hullTop = yTop;
    return built;
  }

  /* ------------------------------------------------------------------ renderer
     Three small offscreen passes feed the main one: the car seen from below
     (contact and ambient ground shadow) and from above (sky occlusion). They
     depend on the parts, not the camera, so orbiting costs one pass. */
  var OCC = { x0: -3.9, z0: -2.7, w: 7.8, d: 5.4, top: 3.0, px: 768, py: 512, lx: 192, ly: 128 };

  var VS_MAIN = '#version 300 es\n' +
    'layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aUV;\n' +
    'layout(location=3) in vec4 aCol; layout(location=4) in vec4 aMat;\n' +
    'uniform mat4 uVP; uniform vec3 uOffset; uniform float uMirror;\n' +
    'out vec3 vPos; out vec3 vObj; out vec3 vNrm; out vec2 vUV; out vec4 vCol; out vec4 vMat;\n' +
    'void main(){ vObj=aPos; vNrm=aNrm; vUV=aUV; vCol=aCol; vMat=aMat; vPos=aPos+uOffset;\n' +
    '  vec3 p=vPos; p.y*=uMirror; gl_Position=uVP*vec4(p,1.); }';

  var FS_MAIN = '#version 300 es\n' +
    'precision highp float; precision highp sampler2D;\n' +
    'in vec3 vPos; in vec3 vObj; in vec3 vNrm; in vec2 vUV; in vec4 vCol; in vec4 vMat;\n' +
    'uniform vec3 uEye; uniform mat3 uStudio; uniform sampler2D uTop; uniform sampler2D uGround; uniform sampler2D uDecal;\n' +
    'uniform vec4 uRect; uniform vec3 uAccent; uniform vec3 uPage;\n' +
    'uniform float uDim, uSel, uMirror, uReflect, uExposure, uTopH; uniform vec2 uView;\n' +
    'uniform vec3 uFloorC, uHorizon, uZenith, uKeyC, uBackC, uStripC, uAmbLo, uAmbHi, uKeyE, uBackE, uStripE;\n' +
    'uniform vec4 uKeyBox;\n' +
    'out vec4 frag;\n' +
    'const vec2 TAPS[12]=vec2[12](vec2(.35,.1),vec2(-.2,.3),vec2(-.25,-.28),vec2(.18,-.33),vec2(1.,0.),vec2(.5,.87),vec2(-.5,.87),vec2(-1.,0.),vec2(-.5,-.87),vec2(.5,-.87),vec2(0.,.55),vec2(0.,-.55));\n' +
    'float box(vec2 q, vec2 c, vec2 h, float e){ vec2 d=abs(q-c)-h; return (1.-smoothstep(-e,e,d.x))*(1.-smoothstep(-e,e,d.y)); }\n' +
    /* What the studio looks like in direction d, blurred by roughness. */
    'vec3 studio(vec3 d, float rough, float sky, float gnd){\n' +
    '  float s=rough*rough, e=.05+1.7*s;\n' +
    '  float t=smoothstep(-.015-.6*s,.015+.6*s,d.y);\n' +
    '  vec3 wall=mix(uHorizon,uZenith,pow(clamp(d.y,0.,1.),.55));\n' +
    '  vec3 c=mix(uFloorC*(1.-.9*gnd),wall,t);\n' +
    '  vec2 q=d.xz/max(d.y,.05);\n' +
    '  c+=uKeyC*box(q,uKeyBox.xy,uKeyBox.zw,e)*smoothstep(0.,.12,d.y)*mix(.3,1.,sky)/(1.+2.2*s);\n' +
    '  vec2 qb=d.xy/max(-d.z,.05);\n' +
    '  c+=uKeyC*.5*box(q,vec2(0.,uKeyBox.y+uKeyBox.w+1.05),vec2(uKeyBox.z*1.05,.10),e)*smoothstep(0.,.12,d.y)*mix(.3,1.,sky)/(1.+3.*s);\n' +
    '  c+=uBackC*box(qb,vec2(-.15,.80),vec2(1.5,.26),e)*smoothstep(0.,.12,-d.z)*mix(.5,1.,sky)/(1.+2.5*s);\n' +
    '  vec2 ql=d.zy/max(-d.x,.05);\n' +
    '  c+=uStripC*box(ql,vec2(.25,.55),vec2(.22,.5),e)*smoothstep(0.,.12,-d.x)/(1.+4.*s);\n' +
    '  vec2 qr=d.zy/max(d.x,.05);\n' +
    '  c+=uStripC*.8*box(qr,vec2(-.5,.5),vec2(.14,.46),e)*smoothstep(0.,.12,d.x)/(1.+5.*s);\n' +
    '  return c; }\n' +
    'vec3 irradiance(vec3 n, float sky, float gnd){\n' +
    '  float h=n.y*.5+.5; h=h*h*(3.-2.*h);\n' +
    '  vec3 a=mix(uAmbLo*(1.-.8*gnd),uAmbHi,h)*mix(.45,1.,sky);\n' +
    '  float key=max(dot(n,vec3(0.,.929,.37)),0.)*.8+.2*max(n.y,0.);\n' +
    '  float back=max(dot(n,vec3(-.149,.448,-.881)),0.);\n' +
    '  float strip=max(dot(n,vec3(-.855,.422,.302)),0.);\n' +
    '  return a+uKeyE*key*sky+uBackE*back*mix(.5,1.,sky)+uStripE*strip; }\n' +
    /* Share of the overhead light that reaches p, from the top-down height map. */
    'float skyVis(vec3 p, vec3 n){\n' +
    '  vec2 c=(p.xz+n.xz*(.04+.13*(1.-n.y*n.y))-uRect.xy)*uRect.zw; float occ=0.;\n' +
    '  for(int i=0;i<12;i++){ float rad=i<4?.05:.15;\n' +
    '    float h=(1.-texture(uTop,c+TAPS[i]*rad*uRect.zw).r)*uTopH; float dh=h-p.y;\n' +
    '    occ+=smoothstep(.012,.06,dh)/(1.+dh*3.); }\n' +
    '  return 1.-clamp(occ/12.*1.3,0.,1.); }\n' +
    'vec3 envBRDF(vec3 f0, float rough, float nv){\n' +
    '  vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);\n' +
    '  float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw; return f0*ab.x+ab.y; }\n' +
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }\n' +
    'float aa(float e, float x){ float w=fwidth(x)*.75+1e-5; return smoothstep(e-w,e+w,x); }\n' +
    'float mark(vec2 uv){ if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.; return texture(uDecal,uv).r; }\n' +
    'void main(){\n' +
    '  int type=int(vMat.a*255.+.5);\n' +
    '  vec3 albedo=pow(vCol.rgb,vec3(2.2)); float rough=vMat.r, metal=vMat.g, coat=vMat.b, ao=vCol.a;\n' +
    '  vec3 N=normalize(vNrm); vec3 V=normalize(uEye-vPos);\n' +
    '  if(dot(N,V)<-.15) N=-N;\n' +
    '  vec3 Nb=N; vec3 emit=vec3(0.); vec3 f0d=vec3(.04); vec3 p=vObj;\n' +
    '  vec3 graphite=vec3(.026,.03,.038);\n' +
    '  if(type==1){\n' +
    '    int zone=int(vUV.y+.5);\n' +
    '    float line=.205+.13*(1.-smoothstep(-1.9,.6,p.x));\n' +
    '    if(zone==1){\n' +
    '      float wedge=.25+.33*(1.-smoothstep(-2.,-.55,p.x));\n' +
    '      vec3 c=albedo;\n' +
    '      c=mix(c,uAccent,(1.-aa(wedge,p.y))*(1.-aa(-.52,p.x)));\n' +
    '      c=mix(c,uAccent,aa(line,p.y)*(1.-aa(line+.016,p.y)));\n' +
    '      c=mix(c,graphite,1.-aa(line,p.y));\n' +
    '      c=mix(c,uAccent,aa(2.12,p.x)*(1.-aa(2.15,p.x)));\n' +
    '      c=mix(c,graphite,aa(2.15,p.x));\n' +
    '      c=mix(c,vec3(.02),(1.-aa(.0028,abs(p.x+.5)))*.8);\n' +
    '      float trim=smoothstep(.3,.5,vUV.x);\n' +
    '      albedo=mix(c,vec3(.012),trim); rough=mix(rough,.62,trim); coat*=1.-trim;\n' +
    '    } else if(zone==2){\n' +
    '      vec3 c=albedo;\n' +
    '      c=mix(c,uAccent,aa(line,p.y)*(1.-aa(line+.016,p.y)));\n' +
    '      c=mix(c,graphite,1.-aa(line,p.y));\n' +
    '      float side=smoothstep(.55,.8,abs(N.z));\n' +
    '      float u=(p.x+.50)/.32; if(p.z<0.) u=1.-u;\n' +
    '      c=mix(c,graphite,mark(vec2(u,1.-(p.y-.245)/.16))*side);\n' +
    '      albedo=c;\n' +
    '    } else if(zone==3){\n' +
    '      float outer=smoothstep(.3,.6,N.z*sign(p.z));\n' +
    '      vec3 c=mix(graphite,uAccent,outer);\n' +
    '      float u=(p.x+2.40)/.40; if(p.z<0.) u=1.-u;\n' +
    '      c=mix(c,vec3(.9),mark(vec2(u,1.-(p.y-.70)/.20))*outer*step(p.x,-1.5));\n' +
    '      albedo=c;\n' +
    '    } else if(zone==4){ albedo=graphite; }\n' +
    '  } else if(type==2){\n' +
    /* 2x2 twill, faded out once a tow is smaller than a pixel. */
    '    vec3 an=abs(N); vec2 q; vec3 t1; vec3 t2;\n' +
    '    if(an.y>an.x&&an.y>an.z){ q=p.xz; t1=vec3(1.,0.,0.); t2=vec3(0.,0.,1.); }\n' +
    '    else if(an.z>an.x){ q=p.xy; t1=vec3(1.,0.,0.); t2=vec3(0.,1.,0.); }\n' +
    '    else { q=p.zy; t1=vec3(0.,0.,1.); t2=vec3(0.,1.,0.); }\n' +
    '    vec2 g=vec2(q.x+q.y,q.x-q.y)*.7071/.008;\n' +
    '    float vis=1.-smoothstep(.4,1.,max(fwidth(g.x),fwidth(g.y)));\n' +
    '    vec2 id=floor(g), f=fract(g)-.5;\n' +
    '    float warp=step(2.,mod(id.x-id.y,4.));\n' +
    '    vec3 ta=normalize(t1+t2), tb=normalize(t1-t2);\n' +
    '    Nb=normalize(N+vis*.34*(warp>.5?ta*f.x:tb*f.y)*2.);\n' +
    '    albedo*=1.+vis*(warp>.5?.9:-.3);\n' +
    '    rough+=vis*(warp>.5?-.05:.07); f0d=vec3(.065);\n' +
    '  } else if(type==3){\n' +
    '    float side=smoothstep(.9,.985,abs(vUV.y)); float r=vUV.x; float w=fwidth(r)+1e-5;\n' +
    '    float band=side*(smoothstep(.279-w,.279+w,r)-smoothstep(.293-w,.293+w,r));\n' +
    '    float hair=side*(smoothstep(.312-w,.312+w,r)-smoothstep(.3155-w,.3155+w,r));\n' +
    '    albedo=mix(albedo,uAccent*.9+.02,band*step(0.,vUV.y)); albedo=mix(albedo,vec3(.16),hair*.8);\n' +
    '    rough=mix(.80,.58,side);\n' +
    '  } else if(type==4){\n' +
    '    rough+=.08*sin(vUV.x*1500.); albedo*=.8+.2*sin(vUV.x*700.);\n' +
    '  } else if(type==5){ f0d=vec3(.07,.08,.11); albedo=vec3(.003);\n' +
    '  } else if(type==6){ emit=albedo*uExposure*7.+albedo*albedo*2.; albedo=vec3(.02);\n' +
    '  } else if(type==7){ albedo=uAccent; }\n' +
    '  float nv=clamp(dot(N,V),.02,1.);\n' +
    '  float sky=uMirror<0.?1.:skyVis(vPos,N);\n' +
    '  vec2 guv=(vPos.xz-uRect.xy)*uRect.zw;\n' +
    '  float gnd=texture(uGround,guv).g*exp(-vPos.y*1.6);\n' +
    '  vec3 Ns=uStudio*Nb; vec3 R=reflect(-V,Nb); vec3 Rs=uStudio*R;\n' +
    '  vec3 f0=mix(f0d,albedo,metal);\n' +
    '  float room=mix(1.,.34+.66*smoothstep(0.,.5,vPos.y),1.-smoothstep(0.,.45,abs(Rs.y)));\n' +
    '  float so=clamp(ao*(.35+.65*sky)+.25*metal,0.,1.);\n' +
    '  vec3 col=albedo*(1.-metal)*irradiance(Ns,sky,gnd)*ao;\n' +
    '  col+=studio(Rs,rough,sky,gnd)*envBRDF(f0,rough,nv)*so*room;\n' +
    '  if(coat>0.){ float fc=(.04+.96*pow(1.-nv,5.))*coat; vec3 Rc=uStudio*reflect(-V,N);\n' +
    '    col=col*(1.-fc)+studio(Rc,.045,sky,gnd)*fc*mix(.5,1.,ao)*room*(type==1?2.2:1.); }\n' +
    '  col+=emit;\n' +
    '  col+=uSel*pow(1.-nv,3.)*uAccent*.9;\n' +
    '  col=pow(aces(col*uExposure),vec3(1./2.2));\n' +
    '  float l=dot(col,vec3(.2126,.7152,.0722));\n' +
    '  col=mix(col,mix(vec3(l),uPage,.5),uDim*.5);\n' +
    '  if(uMirror<0.){ vec2 s=gl_FragCoord.xy/uView;\n' +
    '    float a=uReflect*exp(-vPos.y*4.6)*(1.-.5*uDim)*smoothstep(0.,.14,s.y)*smoothstep(0.,.1,min(s.x,1.-s.x)); frag=vec4(col*a,a); }\n' +
    '  else frag=vec4(col,1.);\n' +
    '}';

  var VS_FLOOR = '#version 300 es\n' +
    'layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec4 uArea; out vec3 vW; out vec2 vQ;\n' +
    'void main(){ vQ=aPos; vW=vec3(uArea.x+aPos.x*uArea.z,0.,uArea.y+aPos.y*uArea.w); gl_Position=uVP*vec4(vW,1.); }';
  var FS_FLOOR = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec3 vW; in vec2 vQ; uniform sampler2D uHi; uniform sampler2D uLo; uniform sampler2D uMid; uniform vec4 uRect;\n' +
    'uniform vec3 uShadowC; uniform vec4 uPool; uniform float uShadowK; uniform vec2 uView; out vec4 frag;\n' +
    'void main(){ vec2 uv=(vW.xz-uRect.xy)*uRect.zw;\n' +
    '  float contact=texture(uHi,uv).r; float mid=texture(uMid,uv).g; float wide=texture(uLo,uv).g;\n' +
    '  float sh=1.-(1.-contact*.75)*(1.-smoothstep(0.,.7,mid)*.55)*(1.-smoothstep(0.,.5,wide)*.62);\n' +
    '  float fade=1.-smoothstep(.62,1.,length(vQ));\n' +
    '  float a=sh*uShadowK*fade;\n' +
    '  vec4 pool=uPool*exp(-dot(vQ,vQ)*9.)*(1.-a);\n' +
    '  vec2 s=gl_FragCoord.xy/uView; vec2 e=smoothstep(vec2(0.),vec2(.16,.12),min(s,1.-s));\n' +
    '  frag=(vec4(uShadowC*a,a)+pool)*e.x*e.y; }';

  var VS_DEPTH = '#version 300 es\n' +
    'layout(location=0) in vec3 aPos; uniform mat4 uVP; uniform vec3 uOffset; out float vY;\n' +
    'void main(){ vec3 p=aPos+uOffset; vY=p.y; gl_Position=uVP*vec4(p,1.); }';
  var FS_DEPTH = '#version 300 es\n' +
    'precision highp float; in float vY; out vec4 frag;\n' +
    'void main(){ frag=vec4(exp(-vY*9.),exp(-vY*1.15),0.,1.); }';
  var VS_BLIT = '#version 300 es\n' +
    'out vec2 vUV; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUV=p; gl_Position=vec4(p*2.-1.,0.,1.); }';
  var FS_BLUR = '#version 300 es\n' +
    'precision highp float; in vec2 vUV; uniform sampler2D uTex; uniform vec2 uStep; out vec4 frag;\n' +
    'void main(){ vec4 s=texture(uTex,vUV)*.227027;\n' +
    '  s+=(texture(uTex,vUV+uStep*1.3846)+texture(uTex,vUV-uStep*1.3846))*.316216;\n' +
    '  s+=(texture(uTex,vUV+uStep*3.2308)+texture(uTex,vUV-uStep*3.2308))*.070270; frag=s; }';

  var THEMES = {
    light: {
      page: [.914, .937, .969], accent: [.012, .088, .56], exposure: 1.0,
      floorC: [.50, .52, .56], horizon: [.86, .88, .93], zenith: [.20, .22, .27],
      keyC: [4.0, 4.0, 4.0], backC: [1.7, 1.75, 1.9], stripC: [2.0, 2.1, 2.3], keyBox: [0, .12, 1.8, .46],
      ambLo: [.11, .12, .15], ambHi: [.35, .37, .41], keyE: [.94, .935, .91], backE: [.18, .19, .22], stripE: [.15, .165, .20],
      shadowC: [.03, .05, .09], shadowK: .8, pool: [.030, .035, .043, .07], reflect: .10
    },
    dark: {
      page: [.02, .02, .024], accent: [.10, .42, 1.0], exposure: 1.0,
      floorC: [.010, .012, .016], horizon: [.07, .085, .11], zenith: [.008, .010, .014],
      keyC: [4.2, 4.3, 4.5], backC: [3.3, 3.5, 3.9], stripC: [3.4, 3.7, 4.3], keyBox: [0, .2, 1.9, .42],
      ambLo: [.014, .016, .022], ambHi: [.085, .095, .115], keyE: [.92, .93, .97], backE: [.30, .33, .40], stripE: [.26, .29, .36],
      shadowC: [0, 0, 0], shadowK: .85, pool: [.050, .064, .086, .03], reflect: .26
    }
  };

  function Engine(canvas, built) {
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'default' });
    if (!gl) throw new Error('WebGL 2 unavailable');
    var garbage = { programs: [], buffers: [], textures: [], fbos: [], rbos: [] };

    function program(vs, fs, names) {
      var p = gl.createProgram();
      garbage.programs.push(p);
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var sh = gl.createShader(s[0]);
        gl.shaderSource(sh, s[1]);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
        gl.deleteShader(sh);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
      var u = { program: p };
      names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
      return u;
    }
    function texture(w, h, internal, format, type, filter, mip) {
      var t = gl.createTexture();
      garbage.textures.push(t);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function target(color, depthTex, w, h) {
      var f = gl.createFramebuffer();
      garbage.fbos.push(f);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      if (color) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
      else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
      if (depthTex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
      else if (w) {
        var rb = gl.createRenderbuffer();
        garbage.rbos.push(rb);
        gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer incomplete');
      return f;
    }

    var main, floor, depth, blur, vao, quadVao, tex = {}, fbo = {}, nodes, nodeIndex = {};
    try {
      main = program(VS_MAIN, FS_MAIN, ['uVP', 'uOffset', 'uMirror', 'uEye', 'uStudio', 'uTop', 'uGround', 'uDecal', 'uRect', 'uAccent', 'uPage',
        'uDim', 'uSel', 'uReflect', 'uExposure', 'uTopH', 'uFloorC', 'uHorizon', 'uZenith', 'uKeyC', 'uBackC', 'uStripC', 'uAmbLo', 'uAmbHi',
        'uKeyE', 'uBackE', 'uStripE', 'uKeyBox', 'uView']);
      floor = program(VS_FLOOR, FS_FLOOR, ['uVP', 'uArea', 'uHi', 'uLo', 'uMid', 'uRect', 'uShadowC', 'uPool', 'uShadowK', 'uView']);
      depth = program(VS_DEPTH, FS_DEPTH, ['uVP', 'uOffset']);
      blur = program(VS_BLIT, FS_BLUR, ['uTex', 'uStep']);

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      var fb = gl.createBuffer(), bb = gl.createBuffer(), ib = gl.createBuffer();
      garbage.buffers.push(fb, bb, ib);
      gl.bindBuffer(gl.ARRAY_BUFFER, fb);
      gl.bufferData(gl.ARRAY_BUFFER, built.floats, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.bindBuffer(gl.ARRAY_BUFFER, bb);
      gl.bufferData(gl.ARRAY_BUFFER, built.bytes, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 8, 0);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 8, 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, built.indices, gl.STATIC_DRAW);

      quadVao = gl.createVertexArray();
      gl.bindVertexArray(quadVao);
      var qb = gl.createBuffer();
      garbage.buffers.push(qb);
      gl.bindBuffer(gl.ARRAY_BUFFER, qb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      tex.raw = texture(OCC.px, OCC.py, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, true);
      tex.hiA = texture(OCC.px, OCC.py, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      tex.hi = texture(OCC.px, OCC.py, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      tex.loA = texture(OCC.lx, OCC.ly, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      tex.lo = texture(OCC.lx, OCC.ly, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      tex.mid = texture(OCC.lx, OCC.ly, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
      tex.top = texture(OCC.px, OCC.py, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
      fbo.raw = target(tex.raw, null, OCC.px, OCC.py);
      fbo.hiA = target(tex.hiA);
      fbo.hi = target(tex.hi);
      fbo.loA = target(tex.loA);
      fbo.lo = target(tex.lo);
      fbo.mid = target(tex.mid);
      fbo.top = target(null, tex.top);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      /* "CK" mark, drawn with strokes so it does not depend on a web font. */
      var dc = document.createElement('canvas');
      dc.width = 512; dc.height = 256;
      var cx = dc.getContext('2d');
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 512, 256);
      cx.setTransform(1, 0, -.22, 1, 40, 0);
      cx.strokeStyle = '#fff'; cx.lineWidth = 46; cx.lineCap = 'butt'; cx.lineJoin = 'miter';
      cx.beginPath(); cx.arc(140, 128, 82, .26 * PI, 1.74 * PI); cx.stroke();
      cx.beginPath(); cx.moveTo(296, 23); cx.lineTo(296, 233); cx.stroke();
      cx.beginPath(); cx.moveTo(432, 23); cx.lineTo(318, 140); cx.stroke();
      cx.beginPath(); cx.moveTo(350, 118); cx.lineTo(440, 233); cx.stroke();
      tex.decal = gl.createTexture();
      garbage.textures.push(tex.decal);
      gl.bindTexture(gl.TEXTURE_2D, tex.decal);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dc);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (gl.getError() !== gl.NO_ERROR) throw new Error('Car resources unavailable');
    } catch (error) {
      dispose();
      throw error;
    }

    nodes = NODES.map(function (n, i) {
      nodeIndex[n[0]] = i;
      return { name: n[0], group: n[1], travel: n[2], delay: n[3], range: built.ranges[n[0]], bounds: built.bounds[n[0]], offset: [0, 0, 0], dim: 0, sel: 0 };
    });

    /* World (x, z) to texture, height to depth. */
    function planMatrix(fromAbove) {
      var s = fromAbove ? -1 : 1;
      return [2 / OCC.w, 0, 0, 0, 0, 0, s * 2 / OCC.top, 0, 0, 2 / OCC.d, 0, 0, -2 * OCC.x0 / OCC.w - 1, -2 * OCC.z0 / OCC.d - 1, -s, 1];
    }
    function drawNodes(u, each) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        gl.uniform3fv(u.uOffset, n.offset);
        if (each) each(n);
        gl.drawElements(gl.TRIANGLES, n.range.count, gl.UNSIGNED_INT, n.range.start * 4);
      }
    }
    function blurPass(src, dst, w, h, sx, sy) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst);
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform2f(blur.uStep, sx, sy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var occlusionKey = '';
    function occlusion() {
      var key = nodes.map(function (n) { return n.offset.join(','); }).join(';');
      if (key === occlusionKey) return;
      occlusionKey = key;
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.bindVertexArray(vao);
      gl.useProgram(depth.program);
      gl.viewport(0, 0, OCC.px, OCC.py);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.raw);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(depth.uVP, false, planMatrix(false));
      drawNodes(depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.top);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(depth.uVP, false, planMatrix(true));
      drawNodes(depth);
      gl.disable(gl.DEPTH_TEST);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex.raw);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(blur.program);
      gl.uniform1i(blur.uTex, 0);
      blurPass(tex.raw, fbo.hiA, OCC.px, OCC.py, 1.6 / OCC.px, 0);
      blurPass(tex.hiA, fbo.hi, OCC.px, OCC.py, 0, 1.6 / OCC.py);
      blurPass(tex.hi, fbo.hiA, OCC.px, OCC.py, 3.1 / OCC.px, 0);
      blurPass(tex.hiA, fbo.hi, OCC.px, OCC.py, 0, 3.1 / OCC.py);
      blurPass(tex.raw, fbo.loA, OCC.lx, OCC.ly, 1.5 / OCC.lx, 0);
      blurPass(tex.loA, fbo.mid, OCC.lx, OCC.ly, 0, 1.5 / OCC.ly);
      blurPass(tex.mid, fbo.loA, OCC.lx, OCC.ly, 3 / OCC.lx, 0);
      blurPass(tex.loA, fbo.lo, OCC.lx, OCC.ly, 0, 3 / OCC.ly);
      blurPass(tex.lo, fbo.loA, OCC.lx, OCC.ly, 5.5 / OCC.lx, 0);
      blurPass(tex.loA, fbo.lo, OCC.lx, OCC.ly, 0, 5.5 / OCC.ly);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    var FOV = 23 * PI / 180, view = null;
    /* Camera on a turntable orbit, framed to the current footprint. */
    function camera(state, aspect) {
      var a = state.yaw * PI / 180, p = state.pitch * PI / 180, k = state.open * state.open * (3 - 2 * state.open);
      var th = Math.tan(FOV / 2), h = [Math.cos(a), 0, Math.sin(a)], target = [lerp(.02, .08, k), lerp(.40, .98, k), 0];
      var out = [Math.cos(p) * h[0], Math.sin(p), Math.cos(p) * h[2]];
      var fwd = vmul(out, -1), right = vnorm(vcross(fwd, [0, 1, 0])), up = vcross(right, fwd);
      /* Every corner of every part asks for a distance; perspective makes the near
         ones ask for more. A floor on it stops front views from closing in. */
      var margin = 1.04, dist = (lerp(.98, 1.45, k) + lerp(2.56, 3.37, k) / (th * aspect) * margin) * .74, i, c;
      for (i = 0; i < nodes.length; i++) for (c = 0; c < 8; c++) {
        var n = nodes[i], lo = n.bounds.lo, hi = n.bounds.hi;
        var v = [(c & 1 ? hi[0] : lo[0]) + n.offset[0] - target[0], (c & 2 ? hi[1] : lo[1]) + n.offset[1] - target[1], (c & 4 ? hi[2] : lo[2]) + n.offset[2]];
        dist = Math.max(dist, vdot(v, out) + Math.max(Math.abs(vdot(v, right)) / (th * aspect), Math.abs(vdot(v, up)) / th) * margin);
      }
      dist *= state.zoom || 1;
      var eye = vadd(target, vmul(out, dist));
      var vp = mMul(mPersp(FOV, aspect, Math.max(.5, dist - 6), dist + 9), mLook(eye, target, [0, 1, 0]));
      return {
        vp: vp, eye: eye, fwd: fwd, right: right, up: up, aspect: aspect, tan: th,
        studio: [h[2], 0, h[0], 0, 1, 0, -h[0], 0, h[2]], side: h[2]
      };
    }

    function draw(state) {
      var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, T = THEMES[state.dark ? 'dark' : 'light'], i;
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i], local = clamp((state.open - n.delay * .9) / (1 - .36 * .9), 0, 1);
        local = local < .5 ? 4 * local * local * local : 1 - Math.pow(-2 * local + 2, 3) / 2;
        n.offset[0] = n.travel[0] * local; n.offset[1] = n.travel[1] * local; n.offset[2] = n.travel[2] * local;
        n.dim = state.dim ? state.dim[n.group] || 0 : 0;
        n.sel = state.sel ? state.sel[n.group] || 0 : 0;
      }
      occlusion();
      view = camera(state, w / h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(main.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.top);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.lo);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.decal);
      gl.uniform1i(main.uTop, 0); gl.uniform1i(main.uGround, 1); gl.uniform1i(main.uDecal, 2);
      gl.uniformMatrix4fv(main.uVP, false, view.vp);
      gl.uniformMatrix3fv(main.uStudio, false, view.studio);
      gl.uniform4f(main.uRect, OCC.x0, OCC.z0, 1 / OCC.w, 1 / OCC.d);
      gl.uniform1f(main.uTopH, OCC.top);
      gl.uniform3fv(main.uAccent, T.accent); gl.uniform3fv(main.uPage, state.page || T.page);
      gl.uniform1f(main.uExposure, T.exposure); gl.uniform1f(main.uReflect, T.reflect);
      gl.uniform3fv(main.uFloorC, T.floorC); gl.uniform3fv(main.uHorizon, T.horizon); gl.uniform3fv(main.uZenith, T.zenith);
      gl.uniform3fv(main.uKeyC, T.keyC); gl.uniform3fv(main.uBackC, T.backC); gl.uniform3fv(main.uStripC, T.stripC);
      gl.uniform3fv(main.uAmbLo, T.ambLo); gl.uniform3fv(main.uAmbHi, T.ambHi);
      gl.uniform3fv(main.uKeyE, T.keyE); gl.uniform3fv(main.uBackE, T.backE); gl.uniform3fv(main.uStripE, T.stripE);
      gl.uniform4fv(main.uKeyBox, T.keyBox);
      gl.uniform2f(main.uView, w, h);
      var shade = function (n) { gl.uniform1f(main.uDim, n.dim); gl.uniform1f(main.uSel, n.sel); };

      /* Ground: shadow and, in the dark studio, a pool of light. */
      gl.useProgram(floor.program);
      gl.bindVertexArray(quadVao);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.hi);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.lo);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.mid);
      gl.uniform1i(floor.uHi, 0); gl.uniform1i(floor.uLo, 1); gl.uniform1i(floor.uMid, 2);
      gl.uniformMatrix4fv(floor.uVP, false, view.vp);
      gl.uniform4f(floor.uArea, 0, 0, 5.4, 5.4);
      gl.uniform2f(floor.uView, w, h);
      gl.uniform4f(floor.uRect, OCC.x0, OCC.z0, 1 / OCC.w, 1 / OCC.d);
      gl.uniform3fv(floor.uShadowC, T.shadowC); gl.uniform4fv(floor.uPool, T.pool); gl.uniform1f(floor.uShadowK, T.shadowK);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);

      gl.useProgram(main.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.top);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.decal);
      if (state.reflect !== false) {
        /* Mirror image over the ground, nearest surface first where it overlaps. */
        gl.uniform1f(main.uMirror, -1);
        gl.uniform3f(main.uEye, view.eye[0], -view.eye[1], view.eye[2]);
        drawNodes(main, shade);
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      gl.disable(gl.BLEND);
      gl.uniform1f(main.uMirror, 1);
      gl.uniform3fv(main.uEye, view.eye);
      drawNodes(main, shade);
      gl.bindVertexArray(null);
    }

    /* Assembled-space point on a node to canvas fractions (0 to 1). */
    function project(name, p) {
      if (!view) return null;
      var n = nodes[nodeIndex[name]], x = p[0] + n.offset[0], y = p[1] + n.offset[1], z = p[2] + n.offset[2], m = view.vp;
      var w = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (w <= 0) return null;
      return [.5 + .5 * (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, .5 - .5 * (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
    }
    /* Nearest part group under a canvas point (fractions). 0 is chassis, -1 nothing. */
    function pick(fx, fy) {
      if (!view) return -1;
      var nx = fx * 2 - 1, ny = 1 - fy * 2, o = view.eye, best = 1e9, hit = -1, i, k;
      var d = vnorm(vadd(view.fwd, vadd(vmul(view.right, nx * view.tan * view.aspect), vmul(view.up, ny * view.tan))));
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i], pad = n.group && (n.bounds.hi[0] - n.bounds.lo[0]) < .4 ? .05 : .01, t0 = 0, t1 = 1e9;
        for (k = 0; k < 3; k++) {
          var lo = n.bounds.lo[k] + n.offset[k] - pad, hi = n.bounds.hi[k] + n.offset[k] + pad;
          if (Math.abs(d[k]) < 1e-7) { if (o[k] < lo || o[k] > hi) { t0 = 1e9; break; } continue; }
          var a = (lo - o[k]) / d[k], b = (hi - o[k]) / d[k];
          t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
        }
        if (t0 > t1) continue;
        /* Chassis boxes are loose, so a part in front or just behind wins. */
        var rank = n.group ? t0 : t0 + 1.2;
        if (rank < best) { best = rank; hit = n.group; }
      }
      return hit;
    }
    function dispose() {
      garbage.programs.forEach(function (p) { gl.deleteProgram(p); });
      garbage.buffers.forEach(function (b) { gl.deleteBuffer(b); });
      garbage.textures.forEach(function (t) { gl.deleteTexture(t); });
      garbage.fbos.forEach(function (f) { gl.deleteFramebuffer(f); });
      garbage.rbos.forEach(function (r) { gl.deleteRenderbuffer(r); });
      if (vao) gl.deleteVertexArray(vao);
      if (quadVao) gl.deleteVertexArray(quadVao);
    }
    return {
      gl: gl, draw: draw, project: project, pick: pick, dispose: dispose,
      side: function () { return view ? view.side : 0; },
      triangles: built.triangles, vertices: built.vertices, calls: nodes.length * 2 + 1
    };
  }

  /* ----------------------------------------------------------------- component */
  var HOME_YAW = -50, OPEN_MS = 1250, CLOSE_MS = 950, IDLE_RATE = 6.5, IDLE_AFTER = 5200;
  var instances = [];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function icon(d, cls) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }
  var TOKENS = /(#.*$)|("[^"\n]*"|'[^'\n]*')|\b(class|def|return|if|else|import|from|for|in)\b|\b(\d+(?:\.\d+)?)\b|(--[a-z-]+)/gm;
  function highlight(box, code) {
    var last = 0, m;
    TOKENS.lastIndex = 0;
    while ((m = TOKENS.exec(code))) {
      if (m.index > last) box.appendChild(document.createTextNode(code.slice(last, m.index)));
      box.appendChild(el('span', m[1] ? 'car-tc' : m[2] ? 'car-ts' : m[3] ? 'car-tk' : m[4] ? 'car-tn' : 'car-tf', m[0]));
      last = m.index + m[0].length;
    }
    if (last < code.length) box.appendChild(document.createTextNode(code.slice(last)));
  }
  function fxOff() {
    var h = document.documentElement;
    if (h.hasAttribute('data-fx-off') || h.hasAttribute('data-depth-off')) return true;
    try { return localStorage.fx === 'off' || localStorage.depth === 'off'; } catch (_) { return false; }
  }

  function mount(root) {
    if (!root) return null;
    if (root.__ckCar) return root.__ckCar;
    var stage = root.querySelector('.car-stage'), art = root.querySelector('.car-art');
    if (!stage || !art) return null;
    var view = root.querySelector('.car-view') || root, info = root.querySelector('.car-info') || root;
    var list = root.querySelector('.car-parts'), note = root.querySelector('.car-note');
    var events = new AbortController();
    function on(node, type, fn, opts) {
      var o = { signal: events.signal };
      if (opts) for (var k in opts) o[k] = opts[k];
      node.addEventListener(type, fn, o);
    }
    var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
    var mqPlain = matchMedia('(forced-colors: active), (prefers-contrast: more)');
    function calm() { return mqReduce.matches || fxOff(); }

    var lens = 'rl', open = false, sel = 0, T = 0, yaw = HOME_YAW, yawTo = HOME_YAW;
    var dims = [0, 0, 0, 0, 0, 0, 0, 0, 0], sels = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var engine = null, canvas = null, built = null, failed = false, lost = false, visible = false, booting = false, stopped = false;
    var lastTouch = -1e9, drag = null, raf = 0, last = 0, hover = -2, bootTimer = 0;
    var quality = 0, span = 0, frames = 0, draws = 0, buildMs = 0, drawMs = 0, idleTimer = 0, asked = false;

    /* ---- controls built here; the static markup stays readable without script */
    var bar = el('div', 'car-bar');
    var hint = el('p', 'car-hint', '');
    var toggle = el('button', 'car-toggle');
    toggle.type = 'button';
    toggle.appendChild(icon('M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5'));
    var toggleText = el('span', '', 'Open the code');
    toggle.appendChild(toggleText);
    bar.appendChild(hint);
    bar.appendChild(toggle);
    stage.insertAdjacentElement('afterend', bar);

    var pinLayer = el('div', 'car-pins');
    pinLayer.hidden = true;
    var lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    lines.setAttribute('aria-hidden', 'true');
    lines.setAttribute('class', 'car-lines');
    pinLayer.appendChild(lines);
    stage.appendChild(pinLayer);
    var status = el('p', 'car-sr');
    status.setAttribute('role', 'status');
    root.appendChild(status);

    if (!list) { list = el('ol', 'car-parts'); info.insertBefore(list, info.firstChild); }
    list.textContent = '';
    list.setAttribute('aria-label', 'Parts');
    var chips = [], pins = [], leaders = [];
    PARTS.forEach(function (part, i) {
      var li = el('li'), chip = el('button', 'car-chip');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', 'false');
      chip.setAttribute('aria-label', (i + 1) + '. ' + part.part + ', ' + part.stage);
      chip.title = part.part;
      chip.tabIndex = i ? -1 : 0;
      chip.appendChild(el('b', '', String(i + 1)));
      chip.appendChild(el('span', '', part.stage));
      li.appendChild(chip);
      list.appendChild(li);
      chips.push(chip);
      on(chip, 'click', function () { select(sel === i + 1 ? 0 : i + 1, true); });

      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      lines.appendChild(line);
      leaders.push(line);
      var pin = el('button', 'car-pin', String(i + 1));
      pin.type = 'button';
      pin.setAttribute('aria-pressed', 'false');
      pin.setAttribute('aria-label', (i + 1) + '. ' + part.part + ', ' + part.stage);
      pin.title = part.part;
      pinLayer.appendChild(pin);
      pins.push(pin);
      on(pin, 'click', function () { select(sel === i + 1 ? 0 : i + 1, true); });
    });
    function rove(group) {
      return function (e) {
        var i = group.indexOf(e.target), n = group.length, to = -1;
        if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = (i + n - 1) % n;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = n - 1;
        else if (e.key === 'Escape' && sel) { e.preventDefault(); select(0, true); return; }
        if (to < 0) return;
        e.preventDefault();
        group[to].focus();
        select(to + 1, true);
      };
    }
    on(list, 'keydown', rove(chips));
    on(pinLayer, 'keydown', rove(pins));

    var lensBox = el('div', 'car-lens');
    lensBox.setAttribute('role', 'group');
    lensBox.setAttribute('aria-label', 'Lens');
    var lensButtons = {};
    ['rl', 'llm'].forEach(function (id) {
      var b = el('button', '', LENSES[id].tab);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === lens));
      lensButtons[id] = b;
      lensBox.appendChild(b);
      on(b, 'click', function () { setLens(id); });
    });
    var panel = el('div', 'car-panel');
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'Code architecture');
    var loop = el('ol', 'car-loop');
    loop.setAttribute('aria-label', 'Control loop');
    var loopItems = LOOP.map(function (step) {
      var li = el('li', step.id === 'train' ? 'car-loop-back' : '', step.label);
      loop.appendChild(li);
      return li;
    });
    var head = el('div', 'car-lenshead'), body = el('div', 'car-body'), foot = el('div', 'car-foot');
    var prev = el('button', 'car-step'), next = el('button', 'car-step'), count = el('span', 'car-count'), all = el('button', 'car-all', 'Overview');
    prev.type = next.type = all.type = 'button';
    prev.setAttribute('aria-label', 'Previous part');
    next.setAttribute('aria-label', 'Next part');
    prev.appendChild(icon('M15 5 8 12l7 7'));
    next.appendChild(icon('M9 5l7 7-7 7'));
    foot.appendChild(prev); foot.appendChild(count); foot.appendChild(next); foot.appendChild(all);
    panel.appendChild(loop); panel.appendChild(head); panel.appendChild(body); panel.appendChild(foot);
    list.insertAdjacentElement('afterend', lensBox);
    lensBox.insertAdjacentElement('afterend', panel);
    on(prev, 'click', function () { select(sel > 1 ? sel - 1 : PARTS.length, true); });
    on(next, 'click', function () { select(sel < PARTS.length ? sel + 1 : 1, true); });
    on(all, 'click', function () { select(0, true); });
    var more = root.querySelector('[data-car-link="project"]');
    if (more) more.href = new URL('senior-project.html', SITE).href;

    /* ------------------------------------------------------------ the panel */
    function fileLine(part, tag) {
      var p = el(tag || 'p', 'car-file'), rl = part.rl;
      if (rl.file) p.appendChild(el('code', '', rl.file));
      if (rl.file && rl.what) p.appendChild(document.createTextNode(' · '));
      if (rl.what) p.appendChild(el('span', '', rl.what));
      return p;
    }
    function renderHead() {
      head.textContent = '';
      if (lens === 'rl') {
        var dl = el('dl', 'car-kpis');
        HEADLINE.forEach(function (k) {
          var d = el('div'), dd = el('dd', '', k.value);
          if (k.unit) dd.appendChild(el('span', '', ' ' + k.unit));
          d.appendChild(el('dt', '', k.label));
          d.appendChild(dd);
          dl.appendChild(d);
        });
        head.appendChild(dl);
      } else {
        var h = el('p', 'car-analogy');
        h.appendChild(el('strong', '', LENSES.llm.title));
        h.appendChild(el('span', 'car-tag', 'Analogy'));
        head.appendChild(h);
      }
    }
    function renderBody() {
      var part = sel ? PARTS[sel - 1] : null;
      body.textContent = '';
      loopItems.forEach(function (li, i) {
        var lit = !!part && LOOP[i].id === part.loop;
        li.classList.toggle('is-on', lit);
        if (lit) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      foot.hidden = !part;
      if (!part) {
        var L = LENSES[lens];
        if (lens === 'rl') {
          body.appendChild(el('h3', 'car-title', L.title));
          var stack = el('ul', 'car-stack');
          L.stack.forEach(function (s) { stack.appendChild(el('li', '', s)); });
          body.appendChild(stack);
        } else body.appendChild(el('p', 'car-text', L.text));
        var table = el('ol', 'car-map');
        PARTS.forEach(function (p, i) {
          var li = el('li'), b = el('button');
          b.type = 'button';
          b.appendChild(el('b', '', String(i + 1)));
          b.appendChild(el('span', 'car-map-stage', p.stage));
          if (lens === 'rl') b.appendChild(fileLine(p, 'span'));
          else b.appendChild(el('span', 'car-map-now', p.llm.title));
          li.appendChild(b);
          table.appendChild(li);
          on(b, 'click', function () { select(i + 1, true); chips[i].focus({ preventScroll: true }); });
        });
        body.appendChild(table);
        return;
      }
      var top = el('div', 'car-parthead');
      top.appendChild(el('b', 'car-num', String(sel)));
      top.appendChild(el('h3', 'car-title', part.part));
      top.appendChild(el('span', 'car-stagetag', part.stage));
      body.appendChild(top);
      if (lens === 'rl') {
        body.appendChild(fileLine(part));
        var facts = el('ul', 'car-facts');
        part.rl.facts.forEach(function (f) { facts.appendChild(el('li', '', f)); });
        body.appendChild(facts);
        var pre = el('pre', 'car-code'), code = el('code');
        pre.tabIndex = 0;
        pre.setAttribute('role', 'region');
        pre.setAttribute('aria-label', (part.rl.lang === 'shell' ? 'Shell' : 'Python') + ' excerpt');
        pre.dataset.lang = part.rl.lang;
        highlight(code, part.rl.code);
        pre.appendChild(code);
        body.appendChild(pre);
      } else {
        body.appendChild(el('p', 'car-now', part.llm.title));
        body.appendChild(el('p', 'car-text', part.llm.text));
        var map = el('div', 'car-then');
        var a = el('p');
        a.appendChild(el('span', 'car-year', '2022'));
        var then = fileLine(part);
        while (then.firstChild) a.appendChild(then.firstChild);
        var b2 = el('p');
        b2.appendChild(el('span', 'car-year', '2026'));
        b2.appendChild(el('span', '', part.llm.title));
        map.appendChild(a);
        map.appendChild(icon('M5 12h14m-6-6 6 6-6 6', 'car-arrow'));
        map.appendChild(b2);
        body.appendChild(map);
      }
      count.textContent = sel + ' / ' + PARTS.length;
    }
    function renderState() {
      root.classList.toggle('is-open', open);
      root.dataset.lens = lens;
      toggleText.textContent = open ? 'Close' : 'Open the code';
      toggle.hidden = failed || mqPlain.matches || typeof WebGL2RenderingContext === 'undefined';
      chips.forEach(function (c, i) {
        c.setAttribute('aria-pressed', String(sel === i + 1));
        c.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      pins.forEach(function (p, i) {
        p.setAttribute('aria-pressed', String(sel === i + 1));
        p.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      hint.textContent = !engine ? (failed || mqPlain.matches ? 'Still image. Use the parts list.' : '') :
        open ? 'Select a numbered part' : 'Drag to rotate';
    }

    /* ------------------------------------------------------------- actions */
    function touch() { lastTouch = performance.now(); }
    function setOpen(value, quiet) {
      if (open === value) return;
      open = value;
      if (!open) sel = 0;
      touch();
      if (calm() || !engine) T = open ? 1 : 0;
      if (!quiet) status.textContent = open ? 'Code view open. Eight numbered parts.' : 'Car assembled.';
      renderState();
      renderBody();
      if (open && !engine) wake();
      schedule();
    }
    function select(n, user) {
      sel = n;
      if (user) touch();
      if (n && !open) setOpen(true, true);
      if (n) {
        var p = PARTS[n - 1];
        status.textContent = 'Part ' + n + ' of ' + PARTS.length + '. ' + p.part + '. ' + p.stage + '.';
        var chip = chips[n - 1];
        if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: chip.parentNode.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
      } else if (user) status.textContent = 'Overview.';
      renderState();
      renderBody();
      schedule();
    }
    function setLens(id) {
      if (!LENSES[id] || id === lens) return;
      lens = id;
      for (var k in lensButtons) lensButtons[k].setAttribute('aria-pressed', String(k === lens));
      renderState();
      renderHead();
      renderBody();
    }
    on(toggle, 'click', function () { setOpen(!open); });

    /* ------------------------------------------------------------- engine */
    function dark() { return document.documentElement.dataset.theme === 'dark'; }
    function pageColour() {
      var n = root;
      while (n && n.nodeType === 1) {
        var m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(n).backgroundColor || '');
        if (m) {
          var v = m[1].split(/[\s,\/]+/).map(parseFloat);
          if (v.length < 4 || v[3] > .6) return [v[0] / 255, v[1] / 255, v[2] / 255];
        }
        n = n.parentElement;
      }
      return null;
    }
    var page = null;
    function allowed() { return !stopped && !failed && !lost && !mqPlain.matches && typeof WebGL2RenderingContext !== 'undefined'; }
    function active() { return allowed() && visible && !document.hidden; }
    function size() {
      if (!canvas) return;
      var w = art.clientWidth, h = art.clientHeight;
      if (!w || !h) return;
      var moving = raf && last, dpr = Math.min(window.devicePixelRatio || 1, 2) * (moving ? [1, .8, .64][quality] : 1);
      var bw = Math.max(2, Math.round(w * dpr)), bh = Math.max(2, Math.round(h * dpr));
      if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    }
    function boot() {
      bootTimer = 0;
      if (engine || booting || !active()) return;
      booting = true;
      try {
        var t0 = performance.now();
        built = built || buildCar();
        buildMs = performance.now() - t0;
        if (!canvas) {
          canvas = el('canvas');
          canvas.setAttribute('aria-hidden', 'true');
          on(canvas, 'webglcontextlost', function (e) {
            e.preventDefault();
            lost = true; engine = null;
            art.classList.remove('is-live');
            slider(false);
            renderState();
          });
          on(canvas, 'webglcontextrestored', function () { lost = false; wake(true); });
          art.appendChild(canvas);
        }
        size();
        engine = Engine(canvas, built);
        page = pageColour();
        slider(true);
      } catch (error) {
        failed = true;
        engine = null;
        if (canvas) { canvas.remove(); canvas = null; }
        if (window.console && console.info) console.info('Car study: 3D view unavailable, showing the still image.');
      }
      booting = false;
      renderState();
      schedule();
    }
    function wake(auto) {
      if (engine) { schedule(); return; }
      if (!auto) asked = true;
      /* Small devices keep the still image until the visitor asks for the model. */
      if (!asked && navigator.deviceMemory && navigator.deviceMemory <= 2) return;
      if (!active() || bootTimer || booting) return;
      bootTimer = window.requestIdleCallback ? requestIdleCallback(boot, { timeout: 900 }) : setTimeout(boot, 120);
    }
    function slider(live) {
      if (live) {
        art.setAttribute('role', 'slider');
        art.tabIndex = 0;
        art.setAttribute('aria-label', 'Rotate the car. Drag sideways or use the arrow keys. Enter opens or closes the code view.');
        art.setAttribute('aria-valuemin', '0');
        art.setAttribute('aria-valuemax', '359');
        describe();
      } else ['role', 'tabindex', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].forEach(function (a) { art.removeAttribute(a); });
    }
    var described = -1;
    function describe() {
      var deg = ((Math.round(yawTo - HOME_YAW) % 360) + 360) % 360;
      if (deg === described) return;
      described = deg;
      art.setAttribute('aria-valuenow', String(deg));
      art.setAttribute('aria-valuetext', deg + ' degrees');
    }
    function state() {
      return { yaw: yaw, pitch: lerp(16.5, 21, T * T * (3 - 2 * T)), open: T, dim: dims, sel: sels, dark: dark(), page: page, reflect: !(last && quality > 1) };
    }
    function placePins() {
      var show = open && T > .55;
      if (pinLayer.hidden === show) pinLayer.hidden = !show;
      if (!show || !engine) return;
      var w = art.clientWidth, h = art.clientHeight, side = sstep(-.3, .3, engine.side()), lift = Math.max(17, Math.min(26, w * .04));
      pinLayer.style.opacity = String(sstep(.6, .95, T));
      for (var i = 0; i < pins.length; i++) {
        var a = ANCHORS[i], p = engine.project(a[0][0], a[0].slice(1));
        if (a[1]) { var q = engine.project(a[1][0], a[1].slice(1)); if (p && q) p = [lerp(p[0], q[0], side), lerp(p[1], q[1], side)]; }
        if (!p) { pins[i].style.visibility = 'hidden'; continue; }
        var x = clamp(p[0] * w, 16, w - 16), y = p[1] * h, py = clamp(y - lift, 16, h - 16);
        pins[i].style.visibility = '';
        pins[i].style.transform = 'translate(' + x.toFixed(1) + 'px,' + py.toFixed(1) + 'px)';
        leaders[i].setAttribute('x1', x.toFixed(1)); leaders[i].setAttribute('y1', (py + 11).toFixed(1));
        leaders[i].setAttribute('x2', (p[0] * w).toFixed(1)); leaders[i].setAttribute('y2', y.toFixed(1));
        leaders[i].setAttribute('class', sel === i + 1 ? 'is-on' : '');
      }
    }
    function schedule() {
      if (!raf && engine && active()) raf = requestAnimationFrame(frame);
    }
    function frame(now) {
      raf = 0;
      if (!engine || !active()) { last = 0; return; }
      var dt = last ? Math.min(now - last, 100) : 16.7, moving = false, still = calm(), i;
      if (last) {
        span += now - last;
        if (++frames === 24) {
          if (quality < 2 && span / frames > (art.clientWidth < 500 ? 30 : 22)) quality++;
          span = frames = 0;
        }
      }
      var goal = open ? 1 : 0;
      if (T !== goal) {
        T = still ? goal : clamp(T + (open ? dt / OPEN_MS : -dt / CLOSE_MS), 0, 1);
        moving = moving || T !== goal;
      }
      if (yaw !== yawTo) {
        yaw = still && !drag ? yawTo : yaw + (yawTo - yaw) * (1 - Math.exp(-dt / (drag ? 34 : 90)));
        if (Math.abs(yaw - yawTo) < .03) yaw = yawTo;
        moving = moving || yaw !== yawTo;
      } else if (!still && !open && !drag && T === 0) {
        /* Turntable: resumes after a quiet spell, never while the code is open. */
        var wait = IDLE_AFTER - (now - lastTouch);
        if (wait <= 0) { yawTo += IDLE_RATE * dt / 1000; yaw = yawTo; moving = true; }
        else if (!idleTimer) idleTimer = setTimeout(function () { idleTimer = 0; schedule(); }, wait + 30);
      }
      for (i = 0; i < 9; i++) {
        var dimTo = sel && i !== sel ? 1 : 0, selTo = sel && i === sel ? 1 : 0, k = still ? 1 : 1 - Math.exp(-dt / 110);
        if (dims[i] !== dimTo) { dims[i] += (dimTo - dims[i]) * k; if (Math.abs(dims[i] - dimTo) < .01) dims[i] = dimTo; else moving = true; }
        if (sels[i] !== selTo) { sels[i] += (selTo - sels[i]) * k; if (Math.abs(sels[i] - selTo) < .01) sels[i] = selTo; else moving = true; }
      }
      last = moving ? now : 0;
      if (moving) raf = requestAnimationFrame(frame);
      size();
      var t0 = performance.now();
      engine.draw(state());
      drawMs = performance.now() - t0;
      draws++;
      if (!art.classList.contains('is-live')) art.classList.add('is-live');
      placePins();
      describe();
    }

    /* ------------------------------------------------------------- pointer */
    function fractions(e) {
      var r = art.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    }
    function turn(to) {
      touch();
      yawTo = to;
      if (engine) schedule(); else wake();
    }
    on(art, 'pointerdown', function (e) {
      if (!engine) { wake(); return; }
      if (!e.isPrimary || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawTo, moved: false, width: art.clientWidth || 1 };
      try { art.setPointerCapture(e.pointerId); } catch (_) {}
    });
    on(art, 'pointermove', function (e) {
      if (!engine || !e.isPrimary) return;
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        drag.moved = true;
        art.classList.add('is-dragging');
        turn(drag.yaw + dx * 250 / drag.width);
      } else if (e.pointerType === 'mouse' && !e.buttons) {
        var f = fractions(e), hit = engine.pick(f[0], f[1]), want = open ? (hit > 0 ? 1 : 0) : (hit >= 0 ? 1 : 0);
        if (want !== hover) { hover = want; art.classList.toggle('is-target', !!want); }
      }
    });
    function release(e, cancelled) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag;
      drag = null;
      art.classList.remove('is-dragging');
      if (cancelled || d.moved || !engine || !e) { schedule(); return; }
      var f = fractions(e), hit = engine.pick(f[0], f[1]);
      if (!open) { if (hit >= 0) setOpen(true); }
      else if (hit > 0) select(sel === hit ? 0 : hit, true);
      else if (sel) select(0, true);
    }
    on(art, 'pointerup', function (e) { release(e, false); });
    on(art, 'pointercancel', function (e) { release(e, true); });
    on(art, 'lostpointercapture', function (e) { release(e, true); });
    on(art, 'pointerleave', function () { if (hover) { hover = 0; art.classList.remove('is-target'); } });
    on(art, 'dblclick', function () { turn(HOME_YAW + 360 * Math.round((yawTo - HOME_YAW) / 360)); });
    on(art, 'keydown', function (e) {
      if (!engine || e.altKey || e.ctrlKey || e.metaKey) return;
      var step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 45, PageDown: -45 }[e.key];
      if (step) { e.preventDefault(); turn(yawTo + step); }
      else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); turn(HOME_YAW + 360 * Math.round((yawTo - HOME_YAW) / 360)); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); }
      else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); }
    });

    /* ------------------------------------------------------------ lifecycle */
    function policy() {
      if (mqPlain.matches && engine) { engine.dispose(); engine = null; art.classList.remove('is-live'); slider(false); if (canvas) { canvas.remove(); canvas = null; } }
      if (calm()) { T = open ? 1 : 0; }
      renderState();
      if (active()) wake(true);
    }
    on(mqReduce, 'change', policy);
    on(mqPlain, 'change', policy);
    on(document, 'ck:themechange', function () { page = pageColour(); schedule(); });
    on(document, 'visibilitychange', function () { last = 0; if (active()) wake(true); });
    on(window, 'storage', function (e) { if (e.key === 'fx' || e.key === 'depth' || e.key === null) policy(); });
    on(window, 'pagehide', function (e) { if (!e.persisted) dispose(); });
    on(window, 'pageshow', function (e) { if (e.persisted && active()) wake(true); });
    var resizer = null, watcher = null;
    function resized() { if (engine) { last = 0; schedule(); } }
    on(window, 'resize', resized);
    if (window.ResizeObserver) { resizer = new ResizeObserver(resized); resizer.observe(art); }
    if (window.IntersectionObserver) {
      watcher = new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        last = 0;
        if (visible) wake(true);
      }, { rootMargin: '160px 0px' });
      watcher.observe(stage);
    } else visible = true;

    function dispose() {
      if (stopped) return;
      stopped = true;
      events.abort();
      if (raf) cancelAnimationFrame(raf);
      if (idleTimer) clearTimeout(idleTimer);
      if (bootTimer) { if (window.cancelIdleCallback) cancelIdleCallback(bootTimer); else clearTimeout(bootTimer); }
      if (resizer) resizer.disconnect();
      if (watcher) watcher.disconnect();
      if (engine) {
        engine.dispose();
        var lose = engine.gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      }
      engine = null;
      art.classList.remove('is-live');
      slider(false);
      root.__ckCar = null;
    }
    var api = {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      select: function (id) {
        var n = typeof id === 'number' ? id : PARTS.findIndex(function (p) { return p.id === id; }) + 1;
        select(clamp(n | 0, 0, PARTS.length), true);
      },
      lens: setLens,
      rotate: function (deg) { turn(HOME_YAW + deg); },
      dispose: dispose,
      stats: function () {
        return {
          live: !!engine, failed: failed, open: open, selected: sel ? PARTS[sel - 1].id : null, lens: lens, progress: T, yaw: yaw,
          quality: quality, draws: draws, scheduled: !!raf, buildMs: Math.round(buildMs), drawMs: +drawMs.toFixed(2),
          triangles: engine ? engine.triangles : 0, vertices: engine ? engine.vertices : 0, calls: engine ? engine.calls : 0,
          buffer: canvas ? [canvas.width, canvas.height] : null
        };
      },
      /* Still frame for the poster files. Draws and reads back in one task. */
      still: function (width, height, opts) {
        if (!engine) return null;
        opts = opts || {};
        var keep = [canvas.width, canvas.height], s = state();
        canvas.width = width; canvas.height = height;
        s.yaw = opts.yaw == null ? HOME_YAW : opts.yaw;
        if (opts.open != null) { s.open = opts.open; s.pitch = lerp(16.5, 21, opts.open); }
        if (opts.dark != null) s.dark = opts.dark;
        if (opts.pitch != null) s.pitch = opts.pitch;
        if (opts.zoom != null) s.zoom = opts.zoom;
        s.reflect = true;
        engine.draw(s);
        var url = canvas.toDataURL(opts.type || 'image/webp', opts.quality || .9);
        canvas.width = keep[0]; canvas.height = keep[1];
        last = 0;
        schedule();
        return url;
      }
    };
    root.__ckCar = api;
    instances.push(api);
    root.classList.add('car-ready');
    renderHead();
    renderBody();
    renderState();
    policy();
    return api;
  }

  window.CKCarStudy = { mount: mount, instances: instances };
  function auto() {
    var root = document.getElementById('car-study');
    if (root) mount(root);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto, { once: true });
  else auto();
})();
