/* Small working instruments for the FI-Tax Lab. Coordinates use Y up.
   t is the shared, reversible motion phase. Each page has one moving assembly. */
const pi = Math.PI;
const pair = [-1, 1];
const times = (n, draw) => { for (let i = 0; i < n; i++) draw(i); };

// Machined feet and layered enclosure. y marks the upper work surface.
function base(m, w, d, y) {
  m.box(0, y - 5, 0, w - 4, 4, d - 3, 'black');
  m.box(0, y - 2.4, 0, w, 3.2, d, 'steel');
  m.box(0, y - .6, 0, w + .4, 1.2, d + .4, 'dark');
  m.box(w / 2 - 8, y - 2.4, d / 2, 7, 1.1, 1, 'cyan');
}

// Paper and a few typeset rules on its upper face.
function sheet(m, x, y, z, w, d) {
  m.box(x, y, z, w, 1, d, 'white');
  m.box(x - w * .15, y + .6, z - d * .32, w * .5, .25, 2.3, 'blue');
  times(4, i => m.box(x, y + .6, z + d * (i * .16 - .1), w * .78, .25, .85, 'steel'));
}

function wheel(m, x, y, z, r, angle) {
  m.group(x, y, z, 0, 0, angle, () => {
    m.ring(0, 0, 0, r, r - 2, 3, 'blue', 'z');
    times(3, i => m.group(0, 0, 0, 0, 0, i * pi / 3, () =>
      m.box(0, 0, 0, 2 * r - 2, 1.6, 1.5, 'steel')));
    m.cyl(0, 0, 1, 3, 4, 'gold', 'z', 6);
    m.cyl(0, r - 1, 2, 1.3, 1, 'cyan', 'z');
  });
}

