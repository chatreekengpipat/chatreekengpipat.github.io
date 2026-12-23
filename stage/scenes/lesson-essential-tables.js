/* Scenario stage · lesson-essential-tables.html · world "ledger", movers kit.
   A ring of tables on a light rail, with the SE16N console in the middle as
   the hub. Two arms make a crossbar through the console, so a trace can enter
   the ring where it needs to. Every table, field, key and amount below is on
   the page; nothing is added. */
CKStage.define('lesson-essential-tables', {
  world: 'ledger',
  hub: 'se16n',
  tags: 'T',
  levels: ['Query', 'Config', 'Header', 'Line', 'Tax row', 'Ledger'],
  camera: { yaw: .5, pitch: .66, fit: 1.15, phone: { pitch: .68, fit: 1.05 } },
  stations: [
    { id: 'se16n', part: 'console', at: [0, 0], flip: true, opt: { name: 'SE16N', rows: 3 }, label: 'SE16N', sub: 'display only · count first',
      about: 'SE16N answers what is in the table. Unless Maintain Entries is ticked it cannot change data, and a tester\'s role does not offer it. Number of Entries counts without fetching a row.' },
    { id: 'bkpf', part: 'table', at: [-2.4, -2.6], opt: { name: 'BKPF', rows: 4, row: 2 }, label: 'Header', sub: 'BKPF · BUKRS BELNR GJAHR',
      about: 'The envelope. One row per document: type, dates, currency and the rate the document used. Every other table repeats this key.' },
    { id: 'bseg', part: 'table', at: [0, -2.6], opt: { name: 'BSEG', rows: 6, row: 3 }, label: 'Line items', sub: 'BSEG · key + BUZEI',
      about: 'The letter inside the envelope: one row per line as FB03 shows it. A generated line always carries a transaction key in KTOSL.' },
    { id: 't007a', part: 'table', at: [2.4, -2.6], opt: { name: 'T007A', rows: 6, row: 6 }, label: 'Tax codes', sub: 'T007A · KALSM · MWSKZ',
      about: 'The tax code is only a label for a recipe. This row says which procedure it belongs to and whether it is input or output. The rate and the account live elsewhere.' },
    { id: 'rate', part: 'bridge', at: [4.8, 0], rot: Math.PI / 2, flip: true, opt: { name: 'RATE', left: 'A003', right: 'KONP', key: 'KNUMH' }, label: 'Rate record', sub: 'A003 → KONP · KNUMH',
      about: 'A003 finds the condition record and KONP holds the rate. KBETR is stored times ten: 70.00 is 7%. LOEVM_KO must be blank.' },
    { id: 'bset', part: 'table', at: [2.4, 2.6], flip: true, opt: { name: 'BSET', rows: 4, row: 1 }, label: 'Tax lines', sub: 'BSET · HWBAS · HWSTE',
      about: 'What was actually posted, one row per tax code and account key. The amounts are stored unsigned: SHKZG carries the sign.' },
    { id: 'with', part: 'table', at: [0, 2.6], flip: true, opt: { name: 'WITH_ITEM', rows: 3, row: 1 }, label: 'Withholding', sub: 'WITH_ITEM · BUZEI + WITHT',
      about: 'One row per vendor line and liable type. For an at-payment type the invoice row has a base and zero tax; the tax is on the payment\'s row.' },
    { id: 'acdoca', part: 'slabs', at: [-2.4, 2.6], flip: true, opt: { name: 'ACDOCA', layers: 2, tags: ['0L', '2L'] }, label: 'Journal', sub: 'ACDOCA · RLDNR first',
      about: 'The certified ledger copy, kept once per ledger. It is not row for row the same as BSEG: splitting and extra ledgers add rows, some of them zero.' },
    { id: 'bsak', part: 'cabinet', at: [-4.8, 0], rot: Math.PI / 2, opt: { name: 'BSAK', drawer: 7, drawer2: 3 }, label: 'Cleared items', sub: 'BSAK · AUGBL',
      about: 'The bridge between a payment and its invoices. Select AUGBL = payment number, then drop the row where BELNR = AUGBL.' }
  ],
  tracks: [
    { id: 'far', kind: 'rail', via: ['bkpf', 'bseg', 't007a', [4.8, -2.6], 'rate'] },
    { id: 'near', kind: 'rail', via: ['rate', [4.8, 2.6], 'bset', 'with', 'acdoca', [-4.8, 2.6], 'bsak'] },
    { id: 'close', kind: 'rail', via: ['bsak', [-4.8, -2.6], 'bkpf'] },
    { id: 'barIn', kind: 'arm', via: ['bseg', 'se16n'], opt: { base: [1.85, -1.3], turn: 1.5708, grip: .42 } },
    { id: 'barOut', kind: 'arm', via: ['se16n', 'with'], opt: { base: [-.3, 1.3], turn: .98, grip: .42 } }
  ],
  scenarios: [
    {
      id: 'pay', name: 'Invoice to its payment',
      blurb: 'A withholding row with a base and no tax. Defect, or the wrong document?',
      token: { part: 'key', label: '1900000412' },
      stream: { count: 0 },
      steps: [
        { at: 'se16n', act: 'type', level: 0, code: [1, 3], say: 'SE16N on WITH_ITEM: TH01, 2026, type W2, code S3. I predict three invoices.' },
        { at: 'se16n', act: 'run', level: 0, code: [4, 4], say: 'Number of Entries counts without fetching a row: 3, as predicted.' },
        { at: 'with', act: 'read', level: 4, code: [5, 6], set: { state: 'miss' }, say: '1900000412, line 1: base 100,000.00-, tax 0.00. W2 deducts at payment.' },
        { at: 'bsak', act: 'open', level: 3, code: [7, 10], say: 'BSAK with AUGBL = 1500000231: two hits. Drop the row where BELNR = AUGBL.' },
        { at: 'bkpf', act: 'key', level: 2, code: [9, 9], say: 'The payment header: 1500000231, type KZ. Nothing on it points back.' },
        { at: 'with', act: 'read', level: 4, code: [11, 12], set: { state: 'hit' }, say: 'The payment row, W2 / S3: base 100,000.00, tax 3,000.00. Nothing is wrong.' }
      ],
      code: { lang: 'sql', title: 'SE16N · three reads', lines: [
        'SE16N  WITH_ITEM   Max. Number of Hits 500',
        '  BUKRS TH01  GJAHR 2026  WITHT W2  WT_WITHCD S3',
        '  BELNR 1900000400 to 1900000499',
        'Number of Entries   3',
        'BELNR      BUZEI WITHT WT_WITHCD  WT_QSSHH  WT_QBSHH',
        '1900000412 1     W2    S3      100,000.00-      0.00',
        'SE16N  BSAK   BUKRS TH01  AUGBL 1500000231',
        'BELNR      BUZEI BLART SHKZG       DMBTR',
        '1500000231 1     KZ    S      107,000.00',
        '1900000412 1     KR    H      107,000.00',
        'FB03  1500000231  line 1  Withholding Tax Data',
        'W2 Deduct at payment  S3  100,000.00  3,000.00'
      ] },
      result: { title: 'Three independent reads, one conclusion', head: ['Read', 'Value', 'Meaning'], rows: [
        ['Invoice row', 'base 100,000.00, tax 0.00', 'W2 deducts at payment'],
        ['Cleared by', '1500000231', 'AUGBL on the vendor line'],
        ['Payment row', '100,000.00 × 3%', '3,000.00']
      ], note: 'Zero is the right value for an at-payment type on an invoice. The tax is on the payment.' }
    },
    {
      id: 'rate', name: 'Tax code to its rate',
      blurb: 'The tax code is only a label. The rate is a condition record two tables away.',
      token: { part: 'key', label: 'V7' },
      stream: { count: 1 },
      camera: { at: ['bseg', 't007a', 'rate', 'bset'], yaw: .85, pitch: .6, fit: .78 },
      steps: [
        { at: 'bseg', act: 'key', level: 3, code: [1, 1], say: 'The tax code on the line is only a label: BSEG-MWSKZ = V7.' },
        { at: 't007a', act: 'read', level: 1, code: [2, 2], say: 'T007A, KALSM = TAXTH: six codes. V7 has MWART V, input tax.' },
        { at: 'rate', act: 'join', level: 1, code: [3, 7], say: 'A003: TX, TH, V7 gives KNUMH 0000004711. KONP: KBETR 70.00, so 7%.' },
        { at: 'bset', act: 'read', level: 4, code: [8, 9], set: { state: 'hit' }, say: 'Expected before I look: 100,000.00 × 7% = 7,000.00. BSET-HWSTE agrees.' },
        { at: 'bset', act: 'key', level: 4, code: [10, 11], say: 'The account: T030K for VST and V7. 1540100 must equal KONTS or KONTH.' }
      ],
      code: { lang: 'sql', title: 'Prove the rate of V7', lines: [
        'BSEG   MWSKZ V7                  the label on the line',
        'T007A  KALSM TAXTH  MWSKZ V7  MWART V  ZMWSK blank',
        'A003   KAPPL TX  KSCHL MWVS  ALAND TH  MWSKZ V7',
        '       KNUMH 0000004711          a pointer, not a rate',
        'KONP   KNUMH 0000004711  KOPOS 01',
        '       KBETR 70.00  KONWA %  LOEVM_KO blank',
        '       70.00 / 10 = 7%',
        'BSET   1900000412  V7  VST  S  1540100',
        '       HWBAS 100,000.00   HWSTE 7,000.00',
        'T030K  KTOPL · KTOSL VST · MWSKZ V7',
        '       HKONT of the line = KONTS or KONTH'
      ] },
      result: { title: 'Prove the rate of V7 in three reads', head: ['Table', 'Selected with', 'Answer'], rows: [
        ['T007A', 'TAXTH · V7', 'MWART V, input tax'],
        ['A003', 'TX · TH · V7', 'KNUMH 0000004711'],
        ['KONP', 'KNUMH 0000004711', 'KBETR 70.00 = 7%'],
        ['BSET', '1900000412', 'HWSTE 7,000.00']
      ], note: 'Now there is an expected value that was not copied from the report.' }
    },
    {
      id: 'rows', name: 'Rows of one invoice',
      blurb: 'An FI document is not one record. Count what invoice 1900000412 writes.',
      token: { part: 'doc', label: 'KR 1900000412', opt: { state: 'posted' } },
      steps: [
        { at: 'bkpf', act: 'write', level: 2, code: [2, 2], say: 'BKPF: one row. Key TH01, 1900000412, 2026. Every other table repeats it.' },
        { at: 'bseg', act: 'write', level: 3, code: [3, 3], say: 'BSEG: three rows. Line 3 was generated from the tax code: KTOSL = VST.' },
        { at: 'bset', act: 'write', level: 4, code: [4, 4], say: 'BSET: one row. V7, base 100,000.00, tax 7,000.00. The VAT return reads it.' },
        { at: 'with', act: 'write', level: 4, code: [5, 5], say: 'WITH_ITEM: two rows, one per liable type. W1 has no code, W2 / S3 the base.' },
        { at: 'acdoca', act: 'write', level: 5, code: [6, 6], say: 'ACDOCA: six rows. Three lines in each of two ledgers, 0L and 2L.' },
        { at: 'acdoca', act: 'fan', level: 5, code: [7, 9], say: '13 rows for the invoice. Its payment adds 11. Clearing adds no row.' }
      ],
      code: { lang: 'text', title: 'Every row that gets written', lines: [
        'Table      Invoice Payment',
        'BKPF          1       1    header: type KR or KZ',
        'BSEG          3       3    lines, one of them generated',
        'BSET          1       0    V7: 100,000.00 and 7,000.00',
        'WITH_ITEM     2       1    one row per liable type',
        'ACDOCA        6       6    three lines, ledgers 0L and 2L',
        'Rows         13      11    24 rows in five tables',
        'Clearing adds no row: the invoice line gets AUGBL,',
        'AUGDT and AUGGJ and moves from BSIK to BSAK.'
      ] },
      result: { title: 'One invoice and one payment', head: ['Table', 'Invoice', 'Payment'], rows: [
        ['BKPF', '1', '1'],
        ['BSEG', '3', '3'],
        ['BSET', '1', '0'],
        ['WITH_ITEM', '2', '1'],
        ['ACDOCA', '6', '6'],
        ['Rows', '13', '11']
      ], note: 'The 13 is not a constant: more liable types, profit centres or ledgers add rows.' }
    },
    {
      id: 'f1', name: 'F1 lands on a structure',
      blurb: 'F1 names table and field. Sometimes the table is not a table at all.',
      token: { part: 'key', label: 'F1 · field' },
      stream: { count: 0 },
      camera: { at: ['bseg', 'se16n'], yaw: -.45, pitch: .62, fit: .6 },
      steps: [
        { at: 'bseg', act: 'key', level: 3, code: [1, 2], set: { state: 'hit' }, say: 'F1 on the business place in FB03: BSEG-BUPLA. A real table, SE16N opens it.' },
        { at: 'se16n', act: 'type', level: 0, code: [3, 4], say: 'F1 on the Amount field of FB60 names INVFO-WRBTR. So: SE16N, table INVFO.' },
        { at: 'se16n', act: 'empty', level: 0, code: [5, 5], set: { state: 'miss' }, say: 'INVFO is a structure, a work area of the entry screen. No rows, ever.' },
        { at: 'se16n', act: 'type', level: 0, code: [6, 6], say: 'Ask the dictionary: SE16N on DD02L for BSEG, INVFO and RF05A.' },
        { at: 'se16n', act: 'run', level: 0, code: [7, 10], set: { state: 'hit' }, say: 'BSEG is TRANSP. INVFO and RF05A are INTTAB. The value lives in BSEG-WRBTR.' }
      ],
      code: { lang: 'text', title: 'From a screen field to its table', lines: [
        'FB03  F1 on Bus.Place/Sectn  >  Technical Information',
        '  Table Name BSEG    Field Name BUPLA    BSEG-BUPLA',
        'FB60  F1 on Amount           >  Technical Information',
        '  Table Name INVFO   Field Name WRBTR    INVFO-WRBTR',
        'SE16N  INVFO       nothing is stored under that name',
        'SE16N  DD02L       TABNAME   TABCLASS',
        '                   BSEG      TRANSP',
        '                   INVFO     INTTAB',
        '                   RF05A     INTTAB',
        'DD03L  search the field name: BSEG has WRBTR too'
      ] },
      result: { title: 'What kind of object is it?', head: ['Name', 'TABCLASS', 'Meaning'], rows: [
        ['BSEG', 'TRANSP', 'rows exist, SE16N reads them'],
        ['INVFO', 'INTTAB', 'a structure: no rows, ever'],
        ['RF05A', 'INTTAB', 'work area of the posting screens']
      ], note: 'When F1 lands on a structure, search the field name in DD03L or trace one run.' }
    },
    {
      id: 'split', name: 'One line, three in ACDOCA',
      blurb: 'The report shows one withholding amount. The ledger disagrees about "one".',
      token: { part: 'row', label: 'WIT 3,000.00' },
      stream: { count: 0 },
      camera: { at: ['with', 'acdoca', 'se16n'], yaw: -.3, pitch: .58, fit: .7 },
      steps: [
        { at: 'with', act: 'read', level: 4, code: [7, 7], say: 'The report shows one amount: payment 1500000240 withheld 3,000.00.' },
        { at: 'acdoca', act: 'read1', level: 5, code: [1, 2], say: 'ACDOCA, RLDNR = 0L, KTOSL = WIT: three hits, all with BUZEI 003.' },
        { at: 'acdoca', act: 'fan', level: 5, code: [4, 5], say: 'Splitting follows the expense lines: 1,800.00- on 1010, 1,200.00- on 2010.' },
        { at: 'acdoca', act: 'read1', level: 5, code: [3, 3], set: { state: 'open' }, say: 'The first hit is 0.00. Skip HSL = 0 before picking a line.' }
      ],
      code: { lang: 'sql', title: 'SE16N · ACDOCA · KTOSL = WIT', lines: [
        'SE16N  ACDOCA  RLDNR 0L  BELNR 1500000240  KTOSL WIT',
        'DOCLN  BUZEI RACCT   PRCTR SEGMENT       HSL',
        '000004 003   2160100 1010  SEG-A        0.00',
        '000005 003   2160100 1010  SEG-A    1,800.00-',
        '000006 003   2160100 2010  SEG-B    1,200.00-',
        'Number of hits  3',
        'BSEG shows a single line of 3,000.00'
      ] },
      result: { title: 'One withholding line, split by profit centre', head: ['Row', 'Profit centre', 'HSL'], rows: [
        ['BSEG, line 003', '', '3,000.00'],
        ['ACDOCA 000004', '1010 · SEG-A', '0.00'],
        ['ACDOCA 000005', '1010 · SEG-A', '1,800.00-'],
        ['ACDOCA 000006', '2010 · SEG-B', '1,200.00-']
      ], note: 'A program that takes the first WIT line gets 0.00 here.' }
    }
  ]
});
