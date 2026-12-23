/* Scenario stage · fi-tax-lab/rpt1-fut-evidence.html · worlds "taxline" + "ledger", movers kit.
   A serpentine of three rows: invoice, payment and the rate table run left to right;
   an arm drops the payment to the chain row (ENH-2, ENH-3, the AUGBL clearing that
   stitches four documents into one row); a second arm drops it to the report row
   (ZTAXB_R01 R03, the two FX columns, the evidence desk). Hub: ACDOCA, where the WIT
   line anchors every row. Documents, rates and amounts are the page's own FUT data. */
CKStage.define('lab-rpt1-fut-evidence', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  tags: 'R',
  levels: ['Invoice', 'Payment', 'Chain', 'Stitch', 'RPT-1', 'Evidence'],
  camera: { yaw: .55, pitch: .6, phone: { pitch: .66 } },
  stations: [
    { id: 'inv', part: 'press', at: [-3.0, -2.6], opt: { label: 'FB60', head: 'FB60' }, label: 'Invoice', sub: 'FB60 · base · VAT36 · PC/RI',
      about: 'Invoice จาก FB60 → base, VAT36 lines, invoice currency, PC/RI · tab Withholding tax ต้องแวะดูก่อน Post เสมอ' },
    { id: 'pay', part: 'clamp', at: [0, -2.6], opt: { label: 'F-53' }, label: 'Payment', sub: 'F-53 · WHT line · KURSF',
      about: 'Payment จาก F-53 → WHT line, KURSF, วัน T · ยอดจ่าย = net หลังหัก WHT ไม่ใช่ยอดเต็ม' },
    { id: 'rate', part: 'rollers', at: [3.0, -2.6], opt: { label: 'OB08', names: ['M', 'B', 'G'] }, label: 'OB08 / TCURR', sub: 'valid-from · ≤ วัน posting',
      about: 'Rate type = เลนขนานในตารางเดียว: M (post FI) · B (selling ≈ BOT) · G (buying) · custom ZTH / ZOM' },
    { id: 'enh2', part: 'press', at: [3.0, 0], flip: true, opt: { label: 'ZTAXA_R03', head: 'SW' }, label: 'TAX-ENH-2', sub: 'ZTAXA_R03 · WHT FX adj · SW',
      about: 'post ส่วนต่างปรับ WHT (doc type SW) · “Doc WHT FX Adj” ว่างจนกว่า ENH-2 run' },
    { id: 'enh3', part: 'press', at: [0, 0], flip: true, opt: { label: 'ZTAXA_R02', head: 'VAT36' }, label: 'TAX-ENH-3', sub: 'ZTAXA_R02 · VAT36 doc',
      about: 'สร้าง VAT36 doc 9xxxxxxxxx · “VAT36 Doc No.” ว่างจนกว่า ENH-3 run' },
    { id: 'augbl', part: 'ledger:bridge', at: [-3.0, 0], flip: true, opt: { name: 'AUGBL', left: 'BSAK', right: 'BSEG', key: 'AUGBL' }, label: 'Clearing', sub: 'BSAK / BSEG-AUGBL',
      about: 'ตัวเย็บ = clearing ที่เกิดตอน activate open item ใน F-53 · 1 แถว = เย็บสูงสุด 4 ใบ' },
    { id: 'rep', part: 'gearbox', at: [-3.0, 2.6], opt: { label: 'ZTAXB_R01', outputs: 2 }, label: 'ZTAXB_R01', sub: 'output group R03 · read-only',
      about: 'Reconciliation Report ภงด.54 ↔ ภพ.36 · output group ทางการ = R03 · run ได้เสมอ ไม่ error ไม่ block' },
    { id: 'fx', part: 'balance', at: [0, 2.6], opt: { label: 'FX 22 / 28' }, label: 'สอง FX columns', sub: 'TaxPmt @T · posting @T-1',
      about: 'Fx on TaxPmt = KURSF@T (WHT/ภงด.54) · Fx on posting date = TCURR@T-1 (VAT36/ภพ.36) · ห้ามปน' },
    { id: 'ev', part: 'desk', at: [3.0, 2.6], opt: { label: 'EVIDENCE' }, label: 'Evidence log', sub: '1 defect 1 ticket',
      about: 'ทุก claim trace กลับ source ได้ (code / FD / screenshot / เลขใน doc) · “เห็นกับตา” ชนะ “มีคนบอก”' },
    { id: 'acdoca', part: 'ledger:slabs', at: [5.6, 0], opt: { name: 'ACDOCA', layers: 3, tags: ['WIT', 'XST', 'BANK'] }, label: 'ACDOCA', sub: 'KTOSL = WIT · สมอ',
      about: 'รายงานเกาะเส้น WHT ที่จุดจ่าย (ACDOCA KTOSL = WIT) เป็นสมอ · VAT36 เป็นผู้โดยสาร' }
  ],
  tracks: [
    { id: 'row1', kind: 'belt', via: ['inv', 'pay', 'rate'] },
    { id: 'dropR', kind: 'arm', via: ['rate', 'enh2'], opt: { side: -1, grip: .44 } },
    { id: 'row2', kind: 'belt', via: ['enh2', 'enh3', 'augbl'] },
    { id: 'dropL', kind: 'arm', via: ['augbl', 'rep'], opt: { side: 1, grip: .44 } },
    { id: 'row3', kind: 'belt', via: ['rep', 'fx', 'ev'] }
  ],
  scenarios: [
    {
      id: 'stitch', name: '1 แถว = เย็บ 4 ใบ',
      blurb: 'base 1,000 / WHT 150 / VAT36 70: invoice, payment, SW, VAT36 เย็บด้วย AUGBL',
      token: { part: 'doc', label: 'base 1,000', opt: { state: 'open' } },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 2], say: 'FB60 tax code V1 = 7% ClaimPP36 · base 1,000 · VAT36 70 · PC/RI จาก cost object' },
        { at: 'pay', act: 'clear', level: 1, code: [3, 4], set: { state: 'posted' }, say: 'F-53: WHT 15% = 150 · บรรทัด KTOSL = WIT คือสมอของรายงาน',
          emit: [{ token: 'taxline', to: 'acdoca', kind: 'air', label: 'WIT 150' }] },
        { at: 'enh2', act: 'stamp', level: 2, code: [5, 5], say: 'ZTAXA_R03 (TAX-ENH-2) สร้าง WHT FX adj doc type SW' },
        { at: 'enh3', act: 'stamp', level: 2, code: [6, 6], say: 'ZTAXA_R02 (TAX-ENH-3) สร้าง VAT36 doc 9xxxxxxxxx' },
        { at: 'augbl', act: 'join', level: 3, code: [7, 8], set: { state: 'cleared' }, say: 'clearing BSAK / BSEG-AUGBL เย็บ 4 ใบเป็น 1 แถว' },
        { at: 'rep', act: 'select1', level: 4, code: [9, 10], say: 'ZTAXB_R01 output group R03 · read-only · run ได้เสมอ' }
      ],
      code: { lang: 'text', title: '1 แถว = เย็บสูงสุด 4 ใบ', lines: [
        '(1) Invoice FB60   base, VAT36 lines, invoice currency, PC/RI',
        '    V1 / V2 = 7% ClaimPP36 · base 1,000 · VAT36 70',
        '(2) Payment F-53   WHT line, KURSF, วัน T',
        '    WHT 15% = 150 · ACDOCA KTOSL = WIT (สมอ)',
        '(3) WHT FX adj doc (type SW)   ZTAXA_R03',
        '(4) VAT36 doc 9xxxxxxxxx       ZTAXA_R02',
        'ตัวเย็บ  clearing BSAK / BSEG-AUGBL',
        '        เกิดตอน activate open item ใน F-53',
        'ZTAXB_R01  output group R03',
        '           read-only · run ได้เสมอ ไม่ error ไม่ block'
      ] },
      result: { title: 'ใครโผล่ในรายงาน', head: ['WHT', 'VAT36', 'ผล'], rows: [
        ['มี', 'มี', 'โผล่ครบทุก column'],
        ['มี', 'ไม่มี', 'โผล่ · ฝั่ง VAT36 ว่างโดย design (TC-008)'],
        ['ไม่มี', 'มี', 'ไม่โผล่เลย (TC-009)']
      ], note: 'chain กระทบแค่ 2 column: Doc WHT FX Adj (ENH-2) และ VAT36 Doc No. (ENH-3)' }
    },
    {
      id: 'twofx', name: 'สอง FX columns',
      blurb: 'Fx on TaxPmt = KURSF@T (ภงด.54) · Fx on posting date = TCURR@T-1 (ภพ.36) · ห้ามปน',
      token: { part: 'doc', label: 'จ่าย 02.08', opt: { state: 'posted' } },
      camera: { yaw: .4 },
      steps: [
        { at: 'pay', act: 'clear', level: 1, code: [1, 1], say: 'จ่ายอาทิตย์ 02.08 · post เข้า GL ใช้ rate M @ T (หลักบัญชี)' },
        { at: 'rate', act: 'convert', level: 1, code: [2, 3], say: 'OB08 / TCURR valid-from: ล่าสุดที่ ≤ วัน posting → 32.57230 ของศุกร์ 31.07' },
        { at: 'rate', act: 'adjust2', level: 1, code: [4, 4], say: 'เกณฑ์สรรพากรใช้ BOT วันทำการก่อนหน้า (T-1 ≈ เลน B)' },
        { at: 'rep', act: 'select1', level: 4, code: [5, 5], say: 'Fx on TaxPmt (step 22) = BKPF-KURSF จาก payment doc · วัน T' },
        { at: 'fx', act: 'weigh', level: 4, code: [6, 7], say: 'Fx on posting date (step 28) = TCURR GDATU = BUDAT−1 · ไม่ใช่วัน posting เอง' }
      ],
      code: { lang: 'config', title: 'สอง FX columns ขนานกัน', lines: [
        'GL post      rate M @ T (หลักบัญชี)',
        'OB08/TCURR   valid-from · ล่าสุดที่ <= วัน posting',
        '             จ่ายอาทิตย์ 02.08 -> 32.57230 ของศุกร์ 31.07',
        'สรรพากร       BOT วันทำการก่อนหน้า (T-1 ≈ เลน B)',
        'Fx on TaxPmt       step 22 · BKPF-KURSF · T · WHT / ภงด.54',
        'Fx on posting date step 28 · TCURR GDATU = BUDAT-1',
        '                   T-1 · VAT36 / ภพ.36'
      ] },
      result: { title: 'สอง FX columns', head: ['Column', 'Source', 'วันที่', 'Serve'], rows: [
        ['Fx on TaxPmt', 'BKPF-KURSF', 'T', 'WHT / ภงด.54'],
        ['Fx on posting date', 'TCURR GDATU = BUDAT−1', 'T-1', 'VAT36 / ภพ.36']
      ], note: 'ช่องว่าง M@T ↔ B@T-1 คือเหตุผลของ TAX-ENH-2 และของสอง column นี้' }
    },
    {
      id: 'tkt02', name: 'TKT-02 · ขา bank เพี้ยน',
      blurb: 'invoice GBP → payment USD ที่มี WHT line: ขา bank ไม่ได้คูณ rate วันจ่าย',
      token: { part: 'doc', label: '8084322489', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .3, pitch: .55 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 2], say: 'invoice 2004326539 GBP 1,000 · V2 · 24.07 · vendor line 44,060.10 THB' },
        { at: 'pay', act: 'clear', level: 1, code: [3, 3], set: { state: 'posted' }, say: 'payment 8084322489 USD 1,140.19 (85% หลังหัก WHT 15%) · จ่าย 02.08' },
        { at: 'rate', act: 'convert', level: 1, code: [4, 4], say: 'WHT Pay PND54 201.21 → 6,553.86 = 32.5723 rate วันจ่าย · ถูก' },
        { at: 'rate', act: 'adjust1', level: 1, code: [5, 6], set: { state: 'error' }, say: 'Bank A102X003 1,140.19 → 43,679.45 · rate แฝง 38.31 ไม่มีจริงใน TCURR',
          emit: [{ token: 'coin', to: 'acdoca', kind: 'air', label: 'RealizedFX' }] },
        { at: 'ev', act: 'flag', level: 5, code: [7, 8], say: 'root cause ฝั่ง posting ไม่ใช่รายงาน · fix = GL team' }
      ],
      code: { lang: 'posting', title: 'Controlled experiment (02.08)', lines: [
        'invoice 2004326539  GBP 1,000 · V2 · backdate 24.07',
        '        vendor line 44,060.10 THB',
        'payment 8084322489  USD 1,140.19 · จ่าย 02.08',
        'WHT Pay PND54   201.21 USD    6,553.86 THB   32.5723  ถูก',
        'Bank A102X003 1,140.19 USD   43,679.45 THB   38.31    พัง',
        'ที่ถูกต้อง  1,140.19 x 32.5723 ≈ 37,138.6',
        'Acceptance: bank line must use the payment document\'s date',
        'owner      GL team (posting) · ไม่ใช่ RPT-1 (read-only)'
      ] },
      result: { title: 'บรรทัดของ doc 489', head: ['บรรทัด', 'USD', 'THB', 'ตัดสิน'], rows: [
        ['Bank (A102X003)', '1,140.19', '43,679.45', 'พัง'],
        ['Vendor (clear)', '1,341.40', '44,060.10', 'ปกติ'],
        ['WHT Pay PND54', '201.21', '6,553.86', 'ถูก']
      ], note: 'ตัวแปรเดียวที่ต่าง = WHT line: ใบไม่มี WHT ถูก / ใบมี WHT พัง · GL เพี้ยน ≈ 6,540.9 THB' }
    },
    {
      id: 'tc003', name: 'TC-003 · FX blank',
      blurb: 'invoice THB + payment FC → Fx on posting date blank และ VAT36 THB = 0.00',
      token: { part: 'doc', label: '2004322073', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .75 },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'invoice THB doc 2004322073 + payment FC (31.07)' },
        { at: 'enh3', act: 'stamp', level: 2, code: [2, 2], set: { state: 'posted' }, say: 'VAT36 doc 9004322999' },
        { at: 'rep', act: 'select2', level: 4, code: [3, 4], say: 'step 28 SELECT TCURR ทุกกรณี ไม่มี same-currency guard · THB→THB ไม่มี rate' },
        { at: 'fx', act: 'tiltR', level: 4, code: [5, 5], set: { state: 'error' }, say: 'FX on posting date blank · VAT36 THB = FC × 0 = 0.00 · สองอาการ สาเหตุเดียว' },
        { at: 'ev', act: 'inspect', level: 5, code: [6, 7], say: 'Proposed fix: BKPF-WAERS = THB → hard-set 1.00000 · owner = TAX ABAP dev' }
      ],
      code: { lang: 'abap', title: 'TC-003 · FD step 28 case 2', lines: [
        '" invoice THB 2004322073 + payment FC',
        '" VAT36 9004322999 (31.07)',
        'SELECT ... FROM tcurr WHERE gdatu = budat - 1.  " every case',
        '" no rate THB -> THB: rate stays initial',
        '" THB columns = FC x 0 = 0.00',
        'IF bkpf-waers = \'THB\'.  rate = \'1.00000\'.   " proposed fix',
        'ELSE.  " TCURR fetch  ENDIF.'
      ] },
      result: { title: 'Expected หลัง fix', head: ['Column', 'ตอนนี้', 'หลัง fix'], rows: [
        ['FX on posting date', 'blank', '1.00000'],
        ['VAT36 (THB)', '0.00', 'ยอด DC ตรง ๆ']
      ], note: 'แยก ticket จาก TKT-02 เด็ดขาด: report logic vs GL posting' }
    },
    {
      id: 'tc009', name: 'TC-009 · VAT36 ไม่มี WHT',
      blurb: 'Negative test: มี VAT36 แต่ไม่มี WHT → ต้องไม่โผล่ในรายงาน',
      token: { part: 'doc', label: 'Set H', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .45, at: ['inv', 'pay', 'rate', 'enh2', 'enh3', 'augbl', 'acdoca'] },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'Set H: invoice THB มี VAT36 แต่ไม่มี WHT' },
        { at: 'pay', act: 'clear', level: 1, code: [2, 2], set: { state: 'posted' }, say: 'payment THB · ไม่มีบรรทัด KTOSL = WIT' },
        { at: 'enh3', act: 'stamp', level: 2, code: [3, 3], say: 'run ZTAXA_R02 แล้ว · VAT36 เป็นแค่ผู้โดยสาร' },
        { at: 'augbl', act: 'miss', level: 3, code: [4, 5], set: { state: 'error' }, say: 'ไม่มีเส้น WHT ให้เกาะ → แถวนี้ต้องไม่โผล่ (TC-009)' }
      ],
      code: { lang: 'text', title: 'Set H · TC-009', lines: [
        'invoice  THB · VAT36 ✓ · WHT ✗',
        'payment  THB · no KTOSL = WIT line',
        'ZTAXA_R02 run แล้วต้องยังไม่โผล่',
        'anchor   ACDOCA KTOSL = WIT · VAT36 = ผู้โดยสาร',
        'expected ไม่โผล่ (negative)'
      ] },
      result: { title: 'Doc sets (บางส่วน)', head: ['Set', 'TC', 'WHT / VAT36', 'บทบาท'], rows: [
        ['E', 'TC-008', '✓ / ✗', 'PND54 ไม่มี VAT36'],
        ['H', 'TC-009', '✗ / ✓', 'Negative · ต้องไม่โผล่']
      ], note: 'มี VAT36 ไม่มี WHT → ไม่โผล่เลย = สาระ TC-009' }
    }
  ]
});
