/* Scenario stage · sap-table-explorer.html · world "ledger" (+ the movers kit).
   A comb. The SE16N console at the left feeds two rails: the document tables in
   the back row (BKPF, BSEG, BSET, WITH_ITEM) and the journal and its rate in the
   front row (ACDOCA, TCURR). Three robot arms are the "Follow the key" moves:
   each hangs a tooth off a document table to the table that explains it (BSIK,
   A003 > KONP, T059Z). The scenarios are the page's own missions, on its one
   invented supplier invoice (TH01 · 1900000012 · 2026). */
CKStage.define('sap-table-explorer', {
  world: 'ledger',
  hub: 'se16n',
  tags: 'S',
  levels: ['Select', 'Key', 'Read', 'Follow key', 'Prove'],
  camera: { yaw: .3, pitch: .78, fit: 1.08, phone: { pitch: .84 } },
  stations: [
    { id: 'se16n', part: 'console', at: [-5, 0], opt: { name: 'SE16N', rows: 3 }, label: 'SE16N', sub: 'display only · count first',
      about: 'General table display. Restrict by key, count first, then Execute. Display access is all this method needs.' },
    { id: 'bkpf', part: 'table', at: [-2.2, -2.3], opt: { name: 'BKPF', rows: 4, row: 2 }, label: 'Header', sub: 'BUKRS · BELNR · GJAHR',
      about: 'Is the document posted, when and by whom? A document number is unique only inside a company code and a year.' },
    { id: 'bseg', part: 'table', at: [.2, -2.3], opt: { name: 'BSEG', rows: 6, row: 3 }, label: 'Line items', sub: 'key + BUZEI · KTOSL',
      about: 'Which accounts and amounts were entered? Amounts are unsigned: SHKZG = H counts negative.' },
    { id: 'bset', part: 'table', at: [2.6, -2.3], opt: { name: 'BSET', rows: 4, row: 2 }, label: 'Tax lines', sub: 'HWBAS · HWSTE',
      about: 'What tax base and tax amount per tax code? HWBAS is the base, HWSTE the tax.' },
    { id: 'with', part: 'table', at: [5, -2.3], opt: { name: 'WITH_ITEM', rows: 3, row: 1 }, label: 'Withholding', sub: 'WITHT · WT_WITHCD',
      about: 'What was withheld, under which type and code? The key adds WITHT to the document key.' },
    { id: 'bsik', part: 'cabinet', at: [.2, 0], rot: Math.PI / 2, flip: true, opt: { name: 'BSIK', drawer: 5, drawer2: 9 }, label: 'Open items', sub: 'BUKRS + LIFNR',
      about: 'What is still unpaid for a supplier? BSIK is keyed by BUKRS + LIFNR, so it is read without a scan.' },
    { id: 'rate', part: 'bridge', at: [2.6, 0], rot: Math.PI / 2, flip: true, opt: { name: 'A003>KONP', left: 'A003', right: 'KONP', key: 'KNUMH' }, label: 'Tax rate', sub: 'A003 → KONP · KNUMH',
      about: 'T007A holds no rate. A003 is read with KAPPL, ALAND and MWSKZ and answers with KNUMH; KONP holds the rate, stored times ten.' },
    { id: 't059z', part: 'table', at: [5, 0], rot: Math.PI / 2, flip: true, opt: { name: 'T059Z', rows: 3, row: 2 }, label: 'WHT rate', sub: 'LAND1 · WITHT · WT_WITHCD',
      about: 'What rate does a withholding tax code carry? The full key returns one row with QSATZ.' },
    { id: 'acdoca', part: 'slabs', at: [-2.2, 2.3], opt: { name: 'ACDOCA', layers: 2, tags: ['0L', '2L'] }, label: 'Journal', sub: 'RLDNR first · signed',
      about: 'What does the ledger hold, per ledger and currency? Every ledger repeats the document, so restrict RLDNR or the totals double.' },
    { id: 'tcurr', part: 'table', at: [.2, 2.3], opt: { name: 'TCURR', rows: 5, row: 4 }, label: 'Exchange rate', sub: 'KURST · FCURR · GDATU',
      about: 'Which exchange rate applied on a date? Rate type, from and to currency, then the newest GDATU on or before the posting date.' }
  ],
  tracks: [
    { id: 'docs', kind: 'rail', via: ['se16n', [-3.6, -2.3], 'bkpf', 'bseg', 'bset', 'with'] },
    { id: 'ledger', kind: 'rail', via: ['se16n', [-3.6, 2.3], 'acdoca', 'tcurr'] },
    { id: 'k1', kind: 'arm', via: ['bseg', 'bsik'], opt: { base: [1.4, -1.25], turn: 1.5708, grip: .3 } },
    { id: 'k2', kind: 'arm', via: ['bset', 'rate'], opt: { base: [3.8, -1.25], turn: 1.5708, grip: .3 } },
    { id: 'k3', kind: 'arm', via: ['with', 't059z'], opt: { base: [5.95, -1.15], turn: 1.5708, grip: .3 } }
  ],
  scenarios: [
    {
      id: 'header', name: 'Find the header',
      blurb: 'Supplier invoice 1900000012 in company code TH01. The number alone is not a key.',
      token: { part: 'key', label: '1900000012' },
      stream: { count: 0 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 1], say: 'SE16N, table BKPF. First try: BELNR = 1900000012 and nothing else.' },
        { at: 'bkpf', act: 'scan', level: 1, code: [2, 3], set: { state: 'miss' }, say: 'Two hits: 1900000012 exists in TH01 and in OM01. The number alone is not a key.' },
        { at: 'bkpf', act: 'key', level: 1, code: [4, 6], set: { state: 'hit' }, say: 'Add BUKRS = TH01 and GJAHR = 2026: the full key, one row.' },
        { at: 'bkpf', act: 'read', level: 2, code: [7, 7], say: 'Document type KR, posted 19.10.2026 in THB, reference SI-012-012.' }
      ],
      code: { lang: 'sql', title: 'SE16N · BKPF', lines: [
        "SELECT * FROM bkpf WHERE belnr = '1900000012'.",
        '* 2 hits: TH01 and OM01',
        '* a document number is unique only in a company code and a year',
        "SELECT * FROM bkpf WHERE bukrs = 'TH01'",
        "                     AND belnr = '1900000012'",
        "                     AND gjahr = '2026'.",
        '* 1 hit: BLART KR · BUDAT 19.10.2026 · WAERS THB · SI-012-012'
      ] },
      result: { title: 'BKPF', head: ['Selection', 'Hits'], rows: [
        ['BELNR = 1900000012', '2'],
        ['BUKRS + BELNR + GJAHR', '1']
      ], note: 'Restrict BUKRS and BELNR with "=" so the key is used.' }
    },
    {
      id: 'vat', name: 'Find the VAT line',
      blurb: 'Read the three line items of the invoice. Which one carries the input VAT?',
      token: { part: 'row', label: 'BSEG · 3 lines', opt: { state: 'open' } },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 1], say: 'From the BKPF row, Follow the key fills the BSEG selection with the same key.' },
        { at: 'bkpf', act: 'key', level: 1, code: [2, 4], say: 'BUKRS TH01, BELNR 1900000012, GJAHR 2026: the key of header and lines.' },
        { at: 'bseg', act: 'read', level: 2, code: [5, 5], say: 'BSEG returns the three lines: the supplier, the expense and the tax line.' },
        { at: 'bseg', act: 'key', level: 2, code: [6, 7], set: { state: 'hit' }, say: 'Line 003: account 1540100, 12,600.00, tax code V7, transaction key VST.' }
      ],
      code: { lang: 'sql', title: 'SE16N · BSEG', lines: [
        'Follow the key  BKPF -> BSEG',
        "SELECT * FROM bseg WHERE bukrs = 'TH01'",
        "                     AND belnr = '1900000012'",
        "                     AND gjahr = '2026'.",
        '* 3 lines',
        '* 003  HKONT 1540100  12,600.00  MWSKZ V7  KTOSL VST',
        '* a tax line is known by KTOSL, not by its position'
      ] },
      result: { title: 'Which line is the tax?', head: ['Line', 'Tells you'], rows: [
        ['Supplier line', 'gross amount, no tax code'],
        ['Expense line', 'the tax code, not the tax'],
        ['003 · 1540100', 'V7 · VST · 12,600.00']
      ], note: 'A tax line is known by its transaction key KTOSL, not by its position.' }
    },
    {
      id: 'tax', name: 'Prove the tax amount',
      blurb: 'Predict the row, read BSET, then follow tax code V7 to the rate behind it.',
      token: { part: 'key', label: 'V7' },
      camera: { at: ['bkpf', 'bseg', 'bset', 'rate', 'with'], yaw: .45, pitch: .7, fit: .82 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 1], say: 'Predict first: 180,000.00 × 7% = 12,600.00. Then restrict BSET by the key.' },
        { at: 'bset', act: 'read', level: 2, code: [2, 3], say: 'BSET for 1900000012: HWBAS 180,000.00 and HWSTE 12,600.00 on code V7.' },
        { at: 'rate', act: 'join', level: 3, code: [4, 5], set: { state: 'hit' }, say: 'A003 with KAPPL TX, ALAND TH, MWSKZ V7 answers with KNUMH 0000004701.' },
        { at: 'rate', act: 'rest', level: 4, code: [6, 7], say: 'KONP-KBETR is 70.00, stored times ten: 7%. 180,000.00 × 7% = BSET-HWSTE.' }
      ],
      code: { lang: 'sql', title: 'BSET -> A003 -> KONP', lines: [
        '* predict: 180,000.00 x 7% = 12,600.00',
        "SELECT hwbas, hwste FROM bset WHERE bukrs = 'TH01'",
        "  AND belnr = '1900000012' AND gjahr = '2026'.",
        "SELECT knumh FROM a003 WHERE kappl = 'TX'",
        "  AND aland = 'TH' AND mwskz = 'V7'.   \" 0000004701",
        "SELECT kbetr FROM konp WHERE knumh = '0000004701'.",
        '* KBETR 70.00, stored times ten: 7%'
      ] },
      result: { title: 'The tax, proved', head: ['Source', 'Value'], rows: [
        ['BSET-HWBAS', '180,000.00'],
        ['KONP-KBETR', '70.00 = 7%'],
        ['BSET-HWSTE', '12,600.00']
      ], note: 'T007A names the code, A003 finds the rate. The tax row matches the prediction.' }
    },
    {
      id: 'wht', name: 'Name the withholding tax',
      blurb: 'Which type and code were applied to the invoice, and at what rate?',
      token: { part: 'row', label: 'WITH_ITEM', opt: { state: 'open' } },
      camera: { at: ['bset', 'with', 'rate', 't059z'], yaw: .5, pitch: .7, fit: .78 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 2], say: 'Table WITH_ITEM, restricted by the document key: TH01, 1900000012, 2026.' },
        { at: 'with', act: 'read', level: 2, code: [3, 3], say: 'Type W5, code S3. The invoice row holds the base and 0.00 tax.' },
        { at: 't059z', act: 'key', level: 3, code: [4, 6], set: { state: 'hit' }, say: 'T059Z by LAND1 TH, WITHT W5, WT_WITHCD S3: one row, QSATZ 3%.' },
        { at: 't059z', act: 'read', level: 4, code: [7, 7], say: 'W5 withholds at payment: 5,400.00 sits on payment 1500000007.' }
      ],
      code: { lang: 'sql', title: 'WITH_ITEM -> T059Z', lines: [
        "SELECT * FROM with_item WHERE bukrs = 'TH01'",
        "  AND belnr = '1900000012' AND gjahr = '2026'.",
        '* WITHT W5  WT_WITHCD S3  base, tax 0.00',
        "SELECT qsatz FROM t059z WHERE land1 = 'TH'",
        "  AND witht = 'W5'",
        "  AND wt_withcd = 'S3'.   \" 3%",
        '* W5 withholds at payment: 5,400.00 on 1500000007'
      ] },
      result: { title: 'The withholding, named', head: ['Field', 'Value'], rows: [
        ['WITHT · WT_WITHCD', 'W5 · S3'],
        ['T059Z-QSATZ', '3%'],
        ['Tax on the invoice', '0.00'],
        ['Tax on payment 1500000007', '5,400.00']
      ], note: 'A base with 0.00 tax on the invoice is the first half of a two-document story.' }
    },
    {
      id: 'fx', name: 'Three currencies, one rate',
      blurb: 'Read the invoice in ACDOCA, ledger first, then find the rate of the day.',
      token: { part: 'row', label: 'Supplier line', opt: { state: 'open' } },
      camera: { at: ['se16n', 'bkpf', 'acdoca', 'tcurr'], yaw: .15, pitch: .66, fit: .85 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 1], say: 'ACDOCA restricted by RBUKRS, GJAHR and BELNR, but no ledger yet.' },
        { at: 'acdoca', act: 'fan', level: 1, code: [2, 2], set: { state: 'error' }, say: 'Six rows: ledgers 0L and 2L both hold the document. Every total doubles.' },
        { at: 'acdoca', act: 'read1', level: 2, code: [3, 4], set: { state: 'hit' }, say: 'RLDNR = 0L: three rows. Supplier line HSL 192,600.00- THB, KSL 5,276.71- USD.' },
        { at: 'tcurr', act: 'key', level: 3, code: [5, 6], say: 'TCURR, type M, USD to THB, GDATU on or before 19.10.2026: 36.50000.' },
        { at: 'tcurr', act: 'read', level: 4, code: [7, 7], say: '192,600.00 / 36.50 = 5,276.71 USD: the KSL of the supplier line.' }
      ],
      code: { lang: 'sql', title: 'ACDOCA -> TCURR', lines: [
        "SELECT * FROM acdoca WHERE rbukrs = 'TH01' AND belnr = ...",
        '* 6 rows: 0L and 2L. Add the ledger, or the totals double.',
        "SELECT * FROM acdoca WHERE rldnr = '0L' AND rbukrs = 'TH01'",
        '* HSL 192,600.00- THB  KSL 5,276.71- USD  OSL 4,827.07- EUR',
        "SELECT * FROM tcurr WHERE kurst = 'M' AND fcurr = 'USD'",
        "  AND tcurr = 'THB' AND gdatu <= 19.10.2026.",
        '* 36.50000 from 01.10.2026: 192,600.00 / 36.50 = 5,276.71'
      ] },
      result: { title: 'Supplier line, ledger 0L', head: ['Field', 'Amount', 'Currency'], rows: [
        ['HSL', '192,600.00-', 'THB'],
        ['KSL', '5,276.71-', 'USD'],
        ['OSL', '4,827.07-', 'EUR']
      ], note: 'Signed amounts: every currency column of the document sums to 0.00.' }
    },
    {
      id: 'open', name: 'Open items without a scan',
      blurb: 'Every open item of supplier 100012 in TH01, read by key, not by a full scan.',
      token: { part: 'row', label: 'LIFNR 100012', opt: { state: 'open' } },
      camera: { at: ['se16n', 'bkpf', 'bseg', 'bsik'], yaw: .2, pitch: .72, fit: .8 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 1], say: 'Supplier 100012 in TH01. Count first: Number of entries, then Execute.' },
        { at: 'bseg', act: 'scan', level: 1, code: [2, 3], say: 'BSEG with KOART = K and AUGBL blank finds them by reading every line item.' },
        { at: 'bsik', act: 'seek', level: 1, code: [4, 5], set: { state: 'hit' }, say: 'BSIK is keyed by BUKRS + LIFNR: the key goes straight to the drawer.' },
        { at: 'bsik', act: 'open', level: 2, code: [6, 6], say: 'Two open invoices, 101,650.00 and 149,800.00, read by key.' }
      ],
      code: { lang: 'sql', title: 'BSEG scan or BSIK key', lines: [
        '* count first, then Execute',
        "SELECT * FROM bseg WHERE koart = 'K' AND augbl = space.",
        '* the same rows, found by reading every line item',
        "SELECT * FROM bsik WHERE bukrs = 'TH01'",
        "                     AND lifnr = '100012'.",
        '* 2 open items: 101,650.00 and 149,800.00'
      ] },
      result: { title: 'Open items · 100012 · TH01', head: ['Read', 'Rows', 'Access'], rows: [
        ['BSEG, KOART K, AUGBL blank', '2', 'every line item'],
        ['BSIK, BUKRS + LIFNR', '2', 'by key']
      ], note: 'Same answer. Count first: a count costs far less than the rows.' }
    }
  ]
});
