/* Scenario stage · fi-tax-lab/rpt1-wht-vat-recon.html · worlds "taxline" + "ledger", movers kit.
   A recon plant: two lanes that merge on one balance. The upper lane is the PND54 payment side
   (rail), the lower lane the VAT36 invoice side (belt); a gantry carries the payment across once
   BSAK has found its invoice. ACDOCA is the hub. Every T-code, table, field, test case and
   document number below is printed on that page; nothing is added. */
CKStage.define('lab-rpt1-wht-vat-recon', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  tags: 'R',
  levels: ['Posting', 'WHT Adj', 'Join', 'VAT36', 'Recon', 'ALV'],
  camera: { yaw: .42, pitch: .68, phone: { pitch: .7 } },
  stations: [
    { id: 'pay', part: 'press', at: [-4.8, -1.8], opt: { label: 'PND54', head: 'PAY' }, label: 'เอกสารจ่าย', sub: 'PND54 · WHT code',
      about: 'แกนอ้างอิงของรายงาน: เอกสารการจ่ายที่ใช้ PND54 WHT code (ฝั่ง 54 คือ 5A / 5D)' },
    { id: 'r03', part: 'rollers', at: [-2.4, -1.8], opt: { label: 'ZTAXA_R03', names: ['FC', 'RC', 'THB'] }, label: 'WHT Adj', sub: 'ZTAXA_R03 · FX adjustment',
      about: 'รันก่อน recon: column Doc WHT FX Adj จึงมีค่า (TC-006)' },
    { id: 'bsak', part: 'bridge', at: [0, -1.8], opt: { name: 'BSAK', left: 'PAY', right: 'INV', key: 'AUGBL' }, label: 'BSAK', sub: 'AUGBL → BELNR',
      about: 'AUGBL = เลขเอกสารจ่าย แล้วคืน BELNR ของ invoice ที่ BELNR ≠ AUGBL (field 19)' },
    { id: 'inv', part: 'press', at: [-4.8, 1.8], opt: { label: 'AP INV', head: 'VAT36' }, label: 'AP Invoice', sub: 'post พร้อม VAT36',
      about: 'Ref 01: ลง AP invoice พร้อม VAT36 · บางเคสมีแต่ PND54' },
    { id: 'r02', part: 'gears', at: [-2.4, 1.8], opt: { label: 'ZTAXA_R02' }, label: 'VAT36', sub: 'ZTAXA_R02 · month end',
      about: 'หลังปิดงวด รันทุก payment doc → สร้าง VAT liability line items (WRICEF TAX-ENH-3)' },
    { id: 'tcurr', part: 'dial', at: [0, 1.8], opt: { label: 'TCURR', periods: 12, period: 6 }, label: 'TCURR', sub: 'type M · T-1',
      about: 'Fx on Posting date (step 28): TCURR-UKURS ที่ GDATU = BUDAT − 1 แบบ ≤ fallback' },
    { id: 'recon', part: 'balance', at: [2.4, 0], opt: { label: 'RECON' }, label: 'Recon', sub: 'PND54 ↔ VAT36',
      about: 'สองฝั่งมาวางคู่กัน: WT base / WT amt ฝั่งจ่าย กับ VAT36 base / amt ฝั่ง invoice' },
    { id: 'alv', part: 'gearbox', at: [4.8, 0], opt: { label: 'ZTAXA_R01', outputs: 3 }, label: 'ALV', sub: 'ZTAXB_R01 · R03',
      about: 'ZTAXB_R01 → ZTAXA_R01 (Z-copy ของ RFIDYYWT) · output group R03 · ALV + File Download' },
    { id: 'acdoca', part: 'slabs', at: [4.8, -2.1], opt: { name: 'ACDOCA', layers: 3, tags: ['WIT', 'VST', 'XST'] }, label: 'ACDOCA', sub: '0L · KTOSL WIT / VST / XST',
      about: 'Profit Center และ Recovery Indicator ของทั้งสองฝั่ง: WIT ฝั่งจ่าย, XST ฝั่ง invoice, VST คือ VAT code' },
    { id: 'fut', part: 'desk', at: [4.8, 2.1], flip: true, opt: { label: 'FUT' }, label: 'FUT', sub: 'defect · TC',
      about: 'FUT 31.07–02.08.2026: defect 3 ตัว + unit test 9 TC' }
  ],
  tracks: [
    { id: 'laneA', kind: 'rail', via: ['pay', 'r03', 'bsak'] },
    { id: 'laneB', kind: 'belt', via: ['inv', 'r02', 'tcurr'] },
    { id: 'cross', kind: 'gantry', via: ['bsak', 'tcurr'], opt: { side: 1, turn: 1.5708, grip: .45 } },
    { id: 'mergeA', kind: 'rail', via: ['bsak', 'recon'] },
    { id: 'mergeB', kind: 'belt', via: ['tcurr', 'recon'] },
    { id: 'out', kind: 'belt', via: ['recon', 'alv'] },
    { id: 'pc', kind: 'rail', via: ['bsak', 'acdoca'] },
    { id: 'review', kind: 'arm', via: ['alv', 'fut'], opt: { base: [6.0, 1.05], turn: 1.5708, grip: .45 } }
  ],
  scenarios: [
    {
      id: 'tc004', name: 'TC-004 · USD จ่าย THB',
      blurb: 'Rule 3: จ่ายเป็น THB ให้ยึดสกุล invoice แปลงเป็น THB แล้วกระทบยอดสองฝั่ง',
      token: { part: 'doc', label: 'จ่าย THB', opt: { state: 'open' } },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'เอกสารจ่าย THB ใช้ PND54 WHT code · WITH_ITEM เก็บ WT base และ WT amt',
          emit: [{ token: 'ledger:row', to: 'acdoca', kind: 'air', label: 'WIT' }] },
        { at: 'r03', act: 'convert', level: 1, code: [2, 3], say: 'ZTAXA_R03 ปรับ WHT ก่อน recon: column Doc WHT FX Adj จึงมีค่า' },
        { at: 'bsak', act: 'join', level: 2, code: [4, 6], say: 'BSAK: AUGBL = เลขเอกสารจ่าย → คืน BELNR ของ invoice ที่ BELNR ≠ AUGBL' },
        { at: 'tcurr', act: 'advance', level: 3, code: [7, 10], say: 'Invoice USD จ่าย THB: ใช้สกุล invoice · TCURR type M ที่ GDATU = BUDAT − 1' },
        { at: 'recon', act: 'weigh', level: 4, code: [11, 12], set: { state: 'cleared' }, say: 'VAT36 base THB = BSET-FWBAS × UKURS · base amounts reconcile' },
        { at: 'alv', act: 'select1', level: 5, code: [13, 13], say: 'ZTAXA_R01 ออก ALV ผ่าน output group R03 · 34 columns สองฝั่ง' }
      ],
      code: { lang: 'config', title: 'ZTAXB_R01 · TC-004 · Rule 3', lines: [
        'Ref 01  AP invoice posting   VAT36 + PND54 WHT code',
        'Ref 02  ZTAXA_R03            WHT adjustment',
        'f4   Doc WHT FX ADJ   BSEG KTOSL WIT -> AUGBL',
        'f19  AP Voucher No.   BSAK  AUGBL = payment doc',
        '                      -> BELNR <> AUGBL',
        'f22  Fx on TaxPmt     BKPF-KURSF of the payment (T)',
        'f27  Invoice curr.    BKPF-WAERS = USD',
        'f28  Fx on Posting    TCURR-UKURS, rate type M',
        '                      GDATU = BUDAT - 1, <= fallback',
        'Rule 3  invoice FC + payment THB -> invoice currency',
        'f30  VAT36 base THB   BSET-FWBAS x UKURS',
        'f31  VAT36 amt THB    BSET-FWSTE x UKURS',
        'Output  ZTAXA_R01 · ALV · output group R03'
      ] },
      result: { title: 'TC-004 · สองคอลัมน์ FX', head: ['Column', 'ที่มา', 'ฝั่ง'], rows: [
        ['Fx on TaxPmt', 'BKPF-KURSF (T)', 'PND54'],
        ['Fx on Posting date', 'TCURR M (T-1)', 'VAT36'],
        ['Base amounts', 'WT base ↔ VAT36 base', 'reconcile']
      ], note: 'Invoice USD จ่าย THB: ยึดสกุล invoice แปลงเป็น THB และ base amounts ของสองฝั่ง reconcile' }
    },
    {
      id: 'tc001', name: 'TC-001 · EUR จ่าย USD',
      blurb: 'Rule 1 กับ design 3-Sep: VAT36 แปลงสองขั้น EUR → USD → THB',
      token: { part: 'doc', label: 'จ่าย USD', opt: { state: 'open' } },
      camera: { yaw: .2, pitch: .62 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'Invoice EUR จ่ายเป็น USD · Rule 1: จ่าย FC ให้ยึดสกุลที่จ่าย' },
        { at: 'bsak', act: 'join', level: 2, code: [3, 3], say: 'BSAK ส่งต่อ invoice EUR · FCURR = BSAK-WAERS' },
        { at: 'tcurr', act: 'advance', level: 3, code: [4, 6], say: 'ขั้นแรก: TCURR type M (EUR:USD) ที่ T-1 · ไม่ใช้ ratio approach แล้ว' },
        { at: 'tcurr', act: 'advance', level: 3, code: [6, 8], say: 'ขั้นสอง: (USD:THB) ที่ T-1 · คูณสอง rate เฉพาะคอลัมน์ VAT36' },
        { at: 'recon', act: 'tiltL', level: 4, code: [9, 9], say: 'VAT36 base ≠ WT base บนแถวที่จ่าย FC: by design ไม่ใช่ defect' },
        { at: 'alv', act: 'select1', level: 5, code: [10, 10], set: { state: 'cleared' }, say: 'แถวออก ALV · sign = abs(FC) × sign(RC)' }
      ],
      code: { lang: 'config', title: 'Step 28 final · 3-Sep-2026', lines: [
        'Rule 1  invoice FC + payment FC -> payment currency',
        'TC-001  invoice EUR, payment USD',
        'FCURR   BSAK-WAERS (invoice currency) -> THB',
        'TCURR   rate type M only, ratio approach dropped',
        '        GDATU = payment posting date - 1, <= fallback',
        'VAT36   FC -> USD -> THB = (EUR:USD) x (USD:THB)',
        '        VAT36 column only, WHT column untouched',
        'guard   UKURS / FFACT = 0 · 5 decimals',
        'result  VAT36 base <> WT base on FC-paid rows',
        'sign    abs(FC) x sign(RC)'
      ] },
      result: { title: 'VAT36 สองขั้น', head: ['ขั้น', 'Rate', 'Column'], rows: [
        ['1', 'TCURR M · EUR:USD @ T-1', 'VAT36'],
        ['2', 'TCURR M · USD:THB @ T-1', 'VAT36'],
        ['WHT', 'BKPF-KURSF ของ payment', 'PND54']
      ], note: 'ฐาน VAT36 ไม่เท่าฐาน WT บนแถวที่จ่าย FC และนั่นคือ design ที่ตกลงแล้ว' }
    },
    {
      id: 'holiday', name: 'T-1 ตรงวันหยุด',
      blurb: 'ภาพจำลองแนวคิดจาก TCURR simulator: วันก่อนวันจ่ายไม่มี rate',
      token: { part: 'doc', label: 'จ่าย USD', opt: { state: 'open' } },
      camera: { at: ['bsak', 'tcurr', 'r02', 'recon'], yaw: .3, pitch: .5, fit: .72 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Payment post ที่วัน T · Fx on TaxPmt = KURSF ของ payment (rate M ล่าสุด ≤ T)' },
        { at: 'bsak', act: 'join', level: 2, code: [2, 2], say: 'BSAK ส่ง invoice USD ไปหา rate ฝั่ง VAT36' },
        { at: 'tcurr', act: 'advance', level: 3, code: [3, 4], say: 'GDATU = T − 1 ตรงวันหยุด: วันนั้นไม่มี rate ใน TCURR' },
        { at: 'tcurr', act: 'advance', level: 3, code: [5, 5], say: '≤ fallback ถอยไปวันทำการล่าสุดที่มี rate type M' },
        { at: 'recon', act: 'weigh', level: 4, code: [6, 6], set: { state: 'cleared' }, say: 'Column VAT36 มีค่า · ถ้า code ใช้ exact match คอลัมน์นี้จะ BLANK' },
        { at: 'alv', act: 'select1', level: 5, code: [7, 8], say: 'แถว 5A ใช้ KURSF ของเอกสารตัวเอง · 5G ใช้ T-2 วันทำการ' }
      ],
      code: { lang: 'text', title: 'TCURR date simulator · logic', lines: [
        'Fx on TaxPmt   step 22   BKPF-KURSF   latest M <= T',
        'Fx on posting  step 28   TCURR M      GDATU = T - 1',
        '  T - 1 is a holiday or a weekend: no rate in TCURR',
        '  Sat and Sun never carry a rate',
        '  <= fallback: step back to the latest business day',
        'exact match    GDATU = BUDAT - 1 only   -> BLANK',
        '5A row  KURSF of its own document',
        '5G row  TCURR entry two business days before payment'
      ] },
      result: { title: 'วันหยุดก่อนวันจ่าย', head: ['Column', 'กติกา', 'ผล'], rows: [
        ['Fx on TaxPmt', 'rate M ล่าสุด ≤ T', 'มีค่า'],
        ['Fx on posting date', '≤ fallback', 'วันทำการล่าสุด'],
        ['ถ้าใช้ exact match', 'T-1 ไม่มี rate', 'BLANK']
      ], note: 'ภาพจำลองแนวคิด: ≤ fallback กันคอลัมน์ VAT36 ว่างเมื่อวันก่อนวันจ่ายเป็นวันหยุด' }
    },
    {
      id: 'tc007', name: 'TC-007 · VAT36 ที่ month end',
      blurb: 'สายล่าง: invoice กับ VAT36 จาก ZTAXA_R02 ต้องมีก่อนรัน recon',
      token: { part: 'doc', label: 'AP INV', opt: { state: 'open' } },
      camera: { at: ['inv', 'r02', 'tcurr', 'recon', 'alv'], yaw: .62, pitch: .5, fit: .74 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Ref 01: AP invoice post พร้อม VAT36 · การจ่ายใช้ PND54 WHT code' },
        { at: 'r02', act: 'run', level: 3, code: [2, 3], say: 'หลังปิดงวด ZTAXA_R02 รันทุก payment doc → สร้าง VAT liability line items',
          emit: [{ token: 'taxline', to: 'recon', kind: 'air', label: 'VAT36' }] },
        { at: 'tcurr', act: 'advance', level: 3, code: [4, 6], say: 'BKPF ของ invoice: BUDAT และ WAERS · TCURR-UKURS ที่ GDATU = BUDAT − 1' },
        { at: 'recon', act: 'weigh', level: 4, code: [7, 8], set: { state: 'cleared' }, say: 'VAT36 base = BSET-FWBAS × UKURS · PmtAmt = BSET-FWSTE × UKURS' },
        { at: 'alv', act: 'select1', level: 5, code: [9, 10], say: 'Column VAT36 Doc No. มีค่า: ดึงจาก ZTAXA_R02 ด้วย AP voucher + CoCd + ปี' }
      ],
      code: { lang: 'config', title: 'ฝั่ง invoice · fields 23–34', lines: [
        'Ref 01  AP invoice posting with VAT36',
        'Ref 03  ZTAXA_R02  VAT36 at month end',
        '        every payment doc -> VAT liability line items',
        'f24  Posting Date       BKPF-BUDAT',
        'f27  Invoice doc curr   BKPF-WAERS',
        'f28  Fx on Posting      TCURR-UKURS, GDATU = BUDAT - 1',
        'f30  VAT36 base (THB)   BSET-FWBAS x f28',
        'f31  VAT36 PmtAmt (THB) BSET-FWSTE x f28',
        'f29  VAT36 Doc No.      from ZTAXA_R02 (TAX-ENH-3)',
        '     key: AP voucher no + company code + fiscal year'
      ] },
      result: { title: 'TC-007 · Dependency', head: ['Given', 'When', 'Then'], rows: [
        ['รัน ZTAXA_R02 (VAT36)', 'ก่อน recon', 'VAT36 Doc No. มีค่า']
      ], note: 'ลำดับก่อนรัน: AP posting → ZTAXA_R03 → ZTAXA_R02 → recon ถึงจะได้ครบทุกคอลัมน์' }
    },
    {
      id: 'tc005', name: 'TC-005 · เลือก PC + RI',
      blurb: 'Further Selections: Profit Center และ Recovery Indicator กรองรายการ',
      token: { part: 'doc', label: 'PC + RI', opt: { state: 'open' } },
      camera: { yaw: .15, pitch: .66 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 3], set: { state: 'posted' }, say: 'Further Selections: Profit Center (CEPC-PRCTR) + Recovery Indicator (T8JJ)' },
        { at: 'bsak', act: 'join', level: 2, code: [4, 4], say: 'BSAK จับเอกสารจ่ายกับ invoice ของมัน' },
        { at: 'acdoca', act: 'read1', level: 2, code: [5, 5], say: 'ฝั่งจ่าย: ACDOCA 0L, KTOSL WIT → PRCTR และ RECID (field 17, 18)' },
        { at: 'acdoca', act: 'read3', level: 3, code: [6, 6], say: 'ฝั่ง invoice: ACDOCA 0L, KTOSL XST → PRCTR และ RECID (field 33, 34)' },
        { at: 'acdoca', act: 'fan', level: 5, code: [7, 8], set: { state: 'cleared' }, say: 'ZTAXA_R01_I01 กรอง PC/RI ที่ระดับ document: เหลือรายการตามที่ระบุ' }
      ],
      code: { lang: 'config', title: 'Further Selections · PC / RI', lines: [
        'Profit Center       optional · From / To / Multiple',
        '                    validate CEPC-PRCTR',
        'Recovery Indicator  validate T8JJ: BUKRS + RECID',
        'f19  BSAK  AUGBL -> BELNR (invoice)',
        'f17/18  ACDOCA RLDNR 0L, KTOSL WIT -> PRCTR, RECID',
        'f33/34  ACDOCA RLDNR 0L, KTOSL XST -> PRCTR, RECID',
        'ZTAXA_R01_I01  i01_select_wt_data',
        '               PC/RI filter deletes at document level'
      ] },
      result: { title: 'TC-005 · Selection', head: ['Field', 'Validate', 'ผล'], rows: [
        ['Profit Center', 'CEPC-PRCTR', 'กรองตามที่ระบุ'],
        ['Recovery Indicator', 'T8JJ · BUKRS + RECID', 'กรองตามที่ระบุ'],
        ['ค่าที่ไม่ valid', 'TC-010 / TC-011', 'validation ไม่ผ่าน']
      ], note: 'รายงานเลือกรายการตาม PC และ RI ที่ระบุ · ตัวกรองลบทั้ง document ไม่ใช่ทีละบรรทัด' }
    },
    {
      id: 'split', name: 'Multi-PC · split lines',
      blurb: 'TKT-01: เอกสารจ่ายเดียวหลาย Profit Center แตกเป็นหลายแถว',
      token: { part: 'doc', label: 'จ่าย · หลาย PC', opt: { state: 'open', lines: 5 } },
      stream: { count: 0 },
      camera: { at: ['bsak', 'acdoca', 'recon', 'alv'], yaw: .3, pitch: .6, fit: .72 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'เอกสารจ่ายหนึ่งใบ มี ACDOCA WIT line หลาย Profit Center' },
        { at: 'bsak', act: 'join', level: 2, code: [2, 2], say: 'BSAK หา invoice · payment หลาย vendor ไม่ split' },
        { at: 'acdoca', act: 'fan', level: 2, code: [3, 3], say: 'Split lines: หนึ่งแถวต่อ ACDOCA WIT line ที่ HSL ≠ 0',
          emit: [{ token: 'ledger:row', to: 'recon', kind: 'air', label: 'PC แถว 1' }, { token: 'ledger:row', to: 'recon', kind: 'air', label: 'PC แถว 2' }] },
        { at: 'acdoca', act: 'read1', level: 4, code: [4, 4], say: 'WHT ของแต่ละแถว = HSL ของบรรทัด WIT นั้น' },
        { at: 'acdoca', act: 'read1', level: 4, code: [5, 6], set: { state: 'cleared' }, say: 'base prorate ตาม WIT ratio · บรรทัดสุดท้ายรับเศษ' }
      ],
      code: { lang: 'text', title: 'TKT-01 · multi-PC = split lines', lines: [
        'one payment doc, WIT lines on several profit centers',
        'multi-vendor payment: no split',
        'one row per ACDOCA WIT line where HSL <> 0',
        'WHT of the row  = HSL of that line',
        'base of the row = prorated by WIT ratio',
        '                  the last line takes the remainder',
        'open: VAT36 on split rows + partial payment (D2)'
      ] },
      result: { title: 'Split lines', head: ['แถว', 'WHT', 'Base'], rows: [
        ['WIT line 1', 'HSL ของบรรทัด', 'prorate ตาม WIT ratio'],
        ['WIT line สุดท้าย', 'HSL ของบรรทัด', 'prorate + รับเศษ']
      ], note: 'Multi-PC = split lines (TKT-01) · VAT36 บนแถว split + partial payment ยังเปิดอยู่ (D2)' }
    },
    {
      id: 'tc008', name: 'TC-008 · PND54 อย่างเดียว',
      blurb: 'Invoice ไม่มี VAT36: รายการออก ALV โดยฝั่ง VAT36 ว่าง',
      token: { part: 'doc', label: 'PND54 only', opt: { state: 'open' } },
      camera: { at: ['pay', 'r03', 'bsak', 'recon', 'alv'], yaw: .05, pitch: .55, fit: .72 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Invoice USD มีแต่ PND54 ไม่มี VAT36 · จ่ายเป็น THB' },
        { at: 'r03', act: 'convert', level: 1, code: [2, 2], say: 'ZTAXA_R03 ปรับ WHT ตามปกติ' },
        { at: 'bsak', act: 'join', level: 2, code: [3, 3], say: 'BSAK เจอ invoice แต่ไม่มี BSET ของ VAT36 ให้ดึง' },
        { at: 'recon', act: 'tiltL', level: 4, code: [4, 5], say: 'ตาชั่งรับของฝั่งเดียว: ฝั่ง VAT36 ว่าง และนั่นคือผลที่ถูก' },
        { at: 'alv', act: 'select2', level: 5, code: [6, 6], say: 'แถวออก ALV โดย column ฝั่ง VAT36 ต้องว่าง (TC-008)' }
      ],
      code: { lang: 'config', title: 'TC-008 · Edge · PND54 only', lines: [
        'Given  invoice has PND54 only, no VAT36',
        '       invoice USD, payment THB',
        'f19    BSAK AUGBL -> BELNR (invoice found)',
        'f25    BSET-FWBAS   (none)',
        'f26    BSET-FWSTE   (none)',
        'Then   VAT36 side columns stay blank'
      ] },
      result: { title: 'TC-008', head: ['Given', 'When', 'Then'], rows: [
        ['มีแต่ PND54 ไม่มี VAT36', 'รันรายงาน', 'column ฝั่ง VAT36 ว่าง']
      ], note: 'ตาชั่งเอียงเพราะมีของฝั่งเดียว แต่ไม่ใช่ defect: ฝั่ง VAT36 ต้องว่าง' }
    },
    {
      id: 'tc009', name: 'TC-009 · VAT36 อย่างเดียว',
      blurb: 'Negative: ไม่มีเอกสารจ่าย PND54 รายการนี้ต้องไม่ปรากฏ',
      token: { part: 'doc', label: 'VAT36 only', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['inv', 'r02', 'tcurr', 'recon'], yaw: .7, pitch: .5, fit: .72 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Invoice post VAT36 แต่ไม่มีการหัก PND54' },
        { at: 'r02', act: 'run', level: 3, code: [2, 2], say: 'ZTAXA_R02 สร้าง VAT36 line ได้ตามปกติ' },
        { at: 'recon', act: 'tiltR', level: 4, code: [3, 4], set: { state: 'parked' }, say: 'BSAK ไม่มี AUGBL ของเอกสารจ่าย PND54 ให้ผูก: ฝั่ง WHT ว่าง' },
        { at: 'recon', act: 'tiltR', level: 4, code: [5, 5], say: 'รายงานเริ่มจากเอกสารจ่าย: รายการนี้ต้องไม่ปรากฏใน ALV' }
      ],
      code: { lang: 'config', title: 'TC-009 · Negative', lines: [
        'Given  VAT36 only, no PND54',
        'Ref 03 ZTAXA_R02 still makes the VAT36 line',
        'start  payment document (PND54)  ->  none',
        'f19    BSAK AUGBL = payment doc  ->  no hit',
        'Then   the item must not appear in the report'
      ] },
      result: { title: 'TC-009', head: ['Given', 'When', 'Then'], rows: [
        ['มีแต่ VAT36 ไม่มี PND54', 'รันรายงาน', 'ต้องไม่ปรากฏในรายงาน']
      ], note: 'Join เริ่มที่เอกสารจ่าย: invoice ที่ไม่มีการจ่าย PND54 ไม่มีทางเข้า ALV' }
    },
    {
      id: 'tc003', name: 'TC-003 · THB จ่าย USD',
      blurb: 'Same-currency guard: rate ต้องเป็น 1.00000 ไม่เช่นนั้น VAT36 THB = 0.00',
      token: { part: 'doc', label: 'INV THB', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .55, pitch: .62 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Invoice THB จ่ายเป็น USD · Rule 2: ใช้สกุล invoice ไม่ต้องแปลง' },
        { at: 'bsak', act: 'join', level: 2, code: [2, 2], say: 'BSAK ส่ง invoice THB ไปที่คอลัมน์ rate ฝั่ง VAT36' },
        { at: 'tcurr', act: 'close', level: 3, code: [3, 3], say: 'Invoice THB: rate ต้องเป็น 1.00000 (same-currency guard)' },
        { at: 'tcurr', act: 'blocked', level: 3, code: [4, 4], say: 'ไม่มี guard: คอลัมน์ rate ว่าง' },
        { at: 'recon', act: 'tiltR', level: 4, code: [5, 5], set: { state: 'error' }, say: 'VAT36 THB = 0.00: ฝั่ง VAT36 เบา นี่คืออาการ TC-003' },
        { at: 'fut', act: 'flag', level: 5, code: [6, 6], say: 'FUT ปักธง: ต้องมี guard ก่อนคูณ rate ทุกแถวที่ invoice เป็น THB' }
      ],
      code: { lang: 'config', title: 'TC-003 · same-currency guard', lines: [
        'Rule 2  invoice THB + payment USD -> invoice currency',
        'f27     BKPF-WAERS = THB',
        'guard   THB -> THB  rate = 1.00000',
        'no guard  -> rate column blank',
        'f30     VAT36 THB = FWBAS x rate  ->  0.00',
        'TC-003  base amounts must reconcile'
      ] },
      result: { title: 'TC-003 · อาการ', head: ['คอลัมน์', 'คาดไว้', 'เมื่อไม่มี guard'], rows: [
        ['Fx on posting date', '1.00000', 'ว่าง'],
        ['VAT36 THB', 'เท่าฐาน invoice', '0.00']
      ], note: 'คอลัมน์ว่างหรือ VAT36 THB = 0.00 บนแถว invoice THB คืออาการ TC-003 ต้องแก้ที่ guard' }
    },
    {
      id: 'doc5g', name: 'เอกสาร 5G/B8 หาย',
      blurb: 'Defect: doc 8084322612 หายจาก ALV · ผู้ต้องสงสัยหลักคือ ZTAXA_R01_I02',
      token: { part: 'doc', label: '8084322612', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['recon', 'alv', 'fut', 'acdoca'], yaw: .35, pitch: .55, fit: .72 },
      steps: [
        { at: 'pay', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'เอกสาร 8084322612 (5G/B8) post แล้ว' },
        { at: 'alv', act: 'select1', level: 5, code: [2, 3], say: 'ZTAXA_R01_I02 FORM check_witht อ่าน whitelist ZCAX_P01 · WHT_TYPE_PND54' },
        { at: 'alv', act: 'run1', level: 5, code: [4, 5], set: { state: 'error' }, say: 'DELETE ไม่มี key GJAHR/BUKRS + เสี่ยง sort ของ BINARY SEARCH' },
        { at: 'fut', act: 'inspect', level: 5, code: [6, 6], say: 'FUT เทียบ ALV กับเอกสาร: 8084322612 ไม่อยู่ในรายงาน' },
        { at: 'fut', act: 'flag', level: 5, code: [7, 7], say: 'ปักธง defect: I02 คือผู้ต้องสงสัยหลักของแถวที่หาย' }
      ],
      code: { lang: 'abap', title: 'ZTAXA_R01_I02 · check_witht', lines: [
        '* doc 8084322612 (5G/B8) is missing',
        'FORM check_witht.',
        '* whitelist ZCAX_P01, param WHT_TYPE_PND54',
        '* DELETE without key GJAHR / BUKRS',
        '* + sort risk of BINARY SEARCH',
        '* FUT: the row is missing from the ALV',
        '* main suspect: ZTAXA_R01_I02'
      ] },
      result: { title: 'Defect · แถวหาย', head: ['ที่ไหน', 'อะไร', 'สถานะ'], rows: [
        ['ZTAXA_R01_I02', 'check_witht · DELETE', 'ผู้ต้องสงสัยหลัก'],
        ['ALV', 'doc 8084322612 (5G/B8)', 'หาย']
      ], note: 'เวลารายงาน defect ต้องระบุให้ชัดว่าพังที่ ALV ฟอร์ม หรือไฟล์ เพราะสามตัวใช้ filter เดียวกัน' }
    }
  ]
});
