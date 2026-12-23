/* Scenario stage · fi-tax-lab/tables-qa.html · world "ledger" + "taxline", movers kit.
   A closed loop of tables round the field-source cabinet (the hub): the back row holds the
   document (BKPF, BSET, BSEG, ACDOCA by KTOSL), a gantry crosses to the front row (BSAK,
   WITH_ITEM, DFKKBPTAXNUM, the program output) and a mobile robot closes the loop. Each
   scenario is one Q&A answer played as a read path. Every table, field and value below is
   printed on the page; nothing is added. */
CKStage.define('lab-tables-qa', {
  world: ['ledger', 'taxline'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'T',
  levels: ['Header', 'Line item', 'Clearing', 'Master', 'Output'],
  camera: { yaw: -0.62, pitch: 0.6, fit: 1.05, phone: { pitch: 0.66, fit: 1.05 } },
  stations: [
    { id: 'bkpf', part: 'ledger:table', at: [-3.6, -2.0], opt: { name: 'BKPF', rows: 4, row: 2 },
      label: 'BKPF', sub: 'WAERS · KURSF · BUDAT',
      about: 'Accounting document header: currency WAERS · rate KURSF · posting date BUDAT' },
    { id: 'bset', part: 'ledger:table', at: [-1.2, -2.0], opt: { name: 'BSET', rows: 4, row: 3 },
      label: 'BSET', sub: 'FWBAS · FWSTE · MWSKZ',
      about: 'Tax data segment (บรรทัดภาษีต่อเอกสาร): tax base FWBAS · amount FWSTE · MWSKZ' },
    { id: 'bseg', part: 'ledger:table', at: [1.2, -2.0], opt: { name: 'BSEG', rows: 6, row: 4 },
      label: 'BSEG', sub: 'AUGBL · DMBE2 · BUZEI',
      about: 'Classic FI line items (ยังอยู่ใน S/4): clearing doc AUGBL บน WIT line · cash-call vendor line DMBE2 = LC2 · อย่าใช้เป็นแหล่ง PRCTR' },
    { id: 'acd', part: 'ledger:slabs', at: [3.6, -2.0], opt: { name: 'ACDOCA', layers: 4, tags: ['WIT', 'VST', 'XST', 'MWS'] },
      label: 'ACDOCA', sub: "RLDNR='0L' + KTOSL",
      about: 'Universal Journal = source of truth ของ PC · RI · segment · VAT code · fix RLDNR=0L แล้วกรอง KTOSL: WIT · VST · XST · MWS' },
    { id: 'bsak', part: 'ledger:table', at: [3.6, 2.0], flip: true, opt: { name: 'BSAK', rows: 4, row: 2 },
      label: 'BSAK', sub: 'AUGBL → BELNR · LIFNR',
      about: 'Cleared vendor (AP) items = สะพานเชื่อม payment ↔ invoice ผ่าน AUGBL · แกน join ของ RPT-1' },
    { id: 'wi', part: 'ledger:table', at: [1.2, 2.0], flip: true, opt: { name: 'WITH_ITEM', rows: 6, row: 3 },
      label: 'WITH_ITEM', sub: 'HB doc · HH LC1 · H2 LC2',
      about: 'WHT ต่อเอกสาร: base/amt QSSHB/QBSHB (doc) · QSSHH/QSSH2 (LC1/LC2) · WT_WITHCD · WT_ACCO' },
    { id: 'dfk', part: 'ledger:cabinet', at: [-1.2, 2.0], flip: true, opt: { name: 'DFKKBPTAX', drawer: 5, drawer2: 10 },
      label: 'DFKKBPTAXNUM', sub: 'PARTNER · TAXTYPE',
      about: 'Business partner tax numbers: vendor Tax ID TAXNUM / TAXNUMXL (PARTNER, TAXTYPE)' },
    { id: 'out', part: 'taxline:gearbox', at: [-3.6, 2.0], flip: true, opt: { label: 'RPT / FRM', outputs: 3 },
      label: 'Program', sub: 'RPT-1 · RPT-2 · FRM',
      about: 'โปรแกรมภาษีที่อ่านตารางเหล่านี้: RPT-1 · RPT-2 · FRM-1 · ENH-1 · FRM-2 · field-level sources อยู่ในหน้าของแต่ละ object' },
    { id: 'hub', part: 'controller', at: [0, 0], opt: { name: 'FIELD SOURCE', deck: 0.6 },
      label: 'Dictionary', sub: 'ดึงมาจากไหน',
      about: 'จำตารางเหล่านี้ = ตอบ “ดึงมาจากไหน” ได้เกือบทุกเคส' }
  ],
  tracks: [
    { id: 'doc', kind: 'ledger:rail', via: ['bkpf', 'bset', 'bseg', 'acd'] },
    { id: 'cross', kind: 'gantry', via: ['acd', 'bsak'], opt: { side: 1, off: 0.9 } },
    { id: 'link', kind: 'ledger:rail', via: ['bsak', 'wi', 'dfk', 'out'] },
    { id: 'back', kind: 'amr', via: ['out', 'bkpf'] }
  ],
  scenarios: [
    {
      id: 'pcri', name: 'RPT-1 · PC/RI จาก ACDOCA',
      blurb: 'Q1: Profit Center / Recovery Indicator มาจาก ACDOCA โดย fix RLDNR และกรอง KTOSL',
      token: { part: 'ledger:row', label: 'PRCTR · RECID', opt: { state: 'open' } },
      steps: [
        { at: 'acd', act: 'read1', level: 1, code: [1, 2], say: "ACDOCA RLDNR='0L' · KTOSL='WIT' = บรรทัด WHT: ดึง PC/RI ฝั่งจ่าย" },
        { at: 'acd', act: 'read3', level: 1, code: [3, 3], say: "KTOSL='XST' = ฝั่ง invoice: fetch PRCTR / RECID" },
        { at: 'acd', act: 'read2', level: 1, code: [4, 4], say: "KTOSL='VST' = input VAT: ดึง VAT code (MWSKZ)" },
        { at: 'out', act: 'select1', level: 4, code: [5, 6], set: { state: 'hit' }, say: 'RPT-1 ใช้ PC/RI/VAT code (field 17/18/32/33/34) จาก ACDOCA' },
        { at: 'out', act: 'run1', level: 4, code: [7, 7], say: 'Validate: PC ↔ CEPC · RI ↔ T8JJ' }
      ],
      code: { lang: 'sql', title: 'Q1 · RPT-1 PC/RI', lines: [
        "SELECT prctr, recid FROM acdoca",
        "  WHERE rldnr = '0L' AND ktosl = 'WIT'   \" payment side",
        "  ... AND ktosl = 'XST'                  \" invoice side",
        "  ... AND ktosl = 'VST'                  \" VAT code MWSKZ",
        '" RPT-1 fields 17/18/32/33/34: PC/RI/VAT code from ACDOCA',
        '" analytic dims come from ACDOCA, not BSEG',
        '" validate master: PC <-> CEPC · RI <-> T8JJ'
      ] },
      result: { title: 'KTOSL ใน ACDOCA', head: ['KTOSL', 'บรรทัด', 'ใช้ดึง'], rows: [
        ['WIT', 'Withholding', 'PC/RI ฝั่งจ่าย'],
        ['XST', 'Invoice side', 'PC/RI ฝั่ง invoice'],
        ['VST', 'Input VAT', 'MWSKZ'],
        ['MWS', 'Output VAT', 'ฝั่งขาย']
      ], note: "ดึงจาก ACDOCA ทุกครั้ง: fix RLDNR='0L' แล้วกรอง KTOSL" }
    },
    {
      id: 'augbl', name: 'RPT-1 · จ่าย → invoice',
      blurb: 'Q2 + Q4: AUGBL ของ WIT line มาจาก BSEG แล้ว BSAK เชื่อมเอกสารจ่ายไป invoice',
      token: { part: 'ledger:key', label: 'AUGBL', opt: {} },
      camera: { yaw: -0.3, pitch: 0.58 },
      steps: [
        { at: 'bseg', act: 'read', level: 1, code: [1, 2], say: "Doc WHT FX Adj: FD ระบุอ่าน BSEG ของเอกสารจ่าย KTOSL='WIT' เพื่อดึง AUGBL" },
        { at: 'acd', act: 'read1', level: 1, code: [3, 3], say: 'ส่วน PC/RI/VAT code ยังหยิบจาก ACDOCA: FD ของ RPT-1 mix ทั้งสองตัวโดยตั้งใจ' },
        { at: 'bsak', act: 'key', level: 2, code: [4, 5], set: { state: 'hit' }, say: 'BSAK: AUGBL (clearing) = เลขเอกสารจ่าย' },
        { at: 'bsak', act: 'read', level: 2, code: [6, 6], say: 'คืน BELNR ที่ BELNR ≠ AUGBL (+ BUKRS, GJAHR) = เลข invoice' },
        { at: 'out', act: 'select1', level: 4, code: [7, 7], say: 'RPT-1 ได้คู่ payment ↔ invoice · invoice ที่ยังไม่จ่ายอยู่ BSIK จึงไม่โผล่' }
      ],
      code: { lang: 'sql', title: 'Q2 + Q4 · BSEG และ BSAK', lines: [
        "SELECT augbl FROM bseg WHERE bukrs = @pay-bukrs",
        "  AND belnr = @pay-belnr AND gjahr = @pay-gjahr AND ktosl='WIT'",
        '" PC / RI / VAT code: from ACDOCA (fields 17/18/32/33/34)',
        "SELECT belnr FROM bsak WHERE augbl = @pay-belnr",
        "  AND belnr <> augbl                 \" + BUKRS, GJAHR",
        '" BELNR <> AUGBL  ->  the invoice number',
        '" BSIK = open items: unpaid invoices are not in RPT-1'
      ] },
      result: { title: 'Payment ↔ invoice', head: ['Table', 'Field', 'Role'], rows: [
        ['BSEG', 'AUGBL on WIT line', 'clearing doc'],
        ['BSAK', 'AUGBL', 'payment doc'],
        ['BSAK', 'BELNR ≠ AUGBL', 'invoice']
      ], note: 'BSEG ใช้เมื่อต้องการ line-level field เฉพาะ เช่น clearing AUGBL ของ WIT line' }
    },
    {
      id: 'rpt2', name: 'RPT-2 · cash call path',
      blurb: 'Q13: สอง data path · cash call อ่าน BSEG บรรทัด vendor เพราะ I0 ไม่มีบรรทัดภาษี',
      token: { part: 'ledger:doc', label: 'cash call', opt: { state: 'open', lines: 2 } },
      camera: { yaw: -0.85, pitch: 0.56 },
      steps: [
        { at: 'bkpf', act: 'read', level: 0, code: [1, 2], say: 'สอง path: standard = BKPF → BSET · cash call = BKPF → BSEG' },
        { at: 'bseg', act: 'read', level: 1, code: [3, 4], say: 'Cash call อ่าน BSEG บรรทัด vendor: I0 ไม่มีบรรทัดภาษี' },
        { at: 'bseg', act: 'key', level: 1, code: [5, 5], say: 'LC2 base = BSEG-DMBE2' },
        { at: 'acd', act: 'read2', level: 1, code: [6, 7], set: { state: 'posted' }, say: 'Attribute JVA จาก ACDOCA แถวเดียวที่ match key เต็ม: ACDOCA-DOCLN = BSEG-BUZEI' },
        { at: 'out', act: 'select2', level: 4, code: [8, 8], say: 'RPT-2 อ่านทั้งสอง path: standard และ cash call' }
      ],
      code: { lang: 'text', title: 'Q13 · RPT-2 data paths', lines: [
        'standard   BKPF -> BSET   (base: RFUMSV00)',
        'cash call  BKPF -> BSEG   vendor line',
        '           I0 has no tax line',
        '           read the vendor line instead',
        'LC2 base   BSEG-DMBE2',
        'JVA attributes  ACDOCA, the one row matching the full key',
        '                ACDOCA-DOCLN = BSEG-BUZEI',
        'RPT-2  reads both paths'
      ] },
      result: { title: 'RPT-2 · สอง path', head: ['Path', 'Tables', 'Why'], rows: [
        ['Standard', 'BKPF → BSET', 'base RFUMSV00'],
        ['Cash call', 'BKPF → BSEG vendor', 'I0 ไม่มีบรรทัดภาษี'],
        ['JVA attr.', 'ACDOCA', 'DOCLN = BUZEI']
      ], note: 'Path เดียวไม่พอ: cash call ไม่มีบรรทัดใน BSET' }
    },
    {
      id: 'frm2', name: 'FRM-2 · MMK หรือ USD',
      blurb: 'Q9 + Q10: สกุลที่พิมพ์ตัดสินจาก BKPF-WAERS ยอดมาจากคู่ field ของ WITH_ITEM',
      token: { part: 'taxline:form', label: 'FRM-2', opt: {} },
      camera: { yaw: -0.5, pitch: 0.6 },
      steps: [
        { at: 'bkpf', act: 'key', level: 0, code: [1, 1], say: 'BKPF-WAERS = MMK → พิมพ์ MMK · อื่น ๆ → USD' },
        { at: 'wi', act: 'read', level: 3, code: [2, 4], say: 'ยอดจาก WITH_ITEM: MMK = QSSHH/QBSHH · USD = QSSH2/QBSH2 · doc = QSSHB/QBSHB' },
        { at: 'dfk', act: 'seek', level: 3, code: [5, 5], say: 'Tax ID ผู้ถูกหัก: DFKKBPTAXNUM PARTNER = WT_ACCO · TAXTYPE MM3/MM0' },
        { at: 'dfk', act: 'open', level: 3, code: [6, 7], set: { state: 'signed' }, say: 'ได้ TAXNUM / TAXNUMXL · ผู้หัก = T001-STCEG' },
        { at: 'out', act: 'select3', level: 4, code: [8, 8], say: 'ประเทศ vendor: BSAK → LIFNR → LFA1 (LAND1) → T005T (LANDX)' }
      ],
      code: { lang: 'text', title: 'Q9 + Q10 · FRM-2', lines: [
        'BKPF-WAERS = MMK  -> print MMK   else USD',
        'WITH_ITEM  MMK  QSSHH / QBSHH',
        '           USD  QSSH2 / QBSH2',
        '           doc  QSSHB / QBSHB',
        'DFKKBPTAXNUM  PARTNER = WT_ACCO  TAXTYPE MM3 / MM0',
        '              -> TAXNUM / TAXNUMXL',
        'withholder Tax ID  T001-STCEG',
        'country  BSAK -> LIFNR -> LFA1 (LAND1) -> T005T (LANDX)'
      ] },
      result: { title: 'FRM-2 · ยอดตามสกุล', head: ['Print in', 'Base', 'WHT'], rows: [
        ['MMK', 'QSSHH', 'QBSHH'],
        ['USD', 'QSSH2', 'QBSH2'],
        ['doc', 'QSSHB', 'QBSHB']
      ], note: 'WITH_ITEM suffix HB = doc · HH = LC1 · H2 = LC2 คือหัวใจของ FRM-2' }
    },
    {
      id: 'payee', name: 'FRM-1 · alternative payee',
      blurb: 'Q14: Tax ID มาจาก DFKKBPTAXNUM แต่เมื่อเอกสารมี payee ต้องอ่าน BSEC',
      token: { part: 'taxline:form', label: 'FRM-1', opt: {} },
      stream: { count: 0 },
      camera: { yaw: -0.75, pitch: 0.58, fit: 0.85, at: ['wi', 'dfk', 'out', 'hub', 'bsak'] },
      steps: [
        { at: 'wi', act: 'read', level: 3, code: [1, 1], say: 'FRM-1 อ่าน WITH_ITEM-WT_ACCO = vendor (partner)' },
        { at: 'dfk', act: 'seek', level: 3, code: [2, 2], say: 'DFKKBPTAXNUM: TAXTYPE TH1 บุคคล / TH3 บริษัท' },
        { at: 'dfk', act: 'open', level: 3, code: [3, 3], say: 'ได้ Tax ID ผู้ขาย TAXNUM / TAXNUMXL' },
        { at: 'out', act: 'select3', level: 4, code: [4, 5], say: 'เอกสารนี้มี one-time / alternative payee ใน BSEC' },
        { at: 'out', act: 'run3', level: 4, code: [6, 7], set: { state: 'error' }, say: 'Defect: FRM-1 ยังพิมพ์ BP master แทน BSEC' }
      ],
      code: { lang: 'text', title: 'Q14 · FRM-1 Tax ID', lines: [
        'WITH_ITEM-WT_ACCO -> DFKKBPTAXNUM',
        '  TAXTYPE TH1 person / TH3 company',
        '  -> TAXNUM / TAXNUMXL',
        'BSEC  one-time / alternative payee on the document',
        '      STCD3 -> STCD1',
        'defect  payee on the document, FRM-1 still prints BP master',
        'certificate ZTAXA_F02 already uses STCD3 -> STCD1'
      ] },
      result: { title: 'Tax ID ที่ควรพิมพ์', head: ['Case', 'Source', 'FRM-1 today'], rows: [
        ['ไม่มี payee', 'DFKKBPTAXNUM', 'ถูก'],
        ['มี payee', 'BSEC STCD3 → STCD1', 'BP master · defect']
      ], note: 'Certificate ZTAXA_F02 ใช้ STCD3 → STCD1 แล้ว · FRM-1 ยังพิมพ์ BP master' }
    }
  ]
});
