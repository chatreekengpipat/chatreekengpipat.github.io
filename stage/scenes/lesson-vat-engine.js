/* Scenario stage · lesson-vat-engine.html · worlds "taxline" + "ledger", movers kit.
   One expense line, four tax codes. The line runs the four config points on
   a belt, an arm sets it on the tax table (the hub), a second arm hands it to
   the month-end row. Every T-code, key, account, amount and document number
   below is on the page; nothing is added. */
CKStage.define('lesson-vat-engine', {
  world: ['taxline', 'ledger'],
  hub: 'bset',
  levels: ['Config', 'Posting', 'Tax table', 'Month end', 'Ledger'],
  camera: { yaw: .6, pitch: .52 },
  stations: [
    { id: 'proc', part: 'drum', at: [-4.8, -1.7], opt: { label: 'TAXTH' }, label: 'Procedure', sub: 'OBQ3 · OBBG · TAXTH',
      about: 'OBBG points country TH to procedure TAXTH. Its steps calculate from the base. No procedure, no tax calculation.' },
    { id: 'code', part: 'gears', at: [-2.4, -1.7], opt: { label: 'FTXP' }, label: 'Tax code', sub: 'FTXP · rate per step',
      about: 'A tax code switches steps on by giving them a rate. No rate on the intended step: no tax line at all, or a line from the wrong step.' },
    { id: 'key', part: 'splitter', at: [0, -1.7], opt: { label: 'OB40' }, label: 'Account key', sub: 'OB40 · key to G/L',
      about: 'The account key says where a step posts. Read it in FTXP, Tax Accounts, per chart of accounts. A wrong key still posts, to another account.' },
    { id: 'acct', part: 'press', at: [2.4, -1.7], opt: { label: 'FS00', head: 'FS00' }, label: 'G/L account', sub: 'FS00 · tax category',
      about: 'The tax category of the account decides which codes may touch it. If it does not accept the code, the posting is refused.' },
    { id: 'bset', part: 'ledger:table', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { name: 'BSET' }, label: 'Tax table', sub: 'BSET · one row per line',
      about: 'Once the document exists, its row in BSET is read again and again. Lists, totals, transfer postings and forms are the same row seen through a different program.' },
    { id: 'xfer', part: 'clamp', at: [2.4, 1.7], flip: true, opt: { label: 'RFUMSV50' }, label: 'Transfer', sub: 'RFUMSV50 · deferred VAT',
      about: 'S_AC0_52000644 picks up the paid invoices of a time frame and reposts their tax to the claimable account. It comes before the return.' },
    { id: 'ret', part: 'gearbox', at: [0, 1.7], flip: true, opt: { label: 'RFUMSV00' }, label: 'Return', sub: 'RFUMSV00 · advance return',
      about: 'S_ALR_87012357 prepares the monthly figures, line by line and in total. One block can post: check Batch Input Session Required before F8.' },
    { id: 'form', part: 'printer', at: [-2.4, 1.7], flip: true, opt: { label: 'PP30' }, label: 'Forms', sub: 'PP30 · PP36',
      about: 'PP30 is the monthly VAT return: output tax, input tax, the net. PP36 is the self-assessment for VAT remitted on behalf of a supplier abroad.' },
    { id: 'gl', part: 'balance', at: [-4.8, 1.7], flip: true, label: 'Ledger', sub: 'FBL3N · 1540100', opt: { label: 'FBL3N' },
      about: 'The third equality: the ledger balance equals the report total. FBL3N on the tax account, same company code, same dates.' }
  ],
  tracks: [
    { id: 'config', kind: 'belt', via: ['proc', 'code', 'key', 'acct'] },
    { id: 'post', kind: 'arm', via: ['acct', 'bset', 'xfer'] },
    { id: 'month', kind: 'belt', via: ['xfer', 'ret', 'form', 'gl'] }
  ],
  scenarios: [
    {
      id: 'v7', name: 'Input VAT · V7',
      blurb: 'A vendor invoice with code V7: one tax line, claimed in the same month.',
      token: { part: 'doc', label: 'V7 · 1,000.00', opt: { state: 'open' } },
      steps: [
        { at: 'proc', act: 'spin', level: 0, code: [1, 3], say: 'OBBG points TH to procedure TAXTH. Step 100 is the tax base: 1,000.00.' },
        { at: 'code', act: 'run', level: 0, code: [4, 5], say: 'V7 has a rate on step 110 only: 1,000.00 × 7% = 70.00.' },
        { at: 'key', act: 'route2', level: 0, code: [6, 6], say: 'Step 110 carries key VST. In chart INT that key points to 1540100.' },
        { at: 'acct', act: 'stamp', level: 1, code: [7, 8], say: '6100100 has category -, only input tax allowed. The V7 line is accepted.' },
        { at: 'bset', act: 'write', level: 2, code: [9, 12], set: { state: 'posted' }, say: 'The document posts. BSET keeps one row: V7, VST, 1,000.00 and 70.00.',
          emit: [{ token: 'coin', to: 'gl', kind: 'air', label: '70.00' }] },
        { at: 'ret', act: 'select1', level: 3, code: [13, 14], say: 'RFUMSV00 lists that row under Input Tax. June\'s return claims 70.00.' },
        { at: 'form', act: 'print', level: 3, code: [15, 15], say: 'PP30, the monthly VAT return, reads the same row: output tax, input tax, the net.' },
        { at: 'gl', act: 'weigh', level: 4, code: [16, 16], say: 'FBL3N on 1540100, same dates: the ledger balance must equal the report total.' }
      ],
      code: { lang: 'config', title: 'TAXTH · code V7', lines: [
        'OBBG  TH  ->  procedure TAXTH',
        'OBQ3  100 BASB  no account key   the tax base',
        '      110 MWVS  key VST          input tax, claimable',
        'FTXP  V7  7% Input VAT',
        '      step 110  VST  7.000       1,000.00 x 7% = 70.00',
        '      Tax Accounts  chart INT    VST -> 1540100',
        'FS00  6100100  Consulting fees   category -',
        '      1540100  Input VAT',
        'BSET  MWSKZ  V7',
        '      KTOSL  VST',
        '      HWBAS  1,000.00            HWSTE  70.00',
        '      HKONT  1540100',
        'RFUMSV00  TH01  01.06.2026 to 30.06.2026',
        '  TH01 6 2026 04.06.2026 1900000451 V7 VST 1,000.00 70.00',
        'PP30  monthly VAT return: output tax, input tax, the net',
        'FBL3N  1540100  TH01  all items, same posting dates'
      ] },
      result: { title: 'The tie-out', head: ['What is compared', 'Figures', 'Result'], rows: [
        ['Return line = tax table row', '1,000.00 / 70.00 on both', 'matches'],
        ['Return total = sum of lines', '** 1,000.00 / 70.00', 'matches'],
        ['Output tax section empty', 'a purchase invoice', 'expected']
      ], note: 'One posted tax line drives the whole month: June\'s return claims 70.00, from one invoice.' }
    },
    {
      id: 's7', name: 'Self-assessed · S7',
      blurb: 'A service bought from abroad: two tax lines that cancel inside the posting.',
      token: { part: 'doc', label: 'S7 · 1,000.00', opt: { state: 'open' } },
      steps: [
        { at: 'proc', act: 'spin', level: 0, code: [1, 3], say: 'The same procedure, TAXTH. Step 150 is the offsetting leg of a reverse charge.' },
        { at: 'code', act: 'ratio', level: 0, code: [4, 5], say: 'S7 has rates on two steps: 110 MWVS and 150 XWVS.' },
        { at: 'key', act: 'split', level: 0, code: [6, 8], say: 'Step 110 is a debit on key VST. Step 150 is an equal credit on key XST.',
          emit: [{ token: 'coin', to: 'bset', kind: 'air', label: 'VST 70.00' }, { token: 'coin', to: 'bset', kind: 'air', label: 'XST 70.00-' }] },
        { at: 'bset', act: 'write', level: 2, code: [9, 10], say: 'The two tax lines net to 0.00. The vendor is owed the base only: 1,000.00.' },
        { at: 'form', act: 'print', level: 3, code: [11, 11], say: 'Reverse-charge codes such as S7 feed PP36, the self-assessment form.' }
      ],
      code: { lang: 'config', title: 'TAXTH · code S7', lines: [
        'OBQ3  procedure TAXTH',
        '      110 MWVS  key VST   input tax that can be claimed',
        '      150 XWVS  key XST   offsetting leg, reverse charge',
        'FTXP  S7  self-assessed VAT 7%',
        '      steps that carry a rate: 110 MWVS and 150 XWVS',
        'posting, base 1,000.00',
        '      debit   VST      70.00',
        '      credit  XST      70.00-',
        '      net of the tax lines       0.00',
        '      vendor line            1,000.00',
        'PP36  self-assessment, VAT remitted for a supplier abroad'
      ] },
      result: { title: 'What the procedure makes of one line', head: ['Step', 'Cond. type', 'Key', 'S7'], rows: [
        ['110', 'MWVS', 'VST', 'debit'],
        ['150', 'XWVS', 'XST', 'equal credit'],
        ['Net of the tax lines', '', '', '0.00'],
        ['Vendor line', '', '', '1,000.00']
      ], note: 'A debit on VST and an equal credit on XST. The vendor is owed the base only.' }
    },
    {
      id: 'd7', name: 'Deferred VAT · D7',
      blurb: 'A service invoice in Thailand: the tax waits for the payment, then moves.',
      token: { part: 'doc', label: 'D7 · 1,000.00', opt: { state: 'open' } },
      steps: [
        { at: 'code', act: 'run', level: 0, code: [1, 1], say: 'For services in Thailand, input tax becomes claimable when the invoice is paid.' },
        { at: 'acct', act: 'stamp', level: 1, code: [2, 4], say: 'So code D7 parks the 70.00 on 1540200, Deferred input VAT.' },
        { at: 'bset', act: 'write', level: 2, code: [5, 5], set: { state: 'parked' }, say: 'The 70.00 sits on 1540200 until the vendor is paid. The return cannot see it.' },
        { at: 'xfer', act: 'clear', level: 3, code: [6, 9], set: { state: 'posted' }, say: 'After the payment, RFUMSV50 reposts it: Dr 1540100 with code V7, Cr 1540200.',
          emit: [{ token: 'coin', to: 'gl', kind: 'air', label: '70.00' }] },
        { at: 'ret', act: 'select1', level: 3, code: [10, 10], say: 'Only now can RFUMSV00 count it. Step 2 comes before step 3.' },
        { at: 'gl', act: 'weigh', level: 4, code: [11, 11], say: 'FBL3N on 1540100 lists transfer document 1000000739: 70.00, code V7.' }
      ],
      code: { lang: 'posting', title: 'Invoice, then transfer', lines: [
        'Service invoice with deferred input VAT (code D7)',
        '  40  6100100  Consulting fees        1,000.00',
        '  40  1540200  Deferred input VAT        70.00',
        '  31  1000234  Vendor                 1,070.00-',
        'The 70.00 sits on 1540200 until the vendor is paid.',
        'RFUMSV50  S_AC0_52000644  Deferred Tax Transfer',
        '  company code TH01, time frame',
        '  Dr  1540100  Input VAT, code V7        70.00',
        '  Cr  1540200  Deferred input VAT        70.00',
        'RFUMSV00  S_ALR_87012357  runs after the transfer',
        'FBL3N  1540100  1000000739  SA  02.06.2026  70.00  V7'
      ] },
      result: { title: 'Deferred VAT transfer, local currency', head: ['', 'Account', 'Debit', 'Credit'], rows: [
        ['Dr', '1540100 Input VAT, code V7', '70.00', ''],
        ['Cr', '1540200 Deferred input VAT', '', '70.00'],
        ['', 'Balance', '70.00', '70.00']
      ], note: 'If the return runs first, PP30 claims less than the company is entitled to.' }
    },
    {
      id: 'o7', name: 'Refused at FS00 · O7',
      blurb: 'An output code on an expense account: the G/L account has the last word.',
      token: { part: 'doc', label: 'O7 · 1,000.00', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['proc', 'code', 'key', 'acct'], yaw: 2.55, pitch: .48, fit: .88 },
      steps: [
        { at: 'proc', act: 'spin', level: 0, code: [1, 1], say: 'The same procedure, TAXTH. Step 120 MWAS is output tax, on key MWS.' },
        { at: 'code', act: 'run', level: 0, code: [2, 2], say: 'Someone enters the expense line with output code O7.' },
        { at: 'key', act: 'route3', level: 0, code: [3, 3], say: 'Key MWS, step 120, has its own target: 2150100 Output VAT.' },
        { at: 'acct', act: 'reject', level: 1, code: [4, 7], set: { state: 'error' }, say: '6100100 has category -: input tax codes only. The posting is refused.' }
      ],
      code: { lang: 'config', title: 'FS00 · the tax category', lines: [
        'OBQ3  120 MWAS  key MWS          output tax',
        'FTXP  O7  output VAT 7%',
        'FS00  2150100  Output VAT        >  Output Tax Account',
        'FS00  6100100  Consulting fees   -  Only input tax allowed',
        '      SKB1-MWSKZ  tax category   -',
        '      SKB1-XMWNO  posting without tax allowed: ticked',
        'line  6100100  code O7           refused',
        'line  6100100  no tax code       posts'
      ] },
      result: { title: 'Will it post?', head: ['What the line carries', 'Category -', 'Verdict'], rows: [
        ['Input tax code (V7)', 'input codes only', 'Posts'],
        ['Output tax code (O7)', 'input codes only', 'Refused'],
        ['No tax code', 'flag is ticked', 'Posts']
      ], note: 'The flag only helps a line that has no tax code. O7 on this account is an error.' }
    }
  ]
});
