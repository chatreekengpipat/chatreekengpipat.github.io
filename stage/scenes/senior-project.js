/* Scenario stage · senior-project.html · world "rl", movers kit.
   A training floor round a rolling road: the ego sedan with its roof LiDAR and a lead car on the rig,
   and the DDPG loop as eight machines in two rows behind it. Deep reinforcement learning (DDPG,
   TensorFlow 2, CARLA 0.9.9). Every figure, name and formula below is on the page; the three
   concept situations at the end (collision, replay batch, soft update) show no measurement. */
CKStage.define('senior-project', {
  world: 'rl',
  custom: 'road',
  road: { at: [0, 2.25] },
  hub: 'sim',
  tags: 'M',
  levels: ['Sensor', 'State', 'Actor', 'Simulator', 'Reward', 'Learner'],
  camera: { yaw: -.62, pitch: .54, phone: { pitch: .64 } },
  stations: [
    { id: 'ego', label: 'Ego sedan', sub: 'LiDAR · 20 m · 3 zones',
      about: 'LiDAR ray_cast: range 20 m, 1 channel, 56K points a second, split into three angular zones. The collision sensor flags the end of an episode on impact.' },
    { id: 'state', part: 'state', at: [-2.4, .35], opt: { label: 'STATE', head: '7 / 4 DIM' }, label: 'State vector', sub: 'steer 7-dim · ACC 4-dim',
      about: 'Steering: three LiDAR zones, angle_diff, dist_from_track, position_factor, last_action. ACC: dist_obstacle, dist_change, dist_in_seconds, car_velocity.' },
    { id: 'actor', part: 'actor', at: [0, .35], opt: { label: 'ACTOR', head: 'PI(S)' }, label: 'Actor π(s)', sub: '256 · 256 · 128 · tanh',
      about: 'Dense 256, 256 and 128, BatchNorm after the first two. The tanh output bounds the action to [-1, +1]. Actor learning rate 1e-4.' },
    { id: 'noise', part: 'noise', at: [2.4, .35], opt: { label: 'OU NOISE', head: 'SIGMA 0.2' }, label: 'OU noise', sub: 'μ 0.0 · θ 0.15 · σ 0.2',
      about: 'Ornstein-Uhlenbeck noise is correlated in time. Plain Gaussian noise would make jittery exploration, unsuitable for a system with momentum like a car.' },
    { id: 'sim', part: 'sim', at: [4.7, -.775], rot: -Math.PI / 2, flip: true, opt: { label: 'CARLA', head: 'V 0.9.9' }, label: 'CARLA 0.9.9', sub: 'state s · reward r · done',
      about: 'The simulator applies the action and hands back the next state, the reward and done. Both tasks run on the Town03 map.' },
    { id: 'reward', part: 'reward', at: [2.4, -1.9], flip: true, opt: { label: 'REWARD' }, label: 'Reward', sub: 'cos φ · 1 − n × |2 − T|',
      about: 'Steering: cos(φ) − 0.1 × dist_from_track, or −1 for a jerk. ACC: 1 − n × |2 − T| with n = 1.0 when too far and 0.5 when too close.' },
    { id: 'buffer', part: 'buffer', at: [0, -1.9], flip: true, opt: { label: 'REPLAY', cap: '100K' }, label: 'Replay buffer', sub: 'deque · max 100,000',
      about: 'Stores (s, a, r, s\', done). Batches of 64 are sampled uniformly at random, which breaks the temporal correlation between consecutive samples.' },
    { id: 'critic', part: 'critic', at: [-2.4, -1.9], flip: true, opt: { label: 'CRITIC', head: 'Q(S A)' }, label: 'Critic Q(s, a)', sub: 'MSE · y = r + γ·Q_target',
      about: 'A state branch and an action branch are concatenated mid-network, then Dense 256, 128 and 1. Critic learning rate 1e-3, γ = 0.99.' },
    { id: 'target', part: 'target', at: [-4.7, -.775], rot: Math.PI / 2, flip: true, opt: { label: 'TAU 0.005', head: 'TARGET' }, label: 'Target nets', sub: 'soft update · τ = 0.005',
      about: 'Target actor and target critic. Soft update: θ_target ← τ·θ + (1 − τ)·θ_target.' }
  ],
  tracks: [
    { id: 'daq', kind: 'belt', via: ['ego', 'state'], opt: { trim: [.22, .24] } },
    { id: 'acting', kind: 'belt', via: ['state', 'actor', 'noise', [4.7, .35], 'sim'] },
    { id: 'bypass', kind: 'gantry', via: ['actor', 'sim'], opt: { side: -1, off: 1.2 } },
    { id: 'scoring', kind: 'belt', via: ['sim', [4.7, -1.9], 'reward'] },
    { id: 'store', kind: 'arm', via: ['reward', 'buffer'] },
    { id: 'learning', kind: 'belt', via: ['buffer', 'critic', [-4.7, -1.9], 'target'] },
    { id: 'back', kind: 'belt', via: ['target', [-4.7, .35], 'state'] }
  ],
  scenarios: [
    {
      id: 'step', name: 'One training step', drive: 'steer',
      blurb: 'Steering task: one reading goes round the whole loop and teaches both networks.',
      token: { part: 'card', label: 's, a, r, s\'', opt: { state: 'none' } },
      steps: [
        { at: 'ego', act: 'scan', level: 0, code: [2, 2], say: 'LiDAR ray_cast, range 20 m: one sweep, split into three angular zones.' },
        { at: 'state', act: 'pack7', level: 1, code: [2, 2], set: { state: 's' }, say: 'carla_steer_env packs seven values. The seventh is last_action.' },
        { at: 'actor', act: 'forward', level: 2, code: [2, 2], set: { state: 'sa' }, say: 'Actor π(s): Dense 256, 256, 128, then tanh. One steering value in [-1, +1].' },
        { at: 'noise', act: 'mix', level: 2, code: [2, 2], say: 'OU noise is added for exploration: μ 0.0, θ 0.15, σ 0.2.' },
        { at: 'sim', act: 'step', level: 3, code: [3, 3], say: 'CARLA applies the action and returns the next state, the reward and done.' },
        { at: 'reward', act: 'high', level: 4, code: [3, 3], set: { state: 'sar' }, say: 'Reward = cos(φ) − 0.1 × dist_from_track while steering changes by less than 0.4.' },
        { at: 'buffer', act: 'store', level: 5, code: [4, 4], set: { state: 'stored' }, say: 'The transition (s, a, r, s\', done) joins the deque, max 100,000.' },
        { at: 'critic', act: 'fit', level: 5, code: [5, 9], say: 'A batch of 64 trains the critic on y = r + γ·Q_target(s\', π_target(s\')).',
          emit: [{ token: 'grad', to: 'actor', kind: 'air', label: '∇Q · ∇π' }] }
      ],
      code: { lang: 'python', title: 'train.py · one DDPG step (sketch)', lines: [
        '# steer task: 7-dim state, one steering action',
        'action = actor(state) + ou_noise()          # tanh, [-1, +1]',
        'next_state, reward, done = env.step(action) # CARLA 0.9.9',
        'buffer.add(state, action, reward, next_state, done)',
        's, a, r, s2, d = buffer.sample(64)          # uniform, random',
        'y = r + 0.99 * q_target(s2, pi_target(s2))  # gamma = 0.99',
        'critic_loss = mse(y, q(s, a))               # critic_lr = 1e-3',
        'actor_loss = -mean(q(s, pi(s)))             # actor_lr = 1e-4',
        'theta_t = 0.005 * theta + 0.995 * theta_t   # soft update'
      ] },
      result: { title: 'DDPG hyperparameters', head: ['Parameter', 'Value', 'Meaning'], rows: [
        ['Actor LR', '1e-4', 'Actor learning rate'],
        ['Critic LR', '1e-3', 'Critic learning rate, 10× higher'],
        ['Gamma (γ)', '0.99', 'Discount factor for future reward'],
        ['Tau (τ)', '0.005', 'Soft update rate for target networks'],
        ['Batch size', '64', 'Samples per gradient update'],
        ['Buffer size', '100K', 'Max transitions stored']
      ], note: 'One step fills one transition card. Each task trained for 5,000 episodes of such steps.' }
    },
    {
      id: 'acc', name: 'Car following · 2 s gap', drive: 'follow',
      blurb: 'Adaptive cruise control: hold a two-second time gap behind the lead car.',
      token: { part: 'card', label: 'T → 2 s', opt: { state: 'none' } },
      camera: { yaw: .3, pitch: .5, at: ['ego', 'state', 'actor'], fit: .72 },
      steps: [
        { at: 'ego', act: 'range', level: 0, code: [2, 3], say: 'The ego starts at 10 to 15 m/s. The lead car cruises at a fixed 6 to 10 m/s.' },
        { at: 'state', act: 'pack4', level: 1, code: [5, 5], set: { state: 's' }, say: 'Four values: dist_obstacle, dist_change, dist_in_seconds, car_velocity.' },
        { at: 'actor', act: 'forward', level: 2, code: [5, 5], set: { state: 'sa' }, say: 'The actor sets throttle or brake on one continuous axis.' },
        { at: 'sim', act: 'step', level: 3, code: [5, 5], say: 'CARLA moves both cars one step and measures the new time gap T.' },
        { at: 'reward', act: 'high', level: 4, code: [6, 6], set: { state: 'sar' }, say: 'Reward = 1 − n × |2 − T|. The maximum, 1.0, sits exactly at T = 2 s.' },
        { at: 'buffer', act: 'store', level: 5, code: [6, 6], set: { state: 'stored' }, say: 'Stored, replayed, learned: after 5,000 episodes the gap settles near 2 s.' }
      ],
      code: { lang: 'python', title: 'carla_acc_env.py · setup (sketch)', lines: [
        '# Town03, 2-second following distance',
        'ego  = spawn(-145.5, 100.0, 0.5)   # 10 to 15 m/s at start',
        'lead = spawn(-145.5,  80.0, 0.5)   # 6 to 10 m/s, fixed',
        'target_gap = 2.0                   # seconds',
        'T = dist_in_seconds                # distance / velocity',
        'reward = 1 - n * abs(2 - T)'
      ] },
      result: { title: 'ACC test, 10 runs', head: ['Mode', 'Result', 'Target / metric'], rows: [
        ['Normal', '1.914 s', 'Target 2.000 s · error 0.086 s (4.3%)'],
        ['Challenge (decel lead)', 'Adaptive', 'Reactive braking verified']
      ], note: 'Average time gap 1.914 s against the 2.000 s target: 4.3% error.' }
    },
    {
      id: 'smooth', name: 'Steering smoothness', drive: 'jerk',
      blurb: 'A sudden steering change costs −1. The agent learns to steer without jerks.',
      token: { part: 'card', label: '|Δa| ≥ 0.4', opt: { state: 'none' } },
      camera: { yaw: .95, pitch: .52, at: ['ego', 'state', 'actor', 'reward'], fit: .8 },
      steps: [
        { at: 'ego', act: 'scan', level: 0, code: [1, 1], say: 'Throttle is fixed. The agent only steers along the reference path.' },
        { at: 'state', act: 'pack7', level: 1, code: [1, 1], set: { state: 's' }, say: 'Seven values describe the car on the path.' },
        { at: 'state', act: 'last', level: 1, code: [2, 2], say: 'Model 4 added last_action, the previous steering. That was the breakthrough.' },
        { at: 'actor', act: 'jerk', level: 2, code: [4, 5], set: { state: 'open' }, say: 'A steering change of 0.4 or more between two steps is a jerk.' },
        { at: 'reward', act: 'low', level: 4, code: [4, 5], say: 'Jerk penalty: the reward is −1 instead of cos(φ) − 0.1 × dist_from_track.' },
        { at: 'buffer', act: 'store', level: 5, code: [5, 5], set: { state: 'stored' }, say: 'The −1 is stored with its transition and comes back in later batches.' },
        { at: 'critic', act: 'fit', level: 5, code: [2, 3], say: 'The critic learns that value. Its gradient teaches the actor smooth manoeuvres.',
          emit: [{ token: 'grad', to: 'actor', kind: 'air', label: '∇Q · ∇π' }] }
      ],
      code: { lang: 'python', title: 'carla_steer_env.py · reward (sketch)', lines: [
        '# 7-dim state; last_action is the previous steering',
        'if abs(action - last_action) < 0.4:',
        '    reward = cos(phi) - 0.1 * dist_from_track',
        'else:',
        '    reward = -1.0                       # jerk penalty',
        'if collision: reward = -10.0',
        'if dist_from_track > 3: reward = -5.0   # out of track'
      ] },
      result: { title: 'Steering reward terms', head: ['Term', 'When', 'Why'], rows: [
        ['cos(φ)', 'every step', '1 when the heading matches the path'],
        ['−0.1 × dist_from_track', 'every step', 'linear penalty on lateral drift'],
        ['−1', '|action − last_action| ≥ 0.4', 'jerk penalty'],
        ['−10 / −5', 'collision / over 3 m off track', 'end a failed episode quickly']
      ], note: 'DDPG outputs a continuous steering value, and the jerk penalty keeps it smooth for passengers.' }
    },
    {
      id: 'warmup', name: 'Warm-up, then learning', drive: 'explore',
      blurb: 'Random actions seed the replay buffer before the first gradient update.',
      token: { part: 'card', label: 'random a', opt: { state: 'open' } },
      camera: { yaw: .3, pitch: .58, at: ['ego', 'actor', 'noise', 'sim', 'buffer'] },
      steps: [
        { at: 'noise', act: 'wild', level: 2, code: [4, 5], say: 'Warm-up: 1,000 random steps for steering, 500 for ACC, before any update.' },
        { at: 'sim', act: 'step', level: 3, code: [2, 3], say: 'CARLA runs each random action and reports what happened.' },
        { at: 'buffer', act: 'warmup', level: 5, code: [4, 5], set: { state: 'stored' }, say: 'The steps populate the replay buffer with diverse experience.' },
        { at: 'critic', act: 'fit', level: 5, code: [6, 6], say: 'Only then do gradient updates begin: stable early training.',
          emit: [{ token: 'grad', to: 'actor', kind: 'air', label: '∇Q · ∇π' }] },
        { at: 'actor', act: 'forward', level: 2, code: [2, 3], set: { state: 'sa' }, say: 'From here the actor decides the action.' },
        { at: 'noise', act: 'mix', level: 2, code: [2, 3], say: 'OU noise keeps exploring round it, correlated in time, not jittery.' }
      ],
      code: { lang: 'python', title: 'train.py · command line', lines: [
        '# 5,000 episodes per task',
        'python train.py --task steer --episodes 5000',
        'python train.py --task acc --episodes 5000',
        '# warm-up: random actions seed the replay buffer',
        '#   steering 1,000 steps · ACC 500 steps',
        '# checkpoint every 500 episodes, best model over 50',
        'python train.py --task steer --resume \\',
        '    models/steer_xxx/best_model'
      ] },
      result: { title: 'Training methodology', head: ['Parameter', 'Steering', 'ACC'], rows: [
        ['Total episodes', '5,000', '5,000'],
        ['Warm-up steps', '1,000', '500'],
        ['Save interval', '500 ep', '500 ep'],
        ['Moving average', '50 ep', '50 ep']
      ], note: 'The warm-up fills the buffer before any gradient update, which is critical for stable early training.' }
    },
    {
      id: 'challenge', name: 'Unseen path · 0.693 m', drive: 'challenge',
      blurb: 'The generalisation test: a path the agent never drove in training.',
      token: { part: 'card', label: 'test run', opt: { state: 'none' } },
      stream: { count: 1 },
      camera: { yaw: .8, pitch: .44, at: ['ego', 'state', 'actor'], fit: .7 },
      steps: [
        { at: 'ego', act: 'scan', level: 0, code: [3, 4], say: 'Challenge mode: test.py drives a different path from the training one.' },
        { at: 'state', act: 'pack7', level: 1, code: [5, 5], set: { state: 's' }, say: 'The same seven values, read on an unseen path.' },
        { at: 'actor', act: 'smooth', level: 2, code: [5, 5], set: { state: 'sampled' }, say: 'The trained actor steers along it.' },
        { at: 'sim', act: 'step', level: 3, code: [2, 2], say: 'Ten independent runs per mode, on the Town03 map.' },
        { at: 'sim', act: 'evaluate', level: 3, code: [6, 7], say: 'Average path error 0.693 m, against 0.613 m on the training path.' }
      ],
      code: { lang: 'python', title: 'test.py · evaluation protocol', lines: [
        '# every trained model, two modes',
        '# 10 independent runs per mode',
        '#   normal:    the path used for training',
        '#   challenge: a different path',
        '# measures track error, plots path trace and actions',
        'normal    = 0.613   # m, average path error',
        'challenge = 0.693   # m, unseen path'
      ] },
      result: { title: 'Steering test, 10 runs', head: ['Mode', 'Result', 'Metric'], rows: [
        ['Normal', '0.613 m', 'Minimise average path error'],
        ['Challenge (unseen path)', '0.693 m', 'Generalisation test']
      ], note: 'Almost as good on the unseen path: the agent learned general steering, not one route.' }
    },
    {
      id: 'brake', name: 'Lead car decelerates', drive: 'brake',
      blurb: 'ACC challenge mode: the lead car slows mid-episode and the agent must brake.',
      token: { part: 'card', label: 'dist_change', opt: { state: 'none' } },
      camera: { yaw: .44, pitch: .46, at: ['ego', 'state', 'actor'], fit: .66 },
      steps: [
        { at: 'ego', act: 'range', level: 0, code: [3, 3], say: 'Challenge mode: the lead car slows from about 10 m/s to 3 to 6 m/s.' },
        { at: 'state', act: 'pack4', level: 1, code: [3, 3], set: { state: 's' }, say: 'dist_change, the rate of distance change, lets the agent brake ahead of time.' },
        { at: 'actor', act: 'brake', level: 2, code: [7, 7], set: { state: 'sa' }, say: 'The actor reduces throttle and applies the brake.' },
        { at: 'sim', act: 'step', level: 3, code: [7, 7], say: 'CARLA applies it: reactive control, not just steady-state following.' },
        { at: 'reward', act: 'mid', level: 4, code: [4, 4], set: { state: 'sar' }, say: 'While the gap is short of 2 s the reward dips, at half weight: n = 0.5.' }
      ],
      code: { lang: 'python', title: 'carla_acc_env.py · 4-dim state (sketch)', lines: [
        'state = [',
        '  dist_obstacle,    # [0, 1]  forward distance, max 50 m',
        '  dist_change,      # [-1, 1] closing or opening',
        '  dist_in_seconds,  # [0, 1]  time gap = distance / velocity',
        '  car_velocity,     # [0, 1]  ego speed, max 30 m/s',
        ']',
        'action = actor(state)   # throttle / brake, single axis'
      ] },
      result: { title: 'ACC challenge mode', head: ['Task', 'Mode', 'Result', 'Metric'], rows: [
        ['ACC', 'Challenge (decel lead)', 'Adaptive', 'Reactive braking verified']
      ], note: 'The trained agent reduced throttle and braked when the lead car decelerated.' }
    },
    {
      id: 'gap', name: 'Too far or too close', drive: 'sweep',
      blurb: 'The ACC reward is asymmetric: too far costs full, too close costs half.',
      token: { part: 'card', label: 'T', opt: { state: 's' } },
      stream: { count: 1 },
      camera: { yaw: .12, pitch: .58, at: ['ego', 'actor', 'sim', 'reward', 'buffer'], fit: .9 },
      steps: [
        { at: 'ego', act: 'range', level: 0, code: [1, 1], say: 'T = dist_in_seconds, the time gap to the lead car.' },
        { at: 'reward', act: 'low', level: 4, code: [2, 3], say: 'Too far behind, T ≥ 2 s: full penalty, n = 1.0.' },
        { at: 'reward', act: 'mid', level: 4, code: [2, 3], say: 'Too close, T < 2 s: half penalty, n = 0.5.' },
        { at: 'reward', act: 'high', level: 4, code: [3, 3], set: { state: 'sar' }, say: 'Exactly at T = 2 s the reward is 1.0, the maximum.' },
        { at: 'buffer', act: 'store', level: 5, code: [4, 5], set: { state: 'stored' }, say: 'A −10 collision penalty makes sure the agent never gets too close.' }
      ],
      code: { lang: 'python', title: 'carla_acc_env.py · reward (sketch)', lines: [
        'T = dist_in_seconds             # time gap to lead car',
        'n = 1.0 if T >= 2 else 0.5      # too far: full, too close: half',
        'reward = 1 - n * abs(2 - T)',
        'if collision: reward = -10.0',
        'if velocity < 0.1: reward = -2.0   # stopped'
      ] },
      result: { title: 'ACC reward', head: ['Situation', 'n', 'Reward'], rows: [
        ['T ≥ 2 s, too far behind', '1.0', '1 − 1.0 × |2 − T|'],
        ['T < 2 s, too close', '0.5', '1 − 0.5 × |2 − T|'],
        ['T = 2 s', '', '1.0, the maximum'],
        ['Collision', '', '−10.0'],
        ['Stopped, under 0.1 m/s', '', '−2.0']
      ], note: 'A useful trade-off: the agent does not default to following far behind.' }
    },
    {
      id: 'crash', name: 'Collision · −10', drive: 'crash',
      blurb: 'Concept run: an episode that ends in a collision and its hard penalty.',
      token: { part: 'card', label: 'done', opt: { state: 's' } },
      stream: { count: 0 },
      camera: { yaw: .6, pitch: .4, at: ['ego', 'state'], fit: .6 },
      steps: [
        { at: 'ego', act: 'range', level: 0, code: [5, 5], say: 'The ego closes on the lead car and does not brake in time.' },
        { at: 'ego', act: 'bump', level: 0, code: [5, 5], set: { state: 'error' }, say: 'Impact. The collision sensor flags episode termination.' },
        { at: 'sim', act: 'crash', level: 3, code: [8, 8], say: 'CARLA returns done. This episode is over.' },
        { at: 'reward', act: 'crash', level: 4, code: [6, 6], say: 'Collision penalty: −10.0. Hard penalties end a failed episode quickly.' },
        { at: 'buffer', act: 'store', level: 5, code: [8, 8], say: 'The transition is stored with its done flag, like any other.' }
      ],
      code: { lang: 'python', title: 'hard penalties (sketch)', lines: [
        '# carla_steer_env.py',
        'if collision: reward = -10.0',
        'if dist_from_track > 3: reward = -5.0   # out of track',
        '# carla_acc_env.py',
        '# collision sensor: built-in CARLA',
        'if collision: reward = -10.0',
        'if velocity < 0.1: reward = -2.0        # stopped',
        'buffer.add(state, action, reward, next_state, done)'
      ] },
      result: { title: 'Hard penalties', head: ['Event', 'Task', 'Reward'], rows: [
        ['Collision', 'Steering and ACC', '−10.0'],
        ['Out of track, over 3 m', 'Steering', '−5.0'],
        ['Stopped, under 0.1 m/s', 'ACC', '−2.0']
      ], note: 'Concept run of the page\'s penalty logic. No measured figure is shown for this situation.' }
    },
    {
      id: 'replay', name: 'Replay batch · 64', drive: 'cruise',
      blurb: 'Concept run: one minibatch leaves the buffer and trains critic, then actor.',
      token: { part: 'batch', label: 'batch 64', opt: { state: 'none' } },
      camera: { yaw: -.5, pitch: .6, at: ['buffer', 'critic', 'target', 'state', 'actor'] },
      steps: [
        { at: 'buffer', act: 'sample', level: 5, code: [6, 9], say: 'sample(64): drawn uniformly at random from up to 100,000 transitions.' },
        { at: 'critic', act: 'score', level: 5, code: [9, 9], set: { state: 'hot' }, say: 'Critic Q(s, a): the state branch and the action branch meet mid-network.' },
        { at: 'critic', act: 'fit', level: 5, code: [9, 9], say: 'Critic loss = MSE(y − Q(s, a)), with y from the target networks.',
          emit: [{ token: 'grad', to: 'actor', kind: 'air', label: '∇Q · ∇π' }] },
        { at: 'actor', act: 'learn', level: 2, code: [9, 9], say: 'Actor loss = −mean(Q(s, π(s))): the actor moves to maximise the Q-value.' }
      ],
      code: { lang: 'python', title: 'ddpg_agent.py · ReplayBuffer class', lines: [
        'class ReplayBuffer:',
        ' def __init__(self, max_size=100000):',
        '  self.buffer = deque(maxlen=max_size)',
        ' def add(self, state, action, reward, next_state, done):',
        '  self.buffer.append((state, action, reward, next_state, done))',
        ' def sample(self, batch_size):',
        '  # sample uniformly at random: breaks temporal correlation',
        '  batch = random.sample(self.buffer, batch_size)',
        '  return map(np.array, zip(*batch))'
      ] },
      result: { title: 'Replay and the two losses', head: ['Piece', 'On the page'], rows: [
        ['Buffer', 'deque, max 100,000'],
        ['Batch', '64, sampled uniformly at random'],
        ['Critic loss', 'MSE(y − Q(s, a))'],
        ['Actor loss', '−mean(Q(s, π(s)))']
      ], note: 'Random batches break the correlation between consecutive steps: stable gradient updates.' }
    },
    {
      id: 'soft', name: 'Target soft update · τ', drive: 'steer',
      blurb: 'Concept run: the target networks follow the online networks, slowly.',
      token: { part: 'grad', label: 'θ', opt: { state: 'none' } },
      stream: { count: 1 },
      camera: { yaw: -.75, pitch: .52, at: ['critic', 'target', 'state', 'actor'] },
      steps: [
        { at: 'critic', act: 'fit', level: 5, code: [5, 5], say: 'The critic\'s target y is computed by two copies: π_target and Q_target.' },
        { at: 'target', act: 'hold', level: 5, code: [1, 1], say: 'Target actor and target critic keep their own weights, θ_target.' },
        { at: 'target', act: 'soft', level: 5, code: [2, 4], say: 'Soft update: θ_target ← τ·θ + (1 − τ)·θ_target, with τ = 0.005.' },
        { at: 'actor', act: 'forward', level: 2, code: [5, 5], say: 'The next step runs against targets that moved only a little.' }
      ],
      code: { lang: 'python', title: 'ddpg_agent.py · soft update (sketch)', lines: [
        '# target actor pi_target, target critic q_target',
        'TAU = 0.005',
        '# theta_target <- TAU * theta + (1 - TAU) * theta_target',
        'theta_target = TAU * theta + (1 - TAU) * theta_target',
        'y = r + 0.99 * q_target(s2, pi_target(s2))'
      ] },
      result: { title: 'Soft target update', head: ['Parameter', 'Value', 'Meaning'], rows: [
        ['Tau (τ)', '0.005', 'Soft update rate for target networks'],
        ['Gamma (γ)', '0.99', 'Discount factor for future reward']
      ], note: 'Concept run of the page\'s update rule. No measured figure is shown for this situation.' }
    }
  ]
});
