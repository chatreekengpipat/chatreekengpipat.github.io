/* Scenario stage · information-map.html · world "enterprise" (planning table, information
   vaults, thread) with machines from "ledger" and "taxline", movers kit (two arms).
   Two lanes on the table: order to cash at the back, procure to stock in front. Both meet
   at the Journal Entry (the hub), which is classified to a GL Account. Every concept, SAP
   object, cardinality and verb below is on the page; nothing is added. Illustrative
   reference model, not a client assessment. */
CKStage.define('information-map', {
  world: ['enterprise', 'ledger', 'taxline'],
  hub: 'je',
  tags: 'C',
  levels: ['Master data', 'Transactional', 'Financial', 'Ledger'],
  camera: { yaw: .5, pitch: .64, phone: { pitch: .7 } },
  stations: [
    { id: 'cust', part: 'enterprise:vault', at: [-4.6, -1.7], opt: { label: 'BUT000', cell: 5 }, label: 'Customer', sub: 'BUT000 · KNA1',
      about: 'A person or organisation the business sells to and bills. In S/4HANA a customer is a role on the central Business Partner.' },
    { id: 'so', part: 'ledger:table', at: [-2.3, -1.7], opt: { name: 'VBAK', rows: 5 }, label: 'Sales Order', sub: 'VBAK · VBAP',
      about: 'A confirmed customer request for products at agreed prices: the commitment that drives fulfilment and billing.' },
    { id: 'bill', part: 'ledger:exploder', at: [0, -1.7], opt: { name: 'VBRK', tags: ['BSID', 'BSET', 'BSEG'] }, label: 'Billing Doc', sub: 'VBRK · VBRP',
      about: 'The invoice raised to a customer for delivered goods or services: the event that turns fulfilment into a receivable.' },
    { id: 'ar', part: 'taxline:clamp', at: [2.3, -1.7], opt: { label: 'BSID' }, label: 'AR Open Item', sub: 'BSID · BSAD · REGUH',
      about: 'An unpaid customer line: what a customer owes until it is cleared. A Payment clears it, REGUH · BSEG clearing.' },
    { id: 'ven', part: 'enterprise:vault', at: [-4.6, 1.7], opt: { label: 'LFA1', cell: 4 }, label: 'Vendor', sub: 'BUT000 · LFA1',
      about: 'A supplier the business buys from and pays. Like the customer, a supplier role on the Business Partner.' },
    { id: 'po', part: 'ledger:table', at: [-2.3, 1.7], opt: { name: 'EKKO', rows: 4 }, label: 'Purchase Order', sub: 'EKKO · EKPO',
      about: 'A formal order to a vendor for goods or services at agreed terms: the control point for spend and receiving.' },
    { id: 'gm', part: 'taxline:gears', at: [0, 1.7], opt: { label: 'MSEG' }, label: 'Goods Movement', sub: 'MKPF · MSEG',
      about: 'A recorded change in stock: a receipt, issue or transfer. It both moves inventory and triggers a valuation posting.' },
    { id: 'je', part: 'taxline:balance', at: [2.3, 1.7], opt: { label: 'ACDOCA' }, label: 'Journal Entry', sub: 'ACDOCA · BKPF · BSEG',
      about: 'A balanced accounting document: debits equal credits. In S/4HANA every posting is a line in the Universal Journal (ACDOCA).' },
    { id: 'gl', part: 'ledger:cabinet', at: [4.7, 0], opt: { name: 'SKA1', drawer: 3, drawer2: 10 }, label: 'GL Account', sub: 'SKA1 · SKB1 · CSKS',
      about: 'A classification bucket in the general ledger. Every posting lands on one. A Cost Center (CSKS) carries cost in controlling.' }
  ],
  tracks: [
    { id: 'o2c', kind: 'thread', via: ['cust', 'so', 'bill', 'ar'] },
    { id: 'p2p', kind: 'thread', via: ['ven', 'po', 'gm', 'je'] },
    { id: 'post', kind: 'arm', via: ['ar', 'je'], opt: { side: -1 } },
    { id: 'class', kind: 'arm', via: ['je', 'gl'], opt: { side: -1 } }
  ],
  scenarios: [
    {
      id: 'o2c', name: 'Order to cash',
      blurb: 'Customer, order, invoice, journal entry: four concepts, one line in the ledger.',
      token: { part: 'cube', label: 'Customer', opt: { state: 'open' } },
      steps: [
        { at: 'cust', act: 'fetch', level: 0, code: [1, 2], say: 'Customer is a role on the Business Partner: BUT000 · KNA1.' },
        { at: 'so', act: 'write', level: 1, code: [3, 4], say: 'The customer places Sales Orders, VBAK · VBAP. One customer, many orders: 1:N.' },
        { at: 'bill', act: 'open', level: 1, code: [5, 7], say: 'Each order is billed as a Billing Document, VBRK · VBRP. It bears its Tax Items.',
          emit: [{ token: 'taxline:taxline', to: 'gl', kind: 'air', label: 'BSET' }] },
        { at: 'je', act: 'weigh', level: 2, code: [8, 9], set: { state: 'linked' }, say: 'The billing posts to a Journal Entry in ACDOCA. Debits equal credits.' },
        { at: 'gl', act: 'seek', level: 3, code: [9, 10], say: 'Each line is classified to a GL Account, SKA1 · SKB1: many lines, one account, N:1.' }
      ],
      code: { lang: 'text', title: 'Information map · order to cash', lines: [
        'customer       BUT000 · KNA1         master data',
        '  places        sales_order           1:N',
        'sales_order    VBAK · VBAP           transactional',
        '  billed as     billing               1:N',
        'billing        VBRK · VBRP           transactional',
        '  bears         tax_item  BSET        1:N',
        '  posts to      journal_entry         1:N',
        'journal_entry  ACDOCA · BKPF · BSEG  financial',
        '  classified to gl_account            N:1',
        'gl_account     SKA1 · SKB1           master data'
      ] },
      result: { title: 'Realised by', head: ['Concept', 'SAP object', 'Relates to'], rows: [
        ['Customer', 'BUT000 · KNA1', 'places Sales Order 1:N'],
        ['Sales Order', 'VBAK · VBAP', 'billed as Billing 1:N'],
        ['Billing Document', 'VBRK · VBRP', 'posts to Journal Entry 1:N'],
        ['Journal Entry', 'ACDOCA · BKPF · BSEG', 'classified to GL Account N:1']
      ], note: 'Each concept has a home in a capability, moves through Order to Cash, and lands as a row in an SAP object.' }
    },
    {
      id: 'clear', name: 'Open item, then cleared',
      blurb: 'The invoice leaves an AR Open Item; a Payment clears it and posts.',
      token: { part: 'cube', label: 'AR item', opt: { state: 'open' } },
      steps: [
        { at: 'bill', act: 'open', level: 1, code: [1, 2], say: 'The Billing Document creates an AR Open Item: BSID · BSAD, 1:N.' },
        { at: 'ar', act: 'clear', level: 2, code: [3, 5], set: { state: 'cleared' }, say: 'What the customer owes stays open until a Payment clears it: REGUH · BSEG clearing.' },
        { at: 'je', act: 'weigh', level: 2, code: [6, 7], say: 'The Payment posts a Journal Entry too: cash in against a receivable, 1:N.' },
        { at: 'gl', act: 'seek', level: 3, code: [8, 8], say: 'Its lines land on GL Accounts, like every other posting in ACDOCA.' }
      ],
      code: { lang: 'text', title: 'Information map · receivable', lines: [
        'billing        VBRK · VBRP           transactional',
        '  creates       ar_item               1:N',
        'ar_item        BSID · BSAD           financial',
        '  cleared by    payment               1:N',
        '  attributes    Document no. · Customer · Due date',
        'payment        REGUH · BSEG          financial',
        '  posts         journal_entry         1:N',
        'journal_entry  classified to gl_account  N:1'
      ] },
      result: { title: 'The receivable, end to end', head: ['Concept', 'SAP object', 'Relates to'], rows: [
        ['Billing Document', 'VBRK · VBRP', 'creates AR Open Item 1:N'],
        ['AR Open Item', 'BSID · BSAD', 'cleared by Payment 1:N'],
        ['Payment / Clearing', 'REGUH · BSEG', 'posts Journal Entry 1:N']
      ], note: 'An open item is the raw material of collections and aging, until a payment clears it.' }
    },
    {
      id: 'p2p', name: 'Receive against a PO',
      blurb: 'Vendor, purchase order, goods movement: stock moves, and the ledger with it.',
      token: { part: 'cube', label: 'Vendor', opt: { state: 'open' } },
      steps: [
        { at: 'ven', act: 'fetch', level: 0, code: [1, 2], say: 'Vendor is the supplier role on the Business Partner: BUT000 · LFA1.' },
        { at: 'po', act: 'write', level: 1, code: [3, 4], say: 'It supplies against Purchase Orders, EKKO · EKPO: one vendor, many orders, 1:N.' },
        { at: 'gm', act: 'run', level: 1, code: [5, 6], say: 'The PO is received via a Goods Movement, MKPF · MSEG. Stock moves.' },
        { at: 'je', act: 'weigh', level: 2, code: [7, 7], set: { state: 'linked' }, say: 'The same movement triggers a valuation posting: a Journal Entry, 1:N.' },
        { at: 'gl', act: 'seek', level: 3, code: [8, 8], say: 'Its lines are classified to a GL Account, SKA1 · SKB1: N:1.' },
        { at: 'gl', act: 'open2', level: 3, code: [9, 9], say: 'And assigned to a Cost Center, CSKS: where the expense is incurred, N:1.' }
      ],
      code: { lang: 'text', title: 'Information map · procure to stock', lines: [
        'vendor          BUT000 · LFA1        master data',
        '  supplies against purchase_order    1:N',
        'purchase_order  EKKO · EKPO          transactional',
        '  received via   goods_movement      1:N',
        'goods_movement  MKPF · MSEG          transactional',
        '  attributes     Movement type · Plant · Posting date',
        '  posts          journal_entry       1:N',
        'journal_entry   classified to  gl_account   N:1',
        '                assigned to    cost_center  N:1'
      ] },
      result: { title: 'Realised by', head: ['Concept', 'SAP object', 'Relates to'], rows: [
        ['Vendor', 'BUT000 · LFA1', 'supplies against PO 1:N'],
        ['Purchase Order', 'EKKO · EKPO', 'received via Goods Movement 1:N'],
        ['Goods Movement', 'MKPF · MSEG', 'posts Journal Entry 1:N'],
        ['Journal Entry', 'ACDOCA', 'GL Account N:1 · Cost Center N:1']
      ], note: 'A goods movement both moves inventory and triggers a valuation posting.' }
    },
    {
      id: 'links', name: 'One customer, three links',
      blurb: 'Agree what a customer is, load it once, and see what points out of it.',
      token: { part: 'cube', label: 'Customer', opt: { state: 'open' } },
      steps: [
        { at: 'cust', act: 'store', level: 0, code: [1, 2], say: 'A migration loads a Customer only once everyone agrees what a customer is.' },
        { at: 'cust', act: 'relate1', level: 0, code: [3, 3], say: 'Customer places Sales Order: one to many, 1:N.' },
        { at: 'cust', act: 'relate2', level: 0, code: [4, 4], say: 'Customer owes AR Open Item: 1:N.' },
        { at: 'cust', act: 'relate3', level: 0, code: [5, 6], set: { state: 'linked' }, say: 'Customer earns Loyalty Account, a custom points subledger: 1:N.' },
        { at: 'so', act: 'write', level: 1, code: [7, 8], say: 'The first link in use: a Sales Order, VBAK · VBAP, names its Sold-to.' }
      ],
      code: { lang: 'text', title: 'Information map · customer', lines: [
        'customer  BUT000 · KNA1 (Business Partner)',
        '  attributes  Partner ID · Name · Payment terms · Tax number',
        '  places   sales_order   1:N',
        '  owes     ar_item       1:N',
        '  earns    loyalty       1:N',
        'loyalty   Custom (points subledger)',
        'sales_order  VBAK · VBAP',
        '  attributes  Order no. · Sold-to · Item / qty · Net value'
      ] },
      result: { title: 'Relates to · 3', head: ['Card.', 'Verb', 'Concept'], rows: [
        ['1:N', 'places', 'Sales Order'],
        ['1:N', 'owes', 'AR Open Item'],
        ['1:N', 'earns', 'Loyalty Account']
      ], note: 'Owned by Customer Management, moved by Acquire to Onboard: one concept, three relationships.' }
    },
    {
      id: 'close', name: 'Close check: no balance',
      blurb: 'The close asks one question of the model. Here the answer is no.',
      token: { part: 'cube', label: 'Billing', opt: { state: 'open' } },
      stream: { count: 0 },
      steps: [
        { at: 'so', act: 'write', level: 1, code: [1, 1], say: 'A Sales Order, VBAK · VBAP, is billed as a Billing Document.' },
        { at: 'bill', act: 'open', level: 1, code: [2, 3], say: 'The close asks: does every Billing Document post exactly one balanced Journal Entry?' },
        { at: 'je', act: 'tilt', level: 2, code: [4, 5], set: { state: 'error' }, say: 'Not this one: debits do not equal credits. The scale stays down, amber.' },
        { at: 'je', act: 'rest', level: 2, code: [6, 6], say: 'The model turns the close into a concrete question with one concept pair to check.' }
      ],
      code: { lang: 'text', title: 'Information map · close check', lines: [
        'sales_order    billed as  billing        1:N',
        'billing        posts to   journal_entry  1:N',
        'check          one balanced journal_entry per billing',
        'journal_entry  a balanced accounting document',
        '               debits = credits          not met',
        'concept pair   billing -> journal_entry  to reconcile'
      ] },
      result: { title: 'Close check (concept)', head: ['Check', 'Expected', 'Seen'], rows: [
        ['Billing posts a Journal Entry', 'exactly one', 'one'],
        ['Journal Entry balances', 'debits = credits', 'no (sim)']
      ], note: 'Getting the information model right is what lets a close reconcile.' }
    }
  ]
});
