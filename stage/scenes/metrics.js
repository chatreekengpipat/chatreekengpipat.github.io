/* Scenario stage · metrics.html · world "pressroom", movers kit.
   Every number on the site reconciles to one page. A figure leaves its source,
   meets its definition, is counted, rated and weighed against the headline,
   passes a consistency gate and is printed onto the project page and the home
   matrix. Every figure, definition and count below is on metrics.html. */
CKStage.define('metrics', {
  world: ['pressroom'],
  hub: 'hub',
  levels: ['Source', 'Definition', 'Count', 'Reconcile', 'Publish'],
  camera: { yaw: .6, pitch: .52 },
  stations: [
    { id: 'src', part: 'typecase', at: [-4.8, -1.7], opt: { label: 'BILLED', drawer: 2 }, label: 'Source', sub: 'billed records · 2023–2026',
      about: 'Revenue and profit are recognised when billed, not when collected. XeerSoft Cloud ERP, four projects.' },
    { id: 'def', part: 'proof', at: [-2.4, -1.7], opt: { label: 'DEFINE' }, label: 'Definitions', sub: 'GP · collection · basis',
      about: 'Three definitions carry most of the weight: gross margin, collection rate and the billed basis.' },
    { id: 'count', part: 'counter', at: [0, -1.7], opt: { label: 'COUNT', values: [802, 5, 4] }, label: 'Counter', sub: '802 txns · 7 subjects',
      about: 'The headline P4 figures are the sum of seven subjects across 802 transactions.' },
    { id: 'rate', part: 'gauge', at: [2.4, -1.7], opt: { label: 'RATES', bands: false, value: 49.6, value2: 95 }, label: 'Rates', sub: 'margin · collected ÷ billed',
      about: 'Overall margin 49.6%. Collection rate 95.0%. Two metrics, measured separately.' },
    { id: 'recon', part: 'scale', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { label: 'RECON' }, label: 'Reconcile', sub: 'subjects = headline',
      about: 'Per-subject revenue and gross profit sum exactly to the headline totals.' },
    { id: 'check', part: 'gate', at: [2.4, 1.7], flip: true, opt: { label: 'CONSISTENT', sign: 'ONE SOURCE' }, label: 'Consistency', sub: 'never merged',
      about: 'P2 collection (96%) and P4 STEM collection (95.0%) are different projects. They are never merged.' },
    { id: 'press', part: 'platen', at: [0, 1.7], flip: true, opt: { label: 'FIGURE' }, label: 'Figure', sub: 'one value per metric',
      about: 'If a number appears elsewhere on the site, it matches here.' },
    { id: 'pub', part: 'rack', at: [-2.4, 1.7], flip: true, opt: { label: 'PROJECT', sign: 'PROJECT', slot: 2 }, label: 'Project page', sub: 'project1 … project4',
      about: 'Every value here matches its project page.' },
    { id: 'home', part: 'rack', at: [-4.8, 1.7], flip: true, opt: { label: 'HOME', sign: 'HOME', slot: 1 }, label: 'Home matrix', sub: 'Delivered, proven',
      about: 'The executive overview on the home page: 4 projects, 47 staff trained, 219 tickets resolved, 4 domains.' },
    { id: 'hub', part: 'controller', at: [-4.9, 0], rot: Math.PI / 2, opt: { name: 'ONE SOURCE', deck: 0.6 }, label: 'Single source', sub: 'metrics.html',
      about: 'This page is the single source these numbers reconcile to. If the site ever disagrees with it, the site is wrong.' }
  ],
  tracks: [
    { id: 'in', kind: 'feed', via: ['src', 'def', 'count', 'rate'] },
    { id: 'turn', kind: 'arm', via: ['rate', 'recon', 'check'] },
    { id: 'out', kind: 'feed', via: ['check', 'press', 'pub', 'home'] }
  ],
  scenarios: [
    {
      id: 'stem', name: 'STEM total ties',
      blurb: 'Seven subjects, 802 transactions: the per-subject sums equal the P4 headline.',
      token: { part: 'figure', label: '฿2,181,000', opt: { text: '2181' } },
      steps: [
        { at: 'src', act: 'pull', level: 0, code: [1, 1], say: 'P4 STEM, billed basis: 802 transactions across seven subjects.' },
        { at: 'def', act: 'read', level: 1, code: [2, 2], say: 'GP = Revenue (billed) − Direct cost, before instructor salary and overhead.' },
        { at: 'count', act: 'tally', level: 2, code: [3, 10], say: 'Seven subjects add up: revenue ฿2,181,000, gross profit ฿1,080,869.' },
        { at: 'rate', act: 'rise', level: 2, code: [11, 11], say: 'Overall margin: ฿1,080,869 ÷ ฿2,181,000 = 49.6%.' },
        { at: 'recon', act: 'weigh', level: 3, code: [10, 10], set: { state: 'tied' }, say: 'Per-subject revenue and gross profit sum exactly to the headline totals.' },
        { at: 'press', act: 'print', level: 4, code: [11, 12], say: 'One value per metric: ฿2,181,000 billed, 49.6% overall margin.' },
        { at: 'pub', act: 'post', level: 4, code: [12, 12], say: 'The STEM project page shows the same figures.' },
        { at: 'home', act: 'post', level: 4, code: [12, 12], say: 'So does the Delivered, proven matrix on the home page.' }
      ],
      code: { lang: 'text', title: 'P4 STEM · subject by subject', lines: [
        'Basis  billed (accrual) · 802 transactions · 7 subjects',
        'GP = Revenue (billed) - Direct cost',
        'Subject              Revenue   Collected   Gross profit',
        'Biology Lab          555,000     504,000        268,374',
        'Robotics             534,000     501,000        267,020',
        'Math Camp            390,000     390,000        185,302',
        'Physics Lab          267,000     267,000        138,504',
        'Chemistry Lab        264,000     258,000        140,094',
        'Engineering Design   126,000     108,000         54,575',
        'Total (7 subjects) 2,181,000   2,071,000      1,080,869',
        'Margin  1,080,869 / 2,181,000 = 49.6%',
        'Same figures on project4.html and the home page matrix'
      ] },
      result: { title: 'P4 STEM headline', head: ['Headline', 'Value', 'Check'], rows: [
        ['Total revenue (billed)', '฿2,181,000', 'sum of 7 subjects'],
        ['Gross profit (billed basis)', '฿1,080,869', 'sum of 7 subjects'],
        ['Overall margin', '49.6%', 'GP ÷ revenue']
      ], note: 'Seven subjects, 802 transactions, one headline: the per-subject sums tie exactly.' }
    },
    {
      id: 'collect', name: 'Collection, kept apart',
      blurb: 'Collected ÷ Billed is an AR metric of its own, never mixed with margin.',
      token: { part: 'figure', label: '95.0%', opt: { text: '95.0' } },
      steps: [
        { at: 'src', act: 'pull', level: 0, code: [1, 2], say: 'P4 STEM billed ฿2,181,000 and collected ฿2,071,000.' },
        { at: 'def', act: 'read', level: 1, code: [3, 3], say: 'Collection rate = Collected ÷ Billed, a separate AR metric.' },
        { at: 'rate', act: 'rise2', level: 2, code: [4, 4], say: '฿2,071,000 ÷ ฿2,181,000 = 95.0%: real dunning recovery, not 100%.' },
        { at: 'recon', act: 'weigh', level: 3, code: [5, 5], set: { state: 'tied' }, say: 'Outstanding AR: ฿2,181,000 − ฿2,071,000 = ฿110,000.' },
        { at: 'check', act: 'scan', level: 3, code: [6, 7], say: 'P2 collection 96% and P4 STEM 95.0% are different projects: never merged.' },
        { at: 'pub', act: 'post', level: 4, code: [8, 8], say: 'Each project page keeps its own rate.' }
      ],
      code: { lang: 'text', title: 'Collection rate · P4 STEM', lines: [
        'Total revenue (billed)     2,181,000',
        'Total collected            2,071,000',
        'Collection rate = Collected / Billed',
        '  2,071,000 / 2,181,000 = 95.0%',
        'Outstanding AR  2,181,000 - 2,071,000 = 110,000',
        'P2 Pricing & AR   AR collection rate   78% -> 96%',
        'P4 STEM           collection rate      95.0%',
        'Different projects: never merged'
      ] },
      result: { title: 'Two rates, two projects', head: ['Project', 'Metric', 'Value'], rows: [
        ['P4 STEM', 'Collection rate', '95.0%'],
        ['P4 STEM', 'Outstanding AR', '฿110,000'],
        ['P2 Pricing & AR', 'AR collection rate', '96%']
      ], note: 'Margin and collection are measured separately and never conflated.' }
    },
    {
      id: 'p2p', name: 'P2P, before and after',
      blurb: 'Procurement & Inventory, Jan – Jun 2023: four KPIs that match the project page.',
      token: { part: 'figure', label: 'On-time 87%', opt: { text: '87%' } },
      camera: { yaw: .9, pitch: .5 },
      steps: [
        { at: 'src', act: 'pull', level: 0, code: [1, 1], say: 'P1 Procurement & Inventory (P2P), Jan – Jun 2023.' },
        { at: 'def', act: 'read', level: 1, code: [2, 2], say: 'Each KPI has a before, an after and the improvement.' },
        { at: 'count', act: 'count3', level: 2, code: [3, 6], say: 'Four KPIs: on-time delivery, unauthorised POs, stockouts, write-offs.' },
        { at: 'recon', act: 'weigh', level: 3, code: [3, 3], set: { state: 'tied' }, say: 'Vendor on-time delivery 68% to 87%: ▲ 27.9%.' },
        { at: 'press', act: 'print', level: 4, code: [4, 6], say: 'Unauthorised POs 30% to 0%. Textbook write-off ฿45,000 to ฿8,000.' },
        { at: 'home', act: 'post', level: 4, code: [7, 7], say: 'The home page matrix shows the same four values.' }
      ],
      code: { lang: 'text', title: 'P1 · Procurement & Inventory (P2P)', lines: [
        'Jan - Jun 2023 · XeerSoft Cloud ERP',
        'KPI                        Before   After  Improvement',
        'Vendor on-time delivery       68%     87%      27.9%',
        'Unauthorised PO rate          30%      0%       100%',
        'Stockout rate (XS / XXL)      22%      3%      86.4%',
        'Textbook write-off         45,000   8,000      82.2%',
        'Matches project1.html and the home page matrix'
      ] },
      result: { title: 'P2P KPIs', head: ['KPI', 'Before', 'After', 'Improvement'], rows: [
        ['Vendor on-time delivery', '68%', '87%', '▲ 27.9%'],
        ['Unauthorised PO rate', '30%', '0%', '▲ 100%'],
        ['Stockout rate (XS / XXL)', '22%', '3%', '▲ 86.4%'],
        ['Textbook write-off', '฿45,000', '฿8,000', '▲ 82.2%']
      ], note: 'Four KPIs, one source: the project page and the home matrix match this page.' }
    },
    {
      id: 'role', name: 'Current-role counts',
      blurb: 'What each SAP FI/CO count measures: my own work items, never client data.',
      token: { part: 'figure', label: '5 objects', opt: { text: '5' } },
      camera: { yaw: .35, pitch: .55 },
      steps: [
        { at: 'src', act: 'pull', level: 0, code: [1, 1], say: 'Counts of my own work items since July 2026, not client data.' },
        { at: 'def', act: 'read', level: 1, code: [2, 3], say: 'Drafted and executed unit-test cases are counted together: 17.' },
        { at: 'count', act: 'tally2', level: 2, code: [4, 4], say: 'Five custom tax objects, TAX-RPT-1 to TAX-FRM-2, across four countries.' },
        { at: 'recon', act: 'weigh', level: 3, code: [5, 6], set: { state: 'tied' }, say: '20+ scenarios is a floor, not an exact total. 16 findings logged.' },
        { at: 'check', act: 'pass', level: 3, code: [7, 7], say: 'A training session counts only after it is delivered: 3 so far.' },
        { at: 'pub', act: 'post', level: 4, code: [8, 8], say: 'Wherever these numbers appear, the story page too, they match this block.' }
      ],
      code: { lang: 'text', title: 'Current role · what each count counts', lines: [
        'Scope   SAP FI/CO Consultant at Accenture, since July 2026',
        'Unit-test cases        17  drafted or run on TAX-RPT-1',
        '                           drafted + executed together',
        'Custom tax objects      5  TAX-RPT-1 .. TAX-FRM-2, 4 countries',
        'Integration scenarios 20+  a floor, not an exact total',
        'Findings logged        16  each with its arithmetic',
        'Key-user training   6 decks · 5 quizzes · 3 sessions',
        'Same numbers on the story page'
      ] },
      result: { title: 'Current-role counts', head: ['Count', 'What it counts'], rows: [
        ['5', 'Custom tax objects in unit and integration test'],
        ['4', 'Countries: Thailand, Oman, Myanmar, Malaysia'],
        ['17', 'Unit-test cases on TAX-RPT-1'],
        ['20+', 'Integration-test scenarios (a floor)'],
        ['16', 'Findings logged in integration test']
      ], note: 'Counts of my own work items. A session is counted only after it has been delivered.' }
    },
    {
      id: 'stray', name: 'A page disagrees',
      blurb: 'Concept: a figure elsewhere on the site does not tie. The site is wrong.',
      token: { part: 'figure', label: 'page figure', opt: { text: '?' } },
      stream: { count: 0 },
      camera: { at: ['rate', 'recon', 'check', 'press'], yaw: .75, pitch: .5, fit: .9 },
      steps: [
        { at: 'def', act: 'mark', level: 1, code: [1, 2], say: 'A figure on another page is read against its definition and basis.' },
        { at: 'rate', act: 'rise', level: 2, code: [3, 3], say: 'It is rated the same way as the figure on this page.' },
        { at: 'recon', act: 'tiltR', level: 3, code: [4, 4], set: { state: 'short' }, say: 'It does not tie to the reconciled figure here.' },
        { at: 'check', act: 'hold', level: 3, code: [5, 6], set: { state: 'error' }, say: 'This page is the source. If the site disagrees, the site is wrong.' }
      ],
      code: { lang: 'text', title: 'The rule at the end of the page', lines: [
        'Every figure above is measured on a billed/accrual basis,',
        'gross margin and collection kept as separate metrics.',
        'If a number appears elsewhere on the site, it matches here.',
        'This page is the single source these numbers reconcile to.',
        'If the site ever disagrees with it,',
        '  the site is wrong.'
      ] },
      result: { title: 'When a figure does not tie', head: ['Check', 'Outcome'], rows: [
        ['Definition and basis', 'read'],
        ['Reconciled figure', 'does not tie'],
        ['Publish', 'held: the site is corrected, not this page']
      ], note: 'Concept scenario of the page\'s own rule. No figure is invented.' }
    }
  ]
});
