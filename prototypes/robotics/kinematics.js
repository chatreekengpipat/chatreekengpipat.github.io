/* A tabletop mechanism. One model unit is 100 mm. Angles are in radians.
   The arm moves in the XY plane of a yaw frame. Its tool points down. */
(function () {
  'use strict';

  const rad = Math.PI / 180;
  const base = 1.55, upper = 2.96, fore = 3.94, tool = 1.59;
  const target = { radius: 3.75, yaw: 5 * rad, height: .51 };
  const stops = [[-32, 32], [68, 125], [-137, -82], [-12, 52]];

  // Solve from the intended tip height. Reject unreachable poses instead of
  // switching elbow branches or forcing the target through a joint stop.
  function solve(yaw, radius, tip, gap) {
    const h = tip + tool - base;
    const reach = Math.hypot(radius, h);
    if (reach <= Math.abs(upper - fore) + .05 || reach >= upper + fore - .05 ||
        radius <= 0 || gap < .18 || gap > .56 || tip < target.height + .075) return null;
    const cosine = (reach * reach - upper * upper - fore * fore) / (2 * upper * fore);
    const elbow = -Math.acos(Math.max(-1, Math.min(1, cosine)));
    const shoulder = Math.atan2(h, radius) -
      Math.atan2(fore * Math.sin(elbow), upper + fore * Math.cos(elbow));
    const wrist = -shoulder - elbow;
    const angles = [yaw, shoulder, elbow, wrist];
    if (!angles.every((v, i) => v >= stops[i][0] * rad && v <= stops[i][1] * rad) ||
        !Number.isFinite(gap)) return null;
    return { yaw, shoulder, elbow, wrist, gap, tip, radius,
      readings: [...angles.map(v => v / rad), gap * 100] };
  }

  // Fifth-order interpolation gives zero velocity and acceleration at each
  // end. The return retraces the same path, with a stationary inspection dwell.
  function ease(t) {
    const u = Math.min(1, Math.max(0, t));
    return u * u * u * (10 + u * (6 * u - 15));
  }
  const rest = solve(-9 * rad, 3.04, 1.46, .52);
  function pose(t) {
    const v = Math.min(t, 1 - t);
    const sweep = ease(v / .29);
    const lower = ease((v - .18) / .205);
    const close = ease((v - .385) / .085);
    return solve(rest.yaw + (target.yaw - rest.yaw) * sweep,
      rest.radius + (target.radius - rest.radius) * sweep,
      rest.tip + (target.height + .08 - rest.tip) * lower, rest.gap - .28 * close) || rest;
  }

  function frames(M, p) {
    const pivot = (x, y, pitch = 0, yaw = 0) => M.trs([x, y, 0], [0, yaw, pitch], [1, 1, 1]);
    const turn = pivot(0, 0, 0, p.yaw);
    const arm = M.mul(turn, pivot(0, base, p.shoulder));
    const boom = M.mul(arm, pivot(upper, 0, p.elbow));
    const hand = M.mul(boom, pivot(fore, 0, p.wrist));
    const jaw = side => M.mul(hand, pivot(side * p.gap / 2, 0));
    return { bench: M.ident(), turn, arm, boom, hand, left: jaw(-1), right: jaw(1) };
  }
  window.InspectionArm = { base, upper, fore, tool, target, duration: 8, stops, pose, solve, frames };
})();
