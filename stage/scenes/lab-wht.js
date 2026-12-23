/* Scenario stage · fi-tax-lab/wht.html · worlds "taxline" + "ledger", movers kit.
   The Extended WHT engine as an L: the back row runs config, invoice, payment, FX
   adjustment and the one report program; arms turn the corner to the forms printer and
   the recon balance; the front belt ends at the RD gateway. A mobile robot takes the
   e-WHT branch to the bank. Hub: WITH_ITEM. Every code, account, amount and document
   number below is printed on the page; nothing is added. */
CKStage.define('lab-wht', {
  world: ['taxline', 'ledger'],
  hub: 'wit',
  tags: 'W',
  levels: ['Config', 'Invoice', 'Payment', 'Output group', 'Recon', 'RD'],
  camera: { yaw: .62, pitch: .56, phone: { pitch: .62 } },
  stations: [
    { id: 'cfg', part: 'drum', at: [-5.2, -2.4], opt: { label: 'T059P', steps: 5, ring: 3 }, label: 'WHT type/code', sub: 'T059P · T059Z · LFBW',
      about: 'WHT type = เมื่อไร/อย่างไร (invoice หรือ payment) · WHT code = อัตรา + ประเภทเงินได้ · recipient type = จ่ายให้ใคร → แบบไหน' },
    { id: 'inv', part: 'press', at: [-2.6, -2.4], opt: { label: 'FB60', head: 'FB60' }, label: 'Invoice', sub: 'FB60 / MIRO',
      about: 'Type ที่หักตอนจ่าย: ที่ invoice WITH_ITEM มี type/code/base แต่ amount 0 · amount อยู่บนเอกสาร payment' },
    { id: 'pay', part: 'clamp', at: [0, -2.4], opt: { label: 'F110' }, label: 'Payment', sub: 'F110 / F-53 · KTOSL WIT',
      about: 'บรรทัด GL ของ WHT มี KTOSL = WIT · บัญชี WHT payable ตั้งที่ OBWW (+ gross-up offsetting account)' },
    { id: 'fx', part: 'rollers', at: [2.6, -2.4], opt: { label: 'ZTAXA_R03', names: ['LC1', 'LC2', 'LC3'] }, label: 'FX adjustment', sub: 'TAX-ENH-2 · doc SW',
      about: 'batch ปรับ WHT ให้ตรงวันจ่าย · G/L A212X021 · doc type SW · Test run ไม่ post เอกสารจริง' },
    { id: 'rep', part: 'gearbox', at: [5.2, -2.4], opt: { label: 'ZTAXB_R01', outputs: 3 }, label: 'ZTAXB_R01', sub: 'Generic WHT Reporting',
      about: 'selection screen เดียว · output group ตัดสินว่าออกอะไร: AP1 50 ทวิ · R03 ใบแนบ · E01–E04 text file' },
    { id: 'form', part: 'printer', at: [5.2, 0.1], rot: -Math.PI / 2, opt: { label: 'FRM-3' }, label: '50 ทวิ · ใบแนบ', sub: 'AP1 FRM-3 · R03 FRM-1',
      about: 'AP1 = 50 ทวิ + แบบ PND54 (FRM-3) · R03 = ใบแนบ PND3 / 53 / 54 (FRM-1) · ไม่ใช่ DRC' },
    { id: 'gl', part: 'balance', at: [5.2, 2.75], flip: true, opt: { label: 'A212X021' }, label: 'GL recon', sub: 'WHT payable GL credit',
      about: 'ยอดต้องผูกกัน: 50 ทวิ = ใบแนบ = text file = RPT-7 = WHT payable GL credit = ยอดนำส่ง' },
    { id: 'rd', part: 'slot', at: [2.4, 2.75], flip: true, opt: { label: 'RD', sign: 'E-FILE' }, label: 'ยื่น RD', sub: 'paper / e-filing',
      about: 'บริษัทยื่นแบบภายในวันที่ 7 / e-filing 15 · เดือนถัดไปตอนนำส่ง: Dr WHT payable / Cr Bank (RD)' },
    { id: 'bank', part: 'slot', at: [-1.8, 2.6], opt: { label: 'A212X022', sign: 'E-WHT' }, label: 'e-WHT · ธนาคาร', sub: 'BOT T-2 · ภายใน 4 วัน',
      about: 'ธนาคารหักและนำส่ง RD ภายใน 4 วัน · ธนาคารเป็นผู้ออกหลักฐาน → ไม่ generate 50 ทวิ ผ่าน DRC' },
    { id: 'wit', part: 'ledger:table', at: [-4.6, 1.2], opt: { name: 'WITH_ITEM', rows: 6, row: 4 }, label: 'WITH_ITEM', sub: 'BUKRS GJAHR BELNR BUZEI WITHT',
      about: 'amounts WT_QSSHB / WT_QBSHB (doc ccy) · WT_QSSHH / WT_QBSHH (LC1) · WT_WITHCD · CTNUMBER' }
  ],
  tracks: [
    { id: 'row', kind: 'belt', via: ['cfg', 'inv', 'pay', 'fx', 'rep'] },
    { id: 'turn', kind: 'arm', via: ['rep', 'form'], opt: { side: -1, grip: .44 } },
    { id: 'drop', kind: 'arm', via: ['form', 'gl'], opt: { base: [5.95, 1.4], grip: .44 } },
    { id: 'front', kind: 'belt', via: ['gl', 'rd'] },
    { id: 'ewht', kind: 'amr', via: ['pay', 'bank'] }
  ],
  scenarios: [
    {
      id: 'pnd53', name: 'PND53 3% · paper',
      blurb: 'Invoice 100,000 + VAT 7,000 · หัก 3% ตอนจ่าย · ออก 50 ทวิ แล้วยื่น RD',
      token: { part: 'doc', label: 'FB60 · 100,000', opt: { state: 'open' } },
      steps: [
        { at: 'cfg', act: 'select3', level: 0, code: [1, 2], say: 'Type หักตอนจ่าย · recipient type 53 อยู่ที่ LFBW · code PND53 (4A–4F)' },
        { at: 'inv', act: 'stamp', level: 1, code: [3, 5], say: 'FB60: Dr Expense 100,000 + VAT 7,000 · WITH_ITEM มี base แต่ amount 0' },
        { at: 'pay', act: 'clear', level: 2, code: [6, 8], set: { state: 'posted' }, say: 'F110: Dr Vendor 107,000 · Cr Bank 104,000 · WHT payable 3,000 (WIT)',
          emit: [{ token: 'taxline', to: 'wit', kind: 'air', label: 'WIT 3,000' }] },
        { at: 'rep', act: 'select1', level: 3, code: [11, 11], say: 'ZTAXB_R01 หนึ่งจอเลือก · output group AP1 → 50 ทวิ (FRM-3)' },
        { at: 'form', act: 'print', level: 3, code: [11, 12], say: 'FRM-3 พิมพ์ 50 ทวิ ให้ vendor · “วันที่จ่าย” = วันจ่าย / clearing' },
        { at: 'gl', act: 'weigh', level: 4, code: [13, 13], say: '50 ทวิ = ใบแนบ = text file = RPT-7 = WHT payable GL credit' },
        { at: 'rd', act: 'accept', level: 5, code: [9, 10], set: { state: 'cleared' }, say: 'นำส่ง: Dr WHT payable 3,000 / Cr Bank 3,000 · ยื่นภายในวันที่ 7 (e-filing 15)' }
      ],
      code: { lang: 'posting', title: 'Posting chain · THB · PND53 3%', lines: [
        'BP / LFBW  type หักตอนจ่าย · recipient type 53',
        'AP invoice tab WHT  code ตระกูล PND53 4A–4F',
        'Invoice (FB60 / MIRO)',
        '  Dr Expense 100,000 + Input VAT 7,000   Cr Vendor 107,000',
        '  WITH_ITEM: type / code / base · amount 0',
        'Payment (F110 / F-53)',
        '  Dr Vendor 107,000',
        '  Cr Bank 104,000 · Cr WHT payable 3,000 (WIT)',
        'Remittance',
        '  Dr WHT payable 3,000   Cr Bank 3,000',
        'ZTAXB_R01  output group AP1 -> 50 ทวิ (FRM-3)',
        '  "วันที่จ่าย" บน 50 ทวิ = วันจ่าย / clearing',
        'recon  50 ทวิ = ใบแนบ = text file = RPT-7 = GL credit'
      ] },
      result: { title: 'Posting chain · THB', head: ['Doc', 'Debit', 'Credit'], rows: [
        ['Invoice', 'Expense 100,000 + VAT 7,000', 'Vendor 107,000'],
        ['Payment', 'Vendor 107,000', 'Bank 104,000 · WHT 3,000'],
        ['Remittance', 'WHT payable 3,000', 'Bank 3,000']
      ], note: 'WHT base ไม่รวม VAT · ยอดต้องผูกกัน: 50 ทวิ = ใบแนบ = GL credit = ยอดนำส่ง' }
    },
    {
      id: 'grossup', name: 'Gross-up (true) · G / H',
      blurb: 'Invoice 100, WHT 3% · บริษัทรับภาระ WHT แทน vendor · vendor ได้รับ 100',
      token: { part: 'doc', label: 'Invoice 100', opt: { state: 'open' } },
      camera: { at: ['cfg', 'inv', 'pay', 'fx', 'rep', 'form', 'gl'], yaw: .5 },
      steps: [
        { at: 'cfg', act: 'select5', level: 0, code: [1, 2], say: 'Code ตระกูล G / H = gross-up (true) · posting indicator “Deducted & Gross Up”' },
        { at: 'inv', act: 'stamp', level: 1, code: [3, 3], say: 'Invoice 100 · WHT base ไม่รวม VAT' },
        { at: 'pay', act: 'clear', level: 2, code: [4, 6], set: { state: 'posted' }, say: 'WHT = 100 × 3/(100 − 3) = 3.09 · vendor ได้รับ 100 เต็ม',
          emit: [{ token: 'taxline', to: 'wit', kind: 'air', label: 'WHT 3.09' }] },
        { at: 'gl', act: 'weigh', level: 4, code: [7, 9], say: 'เกิดขา Dr WHT expense · GRU = gross-up offsetting entry · WIT = WHT payable' }
      ],
      code: { lang: 'posting', title: 'Gross-up · invoice 100 · WHT 3%', lines: [
        'Normal            code A / D   100 x 3%         = 3.00',
        'Gross-up one cycle code I / J  100 x 3/100      = 3.00',
        'Gross-up (true)   code G / H',
        '  WHT = 100 x 3/(100 - 3) = 3.09   ปัดเศษ 2 ตำแหน่ง',
        '  vendor ได้รับ 100',
        '  Dr Vendor 100 · Dr WHT expense   Cr Bank 100 · Cr WHT payable',
        'OBWW  WIT = WHT payable',
        '      GRU = gross-up offsetting entry',
        'ไทย PND1/1A ใช้ GA/G1 · PND3/53 ใช้ GB–GE, G2–G5'
      ] },
      result: { title: 'Normal vs gross-up', head: ['', 'WHT', 'Vendor ได้รับ'], rows: [
        ['Normal · A / D', '3.00', '97'],
        ['One cycle · I / J', '3.00', '100'],
        ['Gross-up (true) · G / H', '3.09', '100']
      ], note: 'Gross-up = บริษัทรับภาระ WHT แทน vendor → เกิดขา Dr WHT expense' }
    },
    {
      id: 'ewht', name: 'e-WHT · ธนาคารนำส่ง',
      blurb: 'ธนาคารหักและนำส่ง RD ภายใน 4 วัน · ธนาคารออกหลักฐาน ไม่มี 50 ทวิ',
      token: { part: 'doc', label: 'e-WHT', opt: { state: 'open' } },
      camera: { at: ['cfg', 'inv', 'pay', 'bank', 'wit'], yaw: .78 },
      steps: [
        { at: 'cfg', act: 'select2', level: 0, code: [1, 2], say: 'e-WHT = type แยก · ไม่มี certificate numbering' },
        { at: 'inv', act: 'stamp', level: 1, code: [3, 3], say: 'Invoice เหมือน paper · WITH_ITEM มี type / code / base, amount 0' },
        { at: 'pay', act: 'clear', level: 2, code: [4, 5], set: { state: 'posted' }, say: 'WHT / e-WHT ใน payment file ผ่าน DMEE · บัญชี A212X022 e-WHT pay',
          emit: [{ token: 'taxline', to: 'wit', kind: 'air', label: 'A212X022' }] },
        { at: 'bank', act: 'accept', level: 5, code: [6, 8], set: { state: 'cleared' }, say: 'ธนาคารหักและนำส่ง RD ภายใน 4 วัน · FX ใช้ BOT rate T-2' }
      ],
      code: { lang: 'text', title: 'Paper WHT vs e-WHT', lines: [
        'type    e-WHT = type แยก · ไม่มี certificate numbering',
        'BP      implement ตาม bank readiness',
        'invoice WITH_ITEM: type / code / base · amount 0',
        'payment WHT / e-WHT ใน payment file ผ่าน DMEE',
        'account A212X022 e-WHT pay (PND3 & 53)',
        'remit   ธนาคารหักและนำส่ง RD ภายใน 4 วัน',
        'FX      BOT T-2 (2 วันทำการก่อนนำส่ง)',
        'proof   ธนาคารออกให้ · ไม่ generate 50 ทวิ ผ่าน DRC'
      ] },
      result: { title: 'Paper vs e-WHT', head: ['', 'Paper WHT', 'e-WHT'], rows: [
        ['ใครนำส่ง RD', 'บริษัท', 'ธนาคาร ภายใน 4 วัน'],
        ['หลักฐาน', '50 ทวิ จาก FRM-3', 'ธนาคารออกให้'],
        ['FX date', 'BOT T-1', 'BOT T-2'],
        ['บัญชี', 'A212X021', 'A212X022']
      ], note: 'Paper WHT กับ e-WHT ใช้บัญชี WHT แยกกัน · กระทบยอด / นำส่งให้ถูกสาย' }
    },
    {
      id: 'fx', name: 'FX adj · จ่ายวันจันทร์',
      blurb: 'GL post ด้วย rate M @ T แต่สรรพากรใช้ BOT ของวันทำการก่อนหน้า: ENH-2 ปิดช่องว่าง',
      token: { part: 'doc', label: 'Payment · Mon', opt: { state: 'posted' } },
      camera: { at: ['pay', 'fx', 'rep', 'form', 'gl', 'wit'], yaw: .5 },
      steps: [
        { at: 'pay', act: 'clear', level: 2, code: [1, 2], say: 'GL post ด้วย rate M @ T · เกณฑ์สรรพากรใช้ BOT ของวันทำการก่อนหน้า' },
        { at: 'fx', act: 'convert', level: 2, code: [3, 6], say: 'ZTAXA_R03 batch ตามวันจ่าย · จ่ายวันจันทร์ → rate วันศุกร์ (paper T-1)' },
        { at: 'fx', act: 'adjust3', level: 2, code: [7, 8], say: 'เอกสาร FC ในบริษัทไทย → update ครบ LC1, LC2, LC3',
          emit: [{ token: 'coin', to: 'wit', kind: 'air', label: 'SW · A212X021' }] },
        { at: 'gl', act: 'weigh', level: 4, code: [9, 11], set: { state: 'cleared' }, say: 'ผ่าน = สถานะเขียว + เลขเอกสารปรับ · doc SW · G/L A212X021' }
      ],
      code: { lang: 'config', title: 'TAX-ENH-2 · ZTAXA_R03', lines: [
        'GL post      rate M @ T (หลักบัญชี)',
        'สรรพากร       BOT ของวันทำการก่อนหน้า',
        'FX date      TH paper = T-1 · TH e-WHT = T-2',
        '             MY = posting date (T)',
        'Condition    Posting Date',
        'เสาร์–อาทิตย์   ไม่มี rate -> ใช้ rate ล่าสุด (จันทร์ -> ศุกร์)',
        'FC doc ใน TH  update ครบ LC1, LC2, LC3',
        'WHT payable ใน LC3 ต่าง rate ตาม segment',
        'selection    doc type SW · G/L A212X021',
        'Test run     ไม่ post เอกสารจริง',
        'Reversal     คืนค่า WITH_ITEM เดิมครบ LC1/LC2/LC3'
      ] },
      result: { title: 'FX date rules', head: ['กรณี', 'Rate ที่ใช้'], rows: [
        ['TH paper', 'BOT T-1'],
        ['TH e-WHT', 'BOT T-2'],
        ['MY', 'posting date (T)'],
        ['จ่ายวันจันทร์', 'rate วันศุกร์']
      ], note: 'ช่องว่างระหว่าง rate บัญชีกับเกณฑ์สรรพากรคือเหตุผลของ ENH-2' }
    },
    {
      id: 'glenh1', name: 'WITH_ITEM ≠ GL',
      blurb: 'GL-ENH-1: WITH_ITEM ไม่ถูก update ด้วยยอด WHT ของ GL ตอน post',
      token: { part: 'doc', label: '8084322568', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { yaw: .4, pitch: .6 },
      steps: [
        { at: 'pay', act: 'clear', level: 2, code: [1, 2], say: 'Doc 8084322568 post · GL 38,108.97 / 5,716.35' },
        { at: 'rep', act: 'select2', level: 3, code: [3, 4], say: 'ZTAXB_R01 output group R03 · RPT-1 และ FRM-1 อ่าน WITH_ITEM' },
        { at: 'form', act: 'jam', level: 3, code: [5, 5], say: 'WITH_ITEM ไม่ถูก update ด้วยยอด WHT ของ GL: aux 38,000.70 / 5,700.11' },
        { at: 'gl', act: 'tiltR', level: 4, code: [6, 7], set: { state: 'error' }, say: 'ใบแนบ ≠ GL · adj 8084322578 · routed ให้ ENH-2 owner / GL' }
      ],
      code: { lang: 'text', title: 'Issue GL-ENH-1', lines: [
        'doc      8084322568',
        'GL       38,108.97 / 5,716.35',
        'ZTAXB_R01 output group R03 -> RPT-1 (recon) · FRM-1 (ใบแนบ)',
        'both read WITH_ITEM',
        'aux      38,000.70 / 5,700.11   (WITH_ITEM)',
        'adj      8084322578',
        'กระทบ RPT-1 และ FRM-1 ที่อ่าน WITH_ITEM'
      ] },
      result: { title: 'WITH_ITEM vs GL', head: ['Source', 'ยอด'], rows: [
        ['GL', '38,108.97 / 5,716.35'],
        ['WITH_ITEM (aux)', '38,000.70 / 5,700.11'],
        ['adj', '8084322578']
      ], note: 'GL-ENH-1 กระทบ RPT-1 และ FRM-1 ที่อ่าน WITH_ITEM · routed ให้ ENH-2 owner / GL' }
    }
  ]
});
