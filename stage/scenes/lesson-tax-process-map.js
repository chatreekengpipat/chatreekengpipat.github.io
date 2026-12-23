/* Scenario stage · lesson-tax-process-map.html · worlds "taxline" + "ledger", movers kit.
   A Y that closes on the ledger: the posting press and the evidence splitter
   form a short trunk on the left; two belts fork the document into a VAT
   lane at the back (tax table, deferred transfer, VAT report) and a
   withholding lane in front (payment, WITH_ITEM, certificate). Two arms bring
   both lanes onto the FBL3N balance, the hub: ledger = report = return.
   Every T-code, document, amount, rate and date is on the page. */
CKStage.define('lesson-tax-process-map', {
  world: ['taxline', 'ledger'],
  hub: 'ledger',
  levels: ['Event', 'Posting', 'Evidence', 'Output', 'Filing'],
  camera: { yaw: .3, pitch: .66, fit: 1, phone: { pitch: .7, fit: .98 } },
  stations: [
    { id: 'inv', part: 'press', at: [-5, 0], opt: { label: 'FB60', head: 'FB60' }, label: 'Posting', sub: 'FB60 · VF01 · F-53',
      about: 'Tax is born when an invoice, a billing or a payment posts. No report can read what the posting did not write.' },
    { id: 'split', part: 'splitter', at: [-2.6, 0], opt: { label: 'EVIDENCE', lanes: 2, lane: 1 }, label: 'Evidence', sub: 'BSET · WITH_ITEM',
      about: 'Every posting is one of three patterns: no tax, a tax code present, or tax moving at payment.' },
    { id: 'bset', part: 'ledger:table', at: [.6, -2.3], opt: { name: 'BSET', rows: 4, row: 2 }, label: 'Tax table', sub: 'BSET · V7 · D7 · S7 · O7',
      about: 'The VAT reports read the tax table. A credit note posts the opposite sign and nets in the month of the note.' },
    { id: 'xfer', part: 'clamp', at: [2.9, -2.3], opt: { label: 'S_AC0' }, label: 'Transfer', sub: 'S_AC0_52000644 · writer',
      about: 'Picks up paid invoices with a deferred code and moves the VAT to the claimable code. A writer: it runs before the report.' },
    { id: 'report', part: 'gearbox', at: [5.2, -2.3], opt: { label: 'S_ALR', outputs: 3 }, label: 'VAT report', sub: 'S_ALR_87012357 · PP30 · PP36',
      about: 'Run as a list with the tax payable posting switched off. It only reads; when it comes out short, ask whether a writer ran.' },
    { id: 'pay', part: 'clamp', at: [.6, 2.3], opt: { label: 'F-53' }, label: 'Payment', sub: 'F-53 · withholding born',
      about: 'The payment carries the second tax: Dr vendor, Cr bank, Cr 2160100. The base comes from the invoice it clears.' },
    { id: 'withitem', part: 'ledger:table', at: [2.9, 2.3], opt: { name: 'WITH_ITEM', rows: 4, row: 2 }, label: 'WHT table', sub: 'WITH_ITEM · W2 · S3 · F15',
      about: 'SE16N on WITH_ITEM: the table every withholding output reads. Amount paid is WT_QSSHH, tax withheld WT_QBSHH.' },
    { id: 'cert', part: 'printer', at: [5.2, 2.3], opt: { label: '50 TAWI' }, label: 'Certificate', sub: 'S_P00_07000134 · 50 Tawi',
      about: 'One engine with several outputs. The vendor uses the certificate as a tax credit, so outsiders check it first.' },
    { id: 'ledger', part: 'balance', at: [4, 0], opt: { label: 'FBL3N' }, label: 'Ledger', sub: 'FBL3N · the golden thread',
      about: 'Totals: ledger = report = attachment = return. If the totals agree and one document does not, two errors hide each other.' }
  ],
  tracks: [
    { id: 'trunk', kind: 'belt', via: ['inv', 'split'] },
    { id: 'toVat', kind: 'belt', via: ['split', [-1, -2.3], 'bset'] },
    { id: 'toWht', kind: 'belt', via: ['split', [-1, 2.3], 'pay'] },
    { id: 'vat', kind: 'belt', via: ['bset', 'xfer', 'report'] },
    { id: 'wht', kind: 'rail', via: ['pay', 'withitem', 'cert'] },
    { id: 'tieVat', kind: 'arm', via: ['report', 'ledger'], opt: { base: [4.6, -1.15], grip: .42 } },
    { id: 'tieWht', kind: 'arm', via: ['cert', 'ledger'], opt: { base: [4.6, 1.15], grip: .42 } }
  ],
  scenarios: [
    {
      id: 'service', name: 'One service · D7 + S3',
      blurb: 'A service: the VAT waits for the payment, the payment carries the withholding.',
      token: { part: 'doc', label: '1900000418', opt: { state: 'open' } },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 4], set: { state: 'posted' }, say: 'TH01 buys a service from 1000234: vendor 107,000.00, deferred VAT 7,000.00 on D7.' },
        { at: 'split', act: 'route2', level: 2, code: [5, 5], say: 'Tax moves at payment: this document goes down the withholding lane.' },
        { at: 'pay', act: 'clear', level: 1, code: [5, 7], say: 'F-53 1500000224: bank 104,000.00, WHT payable 3,000.00 on base 100,000.00.',
          emit: [{ token: 'taxline', to: 'xfer', kind: 'air', label: 'D7 7,000.00' }] },
        { at: 'withitem', act: 'write', level: 2, code: [8, 8], say: 'WITH_ITEM: W2, code S3, base 100,000.00, 3,000.00. Every output reads this row.' },
        { at: 'cert', act: 'print', level: 3, code: [9, 9], say: '50 Tawi for PND53: paid 100,000.00, withheld 3,000.00.' },
        { at: 'ledger', act: 'weigh', level: 4, code: [10, 11], say: 'FBL3N 2160100: 3,000.00 credit, inside a month total equal to the returns.' }
      ],
      code: { lang: 'text', title: 'The lab scenario as expected results', lines: [
        'Scenario  TH01, vendor 1000234, consulting service',
        '          100,000.00 + 7% VAT, D7; WHT at payment, S3',
        'Invoice   FB03 1900000418',
        '          vendor 107,000.00, deferred VAT 7,000.00 D7',
        'Payment   FB03 1500000224',
        '          bank 104,000.00, WHT payable 3,000.00',
        '          base 100,000.00, code S3',
        'WITH_ITEM TH01 1500000224 2026  W2  S3',
        'Cert      PND53, paid 100,000.00, withheld 3,000.00',
        'Ledger    FBL3N 2160100  3,000.00 credit',
        '          inside a month total equal to the returns'
      ] },
      result: { title: 'Expected, station by station', head: ['Station', 'Where I look', 'Expected'], rows: [
        ['Invoice', 'FB03 1900000418', 'vendor 107,000.00, D7 7,000.00'],
        ['Payment', 'FB03 1500000224', 'bank 104,000.00, WHT 3,000.00'],
        ['Certificate', 'the certificate form', 'PND53, withheld 3,000.00'],
        ['Ledger', 'FBL3N 2160100', '3,000.00 credit']
      ], note: 'Expected 3,000.00 on a base of 100,000.00 with S3: found on the simulation, the document and the table.' }
    },
    {
      id: 'month', name: 'The month · writers first',
      blurb: 'The deferred transfer writes, then the VAT report reads, then the forms.',
      token: { part: 'doc', label: 'D7 7,000.00', opt: { state: 'parked' } },
      camera: { at: ['inv', 'split', 'bset', 'xfer', 'report', 'ledger'], yaw: .3, pitch: .58, fit: .92 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'The service invoice parks 7,000.00 on 1540200 with D7 until it is paid.' },
        { at: 'split', act: 'route1', level: 2, code: [2, 2], say: 'A tax code present: the evidence is a row in the tax table.' },
        { at: 'bset', act: 'write', level: 2, code: [2, 2], say: 'BSET holds the D7 row. The return cannot claim it yet.' },
        { at: 'xfer', act: 'clear', level: 1, code: [3, 4], set: { state: 'posted' }, say: 'Early December, S_AC0_52000644: transfer document 1000000712, now V7.' },
        { at: 'report', act: 'select1', level: 3, code: [5, 6], say: 'S_ALR_87012357 for November, as a list: V7, base 100,000.00, tax 7,000.00.' },
        { at: 'ledger', act: 'weigh', level: 4, code: [7, 9], say: 'PP30 by 15 December on paper, by 23 December online. Ledger = report = return.' }
      ],
      code: { lang: 'text', title: 'The month closes in one order', lines: [
        'Invoice   Dr cost, Dr 1540200 D7, Cr vendor',
        'BSET      D7, then V7',
        'Early Dec S_AC0_52000644  paid invoices, deferred code',
        '          transfer document 1000000712  D7 -> V7',
        'S_ALR_87012357  November, tax payable posting off',
        '          V7  base 100,000.00  tax 7,000.00',
        'By 7 Dec  PND3, PND53, PND54, PP36 on paper',
        'By 15 Dec PP30 on paper',
        'By 23 Dec PP30 online, then receipts archived'
      ] },
      result: { title: 'The filing calendar', head: ['When', 'What'], rows: [
        ['Early December', 'FX adjustment and deferred transfer, then reports'],
        ['By 7 December', 'PND3, PND53, PND54, PP36 on paper'],
        ['By 15 December', 'PP30 on paper'],
        ['By 23 December', 'PP30 online, then receipts archived']
      ], note: 'Writers first, readers after: 7,000.00 becomes claimable in the month of payment.' }
    },
    {
      id: 'early', name: 'Report before transfer',
      blurb: 'The report runs before the writer: PP30 comes out short and gets the blame.',
      token: { part: 'doc', label: 'D7 7,000.00', opt: { state: 'parked' } },
      stream: { count: 0 },
      camera: { at: ['split', 'bset', 'xfer', 'report', 'ledger'], yaw: .22, pitch: .56, fit: .86 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'A service invoice with D7: 7,000.00 waits on 1540200 until the vendor is paid.' },
        { at: 'bset', act: 'read', level: 2, code: [2, 2], say: 'BSET still shows D7. The deferred transfer has not run.' },
        { at: 'report', act: 'select1', level: 3, code: [4, 5], set: { state: 'error' }, say: 'The report runs first: input tax reads 3,500.00, and PP30 is 7,000.00 short.' },
        { at: 'ledger', act: 'tiltR', level: 4, code: [6, 7], say: 'The report is right. A writer has not run: ask that before blaming a report.' }
      ],
      code: { lang: 'text', title: 'Writers before readers', lines: [
        'Invoice   D7  7,000.00 on 1540200 until paid',
        'BSET      D7 row, no V7 row yet',
        'writers   deferred transfer, WHT FX adjustment, S7',
        'wrong     S_ALR_87012357 before S_AC0_52000644',
        '          input tax reads 3,500.00',
        'result    PP30 is 7,000.00 short',
        'ask       has a writer run? then look at the report'
      ] },
      result: { title: 'Run order', head: ['Order', 'Input tax on the report', 'PP30'], rows: [
        ['Report, then transfer', '3,500.00', '7,000.00 short'],
        ['Transfer, then report', 'V7 7,000.00 on 1000000712', 'as expected']
      ], note: 'Every report only reads. When a report comes out short, ask whether a writer has run first.' }
    },
    {
      id: 'foreign', name: 'Foreign service · 2 taxes',
      blurb: 'One payment of 10,000.00 USD sets off PND54 and PP36, at two rates.',
      token: { part: 'doc', label: 'USD 10,000.00', opt: { state: 'open' } },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'A consulting invoice from abroad: S7 posts two tax lines that cancel.' },
        { at: 'split', act: 'split', level: 2, code: [3, 3], say: 'Two taxes at the remittance: a BSET pair and a WITH_ITEM row.' },
        { at: 'pay', act: 'clear', level: 1, code: [4, 5], say: 'The payment: F15 withholds 1,500.00 USD; 8,500.00 USD is remitted.',
          emit: [{ token: 'form', to: 'report', kind: 'air', label: 'PP36 25,410.00' }] },
        { at: 'withitem', act: 'write', level: 2, code: [6, 7], say: 'PND54 side, at the payment rate 36.20: base 362,000.00, tax 54,300.00.' },
        { at: 'cert', act: 'print', level: 3, code: [8, 8], say: 'PND54 is printed from the statutory reporting tool. PP36 goes on paper only.' },
        { at: 'ledger', act: 'weigh', level: 4, code: [9, 11], say: 'PP36 uses 36.30, the day before: base 363,000.00. Two rules, both right.' }
      ],
      code: { lang: 'text', title: 'One payment, two Thai taxes', lines: [
        'Invoice   TH01, vendor abroad, 10,000.00 USD',
        '          S7: two tax lines that cancel',
        'Evidence  BSET pair, WITH_ITEM',
        'Payment   Cr 2160100 F15  1,500.00 USD withheld',
        '          8,500.00 USD remitted',
        'PND54     withholding 15%, rate of the payment 36.20',
        '          base 362,000.00  tax 54,300.00',
        'Route     PND54 printed; PP36 on paper only',
        'PP36      self-assessed VAT 7%, table rate 36.30',
        '          base 363,000.00  tax 25,410.00',
        'by design two rates, two bases: the tax team rules'
      ] },
      result: { title: 'One payment of 10,000.00 USD', head: ['', 'PND54 · WHT 15%', 'PP36 · VAT 7%'], rows: [
        ['Rate', '36.20 · payment document', '36.30 · table, previous day'],
        ['Base in THB', '362,000.00', '363,000.00'],
        ['Tax in THB', '54,300.00', '25,410.00']
      ], note: 'Both numbers are correct for their own form. Show the arithmetic once, and the gap stops coming back.' }
    },
    {
      id: 'ewht', name: 'e-WHT · no certificate',
      blurb: 'The bank withholds, files and remits: nothing prints from SAP.',
      token: { part: 'doc', label: 'e-WHT payment', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['split', 'pay', 'withitem', 'cert', 'ledger'], yaw: .36, pitch: .56, fit: .86 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'A service invoice with withholding at payment, type W2.' },
        { at: 'pay', act: 'clear', level: 1, code: [2, 3], say: 'The bank withholds, files and remits on the company\'s behalf: e-WHT.' },
        { at: 'withitem', act: 'read', level: 2, code: [4, 4], say: 'Those items stay off the company\'s own return.' },
        { at: 'cert', act: 'jam', level: 3, code: [5, 6], set: { state: 'error' }, say: 'No certificate comes out of SAP. The scenario must say which route it takes.' }
      ],
      code: { lang: 'text', title: 'Trap · e-WHT', lines: [
        'Invoice   withholding at payment, type W2',
        'Payment   the bank withholds, files and remits',
        '          on the company\'s behalf',
        'Return    those items stay off the company\'s return',
        'Output    no certificate comes out of SAP',
        'Test      the scenario names its route'
      ] },
      result: { title: 'Two routes', head: ['Route', 'Certificate', 'Own return'], rows: [
        ['Company withholds', '50 Tawi from SAP', 'PND3 or PND53'],
        ['Bank withholds (e-WHT)', 'none from SAP', 'items stay off']
      ], note: 'A scenario must say which route it takes, or the test expects a certificate that never prints.' }
    }
  ]
});
