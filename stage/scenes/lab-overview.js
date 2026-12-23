/* Scenario stage · fi-tax-lab/overview.html · worlds "ledger" + "taxline", movers kit.
   A "Y" in the tables hall: the posting lane (post, splitting, segment) and the
   currency lane (I0 substitution, LC1/LC2/LC3) both feed ACDOCA, the hub; from
   there an arm hands the line to the tax tables and the recon on the right.
   Every T-code, table, document type, amount and rate below is printed on the page. */
CKStage.define('lab-overview', {
  world: ['ledger', 'taxline'],
  hub: 'acd',
  tags: 'F',
  levels: ['Posting', 'Derive', 'ACDOCA', 'BSET · WIT', 'Report'],
  camera: { yaw: .42, pitch: .66, phone: { pitch: .72 } },
  stations: [
    { id: 'post', part: 'taxline:press', at: [-4.8, -2.2], opt: { label: 'FB60', head: 'KR' }, label: 'Posting', sub: 'FB60 / MIRO · F110 / F-53',
      about: 'ทุกโมดูล (ซื้อ ขาย คลัง โครงการ JVA) ส่งรายการมาลง FI · AP invoice + payment คือต้นของทุก thread ภาษี' },
    { id: 'split', part: 'taxline:splitter', at: [-2.4, -2.2], opt: { label: 'SPLIT', lanes: 2, lane: 2 }, label: 'Splitting', sub: 'entry view → GL view',
      about: 'Document splitting: Entry view = ที่ user post · GL view = หลัง split (ดู segment / PC ที่นี่)' },
    { id: 'seg', part: 'cabinet', at: [0, -2.2], opt: { name: 'ZTAXB_T05', drawer: 4, drawer2: 9 }, label: 'Segment', sub: 'TAX-ENH-4 · T04 → T05 → PC',
      about: 'Segment = ระบอบภาษี (CIT / PITA / PSC / SEG-J) derive ด้วย substitution TAX-ENH-4 (GGB1): ZTAXB_T04 → ZTAXB_T05 → segment ของ PC' },
    { id: 'i0', part: 'taxline:gears', at: [-4.8, 2.2], opt: { label: 'EJVA017' }, label: 'I0 · EJVA017', sub: 'substitution · cash call',
      about: 'Cash call ไม่มีบรรทัดภาษี → Oman ต้องได้ tax code I0 (substitution, user exit EJVA017) สำหรับ TAX-RPT-2' },
    { id: 'fx', part: 'taxline:rollers', at: [-2.4, 2.2], opt: { label: 'GL-ENH-1', names: ['LC1', 'LC2', 'LC3'], roller: 3 }, label: 'LC1/LC2/LC3', sub: 'THB · USD · USDTH',
      about: 'ตั้งค่าตอน posting โดย GL-ENH-1 (LC enhancement): OB22 default → ZGLX_T02 กฎรายบรรทัด → ZGLX_T01 override ตาม doc type' },
    { id: 'acd', part: 'slabs', at: [2.2, 0], opt: { name: 'ACDOCA', layers: 5, layer: 4, tags: ['0L', 'S1', 'S2', 'T1', 'G1'] }, label: 'ACDOCA', sub: '0L · S1 · S2 · T1 · G1',
      about: 'ทุกบรรทัด FI + CO + AA อยู่ใน ACDOCA (หนึ่งแถวต่อ ledger ต่อบรรทัด) · integrity: ต่อ ledger Σ WSL = Σ HSL = Σ KSL = Σ OSL = 0' },
    { id: 'wi', part: 'table', at: [4.6, -2.2], rot: -Math.PI / 2, opt: { name: 'WITH_ITEM', rows: 5, row: 2 }, label: 'WITH_ITEM', sub: "WHT · KTOSL WIT",
      about: 'WHT เขียน WITH_ITEM ต่อบรรทัด / type · KTOSL WIT = บรรทัด WHT' },
    { id: 'bset', part: 'table', at: [4.6, 0], rot: -Math.PI / 2, opt: { name: 'BSET', rows: 5, row: 3 }, label: 'BSET', sub: 'ภาษีต่อ tax code',
      about: 'ภาษีทางอ้อมเขียน BSET · รายงานภาษีทุกตัวแค่อ่านสองตารางนี้มาจัดรูป' },
    { id: 'rpt', part: 'taxline:balance', at: [4.6, 2.2], rot: -Math.PI / 2, opt: { label: 'RECON' }, label: 'Report / recon', sub: 'RPT-1 · RPT-2 · P.P.30',
      about: 'รายงานภาษีอ่าน BSET และ WITH_ITEM · 50 ทวิ = ใบแนบ = GL = text file = RPT-7 = WHT payable credit = ยอดนำส่ง' }
  ],
  tracks: [
    { id: 'docs', kind: 'belt', via: ['post', 'split', 'seg'] },
    { id: 'in1', kind: 'arm', via: ['seg', 'acd'] },
    { id: 'cash', kind: 'belt', via: ['i0', 'fx'] },
    { id: 'in2', kind: 'gantry', via: ['fx', 'acd'], opt: { side: -1 } },
    { id: 'out', kind: 'arm', via: ['acd', 'wi'] },
    { id: 'tax', kind: 'rail', via: ['wi', 'bset', 'rpt'] }
  ],
  scenarios: [
    {
      id: 'thA', name: 'Thread A · Thai vendor D1',
      blurb: 'Vendor ไทย tax code D1, PND53 3%: invoice, F110, ST แล้วถึง checkpoint e และ f',
      token: { part: 'doc', label: 'KR · D1', opt: { state: 'open' } },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [2, 6], set: { state: 'posted' }, say: 'KR tax code D1: Dr expense 100,000 · Dr deferred VAT 7,000 / Cr vendor 107,000' },
        { at: 'seg', act: 'open', level: 1, code: [6, 6], say: 'Checkpoint a: BUPLA · MWSKZ · WITH_ITEM · b: SEGMENT · OSL · H2BAS' },
        { at: 'acd', act: 'write', level: 2, code: [1, 1], say: 'ทุกบรรทัดลง ACDOCA · ภาษีเขียน BSET · WHT เขียน WITH_ITEM' },
        { at: 'wi', act: 'write', level: 3, code: [7, 10], say: 'F110: Dr vendor 107,000 / Cr bank 104,000 · Cr WHT PND53 3,000 (QSREC 53)' },
        { at: 'bset', act: 'write', level: 3, code: [11, 12], say: 'ENH-8 → ST: Dr input VAT 7,000 / Cr deferred 7,000 · d: BLART ST' },
        { at: 'rpt', act: 'weigh', level: 4, code: [13, 14], say: 'e: ยอด PND53 = GL = Σ 50 ทวิ (FAGLB03) · f: input ใน PP30 = ST + VAT ปกติ' }
      ],
      code: { lang: 'posting', title: 'Thread A · JE chain', lines: [
        'Thread A  Thai vendor · AP → GL → TAX',
        'KR  tax code D1',
        '  Dr  expense                     100,000',
        '  Dr  deferred input VAT            7,000',
        '  Cr  vendor                      107,000',
        '  a: BUPLA · MWSKZ · WITH_ITEM   b: SEGMENT · OSL · H2BAS',
        'F110 (KY/KZ)',
        '  Dr  vendor                      107,000',
        '  Cr  bank                        104,000',
        '  Cr  WHT payable PND53  3,000   (QSREC 53)',
        'ENH-8 -> ST  Dr input VAT 7,000 / Cr deferred 7,000',
        'RPT-6 -> SO  Dr A212X020 / Cr A149X017 · Cr A212X023',
        'e: ยอด PND53 = GL = Σ 50 ทวิ (FAGLB03)',
        'f: input ใน PP30 = ST + VAT ปกติ · SO ต่อ PC'
      ] },
      result: { title: 'Thread A · checkpoints', head: ['', 'ตรวจอะไร'], rows: [
        ['a', 'BUPLA · MWSKZ · WITH_ITEM'],
        ['b', 'SEGMENT · OSL · H2BAS'],
        ['c', 'WT_QSSHH · QSREC · CTNUMBER'],
        ['d', 'BLART ST · XBLNR_ALT'],
        ['e', 'PND53 = GL = Σ 50 ทวิ'],
        ['f', 'input ใน PP30 = ST + VAT ปกติ']
      ], note: 'Defect ที่เจอบ่อยบนเส้นนี้: ST ผิดงวด · WHT type / recipient ไม่ครบ · payee บน 50 ทวิ ≠ ใบแนบ' }
    },
    {
      id: 'split', name: 'Document splitting · 2 PC',
      blurb: 'Vendor invoice หนึ่งใบ สอง WBS: GL view แตกเป็นสอง segment',
      token: { part: 'doc', label: 'Vendor 107,000', opt: { state: 'open', lines: 4 } },
      camera: { at: ['post', 'split', 'seg', 'acd', 'wi'], yaw: .2, pitch: .55 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 5], set: { state: 'posted' }, say: 'Entry view: Cr vendor 107,000 · Dr WBS-A 60,000 · Dr WBS-B 40,000 · Dr D1 7,000' },
        { at: 'split', act: 'split', level: 1, code: [6, 6], say: 'Document splitting แตกบรรทัด BS ตาม PC / segment ของบรรทัด P&L' },
        { at: 'seg', act: 'open', level: 1, code: [7, 7], say: 'TAX-ENH-4: ZTAXB_T04 (G/L) → ZTAXB_T05 (CoCd + CC + IO) → segment ของ PC' },
        { at: 'acd', act: 'fan', level: 2, code: [8, 13], say: 'GL view: PC_A · CIT_TH 64,200 · PC_B · PITA1_TH 42,800' },
        { at: 'wi', act: 'write', level: 3, code: [14, 15], say: 'Payment ที่หัก WHT มี WIT line หลายบรรทัด: ต้นเรื่อง RPT-1 split lines (TKT-01)' }
      ],
      code: { lang: 'posting', title: 'Entry view → GL view', lines: [
        'Entry view (ที่ user post)',
        '  Cr  Vendor 1004323221                    107,000',
        '  Dr  Expense WBS-A (PC_A -> CIT_TH)        60,000',
        '  Dr  Expense WBS-B (PC_B -> PITA1_TH)      40,000',
        '  Dr  Deferred input VAT D1                  7,000',
        'Document splitting',
        'Segment  ENH-4  ZTAXB_T04 -> ZTAXB_T05 -> PC',
        'GL view (ACDOCA หลัง split)',
        '  PC_A · CIT_TH    Dr Expense 60,000 · VAT 4,200   64,200',
        '                   Cr Vendor                       64,200',
        '  PC_B · PITA1_TH  Dr Expense 40,000 · VAT 2,800   42,800',
        '                   Cr Vendor                       42,800',
        'บรรทัด BS (vendor, ภาษี, WHT) แตกตาม PC / segment',
        'payment ที่หัก WHT -> WIT line หลายบรรทัด',
        '  -> RPT-1 split lines (TKT-01) · multi-PC Total RPT-2 / RPT-6'
      ] },
      result: { title: 'GL view หลัง split', head: ['PC · segment', 'Expense', 'VAT', 'Vendor'], rows: [
        ['PC_A · CIT_TH', '60,000', '4,200', '64,200'],
        ['PC_B · PITA1_TH', '40,000', '2,800', '42,800']
      ], note: 'บรรทัด BS แตกตาม PC: ต้นเรื่อง RPT-1 split lines (TKT-01) และ multi-PC Total ของ RPT-2 / RPT-6' }
    },
    {
      id: 'lc', name: 'LC1/LC2/LC3 · THB 1,000',
      blurb: 'เอกสาร THB 1,000 สองใบ ต่าง segment: LC3 ใน T1 ได้ 31 กับ 30',
      token: { part: 'coin', label: 'THB 1,000' },
      camera: { at: ['fx', 'acd', 'i0', 'seg'], yaw: .62, pitch: .55 },
      steps: [
        { at: 'fx', act: 'convert', level: 1, code: [1, 4], say: 'LC1 THB · LC2 USD · LC3 USDTH (CoCd ไทยเท่านั้น) · ตั้งโดย GL-ENH-1' },
        { at: 'fx', act: 'adjust3', level: 1, code: [5, 6], say: 'Segment ตัดสิน LC3: CIT_TH → ZTH (LC3 = LC2) · PITA / PSC → PITB / PITM' },
        { at: 'acd', act: 'write', level: 2, code: [7, 8], say: 'Doc 1 PITA1_TH: 0L 1,000 / 30 / 30 · T1 1,000 / 30 / 31' },
        { at: 'acd', act: 'read4', level: 2, code: [9, 10], say: 'ZTH 33.3333 → 1,000 ÷ 33.3333 = 30 · PITB 32.2581 → 31 ใน T1' },
        { at: 'acd', act: 'read1', level: 2, code: [11, 11], say: 'Doc 2 CIT_TH: 1,000 / 30 / 30 ทั้ง 0L และ T1' }
      ],
      code: { lang: 'config', title: 'LC1 / LC2 / LC3 · BP R2R Fig 1-3', lines: [
        'LC1  currency type 10  company code   THB    HSL',
        'LC2  currency type 30  group          USD    KSL',
        'LC3  currency type 40  hard currency  USDTH  OSL',
        'GL-ENH-1  OB22 default -> ZGLX_T02 -> ZGLX_T01',
        'segment  CIT_TH        -> ZTH  (LC3 = LC2)',
        '         PITA / PSC    -> PITB / PITM',
        'Doc 1  PITA1_TH  0L  1,000 / 30 / 30',
        '                 T1  1,000 / 30 / 31',
        'ZTH   33.3333   1,000 / 33.3333 = 30',
        'PITB  32.2581   1,000 / 32.2581 = 31  (เดือนก่อน)',
        'Doc 2  CIT_TH    0L / T1  1,000 / 30 / 30'
      ] },
      result: { title: 'เอกสาร THB 1,000 สองใบ', head: ['เอกสาร', 'Segment', '0L · LC1/2/3', 'T1 · LC1/2/3'], rows: [
        ['Doc 1', 'PITA1_TH', '1,000 / 30 / 30', '1,000 / 30 / 31'],
        ['Doc 2', 'CIT_TH', '1,000 / 30 / 30', '1,000 / 30 / 30']
      ], note: 'BPE ใช้ PITA rate เฉพาะใน T1 แต่ LC concept v0.1 ใช้ PITB ตั้งแต่ 0L: ยึดไฟล์ใหม่แล้วตรวจทั้ง 0L' }
    },
    {
      id: 'run', name: 'Run order · คอลัมน์ว่าง',
      blurb: 'RPT-1 รันก่อน ENH-3: คอลัมน์ VAT36 Doc No. ว่าง ทั้งที่ไม่ใช่ bug',
      token: { part: 'doc', label: 'F110 payment', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['post', 'seg', 'acd', 'wi', 'bset', 'rpt'], yaw: -.25, pitch: .62, fit: .9 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Post AP invoice (V*) + payment: FB60 / MIRO · F110 / F-53' },
        { at: 'acd', act: 'write', level: 2, code: [2, 2], say: 'ทุกวัน 00:00–09:00 โหลด rate · cashier จ่ายตั้งแต่ 09:45' },
        { at: 'wi', act: 'write', level: 3, code: [3, 3], say: 'Batch ~10:00 TAX-ENH-2 · ZTAXA_R03 WHT FX adjustment · doc SW' },
        { at: 'bset', act: 'miss', level: 3, code: [4, 4], say: 'TAX-ENH-3 · ZTAXA_R02 (VAT36, doc SA) รัน manual หลังปิดเดือน: ยังไม่รัน' },
        { at: 'rpt', act: 'tilt', level: 4, code: [5, 7], set: { state: 'error' }, say: 'RPT-1 รันก่อน: คอลัมน์ VAT36 Doc No. ว่าง · ดูเหมือน bug แต่ไม่ใช่' }
      ],
      code: { lang: 'text', title: 'Run order ของโปรแกรมภาษี', lines: [
        'Post     AP invoice (V*) + payment  FB60 / MIRO · F110 / F-53',
        'Daily    00:00–09:00 rate · ~10:00 ENH-2 · cashier 09:45',
        'Batch    ~10:00 TAX-ENH-2 · ZTAXA_R03  WHT FX adj  doc SW',
        'Manual   after month-end TAX-ENH-3 · ZTAXA_R02  VAT36  doc SA',
        'Report   RPT-1 · RPT-12 · P.P.36  recon PND54 ↔ VAT36',
        '  "Doc WHT FX Adj"  ว่างจนกว่า ENH-2 รัน',
        '  "VAT36 Doc No."   ว่างจนกว่า ENH-3 รัน',
        'Manual   TAX-ENH-8 deferred input VAT  doc ST',
        'Manual   TAX-RPT-6 · ZTAXB_R04 net VAT clearing  doc SO',
        'Return   P.P.30 text file ผ่าน DRC'
      ] },
      result: { title: 'Trigger ของแต่ละโปรแกรม', head: ['Program', 'Trigger', 'Doc', 'ใครอ่านต่อ'], rows: [
        ['ENH-2 ZTAXA_R03', 'batch ทุกวัน ~10:00', 'SW', 'RPT-1 · ENH-1 · FRM-1'],
        ['ENH-3 ZTAXA_R02', 'manual หลังปิดเดือน', 'SA', 'FRM-6 · RPT-12 · RPT-1'],
        ['ENH-8 ZTAXA_R09', 'manual รายวัน', 'ST', 'P.P.30'],
        ['RPT-6', 'manual รายเดือน', 'SO', 'P.P.30']
      ], note: 'คอลัมน์ว่างส่วนใหญ่ = upstream ยังไม่รัน ไม่ใช่ bug' }
    },
    {
      id: 'thE', name: 'Thread E · Oman cash call',
      blurb: 'JK cash call ไม่มีบรรทัดภาษี: substitution ให้ I0 แล้ว RPT-2 จึงเห็น',
      token: { part: 'doc', label: 'JK · USD 1,000', opt: { state: 'open' } },
      camera: { at: ['i0', 'fx', 'acd', 'rpt'], yaw: .3, pitch: .6 },
      steps: [
        { at: 'i0', act: 'zero', level: 1, code: [1, 3], say: 'JK cash call จาก JVA-ENH-1 ไม่มีบรรทัดภาษี · EJVA017 ให้ tax code I0' },
        { at: 'fx', act: 'convert', level: 1, code: [4, 5], say: 'Dr partner L (2J, A213X026) I0 USD 1,000 / Cr partner K (3J, A213X025)' },
        { at: 'acd', act: 'write', level: 2, code: [6, 6], set: { state: 'posted' }, say: 'ไม่มี GL line ไม่มี tax line · ลง 0L / S1 / S2' },
        { at: 'rpt', act: 'weigh', level: 4, code: [7, 8], say: 'RPT-2 ควรนับเฉพาะบรรทัด K · F-02 ที่ clear (SA) ต้องไม่ได้ I0' }
      ],
      code: { lang: 'posting', title: 'Thread E · JK cash call', lines: [
        'Cash call  Excel upload JVA-ENH-1 + workflow JVA-WFL-1',
        'doc types  JD / JK  · ไม่มีบรรทัดภาษี',
        'substitution  user exit EJVA017  -> tax code I0',
        '  Dr  partner L  key 2J  A213X026  I0  USD 1,000',
        '  Cr  partner K  key 3J  A213X025  I0  USD 1,000',
        'ไม่มี GL line · ไม่มี tax line · ลง 0L / S1 / S2',
        'TAX-RPT-2  นับเฉพาะบรรทัด K',
        'negative   F-02 clear กับ suspense (SA) ต้องไม่ได้ I0'
      ] },
      result: { title: 'Thread E', head: ['', ''], rows: [
        ['Cross-module', 'JVA (JVA-ENH-1) → AP → GL (substitution) → TAX'],
        ['Tax program', 'substitution I0'],
        ['Object', 'RPT-2'],
        ['Defect บ่อย', 'I0 ไม่ถูกเติม หรือไปติดบน F-02 clearing']
      ], note: 'Negative test: เอกสาร F-02 ที่ clear offset ของ cash call กับ suspense ต้องไม่ได้ I0' }
    }
  ]
});
