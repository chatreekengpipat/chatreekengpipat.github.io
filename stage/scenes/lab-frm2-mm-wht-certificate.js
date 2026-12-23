/* Scenario stage · fi-tax-lab/frm2-mm-wht-certificate.html · worlds "taxline" + "ledger".
   A serpentine printer line in three rows. Row one reads (ZTAXA_R01 selection, WITH_ITEM, the
   currency rollers MMK / USD / document), row two runs back and fills the parties and the Remark
   (DFKKBPTAXNUM, the BSAK → LFA1 → T005T join, the DTA rate), row three signs and prints the
   certificate IRD(IT)-05-01 for the FUT desk. Every table, field, code, rate and test is
   printed on that page. */
CKStage.define('lab-frm2-mm-wht-certificate', {
  world: ['taxline', 'ledger'],
  hub: 'r01',
  tags: 'M',
  levels: ['Selection', 'WITH_ITEM', 'Currency', 'Tax ID', 'Remark', 'Print'],
  camera: { yaw: .32, pitch: .74, phone: { pitch: .76 } },
  stations: [
    { id: 'r01', part: 'drum', at: [-2.4, -2.4], opt: { label: 'ZTAXA_R01', steps: 3, ring: 1 }, label: 'Selection', sub: 'ZTAXA_R01 · Display Currency',
      about: 'Trigger / Batch ZTAXA_R01 · ต้องมี TAX-RPT-8 (MM WHT Report) เพื่อรัน · radio LC1/LC2, Document · checkbox ลายเซ็น' },
    { id: 'wit', part: 'table', at: [0, -2.4], opt: { name: 'WITH_ITEM', rows: 6 }, label: 'WITH_ITEM', sub: 'BUKRS + GJAHR + WHT code',
      about: 'ยอดเงิน [14]–[17] ทั้งหมดมาจาก WITH_ITEM · WT_WITHCD บอกว่าเป็น DTA code หรือไม่' },
    { id: 'cur', part: 'rollers', at: [2.4, -2.4], opt: { label: 'CURRENCY', names: ['MMK', 'USD', 'DOC'] }, label: 'สกุลที่พิมพ์', sub: 'MMK · USD · Document',
      about: '...HH = local currency 1 (MMK) · ...H2 = local currency 2 (USD) · ...HB = document currency' },
    { id: 'taxid', part: 'cabinet', at: [2.4, 0], flip: true, opt: { name: 'DFKKBPTAX', drawer: 3, drawer2: 7 }, label: 'Tax ID', sub: 'MM3 / MM0 · T001-STCEG',
      about: '[2] ผู้ถูกหัก: WT_ACCO → DFKKBPTAXNUM-PARTNER · TAXTYPE MM3 / MM0 · [8] ผู้หัก: T001-STCEG' },
    { id: 'dta', part: 'bridge', at: [0, 0], flip: true, opt: { name: 'COUNTRY', left: 'BSAK', right: 'T005T', key: 'LAND1' }, label: 'ประเทศ vendor', sub: 'BSAK → LFA1 → T005T',
      about: 'payment doc + BUKRS + GJAHR → BSAK-LIFNR → LFA1-LAND1 → T005T-LANDX (SPRAS = EN)' },
    { id: 'rate', part: 'gears', at: [-2.4, 0], flip: true, opt: { label: 'DTA' }, label: 'อัตรา DTA', sub: 'D1..D4 · H1..H4',
      about: 'D1 / H1 8% · D2 / H2 10% · D3 / H3 5% · D4 / H4 10% · ไม่ใช่ code เหล่านี้ = Remark ว่าง' },
    { id: 'sig', part: 'archive', at: [-2.4, 2.4], opt: { name: 'SE78' }, label: 'ลายเซ็น', sub: 'SE78 bitmap · ZTAXA_T09',
      about: '[19] bitmap ใน SE78 · [20][21] ชื่อ + ตำแหน่งจาก ZTAXA_T09 ตาม company code · checkbox คุมการโชว์' },
    { id: 'prt', part: 'printer', at: [0, 2.4], opt: { label: 'MM3' }, label: 'ZTAXA_F01_MM3', sub: 'Smart Form · A4 · English',
      about: 'IRD(IT)-05-01 · Under Section 16(b) of the Income Tax Law · 24 ช่อง · no page break' },
    { id: 'fut', part: 'desk', at: [2.4, 2.4], opt: { label: 'FUT' }, label: 'FUT', sub: 'TC-001 … TC-009',
      about: '9 เคสจาก FD · data · print · currency · signature · DTA · ไล่ field ที่ว่าง → table ต้นทาง → SE16N' }
  ],
  tracks: [
    { id: 'row1', kind: 'belt', via: ['r01', 'wit', 'cur'] },
    { id: 'turn1', kind: 'belt', via: ['cur', [4.0, -2.4], [4.0, 0], 'taxid'] },
    { id: 'row2', kind: 'belt', via: ['taxid', 'dta', 'rate'] },
    { id: 'turn2', kind: 'belt', via: ['rate', [-4.0, 0], [-4.0, 2.4], 'sig'] },
    { id: 'sign', kind: 'arm', via: ['sig', 'prt'], opt: { side: -1, grip: .45 } },
    { id: 'row3', kind: 'belt', via: ['prt', 'fut'] }
  ],
  scenarios: [
    {
      id: 'tc001', name: 'TC-001 · ครบ 24 ช่อง · MMK',
      blurb: 'จ่าย MMK เลือก radio LC1/LC2: ยอดจาก WT_QSSHH / QBSHH แล้วพิมพ์ A4 English',
      token: { part: 'doc', label: 'MMK', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'ZTAXA_R01 · radio "LC1/LC2 Currency" · รันหลัง TAX-RPT-8 (MM WHT Report)' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM: BUKRS + GJAHR + WHT code ≠ blank' },
        { at: 'cur', act: 'convert', level: 2, code: [3, 3], say: 'เช็ค BKPF-WAERS: จ่ายเป็น MMK → พิมพ์ใบรับรองเป็น MMK' },
        { at: 'cur', act: 'adjust1', level: 2, code: [4, 5], say: '[14] WT_QSSHH · [15] WT_QBSHH · [16] / [17] = SUM · [18] amount in words' },
        { at: 'taxid', act: 'open', level: 3, code: [6, 6], say: 'Tax ID [2]: WT_ACCO → DFKKBPTAXNUM · TAXTYPE MM3 / MM0 · TAXNUM หรือ TAXNUMXL' },
        { at: 'sig', act: 'fetch', level: 5, code: [7, 7], say: 'ลายเซ็น [19] bitmap SE78 · ชื่อ / ตำแหน่ง [20][21] จาก ZTAXA_T09' },
        { at: 'prt', act: 'print', level: 5, code: [8, 8], set: { state: 'posted' }, say: 'Smart Form ZTAXA_F01_MM3 · A4 English · 24 ช่อง · ไม่มี page break',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'IRD(IT)-05-01', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'TC-001 · LC1/LC2 · จ่าย MMK', lines: [
        'Display Currency  radio "LC1/LC2 Currency"',
        'WITH_ITEM   BUKRS + GJAHR + WHT code not blank',
        'BKPF-WAERS  = MMK',
        '[14] WT_QSSHH     [15] WT_QBSHH',
        '[16] SUM(QSSHH)   [17] SUM(QBSHH)   [18] in words',
        '[2]  WT_ACCO -> DFKKBPTAXNUM  TAXTYPE MM3 / MM0',
        '[19] SE78 bitmap  [20][21] ZTAXA_T09',
        'print ZTAXA_F01_MM3  A4  English  24 fields'
      ] },
      result: { title: 'สกุลที่พิมพ์', head: ['โหมด', 'เงื่อนไข', 'ยอดจ่าย / WHT'], rows: [
        ['LC1/LC2 · MMK', 'BKPF-WAERS = MMK', 'WT_QSSHH / WT_QBSHH'],
        ['LC1/LC2 · USD', 'BKPF-WAERS ≠ MMK', 'WT_QSSH2 / WT_QBSH2'],
        ['Document Currency', 'เลือก radio doc', 'WT_QSSHB / WT_QBSHB']
      ], note: 'TC-001 ดึงทุกช่องถูกต้องตาม layout · TC-003 พิมพ์ A4 ภาษา English' }
    },
    {
      id: 'usd', name: 'TC-004 · จ่าย EUR → USD',
      blurb: 'LC1/LC2 แต่สกุลจ่ายไม่ใช่ MMK: พิมพ์เป็น global USD จาก WT_QSSH2 / QBSH2',
      token: { part: 'doc', label: 'EUR', opt: { state: 'open' } },
      camera: { yaw: .5, pitch: .72 },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 2], say: 'radio "LC1/LC2 Currency" · ตัวอย่างจาก Self-check: จ่ายเป็น EUR' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM: BUKRS + GJAHR + WHT code ≠ blank' },
        { at: 'cur', act: 'convert', level: 2, code: [3, 3], say: 'BKPF-WAERS ≠ MMK → Rule 2 พิมพ์เป็น USD (global currency)' },
        { at: 'cur', act: 'adjust2', level: 2, code: [4, 5], say: '[14] WT_QSSH2 · [15] WT_QBSH2 · ...H2 = local currency 2 (USD)' },
        { at: 'prt', act: 'print', level: 5, code: [6, 6], set: { state: 'posted' }, say: 'ใบรับรองพิมพ์เป็น USD',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'USD', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'TC-004 · LC1/LC2 · ไม่ใช่ MMK', lines: [
        'Display Currency  radio "LC1/LC2 Currency"',
        'payment     EUR',
        'BKPF-WAERS  <> MMK  -> Rule 2: USD',
        '[14] WT_QSSH2     [15] WT_QBSH2',
        '[16] SUM(QSSH2)   [17] SUM(QBSH2)   [18] in words',
        'print       certificate in USD'
      ] },
      result: { title: 'suffix ของ WITH_ITEM', head: ['Suffix', 'สกุล'], rows: [
        ['...HH', 'local currency 1 (MMK)'],
        ['...H2', 'local currency 2 (USD)'],
        ['...HB', 'document currency']
      ], note: 'จำง่าย ๆ: จ่าย MMK → MMK · อย่างอื่น → USD · ยกเว้นสั่งพิมพ์ตามสกุลเอกสาร' }
    },
    {
      id: 'doc', name: 'TC-008 · Document Currency',
      blurb: 'เลือก radio "Document Currency": พิมพ์ตามสกุลเอกสารจริง เช่น THB จาก WT_QSSHB',
      token: { part: 'doc', label: 'THB', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select2', level: 0, code: [1, 1], say: 'radio "Document Currency" · แทน radio LC1 / LC2 / LC3 เดิมที่ถูกลบ' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM: คีย์เดียวกัน BUKRS + GJAHR + WHT code ≠ blank' },
        { at: 'cur', act: 'convert', level: 2, code: [3, 3], say: 'Logic 2: ใช้ field สกุลเอกสาร แทนการดู BKPF-WAERS' },
        { at: 'cur', act: 'adjust3', level: 2, code: [3, 4], say: '[14] WT_QSSHB · [15] WT_QBSHB · [16] / [17] = SUM · [18] amount in words' },
        { at: 'prt', act: 'print', level: 5, code: [5, 5], set: { state: 'posted' }, say: 'พิมพ์ตามสกุลเอกสารเดียวกัน เช่น THB',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'THB', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'TC-008 · Document Currency', lines: [
        'Display Currency  radio "Document Currency"',
        'WITH_ITEM   BUKRS + GJAHR + WHT code not blank',
        '[14] WT_QSSHB     [15] WT_QBSHB',
        '[16] SUM(QSSHB)   [17] SUM(QBSHB)   [18] in words',
        'print       document currency (e.g. THB)'
      ] },
      result: { title: 'Selection Screen', head: ['เดิม', 'ใหม่'], rows: [
        ['radio LC1 / LC2 / LC3', 'ลบออก'],
        ['–', 'radio "LC1/LC2 Currency" · TC-004'],
        ['–', 'radio "Document Currency" · TC-008']
      ], note: 'แก้เฉพาะส่วน Display Currency บนจอ Generic Withholding Tax Reporting' }
    },
    {
      id: 'tc009', name: 'TC-009 · DTA Remark',
      blurb: 'vendor ไทย + tax code D1: หาประเทศผ่าน BSAK → LFA1 → T005T แล้วพิมพ์ "Thailand 8%"',
      token: { part: 'doc', label: 'D1', opt: { state: 'open' } },
      camera: { yaw: .12, pitch: .72 },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'vendor อยู่ในประเทศที่มี DTA กับเมียนมา' },
        { at: 'wit', act: 'key', level: 1, code: [1, 1], say: 'อ่าน WITH_ITEM-WT_WITHCD = D1 · เป็น DTA code' },
        { at: 'dta', act: 'join', level: 4, code: [2, 4], say: 'payment doc → BSAK-LIFNR → LFA1-LAND1 (TH) → T005T-LANDX (SPRAS = EN)' },
        { at: 'rate', act: 'run', level: 4, code: [5, 5], say: 'tax code D1 → อัตรา DTA 8% แทนอัตรามาตรฐาน' },
        { at: 'prt', act: 'print', level: 5, code: [6, 6], set: { state: 'posted' }, say: 'ช่อง Remark: ชื่อประเทศ concatenate กับอัตรา → "Thailand 8%"',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'Thailand 8%', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'TC-009 · Logic 3 · DTA ในช่อง Remark', lines: [
        'WITH_ITEM   WT_WITHCD = D1  (DTA code)',
        'payment     doc + BUKRS + GJAHR -> BSAK -> LIFNR',
        'LFA1        LIFNR -> LAND1  (TH)',
        'T005T       LAND1 + SPRAS = EN -> LANDX (Thailand)',
        'rate        D1 = 8%',
        'Remark      "Thailand 8%"'
      ] },
      result: { title: 'DTA code → อัตรา', head: ['WHT Code', 'Rate', 'WHT Code', 'Rate'], rows: [
        ['D1', '8%', 'D2', '10%'],
        ['H1', '8%', 'H2', '10%'],
        ['D3', '5%', 'D4', '10%'],
        ['H3', '5%', 'H4', '10%']
      ], note: 'DTA: UK · Vietnam · Korea · India · Malaysia · Singapore · Laos · Thailand · เงื่อนไข Sr.1(b) / 2(b)' }
    },
    {
      id: 'd3', name: 'D3 · Thailand 5%',
      blurb: 'Royalty non-resident (B2 / D3): vendor ไทยเหมือนกัน แต่ code ต่าง Remark จึงต่าง',
      token: { part: 'doc', label: 'D3', opt: { state: 'open' } },
      camera: { yaw: .12, pitch: .72 },
      steps: [
        { at: 'wit', act: 'key', level: 1, code: [1, 2], say: 'Sr 2b Royalty, non-resident foreign · S/4 WHT type B2 / code D3' },
        { at: 'dta', act: 'join', level: 4, code: [3, 3], say: 'BSAK → LFA1 → T005T: ประเทศ vendor = Thailand' },
        { at: 'rate', act: 'ratio', level: 4, code: [4, 4], say: 'tax code D3 → อัตรา DTA 5%' },
        { at: 'prt', act: 'print', level: 5, code: [5, 5], set: { state: 'posted' }, say: 'Remark: "Thailand 5%" แทนอัตรามาตรฐาน Royalties non-resident 15%',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'Thailand 5%', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'Sr 2b · Royalty non-resident', lines: [
        'Sr 2b       Royalty, non-resident foreign',
        'S/4         WHT type B2 / code D3',
        'chain       BSAK -> LFA1 -> T005T  (Thailand)',
        'rate        D3 = 5%',
        'Remark      "Thailand 5%"'
      ] },
      result: { title: 'vendor ไทย สอง code', head: ['Tax code', 'Remark'], rows: [
        ['D1', 'Thailand 8%'],
        ['D3', 'Thailand 5%']
      ], note: 'DTA code (D#/H#) อยู่ในกลุ่ม non-resident (1b, 2b) ตรงกับ Logic 3' }
    },
    {
      id: 'tc007', name: 'TC-007 · ไม่พิมพ์ลายเซ็น',
      blurb: 'เลือก checkbox "Signature Not Required": ฟอร์มออกครบ แต่ไม่มีลายเซ็น [19]',
      token: { part: 'doc', label: 'NO SIGN', opt: { state: 'open' } },
      camera: { yaw: .5, pitch: .72 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'checkbox "Signature Not Required" ใต้ Display Currency · ถูกเลือก' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM: BUKRS + GJAHR + WHT code ≠ blank' },
        { at: 'cur', act: 'convert', level: 2, code: [2, 2], say: 'สกุลและยอดเงินออกตามปกติ' },
        { at: 'prt', act: 'print', level: 5, code: [3, 4], set: { state: 'posted' }, say: 'ไม่พิมพ์ลายเซ็น [19] · logic ลายเซ็นไม่เปลี่ยน checkbox คุมแค่โชว์หรือไม่',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'ไม่มีลายเซ็น' }] }
      ],
      code: { lang: 'config', title: 'TC-006 / TC-007 · ลายเซ็น', lines: [
        'checkbox    "Signature Not Required" = X',
        'WITH_ITEM   BUKRS + GJAHR + WHT code not blank',
        '[19]        SE78 bitmap not printed',
        'logic       unchanged: bitmap + mapping table'
      ] },
      result: { title: 'ลายเซ็น', head: ['Checkbox', 'ผล', 'TC'], rows: [
        ['ไม่ถูกเลือก', 'พิมพ์ลายเซ็น', 'TC-006'],
        ['ถูกเลือก', 'ไม่พิมพ์ลายเซ็น', 'TC-007']
      ], note: 'ยังเปิดอยู่: การ maintain ZTAXA_T09 · MM company code และ specimens ยังไม่ได้ระบุ' }
    },
    {
      id: 'tc002', name: 'TC-002 · ข้อมูลไม่ครบ',
      blurb: 'Tax ID ว่างทั้ง TAXNUM และ TAXNUMXL: เว้นช่องว่าง + ขึ้นข้อความ ไม่ dump error',
      token: { part: 'doc', label: '[2] ?', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'Given: ข้อมูลบางช่องไม่มีในตารางที่เกี่ยว' },
        { at: 'taxid', act: 'seek', level: 3, code: [2, 2], say: 'Tax ID [2]: WT_ACCO → DFKKBPTAXNUM · TAXTYPE MM3 / MM0' },
        { at: 'taxid', act: 'open', level: 3, code: [3, 3], set: { state: 'error' }, say: 'TAXNUM และ TAXNUMXL ว่างทั้งคู่ → ช่อง [2] เว้นว่าง' },
        { at: 'prt', act: 'print', level: 5, code: [4, 4], say: 'ขึ้นข้อความ "field xxx is not available in table xxx"',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: '[2] ว่าง', opt: { state: 'error' } }] },
        { at: 'fut', act: 'flag', level: 5, code: [5, 5], say: 'ไล่ field ที่ว่าง → หา table ต้นทาง → เช็คด้วย SE16N ก่อนโทษฟอร์ม' }
      ],
      code: { lang: 'config', title: 'TC-002 · Data missing', lines: [
        'Given       some fields not in the related tables',
        '[2]         WT_ACCO -> DFKKBPTAXNUM  TAXTYPE MM3 / MM0',
        '            TAXNUM and TAXNUMXL both blank -> blank',
        'message     "field xxx is not available in table xxx"',
        'check       empty field -> source table -> SE16N'
      ] },
      result: { title: 'TC-002', head: ['Given', 'Then'], rows: [
        ['บางช่องไม่มีในตาราง', 'เว้นช่องว่าง + ขึ้นข้อความ'],
        ['Tax ID ว่างทั้งคู่', 'ช่อง [2] เว้นว่าง']
      ], note: 'test แบบ negative บังคับให้ปล่อยช่องว่าง + ขึ้นข้อความ แทนที่จะ dump error' }
    },
    {
      id: 'tc005', name: 'TC-005 · Currency error',
      blurb: 'LC1/LC2 แต่สกุลไม่ใช่ MMK หรือ USD: TC-005 ให้ขึ้น error · FD ขัดกับ Rule 2',
      token: { part: 'doc', label: 'EUR ?', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .5, pitch: .72 },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'radio "LC1/LC2 Currency" แต่สกุลไม่ใช่ MMK หรือ USD' },
        { at: 'cur', act: 'convert', level: 2, code: [2, 3], say: 'TC-005: BKPF-WAERS ≠ MMK และ ≠ USD → ขึ้น error ที่เหมาะสม' },
        { at: 'cur', act: 'adjust2', level: 2, code: [4, 5], set: { state: 'error' }, say: 'แต่ Rule 2 บอกให้พิมพ์ USD · FD ขัดกันเอง: TBC กับ MM tax team' },
        { at: 'prt', act: 'jam', level: 5, code: [6, 6], say: 'Error handling ใน FD: ไม่มี exception ใหม่ · ต้องเคลียร์ก่อนเทส' }
      ],
      code: { lang: 'config', title: 'TC-005 · สกุลไม่ใช่ MMK / USD', lines: [
        'Display Currency  radio "LC1/LC2 Currency"',
        'BKPF-WAERS  not MMK and not USD',
        'TC-005      raise an appropriate error',
        'Rule 2      not MMK / USD -> print USD',
        'conflict    USD or error: TBC with MM tax team',
        'FD          error handling: no new exception'
      ] },
      result: { title: 'ต้องเคลียร์ก่อนเทส', head: ['หัวข้อ', 'สถานะ'], rows: [
        ['สกุลไม่ใช่ MMK/USD: USD หรือ error', 'TBC'],
        ['WHT ตอน invoice: BKPF ของเอกสารไหนตัดสินสกุล', 'ยังไม่ชัด']
      ], note: 'FUT notes (7-Sep): FD ขัดกันเองเรื่องสกุลที่ไม่ใช่ MMK/USD' }
    },
    {
      id: 'nodta', name: 'Remark ว่าง · ไม่ใช่ DTA',
      blurb: 'ภาพแนวคิด: Royalty resident (B0 / A2) ไม่ใช่ DTA code จึงปล่อยช่อง Remark ว่าง',
      token: { part: 'doc', label: 'A2', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'ภาพแนวคิด: Sr 2a Royalty, Resident' },
        { at: 'wit', act: 'key', level: 1, code: [2, 3], say: 'WT_WITHCD = A2 (WHT type B0) · ไม่อยู่ใน D1..H4' },
        { at: 'rate', act: 'zero', level: 4, code: [3, 4], say: 'ไม่ใช่ DTA code → ไม่มีอัตราไปช่อง Remark · ปล่อยว่าง' },
        { at: 'prt', act: 'print', level: 5, code: [5, 5], set: { state: 'posted' }, say: 'อัตราอยู่ในตารางกลางฟอร์ม: Royalties resident 10%',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'Remark ว่าง', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'ภาพแนวคิด · ไม่ใช่ DTA code', lines: [
        'concept     Sr 2a Royalty, resident',
        'S/4         WHT type B0 / code A2',
        'WT_WITHCD   A2 not in D1..H4',
        'Remark      left blank',
        'table       Royalties resident 10%'
      ] },
      result: { title: 'Tax Code Mapping', head: ['Sr', 'ECC', 'S/4'], rows: [
        ['1b Interest NR', 'B6 / A1', 'B2 / A1,D1,D2,G1,H1,H2'],
        ['2a Royalty R', 'B0 / –', 'B0 / A2,G2'],
        ['2b Royalty NR', 'B6 / D3', 'B2 / A3,D3,D4,G3,H3,H4'],
        ['4b Contract NR', 'B6 / A6', 'B2 / A4,G4']
      ], note: 'ภาพจำลองแนวคิด · ฝั่ง S/4 WHT type รวมเป็น B2 (invoice/payment) และ B0' }
    },
    {
      id: 'two', name: 'สองราย · สองใบ',
      blurb: 'ภาพแนวคิด: หนังสือรับรอง 1 ใบต่อผู้ถูกหัก 1 ราย ต่างจากใบแนบที่ลิสต์หลายราย',
      token: { part: 'doc', label: '2 ราย', opt: { state: 'open', lines: 2 } },
      steps: [
        { at: 'r01', act: 'select1', level: 0, code: [1, 1], say: 'ภาพแนวคิด: ผู้ถูกหักสองรายในการรันเดียว' },
        { at: 'wit', act: 'scan', level: 1, code: [2, 2], say: 'WITH_ITEM: BUKRS + GJAHR + WHT code ≠ blank' },
        { at: 'taxid', act: 'seek', level: 3, code: [3, 3], say: 'Tax ID [2] ของแต่ละรายจาก DFKKBPTAXNUM' },
        { at: 'taxid', act: 'seek2', level: 3, code: [4, 4], say: 'Tax ID ผู้หัก [8] = T001-STCEG เดียวกันทุกใบ' },
        { at: 'prt', act: 'print', level: 5, code: [5, 6], set: { state: 'posted' }, say: 'พิมพ์ 1 ใบ / 1 ราย · ใบแนบ ภ.ง.ด. ของ FRM-1 ลิสต์หลายรายใน 1 ใบ',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'ราย 1', opt: { state: 'signed' } }, { token: 'form', to: 'fut', kind: 'air', label: 'ราย 2', opt: { state: 'signed' } }] }
      ],
      code: { lang: 'config', title: 'ภาพแนวคิด · 1 ใบ / 1 ราย', lines: [
        'concept     two withheld parties in one run',
        'WITH_ITEM   BUKRS + GJAHR + WHT code not blank',
        '[2]         Tax ID per party (DFKKBPTAXNUM)',
        '[8]         agent Tax ID T001-STCEG (same)',
        'print       1 certificate per party',
        'FRM-1       attachment lists many parties per page'
      ] },
      result: { title: 'FRM-2 กับ FRM-1', head: ['มิติ', 'FRM-2', 'FRM-1'], rows: [
        ['เอกสาร', 'หนังสือรับรอง 1 ใบ / 1 ราย', 'ใบแนบ หลายราย / 1 ใบ'],
        ['เทคโนโลยี', 'Smart Form', 'Adobe Form'],
        ['จำนวน field', '24 ช่อง', '18 ช่อง']
      ], note: 'ทั้งคู่พึ่ง report ตัวอื่นให้รันก่อน: FRM-2 พึ่ง TAX-RPT-8 · FRM-1 พึ่ง TAX-RPT-1' }
    }
  ]
});
