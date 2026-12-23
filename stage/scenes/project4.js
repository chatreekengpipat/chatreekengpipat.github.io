/* Scenario stage · project4.html · worlds "fintrack" + "ledger", movers kit.
   The STEM billing and profitability plant: the AR lane runs along the back
   (enrolment, AR invoice, payment matching, AR open items), an arm sets the
   item on the general ledger (the hub), a gantry hands it to the front lane
   (dunning, cost allocation, cost against revenue, session P&L).
   Every account, status code, amount, test and defect id below is on the
   page. The last scenario is a concept run of the page's own cost model and
   claims no measured figure. */
CKStage.define('project4', {
  world: ['fintrack', 'ledger'],
  hub: 'gl',
  tags: 'M',
  levels: ['Enrol', 'Invoice', 'Collect', 'Ledger', 'Cost', 'P&L'],
  camera: { yaw: .6, pitch: .52, phone: { pitch: .62 } },
  stations: [
    { id: 'enrol', part: 'intake', at: [-4.8, -1.7], opt: { label: 'ENROL' }, label: 'Enrolment', sub: 'Enrolment › Register Session',
      about: 'Step 1 of the module flow. Students are enrolled per session, and every enrolled student is billed.' },
    { id: 'inv', part: 'statement', at: [-2.4, -1.7], opt: { label: 'AR INVOICE' }, label: 'AR invoice', sub: 'FD-P4-01 · one per student',
      about: 'Financial Accounting › AR Invoice. One invoice per student: debit 110100 Student AR, credit 400150 STEM Revenue, term NET30.' },
    { id: 'match', part: 'approver', at: [0, -1.7], opt: { label: 'MATCHING' }, label: 'Payment match', sub: 'bank receipt vs invoice',
      about: 'Financial Accounting › Payment Matching. A bank receipt is checked against the expected amount. A mismatch is investigated.' },
    { id: 'ar', part: 'tracker', at: [2.4, -1.7], opt: { label: 'AR ITEMS', tags: ['OPEN', 'PARTIAL', 'CLEARED', 'DISPUTED'] }, label: 'AR open items', sub: 'OPEN · PARTIAL · CLEARED',
      about: 'Financial Accounting › AR Open Items. Four status codes: OPEN, PARTIAL and CLEARED on the standard path, DISPUTED as the exception branch.' },
    { id: 'gl', part: 'ledger:table', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { name: 'GL 110100' }, label: 'General ledger', sub: '110100 · 400150',
      about: 'The AR sub-ledger must equal GL 110100 control at every close, to the baht. Revenue posts to 400150 with a profit center per subject.' },
    { id: 'dun', part: 'statement', at: [2.4, 1.7], flip: true, opt: { label: 'DUNNING' }, label: 'Dunning', sub: 'AR aging · day +30',
      about: 'No payment by day +30 starts dunning. Aging runs on the open residual, the level rises by days overdue, disputed items are held out.' },
    { id: 'cost', part: 'hopper', at: [0, 1.7], flip: true, opt: { label: 'SESSION', names: ['LAB FEE', 'MATERIALS', 'TRANSPORT'] }, label: 'Session order', sub: 'Cost Allocation · 3 categories',
      about: 'Cost Allocation › Session Order. Each session cost splits across three categories: lab fee (fixed), materials (variable, per student), transport (fixed).' },
    { id: 'margin', part: 'gauge', at: [-2.4, 1.7], flip: true, opt: { label: 'COST/REV' }, label: 'Margin gauge', sub: 'cost against revenue',
      about: 'FD-P4-02 computes gross profit and margin %. The needle shows cost against revenue. Overall programme margin: 49.6%, gross, billed basis.' },
    { id: 'pl', part: 'wall', at: [-4.8, 1.7], flip: true, opt: { label: 'REPORTING', heights: [1, .962, .703, .481, .476, .227, .081] }, label: 'Session P&L', sub: 'Reporting › Session P&L',
      about: 'One P&L column per subject, not blended. Seven subjects as profit centers. The report ties back to the GL postings.' }
  ],
  tracks: [
    { id: 'bill', kind: 'belt', via: ['enrol', 'inv', 'match', 'ar'] },
    { id: 'post', kind: 'arm', via: ['ar', 'gl'], opt: { grip: .46 } },
    { id: 'age', kind: 'gantry', via: ['gl', 'dun'], opt: { grip: .46 } },
    { id: 'report', kind: 'belt', via: ['dun', 'cost', 'margin', 'pl'] }
  ],
  scenarios: [
    {
      id: 'full', name: 'Paid in full',
      blurb: 'One student, one ฿3,000 invoice, a full payment: the standard path.',
      token: { part: 'enrol', label: 'Invoice ฿3,000', opt: { state: 'open' } },
      camera: { at: ['enrol', 'inv', 'match', 'ar', 'gl'], yaw: .42, pitch: .6 },
      steps: [
        { at: 'enrol', act: 'register', level: 0, code: [1, 2], say: 'Enrolment › Register Session: the student is enrolled for the session.' },
        { at: 'inv', act: 'print', level: 1, code: [3, 5], set: { state: 'posted' }, say: 'FD-P4-01 posts the invoice: DR 110100 Student AR, CR 400150 STEM Revenue.' },
        { at: 'match', act: 'approve', level: 2, code: [6, 7], say: 'The family is notified of amount and due date. The bank receipt matches in full.',
          emit: [{ token: 'coin', to: 'gl', kind: 'air', label: 'Payment' }] },
        { at: 'ar', act: 'done3', level: 2, code: [9, 9], set: { state: 'cleared' }, say: 'AR Open Items: status CLEARED. Full payment confirmed and reconciled.' },
        { at: 'gl', act: 'write', level: 3, code: [3, 4], say: 'The student balance is cleared. The sub-ledger still equals GL 110100.' }
      ],
      code: { lang: 'text', title: 'FD-P4-01 · AR invoice', lines: [
        '// FD-P4-01 · Per-student AR invoice generation',
        'FOR EACH student IN session.enrolled:',
        '  line[1] = { 110100 Student AR · Debit · 3,000 THB · NET30 }',
        '  line[2] = { 400150 STEM Revenue · Credit · 3,000 THB }',
        '  IF post(invoice) ok -> COMMIT ELSE -> ROLLBACK',
        '// AR status codes',
        'OPEN     : invoice sent, payment not received',
        'PARTIAL  : partial payment received, balance outstanding',
        'CLEARED  : full payment confirmed and reconciled',
        'DISPUTED : amount discrepancy under investigation'
      ] },
      result: { title: 'Per-invoice posting', head: ['', 'Account', 'Amount'], rows: [
        ['DR', '110100 · Student AR', '฿3,000'],
        ['CR', '400150 · STEM Revenue', '฿3,000'],
        ['Status', 'OPEN, then CLEARED', 'NET30']
      ], note: 'The standard path: OPEN, then CLEARED once the full payment is confirmed and reconciled.' }
    },
    {
      id: 'partial', name: 'Partial payment',
      blurb: 'A family pays part of the invoice. Aging must follow the open residual.',
      token: { part: 'receipt', label: 'Part payment', opt: { state: 'open' } },
      camera: { at: ['match', 'ar', 'gl', 'dun'], yaw: .3, pitch: .6 },
      steps: [
        { at: 'inv', act: 'print', level: 1, code: [1, 1], say: 'An invoice is open in AR: debit 110100 Student AR, term NET30.' },
        { at: 'match', act: 'review', level: 2, code: [3, 3], say: 'A payment arrives for part of the invoice. It is matched to its open item.' },
        { at: 'ar', act: 'part2', level: 2, code: [2, 3], say: 'Status PARTIAL: the payment reduces the open residual, not the gross.' },
        { at: 'gl', act: 'read', level: 3, code: [7, 10], say: 'Aging runs on the open residual. Before DEF-P4-04 it was keyed on invoice gross.' },
        { at: 'dun', act: 'print', level: 3, code: [4, 5], say: 'Dunning chases the balance that is actually owed after the partial payment.' }
      ],
      code: { lang: 'text', title: 'UT-P4-09 · dunning', lines: [
        'UT-P4-09 · Dunning / collection recovery · 8 steps',
        '  Aging buckets driven off the open residual, not gross',
        '  Partial payments correctly reduce the aged balance',
        '  Dunning level escalates by days overdue',
        '  Disputed items held out of the dunning run',
        '  Cleared item drops out of aging immediately',
        'DEF-P4-04 · MED · UT-09 dunning / AR',
        '  symptom  partial payments in run-off ignored by aging',
        '  cause    aging keyed on invoice gross, not open residual',
        '  fix      age on the open residual after partial payment',
        '  retest   PASS · 1 day'
      ] },
      result: { title: 'DEF-P4-04', head: ['', 'Before', 'After the fix'], rows: [
        ['Aging key', 'invoice gross', 'open residual'],
        ['Partial payment', 'ignored by aging', 'reduces the aged balance'],
        ['Retest', '', 'PASS']
      ], note: 'Aging reflects what is actually owed, so dunning chases the right balance.' }
    },
    {
      id: 'disputed', name: 'Disputed receipt',
      blurb: 'A bank receipt does not match the expected amount: the exception branch.',
      token: { part: 'receipt', label: 'Bank receipt', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['match', 'ar'], yaw: .38, pitch: .66, fit: .9 },
      steps: [
        { at: 'inv', act: 'print', level: 1, code: [1, 2], say: 'The invoice is posted and the family is notified: amount and due date.' },
        { at: 'match', act: 'reject', level: 2, code: [3, 3], set: { state: 'error' }, say: 'Payment Matching: the bank receipt does not match the expected amount.' },
        { at: 'ar', act: 'flag4', level: 2, code: [8, 8], say: 'Status DISPUTED. The item is held out of the dunning run.' },
        { at: 'ar', act: 'scan', level: 2, code: [10, 12], say: 'Investigate: bank statements are cross-checked against expected receipts.' },
        { at: 'ar', act: 'done3', level: 2, code: [7, 7], set: { state: 'cleared' }, say: 'The discrepancy is resolved. Status CLEARED.' },
        { at: 'gl', act: 'write', level: 3, code: [9, 9], say: 'The item is cleared in the sub-ledger, which still ties to GL 110100.' }
      ],
      code: { lang: 'text', title: 'AR lifecycle', lines: [
        'Module flow',
        '  3  Track collection status     AR Open Items',
        '  4  Investigate discrepancy     Payment Matching',
        'AR status codes',
        '  OPEN     : invoice sent, payment not received',
        '  PARTIAL  : partial payment received, balance outstanding',
        '  CLEARED  : full payment confirmed and reconciled',
        '  DISPUTED : amount discrepancy under investigation',
        'Standard path     OPEN -> PARTIAL -> CLEARED',
        'Exception branch  DISPUTED, when a bank receipt',
        '                  does not match the expected amount',
        'Tools             Excel · Bank Reconciliation'
      ] },
      result: { title: 'AR status codes', head: ['Status', 'Meaning'], rows: [
        ['OPEN', 'Invoice sent, payment not received'],
        ['PARTIAL', 'Partial payment received, balance outstanding'],
        ['CLEARED', 'Full payment confirmed and reconciled'],
        ['DISPUTED', 'Amount discrepancy under investigation']
      ], note: 'Every DISPUTED item was cross-checked against bank statements until it was cleared.' }
    },
    {
      id: 'dunning', name: 'No payment at day +30',
      blurb: 'An invoice stays OPEN past NET30. Dunning recovers the cash after go-live.',
      token: { part: 'ledger:doc', label: 'OPEN · day +30', opt: { state: 'open' } },
      camera: { at: ['ar', 'gl', 'dun', 'cost'], yaw: 1.05, pitch: .6 },
      steps: [
        { at: 'inv', act: 'print', level: 1, code: [12, 12], say: 'Invoice posted, term NET30. The family is notified of amount and due date.' },
        { at: 'ar', act: 'open1', level: 2, code: [12, 13], say: 'Status OPEN: invoice sent, payment not received. Day +30 passes.' },
        { at: 'gl', act: 'scan', level: 3, code: [2, 2], say: 'AR aging per family: ฿375,000 outstanding, collection at 82.4%.' },
        { at: 'dun', act: 'print', level: 3, code: [8, 10], set: { state: 'cleared' }, say: 'Dunning: the level escalates by days overdue. Disputed items stay out of the run.',
          emit: [{ token: 'coin', to: 'gl', kind: 'air', label: '~฿267K' }] },
        { at: 'pl', act: 'refresh', level: 5, code: [3, 6], say: 'Collection 95.0%: ฿2,071,000 of ฿2,181,000. ฿110,000 is still in run-off.' }
      ],
      code: { lang: 'text', title: 'AR position · go-live', lines: [
        'AR position · Go-Live June 2026',
        '  Outstanding before dunning     THB 375,000',
        '  Recovered via dunning          THB 267,000  (about)',
        '  Collection rate                82.4% -> 95.0%',
        '  Total collected                THB 2,071,000',
        '  Total outstanding              THB 110,000  (run-off)',
        'Rules · UT-P4-09',
        '  Dunning level escalates by days overdue',
        '  Disputed items held out of the dunning run',
        '  Cleared item drops out of aging immediately',
        'Flow',
        '  Payment received?  NONE (Day +30)  ->  Dunning',
        '  OPEN : invoice sent, payment not received'
      ] },
      result: { title: 'Collection recovery', head: ['', 'Amount'], rows: [
        ['Outstanding AR', '฿375,000'],
        ['Recovered via dunning', '~฿267,000'],
        ['Still in run-off', '฿110,000'],
        ['Collection rate', '82.4% to 95.0%']
      ], note: 'Post-go-live dunning raised collection from 82.4% to 95.0%, with ฿110,000 still in run-off.' }
    },
    {
      id: 'session', name: 'One session, three costs',
      blurb: 'The illustrative Chemistry intake: 50 students, three cost categories.',
      token: { part: 'slip', label: 'Session order', opt: { state: 'open' } },
      camera: { at: ['cost', 'margin', 'pl'], yaw: .34, pitch: .5 },
      steps: [
        { at: 'cost', act: 'fill1', level: 4, code: [2, 2], say: 'Lab fee: fixed per session, ฿40,000.' },
        { at: 'cost', act: 'fill2', level: 4, code: [3, 3], say: 'Materials: variable, ฿900 × 50 students = ฿45,000.' },
        { at: 'cost', act: 'fill3', level: 4, code: [4, 4], say: 'Transport: fixed per session, ฿12,000.' },
        { at: 'cost', act: 'allocate', level: 4, code: [5, 5], set: { state: 'posted' }, say: 'Cost Allocation › Session Order: total cost per session ฿97,000.' },
        { at: 'margin', act: 'warn', level: 5, code: [7, 11], say: 'Revenue ฿150,000 less cost ฿97,000: gross profit ฿53,000, about 35%.' },
        { at: 'pl', act: 'refresh', level: 5, code: [6, 6], say: 'Session P&L. The blended margin across all seven subjects is about 49.6%.' }
      ],
      code: { lang: 'text', title: 'Cost model · FD-P4-02', lines: [
        'Per-session cost model · illustrative (Chemistry intake)',
        '  Lab fee     Fixed     per session (lab)      40,000',
        '  Materials   Variable  900 x 50 students      45,000',
        '  Transport   Fixed     per session            12,000',
        '  Total cost / session                         97,000',
        '// FD-P4-02 · Session P&L report',
        'revenue      = SUM(invoices WHERE ref ~ \'STEM%\')',
        'collected    = SUM(cleared  WHERE ref ~ \'STEM%\')',
        'cost         = SUM(session_order.actual_costs)',
        'gross_profit = collected - cost',
        'margin %     = gross_profit / collected x 100'
      ] },
      result: { title: 'Illustrative session', head: ['Line', 'Basis', 'THB'], rows: [
        ['Revenue', '50 × ฿3,000', '150,000'],
        ['Lab fee', 'fixed', '40,000'],
        ['Materials', '฿900 × 50', '45,000'],
        ['Transport', 'fixed', '12,000'],
        ['Gross profit', 'about 35%', '53,000']
      ], note: 'This is the allocation method, not a specific session. The figures are illustrative.' }
    },
    {
      id: 'pooled', name: 'FD v1 · pooled revenue',
      blurb: 'The go-live defect: every subject posts to one account. The books do not tie.',
      token: { part: 'ledger:doc', label: '7 subjects', opt: { state: 'open', lines: 6 } },
      stream: { count: 0 },
      camera: { yaw: .78, pitch: .58, fit: 1.12 },
      steps: [
        { at: 'enrol', act: 'batch', level: 0, code: [1, 1], say: 'UAT Cycle 1. Students are enrolled across the seven STEM subjects.' },
        { at: 'inv', act: 'print', level: 1, code: [8, 10], say: 'FD v1 keys account determination on billing type only, not on subject.' },
        { at: 'gl', act: 'miss', level: 3, code: [2, 5], set: { state: 'error' }, say: 'All subjects post to 400150, pooled. The AR sub-ledger does not tie to the GL.' },
        { at: 'margin', act: 'zero', level: 5, code: [4, 4], say: 'No profit center, no cost center: a margin per subject cannot be derived.' },
        { at: 'pl', act: 'blank', level: 5, code: [6, 7], say: 'Per-subject P&L is blended. The period close is blocked: DEF-P4-01, HIGH.' }
      ],
      code: { lang: 'text', title: 'GL posting model · FD v1', lines: [
        'GL posting model      FD v1 (defect)',
        '  Revenue account     400150, all subjects pooled',
        '  AR control          110100, no family sub-ledger key',
        '  Cost derivation     single cost bucket, no branch',
        '  Sub-ledger <-> GL   out of balance at close',
        '  Per-subject P&L     not derivable',
        '  Period close        blocked',
        'DEF-P4-01 · HIGH · UT-02 revenue determination',
        '  symptom  all STEM subjects posted to a single revenue GL',
        '  cause    account determination keyed on billing type only',
        '  fix      derive a per-subject revenue GL (FD v1 -> v3)',
        '  retest   PASS · 5 days'
      ] },
      result: { title: 'What broke at UAT Cycle 1', head: ['Posting dimension', 'FD v1 (defect)'], rows: [
        ['Revenue account', '400150, all subjects pooled'],
        ['Sub-ledger and GL', 'out of balance at close'],
        ['Per-subject P&L', 'not derivable'],
        ['Period close', 'blocked']
      ], note: 'A go-live blocker: a period whose sub-ledger does not reconcile cannot be closed. Go-Live moved by 5 months.' }
    },
    {
      id: 'split', name: 'FD v3 · split per subject',
      blurb: 'After the re-spec: one line per subject, each with its own revenue GL.',
      token: { part: 'enrol', label: 'Multi-subject', opt: { state: 'open' } },
      camera: { yaw: .46, pitch: .56, fit: 1.12 },
      steps: [
        { at: 'enrol', act: 'register', level: 0, code: [2, 2], say: 'A student is enrolled in several subjects: Robotics, Physics Lab, Math Competition.' },
        { at: 'inv', act: 'print', level: 1, code: [3, 5], set: { state: 'posted' }, say: 'Each subject is its own billing line and derives its own revenue GL.' },
        { at: 'gl', act: 'write', level: 3, code: [6, 8], say: 'AR posts to the student sub-ledger. The credit splits by profit center, PC01 to PC07.' },
        { at: 'cost', act: 'drop2', level: 4, code: [13, 13], say: 'Substitution maps each cost to its branch cost center: 1100, 1200 or 1300.' },
        { at: 'pl', act: 'refresh', level: 5, code: [9, 10], say: 'One P&L column per subject. Report revenue ties line for line to the GL postings.' },
        { at: 'pl', act: 'pick7', level: 5, code: [11, 14], say: 'Math Competition stands alone at 60% margin. Biology Lab has the highest gross profit.' }
      ],
      code: { lang: 'text', title: 'UT-P4-02 · flagship test', lines: [
        'UT-P4-02 · Revenue account determination · per-subject GL split',
        ' 1  Billing role: bill a student in multiple STEM subjects',
        ' 2  Each enrolled subject is its own billing line',
        ' 3  Each line derives its own revenue GL, not one shared GL',
        ' 4  Post; capture the accounting document number',
        ' 5  AR posts to the customer sub-ledger, full invoice total',
        ' 6  Credit side splits across the per-subject revenue GLs',
        ' 7  Profitability segment captures subject on each line',
        ' 8  Open the P&L report; filter to this student / intake',
        ' 9  Report revenue ties line for line to the GL postings',
        '10  Each subject\'s margin stands alone, nothing blended',
        'FD v3   400150 + profit center per subject (PC01-PC07)',
        '        cost -> 1100 / 1200 / 1300 + dept 110 Academic',
        'Result  PASS · after DEF-P4-01'
      ] },
      result: { title: 'P&L by subject', head: ['Subject', 'Revenue', 'Gross profit', 'Margin'], rows: [
        ['Biology Lab', '฿555,000', '฿268,374', '48%'],
        ['Robotics', '฿534,000', '฿267,020', '50%'],
        ['Math Competition', '฿45,000', '฿27,000', '60%'],
        ['All seven subjects', '฿2,181,000', '฿1,080,869', '49.6%']
      ], note: 'Seven profit centers, a margin per subject, on a billed basis. Representative figures, as on this page.' }
    },
    {
      id: 'close', name: 'Period close',
      blurb: 'Seventeen monthly closes, each gated on a clean sub-ledger to GL tie-out.',
      token: { part: 'report', label: 'Period close', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['inv', 'match', 'ar', 'gl'], yaw: .3, pitch: .6 },
      steps: [
        { at: 'inv', act: 'run', level: 1, code: [1, 2], say: 'Post: the billing of the period is posted.' },
        { at: 'ar', act: 'scan', level: 2, code: [3, 5], say: 'Reconcile: the AR sub-ledger against GL 110100 control, to the baht.' },
        { at: 'ar', act: 'done4', level: 2, code: [2, 2], say: 'Clear disputes: DISPUTED items are reconciled against bank receipts.' },
        { at: 'gl', act: 'scan', level: 3, code: [5, 6], say: 'The nightly routine reports any variance as an exception.' },
        { at: 'gl', act: 'write', level: 3, code: [12, 13], set: { state: 'posted' }, say: 'Sign-off. Post-close postings are forced into the next open period.' }
      ],
      code: { lang: 'text', title: 'Close checklist', lines: [
        'Close checklist',
        '  post -> reconcile -> clear disputes -> sign-off',
        'Sub-ledger <-> GL tie-out',
        '  AR sub-ledger must equal GL 110100 control, to the baht',
        '  nightly reconciliation routine',
        '  exception report on any variance',
        'UT-P4-08 · Period-end / settlement · 8 steps',
        '  Deferred revenue settles to earned at the boundary',
        '  Costs settle to profitability reporting before close',
        '  Open billing in flight does not block the close',
        '  Re-open / re-run settlement is idempotent',
        '  Post-close postings forced into the next open period',
        'Monthly period closes: 17'
      ] },
      result: { title: 'Programme scale', head: ['Dimension', 'Count'], rows: [
        ['Per-student AR invoices', '802'],
        ['Subjects as profit centers', '7'],
        ['Branch cost centers', '3'],
        ['GL accounts in scope', '14'],
        ['Monthly period closes', '17']
      ], note: 'Each of the 17 monthly closes was gated on a clean sub-ledger to GL tie-out.' }
    },
    {
      id: 'controls', name: 'Billing controls',
      blurb: 'A duplicate is flagged, and a billing date in a closed period is refused.',
      token: { part: 'enrol', label: 'Billing doc', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['enrol', 'inv', 'match'], yaw: .3, pitch: .62 },
      steps: [
        { at: 'enrol', act: 'register', level: 0, code: [2, 4], say: 'A billing document: one line per enrolled subject, price from the condition.' },
        { at: 'enrol', act: 'refuse', level: 0, code: [5, 6], say: 'A second document for the same student and intake is flagged as a duplicate.' },
        { at: 'inv', act: 'jam', level: 1, code: [7, 8], set: { state: 'error' }, say: 'The billing date falls in a closed period: the posting is blocked.' },
        { at: 'inv', act: 'print', level: 1, code: [9, 10], set: { state: 'posted' }, say: 'It is forced to the current open period, never back-dated silently.' },
        { at: 'ar', act: 'open1', level: 2, code: [11, 12], say: 'The invoice is OPEN in the open period. The closed period stays closed.' }
      ],
      code: { lang: 'text', title: 'UT-P4-01 · billing', lines: [
        'UT-P4-01 · Billing document creation · 9 steps',
        '  One billing line per enrolled subject, fields enforced',
        '  Multi-subject student bills on a single invoice',
        '  Zero / negative quantity rejected; price from condition',
        '  Duplicate billing for the same student / intake flagged',
        '  Subject not enrolled cannot be added to the invoice',
        'UT-P4-02 · condition C5',
        '  Closed-period billing must be blocked',
        '  and forced to the current open period,',
        '  never back-dated silently',
        'UT-P4-08',
        '  Post-close postings forced into the next open period'
      ] },
      result: { title: 'Assurance', head: ['Control', 'Outcome'], rows: [
        ['Duplicate billing, same intake', 'flagged'],
        ['Subject not enrolled', 'cannot be added'],
        ['Zero or negative quantity', 'rejected'],
        ['Closed-period billing', 'blocked, re-dated']
      ], note: 'No student is billed twice for an intake, and nothing back-dates into a closed period.' }
    },
    {
      id: 'small', name: 'Small intake · concept',
      blurb: 'Concept run of the same cost model: fixed costs do not shrink with the intake.',
      token: { part: 'slip', label: 'Session (sim)', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['cost', 'margin', 'pl'], yaw: -.3, pitch: .5 },
      steps: [
        { at: 'cost', act: 'fill1', level: 4, code: [4, 4], say: 'Concept run. Lab fee is fixed per session, whatever the intake.' },
        { at: 'cost', act: 'fill2', level: 4, code: [5, 5], say: 'Materials are variable, per student. Only this part follows the intake.' },
        { at: 'cost', act: 'fill3', level: 4, code: [6, 6], say: 'Transport is fixed per session as well.' },
        { at: 'cost', act: 'over1', level: 4, code: [8, 9], set: { state: 'error' }, say: 'With few students, the fixed share weighs on every invoice.' },
        { at: 'margin', act: 'over', level: 5, code: [10, 11], say: 'Cost climbs against revenue and the margin falls (sim). The gauge flags it.' },
        { at: 'pl', act: 'alert', level: 5, code: [12, 12], say: 'Session-level P&L makes it visible, so pricing and planning follow margin data.' }
      ],
      code: { lang: 'text', title: 'Session model · concept', lines: [
        'Session inputs · FD-P4-01 (the simulator on this page)',
        '  Students enrolled            1 .. 60',
        '  Fee per student (THB)        3,000',
        '  Lab fee (fixed / session)    40,000',
        '  Materials (per student)      900',
        '  Transport (fixed / session)  12,000',
        'Session P&L · FD-P4-02',
        '  revenue      = students x fee',
        '  cost         = lab fee + materials x students + transport',
        '  gross_profit = collected - cost',
        '  margin %     = gross_profit / collected x 100',
        'Concept run: no measured figure is claimed here'
      ] },
      result: { title: 'Concept · direction only', head: ['Cost category', 'Type', 'Small intake'], rows: [
        ['Lab fee', 'Fixed', 'unchanged'],
        ['Materials', 'Variable', 'falls with students'],
        ['Transport', 'Fixed', 'unchanged'],
        ['Margin', '', 'lower (sim)']
      ], note: 'A concept scenario of the page\'s own cost model. It shows the direction, not a measured figure.' }
    }
  ]
});
