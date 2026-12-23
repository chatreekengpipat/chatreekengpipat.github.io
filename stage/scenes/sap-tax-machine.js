/* Scenario stage · sap-tax-machine.html · worlds "systems" + "taxline" + "ledger", movers kit.
   The review and test loop, not the six stations of the page's own machine:
   another team posts, the tax check reads the ledger view, the result is written.
   A finding goes round the ring (finding, old system, transport, retest) and comes
   back to the check. The tracker stands in the middle and hears every step.
   Every T-code, amount, count and verdict below is on the page; nothing is added. */
CKStage.define('sap-tax-machine', {
  world: ['systems', 'taxline', 'ledger'],
  hub: 'tracker',
  tags: 'T',
  levels: ['Posting', 'Ledger view', 'Tax check', 'Result', 'Finding', 'Tracker'],
  camera: { yaw: .62, pitch: .58 },
  stations: [
    { id: 'post', part: 'tower', at: [-2.4, -1.7], opt: { name: 'POSTING' }, label: 'Posting', sub: 'another team posts',
      about: 'In integration test, other workstreams post the business documents: a goods receipt, a supplier invoice, a billing document, a payment.' },
    { id: 'fb03', part: 'ledger:console', at: [0, -1.7], opt: { name: 'FB03' }, label: 'Ledger view', sub: 'FB03 · ledger 0L',
      about: 'FB03, general ledger view, leading ledger. The entry view hides document splitting and two of the three currencies.' },
    { id: 'read', part: 'taxline:desk', at: [2.4, -1.7], opt: { label: 'TAX CHECK' }, label: 'Tax check', sub: 'read every line',
      about: 'Tax code, withholding type and code, business place, branch code, segment against the real cost object, and all three currency columns.' },
    { id: 'sign', part: 'stamp', at: [4.7, 0], rot: -Math.PI / 2, opt: { name: 'RESULT' }, label: 'Written result', sub: 'verdict · document number',
      about: 'First line: Accounting Document and its number. Then source document, company code, fiscal year. Then the verdict in the agreed wording.' },
    { id: 'defect', part: 'bin', at: [2.4, 1.7], flip: true, opt: { name: 'FINDING' }, label: 'Finding', sub: 'one document · arithmetic',
      about: 'A finding is three answers: what is wrong, what is right, and can I see it. One ticket, one document, one argument.' },
    { id: 'legacy', part: 'vault', at: [0, 1.7], flip: true, opt: { name: 'LEGACY' }, label: 'Old system', sub: 'same behaviour there?',
      about: 'Check the old system first. If the legacy system shows the same wrong behaviour, it is support work, not a project defect.' },
    { id: 'fix', part: 'station', at: [-2.4, 1.7], flip: true, opt: { name: 'TRANSPORT' }, label: 'Transport', sub: 'the fix reaches test',
      about: 'A transport is the package that carries a code change into the test system. A developer owns the code.' },
    { id: 'retest', part: 'bench', at: [-4.7, 0], rot: Math.PI / 2, opt: { checks: 4, failAt: 3 }, label: 'Retest', sub: 'fresh documents',
      about: 'A fix is retested on fresh documents, round by round, and each run keeps its evidence.' },
    { id: 'tracker', part: 'board', at: [-1.2, .1], flip: true, opt: { name: 'TRACKER', rows: 4, cols: 4 }, label: 'Tracker', sub: 'every tax step, one sheet',
      about: 'The tax workstream keeps every one of these steps in one shared tracker. A step still open is nearly always waiting for another team\'s posting.' }
  ],
  tracks: [
    { id: 'open', kind: 'arm', via: ['post', 'fb03'] },
    { id: 'view', kind: 'ledger:rail', via: ['fb03', 'read'] },
    { id: 'write', kind: 'arm', via: ['read', 'sign'] },
    { id: 'close', kind: 'amr', via: ['sign', [3.7, .1], 'tracker'], opt: { speed: 1.6, inset: .75 } },
    { id: 'raise', kind: 'rail', via: ['sign', [4.7, 1.7], 'defect'] },
    { id: 'work', kind: 'belt', via: ['defect', 'legacy', 'fix'] },
    { id: 'tofix', kind: 'rail', via: ['fix', [-4.7, 1.7], 'retest'] },
    { id: 'again', kind: 'rail', via: ['retest', [-4.7, -1.7], 'post'] }
  ],
  scenarios: [
    {
      id: 'clean', name: 'Clean Thai invoice',
      blurb: 'A vendor invoice with code V7: four moves, one written result.',
      token: { part: 'taxline:doc', label: 'Vendor invoice', opt: { state: 'open' } },
      camera: { yaw: .7, pitch: .64 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Another team posts a vendor invoice: 100,000.00 plus 7,000.00 input VAT.' },
        { at: 'fb03', act: 'type', level: 1, code: [1, 2], say: 'Start from the source document, not from a number someone typed into chat.' },
        { at: 'fb03', act: 'run', level: 1, code: [2, 3], say: 'FB03, general ledger view, ledger 0L: document 1900000412, TH01, 2026.' },
        { at: 'read', act: 'inspect', level: 2, code: [4, 9], say: 'V7 on base and tax line, business place 0001, SEG-A. Each currency sums to 0.00.' },
        { at: 'sign', act: 'approve', level: 3, code: [10, 14], say: 'First line: Accounting Document 1900000412. Then the verdict, read back.' },
        { at: 'tracker', act: 'done', level: 5, code: [15, 15], say: 'The tax step closes in the shared tracker. The accounting check comes next.' }
      ],
      code: { lang: 'text', title: 'FB03 · general ledger view', lines: [
        'Start from the source document, then find the FI document',
        'FB03  1900000412  TH01  2026',
        'General Ledger View   ledger 0L   currency THB',
        'Itm PK G/L      Amount       Tx  BusPl  Segment',
        '1   31 2100100  107,000.00-      0001   SEG-A',
        '2   40 6100100  100,000.00   V7  0001   SEG-A',
        '3   40 1540100    7,000.00   V7  0001   SEG-A',
        'LC2  2,931.51-   2,739.73   191.78   sum 0.00',
        'LC3  2,937.94-   2,745.74   192.20   sum 0.00',
        'Result',
        '  Accounting Document 1900000412',
        '  source document, company code TH01, fiscal year 2026',
        '  All line items have correct TAX parameters,',
        '  as expected result.',
        'Tracker  tax step closed'
      ] },
      result: { title: 'What the check reads', head: ['Field', 'On the document', 'Verdict'], rows: [
        ['Tax code', 'V7 on base and tax line', 'correct'],
        ['Base times rate', '100,000.00 x 7% = 7,000.00', 'correct'],
        ['Business place', '0001 on every line', 'correct'],
        ['Segment', 'SEG-A on every line', 'correct'],
        ['LC1, LC2, LC3', 'each column sums to 0.00', 'correct']
      ], note: 'The result carries its document number. The script moves on to the accounting check.' }
    },
    {
      id: 'goods', name: 'Goods receipt, no tax',
      blurb: 'Nothing in the tax tables. Segment and currencies still have to be right.',
      token: { part: 'crate', label: 'Goods receipt' },
      camera: { at: ['post', 'fb03', 'read', 'sign', 'tracker'], yaw: .95, pitch: .5 },
      steps: [
        { at: 'post', act: 'receive', level: 0, code: [11, 12], say: 'Another team posts a goods receipt. The script stops for the tax check.' },
        { at: 'fb03', act: 'run', level: 1, code: [1, 3], say: 'Pattern one: no tax, no withholding. Nothing lands in the tax tables.' },
        { at: 'read', act: 'inspect', level: 2, code: [4, 4], say: 'The check is shorter, not skipped: segment and currencies still have to be right.' },
        { at: 'sign', act: 'approve', level: 3, code: [11, 12], say: 'The result names the accounting document first, as on every posting.' },
        { at: 'tracker', act: 'move', level: 5, code: [1, 10], say: 'One more step closed. The shape told what to expect before the document opened.' }
      ],
      code: { lang: 'text', title: 'Three document patterns', lines: [
        'Pattern 1  no tax, no withholding',
        '  goods receipt, goods issue, plain payment',
        '  tax tables: nothing',
        '  still checked: segment, currencies',
        'Pattern 2  tax code, maybe withholding data',
        '  supplier invoice, customer billing',
        '  the full check',
        'Pattern 3  a payment where tax moves',
        '  withholding at payment, deferred tax transfer',
        '  tax on a document that has no invoice lines',
        'After each posting the script stops for three checks:',
        '  joint venture, then tax, then accounting'
      ] },
      result: { title: 'Pattern 1', head: ['Check', 'Expected'], rows: [
        ['Tax tables', 'nothing'],
        ['Segment', 'still has to be right'],
        ['Currencies', 'still have to be right']
      ], note: 'The shape of a posting tells what to expect before the document is opened.' }
    },
    {
      id: 'pay', name: 'Tax moves at payment',
      blurb: 'Withholding 3% deducted at payment: tax on a document with no invoice lines.',
      token: { part: 'coin', label: 'F-53 payment' },
      stream: { count: 1 },
      camera: { at: ['post', 'fb03', 'read', 'sign'], yaw: .35, pitch: .52, fit: .92 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 3], say: 'The vendor carries a PND53 type that deducts at payment. The code holds 3%.' },
        { at: 'post', act: 'send', level: 0, code: [4, 7], say: 'F-53 pays one invoice alone: vendor 107,000.00, bank 104,000.00, tax 3,000.00.' },
        { at: 'fb03', act: 'run', level: 1, code: [8, 8], say: 'Pattern three: the tax sits on the payment document, not on the invoice.' },
        { at: 'read', act: 'inspect', level: 2, code: [9, 10], set: { state: 'cleared' }, say: 'Type and code sit behind the vendor line. Base 100,000.00, tax 3,000.00.' },
        { at: 'sign', act: 'approve', level: 3, code: [4, 4], say: 'Paid alone, so the tax is verified per document. The result is written.' },
        { at: 'tracker', act: 'done', level: 5, code: [11, 11], say: 'The step closes. The withholding report lists the payment under PND53.' }
      ],
      code: { lang: 'posting', title: 'Thai vendor · WHT 3%', lines: [
        'Vendor master   PND53 withholding type, deducts at payment',
        'Withholding code holds the rate   3%',
        'Invoice   expense 100,000.00   input VAT 7,000.00',
        'F-53  pay each invoice alone, not the payment run',
        '  vendor                 107,000.00',
        '  bank                   104,000.00',
        '  withholding payable      3,000.00',
        'Tax appears on the payment document',
        'FB03  Withholding Tax: type and code behind the vendor line',
        'Check  base 100,000.00, tax 3,000.00',
        'Withholding report  PND53  base 100,000.00  tax 3,000.00'
      ] },
      result: { title: 'Payment document', head: ['Line', 'Amount'], rows: [
        ['Vendor', '107,000.00'],
        ['Bank', '104,000.00'],
        ['Withholding payable', '3,000.00']
      ], note: 'Each invoice is paid alone with F-53, so withholding tax can be verified per document.' }
    },
    {
      id: 'gbp', name: 'GBP invoice paid in USD',
      blurb: 'A VAT liability posted at the wrong currency step. Fixed, retest passed.',
      token: { part: 'taxline:doc', label: 'VAT liability', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .78, pitch: .6 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 2], say: 'A GBP invoice is paid in USD. A program posts the self-assessed VAT liability.' },
        { at: 'read', act: 'flag', level: 2, code: [3, 3], set: { state: 'error' }, say: 'Posted: 140.00 × 36.50000 = 5,110.00 THB. The GBP to USD step is missing.' },
        { at: 'sign', act: 'reject', level: 3, code: [4, 6], say: 'Expected by hand: 140.00 × 1.25000 = 175.00 USD, then × 36.50000 = 6,387.50 THB.' },
        { at: 'defect', act: 'drop', level: 4, code: [7, 7], say: 'Raised with the single document, both calculations and the rate table entry.',
          emit: [{ token: 'ticket', to: 'tracker', kind: 'air', label: 'finding' }] },
        { at: 'fix', act: 'import', level: 4, code: [8, 8], set: { state: 'parked' }, say: 'Fixed by the developer. The change reaches the test system.' },
        { at: 'retest', act: 'retest', level: 4, code: [9, 9], say: 'The retest uses a fresh invoice and payment.' },
        { at: 'read', act: 'inspect', level: 2, code: [9, 9], set: { state: 'posted' }, say: 'The fresh document takes the same check, line by line.' },
        { at: 'sign', act: 'approve', level: 3, code: [10, 10], say: 'Retest passed. The finding closes with its arithmetic on record.' }
      ],
      code: { lang: 'text', title: 'Case file 1 · the arithmetic', lines: [
        'Invoice in GBP, paid in USD',
        'Program: posts the self-assessed VAT liability after payment',
        'posted    140.00 x 36.50000            = 5,110.00 THB',
        'expected  140.00 x 1.25000 = 175.00 USD',
        '          175.00 x 36.50000            = 6,387.50 THB',
        'short by  1,277.50 THB of VAT liability',
        'Raised with: one document, both calculations, rate entry',
        'Fixed by the developer',
        'Retest: a fresh invoice and payment',
        'Verdict: Fixed, retest passed'
      ] },
      result: { title: 'One step against two', head: ['Route', 'Calculation', 'THB'], rows: [
        ['Posted', '140.00 x 36.50000', '5,110.00'],
        ['Expected', '140.00 x 1.25000, then x 36.50000', '6,387.50'],
        ['Short by', 'VAT liability', '1,277.50']
      ], note: 'With a USD invoice both routes agree. The scenario carried a GBP invoice on purpose.' }
    },
    {
      id: 'gross', name: 'Gross-up residual 0.25',
      blurb: 'A 0.25 that would not go away. The legacy system decides what it is.',
      token: { part: 'taxline:doc', label: 'THB payment', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { at: ['sign', 'defect', 'legacy', 'tracker'], yaw: .95, pitch: .56, fit: .9 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 2], say: 'The withholding-tax FX adjustment runs on THB payments.' },
        { at: 'fb03', act: 'run', level: 1, code: [3, 3], say: 'One document keeps a gain or loss of 0.25- where 0.00 was expected.' },
        { at: 'read', act: 'flag', level: 2, code: [4, 7], set: { state: 'open' }, say: 'Posted with gross-up: 309.28 THB, 8.47 USD. The program recomputes 300.00, 8.22.' },
        { at: 'defect', act: 'drop', level: 4, code: [7, 8], say: 'Before raising a defect: does the old system do the same?' },
        { at: 'legacy', act: 'fetch', level: 4, code: [8, 10], set: { state: 'parked' }, say: 'The same program in the legacy system: identical logic. Existing behaviour.',
          emit: [{ token: 'ticket', to: 'tracker', kind: 'air', label: 'accepted' }] }
      ],
      code: { lang: 'text', title: 'Case file 2 · the arithmetic', lines: [
        'WHT FX adjustment on THB payments',
        'Every affected line: a code with automatic gross-up',
        'Group and tax currency: gain/loss 0.25-, expected 0.00',
        'gross-up  tax = base x rate / (100 - rate)',
        'posted    10,000.00 x 3 / 97 = 309.28 THB  ->  8.47 USD',
        'program   10,000.00 x 3%     = 300.00 THB  ->  8.22 USD',
        'residual  8.47 - 8.22 = 0.25',
        'Legacy system: the same program, identical logic',
        'Verdict: Accepted, gross-up is not supported by this program',
        'Test step now uses documents without gross-up codes'
      ] },
      result: { title: 'Defect or existing behaviour', head: ['Question', 'Answer'], rows: [
        ['Residual', '8.47 - 8.22 = 0.25'],
        ['Legacy system', 'identical logic'],
        ['Verdict', 'Accepted, not supported']
      ], note: 'Not something the migration broke. The test step now uses documents without gross-up codes.' }
    },
    {
      id: 'filter', name: 'Total filtered differently',
      blurb: 'Spotted by the lead. Reproduced on one document, checked over three rounds.',
      token: { part: 'form', label: 'Oman report' },
      stream: { count: 0 },
      camera: { at: ['read', 'sign', 'defect', 'legacy', 'fix', 'retest'], yaw: .3, pitch: .6, fit: .92 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 2], say: 'One invoice, its tax split across two profit centres: A and B.' },
        { at: 'fb03', act: 'run', level: 1, code: [1, 4], say: 'The Oman VAT return runs with a profit-centre filter on centre A.' },
        { at: 'read', act: 'flag', level: 2, code: [4, 5], set: { state: 'error' }, say: 'The list shows 1,000.000 and 50.000. The total still shows 2,200.000 and 110.000.' },
        { at: 'defect', act: 'drop', level: 4, code: [7, 7], say: 'The total was filtered, by a different rule. One document reproduces it.',
          emit: [{ token: 'ticket', to: 'tracker', kind: 'air', label: 'finding' }] },
        { at: 'fix', act: 'import', level: 4, code: [8, 9], say: 'A sister report posts net-VAT clearing from the same total. Same fix in both.' },
        { at: 'retest', act: 'fail', level: 4, code: [10, 11], say: 'Each round is checked against the standard program and a legacy baseline.' },
        { at: 'retest', act: 'retest', level: 4, code: [11, 12], set: { state: 'signed' }, say: 'After three fix rounds, all four final profit-centre retests pass.',
          emit: [{ token: 'ticket', to: 'tracker', kind: 'air', label: 'retests passed' }] }
      ],
      code: { lang: 'text', title: 'Case file 3 · one document', lines: [
        'Oman VAT return, profit-centre filter',
        'One invoice, tax split across two profit centres (OMR)',
        'Line items shown        Tax base        Tax',
        'Profit centre A        1,000.000     50.000',
        'Total, before the fix  2,200.000    110.000',
        'Total, after the fix   1,000.000     50.000',
        'Line items: per split tax line. Totals: whole document',
        'Sister report: the same total posts the net-VAT clearing',
        'The fix has to be identical in both',
        'Each round: standard program and legacy baseline',
        'Three fix rounds, 44 evidence captures mapped to runs',
        'All four final profit-centre retests passed'
      ] },
      result: { title: 'Filter on centre A', head: ['Row', 'Tax base', 'Tax'], rows: [
        ['Profit centre A', '1,000.000', '50.000'],
        ['Total, before the fix', '2,200.000', '110.000'],
        ['Total, after the fix', '1,000.000', '50.000']
      ], note: 'Without a filter the two totals agree, which is why the standard test cases passed.' }
    },
    {
      id: 'transport', name: 'One transport, two reports',
      blurb: 'A Myanmar fix travels with a Thai version that has two proven faults.',
      token: { part: 'form', label: 'Myanmar report' },
      stream: { count: 0 },
      camera: { at: ['defect', 'legacy', 'fix', 'retest', 'tracker'], yaw: -.35, pitch: .56, fit: .9 },
      steps: [
        { at: 'fb03', act: 'run', level: 1, code: [1, 2], say: 'Myanmar WHT report: profit centre and recovery indicator come from the wrong line.' },
        { at: 'read', act: 'flag', level: 2, code: [3, 5], set: { state: 'error' }, say: 'Same transport: a new Thai version. 6,620.00 in the table, 6,596.00 on the report.' },
        { at: 'defect', act: 'drop', level: 4, code: [6, 6], say: 'Imported as it stands, it fixes Myanmar and breaks evidence signed off for Thailand.' },
        { at: 'fix', act: 'hold', level: 4, code: [7, 8], say: 'The test steps at risk are listed. The Thai output stays on the old version.' },
        { at: 'fix', act: 'import', level: 4, code: [9, 9], say: 'The option taken: switch the new logic on for the Myanmar output only.' },
        { at: 'retest', act: 'test', level: 4, code: [10, 11], set: { state: 'signed' }, say: 'Verified on five invoices: two profit centres, two indicators, two ventures.',
          emit: [{ token: 'ticket', to: 'tracker', kind: 'air', label: 'verified' }] }
      ],
      code: { lang: 'text', title: 'Case file 4 · the transport', lines: [
        'Myanmar WHT report: profit centre + recovery indicator',
        '  read from the wrong G/L line, not the withholding line',
        'Same transport: split-line version of the Thai report',
        '  withholding table 6,620.00   report 6,596.00',
        '  16 of 37 adjusted payments differed',
        'Import as it stands: Myanmar fixed, Thai evidence broken',
        'Raised: the test steps at risk',
        'Thai output: old version until both faults are fixed',
        'Myanmar output: new logic switched on',
        'Verified: five invoices, two profit centres,',
        '  two indicators, two ventures'
      ] },
      result: { title: 'One transport, two outputs', head: ['Output', 'Version', 'State'], rows: [
        ['Myanmar report', 'new logic on', 'Fixed, verified'],
        ['Thai reconciliation', 'old version kept', 'two faults open']
      ], note: 'Myanmar fix verified and the step recaptured. The Thai amount rule is still being confirmed.' }
    },
    {
      id: 'empty', name: 'Empty report, my set-up',
      blurb: 'Two empty runs read as a program fault. The cause was my own variant.',
      token: { part: 'form', label: 'Report run' },
      stream: { count: 0 },
      camera: { at: ['post', 'fb03', 'read', 'tracker'], yaw: .45, pitch: .6, fit: .9 },
      steps: [
        { at: 'fb03', act: 'type', level: 1, code: [1, 2], say: 'A saved variant fills the selection screen of the Oman report.' },
        { at: 'fb03', act: 'empty', level: 1, code: [3, 3], set: { state: 'error' }, say: 'Two runs come back empty. I call it a program fault in the venture selection.' },
        { at: 'fb03', act: 'type', level: 1, code: [4, 5], say: 'Placeholder text sits in two selection fields. The program did what it was asked.' },
        { at: 'fb03', act: 'run', level: 1, code: [6, 7], set: { state: 'none' }, say: 'Statement withdrawn at once. Rerun with clean fields.' },
        { at: 'read', act: 'inspect', level: 2, code: [8, 10], say: 'The real findings survive: they were anchored to documents, not an impression.' }
      ],
      code: { lang: 'text', title: 'Case file 5 · the selection screen', lines: [
        'Oman report, selection screen',
        '  variant: an earlier saved selection',
        'Run 1, run 2: no rows',
        'Two selection fields: placeholder text',
        '  the program selects ventures that do not exist',
        'Retract out loud: statement withdrawn',
        'Rerun with clean fields',
        'Every run now starts from the selection screen:',
        '  clear the variant, read each field, then execute',
        'Verdict: My error, retracted'
      ] },
      result: { title: 'What changed', head: ['Before', 'Now'], rows: [
        ['An empty report read as a program defect', 'Check the test set-up before the program'],
        ['A run from a saved variant', 'Clear the variant, read each field, execute']
      ], note: 'Months later, extra pages in a certificate run: the selection screen was the first place I looked.' }
    },
    {
      id: 'data', name: 'Test data: 44 rows to 41',
      blurb: 'A two-day data session, then three pairs reversed on purpose.',
      token: { part: 'taxline:doc', label: 'Test invoice', opt: { state: 'posted' } },
      stream: { count: 4 },
      camera: { yaw: .42, pitch: .68 },
      steps: [
        { at: 'post', act: 'process', level: 0, code: [1, 3], say: 'Two days: 11 vendor business partners, about 79 invoices and 56 payments.' },
        { at: 'post', act: 'send', level: 0, code: [4, 6], say: 'Single and multiple profit centres, tax at invoice and at payment, every Thai form.' },
        { at: 'fb03', act: 'type', level: 1, code: [7, 7], say: 'The report runs on that data: 44 rows.' },
        { at: 'fb03', act: 'run', level: 1, code: [8, 9], say: 'Three pairs are reversed on purpose. The rows drop from 44 to 41.' },
        { at: 'read', act: 'inspect', level: 2, code: [10, 12], say: 'One action per step, concrete test data, numbered expected results.' },
        { at: 'sign', act: 'approve', level: 3, code: [13, 13], say: 'One evidence sheet per test case.' },
        { at: 'tracker', act: 'add', level: 5, code: [10, 13], say: 'More than twenty scripted scenarios, across four countries.' }
      ],
      code: { lang: 'text', title: 'Building tests · the data', lines: [
        'Test-data session, two days',
        '  11 vendor business partners',
        '  about 79 invoices, 56 payments',
        'Coverage',
        '  single and multiple profit centres',
        '  withholding at invoice and at payment, every Thai form',
        'Report run                      44 rows',
        'Reverse three pairs on purpose',
        'Report run                      41 rows',
        'Script guideline: one 48-column template',
        '  one action per step, one owning team per step',
        '  concrete test data, numbered expected results',
        '  one evidence sheet per test case'
      ] },
      result: { title: 'Reversal, proven on the report', head: ['Run', 'Report rows'], rows: [
        ['Before the reversals', '44'],
        ['After three pairs reversed', '41']
      ], note: 'A scenario is only as good as its documents.' }
    }
  ]
});
