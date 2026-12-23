/* Scenario stage · fico-config-simulator.html · worlds "taxline" + "ledger", movers kit.
   A V: the config arm comes down from the back left (VKOA, OBYC, T007A, the recon
   account), a belt crosses the point, the posting arm climbs to the right (posting
   keys, Dr = Cr, the FI document). The config trace cabinet sits inside the V as the
   hub. A goods receipt needs no tax code and no recon account, so a mobile robot
   carries it from OBYC straight to the posting keys. Every account, key, code and
   amount is the simulator's own (net 10,000 THB). */
CKStage.define('fico-config-simulator', {
  world: ['taxline', 'ledger'],
  hub: 'trace',
  tags: 'C',
  levels: ['Rate', 'Account', 'Posting key', 'Dr = Cr', 'Document'],
  camera: { yaw: 0, pitch: .78, fit: 1.08, phone: { pitch: .85 } },
  stations: [
    { id: 'vkoa', part: 'splitter', at: [-4.91, -2.06], rot: -.698, opt: { label: 'VKOA', lanes: 2, lane: 1 }, label: 'Revenue det.', sub: 'VKOA · key ERL → 800000',
      about: 'Billing resolves the revenue account from account key ERL, while output VAT posts to its own tax account. Configuration decides, not a hand-picked account.' },
    { id: 'obyc', part: 'ledger:cabinet', at: [-3.34, -.74], rot: -.698, opt: { name: 'OBYC', drawer: 3, drawer2: 10 }, label: 'Account det.', sub: 'OBYC · BSX · WRX',
      about: 'On a goods receipt SAP reads key BSX for the valuation class to pick the inventory account, and WRX for GR/IR clearing.' },
    { id: 't007a', part: 'gears', at: [-1.77, .58], rot: -.698, opt: { label: 'T007A' }, label: 'Tax code', sub: 'T007A · FTXP · rate',
      about: 'The tax code carries the rate and the tax G/L account. Maintained once, centrally, not coded per posting.' },
    { id: 'recon', part: 'ledger:bridge', at: [-.2, 1.9], rot: -.698, opt: { name: 'RECON', left: 'SUB', right: 'G/L', key: 'ACCT GRP' }, label: 'Recon account', sub: 'account group → G/L',
      about: 'The account group fixes the reconciliation account: the one G/L account that mirrors every sub-ledger posting.' },
    { id: 'post', part: 'press', at: [1.8, 1.9], rot: .698, opt: { label: 'POST', head: 'PK' }, label: 'Posting keys', sub: '89 96 · 40 31 · 01 50',
      about: 'The posting key fixes debit or credit and the account type of each line: 89 / 96 on a goods receipt, 40 / 31 on an invoice, 01 / 50 on billing.' },
    { id: 'dc', part: 'balance', at: [3.37, .58], rot: .698, opt: { label: 'DR = CR' }, label: 'Dr = Cr', sub: 'Σ Dr = Σ Cr, always',
      about: 'Debits always equal credits, by construction. The flag reads balanced on every event.' },
    { id: 'doc', part: 'ledger:slabs', at: [4.94, -.74], rot: .698, opt: { name: 'FI DOC', layers: 2, tags: ['DR', 'CR'] }, label: 'FI document', sub: 'line-level config trace',
      about: 'The balanced FI document. Every posting line carries the config object that generated it.' },
    { id: 'trace', part: 'controller', at: [.8, -1.1], opt: { name: 'CONFIG TRACE', deck: .6 }, label: 'Config trace', sub: '0 hard-coded journal lines',
      about: 'Nothing in the journal is hard-coded. Each line is derived from the config controls and traced to the object behind it.' }
  ],
  tracks: [
    { id: 'config', kind: 'belt', via: ['vkoa', 'obyc', 't007a', 'recon', 'post'] },
    { id: 'posting', kind: 'rail', via: ['post', 'dc', 'doc'] },
    { id: 'gr', kind: 'amr', via: ['obyc', 'post'], opt: { lane: -1.3 } }
  ],
  scenarios: [
    {
      id: 'gr', name: 'Goods receipt · MIGO 101',
      blurb: 'Valuation class 3000. OBYC picks both accounts; no tax code, no recon account.',
      token: { part: 'doc', label: 'MIGO 101 · WE', opt: { state: 'open', lines: 2 } },
      steps: [
        { at: 'obyc', act: 'seek', level: 1, code: [1, 2], say: 'Valuation class 3000: OBYC key BSX picks inventory account 130000.' },
        { at: 'obyc', act: 'seek2', level: 1, code: [5, 5], say: 'OBYC key WRX picks GR/IR clearing 191100 for the other side.' },
        { at: 'post', act: 'stamp', level: 2, code: [6, 7], say: 'Material doc, type WE: 89 debits 130000, 96 credits 191100.' },
        { at: 'dc', act: 'weigh', level: 3, code: [8, 8], say: 'Σ Dr 10,000 = Σ Cr 10,000: balanced.' },
        { at: 'doc', act: 'write', level: 4, code: [6, 7], set: { state: 'posted' }, say: 'Two lines, each traced: OBYC · BSX (3000) and OBYC · WRX.' }
      ],
      code: { lang: 'config', title: 'OBYC · goods receipt', lines: [
        'Material doc -> WE · movement 101',
        'OBYC  BSX  valuation class 3000  ->  130000  raw materials',
        '      BSX  valuation class 3100  ->  135000  trading goods',
        '      BSX  valuation class 7920  ->  137000  finished goods',
        'OBYC  WRX                        ->  191100  GR/IR clearing',
        'PK 89  Dr  130000  Inventory, raw materials   10,000',
        'PK 96  Cr  191100  GR/IR clearing             10,000',
        'Σ Dr 10,000 · Σ Cr 10,000   balanced'
      ] },
      result: { title: 'Material doc · WE', head: ['PK', 'G/L account', 'Debit', 'Credit', 'Config'], rows: [
        ['89', '130000 Inventory, raw materials', '10,000', '', 'OBYC · BSX (3000)'],
        ['96', '191100 GR/IR clearing', '', '10,000', 'OBYC · WRX']
      ], note: 'The liability waits in GR/IR clearing until the invoice arrives.' }
    },
    {
      id: 'vc7920', name: 'Valuation class 7920',
      blurb: 'The same goods receipt, one setting changed: the debit account moves.',
      token: { part: 'doc', label: 'MIGO 101 · WE', opt: { state: 'open', lines: 2 } },
      camera: { at: ['obyc', 't007a', 'recon', 'post', 'dc'], yaw: -.3, pitch: .7, fit: .85 },
      steps: [
        { at: 'obyc', act: 'open', level: 1, code: [1, 2], say: 'Switch the valuation class to 7920: BSX now picks 137000, finished goods.' },
        { at: 'obyc', act: 'open2', level: 1, code: [3, 3], say: 'WRX is unchanged: GR/IR clearing 191100.' },
        { at: 'post', act: 'stamp', level: 2, code: [4, 5], say: '89 debits 137000, 96 credits 191100. Only the debit account moved.' },
        { at: 'dc', act: 'weigh', level: 3, code: [6, 6], say: 'Σ Dr 10,000 = Σ Cr 10,000: still balanced.' },
        { at: 'doc', act: 'write', level: 4, code: [7, 7], set: { state: 'posted' }, say: 'No manual G/L entry, ever: the valuation class steers the account.' }
      ],
      code: { lang: 'config', title: 'OBYC · valuation class 7920', lines: [
        'material master  valuation class 3000  ->  7920',
        'OBYC  BSX  valuation class 7920  ->  137000  finished goods',
        'OBYC  WRX                        ->  191100  GR/IR clearing',
        'PK 89  Dr  137000  Inventory, finished goods  10,000',
        'PK 96  Cr  191100  GR/IR clearing             10,000',
        'Σ Dr 10,000 · Σ Cr 10,000   balanced',
        'debit line  OBYC · BSX (7920)    credit line  OBYC · WRX'
      ] },
      result: { title: 'What moved', head: ['Line', 'Class 3000', 'Class 7920'], rows: [
        ['89 Dr inventory', '130000', '137000'],
        ['96 Cr GR/IR', '191100', '191100']
      ], note: 'Switch the valuation class and the debit account changes. No manual G/L entry.' }
    },
    {
      id: 'ir', name: 'Vendor invoice · V1',
      blurb: 'MIRO with input VAT 7% and a domestic vendor: three lines, all derived.',
      token: { part: 'doc', label: 'MIRO · KR', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'obyc', act: 'seek2', level: 1, code: [1, 1], say: 'The invoice clears GR/IR: OBYC key WRX gives 191100, a 10,000 debit.' },
        { at: 't007a', act: 'run', level: 0, code: [2, 2], say: 'Tax code V1 in T007A: input VAT 7% to 154000. 10,000 × 7% = 700.',
          emit: [{ token: 'taxline', to: 'doc', kind: 'air', label: 'V1 · 700' }] },
        { at: 'recon', act: 'join', level: 1, code: [3, 3], say: 'Account group KRED fixes recon account 160000 for the vendor line.' },
        { at: 'post', act: 'stamp', level: 2, code: [4, 6], say: 'Type KR: 40 Dr 191100, 40 Dr 154000, 31 Cr 160000.' },
        { at: 'dc', act: 'weigh', level: 3, code: [7, 7], say: 'Σ Dr 10,700 = Σ Cr 10,700: balanced.' },
        { at: 'doc', act: 'write', level: 4, code: [4, 6], set: { state: 'posted' }, say: 'Three lines, three sources: OBYC · WRX, T007A · V1, Recon acct · KRED.' }
      ],
      code: { lang: 'config', title: 'Vendor invoice · KR', lines: [
        'OBYC  WRX                ->  191100  GR/IR clearing',
        'T007A V1  input VAT 7%   ->  154000  deductible',
        'KRED  domestic vendor    ->  160000  recon account',
        'PK 40  Dr  191100  GR/IR clearing            10,000',
        'PK 40  Dr  154000  Input VAT 7%                 700',
        'PK 31  Cr  160000  Trade payables, domestic  10,700',
        'Σ Dr 10,700 · Σ Cr 10,700   balanced'
      ] },
      result: { title: 'Vendor invoice · KR', head: ['PK', 'G/L account', 'Debit', 'Credit', 'Config'], rows: [
        ['40', '191100 GR/IR clearing', '10,000', '', 'OBYC · WRX'],
        ['40', '154000 Input VAT 7%', '700', '', 'T007A · V1'],
        ['31', '160000 Trade payables', '', '10,700', 'Recon acct · KRED']
      ], note: 'Posting key 31 credits the vendor sub-ledger, mirrored to 160000 by the account group.' }
    },
    {
      id: 'v0', name: 'Invoice · V0 · one-time',
      blurb: 'Tax code V0 and a one-time vendor: the input-VAT line simply disappears.',
      token: { part: 'doc', label: 'MIRO · KR', opt: { state: 'open', lines: 2 } },
      camera: { at: ['obyc', 't007a', 'recon', 'post', 'dc'], yaw: .3, pitch: .72, fit: .72 },
      steps: [
        { at: 'obyc', act: 'seek2', level: 1, code: [1, 1], say: 'OBYC key WRX: GR/IR clearing 191100, a 10,000 debit.' },
        { at: 't007a', act: 'zero', level: 0, code: [2, 2], set: { lines: 2 }, say: 'Tax code V0: input VAT 0%. The gears turn, no tax comes out.' },
        { at: 'recon', act: 'join', level: 1, code: [3, 3], say: 'Account group KREM, one-time vendor: recon account 160100.' },
        { at: 'post', act: 'stamp', level: 2, code: [4, 5], say: 'Two lines: 40 Dr 191100, 31 Cr 160100. The rest of the document stands.' },
        { at: 'dc', act: 'weigh', level: 3, code: [6, 6], set: { state: 'posted' }, say: 'Σ Dr 10,000 = Σ Cr 10,000: still balanced.' }
      ],
      code: { lang: 'config', title: 'Vendor invoice · V0 · KREM', lines: [
        'OBYC  WRX                ->  191100  GR/IR clearing',
        'T007A V0  input VAT 0%   ->  no tax line',
        'KREM  one-time vendor    ->  160100  recon account',
        'PK 40  Dr  191100  GR/IR clearing            10,000',
        'PK 31  Cr  160100  Trade payables, one-time  10,000',
        'Σ Dr 10,000 · Σ Cr 10,000   balanced'
      ] },
      result: { title: 'V1 against V0', head: ['Line', 'V1 · KRED', 'V0 · KREM'], rows: [
        ['40 Dr GR/IR 191100', '10,000', '10,000'],
        ['40 Dr input VAT 154000', '700', 'none'],
        ['31 Cr vendor recon', '160000 · 10,700', '160100 · 10,000']
      ], note: 'Tax config is maintained once, centrally. Change the code and only its line moves.' }
    },
    {
      id: 'bill', name: 'Customer billing · A1',
      blurb: 'VF01 with output VAT 7%: revenue by VKOA, tax by T007A, the customer by recon.',
      token: { part: 'doc', label: 'VF01 · RV', opt: { state: 'open', lines: 3 } },
      camera: { yaw: .25, pitch: .72 },
      steps: [
        { at: 'vkoa', act: 'split', level: 1, code: [1, 1], say: 'VKOA key ERL sends revenue to 800000. Output VAT goes to its own account.' },
        { at: 't007a', act: 'ratio', level: 0, code: [2, 2], say: 'Tax code A1: output VAT 7%, payable, to 175000. 10,000 × 7% = 700.',
          emit: [{ token: 'taxline', to: 'doc', kind: 'air', label: 'A1 · 700' }] },
        { at: 'recon', act: 'join', level: 1, code: [3, 3], say: 'Account group DEBI fixes recon account 140000 for the customer line.' },
        { at: 'post', act: 'stamp', level: 2, code: [4, 6], say: 'Type RV: 01 Dr 140000, 50 Cr 800000, 50 Cr 175000.' },
        { at: 'dc', act: 'weigh', level: 3, code: [7, 7], say: 'Σ Dr 10,700 = Σ Cr 10,700: balanced.' },
        { at: 'doc', act: 'write', level: 4, code: [4, 6], set: { state: 'posted' }, say: 'Revenue lands in 800000 via ERL. Configuration decides where it lands.' }
      ],
      code: { lang: 'config', title: 'Billing doc · RV', lines: [
        'VKOA  ERL                ->  800000  Sales revenue, domestic',
        'T007A A1  output VAT 7%  ->  175000  payable',
        'DEBI  domestic customer  ->  140000  recon account',
        'PK 01  Dr  140000  Trade receivables         10,700',
        'PK 50  Cr  800000  Sales revenue, domestic   10,000',
        'PK 50  Cr  175000  Output VAT 7%                700',
        'Σ Dr 10,700 · Σ Cr 10,700   balanced'
      ] },
      result: { title: 'Billing doc · RV', head: ['PK', 'G/L account', 'Debit', 'Credit', 'Config'], rows: [
        ['01', '140000 Trade receivables', '10,700', '', 'Recon acct · DEBI'],
        ['50', '800000 Sales revenue', '', '10,000', 'VKOA · ERL'],
        ['50', '175000 Output VAT 7%', '', '700', 'T007A · A1']
      ], note: 'Sales post to the right P&L line automatically; output VAT posts to its own tax account.' }
    }
  ]
});
