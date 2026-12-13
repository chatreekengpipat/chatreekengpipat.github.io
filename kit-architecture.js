// Local coordinates are Y-up. A single normalized stroke drives each mechanism.
const pi = Math.PI;
const pair = [-1, 1];

function wheel(m, x, y, r, count, phase, color) {
  m.group(x, y, 0, 0, 0, phase, () => {
    m.cyl(0, 0, 0, r - 1.5, 8, color, 'z');
    m.cyl(0, 0, 4.2, r * .68, 1, 'dark', 'z');
    m.ring(0, 0, 5, r * .68, r * .59, 1.4, 'steel', 'z');
    m.cyl(0, 0, 5, 4, 5, 'steel', 'z', 6);
    m.cyl(0, 0, 8, 2, 1, 'black', 'z', 6);
    for (let i = 0; i < count; i++) {
      m.group(0, 0, 0, 0, 0, 2 * pi * i / count, () => {
        m.box(r - .6, 0, 0, 4.2, 3, 8, color);
        if (i % 2 === 0) m.box(r * .45, 0, 5, r * .43, 2, 1.5, color);
      });
    }
  });
}

export default {
  'ba-glossary'(m, t) {
    // Pull one reference binder forward, exposing its indexed tabs.
    m.box(0, -23, 0, 58, 4, 34, 'dark');
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 10, z = i === 3 ? 4 + 9 * t : -3;
      const color = ['blue', 'steel', 'dark', 'blue', 'white'][i];
      m.box(x, 1, z, 9, 44, 27, color);
      m.box(x, 2, z, 6.7, 42.5, 24.5, 'white');
      m.box(x, 9, z + 14, 6.5, 17, 1.2, i === 4 ? 'blue' : 'white');
      m.box(x, 14, z + 14.7, 5, 2, .5, 'cyan');
      for (let k = 0; k < 3; k++) m.box(x, 10 - k * 3, z + 14.7, 4, 1, .5, 'dark');
      m.cyl(x, -11, z + 14, 3.2, 1.8, 'steel', 'z');
      m.cyl(x, -11, z + 15, 2, 1, 'black', 'z');
      if (i === 3) {
        for (let k = 0; k < 3; k++) m.box(x + 5, 16 - k * 9, z + 9, 4, 7, 5, k ? 'cyan' : 'gold');
      }
    }
  },

  'business-architecture'(m, t) {
    // Lift the floor plates to inspect a braced structural frame.
    m.box(0, -26, 0, 46, 5, 34, 'dark');
    for (const x of [-18, 0, 18]) for (const z of [-12, 12]) {
      m.box(x, 0, z, 2.6, 51, 2.6, 'steel');
      m.box(x, -22, z, 5, 3, 5, 'blue');
    }
    m.box(-10, 0, -2, 10, 47, 12, 'blue');
    for (let i = 0; i < 4; i++) {
      const y = -14 + i * (10 + 3 * t);
      m.box(0, y, 0, 42, 2, 31, 'white');
      m.box(0, y - 1.8, 0, 42, 1.6, 31, i === 3 ? 'cyan' : 'blue');
      m.box(10, y - 5, -11, 14, 6, 1.8, 'glass');
      m.rod(18, y - 2, -12, 18, y - 10, 12, 1, 'steel');
      m.rod(18, y - 2, 12, 18, y - 10, -12, 1, 'steel');
    }
    m.box(0, 26 + 3 * t, 0, 44, 2.5, 33, 'dark');
    m.box(0, 27.6 + 3 * t, 0, 41, 1, 31, 'steel');
    m.box(-8, 29 + 3 * t, -3, 12, 4, 10, 'blue');
    for (let i = 0; i < 4; i++) m.box(10, 29 + 3 * t, i * 5 - 8, 13, 1.5, 3.5, 'dark');
  },

  'business-process-map'(m, t) {
    // Roller conveyor with photoelectric checkpoint.
    for (const z of [-13, 13]) {
      m.box(0, -7, z, 66, 7, 3, 'blue');
      for (const x of [-24, 24]) {
        m.box(x, -16, z, 4, 14, 4, 'steel');
        m.box(x, -24, z, 7, 3, 7, 'dark');
      }
    }
    for (let i = -5; i <= 5; i++) {
      m.cyl(i * 6, -6, 0, 2.7, 24, 'steel', 'z', 12);
      m.cyl(i * 6, -6, 15, 1.5, 1.8, 'white', 'z', 6);
    }
    for (const z of [-16, 16]) {
      m.box(10, 5, z, 4, 29, 4, 'dark');
      m.box(10, 7, z, 5, 3, 5, t > .58 ? 'green' : 'cyan');
    }
    m.box(10, 21, 0, 5, 4, 36, 'steel');
    const x = -16 + 36 * t;
    m.box(x, 5, 0, 20, 17, 18, 'white');
    m.box(x, 5, 0, 4, 17.6, 18.6, 'gold');
    for (let i = 0; i < 4; i++) m.box(x + 3.6 + i * 1.4, 4, 9.2, .8, 6, 1, 'dark');
  },

  'capability-map'(m, t) {
    // Hexagonal modular array. The core rises above surrounding capabilities.
    for (let i = 0; i <= 6; i++) {
      const a = i * pi / 3 + .2, radius = i ? 20 : 0;
      const y = i ? -7 + 7 * Math.cos(a + pi * t) : 15 + 12 * t;
      m.group(Math.cos(a) * radius, 0, Math.sin(a) * radius, 0, pi / 6 - .2, 0, () => {
        m.cyl(0, -20, 0, 11, 5, 'dark', 'y', 6);
        m.cyl(0, (y - 18) / 2, 0, 10.7, y + 18, i ? 'steel' : 'blue', 'y', 6);
        m.cyl(0, y, 0, 10.7, 1.5, 'cyan', 'y', 6);
        m.cyl(0, y + 2, 0, 11, 3, i ? 'white' : 'dark', 'y', 6);
        m.cyl(0, y + 4, 0, 6, 1, i ? 'blue' : 'cyan', 'y', 6);
      });
    }
  },

  colophon(m, t) {
    // Compact mechanical keyboard. Keycaps travel in sequence.
    m.group(0, 0, 0, .43, -.12, 0, () => {
      m.box(0, -4, 0, 67, 6, 38, 'steel');
      m.box(0, -.6, 0, 65, 2, 36, 'dark');
      m.box(0, -4, 19, 27, 1.5, 1, 'cyan');
      for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) {
        const space = j === 4 && i === 3;
        if (j === 4 && i > 3 && i < 7) continue;
        const push = Math.max(0, 1 - Math.abs(i - 9 * t));
        const color = i === 9 || j === 4 ? 'blue' : !i && !j ? 'gold' : i === 0 || !j ? 'steel' : 'white';
        m.box((i - 4.5) * 6.3 + (space ? 9.45 : 0), 2.1 - 1.8 * push, (j - 2) * 6.6,
          space ? 24.5 : 5.6, 4, 5.7, push > .55 ? 'cyan' : color);
      }
    });
  },

  cv(m, t) {
    // Contactless identification badge swinging from its steel clip.
    m.group(0, 27, 0, 0, 0, .1 - .32 * t, () => {
      m.box(0, -29, 0, 38, 53, 4, 'blue');
      m.box(0, -30, 2, 35, 48, 2, 'white');
      m.box(0, -11, 3, 35, 10, 1, 'dark');
      m.box(-8, -10, 4, 13, 2, 1, 'cyan');
      m.box(-7, -26, 3, 15, 17, 1, 'steel');
      m.cyl(-7, -24, 4, 4, 1.5, 'dark', 'z');
      m.box(-7, -31, 4, 11, 5, 2, 'dark');
      m.box(9, -24, 4, 9, 7, 1, 'gold');
      for (let i = 0; i < 3; i++) m.box(9, -22 + i * -2, 4.6, 7, .5, .4, 'dark');
      for (let i = 0; i < 3; i++) m.box(9, -30 - i * 3, 4, 11, 1.5, 1, 'blue');
      for (let i = 0; i < 15; i++) m.box(i * 2 - 14, -45, 4, i % 3 ? 1 : 1.8, 8, 1, 'black');
      m.box(0, -3, 3, 8, 9, 3, 'steel');
    });
    m.cyl(0, 27, 6, 3, 4, 'gold', 'z');
    m.ring(0, 33, 0, 6, 4, 3, 'steel', 'z');
  },

  'data-migration-cutover'(m, t) {
    // Parallel fibre links transfer records from the old source to the new host.
    for (const s of pair) {
      m.box(s * 26, 0, 0, 13, 34, 27, 'dark');
      m.box(s * 26, 16, 0, 14, 4, 28, s > 0 ? 'blue' : 'steel');
      for (let row = 0; row < 3; row++) {
        const y = (row - 1) * 10;
        m.box(s * 26, y, 14, 11, 7, 2, 'steel');
        m.box(s * 26, y, 15, 8, 3, 1, 'black');
        const moved = t > (row + 1) / 4;
        m.box(s * 26, y, 16, 6, 2, 1, moved === (s > 0) ? 'green' : 'cyan');
        m.cyl(s * 17, y, 0, 4, 6, 'steel', 'x', 8);
      }
    }
    for (const k of [-1, 0, 1]) {
      m.rod(-15, k * 10, 0, 15, k * 10, 0, 1.7, k ? 'blue' : 'gold');
      m.cyl(-11 + 22 * t, k * 10, 0, 2.8, 6, 'cyan', 'x');
    }
  },

  'functional-specification'(m, t) {
    // Graduated drafting board and a moving pencil.
    m.group(0, 0, 0, -.32, 0, 0, () => {
      m.box(0, 0, 0, 55, 54, 4, 'dark');
      m.box(0, 0, 2, 50, 50, 1, 'blue');
      for (let i = -4; i <= 4; i++) {
        m.box(i * 5, 0, 3, .32, 49, .4, 'steel');
        m.box(0, i * 5, 3, 49, .32, .4, 'steel');
      }
      m.ring(-10, 11, 4, 8, 7, 1, 'white', 'z');
      m.ring(-10, 11, 4, 4, 3, 1, 'white', 'z');
      m.box(9, 8, 4, 13, 8, 1, 'cyan');
      m.box(0, -13, 4, 56, 9, 2, 'white');
      m.box(-26, -13, 4, 5, 21, 3, 'steel');
      for (let i = -6; i <= 6; i++) m.box(i * 3, -10, 5, .9, i % 3 ? 2 : 4, 1, 'dark');
      const x = -12 + 30 * t;
      m.box((x - 19) / 2, -7, 4, x + 19, 1.4, 1, 'cyan');
      m.rod(x, -7, 4, x + 3, -1, 7, 1.3, 'gold');
      m.rod(x + 3, -1, 7, x + 15, 23, 19, 2.4, 'dark');
      m.rod(x + 14, 21, 18, x + 16, 25, 20, 2.7, 'cyan');
    });
  },

  'information-map'(m, t) {
    // A traversable binary tree on an open logic frame.
    const node = (x, y, color) => {
      m.cyl(x, y, 0, 6.4, 7, 'dark', 'z', 8);
      m.cyl(x, y, 4, 5.8, 3, color, 'z', 8);
      m.cyl(x, y, 6, 2.4, 1, 'cyan', 'z');
    };
    node(0, 23, 'blue');
    for (const s of pair) {
      m.rod(0, 23, 0, s * 17, 1, 0, 1.6, 'steel');
      node(s * 17, 1, 'steel');
      for (const k of pair) {
        const x = s * 17 + k * 9;
        m.rod(s * 17, 1, 0, x, -20, 0, 1.7, 'steel');
        node(x, -20, 'blue');
      }
      m.ball(s * (17 * Math.min(1, 2 * t) + 9 * Math.max(0, t * 2 - 1)), 23 - 43 * t, 4, 3, 'gold');
    }
  },

  'integration-architecture'(m, t) {
    // Eight contacts, strain relief and a positive locking tab.
    m.box(-19, 0, 0, 24, 32, 33, 'steel');
    m.box(-6.5, 0, 0, 3, 25, 26, 'black');
    for (let i = 0; i < 8; i++) m.box(-4.5, 8, i * 2.5 - 8.75, 1.2, 4, 1.4, 'gold');
    for (let i = 0; i < 6; i++) m.box(-19, i * 3 - 8, 17, 14, 1.3, 1, 'dark');
    m.box(-20, 12, 17, 10, 2, 1, t > .75 ? 'green' : 'cyan');
    m.group(14 - 14 * t, 0, 0, 0, pi, 0, () => {
      m.box(0, 0, 0, 16, 16, 22, 'white');
      for (let i = 0; i < 8; i++) m.box(3, 8.3, i * 2.5 - 8.75, 9, 1, 1.5, 'gold');
      m.box(-12, 0, 0, 10, 18, 23, 'blue');
      m.rod(-7, 8, 0, -17, 14 - 3 * t, 0, 2.4, 'steel');
      for (let i = 0; i < 3; i++) m.cyl(-16 - i * 3, 0, 0, 8 - i, 2, 'dark', 'x');
    });
    m.cyl(28, 0, 0, 4.5, 21, 'blue', 'x');
  },

  'knowledge-data'(m, t) {
    // Flash storage module seats in its edge socket.
    m.box(0, -21, 0, 65, 10, 13, 'dark');
    m.box(0, -16, 0, 58, 2, 7, 'black');
    for (const s of pair) m.box(31 * s, -16 + 4 * t, 0, 5, 13, 9, 'steel');
    m.group(0, 8 - 10 * t, 0, 0, 0, 0, () => {
      m.box(0, 0, 0, 58, 30, 3, 'blue');
      for (let i = -12; i <= 12; i++) if (i !== 4) m.box(i * 2, -14, 1, 1.4, 6, 2, 'gold');
      for (const x of [-20, -7, 6, 19]) {
        m.box(x, 2, 3, 11, 17, 4, 'black');
        m.box(x, 6, 5, 7, 2, 1, 'steel');
        m.box(x, -1, 5, 7, 1, 1, 'dark');
        m.box(x, -4, 5, 4, 1, 1, 'dark');
        m.box(x, -9, 2, 2, 3, 2, 'steel');
        m.box(x, 13, 2, 6, 1, 1, 'cyan');
      }
    });
  },

  'knowledge-hub'(m, t) {
    m.box(0, -12, 0, 60, 13, 31, 'dark');
    m.box(0, -5, 0, 60, 3, 31, 'white');
    m.box(0, -8, 16, 54, 1, 1, 'blue');
    for (const s of pair) {
      m.cyl(24 * s, -4, -10, 4, 8, 'steel');
      m.group(24 * s, -1, -10, .16, 0, s * (.48 * t - .2), () => {
        m.cyl(0, 14, 0, 2, 28, 'dark');
        m.cyl(0, 24, 0, 2.1, 2, 'cyan');
      });
      for (let i = 0; i < 4; i++) m.box(s * (11 + 4 * i), -3, 1, 1.7, 1, 15, 'steel');
    }
    for (let i = 0; i < 7; i++) m.cyl(i * 6 - 18, -13, 16, 1.4, 1, i < t * 7 ? 'green' : 'cyan', 'z', 10);
    for (let i = 1; i <= 3; i++) m.ring(0, -2 + 5 * t * i, 1, 3 * i, 3 * i - 1.4, 1, 'cyan');
  },

  'operating-model'(m, t) {
    // Two shafts rotate in opposite directions at a 3:2 speed ratio.
    const a = Math.atan2(15, 26);
    m.rod(-13, -7, -10, 13, 8, -10, 5, 'dark');
    for (const s of pair) {
      m.cyl(13 * s, 7.5 * s + .5, -8, 4, 10, 'steel', 'z');
    }
    wheel(m, -13, -7, 18, 18, a + t * pi / 2, 'blue');
    wheel(m, 13, 8, 12, 12, a + pi / 12 - t * pi * .75, 'white');
  },

  'organization-map'(m, t) {
    // Suspended hierarchy, each subassembly pivots at its own support.
    const badge = (x, y, c) => {
      m.box(x, y, 0, 14, 10, 4, c);
      m.cyl(x - 3.5, y + 1, 2.5, 2, 1, 'dark', 'z', 12);
      m.box(x - 3.5, y - 2, 2.5, 5, 2, 1, 'dark');
      m.box(x + 3, y, 2.5, 5, 1.5, 1, c === 'white' ? 'blue' : 'cyan');
    };
    badge(0, 27, 'blue');
    m.cyl(0, 19, 0, 1.2, 8, 'steel');
    m.box(0, 15, 0, 37, 2, 2, 'steel');
    for (const s of pair) {
      m.group(s * 18, 15, 0, 0, s * (.1 - .8 * t), 0, () => {
        m.cyl(0, -11, 0, 1, 24, 'steel');
        badge(0, -10, 'steel');
        m.box(0, -22, 0, 19, 2, 2, 'dark');
        for (const k of pair) {
          m.cyl(9 * k, -26, 0, 1, 7, 'steel');
          badge(9 * k, -33, 'white');
        }
      });
    }
  },

  'ricefw-register'(m, t) {
    // Six hot-swappable units, one per RICEFW category.
    for (const s of pair) {
      m.box(s * 19, 0, 0, 4, 58, 29, 'dark');
      m.box(0, s * 28, 0, 42, 3, 30, 'steel');
    }
    for (let i = 0; i < 6; i++) {
      const y = 21 - 8.4 * i, z = 12 + (i === 2 ? 11 * t : 0);
      m.box(0, y, z - 12, 33, 7.3, 25, 'black');
      m.box(0, y, z, 34, 7, 4, i === 2 ? 'blue' : 'white');
      m.box(-4, y, z + 2, 20, 4, 1, 'dark');
      for (let k = 0; k < 4; k++) m.box(k * 4 - 10, y, z + 3, 2, 3, 1, 'steel');
      m.box(11, y, z + 2.5, 5, 2, 1, i === 2 ? 'cyan' : 'green');
    }
  },

  'sap-design'(m, t) {
    // Code editor with a live insertion point and hinged display.
    m.box(0, -16, 3, 58, 4, 35, 'steel');
    m.box(0, -13, -1, 53, 2, 20, 'dark');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++)
      m.box(i * 6.2 - 22, -12, j * 4.5 - 8, 5.2, 1, 3.4, 'steel');
    m.box(0, -13.8, 14, 17, 1, 8, 'white');
    m.group(0, -15, -13, -.15 - .21 * t, 0, 0, () => {
      m.box(0, 19, 0, 58, 40, 3, 'steel');
      m.box(0, 19, 1.8, 55, 37, 1, 'black');
      m.box(0, 35, 2.6, 54, 3, 1, 'blue');
      m.box(-21, 17, 2.5, 9, 29, 1, 'dark');
      for (let row = 0; row < 6; row++) {
        const x = -14 + (row % 3) * 3, y = 30 - row * 4.7;
        const len = row === 5 ? 2 + 16 * t : 9 + row % 3 * 5;
        m.box(-21, y, 3.3, 5, 1.3, 1, 'steel');
        m.box(x + 3, y, 3, 6, 1.7, 1, row % 2 ? 'cyan' : 'gold');
        m.box(x + 8 + len / 2, y, 3, len, 1.7, 1, 'white');
        if (row === 5) m.box(x + 10 + len, y, 3, 1.2, 3, 1, 'green');
      }
    });
  },

  traceability(m, t) {
    // Track two diverging commit histories through review and merge.
    m.box(0, 0, -7, 45, 59, 5, 'dark');
    m.box(0, 0, -4, 41, 55, 2, 'black');
    const path = [[-9, -22], [-9, -12], [9, -3], [9, 5], [-9, 15], [-9, 23]];
    m.rod(-9, -22, 0, -9, 23, 0, 1.8, 'steel');
    for (let i = 0; i < path.length; i++) {
      const [x, y] = path[i];
      if (i) m.rod(...path[i - 1], 0, x, y, 0, 1.6, 'blue');
      m.cyl(x, y, 0, 4.2, 6, x < 0 ? 'white' : 'blue', 'z');
      m.cyl(x, y, 3, 2.5, 2, i <= t * 5 ? 'cyan' : 'dark', 'z');
      m.box(x + 7, y, -2, 4, 1, 1, 'steel');
      m.box(x + 7, y - 2, -2, 4, .75, 1, 'blue');
    }
    const k = Math.min(4, Math.floor(t * 5));
    const point = path[k].map((v, i) => v + (path[k + 1][i] - v) * (5 * t - k));
    m.ring(...point, 6, 6.5, 5, 2, 'gold', 'z');
  },

  'value-streams'(m, t) {
    // Cutaway of an in-line flow meter, with a six-blade runner.
    m.ring(0, 0, -8, 30, 25, 23, 'steel', 'z');
    m.ring(0, 0, 4, 33, 24, 5, 'blue', 'z');
    m.ring(0, 0, 7, 26, 24, 1, 'cyan', 'z');
    for (let i = 0; i < 12; i++) {
      const a = i * pi / 6;
      m.cyl(29 * Math.cos(a), 29 * Math.sin(a), 7, 1.9, 2.6, 'white', 'z', 6);
    }
    for (let i = 0; i < 6; i++) {
      m.group(0, 0, 0, 0, 0, i * pi / 3 + 1.5 * pi * t, () => {
        m.group(14, 0, 0, .58, 0, -.25, () => {
          m.box(0, 0, 0, 16, 9, 2, 'white');
          m.box(0, 4, 0, 16, 1.8, 2.2, i === 0 ? 'gold' : 'steel');
        });
      });
    }
    m.cyl(0, 0, 0, 8, 14, 'blue', 'z');
    m.cyl(0, 0, 8, 5, 4, 'steel', 'z', 6);
    m.box(0, -30, -5, 15, 9, 12, 'dark');
    m.box(0, -35, -5, 28, 3, 17, 'steel');
  }
};
