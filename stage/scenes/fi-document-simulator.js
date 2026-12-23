/* Scenario stage · fi-document-simulator.html · worlds "ledger" + "taxline", movers kit.
   A trident: one posting spine (period check, number range, header, entry view)
   forks into three roads that meet at the Universal Journal. The tax road (BSET)
   and the withholding road (WITH_ITEM) are served by arms, the plain road by a
   rail. The five business events are the simulator's own tabs, with its own
   sample data (company code 1000, 100,000.00, 15.09.2026, first post = seq 12). */
CKStage.define('fi-document-simulator', {
  world: ['ledger', 'taxline'],
  hub: 'acdoca',
  tags: 'T',
  levels: ['Check', 'Number', 'Header', 'Lines', 'Tax · WHT', 'Ledger'],
  camera: { yaw: .22, pitch: .8, fit: 1.12, phone: { pitch: .8 } },
  stations: [
    { id: 'dial', part: 'taxline:dial', at: [-5, 0], opt: { label: 'OB52', periods: 12, period: 8 }, label: 'Period check', sub: 'OB52 · BUDAT → MONAT',
      about: 'The document check: balance, mandatory fields, and the posting period must be open. OB52 opens periods per account type.' },
    { id: 'press', part: 'taxline:press', at: [-2.85, 0], opt: { label: 'FBN1', head: 'BELNR' }, label: 'Number range', sub: 'RF_BELEG · FBN1',
      about: 'The number range per document type and fiscal year assigns BELNR. The range tells you which type was used.' },
    { id: 'bkpf', part: 'table', at: [-.7, 0], opt: { name: 'BKPF', rows: 3, row: 2 }, label: 'Header', sub: 'BKPF · one row per document',
      about: 'Key BUKRS + BELNR + GJAHR. Type, dates, currency, rate, and the reference back to the source document.' },
    { id: 'bseg', part: 'table', at: [1.45, 0], opt: { name: 'BSEG', rows: 6, row: 3 }, label: 'Entry view', sub: 'BSEG · one row per line',
      about: 'What the user posted. BSCHL is the user\'s choice, KTOSL is SAP\'s. Amounts are unsigned; the sign lives in SHKZG.' },
    { id: 'bset', part: 'table', at: [3.45, -2.1], opt: { name: 'BSET', rows: 4, row: 2 }, label: 'Tax lines', sub: 'BSET · one row per tax code',
      about: 'Base and tax per tax code, in every currency. This is what the VAT return reads.' },
    { id: 'with', part: 'table', at: [3.45, 2.1], opt: { name: 'WITH_ITEM', rows: 3, row: 1 }, label: 'Withholding', sub: 'WITH_ITEM · per WHT type',
      about: 'Withholding base, withheld amount, code, recipient type and certificate number. One row per line per WHT type.' },
    { id: 'acdoca', part: 'slabs', at: [5.4, 0], opt: { name: 'ACDOCA', layers: 2, tags: ['0L', 'L1'] }, label: 'Journal', sub: 'ACDOCA · per ledger per line',
      about: 'The single source of truth: one row per ledger per line, signed amounts, every dimension. Per ledger, sum WSL = 0 and sum HSL = 0.' }
  ],
  tracks: [
    { id: 'spine', kind: 'belt', via: ['dial', 'press', 'bkpf', 'bseg'] },
    { id: 'plain', kind: 'rail', via: ['bseg', 'acdoca'] },
    { id: 'tax', kind: 'arm', via: ['bseg', 'bset', 'acdoca'], opt: { side: 1, grip: .42 } },
    { id: 'wht', kind: 'arm', via: ['bseg', 'with', 'acdoca'], opt: { side: -1, grip: .42 } }
  ],
  scenarios: [
    {
      id: 'fb60', name: 'Supplier invoice · FB60',
      blurb: 'Professional fees on code V7, and a 3% withholding type that deducts at payment.',
      token: { part: 'doc', label: 'FB60 · KR', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'dial', act: 'advance', level: 0, code: [1, 2], say: 'BUDAT 15.09.2026 sets period 9. OB52 has 9/2026 open: the document check passes.' },
        { at: 'press', act: 'stamp', level: 1, code: [3, 3], set: { state: 'posted' }, say: 'Number range RF_BELEG, type KR: BELNR 1900000012 is assigned.' },
        { at: 'bkpf', act: 'write', level: 2, code: [4, 4], say: 'BKPF writes one row: 1000 + 1900000012 + 2026, type KR, currency THB.' },
        { at: 'bseg', act: 'write', level: 3, code: [5, 8], say: 'BSEG writes three lines: 31 vendor 107,000.00, 40 expense, 40 tax on key VST.',
          emit: [{ token: 'row', to: 'with', kind: 'air', label: 'B 53 · 0.00' }] },
        { at: 'bset', act: 'write', level: 4, code: [9, 9], say: 'Procedure TAXTH, code V7: one BSET row, base 100,000.00, tax 7,000.00.' },
        { at: 'acdoca', act: 'write', level: 5, code: [10, 11], say: 'ACDOCA writes ledger 0L with signed amounts. Sum HSL = 0: it balances.' }
      ],
      code: { lang: 'posting', title: 'FB60 · document 1900000012', lines: [
        'FB60  KR  company code 1000  BUDAT 15.09.2026',
        'OB52  period 9/2026 open',
        'FBN1  RF_BELEG  type KR  ->  BELNR 1900000012',
        'BKPF  1000  1900000012  2026  KR  THB  TCODE FB60',
        'BSEG  001  31  K  H  2100100  0001000234   107,000.00',
        '      002  40  S  S  6100100  V7           100,000.00',
        '      003  40  S  S  1540100  V7  VST        7,000.00',
        'WITH_ITEM  B  53  CO  base 100,000.00  amount 0.00',
        'BSET  V7  VST  MWVS  7.00  HWBAS 100,000.00  HWSTE 7,000.00',
        'ACDOCA  0L  1000  2026  1900000012  three rows, signed',
        '        sum WSL = 0   sum HSL = 0'
      ] },
      result: { title: 'Document 1900000012', head: ['Table', 'Rows', 'What it holds'], rows: [
        ['BKPF', '1', 'header, type KR'],
        ['BSEG', '3', 'vendor, expense, VST'],
        ['BSET', '1', 'V7 · 100,000.00 · 7,000.00'],
        ['WITH_ITEM', '1', 'B 53 · 100,000.00 · 0.00'],
        ['ACDOCA', '3', 'ledger 0L, signed']
      ], note: 'One supplier invoice, five tables. The withholding amount waits for the payment document.' }
    },
    {
      id: 'f53', name: 'Payment · F-53 · WHT 3%',
      blurb: 'Paying the supplier. A deduct-at-payment type withholds 3% here, on the net.',
      token: { part: 'doc', label: 'F-53 · KZ', opt: { state: 'open', lines: 3 } },
      camera: { yaw: .78, pitch: .58 },
      steps: [
        { at: 'dial', act: 'advance', level: 0, code: [1, 1], say: 'The same document check: period 9/2026 is open in OB52.' },
        { at: 'press', act: 'stamp', level: 1, code: [2, 2], set: { state: 'posted' }, say: 'Type KZ has its own range: BELNR 2000000012.' },
        { at: 'bkpf', act: 'write', level: 2, code: [3, 3], say: 'BKPF: 1000 + 2000000012 + 2026, type KZ, TCODE F-53.' },
        { at: 'bseg', act: 'write', level: 3, code: [4, 7], set: { state: 'cleared' }, say: '25 vendor 107,000.00 debit clears the invoice: AUGBL is filled.' },
        { at: 'with', act: 'write', level: 4, code: [8, 10], say: 'WITH_ITEM: type B, code 53, base 100,000.00, amount 3,000.00. VAT is excluded.' },
        { at: 'acdoca', act: 'write', level: 5, code: [11, 11], say: 'Bank 104,000.00 and WIT 3,000.00 on 2160100. Sum HSL = 0.' }
      ],
      code: { lang: 'posting', title: 'F-53 · document 2000000012', lines: [
        'F-53  KZ  company code 1000  BUDAT 15.09.2026',
        'FBN1  RF_BELEG  type KZ  ->  BELNR 2000000012',
        'BKPF  1000  2000000012  2026  KZ  THB  TCODE F-53',
        'BSEG  001  25  K  S  2100100  0001000234   107,000.00',
        '           AUGBL 2000000012',
        '      002  50  S  H  1110100  bank         104,000.00',
        '      003  50  S  H  2160100  WIT            3,000.00',
        'WITH_ITEM  B  53  CO  WT_QSSHH 100,000.00',
        '           WT_QBSHH 3,000.00  CTNUMBER C2026-04112',
        'base = net 100,000.00, not 107,000.00: VAT excluded',
        'ACDOCA  0L  sum WSL = 0   sum HSL = 0'
      ] },
      result: { title: 'Payment 2000000012', head: ['PK', 'Account', 'Amount'], rows: [
        ['25', '2100100 Trade payables', '107,000.00'],
        ['50', '1110100 Bank', '104,000.00-'],
        ['50', '2160100 WHT payable', '3,000.00-']
      ], note: 'The supplier receives 104,000.00. The 3,000.00 is payable to the revenue department.' }
    },
    {
      id: 'fb70', name: 'Customer invoice · FB70',
      blurb: 'Output VAT is owed the moment the invoice posts, before any cash arrives.',
      token: { part: 'doc', label: 'FB70 · DR', opt: { state: 'open', lines: 3 } },
      camera: { yaw: .2, pitch: .6 },
      steps: [
        { at: 'press', act: 'stamp', level: 1, code: [1, 2], set: { state: 'posted' }, say: 'Customer 0002000118, type DR: BELNR 1800000012.' },
        { at: 'bkpf', act: 'write', level: 2, code: [3, 3], say: 'BKPF: 1000 + 1800000012 + 2026, type DR, TCODE FB70.' },
        { at: 'bseg', act: 'write', level: 3, code: [4, 6], say: '01 customer 107,000.00 debit, 50 revenue 100,000.00, 50 tax 7,000.00 on MWS.' },
        { at: 'bset', act: 'write', level: 4, code: [7, 9], say: 'BSET: O7, key MWS, condition MWAS, base 100,000.00, tax 7,000.00.' },
        { at: 'acdoca', act: 'write', level: 5, code: [10, 10], say: 'ERL found revenue 4100100, MWS found 2540100. The user chose neither.' }
      ],
      code: { lang: 'posting', title: 'FB70 · document 1800000012', lines: [
        'FB70  DR  company code 1000  customer 0002000118',
        'FBN1  RF_BELEG  type DR  ->  BELNR 1800000012',
        'BKPF  1000  1800000012  2026  DR  THB  TCODE FB70',
        'BSEG  001  01  D  S  1200100  0002000118   107,000.00',
        '      002  50  S  H  4100100  O7           100,000.00',
        '      003  50  S  H  2540100  O7  MWS        7,000.00',
        'BSET  O7  MWS  MWAS  7.00  HWBAS 100,000.00  HWSTE 7,000.00',
        'OB40  key MWS  ->  2540100  Output VAT',
        'VKOA  key ERL  ->  4100100  Service revenue',
        'ACDOCA  0L  revenue and tax signed credit, sum HSL = 0'
      ] },
      result: { title: 'Customer invoice 1800000012', head: ['PK', 'Account', 'Amount'], rows: [
        ['01', '1200100 Trade receivables', '107,000.00'],
        ['50', '4100100 Service revenue', '100,000.00-'],
        ['50', '2540100 Output VAT', '7,000.00-']
      ], note: 'Output tax is a liability when the invoice posts. That timing gap to cash is normal, not a recon error.' }
    },
    {
      id: 'migo', name: 'Goods receipt · MIGO 101',
      blurb: 'Stock against GR/IR clearing. No tax at all: tax belongs to the invoice.',
      token: { part: 'doc', label: 'MIGO · WE', opt: { state: 'open', lines: 2 } },
      camera: { at: ['dial', 'press', 'bkpf', 'bseg', 'acdoca'], yaw: .25, pitch: .62, fit: .85 },
      steps: [
        { at: 'dial', act: 'advance', level: 0, code: [1, 1], say: 'Movement type 101 posts on 15.09.2026: period 9/2026 is open.' },
        { at: 'press', act: 'stamp', level: 1, code: [2, 2], set: { state: 'posted' }, say: 'Type WE has its own range: BELNR 5000000012.' },
        { at: 'bkpf', act: 'write', level: 2, code: [3, 3], say: 'BKPF: AWTYP MKPF, AWKEY 490000122026. The source is a material document.' },
        { at: 'bseg', act: 'write', level: 3, code: [4, 6], say: '89 stock 1300100 found by BSX, 96 GR/IR 2110100 found by WRX: 100,000.00.' },
        { at: 'acdoca', act: 'write', level: 5, code: [7, 8], say: 'No BSET row, no WITH_ITEM row. The rail goes straight to ACDOCA.' }
      ],
      code: { lang: 'posting', title: 'MIGO 101 · document 5000000012', lines: [
        'MIGO  101  WE  company code 1000  BUDAT 15.09.2026',
        'FBN1  RF_BELEG  type WE  ->  BELNR 5000000012',
        'BKPF  AWTYP MKPF  AWKEY 490000122026  TCODE MIGO',
        'BSEG  001  89  S  1300100  BSX  PRCTR 1010   100,000.00',
        '      002  96  H  2110100  WRX  PRCTR 1010   100,000.00',
        'OBYC  BSX: valuation class  ->  stock account',
        'BSET       no row: a goods receipt posts no tax',
        'WITH_ITEM  no row'
      ] },
      result: { title: 'Goods receipt 5000000012', head: ['PK', 'Account', 'Key', 'Amount'], rows: [
        ['89', '1300100 Raw material stock', 'BSX', '100,000.00'],
        ['96', '2110100 GR/IR clearing', 'WRX', '100,000.00-']
      ], note: 'Missing input VAT on a goods receipt is standard behaviour, not a defect.' }
    },
    {
      id: 'rc', name: 'Reverse charge · P.P.36',
      blurb: 'An imported service in USD. The buyer self-assesses: one code, two BSET rows.',
      token: { part: 'doc', label: 'FB60 · USD', opt: { state: 'open', lines: 4 } },
      camera: { yaw: .55, pitch: .64 },
      steps: [
        { at: 'press', act: 'stamp', level: 1, code: [1, 1], set: { state: 'posted' }, say: 'FB60 in document currency USD, type KR: BELNR 1900000012.' },
        { at: 'bkpf', act: 'write', level: 2, code: [1, 1], say: 'BKPF: WAERS USD, KURSF 36.50000 from TCURR, rate type M.' },
        { at: 'bseg', act: 'write', level: 3, code: [2, 6], say: 'Foreign vendor 2100200: 100,000.00. ESE 7,000.00 debit, ESA 7,000.00 credit.',
          emit: [{ token: 'row', to: 'with', kind: 'air', label: 'B 54 · 0.00' }] },
        { at: 'bset', act: 'write', level: 4, code: [7, 9], say: 'One code RC, two BSET rows: ESE input you may reclaim, ESA output you owe.' },
        { at: 'acdoca', act: 'write', level: 5, code: [10, 10], say: 'HSL at 36.50: base 3,650,000.00, each tax line 255,500.00. Net cash nil.' }
      ],
      code: { lang: 'posting', title: 'Reverse charge · code RC', lines: [
        'FB60  KR  1000  WAERS USD  KURSF 36.50000',
        'BSEG  001  31  K  H  2100200  0001009907   100,000.00',
        '      002  40  S  S  6100100  RC           100,000.00',
        '      003  40  S  S  1540300  RC  ESE        7,000.00',
        '      004  50  S  H  2540300  RC  ESA        7,000.00',
        'WITH_ITEM  B  54  FO  base 100,000.00  amount 0.00',
        'BSET  RC  ESE  MWVS  1540300  FWSTE 7,000.00',
        '      RC  ESA  MWAS  2540300  FWSTE 7,000.00',
        '      HWBAS 3,650,000.00  HWSTE 255,500.00',
        'ACDOCA  0L  RWCUR USD  sum WSL = 0  sum HSL = 0'
      ] },
      result: { title: 'Two BSET rows, one code', head: ['Key', 'Cond.', 'Account', 'Tax USD', 'Tax THB'], rows: [
        ['ESE', 'MWVS', '1540300', '7,000.00', '255,500.00'],
        ['ESA', 'MWAS', '2540300', '7,000.00', '255,500.00']
      ], note: 'Input you may reclaim, output you owe, same base. Net cash effect nil, which is why it gets missed.' }
    },
    {
      id: 'closed', name: 'Period closed · OB52',
      blurb: 'The posting date falls in a period that is not open. Nothing is written.',
      token: { part: 'doc', label: 'FB60 · KR', opt: { state: 'open', lines: 3 } },
      stream: { count: 0 },
      camera: { at: ['dial', 'press', 'bkpf'], yaw: .45, pitch: .55, fit: .72 },
      steps: [
        { at: 'dial', act: 'advance', level: 0, code: [1, 3], say: 'BUDAT 15.09.2026 and the fiscal year variant derive period 9.' },
        { at: 'dial', act: 'close', level: 0, code: [4, 5], say: 'In this case OB52 has period 9/2026 closed for this account type.' },
        { at: 'dial', act: 'blocked', level: 0, code: [2, 2], say: 'The document check fails: the period is not open. The posting is refused.' },
        { at: 'press', act: 'reject', level: 1, code: [6, 7], set: { state: 'error' }, say: 'No BELNR from RF_BELEG. Nothing is written to BKPF, BSEG or ACDOCA.' }
      ],
      code: { lang: 'text', title: 'Posting pipeline · first step', lines: [
        'FB60  KR  company code 1000',
        'Document check  balance, mandatory fields, period open',
        'BKPF-BUDAT  15.09.2026  ->  MONAT 9',
        'OB52  period control per account type',
        '      period 9/2026  closed   (concept case)',
        'FBN1  RF_BELEG  no number assigned',
        'BKPF  no row   BSEG  no row   ACDOCA  no row'
      ] },
      result: { title: 'Will it post?', head: ['Check', 'Result'], rows: [
        ['Balance, mandatory fields', 'pass'],
        ['Period 9/2026 open in OB52', 'fail'],
        ['BELNR assigned', 'none']
      ], note: 'The most common cause of "it won\'t post" that is not a config error at all.' }
    }
  ]
});
