/* Scenario stage · fi-tax-lab/wricef-portfolio.html · worlds "taxline" + "ledger", movers kit.
   The owner's five objects as one plant: config and posting feed the shared
   selection screen (the hub), which fans out to the recon, the PDF attachment
   and the e-filing text. The Oman lane and the owner's FD desk stand beside it.
   Every object id, program, date and status below is printed on the page. */
CKStage.define('lab-wricef-portfolio', {
  world: ['taxline', 'ledger'],
  hub: 'eng',
  tags: 'W',
  levels: ['FD', 'Config', 'Posting', 'R03 wrapper', 'Output', 'FUT · SIT'],
  camera: { yaw: -.25, pitch: .7, phone: { pitch: .7 } },
  stations: [
    { id: 'tcurr', part: 'rollers', at: [-4.6, -2.1], opt: { label: 'TCURR' }, label: 'OB08 / TCURR', sub: 'rates · Client config owner',
      about: 'Config ที่ RPT-1 ต้องมีก่อน: rates ใน OB08 / TCURR เจ้าของคือ Client config owner' },
    { id: 'wi', part: 'ledger:table', at: [-2.2, -2.1], opt: { name: 'WITH_ITEM', rows: 6, row: 3 }, label: 'WITH_ITEM', sub: 'ยอด WHT · ENH-2 doc SW',
      about: 'TAX-ENH-2 (ZTAXA_R03) เขียน WHT FX adj ลง WITH_ITEM และต้องรันก่อน RPT-1 · RPT-1 และ FRM-1 อ่านยอดจากที่นี่' },
    { id: 'acd', part: 'ledger:slabs', at: [.2, -2.1], opt: { name: 'ACDOCA', layers: 3 }, label: 'ACDOCA 0L', sub: "KTOSL = 'WIT' · PC/RI",
      about: "สิ่งที่อ่านร่วม: ACDOCA 0L KTOSL = 'WIT' ให้ PC/RI · GL-ENH-1 คือ LC enhancement ที่ควร dual-write WITH_ITEM" },
    { id: 'desk', part: 'desk', at: [-4.6, 0], opt: { label: 'FD' }, label: 'WRICEF owner', sub: 'FD · test case · FUT · defect',
      about: 'เจ้าของ WRICEF อ่าน FD ให้แตก, ออก test case, รัน FUT, เขียน defect ให้ dev แก้ แล้วพาไปผ่าน SIT / UAT / KUT' },
    { id: 'i0', part: 'splitter', at: [-4.6, 2.1], opt: { label: 'EJVA017', lanes: 2, lane: 1 }, label: 'EJVA017 (I0)', sub: 'substitution I0 · 2 data path',
      about: 'Golden thread E · Oman cash call: substitution I0 แยกเป็นสอง data path ที่ RPT-2 ต้องอ่าน' },
    { id: 'rpt2', part: 'ledger:bridge', at: [-2.2, 2.1], opt: { name: 'ZTAXA_R04', key: 'OM01' }, label: 'TAX-RPT-2', sub: 'ZTAXA_R04 · OM01 · OMR 3 dp',
      about: 'Oman VAT return incl. JVA cash call · ZTAXA_R04 (copy of RFUMSV00) · L4 01.01.07.02 Indirect Tax' },
    { id: 'eng', part: 'gearbox', at: [2.4, 0], opt: { label: 'ZTAXB_R01', outputs: 3 }, label: 'ZTAXB_R01', sub: 'R03 wrapper · ZTAXA_R01',
      about: 'Shared engine: selection screen เดียว · output group ตัดสินผลลัพธ์ · PC/RI bug ใน selection โผล่ใน RPT-1, FRM-1, ENH-1 และ FRM-3 พร้อมกัน' },
    { id: 'rpt1', part: 'balance', at: [4.8, -2.1], opt: { label: 'RPT-1' }, label: 'TAX-RPT-1', sub: 'PND54 vs VAT36 · ALV recon',
      about: 'PND54 vs VAT36 reconciliation incl. PC/RI · T-code ZTAXB_R01 · program ZTAXA_R01 · TH01' },
    { id: 'frm1', part: 'printer', at: [4.8, 0], opt: { label: 'FRM-1' }, label: 'TAX-FRM-1', sub: 'ใบแนบ PND3 / 53 / 54 PDF',
      about: 'Attachment PND3 / 53 / 54 PDF incl. PC · ZTAXB_R01 · output group R03' },
    { id: 'enh1', part: 'slot', at: [4.8, 2.1], opt: { label: 'ENH-1', sign: 'DMEEX' }, label: 'TAX-ENH-1', sub: 'RD text · E01–E04 · E1K · E2K',
      about: 'RD e-filing text PND1 / 1A / 2 / 2A / 3 / 53 (DMEEX) · ZTAXB_R01 · output groups E01–E04, E1K, E2K' }
  ],
  tracks: [
    { id: 'feed', kind: 'belt', via: ['tcurr', 'wi', 'acd'] },
    { id: 'lift', kind: 'arm', via: ['acd', 'eng'], opt: { base: [1.9, -1.45] } },
    { id: 'spine', kind: 'belt', via: ['desk', 'eng'] },
    { id: 'recon', kind: 'arm', via: ['eng', 'rpt1'] },
    { id: 'pdf', kind: 'belt', via: ['eng', 'frm1'] },
    { id: 'text', kind: 'arm', via: ['eng', 'enh1'], opt: { base: [3.2, 1.45] } },
    { id: 'oman', kind: 'belt', via: ['i0', 'rpt2'] }
  ],
  scenarios: [
    {
      id: 'rpt1', name: 'RPT-1 · PND54 vs VAT36',
      blurb: 'Recon PND54 กับ VAT36 incl. PC/RI: config, posting, wrapper แล้วถึง ALV',
      token: { part: 'doc', label: 'RPT-1', opt: { state: 'open' } },
      steps: [
        { at: 'tcurr', act: 'convert', level: 1, code: [6, 7], say: 'Config ก่อน: OB08 / TCURR rates · เจ้าของคือ Client config owner' },
        { at: 'wi', act: 'write', level: 2, code: [8, 8], set: { state: 'posted' }, say: 'TAX-ENH-2 (ZTAXA_R03) post WHT FX adj ลง WITH_ITEM · doc SW' },
        { at: 'acd', act: 'write', level: 2, code: [9, 9], say: 'TAX-ENH-3 (ZTAXA_R02) post VAT36 liability · doc SA' },
        { at: 'eng', act: 'select1', level: 3, code: [11, 11], say: 'ZTAXB_R01 wrapper: PC/RI filter · check_witht · DELETE_EWHT' },
        { at: 'eng', act: 'run1', level: 4, code: [12, 13], say: 'Output RPT-1: ALV recon มีคอลัมน์ Doc WHT FX Adj และ VAT36 Doc No.' },
        { at: 'rpt1', act: 'weigh', level: 4, code: [1, 5], say: 'PND54 เทียบ VAT36 ต่อ PC/RI ใน program ZTAXA_R01 · TH01' },
        { at: 'rpt1', act: 'rest', level: 5, code: [14, 15], say: 'Status: passed review 11-Sep · split lines TKT-01 resumed 2-Oct' }
      ],
      code: { lang: 'config', title: 'TAX-RPT-1 · ZTAXB_R01', lines: [
        'TAX-RPT-1  PND54 vs VAT36 reconciliation incl. PC/RI',
        'T-code    ZTAXB_R01',
        'program   ZTAXA_R01  enhanced copy of RFIDYYWT',
        '          S_P00_07000134',
        'CoCd      TH01 TH',
        'ต้องมีก่อน',
        '  OB08 / TCURR   rates · Client config owner',
        '  TAX-ENH-2      WHT FX -> WITH_ITEM · doc SW',
        '  TAX-ENH-3      VAT36 · doc SA',
        '  GL-ENH-1       LC enhancement',
        'R03 wrapper  PC/RI filter · check_witht · DELETE_EWHT',
        'output       RPT-1  ALV recon',
        'columns      Doc WHT FX Adj · VAT36 Doc No.',
        'status       passed review 11-Sep',
        '             split lines TKT-01 resumed 2-Oct'
      ] },
      result: { title: 'RPT-1 · status mid-Oct-2026', head: ['', 'RPT-1'], rows: [
        ['Review', 'passed review 11-Sep'],
        ['Split lines', 'TKT-01 resumed 2-Oct'],
        ['Multi-invoice', 'defect open'],
        ['TC-001', 'blocked · TKT-02 (GL)']
      ], note: 'RPT-1 ผ่าน review แล้ว แต่ TC-001 ยังรอ TKT-02 (GL)' }
    },
    {
      id: 'frm1', name: 'FRM-1 · ใบแนบ PDF',
      blurb: 'ใบแนบ PND3 / 53 / 54 จาก output group R03 และ defect ที่ยังเปิดอยู่',
      token: { part: 'form', label: 'FRM-1 PDF' },
      stream: { count: 0 },
      camera: { at: ['desk', 'eng', 'frm1', 'rpt1', 'enh1'], yaw: -.7, pitch: .5 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'FD ของ TAX-FRM-1: Attachment PND3 / 53 / 54 PDF incl. PC' },
        { at: 'eng', act: 'select2', level: 3, code: [3, 4], say: 'ZTAXB_R01 · output group R03 · ต้องมี RPT-1 wrapper/filter ก่อน' },
        { at: 'eng', act: 'run2', level: 3, code: [5, 6], say: 'Field ที่เพิ่ม: Profit Center (validate CEPC) · Recovery Indicator (T8JJ)' },
        { at: 'frm1', act: 'print', level: 4, code: [7, 7], set: { state: 'signed' }, say: 'ใบแนบ PDF ออกจาก selection screen เดียวกับ RPT-1 และ ENH-1' },
        { at: 'frm1', act: 'jam', level: 5, code: [8, 10], set: { state: 'error' }, say: 'Defects: vendor copied on multi-PC · BP vs alternative payee' }
      ],
      code: { lang: 'config', title: 'TAX-FRM-1 · output group R03', lines: [
        'TAX-FRM-1  Attachment PND3 / 53 / 54 PDF incl. PC',
        'CoCd       TH',
        'program    ZTAXB_R01 · output group R03',
        'ต้องมีก่อน  RPT-1 wrapper/filter · GL-ENH-1',
        'Profit Center        validate CEPC',
        'Recovery Indicator   validate T8JJ คู่ BUKRS',
        'output     PDF attachment',
        'status     defects',
        '           vendor copied on multi-PC',
        '           BP vs alternative payee'
      ] },
      result: { title: 'FRM-1 · dependencies', head: ['Object', 'ต้องมีก่อน', 'Blocker ตอนนี้'], rows: [
        ['FRM-1', 'RPT-1 wrapper/filter · GL-ENH-1', 'คำตัดสิน TKT-01 (amount ต่อ PC)']
      ], note: 'ใบแนบพิมพ์ได้ แต่ defect สองเรื่องยังเปิด และรอคำตัดสิน TKT-01' }
    },
    {
      id: 'enh1', name: 'ENH-1 · RD text file',
      blurb: 'ยอดจาก WITH_ITEM และ PC/RI จาก ACDOCA ออกเป็น text file e-filing ผ่าน DMEEX',
      token: { part: 'file', label: 'ENH-1 TXT', opt: { ext: 'TXT' } },
      camera: { at: ['wi', 'acd', 'eng', 'enh1', 'frm1'], yaw: -.95, pitch: .52 },
      steps: [
        { at: 'wi', act: 'read', level: 2, code: [5, 5], say: 'WITH_ITEM ให้ยอด WHT ของผู้ขายไทย (ภ.ง.ด.3 · 53)' },
        { at: 'acd', act: 'read1', level: 2, code: [6, 6], say: "ACDOCA 0L KTOSL = 'WIT' ให้ Profit Center และ Recovery Indicator" },
        { at: 'eng', act: 'select3', level: 3, code: [3, 4], say: 'ZTAXB_R01 เลือก output groups E01–E04, E1K, E2K' },
        { at: 'eng', act: 'run3', level: 3, code: [7, 7], say: 'ต้องมี RPT-1 wrapper/filter · DMEEX mapping workbook · ADRC trace' },
        { at: 'enh1', act: 'accept', level: 4, code: [1, 2], set: { state: 'posted' }, say: 'RD e-filing text PND1 / 1A / 2 / 2A / 3 / 53 ผ่าน DMEEX' }
      ],
      code: { lang: 'config', title: 'TAX-ENH-1 · DMEEX', lines: [
        'TAX-ENH-1  RD e-filing text',
        '           PND1 / 1A / 2 / 2A / 3 / 53 (DMEEX)',
        'program    ZTAXB_R01',
        'output     E01–E04 · E1K · E2K',
        'ยอด        WITH_ITEM',
        "PC/RI      ACDOCA 0L KTOSL = 'WIT'",
        'ต้องมีก่อน  RPT-1 wrapper/filter · DMEEX mapping workbook',
        '           ADRC trace',
        'sister     TAX-ENH-6 / ENH-5  SWC text files'
      ] },
      result: { title: 'Shared engine · ใครออกอะไร', head: ['แบบ', 'ใบแนบ PDF', 'Text file', 'Recon'], rows: [
        ['ภ.ง.ด.1 / 1ก · 2 / 2ก', 'FRM-4', '✔ ENH-1', 'ไม่มี'],
        ['ภ.ง.ด.3 · 53', '✔ FRM-1', '✔ ENH-1', 'ไม่มี'],
        ['ภ.ง.ด.54', '✔ FRM-1', 'ไม่มี', '✔ RPT-1']
      ], note: 'Text file ของ ENH-1 มาจาก selection screen เดียวกับ RPT-1 และ FRM-1' }
    },
    {
      id: 'tambon', name: 'Tambon gap · G11',
      blurb: 'ที่อยู่อยู่ใน ADRC street fields: text file ไม่ผ่านช่อง e-filing',
      token: { part: 'file', label: 'ENH-1 TXT', opt: { ext: 'TXT' } },
      stream: { count: 0 },
      camera: { at: ['desk', 'eng', 'enh1'], yaw: -1.1, pitch: .5, fit: .95 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'ENH-1 มี gap: Tambon อยู่ใน ADRC street fields' },
        { at: 'desk', act: 'flag', level: 0, code: [3, 3], say: 'Ownership overlap กับ ENH-6 owner · ENH-6 / ENH-5 คือ sister (SWC)' },
        { at: 'eng', act: 'select3', level: 3, code: [4, 5], say: 'ZTAXB_R01 ส่ง output group E01–E04 เข้า DMEEX' },
        { at: 'enh1', act: 'bounce', level: 4, code: [6, 7], set: { state: 'error' }, say: 'Text file ยังไม่ผ่าน: ENH-1 ติด blocker G11 Tambon (ADRC)' }
      ],
      code: { lang: 'text', title: 'TAX-ENH-1 · gap', lines: [
        'TAX-ENH-1  status  gap',
        '  Tambon in ADRC street fields',
        '  ownership overlap กับ ENH-6 owner',
        'output groups  E01–E04 · E1K · E2K',
        'ต้องมีก่อน      DMEEX mapping workbook · ADRC trace',
        'Blocker ตอนนี้  G11 Tambon',
        'sister         TAX-ENH-6 / ENH-5 (exception path)'
      ] },
      result: { title: 'ENH-1 · dependencies', head: ['Object', 'ต้องมีก่อน', 'Blocker ตอนนี้'], rows: [
        ['ENH-1', 'RPT-1 wrapper/filter · DMEEX mapping workbook · ADRC trace', 'G11 Tambon']
      ], note: 'ENH-1 ยังปิดไม่ได้จนกว่า G11 Tambon จะมีคำตอบ' }
    },
    {
      id: 'pnd54', name: 'ภ.ง.ด.54 · foreign vendor',
      blurb: 'Golden thread B: ภ.ง.ด.54 มีใบแนบและ recon แต่ไม่มี text file',
      token: { part: 'doc', label: 'PND54', opt: { state: 'posted' } },
      camera: { at: ['wi', 'acd', 'eng', 'rpt1', 'frm1'], yaw: -.25, pitch: .55 },
      steps: [
        { at: 'wi', act: 'read', level: 2, code: [1, 2], say: 'Golden thread B · Foreign vendor: WITH_ITEM ให้ยอด WHT ของ ภ.ง.ด.54' },
        { at: 'acd', act: 'read1', level: 2, code: [3, 3], say: 'ภ.ง.ด.54 + VAT36 พึ่ง ENH-2 / ENH-3 · post ก่อนถึงจะเทียบได้' },
        { at: 'eng', act: 'select1', level: 3, code: [4, 5], say: 'ZCAX_P01 คือ whitelist WHT_TYPE_PND54 ของ selection',
          emit: [{ token: 'form', to: 'frm1', kind: 'air', label: 'PND54 PDF' }] },
        { at: 'rpt1', act: 'weigh', level: 4, code: [6, 7], say: 'Recon RPT-1 จับคู่ ภ.ง.ด.54 กับ ภ.พ.36 · ใบแนบไปที่ FRM-1' }
      ],
      code: { lang: 'config', title: 'Golden thread B · Foreign vendor', lines: [
        'thread B   Foreign vendor',
        'objects    RPT-1 · FRM-1',
        'ทำไม       PND54 + VAT36 · พึ่ง ENH-2 / ENH-3',
        'config     ZCAX_P01  WHT_TYPE_PND54 whitelist',
        'engine     ZTAXB_R01 / RFIDYYWT · selection screen เดียว',
        'ภ.ง.ด.54   ใบแนบ PDF   FRM-1',
        '           recon      RPT-1 (กับ ภ.พ.36)',
        '           text file  ไม่มีใน ENH-1'
      ] },
      result: { title: 'ภ.ง.ด.54 · ชิ้นงาน', head: ['แบบ', 'ใบแนบ PDF', 'Text file', 'Recon'], rows: [
        ['ภ.ง.ด.54', '✔ FRM-1', 'ไม่มี', '✔ RPT-1 (กับ ภ.พ.36)']
      ], note: 'ภ.ง.ด.54 มีใบแนบ FRM-1 และ recon RPT-1 · ไม่มี text file ใน ENH-1' }
    },
    {
      id: 'regress', name: 'แก้ PC/RI filter',
      blurb: 'แก้ที่ selection ครั้งเดียว ต้อง regression สาม output พร้อมกัน',
      token: { part: 'doc', label: 'variant', opt: { state: 'open' } },
      camera: { at: ['desk', 'eng', 'rpt1', 'frm1', 'enh1'], yaw: -.5, pitch: .6 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'แก้ PC/RI filter ของ ZTAXB_R01: selection screen เดียวกันทั้งชุด' },
        { at: 'eng', act: 'select1', level: 3, code: [3, 4], say: 'รัน variant เดียวกันผ่าน RPT-1, FRM-1 และ ENH-1 (และ FRM-3)',
          emit: [{ token: 'form', to: 'frm1', kind: 'air', label: 'FRM-1' }, { token: 'file', to: 'enh1', kind: 'air', label: 'ENH-1' }] },
        { at: 'eng', act: 'run1', level: 4, code: [5, 5], say: 'PC/RI bug ใน selection จะโผล่ในทุก output พร้อมกัน' },
        { at: 'rpt1', act: 'weigh', level: 5, code: [6, 8], set: { state: 'posted' }, say: 'เทียบยอด WHT ต่อ PC: 50 ทวิ = ใบแนบ = text file = RPT-7' }
      ],
      code: { lang: 'text', title: 'Regression · หลังแก้ filter', lines: [
        'change     PC/RI filter / split-line ของ RPT-1',
        'engine     ZTAXB_R01 / RFIDYYWT  selection screen เดียว',
        'run        variant เดียวกัน',
        '           RPT-1 · FRM-1 · ENH-1 (และ FRM-3)',
        'why        PC/RI bug โผล่ในทุก output พร้อมกัน',
        'compare    ยอด WHT ต่อ PC',
        'Totals     50 ทวิ = ใบแนบ = text file = RPT-7',
        '           = WHT payable GL credit = ยอดนำส่ง'
      ] },
      result: { title: 'Totals ต้องผูกกัน', head: ['ยอด', 'มาจาก'], rows: [
        ['50 ทวิ', 'FRM-3'],
        ['ใบแนบ', 'FRM-1'],
        ['text file', 'ENH-1'],
        ['RPT-7', 'RPT-7'],
        ['WHT payable GL credit', 'GL'],
        ['ยอดนำส่ง', 'ยอดนำส่ง']
      ], note: 'แก้ PC/RI filter แล้ว regression RPT-1, FRM-1, ENH-1 (และ FRM-3) เสมอ' }
    },
    {
      id: 'glenh', name: 'GL-ENH-1 บล็อกหลักฐาน',
      blurb: 'WITH_ITEM ไม่ถูก update ด้วยยอดที่ GL post จริง: recon ไม่ผูก',
      token: { part: 'doc', label: 'WHT amount', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { at: ['wi', 'acd', 'eng', 'rpt1'], yaw: -.15, pitch: .52 },
      steps: [
        { at: 'wi', act: 'miss', level: 2, code: [1, 2], set: { state: 'open' }, say: 'WITH_ITEM ไม่ถูก update ด้วยยอด WHT ที่ GL post จริง' },
        { at: 'acd', act: 'write', level: 2, code: [3, 4], say: 'GL-ENH-1 (LC enhancement) post ลง ACDOCA แต่ไม่ dual-write WITH_ITEM' },
        { at: 'eng', act: 'select1', level: 3, code: [5, 5], say: 'ZTAXB_R01 อ่านยอดจาก WITH_ITEM และ PC/RI จาก ACDOCA' },
        { at: 'rpt1', act: 'tilt', level: 4, code: [6, 8], set: { state: 'error' }, say: 'หลักฐานยอดของ RPT-1 และ FRM-1 ถูกบล็อก · TKT-02 (GL) บล็อก TC-001' }
      ],
      code: { lang: 'text', title: 'GL-ENH-1 · ทำไมบล็อกสองตัว', lines: [
        'WITH_ITEM  ยอด WHT',
        '           ไม่ถูก update ด้วยยอดที่ GL post จริง',
        'GL-ENH-1   LC enhancement · GL team',
        '           ควร dual-write WITH_ITEM',
        "อ่านร่วม    WITH_ITEM (ยอด) · ACDOCA 0L KTOSL = 'WIT' (PC/RI)",
        'blocks     หลักฐานยอดของ RPT-1 และ FRM-1 พร้อมกัน',
        'RPT-1      TKT-02 (GL) บล็อก TC-001',
        'FRM-1      คำตัดสิน TKT-01 (amount ต่อ PC)'
      ] },
      result: { title: 'GL-ENH-1 · ผลกระทบ', head: ['Object', 'อ่านยอดจาก', 'สถานะหลักฐาน'], rows: [
        ['RPT-1', 'WITH_ITEM', 'TC-001 blocked · TKT-02 (GL)'],
        ['FRM-1', 'WITH_ITEM', 'รอ GL-ENH-1']
      ], note: 'GL-ENH-1 ควร dual-write WITH_ITEM · จนกว่าจะแก้ หลักฐานยอดของ RPT-1 และ FRM-1 รอ' }
    },
    {
      id: 'multi', name: 'Multi-invoice TC-010..016',
      blurb: 'Multi-invoice payment TCs ของ RPT-1 ต้องรันบน FRM-1 / ENH-1 ด้วย',
      token: { part: 'doc', label: 'TC-010..016', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['desk', 'eng', 'rpt1', 'frm1', 'enh1'], yaw: -.8, pitch: .62 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'RPT-1 มี multi-invoice defect open · TC-010..016 คือ multi-invoice payment' },
        { at: 'eng', act: 'select1', level: 3, code: [3, 4], say: 'Selection screen เดียวกัน: TC ชุดนี้ต้องรันบน FRM-1 / ENH-1 ด้วย',
          emit: [{ token: 'form', to: 'frm1', kind: 'air', label: 'TC on FRM-1' }, { token: 'file', to: 'enh1', kind: 'air', label: 'TC on ENH-1' }] },
        { at: 'eng', act: 'run1', level: 4, code: [5, 5], say: 'Output group ตัดสินผลลัพธ์: ALV recon, ใบแนบ PDF, DMEEX text' },
        { at: 'rpt1', act: 'tilt', level: 5, code: [6, 7], set: { state: 'error' }, say: 'RPT-1: multi-invoice defect ยัง open (status mid-Oct-2026)' }
      ],
      code: { lang: 'text', title: 'Multi-invoice payment TCs', lines: [
        'TCs        TC-010..016  multi-invoice payment',
        'object     TAX-RPT-1',
        'engine     ZTAXB_R01  selection screen เดียว',
        'run on     RPT-1 · FRM-1 · ENH-1',
        'outputs    ALV recon · PDF · DMEEX text',
        'status     multi-invoice defect open',
        '           TC-001 blocked'
      ] },
      result: { title: 'TC-010..016 · ต้องรันที่ไหน', head: ['Object', 'Output', 'Status'], rows: [
        ['RPT-1', 'ALV recon', 'multi-invoice defect open'],
        ['FRM-1', 'ใบแนบ PDF', 'รันด้วย'],
        ['ENH-1', 'DMEEX text', 'รันด้วย']
      ], note: 'TC ชุดเดียว รันผ่านสาม output เพราะ selection screen เป็นตัวเดียวกัน' }
    },
    {
      id: 'rpt2', name: 'RPT-2 · Oman cash call',
      blurb: 'Golden thread E: substitution I0 สอง data path เข้า ZTAXA_R04 · OMR 3 dp',
      token: { part: 'doc', label: 'OM01 · OMR', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['i0', 'rpt2', 'desk'], yaw: -.4, pitch: .5, fit: .95 },
      steps: [
        { at: 'i0', act: 'split', level: 1, code: [5, 6], say: 'Golden thread E · Oman cash call: substitution I0 (EJVA017)' },
        { at: 'i0', act: 'route1', level: 2, code: [7, 8], say: 'JVA-ENH-1 upload และ JVA master: สอง data path ที่ต้องผูกกัน' },
        { at: 'rpt2', act: 'join', level: 4, code: [1, 4], set: { state: 'posted' }, say: 'ZTAXA_R04 (copy of RFUMSV00) · OM01 · OMR 3 dp · T005-KURST (ZOM)' },
        { at: 'rpt2', act: 'miss', level: 5, code: [10, 11], set: { state: 'error' }, say: 'FUT exit แต่ multi-PC Total defect open · เหมือน RPT-6' }
      ],
      code: { lang: 'config', title: 'TAX-RPT-2 · ZTAXA_R04', lines: [
        'TAX-RPT-2  Oman VAT return incl. JVA cash call',
        'program    ZTAXA_R04  (copy of RFUMSV00)',
        'CoCd       OM01 OM  (OMR 3 dp)',
        'L4         01.01.07.02 Indirect Tax',
        'thread E   Oman cash call',
        'ต้องมีก่อน  EJVA017 (I0)',
        '           JVA-ENH-1 upload',
        '           JVA master',
        '           T005-KURST (ZOM)',
        'status     FUT exit',
        '           multi-PC Total defect open (เหมือน RPT-6)',
        'ABAP       ของ SI'
      ] },
      result: { title: 'RPT-2 · dependencies', head: ['Object', 'ต้องมีก่อน', 'Blocker ตอนนี้'], rows: [
        ['RPT-2', 'EJVA017 (I0) · JVA-ENH-1 upload · JVA master · T005-KURST (ZOM)', 'multi-PC Total (เหมือน RPT-6)']
      ], note: 'RPT-2 ผ่าน FUT exit แล้ว · bug multi-PC Total เดียวกับ TAX-RPT-6 (ZTAXB_R04)' }
    },
    {
      id: 'frm2', name: 'FRM-2 · scope D6',
      blurb: 'Myanmar WHT certificate รอ TAX-RPT-8 และคำยืนยัน scope กับ project lead',
      token: { part: 'form', label: 'ZTAXA_F01_MM3' },
      stream: { count: 0 },
      camera: { at: ['desk', 'tcurr', 'i0', 'eng'], yaw: -.6, pitch: .5, fit: .95 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'TAX-FRM-2: Myanmar WHT certificate · Smart Form ZTAXA_F01_MM3' },
        { at: 'desk', act: 'inspect', level: 1, code: [3, 4], say: 'ต้องมีก่อน: TAX-RPT-8 MM WHT report · MM config + specimens' },
        { at: 'desk', act: 'flag', level: 0, code: [5, 5], set: { state: 'error' }, say: 'Scope to confirm กับ project lead (D6): ยังเทสไม่ได้' },
        { at: 'eng', act: 'rest', level: 3, code: [6, 7], say: 'Shared engine ZTAXA_R01 เดียวกับ RPT-1 · course TAX-406 trained 8-Jul' }
      ],
      code: { lang: 'config', title: 'TAX-FRM-2 · Myanmar', lines: [
        'TAX-FRM-2  Myanmar WHT certificate',
        'form       Smart Form ZTAXA_F01_MM3',
        'ต้องมีก่อน  TAX-RPT-8  MM WHT report',
        '           MM config + specimens',
        'status     scope to confirm กับ project lead (D6)',
        'engine     shared engine ZTAXA_R01 · พึ่ง RPT-8',
        'course     TAX-406 trained 8-Jul',
        'L4         01.01.07.03 Withholding Tax · Global'
      ] },
      result: { title: 'FRM-2 · ก่อนเทสได้', head: ['ต้องมี', 'สถานะ'], rows: [
        ['TAX-RPT-8 ทำงานได้', 'prerequisite'],
        ['ยืนยัน scope (D6)', 'scope to confirm'],
        ['MM specimens', 'ต้องมี']
      ], note: 'FRM-2 เทสได้เมื่อ TAX-RPT-8 ทำงาน + ยืนยัน scope (D6) + MM specimens' }
    }
  ]
});
