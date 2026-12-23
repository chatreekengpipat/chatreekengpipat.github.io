/* Scenario stage · project3.html · world "academy", movers kit.
   The Star Reward loyalty plant: the commendation desk feeds the assign engine
   by belt and the bulk import by robot arm; the belt carries the award through
   the star balance to the star log (the hub) and round to the rank ladder and
   the LINE notifier. A floor robot takes redemptions from the student portal
   to the reward shelf, whose belt merges back into the log. Every rule, table, ID and figure
   below is on the page; the concept runs say so and show no invented figure. */
CKStage.define('project3', {
  world: 'academy',
  kits: ['movers'],
  hub: 'log',
  levels: ['Request', 'Validate', 'Write', 'Rank', 'Notify'],
  camera: { yaw: .62, pitch: .62, fit: 1.06, phone: { pitch: .68 } },
  stations: [
    { id: 'imp', part: 'importer', at: [-4.7, -1.8], opt: { label: 'IMPORT', rows: 6, bad: 4 }, label: 'Bulk import', sub: 'one row = one star',
      about: 'One standard Excel file for every supervisor: Reason, Year, Class, Email, Sender, all required. Rows are matched by e-mail and counted per student.' },
    { id: 'list', part: 'reader', at: [-4.7, 0], opt: { label: 'COMMEND' }, label: 'Commend list', sub: 'find student · award + reason',
      about: 'The Commendation List: a searchable roster where a supervisor finds a student, opens the commendation panel and awards stars with a required comment.' },
    { id: 'assign', part: 'engine', at: [-2.3, 0], opt: { label: 'ASSIGN', count: 24, add: 1 }, label: 'Bulk Assign', sub: 'Loyalty › Bulk Assign',
      about: 'The assignment routine of FD-P3-02. It must iterate over every selected student. DEF-001 was a loop that exited after the first.' },
    { id: 'bal', part: 'dispenser', at: [.1, 0], opt: { label: 'BALANCE' }, label: 'Star Balance', sub: 'Loyalty › Star Balance',
      about: 'Entity Student Star Balance: Current Balance, Lifetime Earned and Total Redeemed per student, branch and academic year.' },
    { id: 'log', part: 'hub', at: [2.5, 0], opt: { label: 'STAR LOG' }, label: 'Star log', sub: 'Loyalty › Transaction Log',
      about: 'Entity Star Transaction Log: Log ID, Student ID, Action (A = Assign, R = Redeem), Stars, Reason, who and when. Every transaction is traceable here.' },
    { id: 'rank', part: 'ladder', at: [1.4, -1.8], flip: true, opt: { label: 'RANK', tier: 1 }, label: 'Rank tiers', sub: 'Bronze to Platinum',
      about: 'Lifetime stars roll up into ranks: Bronze 1 to 24, Silver 25 to 59, Gold 60 to 99, Platinum 100 and up. Every lower bound is inclusive.' },
    { id: 'line', part: 'notifier', at: [-1, -1.8], flip: true, opt: { label: 'LINE' }, label: 'LINE notify', sub: 'student + parent · 2 targets',
      about: 'Each commendation has two LINE targets, the student and a parent. Delivery is tracked per target: Success or Expired.' },
    { id: 'portal', part: 'reader', at: [-4.3, 2.5], opt: { label: 'PORTAL' }, label: 'Student Portal', sub: 'balance & history',
      about: 'Module flow step 4: the student views the star balance and its history in the Student Portal.' },
    { id: 'redeem', part: 'shelf', at: [-.7, 2.5], opt: { label: 'REDEEM' }, label: 'Redemption', sub: 'Loyalty › Redemption / Voucher',
      about: 'Module flow step 5: redemption with voucher validation. UAT verified partial and full redemption, balance verification and no duplicate use of a voucher.' },
    { id: 'camp', part: 'beacon', at: [3.2, 2.5], flip: true, opt: { label: 'CAMPAIGN', sign: 'EVENT' }, label: 'Campaign', sub: 'award on configured events',
      about: 'Campaign triggers: an automated points award on configured events. One of the acceptance criteria verified in UAT.' }
  ],
  tracks: [
    { id: 'spine', kind: 'belt', via: ['list', 'assign', 'bal', [1.3, 0], 'log', [4.1, 0], [4.1, -1.8], 'rank', 'line'] },
    { id: 'file', kind: 'arm', via: ['imp', 'assign'], opt: { side: 1, grip: .42 } },
    { id: 'floor', kind: 'amr', via: ['portal', 'redeem'] },
    { id: 'merge', kind: 'belt', via: ['redeem', [1.3, 2.5], [1.3, 0], 'log'] },
    { id: 'event', kind: 'air', via: ['camp', 'assign'] }
  ],
  scenarios: [
    {
      id: 'commend', name: 'One star · 24 to 25',
      blurb: 'The recognition loop on a tier boundary: one star lifts Bronze to Silver.',
      token: { part: 'card', label: '24 ★ Bronze', opt: { tier: 'bronze', state: 'open' } },
      camera: { yaw: .5, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'list', act: 'scan', level: 0, code: [1, 1], say: 'Step 1: the supervisor finds the student and opens the commendation panel.' },
        { at: 'assign', act: 'count', level: 1, code: [2, 2], say: 'Step 2: one star with the required comment. Lifetime stars go from 24 to 25.' },
        { at: 'bal', act: 'drop', level: 2, code: [3, 4], say: 'Star Balance: Current Balance and Lifetime Earned move together.' },
        { at: 'log', act: 'post', level: 2, code: [5, 7], set: { state: 'posted' }, say: 'Transaction Log: action A, the stars, the reason, who and when.' },
        { at: 'rank', act: 'up12', level: 3, code: [8, 12], set: { tier: 'silver' }, say: 'Recalc fires after the balance commits. 25 is the inclusive floor of Silver.' },
        { at: 'line', act: 'send', level: 4, code: [13, 14], say: 'Step 3: LINE goes to 2 targets, student and parent. Each delivery is tracked.' }
      ],
      code: { lang: 'text', title: 'Recognition loop · rank tiers', lines: [
        'STEP 1  Find & open      roster, commendation panel',
        'STEP 2  Award + reason   star count, required comment',
        'Student Star Balance',
        '  Current Balance  Dec(7,0)  + 1     Lifetime Earned  24 -> 25',
        'Star Transaction Log',
        '  Action  Char(1)   A = Assign      Stars  Dec(5,0)  1',
        '  Reason  Char(50)  Assigned By / Timestamp',
        'Rank tiers, lifetime stars',
        '  Bronze      1 - 24',
        '  Silver     25 - 59    lower bound is inclusive',
        '  Gold       60 - 99',
        '  Platinum  100 +',
        'STEP 3  Notify over LINE   2 targets, status per target',
        '  student  Success        parent  Success'
      ] },
      result: { title: 'Tier boundaries · UT-P3-04', head: ['Lifetime stars', 'Tier', 'Rule'], rows: [
        ['24', 'Bronze', 'stays Bronze'],
        ['25', 'Silver', 'inclusive lower bound'],
        ['59 / 60', 'Silver / Gold', 'no off-by-one'],
        ['99 / 100', 'Gold / Platinum', 'exactly at the boundary']
      ], note: 'An award that lands exactly on a boundary promotes. The tier never lags the committed balance.' }
    },
    {
      id: 'import', name: 'Bulk import · one file',
      blurb: 'One standard Excel file awards many students in a single validated pass.',
      token: { part: 'sheet', label: '6 rows', opt: { state: 'open' } },
      camera: { yaw: -.4, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'imp', act: 'import', level: 1, code: [1, 10], say: '03 VALIDATE: six rows, one row = one star, each matched by its Email.' },
        { at: 'assign', act: 'count', level: 1, code: [2, 3], say: 'Rows are counted per student: student.a carries 2 rows, so 2 stars.' },
        { at: 'bal', act: 'burst', level: 2, code: [11, 11], say: '04 WRITE: a bulk upsert of every balance, atomically.' },
        { at: 'log', act: 'post', level: 2, code: [11, 11], set: { state: 'posted' }, say: 'One logged transaction per star, the same audit trail as a single award.' },
        { at: 'rank', act: 'hold', level: 3, code: [12, 12], say: 'Each rank is recalculated against the new lifetime total.' },
        { at: 'line', act: 'send', level: 4, code: [12, 12], say: '05 NOTIFY: the same LINE push to student and parent.' }
      ],
      code: { lang: 'text', title: 'Standard import template · 6 rows', lines: [
        '   A Reason *  B Year *  C Class *            D Email *',
        '1  Assignment   9  Pre-IGCSE Physics          student.a',
        '2  Assignment   9  Pre-IGCSE Physics          student.a',
        '3  Q&A          9  Pre-IGCSE Math             student.b',
        '4  Activity    11  IGCSE Further Math         student.c',
        '5  Activity    11  IGCSE Further Math         student.c',
        '6  Engagement  12  International AS-Level Physics  student.d',
        '01 PREPARE   the one approved Excel format',
        '02 UPLOAD    from the Commendation List',
        '03 VALIDATE  match by e-mail, count rows, flag unknown',
        '04 WRITE     bulk upsert: balances + transaction log',
        '05 NOTIFY    LINE push to student & parent, recompute rank'
      ] },
      result: { title: 'Stars per student', head: ['Email (match key)', 'Rows', 'Stars'], rows: [
        ['student.a', '2', '2'],
        ['student.b', '1', '1'],
        ['student.c', '2', '2'],
        ['student.d', '1', '1']
      ], note: 'One file, many students: every row validated and written in a single pass, with the same audit trail.' }
    },
    {
      id: 'def001', name: 'DEF-001 · silent skip',
      blurb: 'The defect UAT Cycle 1 caught: only the first student got the stars.',
      token: { part: 'sheet', label: '6 selected', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['imp', 'assign', 'bal', 'log'], yaw: -.3, pitch: .64, fit: .92 },
      steps: [
        { at: 'imp', act: 'import', level: 0, code: [1, 2], say: 'UAT Cycle 1: one bulk award for six selected students goes in.' },
        { at: 'assign', act: 'stall', level: 1, code: [3, 3], set: { state: 'error' }, say: 'The loop exits after the first iteration. No error is raised.' },
        { at: 'bal', act: 'drop', level: 2, code: [4, 7], say: 'ST-1001 gets its stars: the balance and one log row are written.' },
        { at: 'bal', act: 'skip', level: 2, code: [9, 11], say: 'ST-1002 to ST-1006 are skipped. Nothing tells the user.' },
        { at: 'log', act: 'log', level: 2, code: [12, 12], say: 'The log holds one ASSIGN row. Severity P1: it fails with no message.' }
      ],
      code: { lang: 'text', title: 'FD-P3-02 · bulk-assign fix spec', lines: [
        '// FD-P3-02 · DEF-001 corrected behaviour',
        'FUNCTION assign_stars(selected[], stars, reason, user):',
        '  FOR EACH student IN selected:  // defect stopped after the 1st',
        '    bal = find_balance(student, current_year)',
        '    IF bal not exists -> create_balance(student, stars)',
        '    ELSE -> bal.current += stars; bal.earned += stars',
        '    write_log(student, action = A, stars, reason, user)',
        '  COMMIT all updates atomically  // all-or-nothing',
        'ASSIGN  -> ST-1001',
        'SKIPPED -> ST-1002 (loop exited)',
        'SKIPPED -> ST-1006 (loop exited)',
        'PROCESSED 1 / 6   5 silently skipped'
      ] },
      result: { title: 'DEF-001 · found in Cycle 1', head: ['Student', 'Result'], rows: [
        ['ST-1001', 'ASSIGN'],
        ['ST-1002 to ST-1006', 'SKIPPED, loop exited'],
        ['Message to the user', 'none']
      ], note: 'Entry-level blocker, P1. Found by testing multi-student selection instead of the happy path.' }
    },
    {
      id: 'rerun', name: 'Same batch, run twice',
      blurb: 'A retry of an applied batch must not award the same stars again.',
      token: { part: 'sheet', label: 'same batch', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { yaw: .3, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'imp', act: 'dup', level: 1, code: [1, 3], say: 'Second run: every row is checked on its key (student, batch, reason).' },
        { at: 'bal', act: 'skip', level: 2, code: [4, 5], set: { state: 'open' }, say: 'Already applied rows are rejected, not re-posted. No balance moves.' },
        { at: 'log', act: 'log', level: 2, code: [6, 6], say: 'The batch summary reports the rows skipped as duplicates.' },
        { at: 'rank', act: 'hold', level: 3, code: [7, 10], say: 'The same award only ever counts once, so no rank moves either.' }
      ],
      code: { lang: 'text', title: 'UT-P3-08 · idempotency', lines: [
        'UT-P3-08  Duplicate-award prevention · 9 steps',
        '  Re-submitting the same award is applied once',
        '  Idempotency key on (student, batch, reason)',
        '  An already-applied row is rejected, not re-posted',
        '  A retry after a timeout does not double-award',
        '  The batch summary reports rows skipped as duplicates',
        'DEF-P3-04  HIGH  re-running an import re-awarded points',
        '  root cause   no idempotency key',
        '  fix          dedupe on a batch key, report as skipped',
        '  retest       PASS'
      ] },
      result: { title: 'Re-run of one batch', head: ['Run', 'Rows applied', 'Balance'], rows: [
        ['First run', 'every valid row', 'incremented'],
        ['Second run, same batch', 'none, skipped as duplicates', 'unchanged']
      ], note: 'DEF-P3-04, fixed: a retry or a re-run can never inflate a student balance.' }
    },
    {
      id: 'reverse', name: 'Mis-award reversed',
      blurb: 'A star given by mistake comes off again, and the rank follows it down.',
      token: { part: 'card', label: '25 ★ Silver', opt: { tier: 'silver', state: 'posted' } },
      camera: { yaw: .42, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'list', act: 'scan', level: 0, code: [1, 1], say: 'A star was awarded by mistake. The supervisor opens the student again.' },
        { at: 'assign', act: 'reverse', level: 1, code: [2, 4], set: { state: 'open' }, say: 'The reversal subtracts the exact amount: 25 back to 24.' },
        { at: 'bal', act: 'take', level: 2, code: [3, 3], say: 'The star leaves the balance. It cannot reverse more than was awarded.' },
        { at: 'log', act: 'post', level: 2, code: [5, 5], say: 'A logged reversal transaction references the original award.' },
        { at: 'rank', act: 'down21', level: 3, code: [6, 10], set: { tier: 'bronze' }, say: 'Tier recalc fires on reversals too: Silver back to Bronze.' }
      ],
      code: { lang: 'text', title: 'UT-P3-05 · points reversal', lines: [
        'UT-P3-05  Points reversal · mis-award correction · 9 steps',
        '  Reversing a mis-award subtracts the exact amount',
        '  Cannot reverse more than was awarded (no negative balance)',
        '  Double-reversal of one award is blocked',
        '  A logged reversal transaction references the original',
        '  Reversal re-triggers tier recalc (can downgrade)',
        'DEF-P3-03  MED  balance corrected, rank not downgraded',
        '  root cause   reversal never re-triggered tier recalc',
        '  fix          fire tier recalc on reversals too',
        '  retest       PASS'
      ] },
      result: { title: 'Reversal · before and after the fix', head: ['After a reversal', 'DEF-P3-03', 'Fixed'], rows: [
        ['Balance', 'corrected', 'corrected'],
        ['Rank', 'kept the old tier', 'recomputed, can downgrade']
      ], note: 'A downgraded student never keeps a rank they no longer qualify for.' }
    },
    {
      id: 'expired', name: 'LINE target expired',
      blurb: 'The award posts. One of the two LINE targets never receives it.',
      token: { part: 'card', label: '1 ★ award', opt: { tier: 'bronze', state: 'open' } },
      camera: { yaw: .78, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'list', act: 'scan', level: 0, code: [1, 4], say: 'One star with the comment: Great class participation today.' },
        { at: 'assign', act: 'count', level: 1, code: [4, 4], say: 'The star is awarded once, with its reason.' },
        { at: 'bal', act: 'drop', level: 2, code: [4, 4], say: 'Balance increments and the transaction is logged.' },
        { at: 'log', act: 'post', level: 2, code: [1, 1], set: { state: 'posted' }, say: 'The message record keeps the sender, the stars, the message and both targets.' },
        { at: 'line', act: 'lapseL', level: 4, code: [6, 7], set: { state: 'open' }, say: 'Student target: Expired. Parent: Success. Staff see it and follow up.' }
      ],
      code: { lang: 'text', title: 'Student Commendation Message List', lines: [
        'Stars  Message                              Student  Parent',
        '3      Excellent work on your assignment.   Success  Success',
        '2      You nailed it, keep it up.           Success  Success',
        '1      Great class participation today.     Expired  Success',
        '5      Top of the cohort this term.         Success  Success',
        'LINE targets per commendation: 2 (student + parent)',
        'Expired = never linked, or the push window lapsed'
      ] },
      result: { title: 'Delivery per LINE target', head: ['Target', 'Status'], rows: [
        ['Student', 'Expired'],
        ['Parent', 'Success']
      ], note: 'Delivery is tracked per target, so a lapsed push is surfaced for follow-up instead of lost.' }
    },
    {
      id: 'enrol', name: 'New student enrolled',
      blurb: 'Onboarding: one deduplicated member who starts at zero stars, Bronze.',
      token: { part: 'card', label: 'new student', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .5, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'list', act: 'enrol', level: 0, code: [3, 3], say: 'A new student is created. Required identity fields are enforced.' },
        { at: 'bal', act: 'skip', level: 1, code: [7, 13], say: 'The balance record opens at zero. No star is dispensed.' },
        { at: 'log', act: 'find', level: 1, code: [4, 4], say: 'Duplicate enrolment of the same student is blocked.' },
        { at: 'log', act: 'post', level: 2, code: [6, 6], set: { state: 'posted' }, say: 'Onboarding writes an auditable creation record.' },
        { at: 'rank', act: 'hold1', level: 3, code: [2, 2], set: { tier: 'bronze' }, say: 'The member starts at 0 stars, Bronze by default.' }
      ],
      code: { lang: 'text', title: 'UT-P3-07 · member enrollment', lines: [
        'UT-P3-07  Member enrollment · new-student onboarding · 8 steps',
        '  A new student starts at 0 stars, Bronze by default',
        '  Required identity fields enforced on create',
        '  Duplicate enrollment of the same student blocked',
        '  A new member is immediately eligible for bulk import',
        '  Onboarding writes an auditable creation record',
        'Entity: Student Star Balance',
        '  Student ID (key)   Char(10)   unique student identifier',
        '  Branch (key)       Char(4)    1100 / 1200 / 1300',
        '  Academic Year      Char(4)',
        '  Current Balance    Dec(7,0)   0',
        '  Lifetime Earned    Dec(7,0)   0',
        '  Total Redeemed     Dec(7,0)   0'
      ] },
      result: { title: 'A member on day one', head: ['Field', 'Value'], rows: [
        ['Current Balance', '0'],
        ['Lifetime Earned', '0'],
        ['Rank', 'Bronze'],
        ['Bulk import', 'eligible at once']
      ], note: 'Every new student enters as a valid, deduplicated Bronze member. No duplicate loyalty record is possible.' }
    },
    {
      id: 'campaign', name: 'Campaign trigger',
      blurb: 'Concept run: a configured event awards stars with no one clicking.',
      token: { part: 'star', label: 'event', opt: {} },
      camera: { yaw: .2, pitch: .64, fit: 1.06 },
      steps: [
        { at: 'camp', act: 'fire', level: 0, code: [4, 4], say: 'A configured event fires the campaign trigger.' },
        { at: 'assign', act: 'count', level: 1, code: [7, 8], say: 'The configured earn rule awards the exact star amount, once.' },
        { at: 'bal', act: 'drop', level: 2, code: [10, 10], set: { state: 'posted' }, say: 'The balance increments atomically: no partial write.' },
        { at: 'log', act: 'log', level: 2, code: [9, 9], say: 'The award reason and the source event are stored on the transaction.' },
        { at: 'rank', act: 'hold', level: 3, code: [6, 6], say: 'Like every award, it is traceable in the star log and feeds the rank.' }
      ],
      code: { lang: 'text', title: 'Validation scope · campaign triggers', lines: [
        'Acceptance criteria verified in UAT',
        '  Voucher security controls  no duplicate redemption',
        '  Points redemption logic    partial vs full, balance check',
        '  Campaign triggers          automated award, configured events',
        '  Regression testing         single assignment still works',
        '  Audit trail                every transaction in the star log',
        'UT-P3-01  Points accrual · earn rules · 9 steps',
        '  Configured earn rule awards the exact star amount',
        '  Award reason and source event are stored on the transaction',
        '  Balance increments atomically, no partial write'
      ] },
      result: { title: 'What the test must show', head: ['Check', 'Expected'], rows: [
        ['Trigger', 'fires on the configured event'],
        ['Award', 'the configured amount, once'],
        ['Transaction', 'reason and source event stored']
      ], note: 'Concept run of a validated scope item. No campaign figures are claimed.' }
    },
    {
      id: 'redeem', name: 'A reward redeemed',
      blurb: 'Concept run of module flow step 5: stars go out, a reward comes out.',
      token: { part: 'card', label: '86 ★ Gold', opt: { tier: 'gold', state: 'posted' } },
      stream: { count: 1 },
      camera: { at: ['portal', 'redeem', 'bal', 'log', 'rank'], yaw: .34, pitch: .64 },
      steps: [
        { at: 'portal', act: 'scan', level: 0, code: [5, 5], say: 'Student Portal: the student views the balance and its history.' },
        { at: 'redeem', act: 'redeem', level: 1, code: [6, 6], say: 'Redemption / Voucher: the voucher is validated and the reward released.',
          emit: [{ token: 'star', to: 'bal', kind: 'air', label: 'stars out' }, { token: 'box', to: 'portal', kind: 'air', label: 'reward' }] },
        { at: 'log', act: 'post', level: 2, code: [7, 12], say: 'Action R is logged. Current Balance falls, Total Redeemed rises.' },
        { at: 'rank', act: 'hold3', level: 3, code: [11, 11], say: 'The tier is driven by lifetime stars: Gold holds.' }
      ],
      code: { lang: 'text', title: 'XeerSoft module flow · data model', lines: [
        '#  Process step                        Function',
        '1  Teacher assigns stars, multi-select Loyalty › Bulk Assign',
        '2  Update per-student balance          Loyalty › Star Balance',
        '3  Log every transaction               Loyalty › Transaction Log',
        '4  Student views balance & history     Student Portal',
        '5  Redemption + voucher validation     Loyalty › Redemption',
        'Star Transaction Log',
        '  Action   Char(1)    A = Assign · R = Redeem',
        'Student Star Balance',
        '  Current Balance    stars available now',
        '  Lifetime Earned    total ever earned',
        '  Total Redeemed     total ever redeemed'
      ] },
      result: { title: 'What a redemption moves', head: ['Field', 'Effect'], rows: [
        ['Current Balance', 'down by the stars redeemed'],
        ['Total Redeemed', 'up by the same amount'],
        ['Lifetime Earned', 'unchanged'],
        ['Transaction Log', 'one row, Action R']
      ], note: 'Concept run. The page states no reward prices, so none are shown.' }
    },
    {
      id: 'short', name: 'Too few stars',
      blurb: 'Concept run of the balance check: a redemption the balance cannot cover.',
      token: { part: 'card', label: '6 ★ Bronze', opt: { tier: 'bronze', state: 'posted' } },
      stream: { count: 0 },
      camera: { at: ['portal', 'redeem', 'log', 'rank'], yaw: .7, pitch: .64 },
      steps: [
        { at: 'portal', act: 'scan', level: 0, code: [7, 8], say: 'Student Portal: a student with 6 stars asks for a reward.' },
        { at: 'redeem', act: 'refuse', level: 1, code: [2, 3], set: { state: 'error' }, say: 'Balance verification fails: the reward needs more stars. Refused.' },
        { at: 'log', act: 'find', level: 2, code: [9, 10], say: 'Nothing is posted: no R row, and the Current Balance stays at 6.' },
        { at: 'rank', act: 'hold1', level: 3, code: [5, 6], say: 'No balance is ever written negative or partial. The rank is untouched.' }
      ],
      code: { lang: 'text', title: 'Validation scope · redemption', lines: [
        'Acceptance criteria verified in UAT',
        '  Points redemption logic     partial vs full redemption',
        '                              balance verification',
        '  Voucher security controls   no duplicate redemption',
        'UT-P3-01 assurance',
        '  can never write a negative or partial balance',
        'Student Star Balance',
        '  Current Balance   Dec(7,0)   6    stars available now',
        'request   a reward that needs more stars than 6 (sim)',
        'verdict   refused, nothing posted'
      ] },
      result: { title: 'A refused redemption', head: ['Check', 'Outcome'], rows: [
        ['Balance verification', 'fails'],
        ['Redemption', 'refused'],
        ['Transaction Log', 'no row'],
        ['Current Balance', '6, unchanged']
      ], note: 'Concept scenario. The reward cost is not on the page, so no figure is invented for it.' }
    }
  ]
});
