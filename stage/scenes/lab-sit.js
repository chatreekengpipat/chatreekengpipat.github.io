/* Scenario stage · fi-tax-lab/sit.html · worlds "systems" + "ledger" + "taxline", movers kit.
   An L-shaped SIT floor: the back row runs the check block (pre-checks, the posting event in
   QAS, Manage Journal Entries, JVA, the Tax step), the right column runs GL review and the
   AQ / AL stamp, a mobile robot takes a blocked step to the bin. Every id, code, step number and
   document number below is printed on the page; nothing is added. */
CKStage.define('lab-sit', {
  world: ['systems', 'ledger', 'taxline'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'S',
  levels: ['Pre-check', 'Posting', 'JE · JVA', 'Tax step', 'GL review', 'AQ · AL'],
  camera: { yaw: -0.5, pitch: 0.55, fit: 1.12, phone: { pitch: 0.62, fit: 0.95 } },
  stations: [
    { id: 'pre', part: 'systems:bench', at: [-5.0, -1.9], opt: { name: 'PRE-CHECK', checks: 4, failAt: 1 },
      label: 'Pre-checks', sub: 'ME23N · BP · KE53 · FTXP',
      about: 'ก่อน invoice post: ME23N PO item → Invoice tab: tax code · BP WHT tab ของ supplier ทุกราย · KE53 segment · T001 สกุล LC1 · FTXP rates' },
    { id: 'evt', part: 'systems:tower', at: [-2.6, -1.9], opt: { name: 'QAS' },
      label: 'Posting event', sub: 'QAS · ทีมธุรกิจ',
      about: 'ทีมธุรกิจ post ใน QAS · 1 event อาจได้หลาย JE · ทีม Tax รันเฉพาะแถวที่ Team Owner (col AH) = FI-TAX' },
    { id: 'mje', part: 'ledger:console', at: [-0.2, -1.9], opt: { name: 'MANAGE JE', rows: 4 },
      label: 'Manage JE', sub: 'Manage Journal Entries',
      about: 'Open Manage Journal Entries → input parameter · JE ชุดเดียวกันใช้ทั้ง block' },
    { id: 'jva', part: 'ledger:bridge', at: [2.2, -1.9], opt: { name: 'JVA', left: 'JE', right: 'JVA' },
      label: 'Validate JVA', sub: 'JE ชุดเดียวกันทั้ง block',
      about: 'Validate JVA Posting · JE ใน Tax step ต้องเป็นตัวเดียวกับที่ JVA และ GL review ใน block เดียวกัน' },
    { id: 'tax', part: 'taxline:desk', at: [4.6, -1.9], opt: { label: 'TAX STEP' },
      label: 'Validate Tax', sub: '11-field check · step ของซี',
      about: 'Validate Tax Posting: 11-field check · tax line · WHT · segment · LC · Pattern 1 = BSET ว่าง · Pattern 2 = ตรวจเต็ม 11 ช่อง' },
    { id: 'gl', part: 'taxline:balance', at: [4.6, 0.15], rot: Math.PI / 2, flip: true, opt: { label: 'GL REVIEW' },
      label: 'Validate Acctg', sub: 'GL review · LC1/LC2',
      about: 'Validate Accounting Posting: GL review JE เดียวกัน · LC1/LC2 ต้อง balance ทุกเอกสาร' },
    { id: 'al', part: 'taxline:press', at: [4.6, 2.2], rot: Math.PI / 2, flip: true, opt: { label: 'AQ / AL', head: 'AL' },
      label: 'Evidence → AL', sub: 'AQ เลขเอกสาร · AL ข้อความ',
      about: 'หนึ่ง evidence block ต่อหนึ่ง step # ใน Result.xlsx · AQ = Actual result (เลขเอกสาร) · AL = Status อ่านข้อความ ไม่ใช่ตัวเลข: 03-Passed, 04-Passed With Workaround, 05-Failed, 99-Cancelled' },
    { id: 'bin', part: 'systems:bin', at: [-3.0, 1.2], opt: { name: 'BLOCKED' },
      label: 'Blocked', sub: 'step ที่ไปต่อไม่ได้',
      about: 'Step ที่ขาด predecessor ลงสถานะ blocked · เช่น 140.14 ของ IG-MM-002-01 ไม่มี PO' },
    { id: 'hub', part: 'controller', at: [1.0, 0.7], opt: { name: 'SIT SCRIPT', deck: 0.62 },
      label: 'SIT script', sub: 'IG-<Country>-<Process group>',
      about: 'E2E script ใน SharePoint (Testing > SIT Script) · ทุก step รายงานกลับที่ script: AQ actual result, AL status' }
  ],
  tracks: [
    { id: 'pre', kind: 'systems:belt', via: ['pre', 'evt'] },
    { id: 'je', kind: 'arm', via: ['evt', 'mje'] },
    { id: 'check', kind: 'ledger:rail', via: ['mje', 'jva', 'tax'] },
    { id: 'gl', kind: 'arm', via: ['tax', 'gl'], opt: { side: -1 } },
    { id: 'al', kind: 'taxline:belt', via: ['gl', 'al'] },
    { id: 'blk', kind: 'amr', via: ['pre', 'bin'] },
    { id: 'hop', kind: 'air', via: ['hub', 'pre'] },
    { id: 'back', kind: 'air', via: ['bin', 'hub'] }
  ],
  scenarios: [
    {
      id: 'p1', name: 'Pattern 1 · ไม่มีภาษี',
      blurb: 'Worked example: doc 4034321987 ใน MY01 (MYR) ไม่มี Tax / WHT แต่ต้องตรวจครบ',
      token: { part: 'taxline:doc', label: '4034321987', opt: { state: 'open' } },
      steps: [
        { at: 'evt', act: 'process', level: 1, code: [1, 1], say: 'Posting event ใน QAS ได้ JE 4034321987 · CoCd MY01 · สกุล MYR' },
        { at: 'mje', act: 'type', level: 2, code: [2, 2], say: 'Open Manage Journal Entries → ใส่ input parameter ของ JE นี้' },
        { at: 'mje', act: 'run', level: 2, code: [3, 4], say: 'Stock A111X014 คู่ Op G&L-Stock A519X039 · WBS อยู่ทุกบรรทัด' },
        { at: 'jva', act: 'join', level: 2, code: [5, 5], say: 'Validate JVA: segment PSC_MY · PC O_PC49 · venture VEN_O4 · RI BR' },
        { at: 'tax', act: 'inspect', level: 3, code: [6, 7], say: 'Validate Tax: Tx / WT / BP / LC3 ว่าง · BSET ว่าง ไม่มี WITH_ITEM' },
        { at: 'gl', act: 'weigh', level: 4, code: [8, 9], set: { state: 'posted' }, say: 'Validate Accounting: LC2 รวม = 0.00 · rate ต่างกันต่อบรรทัดคือ expected' },
        { at: 'al', act: 'stamp', level: 5, code: [10, 12], say: 'Evidence 1 block ต่อ step # · AQ ลงเลข JE พร้อมผล → Pass' }
      ],
      code: { lang: 'text', title: 'Check block · JE 4034321987', lines: [
        'Posting event   JE 4034321987   MY01   MYR   pattern 1',
        '1  Open Manage Journal Entries  -> input parameter',
        '   Stock A111X014  vs  Op G&L-Stock A519X039',
        '   WBS ทุกบรรทัด · AcctAssgmt เฉพาะบรรทัด P&L',
        '2  Validate JVA Posting   PSC_MY  O_PC49  VEN_O4  RI BR',
        '3  Validate Tax Posting   <- step ของซี',
        '   Tx / WT / BP / LC3 blank · BSET empty · no WITH_ITEM',
        '4  Validate Accounting Posting',
        '   LC2 total 0.00 · rate ต่อบรรทัด = material valuation',
        'AQ "JE 4034321987: no Tax/WHT, BP blank, Segment PSC_MY',
        '    all lines, LC1/LC2 balanced, LC3 blank – Pass"',
        'Evidence  1 block per step #  ·  Result.xlsx'
      ] },
      result: { title: 'Pattern 1 · 4034321987', head: ['Check', 'Actual', 'Result'], rows: [
        ['Tax / WHT', 'BSET ว่าง · ไม่มี WITH_ITEM', 'Pass'],
        ['Segment', 'PSC_MY ทุกบรรทัด', 'Pass'],
        ['BP / LC3', 'ว่าง (non-TH)', 'expected'],
        ['LC2', 'รวม 0.00', 'Pass']
      ], note: 'GR / GI / SES ไม่มีภาษี แต่ยังต้องผ่านเช็ก pattern 1 ครบทุกช่อง' }
    },
    {
      id: 'p2', name: 'Pattern 2 · AR billing OX',
      blurb: 'IG-MY-004-02 disposal sales: AR JE 3364322009 ต้องตรวจเต็ม 11 ช่อง',
      token: { part: 'taxline:doc', label: '3364322009', opt: { state: 'open' } },
      steps: [
        { at: 'evt', act: 'process', level: 1, code: [1, 1], say: 'Billing ใน MY01 post AR JE 3364322009 · pattern 2 มีภาษี' },
        { at: 'mje', act: 'type', level: 2, code: [2, 2], say: 'Manage Journal Entries เปิด JE เดียวกับที่ทั้ง block จะ review' },
        { at: 'jva', act: 'join', level: 2, code: [3, 3], say: 'Validate JVA Posting บน JE ชุดเดียวกัน' },
        { at: 'tax', act: 'inspect', level: 3, code: [4, 5], say: 'ตรวจเต็ม 11 ช่อง: expected tax code OX · tax 0.00' },
        { at: 'tax', act: 'flag', level: 3, code: [6, 7], say: 'AR JE ไม่มี Tax step ใน script → เสนอแทรก Validate Tax Posting เป็น 90.4 / 80.4' },
        { at: 'gl', act: 'weigh', level: 4, code: [8, 8], set: { state: 'posted' }, say: 'Validate Accounting: GL review JE 3364322009 ตัวเดียวกัน' },
        { at: 'al', act: 'stamp', level: 5, code: [9, 10], say: 'AQ ลงเลข JE + ผล · ถ้อยคำ Tax Exemption Reason ยังเป็น open point' }
      ],
      code: { lang: 'text', title: 'IG-MY-004-02 · AR JE', lines: [
        'Scenario  IG-MY-004-02  Disposal sales MY   CoCd MY01',
        'Open Manage Journal Entries  JE 3364322009',
        'Validate JVA Posting  same JE as the whole block',
        'Validate Tax Posting  pattern 2  full 11-field check',
        '  expected tax code OX   tax 0.00',
        'Script: AR JEs have no Tax step',
        '  proposal: insert "Validate Tax Posting" (FI-TAX) 90.4 / 80.4',
        'Validate Accounting Posting  GL review, same JE',
        'AQ  JE 3364322009 + result',
        'Open point  Tax Exemption Reason wording, MY OX billing'
      ] },
      result: { title: 'AR JE 3364322009', head: ['Field', 'Expected', 'Note'], rows: [
        ['Tax code', 'OX', 'pattern 2'],
        ['Tax amount', '0.00', 'disposal billing'],
        ['Tax step in script', 'ไม่มี', 'เสนอ 90.4 / 80.4']
      ], note: 'Billing ที่มีภาษีต้องมี Tax step ของตัวเอง ไม่ใช่รอ receipt' }
    },
    {
      id: 'multi', name: '1 event · หลาย JE',
      blurb: 'PGI สร้างสอง JE: review ทั้งคู่ใน step เดียวกัน ลงเลขทุกใบใน AQ',
      token: { part: 'taxline:doc', label: '4044321993', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { yaw: -0.25, pitch: 0.6 },
      steps: [
        { at: 'evt', act: 'send', level: 1, code: [1, 2], say: 'PGI ใน MY01 สร้าง 2 JE: 4044321993 และ 4044321994',
          emit: [{ token: 'taxline:doc', to: 'mje', kind: 'air', label: '4044321994' }] },
        { at: 'mje', act: 'type', level: 2, code: [3, 3], say: 'Manage Journal Entries เปิดทั้งสอง JE ใน step เดียวกัน' },
        { at: 'jva', act: 'join', level: 2, code: [4, 4], say: 'JE ใน JVA, Tax และ GL review ต้องเป็นชุดเดียวกันทั้ง block' },
        { at: 'tax', act: 'inspect', level: 3, code: [5, 5], say: 'Pattern 1 ทั้งสองใบ: BSET ว่าง · ไม่มี WITH_ITEM' },
        { at: 'gl', act: 'weigh', level: 4, code: [6, 6], set: { state: 'posted' }, say: 'LC1/LC2 balance ทั้งสองใบ' },
        { at: 'al', act: 'stamp', level: 5, code: [7, 9], say: 'AQ ลงเลขทุกใบพร้อมผลของแต่ละใบ ใน Actual Result ของ step นั้น' }
      ],
      code: { lang: 'text', title: 'One event, two JEs', lines: [
        'Posting event  PGI   IG-MY-004-02   MY01',
        '  JE 4044321993   JE 4044321994   (pattern 1)',
        'Manage Journal Entries  both JEs, same step',
        'Rule: JE in Tax step = JE in JVA = JE in GL review',
        'Validate Tax Posting  BSET empty, no WITH_ITEM, both',
        'Validate Accounting   LC1/LC2 balanced, both',
        'AQ  "JE 4044321993: ... – Pass;',
        '     JE 4044321994: ... – Pass"',
        'Evidence  one block per step #, every document number'
      ] },
      result: { title: 'AQ ของ step นี้', head: ['JE', 'Pattern', 'Result'], rows: [
        ['4044321993', '1 · no tax', 'Pass'],
        ['4044321994', '1 · no tax', 'Pass']
      ], note: 'Event เดียว หลาย JE: review ทุกใบใน step เดียวกัน ไม่แยกเป็นหลาย step' }
    },
    {
      id: 'mm', name: '190.23 · invoice MM01',
      blurb: 'Supplier non-resident ใน CoCd MM01: WHT B2 amount 0 ที่ invoice',
      token: { part: 'taxline:doc', label: 'step 190.23', opt: { state: 'open' } },
      camera: { yaw: -0.7, pitch: 0.5 },
      steps: [
        { at: 'pre', act: 'test', level: 0, code: [1, 3], say: 'Pre-check: ME23N tax code · BP WHT tab ของ 1004328503 · KE53 · FTXP' },
        { at: 'evt', act: 'process', level: 1, code: [4, 4], say: 'IG-MM-002-01 step 190.23: invoice (pattern 2) post ใน MM01' },
        { at: 'mje', act: 'type', level: 2, code: [5, 5], say: 'Manage Journal Entries เปิด JE ของ invoice' },
        { at: 'tax', act: 'inspect', level: 3, code: [6, 7], say: 'Expected IX (goods) / C1 (service) · ยังต้อง verify with MM tax' },
        { at: 'tax', act: 'inspect', level: 3, code: [8, 9], say: 'WHT B2 amount 0 ที่ invoice (MM หักตอนจ่าย) · BP / branch / LC3 ว่าง' },
        { at: 'gl', act: 'weigh', level: 4, code: [10, 10], set: { state: 'posted' }, say: 'Validate Accounting: LC1/LC2 ต้อง balance ทุกเอกสาร' },
        { at: 'al', act: 'stamp', level: 5, code: [11, 11], say: 'AQ ลงเลข JE + ผล · LC1 currency ของ MM01 ยังเป็น open point' }
      ],
      code: { lang: 'text', title: 'IG-MM-002-01 · 190.23', lines: [
        'Pre-checks  ME23N PO item -> Invoice tab: tax code',
        '            BP WHT tab  supplier 1004328503 (Singapore)',
        '            KE53 segment · T001 LC1 · FTXP rates',
        'Step 190.23  invoice  pattern 2   CoCd MM01',
        'Manage Journal Entries  JE of the invoice',
        'Expected tax code  IX goods / C1 service',
        '                   verify with MM tax',
        'WHT type B2  amount 0 at invoice (MM deducts at payment)',
        'BP / branch / LC3  blank',
        'LC1/LC2 balanced',
        'Open points  LC1 currency of MM01 · IX / C1 vs I1'
      ] },
      result: { title: 'Expected ที่ invoice', head: ['Field', 'Expected', 'Status'], rows: [
        ['Tax code', 'IX / C1', 'verify with MM tax'],
        ['WHT', 'B2 · amount 0', 'MM หักตอนจ่าย'],
        ['BP / branch / LC3', 'ว่าง', 'expected']
      ], note: 'Non-resident ใน MM01: WHT ไม่เกิดที่ invoice แต่ต้องมี WHT type B2' }
    },
    {
      id: 'blocked', name: '140.14 · blocked',
      blurb: 'IG-MM-002-01: step 140.14 รันไม่ได้เพราะไม่มี PO ของ direct material',
      token: { part: 'systems:ticket', label: '140.14', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: -0.85, pitch: 0.55, at: ['pre', 'evt', 'bin', 'hub'] },
      steps: [
        { at: 'hub', act: 'log', level: 0, code: [1, 2], say: 'IG-MM-002-01 · MM01 · tax steps 140.14 · 170.11 · 180.6 · 190.23 · 200.13' },
        { at: 'pre', act: 'fail', level: 0, code: [3, 4], say: 'Step 140.14 ต้องมี PO แต่ direct material มีแค่ PR (120.12 cancelled)' },
        { at: 'bin', act: 'drop', level: 5, code: [5, 5], say: 'Step 140.14 ลงสถานะ blocked: ไม่มี PO' },
        { at: 'hub', act: 'alarm', level: 5, code: [6, 6], say: 'Open SIT point: direct-material PO สำหรับ IG-MM-002-01' }
      ],
      code: { lang: 'text', title: 'IG-MM-002-01 · status', lines: [
        'IG-MM-002-01  Exploration drilling, non-commercial  MM01',
        'Tax steps  140.14 · 170.11 · 180.6 · 190.23 · 200.13',
        'Stock PO 6204322007  (20,235.00 USD)',
        'Direct material: PR only (120.12 cancelled)',
        'Step 140.14   blocked   no PO',
        'Open SIT point  Direct-material PO for IG-MM-002-01'
      ] },
      result: { title: 'Step 140.14', head: ['Item', 'State'], rows: [
        ['Direct-material PO', 'ไม่มี (มีแค่ PR)'],
        ['Step 140.14', 'blocked'],
        ['Open SIT point', 'direct-material PO']
      ], note: 'Step ที่ขาด predecessor ไม่ใช่ fail ของ Tax: ลง blocked แล้วเปิด SIT point' }
    }
  ]
});
