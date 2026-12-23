/* Scenario stage · fi-tax-lab/decisions.html · worlds "taxline" + "ledger" + "systems", movers kit.
   The page's "Is this a defect?" tool as a fishbone: six checks run along the back
   (Locked, selection screen, the three layers, output), and the exits wait along the
   front (by design, owner routing, the defect bin and JIRA). The defect bin is the hub.
   Every rule, id, table and number below is printed on the page. */
CKStage.define('lab-decisions', {
  world: ['taxline', 'ledger', 'systems'],
  hub: 'bin',
  tags: 'D',
  levels: ['Locked?', 'Selection', '3 layers', 'Output', 'Route'],
  camera: { yaw: .18, pitch: .7, phone: { pitch: .74 } },
  stations: [
    { id: 'lock', part: 'ledger:archive', at: [-5, -1.4], opt: { name: 'LOCKED' }, label: 'Locked', sub: 'ตัดสินแล้ว · เปลี่ยนได้แค่ CR',
      about: 'Locked decisions: ตัดสินแล้ว มีคนเซ็นรับ · ห้าม raise เป็น defect · เปลี่ยนได้ทางเดียวคือ CR' },
    { id: 'sel', part: 'taxline:desk', at: [-3, -1.4], opt: { label: 'SELECTION' }, label: 'Selection', sub: 'CoCd · variant · SEL_VN · Go',
      about: 'Selection screen: CoCd · output group / variant · ช่วงวันที่ · ไม่มี placeholder ค้าง · กด Go แล้ว' },
    { id: 'l1', part: 'ledger:cabinet', at: [-1, -1.4], opt: { name: 'MASTER', drawer: 3 }, label: 'L1 Master data', sub: 'BP WHT tab · branch · PC',
      about: 'Layer 1: BP WHT tab / recipient type · branch ใน DFKKBPTAXNUM · PC ↔ segment ใน CEPC · PO item tax code' },
    { id: 'l2', part: 'taxline:drum', at: [1, -1.4], opt: { label: 'CONFIG', steps: 5, ring: 4 }, label: 'L2 Config', sub: 'FTXP · OB40 · T059P · TCURR',
      about: 'Layer 2: FTXP / OB40 · T059P / T059Z / OBWW · TCURR (OB08) · ZTAXB_T04 / ZTAXB_T05 validity · ZCAX_P01' },
    { id: 'l3', part: 'ledger:exploder', at: [3, -1.4], opt: { name: 'POSTED', tags: ['BSEG', 'BSET', 'HSL'] }, label: 'L3 Posted', sub: 'BSEG · BSET · WITH_ITEM',
      about: 'Layer 3: ค่าที่ post จริงใน BSEG / BSET / WITH_ITEM / ACDOCA · SE16N + FB03 GL view · Σ HSL/KSL/OSL = 0' },
    { id: 'l4', part: 'taxline:gearbox', at: [5, -1.4], opt: { label: 'OUTPUT', outputs: 3, pick: 2 }, label: 'L4 Output', sub: 'report · form · file',
      about: 'Layer 4: ข้อมูลในตารางถูก แต่ output หาย? ไล่ select → BAdI → check_witht → PC/RI filter → output' },
    { id: 'bin', part: 'systems:bin', at: [4.6, 1.8], flip: true, opt: { name: 'DEFECT' }, label: 'FUT defect', sub: 'report / form logic',
      about: 'Report / form logic → FUT defect · ก่อน escalate: ความมั่นใจ >95% · มี discriminating pair' },
    { id: 'jira', part: 'systems:board', at: [2, 1.8], flip: true, opt: { name: 'JIRA', rows: 3 }, label: 'JIRA', sub: 'หนึ่งเอกสาร หนึ่ง root cause',
      about: 'เปิด JIRA หนึ่งเอกสาร หนึ่ง root cause · ระบุ FD step + expected numbers · regression sibling บน ZTAXB_R01' },
    { id: 'owner', part: 'systems:board', at: [-0.8, 1.8], flip: true, opt: { name: 'OWNERS', rows: 4 }, label: 'Owner routing', sub: 'data · config · posting · D',
      about: 'Data → BP / MDG · CO · JVA · MM · Config → tax config owner · Posting → GL team · D1–D7 → role ที่รอคำตอบ' },
    { id: 'stamp', part: 'systems:stamp', at: [-3.6, 1.8], flip: true, opt: { name: 'BY DESIGN' }, label: 'By design', sub: 'ไม่ใช่ defect · เปลี่ยนเป็น CR',
      about: 'ไม่ใช่ defect: by design · ถ้าธุรกิจอยากให้เปลี่ยน ต้องเป็น CR · อ้างข้อ locked ในคำตอบ' }
  ],
  tracks: [
    { id: 'checks', kind: 'belt', via: ['lock', 'sel', 'l1', 'l2', 'l3', 'l4'] },
    { id: 'todefect', kind: 'arm', via: ['l4', 'bin'], opt: { side: -1 } },
    { id: 'tojira', kind: 'belt', via: ['bin', 'jira'] },
    { id: 'bydesign', kind: 'air', via: ['lock', 'stamp'] },
    { id: 'waiting', kind: 'air', via: ['lock', 'owner'] },
    { id: 'config', kind: 'air', via: ['l2', 'owner'] }
  ],
  scenarios: [
    {
      id: 'triage', name: 'Is this a defect? · 6 ข้อ',
      blurb: 'ตอบทีละข้อ: Locked, selection, 3 layers, output · ผิดที่ output = FUT defect',
      token: { part: 'systems:ticket', label: 'Candidate', opt: { state: 'new' } },
      steps: [
        { at: 'lock', act: 'fetch', level: 0, code: [1, 1], say: 'อยู่ใน Locked decisions ไหม? ไม่อยู่ → ไปข้อต่อไป' },
        { at: 'sel', act: 'inspect', level: 1, code: [2, 2], say: 'Selection screen ถูก: CoCd · output group · ช่วงวันที่ · กด Go แล้ว' },
        { at: 'l1', act: 'open', level: 2, code: [3, 3], say: 'Layer 1 master data: BP WHT tab · branch · PC ↔ segment มีและถูก' },
        { at: 'l2', act: 'select', level: 2, code: [4, 4], say: 'Layer 2 config ของ CoCd: FTXP / OB40 · T059P / T059Z · TCURR ถูก' },
        { at: 'l3', act: 'open', level: 2, code: [5, 5], say: 'Layer 3 ค่าที่ post จริงใน BSEG / BSET / WITH_ITEM / ACDOCA ถูก' },
        { at: 'l4', act: 'select', level: 3, code: [6, 6], say: 'Layer 4: ข้อมูลในตารางถูก แต่ output ผิดหรือหาย' },
        { at: 'bin', act: 'drop', level: 4, code: [7, 7], set: { state: 'open' }, say: 'Report / form logic → FUT defect · ความมั่นใจ >95% ก่อน escalate' },
        { at: 'jira', act: 'add', level: 4, code: [8, 8], say: 'เปิด JIRA: หนึ่งเอกสาร หนึ่ง root cause · ระบุ FD step + expected numbers' }
      ],
      code: { lang: 'text', title: 'Is this a defect? · ตอบทีละข้อ', lines: [
        '1  Locked decisions?          ใช่ → by design (CR)',
        '2  Selection screen ถูก?       ไม่ → test-setup error',
        '3  Layer 1 master data?       ไม่ → data issue',
        '4  Layer 2 config ของ CoCd?    ไม่ → config issue',
        '5  Layer 3 ค่าที่ post จริง?     ไม่ → posting logic',
        '6  Layer 4 output ผิด / หาย?   ไม่ → ไม่พบปัญหา (AQ)',
        '7  ใช่ → report / form logic → FUT defect',
        '8  JIRA: FD step + expected numbers · sibling ZTAXB_R01'
      ] },
      result: { title: 'ผลแต่ละทาง', head: ['ผล', 'ส่งใคร'], rows: [
        ['By design', 'CR · อ้างข้อ locked'],
        ['Test-setup error', 'แก้ selection แล้วรันใหม่'],
        ['Data issue', 'BP / MDG · CO · JVA · MM'],
        ['Config issue', 'Tax config owner · Tax team'],
        ['Posting logic', 'GL team · owner ของ enhancement'],
        ['FUT defect', 'JIRA']
      ], note: 'ก่อน escalate: ความมั่นใจ >95% · มี discriminating pair' }
    },
    {
      id: 'bydesign', name: 'VAT36 base ≠ WT base',
      blurb: 'RPT-1 แถวที่จ่ายเป็น FC: VAT36 base ≠ WT base · อยู่ใน Locked จึงไม่ใช่ defect',
      token: { part: 'systems:ticket', label: 'RPT-1 · FC row', opt: { state: 'new' } },
      steps: [
        { at: 'lock', act: 'fetch', level: 0, code: [1, 1], say: 'RPT-1 แถวจ่าย FC: VAT36 base ≠ WT base · เปิด defect ได้ไหม?' },
        { at: 'lock', act: 'fetch', level: 0, code: [2, 4], say: 'Locked: step 28 final (3-Sep) · TCURR rate type M @ T-1 · คอลัมน์ VAT36 เท่านั้น' },
        { at: 'stamp', act: 'reject', level: 4, code: [5, 5], set: { state: 'closed' }, say: 'ไม่ใช่ defect: VAT36 base ≠ WT base บนแถวจ่าย FC = by design' },
        { at: 'stamp', act: 'approve', level: 4, code: [6, 6], say: 'ธุรกิจอยากเปลี่ยน ต้องเป็น CR · อ้างข้อ locked ในคำตอบ' }
      ],
      code: { lang: 'text', title: 'TAX-RPT-1 · step 28 final (3-Sep-2026)', lines: [
        'คำถาม   VAT36 base ≠ WT base บนแถวจ่าย FC',
        'VAT36   สกุล invoice × TCURR M @ T-1 (≤ fallback)',
        'WHT     มูลค่าจ่ายจริง · Fx on TaxPmt (BKPF-KURSF)',
        'กติกา   ห้ามแตะคอลัมน์ WHT',
        'ผล      by design · ไม่ใช่ defect',
        'เปลี่ยน  ต้องเป็น CR'
      ] },
      result: { title: 'สอง FX columns ห้ามปนกัน', head: ['Column', 'FD step', 'Serves'], rows: [
        ['Fx on TaxPmt', '22', 'WHT / ภ.ง.ด.54'],
        ['Fx on Posting date', '28', 'VAT / ภ.พ.36']
      ], note: 'เช็กว่า FC เท่ากันก่อนตีความส่วนต่าง THB' }
    },
    {
      id: 'selvn', name: 'RPT-2 ว่าง · SEL_VN',
      blurb: 'RPT-2 รันแล้วว่าง ทั้งที่มีข้อมูล: placeholder SEL_VN ค้าง = test-setup error',
      token: { part: 'systems:ticket', label: 'RPT-2 run', opt: { state: 'new' } },
      steps: [
        { at: 'lock', act: 'fetch', level: 0, code: [1, 1], say: 'RPT-2 รันแล้วว่างทั้งที่มีข้อมูล · เช็ก Locked ก่อน' },
        { at: 'sel', act: 'inspect', level: 1, code: [2, 2], say: 'Selection screen: ช่อง venture ยังเป็น SEL_VN' },
        { at: 'sel', act: 'flag', level: 1, code: [3, 3], set: { state: 'closed' }, say: 'Placeholder ค้าง = test-setup error ไม่ใช่ defect · ห้ามเปิด JIRA' },
        { at: 'sel', act: 'inspect', level: 1, code: [4, 4], say: 'Venture filter มีผลเฉพาะเมื่อติ๊ก Activate JVA Splitting' },
        { at: 'sel', act: 'inspect', level: 1, code: [5, 5], say: 'แก้ selection แล้วรันใหม่ · capture selection screen ก่อน Execute' }
      ],
      code: { lang: 'text', title: 'TAX-RPT-2 · by design', lines: [
        'อาการ     รันแล้วว่าง ทั้งที่มีข้อมูล',
        'เห็น       ช่อง venture = SEL_VN / SEL',
        'ผล        test-setup error · ไม่ใช่ defect',
        'filter    มีผลเมื่อติ๊ก Activate JVA Splitting',
        'ทำต่อ     แก้ selection → รันใหม่ → capture ก่อน Execute'
      ] },
      result: { title: 'บทเรียนก่อนประกาศ defect', head: ['เช็ก', 'ตัวอย่างจากหน้า'], rows: [
        ['CoCd', 'Client-Intl vs MY01'],
        ['Placeholder', 'SEL_VN ค้างในช่อง venture'],
        ['ปุ่ม Go', 'value-help pop-up บัง']
      ], note: 'Caption ของ screenshot ต้องตรงกับสิ่งที่ภาพพิสูจน์' }
    },
    {
      id: 'config', name: 'Layer 2 · config issue',
      blurb: 'Master data ถูก แต่ config ของ CoCd ไม่ถูก: ส่ง config owner พร้อม evidence',
      token: { part: 'systems:ticket', label: 'Candidate', opt: { state: 'new' } },
      steps: [
        { at: 'lock', act: 'fetch', level: 0, code: [1, 1], say: 'ไม่อยู่ใน Locked decisions → ไปต่อ' },
        { at: 'sel', act: 'inspect', level: 1, code: [2, 2], say: 'Selection ถูก · CoCd ถูก · กด Go แล้ว' },
        { at: 'l1', act: 'open', level: 2, code: [3, 3], say: 'Layer 1: BP WHT tab / recipient type · PC ↔ segment ครบ' },
        { at: 'l2', act: 'select', level: 2, code: [4, 5], set: { state: 'fixed' }, say: 'Layer 2 ไม่ถูก เช่น validity ของ ZTAXB_T04 / ZTAXB_T05' },
        { at: 'owner', act: 'add', level: 4, code: [6, 6], say: 'Config issue: Tax config owner · Client config owner · Tax team' },
        { at: 'owner', act: 'move', level: 4, code: [7, 7], say: 'Evidence: what we found / what it means / what we need' }
      ],
      code: { lang: 'text', title: 'Three-layer model · ไล่ทีละชั้น', lines: [
        'Locked?    ไม่',
        'Selection  ถูก',
        'Layer 1    master data มีและถูก',
        'Layer 2    FTXP / OB40 · T059P / T059Z / OBWW · TCURR',
        '           ZTAXB_T04 / ZTAXB_T05 validity · ZCAX_P01',
        'ส่ง        Tax config owner · Client config owner · Tax team',
        'evidence   what we found / what it means / what we need'
      ] },
      result: { title: 'Config issue · ใครเป็นเจ้าของ', head: ['Config', 'Owner'], rows: [
        ['FTXP · OB40 · T059* · OBWW', 'Tax config owner'],
        ['TCURR / OB08', 'Client config owner'],
        ['ZTAXB_T04 / ZTAXB_T05 validity', 'Tax team']
      ], note: 'ไม่ใช่ defect ของ WRICEF · ห้ามเปิด JIRA เป็น FUT defect' }
    },
    {
      id: 'd1', name: 'D1 · PND54 vs VAT36',
      blurb: 'doc 568 ต่าง 76.57 THB: ไม่ใช่ defect แต่รอคำตัดสิน · ห้ามพูดเหมือนตัดสินแล้ว',
      token: { part: 'systems:ticket', label: 'doc 568', opt: { state: 'new' } },
      steps: [
        { at: 'lock', act: 'fetch', level: 0, code: [1, 2], say: 'PND54 = สกุลจ่ายจริง @ T-1 · VAT36 = ยอด invoice × table rate @ T-1' },
        { at: 'lock', act: 'fetch', level: 0, code: [3, 3], say: 'doc 568 ต่างกัน 76.57 THB: statutory conflict ไม่ใช่ defect' },
        { at: 'owner', act: 'add', level: 4, code: [4, 4], set: { state: 'fixed' }, say: 'D1 รอ Client tax reviewer / team lead' },
        { at: 'owner', act: 'move', level: 4, code: [5, 5], say: 'ห้ามพูดเหมือนตัดสินแล้ว · ทุกข้อมีเจ้าของคำตอบ' }
      ],
      code: { lang: 'text', title: 'Statutory conflict · รอคำตัดสิน', lines: [
        'PND54   สกุลจ่ายจริง @ T-1',
        'VAT36   ยอด invoice × table rate @ T-1',
        'doc 568 ต่างกัน 76.57 THB',
        'D1      รอ Client tax reviewer / team lead',
        'กติกา   ห้ามพูดเหมือนตัดสินแล้ว'
      ] },
      result: { title: 'Decisions waiting on people', head: ['#', 'รอใคร (role)'], rows: [
        ['D1', 'Client tax reviewer / team lead'],
        ['D2 · D3', 'Team lead (SI)'],
        ['D4 · D5 · D6', 'Project lead'],
        ['D7', 'GL lead']
      ], note: 'ต้องได้ sign-off หรือตัดสินย้ายจุด ก่อนเรียกว่า defect' }
    }
  ]
});
