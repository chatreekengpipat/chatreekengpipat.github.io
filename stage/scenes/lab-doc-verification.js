/* Scenario stage · fi-tax-lab/doc-verification.html · worlds "ledger" + "taxline" + "systems", movers kit.
   Two lanes that merge: the back lane carries Layer 1 and 2 (expected value, config, BP master),
   the front lane Layer 3 (FB03, segment substitution, ACDOCA LC1/LC2/LC3). Two arms bring
   them together on the compare balance; a belt takes the field on to Layer 4 (WRICEF) and an
   arm drops a code defect into the JIRA bin. Every id, table, document and amount below is
   printed on the page; nothing is added. */
CKStage.define('lab-doc-verification', {
  world: ['ledger', 'taxline', 'systems'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'D',
  levels: ['Expected', 'Source', 'Posted', 'Compare', 'Downstream'],
  camera: { yaw: 0.45, pitch: 0.56, fit: 1.05, phone: { pitch: 0.62, fit: 1.08 } },
  stations: [
    { id: 'inv', part: 'taxline:desk', at: [-4.8, -1.8], opt: { label: 'KDS' },
      label: 'Expected', sub: 'Layer 1 · KDS · tax invoice',
      about: 'Expected value = เอกสารธุรกิจ (tax invoice, expected ใน script) + KDS · ถ้าไม่เกี่ยว ให้เขียน N/A พร้อมเหตุผลเสมอ' },
    { id: 'cfg', part: 'taxline:drum', at: [-2.4, -1.8], opt: { label: 'FTXP', steps: 4 },
      label: 'Config', sub: 'Layer 2 · FTXP · OB40 · T059Z',
      about: 'System source ฝั่ง config: FTXP, OB40, T059P/Z, OBWW · config ผิด = Config issue → Tax config owner' },
    { id: 'bp', part: 'ledger:cabinet', at: [0, -1.8], opt: { name: 'BP MASTER', drawer: 3, drawer2: 9 },
      label: 'BP master', sub: 'Layer 2 · DFKKBPTAXNUM',
      about: 'System source ฝั่ง master data: BP master + DFKKBPTAXNUM (TH1/TH3) · master ผิด = Data issue ไม่ใช่ defect' },
    { id: 'fb03', part: 'ledger:exploder', at: [-4.8, 1.8], opt: { name: 'FB03', tags: ['BKPF', 'BSEG', 'BSET'] },
      label: 'FB03', sub: 'Layer 3 · GL view 0L',
      about: 'General Ledger View ledger 0L (จอที่ขึ้นว่า Ledger T1 คือ tax ledger) · Entry View = ก่อน splitting · GL View = หลัง splitting' },
    { id: 'seg', part: 'taxline:splitter', at: [-2.4, 1.8], opt: { label: 'GGB1', lanes: 3, lane: 2 },
      label: 'Segment', sub: 'TAX-ENH-4 · T04 → T05 → PC',
      about: 'GGB1 substitution: ZTAXB_T04 (CoCd + G/L) → ZTAXB_T05 (CoCd + CC + IO) → segment ของ profit center (CEPC / KE53)' },
    { id: 'acd', part: 'ledger:slabs', at: [0, 1.8], opt: { name: 'ACDOCA', layers: 3, tags: ['HSL', 'KSL', 'OSL'] },
      label: 'ACDOCA', sub: '/LC_CHECK · HSL KSL OSL',
      about: 'SE16N ACDOCA layout /LC_CHECK · Σ HSL, Σ KSL, Σ OSL = 0 ต่อเอกสารต่อ ledger · ดู RLDNR = 0L ก่อน แล้วค่อย T1' },
    { id: 'cmp', part: 'taxline:balance', at: [2.6, 0], opt: { label: 'POSTED=EXP' },
      label: 'Compare', sub: 'Layer 3 vs Layer 1',
      about: 'ถ้า posted ≠ expected ให้ดูข้อ ② ก่อน · Layer 3 ≠ 1 เพราะ master = data issue · เพราะ config = config issue' },
    { id: 'rep', part: 'taxline:gearbox', at: [5.0, 0], opt: { label: 'WRICEF', outputs: 3 },
      label: 'Downstream', sub: 'Layer 4 · WRICEF · RD file',
      about: 'Layer 4 Used downstream: WRICEF · report · ไฟล์ยื่น RD · รู้ว่าผิดที่ชั้นไหน = รู้ว่าต้องส่งใคร' },
    { id: 'jira', part: 'systems:bin', at: [5.0, 2.5], rot: Math.PI / 2, flip: true, opt: { name: 'JIRA' },
      label: 'JIRA', sub: 'code defect → ABAP',
      about: 'Layer 3 ถูก · Layer 4 ผิด = Code defect → JIRA ถึง ABAP ของ WRICEF นั้น · ผิดหลังเช็กทุกข้อ = defect พร้อม expected / rule / actual' },
    { id: 'hub', part: 'controller', at: [5.0, -2.2], opt: { name: '11 FIELDS', deck: 0.6 },
      label: '11-field check', sub: 'Business Place … LC3',
      about: 'Posting with correct Business Place / BP Branch Code / Tax Code / Tax Base Amount / Tax Amount / WHT Type / WHT Code / Segment / LC1 / LC2 / LC3' }
  ],
  tracks: [
    { id: 'src', kind: 'taxline:belt', via: ['inv', 'cfg', 'bp'] },
    { id: 'post', kind: 'ledger:rail', via: ['fb03', 'seg', 'acd'] },
    { id: 'm1', kind: 'arm', via: ['bp', 'cmp'] },
    { id: 'm2', kind: 'arm', via: ['acd', 'cmp'] },
    { id: 'down', kind: 'taxline:belt', via: ['cmp', 'rep'] },
    { id: 'bug', kind: 'arm', via: ['rep', 'jira'], opt: { side: -1 } }
  ],
  scenarios: [
    {
      id: 'vat7', name: 'IR · VAT 7% ผ่าน',
      blurb: 'PO บริการ 100 + VAT 7%: IR ตรวจจาก FB03 ถึง ACDOCA แล้วเทียบกับ expected',
      token: { part: 'ledger:doc', label: 'IR · 107', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'fb03', act: 'open', level: 2, code: [1, 3], say: 'FB03 GL view 0L: Dr GR/IR 100 · Dr input VAT 7 / Cr vendor 107' },
        { at: 'seg', act: 'route1', level: 2, code: [4, 4], say: 'TAX-ENH-4 ใส่ segment: ZTAXB_T04 → ZTAXB_T05 → segment ของ PC' },
        { at: 'acd', act: 'fan', level: 2, code: [5, 6], say: 'SE16N ACDOCA /LC_CHECK: Σ HSL, Σ KSL, Σ OSL = 0 ต่อเอกสาร' },
        { at: 'cmp', act: 'weigh', level: 3, code: [7, 9], set: { state: 'posted' }, say: 'ZCDS_TAX_RATE: KBETR 70 = 7% · ต้องเท่ากับ tax ÷ base = 7 ÷ 100' },
        { at: 'rep', act: 'select1', level: 4, code: [10, 10], say: 'Layer 4: field เดียวกันถูกใช้ต่อใน WRICEF · report · ไฟล์ยื่น RD' },
        { at: 'rep', act: 'run1', level: 4, code: [11, 11], say: 'ครบ 11 ช่อง: ช่องที่ไม่เกี่ยวเขียน N/A พร้อมเหตุผล' }
      ],
      code: { lang: 'posting', title: 'PO บริการ 100 + VAT 7%', lines: [
        'GR       Dr expense 100        / Cr GR/IR 100',
        'IR       Dr GR/IR 100 + Dr input VAT 7 / Cr vendor 107',
        'payment  Dr vendor 107 / Cr bank 104, Cr WHT 3',
        'Segment  ZTAXB_T04 -> ZTAXB_T05 -> profit center',
        'SE16N ACDOCA  layout /LC_CHECK   RLDNR 0L first, then T1',
        '  sum HSL = sum KSL = sum OSL = 0 per document per ledger',
        'SE16J ZCDS_DOC_TAX_WHT  BKPF + BSET + WITH_ITEM',
        'T030K  MWSKZ · KTOSL · KONTS',
        'ZCDS_TAX_RATE  A003 -> KONP  KBETR 70 = 7%  = tax / base',
        'Layer 4  WRICEF · report · RD file',
        'N/A + reason for a field that does not apply'
      ] },
      result: { title: 'IR · tax line', head: ['Field', 'Posted', 'Expected'], rows: [
        ['Tax base', '100', '100'],
        ['Tax amount', '7', 'base × 7% ±0.01'],
        ['Rate proof', 'KBETR 70', '7%']
      ], note: 'Posted = expected ทั้งสองแหล่งอ้างอิง: ช่องนี้ผ่าน' }
    },
    {
      id: 'myox', name: 'MY01 · OX tax 0.00',
      blurb: 'Doc 3364322036 ของ MY: OX ฐาน 1,891,555.18 ภาษี 0.00 และ LC3 ว่าง',
      token: { part: 'ledger:doc', label: '3364322036', opt: { state: 'open', lines: 2 } },
      camera: { yaw: 0.7, pitch: 0.52 },
      steps: [
        { at: 'fb03', act: 'open', level: 2, code: [1, 2], say: 'FB03 doc 3364322036 · MY01 · base 1,891,555.18 · tax 0.00 · GL A212X024' },
        { at: 'seg', act: 'route3', level: 2, code: [3, 3], say: 'T05 มีแต่ CoCd ไทย: MY01 ตกไปที่ segment ของ PC' },
        { at: 'acd', act: 'read2', level: 2, code: [4, 4], say: 'MY ไม่มี LC3: LC1 MYR · LC2 USD · LC3 ว่าง' },
        { at: 'cmp', act: 'weigh', level: 3, code: [5, 6], set: { state: 'posted' }, say: 'T007S ZTXP_MY / OX = Non-Taxable Output Service Tax · ตรงกับ expected' },
        { at: 'rep', act: 'select2', level: 4, code: [7, 7], say: 'Business place / BP branch: MY = ว่าง · ไม่ใช่ defect' },
        { at: 'rep', act: 'run2', level: 4, code: [8, 8], say: 'SD billing ที่ใช้ OX ต้องมี Tax Exemption Reason text Z001 สำหรับ MyInvois' }
      ],
      code: { lang: 'text', title: 'MY01 · OX', lines: [
        'FB03  3364322036   CoCd MY01',
        '      base 1,891,555.18   tax 0.00   GL A212X024',
        'Segment  ZTAXB_T05 = Thai CoCd only -> profit center',
        'LC1 MYR  ·  LC2 USD  ·  LC3 –',
        'T007S  ZTXP_MY / OX',
        '       "Non-Taxable Output Service Tax"',
        'Business place / BP branch   blank (MY)',
        'OX billing  Tax Exemption Reason text Z001  (MyInvois)'
      ] },
      result: { title: '3364322036 · MY01', head: ['Field', 'Posted', 'Verdict'], rows: [
        ['Tax code', 'OX', 'match'],
        ['Base / tax', '1,891,555.18 / 0.00', 'match'],
        ['BP / branch / LC3', 'ว่าง', 'expected (MY)']
      ], note: 'ช่องว่างของ MY ไม่ใช่ defect: เขียน N/A พร้อมเหตุผล เช่น LC3 blank – MY CoCd' }
    },
    {
      id: 'seg', name: 'Segment · CC + IO',
      blurb: 'บรรทัด TH01 ที่มี C_PC09 + IO_C01: T05 ชนะ ได้ CIT_TH และ LC3 = LC2',
      token: { part: 'ledger:row', label: 'C_PC09', opt: { state: 'open' } },
      camera: { yaw: 0.25, pitch: 0.6, at: ['fb03', 'seg', 'acd', 'cmp'] },
      steps: [
        { at: 'fb03', act: 'open', level: 2, code: [1, 1], say: 'บรรทัด TH01 · cost center C_PC09 · IO IO_C01' },
        { at: 'seg', act: 'route1', level: 2, code: [2, 2], say: 'Priority 1: G/L ไม่อยู่ในช่วงของ ZTAXB_T04' },
        { at: 'seg', act: 'route2', level: 2, code: [3, 4], say: 'Priority 2: ZTAXB_T05 แถว C_PC09 + IO_C01 → CIT_TH' },
        { at: 'acd', act: 'read3', level: 2, code: [5, 6], say: 'ACDOCA-SEGMENT = CIT_TH → rate ZTH: LC3 = LC2 ทุกบรรทัด' },
        { at: 'cmp', act: 'weigh', level: 3, code: [7, 7], set: { state: 'hit' }, say: 'Posted = expected: segment CIT_TH (เทียบ CC + IO กับแถวใน T05)' }
      ],
      code: { lang: 'config', title: 'ZTAXB_T05 · QAS', lines: [
        'line   TH01   CC C_PC09   IO IO_C01',
        'T04    CoCd + G/L + validity      no match',
        'T05    TH01  C_PC08  –       CIT_TH',
        '       TH01  C_PC09  –       PITA1_TH',
        '       TH01  C_PC09  IO_C01  CIT_TH    <- match',
        'LC rule 2  CIT_TH -> ZTH  so LC3 = LC2 every line',
        'valid 01.09.2026 – 31.12.9999'
      ] },
      result: { title: 'Segment derivation', head: ['Priority', 'Table', 'Result'], rows: [
        ['1', 'ZTAXB_T04 (G/L)', 'no match'],
        ['2', 'ZTAXB_T05 (CC + IO)', 'CIT_TH'],
        ['Fallback', 'segment ของ PC', 'not needed']
      ], note: 'แถวที่มี IO match CC + IO · ถ้าไม่มี IO บรรทัดนี้จะตกแถว IO ว่าง' }
    },
    {
      id: 'created', name: 'Created On · ไม่ใช่ defect',
      blurb: 'Doc 4044322314 posted 24.09 ได้ PITA1_TH จาก PC เพราะแถว Z สร้างทีหลัง',
      token: { part: 'ledger:doc', label: '4044322314', opt: { state: 'open', lines: 2 } },
      stream: { count: 1 },
      camera: { yaw: 0.3, pitch: 0.58, at: ['fb03', 'seg', 'acd', 'cmp', 'hub'] },
      steps: [
        { at: 'fb03', act: 'open', level: 2, code: [1, 1], say: 'FB03 doc 4044322314 posted 24.09 · segment PITA1_TH' },
        { at: 'seg', act: 'route3', level: 2, code: [2, 3], say: 'แถว Z valid from 01.09.2026 แต่สร้าง 29.09.2026 หลังเอกสาร → ได้ segment จาก PC' },
        { at: 'acd', act: 'read1', level: 2, code: [4, 4], say: 'ACDOCA-SEGMENT = PITA1_TH และ segment นี้ตัดสิน rate ของ LC3' },
        { at: 'cmp', act: 'tiltR', level: 3, code: [5, 7], set: { state: 'parked' }, say: 'FB03 โชว์ segment ของ PC แต่ Z-table บอกอีกค่า: สร้างทีหลัง = ไม่ใช่ defect' }
      ],
      code: { lang: 'text', title: 'กับดัก Created On', lines: [
        'doc 4044322314 / 4024323984   posted 24.09',
        'ZTAXB_T04 / T05 rows   valid from 01.09.2026',
        '                       Created On 29.09.2026',
        'ACDOCA-SEGMENT  PITA1_TH   (from the profit center)',
        'Symptom  FB03 shows the PC segment,',
        '         the Z-table says another value',
        'Created later = not a defect · wrong validity = Tax team'
      ] },
      result: { title: 'ไล่สาเหตุ', head: ['Check', 'Finding', 'Verdict'], rows: [
        ['Posting date', '24.09', 'before Created On'],
        ['Z row', 'created 29.09.2026', 'not yet there'],
        ['Segment', 'PITA1_TH from PC', 'not a defect']
      ], note: 'Simulator ของ workbook ตรวจแค่ valid from/to จึงต้องดู Created On เอง' }
    },
    {
      id: 'data', name: 'BP master ผิด · data issue',
      blurb: 'Posted ≠ expected: ดูแหล่งที่สอง (BP master) ก่อนจะเรียกว่า defect',
      token: { part: 'taxline:form', label: 'BP branch', opt: {} },
      stream: { count: 0 },
      camera: { yaw: 0.35, pitch: 0.58, at: ['inv', 'cfg', 'bp', 'cmp', 'hub'] },
      steps: [
        { at: 'inv', act: 'inspect', level: 0, code: [1, 2], say: 'Layer 1: BP Branch Code = สาขาคู่ค้าบน tax invoice (00000 = HO)' },
        { at: 'cfg', act: 'select2', level: 1, code: [3, 3], say: 'Layer 2 ฝั่ง config: FTXP, OB40, T059P/Z, OBWW ตรงตามที่ตกลง' },
        { at: 'bp', act: 'seek', level: 1, code: [4, 4], say: 'ถ้า posted ≠ expected ให้ดูข้อ ② ก่อน: BP master + DFKKBPTAXNUM (TH1/TH3)' },
        { at: 'bp', act: 'open', level: 1, code: [5, 5], set: { state: 'error' }, say: 'ค่าใน BP master ไม่ตรงกับสาขาบน tax invoice' },
        { at: 'cmp', act: 'tiltL', level: 3, code: [6, 7], say: 'Layer 3 ≠ 1 · master ผิด = Data issue → แก้ BP / master ไม่ใช่ defect' }
      ],
      code: { lang: 'text', title: 'สองแหล่งอ้างอิงต่อหนึ่งช่อง', lines: [
        '① Expected  KDS · tax invoice · expected in script',
        '   BP Branch Code  partner branch (00000 = HO)',
        '② System source  config FTXP · OB40 · T059P/Z · OBWW',
        '                 BP master + DFKKBPTAXNUM (TH1/TH3)',
        '   master data wrong',
        'Layer 3 != 1 · master wrong  -> Data issue  (CO, BP, MM)',
        'Layer 3 != 1 · config wrong  -> Config issue'
      ] },
      result: { title: 'ผิดที่ชั้นไหน ส่งใคร', head: ['Finding', 'Class', 'Owner'], rows: [
        ['Layer 3 ≠ 1 · master ผิด', 'Data issue', 'BP / master'],
        ['Layer 3 ≠ 1 · config ผิด', 'Config issue', 'Tax config owner'],
        ['Layer 3 ถูก · Layer 4 ผิด', 'Code defect', 'JIRA → ABAP']
      ], note: 'master data ผิด = data issue ไม่ใช่ defect' }
    },
    {
      id: 'defect', name: 'Layer 4 ผิด · code defect',
      blurb: 'Posted ถูกทุกช่อง แต่ WRICEF แสดงผิด: เปิด JIRA ถึง ABAP ของ object นั้น',
      token: { part: 'ledger:doc', label: 'Layer 3', opt: { state: 'open', lines: 3 } },
      stream: { count: 0 },
      camera: { yaw: 0.85, pitch: 0.52, at: ['acd', 'cmp', 'rep', 'jira', 'hub'] },
      steps: [
        { at: 'acd', act: 'write', level: 2, code: [1, 1], say: 'Layer 3 posted: BSEG · BSET · WITH_ITEM · ACDOCA' },
        { at: 'cmp', act: 'weigh', level: 3, code: [2, 2], set: { state: 'posted' }, say: 'Layer 3 = Layer 1 ครบทุกช่องที่เกี่ยว' },
        { at: 'rep', act: 'select3', level: 4, code: [3, 3], say: 'Layer 4: report ของ WRICEF แสดงค่าไม่ตรงกับที่ post' },
        { at: 'rep', act: 'run3', level: 4, code: [4, 4], set: { state: 'error' }, say: 'Layer 3 ถูก · Layer 4 ผิด = Code defect' },
        { at: 'jira', act: 'drop', level: 4, code: [5, 6], say: 'JIRA ถึง ABAP ของ WRICEF นั้น พร้อม expected / rule / actual' }
      ],
      code: { lang: 'text', title: '4 ชั้นของค่าภาษี', lines: [
        'Layer 3  Posted   BSEG · BSET · WITH_ITEM · ACDOCA',
        'Layer 1  Expected KDS · tax invoice · script   = Layer 3',
        'Layer 4  Used downstream  WRICEF · report · RD file',
        'Layer 3 correct · Layer 4 wrong  -> Code defect',
        'JIRA to the ABAP of that WRICEF',
        '  with expected / rule / actual'
      ] },
      result: { title: 'Verdict', head: ['Layer', 'State'], rows: [
        ['3 · Posted', 'ถูก'],
        ['4 · Downstream', 'ผิด'],
        ['Class', 'Code defect → JIRA']
      ], note: 'รู้ว่าผิดที่ชั้นไหน = รู้ว่าต้องส่งใคร' }
    }
  ]
});
