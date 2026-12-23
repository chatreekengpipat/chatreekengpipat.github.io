/* Scenario stage · fi-tax-lab/rel-loss-carryforward.html · worlds "taxline" + "ledger", movers kit.
   A staircase: one belt steps down from the current tax report at the back left, through the
   "Update table for LCF" press and the ZTAXB_T01 store, across the LC2 conversion rollers and
   the ZTAXB_R03_LCF report, to the SAC slot at the front right. Two robot arms: the store hands
   to the change log, the ZTAXB_T03 rate-type table feeds the rollers. Hub: ZTAXB_T01.
   Every table, field, rule and figure is on the page. */
CKStage.define('lab-rel-loss-carryforward', {
  world: ['taxline', 'ledger'],
  hub: 't01',
  tags: 'L',
  levels: ['Report', 'Update', 'Store', 'Convert', 'Display', 'SAC'],
  camera: { yaw: .45, pitch: .6, phone: { pitch: .66 } },
  stations: [
    { id: 'rpt', part: 'gearbox', at: [-4.8, -2.4], opt: { label: 'CURRENT TAX', outputs: 2, pick: 1 }, label: 'Current tax', sub: 'TH (RPT-3) + OS (RPT-4)',
      about: 'แหล่งข้อมูลของ RPT-5: current tax report ไทยและต่างประเทศ · รายเดือน' },
    { id: 'btn', part: 'press', at: [-2.6, -2.4], opt: { label: 'UPDATE', head: 'LCF' }, label: 'Update LCF', sub: 'ปุ่มบนหน้า output',
      about: 'อ่าน node “ANNUAL (PROFIT) / LOSS AFTER LCF” · เดบิต = ขาดทุน → เก็บ · เครดิต = กำไร → ไม่เก็บ' },
    { id: 't01', part: 'ledger:table', at: [-0.9, -0.7], rot: -Math.PI / 2, opt: { name: 'ZTAXB_T01', rows: 5, row: 3 }, label: 'LCF store', sub: 'ZTAXB_T01 · Original / Conv.',
      about: 'key ครอบทุกมิติของ selection screen รวม Tax rate และ TAX_INFO · ยอด Original · Conversion · Movement' },
    { id: 'log', part: 'ledger:cabinet', at: [-3.4, 1.6], flip: true, opt: { name: 'SCU3' }, label: 'Change log', sub: 'SCU3 · ใครทับเมื่อไหร่',
      about: 'กดซ้ำ = เขียนทับ · FD สั่งให้เปิด change log ของตาราง LCF ไว้สืบย้อน' },
    { id: 't03', part: 'ledger:table', at: [2.4, -1.4], flip: true, opt: { name: 'ZTAXB_T03', rows: 3, row: 2 }, label: 'Rate type', sub: 'ZTAXB_T03 · BUKRS / KURST',
      about: 'ตารางเล็กที่สุด (2 field) ตัดสินว่าบริษัทไหนต้องแปลง LC1 → LC2 ด้วย rate type อะไร' },
    { id: 'conv', part: 'rollers', at: [1.1, 0.9], opt: { label: 'LC2 CONV', names: ['LC1', 'FX', 'LC2'], roller: 3 }, label: 'LC2 Conversion', sub: 'LC1 ÷ FX rate (TCURR)',
      about: 'LC2 Conversion Balance = LC1 balance ÷ FX rate · อัตราสิ้นเดือนของงวดที่เลือกจาก TCURR' },
    { id: 'r5', part: 'gearbox', at: [3.3, 0.9], opt: { label: 'R03_LCF', outputs: 2, pick: 1 }, label: 'ZTAXB_R03_LCF', sub: 'Summary / Detailed',
      about: 'หน้าอ่าน LCF: LC1/LC2/LC3 × Monthly/Yearly × Summary/Detailed = 12 มุมมอง' },
    { id: 'sac', part: 'slot', at: [5.0, 2.4], rot: -Math.PI / 2, opt: { label: 'SAC', sign: 'DEFERRED' }, label: 'SAC', sub: 'Deferred tax reporting',
      about: 'ค่า LC2 conversion ถูกใช้ต่อโดย deferred tax reporting ใน SAC' }
  ],
  tracks: [
    { id: 'stair', kind: 'belt', via: ['rpt', 'btn', [-0.9, -2.4], 't01', [-0.9, 0.9], 'conv', 'r5', [5.0, 0.9], 'sac'] },
    { id: 'toLog', kind: 'arm', via: ['t01', 'log'], opt: { side: -1, grip: .44 } },
    { id: 'toConv', kind: 'arm', via: ['t03', 'conv'], opt: { side: -1, grip: .44, base: [1.25, -0.3] } }
  ],
  scenarios: [
    {
      id: 'store', name: 'ขาดทุนสุทธิ 150 · เก็บทั้ง 3 PC',
      blurb: 'ขาดทุนตัดสินที่ระดับ company segment ไม่ใช่ profit center: เก็บผลของทุก PC',
      token: { part: 'doc', label: 'CIT_RC · ขาดทุน', opt: { state: 'open' } },
      steps: [
        { at: 'rpt', act: 'select1', level: 0, code: [1, 1], say: 'User รัน current tax report ตาม selection screen (เช่น company code + segment)' },
        { at: 'btn', act: 'stamp', level: 1, code: [2, 4], say: 'กดปุ่ม · อ่าน ANNUAL (PROFIT) / LOSS AFTER LCF · ยอดเดบิต = ขาดทุน → เก็บ' },
        { at: 't01', act: 'write', level: 2, code: [5, 7], set: { state: 'posted' }, say: 'PC1 กำไร 100 · PC2 ขาดทุน 50 · PC3 ขาดทุน 200 → ขาดทุนสุทธิ 150 เก็บทั้ง 3 PC' },
        { at: 'conv', act: 'convert', level: 3, code: [8, 8], say: 'ยอด LC1 / LC2 / LC3 ถูกอัปเดตในตาราง custom (TC-006)' },
        { at: 'r5', act: 'select1', level: 4, code: [9, 9], say: 'ZTAXB_R03_LCF · Summary = แสดงแค่ LC balance · default LC2 · Monthly' },
        { at: 'r5', act: 'run1', level: 4, code: [10, 10], say: 'ปีถัดไปโปรแกรมรู้ยอดยกมา: Balance = movement + ITD ของปีก่อน' }
      ],
      code: { lang: 'text', title: 'ปุ่ม “Update table for LCF”', lines: [
        'User รันรายงาน -> กดปุ่มบนหน้า output',
        'อ่าน node ANNUAL (PROFIT) / LOSS AFTER LCF',
        '  ยอดเครดิต = กำไร  -> ไม่เก็บ',
        '  ยอดเดบิต  = ขาดทุน -> เก็บลง field LCF ใน ZTAXB_T01',
        'segment: PC1 กำไร 100 · PC2 ขาดทุน 50 · PC3 ขาดทุน 200',
        '  = ขาดทุนสุทธิ 150 -> เก็บ LCF',
        '  และเก็บผลของทั้ง 3 profit center',
        'TC-006 ค่าของ LC1, LC2, LC3 ถูกอัปเดตในตาราง custom',
        'Type of Report: Summary (default) / Detailed',
        'Balance = movement + ITD ของปีก่อน'
      ] },
      result: { title: 'หนึ่ง company segment', head: ['Profit center', 'ผล', 'เก็บ?'], rows: [
        ['PC1', 'กำไร 100', 'เก็บ'],
        ['PC2', 'ขาดทุน 50', 'เก็บ'],
        ['PC3', 'ขาดทุน 200', 'เก็บ'],
        ['รวม', 'ขาดทุนสุทธิ 150', 'เก็บ LCF']
      ], note: 'หน่วยที่เสียภาษีคือนิติบุคคล ไม่ใช่ profit center · profit center เป็นเพียงมิติการบริหารภายใน' }
    },
    {
      id: 'ibc', name: 'IBC-T · LCF ตามอัตรา 3%/20%',
      blurb: 'บริษัทเดียวมีรายได้ 2 อัตรา: ตรวจขาดทุนสุทธิต่ออัตราภาษี แล้วเก็บแยก',
      token: { part: 'doc', label: 'IBC-T · 3%', opt: { state: 'open' } },
      camera: { yaw: .3 },
      steps: [
        { at: 'rpt', act: 'select1', level: 0, code: [1, 1], say: 'IBC-T / IBC-S: คอลัมน์ 3% / 20% กำหนดโดย VBUND ที่ validate กับ ZTAXA_T04' },
        { at: 'btn', act: 'stamp', level: 1, code: [2, 2], say: 'total ของอัตรา 3% เป็นยอดเดบิต → ถือเป็นขาดทุน → เก็บ' },
        { at: 'btn', act: 'reject', level: 1, code: [3, 3], say: 'total ของอัตรา 20% เป็นยอดเครดิต → ถือเป็นกำไร → ไม่เก็บ' },
        { at: 't01', act: 'key', level: 2, code: [4, 5], set: { state: 'posted' }, say: 'ZTAXB_T01 มี Tax rate เป็น key · ขาดทุนอัตราหนึ่งหักกำไรอีกอัตราไม่ได้' },
        { at: 'r5', act: 'select2', level: 4, code: [6, 6], say: 'TC-007: IBC-T และ IBC-S layout พิจารณา LCF ตามอัตราภาษี' }
      ],
      code: { lang: 'text', title: 'IBC-T / IBC-S · ต่ออัตราภาษี', lines: [
        '3% intercompany / 20% non-intercompany (VBUND, ZTAXA_T04)',
        'อัตรา 3%:  total เดบิต  -> ขาดทุน -> เก็บลง ZTAXB_T01',
        'อัตรา 20%: total เครดิต -> กำไร  -> ไม่เก็บ',
        'ZTAXB_T01 key: ... Segment (main) · Tax rate · TAX_INFO',
        '-> ขาดทุนของอัตราหนึ่งใช้หักกำไรของอีกอัตราไม่ได้',
        'TC-007 คำนวณและพิจารณา LCF ตามอัตราภาษี'
      ] },
      result: { title: 'ITD ตามอัตรา · Profit center 1', head: ['Period/Year', '3%', '20%'], rows: [
        ['ITD- Dec 2023', '500', 'xx'],
        ['1.2024', '1,500', 'xx'],
        ['ITD- Dec 2024', '2,300', '']
      ], note: 'จุดตรวจที่ 5: IBC-T/IBC-S ยอดแยกตามอัตราครบทั้ง 3% และ 20%' }
    },
    {
      id: 'conv', name: 'LC2 Conversion · MY02/ZMY',
      blurb: 'บริษัทที่อยู่ใน ZTAXB_T03 แปลง LC1 → LC2 ด้วยอัตราสิ้นเดือนจาก TCURR',
      token: { part: 'coin', label: 'LC1 balance' },
      camera: { yaw: .7 },
      steps: [
        { at: 't03', act: 'key', level: 2, code: [1, 2], say: 'ZTAXB_T03: MY02 → ZMY · มี company code อยู่ → แปลงด้วย rate type ที่ระบุ' },
        { at: 'conv', act: 'convert', level: 3, code: [3, 4], say: 'ดึงอัตราสิ้นเดือนจาก TCURR ของงวดที่รายงาน' },
        { at: 'conv', act: 'adjust3', level: 3, code: [5, 5], set: { state: 'cleared' }, say: 'LC2 Conversion Balance = LC1 balance ÷ FX rate · หาร ไม่ใช่คูณ' },
        { at: 'r5', act: 'select2', level: 4, code: [6, 6], say: 'Detailed LC2: Original Balance · movement · LC1 balance · FX rate · Conversion' },
        { at: 'sac', act: 'accept', level: 5, code: [7, 7], say: 'ค่า LC2 conversion ถูกใช้ต่อโดย deferred tax reporting ใน SAC' }
      ],
      code: { lang: 'config', title: 'ZTAXB_T03 · กติกา 5 ข้อ', lines: [
        'ZTAXB_T03  BUKRS CHAR 4 · KURST CHAR 9',
        '           MY03 ZMY · MY02 ZMY',
        'มี company code -> แปลงด้วย rate type ที่ระบุ',
        'FX rate <- TCURR (อัตราสิ้นเดือนของงวดที่เลือก)',
        'LC2 Conversion Balance = LC1 balance / FX rate',
        'Detailed LC2: ... LC1 balance | FX rate | LC2 Conversion',
        'ค่า LC2 conversion -> deferred tax reporting ใน SAC'
      ] },
      result: { title: 'มีหรือไม่มีใน ZTAXB_T03', head: ['Company code', 'ใน ZTAXB_T03', 'LC2 ที่แสดง'], rows: [
        ['MY02 / MY03', 'ZMY', 'LC2 conversion'],
        ['(บริษัทอื่น)', 'ไม่มี', 'LC2 original']
      ], note: 'อนาคตถ้าบริษัทอื่นต้องแปลง แค่เพิ่มบรรทัดในตารางนี้ ไม่ต้องแก้โปรแกรม' }
    },
    {
      id: 'redo', name: 'กดซ้ำ · เขียนทับ + change log',
      blurb: 'ถ้ามีการปรับปรุง กดปุ่มซ้ำ: ข้อมูลใหม่เขียนทับของเดิม change log ต้องบันทึก',
      token: { part: 'doc', label: 'ปรับปรุงแล้ว', opt: { state: 'open' } },
      camera: { yaw: .2 },
      steps: [
        { at: 'btn', act: 'stamp', level: 1, code: [1, 1], say: 'มีการปรับปรุง → กดปุ่ม Update ซ้ำ' },
        { at: 't01', act: 'write', level: 2, code: [2, 2], set: { state: 'posted' }, say: 'ข้อมูลใหม่เขียนทับของเดิม (overwrite) · ค่าเดิมหายทันทีโดยไม่มีการยืนยัน' },
        { at: 'log', act: 'seek', level: 2, code: [3, 4], say: 'Change log ของตาราง LCF ต้องเปิดไว้ · ดูได้ที่ table maintenance / SCU3' },
        { at: 'log', act: 'open', level: 2, code: [5, 5], say: 'สืบย้อนได้ว่าใครเปลี่ยนอะไรเมื่อไหร่' }
      ],
      code: { lang: 'text', title: 'Test ที่ควรเพิ่มเอง (ก)', lines: [
        'กดปุ่ม Update ซ้ำ 2 ครั้งด้วยค่าต่างกัน',
        '-> ต้องเขียนทับ',
        '"Change log should be activated so that the changes',
        ' made to the LCF custom table should be captured"',
        '-> และ change log ต้องบันทึก'
      ] },
      result: { title: 'ปุ่มแทนการเก็บอัตโนมัติ', head: ['', 'ผล'], rows: [
        ['ข้อดี', 'ผู้ใช้ยืนยันตัวเลขหลังกระทบยอดเสร็จ'],
        ['ข้อเสีย', 'ลืมกด = ปีหน้าไม่มียอดยกมา'],
        ['ควรทำ', 'ใส่ “กด Update LCF” ใน closing checklist']
      ], note: 'ถ้าไม่เปิด change log จะสืบย้อนไม่ได้ว่าใครทับเมื่อไหร่' }
    },
    {
      id: 'taxinfo', name: 'SEG-J · ลืมกรอก TAX_INFO',
      blurb: 'LCF มาจาก company + PC + segment เดียวกันทั้งไทยและต่างประเทศ แต่ TAX_INFO ว่าง',
      token: { part: 'doc', label: 'SEG-J · RPT-4', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .6 },
      steps: [
        { at: 'rpt', act: 'select2', level: 0, code: [1, 2], say: 'รัน current tax report ต่างประเทศ · ต้องกรอก TAX_INFO เช่น SEG-J_MY' },
        { at: 'btn', act: 'stamp', level: 1, code: [3, 3], say: 'กดปุ่ม Update · ยอดเดบิต = ขาดทุน → เก็บ' },
        { at: 't01', act: 'miss', level: 2, code: [4, 5], set: { state: 'error' }, say: 'TAX_INFO ว่าง: ค่า LCF ของสองประเทศจะปนกันโดยไม่มี error' },
        { at: 'r5', act: 'select1', level: 4, code: [6, 6], say: 'Test (ข): รันด้วย TAX_INFO ว่างในเคส SEG-J แล้วดูว่าค่าปนกันหรือไม่' }
      ],
      code: { lang: 'text', title: 'TAX_INFO', lines: [
        'SEG-J_MY: SEG-J คือ segment · MY คือมาเลเซีย',
        '  -> โปรแกรมคำนวณ LCF ตามกฎหมายมาเลเซีย',
        'ผู้ใช้ต้องกรอก TAX_INFO ตอนรัน current tax report ตปท.',
        'ZTAXB_T01 มี TAX_INFO เป็น key',
        '  -> แยกไทย/ต่างประเทศเมื่อ company+PC+segment ซ้ำกัน',
        'ถ้าลืม -> ค่า LCF ของสองประเทศจะปนกันโดยไม่มี error'
      ] },
      result: { title: 'TAX_INFO ใน ZTAXB_T01', head: ['TAX_INFO', 'ผล'], rows: [
        ['SEG-J_MY', 'LCF ตามกฎหมายมาเลเซีย'],
        ['CIT_TH_MM', 'แยกของตัวเอง'],
        ['(ว่าง)', 'ปนกัน · ไม่มี error']
      ], note: 'ถ้าตัวเลขนี้ผิด ภาษีทุกปีถัดไปผิดหมด' }
    }
  ]
});
