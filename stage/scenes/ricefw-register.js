/* Scenario stage · ricefw-register.html · worlds "systems" + "taxline", movers kit.
   A fork and a merge. The design desk on the left hands each gap to one of two
   lanes (R, I, C at the back; E, F, W at the front), each lane a rail through
   three type machines. Two arms merge the lanes into the complexity drum, and
   a last arm sets the object on the register board, the hub. Every object id,
   module, complexity band and effort below is a row of the page's register. */
CKStage.define('ricefw-register', {
  world: ['systems', 'taxline'],
  hub: 'board',
  tags: 'RW',
  levels: ['Gap', 'Type', 'Complexity', 'Register'],
  camera: { yaw: .42, pitch: .58, fit: 1.08, phone: { pitch: .64, fit: 1 } },
  stations: [
    { id: 'fd', part: 'desk', at: [-5.2, 0], opt: { name: 'FD' }, label: 'Design gap', sub: 'FD · integration · migration',
      about: 'Configuration covers most of an SAP build; the gaps become RICEFW objects. These come from the proposal designs on this site.' },
    { id: 'r', part: 'monitor', at: [-3, -1.8], opt: { screens: 3, alertAt: 3 }, label: 'Report', sub: 'R · ZR_AR_AGING · ZR_MARGIN',
      about: 'Reports: PR approval status, AR aging, segment margin, VAT / WHT reconciliation.' },
    { id: 'i', part: 'queue', at: [-.95, -1.8], opt: { name: 'INTERFACE', slots: 5, fill: 2 }, label: 'Interface', sub: 'I · ZI_POS_IN · ZI_ETAX',
      about: 'Interfaces: POS sales feed in, payment file out, bank statement import, e-Tax / e-WHT submission.' },
    { id: 'c', part: 'loader', at: [1.1, -1.8], opt: { name: 'CONVERSION' }, label: 'Conversion', sub: 'C · ZC_MASTER · ZC_OPENITEM',
      about: 'Conversions: the master-data load and the open-item / balance takeover.' },
    { id: 'e', part: 'tower', at: [-3, 1.8], opt: { name: 'ENHANCEMENT' }, label: 'Enhancement', sub: 'E · ZE_LOYALTY · ZE_COPA_DERIV',
      about: 'Enhancements: the tiered pricing routine, the loyalty engine, CO-PA segment derivation.' },
    { id: 'f', part: 'desk', at: [-.95, 1.8], opt: { name: 'FORM' }, label: 'Form', sub: 'F · ZF_PO_PRINT · ZF_WHT_CERT',
      about: 'Forms: the purchase order print form, the dunning letter, the WHT certificate and PND form.' },
    { id: 'w', part: 'stamp', at: [1.1, 1.8], opt: { name: 'WORKFLOW' }, label: 'Workflow', sub: 'W · ZW_PR_RELEASE',
      about: 'Workflow: PR release / approval, multi-level release routing above the ฿50K threshold.' },
    { id: 'size', part: 'taxline:drum', at: [3.3, 0], opt: { label: 'COMPLEXITY', steps: 3, ring: 2 }, label: 'Complexity', sub: 'Low · Medium · High',
      about: 'Complexity bands map to a planning effort: Low about 3 to 5 pd, Medium about 8 to 12 pd, High about 14 to 18 pd.' },
    { id: 'board', part: 'board', at: [5.3, 0], opt: { name: 'RICEFW', rows: 4, cols: 4 }, label: 'Register', sub: '17 objects · 151 pd',
      about: 'The register: 17 custom objects, 6 RICEFW types, 151 planning person-days. A planning figure, not a quote.' }
  ],
  tracks: [
    { id: 'toBack', kind: 'arm', via: ['fd', 'r'], opt: { base: [-4.8, -1.6] } },
    { id: 'toFront', kind: 'arm', via: ['fd', 'e'], opt: { base: [-4.8, 1.6] } },
    { id: 'laneRIC', kind: 'rail', via: ['r', 'i', 'c'] },
    { id: 'laneEFW', kind: 'rail', via: ['e', 'f', 'w'] },
    { id: 'mergeBack', kind: 'arm', via: ['c', 'size'], opt: { base: [2.9, -1.6] } },
    { id: 'mergeFront', kind: 'arm', via: ['w', 'size'], opt: { base: [2.9, 1.6] } },
    { id: 'enter', kind: 'arm', via: ['size', 'board'], opt: { base: [4.3, 1.2] } }
  ],
  scenarios: [
    {
      id: 'report', name: 'Report · ZR_AR_AGING',
      blurb: 'Open receivables by overdue band: a low-complexity report for FI-AR.',
      token: { part: 'ticket', label: 'ZR_AR_AGING', opt: { state: 'new' } },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap in the design: open receivables, bucketed by overdue band.' },
        { at: 'r', act: 'trend', level: 1, code: [1, 2], say: 'Type R, a report: ZR_AR_AGING, the AR aging report.' },
        { at: 'size', act: 'select1', level: 2, code: [6, 7], say: 'Module FI-AR, complexity Low: about 3 to 5 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 5 person-days, linked to its source design, P2.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZR_AR_AGING', lines: [
        'type: R',
        'id: ZR_AR_AGING',
        'name: AR aging report',
        'description: >',
        '  Open receivables bucketed by overdue band',
        'module: FI-AR',
        'complexity: low',
        'effort_pd: 5',
        'source: project2.html'
      ] },
      result: { title: 'Register row', head: ['Type', 'Object', 'Module', 'Complexity', 'Effort (pd)'], rows: [
        ['R', 'ZR_AR_AGING', 'FI-AR', 'Low', '5']
      ], note: 'One gap, one typed object, one sized line in the backlog.' }
    },
    {
      id: 'interface', name: 'Interface · ZI_ETAX',
      blurb: 'e-Tax and e-WHT via CPI to the Revenue Department: the High band.',
      token: { part: 'ticket', label: 'ZI_ETAX', opt: { state: 'new' } },
      camera: { at: ['fd', 'r', 'i', 'c', 'size'], yaw: .3, pitch: .55, fit: .95 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap from the integration map: tax filings must leave SAP in the Thai format.' },
        { at: 'i', act: 'enqueue', level: 1, code: [1, 2], say: 'Type I, an interface: ZI_ETAX, the e-Tax / e-WHT submission via CPI.' },
        { at: 'size', act: 'select3', level: 2, code: [6, 7], say: 'Module FI, complexity High: about 14 to 18 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 14 person-days, linked to the integration map.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZI_ETAX', lines: [
        'type: I',
        'id: ZI_ETAX',
        'name: e-Tax / e-WHT submission',
        'description: >',
        '  CPI interface to the Revenue Department',
        'module: FI',
        'complexity: high',
        'effort_pd: 14',
        'source: integration-architecture.html'
      ] },
      result: { title: 'Register row', head: ['Type', 'Object', 'Module', 'Complexity', 'Effort (pd)'], rows: [
        ['I', 'ZI_ETAX', 'FI', 'High', '14']
      ], note: 'An external interface with a government format sits in the High band.' }
    },
    {
      id: 'conversion', name: 'Conversion · ZC_MASTER',
      blurb: 'The Migration Cockpit load of GL, BP, material and asset masters.',
      token: { part: 'ticket', label: 'ZC_MASTER', opt: { state: 'new' } },
      camera: { at: ['r', 'i', 'c', 'size', 'board'], yaw: .55, pitch: .55, fit: .95 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap from the migration plan: legacy masters must reach S/4HANA.' },
        { at: 'c', act: 'load', level: 1, code: [1, 2], say: 'Type C, a conversion: ZC_MASTER, the master-data conversion load.' },
        { at: 'size', act: 'select2', level: 2, code: [6, 7], say: 'Module cross, complexity Medium: about 8 to 12 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 12 person-days, linked to the migration plan.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZC_MASTER', lines: [
        'type: C',
        'id: ZC_MASTER',
        'name: Master-data conversion load',
        'description: >',
        '  Migration Cockpit load of GL / BP / material / asset masters',
        'module: cross',
        'complexity: med',
        'effort_pd: 12',
        'source: data-migration-cutover.html'
      ] },
      result: { title: 'Register row', head: ['Type', 'Object', 'Module', 'Complexity', 'Effort (pd)'], rows: [
        ['C', 'ZC_MASTER', 'cross', 'Medium', '12']
      ], note: 'Its module is "cross": one load spans GL, BP, material and asset masters.' }
    },
    {
      id: 'enhance', name: 'Enhancement · ZE_LOYALTY',
      blurb: 'Points accrual, tier recalculation, idempotent awards: the largest object.',
      token: { part: 'ticket', label: 'ZE_LOYALTY', opt: { state: 'new' } },
      camera: { at: ['fd', 'e', 'f', 'w', 'size'], yaw: .3, pitch: .55, fit: .95 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap from a re-scoped system: a loyalty programme on top of SD and FI.' },
        { at: 'e', act: 'process', level: 1, code: [1, 2], say: 'Type E, an enhancement: ZE_LOYALTY, the loyalty accrual and tier engine.' },
        { at: 'size', act: 'select3', level: 2, code: [6, 7], say: 'Module SD/FI, complexity High: about 14 to 18 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 18 person-days, linked to its source design, P3.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZE_LOYALTY', lines: [
        'type: E',
        'id: ZE_LOYALTY',
        'name: Loyalty accrual & tier engine',
        'description: >',
        '  Points accrual, tier recalculation, idempotent awards',
        'module: SD/FI',
        'complexity: high',
        'effort_pd: 18',
        'source: project3.html'
      ] },
      result: { title: 'Register row', head: ['Type', 'Object', 'Module', 'Complexity', 'Effort (pd)'], rows: [
        ['E', 'ZE_LOYALTY', 'SD/FI', 'High', '18']
      ], note: 'The top of the High band: the largest single object in the register.' }
    },
    {
      id: 'form', name: 'Form · ZF_WHT_CERT',
      blurb: 'The Thai withholding certificate and the PND 3 / 53 / 54 layout.',
      token: { part: 'ticket', label: 'ZF_WHT_CERT', opt: { state: 'new' } },
      camera: { at: ['e', 'f', 'w', 'size', 'board'], yaw: .6, pitch: .55, fit: .95 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap from the FI tax scope: withholding needs its own printed certificate.' },
        { at: 'f', act: 'write', level: 1, code: [1, 2], say: 'Type F, a form: ZF_WHT_CERT, the WHT certificate and PND form.' },
        { at: 'size', act: 'select1', level: 2, code: [6, 7], say: 'Module FI, complexity Low: about 3 to 5 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 5 person-days, linked to the FI tax scope.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZF_WHT_CERT', lines: [
        'type: F',
        'id: ZF_WHT_CERT',
        'name: WHT certificate & PND form',
        'description: >',
        '  Thai withholding certificate + PND 3/53/54 layout',
        'module: FI',
        'complexity: low',
        'effort_pd: 5',
        'source: fi-tax-consultant-scope.html'
      ] },
      result: { title: 'Register row', head: ['Type', 'Object', 'Module', 'Complexity', 'Effort (pd)'], rows: [
        ['F', 'ZF_WHT_CERT', 'FI', 'Low', '5']
      ], note: 'Low band, 3 to 5 pd: this form is sized at 5.' }
    },
    {
      id: 'workflow', name: 'Workflow · ZW_PR_RELEASE',
      blurb: 'Multi-level release routing above ฿50K, and the register is complete.',
      token: { part: 'ticket', label: 'ZW_PR_RELEASE', opt: { state: 'new' } },
      camera: { at: ['e', 'f', 'w', 'size', 'board'], yaw: .45, pitch: .58, fit: .95 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [3, 5], say: 'A gap from P2P: purchase requisitions above a threshold need approval.' },
        { at: 'w', act: 'approve', level: 1, code: [1, 5], say: 'Type W, a workflow: ZW_PR_RELEASE routes release above the ฿50K threshold.' },
        { at: 'size', act: 'select2', level: 2, code: [6, 7], say: 'Module MM, complexity Medium: about 8 to 12 person-days.' },
        { at: 'board', act: 'add', level: 3, code: [8, 9], set: { state: 'closed' }, say: 'Registered at 8 person-days, linked to its source design, P1.' },
        { at: 'board', act: 'done', level: 3, code: [11, 12], say: 'The register: 17 objects, 6 types, 151 planning person-days. Not a quote.' }
      ],
      code: { lang: 'yaml', title: 'Register row · ZW_PR_RELEASE', lines: [
        'type: W',
        'id: ZW_PR_RELEASE',
        'name: PR release / approval workflow',
        'description: >',
        '  Multi-level release routing above the ฿50K threshold',
        'module: MM',
        'complexity: med',
        'effort_pd: 8',
        'source: project1.html',
        '',
        '# register: 17 custom objects, 6 RICEFW types',
        '# 151 planning person-days, a planning figure, not a quote'
      ] },
      result: { title: 'The register', head: ['Measure', 'Value'], rows: [
        ['Custom objects scoped', '17'],
        ['RICEFW types covered', '6'],
        ['Planning person-days', '151']
      ], note: 'The total exists to show how a development backlog is sized and sequenced, not to quote it.' }
    }
  ]
});
