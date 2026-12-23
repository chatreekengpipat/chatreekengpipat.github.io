/* Scenario stage · fi-tax-lab/frm1-wht-attachment.html · worlds "taxline" + "ledger", movers kit.
   A printer line. The back row reads the WHT document (ACDOCA, WITH_ITEM, the vendor Tax ID)
   and sorts it by WITHT / QSREC; an overhead gantry carries the document BACK to ACDOCA when no
   profit center is chosen (the join turns round). The front row holds the two attachment
   printers (PND3/53 and PND54, the PND3/53 one fed by a mobile robot), the FUT desk and the
   validation table. Every table, field, test and document number is printed on that page. */
CKStage.define('lab-frm1-wht-attachment', {
  world: ['taxline', 'ledger'],
  hub: 'hub',
  tags: 'F',
  levels: ['Selection', 'Join', 'Tax ID', 'Form type', 'Print', 'FUT'],
  camera: { yaw: .5, pitch: .66, phone: { pitch: .7 } },
  stations: [
    { id: 'sel', part: 'drum', at: [-4.8, -1.6], opt: { label: 'R03', steps: 5, ring: 1 }, label: 'Selection', sub: 'S_P00_07000134 · R03',
      about: 'หน้าจอเดียวกับ TAX-RPT-1 / TAX-ENH-1 · Output group ที่ผูกกับ R03 ฟอร์มจึงจะออก · Further Selections: PC, RI' },
    { id: 'acdoca', part: 'slabs', at: [-2.4, -1.6], opt: { name: 'ACDOCA', layers: 2, tags: ['0L', 'T1'] }, label: 'ACDOCA', sub: 'KTOSL WIT · RLDNR 0L',
      about: 'PRCTR และ RECID อยู่ใน ACDOCA เท่านั้น · ต้องใช้ RLDNR = 0L และ KTOSL = WIT' },
    { id: 'wit', part: 'table', at: [0, -1.6], opt: { name: 'WITH_ITEM', rows: 6 }, label: 'WITH_ITEM', sub: 'WT_WITHCD ไม่ว่าง',
      about: 'โลก WHT: BELNR, WITHT, QSREC, WT_ACCO · ไม่มี PRCTR' },
    { id: 'taxid', part: 'cabinet', at: [2.4, -1.6], opt: { name: 'DFKKBPTAX', drawer: 3, drawer2: 7 }, label: 'Tax ID', sub: 'DFKKBPTAXNUM · TH1 / TH3',
      about: 'Condition 1: WT_ACCO → PARTNER · TAXTYPE TH1 (บุคคล) / TH3 · TAXNUM หรือ TAXNUMXL ตัวที่ไม่ว่าง' },
    { id: 'gate', part: 'splitter', at: [4.8, -1.6], opt: { label: 'WITHT', lanes: 2, lane: 2 }, label: 'WITHT / QSREC', sub: '3 / 53 / 54',
      about: '3A–3F + 03 → ภ.ง.ด.3 · 4A–4F + 53 → ภ.ง.ด.53 · 5A, 5D + 54 → ภ.ง.ด.54' },
    { id: 'p54', part: 'printer', at: [4.8, 1.7], flip: true, opt: { label: 'PND54' }, label: 'ใบแนบ 54', sub: 'Adobe Form · A4',
      about: 'Legacy FD · PND54 Attachment · ฟอร์มหน้าตาเดิม (No change)' },
    { id: 'p353', part: 'printer', at: [2.4, 1.7], flip: true, opt: { label: 'PND3/53' }, label: 'ใบแนบ 3 / 53', sub: 'ZTAXA_F03 · A4 ไทย',
      about: 'Legacy FD · ZTAXA_F03 PND3-53 Attachment · 18 fields, มีแค่ [7] ที่เปลี่ยน' },
    { id: 'fut', part: 'desk', at: [0, 1.7], flip: true, opt: { label: 'FUT' }, label: 'FUT', sub: 'TC-01 … TC-08',
      about: 'ตรวจครบทั้ง 18 ช่อง ไม่ใช่แค่ช่องที่เปลี่ยน · defect ต้อง raise พร้อม specimens' },
    { id: 'hub', part: 'controller', at: [-2.4, 1.75], opt: { name: 'S_P00_07000134', deck: .6 }, label: 'T-code', sub: 'Manual · on demand',
      about: 'Trigger manual ผ่าน S_P00_07000134 · Print (A4) ภาษาไทย · ไม่มี Output Mgmt · ≤ 500 / เดือน' },
    { id: 'cepc', part: 'table', at: [-4.8, 1.7], flip: true, opt: { name: 'CEPC/T8JJ', rows: 4 }, label: 'Validation', sub: 'CEPC-PRCTR · T8JJ',
      about: 'Profit Center ตรวจกับ CEPC field PRCTR · Recovery Indicator ตรวจคู่ BUKRS + RECID ใน T8JJ' }
  ],
  tracks: [
    { id: 'read', kind: 'belt', via: ['sel', 'acdoca', 'wit', 'taxid', 'gate'] },
    { id: 'back', kind: 'gantry', via: ['wit', 'acdoca'], opt: { side: 1, height: 2.85, grip: .45 } },
    { id: 'check', kind: 'arm', via: ['sel', 'cepc'], opt: { side: 1, turn: 1.5708, grip: .45 } },
    { id: 'f54', kind: 'belt', via: ['gate', 'p54'] },
    { id: 'f353', kind: 'amr', via: ['gate', [3.6, -.2], 'p353'] },
    { id: 'tray', kind: 'belt', via: ['p54', 'p353', 'fut'] }
  ],
  scenarios: [
    {
      id: 'a1', name: 'A1 · เลือก PC · ภ.ง.ด.53',
      blurb: 'เลือก Profit Center: เริ่มที่ ACDOCA แล้ววิ่งไป WITH_ITEM ก่อนพิมพ์ใบแนบ 53',
      token: { part: 'doc', label: 'PC · 53', opt: { state: 'open' } },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 2], say: 'S_P00_07000134 · output group R03 · Further Selections: Profit Center' },
        { at: 'acdoca', act: 'read1', level: 1, code: [3, 3], say: 'ส่ง PRCTR + GJAHR เข้า ACDOCA · KTOSL = WIT · ดึง BELNR ออกมา' },
        { at: 'wit', act: 'read', level: 1, code: [4, 4], say: 'ส่ง BELNR + GJAHR เข้า WITH_ITEM · WT_WITHCD ต้องไม่ว่าง' },
        { at: 'taxid', act: 'seek2', level: 2, code: [5, 6], say: 'WT_ACCO → DFKKBPTAXNUM · ผู้ขายไม่ใช่บุคคล จึงใช้ TAXTYPE TH3' },
        { at: 'taxid', act: 'open2', level: 2, code: [6, 6], say: 'หยิบ TAXNUM หรือ TAXNUMXL ตัวที่ไม่ว่าง → field [7]' },
        { at: 'gate', act: 'route1', level: 3, code: [7, 7], say: 'WITHT ∈ 4A…4F และ QSREC = 53 → ภ.ง.ด.53' },
        { at: 'p353', act: 'print', level: 4, code: [8, 8], set: { state: 'posted' }, say: 'Adobe Form พิมพ์ A4 ภาษาไทย ครบ 18 fields',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'ใบแนบ 53' }] }
      ],
      code: { lang: 'config', title: 'เส้นทาง A1 · เลือก PC', lines: [
        'Output Groups      group bound to R03',
        'Further Selections Profit Center (from-to + multiple)',
        'ACDOCA    PRCTR + GJAHR, KTOSL = WIT      -> BELNR',
        'WITH_ITEM BELNR + GJAHR, WT_WITHCD not blank',
        'Cond. 1   WT_ACCO -> DFKKBPTAXNUM-PARTNER',
        '          TAXTYPE TH1 person / TH3 -> TAXNUM or TAXNUMXL',
        'filter    WITHT 4A-4F and QSREC = 53 -> PND53',
        'print     form fields 2.3.3.6 (18 fields) · A4 · Thai'
      ] },
      result: { title: 'ใบแนบ ภ.ง.ด.53', head: ['ส่วน', 'ที่มา', 'สถานะ'], rows: [
        ['Fields [1]–[18]', 'No change', 'เดิม'],
        ['[7] Tax ID of Vendor', 'DFKKBPTAXNUM', 'เปลี่ยน'],
        ['Header · Item · Summary · Footer', 'No change', 'เดิม']
      ], note: 'TC-04: ฟอร์มออกตาม profit center ที่เลือก · หน้าตาเดิม วิธีได้ข้อมูลเปลี่ยน' }
    },
    {
      id: 'a2', name: 'A2 · เลือก PC · ภ.ง.ด.54',
      blurb: 'ขั้น 1–3 เหมือน A1 แต่กรอง 5A, 5D และ QSREC 54 ไปเครื่องพิมพ์ใบแนบ 54',
      token: { part: 'doc', label: 'PC · 54', opt: { state: 'open' } },
      camera: { yaw: .75, pitch: .62 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'Further Selections: Profit Center · หน้าจอเดียวกับ TAX-RPT-1' },
        { at: 'acdoca', act: 'read1', level: 1, code: [2, 2], say: 'ขั้น 1–3 เหมือน A1: PRCTR + GJAHR → KTOSL WIT → BELNR' },
        { at: 'wit', act: 'read', level: 1, code: [3, 3], say: 'BELNR + GJAHR เข้า WITH_ITEM · WT_WITHCD ไม่ว่าง' },
        { at: 'gate', act: 'route2', level: 3, code: [4, 4], say: 'WITHT ∈ 5A, 5D และ QSREC = 54 → ภ.ง.ด.54' },
        { at: 'p54', act: 'print', level: 4, code: [5, 6], set: { state: 'posted' }, say: 'พิมพ์ใบแนบ ภ.ง.ด.54 · Legacy FD · PND54 Attachment',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'ใบแนบ 54' }] }
      ],
      code: { lang: 'config', title: 'เส้นทาง A2 · ภ.ง.ด.54', lines: [
        'Further Selections Profit Center',
        'steps 1-3  same as A1  (ACDOCA KTOSL WIT -> BELNR)',
        'WITH_ITEM  BELNR + GJAHR, WT_WITHCD not blank',
        'filter     WITHT 5A, 5D and QSREC = 54 -> PND54',
        'print      Legacy FD · PND54 Attachment',
        'PND54      attachment (FRM-1) + recon (RPT-1), no text file'
      ] },
      result: { title: 'แบบยื่นกับ WHT Type', head: ['แบบ', 'WHT Type', 'QSREC'], rows: [
        ['ภ.ง.ด. 3', '3A–3F', '03'],
        ['ภ.ง.ด. 53', '4A–4F', '53'],
        ['ภ.ง.ด. 54', '5A, 5D', '54']
      ], note: 'ภ.ง.ด.54 มีใบแนบและรายงานกระทบยอด แต่ไม่มี text file' }
    },
    {
      id: 'b1', name: 'B1 · ไม่เลือก PC',
      blurb: 'ทิศ join กลับด้าน: WITH_ITEM ก่อน แล้วยิงกลับไป ACDOCA หา PRCTR',
      token: { part: 'doc', label: 'ไม่เลือก PC', opt: { state: 'open', lines: 4 } },
      stream: { count: 0 },
      camera: { yaw: .3, pitch: .64 },
      steps: [
        { at: 'sel', act: 'select2', level: 0, code: [1, 1], say: 'ไม่ระบุ Profit Center: มีแค่ BUKRS + GJAHR จาก selection screen' },
        { at: 'wit', act: 'read', level: 1, code: [2, 3], say: 'เริ่มที่ WITH_ITEM · กรอง WITHT / QSREC · ดึง BELNR ออกมา' },
        { at: 'acdoca', act: 'read1', level: 1, code: [4, 5], say: 'ยิงกลับไป ACDOCA: BUKRS + GJAHR + BELNR · RLDNR 0L · KTOSL WIT → PRCTR' },
        { at: 'acdoca', act: 'fan', level: 1, code: [6, 6], say: 'ข้อมูลมีหลาย profit center: แยกกลุ่มทีละ PRCTR' },
        { at: 'gate', act: 'route1', level: 3, code: [7, 7], say: 'WITHT 3A–3F / QSREC 03 หรือ 4A–4F / 53 → ใบแนบ 3 / 53' },
        { at: 'p353', act: 'print', level: 4, code: [8, 8], set: { state: 'posted' }, say: '1 ใบแนบ / 1 profit center ไม่ใช่ใบเดียวที่ปนกัน',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: 'PC 1' }, { token: 'form', to: 'fut', kind: 'air', label: 'PC 2' }] }
      ],
      code: { lang: 'config', title: 'เส้นทาง B1 · ไม่เลือก PC', lines: [
        'selection  BUKRS + GJAHR only',
        'WITH_ITEM  BUKRS + GJAHR, WT_WITHCD not blank',
        '           WITHT / QSREC per form -> BELNR',
        'ACDOCA     BUKRS + GJAHR + BELNR',
        '           RLDNR = 0L, KTOSL = WIT -> PRCTR',
        'several PRCTR -> one attachment per profit center',
        'filter     3A-3F / 03  or  4A-4F / 53',
        'print      1 attachment = 1 profit center'
      ] },
      result: { title: 'ทิศการ join', head: ['เลือก', 'เริ่มที่', 'แล้วไป'], rows: [
        ['PC หรือ RECID', 'ACDOCA (KTOSL WIT)', 'WITH_ITEM'],
        ['ไม่เลือก PC', 'WITH_ITEM (BUKRS + GJAHR)', 'ACDOCA → PRCTR']
      ], note: 'เคสที่ซับซ้อนที่สุดของ object แต่ไม่มี TC ตรง ๆ ครอบ จึงเพิ่มเป็น unit test เองตอน FUT' }
    },
    {
      id: 'c1', name: 'C · เลือก RECID',
      blurb: 'RECID + GJAHR เข้า ACDOCA ก่อน แล้วไป WITH_ITEM เหมือนเส้นทาง A',
      token: { part: 'doc', label: 'RECID', opt: { state: 'open' } },
      camera: { at: ['sel', 'acdoca', 'wit', 'taxid', 'gate', 'p353'], yaw: .45, pitch: .62, fit: .8 },
      steps: [
        { at: 'sel', act: 'select3', level: 0, code: [1, 2], say: 'Further Selections: Recovery Indicator (multiple selection)' },
        { at: 'acdoca', act: 'read1', level: 1, code: [3, 3], say: 'ส่ง RECID + GJAHR เข้า ACDOCA · match KTOSL = WIT · ดึง BELNR' },
        { at: 'wit', act: 'read', level: 1, code: [4, 4], say: 'BELNR + GJAHR เข้า WITH_ITEM · WT_WITHCD ไม่ว่าง' },
        { at: 'taxid', act: 'seek', level: 2, code: [5, 5], say: 'ผู้ขายเป็นบุคคล: TAXTYPE TH1 → TAXNUM หรือ TAXNUMXL' },
        { at: 'gate', act: 'route1', level: 3, code: [6, 6], say: 'WITHT 3A–3F และ QSREC = 03 → ภ.ง.ด.3' },
        { at: 'p353', act: 'print', level: 4, code: [7, 7], set: { state: 'posted' }, say: 'TC-06: ฟอร์มออกตาม recovery indicator ที่เลือก' }
      ],
      code: { lang: 'config', title: 'เส้นทาง C · เลือก RECID', lines: [
        'Recovery Indicator  optional · multiple selection',
        '                    validate BUKRS + RECID in T8JJ',
        'ACDOCA    RECID + GJAHR, KTOSL = WIT -> BELNR',
        'WITH_ITEM BELNR + GJAHR, WT_WITHCD not blank',
        'Cond. 1   TAXTYPE TH1 (person) -> TAXNUM or TAXNUMXL',
        'filter    WITHT 3A-3F and QSREC = 03 -> PND3',
        'TC-06     form follows the recovery indicator'
      ] },
      result: { title: 'TC-06', head: ['Condition', 'Expected'], rows: [
        ['เลือก Recovery Indicator', 'ฟอร์มออกตาม recovery indicator']
      ], note: 'เส้นทาง A และ C ค้นด้วยค่าที่ระบุมาแล้ว จึงเริ่มที่ ACDOCA ทั้งคู่' }
    },
    {
      id: 'tc02', name: 'TC-02 · Tax ID ว่าง',
      blurb: 'Negative: ไม่มีข้อมูลในตารางที่อ้างถึง ช่องนั้นเว้นว่างพร้อมข้อความ',
      token: { part: 'doc', label: 'WT_ACCO', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['wit', 'taxid', 'gate', 'p353', 'fut'], yaw: .55, pitch: .62, fit: .76 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'รันใบแนบตามปกติ' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM-WT_ACCO มีค่าไหม: จุดที่ 1 ที่ต้องไล่ด้วย SE16N' },
        { at: 'taxid', act: 'seek', level: 2, code: [3, 3], say: 'DFKKBPTAXNUM มี record ของ partner นั้นไหม: จุดที่ 2' },
        { at: 'taxid', act: 'seek2', level: 2, code: [4, 4], set: { state: 'error' }, say: 'TAXTYPE ตรง TH1 / TH3 กับประเภทผู้ขายไหม: จุดที่ 3 · ไม่พบ' },
        { at: 'gate', act: 'route1', level: 3, code: [5, 5], say: 'ฟอร์มไม่หยุด: เดินต่อไปพิมพ์' },
        { at: 'p353', act: 'jam', level: 4, code: [5, 6], say: 'field [7] เว้นว่าง + “The field xxx is not available in the table xxx”' }
      ],
      code: { lang: 'text', title: 'TC-02 · field [7] ว่าง', lines: [
        'SE16N (1) WITH_ITEM-WT_ACCO has a value?',
        '      (2) DFKKBPTAXNUM has a record for that partner?',
        '      (3) TAXTYPE TH1 / TH3 matches the vendor type?',
        '      none found',
        'TC-02 the field stays blank',
        '      "The field xxx is not available in the table xxx"'
      ] },
      result: { title: 'TC-02 · Negative', head: ['Condition', 'Expected result'], rows: [
        ['ข้อมูลไม่มีในตารางที่อ้างถึง', 'ช่องนั้นเว้นว่าง + ขึ้นข้อความระหว่างรัน']
      ], note: 'ถ้า field [7] ว่าง อย่าเพิ่งโทษฟอร์ม ไล่ 3 จุดด้วย SE16N ก่อน' }
    },
    {
      id: 'tc05', name: 'TC-05 · PC ไม่มีอยู่',
      blurb: 'Negative: profit center ที่เลือกไม่มีใน CEPC ใบแนบไม่ออก',
      token: { part: 'doc', label: 'PC ?', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['sel', 'cepc', 'hub', 'acdoca'], yaw: .35, pitch: .6, fit: .78 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'Further Selections: ใส่ Profit Center' },
        { at: 'cepc', act: 'key', level: 0, code: [2, 2], say: 'ตรวจกับตาราง CEPC field PRCTR' },
        { at: 'cepc', act: 'miss', level: 0, code: [3, 4], set: { state: 'error' }, say: 'ไม่พบ: error “profit center xxxxx is not found”' },
        { at: 'cepc', act: 'miss', level: 0, code: [5, 6], say: 'Recovery Indicator ใช้กติกาเดียวกันกับ T8JJ (TC-07)' }
      ],
      code: { lang: 'config', title: 'TC-05 / TC-07 · validation', lines: [
        'Profit Center       validate CEPC-PRCTR',
        'check               PRCTR not in CEPC',
        'TC-05  error  "profit center xxxxx is not found"',
        '       no attachment is printed',
        'Recovery Indicator  validate BUKRS + RECID in T8JJ',
        'TC-07  error  "recovery indicator xx is not found"'
      ] },
      result: { title: 'Negative tests', head: ['TC', 'Condition', 'Expected'], rows: [
        ['TC-05', 'PC ไม่มีอยู่', 'profit center xxxxx is not found'],
        ['TC-07', 'RI ไม่มีอยู่', 'recovery indicator xx is not found']
      ], note: 'Validation ชุดนี้เหมือนกันกับ TAX-ENH-1: มาตรฐานของ tax workstream' }
    },
    {
      id: 'd1', name: 'Defect 1 · 2 PCs vendor ซ้ำ',
      blurb: '17-Sep: ใส่ 2 PCs แล้ว vendor ของบรรทัดถูกคัดลอกจากบรรทัดก่อนหน้า',
      token: { part: 'doc', label: '2 PCs', opt: { state: 'open', lines: 4 } },
      stream: { count: 0 },
      camera: { at: ['acdoca', 'wit', 'gate', 'p353', 'fut'], yaw: .4, pitch: .62, fit: .76 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'Multiple Profit Center: ใส่ 2 PCs' },
        { at: 'acdoca', act: 'read2', level: 1, code: [2, 2], say: 'ACDOCA คืน BELNR ของทั้งสอง PC' },
        { at: 'wit', act: 'scan', level: 1, code: [3, 3], say: 'WITH_ITEM อ่านทีละบรรทัด' },
        { at: 'p353', act: 'print', level: 4, code: [4, 4], set: { state: 'error' }, say: 'vendor ของบรรทัดถูกคัดลอกจากบรรทัดก่อนหน้า' },
        { at: 'fut', act: 'flag', level: 5, code: [5, 5], say: 'Defect 1 (17-Sep) · root cause ยังไม่ trace · หลักฐาน: run ด้วย PC 2 ตัว' }
      ],
      code: { lang: 'text', title: 'Defect 1 · 17-Sep', lines: [
        'run      Multiple Profit Center, 2 PCs',
        'ACDOCA   BELNR for both profit centers',
        'WITH_ITEM line by line',
        'symptom  vendor of a line copied from the line before',
        'status   root cause not traced yet'
      ] },
      result: { title: 'Defect 1', head: ['อาการ', 'หลักฐาน'], rows: [
        ['vendor ซ้ำจากบรรทัดก่อน', 'run ด้วย PC 2 ตัว']
      ], note: 'Multi-PC amount rule ยังไม่ได้กำหนด: ใช้กฎ split ของ TKT-01 หลังได้ sign-off' }
    },
    {
      id: 'd2', name: 'Defect 2 · Alt. payee',
      blurb: '21-Sep: ฟอร์มพิมพ์ข้อมูลจาก BP master แทน payee บนเอกสาร (BSEC)',
      token: { part: 'doc', label: '2004325075', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['wit', 'taxid', 'gate', 'p353', 'fut'], yaw: .6, pitch: .62, fit: .76 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'test vendor VTEST0001 · “payee in document” = X · doc 2004325075' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM ให้ WT_ACCO ของ vendor' },
        { at: 'taxid', act: 'open', level: 2, code: [3, 3], set: { state: 'error' }, say: 'FRM-1 อ่านชื่อ ที่อยู่ Tax ID จาก DFKKBPTAXNUM (BP category TH1)' },
        { at: 'p353', act: 'print', level: 4, code: [4, 4], say: 'ใบแนบพิมพ์ข้อมูล BP master ไม่ใช่ payee บนเอกสาร (BSEC)' },
        { at: 'fut', act: 'flag', level: 5, code: [5, 6], say: 'certificate ZTAXA_F02 ถูกแก้แล้ว (8-Jul): BSEC-STCD3 → STCD1 → blank' }
      ],
      code: { lang: 'text', title: 'Defect 2 · 21-Sep', lines: [
        'vendor   VTEST0001 · payee in document = X',
        'FRM-1    name / address / Tax ID from BP master',
        '         DFKKBPTAXNUM, BP category TH1',
        'should   payee on the document (BSEC)',
        'ZTAXA_F02 fixed 8-Jul: BSEC-STCD3 -> STCD1 -> blank',
        'docs     2004325075 / 5628 / 5629 / 5630'
      ] },
      result: { title: 'Defect 2', head: ['Object', 'Tax ID ของ payee'], rows: [
        ['ZTAXA_F02 (certificate)', 'BSEC-STCD3 → STCD1 → blank'],
        ['FRM-1 (ใบแนบ)', 'BP master · ยังไม่แก้']
      ], note: 'ใบแนบกับหนังสือรับรองต้องอ่าน payee จากที่เดียวกัน' }
    },
    {
      id: 'd3', name: 'Defect 3 / 4 · หัวกระดาษ',
      blurb: 'หลายหน้า: “แผ่นที่ 1 ในจำนวน 0 แผ่น” และเลขลำดับไม่ตรงกับ certificate',
      token: { part: 'doc', label: '2004325629', opt: { state: 'open', lines: 6 } },
      stream: { count: 0 },
      camera: { at: ['gate', 'p54', 'p353', 'fut'], yaw: .7, pitch: .6, fit: .78 },
      steps: [
        { at: 'sel', act: 'select1', level: 0, code: [1, 1], say: 'TC-03 / TC-08: ข้อมูลเกิน 1 หน้า ต้องพิมพ์ครบทุกหน้า' },
        { at: 'gate', act: 'route1', level: 3, code: [2, 2], say: 'ใบแนบ 3 / 53 · No page break ใน layout' },
        { at: 'p353', act: 'print', level: 4, code: [3, 3], say: 'พิมพ์หน้าแรก' },
        { at: 'p353', act: 'jam', level: 4, code: [4, 4], set: { state: 'error' }, say: 'Header พิมพ์ “แผ่นที่ 1 ในจำนวน 0 แผ่น”' },
        { at: 'fut', act: 'inspect', level: 5, code: [5, 5], say: 'doc 2004325629: attachment 070002 กับ certificate 070000 ไม่ตรงกัน' },
        { at: 'fut', act: 'flag', level: 5, code: [6, 6], say: 'Defect 3 และ 4 raise พร้อม specimens' }
      ],
      code: { lang: 'text', title: 'Defects 3 · 4', lines: [
        'TC-03  A4 · Thai · more than one page: every page printed',
        'layout Page Breaks: No page break',
        'print  page 1',
        'D3     header "page 1 of 0"',
        'D4     doc 2004325629: attachment 070002 vs cert. 070000',
        'raise  with specimens'
      ] },
      result: { title: 'Defects 3 · 4', head: ['#', 'อาการ'], rows: [
        ['3', 'แผ่นที่ 1 ในจำนวน 0 แผ่น'],
        ['4', 'attachment 070002 vs certificate 070000']
      ], note: 'Checklist ก่อนเซ็น: ยอด [16] / [17] = ALV ของ RPT-1 · จำนวนใบแนบ = จำนวน PC ที่มีข้อมูลจริง' }
    },
    {
      id: 'ledger', name: 'ไม่ล็อก RLDNR 0L',
      blurb: 'ภาพจำลองแนวคิด: ACDOCA มีหลาย ledger ถ้าไม่ล็อก 0L ใบแนบซ้ำ',
      token: { part: 'doc', label: 'ไม่ล็อก 0L', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['sel', 'acdoca', 'wit', 'hub', 'fut', 'p353'], yaw: .3, pitch: .64, fit: .8 },
      steps: [
        { at: 'sel', act: 'select2', level: 0, code: [1, 1], say: 'ภาพจำลองแนวคิด: ไม่เลือก PC และไม่ล็อก ledger' },
        { at: 'wit', act: 'read', level: 1, code: [2, 2], say: 'WITH_ITEM ให้ BELNR' },
        { at: 'acdoca', act: 'read2', level: 1, code: [3, 4], set: { state: 'error' }, say: 'เอกสารเดียวกันมีบรรทัดใน ACDOCA ทั้ง 0L และ T1: ได้ PRCTR ซ้ำ' },
        { at: 'p353', act: 'print', level: 4, code: [5, 5], say: 'ใบแนบซ้ำ ยอดเบิ้ล',
          emit: [{ token: 'form', to: 'fut', kind: 'air', label: '0L' }, { token: 'form', to: 'fut', kind: 'air', label: 'T1' }] },
        { at: 'fut', act: 'flag', level: 5, code: [6, 6], say: 'ทุก branch ที่อ่าน ACDOCA ต้องมี BUKRS และ RLDNR = 0L' }
      ],
      code: { lang: 'text', title: 'ทำไมต้อง RLDNR = 0L', lines: [
        'path B    FD states RLDNR = 0L',
        'path A/C  FD does not state RLDNR (TODO: verify)',
        'ledgers   leading 0L + tax ledger such as T1',
        'no lock   same document on several ledgers -> PRCTR twice',
        'effect    duplicate attachment, doubled amount',
        'rule      every ACDOCA branch: BUKRS + RLDNR = 0L'
      ] },
      result: { title: 'Ledger lock (concept)', head: ['ACDOCA read', 'ผล'], rows: [
        ['RLDNR = 0L', '1 ใบแนบ / 1 PC'],
        ['ไม่ล็อก ledger', 'ใบแนบซ้ำ / ยอดเบิ้ล']
      ], note: 'ภาพจำลองแนวคิด: ถ้าเจอยอดซ้ำตอนเทสต์ ให้สงสัยจุดนี้ก่อน' }
    }
  ]
});