export default {
  // A drafting plotter draws the integration blueprint in two axes.
  blueprint(m, t) {
    m.group(0, 0, 0, -.36, 0, 0, () => {
      m.box(0, 0, -4, 61, 46, 6, 'dark');
      m.box(0, 0, 0, 54, 39, 2, 'blue');
      times(9, i => m.box((i - 4) * 6, 0, 1, .38, 36, .3, 'steel'));
      times(7, i => m.box(0, (i - 3) * 5, 1, 49, .38, .3, 'steel'));
      for (const side of pair) {
        m.cyl(0, side * 21, 3, 1.7, 60, 'white', 'x');
        m.box(side * 30, 0, 0, 4, 47, 8, 'steel');
      }
      const stroke = .32 + .68 * t;
      const x = 38 * stroke - 19, y = 11 * Math.sin(2 * pi * stroke);
      times(12, i => {
        const a = i * stroke / 12, b = (i + 1) * stroke / 12;
        m.rod(a * 38 - 19, 11 * Math.sin(2 * pi * a), 1.5,
          b * 38 - 19, 11 * Math.sin(2 * pi * b), 1.5, .72, 'cyan');
      });
      m.box(x, 0, 5, 4, 46, 4, 'steel');
      m.box(x, y, 8, 10, 9, 6, 'black');
      m.cyl(x, y, 10, 3, 7, 'white', 'z');
      m.cyl(x, y, 14, 2, 2, 'cyan', 'z');
    });
  },

  // An open point becomes a closed contact.
  decisions(m, t) {
    base(m, 63, 33, -13);
    for (const side of pair) {
      const x = side * 21;
      m.cyl(x, -8, 0, 7, 10, 'white');
      m.cyl(x, -8, 0, 7.5, 3, 'blue');
      for (const s of pair) m.box(x, 2, s * 3, 7, 12, 2, 'gold');
      m.cyl(x, -11, 10, 1.7, 15, 'steel', 'z');
    }
    m.cyl(-21, 4, 0, 2.5, 12, 'steel', 'z');
    m.group(-21, 4, 0, 0, 0, .65 * (1 - t), () => {
      m.box(23, 0, 0, 46, 5, 3.5, 'gold');
      m.box(28, 5, 0, 6, 8, 5, 'dark');
      m.cyl(28, 10, 0, 4, 21, 'blue', 'z');
      m.cyl(28, 10, 11, 3, 2, 'cyan', 'z');
    });
    m.box(0, -11, 13, 14, 4, 6, 'black');
    m.box(0, -9, 13, 10, 1, 4, t > .88 ? 'green' : 'red');
  },

  // Independent functional test fixture, spring probes descend to a board.
  'delivery-fut'(m, t) {
    base(m, 56, 40, -17);
    for (const s of pair) {
      m.cyl(24 * s, 3, -8, 2.2, 42, 'steel');
      m.cyl(24 * s, 24, -8, 3, 3, 'black');
    }
    m.box(0, -14, 0, 40, 2, 30, 'blue');
    m.box(0, -11, 0, 14, 4, 12, 'black');
    const y = 18 - t * 13;
    m.box(0, y, -2, 55, 5, 24, 'white');
    m.box(0, y + 3, -2, 34, 3, 18, 'dark');
    times(4, i => {
      const x = i * 8 - 12;
      m.box(x, y, 10.3, 5, 2, 1, i < t * 4 ? 'green' : 'blue');
      m.cyl(x, -12.5, 9, 2, 1, 'gold');
      m.cyl(x, y - 7, 9, 1.5, 10, 'dark');
      m.cyl(x, y - 14, 9, .76, 6, 'gold');
    });
    times(6, i => m.box(15, -12, 4 - i * 3, 6, 2, 1.5, 'steel'));
  },

  // Document flatbed with a backlit carriage and hinged cover.
  'doc-verification'(m, t) {
    base(m, 54, 40, -12);
    m.box(0, -9, 0, 54, 6, 40, 'white');
    m.box(0, -6, 0, 48, 1, 34, 'glass');
    sheet(m, -1, -5, 0, 33, 30);
    m.box(0, -4, 27 * t - 13, 45, 1, 2, 'cyan');
    m.cyl(0, -4, -18, 3, 48, 'dark', 'x');
    m.group(0, -4, -18, -1.24 + t * .47, 0, 0, () => {
      m.box(0, 1, 18, 54, 4, 38, 'steel');
      m.box(0, -1, 18, 48, 1, 32, 'black');
      m.box(0, -2, 32, 31, 1, 1.2, 'blue');
    });
    m.box(17, -9, 20, 12, 3, 1, 'dark');
    m.box(19, -9, 21, 5, 1.5, 1, 'green');
  },

  // Punched tape transports a fixed-layout record through a read head.
  'enh1-rd-text-files'(m, t) {
    base(m, 48, 40, -18);
    for (const s of pair) {
      m.box(19 * s, -4, -9, 6, 26, 13, 'blue');
      m.cyl(19 * s, 9, -9, 6, 6, 'dark', 'x');
    }
    m.cyl(0, 9, -9, 13, 30, 'white', 'x');
    m.group(0, 9, -9, 1.6 * t, 0, 0, () => {
      m.ring(15, 0, 0, 13, 8, 2, 'steel', 'x');
      m.cyl(16, 10, 0, 1.4, 2, 'blue', 'x');
    });
    m.box(0, 0, 3.8, 29, 21, 1, 'white');
    m.box(0, -10, 15, 29, 1, 23, 'white');
    times(5, i => times(7, j => {
      if ((j * i + j) % 3 === 1) return;
      const z = 4 + ((4 * i + 18 * t) % 21);
      m.box(j * 4 - 12, -9.4, z, 2.1, .4, 2.4, j === 2 ? 'blue' : 'dark');
    }));
    m.box(0, -7, 10, 44, 5, 5, 'dark');
    m.box(0, -7, 13, 32, 1.5, 1, 'cyan');
    for (const s of pair) m.box(19 * s, -13, 10, 6, 10, 6, 'steel');
  },

  // A print engine feeds the attachment to the output tray.
  'frm1-wht-attachment'(m, t) {
    m.box(0, -7, -2, 55, 24, 32, 'dark');
    m.box(0, 4, -2, 57, 12, 34, 'white');
    m.box(0, 10, -4, 47, 2, 19, 'steel');
    m.box(0, 11, -9, 39, 2, 5, 'black');
    m.group(0, 11, -9, -.22, 0, 0, () => {
      m.box(0, 10 - t * 5, 0, 32, 20 - t * 10, 2, 'white');
    });
    m.box(0, -7, 14, 43, 11, 2, 'black');
    m.box(0, -13, 20, 43, 2, 19, 'steel');
    m.cyl(0, -6, 14, 2, 38, 'blue', 'x');
    sheet(m, 0, -9, 14 + t * 8, 36, 19);
    m.box(-12, 5, 15, 20, 6, 2, 'glass');
    times(3, i => m.cyl(13 + 5 * i, 5, 15, 1.6, 2, i ? 'blue' : 'green', 'z'));
  },

  // Vertical embossing press for the Myanmar withholding certificate.
  'frm2-mm-wht-certificate'(m, t) {
    base(m, 46, 41, -19);
    m.box(0, 0, -16, 22, 39, 9, 'dark');
    m.box(0, 18, -5, 26, 10, 32, 'blue');
    m.box(0, 0, -11, 13, 27, 2, 'steel');
    sheet(m, 0, -18, 4, 32, 30);
    m.cyl(0, -17, 4, 9, 1, 'gold');
    m.cyl(0, 5 - 4 * t, 4, 4, 23 + 8 * t, 'steel');
    m.cyl(0, 13, 4, 7, 6, 'black');
    m.cyl(0, -6 - 8 * t, 4, 10, 4, 'white');
    m.cyl(0, -8 - 8 * t, 4, 8, 1, 'blue');
    m.cyl(0, 23, 4, 6, 4, 'steel');
    m.group(12, 17, 0, 0, 0, .72 - t, () => {
      m.cyl(9, 0, 0, 2, 18, 'steel', 'x');
      m.ball(18, 0, 0, 4, 'dark');
    });
  },

  // Rotary index library with color-coded tabs on a common spindle.
  glossary(m, t) {
    m.cyl(0, -22, 0, 21, 5, 'dark');
    m.cyl(0, 0, 0, 5, 51, 'steel');
    times(4, i => {
      const y = i * 10 - 15;
      m.cyl(0, y, 0, 20, 8, i % 2 ? 'white' : 'steel');
      m.cyl(0, y + 4, 0, 21, 1, 'blue');
      m.group(0, y, 0, 0, i * .55 + t * 1.8, 0, () => {
        times(4, j => m.group(0, 0, 0, 0, j * pi / 2, 0, () => {
          m.box(0, 0, 21, 12, 6, 4, 'dark');
          m.box(0, 0, 23, 8, 2, 1, j ? 'white' : 'cyan');
        }));
      });
    });
    m.ring(0, 20, 0, 15, 11, 3, 'blue');
  },

  // Metered flow branches from a common tax intake.
  'indirect-tax'(m, t) {
    m.cyl(0, -5, 0, 8, 55, 'steel', 'x');
    m.cyl(0, -14, 0, 9, 27, 'blue');
    m.cyl(0, -26, 0, 13, 4, 'white');
    for (const s of pair) {
      m.cyl(s * 27, -5, 0, 11, 5, 'blue', 'x');
      m.cyl(s * 28, -5, 0, 7, 4, 'black', 'x');
      m.cyl(s * 14, 1, 0, 6, 14, 'dark');
      m.cyl(s * 14, 10, 0, 2, 20, 'gold');
      m.group(s * 14, 19, 0, -pi / 2, 0, 0, () => wheel(m, 0, 0, 0, 12, t * s * 3));
      m.box(s * (12 + 11 * t), -5, 8, 3, 3, 1, 'cyan');
    }
  },

  // A training projector extends its lens barrel.
  kut(m, t) {
    base(m, 57, 35, -12);
    m.box(0, 0, 0, 59, 23, 36, 'white');
    m.box(0, 6, 0, 60, 2, 37, 'blue');
    m.cyl(-12, 0, 18, 12, 8, 'black', 'z');
    m.cyl(-12, 0, 23 + 3 * t, 10, 9, 'steel', 'z');
    m.cyl(-12, 0, 28 + 3 * t, 8, 2, 'glass', 'z');
    m.cyl(-12, 0, 29 + 3 * t, 5 + t, 1, 'cyan', 'z');
    times(7, i => m.box(i * 3 + 6, 0, 18, 1.6, 11, 2, 'black'));
    times(4, i => m.box(19, 12, 10 - i * 6, 6, 1, 3, i ? 'dark' : 'green'));
  },

  // Compact CNC spindle and sliding work table.
  'model-lab'(m, t) {
    base(m, 47, 41, -21);
    m.box(0, 2, -15, 16, 47, 11, 'steel');
    m.box(0, 19, -5, 19, 12, 30, 'blue');
    m.cyl(0, 14, 6, 7, 23, 'dark');
    m.cyl(0, 5, 6, 5, 10, 'steel');
    m.cyl(0, -3, 6, 1.7, 6, 'gold');
    m.box(0, -18, 6, 40, 6, 22, 'black');
    m.group(13 * t - 6, -13, 6, 0, 0, 0, () => {
      m.box(0, 0, 0, 42, 4, 21, 'white');
      times(3, i => m.box(0, 2, i * 6 - 6, 42, 1, 1, 'dark'));
      m.box(0, 4.5, 0, 19, 5, 11, 'blue');
    });
    wheel(m, 0, -17, 20, 7, t * pi);
  },

  // Survey telescope on a three-point stand.
  overview(m, t) {
    times(3, i => m.group(0, -1, 0, 0, i * 2 * pi / 3, 0, () => {
      m.rod(0, 0, 0, 0, -26, 19, 2, 'steel');
      m.cyl(0, -26, 19, 3, 3, 'dark');
    }));
    m.cyl(0, 0, 0, 9, 6, 'blue');
    m.box(0, 7, 0, 8, 12, 9, 'dark');
    m.group(0, 12, 0, 0, -.36, .17 + .42 * t, () => {
      m.cyl(0, 0, 0, 8, 42, 'white', 'x');
      m.cyl(20, 0, 0, 10, 10, 'blue', 'x');
      m.cyl(25, 0, 0, 8, 2, 'glass', 'x');
      m.cyl(26, 2, 2, 2, 1, 'cyan', 'x');
      m.cyl(-25, 0, 0, 4, 12, 'dark', 'x');
      m.cyl(0, 0, 0, 9, 7, 'steel', 'x');
      m.cyl(0, 0, 9, 4, 4, 'gold', 'z');
    });
  },

  quiz(m, t) {
    base(m, 48, 44, -11);
    m.box(0, -5, -19, 30, 12, 5, 'steel');
    m.box(0, 2, -19, 30, 8, 5, 'dark');
    times(5, i => m.box(i * 5 - 10, 2, -16, 3.5, 4, 1, i <= t * 4 ? 'cyan' : 'black'));
    m.cyl(0, -8, 0, 22, 6, 'dark');
    m.cyl(0, -4, 0, 20, 4, 'steel');
    m.cyl(0, -2, 0, 16, 7, 'blue');
    m.cyl(0, 4 - 6 * t, 0, 15, 8, 'blue');
    m.cyl(0, 8 - 6 * t, 0, 13, 1, 'white');
    m.ring(0, -1, 0, 19, 16, 3, t > .55 ? 'green' : 'cyan');
    for (const s of pair) m.cyl(19 * s, -10, 18, 2, 2, 'steel', 'y', 6);
  },

  // International reporting link, tracking dish with feed horn.
  'rel-current-tax-intl'(m, t) {
    m.cyl(0, -24, 0, 19, 6, 'dark');
    m.cyl(0, -15, 0, 7, 14, 'steel');
    m.cyl(0, -9, 0, 10, 4, 'blue');
    m.rod(0, -8, 0, 0, 4, -6, 4, 'steel');
    m.group(0, 7, 0, -.6, -.35 + t, 0, () => {
      m.cyl(0, 0, -8, 12, 6, 'dark', 'z');
      times(5, i => m.ring(0, 0, i * 2 - 5, 5 * i + 6, i * 5 + 1, 2.6, i === 4 ? 'blue' : 'white', 'z'));
      times(3, i => m.group(0, 0, 0, 0, 0, i * 2 * pi / 3, () =>
        m.rod(0, 22, 4, 0, 0, 19, .85, 'steel')));
      m.cyl(0, 0, 19, 4, 9, 'gold', 'z');
      m.cyl(0, 0, 24, 3, 2, 'cyan', 'z');
    });
  },

  // Domestic calculation on a counting frame.
  'rel-current-tax-th'(m, t) {
    m.group(0, 0, 0, -.3, 0, 0, () => {
      for (const s of pair) {
        m.box(s * 28, 0, 0, 5, 45, 7, 'blue');
        m.box(0, s * 22, 0, 60, 4, 6, 'steel');
      }
      times(5, i => {
        const y = 16 - i * 8;
        m.cyl(0, y, 0, 1, 54, 'dark', 'x');
        times(7, j => {
          const split = (2 * i + 1) % 7;
          const offset = j === split ? t : +(j > split);
          m.cyl(-23 + j * 5 + offset * 16, y, 0, 3.6, 4.6, j === split ? 'gold' : j > split ? 'white' : 'blue', 'x', 12);
        });
      });
    });
  },

  // Carry-forward transfer from the supply reel to the take-up reel.
  'rel-loss-carryforward'(m, t) {
    m.box(0, -3, -4, 60, 43, 14, 'dark');
    m.box(0, -3, 3, 57, 39, 2, 'steel');
    for (const s of pair) {
      const x = 15 * s;
      m.cyl(x, 4, 7, 12, 5, 'black', 'z');
      wheel(m, x, 4, 10, 14, -t * 4);
      m.cyl(x * .65, -15, 8, 3, 8, 'white', 'z');
      m.rod(x + s * 11, 0, 8, x * .65, -17, 8, .85, 'gold');
    }
    m.box(0, -17, 8, 20, 1.5, 2, 'gold');
    m.box(0, -14, 6, 11, 6, 6, 'blue');
  },

  'rpt1-fut-evidence'(m, t) {
    m.box(0, 0, -4, 53, 32, 19, 'dark');
    m.box(0, 12, -4, 53, 7, 20, 'steel');
    m.box(0, 17, -3, 16, 9, 18, 'black');
    m.box(0, 18, 6, 10, 4, 1, 'white');
    m.box(-21, -2, 5, 11, 29, 10, 'black');
    m.cyl(-20, 17, -1, 5, 4, 'blue');
    m.cyl(19, 17, -3, 6, 5, 'dark');
    m.cyl(0, -2, 9, 16, 10, 'blue', 'z');
    m.cyl(0, -2, 16 + 3 * t, 14, 12, 'black', 'z');
    m.ring(0, -2, 22 + 3 * t, 14, 11, 2, 'steel', 'z');
    m.cyl(0, -2, 22 + 3 * t, 10, 2, 'glass', 'z');
    m.cyl(0, -2, 23 + 3 * t, 3 + 3 * t, 1, 'cyan', 'z');
  },

  // A physical comparator indicates the residual between two sources.
  'rpt1-wht-vat-recon'(m, t) {
    base(m, 48, 31, -23);
    m.cyl(0, 1, -8, 4, 45, 'steel');
    m.cyl(0, 11, 0, 19, 11, 'blue', 'z');
    m.cyl(0, 11, 6, 17, 2, 'white', 'z');
    times(17, i => m.group(0, 11, 7, 0, 0, (i - 8) * .26, () =>
      m.box(0, 14, 0, 1.1, i % 4 ? 2 : 4, 1, i === 8 ? 'green' : 'dark')));
    m.group(0, 11, 8, 0, 0, -1.4 * (1 - t), () => m.box(0, 6, 0, 1.6, 17, 1, 'red'));
    m.cyl(0, 11, 9, 2, 3, 'dark', 'z');
    m.cyl(0, -12, 0, 2, 12, 'gold');
    for (const s of pair) m.box(9 * s, -20, 0, 18, 6, 18, s < 0 ? 'blue' : 'steel');
  },

  // Two venture reserves feed a common reporting line.
  'rpt2-oman-vat'(m, t) {
    base(m, 60, 35, -20);
    for (const s of pair) {
      const x = s * 15, y = 6 - s * 6;
      m.cyl(x, y, -2, 11, 11, 'steel');
      m.cyl(x, (y - 20) / 2, -2, 11, y + 20, 'white');
      for (const a of [y + 3, -16]) m.cyl(x, a, -2, 11.5, 2.5, 'blue');
      m.cyl(x, y + 7, -2, 5, 4, 'dark');
      m.box(x, (y - 17) / 2, 9, 5, y + 13, 1, 'black');
      const level = (y + 11) * (.5 + s * (t - .5) * .64);
      m.box(x, -14 + level / 2, 10, 3, level, 1, 'cyan');
      m.cyl(x, y + 9, -2, 2.1, 8, 'gold');
    }
    m.rod(-15, 25, -2, 15, 13, -2, 2, 'steel');
  },

  // A read arm seeks the selected records on a spinning disk.
  se16n(m, t) {
    m.group(0, 0, 0, .65, 0, -.22, () => {
      base(m, 48, 58, -6);
      m.cyl(0, -3, -6, 21, 6, 'steel');
      for (const r of [11, 15, 19]) m.ring(0, .3, -6, r, r - .6, .5, 'white');
      m.cyl(0, 1, -6, 7, 3, 'blue');
      m.cyl(0, 3, -6, 3, 1, 'black');
      m.group(0, 2, -6, 0, t * 6, 0, () =>
        times(3, i => m.cyl(5 * Math.cos(i * 2.094), 1, 5 * Math.sin(i * 2.094), .85, 1, 'white')));
      m.cyl(16, -1, 20, 6, 11, 'dark');
      m.group(16, 3, 20, 0, .2 + .5 * t, 0, () => {
        m.box(0, 0, -10, 4, 2, 21, 'white');
        m.box(0, 0, -21, 6, 3, 5, 'cyan');
      });
    });
  },

  // End-to-end circuit test on a scope, showing both response and reference.
  sit(m, t) {
    m.box(0, 0, 0, 61, 41, 28, 'steel');
    m.box(0, 0, 14, 58, 38, 3, 'dark');
    m.box(-7, 1, 16, 37, 28, 2, 'glass');
    times(5, i => m.box(i * 7 - 21, 1, 17, .4, 26, .3, 'steel'));
    m.box(-7, 1, 17, 36, .7, .5, 'gold');
    const trace = i => 1 + 8 * Math.sin(i * .47 + t * 5);
    times(24, i => m.rod(i * 1.4 - 24, trace(i), 18, i * 1.4 - 22.6, trace(i + 1), 18, .78, 'cyan'));
    times(3, i => {
      m.cyl(20, 11 - i * 11, 17, 4.5, 6, i ? 'white' : 'blue', 'z');
      m.box(20, 13 - i * 11, 20, 1, 3, 1, 'black');
    });
    times(6, i => m.box(30.5, 0, -10 + i * 4, .7, 21, 2, 'black'));
  },

  // Filing calendar and countdown dial.
  statutory(m, t) {
    m.group(0, 0, 0, -.25, 0, 0, () => {
      m.box(-5, 0, -2, 48, 46, 8, 'steel');
      m.box(-5, 0, 3, 46, 43, 3, 'white');
      m.box(-5, 17, 5, 47, 10, 3, 'blue');
      times(4, i => m.ring(-22 + i * 11, 23, 1, 6, 4, 3, 'dark', 'x'));
      times(20, i => m.box(-22 + i % 5 * 8, 7 - Math.floor(i / 5) * 7, 5,
        5, 4, 1.5, i === 11 ? 'red' : 'steel'));
    });
    m.cyl(17, -9, 13, 15, 6, 'dark', 'z');
    m.cyl(17, -9, 16, 13, 2, 'blue', 'z');
    times(12, i => m.group(17, -9, 17, 0, 0, i * pi / 6, () => m.box(0, 11, 0, 1, 2, 1, 'white')));
    m.group(17, -9, 18, 0, 0, .4 - 5 * t, () => m.box(0, 5, 0, 1.6, 12, 1, 'cyan'));
    m.box(14, -9, 18, 7, 2, 1, 'white');
  },

  // Punched reference grid with a row selector.
  'tables-qa'(m, t) {
    m.group(0, 0, 0, -.33, 0, 0, () => {
      m.box(0, 0, -2, 55, 47, 6, 'dark');
      m.box(0, 0, 2, 44, 43, 2, 'white');
      m.box(-5, 17, 3, 27, 3, 1, 'blue');
      times(35, i => m.box(i % 7 * 6 - 18, 10 - Math.floor(i / 7) * 7, 3, 3.2, 4.5, 1,
        (i * i + 2 * i) % 11 < 5 ? 'black' : 'steel'));
      for (const side of pair) m.cyl(25 * side, 0, 4, 2, 44, 'steel');
      const y = 10 - 28 * t;
      for (const s of pair) {
        m.box(0, y + s * 3, 6, 49, 1, 1, 'cyan');
        m.box(25 * s, y, 6, 5, 9, 7, 'blue');
      }
    });
  },

  // X-ray tunnel passes a microprocessor through the inspection plane.
  'wht-engine-xray'(m, t) {
    base(m, 64, 31, -19);
    m.box(0, -13, 0, 64, 6, 24, 'black');
    m.ring(-6, 2, 0, 23, 18, 9, 'steel', 'x');
    m.ring(-1, 2, 0, 22, 19, 2, 'blue', 'x');
    m.ring(0, 2, 0, 19, 17, 1, 'cyan', 'x');
    m.group(16 - 34 * t, -8, 0, 0, 0, 0, () => {
      m.box(0, 0, 0, 20, 4, 18, 'blue');
      m.box(0, 4, 0, 12, 4, 10, 'steel');
      for (const side of pair) times(6, i => m.box(3 * i - 7.5, 1, side * 10, 1.5, 1, 3, 'gold'));
    });
  },

  // Axial turbine, with the input shaft driving a single impeller.
  wht(m, t) {
    m.cyl(0, 0, -10, 23, 24, 'dark', 'z');
    m.ring(0, 0, 4, 28, 24, 12, 'blue', 'z');
    m.ring(0, 0, 11, 28, 24, 3, 'steel', 'z');
    m.group(0, 0, 7, 0, 0, 3 * t, () => {
      times(13, i => m.group(0, 0, 0, 0, 0, i * 2 * pi / 13, () => {
        m.group(0, 15, 0, 0, -.48, -.16, () => m.box(0, 0, 0, 6, 16, 2, 'white'));
      }));
      m.cyl(0, 0, 0, 9, 10, 'steel', 'z');
      m.cyl(0, 0, 6, 7, 3, 'black', 'z');
      m.cyl(0, 0, 9, 4.5, 4, 'cyan', 'z', 6);
    });
  },

  // Five separately actuated outputs on the shared processing bus.
  'wricef-portfolio'(m, t) {
    m.box(0, -10, -9, 62, 9, 15, 'dark');
    m.box(0, -10, 0, 62, 2, 4, 'cyan');
    m.box(0, 8, -10, 21, 24, 12, 'blue');
    m.box(0, 9, -3, 13, 13, 3, 'black');
    m.box(0, 9, -1, 8, 8, 2, 'steel');
    times(5, i => {
      const x = i * 12 - 24, lift = (1 + Math.cos(t * 6 - i)) * 5;
      m.box(x, -10, 9, 8, 4, 18, 'steel');
      m.cyl(x, -7, 15, 3, 12, 'black');
      m.box(x, -6 + lift, 15, 9, 15, 12, 'blue');
      m.box(x, 3 + lift, 15, 8, 3, 10, 'white');
      m.box(x, -2 + lift, 21, 5, 2, 1, lift > 5 ? 'cyan' : 'dark');
    });
  }
};
