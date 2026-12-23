/* Scenario stage · sap-expert-track.html · worlds "taxline" + "ledger", movers kit.
   The track index as a plant of three shelves, one machine per lesson (tags L01 to L10).
   One vendor invoice, document 1900000407, travels Ground, Tax and Field craft; a gold key
   traces the page's three reading routes. An S of three rows: rail, arm, belt, arm, belt.
   Every lesson, T-code, amount and rate below is on the page; nothing is added. */
CKStage.define('sap-expert-track', {
  world: ['taxline', 'ledger'],
  hub: 'land',
  tags: 'L',
  levels: ['Ground', 'Tax', 'Field craft'],
  camera: { yaw: .42, pitch: .66 },
  stations: [
    { id: 'land', part: 'ledger:slabs', at: [-3.6, -2.7], opt: { name: 'ACDOCA', layers: 3 }, label: 'Landscape', sub: 'lesson 1 · where tax listens',
      about: 'The finance landscape. Place any finance posting on one map: the flow that creates it, the ledger it lands in, and where tax listens.' },
    { id: 'inv', part: 'press', at: [-1.2, -2.7], opt: { label: 'FB60', head: 'FB60' }, label: 'Invoices', sub: 'lesson 2 · FB60 · FB70',
      about: 'Invoices and credit memos, both sides. Enter an invoice or a credit memo on either side, simulate it, and explain every line before anything is posted.' },
    { id: 'pay', part: 'clamp', at: [1.2, -2.7], opt: { label: 'F-53' }, label: 'Payments', sub: 'lesson 3 · F-53 · F110',
      about: 'Payments, clearing and reversal. Pay an invoice by hand, post with clearing, read a payment run, and pick the right way to undo each.' },
    { id: 'tab', part: 'ledger:exploder', at: [3.6, -2.7], opt: { name: 'DOCUMENT', tags: ['BKPF', 'BSEG', 'BSET'] }, label: 'Tables', sub: 'lesson 4 · SE16N',
      about: 'The tables behind a document. Find the table behind a field, and walk the keys from an invoice to its payment, tax lines and vendor.' },
    { id: 'taxf', part: 'gears', at: [3.6, 0], flip: true, opt: { label: 'FTXP' }, label: 'Tax codes', sub: 'lesson 5 · FTXP · T059Z',
      about: 'Tax codes, withholding codes, business places. Read a tax code and a withholding code as the system does, then tie one posted document out across its tax tables.' },
    { id: 'vat', part: 'gearbox', at: [0, 0], flip: true, opt: { label: 'RFUMSV00', outputs: 3 }, label: 'VAT engine', sub: 'lesson 6 · RFUMSV00',
      about: 'The standard VAT engine. Follow VAT from calculation procedure to account, read the standard return without posting, and reconcile it to the ledger.' },
    { id: 'map', part: 'ledger:cabinet', at: [-3.6, 0], flip: true, opt: { name: 'EVENTS', drawer: 6, drawer2: 3 }, label: 'Process map', sub: 'lesson 7 · event to return',
      about: 'The tax process map, scenario by scenario. For each business event, name the posting it creates, the table that holds the evidence, and the return that reads it.' },
    { id: 'val', part: 'desk', at: [-3.6, 2.7], opt: { label: 'TAX CHECK' }, label: 'Validate', sub: 'lesson 8 · FB03',
      about: 'Validate Tax Posting, field by field. Check a posted document as an integration-test reviewer does: every tax field, a fixed order, evidence anyone can re-open.' },
    { id: 'cur', part: 'rollers', at: [0, 2.7], opt: { label: 'FX', names: ['LC1', 'LC2', 'LC3'], roller: 3 }, label: 'Currencies', sub: 'lesson 9 · LC1 LC2 LC3',
      about: 'LC1, LC2, LC3 and the WHT FX adjustment. Say why one document carries three currency amounts, recompute each from its rate and date, and see what the adjustment corrects.' },
    { id: 'seg', part: 'splitter', at: [3.6, 2.7], opt: { label: 'SEGMENT', lanes: 2, lane: 1 }, label: 'Segment', sub: 'lesson 10 · KS03 · KE53',
      about: 'How a line gets its segment. Predict a line\'s segment from its cost object and profit centre, and see what document splitting does to a tax line.' }
  ],
  tracks: [
    { id: 'ground', kind: 'rail', via: ['land', 'inv', 'pay', 'tab'] },
    { id: 'down1', kind: 'arm', via: ['tab', 'taxf'], opt: { base: [3.68, -1.35], turn: 1.5708 } },
    { id: 'tax', kind: 'belt', via: ['taxf', 'vat', 'map'] },
    { id: 'down2', kind: 'arm', via: ['map', 'val'], opt: { base: [-3.68, 1.35], turn: 1.5708 } },
    { id: 'field', kind: 'belt', via: ['val', 'cur', 'seg'] }
  ],
  scenarios: [
    {
      id: 'ground', name: 'Ground · lessons 1 to 4',
      blurb: 'One vendor invoice is entered, paid and taken apart into its tables.',
      token: { part: 'doc', label: 'INV-2026-037', opt: { state: 'open', lines: 4 } },
      camera: { yaw: .42, pitch: .7 },
      steps: [
        { at: 'land', act: 'fan', level: 0, code: [1, 2], say: 'Lesson 1 puts the posting on one map: its flow, its ledger, where tax listens.' },
        { at: 'inv', act: 'stamp', level: 0, code: [3, 7], set: { state: 'posted' }, say: 'Lesson 2: FB60. Simulate it and explain every line before anything is posted.' },
        { at: 'pay', act: 'clear', level: 0, code: [8, 9], set: { state: 'cleared' }, say: 'Lesson 3: pay it by hand with F-53, post with clearing. The vendor receives 104,000.00.' },
        { at: 'tab', act: 'open', level: 0, code: [10, 13], say: 'Lesson 4: the table behind each field, and the keys from invoice to payment.' },
        { at: 'tab', act: 'close', level: 0, code: [11, 13], say: 'SE16N reads them back: BKPF, BSEG, BSET, WITH_ITEM and ACDOCA.' }
      ],
      code: { lang: 'posting', title: 'Document 1900000407 · TH01', lines: [
        'Lesson 1  FB03 ME23N MIGO MIR4 OB52 ACDOCA',
        '  the flow, the ledger it lands in, where tax listens',
        'Lesson 2  FB60  vendor invoice, simulate first',
        '  40  6100100  Consulting fees   V7   100,000.00',
        '  40  1540100  Input VAT         V7     7,000.00',
        '  50  2160100  WHT payable              3,000.00-',
        '  31  1000234  Vendor            V7   104,000.00-',
        'Lesson 3  F-53 F110 F-04 FBR2 FBRA FB08',
        '  the vendor receives 104,000.00',
        'Lesson 4  SE16N',
        '  BKPF  header         BSEG  line items',
        '  BSET  tax data       WITH_ITEM  withholding tax',
        '  ACDOCA  universal journal'
      ] },
      result: { title: 'The invoice, as posted', head: ['PK', 'Account', 'Tx', 'Amount'], rows: [
        ['40', '6100100 Consulting fees', 'V7', '100,000.00'],
        ['40', '1540100 Input VAT', 'V7', '7,000.00'],
        ['50', '2160100 WHT payable', '', '3,000.00-'],
        ['31', '1000234 Vendor', 'V7', '104,000.00-']
      ], note: '107,000.00 on each side. The vendor receives 104,000.00; 3,000.00 goes to the tax office.' }
    },
    {
      id: 'tax', name: 'Tax · lessons 5 to 7',
      blurb: 'What the standard system does with the tax code on that invoice.',
      token: { part: 'doc', label: 'V7 · 7,000.00', opt: { state: 'posted', lines: 4 } },
      camera: { at: ['taxf', 'vat', 'map'], yaw: .35, pitch: .56, fit: .9 },
      steps: [
        { at: 'taxf', act: 'run', level: 1, code: [1, 3], say: 'Lesson 5: V7 on the expense line generates the VAT line: 100,000.00 × 7% = 7,000.00.' },
        { at: 'taxf', act: 'ratio', level: 1, code: [4, 5], say: 'Withholding code S3: 100,000.00 × 3% = 3,000.00, on the base and not on the gross.' },
        { at: 'vat', act: 'select1', level: 1, code: [6, 8], say: 'Lesson 6: VAT from calculation procedure to account. V7 posts to 1540100.' },
        { at: 'vat', act: 'run1', level: 1, code: [9, 10], say: 'RFUMSV00, the standard return, is read without posting and reconciled to the ledger.' },
        { at: 'map', act: 'seek', level: 1, code: [11, 12], say: 'Lesson 7: for each business event, the posting it creates.' },
        { at: 'map', act: 'open', level: 1, code: [13, 14], say: 'Then the table that holds the evidence, and the return that reads it.' }
      ],
      code: { lang: 'config', title: 'Tax · lessons 5 to 7', lines: [
        'Lesson 5  FTXP  SE16N  FB03  T059Z  BSET',
        '  V7  claimable input VAT 7%   posts to 1540100',
        '      100,000.00 x 7% = 7,000.00',
        '  S3  withholding 3%, deducted at invoice',
        '      100,000.00 x 3% = 3,000.00   on the base',
        'Lesson 6  OBQ3  OB40  FS00  FBL3N',
        '  calculation procedure -> account key -> G/L account',
        '  1540100  Input VAT',
        '  RFUMSV00  standard return, read without posting',
        '  RFUMSV50  deferred tax transfer',
        'Lesson 7  FB60  FB70  F-53  BSET  WITH_ITEM',
        '  business event  ->  posting',
        '  posting         ->  table that holds the evidence',
        '  evidence        ->  return that reads it'
      ] },
      result: { title: 'Two taxes on one base', head: ['Tax', 'Rule', 'Amount'], rows: [
        ['Input VAT, code V7', '100,000.00 x 7%', '7,000.00'],
        ['Withholding, code S3', '100,000.00 x 3%', '3,000.00']
      ], note: 'Withholding is on the base, not the gross. It stays a liability until it is remitted with the monthly return.' }
    },
    {
      id: 'field', name: 'Field craft · 8 to 10',
      blurb: 'The same invoice, read as an integration-test reviewer reads it.',
      token: { part: 'doc', label: '1900000407', opt: { state: 'posted', lines: 4 } },
      camera: { at: ['val', 'cur', 'seg'], yaw: .8, pitch: .54, fit: .9 },
      steps: [
        { at: 'val', act: 'inspect', level: 2, code: [1, 3], say: 'Lesson 8: every tax field, in a fixed order, with evidence anyone can re-open.' },
        { at: 'cur', act: 'convert', level: 2, code: [4, 7], say: 'Lesson 9: one document, three amounts. Group at 36.50, tax currency at 36.42.' },
        { at: 'cur', act: 'adjust3', level: 2, code: [8, 8], say: 'And what the withholding tax FX adjustment corrects.' },
        { at: 'seg', act: 'route1', level: 2, code: [9, 11], say: 'Lesson 10: cost centre 101010 belongs to SEG-A, and every line shows SEG-A.' },
        { at: 'seg', act: 'split', level: 2, code: [12, 12], say: 'The lesson also shows what document splitting does to a tax line.' }
      ],
      code: { lang: 'text', title: 'FB03 · 1900000407 · ledger 0L', lines: [
        'Lesson 8  FB03  general ledger view, ledger 0L',
        '  Itm PK G/L      Amount       Tx  BusPl Segment',
        '  1   31 2100100  104,000.00-  V7  0001  SEG-A',
        'Lesson 9  FB03  F-53  TCURR  ACDOCA',
        '  rates  36.50 THB per USD group, 36.42 tax currency',
        '  LC2    2,849.32-  2,739.73  191.78  82.19-   sum 0.00',
        '  LC3    2,855.57-  2,745.74  192.20  82.37-   sum 0.00',
        '  then: what the WHT FX adjustment corrects',
        'Lesson 10  FB03  KS03  KE53',
        '  cost centre 101010 belongs to SEG-A',
        '  Segment column: SEG-A on all four lines',
        '  and what document splitting does to a tax line'
      ] },
      result: { title: 'One document, three currencies', head: ['Line', 'THB', 'LC2', 'LC3'], rows: [
        ['Vendor', '104,000.00-', '2,849.32-', '2,855.57-'],
        ['Consulting fees', '100,000.00', '2,739.73', '2,745.74'],
        ['Input VAT', '7,000.00', '191.78', '192.20'],
        ['WHT payable', '3,000.00-', '82.19-', '82.37-']
      ], note: 'Every currency column nets to zero. A column that is off by 0.01 is still off.' }
    },
    {
      id: 'new', name: 'Route · new to SAP finance',
      blurb: 'Five lessons in order, each needing only the ones before it.',
      token: { part: 'key', label: 'Route 1' },
      camera: { yaw: .3, pitch: .66 },
      steps: [
        { at: 'land', act: 'read', level: 0, code: [1, 1], say: 'Start with the landscape: one picture before any transaction code is keyed.' },
        { at: 'inv', act: 'stamp', level: 0, code: [2, 2], say: 'Enter and simulate an invoice on each side.' },
        { at: 'pay', act: 'clear', level: 0, code: [3, 3], say: 'Follow its payment.' },
        { at: 'tab', act: 'open', level: 0, code: [4, 4], say: 'Then look underneath, at the tables.' },
        { at: 'taxf', act: 'run', level: 1, code: [5, 8], set: { state: 'hit' }, say: 'Stop at tax codes. By then every later lesson has something to attach to.' }
      ],
      code: { lang: 'text', title: 'Route · new to SAP finance', lines: [
        'Lesson 1   The finance landscape                 ~30 min',
        'Lesson 2   Invoices and credit memos, both sides  ~40 min',
        'Lesson 3   Payments, clearing and reversal        ~35 min',
        'Lesson 4   The tables behind a document           ~30 min',
        'Lesson 5   Tax codes, withholding codes,',
        '           business places                        ~30 min',
        'Each lesson needs only the ones before it',
        'Stop at tax codes: that is enough for one evening'
      ] },
      result: { title: 'Route 1 of 3', head: ['Lesson', 'Shelf', 'Time'], rows: [
        ['1 The finance landscape', 'Ground', '~30 min'],
        ['2 Invoices and credit memos', 'Ground', '~40 min'],
        ['3 Payments, clearing, reversal', 'Ground', '~35 min'],
        ['4 The tables behind a document', 'Ground', '~30 min'],
        ['5 Tax codes', 'Tax', '~30 min']
      ], note: 'By lesson 5 every later lesson has something to attach to.' }
    },
    {
      id: 'tester', name: 'Route · tax tester',
      blurb: 'The order I would give a new tester on a tax workstream.',
      token: { part: 'key', label: 'Route 2' },
      camera: { yaw: .95, pitch: .64 },
      steps: [
        { at: 'taxf', act: 'run', level: 1, code: [1, 1], say: 'Lesson 5: what a tax code decides.' },
        { at: 'vat', act: 'select2', level: 1, code: [2, 2], say: 'Lesson 6: how the standard engine reports it.' },
        { at: 'map', act: 'open2', level: 1, code: [3, 3], say: 'Lesson 7: which process creates which document.' },
        { at: 'val', act: 'inspect', level: 2, code: [4, 4], say: 'Lesson 8: then the check itself.' },
        { at: 'cur', act: 'convert', level: 2, code: [5, 6], say: 'Its two hardest fields are separate branches. The currencies first.' },
        { at: 'seg', act: 'split', level: 2, code: [6, 7], set: { state: 'hit' }, say: 'Then back to the check, and on to the segment.' }
      ],
      code: { lang: 'text', title: 'Route · tax tester', lines: [
        'Lesson 5   Tax codes, withholding codes, business places',
        'Lesson 6   The standard VAT engine',
        'Lesson 7   The tax process map, scenario by scenario',
        'Lesson 8   Validate Tax Posting, field by field',
        'Lesson 9   LC1, LC2, LC3 and the WHT FX adjustment',
        '           back to lesson 8',
        'Lesson 10  How a line gets its segment'
      ] },
      result: { title: 'Route 2 of 3', head: ['Lesson', 'What it gives a tester'], rows: [
        ['5', 'What a tax code decides'],
        ['6', 'How the standard engine reports it'],
        ['7', 'Which process creates which document'],
        ['8', 'The check itself'],
        ['9, then 10', 'Its two hardest fields: currencies, segment']
      ], note: 'The currencies and the segment are separate branches from the check.' }
    },
    {
      id: 'debug', name: 'Route · debug a report',
      blurb: 'When a report is wrong, first ask which table it reads.',
      token: { part: 'key', label: 'Route 3' },
      camera: { yaw: -.3, pitch: .64 },
      steps: [
        { at: 'tab', act: 'open', level: 0, code: [1, 2], say: 'When a report is wrong, first ask which table it reads.' },
        { at: 'taxf', act: 'run', level: 1, code: [3, 4], say: 'Then ask what the tax code told the posting to do.' },
        { at: 'vat', act: 'select3', level: 1, code: [5, 6], say: 'For a VAT report, lesson 6 shows how its standard parent selects.' },
        { at: 'val', act: 'inspect', level: 2, code: [7, 8], say: 'Check the posted document field by field.' },
        { at: 'cur', act: 'convert', level: 2, code: [9, 11], set: { state: 'hit' }, say: 'Ask whether the number is in the currency you think it is.' }
      ],
      code: { lang: 'text', title: 'Route · debugging a report', lines: [
        'Lesson 4   The tables behind a document',
        '           which table does the report read?',
        'Lesson 5   Tax codes',
        '           what did the tax code tell the posting to do?',
        'Lesson 6   The standard VAT engine (for a VAT report)',
        '           how does its standard parent select?',
        'Lesson 8   Validate Tax Posting',
        '           the posted document, field by field',
        'Lesson 9   LC1, LC2, LC3',
        '           is the number in the currency you think it is?',
        'Story      The Tax Machine: findings from test work'
      ] },
      result: { title: 'Route 3 of 3', head: ['Ask', 'Lesson'], rows: [
        ['Which table does the report read?', '4'],
        ['What did the tax code tell the posting to do?', '5'],
        ['Is the posted document right, field by field?', '8'],
        ['Is the number in the currency you think it is?', '9']
      ], note: 'The story page, The Tax Machine, shows the method on findings from test work.' }
    }
  ]
});
