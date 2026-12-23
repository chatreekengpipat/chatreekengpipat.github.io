/* Scenario stage · lesson-tax-foundations.html · worlds "taxline" + "ledger", movers kit.
   An L: the configuration chain runs along the back on a belt, turns down the
   right side through the vendor record to the posting press. An arm lifts the
   document onto FB03 (the hub) in the elbow; two arms fork it to the tax table
   and the withholding table, and two rails join them on the tie-out balance.
   Every T-code, table, account, amount and document number is on the page. */
CKStage.define('lesson-tax-foundations', {
  world: ['taxline', 'ledger'],
  hub: 'fb03',
  levels: ['Config', 'Master data', 'Posting', 'Read back', 'Tie-out'],
  camera: { yaw: .5, pitch: .64, fit: 1.04, phone: { pitch: .66, fit: 1 } },
  stations: [
    { id: 'proc', part: 'drum', at: [-4.8, -2.3], opt: { label: 'TAXTH' }, label: 'Procedure', sub: 'TH01 → TH · TAXTH',
      about: 'The country comes first, not the company code. TH01 is in TH, and TH uses calculation procedure TAXTH.' },
    { id: 'code', part: 'gears', at: [-2.4, -2.3], opt: { label: 'FTXP' }, label: 'Tax code', sub: 'FTXP · V7 · S7',
      about: 'A tax code switches on only the procedure lines it needs, by giving them a rate. V7: MWVS, level 110 from 100, 7.000.' },
    { id: 'key', part: 'splitter', at: [0, -2.3], opt: { label: 'VST/XST', lanes: 2, lane: 1 }, label: 'Account key', sub: 'VST · XST → G/L account',
      about: 'Tax Accounts shows one row per account key: the same data as OB40, read per tax code. V7 has one key, S7 has two.' },
    { id: 'wht', part: 'ledger:table', at: [2.4, -2.3], opt: { name: 'T059Z', rows: 4, row: 1 }, label: 'WHT code', sub: 'T059P type · T059Z code',
      about: 'The type says when and for which return. The code says how much: share of the base, rate, income type.' },
    { id: 'bp', part: 'ledger:cabinet', at: [4.8, -.3], rot: Math.PI / 2, flip: true, opt: { name: 'BP', drawer: 3, drawer2: 4 }, label: 'Vendor', sub: 'BP · FLVN00 · business place',
      about: 'The vendor record only offers the withholding types. The code keyed at posting decides. The business place comes from the company code.' },
    { id: 'post', part: 'press', at: [4.8, 1.9], rot: Math.PI / 2, flip: true, opt: { label: 'FB60', head: 'SIM' }, label: 'Posting', sub: 'FB60 · simulate only',
      about: 'On a practice client, Simulate is as far as anyone should go. The four lines are decided before anyone presses Post.' },
    { id: 'fb03', part: 'ledger:exploder', at: [2, 1.3], flip: true, opt: { name: 'FB03', tags: ['BKPF', 'BSEG', 'BSET'] }, label: 'Read it back', sub: 'FB03 · Taxes · G/L view',
      about: 'One document, read in two views, two ledgers and three currencies, before anything is said about it.' },
    { id: 'bset', part: 'ledger:table', at: [-.6, .2], flip: true, opt: { name: 'BSET', rows: 4, row: 2 }, label: 'Tax table', sub: 'BSET · one row per tax code',
      about: 'VAT return and tax listings read BSET and BKPF. Open BSET for one document before calling a report wrong.' },
    { id: 'withitem', part: 'ledger:table', at: [-.6, 2.4], flip: true, opt: { name: 'WITH_ITEM', rows: 4, row: 3 }, label: 'WHT table', sub: 'WITH_ITEM · type · code · base',
      about: 'The withholding return, PND attachments and the 50 Tawi read WITH_ITEM: type, code, base, tax.' },
    { id: 'tie', part: 'balance', at: [-3.6, 1.3], flip: true, opt: { label: 'TIE-OUT' }, label: 'Tie-out', sub: 'six checks · A to F',
      about: 'The same amount from two independent places, six times. The checks ask nothing about the business, so they travel.' }
  ],
  tracks: [
    { id: 'chain', kind: 'belt', via: ['proc', 'code', 'key', 'wht', [4.8, -2.3], 'bp', 'post'] },
    { id: 'read', kind: 'arm', via: ['post', 'fb03'], opt: { base: [3.4, 2.6], grip: .42 } },
    { id: 'toBset', kind: 'arm', via: ['fb03', 'bset'], opt: { base: [.9, -.5], grip: .42 } },
    { id: 'toWith', kind: 'rail', via: ['fb03', 'withitem'] },
    { id: 'checkA', kind: 'rail', via: ['bset', 'tie'] },
    { id: 'checkB', kind: 'rail', via: ['withitem', 'tie'] }
  ],
  scenarios: [
    {
      id: 'v7', name: 'Input VAT · V7',
      blurb: 'One key, VST: a claim on the tax office. The vendor is paid base plus VAT.',
      token: { part: 'doc', label: '1900000418', opt: { state: 'open' } },
      steps: [
        { at: 'proc', act: 'spin', level: 0, code: [1, 2], say: 'TH01 points to country TH. TH uses calculation procedure TAXTH.' },
        { at: 'code', act: 'run', level: 0, code: [3, 4], say: 'FTXP, V7: condition MWVS, level 110 from 100, rate 7.000.' },
        { at: 'key', act: 'route1', level: 0, code: [5, 6], say: 'Account key VST. Tax Accounts send VST to 1540100 Input VAT.' },
        { at: 'bp', act: 'seek', level: 1, code: [7, 7], say: 'Vendor 1000234 in BP. The business place, 0001, comes from the company code.' },
        { at: 'post', act: 'stamp', level: 2, code: [8, 10], set: { state: 'posted' }, say: 'FB60, simulate: 100,000.00 at V7 gives 7,000.00 of input VAT.' },
        { at: 'fb03', act: 'open', level: 3, code: [11, 11], say: 'FB03, Taxes: one row per tax code. V7, base 100,000.00, tax 7,000.00.',
          emit: [{ token: 'taxline', to: 'bset', kind: 'air', label: 'V7 7,000.00' }] },
        { at: 'bset', act: 'read', level: 4, code: [12, 12], say: 'SE16N on BSET, company code, document, year: the tax row holds 7,000.00.' },
        { at: 'tie', act: 'weigh', level: 4, code: [13, 13], say: 'Check A: tax table 7,000.00 = G/L input VAT line 7,000.00.' }
      ],
      code: { lang: 'config', title: 'The VAT chain · V7', lines: [
        'Country    TH01 -> TH',
        'Procedure  TAXTH',
        'FTXP  V7   MWVS  level 110 from 100  rate 7.000',
        '           input tax, tax type V',
        'Key        VST',
        'G/L        1540100 Input VAT   (Tax Accounts, OB40)',
        'BP         1000234  role FLVN00  business place 0001',
        'FB60  Dr  6100100  Consulting expense      100,000.00',
        '      Dr  1540100  Input VAT                 7,000.00',
        '      Cr  2100100  Trade payables         107,000.00-',
        'FB03  1900000418  Taxes  V7  100,000.00  7,000.00',
        'BSET  1900000418  V7  VST  7,000.00',
        'Check A   BSET 7,000.00 = G/L 1540100 7,000.00'
      ] },
      result: { title: 'V7 · one key (VST)', head: ['', 'Account', 'Debit', 'Credit'], rows: [
        ['Dr', '6100100 Consulting expense', '100,000.00', ''],
        ['Dr', '1540100 Input VAT', '7,000.00', ''],
        ['Cr', '2100100 Trade payables, domestic', '', '107,000.00'],
        ['', 'Balance', '107,000.00', '107,000.00']
      ], note: 'Predicted from configuration, proven on the document: the tax table and the ledger say 7,000.00.' }
    },
    {
      id: 's7', name: 'Self-assessed · S7',
      blurb: 'A service from a provider with no Thai VAT registration: two keys, two legs.',
      token: { part: 'doc', label: 'S7 100,000.00', opt: { state: 'open' } },
      camera: { at: ['proc', 'code', 'key', 'post', 'fb03', 'bset'], yaw: .42, pitch: .54, fit: .9 },
      steps: [
        { at: 'proc', act: 'spin', level: 0, code: [1, 1], say: 'Same procedure, TAXTH. The PP36 case: a provider with no Thai VAT registration.' },
        { at: 'code', act: 'ratio', level: 0, code: [2, 2], say: 'FTXP, S7: the rate is still 7%. What changes is the number of rows.' },
        { at: 'key', act: 'split', level: 0, code: [3, 4], say: 'Tax Accounts shows two keys, VST and XST: two legs on one tax code.',
          emit: [{ token: 'taxline', to: 'bset', kind: 'air', label: 'VST 7,000.00' }, { token: 'taxline', to: 'bset', kind: 'air', label: 'XST 7,000.00-' }] },
        { at: 'post', act: 'stamp', level: 2, code: [5, 8], set: { state: 'posted' }, say: '7,000.00 waits on 1540300 for PP36; 7,000.00 is payable on 2150300.' },
        { at: 'fb03', act: 'open', level: 3, code: [9, 9], say: 'The two legs cancel inside the document. The vendor receives the base only.' },
        { at: 'bset', act: 'read', level: 4, code: [10, 10], say: 'Two legs on one tax code is the signature of self-assessment.' }
      ],
      code: { lang: 'posting', title: 'S7 · two keys (VST + XST)', lines: [
        'TAXTH  service in TH, provider not VAT-registered in TH',
        'FTXP  S7  rate 7%   Tax Accounts: two rows',
        '      VST  input VAT, waiting to be claimed',
        '      XST  VAT the company remits itself (PP36)',
        'Dr  6100100  Consulting expense          100,000.00',
        'Dr  1540300  Input VAT awaiting PP36       7,000.00',
        'Cr  2150300  VAT payable, self-assessed    7,000.00-',
        'Cr  2100200  Trade payables, foreign     100,000.00-',
        'the two tax legs cancel: vendor paid the base',
        'rule to keep: V7 one key, S7 two keys'
      ] },
      result: { title: 'S7 · the vendor is paid the base', head: ['', 'Account', 'Debit', 'Credit'], rows: [
        ['Dr', '6100100 Consulting expense', '100,000.00', ''],
        ['Dr', '1540300 Input VAT awaiting PP36', '7,000.00', ''],
        ['Cr', '2150300 VAT payable, self-assessed', '', '7,000.00'],
        ['Cr', '2100200 Trade payables, foreign', '', '100,000.00']
      ], note: 'The same 7% posted twice, once as a claim and once as a payable. The vendor receives 100,000.00.' }
    },
    {
      id: 's3', name: 'Withholding · W1 / S3',
      blurb: 'The vendor offers two types; one code keyed at posting deducts 3,000.00.',
      token: { part: 'doc', label: '1900000418', opt: { state: 'open' } },
      camera: { at: ['wht', 'bp', 'post', 'fb03', 'withitem', 'tie'], yaw: .62, pitch: .55, fit: .86 },
      steps: [
        { at: 'wht', act: 'read', level: 0, code: [1, 3], say: 'T059Z, country TH: S3 is 3% on the full base. Type W1 deducts at invoice.' },
        { at: 'bp', act: 'open', level: 1, code: [4, 4], say: 'BP, role FLVN00: the vendor offers types W1 and W2. Neither deducts yet.' },
        { at: 'post', act: 'stamp', level: 2, code: [5, 7], set: { state: 'posted' }, say: 'Code S3 is keyed on the W1 row only: 100,000.00 × 3% = 3,000.00.' },
        { at: 'fb03', act: 'open', level: 3, code: [8, 8], say: 'FB03, vendor line, WT column: XX. More than one type, so open the line.' },
        { at: 'fb03', act: 'close', level: 3, code: [9, 9], say: 'Withholding Tax Data: W1 has code S3, W2 has none. No code, no withholding.' },
        { at: 'withitem', act: 'read', level: 4, code: [10, 10], say: 'WITH_ITEM for the vendor line: W1, S3, base 100,000.00, tax 3,000.00.' },
        { at: 'tie', act: 'weigh', level: 4, code: [11, 11], say: 'Check B: withholding table 3,000.00 = G/L WHT payable line 3,000.00.' }
      ],
      code: { lang: 'config', title: 'Withholding · type, code, posting', lines: [
        'T059P  W1  deducted at invoice',
        '       W2  deducted at payment',
        'T059Z  S3  QPROZ 100%  QSATZ 3%',
        'BP     1000234  FLVN00  types W1, W2',
        'FB60   W1  code S3      W2  no code',
        'tax withheld = amount x share x rate',
        '       100,000.00 x 100% x 3% = 3,000.00',
        'FB03   vendor line  WT  XX',
        '       Withholding Tax Data: W1 / S3 only',
        'WITH_ITEM  W1  S3  base 100,000.00  tax 3,000.00',
        'Check B  WITH_ITEM 3,000.00 = 2160100 3,000.00'
      ] },
      result: { title: 'The vendor line', head: ['', 'Amount'], rows: [
        ['Base, the expense line', '100,000.00'],
        ['+ Input VAT 7% · V7', '7,000.00'],
        ['− WHT 3% · W1 / S3', '3,000.00'],
        ['= Payable to vendor 1000234', '104,000.00']
      ], note: 'XX is not an error and not a code. Behind it, one type has a code, and that code deducted 3,000.00.' }
    },
    {
      id: 'tie', name: 'Six checks · tie-out',
      blurb: 'The posted document tied out from two places at a time, ledger by ledger.',
      token: { part: 'doc', label: '1900000418', opt: { state: 'posted' } },
      camera: { at: ['fb03', 'bset', 'withitem', 'tie'], yaw: .3, pitch: .55, fit: .78 },
      steps: [
        { at: 'fb03', act: 'open', level: 3, code: [1, 1], say: 'FB03, General Ledger View: every line in three currencies, ledger 0L.' },
        { at: 'withitem', act: 'read', level: 4, code: [2, 2], say: 'B · WITH_ITEM 3,000.00 = G/L WHT payable line 3,000.00.' },
        { at: 'tie', act: 'weigh', level: 4, code: [3, 3], say: 'C · vendor: 100,000.00 + 7,000.00 − 3,000.00 = 104,000.00.' },
        { at: 'tie', act: 'weigh', level: 4, code: [4, 4], say: 'D · group currency: 2,739.73 + 191.78 − 82.19 = 2,849.32.' },
        { at: 'tie', act: 'tiltR', level: 4, code: [5, 6], say: 'E · third currency withholds 82.18 and nets to 2,849.33. One cent: to confirm.' },
        { at: 'tie', act: 'weigh', level: 4, code: [7, 7], say: 'F · Other Ledger: 0L = 2L, line for line.' }
      ],
      code: { lang: 'text', title: 'The test oracle · 1900000418', lines: [
        'A  BSET 7,000.00        = G/L input VAT line 7,000.00',
        'B  WITH_ITEM 3,000.00   = G/L WHT payable 3,000.00',
        'C  100,000.00 + 7,000.00 - 3,000.00 = 104,000.00',
        'D  Group Curr  2,739.73 + 191.78 - 82.19 = 2,849.32',
        'E  LC3         2,739.73 + 191.78 - 82.18 = 2,849.33',
        '   rounding, or another rate type: to confirm',
        'F  0L = 2L, line for line'
      ] },
      result: { title: 'Checks C to F', head: ['Check', 'On the specimen', 'Read from'], rows: [
        ['C · vendor = base + VAT − WHT', '104,000.00', 'ledger view'],
        ['D · group currency nets', '2,849.32', 'Group Curr'],
        ['E · third currency nets', '2,849.33', 'LC3'],
        ['F · ledgers agree', '0L = 2L', 'Other Ledger']
      ], note: 'Each column still nets to zero. The cent goes on the to-confirm list, not into a defect.' }
    },
    {
      id: 'manual', name: 'Manual line, no tax code',
      blurb: 'A line posted by hand to a tax account: the ledger moves, the tax table not.',
      token: { part: 'doc', label: 'manual line', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['post', 'fb03', 'bset', 'tie'], yaw: .36, pitch: .52, fit: .8 },
      steps: [
        { at: 'post', act: 'stamp', level: 2, code: [1, 2], set: { state: 'posted' }, say: 'A line is posted by hand straight to a tax account, with no tax code.' },
        { at: 'fb03', act: 'open', level: 3, code: [3, 3], say: 'FB03 shows the line. The balance of the tax account moves.' },
        { at: 'bset', act: 'miss', level: 4, code: [4, 6], set: { state: 'error' }, say: 'SE16N on BSET: no tax row. The VAT return reads BSET, so it does not move.' },
        { at: 'tie', act: 'tiltR', level: 4, code: [7, 8], say: 'Tax table and tax account no longer reconcile. Tie them out before filing.' }
      ],
      code: { lang: 'text', title: 'Which table does the report read?', lines: [
        'manual line to a tax account, no tax code',
        'ACDOCA     the tax account balance moves',
        'BSET       no tax row is written',
        'VAT return S_ALR_87012357 (RFUMSV00) reads BSET + BKPF',
        'WHT return S_P00_07000134 (RFIDYYWT) reads WITH_ITEM',
        'G/L, tax-ledger reports read ACDOCA',
        'first check before any return is filed:',
        '  tax table = tax accounts'
      ] },
      result: { title: 'One line, two tables', head: ['Table', 'After the manual line'], rows: [
        ['ACDOCA · tax account', 'balance moves'],
        ['BSET · tax table', 'no row'],
        ['VAT return', 'does not move']
      ], note: 'The return and the ledger no longer reconcile. Reconcile the tax table to the tax accounts first.' }
    }
  ]
});
