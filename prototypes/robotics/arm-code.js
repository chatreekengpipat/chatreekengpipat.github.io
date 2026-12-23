/* Inspection arm · code explorer.
   Each part of the arm opens the MATLAB that computes it, next to a readout
   that follows the pose the renderer is drawing. The MATLAB is study code
   written for this model: it mirrors kinematics.js in millimetres and radians.
   No dependencies, no canvas and no frame loop of its own. study.js reports
   every drawn pose through InspectionArm.onframe.
   window.CKArmCode = { mount(panel, figure) } and auto-mount on #arm-code. */
(function () {
  'use strict';
  if (window.CKArmCode) return;
  const arm = window.InspectionArm;
  if (!arm) return;

  /* ------------------------------------------------------------------ content
     One file per part. Lines stay under 63 characters for a phone screen. */
  const FLOW = [
    ['locate', 'Locate'], ['solve', 'Solve'], ['chain', 'Chain'], ['level', 'Level'],
    ['time', 'Time'], ['rates', 'Rates'], ['check', 'Check']
  ];
  const HEADLINE = [
    { value: '8', unit: 's', label: 'cycle' },
    { value: '8', unit: 'mm', label: 'clearance' },
    { value: '24', unit: 'mm', label: 'min. jaw gap' }
  ];
  const OVERVIEW = {
    title: 'Four-axis arm kinematics in MATLAB',
    stack: ['MATLAB', '8 files', 'No toolboxes', 'mm and radians'],
    label: 'MATLAB · study code for this model'
  };
  const PARTS = [
    {
      id: 'base', part: 'Base', flow: 'chain', file: 'rotz4.m', view: 'T01',
      topic: 'Yaw transform.', what: 'One turn about the vertical axis starts the chain.',
      code: String.raw`% rotz4.m  -  homogeneous rotation about the vertical axis
function T = rotz4(q)
c = cos(q);  s = sin(q);
T = [ c  -s   0   0
      s   c   0   0
      0   0   1   0
      0   0   0   1 ];
end

% Base yaw on this arm, bench to shoulder axis in mm:
%   T01 = rotz4(q1) * transl4(0, 0, 155);
% The rotation block is orthonormal for every q1:
%   R = T01(1:3, 1:3);   R' * R = eye(3);   det(R) = 1`
    },
    {
      id: 'shoulder', part: 'Shoulder', flow: 'chain', file: 'fk_arm.m', view: 'T',
      topic: 'Forward kinematics.', what: 'Five 4×4 products carry the base frame to the tool tip.',
      code: String.raw`% fk_arm.m  -  forward kinematics: a chain of 4x4 products
function [p, T] = fk_arm(q)
d1 = 155;  a2 = 296;  a3 = 394;  dt = 159;   % mm
T01 = rotz4(q(1)) * transl4(0, 0, d1);       % base yaw
T12 = rotx4(pi/2) * rotz4(q(2));             % shoulder
T23 = transl4(a2, 0, 0) * rotz4(q(3));       % elbow
T34 = transl4(a3, 0, 0) * rotz4(q(4));       % wrist
T4t = transl4(0, -dt, 0);                    % tool, down
T   = T01 * T12 * T23 * T34 * T4t;           % base to tip
p   = T(1:3, 4);                             % tip, mm
end

function T = rotx4(a)                        % turn about x
c = cos(a);  s = sin(a);
T = [1 0 0 0; 0 c -s 0; 0 s c 0; 0 0 0 1];
end

function T = transl4(x, y, z)                % translation
T = eye(4);
T(1:3, 4) = [x; y; z];
end`
    },
    {
      id: 'elbow', part: 'Elbow', flow: 'solve', file: 'ik_arm.m', view: 'q',
      topic: 'Inverse kinematics.', what: 'The law of cosines solves the elbow, then the shoulder.',
      code: String.raw`% ik_arm.m  -  inverse kinematics by the law of cosines
function q = ik_arm(yaw, radius, tip)
d1 = 155;  a2 = 296;  a3 = 394;  dt = 159;   % mm
h     = tip + dt - d1;           % wrist above the shoulder
reach = hypot(radius, h);        % shoulder to wrist
assert(reach > abs(a2 - a3) + 5 && reach < a2 + a3 - 5, ...
       'ik_arm:reach', 'target is out of reach');
c3 = (reach^2 - a2^2 - a3^2) / (2 * a2 * a3);
q3 = -acos(max(-1, min(1, c3)));     % elbow-up branch only
q2 = atan2(h, radius) ...
   - atan2(a3 * sin(q3), a2 + a3 * cos(q3));
q4 = -(q2 + q3);                 % wrist keeps the tool level
q  = [yaw q2 q3 q4];
stops = deg2rad([-32 32; 68 125; -137 -82; -12 52]);
assert(all(q(:) >= stops(:, 1) & q(:) <= stops(:, 2)), ...
       'ik_arm:stop', 'pose is past a joint stop');
end`
    },
    {
      id: 'wrist', part: 'Wrist', flow: 'level', file: 'wrist_level.m', view: 'R',
      topic: 'Level-grip rule.', what: 'Three parallel turns that multiply to the identity.',
      code: String.raw`% wrist_level.m  -  the wrist cancels shoulder plus elbow
function q4 = wrist_level(q2, q3)
q4 = -(q2 + q3);                        % level-grip rule

% The three pitch joints turn about parallel axes, so
% their rotations multiply into one turn by q2 + q3 + q4.
R = rotz4(q2) * rotz4(q3) * rotz4(q4);
assert(norm(R - eye(4)) < 1e-12);       % R is the identity

% Same check on the whole chain: tool y axis = world z.
[~, T] = fk_arm([0 q2 q3 q4]);
assert(norm(T(1:3, 2) - [0; 0; 1]) < 1e-12);
end`
    },
    {
      id: 'gripper', part: 'Gripper', flow: 'check', file: 'grip_check.m', view: 'grip',
      topic: 'Clearance checks.', what: 'Jaws close from 52 to 24 mm, 8 mm above the mark.',
      code: String.raw`% grip_check.m  -  jaw gap and tip clearance over the mark
% s: closing fraction from quintic.m, 0 open to 1 closed
function [gap, clearance, jaws] = grip_check(q, s)
mark_z = 51;                    % top of the mark, mm
gap    = 52 - 28 * s;           % 52 mm open, 24 mm closed
jaws   = gap / 2 * [-1 1];      % offsets on the hand x axis
p         = fk_arm(q);          % tip position, mm
clearance = p(3) - mark_z;      % 8 mm when inspecting
assert(gap >= 18 && gap <= 56, ...
       'grip:gap', 'jaw gap is outside its travel');
assert(clearance >= 7.5, ...
       'grip:clear', 'tip is too close to the mark');
end`
    },
    {
      id: 'trajectory', part: 'Trajectory', flow: 'time', file: 'quintic.m', view: 's',
      topic: 'Quintic time law.', what: 'Six boundary conditions, solved with A \\ b.',
      code: String.raw`% quintic.m  -  rest-to-rest time law, six end conditions
%     u^5 u^4 u^3 u^2  u   1
A = [  0   0   0   0   0   1      % s(0)   = 0
       0   0   0   0   1   0      % s'(0)  = 0
       0   0   0   2   0   0      % s''(0) = 0
       1   1   1   1   1   1      % s(1)   = 1
       5   4   3   2   1   0      % s'(1)  = 0
      20  12   6   2   0   0 ];   % s''(1) = 0
c = (A \ [0 0 0 1 0 0]')'         % [6 -15 10 0 0 0]

v = polyder(c);                % velocity 30 u^2 (1-u)^2
a = polyder(v);                % acceleration
% conv multiplies polynomials: the factored form agrees
f = 30 * conv([1 0 0], conv([-1 1], [-1 1]));
assert(norm(v - f) < 1e-9);

ease  = @(u) polyval(c, min(1, max(0, u)));
t     = 0:0.1:4;               % first half of the 8 s cycle
sweep = ease(t / 8 / 0.29);    % yaw and reach
drop  = ease((t / 8 - 0.18) / 0.205);
grip  = ease((t / 8 - 0.385) / 0.085);`
    },
    {
      id: 'jacobian', part: 'Jacobian', flow: 'rates', file: 'jacobian_arm.m', view: 'J',
      topic: 'Velocity Jacobian.', what: 'Joint rates to tip velocity, with a singularity check.',
      code: String.raw`% jacobian_arm.m  -  joint rates to tip velocity, and back
% The wrist only keeps the tool level: 3 joints move the tip.
function [qd, J] = jacobian_arm(q, xd)
a2 = 296;  a3 = 394;                     % mm
c1  = cos(q(1));         s1  = sin(q(1));
c23 = cos(q(2) + q(3));  s23 = sin(q(2) + q(3));
r = a2 * cos(q(2)) + a3 * c23;           % horizontal reach
z = a2 * sin(q(2)) + a3 * s23;           % wrist over shoulder
J = [ -r*s1   -z*c1   -a3*s23*c1
       r*c1   -z*s1   -a3*s23*s1
       0       r       a3*c23    ];      % mm per rad
% det(J) = -r*a2*a3*sin(q3): zero with the elbow straight
% or with the wrist over the base axis.
assert(abs(det(J)) > 1e6, ...
       'jacobian:singular', 'singular pose');
qd = J \ xd(:);                          % rad/s from mm/s
end`
    },
    {
      id: 'mark', part: 'Inspection mark', chip: 'Mark', flow: 'locate', file: 'find_mark.m', view: 'mark',
      topic: 'Matrix convolution.', what: 'A matched kernel and conv2 find the crosshair.',
      code: String.raw`% find_mark.m  -  locate the crosshair mark with conv2
% I: grey top-down image, bright mark, rows along bench +y
% origin: [col row] of the base axis, in pixels
function [yaw, radius, xy] = find_mark(I, mm_px, origin)
g = conv([1 2 1], [1 2 1]) / 16;   % binomial [1 4 6 4 1]
I = conv2(g, g, I, 'same');        % separable blur
k = zeros(31);                     % matched kernel:
k(16, :) = 1;  k(:, 16) = 1;       % a crosshair
k = k - mean(k(:));                % zero mean
S = conv2(I, k, 'same');           % peaks on the mark
[~, idx]   = max(S(:));
[row, col] = ind2sub(size(S), idx);
xy     = ([col row] - origin) * mm_px;   % bench frame, mm
yaw    = atan2(xy(2), xy(1));      % 5 deg on this bench
radius = hypot(xy(1), xy(2));      % 375 mm
end`
    }
  ];

  /* -------------------------------------------------------------------- maths
     The same steps as the MATLAB above, in millimetres and radians, so the
     readout shows what the code would return for the pose on screen.
     4x4 matrices are row-major here: element (r, c) is m[r * 4 + c]. */
  const mm = v => Math.round(v * 1e4) / 100;
  const D1 = mm(arm.base), A2 = mm(arm.upper), A3 = mm(arm.fore), DT = mm(arm.tool);
  const MARK = { r: mm(arm.target.radius), yaw: arm.target.yaw, z: mm(arm.target.height) };
  const REST = arm.pose(0), HOLD = arm.pose(.5);

  function rotz4(q) { const c = Math.cos(q), s = Math.sin(q); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function rotx4(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1]; }
  function transl4(x, y, z) { return [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1]; }
  function mul4(a, b) {
    const o = new Array(16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + a[r * 4 + 3] * b[12 + c];
    }
    return o;
  }
  function det3(m) {
    return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
  }
  function fk(q) {
    const T01 = mul4(rotz4(q[0]), transl4(0, 0, D1));
    const T12 = mul4(rotx4(Math.PI / 2), rotz4(q[1]));
    const T23 = mul4(transl4(A2, 0, 0), rotz4(q[2]));
    const T34 = mul4(transl4(A3, 0, 0), rotz4(q[3]));
    const T4t = transl4(0, -DT, 0);
    const T = mul4(mul4(mul4(mul4(T01, T12), T23), T34), T4t);
    return { T01, T, p: [T[3], T[7], T[11]] };
  }
  function jacobian(q) {
    const c1 = Math.cos(q[0]), s1 = Math.sin(q[0]), c23 = Math.cos(q[1] + q[2]), s23 = Math.sin(q[1] + q[2]);
    const r = A2 * Math.cos(q[1]) + A3 * c23, z = A2 * Math.sin(q[1]) + A3 * s23;
    return [-r * s1, -z * c1, -A3 * s23 * c1, r * c1, -z * s1, -A3 * s23 * s1, 0, r, A3 * c23];
  }
  /* Everything a readout can show, from one pose of kinematics.js. */
  function kin(p) {
    const q = [p.yaw, p.shoulder, p.elbow, p.wrist], chain = fk(q), J = jacobian(q);
    const R = mul4(mul4(rotz4(q[1]), rotz4(q[2])), rotz4(q[3]));
    const mark = [MARK.r * Math.cos(MARK.yaw), MARK.r * Math.sin(MARK.yaw)];
    return {
      q, T01: chain.T01, T: chain.T, p: chain.p, J, det: det3(J),
      R: [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]],
      gap: p.gap * 100, clearance: chain.p[2] - MARK.z,
      mark, miss: Math.hypot(chain.p[0] - mark[0], chain.p[1] - mark[1]),
      /* progress of the three eased moves, read back from the pose itself */
      s: [(p.yaw - REST.yaw) / (HOLD.yaw - REST.yaw), (REST.tip - p.tip) / (REST.tip - HOLD.tip), (REST.gap - p.gap) / (REST.gap - HOLD.gap)]
    };
  }

  /* --------------------------------------------------------------- projection
     Column-major helpers with the signatures kinematics.js and renderer.js
     expect, so the joint frames and the camera stay theirs. The camera below
     is only used before renderer.js has loaded (still images). */
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: a => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };
  const M = {
    ident: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b) {
      const o = new Array(16);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
      }
      return o;
    },
    look(e, c, u) {
      const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x);
      return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1];
    },
    trs(p, r, s) {
      const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
      const m00 = cy * cz + sy * sx * sz, m01 = -cy * sz + sy * sx * cz, m02 = sy * cx;
      const m10 = cx * sz, m11 = cx * cz, m12 = -sx;
      const m20 = -sy * cz + cy * sx * sz, m21 = sy * sz + cy * sx * cz, m22 = cy * cx;
      return [m00 * s[0], m10 * s[0], m20 * s[0], 0, m01 * s[1], m11 * s[1], m21 * s[1], 0, m02 * s[2], m12 * s[2], m22 * s[2], 0, p[0], p[1], p[2], 1];
    },
    pt: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]
  };
  const SPACE = { M, V };
  const FRAME_WIDTH = 7.48;      /* model units across the view at a bearing of 0 */
  function camera(degrees) {
    if (arm.camera) return arm.camera(SPACE, degrees);
    const center = [1.38, 2.34, 0], a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const eye = V.add(center, [9.8 * c + 24 * s, 8, 9.8 * s - 24 * c]);
    const w = FRAME_WIDTH + 1.14 * Math.abs(s), h = w * 5 / 6;
    return { eye, vp: M.mul([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -.04, 0, 0, 0, -1, 1], M.look(eye, center, [0, 1, 0])) };
  }
  /* The drives face the viewer in the stills. Seen from behind, a marker moves
     to the rear face of the same joint. [front, back] along each joint axis. */
  const FACE = { shoulder: [-1.06, .8], elbow: [-1.02, .78], wrist: [-.99, .37], grip: [-.29, .29] };
  const TIP = [0, -arm.tool, 0];
  /* The tool path, and where the trajectory marker sits on it. Another program
     from scenarios.js brings its own path. */
  let PATH = [], CORNER = 10;
  function retrace() {
    const program = arm.scenario && arm.scenario();
    if (program && program.id !== 'inspect') {
      PATH = program.path;
      CORNER = Math.round(PATH.length * .1);
      return;
    }
    PATH = [];
    for (let i = 0; i <= 25; i++) PATH.push(M.pt(arm.frames(M, arm.pose(i / 50)).hand, TIP));
    CORNER = 10;                 /* where the sweep hands over to the descent */
  }
  retrace();
  const MARK_AT = [arm.target.radius * Math.cos(arm.target.yaw), arm.target.height, -arm.target.radius * Math.sin(arm.target.yaw)];
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  /* Normalised device coordinates of the eight anchors, the tip and the path. */
  function layout(pose, degrees) {
    const { vp } = camera(degrees), fr = arm.frames(M, pose);
    const toEye = V.norm([-vp[2], -vp[6], -vp[10]]);
    const side = smooth(-.3, .3, V.dot([fr.turn[8], fr.turn[9], fr.turn[10]], toEye));
    const face = pair => pair[0] + (pair[1] - pair[0]) * side;
    const flat = Math.hypot(toEye[0], toEye[2]) || 1;
    const world = [
      [.75 * toEye[0] / flat, .72, .75 * toEye[2] / flat],
      M.pt(fr.turn, [0, arm.base, face(FACE.shoulder)]),
      M.pt(fr.boom, [0, 0, face(FACE.elbow)]),
      M.pt(fr.boom, [arm.fore, 0, face(FACE.wrist)]),
      M.pt(fr.hand, [0, -.87, face(FACE.grip)]),
      PATH[CORNER],
      M.pt(fr.hand, TIP),
      MARK_AT
    ];
    const flatten = p => { const n = M.pt(vp, p); return [n[0], n[1]]; };
    return { anchors: world.map(flatten), path: PATH.map(flatten) };
  }

  /* ------------------------------------------------------------------ helpers */
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function icon(d, cls) {
    const s = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    if (cls) s.setAttribute('class', cls);
    s.appendChild(svg('path', { d }));
    return s;
  }
  function num(v, digits) {
    if (!isFinite(v)) return '–';
    const scale = Math.pow(10, digits), r = Math.round(v * scale) / scale;
    return (r < 0 ? '−' : '') + Math.abs(r).toFixed(digits);
  }
  function fxOff() {
    const h = document.documentElement;
    if (h.hasAttribute('data-fx-off') || h.hasAttribute('data-depth-off')) return true;
    try { return localStorage.fx === 'off' || localStorage.depth === 'off'; } catch (_) { return false; }
  }

  /* A small MATLAB tokenizer: comments, strings, keywords, numbers, built-ins
     and the solve operator. A quote after a name or a bracket is a transpose. */
  const WORDS = /^(?:function|end|for|if|else|elseif|while|return)$/;
  const CALLS = /^(?:acos|atan2|cos|sin|hypot|conv2?|polyder|polyval|det|eye|zeros|max|min|abs|norm|assert|deg2rad|ind2sub|size|mean|all|pi)$/;
  function tokens(line) {
    const out = [];
    let i = 0, plain = '';
    const push = (cls, text) => { if (plain) { out.push(['', plain]); plain = ''; } out.push([cls, text]); };
    while (i < line.length) {
      const ch = line[i];
      let m;
      if (ch === '%') { push('ac-tc', line.slice(i)); i = line.length; }
      else if (ch === "'" && (i === 0 || !/[\w)\]}'.]/.test(line[i - 1]))) {
        let j = i + 1;
        while (j < line.length && (line[j] !== "'" || line[j + 1] === "'")) j += line[j] === "'" ? 2 : 1;
        push('ac-ts', line.slice(i, j + 1)); i = j + 1;
      }
      else if ((m = /^[A-Za-z_]\w*/.exec(line.slice(i)))) {
        if (WORDS.test(m[0])) push('ac-tk', m[0]);
        else if (CALLS.test(m[0])) push('ac-tf', m[0]);
        else plain += m[0];
        i += m[0].length;
      }
      else if ((m = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(line.slice(i)))) { push('ac-tn', m[0]); i += m[0].length; }
      else if (ch === '\\') { push('ac-to', ch); i++; }
      else { plain += ch; i++; }
    }
    if (plain) out.push(['', plain]);
    return out;
  }
  function highlight(box, code) {
    code.split('\n').forEach(line => {
      const row = el('span', 'ac-ln');
      tokens(line).forEach(t => row.appendChild(t[0] ? el('span', t[0], t[1]) : document.createTextNode(t[1])));
      box.appendChild(row);
    });
  }

  /* ---------------------------------------------------------------- readouts
     Each builder returns { node, update(K) }. Cells keep a fixed width and
     only write when their text changes, so nothing reflows while it runs. */
  const SAMPLES = [0, .1, .2, .3, .5].map(t => kin(arm.pose(t)));
  function cell(parent, cls) {
    const c = el('span', cls);
    parent.appendChild(c);
    let last = null;
    return text => { if (text !== last) { c.textContent = text; last = text; } };
  }
  /* Entries that never change over the cycle print as plain 0, 1 or 155. */
  function matrix(label, rows, cols, digits, read) {
    const node = el('div', 'ac-eq'), grid = el('div', 'ac-mat');
    node.appendChild(el('span', 'ac-eq-k', label));
    grid.style.setProperty('--ac-cols', cols);
    const first = read(SAMPLES[0]), cells = [];
    for (let i = 0; i < rows * cols; i++) {
      const fixed = SAMPLES.every(K => Math.abs(read(K)[i] - first[i]) < 1e-9);
      const write = cell(grid, fixed ? 'is-fixed' : '');
      const d = Array.isArray(digits) ? digits[i % cols] : digits;
      if (fixed) write(Math.abs(first[i] - Math.round(first[i])) < 1e-9 ? num(first[i], 0) : num(first[i], d));
      cells.push(fixed ? null : v => write(num(v, d)));
    }
    node.appendChild(grid);
    return { node, update(K) { const v = read(K); for (let i = 0; i < cells.length; i++) if (cells[i]) cells[i](v[i]); } };
  }
  function meter(label, min, max, digits, unit, read, fill) {
    const node = el('div', 'ac-meter' + (fill ? ' is-fill' : ''));
    node.appendChild(el('span', 'ac-meter-k', label));
    const track = el('span', 'ac-meter-track'), bar = el('i');
    track.appendChild(bar);
    node.appendChild(track);
    const write = cell(node, 'ac-meter-v');
    let shown = -1;
    return {
      node, update(K) {
        const v = read(K), f = Math.round(Math.min(1, Math.max(0, (v - min) / (max - min))) * 1000) / 1000;
        write(num(v, digits) + unit);
        if (f !== shown) { shown = f; bar.style.transform = fill ? 'scaleX(' + f + ')' : 'translateX(' + f * 100 + '%)'; }
      }
    };
  }
  function note(read) {
    const node = el('p', 'ac-eq-note');
    const write = cell(node, '');
    return { node, update(K) { write(read(K)); } };
  }
  function flag(label, read) {
    const node = el('span', 'ac-flag', label);
    let last = null;
    return { node, update(K) { const ok = !!read(K); if (ok !== last) { last = ok; node.classList.toggle('is-ok', ok); } } };
  }
  function group(cls, items) {
    const node = el('div', cls);
    items.forEach(it => node.appendChild(it.node));
    return { node, update(K) { for (let i = 0; i < items.length; i++) items[i].update(K); } };
  }
  const DEG = 180 / Math.PI, deg = r => num(r * DEG, 1) + '°';
  const POSE = [3, 3, 3, 1];
  const VIEWS = {
    T01: () => [matrix('T01 =', 4, 4, POSE, K => K.T01), note(K => 'q1 = ' + deg(K.q[0]))],
    T: () => [matrix('T =', 4, 4, POSE, K => K.T), note(() => 'p = T(1:3, 4), tip in mm')],
    q: () => [group('ac-meters', arm.stops.map((stop, i) =>
      meter('q' + (i + 1), stop[0], stop[1], 1, '°', K => K.q[i] * DEG, false))),
      note(() => 'Each joint between its two stops')],
    R: () => [matrix('R =', 3, 3, 3, K => K.R),
      note(K => 'q2 + q3 + q4 = ' + deg(K.q[1]) + ' ' + (K.q[2] < 0 ? '− ' : '+ ') + deg(Math.abs(K.q[2])) +
        ' + ' + deg(K.q[3]) + ' = ' + deg(K.q[1] + K.q[2] + K.q[3]))],
    grip: () => [group('ac-meters', [
      meter('gap', 18, 56, 1, ' mm', K => K.gap, true),
      meter('clear', 0, 100, 1, ' mm', K => K.clearance, true)]),
      group('ac-flags', [flag('gap in 18 to 56 mm', K => K.gap >= 18 && K.gap <= 56), flag('clearance ≥ 7.5 mm', K => K.clearance >= 7.5)])],
    s: () => [group('ac-meters', [
      meter('sweep', 0, 1, 3, '', K => K.s[0], true),
      meter('drop', 0, 1, 3, '', K => K.s[1], true),
      meter('grip', 0, 1, 3, '', K => K.s[2], true)]),
      note(() => 's(u) = 10u³ − 15u⁴ + 6u⁵')],
    J: () => [matrix('J =', 3, 3, 1, K => K.J),
      note(K => 'det(J) = ' + num(K.det / 1e7, 2) + '\u00a0×\u00a010⁷\u00a0mm³')],
    mark: () => [matrix('[mark; tip] =', 2, 2, 1, K => [K.mark[0], K.mark[1], K.p[0], K.p[1]]),
      note(K => 'tip to mark = ' + num(K.miss, 1) + ' mm')]
  };

  /* ---------------------------------------------------------------- component */
  const instances = [];
  function mount(root, figure) {
    if (!root || !figure) return null;
    if (root.__ckArmCode) return root.__ckArmCode;
    const art = figure.querySelector('.art'), drawing = figure.querySelector('.drawing');
    const controls = figure.querySelector('.controls');
    const play = figure.querySelector('#play'), rest = figure.querySelector('#reset'), phase = figure.querySelector('#phase');
    if (!art || !drawing || !controls || !play) return null;
    const events = new AbortController();
    const on = (node, type, fn, opts) => node.addEventListener(type, fn, Object.assign({ signal: events.signal }, opts));
    const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
    const calm = () => mqReduce.matches || fxOff();
    const stills = () => figure.hasAttribute('data-stills');
    const running = () => figure.hasAttribute('data-running');

    let open = false, sel = 0, stopped = false, played = false;
    let pose = REST, position = 0, bearing = 0;
    let width = 0, height = 0, artSeen = false, panelSeen = !window.IntersectionObserver;
    let view = null, shownAt = -1, wroteAt = 0, stale = true;

    /* ---- under the model: a hint and the main action */
    const bar = el('div', 'ac-bar'), hint = el('p', 'ac-hint');
    const toggle = el('button', 'ac-toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.appendChild(icon('m8 6-6 6 6 6m8-12 6 6-6 6'));
    const toggleText = el('span', '', 'Open the code');
    toggle.appendChild(toggleText);
    bar.appendChild(hint);
    bar.appendChild(toggle);
    controls.insertAdjacentElement('afterend', bar);

    /* ---- over the model: the kinematic chain, the tool path and the markers */
    const layer = el('div', 'ac-pins');
    layer.hidden = true;
    const lines = svg('svg', { class: 'ac-lines', 'aria-hidden': 'true' });
    const chainUnder = svg('polyline', { class: 'ac-chain-under' }), chain = svg('polyline', { class: 'ac-chain' });
    const pathLine = svg('polyline', { class: 'ac-path' }), link = svg('line', { class: 'ac-link' });
    const ring = svg('circle', { class: 'ac-ring', r: 15 });
    const leads = [svg('line', { class: 'ac-lead' }), svg('line', { class: 'ac-lead' })];
    [pathLine, chainUnder, chain, link, ring, leads[0], leads[1]].forEach(n => lines.appendChild(n));
    layer.appendChild(lines);
    drawing.appendChild(layer);

    const status = el('p', 'ac-sr');
    status.setAttribute('role', 'status');
    root.appendChild(status);

    let list = root.querySelector('.ac-parts');
    if (!list) { list = el('ol', 'ac-parts'); root.insertBefore(list, root.firstChild); }
    list.textContent = '';
    list.setAttribute('aria-label', 'Parts of the arm');
    const chips = [], pins = [];
    PARTS.forEach((part, i) => {
      const li = el('li'), chip = el('button', 'ac-chip');
      const name = (i + 1) + '. ' + part.part + ', ' + part.file;
      chip.type = 'button';
      chip.setAttribute('aria-pressed', 'false');
      chip.setAttribute('aria-label', name);
      chip.title = part.part + ' · ' + part.file;
      chip.tabIndex = i ? -1 : 0;
      chip.appendChild(el('b', '', String(i + 1)));
      chip.appendChild(el('span', '', part.chip || part.part));
      li.appendChild(chip);
      list.appendChild(li);
      chips.push(chip);
      on(chip, 'click', () => select(sel === i + 1 ? 0 : i + 1, true));

      const pin = el('button', 'ac-pin', String(i + 1));
      pin.type = 'button';
      pin.setAttribute('aria-pressed', 'false');
      pin.setAttribute('aria-label', name);
      pin.title = part.part;
      pin.tabIndex = i ? -1 : 0;
      layer.appendChild(pin);
      pins.push(pin);
      on(pin, 'click', () => select(sel === i + 1 ? 0 : i + 1, true));
    });
    function rove(group) {
      return e => {
        const i = group.indexOf(e.target), n = group.length;
        let to = -1;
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
    on(layer, 'keydown', rove(pins));

    /* ---- the panel */
    const panel = el('div', 'ac-panel');
    panel.id = root.id ? root.id + '-panel' : 'arm-code-panel';
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', 'MATLAB behind the arm');
    toggle.setAttribute('aria-controls', panel.id);
    const flow = el('ol', 'ac-flow');
    flow.setAttribute('aria-label', 'Order of the computation');
    const flowItems = FLOW.map(step => { const li = el('li', '', step[1]); flow.appendChild(li); return li; });
    let kpis = root.querySelector('.ac-kpis');
    if (!kpis) {
      kpis = el('dl', 'ac-kpis');
      HEADLINE.forEach(k => {
        const d = el('div'), dd = el('dd', '', k.value + ' ');
        dd.appendChild(el('span', '', k.unit));
        d.appendChild(el('dt', '', k.label));
        d.appendChild(dd);
        kpis.appendChild(d);
      });
    }
    const intro = el('div', 'ac-intro'), listing = el('div', 'ac-rest'), foot = el('div', 'ac-foot');
    const prev = el('button', 'ac-step'), next = el('button', 'ac-step'), count = el('span', 'ac-count'), all = el('button', 'ac-all', 'Overview');
    prev.type = next.type = all.type = 'button';
    prev.setAttribute('aria-label', 'Previous part');
    next.setAttribute('aria-label', 'Next part');
    prev.appendChild(icon('M15 5 8 12l7 7'));
    next.appendChild(icon('m9 5 7 7-7 7'));
    foot.appendChild(prev); foot.appendChild(count); foot.appendChild(next); foot.appendChild(all);
    [flow, kpis, intro, listing, foot].forEach(n => panel.appendChild(n));
    list.insertAdjacentElement('afterend', panel);
    on(prev, 'click', () => select(sel > 1 ? sel - 1 : PARTS.length, true));
    on(next, 'click', () => select(sel < PARTS.length ? sel + 1 : 1, true));
    on(all, 'click', () => select(0, true));

    /* ---- the readout frame is built once and stays in place between the
       heading and the listing. Its contents change with the part. A phone
       shows it first (CSS order), right under the model. */
    const liveBox = el('div', 'ac-live');
    liveBox.setAttribute('role', 'group');
    liveBox.setAttribute('aria-label', 'Values for the pose on screen');
    const liveHead = el('p', 'ac-livehead');
    liveHead.appendChild(el('span', 'ac-dot'));
    const liveTag = el('span', 'ac-livetag'), livePhase = el('span', 'ac-phase'), liveClock = el('span', 'ac-clock');
    const run = el('button', 'ac-run');
    run.type = 'button';
    const runIcon = svg('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' });
    runIcon.appendChild(svg('path', { class: 'ac-go', d: 'M4 3Q4 2 5 2.4L17 9.4q1 .6 0 1.2L5 17.6Q4 18 4 17Z' }));
    runIcon.appendChild(svg('path', { class: 'ac-halt', d: 'M4 3h4v14H4zm8 0h4v14h-4z' }));
    const runText = el('span');
    run.appendChild(runIcon); run.appendChild(runText);
    [liveTag, livePhase, liveClock, run].forEach(n => liveHead.appendChild(n));
    const liveBody = el('div', 'ac-livebody');
    liveBox.appendChild(liveHead); liveBox.appendChild(liveBody);
    intro.after(liveBox);
    on(run, 'click', () => {
      if (stills()) (position === .5 && rest ? rest : play).click();
      else play.click();
    });
    const writeTag = cell(liveTag, ''), writeRun = cell(runText, '');
    const writePhase = cell(livePhase, ''), writeClock = cell(liveClock, '');
    let mode = '';
    function showRun() {
      const still = stills(), going = running(), next = still ? 'still' : going ? 'running' : 'idle';
      if (next !== mode) {
        mode = next;
        liveBox.classList.toggle('is-running', going);
        liveBox.classList.toggle('is-still', still);
      }
      writeTag(still ? 'Still' : 'Live');
      writeRun(still ? (position === .5 ? 'Rest pose' : 'Inspect pose') : going ? 'Pause' : position >= 1 ? 'Replay' : position > 0 ? 'Resume' : 'Run');
    }
    function readout() {
      if (!view) return;
      shownAt = position;
      stale = false;
      const K = kin(pose), eased = arm.tracks && arm.tracks(position);
      if (eased) K.s = eased;
      view.update(K);
      writePhase(stills() ? (position === .5 ? 'Inspect' : 'At rest') : (phase && phase.textContent) || '');
      writeClock((position * arm.duration).toFixed(1) + ' s');
      showRun();
    }
    function showView(key) {
      liveBody.textContent = '';
      view = group('ac-view', VIEWS[key]());
      liveBody.appendChild(view.node);
      liveBox.dataset.view = key;
      readout();
    }

    function copy(text, button, label) {
      const done = ok => {
        label.textContent = ok ? 'Copied' : 'Selected';
        status.textContent = ok ? 'Code copied.' : 'Code selected. Copy it from the menu or with the keyboard.';
        setTimeout(() => { if (button.isConnected) label.textContent = 'Copy'; }, 1800);
      };
      const manual = () => {
        const code = button.closest('.ac-codebox').querySelector('code'), range = document.createRange(), s = getSelection();
        let ok = false;
        range.selectNodeContents(code);
        s.removeAllRanges();
        s.addRange(range);
        try { ok = document.execCommand('copy'); } catch (_) {}
        if (ok) s.removeAllRanges();
        done(ok);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => done(true), manual);
      else manual();
    }
    function codeBox(part) {
      const box = el('div', 'ac-codebox'), head = el('div', 'ac-codehead');
      const tab = el('span', 'ac-tab');
      tab.appendChild(icon('M6 3h8l4 4v14H6zM14 3v4h4'));
      tab.appendChild(el('span', '', part.file));
      const button = el('button', 'ac-copy'), label = el('span', '', 'Copy');
      button.type = 'button';
      button.setAttribute('aria-label', 'Copy ' + part.file);
      button.appendChild(icon('M9 9h11v11H9zM5 15H4V4h11v1'));
      button.appendChild(label);
      on(button, 'click', () => copy(part.code + '\n', button, label));
      head.appendChild(tab); head.appendChild(el('span', 'ac-lang', OVERVIEW.label)); head.appendChild(button);
      const pre = el('pre', 'ac-code'), code = el('code');
      pre.tabIndex = 0;
      pre.setAttribute('role', 'region');
      pre.setAttribute('aria-label', 'MATLAB, ' + part.file);
      highlight(code, part.code);
      pre.appendChild(code);
      box.appendChild(head); box.appendChild(pre);
      return box;
    }
    function renderBody() {
      const part = sel ? PARTS[sel - 1] : null;
      intro.textContent = '';
      listing.textContent = '';
      flowItems.forEach((li, i) => {
        const lit = !!part && FLOW[i][0] === part.flow;
        li.classList.toggle('is-on', lit);
        if (lit) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      foot.hidden = !part;
      if (!part) {
        intro.appendChild(el('h4', 'ac-title', OVERVIEW.title));
        const stack = el('ul', 'ac-stack');
        OVERVIEW.stack.forEach(s => stack.appendChild(el('li', '', s)));
        intro.appendChild(stack);
        showView('T');
        const table = el('ol', 'ac-map');
        PARTS.forEach((p, i) => {
          const li = el('li'), b = el('button');
          b.type = 'button';
          b.appendChild(el('b', '', String(i + 1)));
          b.appendChild(el('span', 'ac-map-part', p.part));
          b.appendChild(el('code', 'ac-map-file', p.file));
          li.appendChild(b);
          table.appendChild(li);
          on(b, 'click', () => { select(i + 1, true); chips[i].focus({ preventScroll: true }); });
        });
        listing.appendChild(table);
        return;
      }
      const top = el('div', 'ac-parthead');
      top.appendChild(el('b', 'ac-num', String(sel)));
      top.appendChild(el('h4', 'ac-title', part.part));
      top.appendChild(el('span', 'ac-stagetag', FLOW.find(f => f[0] === part.flow)[1]));
      intro.appendChild(top);
      const what = el('p', 'ac-what');
      what.appendChild(el('strong', '', part.topic));
      what.appendChild(document.createTextNode(' ' + part.what));
      intro.appendChild(what);
      showView(part.view);
      listing.appendChild(codeBox(part));
      count.textContent = sel + ' / ' + PARTS.length;
    }
    function renderState() {
      root.classList.toggle('is-open', open);
      figure.classList.toggle('ac-open', open);
      toggleText.textContent = open ? 'Close' : 'Open the code';
      toggle.setAttribute('aria-expanded', String(open));
      chips.forEach((c, i) => {
        c.setAttribute('aria-pressed', String(sel === i + 1));
        c.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      pins.forEach((p, i) => {
        p.setAttribute('aria-pressed', String(sel === i + 1));
        p.tabIndex = (sel ? sel === i + 1 : i === 0) ? 0 : -1;
      });
      hint.textContent = open ? 'Select a numbered part' : 'MATLAB behind each part';
      layer.hidden = !open;
      layer.dataset.sel = String(sel);
      if (open) place();
    }

    /* ------------------------------------------------------------- markers */
    function measure() {
      width = art.offsetWidth; height = art.offsetHeight;
      if (!width || !height) return;
      layer.style.cssText = 'left:' + art.offsetLeft + 'px;top:' + art.offsetTop + 'px;width:' + width + 'px;height:' + height + 'px';
      lines.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      if (open) place();
    }
    const fix = v => v.toFixed(1);
    function place() {
      if (!width || !height || layer.hidden) return;
      const at = layout(pose, bearing), px = n => [(n[0] + 1) * .5 * width, (1 - n[1]) * .5 * height];
      const a = at.anchors.map(px), unit = width / FRAME_WIDTH, away = a[0][0] < a[6][0] ? -1 : 1;
      const spots = a.map(p => p.slice());
      spots[5] = [a[5][0] - away * .62 * unit, a[5][1] - .14 * unit];
      spots[6] = [a[6][0] + away * .62 * unit, a[6][1] + .06 * unit];
      const edge = width < 400 ? 13 : 15;
      for (let i = 0; i < pins.length; i++) {
        const x = Math.min(width - edge, Math.max(edge, spots[i][0])), y = Math.min(height - edge, Math.max(edge, spots[i][1]));
        spots[i] = [x, y];
        pins[i].style.transform = 'translate(' + fix(x) + 'px,' + fix(y) + 'px)';
      }
      const join = list => list.map(p => fix(p[0]) + ',' + fix(p[1])).join(' ');
      const bones = join([a[0], a[1], a[2], a[3], a[4], a[6]]);
      chain.setAttribute('points', bones);
      chainUnder.setAttribute('points', bones);
      pathLine.setAttribute('points', join(at.path.map(px)));
      [5, 6].forEach((k, n) => {
        leads[n].setAttribute('x1', fix(spots[k][0])); leads[n].setAttribute('y1', fix(spots[k][1]));
        leads[n].setAttribute('x2', fix(a[k][0])); leads[n].setAttribute('y2', fix(a[k][1]));
      });
      const from = sel >= 1 && sel <= 5 ? a[sel - 1] : null, to = from ? a[sel === 5 ? 6 : sel] : null;
      if (from) {
        link.setAttribute('x1', fix(from[0])); link.setAttribute('y1', fix(from[1]));
        link.setAttribute('x2', fix(to[0])); link.setAttribute('y2', fix(to[1]));
      }
      const spot = sel === 7 ? a[6] : sel === 8 ? a[7] : null;
      if (spot) { ring.setAttribute('cx', fix(spot[0])); ring.setAttribute('cy', fix(spot[1])); }
    }

    /* ------------------------------------------------------------- actions */
    /* On a phone the panel sits under the model. Bring the readout into view
       without pushing the model off the top. */
    function reveal() {
      const box = liveBox.getBoundingClientRect(), top = art.getBoundingClientRect().top;
      const fixed = document.querySelector('.ck-header');
      const header = fixed ? Math.max(0, fixed.getBoundingClientRect().bottom) : 0;
      const need = box.bottom + 12 - window.innerHeight, room = top - header - 8;
      const by = Math.min(need, Math.max(0, room));
      if (by > 8) window.scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' });
    }
    function setOpen(value, quiet) {
      if (open === value) return;
      open = value;
      if (!open) sel = 0;
      else if (!sel) sel = 1;
      if (!quiet) status.textContent = open ? 'Code view open. ' + PARTS.length + ' numbered parts.' : 'Code view closed.';
      renderState();
      renderBody();
      /* The first opening runs one cycle, so the numbers are seen moving. */
      if (open && !played && artSeen && !calm() && !stills() && !running() && (position === 0 || position === 1)) {
        played = true;
        play.click();
      }
    }
    function select(n, user) {
      const was = open;
      sel = n;
      if (n && !open) setOpen(true, true);
      else { renderState(); renderBody(); }
      if (n) {
        const p = PARTS[n - 1], chip = chips[n - 1];
        status.textContent = 'Part ' + n + ' of ' + PARTS.length + '. ' + p.part + '. ' + p.file + '.';
        if (list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: chip.parentNode.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
        }
      } else if (user) status.textContent = 'Overview.';
      if (user && n && !was) reveal();
    }
    on(toggle, 'click', () => {
      const was = open;
      setOpen(!open);
      if (!was) reveal();
    });

    /* ----------------------------------------------------------- lifecycle */
    function frame(p, t, degrees) {
      pose = p; position = t; bearing = degrees;
      if (open) place();
      if (t === shownAt && !stale) return;
      if (!panelSeen) { stale = true; return; }
      const now = performance.now();
      /* A running cycle rewrites the numbers about twenty times a second. */
      if (running() && now - wroteAt < 48) { stale = true; return; }
      wroteAt = now;
      readout();
    }
    arm.onframe = frame;
    const watcher = new MutationObserver(() => { if (stale || stills()) readout(); else showRun(); });
    watcher.observe(figure, { attributes: true, attributeFilter: ['data-running', 'data-stills'] });
    let sizer = null, seer = null;
    on(window, 'resize', measure);
    if (window.ResizeObserver) { sizer = new ResizeObserver(measure); sizer.observe(art); }
    if (window.IntersectionObserver) {
      seer = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.target === art) { artSeen = e.isIntersecting; layer.classList.toggle('is-seen', artSeen); }
          else { panelSeen = e.isIntersecting; if (panelSeen && stale) readout(); }
        });
      });
      seer.observe(art);
      seer.observe(panel);
    } else artSeen = true;

    function dispose() {
      if (stopped) return;
      stopped = true;
      events.abort();
      watcher.disconnect();
      if (sizer) sizer.disconnect();
      if (seer) seer.disconnect();
      if (arm.onframe === frame) arm.onframe = null;
      layer.hidden = true;
      root.__ckArmCode = null;
    }
    on(window, 'pagehide', e => { if (!e.persisted) dispose(); });

    /* Another program changes the path, the cycle and the two limits it reaches. */
    function retune() {
      retrace();
      const program = arm.scenario && arm.scenario();
      if (program) {
        const values = [String(+arm.duration.toFixed(1)), String(program.clearance), String(program.gap)];
        kpis.querySelectorAll('dd').forEach((dd, i) => {
          if (dd.firstChild && values[i] != null) dd.firstChild.nodeValue = values[i] + ' ';
        });
      }
      stale = true;
      if (open) place();
      readout();
    }
    on(document, 'ck:arm-scenario', retune);

    const api = {
      codeBox,
      open() { setOpen(true); },
      close() { setOpen(false); },
      select(id) {
        const n = typeof id === 'number' ? id : PARTS.findIndex(p => p.id === id) + 1;
        select(Math.min(PARTS.length, Math.max(0, n | 0)), true);
      },
      dispose,
      stats() {
        const s = arm.stats ? arm.stats() : {};
        return { open, selected: sel ? PARTS[sel - 1].id : null, position, bearing, stale, panelSeen, artSeen, stills: stills(), running: running(), live: !!s.active, size: [width, height] };
      }
    };
    root.__ckArmCode = api;
    instances.push(api);
    /* study.js has already drawn its first pose by the time this runs. */
    const now = arm.stats ? arm.stats() : null;
    if (now) { position = now.position; bearing = now.bearing || 0; pose = arm.pose(position); }
    root.classList.add('ac-ready');
    measure();
    renderBody();
    renderState();
    showRun();
    return api;
  }

  window.CKArmCode = { mount, instances, parts: PARTS, flow: FLOW, maths: { kin, fk, jacobian, layout, tokens, camera, space: SPACE, lengths: { d1: D1, a2: A2, a3: A3, dt: DT }, mark: MARK } };
  function auto() {
    const root = document.getElementById('arm-code'), figure = document.getElementById('arm-study');
    if (root && figure) mount(root, figure);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto, { once: true });
  else auto();
})();
