/* Scenario stage · capability-map.html · world "blueprint" + systems vault, movers kit.
   The capability map as a planning table: the two heat-map plates (maturity and
   priority views), four capability blocks taken from the page's own model
   (Finance Management 4/4, Procurement 4/3, Business Architecture 3/5,
   Data & Analytics 2/5), the investment crane, the browser ratings store and the
   portfolio-maturity gauge as the hub. Every rating, count and rule is the
   page's (22 capabilities, four tiers, gap = priority - maturity >= 2,
   average maturity 68 / 22 = 3.1). The ratings are illustrative, as the page says. */
CKStage.define('capability-map', {
  world: ['blueprint', 'systems'],
  hub: 'port',
  tags: 'CM',
  levels: ['Portfolio', 'Heat-map', 'Capability', 'Investment'],
  camera: { yaw: 0.72, pitch: 0.6, fit: 1.08, phone: { yaw: 1.2, pitch: 0.74, fit: 1.05 } },
  stations: [
    { id: 'port', part: 'gauge', at: [-5.6, 0], rot: Math.PI / 2, opt: { label: 'PORTFOLIO', value: 0.52, target: 0.9, face: 'MATURITY' },
      label: 'Portfolio', sub: 'average maturity, 1 to 5',
      about: 'Portfolio maturity: the average maturity of all 22 capabilities on a 1 to 5 scale. In the reference model it is 3.1.' },
    { id: 'map', part: 'heatmap', at: [-3.3, 1.7], opt: { label: 'MATURITY', data: 'maturity', cell: [4, 4] }, label: 'Maturity view', sub: '22 capabilities · 4 tiers',
      about: 'The Maturity view: each Level-1 capability coloured from 1 Low to 5 Strong, one row per tier: Direction, Customer & Value, Operations & Delivery, Enabling.' },
    { id: 'fin', part: 'block', at: [-1.0, 1.7], opt: { label: 'FINANCE', level: 4, priority: 4 }, label: 'Finance', sub: 'Enabling · 4/5 · 4 L2',
      about: 'Finance Management: steward the money, record, plan, fund and report enterprise finances. L2: Accounting, Financial Planning & Analysis, Treasury, Tax Management.' },
    { id: 'proc', part: 'block', at: [1.3, 1.7], opt: { label: 'PROCURE', level: 4, priority: 3 }, label: 'Procurement', sub: 'Operations · 4/5 · 4 L2',
      about: 'Procurement: source, buy and manage suppliers and the goods and services bought from them. Maturity 4, priority 3.' },
    { id: 'ba', part: 'block', at: [3.6, 1.7], opt: { label: 'BUS ARCH', level: 3, priority: 5 }, label: 'Business Arch.', sub: 'Direction · 3/5 · 4 L2',
      about: 'Business Architecture: maintain the blueprints, capabilities, value streams, operating model, that connect strategy to execution. Maturity 3, priority 5.' },
    { id: 'da', part: 'block', at: [3.6, -1.7], flip: true, opt: { label: 'DATA', level: 2, priority: 5 }, label: 'Data/Analytics', sub: 'Enabling · 2/5 · 3 L2',
      about: 'Data & Analytics: turn data into a governed, trusted asset and into insight. Maturity 2, priority 5: the widest gap in the model.' },
    { id: 'pri', part: 'heatmap', at: [1.3, -1.7], flip: true, opt: { label: 'PRIORITY', data: 'priority', cell: [4, 4] }, label: 'Priority view', sub: 'investment priority, 1 to 5',
      about: 'The Priority view: the same 22 capabilities coloured by investment priority. Read against maturity, it shows where to invest.' },
    { id: 'inv', part: 'crane', at: [-1.0, -1.7], flip: true, opt: { label: 'INVEST', level: 1 }, label: 'Investment', sub: 'priority - maturity >= 2',
      about: 'Investment targets: a capability appears here when its priority exceeds its maturity by 2 or more. Initiatives are planned against them.' },
    { id: 'store', part: 'systems:vault', at: [-3.3, -1.7], flip: true, opt: { name: 'RATINGS' }, label: 'Your ratings', sub: 'saved in your browser',
      about: 'Self-assess mode: click a capability\'s bars to set your own rating. It updates the heat-map and saves in your browser; Reset ratings restores the reference model.' }
  ],
  tracks: [
    { id: 'front', kind: 'stream', via: ['map', 'fin', 'proc', 'ba'] },
    { id: 'turn', kind: 'gantry', via: ['ba', 'da'] },
    { id: 'back', kind: 'stream', via: ['da', 'pri', 'inv', 'store'] },
    { id: 'loop', kind: 'arm', via: ['store', 'port', 'map'] }
  ],
  scenarios: [
    {
      id: 'structure', name: 'Four tiers, L1 to L2',
      blurb: 'The structure view: 22 Level-1 capabilities in four tiers, each with its L2s.',
      token: { part: 'need', label: 'L1 > L2', opt: { state: 'open' } },
      steps: [
        { at: 'map', act: 'scan', level: 1, code: [1, 6], say: 'The map: 22 Level-1 capabilities in four tiers, one row each, Direction to Enabling.' },
        { at: 'fin', act: 'assess', level: 2, code: [8, 10], say: 'Select Finance Management: its definition, rating and four L2 sub-capabilities.' },
        { at: 'proc', act: 'assess', level: 2, code: [11, 13], say: 'Procurement sits in Operations & Delivery: Sourcing, Purchasing, Suppliers, Contracts.' },
        { at: 'ba', act: 'assess', level: 2, code: [14, 16], set: { state: 'approved' }, say: 'Business Architecture, in Direction, keeps the blueprints that link strategy to execution.' }
      ],
      code: { lang: 'text', title: 'Capability map · structure (BIZBOK-aligned)', lines: [
        'Tier                    Role                                  L1',
        'Direction               Strategic: set direction & govern      4',
        'Customer & Value        Core: engage the market & customer     6',
        'Operations & Delivery   Core: make & deliver the offering      6',
        'Enabling                Shared services: run the enterprise    6',
        '                                                    total     22',
        '',
        'Finance Management      Enabling',
        '  L2  Accounting · Financial Planning & Analysis',
        '      Treasury · Tax Management',
        'Procurement             Operations & Delivery',
        '  L2  Sourcing · Purchasing',
        '      Supplier Management · Contract Management',
        'Business Architecture   Direction',
        '  L2  Capability Mapping · Value Stream Mapping',
        '      Operating Model Design · Roadmap Planning'
      ] },
      result: { title: 'Three capabilities opened', head: ['Capability', 'Tier', 'L2'], rows: [
        ['Finance Management', 'Enabling', '4'],
        ['Procurement', 'Operations & Delivery', '4'],
        ['Business Architecture', 'Direction', '4']
      ], note: 'A capability is a stable noun: it does not churn when processes, org charts or systems change.' }
    },
    {
      id: 'maturity', name: 'Maturity heat-map',
      blurb: 'Toggle to Maturity: each capability is coloured 1 Low to 5 Strong.',
      token: { part: 'value', label: 'Maturity', opt: { state: 'open' } },
      steps: [
        { at: 'map', act: 'heat', level: 1, code: [1, 2], say: 'View: Maturity. Every capability takes a colour, 1 Low to 5 Strong.' },
        { at: 'fin', act: 'rise4', level: 2, code: [4, 4], say: 'Finance Management reads 4 of 5.' },
        { at: 'proc', act: 'rise4', level: 2, code: [5, 5], say: 'Procurement reads 4 of 5.' },
        { at: 'ba', act: 'rise3', level: 2, code: [6, 6], say: 'Business Architecture reads 3 of 5: developing.' },
        { at: 'da', act: 'rise2', level: 2, code: [7, 7], say: 'Data & Analytics reads 2 of 5: low.' },
        { at: 'port', act: 'read3', level: 0, code: [9, 10], set: { state: 'delivered' }, say: 'Portfolio maturity: 68 points over 22 capabilities, an average of 3.1 of 5.' }
      ],
      code: { lang: 'text', title: 'Maturity view · reference ratings (illustrative)', lines: [
        'scale  1 Low · 2 · 3 Developing · 4 · 5 Strong',
        '',
        'capability                maturity',
        'Finance Management        4',
        'Procurement               4',
        'Business Architecture     3',
        'Data & Analytics          2',
        '',
        'sum of 22 maturities      68',
        'portfolio maturity        68 / 22 = 3.1 / 5'
      ] },
      result: { title: 'Maturity, four of 22', head: ['Capability', 'Maturity'], rows: [
        ['Finance Management', '4 / 5'],
        ['Procurement', '4 / 5'],
        ['Business Architecture', '3 / 5'],
        ['Data & Analytics', '2 / 5'],
        ['Portfolio (22)', '3.1 / 5']
      ], note: 'Ratings are illustrative, to show how the technique works; not an assessment of a client.' }
    },
    {
      id: 'gap', name: 'Priority outpaces maturity',
      blurb: 'Data & Analytics: priority 5 against maturity 2. An investment target, +3.',
      token: { part: 'crate', label: 'Data/Analytics', opt: { state: 'open' } },
      steps: [
        { at: 'da', act: 'assess', level: 2, code: [1, 2], say: 'Data & Analytics: maturity 2 of 5.' },
        { at: 'da', act: 'gap', level: 2, code: [3, 4], say: 'Its priority is 5. Priority minus maturity is 3: the amber frame stands above the roof.' },
        { at: 'pri', act: 'gap', level: 1, code: [6, 6], say: 'On the Priority view the same cell is flagged: priority outpaces maturity.' },
        { at: 'inv', act: 'build', level: 3, code: [8, 11], set: { state: 'approved' }, say: 'It joins the investment targets, first in line. Initiatives are planned against it.' }
      ],
      code: { lang: 'text', title: 'Investment targets · the page\'s rule', lines: [
        '// Data & Analytics   maturity 2   priority 5',
        'var d = priority - maturity;      // 5 - 2 = 3',
        'if (d >= 2) gaps.push({ n: name, d: d });',
        'gaps.sort(function (a, b) { return b.d - a.d; });',
        '',
        '// Investment targets · priority - maturity >= 2',
        '',
        '//   Data & Analytics          +3',
        '//   Business Architecture     +2',
        '//   Innovation Management     +2',
        '// 3 priority gaps in the reference model'
      ] },
      result: { title: 'Investment targets', head: ['Capability', 'Maturity', 'Priority', 'Gap'], rows: [
        ['Data & Analytics', '2', '5', '+3'],
        ['Business Architecture', '3', '5', '+2'],
        ['Innovation Management', '2', '4', '+2']
      ], note: 'The gaps are where priority outpaces maturity: the capabilities to invest in first.' }
    },
    {
      id: 'nogap', name: 'High maturity, no gap',
      blurb: 'Procurement rates 4 against priority 3: no target, nothing to fund first.',
      token: { part: 'need', label: 'Procurement', opt: { state: 'open' } },
      steps: [
        { at: 'proc', act: 'assess', level: 2, code: [1, 1], say: 'Procurement: maturity 4 of 5.' },
        { at: 'proc', act: 'rise4', level: 2, code: [2, 3], say: 'Its priority is 3. Priority minus maturity is -1: no frame above the roof.' },
        { at: 'pri', act: 'scan', level: 1, code: [4, 5], set: { state: 'cleared' }, say: 'The Priority view scans clean for it: Procurement is not an investment target.' },
        { at: 'inv', act: 'lift', level: 3, code: [6, 7], say: 'The crane stays with the targets above the threshold; nothing new is built here.' }
      ],
      code: { lang: 'text', title: 'Investment targets · a capability below the line', lines: [
        '// Procurement   maturity 4   priority 3',
        'var d = priority - maturity;      // 3 - 4 = -1',
        'if (d >= 2) gaps.push(...);       // not pushed',
        '',
        '// Operations & Delivery: Procurement stays off the list',
        '// a capability appears only when its priority',
        '// exceeds its maturity by 2 or more'
      ] },
      result: { title: 'No gap', head: ['Capability', 'Maturity', 'Priority', 'Gap'], rows: [
        ['Procurement', '4', '3', '-1'],
        ['Finance Management', '4', '4', '0']
      ], note: 'Strong and not a top priority: the model points the budget elsewhere.' }
    },
    {
      id: 'assess', name: 'Assess it yourself',
      blurb: 'Self-assess mode: rate a capability, the heat-map redraws and saves locally.',
      token: { part: 'need', label: 'Your rating', opt: { state: 'open' } },
      steps: [
        { at: 'ba', act: 'assess', level: 2, code: [1, 2], say: 'Self-assess mode: select Business Architecture and click its maturity bar.' },
        { at: 'ba', act: 'rise4', level: 2, code: [3, 4], say: 'Say you rate it 4 (your rating, an example). The block rises a floor.' },
        { at: 'pri', act: 'heat', level: 1, code: [5, 5], say: 'The heat-map redraws with your rating.' },
        { at: 'store', act: 'store', level: 1, code: [6, 7], say: 'The rating saves in your browser, nowhere else.' },
        { at: 'port', act: 'read3', level: 0, code: [8, 10], set: { state: 'approved' }, say: 'Portfolio maturity recomputes: 69 over 22 still reads 3.1. Reset restores the reference.' }
      ],
      code: { lang: 'text', title: 'Self-assess · the page\'s storage', lines: [
        '// select a capability, click a bar',
        'R[name] = R[name] || {}; R[name][kind] = v;',
        '// e.g. Business Architecture  m: 4  (your rating)',
        '// gap 5 - 4 = 1: it leaves the targets list',
        'render();',
        'localStorage.setItem(\'ck-capmap-ratings\', JSON.stringify(R));',
        '// in your browser only',
        'var avg = (sumM / CAPS.length).toFixed(1);',
        '// 69 / 22 = 3.14  ->  3.1',
        '// Reset ratings: R = {}, back to the reference model'
      ] },
      result: { title: 'After one rating (example)', head: ['Item', 'Value'], rows: [
        ['Business Architecture', '4 / 5 (yours)'],
        ['Its gap', '+1, off the targets'],
        ['Portfolio maturity', '3.1 / 5'],
        ['Saved in', 'your browser']
      ], note: 'Concept case with an example rating. Your own ratings stay in your browser.' }
    }
  ]
});
