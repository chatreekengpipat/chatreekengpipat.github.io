/* Scenario stage · fi-tax-lab/delivery-fut.html · worlds "systems" + "ledger", movers kit.
   A "6": the life of one WRICEF runs straight along the back (FD, DEV client,
   FUT, QAS, UAT), and the FUT defect loop hangs under its left half: a mobile robot
   takes a failed run to the SE16N trace, an arm drops it in the defect bin, the belt
   takes it to JIRA, and a second robot brings the fix back to DEV. FUT is the hub.
   Every step, table, id and time below is printed on the page. */
CKStage.define('lab-delivery-fut', {
  world: ['systems', 'ledger'],
  hub: 'fut',
  tags: 'F',
  levels: ['FD', 'Build · UT', 'FUT', 'Defect', 'SIT · UAT'],
  camera: { yaw: -.2, pitch: .7, phone: { pitch: .74 } },
  stations: [
    { id: 'fd', part: 'desk', at: [-4.8, -2.2], opt: { name: 'FD' }, label: 'FD', sub: 'SI Functional · what & why',
      about: 'FD (functional design: what & why) เขียนโดย SI Functional · validated โดย SI Functional Lead · business owner = Client Tax team' },
    { id: 'dev', part: 'station', at: [-2.4, -2.2], opt: { name: 'DEV' }, label: 'DEV client', sub: 'TD · build · UT',
      about: 'TD (technical design: how) → build โดย developer · UT: developer เทสว่าโค้ดทำตาม TD · FUT ก็รันที่ DEV client' },
    { id: 'fut', part: 'bench', at: [0, -2.2], opt: { checks: 6, failAt: 5 }, label: 'FUT', sub: 'ทีละ object เทียบ FD',
      about: 'FUT: functional consultant เทสเทียบ FD ทีละ object · TC-001…, JIRA defects' },
    { id: 'qas', part: 'station', at: [2.4, -2.2], opt: { name: 'QAS' }, label: 'QAS · SIT', sub: 'E2E ข้ามโมดูล · step owner',
      about: 'SIT ใน QAS: E2E scenario ข้ามโมดูล + interface · E2E scripts + step owner + evidence ต่อ step' },
    { id: 'uat', part: 'stamp', at: [4.8, -2.2], opt: { name: 'UAT' }, label: 'UAT', sub: 'business sign-off',
      about: 'UAT: business users ยอมรับ · sign-off · เปลี่ยน scope / design หลัง sign-off = CR' },
    { id: 'se16n', part: 'ledger:console', at: [3.6, 1.4], flip: true, opt: { name: 'SE16N', rows: 5 }, label: 'SE16N trace', sub: 'BKPF · BSEG · BSET · WITH_ITEM',
      about: 'Document trace: payment BKPF → BSEG + WITH_ITEM → BSET → ACDOCA 0L (WIT rows) → invoice ผ่าน BSAK · key BUKRS + BELNR + GJAHR' },
    { id: 'bin', part: 'bin', at: [0.6, 1.4], flip: true, opt: { name: 'DEFECT' }, label: 'FUT defect', sub: 'three-layer model',
      about: 'Fail → จัดชั้น (master data / config / posting / report logic) ด้วย three-layer model → เปิด defect' },
    { id: 'jira', part: 'board', at: [-2, 1.4], flip: true, opt: { name: 'JIRA', rows: 4 }, label: 'JIRA', sub: 'one document per ticket',
      about: 'Statuses: New · In Analysis · In Progress · Info Required · Retest In FUT · Reopened · Components: Functional / FI / Tax' },
    { id: 'tracker', part: 'monitor', at: [-4.6, 1.4], flip: true, opt: { screens: 3, alertAt: 3 }, label: 'Status tracker', sub: '07:00 · 16:30 · JIRA filter',
      about: 'Status tracker: อัปเดต status Excel ตอน 07:00 และ 16:30 จาก JIRA filter' }
  ],
  tracks: [
    { id: 'life', kind: 'belt', via: ['fd', 'dev', 'fut', 'qas', 'uat'] },
    { id: 'totrace', kind: 'amr', via: ['fut', 'se16n'], opt: { speed: 1.4 } },
    { id: 'todefect', kind: 'arm', via: ['se16n', 'bin'], opt: { side: -1 } },
    { id: 'tojira', kind: 'belt', via: ['bin', 'jira'] },
    { id: 'fix', kind: 'amr', via: ['jira', 'dev'], opt: { speed: 1.4 } },
    { id: 'status', kind: 'air', via: ['jira', 'tracker'] }
  ],
  scenarios: [
    {
      id: 'wricef', name: 'WRICEF 1 ตัว · FD → UAT',
      blurb: 'FD เขียนโดย SI Functional, build ใน DEV, ซีเทส FUT, แล้ว SIT ใน QAS และ UAT',
      token: { part: 'idoc', label: 'TAX-RPT-1' },
      steps: [
        { at: 'fd', act: 'write', level: 0, code: [1, 1], say: 'FD (what & why) เขียนโดย SI Functional · validated โดย SI Functional Lead' },
        { at: 'fd', act: 'sign', level: 0, code: [2, 2], say: 'Reviewed + endorsed ฝั่ง Client · business owner = Client Tax team' },
        { at: 'dev', act: 'import', level: 1, code: [3, 4], say: 'TD (how) → build โดย developer · UT: โค้ดทำตาม TD' },
        { at: 'fut', act: 'test', level: 2, code: [5, 5], say: 'FUT: functional consultant เทสเทียบ FD ทีละ object ← งานซี' },
        { at: 'qas', act: 'import', level: 4, code: [6, 6], say: 'SIT ใน QAS: E2E scenario ข้ามโมดูล · step owner + evidence ต่อ step' },
        { at: 'uat', act: 'approve', level: 4, code: [7, 7], say: 'UAT: business ยอมรับ · sign-off' },
        { at: 'uat', act: 'approve', level: 4, code: [8, 8], say: 'ต้องเปลี่ยน scope / design หลัง sign-off = CR (change request)' }
      ],
      code: { lang: 'text', title: 'เส้นทางของ WRICEF 1 ตัว', lines: [
        'FD    functional design · what & why     SI Functional',
        'FD    review chain   validated · reviewed · endorsed',
        'TD    technical design · how  → build     developer',
        'UT    โค้ดทำตาม TD                         developer',
        'FUT   object ตรง FD ทีละตัว                functional consultant',
        'SIT   E2E ข้ามโมดูล + interface            ข้าม workstream',
        'UAT   business ยอมรับ                      business users',
        'CR    เปลี่ยน scope / design หลัง sign-off'
      ] },
      result: { title: 'Test phases', head: ['Phase', 'What is proved'], rows: [
        ['UT', 'Code ทำตาม TD'],
        ['FUT', 'Object ตรง FD ทีละตัว'],
        ['SIT', 'E2E scenario ข้ามโมดูล + interface'],
        ['UAT', 'Business ยอมรับ'],
        ['Regression', 'Fix ไม่ทำของอื่นพัง']
      ], note: 'ลำดับที่ใช้จริง: UT → FUT → SIT → UAT' }
    },
    {
      id: 'loop', name: 'FUT loop · 6 ขั้น',
      blurb: 'กฎจาก FD, specimen, expected ก่อนรัน, trace ใน SE16N, fail → three-layer → defect',
      token: { part: 'idoc', label: 'Specimen' },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [1, 1], say: 'อ่าน FD ทีละ section → ลิสต์กฎที่เทสได้ (selection, steps, filters, errors)' },
        { at: 'dev', act: 'import', level: 1, code: [2, 2], say: 'Specimen: หนึ่งเอกสารต่อหนึ่งกฎ · discriminating pairs' },
        { at: 'fut', act: 'fail', level: 2, code: [3, 4], say: 'คำนวณ expected ไว้ก่อนรัน (TCURR rates, Σ lines) · รันแล้วไม่ตรง' },
        { at: 'se16n', act: 'type', level: 2, code: [4, 4], say: 'Capture selection screen + output · trace ใน SE16N' },
        { at: 'se16n', act: 'run', level: 2, code: [4, 4], say: 'BKPF · BSEG · BSET · WITH_ITEM · ACDOCA 0L · BSAK · TCURR' },
        { at: 'bin', act: 'drop', level: 3, code: [5, 5], say: 'Fail → จัดชั้นด้วย three-layer model → เปิด defect' },
        { at: 'jira', act: 'add', level: 3, code: [6, 6], say: 'JIRA: one document per ticket · หนึ่ง root cause · ไม่ bundle' }
      ],
      code: { lang: 'text', title: 'FUT loop (6 ขั้น)', lines: [
        '1  อ่าน FD ทีละ section → ลิสต์กฎที่เทสได้',
        '2  specimen: หนึ่งเอกสารต่อหนึ่งกฎ · discriminating pairs',
        '3  คำนวณ expected ไว้ก่อนรัน (TCURR rates, Σ lines)',
        '4  รัน · capture selection + output · trace ใน SE16N',
        '5  Pass → evidence · Fail → three-layer model → defect',
        '6  Retest หลัง fix · regression sister outputs (ZTAXB_R01)'
      ] },
      result: { title: 'Fast discriminating pairs', head: ['Pair', 'แยกอะไร'], rows: [
        ['posting date เดียวกัน · document date ต่าง', 'date logic'],
        ['vendor เดียวกัน · มี vs ไม่มี WHT line', 'WHT trigger (TKT-02)'],
        ['zero-tax vs 5% document', 'คำนวณ vs อ่านค่า'],
        ['PC เดียวกันข้ามเอกสาร', 'ความครบของ key']
      ], note: 'Capture selection ก่อน Execute · เปลี่ยนตัวแปรเดียวต่อ run' }
    },
    {
      id: 'retest', name: 'Retest In FUT · regression',
      blurb: 'Defect ผ่าน New, In Progress, Retest In FUT แล้วเช็ก sister outputs ของ ZTAXB_R01',
      token: { part: 'ticket', label: 'FUT_Defect', opt: { state: 'new' } },
      steps: [
        { at: 'jira', act: 'add', level: 3, code: [1, 1], say: 'Title: FUT_Defect in the WRICEF <object> · Status: New' },
        { at: 'jira', act: 'move', level: 3, code: [2, 3], set: { state: 'open' }, say: 'In Analysis → In Progress · Expected Results ต่อ FD step พร้อมตัวเลข' },
        { at: 'dev', act: 'import', level: 1, code: [4, 4], set: { state: 'fixed' }, say: 'Dev fix ใน DEV client · status Retest In FUT' },
        { at: 'fut', act: 'retest', level: 2, code: [5, 5], set: { state: 'closed' }, say: 'Retest หลัง fix: lamp ที่แดงกลับเป็นเขียว' },
        { at: 'fut', act: 'test', level: 2, code: [6, 6], say: 'Regression sibling: input/output · standard/cash call · report/attachment' },
        { at: 'qas', act: 'import', level: 4, code: [7, 7], say: 'Regression: fix ไม่ทำของอื่นพัง (re-run sets)' }
      ],
      code: { lang: 'text', title: 'JIRA defect format', lines: [
        'Title: FUT_Defect in the WRICEF <object>: <symptom>',
        'Statuses: New · In Analysis · In Progress',
        '          Info Required · Retest In FUT · Reopened',
        'Root cause: Data Issue · Coding Error · Environment',
        'Retest หลัง fix',
        'Regression sister outputs (shared engine ZTAXB_R01)',
        'Regression: re-run sets'
      ] },
      result: { title: 'JIRA defect · 6 ส่วน', head: ['#', 'ส่วน'], rows: [
        ['1', 'Description: scenario + the one document'],
        ['2', 'Current Result: values'],
        ['3', 'Reproduce Steps: T-code, variant, selection'],
        ['4', 'Expected Results: per FD step, with numbers'],
        ['5', 'Proposed Fix: minimal'],
        ['6', 'Objects Modified']
      ], note: 'Fix ใน layout / path หนึ่งมักกลับมาที่อื่น: เช็ก regression sibling' }
    },
    {
      id: 'ladder', name: 'RPT-1 · 5G doc หาย',
      blurb: 'Row หายจาก output: ไล่ row-disappearance ladder ทีละชั้นใน SE16N ก่อนสรุป',
      token: { part: 'idoc', label: '8084322612' },
      steps: [
        { at: 'fut', act: 'fail', level: 2, code: [1, 1], say: 'RPT-1: 5G doc 8084322612 ไม่ออกใน output' },
        { at: 'se16n', act: 'type', level: 2, code: [2, 3], say: 'Ladder: หลัง standard data-source FM · หลัง TH BAdI DELETE_EWHT_DOCUMENTS' },
        { at: 'se16n', act: 'run', level: 2, code: [4, 4], say: 'หลัง custom check_witht: whitelist ZCAX_P01' },
        { at: 'se16n', act: 'type', level: 2, code: [5, 6], say: 'หลัง PC/RI filter (ลบระดับ document) · ที่ final output' },
        { at: 'se16n', act: 'run', level: 2, code: [7, 7], say: 'Next action: SE16N ZCAX_P01 WHT_TYPE_PND54 · ความมั่นใจ >95% ก่อน escalate' }
      ],
      code: { lang: 'text', title: 'Row-disappearance ladder (R03 / Generic WHT)', lines: [
        'RPT-1    5G doc 8084322612 หาย',
        '1  หลัง standard data-source function module',
        '2  หลัง TH BAdI DELETE_EWHT_DOCUMENTS',
        '3  หลัง custom check_witht (whitelist ZCAX_P01)',
        '4  หลัง PC/RI filter (ลบระดับ document)',
        '5  ที่ final output',
        'next     SE16N ZCAX_P01 WHT_TYPE_PND54'
      ] },
      result: { title: 'Three-layer check', head: ['ชั้น', 'ดูที่'], rows: [
        ['Master data มีไหม', 'CEPC, SKA1'],
        ['Authorized ให้ CoCd ไหม', 'CEPC_BUKRS, SKB1, T8JJ'],
        ['Post จริงเป็นอะไร', 'ACDOCA / BSEG']
      ], note: 'มีที่ชั้น 3 แต่ไม่ออก output = report / filter' }
    },
    {
      id: 'routine', name: 'Routine · 07:00 / 16:30',
      blurb: 'JIRA 3 exports เข้า status tracker วันละสองรอบ · config ส่ง Client config owner',
      token: { part: 'ticket', label: 'JIRA filter', opt: { state: 'new' } },
      steps: [
        { at: 'jira', act: 'add', level: 3, code: [1, 1], say: 'JIRA inspection แยก 3 exports: Defects · WRICEFs · Tasks' },
        { at: 'jira', act: 'done', level: 3, code: [2, 2], say: 'Components = Functional / FI / Tax' },
        { at: 'tracker', act: 'trend', level: 4, code: [3, 3], say: 'Status tracker: อัปเดต status Excel ตอน 07:00 และ 16:30 จาก JIRA filter' },
        { at: 'tracker', act: 'alert', level: 4, code: [4, 4], say: 'Config: TCURR USD:THB 12.08.2026 ratio 0/0 · แจ้ง Client config owner แล้ว' }
      ],
      code: { lang: 'text', title: 'Daily routine', lines: [
        'JIRA      3 exports: Defects · WRICEFs · Tasks',
        '          Components = Functional / FI / Tax',
        'tracker   status Excel 07:00 และ 16:30 จาก JIRA filter',
        'config    TCURR USD:THB 12.08.2026 ratio 0/0',
        '          → แจ้ง Client config owner แล้ว'
      ] },
      result: { title: 'Routing (by role)', head: ['เรื่อง', 'ส่งไปที่'], rows: [
        ['Statutory (rate / date / base)', 'Client tax reviewer'],
        ['GL (TKT-02, GL-ENH-1)', 'Project lead → GL lead → GL team'],
        ['Config (OB08, TCURR, rate types)', 'Client config owner'],
        ['Priorities · evidence standard', 'Team lead (SI)']
      ], note: 'ภาษาอังกฤษสำหรับ JIRA, email, FD, slides' }
    }
  ]
});
