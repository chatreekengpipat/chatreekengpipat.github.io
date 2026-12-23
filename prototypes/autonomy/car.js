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

  /* Two use cases, replayed in the browser. Titles, files, state names, reward
     lines and results repeat the senior project. Every live number belongs to
     the replay and is labelled as such on screen.
     Code lines: [text, live value shown after it, branch it belongs to]. */
  var CASES = {
    acc: {
      title: 'Adaptive cruise control', tag: 'Task 2', file: 'carla_acc_env.py', what: '4-value state', sub: 'Holds a 2.0 s gap',
      result: ['1.914 s', 'average time gap against a 2.0 s target (4.3% error)'],
      kpis: [['v', 'speed', 'm/s'], ['dist', 'distance', 'm'], ['rate', 'distance change', 'm/s'], ['gap', 'gap · target 2.0', 's']],
      code: [
        ['state = ['],
        ['    dist_obstacle,    # ', 'dist'],
        ['    dist_change,      # ', 'rate'],
        ['    dist_in_seconds,  # ', 'gap'],
        ['    car_velocity,     # ', 'v'],
        [']'],
        ['action = actor(state)  # ', 'act'],
        ['T = dist_in_seconds'],
        ['n = 1.0 if T >= 2 else 0.5   # ', 'n'],
        ['reward = 1 - n * abs(2 - T)  # ', 'reward']
      ],
      charts: [
        { id: 'gap', label: 'time gap (s) · last 15 s', lo: 0, hi: 4, ticks: [0, 4], ref: 2, refLabel: 'target 2.0 s', height: 84 },
        { id: 'v', label: 'speed (m/s)', lo: 0, hi: 14, ticks: [0, 12], height: 50 }
      ],
      alt: 'Time gap and speed over the last 15 seconds of this replay. The gap is drawn against the 2.0 second target.',
      orbit: 13, pitch: 17, fog: [36, 64]
    },
    steer: {
      title: 'Smooth steering', tag: 'Task 1', file: 'carla_steer_env.py', what: '7-value state', sub: 'Chicane, hairpin, S-bends',
      result: ['0.613 m', 'average path error on the training path, 0.693 m on an unseen path'],
      kpis: [['act', 'steering −1…+1', ''], ['jerk', 'change < 0.4', ''], ['err', 'path error', 'm']],
      code: [
        ['state = ['],
        ['    lidar_front,        # ', 'lf'],
        ['    lidar_front_left,   # ', 'll'],
        ['    lidar_front_right,  # ', 'lr'],
        ['    angle_diff,         # ', 'phi'],
        ['    dist_from_track,    # ', 'err'],
        ['    position_factor,    # ', 'side'],
        ['    last_action,        # ', 'last'],
        [']'],
        ['action = actor(state)   # ', 'act'],
        ['if abs(action - last_action) >= 0.4:  # ', 'jerk'],
        ['    reward = -1.0', '', 'jerky'],
        ['else:'],
        ['    reward = (cos(phi)  # ', 'reward', 'smooth'],
        ['        - 0.1 * dist_from_track)', '', 'smooth']
      ],
      charts: [
        { id: 'act', label: 'steering command · last 15 s', lo: -1, hi: 1, ticks: [-1, 0, 1], height: 70 },
        { id: 'jerk', label: 'change between two commands', lo: 0, hi: .5, ticks: [0], ref: .4, refLabel: 'limit 0.4', bars: true, height: 50 }
      ],
      alt: 'Steering command over the last 15 seconds of this replay, and the change between two commands against the 0.4 limit.',
      orbit: 0, pitch: 33, fog: [44, 74]
    }
  };
  var NOTE = 'A hand-written controller stands in for the trained actor.';
  var NOTE_2 = 'The project trained this task in CARLA 0.9.9.';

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
      var turning = m.I.length, ca = front ? 2.55 : .6;
      m.push(mMul(mRotY(-ca), mTrans(.150, aDisc, 0)));
      m.use(MAT.accent);
      m.rbox(.07, .066, .12, .014, 2);
      m.pop();
      m.use(MAT.aluSatin);
      m.block(0, aDisc - .052, 0, .09, .05, .30, .016, 2);
      return turning;
    }
    /* Index spans of each corner, so a driving scene can roll and steer the wheels:
       what turns with the axle, what only steers (caliper, upright), what stays. */
    var wheels = {};
    function corner(name, x, side, w, front) {
      var zc = (front ? .80 : .78) * side;
      m.begin(name);
      m.push(mBasis([1, 0, 0], [0, 0, side], [0, 1, 0], [x, .36, zc]));
      var first = m.I.length, turning = wheel(w, front), upright = m.I.length;
      wheels[name] = { centre: [x, .36, zc], front: front, roll: [first, turning - first], hub: [turning, upright - turning], rest: upright };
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
    built.wheels = wheels;
    return built;
  }

  /* ------------------------------------------------------------------ driving
     A browser replay of the two tasks. Neither CARLA nor the trained actor runs
     here: a hand-written controller stands in for it, on a fixed 60 Hz step with
     a new command every sixth step. Lengths are metres, +x ahead, +z to the right. */
  var SIM_DT = 1 / 60, CTRL_EVERY = 6, HIST = 150;
  var CAR = { front: 2.54, rear: 2.48, half: .96, base: 3.1, axle: 1.55, wheel: .36, lidar: 1.0 };
  var ZONES = [[-15, 15], [-60, -15], [15, 60]], LIDAR_RANGE = 20, RAD = PI / 180;
  function wrapPi(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }
  /* Distance along a ray to a segment, or -1. */
  function raySeg(ox, oz, dx, dz, ax, az, bx, bz) {
    var ex = bx - ax, ez = bz - az, den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) return -1;
    var t = ((ax - ox) * ez - (az - oz) * ex) / den, u = ((ax - ox) * dz - (az - oz) * dx) / den;
    return t >= 0 && u >= 0 && u <= 1 ? t : -1;
  }
  /* Nearest return in each LiDAR zone. segs(fn) feeds every segment in reach. */
  function sweep(ox, oz, heading, segs) {
    var out = [LIDAR_RANGE, LIDAR_RANGE, LIDAR_RANGE], list = [], z, k;
    segs(function (ax, az, bx, bz) { list.push(ax, az, bx, bz); });
    for (z = 0; z < 3; z++) for (k = 0; k < 6; k++) {
      var a = heading + lerp(ZONES[z][0], ZONES[z][1], (k + .5) / 6) * RAD, dx = Math.cos(a), dz = Math.sin(a), i;
      for (i = 0; i < list.length; i += 4) {
        var t = raySeg(ox, oz, dx, dz, list[i], list[i + 1], list[i + 2], list[i + 3]);
        if (t >= 0 && t < out[z]) out[z] = t;
      }
    }
    return out;
  }
  function History(keys) {
    var h = { n: 0, keys: keys };
    keys.forEach(function (k) { h[k] = new Float32Array(HIST); });
    h.push = function (row) {
      var i, j;
      if (h.n === HIST) { for (j = 0; j < keys.length; j++) h[keys[j]].copyWithin(0, 1); h.n--; }
      for (i = 0; i < keys.length; i++) h[keys[i]][h.n] = row[i];
      h.n++;
    };
    h.clear = function () { h.n = 0; };
    return h;
  }

  /* Task 2. The ego car keeps the middle lane of a straight road. A lead car
     slows, a car from the next lane cuts in, then the lane clears. */
  var ACC = { lane: 3.5, set: 12, gap: 2.0, range: 50, far: 58, start: 7.5, period: 43.5, slow: 15, go: 23, pass: 13.5, merge: 25, leave: 36, ahead: 14.5 };
  var ACC_PHASES = [
    { id: 'follow', label: 'Follow', at: ACC.start, mid: 12.5, say: 'Car ahead' },
    { id: 'slow', label: 'Lead slows', at: ACC.slow, mid: 17.6, say: 'Lead car slows' },
    { id: 'cutin', label: 'Cut-in', at: ACC.merge - 2.5, mid: 26.7, say: 'Car cuts in' },
    { id: 'clear', label: 'Lane clear', at: ACC.leave, mid: 39.6, say: 'Lane clear' }
  ];
  function AccSim() {
    var LEN = CAR.front + CAR.rear, s = { kind: 'acc', hist: History(['gap', 'v', 'act']) };
    function ease(c, to, rate) {
      var was = c.v;
      c.v = c.v < to ? Math.min(to, c.v + rate * SIM_DT) : Math.max(to, c.v - rate * SIM_DT);
      c.a = (c.v - was) / SIM_DT;
      c.brake = c.a < -.3 ? 1 : 0;
    }
    function reset() {
      s.t = 0; s.n = 0; s.u = ACC.start; s.shift = 0;
      s.ego = { x: 0, z: 0, v: ACC.set, a: 0, act: 0, spin: 0 };
      s.cars = [
        { x: LEN + 28, z: 0, v: 8, a: 0, yaw: 0, spin: 0, brake: 0 },
        { x: -90, z: ACC.lane, v: 6.5, a: 0, yaw: 0, spin: 0, brake: 0 }
      ];
      s.lead = -1; s.dist = ACC.range; s.rate = 0; s.gapT = -1; s.reward = 0; s.n05 = 1;
      s.lidar = [LIDAR_RANGE, LIDAR_RANGE, LIDAR_RANGE];
      s.sum = 0; s.count = 0; s.min = 9;
      s.hist.clear();
      sense(); act();
    }
    /* The other two cars follow a script on the loop clock u. */
    function script() {
      var a = s.cars[0], b = s.cars[1], u = s.u, e = s.ego;
      ease(a, u < ACC.slow ? 8 : u < ACC.go ? 4.5 : 15, u < ACC.slow ? 1 : u < ACC.go ? 1.5 : 2.4);
      if (u >= ACC.pass && u < ACC.merge) ease(b, clamp(e.v + .55 * (ACC.ahead - (b.x - e.x)), 5, e.v + 5.5), 2.6);
      else ease(b, u >= ACC.merge && u < ACC.leave ? 8.5 : 6.5, 1.2);
      var z0 = b.z;
      b.z = ACC.lane * (1 - sstep(ACC.merge, ACC.merge + 2.8, u) + sstep(ACC.leave, ACC.leave + 2.6, u));
      b.yaw = Math.atan2((b.z - z0) / SIM_DT, Math.max(b.v, 2));
    }
    function sense() {
      var e = s.ego, best = 1e9, lead = -1, i;
      for (i = 0; i < s.cars.length; i++) {
        var c = s.cars[i], d = c.x - CAR.rear - (e.x + CAR.front);
        if (Math.abs(c.z - e.z) < 2.5 && d > -LEN && d < best) { best = d; lead = i; }
      }
      s.lead = lead >= 0 && best < ACC.range ? lead : -1;
      s.dist = s.lead < 0 ? ACC.range : Math.max(0, best);
      s.rate = s.lead < 0 ? 0 : s.cars[s.lead].v - e.v;
      s.gapT = s.lead < 0 || e.v < .5 ? -1 : s.dist / e.v;
    }
    /* The stand-in for actor(state): hold the set speed, or the time gap when that asks for less. */
    function act() {
      var e = s.ego, want = .6 * (ACC.set - e.v);
      if (s.lead >= 0) want = Math.min(want, clamp(.8 * (s.dist - ACC.gap * e.v), -2.2, 2) + .7 * s.rate);
      want = clamp(want, -4, 1.8);
      e.act += clamp((want >= 0 ? want / 1.8 : want / 4) - e.act, -.2, .2);
      var T = s.gapT;
      s.n05 = T >= 2 ? 1 : .5;
      s.reward = T < 0 ? 0 : 1 - s.n05 * Math.abs(2 - T);
      s.lidar = sweep(e.x + CAR.lidar, e.z, 0, function (seg) {
        for (var i = 0; i < s.cars.length; i++) {
          var c = s.cars[i], x0 = c.x - CAR.rear, x1 = c.x + CAR.front, z0 = c.z - CAR.half, z1 = c.z + CAR.half;
          if (x1 < e.x - 2 || x0 > e.x + 24) continue;
          seg(x0, z0, x0, z1); seg(x0, z0, x1, z0); seg(x0, z1, x1, z1);
        }
      });
      if (T >= 0) { s.sum += T; s.count++; if (T < s.min) s.min = T; }
      s.hist.push([T, e.v, e.act]);
    }
    function step() {
      var e = s.ego, i;
      script();
      if (s.n % CTRL_EVERY === 0 && s.n) { sense(); act(); }
      e.a += ((e.act >= 0 ? e.act * 1.8 : e.act * 4) - e.a) * (1 - Math.exp(-SIM_DT / .18));
      e.v = Math.max(0, e.v + e.a * SIM_DT);
      e.x += e.v * SIM_DT;
      e.spin += e.v * SIM_DT / CAR.wheel;
      for (i = 0; i < s.cars.length; i++) { var c = s.cars[i]; c.x += c.v * SIM_DT; c.spin += c.v * SIM_DT / CAR.wheel; }
      s.t += SIM_DT; s.n++;
      var was = s.u;
      s.u += SIM_DT;
      /* Cars that are out of sight are put back where the next pass needs them. */
      if (s.u >= ACC.period) { s.u -= ACC.period; s.cars[0].x = e.x + LEN + ACC.far; s.cars[0].v = 8; }
      if (was < ACC.pass && s.u >= ACC.pass) { s.cars[1].x = e.x - 34; s.cars[1].v = e.v; }
      /* The road repeats every 192 m, so the numbers stay small. */
      if (e.x > 192) { e.x -= 192; for (i = 0; i < s.cars.length; i++) s.cars[i].x -= 192; s.shift++; }
    }
    function phase() {
      var k = ACC_PHASES.length - 1, i;
      for (i = 0; i < ACC_PHASES.length; i++) if (s.u >= ACC_PHASES[i].at - (i ? 0 : 3)) k = i;
      return k;
    }
    /* Start again and run on to the beginning of a phase, or to a telling moment inside it. */
    function seek(k, mid) {
      reset();
      var to = mid ? ACC_PHASES[k].mid : ACC_PHASES[k].at + .3, guard = 0;
      while (s.u < to && guard++ < 4000) step();
    }
    reset();
    return { s: s, reset: reset, step: step, phase: phase, seek: seek };
  }

  /* Task 1. One lap of a closed track: a chicane, a hairpin and S-bends. The
     plan is a polygon whose corners are rounded to the radius given. */
  var TRACK_PLAN = [[-48, 50, 10], [-17, 50, 9], [-7, 41, 9], [40, 41, 10], [40, 4, 9], [22, 4, 9], [22, 23, 9], [6, 29, 11], [-10, 17, 11], [-27, 27, 11], [-48, 13, 8]];
  var TRACK = { half: 3.5, limit: 3.0, wall: 4.7, step: .5, speed: 8, start: 19 };
  var STEER_PHASES = [
    { id: 'chicane', label: 'Chicane', corner: 1, lead: 15, mid: 22, say: 'Chicane' },
    { id: 'hairpin', label: 'Hairpin', corner: 3, lead: 10, mid: 50, say: 'Hairpin' },
    { id: 'sbends', label: 'S-bends', corner: 6, lead: 4, mid: 26, say: 'S-bends' },
    { id: 'last', label: 'Last turn', corner: 10, lead: 6, mid: 14, say: 'Last turn' }
  ];
  var trackCache = null;
  function getTrack() {
    if (trackCache) return trackCache;
    var V = TRACK_PLAN, n = V.length, pts = [], marks = [], i, k;
    for (i = 0; i < n; i++) {
      var p = V[(i + n - 1) % n], c = V[i], q = V[(i + 1) % n];
      var l1 = Math.hypot(c[0] - p[0], c[1] - p[1]), l2 = Math.hypot(q[0] - c[0], q[1] - c[1]);
      var d1 = [(c[0] - p[0]) / l1, (c[1] - p[1]) / l1], d2 = [(q[0] - c[0]) / l2, (q[1] - c[1]) / l2];
      var th = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]), R = c[2], t = R * Math.tan(Math.abs(th) / 2), sg = th < 0 ? -1 : 1;
      var ax = c[0] - d1[0] * t, az = c[1] - d1[1] * t, ox = ax - d1[1] * sg * R, oz = az + d1[0] * sg * R, a0 = Math.atan2(az - oz, ax - ox);
      var steps = Math.max(2, Math.ceil(Math.abs(th) * R / .2));
      marks.push(pts.length);
      for (k = 0; k <= steps; k++) pts.push([ox + Math.cos(a0 + th * k / steps) * R, oz + Math.sin(a0 + th * k / steps) * R]);
      marks.push(pts.length - 1);
    }
    var cum = [0], L = 0, m = pts.length;
    for (i = 0; i < m; i++) { var a = pts[i], b = pts[(i + 1) % m]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(L); }
    var N = Math.round(L / TRACK.step), step = L / N, X = new Float32Array(N), Z = new Float32Array(N), H = new Float32Array(N), K = new Float32Array(N), j = 0;
    for (i = 0; i < N; i++) {
      var s = i * step;
      while (cum[j + 1] < s) j++;
      var f = (s - cum[j]) / ((cum[j + 1] - cum[j]) || 1), u = pts[j], w = pts[(j + 1) % m];
      X[i] = u[0] + (w[0] - u[0]) * f; Z[i] = u[1] + (w[1] - u[1]) * f;
    }
    for (i = 0; i < N; i++) H[i] = Math.atan2(Z[(i + 1) % N] - Z[(i + N - 1) % N], X[(i + 1) % N] - X[(i + N - 1) % N]);
    for (i = 0; i < N; i++) K[i] = wrapPi(H[(i + 2) % N] - H[(i + N - 2) % N]) / (4 * step);
    /* Walls beyond the run-off on both sides, as segments 2 m long. */
    var walls = [];
    [-1, 1].forEach(function (side) {
      for (i = 0; i < N; i += 4) {
        var i2 = (i + 4) % N;
        walls.push(X[i] - Math.sin(H[i]) * TRACK.wall * side, Z[i] + Math.cos(H[i]) * TRACK.wall * side,
          X[i2] - Math.sin(H[i2]) * TRACK.wall * side, Z[i2] + Math.cos(H[i2]) * TRACK.wall * side);
      }
    });
    var sAt = marks.map(function (q) { return cum[q]; });
    /* Each section runs from a little before its first corner to the next section. */
    var sections = STEER_PHASES.map(function (ph) { return { from: (sAt[ph.corner * 2] - ph.lead + L) % L }; });
    sections.forEach(function (sec, q) { sec.to = sections[(q + 1) % sections.length].from; });
    var lo = [1e9, 1e9], hi = [-1e9, -1e9];
    for (i = 0; i < N; i++) { lo[0] = Math.min(lo[0], X[i]); hi[0] = Math.max(hi[0], X[i]); lo[1] = Math.min(lo[1], Z[i]); hi[1] = Math.max(hi[1], Z[i]); }
    trackCache = { n: N, step: step, length: L, x: X, z: Z, h: H, k: K, walls: walls, sections: sections, lo: lo, hi: hi };
    return trackCache;
  }
  function trackAt(tr, s) {
    var f = ((s % tr.length) + tr.length) % tr.length / tr.step, i = Math.floor(f) % tr.n, j = (i + 1) % tr.n, t = f - Math.floor(f);
    return { x: lerp(tr.x[i], tr.x[j], t), z: lerp(tr.z[i], tr.z[j], t), h: tr.h[i] + wrapPi(tr.h[j] - tr.h[i]) * t, k: lerp(tr.k[i], tr.k[j], t) };
  }
  /* Closest point of the centre line near a known sample: arc length and signed offset (+ right). */
  function trackNear(tr, x, z, hint) {
    var best = 1e9, at = hint, i, k;
    for (k = -24; k <= 24; k++) {
      i = ((hint + k) % tr.n + tr.n) % tr.n;
      var d = (tr.x[i] - x) * (tr.x[i] - x) + (tr.z[i] - z) * (tr.z[i] - z);
      if (d < best) { best = d; at = i; }
    }
    var h = tr.h[at], along = (x - tr.x[at]) * Math.cos(h) + (z - tr.z[at]) * Math.sin(h);
    return { i: at, s: at * tr.step + along, e: -(x - tr.x[at]) * Math.sin(h) + (z - tr.z[at]) * Math.cos(h) };
  }
  function SteerSim() {
    var tr = getTrack(), V = TRACK.speed, DMAX = .5, LOOK = 4.6, s = { kind: 'steer', hist: History(['act', 'jerk', 'err']) };
    function reset(at) {
      var s0 = at == null ? TRACK.start : at, p = trackAt(tr, s0);
      s.t = 0; s.n = 0; s.h = p.h;
      s.rx = p.x - Math.cos(p.h) * CAR.axle; s.rz = p.z - Math.sin(p.h) * CAR.axle;
      s.act = 0; s.last = 0; s.jerk = 0; s.delta = 0; s.spin = 0; s.v = V;
      s.idx = Math.round(s0 / tr.step) % tr.n; s.s = s0; s.err = 0; s.phi = 0; s.reward = 1;
      s.lidar = [LIDAR_RANGE, LIDAR_RANGE, LIDAR_RANGE];
      s.sum = 0; s.count = 0; s.max = 0; s.jerkMax = 0;
      s.hist.clear();
      control();
    }
    function centre() { return [s.rx + Math.cos(s.h) * CAR.axle, s.rz + Math.sin(s.h) * CAR.axle]; }
    /* The stand-in for actor(state): aim at the path a little way ahead, then ease
       towards that command so two steps never differ by much. */
    function control() {
      var c = centre(), q = trackNear(tr, c[0], c[1], s.idx), on = trackAt(tr, q.s);
      s.idx = q.i; s.s = ((q.s % tr.length) + tr.length) % tr.length; s.err = q.e; s.phi = wrapPi(s.h - on.h);
      var aim = trackAt(tr, q.s + LOOK), dx = aim.x - s.rx, dz = aim.z - s.rz;
      var lx = dx * Math.cos(s.h) + dz * Math.sin(s.h), lz = -dx * Math.sin(s.h) + dz * Math.cos(s.h);
      var want = clamp((Math.atan(2 * CAR.base * lz / (lx * lx + lz * lz)) - .08 * q.e) / DMAX, -1, 1);
      var next = s.act + clamp((want - s.act) * .62, -.2, .2);
      s.last = s.act; s.act = next; s.jerk = Math.abs(s.act - s.last);
      s.reward = s.jerk >= .4 ? -1 : Math.cos(s.phi) - .1 * Math.abs(s.err);
      s.lidar = sweep(c[0] + Math.cos(s.h) * CAR.lidar, c[1] + Math.sin(s.h) * CAR.lidar, s.h, function (seg) {
        for (var i = 0; i < tr.walls.length; i += 4) {
          if (Math.abs(tr.walls[i] - c[0]) > 26 || Math.abs(tr.walls[i + 1] - c[1]) > 26) continue;
          seg(tr.walls[i], tr.walls[i + 1], tr.walls[i + 2], tr.walls[i + 3]);
        }
      });
      var ae = Math.abs(s.err);
      s.sum += ae; s.count++; if (ae > s.max) s.max = ae; if (s.jerk > s.jerkMax) s.jerkMax = s.jerk;
      s.hist.push([s.act, s.jerk, ae]);
    }
    function step() {
      if (s.n % CTRL_EVERY === 0 && s.n) control();
      s.delta += (s.act * DMAX - s.delta) * (1 - Math.exp(-SIM_DT / .08));
      s.h = wrapPi(s.h + V * Math.tan(s.delta) / CAR.base * SIM_DT);
      s.rx += V * Math.cos(s.h) * SIM_DT; s.rz += V * Math.sin(s.h) * SIM_DT;
      s.spin += V * SIM_DT / CAR.wheel;
      s.t += SIM_DT; s.n++;
    }
    function phase() {
      var k = STEER_PHASES.length - 1, i;
      for (i = 0; i < tr.sections.length; i++) {
        var a = tr.sections[i].from, b = tr.sections[i].to, x = s.s;
        if (a <= b ? x >= a && x < b : x >= a || x < b) k = i;
      }
      return k;
    }
    /* Start at a section, or inside it, with the last few seconds already driven. */
    function seek(k, mid) {
      var to = tr.sections[k].from + (mid ? STEER_PHASES[k].mid : 1), guard = 0;
      reset(to - 40);
      while (guard++ < 600 && ((s.s - to + tr.length) % tr.length) > tr.length / 2) step();
    }
    reset();
    return { s: s, reset: reset, step: step, phase: phase, seek: seek, centre: centre, track: tr };
  }

  /* Static geometry of a driving scene: ground, road and walls. Per vertex:
     position, normal, (across, along) in metres, (surface, bend). */
  function buildScene(kind) {
    var F = [], I = [], parts = {};
    function vert(x, y, z, nx, ny, nz, a, b, surf, bend) { F.push(x, y, z, nx, ny, nz, a, b, surf, bend || 0); return F.length / 10 - 1; }
    function quad(a, b, c, d) { I.push(a, b, c, a, c, d); }
    function part(name, fn) { var start = I.length; fn(); parts[name] = [start, I.length - start]; }
    function flat(x0, x1, z0, z1, surf) {
      quad(vert(x0, 0, z0, 0, 1, 0, z0, x0, surf), vert(x1, 0, z0, 0, 1, 0, z0, x1, surf), vert(x1, 0, z1, 0, 1, 0, z1, x1, surf), vert(x0, 0, z1, 0, 1, 0, z1, x0, surf));
    }
    if (kind === 'acc') {
      part('ground', function () { flat(-260, 460, -220, 220, 0); });
      part('road', function () { flat(-140, 400, -6.4, 6.4, 1); });
      parts.walls = [I.length, 0];
    } else {
      var tr = getTrack(), n = tr.n, scale = 256 / tr.length, w = TRACK.wall + .35;
      part('ground', function () { flat(tr.lo[0] - 200, tr.hi[0] + 200, tr.lo[1] - 200, tr.hi[1] + 200, 0); });
      part('road', function () {
        var first = F.length / 10, i;
        for (i = 0; i <= n; i++) {
          var j = i % n, sx = -Math.sin(tr.h[j]), sz = Math.cos(tr.h[j]), bend = clamp(tr.k[j] * 14, -1, 1), along = i * tr.step * scale;
          vert(tr.x[j] - sx * w, 0, tr.z[j] - sz * w, 0, 1, 0, -w, along, 1, bend);
          vert(tr.x[j] + sx * w, 0, tr.z[j] + sz * w, 0, 1, 0, w, along, 1, bend);
          if (i) quad(first + i * 2 - 2, first + i * 2, first + i * 2 + 1, first + i * 2 - 1);
        }
      });
      part('walls', function () {
        [-1, 1].forEach(function (side) {
          var first = F.length / 10, d0 = TRACK.wall * side, d1 = (TRACK.wall + .3) * side, top = .62, i, q;
          for (i = 0; i <= n; i++) {
            var j = i % n, sx = -Math.sin(tr.h[j]), sz = Math.cos(tr.h[j]), bend = clamp(tr.k[j] * 14, -1, 1), along = i * tr.step * scale;
            var ax = tr.x[j] + sx * d0, az = tr.z[j] + sz * d0, bx = tr.x[j] + sx * d1, bz = tr.z[j] + sz * d1;
            vert(ax, 0, az, -sx * side, 0, -sz * side, d0, along, 2, bend);
            vert(ax, top, az, -sx * side, 0, -sz * side, d0, along, 2, bend);
            vert(ax, top, az, 0, 1, 0, d0, along, 2, bend);
            vert(bx, top, bz, 0, 1, 0, d1, along, 2, bend);
            vert(bx, top, bz, sx * side, 0, sz * side, d1, along, 2, bend);
            vert(bx, 0, bz, sx * side, 0, sz * side, d1, along, 2, bend);
            if (i) for (q = 0; q < 6; q += 2) quad(first + i * 6 - 6 + q, first + i * 6 + q, first + i * 6 + q + 1, first + i * 6 - 5 + q);
          }
        });
      });
    }
    return { floats: new Float32Array(F), indices: new Uint32Array(I), parts: parts };
  }

  /* ------------------------------------------------------------------ renderer
     Three small offscreen passes feed the main one: the car seen from below
     (contact and ambient ground shadow) and from above (sky occlusion). They
     depend on the parts, not the camera, so orbiting costs one pass. */
  var OCC = { x0: -3.9, z0: -2.7, w: 7.8, d: 5.4, top: 3.0, px: 768, py: 512, lx: 192, ly: 128 };

  var VS_MAIN = '#version 300 es\n' +
    'layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aUV;\n' +
    'layout(location=3) in vec4 aCol; layout(location=4) in vec4 aMat;\n' +
    'uniform mat4 uVP; uniform mat4 uPart; uniform vec3 uOffset; uniform float uMirror;\n' +
    'out vec3 vPos; out vec3 vObj; out vec3 vNrm; out vec2 vUV; out vec4 vCol; out vec4 vMat;\n' +
    'void main(){ vObj=aPos; vNrm=mat3(uPart)*aNrm; vUV=aUV; vCol=aCol; vMat=aMat; vPos=(uPart*vec4(aPos,1.)).xyz+uOffset;\n' +
    '  vec3 p=vPos; p.y*=uMirror; gl_Position=uVP*vec4(p,1.); }';

  /* A driving scene has no frame: it fades out towards the edge of the canvas. */
  var GL_MELT = 'float melt(vec2 v){ vec2 f=gl_FragCoord.xy/v;\n' +
    '  return smoothstep(0.,.085,min(min(f.x,1.-f.x)*v.x,min(f.y,1.-f.y)*v.y)/min(v.x,v.y)); }\n';
  /* The studio, shared by the car and the driving scene. */
  var GL_STUDIO =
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
    'vec3 envBRDF(vec3 f0, float rough, float nv){\n' +
    '  vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);\n' +
    '  float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 ab=vec2(-1.04,1.04)*a+r.zw; return f0*ab.x+ab.y; }\n' +
    'vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }\n' +
    'float aa(float e, float x){ float w=fwidth(x)*.75+1e-5; return smoothstep(e-w,e+w,x); }\n';

  var FS_MAIN = '#version 300 es\n' +
    'precision highp float; precision highp sampler2D;\n' +
    'in vec3 vPos; in vec3 vObj; in vec3 vNrm; in vec2 vUV; in vec4 vCol; in vec4 vMat;\n' +
    'uniform vec3 uEye; uniform mat3 uStudio; uniform sampler2D uTop; uniform sampler2D uGround; uniform sampler2D uDecal;\n' +
    'uniform vec4 uRect; uniform vec3 uAccent; uniform vec3 uPage;\n' +
    'uniform float uDim, uSel, uMirror, uReflect, uExposure, uTopH; uniform vec2 uView;\n' +
    'uniform vec3 uFloorC, uHorizon, uZenith, uKeyC, uBackC, uStripC, uAmbLo, uAmbHi, uKeyE, uBackE, uStripE;\n' +
    'uniform vec4 uKeyBox; uniform vec3 uPaint; uniform float uPaintK, uBrake, uHaze, uMelt;\n' +
    GL_MELT +
    'out vec4 frag;\n' +
    'const vec2 TAPS[12]=vec2[12](vec2(.35,.1),vec2(-.2,.3),vec2(-.25,-.28),vec2(.18,-.33),vec2(1.,0.),vec2(.5,.87),vec2(-.5,.87),vec2(-1.,0.),vec2(-.5,-.87),vec2(.5,-.87),vec2(0.,.55),vec2(0.,-.55));\n' +
    GL_STUDIO +
    /* Share of the overhead light that reaches p, from the top-down height map. */
    'float skyVis(vec3 p, vec3 n){\n' +
    '  vec2 c=(p.xz+n.xz*(.04+.13*(1.-n.y*n.y))-uRect.xy)*uRect.zw; float occ=0.;\n' +
    '  for(int i=0;i<12;i++){ float rad=i<4?.05:.15;\n' +
    '    float h=(1.-texture(uTop,c+TAPS[i]*rad*uRect.zw).r)*uTopH; float dh=h-p.y;\n' +
    '    occ+=smoothstep(.012,.06,dh)/(1.+dh*3.); }\n' +
    '  return 1.-clamp(occ/12.*1.3,0.,1.); }\n' +
    'float mark(vec2 uv){ if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.; return texture(uDecal,uv).r; }\n' +
    'void main(){\n' +
    '  int type=int(vMat.a*255.+.5);\n' +
    '  vec3 albedo=pow(vCol.rgb,vec3(2.2)); float rough=vMat.r, metal=vMat.g, coat=vMat.b, ao=vCol.a;\n' +
    '  vec3 N=normalize(vNrm); vec3 V=normalize(uEye-vPos);\n' +
    '  if(dot(N,V)<-.15) N=-N;\n' +
    '  vec3 Nb=N; vec3 emit=vec3(0.); vec3 f0d=vec3(.04); vec3 p=vObj;\n' +
    '  vec3 graphite=vec3(.026,.03,.038);\n' +
    '  if(type==1){\n' +
    '    albedo=mix(albedo,uPaint,uPaintK*step(.8,vCol.r));\n' +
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
    '  } else if(type==6){ emit=(albedo*uExposure*7.+albedo*albedo*2.)*(vCol.r>.9&&vCol.g<.3?uBrake:1.); albedo=vec3(.02);\n' +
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
    '  else frag=vec4(mix(col,uPage,uHaze*.55),1.)*(1.-uHaze)*mix(1.,melt(uView),uMelt);\n' +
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

  /* Driving scene: ground, road and walls in world space. The road carries its
     own (across, along) coordinates, so one shader paints a straight road or a
     track. The shadows are the car's own height maps, laid under every car. */
  var VS_SCENE = '#version 300 es\n' +
    'layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aUV; layout(location=3) in vec2 aKind;\n' +
    'uniform mat4 uVP; out vec3 vW; out vec3 vN; out vec2 vUV; out vec2 vKind;\n' +
    'void main(){ vW=aPos; vN=aNrm; vUV=aUV; vKind=aKind; gl_Position=uVP*vec4(aPos,1.); }';
  var FS_SCENE = '#version 300 es\n' +
    'precision highp float; precision highp sampler2D;\n' +
    'in vec3 vW; in vec3 vN; in vec2 vUV; in vec2 vKind;\n' +
    'uniform vec3 uEye; uniform mat3 uStudio; uniform sampler2D uHi; uniform sampler2D uMid; uniform sampler2D uLo;\n' +
    'uniform vec4 uRect; uniform vec4 uCar[3]; uniform int uCars;\n' +
    'uniform vec3 uFloorC, uHorizon, uZenith, uKeyC, uBackC, uStripC, uAmbLo, uAmbHi, uKeyE, uBackE, uStripE; uniform vec4 uKeyBox;\n' +
    'uniform vec3 uRoadC, uGroundC, uPaintC, uLineC, uPage; uniform vec4 uFog;\n' +
    'uniform float uExposure, uShadowK, uFade, uTrack, uPeriod; uniform vec2 uView;\n' +
    'out vec4 frag;\n' +
    GL_MELT +
    GL_STUDIO +
    'float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }\n' +
    /* Value noise that repeats along the road, so the surface has no seam. */
    'float vnoise(vec2 x, float wrap){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f); float a=mod(i.x,wrap), b=mod(i.x+1.,wrap);\n' +
    '  return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y); }\n' +
    'float band(float x, float a, float b){ return aa(a,x)-aa(b,x); }\n' +
    'void main(){\n' +
    '  int surf=int(vKind.x+.5); vec2 p=vW.xz; float lat=vUV.x, s=vUV.y;\n' +
    '  vec3 N=surf==2?normalize(vN):vec3(0.,1.,0.); vec3 V=normalize(uEye-vW);\n' +
    '  float away=length(p-uFog.xy), far=smoothstep(uFog.z,uFog.w,away);\n' +
    '  float sh=0.;\n' +
    '  for(int i=0;i<3;i++){ if(i>=uCars) break;\n' +
    '    vec2 d=p-uCar[i].xy; vec2 uv=(vec2(d.x*uCar[i].z+d.y*uCar[i].w,d.y*uCar[i].z-d.x*uCar[i].w)-uRect.xy)*uRect.zw;\n' +
    '    vec2 m=step(vec2(0.),uv)*step(uv,vec2(1.));\n' +
    '    float contact=texture(uHi,uv).r, mid=texture(uMid,uv).g, wide=texture(uLo,uv).g;\n' +
    '    float one=1.-(1.-contact*.75)*(1.-smoothstep(0.,.7,mid)*.55)*(1.-smoothstep(0.,.5,wide)*.62);\n' +
    '    sh=1.-(1.-sh)*(1.-one*m.x*m.y); }\n' +
    '  vec3 alb; float rough=.84, alpha=1.;\n' +
    '  if(surf==0){\n' +
    '    alb=uGroundC*(.95+.1*vnoise(p*.11,4096.));\n' +
    '    alpha=1.-smoothstep(uFog.z*.3,uFog.w*.86,away);\n' +
    '  } else if(surf==1){\n' +
    '    vec2 q=vec2(s,lat);\n' +
    '    float g1=vnoise(q*18.,uPeriod*18.), g2=vnoise(q*2.+11.,uPeriod*2.), g3=vnoise(q*.125+5.,uPeriod*.125);\n' +
    '    float fine=1.-smoothstep(.2,.8,fwidth(s)*18.);\n' +
    '    alb=uRoadC*(.80+.26*g3+.14*g2)*(1.+fine*.36*(g1-.5));\n' +
    '    float paint=0., kerb=0.;\n' +
    '    if(uTrack<.5){\n' +
    /* Three lanes: solid edges, broken lane lines, a little wear where tyres run. */
    '      paint=max(band(abs(lat),5.17,5.33),band(abs(lat),1.69,1.81)*(1.-aa(1.5,abs(mod(s,12.)-6.))));\n' +
    '      float lane=abs(fract(lat/3.5+.5)-.5)*3.5;\n' +
    '      alb*=1.-.15*exp(-pow((lane-.82)/.34,2.))*(1.-aa(5.2,abs(lat)));\n' +
    '      alpha=1.-aa(6.2,abs(lat));\n' +
    '    } else {\n' +
    /* Track: edge lines 3 m from the centre, the reference path, kerbs inside each bend. */
    '      paint=band(abs(lat),2.93,3.07);\n' +
    '      float path=(1.-aa(.055,abs(lat)))*(1.-aa(.5,abs(mod(s,2.)-1.)));\n' +
    '      kerb=smoothstep(.35,.6,vKind.y*sign(lat))*band(abs(lat),3.07,3.95);\n' +
    '      alb*=1.-.13*exp(-lat*lat/1.5);\n' +
    '      alb=mix(alb,mix(uPaintC,uLineC,aa(.5,abs(mod(s,2.)-1.))),kerb*.95);\n' +
    '      alb=mix(alb,uLineC,path*.92);\n' +
    '      alpha=1.-aa(4.9,abs(lat));\n' +
    '    }\n' +
    '    alb=mix(alb,uPaintC*(.84+.16*g2),paint*(.74+.26*smoothstep(.15,.55,g1)));\n' +
    '    rough=mix(.84,.62,max(paint,kerb));\n' +
    '  } else {\n' +
    '    float blk=aa(1.,abs(mod(s,4.)-2.));\n' +
    '    alb=mix(uPaintC,mix(uPaintC*.62,uLineC,smoothstep(.35,.6,abs(vKind.y))),blk);\n' +
    '    alb*=mix(.55,1.,smoothstep(0.,.32,vW.y));\n' +
    '    rough=.6;\n' +
    '  }\n' +
    '  float nv=clamp(dot(N,V),.02,1.);\n' +
    '  vec3 col=alb*irradiance(uStudio*N,1.,0.)*(1.-sh*uShadowK);\n' +
    '  col+=studio(uStudio*reflect(-V,N),rough,1.,0.)*envBRDF(vec3(.04),rough,nv)*(1.-sh);\n' +
    '  col=pow(aces(col*uExposure),vec3(1./2.2));\n' +
    '  float a=alpha*(1.-far)*uFade*melt(uView);\n' +
    '  frag=vec4(mix(col,uPage,far*.6)*a,a);\n' +
    '}';
  /* Marks on the road around the ego car, in its own frame: the three LiDAR
     zones, the 2.0 s line and the measured gap. */
  var VS_DECAL = '#version 300 es\n' +
    'layout(location=0) in vec2 aPos; uniform mat4 uVP; uniform vec4 uArea; out vec2 vL;\n' +
    'void main(){ vL=vec2(uArea.x+aPos.x*uArea.z,uArea.y+aPos.y*uArea.w); gl_Position=uVP*vec4(vL.x,.02,vL.y,1.); }';
  var FS_DECAL = '#version 300 es\n' +
    'precision highp float;\n' +
    'in vec2 vL; uniform vec3 uTint, uWarn, uHit, uOn; uniform vec4 uGap; uniform float uTime, uFade, uRange; uniform vec2 uView;\n' +
    'out vec4 frag;\n' +
    GL_MELT +
    'float aa(float e, float x){ float w=fwidth(x)*.75+1e-5; return smoothstep(e-w,e+w,x); }\n' +
    'float band(float x, float a, float b){ return aa(a,x)-aa(b,x); }\n' +
    'void main(){\n' +
    '  vec2 q=vL-vec2(1.,0.); float r=length(q), th=degrees(atan(q.y,max(q.x,1e-4)));\n' +
    '  vec3 lo=vec3(-15.,-60.,15.), hi=vec3(15.,-15.,60.);\n' +
    '  float body=smoothstep(1.9,3.,r)*step(0.,q.x), ring=smoothstep(.8,1.,fract(r/3.4-uTime*.8)), zone=0.;\n' +
    '  for(int i=0;i<3;i++){\n' +
    '    float z=band(th,lo[i]+.8,hi[i]-.8)*body, hit=min(uHit[i],uRange), on=uOn[i];\n' +
    '    zone+=z*(1.-aa(hit,r))*(.07+.17*on+.10*ring*(1.-.5*on));\n' +
    '    zone+=z*band(r,hit-.2,hit+.02)*mix(.34,.95,on);\n' +
    '  }\n' +
    '  vec3 gc=mix(uTint,uWarn,uGap.w); float gap=0.;\n' +
    '  if(uGap.z>0.) gap=band(vL.x,uGap.z-.13,uGap.z+.13)*(1.-aa(1.62,abs(vL.y)))*.9;\n' +
    '  if(uGap.y>uGap.x){ float along=band(vL.x,uGap.x,uGap.y);\n' +
    '    gap=max(gap,along*max(1.-aa(.05,abs(vL.y)),(1.-aa(.26,abs(vL.y)))*(1.-aa(.06,abs(mod(vL.x-uGap.x,2.)-1.))))*.95); }\n' +
    '  float a=min(1.,zone*uRange/20.+gap);\n' +
    '  frag=vec4(mix(uTint,gc,gap/max(a,1e-4))*a,a)*uFade*melt(uView);\n' +
    '}';

  var THEMES = {
    light: {
      page: [.914, .937, .969], accent: [.012, .088, .56], exposure: 1.0,
      floorC: [.50, .52, .56], horizon: [.86, .88, .93], zenith: [.20, .22, .27],
      keyC: [4.0, 4.0, 4.0], backC: [1.7, 1.75, 1.9], stripC: [2.0, 2.1, 2.3], keyBox: [0, .12, 1.8, .46],
      ambLo: [.11, .12, .15], ambHi: [.35, .37, .41], keyE: [.94, .935, .91], backE: [.18, .19, .22], stripE: [.15, .165, .20],
      shadowC: [.03, .05, .09], shadowK: .8, pool: [.030, .035, .043, .07], reflect: .10,
      roadC: [.050, .054, .062], groundC: [.34, .36, .40], paintC: [.78, .79, .80], lineC: [.030, .15, .66],
      tint: [.106, .329, .773], warn: [.84, .46, .06], roadShadow: .72
    },
    dark: {
      page: [.02, .02, .024], accent: [.10, .42, 1.0], exposure: 1.0,
      floorC: [.010, .012, .016], horizon: [.07, .085, .11], zenith: [.008, .010, .014],
      keyC: [4.2, 4.3, 4.5], backC: [3.3, 3.5, 3.9], stripC: [3.4, 3.7, 4.3], keyBox: [0, .2, 1.9, .42],
      ambLo: [.014, .016, .022], ambHi: [.085, .095, .115], keyE: [.92, .93, .97], backE: [.30, .33, .40], stripE: [.26, .29, .36],
      shadowC: [0, 0, 0], shadowK: .85, pool: [.050, .064, .086, .03], reflect: .26,
      roadC: [.026, .029, .035], groundC: [.0075, .0085, .011], paintC: [.60, .62, .65], lineC: [.09, .40, .95],
      tint: [.573, .863, 1.0], warn: [1.0, .74, .33], roadShadow: .82
    }
  };

  /* Other cars on the road wear a different paint and accent (linear colours). */
  var LIVERY = [
    { paint: [.40, .022, .030], accent: [.74, .76, .80] },
    { paint: [.74, .30, .028], accent: [.030, .034, .042] }
  ];

  function Engine(canvas, built) {
    var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: true, stencil: false, powerPreference: 'default' });
    if (!gl) throw new Error('WebGL 2 unavailable');
    var garbage = { programs: [], buffers: [], textures: [], fbos: [], rbos: [], vaos: [] };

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

    var main, floor, depth, blur, vao, quadVao, tex = {}, fbo = {}, nodes, nodeIndex = {}, scene = null, decal = null, scenes = {};
    try {
      main = program(VS_MAIN, FS_MAIN, ['uVP', 'uPart', 'uPaint', 'uPaintK', 'uBrake', 'uHaze', 'uMelt', 'uOffset', 'uMirror', 'uEye', 'uStudio', 'uTop', 'uGround', 'uDecal', 'uRect', 'uAccent', 'uPage',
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
        vp: vp, eye: eye, target: target, fwd: fwd, right: right, up: up, aspect: aspect, tan: th,
        studio: [h[2], 0, h[0], 0, 1, 0, -h[0], 0, h[2]], side: h[2]
      };
    }
    /* Where each part sits for the current explode progress. */
    function pose(state) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i], local = clamp((state.open - n.delay * .9) / (1 - .36 * .9), 0, 1);
        local = local < .5 ? 4 * local * local * local : 1 - Math.pow(-2 * local + 2, 3) / 2;
        n.offset[0] = n.travel[0] * local; n.offset[1] = n.travel[1] * local; n.offset[2] = n.travel[2] * local;
        n.dim = state.dim ? state.dim[n.group] || 0 : 0;
        n.sel = state.sel ? state.sel[n.group] || 0 : 0;
      }
    }
    function begin(w, h) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
    }
    /* Everything the car shader needs that does not change from car to car. */
    function carProgram(state, T, w, h) {
      gl.useProgram(main.program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.top);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.lo);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.decal);
      gl.uniform1i(main.uTop, 0); gl.uniform1i(main.uGround, 1); gl.uniform1i(main.uDecal, 2);
      gl.uniformMatrix4fv(main.uVP, false, view.vp);
      gl.uniformMatrix4fv(main.uPart, false, IDENT);
      gl.uniformMatrix3fv(main.uStudio, false, view.studio);
      gl.uniform4f(main.uRect, OCC.x0, OCC.z0, 1 / OCC.w, 1 / OCC.d);
      gl.uniform1f(main.uTopH, OCC.top);
      gl.uniform3fv(main.uAccent, T.accent); gl.uniform3fv(main.uPage, state.page || T.page);
      gl.uniform3fv(main.uPaint, ZERO); gl.uniform1f(main.uPaintK, 0); gl.uniform1f(main.uBrake, 1); gl.uniform1f(main.uHaze, 0); gl.uniform1f(main.uMelt, 0);
      gl.uniform1f(main.uExposure, T.exposure); gl.uniform1f(main.uReflect, T.reflect);
      gl.uniform3fv(main.uFloorC, T.floorC); gl.uniform3fv(main.uHorizon, T.horizon); gl.uniform3fv(main.uZenith, T.zenith);
      gl.uniform3fv(main.uKeyC, T.keyC); gl.uniform3fv(main.uBackC, T.backC); gl.uniform3fv(main.uStripC, T.stripC);
      gl.uniform3fv(main.uAmbLo, T.ambLo); gl.uniform3fv(main.uAmbHi, T.ambHi);
      gl.uniform3fv(main.uKeyE, T.keyE); gl.uniform3fv(main.uBackE, T.backE); gl.uniform3fv(main.uStripE, T.stripE);
      gl.uniform4fv(main.uKeyBox, T.keyBox);
      gl.uniform2f(main.uView, w, h);
    }

    /* Studio ground under the car: its shadow and, in the dark studio, a pool of
       light. k fades it out as a driving scene takes over. */
    function ground(T, vp, w, h, k) {
      gl.useProgram(floor.program);
      gl.bindVertexArray(quadVao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.hi);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.lo);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.mid);
      gl.uniform1i(floor.uHi, 0); gl.uniform1i(floor.uLo, 1); gl.uniform1i(floor.uMid, 2);
      gl.uniformMatrix4fv(floor.uVP, false, vp);
      gl.uniform4f(floor.uArea, 0, 0, 5.4, 5.4);
      gl.uniform2f(floor.uView, w, h);
      gl.uniform4f(floor.uRect, OCC.x0, OCC.z0, 1 / OCC.w, 1 / OCC.d);
      gl.uniform3fv(floor.uShadowC, T.shadowC);
      gl.uniform4f(floor.uPool, T.pool[0] * k, T.pool[1] * k, T.pool[2] * k, T.pool[3] * k);
      gl.uniform1f(floor.uShadowK, T.shadowK * k);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function draw(state) {
      if (state.drive) { drawDrive(state); return; }
      var w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, T = THEMES[state.dark ? 'dark' : 'light'];
      pose(state);
      occlusion();
      view = camera(state, w / h);
      begin(w, h);
      carProgram(state, T, w, h);
      var shade = function (n) { gl.uniform1f(main.uDim, n.dim); gl.uniform1f(main.uSel, n.sel); };

      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      ground(T, view.vp, w, h, 1);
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

    /* ------------------------------------------------------------- driving */
    var IDENT = mIdent(), ZERO = [0, 0, 0];
    /* Shaders and geometry for a driving scene are made the first time one runs. */
    function sceneFor(kind) {
      if (!scene) {
        scene = program(VS_SCENE, FS_SCENE, ['uVP', 'uEye', 'uStudio', 'uHi', 'uMid', 'uLo', 'uRect', 'uCar', 'uCars', 'uFloorC', 'uHorizon', 'uZenith',
          'uKeyC', 'uBackC', 'uStripC', 'uAmbLo', 'uAmbHi', 'uKeyE', 'uBackE', 'uStripE', 'uKeyBox', 'uRoadC', 'uGroundC', 'uPaintC', 'uLineC', 'uPage',
          'uFog', 'uExposure', 'uShadowK', 'uFade', 'uTrack', 'uPeriod', 'uView']);
        decal = program(VS_DECAL, FS_DECAL, ['uVP', 'uArea', 'uTint', 'uWarn', 'uHit', 'uOn', 'uGap', 'uTime', 'uFade', 'uRange', 'uView']);
      }
      if (scenes[kind]) return scenes[kind];
      var data = buildScene(kind), v = gl.createVertexArray(), vb = gl.createBuffer(), eb = gl.createBuffer();
      garbage.vaos.push(v);
      garbage.buffers.push(vb, eb);
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, data.floats, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 40, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 40, 32);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      scenes[kind] = { vao: v, parts: data.parts };
      return scenes[kind];
    }
    function carMatrix(c) {
      return mMul(mTrans(c.x, 0, c.z), mMul(mRotY(-c.yaw), mMul(mRotZ(c.pitch || 0), mRotX(c.roll || 0))));
    }
    /* Chase camera in world space. While a use case starts or ends it blends
       with the study camera, which lives in the car's own frame. */
    function chase(state, aspect, egoM) {
      var d = state.drive, c = d.cam, k = d.blend * d.blend * (3 - 2 * d.blend), th = Math.tan(FOV / 2);
      var az = c.heading + c.orbit * PI / 180, p = c.pitch * PI / 180;
      var target = [c.x + Math.cos(c.heading) * c.ahead, c.lift, c.z + Math.sin(c.heading) * c.ahead];
      var eye = vadd(target, vmul([-Math.cos(az) * Math.cos(p), Math.sin(p), -Math.sin(az) * Math.cos(p)], c.dist * Math.max(1, 1.3 / aspect)));
      if (k < 1) {
        var study = camera(state, aspect);
        eye = vlerp(mPt(egoM, study.eye), eye, k);
        target = vlerp(mPt(egoM, study.target), target, k);
      }
      var fwd = vnorm(vsub(target, eye)), right = vnorm(vcross(fwd, [0, 1, 0])), up = vcross(right, fwd);
      var hl = Math.hypot(fwd[0], fwd[2]) || 1, hx = -fwd[0] / hl, hz = -fwd[2] / hl;
      return {
        vp: mMul(mPersp(FOV, aspect, 1, 460), mLook(eye, target, [0, 1, 0])), eye: eye, target: target, fwd: fwd, right: right, up: up,
        aspect: aspect, tan: th, studio: [hz, 0, hx, 0, 1, 0, -hx, 0, hz], side: hz
      };
    }
    function drawCar(c, T, M, own) {
      var e = vsub(view.eye, [M[12], M[13], M[14]]), S = view.studio, st = [], i, k;
      for (k = 0; k < 3; k++) for (i = 0; i < 3; i++) st.push(S[i] * M[k * 4] + S[3 + i] * M[k * 4 + 1] + S[6 + i] * M[k * 4 + 2]);
      gl.uniformMatrix4fv(main.uVP, false, mMul(view.vp, M));
      gl.uniform3f(main.uEye, M[0] * e[0] + M[1] * e[1] + M[2] * e[2], M[4] * e[0] + M[5] * e[1] + M[6] * e[2], M[8] * e[0] + M[9] * e[1] + M[10] * e[2]);
      gl.uniformMatrix3fv(main.uStudio, false, st);
      gl.uniform3fv(main.uAccent, c.accent || T.accent);
      gl.uniform3fv(main.uPaint, c.paint || ZERO);
      gl.uniform1f(main.uPaintK, c.paint ? 1 : 0);
      gl.uniform1f(main.uBrake, c.brake ? 2.6 : .28);
      gl.uniform1f(main.uHaze, c.haze || 0);
      for (i = 0; i < nodes.length; i++) {
        var n = nodes[i], wh = built.wheels[n.name];
        gl.uniform3fv(main.uOffset, own ? n.offset : ZERO);
        if (!wh) {
          gl.drawElements(gl.TRIANGLES, n.range.count, gl.UNSIGNED_INT, n.range.start * 4);
          continue;
        }
        var to = mTrans(wh.centre[0], wh.centre[1], wh.centre[2]), from = mTrans(-wh.centre[0], -wh.centre[1], -wh.centre[2]);
        var turn = wh.front ? mRotY(-c.steer) : IDENT;
        gl.uniformMatrix4fv(main.uPart, false, mMul(to, mMul(turn, mMul(mRotZ(-c.spin), from))));
        gl.drawElements(gl.TRIANGLES, wh.roll[1], gl.UNSIGNED_INT, wh.roll[0] * 4);
        gl.uniformMatrix4fv(main.uPart, false, mMul(to, mMul(turn, from)));
        gl.drawElements(gl.TRIANGLES, wh.hub[1], gl.UNSIGNED_INT, wh.hub[0] * 4);
        gl.uniformMatrix4fv(main.uPart, false, IDENT);
        gl.drawElements(gl.TRIANGLES, n.range.start + n.range.count - wh.rest, gl.UNSIGNED_INT, wh.rest * 4);
      }
    }
    function drawDrive(state) {
      var d = state.drive, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, T = THEMES[state.dark ? 'dark' : 'light'];
      var sc = sceneFor(d.kind), egoM = carMatrix(d.ego), page = state.page || T.page, fade = d.blend * d.blend * (3 - 2 * d.blend), i;
      pose(state);
      occlusion();
      view = chase(state, w / h, egoM);
      begin(w, h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);

      gl.useProgram(scene.program);
      gl.bindVertexArray(sc.vao);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.hi);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.mid);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tex.lo);
      gl.uniform1i(scene.uHi, 0); gl.uniform1i(scene.uMid, 1); gl.uniform1i(scene.uLo, 2);
      gl.uniformMatrix4fv(scene.uVP, false, view.vp);
      gl.uniform3fv(scene.uEye, view.eye);
      gl.uniformMatrix3fv(scene.uStudio, false, view.studio);
      gl.uniform4f(scene.uRect, OCC.x0, OCC.z0, 1 / OCC.w, 1 / OCC.d);
      var cast = [d.ego.x, d.ego.z, Math.cos(d.ego.yaw), Math.sin(d.ego.yaw)], casting = 1;
      for (i = 0; i < d.cars.length && casting < 3; i++) {
        if (d.cars[i].haze >= 1) continue;
        cast.push(d.cars[i].x, d.cars[i].z, Math.cos(d.cars[i].yaw), Math.sin(d.cars[i].yaw));
        casting++;
      }
      while (cast.length < 12) cast.push(0, 0, 1, 0);
      gl.uniform4fv(scene.uCar, cast);
      gl.uniform1i(scene.uCars, casting);
      gl.uniform3fv(scene.uFloorC, T.floorC); gl.uniform3fv(scene.uHorizon, T.horizon); gl.uniform3fv(scene.uZenith, T.zenith);
      gl.uniform3fv(scene.uKeyC, T.keyC); gl.uniform3fv(scene.uBackC, T.backC); gl.uniform3fv(scene.uStripC, T.stripC);
      gl.uniform3fv(scene.uAmbLo, T.ambLo); gl.uniform3fv(scene.uAmbHi, T.ambHi);
      gl.uniform3fv(scene.uKeyE, T.keyE); gl.uniform3fv(scene.uBackE, T.backE); gl.uniform3fv(scene.uStripE, T.stripE);
      gl.uniform4fv(scene.uKeyBox, T.keyBox);
      gl.uniform3fv(scene.uRoadC, T.roadC); gl.uniform3fv(scene.uGroundC, T.groundC); gl.uniform3fv(scene.uPaintC, T.paintC); gl.uniform3fv(scene.uLineC, T.lineC);
      gl.uniform3fv(scene.uPage, page);
      gl.uniform4f(scene.uFog, view.target[0], view.target[2], d.fog[0], d.fog[1]);
      gl.uniform1f(scene.uExposure, T.exposure); gl.uniform1f(scene.uShadowK, T.roadShadow);
      gl.uniform1f(scene.uFade, fade);
      gl.uniform1f(scene.uTrack, d.kind === 'steer' ? 1 : 0);
      gl.uniform1f(scene.uPeriod, d.kind === 'steer' ? 256 : 192);
      gl.uniform2f(scene.uView, w, h);
      gl.drawElements(gl.TRIANGLES, sc.parts.ground[1], gl.UNSIGNED_INT, sc.parts.ground[0] * 4);
      gl.drawElements(gl.TRIANGLES, sc.parts.road[1], gl.UNSIGNED_INT, sc.parts.road[0] * 4);
      gl.enable(gl.DEPTH_TEST);
      if (sc.parts.walls[1]) {
        gl.depthMask(true);
        gl.drawElements(gl.TRIANGLES, sc.parts.walls[1], gl.UNSIGNED_INT, sc.parts.walls[0] * 4);
        gl.depthMask(false);
      }

      /* While a use case starts or ends, the studio shadow hands over to the road's. */
      if (fade < 1) ground(T, mMul(view.vp, egoM), w, h, 1 - fade);

      gl.useProgram(decal.program);
      gl.bindVertexArray(quadVao);
      gl.uniformMatrix4fv(decal.uVP, false, mMul(view.vp, mMul(mTrans(d.ego.x, 0, d.ego.z), mRotY(-d.ego.yaw))));
      gl.uniform4f(decal.uArea, 27, 0, 31, 26);
      gl.uniform3fv(decal.uTint, T.tint); gl.uniform3fv(decal.uWarn, T.warn);
      gl.uniform3fv(decal.uHit, d.hit); gl.uniform3fv(decal.uOn, d.on);
      gl.uniform4fv(decal.uGap, d.gap);
      gl.uniform1f(decal.uTime, d.time); gl.uniform1f(decal.uFade, fade); gl.uniform1f(decal.uRange, d.range);
      gl.uniform2f(decal.uView, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);

      carProgram(state, T, w, h);
      gl.uniform1f(main.uMirror, 1);
      gl.uniform1f(main.uDim, 0); gl.uniform1f(main.uSel, 0);
      gl.uniform1f(main.uMelt, fade);
      gl.enable(gl.BLEND);
      drawCar(d.ego, T, egoM, true);
      for (i = 0; i < d.cars.length; i++) if (d.cars[i].haze < 1) drawCar(d.cars[i], T, carMatrix(d.cars[i]), false);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    }
    /* World point to canvas fractions, or null behind the camera. */
    function spot(p) {
      if (!view) return null;
      var m = view.vp, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      if (w <= 0) return null;
      return [.5 + .5 * (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, .5 - .5 * (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w];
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
      garbage.vaos.forEach(function (v) { gl.deleteVertexArray(v); });
      if (vao) gl.deleteVertexArray(vao);
      if (quadVao) gl.deleteVertexArray(quadVao);
    }
    return {
      gl: gl, draw: draw, project: project, pick: pick, spot: spot, dispose: dispose, prepare: sceneFor,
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
    /* A replay starts as a still frame for anyone who asked for less motion,
       and on a device the page has already found too slow for its effects. */
    function lite() { return calm() || document.documentElement.classList.contains('ck-lite'); }

    var lens = 'rl', open = false, sel = 0, T = 0, yaw = HOME_YAW, yawTo = HOME_YAW;
    var mode = 'study', sim = null, blend = 0, playing = false, carry = 0, clock = 0, played = 0, tick = -1, shown = -1;
    var orbit = 0, orbitTo = 0, cam = { x: 0, z: 0, heading: 0, ahead: 8, lift: .6, dist: 34, pitch: 17 }, zoneOn = [0, 0, 0], rolled = [0, 0, 0], ui = null;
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

    /* Two use cases under the render, and what a replay lays over it. */
    var SVG = 'http://www.w3.org/2000/svg', PLAY = 'M8 5.5v13l10.5-6.5Z', PAUSE = 'M9 5v14M15 5v14';
    var cases = el('div', 'car-cases'), caseButtons = {};
    cases.setAttribute('role', 'group');
    cases.setAttribute('aria-label', 'Real use cases, replayed in the browser');
    cases.appendChild(el('p', 'car-cases-label', 'Real use cases'));
    ['acc', 'steer'].forEach(function (id) {
      var c = CASES[id], b = el('button', 'car-case'), t = el('span', 'car-case-text');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(icon(PLAY));
      t.appendChild(el('b', '', c.title));
      t.appendChild(el('i', '', c.tag + ' · ' + c.sub));
      b.appendChild(t);
      cases.appendChild(b);
      caseButtons[id] = b;
      on(b, 'click', function () { setMode(mode === id ? 'study' : id); });
    });
    bar.insertAdjacentElement('afterend', cases);
    var hud = el('div', 'car-hud'), cap = el('div', 'car-cap'), capLine = el('p', 'car-cap-line'), capTag = el('span', 'car-cap-tag'), capText = el('strong');
    hud.hidden = true;
    capLine.appendChild(capTag);
    capLine.appendChild(capText);
    cap.appendChild(capLine);
    cap.appendChild(el('p', 'car-replay', 'Browser replay · not CARLA'));
    hud.appendChild(cap);
    var mini = document.createElementNS(SVG, 'svg'), miniPath = document.createElementNS(SVG, 'path'), miniDot = document.createElementNS(SVG, 'circle');
    mini.setAttribute('class', 'car-mini');
    mini.setAttribute('aria-hidden', 'true');
    miniPath.setAttribute('class', 'car-mini-path');
    miniDot.setAttribute('class', 'car-mini-dot');
    miniDot.setAttribute('r', '3.6');
    mini.appendChild(miniPath);
    mini.appendChild(miniDot);
    hud.appendChild(mini);
    var liveLine = el('p', 'car-live');
    hud.appendChild(liveLine);
    var playButton = el('button', 'car-play'), playIcon = icon(PAUSE);
    playButton.type = 'button';
    playButton.appendChild(playIcon);
    hud.appendChild(playButton);
    on(playButton, 'click', function () { setPlaying(!playing); });
    var tags = [el('span', 'car-tag3d'), el('span', 'car-tag3d'), el('span', 'car-tag3d car-tag3d-line')];
    tags.forEach(function (t) { t.hidden = true; t.setAttribute('aria-hidden', 'true'); hud.appendChild(t); });
    stage.appendChild(hud);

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
    var drivePanel = el('div', 'car-panel car-drive');
    drivePanel.setAttribute('role', 'region');
    drivePanel.hidden = true;
    panel.insertAdjacentElement('afterend', drivePanel);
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
      var replay = mode !== 'study';
      root.classList.toggle('is-open', open);
      root.classList.toggle('is-driving', replay);
      root.classList.toggle('is-playing', replay && playing);
      root.dataset.lens = lens;
      root.dataset.mode = mode;
      toggleText.textContent = replay ? 'Back to the car' : open ? 'Close' : 'Open the code';
      toggle.hidden = cases.hidden = failed || mqPlain.matches || typeof WebGL2RenderingContext === 'undefined';
      for (var id in caseButtons) caseButtons[id].setAttribute('aria-pressed', String(mode === id));
      list.hidden = lensBox.hidden = panel.hidden = replay;
      drivePanel.hidden = hud.hidden = !replay;
      playIcon.firstChild.setAttribute('d', playing ? PAUSE : PLAY);
      playButton.setAttribute('aria-label', playing ? 'Pause the replay' : 'Play the replay');
      playButton.title = playing ? 'Pause' : 'Play';
      chips.forEach(function (c, i) {
        c.setAttribute('aria-pressed', String(sel === i + 1));
        c.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      pins.forEach(function (p, i) {
        p.setAttribute('aria-pressed', String(sel === i + 1));
        p.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      hint.textContent = !engine ? (failed || mqPlain.matches ? 'Still image. Use the parts list.' : '') :
        replay ? 'Drag to look around' : open ? 'Select a numbered part' : 'Drag to rotate';
    }

    /* ------------------------------------------------------------ use cases */
    function signed(v, digits) {
      var r = Math.abs(v).toFixed(digits);
      return (+r === 0 ? '' : v < 0 ? '−' : '+') + r;
    }
    function put(node, text) { if (node && node.textContent !== text) node.textContent = text; }
    /* The panel of a use case is built once; the replay then only rewrites its numbers. */
    function renderDrive() {
      var c = CASES[mode], phases = mode === 'acc' ? ACC_PHASES : STEER_PHASES;
      ui = { kpi: {}, live: {}, rows: [], pills: [], charts: [] };
      drivePanel.textContent = '';
      drivePanel.setAttribute('aria-label', c.title + ', browser replay');
      var top = el('div', 'car-parthead car-drivehead');
      top.appendChild(el('h3', 'car-title', c.title));
      top.appendChild(el('span', 'car-stagetag', c.tag));
      drivePanel.appendChild(top);
      var steps = el('ol', 'car-phases');
      steps.setAttribute('aria-label', 'Moments of the replay');
      phases.forEach(function (ph, i) {
        var li = el('li'), b = el('button', '', ph.label);
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        li.appendChild(b);
        steps.appendChild(li);
        ui.pills.push(b);
        on(b, 'click', function () { seek(i); });
      });
      drivePanel.appendChild(steps);
      var live = el('p', 'car-livehead');
      live.appendChild(el('span', 'car-livedot'));
      live.appendChild(document.createTextNode('Live · this browser replay'));
      drivePanel.appendChild(live);
      var dl = el('dl', 'car-kpis car-livekpis');
      dl.dataset.n = String(c.kpis.length);
      c.kpis.forEach(function (k) {
        var d = el('div'), dd = el('dd'), value = el('b', '', '–');
        dd.appendChild(value);
        if (k[2]) dd.appendChild(el('span', '', ' ' + k[2]));
        d.appendChild(el('dt', '', k[1]));
        d.appendChild(dd);
        dl.appendChild(d);
        ui.kpi[k[0]] = value;
      });
      drivePanel.appendChild(dl);
      var plots = el('div', 'car-charts');
      plots.setAttribute('role', 'img');
      plots.setAttribute('aria-label', c.alt);
      c.charts.forEach(function (spec) {
        var fig = el('div', 'car-chart'), plot = el('div', 'car-plot'), svg = document.createElementNS(SVG, 'svg');
        var path = document.createElementNS(SVG, 'path'), dot = el('i', 'car-plot-dot');
        var name = el('p', 'car-chart-label');
        name.appendChild(el('span', '', spec.label));
        if (spec.ref != null) name.appendChild(el('span', 'car-chart-key', spec.refLabel));
        fig.appendChild(name);
        plot.style.height = spec.height + 'px';
        svg.setAttribute('viewBox', '0 0 ' + (HIST - 1) + ' 100');
        svg.setAttribute('preserveAspectRatio', 'none');
        function y(v) { return 90 - (clamp(v, spec.lo, spec.hi) - spec.lo) / (spec.hi - spec.lo) * 80; }
        function rule(t, cls) {
          var g = document.createElementNS(SVG, 'path'), label = el('span', 'car-plot-tick', (t > 0 && spec.lo < 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t));
          g.setAttribute('class', cls);
          g.setAttribute('d', 'M0 ' + y(t).toFixed(1) + 'H' + (HIST - 1));
          svg.appendChild(g);
          label.style.top = y(t).toFixed(1) + '%';
          plot.appendChild(label);
        }
        spec.ticks.forEach(function (t) { rule(t, 'car-plot-grid'); });
        if (spec.ref != null) rule(spec.ref, 'car-plot-refline');
        path.setAttribute('class', spec.bars ? 'car-plot-bars' : 'car-plot-line');
        svg.appendChild(path);
        plot.insertBefore(svg, plot.firstChild);
        if (!spec.bars) plot.appendChild(dot);
        fig.appendChild(plot);
        plots.appendChild(fig);
        ui.charts.push({ spec: spec, path: path, dot: dot, y: y });
      });
      drivePanel.appendChild(plots);
      var codeHead = el('p', 'car-codehead'), where = el('span', 'car-file');
      where.appendChild(el('code', '', c.file));
      where.appendChild(el('span', 'car-what', ' · ' + c.what));
      codeHead.appendChild(where);
      codeHead.appendChild(el('span', 'car-tag', 'Simulated code'));
      drivePanel.appendChild(codeHead);
      var pre = el('pre', 'car-code car-simcode'), code = el('code');
      pre.tabIndex = 0;
      pre.setAttribute('role', 'region');
      pre.setAttribute('aria-label', 'Simulated Python, with live values from this replay');
      pre.dataset.lang = 'python';
      c.code.forEach(function (line) {
        var row = el('span', 'car-codeline');
        highlight(row, line[0]);
        if (line[1]) {
          var value = el('span', 'car-liveval', '–');
          row.appendChild(value);
          ui.live[line[1]] = value;
        }
        if (line[2]) ui.rows.push([row, line[2]]);
        code.appendChild(row);
      });
      pre.appendChild(code);
      drivePanel.appendChild(pre);
      var honest = el('p', 'car-honest');
      honest.appendChild(el('span', '', NOTE));
      honest.appendChild(document.createTextNode(' '));
      honest.appendChild(el('span', '', NOTE_2));
      drivePanel.appendChild(honest);
      var result = el('p', 'car-result');
      result.appendChild(el('span', 'car-tag', 'Project result'));
      result.appendChild(el('b', '', c.result[0]));
      result.appendChild(el('span', 'car-result-text', c.result[1]));
      drivePanel.appendChild(result);
      capTag.textContent = c.tag;
      mini.style.display = mode === 'steer' ? '' : 'none';
      if (mode === 'steer') {
        var tr = getTrack(), d = '', i;
        for (i = 0; i < tr.n; i += 3) d += (i ? 'L' : 'M') + tr.x[i].toFixed(1) + ' ' + tr.z[i].toFixed(1);
        miniPath.setAttribute('d', d + 'Z');
        mini.setAttribute('viewBox', [tr.lo[0] - 8, tr.lo[1] - 8, tr.hi[0] - tr.lo[0] + 16, tr.hi[1] - tr.lo[1] + 16].join(' '));
      }
    }
    /* Numbers, code values, charts and the lit moment, from the current step. */
    function readout() {
      if (!sim || !ui || mode === 'study') return;
      var s = sim.s, v = {}, k, i;
      if (s.kind === 'acc') {
        var has = s.lead >= 0, a = s.ego.act;
        v.v = s.ego.v.toFixed(1);
        v.dist = has ? s.dist.toFixed(1) : '> 50';
        v.rate = has ? signed(s.rate, 1) : '–';
        v.gap = s.gapT >= 0 ? s.gapT.toFixed(2) : '–';
        put(ui.live.dist, v.dist + ' m');
        put(ui.live.rate, has ? v.rate + ' m/s' : '–');
        put(ui.live.gap, s.gapT >= 0 ? v.gap + ' s' : '–');
        put(ui.live.v, v.v + ' m/s');
        put(ui.live.act, signed(a, 2) + (a > .02 ? ' throttle' : a < -.02 ? ' brake' : ' coast'));
        put(ui.live.n, s.gapT >= 0 ? s.n05.toFixed(1) : '–');
        put(ui.live.reward, s.gapT >= 0 ? signed(s.reward, 2) : '–');
        put(liveLine, v.v + ' m/s · gap ' + (s.gapT >= 0 ? v.gap + ' s' : '–'));
      } else {
        v.act = signed(s.act, 2);
        v.jerk = s.jerk.toFixed(2);
        v.err = Math.abs(s.err).toFixed(2);
        put(ui.live.lf, s.lidar[0].toFixed(1) + ' m');
        put(ui.live.ll, s.lidar[1].toFixed(1) + ' m');
        put(ui.live.lr, s.lidar[2].toFixed(1) + ' m');
        put(ui.live.phi, signed(s.phi * 180 / PI, 1) + '°');
        put(ui.live.err, v.err + ' m');
        put(ui.live.side, s.err < 0 ? '−1' : '+1');
        put(ui.live.last, signed(s.last, 2));
        put(ui.live.act, v.act);
        put(ui.live.jerk, v.jerk);
        put(ui.live.reward, signed(s.reward, 2));
        put(liveLine, 'steer ' + v.act + ' · error ' + v.err + ' m');
        for (i = 0; i < ui.rows.length; i++) ui.rows[i][0].classList.toggle('is-on', (ui.rows[i][1] === 'jerky') === (s.jerk >= .4));
        var c = sim.centre();
        miniDot.setAttribute('cx', c[0].toFixed(1));
        miniDot.setAttribute('cy', c[1].toFixed(1));
      }
      for (k in ui.kpi) put(ui.kpi[k], v[k]);
      var h = s.hist, n = h.n, x0 = HIST - n;
      ui.charts.forEach(function (ch) {
        var data = h[ch.spec.id], d = '', pen = false, j;
        if (ch.spec.bars) {
          var base = ch.y(0).toFixed(1);
          for (j = 0; j < n; j++) d += 'M' + (x0 + j - .5) + ' ' + base + 'V' + ch.y(data[j]).toFixed(1) + 'h1V' + base + 'Z';
        } else {
          for (j = 0; j < n; j++) {
            if (ch.spec.id === 'gap' && data[j] < 0) { pen = false; continue; }
            d += (pen ? 'L' : 'M') + (x0 + j) + ' ' + ch.y(data[j]).toFixed(1);
            pen = true;
          }
          var lastV = n ? data[n - 1] : 0, hide = !n || (ch.spec.id === 'gap' && lastV < 0);
          ch.dot.style.display = hide ? 'none' : '';
          if (!hide) ch.dot.style.top = ch.y(lastV).toFixed(1) + '%';
        }
        ch.path.setAttribute('d', d);
      });
      var now = sim.phase(), phases = s.kind === 'acc' ? ACC_PHASES : STEER_PHASES;
      if (now !== shown) {
        /* A phase that arrives on its own is announced. A seek and the first frame announce themselves. */
        if (shown >= 0 && playing) status.textContent = phases[now].say + '.';
        shown = now;
        ui.pills.forEach(function (b, q) { b.setAttribute('aria-pressed', String(q === now)); });
        capText.textContent = phases[now].say;
      }
    }
    function say() {
      var s = sim.s, phases = s.kind === 'acc' ? ACC_PHASES : STEER_PHASES, text = phases[sim.phase()].say + '. ';
      if (s.kind === 'acc') {
        text += 'Speed ' + s.ego.v.toFixed(1) + ' metres per second' + (s.gapT >= 0 ? ', time gap ' + s.gapT.toFixed(2) + ' seconds.' : ', no car within 50 metres.');
      } else text += 'Steering ' + s.act.toFixed(2) + ', change ' + s.jerk.toFixed(2) + ', path error ' + Math.abs(s.err).toFixed(2) + ' metres.';
      return text;
    }
    /* Camera goals for the scene. The steering camera trails the heading, so the car is seen to turn. */
    function aim(dt, snap) {
      var s = sim.s, c = CASES[s.kind], k = snap ? 1 : 1 - Math.exp(-dt / 520), ahead, dist, moved = false;
      cam.pitch = c.pitch;
      if (s.kind === 'acc') {
        var gap = s.lead >= 0 ? Math.min(s.dist, 26) : 20;
        cam.x = s.ego.x + s.ego.v * carry; cam.z = 0; cam.heading = 0;
        ahead = 3.5 + gap * .36; dist = 31 + gap * .42;
      } else {
        var p = sim.centre(), turn = wrapPi(s.h - cam.heading);
        cam.x = p[0] + Math.cos(s.h) * s.v * carry; cam.z = p[1] + Math.sin(s.h) * s.v * carry;
        cam.heading = snap ? s.h : wrapPi(cam.heading + turn * (1 - Math.exp(-dt / 620)));
        if (Math.abs(turn) > .002) moved = true;
        ahead = 2.4; dist = 31;
      }
      if (Math.abs(ahead - cam.ahead) > .01 || Math.abs(dist - cam.dist) > .01) moved = true;
      cam.ahead += (ahead - cam.ahead) * k; cam.dist += (dist - cam.dist) * k;
      return moved && !snap;
    }
    function advance(dt) {
      var sec = dt / 1000, s = sim.s, n = 0, i;
      carry += sec; clock += sec; played += sec;
      while (carry >= SIM_DT && n++ < 8) { sim.step(); carry -= SIM_DT; }
      if (carry > SIM_DT) carry = 0;
      /* Wheels turn slower than true, and never far in one frame, so spokes do not strobe. */
      var speeds = s.kind === 'acc' ? [s.ego.v, s.cars[0].v, s.cars[1].v] : [s.v];
      for (i = 0; i < speeds.length; i++) rolled[i] = (rolled[i] + Math.min(speeds[i] * sec / CAR.wheel * .4, .2)) % TAU;
      /* A replay nobody touches stops after a while and waits for Play. */
      if (played > 150) setPlaying(false, true);
    }
    /* What the engine draws in a driving scene. */
    function driveState() {
      var s = sim.s, c = CASES[s.kind], cars = [], ego, gap = [0, 0, 0, 0], arrive = 1 - sstep(.3, 1, blend);
      if (s.kind === 'acc') {
        var e = s.ego, ex = e.x + e.v * carry;
        ego = { x: ex, z: 0, yaw: 0, pitch: clamp(e.a * .0042, -.02, .012), roll: 0, steer: 0, spin: rolled[0], brake: e.act < -.05 };
        s.cars.forEach(function (o, i) {
          var ox = o.x + o.v * carry;
          cars.push({
            x: ox, z: o.z, yaw: o.yaw, pitch: clamp(o.a * .0042, -.02, .012), roll: 0, steer: o.yaw * 1.8, spin: rolled[i + 1], brake: !!o.brake,
            paint: LIVERY[i].paint, accent: LIVERY[i].accent, haze: Math.max(arrive, sstep(40, 57, Math.abs(ox - ex)))
          });
        });
        if (s.lead >= 0) gap = [CAR.front, CAR.front + s.dist + s.rate * carry, CAR.front + ACC.gap * e.v, s.gapT >= 0 ? 1 - sstep(1.1, 1.7, s.gapT) : 0];
      } else {
        var p = sim.centre();
        ego = {
          x: p[0] + Math.cos(s.h) * s.v * carry, z: p[1] + Math.sin(s.h) * s.v * carry, yaw: s.h, pitch: 0,
          roll: -clamp(s.v * s.v * Math.tan(s.delta) / CAR.base * .0034, -.03, .03), steer: s.delta, spin: rolled[0], brake: false
        };
      }
      /* Seen from the side, the camera steps back, rises a little and aims nearer the car. */
      var side = Math.sin(orbit * PI / 180);
      side *= side;
      return {
        kind: s.kind, blend: blend, ego: ego, cars: cars, hit: s.lidar, on: zoneOn, gap: gap, time: clock, range: LIDAR_RANGE, fog: c.fog,
        cam: {
          x: cam.x, z: cam.z, heading: cam.heading, ahead: cam.ahead * (1 - .45 * side), lift: cam.lift,
          dist: cam.dist * (1 + .3 * side), pitch: cam.pitch + 7 * side, orbit: orbit
        }
      };
    }
    /* Labels that follow things in the scene: the cars, and the 2.0 s line. */
    function placeTags() {
      if (hud.hidden || !engine || !sim) return;
      var s = sim.s, w = art.clientWidth, h = art.clientHeight, i;
      function place(tag, text, point) {
        var p = text ? engine.spot(point) : null;
        if (!p || p[0] < .08 || p[0] > .92 || p[1] < .24 || p[1] > .9) { if (!tag.hidden) tag.hidden = true; return; }
        put(tag, text);
        if (tag.hidden) tag.hidden = false;
        tag.style.transform = 'translate(' + (p[0] * w).toFixed(1) + 'px,' + (p[1] * h).toFixed(1) + 'px)';
      }
      if (s.kind !== 'acc' || blend < 1) { for (i = 0; i < tags.length; i++) if (!tags[i].hidden) tags[i].hidden = true; return; }
      var ex = s.ego.x + s.ego.v * carry;
      for (i = 0; i < 2; i++) {
        var o = s.cars[i], ox = o.x + o.v * carry, rel = ox - ex, text = '';
        if (rel < 44 && rel > -3) {
          if (i === 1 && o.z > 2.4) text = 'Car beside';
          else if (i === 1 && o.z > .25) text = 'Cuts in';
          else if (s.lead === i) text = 'Lead car';
        }
        place(tags[i], text, [ox, 1.5, o.z]);
      }
      place(tags[2], s.lead >= 0 ? '2.0 s' : '', [ex + CAR.front + ACC.gap * s.ego.v, 0, -1.75]);
    }
    function seek(k) {
      if (!sim || mode === 'study') return;
      k = clamp(k | 0, 0, 3);
      sim.seek(k, !playing);
      carry = 0; played = 0; tick = -1;
      touch();
      aim(0, true);
      readout();
      status.textContent = say();
      schedule();
    }
    function setPlaying(value, auto) {
      if (playing === value || mode === 'study') return;
      playing = value;
      played = 0;
      last = 0;
      if (!auto) touch();
      status.textContent = playing ? 'Replay running.' : auto ? 'Replay paused. Press play to run it again.' : 'Replay paused. ' + say();
      renderState();
      readout();
      schedule();
    }
    function setMode(next, silent) {
      if (next === mode || (next !== 'study' && !CASES[next])) return;
      if (next !== 'study' && (failed || lost || mqPlain.matches || typeof WebGL2RenderingContext === 'undefined')) return;
      var still = lite(), from = mode;
      mode = next;
      touch();
      if (mode === 'study') {
        playing = false;
        if (still || !engine) { blend = 0; sim = null; }
        if (!silent) status.textContent = 'Car study.';
      } else {
        if (open) { open = false; sel = 0; }
        /* From one use case to the other: cut to the car, then pull back again. */
        if (from !== 'study') blend = 0;
        sim = mode === 'acc' ? AccSim() : SteerSim();
        carry = 0; played = 0; tick = -1; shown = -1;
        orbit = orbitTo = CASES[mode].orbit;
        zoneOn[0] = zoneOn[1] = zoneOn[2] = 0;
        playing = !still;
        if (still) { sim.seek(1, true); blend = 1; T = 0; }
        aim(0, true);
        renderDrive();
        status.textContent = CASES[mode].title + '. ' + (still ? 'Still frame of the browser replay. Press play to run it.' : 'Browser replay running.');
      }
      renderState();
      renderBody();
      readout();
      described = -1;
      if (engine) { slider(true); schedule(); } else wake();
    }

    /* ------------------------------------------------------------- actions */
    function touch() { lastTouch = performance.now(); }
    function setOpen(value, quiet) {
      if (open === value) return;
      if (value && mode !== 'study') setMode('study', true);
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
      if (n && mode !== 'study') setMode('study', true);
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
    on(toggle, 'click', function () { if (mode !== 'study') setMode('study'); else setOpen(!open); });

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
        mode = 'study'; sim = null; blend = 0; playing = false;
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
        art.setAttribute('aria-label', mode !== 'study' ? 'Look around the car. Drag sideways or use the arrow keys. Enter pauses or plays the replay.' :
          'Rotate the car. Drag sideways or use the arrow keys. Enter opens or closes the code view.');
        art.setAttribute('aria-valuemin', '0');
        art.setAttribute('aria-valuemax', '359');
        describe();
      } else ['role', 'tabindex', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'].forEach(function (a) { art.removeAttribute(a); });
    }
    var described = -1;
    function describe() {
      var deg = ((Math.round(mode !== 'study' ? orbitTo - CASES[mode].orbit : yawTo - HOME_YAW) % 360) + 360) % 360;
      if (deg === described) return;
      described = deg;
      art.setAttribute('aria-valuenow', String(deg));
      art.setAttribute('aria-valuetext', deg + ' degrees');
    }
    function state() {
      return {
        yaw: yaw, pitch: lerp(16.5, 21, T * T * (3 - 2 * T)), open: T, dim: dims, sel: sels, dark: dark(), page: page, reflect: !(last && quality > 1),
        drive: sim && (blend > 0 || mode !== 'study') ? driveState() : null
      };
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
      } else if (!still && !open && !drag && T === 0 && !sim) {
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
      if (sim) {
        /* A use case: fade the scene in or out, step the replay, ease the camera. */
        var go = mode !== 'study', to = go ? 1 : 0;
        if (blend !== to) {
          blend = lite() ? to : clamp(blend + (go ? dt / 950 : -dt / 700), 0, 1);
          moving = moving || blend !== to;
        }
        if (go && playing) { advance(dt); moving = true; }
        if (orbit !== orbitTo) {
          orbit += (orbitTo - orbit) * (1 - Math.exp(-dt / (drag ? 34 : 90)));
          if (Math.abs(orbit - orbitTo) < .03) orbit = orbitTo;
          moving = moving || orbit !== orbitTo;
        }
        if (aim(dt, false)) moving = true;
        for (i = 0; i < 3; i++) {
          var lit = sim.s.lidar[i] < LIDAR_RANGE - .05 ? 1 : 0;
          if (zoneOn[i] !== lit) {
            zoneOn[i] += (lit - zoneOn[i]) * (playing ? 1 - Math.exp(-dt / 130) : 1);
            if (Math.abs(zoneOn[i] - lit) < .01) zoneOn[i] = lit; else moving = true;
          }
        }
        var beat = Math.floor(sim.s.n / CTRL_EVERY);
        if (beat !== tick) { tick = beat; readout(); }
        if (!go && blend === 0) sim = null;
      }
      last = moving ? now : 0;
      if (moving) raf = requestAnimationFrame(frame);
      size();
      var t0 = performance.now();
      try {
        engine.draw(state());
      } catch (error) {
        /* A driving scene that cannot be built leaves the study as it was. */
        if (!sim) throw error;
        sim = null; blend = 0; mode = 'study'; playing = false;
        cases.remove();
        renderState();
        if (window.console && console.info) console.info('Car study: the driving scene is unavailable.');
        engine.draw(state());
      }
      drawMs = performance.now() - t0;
      draws++;
      if (!art.classList.contains('is-live')) art.classList.add('is-live');
      placePins();
      placeTags();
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
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: yawTo, orbit: orbitTo, moved: false, width: art.clientWidth || 1 };
      try { art.setPointerCapture(e.pointerId); } catch (_) {}
    });
    on(art, 'pointermove', function (e) {
      if (!engine || !e.isPrimary) return;
      if (drag && drag.id === e.pointerId) {
        var dx = e.clientX - drag.x;
        if (!drag.moved && Math.abs(dx) < 6) return;
        drag.moved = true;
        art.classList.add('is-dragging');
        if (mode !== 'study') look(drag.orbit + dx * 250 / drag.width);
        else turn(drag.yaw + dx * 250 / drag.width);
      } else if (e.pointerType === 'mouse' && !e.buttons && mode === 'study') {
        var f = fractions(e), hit = engine.pick(f[0], f[1]), want = open ? (hit > 0 ? 1 : 0) : (hit >= 0 ? 1 : 0);
        if (want !== hover) { hover = want; art.classList.toggle('is-target', !!want); }
      }
    });
    function release(e, cancelled) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag;
      drag = null;
      art.classList.remove('is-dragging');
      if (cancelled || d.moved || !engine || !e || mode !== 'study') { schedule(); return; }
      var f = fractions(e), hit = engine.pick(f[0], f[1]);
      if (!open) { if (hit >= 0) setOpen(true); }
      else if (hit > 0) select(sel === hit ? 0 : hit, true);
      else if (sel) select(0, true);
    }
    on(art, 'pointerup', function (e) { release(e, false); });
    on(art, 'pointercancel', function (e) { release(e, true); });
    on(art, 'lostpointercapture', function (e) { release(e, true); });
    on(art, 'pointerleave', function () { if (hover) { hover = 0; art.classList.remove('is-target'); } });
    function look(to) {
      touch();
      orbitTo = to;
      schedule();
    }
    function lookHome() { look(CASES[mode].orbit + 360 * Math.round((orbitTo - CASES[mode].orbit) / 360)); }
    on(art, 'dblclick', function () {
      if (mode !== 'study') lookHome();
      else turn(HOME_YAW + 360 * Math.round((yawTo - HOME_YAW) / 360));
    });
    on(art, 'keydown', function (e) {
      if (!engine || e.altKey || e.ctrlKey || e.metaKey) return;
      var step = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 45, PageDown: -45 }[e.key];
      if (mode !== 'study') {
        if (step) { e.preventDefault(); look(orbitTo + step); }
        else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); lookHome(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlaying(!playing); }
        else if (e.key === 'Escape') { e.preventDefault(); setMode('study'); }
        return;
      }
      if (step) { e.preventDefault(); turn(yawTo + step); }
      else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); turn(HOME_YAW + 360 * Math.round((yawTo - HOME_YAW) / 360)); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); }
      else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); }
    });

    /* ------------------------------------------------------------ lifecycle */
    function policy() {
      if (mqPlain.matches && engine) { engine.dispose(); engine = null; art.classList.remove('is-live'); slider(false); if (canvas) { canvas.remove(); canvas = null; } }
      if (calm()) { T = open ? 1 : 0; }
      if (mqPlain.matches && mode !== 'study') { mode = 'study'; sim = null; blend = 0; playing = false; }
      if (mode !== 'study' && playing && lite()) { playing = false; blend = 1; }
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
    function replayStats() {
      var s = sim.s, o = { kind: s.kind, time: +s.t.toFixed(2), moment: sim.phase(), lidar: [s.lidar[0], s.lidar[1], s.lidar[2]] };
      if (s.kind === 'acc') {
        o.speed = s.ego.v; o.distance = s.dist; o.change = s.rate; o.gap = s.gapT; o.action = s.ego.act; o.lead = s.lead; o.minGap = s.min; o.reward = s.reward;
      } else {
        o.action = s.act; o.jerk = s.jerk; o.jerkMax = s.jerkMax; o.error = Math.abs(s.err); o.errorMax = s.max; o.errorMean = s.count ? s.sum / s.count : 0; o.reward = s.reward;
      }
      return o;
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
      /* 'acc', 'steer' or 'study'. */
      drive: function (id) { setMode(CASES[id] ? id : 'study'); },
      play: function (value) { setPlaying(value !== false); },
      moment: seek,
      dispose: dispose,
      stats: function () {
        return {
          live: !!engine, failed: failed, open: open, selected: sel ? PARTS[sel - 1].id : null, lens: lens, progress: T, yaw: yaw,
          quality: quality, draws: draws, scheduled: !!raf, buildMs: Math.round(buildMs), drawMs: +drawMs.toFixed(2),
          triangles: engine ? engine.triangles : 0, vertices: engine ? engine.vertices : 0, calls: engine ? engine.calls : 0,
          buffer: canvas ? [canvas.width, canvas.height] : null,
          mode: mode, playing: playing, blend: blend, replay: sim ? replayStats() : null
        };
      },
      /* Still frame for the poster files. Draws and reads back in one task. */
      still: function (width, height, opts) {
        if (!engine) return null;
        opts = opts || {};
        var keep = [canvas.width, canvas.height], s = state();
        if (!opts.drive) s.drive = null;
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
