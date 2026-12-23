/* Scenario stage · fi-tax-lab/statutory.html · worlds "taxline" + "ledger", movers kit.
   A closed loop of belts: payment, the three WITH_ITEM layers (WITHT / QSREC, then
   WT_WITHCD), ZTAXB_R01, the forms, recon, the due-date dial and the RD slot, back to the
   start. A gantry cuts across the loop for PND54; an arm brings the PP30 run from RPT-6
   onto the loop. Hub: the filing controller. Every form, code and figure is on the page. */
CKStage.define('lab-statutory', {
  world: ['taxline', 'ledger'],
  hub: 'hub',
  tags: 'S',
  levels: ['Payee', 'WITH_ITEM', 'Output', 'Form', 'Filing'],
  camera: { yaw: .58, pitch: .6, phone: { pitch: .66 } },
  stations: [
    { id: 'pay', part: 'clamp', at: [-2.8, -2.5], opt: { label: 'F110' }, label: 'จ่ายเงิน', sub: 'F110 / F-53 · KTOSL WIT',
      about: 'WHT เกิดตอนจ่ายเงิน (F110 / F-53) · ชั้น 0: ACDOCA-KTOSL = WIT คือตัวชี้ว่าเป็นบรรทัด WHT' },
    { id: 'cab', part: 'ledger:cabinet', at: [0, -2.5], opt: { name: 'WITHT', drawer: 4, drawer2: 9 }, label: 'WITHT · QSREC', sub: 'ชั้น 1 + ชั้น 2',
      about: 'ชั้น 1 WHT Type (WITH_ITEM-WITHT) บอกว่าเป็นภาษีอะไร · ชั้น 2 Recipient Type (WITH_ITEM-QSREC) ยืนยันว่ายื่นแบบไหน' },
    { id: 'code', part: 'gears', at: [2.8, -2.5], opt: { label: 'WT_WITHCD' }, label: 'WHT code', sub: 'ชั้น 3 · ประเภทเงินได้',
      about: 'WHT Code (WITH_ITEM-WT_WITHCD) ระบุประเภทเงินได้ (ช่อง 5 ของแบบ) · ภ.ง.ด.3 และ 53 ใช้ชุด code เดียวกัน' },
    { id: 'rep', part: 'gearbox', at: [5.0, 0], rot: -Math.PI / 2, opt: { label: 'ZTAXB_R01', outputs: 3 }, label: 'ZTAXB_R01', sub: 'R03 · E01–E04 · AP1',
      about: 'ใบแนบ + recon ใช้ R03 · text files ใช้ E01–E04 / E1K / E2K · 50 ทวิ + แบบ PND54 ใช้ AP1 (FRM-3) · ไม่ใช่ DRC' },
    { id: 'frm', part: 'printer', at: [2.8, 2.5], flip: true, opt: { label: 'FRM-1' }, label: 'ใบแนบ · 50BIS', sub: 'FRM-1 · FRM-3 · ENH-1',
      about: 'ไฟล์และใบแนบแยกตามสาขา (Business Place) เสมอ · ใน S/4HANA เพิ่ม Profit Center และ Recovery Indicator' },
    { id: 'recon', part: 'balance', at: [0, 2.5], flip: true, opt: { label: 'RECON' }, label: 'Recon', sub: 'TAX-RPT-1 · TAX-RPT-11',
      about: 'ภ.ง.ด.54 กระทบกับ ภ.พ.36 ด้วย TAX-RPT-1 · ภ.พ.30 recon ด้วย TAX-RPT-11 · ยอด = G/L' },
    { id: 'due', part: 'dial', at: [-2.8, 2.5], flip: true, opt: { label: 'DAY 7 / 15', periods: 12, period: 7 }, label: 'กำหนดยื่น', sub: 'WHT วันที่ 7 · ภ.พ.30 วันที่ 15',
      about: 'WHT ภ.ง.ด.1 / 2 / 3 / 53 / 54 ภายในวันที่ 7 · ภ.พ.30 ภายในวันที่ 15 · ภ.พ.36 ภายในวันที่ 7 · e-filing มักได้ +8 วัน' },
    { id: 'rd', part: 'slot', at: [-5.0, 0], rot: Math.PI / 2, opt: { label: 'RD', sign: 'E-FILE' }, label: 'ยื่นแบบ', sub: 'paper / e-filing',
      about: 'เดดไลน์สรรพากรเลื่อนไม่ได้ · เช็กปฏิทินจริงกับทีมทุกงวด' },
    { id: 'vat', part: 'gearbox', at: [2.3, 0], opt: { label: 'ZTAXB_R04', outputs: 2 }, label: 'RPT-6 · PP30', sub: 'net VAT clearing · doc SO',
      about: 'RPT-6 VAT report + net VAT clearing (doc SO) → P.P.30 text file ผ่าน DRC · DRC statutory forms ไม่ใช้ (CR-A dropped)' },
    { id: 'hub', part: 'controller', at: [-2.3, 0], opt: { name: 'STATUTORY', deck: .6 }, label: 'Filing guide', sub: 'ผู้รับเงิน + เงินได้ → แบบ',
      about: 'ผู้รับเงินเป็นใครคือตัวตัดสินหลัก: บุคคล → PND1/2/3 · นิติบุคคลในไทย → PND53 · ต่างประเทศ → PND54' }
  ],
  tracks: [
    { id: 'loop', kind: 'belt', via: ['pay', 'cab', 'code', [5.0, -2.5], 'rep', [5.0, 2.5], 'frm', 'recon', 'due', [-5.0, 2.5], 'rd', [-5.0, -2.5], 'pay'] },
    { id: 'cut', kind: 'gantry', via: ['cab', 'recon'], opt: { side: -1, off: 2.0, height: 2.7, grip: .44 } },
    { id: 'vatIn', kind: 'arm', via: ['vat', 'recon'], opt: { base: [1.35, 1.3], grip: .44 } }
  ],
  scenarios: [
    {
      id: 'pnd53', name: 'PND53 · บริษัทไทย 3%',
      blurb: 'จ่ายบริษัทไทยค่าบริการ 100,000 → หัก 3% = 3,000 → ยื่น ภ.ง.ด.53',
      token: { part: 'doc', label: 'จ่าย 100,000', opt: { state: 'open' } },
      steps: [
        { at: 'pay', act: 'clear', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'จ่ายบริษัทไทย 100,000 → หัก 3% = 3,000 (WIT line ตอนจ่าย)' },
        { at: 'cab', act: 'open', level: 1, code: [3, 4], say: 'ชั้น 1 WITHT 4A–4F · ชั้น 2 QSREC 53 = นิติบุคคลในไทย' },
        { at: 'code', act: 'run', level: 1, code: [5, 5], say: 'ชั้น 3 WT_WITHCD = ประเภทเงินได้ช่อง 5 · ภ.ง.ด.3 และ 53 ใช้ชุด code เดียวกัน' },
        { at: 'rep', act: 'select1', level: 2, code: [6, 7], say: 'ZTAXB_R01: ใบแนบใช้ R03 · text file ใช้ E01–E04' },
        { at: 'frm', act: 'print', level: 3, code: [8, 8], say: 'ใบแนบ TAX-FRM-1 + text file TAX-ENH-1 (P53) · แยกตามสาขา' },
        { at: 'due', act: 'advance', level: 4, code: [9, 9], say: 'WHT ทุกแบบยื่นภายในวันที่ 7 ของเดือนถัดไป' },
        { at: 'rd', act: 'accept', level: 4, code: [10, 10], set: { state: 'cleared' }, say: 'ยื่น ภ.ง.ด.53 · e-filing มักได้ +8 วัน' }
      ],
      code: { lang: 'text', title: 'ระบบรู้ได้ยังไงว่าต้องยื่นแบบไหน', lines: [
        'Payment F110 / F-53   ค่าบริการ 100,000 · หัก 3% = 3,000',
        'ชั้น 0  ACDOCA-KTOSL = WIT',
        'ชั้น 1  WITH_ITEM-WITHT   4A 4B 4C 4D 4E 4F',
        'ชั้น 2  WITH_ITEM-QSREC   53',
        'ชั้น 3  WITH_ITEM-WT_WITHCD  ประเภทเงินได้ (ช่อง 5)',
        'ZTAXB_R01  R03  ใบแนบ + recon',
        '           E01–E04 / E1K / E2K  text files',
        'ภ.ง.ด.53   ✔ TAX-FRM-1  ✔ TAX-ENH-1 (P53)',
        'กำหนด      ภายในวันที่ 7 ของเดือนถัดไป',
        'e-filing   มักได้ +8 วัน'
      ] },
      result: { title: 'ภ.ง.ด.53 · 3 ชิ้นงานทุกเดือน', head: ['ใบแนบ PDF', 'Text file', 'Recon'], rows: [
        ['✔ TAX-FRM-1', '✔ TAX-ENH-1 (P53)', 'ไม่มี']
      ], note: 'WHT type 4A–4F + recipient type 53 ต้องครบ ไม่งั้นบรรทัดหลุดจากใบแนบ / text file' }
    },
    {
      id: 'pnd3', name: 'PND3 · freelance 3%',
      blurb: 'จ้างที่ปรึกษาบุคคล ฿50,000 → หัก 3% = ฿1,500 → ออก 50BIS → ยื่น ภ.ง.ด.3',
      token: { part: 'doc', label: '฿50,000', opt: { state: 'open' } },
      steps: [
        { at: 'pay', act: 'clear', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'จ้างที่ปรึกษาบุคคล (freelance) ฿50,000 → หัก 3% = ฿1,500' },
        { at: 'cab', act: 'open2', level: 1, code: [2, 3], say: 'WITHT 3A–3F · QSREC 03 · บุคคลธรรมดา เงินได้ 40(5)–(8)' },
        { at: 'rep', act: 'select3', level: 2, code: [4, 4], say: '50 ทวิ ออกจาก FRM-3 output group AP1 บน ZTAXB_R01' },
        { at: 'frm', act: 'print', level: 3, code: [5, 5], say: '50BIS ออกให้ผู้ถูกหักทุกครั้งที่หัก (มาตรา 50 ทวิ)' },
        { at: 'rd', act: 'accept', level: 4, code: [6, 6], set: { state: 'cleared' }, say: 'ยื่น ภ.ง.ด.3 ภายในวันที่ 7 · ใบแนบ FRM-1 + text file P03' }
      ],
      code: { lang: 'text', title: 'ภ.ง.ด.3 · case', lines: [
        'Case     ที่ปรึกษาบุคคล ฿50,000 · หัก 3% = ฿1,500',
        'WITHT    3A 3B 3C 3D 3E 3F',
        'QSREC    03 · บุคคลธรรมดา 40(5)–(8)',
        '50BIS    FRM-3 output group AP1 · แยกตาม PC & RI ได้',
        '         ออกให้ผู้ถูกหักทุกครั้งที่หัก',
        'ภ.ง.ด.3  ✔ TAX-FRM-1  ✔ TAX-ENH-1 (P03) · วันที่ 7'
      ] },
      result: { title: 'จำง่าย', head: ['ผู้รับเงิน', 'แบบ'], rows: [
        ['คนไทยธรรมดา', '1 / 2 / 3'],
        ['บริษัทไทย', '53'],
        ['ต่างชาติ', '54 (+ PP36)']
      ], note: 'ผู้รับเงินเป็นใครคือตัวตัดสินหลัก · ประเภทเงินได้ + อัตรากำหนดตัวเลข' }
    },
    {
      id: 'pnd54', name: 'PND54 + PP36 ต่างประเทศ',
      blurb: 'จ่ายค่าบริการให้บริษัทต่างประเทศ (ไม่มี PE): หัก WHT ภ.ง.ด.54 และนำส่ง VAT แทน ภ.พ.36',
      token: { part: 'doc', label: 'ม.70 · PND54', opt: { state: 'open' } },
      camera: { yaw: .9 },
      steps: [
        { at: 'pay', act: 'clear', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'จ่ายค่าบริการให้บริษัทต่างประเทศ (ไม่มี PE) → หัก WHT ตาม ม.70 / DTA',
          emit: [{ token: 'form', to: 'hub', kind: 'air', label: 'VAT36 → PP36' }] },
        { at: 'cab', act: 'seek', level: 1, code: [3, 3], say: 'WITHT 5A / 5D · QSREC 54 = ต่างประเทศ (ม.70)' },
        { at: 'recon', act: 'weigh', level: 3, code: [4, 5], say: 'TAX-RPT-1 กระทบ ภ.ง.ด.54 กับ ภ.พ.36 · FRM-3 form + FRM-1 ใบแนบ' },
        { at: 'due', act: 'advance', level: 4, code: [6, 6], say: 'ภ.ง.ด.54 และ ภ.พ.36 ยื่นภายในวันที่ 7 ของเดือนถัดไป' },
        { at: 'rd', act: 'accept', level: 4, code: [7, 7], set: { state: 'cleared' }, say: 'ยื่น ภ.ง.ด.54 (WHT) และ ภ.พ.36 (VAT36 นำส่งแทน)' }
      ],
      code: { lang: 'text', title: 'ภ.ง.ด.54 คู่กับ ภ.พ.36', lines: [
        'Payee    ต่างประเทศ ไม่มี PE ในไทย · ม.70',
        'VAT36    ZTAXA_R02 (TAX-ENH-3, doc SA) -> ภ.พ.36 = TAX-FRM-6',
        'WITHT    5A 5D · QSREC 54',
        'ภ.ง.ด.54 ✔ TAX-FRM-1 · FRM-3 form · ✔ TAX-RPT-1',
        '         recon กับ ภ.พ.36',
        'กำหนด    ภ.ง.ด.54 / ภ.พ.36 ภายในวันที่ 7',
        'ยื่น      ภ.ง.ด.54 (WHT) และ ภ.พ.36 (VAT36 นำส่งแทน)'
      ] },
      result: { title: 'ต้องยื่นอะไรบ้าง', head: ['แบบ', 'คือ', 'กำหนด'], rows: [
        ['ภ.ง.ด.54', 'WHT จ่ายไปต่างประเทศ', 'วันที่ 7'],
        ['ภ.พ.36', 'นำส่ง VAT แทน (reverse charge)', 'วันที่ 7']
      ], note: 'PND54 (จ่ายออกนอกประเทศ) มักมาคู่กับ VAT36 → PP36' }
    },
    {
      id: 'pp30', name: 'PP30 · VAT รายเดือน',
      blurb: 'Output VAT − Input VAT ของงวด → P.P.30 text file ผ่าน DRC · ยื่นภายในวันที่ 15',
      token: { part: 'doc', label: 'PP30', opt: { state: 'open' } },
      camera: { yaw: .35 },
      steps: [
        { at: 'vat', act: 'select1', level: 2, code: [1, 2], say: 'RPT-6 VAT report + net VAT clearing (doc SO)' },
        { at: 'vat', act: 'run1', level: 3, code: [3, 4], say: 'Output VAT − Input VAT ของงวด → P.P.30 text file ผ่าน DRC' },
        { at: 'recon', act: 'weigh', level: 3, code: [5, 5], set: { state: 'posted' }, say: 'recon TAX-RPT-11 · ยอด = G/L' },
        { at: 'due', act: 'advance', level: 4, code: [6, 6], say: 'ภ.พ.30 ยื่นภายในวันที่ 15 (e-filing +8 วัน)' },
        { at: 'rd', act: 'accept', level: 4, code: [7, 7], set: { state: 'cleared' }, say: 'DRC statutory forms ไม่ใช้ (CR-A dropped) · ใช้แค่ PP30 text file' }
      ],
      code: { lang: 'text', title: 'ภ.พ.30 · รายเดือน', lines: [
        'RPT-6    VAT report + net VAT clearing',
        '         doc SO',
        'PP30     Output VAT - Input VAT ของงวด',
        '         P.P.30 text file ผ่าน DRC',
        'recon    TAX-RPT-11 · ยอด = G/L',
        'กำหนด    ภายในวันที่ 15 (e-filing +8 วัน)',
        'DRC      statutory forms ไม่ใช้ · CR-A dropped'
      ] },
      result: { title: 'กำหนดยื่น (ไทย)', head: ['กลุ่ม', 'แบบ', 'กำหนด (paper)'], rows: [
        ['WHT', 'ภ.ง.ด.1 / 2 / 3 / 53 / 54', 'วันที่ 7'],
        ['VAT', 'ภ.พ.30', 'วันที่ 15'],
        ['VAT (นำส่งแทน)', 'ภ.พ.36', 'วันที่ 7']
      ], note: 'e-filing มักได้ +8 วันจากกำหนด paper · เดดไลน์สรรพากรเลื่อนไม่ได้' }
    },
    {
      id: 'drop', name: 'บรรทัดหลุดจากแบบ',
      blurb: 'รายการหายจากแบบยื่น: ไล่ 4 ข้อ · ส่วนใหญ่หลุดที่ข้อ 3–4 ซึ่งเป็น master data',
      token: { part: 'doc', label: 'WIT line', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { yaw: .75 },
      steps: [
        { at: 'pay', act: 'clear', level: 0, code: [1, 1], say: '(1) บรรทัดมี KTOSL = WIT ไหม → มี' },
        { at: 'cab', act: 'seek', level: 1, code: [2, 2], say: '(2) WITHT อยู่ในลิสต์ของแบบนั้นไหม → อยู่' },
        { at: 'cab', act: 'open2', level: 1, code: [3, 3], say: '(3) QSREC ตรงกับแบบไหม → ต้องเช็ก master data ของผู้ขาย' },
        { at: 'code', act: 'zero', level: 1, code: [4, 4], set: { state: 'error' }, say: '(4) WT_WITHCD ว่าง → บรรทัดหลุดจากใบแนบ / text file' },
        { at: 'frm', act: 'jam', level: 3, code: [5, 6], say: 'ส่วนใหญ่หลุดที่ข้อ 3–4 = master data ของผู้ขาย ไม่ใช่บั๊กโปรแกรม' }
      ],
      code: { lang: 'text', title: 'ถ้ารายการหายจากแบบยื่น', lines: [
        '(1) บรรทัดมี KTOSL = \'WIT\' ไหม',
        '(2) WITHT อยู่ในลิสต์ของแบบนั้นไหม',
        '(3) QSREC ตรงกับแบบไหม',
        '(4) WT_WITHCD ว่างหรือเปล่า',
        'ส่วนใหญ่หลุดที่ข้อ 3–4 = master data ของผู้ขาย',
        'วิธีเช็คทีละขั้นอยู่ที่ SE16N recipe R02'
      ] },
      result: { title: 'ไล่ตามลำดับ', head: ['ข้อ', 'Field', 'ผล'], rows: [
        ['1', 'KTOSL', 'WIT'],
        ['2', 'WITHT', 'อยู่ในลิสต์'],
        ['3', 'QSREC', 'เช็ก master data'],
        ['4', 'WT_WITHCD', 'ว่าง → หลุด']
      ], note: 'ส่วนใหญ่หลุดที่ข้อ 3–4 ซึ่งเป็น master data ของผู้ขาย ไม่ใช่บั๊กโปรแกรม' }
    }
  ]
});
