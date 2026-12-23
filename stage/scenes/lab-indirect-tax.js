/* Scenario stage · fi-tax-lab/indirect-tax.html · worlds "taxline" + "ledger", movers kit.
   Two lanes that merge, then fork: purchase (FB60) and sales (FB70) invoices turn onto
   one spine (tax code, account key, BSET), and two arms hand the row on to the deferred
   transfer and the VAT36 liability, which run back toward the report and the P.P.36
   form. Hub: BSET. Every code, account, document and figure below is on the page. */
CKStage.define('lab-indirect-tax', {
  world: ['taxline', 'ledger'],
  hub: 'bset',
  tags: 'V',
  levels: ['Invoice', 'Tax code', 'Account key', 'BSET', 'Report', 'Filing'],
  camera: { yaw: .55, pitch: .56, phone: { pitch: .62 } },
  stations: [
    { id: 'inA', part: 'press', at: [-5.0, -2.2], opt: { label: 'FB60', head: 'FB60' }, label: 'ซื้อ · Purchase', sub: 'MIRO / FB60 · KTOSL VST',
      about: 'VAT คิดตอน invoice เสมอ (MIRO / billing / FB60 / FB70) · ไม่เคยเกิดตอน GR, SES หรือ goods issue' },
    { id: 'inB', part: 'press', at: [-5.0, 2.2], opt: { label: 'FB70', head: 'FB70' }, label: 'ขาย · Sales', sub: 'billing / FB70 · KTOSL MWS',
      about: 'Tax code มาจาก PO item (MIRO) · user กรอก (FB60/FB70) · SD condition MWST (VK11) ตาม customer + material tax classification' },
    { id: 'code', part: 'gears', at: [-1.4, 0], opt: { label: 'FTXP' }, label: 'Tax code', sub: 'TAXTH · FTXP',
      about: 'Company code → T001-LAND1 → Tax procedure TAXTH → Tax code (FTXP) → Condition + rate · Tax codes เป็นของประเทศ ไม่ใช่ของ company code' },
    { id: 'key', part: 'splitter', at: [1.0, 0], opt: { label: 'OB40', lanes: 3, lane: 2 }, label: 'Account key', sub: 'OB40 / T030K',
      about: 'VST input (เคลมได้) · NVV non-deductible · MWS output · บัญชีภาษีไม่ได้ตั้งที่ OBYC' },
    { id: 'bset', part: 'ledger:table', at: [3.4, 0], opt: { name: 'BSET', rows: 6, row: 3 }, label: 'BSET', sub: 'MWSKZ · KTOSL · HWBAS/HWSTE',
      about: 'หนึ่งแถวต่อหนึ่ง tax code ต่อเอกสาร แล้วรายงาน VAT ทุกตัวก็แค่อ่าน BSET' },
    { id: 'xfer', part: 'clamp', at: [4.8, -2.4], flip: true, opt: { label: 'ZTAXA_R09' }, label: 'ENH-8 transfer', sub: 'TAX-ENH-8 · doc ST',
      about: 'โอน deferred input VAT (D*) เป็น input ปกติเมื่อจ่ายเงิน · aging = TAX-RPT-10' },
    { id: 'rep', part: 'gearbox', at: [2.2, -2.4], flip: true, opt: { label: 'ZTAXB_R04', outputs: 2 }, label: 'RPT-6 · ภ.พ.30', sub: 'ZTAXB_R04 · doc SO',
      about: 'VAT report + net VAT clearing (doc SO) · ภ.พ.30: DRC ใช้สร้าง text file เท่านั้น · reconcile ด้วย TAX-RPT-11' },
    { id: 'v36', part: 'clamp', at: [4.8, 2.4], flip: true, opt: { label: 'ZTAXA_R02' }, label: 'ENH-3 · VAT36', sub: 'TAX-ENH-3 · doc SA',
      about: 'After month-end: สร้าง VAT36 liability จาก payment docs · อย่าสลับกับ ZTAXA_R03 = TAX-ENH-2 (WHT FX, doc SW)' },
    { id: 'pp36', part: 'printer', at: [2.2, 2.4], flip: true, opt: { label: 'FRM-6' }, label: 'ภ.พ.36', sub: 'TAX-FRM-6 · P.P.36',
      about: 'ยื่น ภ.พ.36 (+ ภ.ง.ด.54) แล้วเคลม input ใน ภ.พ.30 งวดถัดไป · recon PND54 ↔ VAT36 ใน TAX-RPT-1' }
  ],
  tracks: [
    { id: 'buy', kind: 'belt', via: ['inA', [-3.2, -2.2], [-3.2, 0], 'code'] },
    { id: 'sell', kind: 'belt', via: ['inB', [-3.2, 2.2], [-3.2, 0], 'code'] },
    { id: 'spine', kind: 'belt', via: ['code', 'key', 'bset'] },
    { id: 'up', kind: 'arm', via: ['bset', 'xfer'], opt: { side: -1, grip: .44 } },
    { id: 'down', kind: 'arm', via: ['bset', 'v36'], opt: { side: 1, grip: .44 } },
    { id: 'back1', kind: 'belt', via: ['xfer', 'rep'] },
    { id: 'back2', kind: 'belt', via: ['v36', 'pp36'] }
  ],
  scenarios: [
    {
      id: 'i1', name: 'Input VAT · I1 7%',
      blurb: 'ภาษีซื้อ = Dr · สินทรัพย์รอเครดิตกับภาษีขาย · ทุกอย่างไหลจาก tax code',
      token: { part: 'doc', label: 'FB60 · I1', opt: { state: 'open' } },
      steps: [
        { at: 'inA', act: 'stamp', level: 0, code: [1, 1], say: 'VAT คิดตอน invoice (MIRO / FB60) · ไม่เคยเกิดตอน GR หรือ SES' },
        { at: 'code', act: 'run', level: 1, code: [2, 3], say: 'CoCd → T001-LAND1 → TAXTH · FTXP I1 = Input VAT 7% เคลมได้' },
        { at: 'key', act: 'route1', level: 2, code: [4, 4], say: 'I1 → account key VST → OB40 → A149X017 Input tax' },
        { at: 'bset', act: 'write', level: 3, code: [5, 6], set: { state: 'posted' }, say: 'BSET หนึ่งแถวต่อ tax code ต่อเอกสาร: MWSKZ I1 · KTOSL VST' },
        { at: 'rep', act: 'select1', level: 4, code: [7, 8], say: 'RPT-6 ZTAXB_R04 อ่าน BSET · VAT report + net VAT clearing (doc SO)' },
        { at: 'rep', act: 'run1', level: 5, code: [9, 9], say: 'ภ.พ.30: Output VAT − Input VAT = ภาษีที่ต้องชำระ · ยอดในแบบ = ยอดใน GL' }
      ],
      code: { lang: 'config', title: 'Tax code chain · I1', lines: [
        'MIRO / FB60   VAT คิดตอน invoice เสมอ',
        'T001-LAND1    TH -> T005-KALSM = TAXTH',
        'FTXP  I1      Input VAT 7% · เคลมได้',
        'OB40  VST     -> A149X017 Input tax',
        'BSET  MWSKZ I1 · KTOSL VST · KBETR (rate)',
        '      HWBAS/HWSTE (LC1) · H2BAS/H2STE (LC2) · H3BAS/H3STE (LC3)',
        'RPT-6 ZTAXB_R04  VAT report + net VAT clearing',
        '      doc SO',
        'ภ.พ.30  Output VAT - Input VAT = ภาษีที่ต้องชำระ'
      ] },
      result: { title: 'Input vs Output', head: ['', 'KTOSL', 'ด้าน', 'GL'], rows: [
        ['Input VAT · I1', 'VST', 'Dr', 'A149X017'],
        ['Output VAT · O1', 'MWS', 'Cr', 'A212X020']
      ], note: 'ภ.พ.30: Output VAT − Input VAT = ภาษีที่ต้องชำระ (หรือขอคืน / ยกไป) · ยอดในแบบต้อง = ยอดใน GL' }
    },
    {
      id: 'o1', name: 'Output VAT · O1',
      blurb: 'ภาษีขาย = Cr · หนี้สินที่ต้องนำส่งในงวด · code มาจาก SD condition MWST',
      token: { part: 'doc', label: '3364322004', opt: { state: 'open' } },
      steps: [
        { at: 'inB', act: 'stamp', level: 0, code: [1, 1], say: 'Billing / FB70 · tax code จาก SD condition MWST (VK11)' },
        { at: 'code', act: 'run', level: 1, code: [2, 2], say: 'O1 = Output VAT 7% · account key MWS' },
        { at: 'key', act: 'route3', level: 2, code: [3, 3], say: 'MWS → OB40 → A212X020 Output tax' },
        { at: 'bset', act: 'write', level: 3, code: [4, 5], set: { state: 'posted' }, say: 'ตรวจเร็ว: 2,157.55 ÷ 30,822.09 = 7.00% → code ถูก' },
        { at: 'rep', act: 'select1', level: 4, code: [6, 6], say: 'ภาษีขาย → RPT-6 → ภ.พ.30 text file (DRC)' }
      ],
      code: { lang: 'config', title: 'Tax code chain · O1', lines: [
        'VK11  MWST   customer + material tax classification',
        'FTXP  O1     Output VAT 7%',
        'OB40  MWS    -> A212X020 Output tax',
        'doc 3364322004  tax 2,157.55  base 30,822.09',
        '      2,157.55 / 30,822.09 = 7.00%  -> code ถูก',
        'RPT-6 VAT report -> net VAT clearing (SO) -> ภ.พ.30'
      ] },
      result: { title: 'ตรวจเร็ว: tax ÷ base', head: ['Doc', 'Base', 'Tax', 'Rate'], rows: [
        ['3364322004', '30,822.09', '2,157.55', '7.00%']
      ], note: 'Output VAT = Cr · หนี้สินที่ต้องนำส่งในงวด' }
    },
    {
      id: 'd1', name: 'Deferred input · D1',
      blurb: 'ค่าบริการ: input VAT ยังเคลมไม่ได้จนกว่าจะจ่าย แล้ว TAX-ENH-8 โอนเป็น input ปกติ',
      token: { part: 'doc', label: 'FB60 · D1', opt: { state: 'open' } },
      camera: { yaw: .35 },
      steps: [
        { at: 'inA', act: 'stamp', level: 0, code: [1, 1], say: 'Invoice ค่าบริการด้วย D1 = deferred input 7%' },
        { at: 'code', act: 'run', level: 1, code: [2, 2], say: 'D1 ยังเคลมไม่ได้จนกว่าจะจ่าย' },
        { at: 'bset', act: 'write', level: 3, code: [3, 3], set: { state: 'parked' }, say: 'BSET เก็บ deferred input ไว้ · aging deferred input = TAX-RPT-10' },
        { at: 'xfer', act: 'clear', level: 3, code: [4, 5], set: { state: 'posted' }, say: 'จ่ายเงิน → TAX-ENH-8 (ZTAXA_R09) โอนเป็น input ปกติ · doc ST',
          emit: [{ token: 'taxline', to: 'bset', kind: 'air', label: 'VST' }] },
        { at: 'rep', act: 'select1', level: 4, code: [6, 6], say: 'RPT-6 รวม input ที่โอนแล้ว → net VAT clearing (doc SO) → ภ.พ.30' }
      ],
      code: { lang: 'text', title: 'Deferred VAT → ภ.พ.30', lines: [
        'D1      Deferred input VAT (บริการ) 7%',
        'rule    ยังเคลมไม่ได้จนกว่าจะจ่าย',
        'aging   TAX-RPT-10',
        'TAX-ENH-8  ZTAXA_R09 (manual) · doc ST',
        '        deferred input -> VST ตอนโอน',
        'TAX-RPT-6  ZTAXB_R04 (manual) · doc SO -> ภ.พ.30'
      ] },
      result: { title: 'Deferred VAT objects', head: ['Object', 'ทำอะไร', 'Doc'], rows: [
        ['TAX-ENH-8', 'โอน deferred input (D*)', 'ST'],
        ['AR-ENH-1', 'โอน deferred output (DB)', 'D2'],
        ['TAX-RPT-6', 'VAT report + net VAT clearing', 'SO']
      ], note: 'Deferred input โอนเป็น input ปกติเมื่อจ่ายเงิน แล้วจึงเคลมใน ภ.พ.30' }
    },
    {
      id: 'v1', name: 'VAT36 · V1 reverse charge',
      blurb: 'ค่าบริการจากผู้ประกอบการต่างประเทศ: self-assess VAT แทน แล้วนำส่งด้วย ภ.พ.36',
      token: { part: 'doc', label: 'FB60 · V1', opt: { state: 'open' } },
      camera: { yaw: .78 },
      steps: [
        { at: 'inA', act: 'stamp', level: 0, code: [1, 2], say: 'Invoice ค่าบริการต่างประเทศ ไม่มี VAT ไทย · post AP ด้วย V1 (FB60)' },
        { at: 'code', act: 'ratio', level: 1, code: [3, 3], say: 'V1 = VAT36 เคลมได้ “ClaimPP36” 7% · ยึด label ในระบบ' },
        { at: 'key', act: 'split', level: 2, code: [4, 5], say: 'คู่ Def Inp VAT (สิทธิ์) + Inp VAT Pay (หน้าที่) → หักล้างเป็นศูนย์',
          emit: [{ token: 'taxline', to: 'bset', kind: 'air', label: 'Def Inp VAT' }, { token: 'taxline', to: 'bset', kind: 'air', label: 'Inp VAT Pay' }] },
        { at: 'bset', act: 'write', level: 3, code: [6, 6], set: { state: 'posted' }, say: 'Payment + WHT 5A/5D → ENH-2 ฝั่ง PND54 (doc SW)' },
        { at: 'v36', act: 'clear', level: 4, code: [7, 8], say: 'After month-end: TAX-ENH-3 (ZTAXA_R02) สร้าง VAT36 liability · doc SA' },
        { at: 'pp36', act: 'print', level: 5, code: [9, 10], set: { state: 'cleared' }, say: 'แบบ ภ.พ.36 = TAX-FRM-6 · เคลม input ใน ภ.พ.30 งวดถัดไป' }
      ],
      code: { lang: 'text', title: 'VAT36 / PND54 · reverse charge', lines: [
        '1 Invoice ค่าบริการต่างประเทศ · ไม่มี VAT ไทย',
        '2 Post AP ด้วย V1/V2 (FB60) · LC1 = B @ doc date -1',
        '  V1 = VAT36 · ClaimPP36 7%',
        '  Def Inp VAT (สิทธิ์) + Inp VAT Pay (หน้าที่)',
        '  -> หักล้างเป็นศูนย์',
        '3 Payment + WHT 5A/5D -> ENH-2 · ZTAXA_R03 · doc SW',
        '4 After month-end · ENH-3 · ZTAXA_R02 · doc SA',
        '  VAT36 suspense A149X019 / A149X018',
        '5 Recon TAX-RPT-1 · RPT-12 · PND54 <-> VAT36',
        '6 ยื่น ภ.พ.36 (+ ภ.ง.ด.54) · แบบ = FRM-6'
      ] },
      result: { title: 'อย่าสลับ', head: ['Program', 'Object', 'Doc'], rows: [
        ['ZTAXA_R02', 'TAX-ENH-3 · VAT36 liability', 'SA'],
        ['ZTAXA_R03', 'TAX-ENH-2 · WHT FX', 'SW']
      ], note: 'นำส่งด้วย ภ.พ.36 แล้วเคลมเป็น input ใน ภ.พ.30 งวดถัดไป · ธุรกรรมเดียวกันมักเกิด WHT ภ.ง.ด.54' }
    },
    {
      id: 'v0', name: 'V0 · 0.00 ที่แยกไม่ออก',
      blurb: 'V0 ไม่ใช่ “ไม่มี VAT36” · ได้ 0.00 แล้วแยกไม่ออกว่าเพราะอัตราหรือ defect',
      token: { part: 'doc', label: 'FB60 · V0', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .45, at: ['inA', 'code', 'key', 'bset'], fit: .95 },
      steps: [
        { at: 'inA', act: 'stamp', level: 0, code: [1, 1], say: 'FB60 ด้วย V0 · ยังเป็น code กลุ่ม VAT36' },
        { at: 'code', act: 'zero', level: 1, code: [2, 2], say: 'V0 = VAT36 อัตรา 0% · gear หมุนแต่ภาษีออก 0.00' },
        { at: 'key', act: 'route2', level: 2, code: [3, 3], say: 'Account key ของ input tax: KDS ว่า NVV แต่ FUT เห็น VST (C5)' },
        { at: 'bset', act: 'miss', level: 3, code: [4, 5], set: { state: 'error' }, say: 'BSET 0.00 · แยกไม่ออกว่าเพราะอัตราหรือ defect → ดู FTXP ก่อนตั้ง expected' }
      ],
      code: { lang: 'text', title: 'VAT36 codes ในระบบ', lines: [
        'TH VAT36 = V0–V6 (claimable / unclaimable x deductible)',
        'V0      VAT36 อัตรา 0% · ไม่ใช่ "ไม่มี VAT36"',
        'key     KDS ว่า NVV แต่ FUT เห็น VST (G2 / C5)',
        'result  0.00 -> เพราะอัตราหรือ defect?',
        'SIT     V3–V6 edge case · อัตราดูที่ FTXP ก่อนตั้ง expected'
      ] },
      result: { title: 'V0 vs V1', head: ['Code', 'อัตรา', 'ผล'], rows: [
        ['V0', '0%', '0.00 (แยกไม่ออก)'],
        ['V1', '7% · ClaimPP36', 'เคลมได้']
      ], note: 'ดู FTXP ก่อนตั้ง expected · 0.00 จาก V0 อาจไม่ใช่ defect' }
    }
  ]
});
