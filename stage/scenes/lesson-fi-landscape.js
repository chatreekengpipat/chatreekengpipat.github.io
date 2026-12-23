/* Scenario stage · lesson-fi-landscape.html · worlds "taxline" + "ledger", movers kit.
   Two logistics lanes (procure to pay, order to cash) merge into the entry
   view. From there one trunk runs through the tax table into the universal
   journal, which is the hub. Two arms in the fork hand the documents over.
   Every T-code, table, field, document number and amount below is on the page. */
CKStage.define('lesson-fi-landscape', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  levels: ['Logistics', 'Document', 'Tax line', 'VAT return', 'Journal'],
  camera: { yaw: .62, pitch: .56, fit: 1.15, phone: { pitch: .6, fit: 1.05 } },
  stations: [
    { id: 'order', part: 'desk', at: [-5.2, -2], opt: { label: 'ME23N' }, label: 'Purchase order', sub: 'ME23N · EKPO-MWSKZ',
      about: 'A purchase order posts nothing in finance. It still decides the tax, because the invoice takes its tax code from the order item.' },
    { id: 'receipt', part: 'gears', at: [-3, -2], opt: { label: 'MIGO' }, label: 'Goods receipt', sub: 'MIGO · type WE · no tax',
      about: 'A goods receipt debits stock or expense and credits GR/IR clearing. No vendor, no tax code, no tax.' },
    { id: 'invoice', part: 'press', at: [-.8, -2], opt: { label: 'MIRO', head: 'RE' }, label: 'Invoice', sub: 'MIRO · MIR4 · type RE',
      about: 'The first tax line of a purchase is born here: GR/IR and input VAT against the vendor.' },
    { id: 'sales', part: 'drum', at: [-3, 2], opt: { label: 'PRICING', steps: 4 }, label: 'Sales', sub: 'order · delivery · WL',
      about: 'Order and delivery post no revenue. The goods issue posts cost of goods sold. Pricing finds the tax code from the tax classification of the customer and of the material.' },
    { id: 'billing', part: 'printer', at: [-.8, 2], opt: { label: 'VF01' }, label: 'Billing', sub: 'VF01 · type RV',
      about: 'Billing posts receivable, revenue and output VAT in one document.' },
    { id: 'bkpf', part: 'table', at: [1.1, 0], opt: { name: 'BKPF', rows: 5, row: 2 }, label: 'Entry view', sub: 'BKPF · BSEG · FB03',
      about: 'Every flow ends in a document here, whoever created it. FB03 opens on this view. BKPF-AWTYP and AWKEY say where the document came from.' },
    { id: 'bset', part: 'table', at: [3.15, 0], opt: { name: 'BSET', rows: 4, row: 3 }, label: 'Tax lines', sub: 'BSET · one row per tax line',
      about: 'The VAT return reads this table. A posting with no tax code writes no row here and is invisible to the return.' },
    { id: 'acdoca', part: 'slabs', at: [5.2, 0], opt: { name: 'ACDOCA', layers: 2, tags: ['0L', '2L'] }, label: 'Journal', sub: 'ACDOCA · row per ledger',
      about: 'The general ledger view. Account, cost object, profit centre, segment and currencies on the same row, stored once for each ledger. Any query starts with a filter on RLDNR.' }
  ],
  tracks: [
    { id: 'p2p', kind: 'belt', via: ['order', 'receipt', 'invoice'] },
    { id: 'o2c', kind: 'belt', via: ['sales', 'billing'] },
    { id: 'mergeA', kind: 'arm', via: ['invoice', 'bkpf'], opt: { base: [-.75, -.55], turn: 1.5708, grip: .42 } },
    { id: 'mergeB', kind: 'arm', via: ['billing', 'bkpf'], opt: { base: [-.75, .55], turn: 1.5708, grip: .42 } },
    { id: 'trunk', kind: 'belt', via: ['bkpf', 'bset', 'acdoca'] },
    { id: 'back', kind: 'air', via: ['bkpf', 'invoice'] }
  ],
  scenarios: [
    {
      id: 'p2p', name: 'Procure to pay',
      blurb: 'One purchase, 100,000.00 plus 7% VAT. Only one of its documents carries tax.',
      token: { part: 'doc', label: 'PO 4500000321', opt: { state: 'open' } },
      steps: [
        { at: 'order', act: 'inspect', level: 0, code: [1, 1], say: 'ME23N: order 4500000321 posts nothing. Tax code V7 waits on item 10.' },
        { at: 'receipt', act: 'zero', level: 1, code: [2, 4], say: 'MIGO 5000000087 posts 5000000041, type WE: keys 81 and 96, no tax code.' },
        { at: 'invoice', act: 'stamp', level: 1, code: [5, 8], say: 'MIRO 5105600123: tax 7,000.00 with V7, proposed from the order item.',
          emit: [{ token: 'taxline', to: 'bset', kind: 'air', label: 'V7 · 7,000.00' }] },
        { at: 'bkpf', act: 'write', level: 1, code: [9, 9], set: { state: 'posted' }, say: 'Accounting document 5100000041, type RE. AWKEY 51056001232026 points back.' },
        { at: 'bset', act: 'write', level: 2, code: [8, 8], say: 'Key 40, Input VAT 7,000.00, code V7. The tax table gets its row now.' },
        { at: 'bset', act: 'read', level: 3, code: [10, 11], say: 'RFUMSV00, TH01, November: 5100000041 RE V7 100,000.00 7,000.00.' },
        { at: 'acdoca', act: 'write', level: 4, code: [9, 9], say: 'Every document ends as ledger rows in ACDOCA. Only the invoice passed through BSET.' }
      ],
      code: { lang: 'posting', title: 'One purchase · the trail', lines: [
        'ME21N  4500000321  order             no accounting document',
        'MIGO   5000000087  goods receipt     5000000041  WE',
        '  81  6100100  Consulting fees     100,000.00',
        '  96  2110100  GR/IR clearing      100,000.00-',
        'MIRO   5105600123  supplier invoice  5100000041  RE',
        '  31  1000234  Vendor              107,000.00-',
        '  86  2110100  GR/IR clearing      100,000.00   V7',
        '  40  1540100  Input VAT             7,000.00   V7',
        'BKPF   AWTYP RMRP   AWKEY 51056001232026',
        'RFUMSV00  TH01  01.11.2026 - 30.11.2026  Input tax',
        '  TH01 5100000041 RE 12.11.2026 V7 100,000.00 7,000.00'
      ] },
      result: { title: 'One purchase, the numbers it leaves', head: ['Step', 'Its own number', 'Accounting document', 'Tax in it'], rows: [
        ['Purchase order', '4500000321', 'none', 'V7 stored on the item'],
        ['Goods receipt', '5000000087', '5000000041 · WE', 'none'],
        ['Supplier invoice', '5105600123', '5100000041 · RE', 'input VAT 7,000.00'],
        ['Payment', 'simulated only', 'type KZ', 'withholding tax 3,000.00']
      ], note: 'Tax follows the invoice, never the receipt. The return lists 5100000041 and nothing else of this purchase.' }
    },
    {
      id: 'o2c', name: 'Order to cash',
      blurb: 'The mirror flow: tax listens at billing, where pricing finds the code.',
      token: { part: 'doc', label: 'Billing · RV', opt: { state: 'open' } },
      steps: [
        { at: 'sales', act: 'spin', level: 0, code: [1, 2], say: 'Sales order and delivery post no revenue. Goods issue, type WL: no tax.' },
        { at: 'sales', act: 'select', level: 0, code: [5, 6], say: 'Pricing finds the tax code: tax classification of customer and material.' },
        { at: 'billing', act: 'print', level: 1, code: [3, 3], say: 'Billing, type RV: receivable, revenue and output VAT in one document.' },
        { at: 'bkpf', act: 'write', level: 1, code: [7, 7], set: { state: 'posted' }, say: 'The header says where it was born: BKPF-AWTYP is VBRK, a billing document.' },
        { at: 'bset', act: 'write', level: 2, code: [8, 10], say: 'The output tax line writes its BSET row. The VAT return reads it from there.' },
        { at: 'acdoca', act: 'write', level: 4, code: [4, 4], say: 'Ledger rows land in ACDOCA. The customer payment, type DZ, clears it later.' }
      ],
      code: { lang: 'text', title: 'Order to cash · where tax listens', lines: [
        'Order to cash         documents: WL · RV · DZ',
        'WL  goods issue       cost of goods sold, no tax',
        'RV  billing           receivable, revenue, output VAT',
        'DZ  customer payment  clears the receivable',
        'Tax code  found by pricing: tax classification',
        '          of the customer and of the material',
        'BKPF-AWTYP  VBRK      a billing document',
        'BSET  MWSKZ           tax code',
        '      HWBAS · HWSTE   base and tax in local currency',
        'RFUMSV00  reads BKPF and BSET'
      ] },
      result: { title: 'Where tax listens, flow by flow', head: ['Flow', 'Types', 'Line that carries the tax code'], rows: [
        ['Procure to pay', 'WE · RE · KZ / ZP', 'the invoice'],
        ['Order to cash', 'WL · RV · DZ', 'billing'],
        ['Record to report', 'SA · AB', 'only where one is entered'],
        ['Acquire to retire', 'AA · AF', 'the invoice that buys the asset'],
        ['Joint-venture cost sharing', 'program postings', 'usually none']
      ], note: 'Five flows post into the same journal, and tax listens at a different point in each.' }
    },
    {
      id: 'r2r', name: 'Journal, no tax code',
      blurb: 'A journal typed onto the input VAT account. The balance moves, the return stays.',
      token: { part: 'doc', label: 'SA journal', opt: { state: 'open', lines: 2 } },
      stream: { count: 1 },
      camera: { at: ['bkpf', 'bset', 'acdoca'], yaw: .5, pitch: .5, fit: .72 },
      steps: [
        { at: 'bkpf', act: 'write', level: 1, code: [1, 5], set: { state: 'posted' }, say: 'A November journal, type SA, straight to the input VAT account. No tax code.' },
        { at: 'bset', act: 'miss', level: 2, code: [6, 6], say: 'No tax code, no tax line: BSET gets no row for this document.' },
        { at: 'acdoca', act: 'write', level: 4, code: [7, 7], say: 'The ledger rows are written all the same. The account balance moves.' },
        { at: 'acdoca', act: 'read1', level: 4, code: [8, 10], say: 'The return reads tax lines, not balances. Reconcile the two at every close.' }
      ],
      code: { lang: 'text', title: 'A journal without a tax code', lines: [
        'FB50  G/L journal, type SA, November',
        '  line on the input VAT account    no tax code',
        '  the account allows posting without a tax code',
        'BKPF  header          written',
        'BSEG  lines           written',
        'BSET  tax line        none: no tax code, no row',
        'ACDOCA  ledger rows   written, the balance moves',
        'RFUMSV00  reads tax lines, not account balances',
        '  the amount is not in the return',
        'Check  return total = tax account balance'
      ] },
      result: { title: 'Where the amount shows', head: ['Place', 'Shows it?', 'Why'], rows: [
        ['Tax account balance', 'yes', 'the ledger rows exist'],
        ['BSET', 'no row', 'no tax code on the line'],
        ['VAT return', 'no', 'it reads tax lines only']
      ], note: 'Reconcile the return total with the tax account balance before anything else.' }
    },
    {
      id: 'fb03', name: 'Wrong number in FB03',
      blurb: 'The invoice number is real, and FB03 still says it does not exist.',
      token: { part: 'key', label: '5105600123' },
      stream: { count: 0 },
      camera: { at: ['invoice', 'bkpf', 'bset'], yaw: .3, pitch: .55, fit: .66 },
      steps: [
        { at: 'bkpf', act: 'miss', level: 1, code: [1, 3], set: { state: 'miss' }, say: 'FB03: Document 5105600123 TH01 does not exist in fiscal year 2026.' },
        { at: 'invoice', act: 'stamp', level: 0, code: [4, 5], say: 'It is the logistics invoice. MIR4 opens it: choose Follow-On Documents.' },
        { at: 'bkpf', act: 'key', level: 1, code: [6, 6], set: { state: 'hit' }, say: 'The accounting document is 5100000041, type RE. FB03 opens that one.' },
        { at: 'bkpf', act: 'read', level: 1, code: [7, 9], say: 'Its header keeps the link: AWTYP RMRP, AWKEY 51056001232026.' },
        { at: 'bset', act: 'key', level: 2, code: [10, 10], say: 'Now the tax line can be checked: V7, base 100,000.00, input VAT 7,000.00.' }
      ],
      code: { lang: 'text', title: 'One invoice, two numbers', lines: [
        'FB03  Document Number 5105600123  TH01  2026',
        'E  Document 5105600123 TH01 does not exist',
        '   in fiscal year 2026',
        'MIR4  Invoice Document 5105600123 2026',
        '      Follow-On Documents',
        'FB03  Document Number 5100000041  TH01  2026   type RE',
        'BKPF-AWTYP  RMRP            invoice receipt',
        'BKPF-AWKEY  51056001232026  source number, then year',
        'RBKP-BELNR  the invoice number, not the accounting number',
        '  40  1540100  Input VAT    7,000.00   V7'
      ] },
      result: { title: 'One invoice, two numbers', head: ['What', 'Number', 'Where'], rows: [
        ['Logistics invoice', '5105600123', 'MIR4 · RBKP-BELNR'],
        ['Accounting document', '5100000041 · RE', 'FB03 · BKPF'],
        ['The link', '51056001232026', 'BKPF-AWKEY']
      ], note: 'There is no defect yet, because nothing has been checked yet.' }
    },
    {
      id: 'rows', name: 'Six rows, three lines',
      blurb: 'One vendor invoice in the entry view, then in the universal journal.',
      token: { part: 'doc', label: '1900000412 KR', opt: { state: 'posted' } },
      stream: { count: 1 },
      camera: { at: ['bkpf', 'bset', 'acdoca'], yaw: .78, pitch: .5, fit: .72 },
      steps: [
        { at: 'bkpf', act: 'read', level: 1, code: [1, 4], say: 'FB03, entry view of 1900000412, type KR: vendor, expense, input VAT.' },
        { at: 'bset', act: 'key', level: 2, code: [4, 4], say: 'One tax line with code V7: 7% of 100,000.00 is 7,000.00.' },
        { at: 'acdoca', act: 'write', level: 4, code: [7, 7], say: 'The ledger knows accounts, not vendors: 1000234 becomes 2100100.' },
        { at: 'acdoca', act: 'fan', level: 4, code: [7, 12], say: 'The document is stored once per ledger: 0L and 2L. Three lines, twice.' },
        { at: 'acdoca', act: 'read2', level: 4, code: [13, 13], say: 'SE16N on ACDOCA: 6 hits. Not a double posting. Filter RLDNR before any sum.' }
      ],
      code: { lang: 'sql', title: 'FB03, then SE16N on ACDOCA', lines: [
        'FB03  1900000412  TH01  2026   entry view',
        '  31  1000234  Vendor            107,000.00-',
        '  40  6100100  Consulting fees   100,000.00   V7',
        '  40  1540100  Input VAT           7,000.00   V7',
        'SE16N  ACDOCA  RBUKRS TH01  GJAHR 2026  BELNR 1900000412',
        'RLDNR DOCLN  RACCT   PRCTR SEGMENT         HSL',
        '0L    000001 2100100 1010  SEG-A   107,000.00-',
        '0L    000002 6100100 1010  SEG-A   100,000.00',
        '0L    000003 1540100 1010  SEG-A     7,000.00',
        '2L    000001 2100100 1010  SEG-A   107,000.00-',
        '2L    000002 6100100 1010  SEG-A   100,000.00',
        '2L    000003 1540100 1010  SEG-A     7,000.00',
        'Number of hits  6   three lines times two ledgers'
      ] },
      result: { title: 'How many rows will this invoice leave?', head: ['View', 'Count'], rows: [
        ['Lines in the entry view', '3'],
        ['Lines in the general ledger view, per ledger', '3'],
        ['Rows in the universal journal, two ledgers', '6']
      ], note: 'A sum without a ledger filter counts every amount once per ledger.' }
    }
  ]
});
