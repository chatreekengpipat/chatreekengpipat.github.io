/* Scenario stage · fi-tax-lab/wht-engine-xray.html · world "systems", movers kit.
   One program as a spine with a fork: the event blocks of ZTAXA_R01 stand in a row
   (selection screen, PC/RI static range, LDB select, country BAdI, check_witht); two arms
   split the result to the custom and the standard dispatcher; a gantry lifts AP1 over
   the two blocks it skips; an arm drops an empty run into the 7Q 702 bin.
   Hub: the ZTAXB_R01 line controller. Every name below is printed on the page. */
CKStage.define('lab-wht-engine-xray', {
  world: 'systems',
  hub: 'hub',
  tags: 'X',
  levels: ['Selection', 'Select', 'BAdI', 'check_witht', 'Dispatch', 'Output'],
  camera: { yaw: .6, pitch: .55, phone: { pitch: .62 } },
  stations: [
    { id: 'sel', part: 'gateway', at: [-5.2, 0], opt: { name: 'SEL SCREEN' }, label: 'Selection', sub: 'AT SELECTION-SCREEN',
      about: 'ตรวจ output group · reporting period · company codes · WT types / codes · business place · ENH-5 validate_year · ENH-7 validate_ap2_screen' },
    { id: 'pcri', part: 'vault', at: [-2.8, 0], opt: { name: 'UTIL CLASS' }, label: 'check_pftctr', sub: 'GT_PRCTR_VAL · GT_RECID_VAL',
      about: 'PC และ RI จากจอเลือกถูกเก็บเป็น static range ใน ZTAXA_R_UTIL_CLASS ให้ include อื่นใช้กรอง (17-Dec-2025)' },
    { id: 'ldb', part: 'tower', at: [-0.4, 0], opt: { name: 'QSTRMAIN' }, label: 'i01_select', sub: 'LDB + callback → QSTRMAIN',
      about: 'i01_select_wt_data · จุดที่ PC/RI filter ลบระดับเอกสาร (ZTAXA_R01_I01) INFER จาก FUT' },
    { id: 'badi', part: 'gateway', at: [2.0, 0], opt: { name: 'ALLDATA' }, label: 'Country BAdI', sub: 'alldata_modify_before_output',
      about: 'ข้ามสำหรับ output group AP1 / AR1 · ตาราง partner ถูกเก็บสำรองแล้วคืนค่าหลังเรียก (22-Jun-2026)' },
    { id: 'wht', part: 'bench', at: [4.4, 0], opt: { checks: 4, failAt: 3 }, label: 'check_witht', sub: 'ZCAX_P01 · WHT_TYPE_PND54',
      about: 'whitelist WHT type จาก ZCAX_P01 (param WHT_TYPE_PND54) · ข้ามสำหรับ AP1 / AR1' },
    { id: 'cust', part: 'tower', at: [4.4, -2.6], flip: true, opt: { name: 'CUSTOM DISP' }, label: 'Custom path', sub: 'ZTAXA_R01_DISPATCHER',
      about: 'ทุกกรณีอื่น · ALV ของ RPT-1 · ใบแนบ FRM-1 · AP2 / AP3 · output group ถูกส่งผ่าน memory ID ZTAXA_R01_OUTPUTGROUP' },
    { id: 'alv', part: 'monitor', at: [1.8, -2.6], flip: true, opt: { screens: 3, alertAt: 2 }, label: 'ALV / forms', sub: 'radio สกุล LC1 หรือ LC3',
      about: 'ALV / forms แบบ custom · ส่ง radio สกุล LC1 หรือ LC3 (LC2 ถูก comment ออก)' },
    { id: 'std', part: 'queue', at: [4.4, 2.6], flip: true, opt: { name: 'IDWT_DISP', slots: 5, fill: 2 }, label: 'Standard path', sub: 'IDWT_DISPATCHER · DMEEX',
      about: 'เงื่อนไข: ติ๊ก File และไม่ติ๊ก Form 1 / Form 2 · ใช้กับ text file (DMEEX) ของ ENH-1 / ENH-6 / ENH-5' },
    { id: 'bin', part: 'bin', at: [-0.4, 2.6], rot: -Math.PI / 2, opt: { name: '7Q 702' }, label: '7Q 702', sub: 'No items have been selected',
      about: 'รายงานว่าง ≠ bug · ไล่ row-disappearance ladder: select → BAdI → check_witht → PC/RI → output' },
    { id: 'hub', part: 'controller', at: [-3.6, 2.6], opt: { name: 'ZTAXB_R01' }, label: 'ZTAXB_R01', sub: 'REPORT ztaxa_r01',
      about: 'T-code ZTAXB_R01 · copy จาก RFIDYYWT (Generic WHT) ตั้งแต่ 01-Feb-2016 · 11 WRICEF แตะโปรแกรมนี้' }
  ],
  tracks: [
    { id: 'spine', kind: 'pipe', via: ['sel', 'pcri', 'ldb', 'badi', 'wht'] },
    { id: 'toCust', kind: 'arm', via: ['wht', 'cust'], opt: { side: 1, grip: .34 } },
    { id: 'toStd', kind: 'arm', via: ['wht', 'std'], opt: { side: -1, grip: .34 } },
    { id: 'custOut', kind: 'rail', via: ['cust', 'alv'] },
    { id: 'skip', kind: 'gantry', via: ['ldb', 'cust'], opt: { side: 1, off: 1.4, height: 2.9, grip: .34 } },
    { id: 'empty', kind: 'arm', via: ['ldb', 'bin'], opt: { side: 1, grip: .34 } }
  ],
  scenarios: [
    {
      id: 'r03', name: 'R03 · RPT-1 + FRM-1',
      blurb: 'output group R03: ผ่านทุกด่านแล้วไป custom dispatcher · ALV RPT-1 + ใบแนบ FRM-1',
      token: { part: 'packet', label: 'p_cust R03' },
      steps: [
        { at: 'sel', act: 'pass', level: 0, code: [1, 2], say: 'AT SELECTION-SCREEN ตรวจ output group · period · CoCd · WT types / codes' },
        { at: 'pcri', act: 'store', level: 1, code: [3, 3], say: 'check_pftctr: PC และ RI จากจอ → GT_PRCTR_VAL / GT_RECID_VAL' },
        { at: 'ldb', act: 'process', level: 1, code: [4, 5], say: 'i01_select_wt_data: LDB + callback → QSTRMAIN · PC/RI filter (INFER)' },
        { at: 'badi', act: 'map', level: 2, code: [6, 7], say: 'ตาราง IDWT: COMPCD · PARTNER · FIDOC → Country BAdI alldata_modify' },
        { at: 'wht', act: 'test', level: 3, code: [8, 8], say: 'check_witht: whitelist WHT type จาก ZCAX_P01 (WHT_TYPE_PND54)' },
        { at: 'cust', act: 'receive', level: 4, code: [9, 10], say: 'EXPORT output group → MEMORY ID ZTAXA_R01_OUTPUTGROUP → custom dispatcher' },
        { at: 'alv', act: 'trend', level: 5, code: [11, 11], say: 'R03: RPT-1 ALV + ใบแนบ FRM-1 · radio สกุล LC1 หรือ LC3' }
      ],
      code: { lang: 'abap', title: 'ZTAXA_R01 · execution path', lines: [
        'AT SELECTION-SCREEN.',
        '  " block m1 / p_land1 / p_budat / p_bukrs / p_witht ...',
        'check_pftctr -> ZTAXA_R_UTIL_CLASS=>GT_PRCTR_VAL / GT_RECID_VAL',
        'START-OF-SELECTION.',
        '  PERFORM i01_select_wt_data.   " LDB + callback -> QSTRMAIN',
        'END-OF-SELECTION.',
        '  PERFORM i01_create_reporting_data. "IDWT: COMPCD PARTNER FIDOC',
        '  check_witht   " ZCAX_P01 · WHT_TYPE_PND54',
        '  EXPORT p_cust TO MEMORY ID \'ZTAXA_R01_OUTPUTGROUP\'.',
        '  CALL FUNCTION \'ZTAXA_R01_DISPATCHER\'.',
        '  " ALV / forms · radio LC1 or LC3 (LC2 commented out)'
      ] },
      result: { title: 'R03 · output', head: ['Output group', 'ใช้กับ', 'Path'], rows: [
        ['R03', 'RPT-1 ALV + ใบแนบ FRM-1', 'custom dispatcher'],
        ['', 'ผ่าน check_witht', '']
      ], note: 'แก้ตอน select / filter กระทบทั้ง custom และ standard path' }
    },
    {
      id: 'e05', name: 'E05 · SWC text PND3',
      blurb: 'ติ๊ก File อย่างเดียว: กรองตามหลักแรกของ WITHT แล้วออกไฟล์จาก standard dispatcher',
      token: { part: 'packet', label: 'E05 · PND3', opt: { accent: 'brass' } },
      steps: [
        { at: 'sel', act: 'pass', level: 0, code: [1, 1], say: 'ติ๊ก File และไม่ติ๊ก Form 1 / Form 2 · output group E05' },
        { at: 'ldb', act: 'process', level: 1, code: [2, 2], say: 'LDB + callback → QSTRMAIN' },
        { at: 'wht', act: 'test', level: 3, code: [3, 3], say: 'check_witht ผ่าน · E05 ไม่ใช่ AP1 / AR1' },
        { at: 'std', act: 'drain', level: 4, code: [4, 6], say: 'E05 → เก็บเฉพาะ WITHT ขึ้นต้น 3 · DELETE แถวอื่นใน FIDOC และ ERROR' },
        { at: 'std', act: 'enqueue', level: 5, code: [7, 7], say: 'IDWT_DISPATCHER (standard) ออกไฟล์ DMEEX · SWC text PND3 (ENH-6)' }
      ],
      code: { lang: 'abap', title: 'DISPATCH · standard path', lines: [
        '" File only: no Form 1 / Form 2',
        'PERFORM i01_select_wt_data.',
        'check_witht.',
        'CASE p_cust.   " filter by first digit of WITHT',
        '  WHEN \'E05\'. -> 3   WHEN \'E06\'. -> 4',
        '  WHEN \'E07\' OR \'E08\'. -> 1   WHEN \'E09\' OR \'E10\'. -> 2',
        'CALL FUNCTION \'IDWT_DISPATCHER\'.   " DMEEX file'
      ] },
      result: { title: 'Output-group routing · files', head: ['Output group', 'WITHT ขึ้นต้น', 'ใช้กับ'], rows: [
        ['E05 / E06', '3 / 4', 'SWC text PND3 / PND53 (ENH-6)'],
        ['E07 / E08', '1', 'SWC text PND1 / PND1 Kor (ENH-5)'],
        ['E09 / E10', '2', 'SWC text PND2 / PND2 Kor (ENH-5)']
      ], note: 'ENH-1 / ENH-6 / ENH-5 วิ่ง standard dispatcher · แก้ฝั่งหนึ่งไม่ทำให้อีกฝั่งเปลี่ยน' }
    },
    {
      id: 'ap1', name: 'AP1 · ข้ามสองด่าน',
      blurb: 'AP1 / AR1 ข้าม country BAdI alldata_modify และ check_witht · RPT-7 ≠ RPT-1',
      token: { part: 'packet', label: 'p_cust AP1', opt: { accent: 'gold' } },
      camera: { yaw: .9, pitch: .5 },
      steps: [
        { at: 'sel', act: 'pass', level: 0, code: [1, 1], say: 'output group AP1 = 50 ทวิ + แบบ PND54 (FRM-3)' },
        { at: 'ldb', act: 'process', level: 1, code: [2, 3], say: 'GV_OUT_GRP = p_cust ถูกเก็บไว้ให้ทุกจุดถัดไปตัดสินใจ (RPT-7)' },
        { at: 'cust', act: 'receive', level: 4, code: [4, 6], say: 'AP1 / AR1 อยู่ใน range ยกเว้น: ข้าม alldata_modify และ check_witht' },
        { at: 'alv', act: 'alert', level: 5, code: [7, 7], say: 'RPT-7 กับ RPT-1 ให้แถวไม่เท่ากัน? ดูตรงนี้ก่อนสงสัย data' }
      ],
      code: { lang: 'abap', title: 'RPT-7 · GV_OUT_GRP (19-Jan-2026)', lines: [
        'p_cust = \'AP1\'.   " 50 ทวิ + แบบ PND54 (FRM-3)',
        'GV_OUT_GRP = p_cust.',
        '" sy-tcode <> \'ZTAXB_R01\' ถูก comment ทิ้ง',
        'IF GV_OUT_GRP NOT IN range ( AP1, AR1 ).',
        '  alldata_modify_before_output.   " country BAdI',
        '  check_witht.',
        '" RPT-7 vs RPT-1: แถวไม่เท่ากัน -> ดูตรงนี้ก่อน'
      ] },
      result: { title: 'สิ่งที่โค้ดสอน', head: ['Output group', 'alldata_modify', 'check_witht'], rows: [
        ['AP1 · AR1', 'ข้าม', 'ข้าม'],
        ['R03 · AP2 · AP3', 'ผ่าน', 'ผ่าน']
      ], note: 'RPT-7 ≠ RPT-1: ถ้าแถวไม่เท่ากัน ให้ดูตรงนี้ก่อนสงสัย data' }
    },
    {
      id: 'ap2', name: 'AP2 · period ข้ามปี',
      blurb: 'output group AP2 / AP3: reporting period ต้องอยู่ในปีเดียวกัน ไม่งั้นหยุดด้วย error',
      token: { part: 'ticket', label: 'AP2', opt: { state: 'new' } },
      stream: { count: 0 },
      camera: { at: ['sel', 'pcri', 'hub'], yaw: .7, fit: .9 },
      steps: [
        { at: 'sel', act: 'map', level: 0, code: [1, 2], say: 'AT SELECTION-SCREEN ตรวจ output group · additional field ต่อประเทศ' },
        { at: 'sel', act: 'pass', level: 0, code: [3, 3], say: 'กด Execute (ONLI): ENH-5 validate_year ตรวจปีของ reporting period' },
        { at: 'sel', act: 'block', level: 1, code: [4, 6], set: { state: 'open' }, say: 'START-OF-SELECTION: ENH-7 validate_ap2_screen → set_err_msg' },
        { at: 'sel', act: 'block', level: 1, code: [7, 7], say: 'AP2 = wht_54 · AP3 = wht_pnd1k · period ข้ามปี → หยุดด้วย error' }
      ],
      code: { lang: 'abap', title: 'ENH-7 · validate_ap2_screen', lines: [
        'AT SELECTION-SCREEN.',
        '  " output group · additional field ต่อประเทศ · period',
        '  ENH-5 validate_year.   " on Execute (ONLI), 14-May-2026',
        'START-OF-SELECTION.',
        '  validate_ap2_screen.   " AP2 / AP3: one year only',
        '  -> set_err_msg.',
        'AP2 = gc_pnd_output-wht_54 · AP3 = gc_pnd_output-wht_pnd1k'
      ] },
      result: { title: 'AP2 / AP3', head: ['Output group', 'ในโค้ด', 'ใช้กับ'], rows: [
        ['AP2', 'wht_54', 'WHT Certificate & Form No. 54'],
        ['AP3', 'wht_pnd1k', 'PND1 Kor']
      ], note: 'period ข้ามปี: หยุดด้วย error ก่อน select · ไม่มีการ select ข้อมูล' }
    },
    {
      id: 'empty', name: '7Q 702 · รายงานว่าง',
      blurb: 'ทุกแถวถูกกรองหมด: “No items have been selected” · รายงานว่าง ≠ bug',
      token: { part: 'packet', label: 'p_cust R03', opt: { accent: 'steel' } },
      stream: { count: 0 },
      camera: { at: ['sel', 'pcri', 'ldb', 'bin', 'hub'], yaw: .5, fit: .92 },
      steps: [
        { at: 'sel', act: 'pass', level: 0, code: [1, 1], say: 'Selection ปกติ · PC และ RI จากจอเลือก' },
        { at: 'pcri', act: 'store', level: 1, code: [2, 2], say: 'check_pftctr → static range GT_PRCTR_VAL / GT_RECID_VAL' },
        { at: 'ldb', act: 'process', level: 1, code: [3, 3], say: 'PC/RI filter ลบระดับเอกสาร (ZTAXA_R01_I01) · ทุกแถวถูกกรองหมด' },
        { at: 'bin', act: 'drop', level: 4, code: [4, 5], say: 'ไม่มีรายการเหลือ → message 7Q 702 “No items have been selected”' }
      ],
      code: { lang: 'text', title: 'row-disappearance ladder', lines: [
        'select     i01_select_wt_data · LDB -> QSTRMAIN',
        'PC/RI      check_pftctr · GT_PRCTR_VAL / GT_RECID_VAL',
        'filter     ZTAXA_R01_I01 ลบระดับเอกสาร (INFER จาก FUT)',
        'DISPATCH   ไม่มีรายการเหลือ',
        '           message 7Q 702 "No items have been selected"',
        'ladder     select -> BAdI -> check_witht -> PC/RI -> output'
      ] },
      result: { title: 'รายงานว่าง ≠ bug', head: ['ไล่ตาม', 'ดูที่'], rows: [
        ['select', 'i01_select_wt_data'],
        ['BAdI', 'alldata_modify'],
        ['check_witht', 'ZCAX_P01'],
        ['PC/RI', 'check_pftctr']
      ], note: 'ถ้าทุกแถวถูกกรองหมด จะขึ้น 7Q 702 · ไล่ ladder ก่อนเปิด defect' }
    }
  ]
});
