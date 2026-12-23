/* Scenario stage · lesson-ap-ar-invoices.html · worlds "taxline" + "ledger" + "systems", movers kit.
   An L: the business partner vault and the entry screen on the long arm in
   front, the Tax and Withholding tabs up the short arm, and Simulate General
   Ledger at its far end as the hub. One arm fetches the defaults, one hands the document
   to the simulation. Nothing is posted, as on the page. Every transaction,
   field, message, account and amount below is on the page. */
CKStage.define('lesson-ap-ar-invoices', {
  world: ['taxline', 'ledger', 'systems'],
  hub: 'sim',
  tags: 'E',
  levels: ['Master data', 'Header', 'Item', 'Tax tabs', 'Simulate'],
  camera: { yaw: .4, pitch: .5, fit: 1.16, phone: { pitch: .58, fit: 1.05 } },
  stations: [
    { id: 'bp', part: 'systems:vault', at: [-4.8, 2.5], opt: { name: 'BP' }, label: 'Partner', sub: 'BP · FLVN00 · FLCU00',
      about: 'One partner number carries several roles. When the invoice screen proposes a payables account, payment terms or a withholding row, it is reading the FI role for the company code in the screen title.' },
    { id: 'head', part: 'console', at: [-2.4, 2.5], opt: { name: 'FB60-FB75', rows: 3 }, label: 'Header', sub: 'FB60 · FB65 · FB70 · FB75',
      about: 'The header is the partner side of the document: who, how much, when and which tax. Read the company code in the title first. The item defaults come from here.' },
    { id: 'item', part: 'desk', at: [0, 2.5], opt: { label: 'G/L ITEM' }, label: 'G/L item', sub: 'account · D/C · cost centre',
      about: 'The expense or revenue line. An invoice proposes S Debit for a vendor and H Credit for a customer; a credit memo flips it. A cost element needs a cost centre on the same line.' },
    { id: 'bal', part: 'balance', at: [2.4, 2.5], opt: { label: 'BAL.' }, label: 'Bal.', sub: '0.00 and a green light',
      about: 'The balance field of the entry screen. After the header alone it shows the partner line only. It reads 0.00 once the item is in, and item 001 is always the partner line.' },
    { id: 'tax', part: 'gears', at: [4.8, .5], rot: Math.PI / 2, opt: { label: 'TAX' }, label: 'Tax tab', sub: 'tax code · TxRptgDte',
      about: 'The tax code picks the rate, the G/L account and the box of the return. Calculate tax decides how the keyed amount is read: as gross, or as the base.' },
    { id: 'wht', part: 'drum', at: [4.8, -1.9], rot: Math.PI / 2, opt: { label: 'WTAX', steps: 3, ring: 1 }, label: 'Withholding', sub: 'type: when · code: how much',
      about: 'The rows come from the vendor\'s FI role. Key a code only on the row that applies to this invoice. Two codes mean two deductions at two moments.' },
    { id: 'sim', part: 'exploder', at: [2.4, -2.4], flip: true, opt: { name: 'SIMULATE', tags: ['PART', 'G/L', 'TAX'] }, label: 'Simulate', sub: 'Ctrl+F12 · every line',
      about: 'Simulate General Ledger, the screen I would not post without. Read every line, then Shift+F3 and Yes: nothing is saved.' }
  ],
  tracks: [
    { id: 'fetch', kind: 'arm', via: ['bp', 'head'], opt: { grip: .42 } },
    { id: 'entry', kind: 'belt', via: ['head', 'item', 'bal', [4.8, 2.5], 'tax', 'wht'] },
    { id: 'toSim', kind: 'arm', via: ['wht', 'sim'], opt: { grip: .42 } }
  ],
  scenarios: [
    {
      id: 'fb60', name: 'FB60 · vendor invoice',
      blurb: 'One gross amount, 1,070.00, becomes four ledger lines. The vendor gets 1,040.00.',
      token: { part: 'doc', label: 'FB60 1,070.00', opt: { state: 'open', lines: 1 } },
      steps: [
        { at: 'bp', act: 'fetch', level: 0, code: [1, 2], say: 'BP 1000234, role FLVN00: reconciliation account 2100100, types W1 and W2.' },
        { at: 'head', act: 'type', level: 1, code: [2, 3], say: 'Header: gross 1,070.00, Calculate tax ticked, code V7. Bal. 1,070.00-.' },
        { at: 'item', act: 'flag', level: 2, code: [4, 4], say: 'Line 6100100, an error: a cost element needs an account assignment.' },
        { at: 'item', act: 'inspect', level: 2, code: [4, 4], say: 'Cost centre 101010 on the same line. The status turns to a green tick.' },
        { at: 'bal', act: 'weigh', level: 2, code: [4, 4], set: { lines: 2 }, say: 'Bal. 0.00: the expense line is in. Now the tabs can show the split.' },
        { at: 'tax', act: 'run', level: 3, code: [5, 5], set: { lines: 3 }, say: 'Tax tab: 70.00 on a base of 1,000.00, code V7. TxRptgDte 12.11.2026.',
          emit: [{ token: 'taxline', to: 'sim', kind: 'air', label: 'V7 · 70.00' }] },
        { at: 'wht', act: 'select1', level: 3, code: [6, 6], set: { lines: 4 }, say: 'Withholding tab: code S3 on the row Deduct at invoice. 3% of the base.',
          emit: [{ token: 'coin', to: 'sim', kind: 'air', label: 'S3 · 30.00' }] },
        { at: 'sim', act: 'open', level: 4, code: [7, 11], set: { state: 'parked' }, say: 'Four lines from one typed amount. Vendor 1,040.00-: gross less the 30.00.' }
      ],
      code: { lang: 'posting', title: 'FB60 · simulate, never post', lines: [
        'FB60  Enter Supplier Invoice: Company Code TH01',
        'Supplier 1000234   Amount 1,070.00 THB   Bal. 1,070.00-',
        'Calculate tax [X]  Tax code V7  Reference INV-2026-041',
        'Item  6100100  S Debit  1,070.00  V7  Cost center 101010',
        'Tax   S  70.00  base 1,000.00  V7  TxRptgDte 12.11.2026',
        'WTax  Deduct at invoice   S3',
        'Simulate General Ledger',
        '  31  2100100  Trade payables, domestic   1,040.00-',
        '  40  6100100  Consulting expense         1,000.00',
        '  40  1540100  Input VAT                     70.00',
        '  50  2160100  WHT payable                   30.00-'
      ] },
      result: { title: 'Simulate General Ledger', head: ['PK', 'Account', 'Amount', 'Made by'], rows: [
        ['31', '2100100 Trade payables', '1,040.00-', 'the vendor master'],
        ['40', '6100100 Consulting expense', '1,000.00', 'typed: one amount'],
        ['40', '1540100 Input VAT', '70.00', 'tax code V7'],
        ['50', '2160100 WHT payable', '30.00-', 'type W1, code S3']
      ], note: '1,070.00 on each side. Three of the four lines were derived, not typed.' }
    },
    {
      id: 'c749', name: 'FB65 · the 7.49 message',
      blurb: 'I keyed 107.00 and SAP answered that the tax should be 7.49.',
      token: { part: 'doc', label: 'FB65 107.00', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { at: ['bal', 'tax', 'wht', 'sim'], yaw: .95, pitch: .58, fit: .8 },
      steps: [
        { at: 'head', act: 'type', level: 1, code: [1, 2], say: 'FB65: 107.00 in the header, the same on the line, code V7. Simulate.' },
        { at: 'item', act: 'inspect', level: 2, code: [3, 3], say: 'On a credit memo the item rows propose H Credit. Cost centre 101010.' },
        { at: 'tax', act: 'zero', level: 3, code: [4, 5], say: 'Check Tax Data opens instead of ledger lines: tax amount 0.00, base 107.00.' },
        { at: 'tax', act: 'ratio', level: 3, code: [6, 7], set: { state: 'error' }, say: 'Calculate tax is not ticked: 107.00 is read as the base. 7% of it is 7.49.' },
        { at: 'tax', act: 'run', level: 3, code: [8, 9], set: { state: 'open', lines: 3 }, say: 'Do not accept. Tick Calculate tax: SAP splits 107.00 into 100.00 and 7.00.' },
        { at: 'sim', act: 'open', level: 4, code: [8, 9], set: { state: 'parked' }, say: 'Three checks: key 21 and not 31, tax 7% of the base, debit equal to credit.' }
      ],
      code: { lang: 'text', title: 'FB65 · Check Tax Data', lines: [
        'FB65  Transactn G Credit memo   Amount 107.00 THB',
        'Calculate Tax [ ]   Tax code V7',
        'Item  6100100  H Credit  107.00  V7  101010',
        'Check Tax Data',
        '  Amount 0.00   Tax V7   PK 50   Tax Base Amount 107.00',
        'W  Tax entered incorrect (code V7, amount 0.00),',
        '   correct 7.49 THB',
        'Way out 1  tick Calculate tax, key the gross 107.00',
        '           SAP splits it: base 100.00, tax 7.00',
        'Way out 2  leave it unticked: 100.00 on the line,',
        '           7.00 in Tax amount'
      ] },
      result: { title: 'The Calculate tax switch', head: ['Calculate tax', 'SAP reads 107.00 as', 'Tax it calculates'], rows: [
        ['Not ticked', 'tax base: the tax comes on top', '7.49'],
        ['Ticked', 'gross: the tax is inside it', '7.00']
      ], note: 'It is a warning, so Enter would accept it. One checkbox was reading my number differently.' }
    },
    {
      id: 'fb70', name: 'FB70 · customer invoice',
      blurb: 'For a customer, O7 is due now and DO waits for the cash.',
      token: { part: 'doc', label: 'FB70 1,605.00', opt: { state: 'open', lines: 1 } },
      steps: [
        { at: 'bp', act: 'fetch', level: 0, code: [3, 4], say: 'BP 2000118, role FLCU00: reconciliation account 1200100, Trade receivables.' },
        { at: 'head', act: 'empty', level: 1, code: [1, 2], say: 'The Amount field shows MMK: the wrong company code. Company Code button, TH01.' },
        { at: 'head', act: 'type', level: 1, code: [3, 6], say: 'Header: customer 2000118, gross 1,605.00, Calculate tax, output code DO.' },
        { at: 'item', act: 'inspect', level: 2, code: [7, 7], set: { lines: 2 }, say: 'One revenue line: 4100100, H Credit, 1,605.00 gross, tax code DO.' },
        { at: 'tax', act: 'run', level: 3, code: [11, 12], set: { lines: 3 }, say: 'DO is a deferred code: the 105.00 goes to 2150200 and waits for the payment.',
          emit: [{ token: 'taxline', to: 'sim', kind: 'air', label: 'DO · 105.00' }] },
        { at: 'sim', act: 'open', level: 4, code: [8, 11], set: { state: 'parked' }, say: 'Debit 1,605.00 equals credit 1,500.00 plus 105.00. Key 01, then 50 and 50.' }
      ],
      code: { lang: 'posting', title: 'FB70 · deferred output tax', lines: [
        'FB70  Amount [        ] MMK: the wrong company code',
        'Company Code button: TH01',
        'FB70  Enter Customer Invoice: Company Code TH01',
        'Customer 2000118   Reference AR-2026-015',
        'Amount 1,605.00 THB   Calculate tax [X]   Tax code DO',
        'Bus.Place/Sectn 0001   Branch Code 00000   mandatory',
        'Item  4100100  H Credit  1,605.00  DO',
        'Simulate General Ledger',
        '  01  1200100  Trade receivables     1,605.00',
        '  50  4100100  Service revenue       1,500.00-',
        '  50  2150200  Deferred output VAT     105.00-',
        'PP30 output tax. A deferred code waits until the payment'
      ] },
      result: { title: 'Customer invoice, simulated', head: ['PK', 'Account', 'Amount'], rows: [
        ['01', '1200100 Trade receivables', '1,605.00'],
        ['50', '4100100 Service revenue', '1,500.00-'],
        ['50', '2150200 Deferred output VAT', '105.00-']
      ], note: 'The tax waits on the deferred account until the customer pays. A wrong company code cannot be repaired.' }
    },
    {
      id: 'fb75', name: 'FB75 · the mirror',
      blurb: 'A customer credit memo is every line of FB70, flipped, plus a reason.',
      token: { part: 'doc', label: 'FB75 535.00', opt: { state: 'open', lines: 1 } },
      camera: { yaw: .2, pitch: .62, fit: 1.1 },
      steps: [
        { at: 'head', act: 'type', level: 1, code: [1, 4], say: 'FB75 is the same screen with Transactn G Credit memo. Bal. 535.00-.' },
        { at: 'head', act: 'empty', level: 1, code: [9, 9], say: 'An error: Order Reason is a mandatory field. A credit note states why it was issued.' },
        { at: 'item', act: 'inspect', level: 2, code: [7, 7], set: { lines: 2 }, say: 'The revenue line uses the same account, 4100100, now S Debit: 535.00 gross.' },
        { at: 'tax', act: 'run', level: 3, code: [8, 8], set: { lines: 3 }, say: 'Tax code DO again: 35.00 on 2150200, Deferred output VAT, now on the debit side.',
          emit: [{ token: 'taxline', to: 'sim', kind: 'air', label: 'DO · 35.00' }] },
        { at: 'sim', act: 'open', level: 4, code: [5, 8], set: { state: 'parked' }, say: '535.00 on each side: 11 credit, then 40 and 40 debit, 500.00 and 35.00.' }
      ],
      code: { lang: 'posting', title: 'Posting-key mirror', lines: [
        '               FB60   FB65   FB70   FB75',
        'Partner line   31     21     01     11',
        'G/L and tax    40     50     50     40',
        'Item rows      S      H      H      S',
        'FB75  customer credit memo, deferred output VAT',
        '  11  1200100  Trade receivables      535.00-',
        '  40  4100100  Service revenue        500.00',
        '  40  2150200  Deferred output VAT     35.00',
        's. 86/10  a credit note states why it was issued'
      ] },
      result: { title: 'One document, turned around twice', head: ['', 'FB60', 'FB65', 'FB70', 'FB75'], rows: [
        ['Partner line', '31 credit', '21 debit', '01 debit', '11 credit'],
        ['G/L and tax lines', '40 debit', '50 credit', '50 credit', '40 debit'],
        ['Item rows default to', 'S Debit', 'H Credit', 'H Credit', 'S Debit']
      ], note: 'Every line of FB70 flips: 11 credit, then 40 and 40 debit. The reason field was mandatory where I practised.' }
    },
    {
      id: 'item1', name: 'Item 001 must be corrected',
      blurb: 'A green tick on my line, and Simulate still would not open.',
      token: { part: 'doc', label: 'FB65 107.00', opt: { state: 'open', lines: 1 } },
      stream: { count: 0 },
      camera: { at: ['head', 'item', 'bal'], yaw: .3, pitch: .56, fit: .72 },
      steps: [
        { at: 'head', act: 'type', level: 1, code: [1, 3], say: 'FB65 for vendor 1000234 with Inv. Ref. 1900000401. Part. bank is greyed out.' },
        { at: 'head', act: 'empty', level: 1, code: [4, 4], say: 'An information popup: the vendor line needs a partner bank type.' },
        { at: 'item', act: 'inspect', level: 2, code: [5, 5], set: { lines: 2 }, say: 'I confirmed it and kept typing. It came back on every Enter. My line: a green tick.' },
        { at: 'bal', act: 'tiltL', level: 2, code: [6, 7], set: { state: 'error' }, say: 'Item 001 must be corrected. Item 001 is the vendor line, not my row.' },
        { at: 'bal', act: 'weigh', level: 2, code: [8, 10], set: { state: 'open' }, say: 'Second attempt, partner 2000118: the same popup, but this time Part. bank accepts F4.' }
      ],
      code: { lang: 'text', title: 'A vendor line that would not pass', lines: [
        'FB65  Supplier 1000234   Amount 107.00   Bal. 107.00',
        'Payment tab   Inv. Ref. 1900000401 / 2026 / 1',
        '              Part. bank   greyed out',
        'I  The vendor line needs a partner bank type.',
        'Item  6100100  H Credit  107.00  101010   green tick',
        'S  Item 001 must be corrected (F5A049)',
        '   Simulate stays shut. Item 001 is the vendor line',
        'Second attempt: partner 2000118, vendor role',
        '              the same popup; Part. bank accepts F4',
        'Not proven: why the first vendor has no value list'
      ] },
      result: { title: 'Four message types, four reactions', head: ['Type', 'What it is', 'What I do'], rows: [
        ['S', 'Success or status, green', 'carry on'],
        ['W', 'Warning, yellow', 'read it to the end, decide, then Enter'],
        ['E', 'Error, red', 'fix that field, then Enter'],
        ['I', 'Information, a popup', 'read it, then confirm']
      ], note: 'Information does not stop work, so I confirmed it and kept typing. I treated it as noise. That was the mistake.' }
    }
  ]
});
