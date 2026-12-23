/* Scenario stage · project2.html · worlds "sales" + "ledger", movers kit.
   A quote-to-cash plant. Pricing runs along the back row on a belt, two arms
   set the invoice on the AR open-items table (the hub) and hand it to the
   receivables row, a gantry carries an unpaid item from the mailer back to the
   ageing shelf. Every amount, rule, account, term, bucket, test and defect
   below is on the page; nothing is added. */
CKStage.define('project2', {
  world: ['sales', 'ledger'],
  hub: 'ar',
  tags: 'P',
  levels: ['Price', 'Quote', 'Invoice', 'AR item', 'Dunning', 'Cash'],
  camera: { yaw: 1.0, pitch: .6 },
  stations: [
    { id: 'rate', part: 'board', at: [-4.8, -1.7], opt: { label: 'RATE CARD', head: 'TUITION', tiers: ['BASE', 'SIBLING', 'GROUP', 'REFERRAL'] }, label: 'Rate card', sub: 'BASE ฿350,000 / year',
      about: 'Pricing › Price / Discount List. One base tuition and three discount rules: SIBLING, GROUP, REFERRAL. Before, the logic lived in one head.' },
    { id: 'rule', part: 'dial', at: [-2.4, -1.7], opt: { label: 'RULES', stops: 4, stop: 3, marks: ['0', 'R', 'S', 'G'] }, label: 'Pricing rules', sub: 'best single discount',
      about: 'Pricing › Pricing Rule Setup. Stops: none, REFERRAL, SIBLING, GROUP. Rules do not stack: the best single discount applies (an assumption the page flags).' },
    { id: 'quote', part: 'printer', at: [0, -1.7], opt: { label: 'QUOTE', head: 'QUOTE' }, label: 'Quotation', sub: 'net = base − discount',
      about: 'The system applies the model and generates the quote. Admin staff run it without involving the owner.' },
    { id: 'inv', part: 'printer', at: [2.4, -1.7], opt: { label: 'INVOICE', head: 'INVOICE' }, label: 'Invoice', sub: 'NT30 · INST2 · INST4',
      about: 'The billing document carries the resolved net price intact. Payment terms: NT30, INST2 (50% + 50%), INST4 (25% × 4).' },
    { id: 'ar', part: 'ledger:table', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { name: '110100 AR', rows: 6 }, label: 'AR open items', sub: 'GL 110100 · Student AR',
      about: 'Financial Accounting › AR Open Items. Every billed line lands as an open item on the family account, against GL 110100, clearable on its own.' },
    { id: 'desk', part: 'desk', at: [2.4, 1.7], flip: true, opt: { label: 'CREDIT' }, label: 'Credit memo', sub: 'cancellation · exposure',
      about: 'A cancellation reverses the invoice and the AR line. Open credit memos reduce exposure in the credit-limit check.' },
    { id: 'age', part: 'shelf', at: [0, 1.7], flip: true, opt: { label: 'AR AGING', buckets: 4 }, label: 'AR aging', sub: '0 · 1–15 · 16–30 · >30',
      about: 'FD-P2-02. Every open item is bucketed by days overdue, counted from the net due date. Each bucket fires the matching dunning level.' },
    { id: 'dun', part: 'mailer', at: [-2.4, 1.7], flip: true, opt: { label: 'DUNNING', levels: 3 }, label: 'Dunning', sub: 'L1 · L2 · L3',
      about: 'Financial Accounting › Overdue / Dunning. L1 soft reminder, L2 formal notice, L3 director escalation and enrolment hold.' },
    { id: 'pay', part: 'terminal', at: [-4.8, 1.7], flip: true, opt: { label: 'PAYMENT' }, label: 'Payment', sub: 'Payment Matching',
      about: 'Financial Accounting › Payment Matching clears the customer payment against its open item. AR collection rate moved from 78% to 96%.' }
  ],
  tracks: [
    { id: 'price', kind: 'belt', via: ['rate', 'rule', 'quote', 'inv'] },
    { id: 'post', kind: 'arm', via: ['inv', 'ar', 'desk'], opt: { grip: .5 } },
    { id: 'collect', kind: 'belt', via: ['desk', 'age', 'dun', 'pay'] },
    { id: 'again', kind: 'gantry', via: ['dun', 'age'], opt: { grip: .5, speed: 1.35 } }
  ],
  scenarios: [
    {
      id: 'single', name: 'Single · list price',
      blurb: 'One child, no condition: full base tuition, invoiced and paid inside the terms.',
      token: { part: 'invoice', label: 'Net ฿350,000', opt: { state: 'open' } },
      steps: [
        { at: 'rate', act: 'flip1', level: 0, code: [3, 3], say: 'The rate card holds one base: BASE tuition, ฿350,000 a year.' },
        { at: 'rule', act: 'turn1', level: 0, code: [4, 7], say: 'No sibling, no group, no referral. The condition stays at none.' },
        { at: 'quote', act: 'print', level: 1, code: [8, 8], say: 'Net = base − discount = ฿350,000. Admin staff generate the quote.' },
        { at: 'inv', act: 'print', level: 2, code: [9, 9], say: 'The invoice carries the net price intact, on terms NT30.' },
        { at: 'ar', act: 'write', level: 3, code: [10, 11], set: { state: 'posted' }, say: 'DR 110100 Student AR 350,000. CR 400100 Tuition Revenue 350,000.' },
        { at: 'age', act: 'age1', level: 3, code: [12, 14], say: 'Overdue = today − due date = 0. Bucket CURRENT: within terms, no action.' },
        { at: 'pay', act: 'pay', level: 5, code: [15, 15], set: { state: 'cleared' }, say: 'The family pays inside the terms. Payment Matching clears the open item.',
          emit: [{ token: 'coin', to: 'ar', kind: 'air', label: '฿350,000' }] }
      ],
      code: { lang: 'text', title: 'FD-P2 · pricing & AR rules', lines: [
        '// FD-P2-01 · Pricing rules (best single discount)',
        'ON enrolment.price:',
        '   base = 350,000                    // BASE tuition / yr',
        '   SIBLING sibling enrolled  → −50,000',
        '   GROUP cohort of 3         → −75,000   // on the 3rd',
        '   REFERRAL referral         → −15,000 … −30,000',
        '   discount = best_applicable        // rules do not stack',
        '   net = base − discount             // → Invoice + AR',
        'PAYMENT TERMS   NT30   Net 30 days',
        'DR 110100 · Student AR          ฿350,000',
        'CR 400100 · Tuition Revenue     ฿350,000',
        '// FD-P2-02 · AR aging → dunning trigger',
        '   overdue = today − due_date',
        '   0      → CURRENT',
        'Financial Accounting › Payment Matching'
      ] },
      result: { title: 'AR / Revenue posting', head: ['', 'Account', 'Amount'], rows: [
        ['DR', '110100 · Student AR', '฿350,000'],
        ['CR', '400100 · Tuition Revenue', '฿350,000']
      ], note: 'Single enrolment: full base tuition, no discount. A pricing case took about 480 min before, about 15 min after.' }
    },
    {
      id: 'sibling', name: 'Sibling · −฿50,000',
      blurb: 'A sibling is already enrolled. SIBLING takes 50,000 off, into contra revenue.',
      token: { part: 'invoice', label: 'Net ฿300,000', opt: { state: 'open' } },
      camera: { at: ['rate', 'rule', 'quote', 'inv', 'ar'], yaw: .42, pitch: .5, fit: .9 },
      steps: [
        { at: 'rate', act: 'flip2', level: 0, code: [2, 3], say: 'Row SIBLING turns over: a sibling already enrolled, −฿50,000.' },
        { at: 'rule', act: 'turn3', level: 0, code: [3, 3], say: 'Only SIBLING applies, so it is the best single discount: 50,000.',
          emit: [{ token: 'credit', to: 'ar', kind: 'air', label: '400300 −50,000' }] },
        { at: 'quote', act: 'print', level: 1, code: [10, 10], say: 'The quote: 350,000 − 50,000 = ฿300,000 net.' },
        { at: 'inv', act: 'print', level: 2, code: [6, 9], say: 'The invoice bills the net. The discount keeps its own account.' },
        { at: 'ar', act: 'write', level: 3, code: [11, 13], set: { state: 'posted' }, say: 'DR 110100 300,000. CR 400100 350,000. DR 400300 −50,000, SIBLING.' }
      ],
      code: { lang: 'config', title: 'Pricing rule config · parameters', lines: [
        '// PRICING CONDITION TYPES',
        'BASE     Base Tuition     = ฿350,000 / year',
        'SIBLING  Family / Sibling = −฿50,000   ← sibling enrolled',
        'GROUP    Group / Cohort   = −฿75,000   ← 3 together, 3rd',
        'REFERRAL Referral         = −฿15,000 … −฿30,000',
        '// GL ACCOUNT MAPPING',
        'ZSD → GL 400100  Tuition Fee Revenue',
        'ERS → GL 400300  Family Discount (contra-revenue, NEGATIVE)',
        '    → GL 110100  Student AR (Customer open item)',
        '// net = 350,000 − 50,000 = 300,000 (SIBLING)',
        'DR 110100 · Student AR          ฿300,000',
        'CR 400100 · Tuition Revenue     ฿350,000',
        'DR 400300 · Discount (contra)   −฿50,000 · SIBLING'
      ] },
      result: { title: 'Posting per priced contract', head: ['', 'Account', 'Amount'], rows: [
        ['DR', '110100 · Student AR', '฿300,000'],
        ['CR', '400100 · Tuition Revenue', '฿350,000'],
        ['DR', '400300 · Discount (contra)', '−฿50,000 · SIBLING']
      ], note: 'Sibling already enrolled: 350,000 − 50,000 = ฿300,000. Revenue stays gross, the discount is visible.' }
    },
    {
      id: 'group', name: 'Group of 3 · package',
      blurb: 'Three enrol together. GROUP −75,000 lands on the third enrolment only.',
      token: { part: 'invoice', label: '3rd · ฿275,000', opt: { state: 'open' } },
      stream: { count: 2 },
      camera: { yaw: .88, pitch: .64 },
      steps: [
        { at: 'rate', act: 'flip3', level: 0, code: [6, 6], say: 'Row GROUP turns over: three enrolling together, −฿75,000.' },
        { at: 'rule', act: 'turn4', level: 0, code: [2, 4], say: 'The first two pay the full base. The third enrolment takes GROUP.' },
        { at: 'quote', act: 'copies', level: 1, code: [5, 5], say: '350,000 + 350,000 + 275,000 = ฿975,000, the package total for 3.' },
        { at: 'inv', act: 'print', level: 2, code: [4, 4], say: 'The third invoice bills ฿275,000. The 75,000 is not spread per head.' },
        { at: 'ar', act: 'write', level: 3, code: [7, 7], set: { state: 'posted' }, say: 'Three open items on 110100. GL 400300 contra revenue takes the 75,000.' }
      ],
      code: { lang: 'text', title: 'Pricing engine flow · Group of 3', lines: [
        'Group of 3 enrolling together',
        '  enrolment 1   base               350,000',
        '  enrolment 2   base               350,000',
        '  enrolment 3   base − GROUP       275,000',
        '  package total · 3                975,000   // not per head',
        'GROUP  Group / Cohort = −฿75,000   ← 3 together, on the 3rd',
        'Posts to  GL 400300 contra-rev'
      ] },
      result: { title: 'Package total · 3', head: ['Enrolment', 'Condition', 'Net price'], rows: [
        ['1', 'none', '฿350,000'],
        ['2', 'none', '฿350,000'],
        ['3', 'GROUP −฿75,000', '฿275,000'],
        ['Total', '', '฿975,000']
      ], note: 'GROUP −฿75,000 lands on the 3rd enrolment: a package total for 3, not a price per head.' }
    },
    {
      id: 'best', name: 'Two rules, one discount',
      blurb: 'Sibling and referral both apply. Rules do not stack: the best single one wins.',
      token: { part: 'invoice', label: 'Net ฿300,000', opt: { state: 'open' } },
      camera: { at: ['rate', 'rule', 'quote', 'inv'], yaw: .7, pitch: .62, fit: .95 },
      steps: [
        { at: 'rate', act: 'scan', level: 0, code: [4, 5], say: 'Two rows apply: SIBLING −50,000 and REFERRAL −20,000 (the page example).' },
        { at: 'rule', act: 'best', level: 0, code: [6, 6], say: 'The dial passes every stop and settles on the larger one: SIBLING.' },
        { at: 'quote', act: 'print', level: 1, code: [7, 7], say: '350,000 − 50,000 = ฿300,000. REFERRAL is shown, not applied.' },
        { at: 'inv', act: 'print', level: 2, code: [8, 9], say: 'One discount on the invoice, never the sum of two.' },
        { at: 'ar', act: 'write', level: 3, code: [10, 10], set: { state: 'posted' }, say: 'DR 400300 Discount (contra) −50,000, tagged SIBLING.' }
      ],
      code: { lang: 'text', title: 'FD-P2-01 · best single discount', lines: [
        '// FD-P2-01 · Pricing rules (best single discount,',
        '//            no stacking: assumption, to be confirmed)',
        'ON enrolment.price:',
        '   SIBLING sibling enrolled  → −50,000       applies',
        '   REFERRAL referral         → −20,000       applies (example)',
        '   discount = best_applicable                 // SIBLING',
        '   net = base − discount                      // 300,000',
        'DR 110100 · Student AR          ฿300,000',
        'CR 400100 · Tuition Revenue     ฿350,000',
        'DR 400300 · Discount (contra)   −฿50,000 · SIBLING'
      ] },
      result: { title: 'Net price · best single discount', head: ['Rule', 'Discount', 'Applied'], rows: [
        ['SIBLING', '−฿50,000', 'yes'],
        ['REFERRAL (example)', '−฿20,000', 'no'],
        ['Net price', '฿300,000', '']
      ], note: 'Best single discount applies. The page marks no-stacking as an assumption still to be confirmed.' }
    },
    {
      id: 'tier4', name: '4-child family · DEF-01',
      blurb: 'UAT cycle 1: the sibling tier stopped at the 2nd child. Caught at pricing.',
      token: { part: 'invoice', label: 'Child 3 of 4', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['rate', 'rule', 'quote', 'inv'], yaw: .95, pitch: .5, fit: 1.04 },
      steps: [
        { at: 'rate', act: 'flip2', level: 0, code: [1, 1], say: 'UT-P2-01: a 4-child family. Each child must resolve its own rule record.' },
        { at: 'rule', act: 'stuck', level: 0, code: [2, 5], set: { state: 'error' }, say: 'Cycle 1: the tier never steps past the 2nd child. Children 3 and 4 get none.' },
        { at: 'rule', act: 'turn3', level: 0, code: [6, 7], set: { state: 'open' }, say: 'Fix: rule priority re-ordered, a dedicated 3rd / 4th-child tier key added.' },
        { at: 'quote', act: 'print', level: 1, code: [9, 9], say: 'Cycle 2: the tier steps up from the 1st to the 4th child.' },
        { at: 'inv', act: 'copies', level: 2, code: [10, 10], say: 'One invoice per family, with a line per child.' },
        { at: 'ar', act: 'write', level: 3, code: [11, 11], set: { state: 'posted' }, say: 'Every line bills to AR with the correct net amount and due date.' }
      ],
      code: { lang: 'text', title: 'Defect log · DEF-P2-01', lines: [
        'DEF-P2-01 · UT-01 pricing · HIGH',
        'Symptom   sibling discount not applied to the 3rd and',
        '          4th child: only the 2nd child got a tier',
        'Cause     rule priority picked the 2-child condition tier',
        '          and never stepped up beyond it',
        'Fix       re-order the rule priority',
        '          add a dedicated 3rd / 4th-child tier key',
        'Days      3',
        'Retest    PASS · cycle 2 (after fix)',
        'UT-P2-03  one invoice per family with a line per child',
        'Assurance override > surcharge > tiered discount > base'
      ] },
      result: { title: 'DEF-P2-01 · raised, fixed, retested', head: ['UAT cycle', 'Sibling tier', 'Result'], rows: [
        ['1', 'stops at the 2nd child', 'defect · HIGH'],
        ['2', 'steps up 1st → 4th child', 'PASS']
      ], note: 'A go-live blocker, caught at pricing and not after invoicing. Closed with a clean regression retest.' }
    },
    {
      id: 'inst', name: 'INST2 · 50% + 50%',
      blurb: 'Instalment terms: one invoice, two due dates, the first half paid.',
      token: { part: 'invoice', label: 'INST2', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['inv', 'ar', 'desk', 'age', 'dun', 'pay'], yaw: .5, pitch: .58, fit: .92 },
      steps: [
        { at: 'inv', act: 'copies', level: 2, code: [1, 4], say: 'Terms INST2: 50% + 50%, due in month 1 and month 3.' },
        { at: 'ar', act: 'write', level: 3, code: [5, 6], set: { state: 'posted' }, say: 'The instalment plan generates the due dates. Each line stays clearable.' },
        { at: 'age', act: 'age1', level: 3, code: [9, 10], say: 'Aging counts from each line\'s own due date. Nothing is overdue: CURRENT.' },
        { at: 'dun', act: 'skip', level: 4, code: [9, 10], say: 'The dunning run respects the per-line term. No letter.' },
        { at: 'pay', act: 'partial', level: 5, code: [7, 8], set: { state: 'cleared' }, say: 'The first 50% arrives and clears its share. The residual stays open.',
          emit: [{ token: 'coin', to: 'ar', kind: 'air', label: '50%' }] }
      ],
      code: { lang: 'config', title: 'Payment terms · UT-P2-08 / 09', lines: [
        '// PAYMENT TERMS',
        'NT30   Net 30 days',
        'INST2  50% + 50% (month 1 + 3)',
        'INST4  25% × 4 instalments',
        'UT-P2-08 · Payment terms · split & partial payments',
        '  instalment plan (50/50, 25×4) generates correct due dates',
        '  partial payment clears proportionally,',
        '  leaves residual open',
        'UT-P2-09 · Mixed payment terms across siblings',
        '  due dates derive per line, not per household'
      ] },
      result: { title: 'INST2 on one invoice', head: ['Instalment', 'Share', 'Status'], rows: [
        ['1 · month 1', '50%', 'paid · cleared'],
        ['2 · month 3', '50%', 'open · CURRENT']
      ], note: 'Siblings on different terms are billed and chased independently: due dates derive per line.' }
    },
    {
      id: 'walk', name: 'Overdue · L1 to L3',
      blurb: 'An unpaid invoice walks the aging buckets. Each bucket fires its dunning level.',
      token: { part: 'invoice', label: 'Open item', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['ar', 'desk', 'age', 'dun'], yaw: .78, pitch: .5, fit: .88 },
      steps: [
        { at: 'ar', act: 'read', level: 3, code: [1, 3], say: 'FD-P2-02: for each open item, overdue = today − due date.' },
        { at: 'age', act: 'age2', level: 3, code: [5, 5], say: '1 to 15 days overdue: the item drops into bucket WARN.' },
        { at: 'dun', act: 'send1', level: 4, code: [8, 8], say: 'Dunning L1: Day+15 soft reminder, no penalty.',
          emit: [{ token: 'letter', to: 'ar', kind: 'air', label: 'L1' }] },
        { at: 'age', act: 'age3', level: 3, code: [6, 6], say: 'Still unpaid. 16 to 30 days: bucket FORMAL.' },
        { at: 'dun', act: 'send2', level: 4, code: [9, 9], say: 'Dunning L2: Day+30 formal notice and academic warning.',
          emit: [{ token: 'letter', to: 'ar', kind: 'air', label: 'L2' }] },
        { at: 'age', act: 'age4', level: 3, code: [7, 7], set: { state: 'error' }, say: 'Over 30 days: bucket ESCALATE.' },
        { at: 'dun', act: 'send3', level: 4, code: [10, 10], say: 'Dunning L3: Day+45 director escalation and enrolment hold.',
          emit: [{ token: 'letter', to: 'ar', kind: 'air', label: 'L3' }] }
      ],
      code: { lang: 'text', title: 'FD-P2-02 · AR aging → dunning trigger', lines: [
        '// FD-P2-02 · AR aging → dunning trigger',
        'FOR EACH open_item:',
        '   overdue = today − due_date',
        '   0      → CURRENT',
        '   1–15   → WARN        // Dunning L1',
        '   16–30  → FORMAL      // Dunning L2',
        '   >30    → ESCALATE    // Dunning L3',
        'L1  Day+15 soft reminder (no penalty)',
        'L2  Day+30 formal notice + academic warning',
        'L3  Day+45 director escalation + enrolment hold'
      ] },
      result: { title: 'Aging bucket → dunning action', head: ['Aging bucket', 'Status', 'Dunning action'], rows: [
        ['0 days', 'CURRENT', 'Within terms, no action'],
        ['1–15', 'WARN · L1', 'Day+15 soft reminder (no penalty)'],
        ['16–30', 'FORMAL · L2', 'Day+30 formal notice + academic warning'],
        ['> 30', 'ESCALATE · L3', 'Day+45 director escalation + enrolment hold']
      ], note: 'The bucket-to-dunning mapping is the configured logic. Average days overdue moved from 42 to 12.' }
    },
    {
      id: 'sameday', name: 'Paid on the run day',
      blurb: 'DEF-P2-02: a same-day-cleared invoice must not advance a dunning level.',
      token: { part: 'invoice', label: 'Paid today', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['age', 'dun', 'pay'], yaw: .4, pitch: .52, fit: .88 },
      steps: [
        { at: 'ar', act: 'read', level: 3, code: [1, 1], say: 'An open item at dunning L1. The family pays on the day of the dunning run.' },
        { at: 'age', act: 'age2', level: 3, code: [2, 3], say: 'When the run starts, the item still sits in bucket 1–15.' },
        { at: 'dun', act: 'misfire', level: 4, code: [4, 5], set: { state: 'error' }, say: 'Cycle 1: the run read open status before the payment committed. L2 went out.' },
        { at: 'dun', act: 'skip', level: 4, code: [6, 7], set: { state: 'open' }, say: 'Fix: re-check open status at run time, exclude same-day clearings.' },
        { at: 'pay', act: 'pay', level: 5, code: [10, 10], set: { state: 'cleared' }, say: 'Payment Matching clears the item. No letter for an invoice already paid.',
          emit: [{ token: 'coin', to: 'ar', kind: 'air', label: 'cleared' }] }
      ],
      code: { lang: 'text', title: 'Defect log · DEF-P2-02', lines: [
        'DEF-P2-02 · UT-06 dunning · HIGH',
        'Symptom   a same-day-cleared invoice still advanced',
        '          to dunning level 2',
        'Cause     the dunning run read open status before',
        '          the payment posting committed',
        'Fix       re-check open status at run time',
        '          exclude same-day clearings from the selection',
        'Days      2',
        'Retest    PASS',
        'Assurance no family is dunned for an invoice already paid'
      ] },
      result: { title: 'DEF-P2-02 · raised, fixed, retested', head: ['UAT cycle', 'Dunning run', 'Result'], rows: [
        ['1', 'cleared invoice advances to L2', 'defect · HIGH'],
        ['2', 'same-day clearing excluded', 'PASS']
      ], note: 'An item only advances a dunning level when it is genuinely overdue at run time.' }
    },
    {
      id: 'residual', name: 'Residual of ฿1 or less',
      blurb: 'DEF-P2-05: a rounding residual must not block a fully paid invoice.',
      token: { part: 'invoice', label: 'Residual ≤ ฿1', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['age', 'dun', 'pay'], yaw: -.25, pitch: .5, fit: .9 },
      steps: [
        { at: 'ar', act: 'read', level: 3, code: [1, 1], say: 'UT-P2-08: an invoice paid in parts. Rounding leaves ฿1 or less.' },
        { at: 'age', act: 'age1', level: 3, code: [2, 3], say: 'Not overdue, yet the item cannot leave the open-items view.' },
        { at: 'pay', act: 'short', level: 5, code: [4, 4], set: { state: 'error' }, say: 'Cycle 1: no tolerance on the residual. Clearing is blocked.' },
        { at: 'pay', act: 'settle', level: 5, code: [5, 6], set: { state: 'cleared' }, say: 'Fix: an auto-write-off tolerance for a residual of ฿1 or less.',
          emit: [{ token: 'coin', to: 'ar', kind: 'air', label: 'cleared' }] }
      ],
      code: { lang: 'text', title: 'Defect log · DEF-P2-05', lines: [
        'DEF-P2-05 · UT-08 partial pay · LOW',
        'Symptom   a ≤฿1 rounding residual blocked clearing of an',
        '          otherwise fully-paid invoice',
        'Cause     no tolerance on the residual amount',
        'Fix       auto-write-off tolerance for a ≤฿1 residual',
        '          so trivial differences clear',
        'Days      1',
        'Retest    PASS',
        'Assurance a trivial rounding residual never blocks an',
        '          otherwise fully-paid invoice'
      ] },
      result: { title: 'DEF-P2-05 · raised, fixed, retested', head: ['UAT cycle', 'Residual ≤ ฿1', 'Result'], rows: [
        ['1', 'stays open, blocks clearing', 'defect · LOW'],
        ['2', 'auto-written-off', 'PASS']
      ], note: 'Instalment and partial payments clear to the cent. A trivial residual is written off, not stuck.' }
    },
    {
      id: 'credit', name: 'Credit memo · exposure',
      blurb: 'A cancellation reverses the invoice. Open credit memos must reduce exposure.',
      token: { part: 'credit', label: 'Credit memo', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['inv', 'ar', 'desk', 'age'], yaw: 1.0, pitch: .5, fit: .9 },
      steps: [
        { at: 'inv', act: 'void', level: 2, code: [1, 2], say: 'UT-P2-03: a billing document is cancelled.' },
        { at: 'ar', act: 'read', level: 3, code: [2, 2], say: 'Its AR line is still an open item on 110100.' },
        { at: 'desk', act: 'reverse', level: 3, code: [2, 2], set: { state: 'posted' }, say: 'The cancellation fully reverses the invoice and the AR line.' },
        { at: 'desk', act: 'refuse', level: 3, code: [6, 9], set: { state: 'error' }, say: 'DEF-P2-03: the limit check summed debits only and ignored the credit memo.' },
        { at: 'desk', act: 'credit', level: 3, code: [10, 11], set: { state: 'posted' }, say: 'Fix: open credit memos count in the exposure. The limit sees the net.',
          emit: [{ token: 'credit', to: 'ar', kind: 'air', label: 'net exposure' }] },
        { at: 'age', act: 'age1', level: 3, code: [12, 12], say: 'In the aging view, credit memos net against the right age band.' }
      ],
      code: { lang: 'text', title: 'UT-P2-03 / 05 · DEF-P2-03', lines: [
        'UT-P2-03 · Billing document · invoice from pricing',
        '  cancellation reverses the invoice and the AR line',
        'UT-P2-05 · Credit control · credit-limit check',
        '  open credit memos reduce exposure, not just debits',
        '  blocked family routes to a release worklist',
        'DEF-P2-03 · UT-05 credit check · MED',
        'Symptom   credit-limit check used gross exposure,',
        '          ignoring open credit memos',
        'Cause     exposure calculation summed debits only',
        'Fix       include open credit memos in the exposure',
        'Days      2          Retest   PASS',
        'UT-P2-07  credit memos net against the right age band'
      ] },
      result: { title: 'DEF-P2-03 · raised, fixed, retested', head: ['UAT cycle', 'Exposure', 'Result'], rows: [
        ['1', 'gross, debits only', 'defect · MED'],
        ['2', 'net of open credit memos', 'PASS']
      ], note: 'The credit check reflects true net exposure: a family is neither wrongly blocked nor over-extended.' }
    }
  ]
});
