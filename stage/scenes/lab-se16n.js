/* Scenario stage · fi-tax-lab/se16n.html · worlds "ledger" + "taxline", movers kit.
   A cross: the question runs along the middle line into the SE16N console (the hub), arms
   reach to the raw tables behind (WITH_ITEM) and in front (ACDOCA, ledgers 0L / T1 / S1)
   and hand the rows on to the ALV gearbox and the compare balance. Every table, field,
   document, account and amount below is printed on the page; nothing is added. */
CKStage.define('lab-se16n', {
  world: ['ledger', 'taxline'],
  kits: ['movers'],
  hub: 'con',
  tags: 'Q',
  levels: ['Question', 'Selection', 'Raw data', 'ALV', 'Evidence'],
  camera: { yaw: 0.62, pitch: 0.6, fit: 1.05, phone: { yaw: 0.62, pitch: 0.66, fit: 1.02 } },
  stations: [
    { id: 'q', part: 'taxline:desk', at: [-4.8, 0], opt: { label: 'QUESTION' },
      label: 'คำถาม', sub: 'เริ่มจากคำถาม ไม่ใช่ตาราง',
      about: 'รายงานไม่แสดงรายการนี้ · ต้องเตรียมข้อมูลทดสอบ · config ตั้งไว้ว่าอะไร · ทำไมยอดไม่ตรง' },
    { id: 'se11', part: 'ledger:cabinet', at: [-2.4, 0], opt: { name: 'SE11', drawer: 2, drawer2: 7 },
      label: 'SE11', sub: 'field · key · index',
      about: 'SE11 Data Dictionary: field, data type, key, index, check table · F1 → Technical Information บอก Table name + Field name' },
    { id: 'con', part: 'ledger:console', at: [0, 0], opt: { name: 'SE16N', rows: 5 },
      label: 'SE16N', sub: 'General Table Display',
      about: 'อ่านอย่างเดียว = ปลอดภัย · ล้าง Maximum no. of hits · กด Number of Entries ก่อน Execute (F8) · production = read-only' },
    { id: 'wi', part: 'ledger:table', at: [0, -2.3], opt: { name: 'WITH_ITEM', rows: 6, row: 4 },
      label: 'WITH_ITEM', sub: 'WITHT · WT_WITHCD · QSREC',
      about: 'ข้อมูล WHT ทุกอย่าง: type · code · recipient · ฐาน · ภาษี · key BUKRS · BELNR · GJAHR · BUZEI · WITHT' },
    { id: 'acd', part: 'ledger:slabs', at: [0, 2.3], opt: { name: 'ACDOCA', layers: 3, tags: ['0L', 'T1', 'S1'] },
      label: 'ACDOCA', sub: 'RLDNR 0L · T1 · S1',
      about: 'Universal Journal: ต้องมีอย่างน้อย RLDNR + RBUKRS / BUKRS + GJAHR · 0L leading · T1 tax · S1 มาเลเซีย' },
    { id: 'alv', part: 'taxline:gearbox', at: [2.3, 0], opt: { label: 'ALV', outputs: 3 },
      label: 'ALV', sub: 'Sort · Σ Total · Subtotal',
      about: 'Sort ตามคอลัมน์ที่จัดกลุ่ม → Total (Σ) คอลัมน์ตัวเลข → Subtotal ตามคอลัมน์ที่ sort = รายงานกระทบยอดใน 30 วินาที' },
    { id: 'cmp', part: 'taxline:balance', at: [4.7, 0], opt: { label: 'EVIDENCE' },
      label: 'หลักฐาน', sub: 'เทียบกับรายงาน',
      about: 'ไม่ตรง = มีหลักฐานว่าโปรแกรมผิด · ตรง = ปัญหาอยู่ที่อื่น · คำตอบที่มีหลักฐาน ไม่ใช่การเดา' }
  ],
  tracks: [
    { id: 'ask', kind: 'ledger:rail', via: ['q', 'se11', 'con'] },
    { id: 'up', kind: 'arm', via: ['con', 'wi'], opt: { side: -1 } },
    { id: 'upb', kind: 'arm', via: ['wi', 'alv'], opt: { side: -1 } },
    { id: 'dn', kind: 'arm', via: ['con', 'acd'], opt: { side: 1 } },
    { id: 'dnb', kind: 'arm', via: ['acd', 'alv'], opt: { side: 1 } },
    { id: 'out', kind: 'taxline:belt', via: ['alv', 'cmp'] }
  ],
  scenarios: [
    {
      id: 'qsrec', name: '1904322110 หายจาก ภ.ง.ด.3',
      blurb: 'รายงานไม่แสดงเอกสารนี้: เปิด WITH_ITEM ดูข้อมูลดิบแทนการเดา',
      token: { part: 'ledger:row', label: '1904322110', opt: { state: 'open' } },
      camera: { yaw: 0.35, pitch: 0.6, at: ['q', 'se11', 'con', 'wi', 'alv', 'cmp'] },
      steps: [
        { at: 'q', act: 'inspect', level: 0, code: [1, 1], say: 'คำถาม: ทำไมเอกสาร 1904322110 ไม่อยู่ใน ภ.ง.ด.3' },
        { at: 'con', act: 'type', level: 1, code: [2, 3], say: 'SE16N ตาราง WITH_ITEM · BELNR = 1904322110 · GJAHR = ปีของเอกสาร' },
        { at: 'con', act: 'run', level: 2, code: [4, 4], say: 'Execute (F8): ได้แถวของเอกสารใบนี้' },
        { at: 'wi', act: 'read', level: 2, code: [5, 6], say: 'WITHT = 3A แต่ QSREC ว่าง' },
        { at: 'cmp', act: 'tiltR', level: 4, code: [7, 8], set: { state: 'error' }, say: 'รายการจึงไม่เข้าเงื่อนไขของ ภ.ง.ด.3: คำตอบที่มีหลักฐาน ไม่ใช่ “น่าจะเป็น master data”' }
      ],
      code: { lang: 'text', title: 'WITH_ITEM · ทำไมหาย', lines: [
        'Question  report does not show document 1904322110',
        'SE16N  Table WITH_ITEM',
        '       BELNR = 1904322110   GJAHR = <year>',
        'F8     Execute',
        'WITHT      3A    (PND3 range 3A–3F)',
        'QSREC      blank',
        'Answer  QSREC blank -> not in the PND3 condition',
        '        evidence, not "probably master data"'
      ] },
      result: { title: 'WITH_ITEM · 1904322110', head: ['Field', 'Value', 'PND3 needs'], rows: [
        ['WITHT', '3A', '3A–3F'],
        ['QSREC', 'ว่าง', 'recipient type'],
        ['Verdict', 'ไม่เข้าเงื่อนไข', 'data, not program']
      ], note: 'ข้อมูลชุดเดียวกัน แต่ความน่าเชื่อถือคนละระดับ' }
    },
    {
      id: 'subtotal', name: 'Subtotal ต่อ profit center',
      blurb: 'ACDOCA → sort PRCTR → Σ HSL → subtotal: รายงานกระทบยอดของตัวเองใน 30 วินาที',
      token: { part: 'ledger:row', label: 'A213X025', opt: { state: 'open' } },
      camera: { yaw: 0.85, pitch: 0.58, fit: 0.82, at: ['con', 'acd', 'alv', 'cmp'] },
      steps: [
        { at: 'con', act: 'type', level: 1, code: [1, 2], say: 'SE16N ACDOCA · RLDNR = 0L · RBUKRS = TH01 · GJAHR = 2026 · RACCT = A213X025' },
        { at: 'con', act: 'run', level: 2, code: [3, 3], say: 'เริ่มจาก key แล้วค่อยแคบ: query ดี ไม่ทำให้ระบบช้า' },
        { at: 'acd', act: 'read1', level: 2, code: [4, 6], say: 'ได้บรรทัด 1904322110 · 1904322111 · 1904322118 ใน ledger 0L' },
        { at: 'alv', act: 'select2', level: 3, code: [7, 7], say: 'Sort ตาม PRCTR แล้ว Total (Σ) ที่ HSL' },
        { at: 'alv', act: 'run2', level: 3, code: [8, 10], say: 'Subtotal: C_PC11 = 37,500.00 · C_PC12 = 8,000.00 · Total 45,500.00' },
        { at: 'cmp', act: 'weigh', level: 4, code: [11, 11], set: { state: 'hit' }, say: 'เทียบกับคอลัมน์ profit center ใน RPT-3 / RPT-4: ไม่ตรง = มีหลักฐานว่าโปรแกรมผิด' }
      ],
      code: { lang: 'text', title: 'ACDOCA · subtotal', lines: [
        'ACDOCA  RLDNR=0L  RBUKRS=TH01  GJAHR=2026',
        '        RACCT=A213X025',
        'Number of Entries first, then F8',
        'PRCTR   RACCT     BELNR          HSL',
        'C_PC11  A213X025  1904322110  15,000.00',
        'C_PC11  A213X025  1904322111  22,500.00',
        'Sort PRCTR · Total (Σ) HSL',
        '* C_PC11                      37,500.00',
        'C_PC12  A213X025  1904322118   8,000.00',
        '** Total                      45,500.00',
        'Compare with the profit center column of RPT-3 / RPT-4'
      ] },
      result: { title: 'Subtotal ต่อ PRCTR', head: ['PRCTR', 'HSL'], rows: [
        ['C_PC11', '37,500.00'],
        ['C_PC12', '8,000.00'],
        ['Total', '45,500.00']
      ], note: 'ไม่ตรง = มีหลักฐานว่าโปรแกรมผิด · ตรง = ปัญหาอยู่ที่อื่น' }
    },
    {
      id: 'hits', name: 'Maximum no. of hits = 500',
      blurb: 'กรองแล้วไม่เจอ อย่าเพิ่งสรุปว่าไม่มี: มันอาจอยู่แถวที่ 501',
      token: { part: 'ledger:row', label: 'WHT · PC X', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: 0.4, pitch: 0.62, at: ['se11', 'con', 'wi', 'alv'] },
      steps: [
        { at: 'con', act: 'type', level: 1, code: [1, 2], say: 'คำถาม: profit center X มีรายการ WHT ไหม · Maximum no. of hits ยังเป็น 500' },
        { at: 'con', act: 'empty', level: 2, code: [3, 4], set: { state: 'error' }, say: 'กรองแล้วไม่เจอ อาจสรุปว่า “ไม่มี” ทั้งที่มันอยู่ในแถวที่ 501' },
        { at: 'con', act: 'type', level: 1, code: [5, 6], set: { state: 'open' }, say: 'ล้างช่อง Maximum no. of hits แล้วกด Number of Entries เพื่อรู้ยอดจริง' },
        { at: 'con', act: 'run', level: 2, code: [7, 7], say: 'ดึงครบ: เห็น 500 แถวไม่ได้แปลว่ามี 500 รายการ อาจมี 50,000' },
        { at: 'wi', act: 'scan', level: 2, code: [8, 8], set: { state: 'hit' }, say: 'ดูข้อมูลครบทุกแถวก่อนสรุปทุกครั้ง' }
      ],
      code: { lang: 'text', title: 'กับดักอันดับ 1', lines: [
        'Settings  Maximum no. of hits  [ 500 ]   default',
        'Question  does profit center X have WHT items?',
        '500 rows shown  ->  maybe 50,000 in fact',
        'filter finds nothing -> "none"?  it may be row 501',
        'Fix 1  clear Maximum no. of hits',
        'Fix 2  Number of Entries: count without fetching',
        'Runtime > 30 s  ->  add a filter',
        'Conclude only on the full set'
      ] },
      result: { title: 'Settings ก่อน F8', head: ['Field', 'Do'], rows: [
        ['Maximum no. of hits', 'ล้างให้ว่าง'],
        ['Number of entries', 'กดก่อน execute เสมอ'],
        ['Runtime', '> 30 วิ = เพิ่ม filter']
      ], note: 'Default 500 ทำให้สรุปผิดโดยไม่รู้ตัว' }
    },
    {
      id: 'rldnr', name: 'ลืมกรอง RLDNR · ยอดเบิ้ล',
      blurb: 'เอกสารเดียวกันมีบรรทัดในหลาย ledger: ไม่ใส่ RLDNR ยอดจะเบิ้ล 2–3 เท่า',
      token: { part: 'ledger:row', label: 'RLDNR ?', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: 0.9, pitch: 0.56, fit: 0.82, at: ['con', 'acd', 'alv', 'cmp'] },
      steps: [
        { at: 'con', act: 'type', level: 1, code: [1, 1], say: 'SE16N ACDOCA โดยไม่ได้กรอง RLDNR' },
        { at: 'con', act: 'run', level: 2, code: [2, 2], say: 'ได้บรรทัดของเอกสารเดียวกันจากหลาย ledger' },
        { at: 'acd', act: 'fan', level: 2, code: [3, 4], say: '0L leading + T1 tax + S1 มาเลเซีย: บรรทัดเดียวกันซ้ำหลายชั้น' },
        { at: 'alv', act: 'select1', level: 3, code: [5, 5], say: 'Total (Σ) รวมทุก ledger เข้าด้วยกัน' },
        { at: 'cmp', act: 'tiltL', level: 4, code: [6, 7], set: { state: 'error' }, say: 'ยอดในรายงานเบิ้ล 2 เท่า: ข้อสงสัยแรกคือไม่ได้กรอง RLDNR · ใส่ 0L หรือ T1 เสมอ' }
      ],
      code: { lang: 'text', title: 'กับดักที่ 2', lines: [
        'ACDOCA  BUKRS · GJAHR       RLDNR not filtered',
        'F8      lines of one document from several ledgers',
        'RLDNR   0L  leading',
        '        T1  tax        S1  Malaysia',
        'Total (Σ) adds every ledger',
        'Symptom  amount 2–3 times too high',
        'Fix      always put the ledger: 0L or T1'
      ] },
      result: { title: 'ยอดเบิ้ล', head: ['RLDNR', 'Meaning', 'In total?'], rows: [
        ['0L', 'leading', 'yes'],
        ['T1', 'tax', 'yes · ซ้ำ'],
        ['Fix', 'RLDNR = 0L หรือ T1', 'ledger เดียว']
      ], note: 'TAX-FRM-1 ระบุ RLDNR = 0L ในเส้นทางที่หา PRCTR ด้วยเหตุผลเดียวกัน' }
    },
    {
      id: 'perf', name: 'ACDOCA · key ก่อนเสมอ',
      blurb: 'ไม่รู้ว่า field ไหนเป็น key: เปิด SE11 ก่อน แล้วค่อยใส่เงื่อนไขจาก key ลงมา',
      token: { part: 'ledger:key', label: 'RLDNR+BUKRS', opt: {} },
      camera: { yaw: 0.55, pitch: 0.6, at: ['q', 'se11', 'con', 'acd', 'alv'] },
      steps: [
        { at: 'q', act: 'inspect', level: 0, code: [1, 1], say: 'ACDOCA ของบริษัทขนาด Client มีได้หลายร้อยล้านแถว: ห้ามดึงโดยไม่มี filter' },
        { at: 'se11', act: 'seek', level: 1, code: [2, 2], say: 'SE11 → ACDOCA → Display: คอลัมน์ Key คือ primary key' },
        { at: 'se11', act: 'open2', level: 1, code: [3, 3], say: 'กดปุ่ม Indexes ดู secondary index: กรองด้วย key หรือ index = เร็ว' },
        { at: 'con', act: 'type', level: 1, code: [4, 6], say: 'RLDNR=0L + RBUKRS=TH01 + GJAHR=2026 + RACCT=A213X025 · เพิ่ม POPER = 1' },
        { at: 'con', act: 'run', level: 2, code: [7, 7], set: { state: 'hit' }, say: 'Settings → Fields ลดคอลัมน์ · ยิ่งน้อยยิ่งเร็ว' },
        { at: 'acd', act: 'read1', level: 2, code: [8, 8], say: 'อ่านเฉพาะ ledger 0L ของงวด 1: ไม่กระทบ user คนอื่นทั้งระบบ' }
      ],
      code: { lang: 'text', title: 'Performance · เขียนแบบนี้', lines: [
        'ACDOCA · no filter                         never',
        'SE11 -> ACDOCA -> Display  Key column + Indexes',
        'ACDOCA · RACCT = A213X025 only            very slow',
        'ACDOCA · RLDNR=0L + RBUKRS=TH01 + GJAHR=2026',
        '         + RACCT=A213X025                  good',
        '         + POPER = 1                       very good',
        'Settings -> Fields   fewer columns = faster',
        'avoid *123 (no index) · 123* uses the index'
      ] },
      result: { title: 'เขียนแบบนี้ ผลลัพธ์', head: ['Selection', 'Result'], rows: [
        ['ไม่มี filter', '❌ ดึงทั้งตาราง'],
        ['RACCT อย่างเดียว', '❌ ช้ามาก'],
        ['RLDNR + RBUKRS + GJAHR + RACCT', '✅ ดี'],
        ['+ POPER = 1', '✅✅ ดีมาก']
      ], note: 'เริ่มจาก key แล้วค่อยแคบ: อย่าให้ระบบช้าเพราะ query ของคุณ' }
    }
  ]
});
