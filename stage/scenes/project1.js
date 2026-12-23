/* Scenario stage · project1.html · worlds "commerce" + "ledger", movers kit.
   A procure-to-pay plant in two rows. Back row, left to right: requisition,
   approval, vendor, receiving dock, goods receipt. A robot arm carries the
   goods across the aisle to the front row, which runs back: storage, stock
   balance, 3-way match, payment, ledger (the hub). A second arm hands a
   vendor invoice straight to the match desk.
   Rules, thresholds, test cases, defects and results below are on the page.
   "Damaged carton returned" is a concept case of the same rules and shows no
   measurement. */
CKStage.define('project1', {
  world: ['commerce', 'ledger'],
  hub: 'erp',
  tags: 'P',
  levels: ['Requisition', 'Approval', 'Order', 'Receipt', 'Match', 'Ledger'],
  camera: { yaw: .56, pitch: .56, phone: { pitch: .62 } },
  stations: [
    { id: 'pr', part: 'ledger:console', at: [-4.8, -1.65], opt: { name: 'PR' }, label: 'Requisition', sub: 'Purchase Requisition › Create',
      about: 'Procurement › Purchase Requisition › Create. A PR cannot be saved without a complete, valid account assignment.' },
    { id: 'appr', part: 'approve', at: [-2.4, -1.65], opt: { label: 'FD-P1-01', levels: ['DEPT HEAD', 'DIRECTOR'] }, label: 'Approval', sub: 'Workflow Authorization',
      about: 'Rule FD-P1-01. Up to ฿50,000 the Dept Head can release. Above it the Director must approve, after level 1.' },
    { id: 'sup', part: 'kiosk', at: [0, -1.65], opt: { label: 'VENDOR' }, label: 'Vendor', sub: 'PO out · invoice in',
      about: 'Procurement › Purchase Order › Create. A PO cannot be sent to a vendor until its approval route is complete.' },
    { id: 'dock', part: 'dock', at: [2.4, -1.65], opt: { label: 'RECEIVING', sign: 'BAY 01' }, label: 'Receiving dock', sub: 'delivery against the open PO',
      about: 'The Warehouse role opens the Goods Receipt screen against the open PO and confirms lines, ordered quantity and storage location.' },
    { id: 'gate', part: 'gate', at: [4.8, -1.65], opt: { label: 'GR' }, label: 'Goods receipt', sub: 'Inventory › Goods Receipt',
      about: 'Posting a receipt debits the inventory GL and credits receipt/invoice clearing. A receipt that cannot derive a GL account is hard-stopped.' },
    { id: 'rack', part: 'rack', at: [4.8, 1.65], flip: true, opt: { label: 'STORAGE' }, label: 'Storage', sub: 'unrestricted stock',
      about: 'About 180 uniform SKUs and 40 textbook titles. Item master: category, class, then size or subject, each with its planning class.' },
    { id: 'stock', part: 'stock', at: [2.4, 1.65], flip: true, opt: { label: 'ON-HAND' }, label: 'Stock balance', sub: 'Stock Balance · Reorder Report',
      about: 'Reorder fires when on-hand is under the reorder point. Reorder point = lead-time demand + safety stock, at a 97% service level.' },
    { id: 'match', part: 'match', at: [0, 1.65], flip: true, opt: { label: '3-WAY' }, label: '3-way match', sub: 'Procurement › Invoice Matching',
      about: 'PO price × receipt qty × invoice qty and price. Within tolerance it posts. Outside it, the invoice lands on a human worklist.' },
    { id: 'bank', part: 'bank', at: [-2.4, 1.65], flip: true, opt: { label: 'PAY' }, label: 'Payment', sub: 'pays only after the match',
      about: 'Nothing pays out unless PO, receipt and invoice agree on both quantity and price within tolerance.' },
    { id: 'erp', part: 'ledger:table', at: [-4.8, 1.65], flip: true, opt: { name: 'LEDGER', rows: 5 }, label: 'Ledger', sub: 'one source of truth',
      about: 'Inventory GL, receipt/invoice clearing and AP liability in one configured system. Power BI reads the KPIs back from it.' }
  ],
  tracks: [
    { id: 'buy', kind: 'belt', via: ['pr', 'appr', 'sup', 'dock', 'gate'] },
    { id: 'putaway', kind: 'arm', via: ['gate', 'rack'], opt: { side: -1, turn: 1.5708, grip: .5 } },
    { id: 'settle', kind: 'belt', via: ['rack', 'stock', 'match', 'bank', 'erp'] },
    { id: 'invoice', kind: 'arm', via: ['sup', 'match'], opt: { side: -1, turn: 1.5708, grip: .4 } },
    /* the receipt document is relayed to the match desk; the goods themselves go to the rack */
    { id: 'grdoc', kind: 'air', via: ['gate', 'match'] }
  ],
  scenarios: [
    {
      id: 'buy', name: 'Purchase under ฿50K',
      blurb: 'The normal run: one approval, one receipt, one clean 3-way match.',
      token: { part: 'po', label: 'PR to PO', opt: { state: 'open' } },
      stream: { count: 1 },
      steps: [
        { at: 'pr', act: 'type', level: 0, code: [2, 3], say: 'A requisition is created. Cost centre and account assignment are mandatory on save.' },
        { at: 'appr', act: 'level1', level: 1, code: [4, 4], say: 'The total is under ฿50,000: rule FD-P1-01 lets the Dept Head release it.' },
        { at: 'sup', act: 'send', level: 2, code: [6, 6], say: 'The approval route is complete, so the purchase order goes to the vendor.' },
        { at: 'dock', act: 'receive', level: 3, code: [7, 7], say: 'The truck docks. Warehouse opens the Goods Receipt screen against the open PO.',
          emit: [{ token: 'invoice', to: 'match', kind: 'air', label: 'Vendor invoice' }] },
        { at: 'gate', act: 'scan', level: 3, code: [8, 9], set: { state: 'posted' }, say: 'The receipt posts: inventory GL debit, receipt/invoice clearing credit.',
          emit: [{ token: 'carton', to: 'rack', kind: 'air', label: 'to stock' }] },
        { at: 'match', act: 'match', level: 4, code: [10, 12], say: 'PO price × receipt qty × invoice qty and price: within tolerance, auto-post.' },
        { at: 'bank', act: 'pay', level: 4, code: [12, 12], say: 'Nothing pays out unless the three agree. This one pays.',
          emit: [{ token: 'coin', to: 'erp', kind: 'air', label: 'AP' }] },
        { at: 'erp', act: 'write', level: 5, code: [13, 14], set: { state: 'cleared' }, say: 'In the ledger, receipt/invoice clearing nets to zero. The AP liability was raised.' }
      ],
      code: { lang: 'text', title: 'FD-P1 · approval and posting rules', lines: [
        '// FD-P1-01 · Workflow Authorization · 2-level PR approval',
        'ON purchase_requisition.submit:',
        '  total = SUM(pr.line_items.amount)',
        '  IF total <= 50,000  -> approver in { Dept Head, Director }',
        '  ELSE                -> approver = Director only',
        'Procurement > Purchase Order > Create',
        'Inventory > Goods Receipt',
        '  post: inventory GL (debit)',
        '        receipt/invoice clearing (credit)',
        'Procurement > Invoice Matching',
        '  3-way: PO price x receipt qty x invoice qty/price',
        '  qty + price both within tolerance -> auto-post',
        '  receipt/invoice clearing nets to zero',
        '  AP liability is raised'
      ] },
      result: { title: 'The P2P cycle as configured', head: ['Step', 'Module › function', 'Outcome'], rows: [
        ['Requisition', 'Purchase Requisition › Create', 'saved'],
        ['Approval', 'Workflow Authorization', 'Dept Head'],
        ['Receipt', 'Inventory › Goods Receipt', 'posted'],
        ['Invoice', 'Procurement › Invoice Matching', 'auto-post']
      ], note: 'Every order passes the approval rule: unauthorised POs went from 30% to 0% after go-live.' }
    },
    {
      id: 'director', name: 'Equipment PR over ฿50K',
      blurb: 'An equipment line lifts the total past the threshold. Two levels must approve.',
      token: { part: 'po', label: 'PR · Equipment', opt: { word: 'PR', state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['pr', 'appr', 'sup'], yaw: .3, pitch: .5, fit: .9 },
      steps: [
        { at: 'pr', act: 'type', level: 0, code: [5, 7], say: 'An Equipment line is added. Capital items are value-routed, not demand-planned.' },
        { at: 'appr', act: 'level1', level: 1, code: [2, 4], say: 'Level 1: the Dept Head approves first. Approval is sequential.' },
        { at: 'appr', act: 'level2', level: 1, code: [3, 8], set: { state: 'posted' }, say: 'Over ฿50,000 a Dept Head alone is blocked. The Director approves at level 2.' },
        { at: 'sup', act: 'send', level: 2, code: [9, 11], say: 'Only a fully approved route releases the purchase order to the vendor.' }
      ],
      code: { lang: 'config', title: 'Approval matrix · FD-P1-01', lines: [
        '// Approval Matrix (Workflow Authorization)',
        'Level 1:   Dept Head    <= THB 50,000',
        'Level 2:   Director     >  THB 50,000',
        'Approval:  Sequential, L1 approves before L2',
        '// FD-P1-01',
        'IF total <= 50,000  -> approver in { Dept Head, Director }',
        'ELSE                -> approver = Director only',
        '                       // block Dept-Head-only approval',
        '// UT-P1-02 · assurance',
        'no PO above 50K without a recorded director approval',
        'any value change re-evaluates the route from scratch'
      ] },
      result: { title: 'Routing decision · FD-P1-01', head: ['PR total', 'Required approver', 'Result'], rows: [
        ['≤ ฿50,000', 'Dept Head (L1)', 'single-level approval'],
        ['> ฿50,000', 'Dept Head, then Director', 'two levels, in sequence'],
        ['edited above ฿50K', 'route evaluated again', 'earlier approvals reset']
      ], note: 'DEF-P1-02 closed the gap: an amount edited above ฿50K re-triggers director approval.' }
    },
    {
      id: 'reorder', name: 'Stock under reorder point',
      blurb: 'PE Shirt XS falls under its reorder point of 30. The loop refills the shelf.',
      token: { part: 'po', label: 'XS · ROP 30', opt: { word: 'PR', state: 'open' } },
      camera: { yaw: .9, pitch: .6 },
      steps: [
        { at: 'pr', act: 'type', level: 0, code: [10, 12], say: 'Reorder fires when on-hand < ROP. PE Shirt XS is under 30: a requisition is raised.' },
        { at: 'appr', act: 'level1', level: 1, code: [12, 12], say: 'The refill takes the same approval route as any other requisition.' },
        { at: 'sup', act: 'send', level: 2, code: [5, 5], say: 'The PO goes out. Demand is about 3 a week, the lead time about 7 weeks.' },
        { at: 'dock', act: 'receive', level: 3, code: [6, 6], say: 'Over that lead time the expected demand is λ = 21 units. Then the truck docks.' },
        { at: 'gate', act: 'scan', level: 3, code: [7, 7], set: { state: 'posted' }, say: 'Goods receipt posts. Safety stock 9 is the buffer behind a 97% service level.' },
        { at: 'rack', act: 'store', level: 3, code: [11, 11], say: 'Lot-for-lot: what was needed was ordered, and it goes to its bay.' },
        { at: 'stock', act: 'fill', level: 3, code: [8, 8], say: 'On-hand is back above the reorder point: λ 21 + safety stock 9 = 30.' }
      ],
      code: { lang: 'text', title: 'Reorder point · worked example', lines: [
        '// service level 97% -> Z = 1.88',
        'Poisson (low-volume, lambda < 25):',
        '  SS  = ceil(Z * sqrt(lambda))',
        '  ROP = lambda + SS',
        'PE Shirt XS: ~3 /wk, lead time ~7 wk',
        '  lambda = 21',
        '  SS  = ceil(1.88 * sqrt(21)) = 9',
        '  ROP = 30',
        '// Inventory Planning Parameters',
        'Planning Type:  Reorder Point Planning',
        'Lot Sizing:     Lot-for-lot',
        'Reorder Point:  trigger for auto-replenishment'
      ] },
      result: { title: 'Reorder points entered per SKU', head: ['SKU', 'Model', 'Safety stock', 'Reorder point'], rows: [
        ['PE Shirt · XS', 'Poisson', '9', '30'],
        ['PE Shirt · M', 'Normal-Z', '17', '95'],
        ['PE Shirt · XXL', 'Poisson', '9', '30']
      ], note: 'Uniform stockouts moved from 22% of intake seasons to 3% after go-live.' }
    },
    {
      id: 'short', name: 'Short delivery: 100 of 120',
      blurb: 'PO-2024-0117 orders 120 units. The truck brings 100. The rest follows later.',
      token: { part: 'carton', label: '100 of 120', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['dock', 'gate', 'rack', 'stock'], yaw: -.5, pitch: .55, fit: 1 },
      steps: [
        { at: 'dock', act: 'receive', level: 3, code: [2, 3], say: 'PO-2024-0117: ordered quantity 120. The delivery brings 100.' },
        { at: 'gate', act: 'partial', level: 3, code: [4, 8], say: 'Received qty = 100 is entered. A partial receipt posts to the open period.',
          emit: [{ token: 'po', to: 'match', kind: 'air', label: 'GR · 100' }] },
        { at: 'rack', act: 'store', level: 3, code: [6, 6], set: { state: 'posted' }, say: '100 units go to unrestricted stock. No batch or serial is needed for this item.' },
        { at: 'stock', act: 'fill', level: 3, code: [9, 11], say: 'On-hand rises by 100. A second receipt must bring the remaining 20.' }
      ],
      code: { lang: 'text', title: 'UT-P1-04 · Goods Receipt posting', lines: [
        'UT-P1-04 · manual procedure, role Warehouse',
        ' 1  open Goods Receipt against PO-2024-0117',
        ' 2  confirm lines, ordered qty 120, storage location',
        ' 3  enter received qty = 100 (partial delivery)',
        ' 4  attach delivery note, posting date in open period',
        ' 5  stock type unrestricted, no batch / serial',
        ' 6  post the receipt, capture the document number',
        ' 7  inventory GL (debit), clearing (credit) generated',
        'C1  split delivery: second receipt for remaining 20',
        '    running clearing balance reconciles across both',
        'UT-P1-05  qty variance -> match to received, not ordered'
      ] },
      result: { title: 'Split delivery', head: ['Document', 'Quantity', 'What it does'], rows: [
        ['First receipt', '100', 'posts, PO line stays open'],
        ['Second receipt', '20', 'completes the 120'],
        ['Vendor invoice', '100', 'matched to received, not ordered']
      ], note: 'The running receipt/invoice clearing balance must reconcile across both receipts.' }
    },
    {
      id: 'over', name: 'Over-delivery: 125 of 120',
      blurb: 'Five units too many. The tolerance key decides, never a silent posting.',
      token: { part: 'po', label: 'PO · 120 units', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['sup', 'dock', 'gate', 'match', 'rack'], yaw: .42, pitch: .58, fit: .95 },
      steps: [
        { at: 'sup', act: 'send', level: 2, code: [1, 2], say: 'The purchase order asks the vendor for 120 units.' },
        { at: 'dock', act: 'receive', level: 3, code: [3, 3], say: 'The truck docks with 125 units on board.' },
        { at: 'gate', act: 'block', level: 3, code: [4, 6], set: { state: 'error' }, say: '125 of 120 is beyond the tolerance key: blocked or warned, never posted silently.' },
        { at: 'match', act: 'park', level: 4, code: [7, 9], say: 'With no receipt posted, an invoice for it would be parked, not posted.' }
      ],
      code: { lang: 'text', title: 'UT-P1-04 · condition C2', lines: [
        'PO line',
        '  ordered qty        120 units',
        '  delivered          125 units',
        'C2  over-delivery beyond tolerance (125 of 120)',
        '    must be blocked or warned per the tolerance key',
        '    never posted silently',
        'UT-P1-05 · Invoice Matching',
        '  qty variance           -> match to received, not ordered',
        '  invoice before receipt -> parked, not posted'
      ] },
      result: { title: 'Tolerance on quantity', head: ['Delivery against 120', 'Goods receipt'], rows: [
        ['100, partial', 'posts, line stays open'],
        ['120', 'posts'],
        ['125, beyond tolerance', 'blocked or warned']
      ], note: 'The 3-way match holds quantity and price within the configured tolerance key.' }
    },
    {
      id: 'variance', name: 'Price variance over 5%',
      blurb: 'The invoice price is 7% above the PO price. The match desk blocks it.',
      token: { part: 'invoice', label: 'Invoice +7%', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['sup', 'match', 'bank', 'erp'], yaw: -.35, pitch: .6, fit: .9 },
      steps: [
        { at: 'sup', act: 'issue', level: 2, code: [1, 2], say: 'The vendor invoice arrives. Its unit price is 7% above the PO price.' },
        { at: 'match', act: 'mismatch', level: 4, code: [3, 3], set: { state: 'error' }, say: 'Quantity agrees, price does not: 7% is over the 5% tolerance.' },
        { at: 'bank', act: 'hold', level: 4, code: [10, 11], say: 'A price-variance block. Nothing pays out.' },
        { at: 'erp', act: 'miss', level: 5, code: [11, 12], say: 'The invoice is routed to the buyer worklist instead of posting.' }
      ],
      code: { lang: 'text', title: 'UT-P1-05 · DEF-P1-03', lines: [
        'UT-P1-05 · Invoice Matching · 3-way match',
        '  qty + price both within tolerance -> auto-post',
        '  price variance > 5%  -> block + route to buyer',
        '  qty variance         -> match to received',
        '  duplicate invoice number, same vendor -> blocked',
        'DEF-P1-03 · severity MED',
        '  symptom:  7% unit-price variance auto-posted',
        '  cause:    tolerance key upper limit too wide (10%)',
        '  fix:      price tolerance tightened to 5%',
        '            over-tolerance invoices -> buyer worklist',
        '  days:     2',
        '  retest:   PASS'
      ] },
      result: { title: 'Price tolerance', head: ['Invoice vs PO price', 'Tolerance key', 'Verdict'], rows: [
        ['within 5%', '5%', 'auto-post'],
        ['7% over', '5%', 'block, to the buyer'],
        ['7% over, before the fix', '10%', 'auto-posted (the defect)']
      ], note: 'Everything outside tolerance lands on a human worklist. Fixed in 2 days, retest clean.' }
    },
    {
      id: 'nogl', name: 'Receipt with no GL account',
      blurb: 'An IT-asset item has no account determination. No silent failure allowed.',
      token: { part: 'pallet', label: 'IT asset', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['dock', 'gate', 'rack', 'stock'], yaw: -.45, pitch: .56, fit: 1 },
      steps: [
        { at: 'dock', act: 'receive', level: 3, code: [8, 10], say: 'An IT-asset item arrives against its PO.' },
        { at: 'gate', act: 'block', level: 3, code: [2, 5], set: { state: 'error' }, say: 'The GL lookup for that category is empty. Posting is blocked with an error.' },
        { at: 'gate', act: 'scan', level: 3, code: [6, 7], set: { state: 'posted' }, say: 'Config fix: category IT Asset maps to GL 160000. The receipt posts.',
          emit: [{ token: 'coin', to: 'erp', kind: 'air', label: 'GL 160000' }] },
        { at: 'rack', act: 'store', level: 3, code: [11, 12], say: 'The item is put away. UT-P1-04 passes in cycle 2, after the fix.' }
      ],
      code: { lang: 'text', title: 'FD-P1-02 · DEF-P1-01', lines: [
        '// FD-P1-02 · Goods-Receipt GL mapping fix',
        'ON goods_receipt.post:',
        '  gl = lookup(GL_determination, item.category)',
        '  IF gl is empty -> block posting;',
        '                    "account determination missing"',
        '// resolution (config):',
        "  map category 'IT Asset' -> GL 160000",
        'DEF-P1-01 · severity HIGH · go-live blocker',
        '  symptom: receipt silently failed to post',
        '           no error, no receipt document',
        '  fix:     mapping + hard-stop error when missing',
        '  retest:  PASS, cycle 2'
      ] },
      result: { title: 'DEF-P1-01 · before and after', head: ['', 'UAT cycle 1', 'After the fix'], rows: [
        ['IT-asset receipt', 'no error, no document', 'posts to GL 160000'],
        ['Missing determination', 'silently skipped', 'hard-stop error'],
        ['UT-P1-04', 'defect found', 'PASS, cycle 2']
      ], note: 'A go-live blocker caught in UAT and fixed in 2 days. Go-Live stayed on the intake date.' }
    },
    {
      id: 'early', name: 'Invoice before receipt',
      blurb: 'The invoice arrives first. It waits at the match desk until the goods are in.',
      token: { part: 'invoice', label: 'Vendor invoice', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['sup', 'match', 'bank', 'erp'], yaw: .7, pitch: .55, fit: .9 },
      steps: [
        { at: 'sup', act: 'issue', level: 2, code: [2, 2], say: 'The vendor invoice arrives before the goods.' },
        { at: 'match', act: 'park', level: 4, code: [10, 10], set: { state: 'parked' }, say: 'No goods receipt yet. The invoice is parked, not posted.' },
        { at: 'match', act: 'match', level: 4, code: [3, 5], set: { state: 'posted' }, say: 'The receipt posts. PO, receipt and invoice now agree within tolerance.' },
        { at: 'bank', act: 'pay', level: 4, code: [11, 11], say: 'Only a matched invoice pays out.',
          emit: [{ token: 'coin', to: 'erp', kind: 'air', label: 'AP' }] },
        { at: 'erp', act: 'write', level: 5, code: [6, 8], set: { state: 'cleared' }, say: 'The ledger shows it: clearing nets to zero, the AP liability is raised.' }
      ],
      code: { lang: 'text', title: 'UT-P1-04 · steps 8 to 10', lines: [
        'UT-P1-04 · manual procedure, steps 8 to 10',
        ' 8  open Invoice Matching, enter the vendor invoice',
        ' 9  run the 3-way match',
        '    PO price x receipt qty x invoice qty/price',
        '    confirm within tolerance',
        '10  post the invoice',
        '    receipt/invoice clearing nets to zero',
        '    AP liability is raised',
        'UT-P1-05 · conditions',
        '  invoice before receipt -> parked, not posted',
        '  qty + price both within tolerance -> auto-post'
      ] },
      result: { title: 'One invoice, three moments', head: ['Moment', 'Goods receipt', 'Invoice'], rows: [
        ['Invoice arrives', 'none yet', 'parked'],
        ['Receipt posts', 'posted', 'matched, auto-post'],
        ['After posting', 'clearing at zero', 'AP liability raised']
      ], note: 'Nothing pays out unless PO, receipt and invoice agree on both quantity and price.' }
    },
    {
      id: 'damaged', name: 'Damaged carton returned',
      blurb: 'Concept case: a carton arrives crushed. No receipt, no match, no payment.',
      token: { part: 'po', label: 'PO · open', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: -.2, pitch: .62 },
      steps: [
        { at: 'sup', act: 'send', level: 2, code: [1, 1], say: 'The purchase order is with the vendor. A delivery is on its way.' },
        { at: 'dock', act: 'refuse', level: 3, code: [2, 3], set: { state: 'error' }, say: 'One carton arrives crushed. It goes back on the truck.' },
        { at: 'gate', act: 'block', level: 3, code: [2, 3], say: 'Nothing is counted in for it. No goods receipt posts.' },
        { at: 'match', act: 'park', level: 4, code: [4, 5], say: 'An invoice for it would find no receipt: parked, not posted.' },
        { at: 'bank', act: 'hold', level: 4, code: [6, 7], say: 'So nothing pays out. The PO line stays open.' }
      ],
      code: { lang: 'text', title: 'Concept case · the page\'s rules', lines: [
        '// concept case: the same rules, no project figures',
        'Goods receipt',
        '  posts only what is received and accepted',
        'Invoice Matching · UT-P1-05',
        '  invoice before receipt -> parked, not posted',
        '  nothing pays out unless PO, receipt and invoice',
        '  agree on quantity and price within tolerance',
        'Vendor Scorecard',
        '  score = on-time 35% · quality 30%',
        '          price 20% · lead-time 15%',
        '  recomputes on each closed receipt'
      ] },
      result: { title: 'Concept case · no measurement', head: ['Station', 'What happens'], rows: [
        ['Receiving dock', 'carton refused'],
        ['Goods receipt', 'none posted'],
        ['3-way match', 'invoice parked'],
        ['Payment', 'held']
      ], note: 'A concept situation played with the page\'s rules. It shows no figure from the project.' }
    },
    {
      id: 'count', name: 'Size-mix report',
      blurb: 'FD-P1-03 holds on-hand against the statistical target, SKU by SKU.',
      token: { part: 'po', label: 'Size-mix', opt: { word: 'RPT' } },
      camera: { at: ['rack', 'stock', 'match', 'bank', 'erp'], yaw: -.6, pitch: .52, fit: .95 },
      steps: [
        { at: 'rack', act: 'count', level: 3, code: [2, 2], say: 'For each SKU the report reads the on-hand quantity.' },
        { at: 'stock', act: 'drop', level: 3, code: [3, 3], set: { state: 'error' }, say: 'On-hand under safety stock: the SKU is flagged STOCKOUT.' },
        { at: 'stock', act: 'over', level: 3, code: [4, 4], set: { state: 'open' }, say: 'On-hand above target × 1.2: the SKU is flagged OVERSTOCK.' },
        { at: 'stock', act: 'count', level: 3, code: [5, 5], set: { state: 'posted' }, say: 'Anything in between is OK.' },
        { at: 'erp', act: 'scan', level: 5, code: [6, 11], say: 'The report lists every SKU with its status, read from the one master data.' }
      ],
      code: { lang: 'text', title: 'FD-P1-03 · Size-Mix report', lines: [
        '// FD-P1-03 · Report · Size-Mix vs statistical target',
        'FOR EACH sku:',
        '  IF on_hand < safety_stock        -> STOCKOUT',
        '  ELSE IF on_hand > target x 1.2   -> OVERSTOCK',
        '  ELSE                             -> OK',
        '// planning classes behind the targets',
        'Poisson       low-volume SKUs: XS / XXL sizes',
        'Normal-Z      mid / high-volume sizes',
        'Modified EOQ  textbooks (~40 titles)',
        '// master data',
        '~180 material records · 4 x 6 uniform variants'
      ] },
      result: { title: 'Status rule · FD-P1-03', head: ['Condition', 'Status'], rows: [
        ['on_hand < safety_stock', 'STOCKOUT'],
        ['on_hand > target × 1.2', 'OVERSTOCK'],
        ['otherwise', 'OK']
      ], note: 'Planning parameters come from statistical models, not intuition: the root cause the project fixed.' }
    }
  ]
});
