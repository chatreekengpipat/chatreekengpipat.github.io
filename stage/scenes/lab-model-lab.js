/* Scenario stage · fi-tax-lab/model-lab.html · worlds "ledger" + "taxline", movers kit.
   A staircase: the back row holds the SAP documents the five models read (ACDOCA, document
   splitting, BSAK ⋈ WITH_ITEM, BSEC); a mobile robot crosses diagonally to the front row,
   which runs the FX engine, the shared program, the printed form and the checks. The hub is
   the regression map. Every document, amount, rule and date below is printed on the page;
   nothing is added. */
CKStage.define('lab-model-lab', {
  world: ['ledger', 'taxline'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'L',
  levels: ['Scenario', 'SAP document', 'Output', 'Checks'],
  camera: { yaw: 0.5, pitch: 0.58, fit: 1.05, phone: { pitch: 0.64, fit: 1.05 } },
  stations: [
    { id: 'acd', part: 'ledger:slabs', at: [-4.8, -1.8], opt: { name: 'ACDOCA', layers: 3, tags: ['0L', 'WIT', 'HSL'] },
      label: 'ACDOCA', sub: 'RLDNR 0L · KTOSL WIT',
      about: 'บรรทัดที่ระบบสร้าง พร้อมชื่อ field จริง: KTOSL · HSL · PRCTR · RECID' },
    { id: 'split', part: 'taxline:splitter', at: [-2.4, -1.8], opt: { label: 'TKT-01', lanes: 3, lane: 2 },
      label: 'Split lines', sub: 'document splitting ต่อ PC',
      about: 'TKT-01 (ตกลง 3-Sep): document splitting แตก WIT เป็นหลายบรรทัดตาม PC · หนึ่งแถวต่อ WIT line' },
    { id: 'bsak', part: 'ledger:bridge', at: [0, -1.8], opt: { name: 'CLEARING', left: 'BSAK', right: 'WITH', key: 'AUGBL' },
      label: 'Clearing', sub: 'BSAK ⋈ WITH_ITEM',
      about: 'BSAK (AUGBL = payment) ⋈ WITH_ITEM ของแต่ละ invoice · match ด้วย vendor + WHT type + code' },
    { id: 'bsec', part: 'ledger:cabinet', at: [2.4, -1.8], opt: { name: 'BSEC', drawer: 4, drawer2: 9 },
      label: 'Payee', sub: 'BSEC vs BP master',
      about: 'BSEC one-time / alternative payee data บนเอกสาร · BSEC-STCD3 → STCD1 → blank' },
    { id: 'fx', part: 'taxline:rollers', at: [-2.4, 1.8], opt: { label: 'FX', names: ['LC1', 'LC2', 'LC3'] },
      label: 'FX engine', sub: 'LC1 THB · LC2 USD · LC3',
      about: 'บริษัทไทยถือ 3 สกุล: LC1 THB · LC2 USD · LC3 USDTH · ตอนจ่าย invoice สกุลต่างประเทศ แต่ละชั้นคำนวณ realized FX แยกกัน' },
    { id: 'prog', part: 'taxline:gearbox', at: [0, 1.8], opt: { label: 'WRICEF', outputs: 3 },
      label: 'Program', sub: 'ZTAXB_R01 · ZTAXA_R04',
      about: 'ZTAXB_R01 / RFIDYYWT เป็น selection screen เดียว: output group ตัดสิน output · RPT-1, FRM-1, ENH-1, FRM-3' },
    { id: 'out', part: 'taxline:printer', at: [2.4, 1.8], opt: { label: 'OUTPUT' },
      label: 'Output', sub: 'แถวในรายงาน / ใบแนบ',
      about: 'แถวที่รายงาน / ฟอร์มพิมพ์ออกมา · เลข field ตาม FD เช่น 17 PC · 18 RI ของ RPT-1' },
    { id: 'chk', part: 'taxline:balance', at: [4.8, 1.8], opt: { label: 'CHECKS' },
      label: 'Checks', sub: '✓ ผูกยอด · ✗ defect · ? รอ',
      about: '✓ ผูกยอดได้ · ✗ ผิดกฎ / defect · ? รอคำตัดสิน (D2 / D3 / D4): ห้ามพูดเหมือนเป็นข้อเท็จจริง' },
    { id: 'hub', part: 'controller', at: [4.8, -1.6], opt: { name: 'REGRESSION', deck: 0.6 },
      label: 'Regression', sub: 'แก้ตรงไหน รันอะไรซ้ำ',
      about: 'Regression map: แก้ตรงไหน ต้องรันอะไรซ้ำ · bug PC/RI ใน selection โผล่ใน RPT-1, FRM-1, ENH-1 และ FRM-3 พร้อมกัน' }
  ],
  tracks: [
    { id: 'docs', kind: 'ledger:rail', via: ['acd', 'split', 'bsak', 'bsec'] },
    { id: 'cross', kind: 'amr', via: ['bsec', 'fx'] },
    { id: 'run', kind: 'taxline:belt', via: ['fx', 'prog', 'out', 'chk'] }
  ],
  scenarios: [
    {
      id: 'split', name: 'Split lines หลาย PC',
      blurb: 'Model 1: payment เดียวแตะหลาย PC ต้องออกหนึ่งแถวต่อ WIT line',
      token: { part: 'ledger:doc', label: '2004328305', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'acd', act: 'read2', level: 1, code: [1, 2], say: 'ACDOCA RLDNR 0L · KTOSL WIT: doc 2004328305 (5A/39) มี WIT 3 บรรทัด 90 / 45 / 15' },
        { at: 'split', act: 'split', level: 1, code: [3, 3], say: 'TKT-01: หนึ่งแถวต่อ ACDOCA WIT line ที่ HSL ≠ 0 ไม่ใช่แถวเดียวที่หยิบ PC แรก' },
        { at: 'prog', act: 'select1', level: 2, code: [4, 4], say: 'ZTAXB_R01 output group R03: RPT-1 ฝั่ง PND54' },
        { at: 'out', act: 'print', level: 2, code: [5, 6], set: { state: 'posted' }, say: 'WHT ของแถว = HSL ของบรรทัด (ไม่ prorate) · base prorate ตาม WIT ratio' },
        { at: 'chk', act: 'weigh', level: 3, code: [7, 8], say: 'แถวสุดท้ายรับเศษ ยอดรวมจึงผูกกับยอดที่ยื่น ✓' }
      ],
      code: { lang: 'text', title: 'Model 1 · split-line engine', lines: [
        'ACDOCA  RLDNR 0L  KTOSL WIT   document splitting',
        'doc 2004328305  5A/39   WIT lines 90 / 45 / 15',
        'rule  one row per WIT line with HSL <> 0 (not per comma)',
        'ZTAXB_R01  output group R03  ->  RPT-1  (PND54 side)',
        'row WHT   = HSL of that line   (no prorate)',
        'row base  = prorate by WIT ratio',
        'last row takes the remainder',
        'sum of rows = amount filed'
      ] },
      result: { title: 'Self-check: WIT 5,000 × 3 · base 100,000', head: ['Row', 'WHT', 'Base'], rows: [
        ['1', '5,000', '33,333.33'],
        ['2', '5,000', '33,333.33'],
        ['3', '5,000', '33,333.34'],
        ['Total', '15,000', '100,000.00']
      ], note: 'FUT เห็น WHT@payment หยิบ WIT record แรกแม้เป็น 0.00: design ที่ตกลงแก้ตรงนี้' }
    },
    {
      id: 'payee', name: 'Alternative payee',
      blurb: 'Model 2: เอกสารมี payee ของตัวเองใน BSEC แต่ใบแนบพิมพ์จาก BP master',
      token: { part: 'taxline:form', label: 'VTEST0001', opt: {} },
      stream: { count: 0 },
      camera: { yaw: 0.75, pitch: 0.56 },
      steps: [
        { at: 'bsec', act: 'seek', level: 0, code: [1, 1], say: 'Test vendor VTEST0001 · “payee in document” = X · specimen 2004325075' },
        { at: 'bsec', act: 'open', level: 1, code: [2, 3], say: 'BSEC: ชื่อ ที่อยู่ และ Tax ID ของ payee บนเอกสาร · STCD3 → STCD1 → blank' },
        { at: 'prog', act: 'select2', level: 2, code: [4, 4], say: 'Certificate ZTAXA_F02 ถูกแก้แล้ว (8-Jul): ใช้ BSEC-STCD3 → STCD1' },
        { at: 'out', act: 'jam', level: 2, code: [5, 6], set: { state: 'error' }, say: 'FRM-1 ยังพิมพ์ชื่อ / ที่อยู่ / Tax ID จาก BP master (DFKKBPTAXNUM, TH1)' },
        { at: 'chk', act: 'tiltR', level: 3, code: [7, 7], say: '✗ ผู้รับ 50 ทวิ กับรายชื่อในแบบยื่นเป็นคนละคน: golden thread A พังตรงนี้' }
      ],
      code: { lang: 'text', title: 'Model 2 · payee resolver', lines: [
        'BP master  VTEST0001   "payee in document" = X',
        'BSEC  name · address · STCD3 / STCD1 on the document',
        '      tax no.  BSEC-STCD3 -> STCD1 -> blank',
        'ZTAXA_F02 certificate   fixed 8-Jul   uses BSEC',
        'FRM-1 attachment        prints BP master',
        '      DFKKBPTAXNUM, category TH1',
        'defect 21-Sep  50 Tawi payee <> attachment name'
      ] },
      result: { title: 'ใครคือผู้ถูกหัก', head: ['Output', 'Source', 'Check'], rows: [
        ['ZTAXA_F02 (50 ทวิ)', 'BSEC-STCD3 → STCD1', '✓'],
        ['FRM-1 (ใบแนบ)', 'BP master', '✗ defect'],
        ['ENH-1 (text file)', 'TBC', '?']
      ], note: 'Expected: ใช้กฎเดียวกับ certificate ให้ 50 ทวิ = ใบแนบ (INFER)' }
    },
    {
      id: 'multi', name: '1 payment หลาย invoice',
      blurb: 'Model 3: payment เดียว clear หลาย invoice: AP voucher ของแถวไหนเป็นของใคร',
      token: { part: 'ledger:doc', label: '8084322637', opt: { state: 'open', lines: 4 } },
      camera: { yaw: 0.35, pitch: 0.58 },
      steps: [
        { at: 'bsak', act: 'join', level: 1, code: [1, 2], say: 'BSAK (AUGBL = payment) ⋈ WITH_ITEM ของแต่ละ invoice · USD · 1 vendor · 6 invoices' },
        { at: 'bsak', act: 'miss', level: 1, code: [3, 3], set: { state: 'error' }, say: 'Defect 14-Sep: ทุกแถวได้ AP voucher ใบเดียวกัน' },
        { at: 'bsak', act: 'join', level: 1, code: [4, 5], set: { state: 'open' }, say: 'Dev fix: BSAK-LIFNR = WT_ACCO + match vendor + type + code · loop ไม่ใช่ first hit' },
        { at: 'prog', act: 'select1', level: 2, code: [6, 6], say: 'RPT-1 ฝั่ง VAT36 (fields 19–34) ชี้ invoice ของแถวนั้น' },
        { at: 'chk', act: 'tiltL', level: 3, code: [7, 8], say: '? D3 ยังเปิด: A ตาม WT_QBSHB ของ invoice หรือ B prorate ตาม base' }
      ],
      code: { lang: 'text', title: 'Model 3 · clearing resolver', lines: [
        'payment 8084322637  USD  1 vendor  6 invoices  2 WHT sets',
        'BSAK  AUGBL = payment  ⋈  WITH_ITEM of each invoice',
        'defect 14-Sep  every row gets the same AP voucher',
        'fix  BSAK-LIFNR = WT_ACCO',
        '     match WITH_ITEM by vendor + WHT type + code (loop)',
        'RPT-1 fields 19–34 (VAT36) per row',
        'D3  A  per invoice (WT_QBSHB)   rows = invoices',
        '    B  prorate by base          total always ties'
      ] },
      result: { title: 'D3 · สองทางเลือก', head: ['Option', 'แถว', 'ยอดรวม'], rows: [
        ['A · ตาม invoice', 'ตรง WITH_ITEM ของ invoice', 'อาจห่างด้วยเศษปัด'],
        ['B · prorate', 'อาจต่างไม่กี่สตางค์', 'ผูกเสมอ']
      ], note: 'ยังไม่ตัดสิน (team lead) · TC-010..016 ต้องรันบน FRM-1 / ENH-1 ด้วย' }
    },
    {
      id: 'fx', name: 'Realized FX ข้ามสกุล',
      blurb: 'Model 4: invoice EUR จ่าย EUR ใน CIT_TH: สามชั้นสกุล คำนวณ realized FX แยกกัน',
      token: { part: 'taxline:coin', label: 'EUR', opt: {} },
      camera: { yaw: 0.25, pitch: 0.6, at: ['fx', 'prog', 'out', 'chk'] },
      steps: [
        { at: 'fx', act: 'convert', level: 1, code: [1, 2], say: 'FC อื่น → แปลงทั้งสามชั้น · LC2/LC3 = DC × ZTH(FC:THB) ÷ ZTH(USD:THB)' },
        { at: 'fx', act: 'adjust3', level: 1, code: [3, 3], say: 'CIT_TH → LC3 = LC2 · input VAT ใช้ B @ document date −1' },
        { at: 'fx', act: 'adjust1', level: 1, code: [4, 5], say: 'ตอน clear: vendor line ใช้ historical · bank / WHT ใช้ rate วันจ่าย' },
        { at: 'out', act: 'print', level: 2, code: [6, 6], set: { state: 'cleared' }, say: 'ส่วนต่างโพสต์เป็นบรรทัด KDF แยกต่อสกุล (DC = 0)' },
        { at: 'chk', act: 'weigh', level: 3, code: [7, 8], say: 'Realized FX (from VAT): LC1 เท่านั้น → A490X035' }
      ],
      code: { lang: 'text', title: 'Model 4 · FX engine', lines: [
        'rule 1  FC doc: convert all three layers',
        '        LC2/LC3 = DC x ZTH(FC:THB) / ZTH(USD:THB)',
        'rule 2  segment CIT_TH -> LC3 = LC2',
        'rule 3  expense / AP = M @ posting date',
        '        input VAT = B @ document date -1 · clearing = historical',
        'payment  vendor line historical · bank / WHT at payment rate',
        'KDF  realized FX line per currency (DC = 0)',
        'from VAT  LC1 only -> A490X035 (Option 1)'
      ] },
      result: { title: 'LC1 · LC2 · LC3', head: ['Layer', 'Currency', 'Rule'], rows: [
        ['LC1', 'THB', 'M / B by line type'],
        ['LC2', 'USD', 'cross rate via THB'],
        ['LC3', 'USDTH', '= LC2 for CIT_TH']
      ], note: 'แต่ละชั้นคำนวณ realized FX แยกกัน และอาจคนละทิศ' }
    },
    {
      id: 'pcri', name: 'PC × RI · Total',
      blurb: 'Model 5: doc 3004322020 (OM01) กรอง PC แล้ว Total ยังรวมทั้งเอกสาร',
      token: { part: 'ledger:doc', label: '3004322020', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { yaw: 0.6, pitch: 0.56 },
      steps: [
        { at: 'acd', act: 'read1', level: 0, code: [1, 2], say: 'Doc 3004322020 · OM01 · O1: C_PC29 47.619- และ N_PC38 57.143-' },
        { at: 'split', act: 'route1', level: 1, code: [3, 3], say: 'กรอง PC = C_PC29 ระดับบรรทัด: line items เหลือ 952.379- / 47.619-' },
        { at: 'prog', act: 'select3', level: 2, code: [4, 4], say: 'ZTAXA_R04 · RPT-2 · OMR 3 ทศนิยม' },
        { at: 'out', act: 'jam', level: 2, code: [5, 5], set: { state: 'error' }, say: 'Bug 2 (17-Sep): Total / Balance รวมทั้งเอกสาร 2,095.238- / 104.762-' },
        { at: 'chk', act: 'tiltL', level: 3, code: [6, 7], say: 'Control OBJ1: Σ(buckets) = unfiltered total · Total = Σ บรรทัดที่แสดง' }
      ],
      code: { lang: 'text', title: 'Model 5 · PC × RI engine', lines: [
        'doc 3004322020  OM01  O1   OMR 3 dp',
        '  C_PC29  952.379- / 47.619-    N_PC38  1,142.859- / 57.143-',
        'filter PC = C_PC29 at tax-line level',
        'ZTAXA_R04  RPT-2  ALV line items',
        'bug 2 (17-Sep)  Total = whole document 2,095.238- / 104.762-',
        'control  sum(buckets) = unfiltered total',
        'fix      Total = sum of the lines shown'
      ] },
      result: { title: 'กรอง PC = C_PC29', head: ['', 'Base', 'Tax'], rows: [
        ['Line shown', '952.379-', '47.619-'],
        ['Total today', '2,095.238-', '104.762-'],
        ['Total expected', '952.379-', '47.619-']
      ], note: 'บน RPT-6 Total ขับ clearing posting จึงต้องแก้เหมือนกัน' }
    }
  ]
});
