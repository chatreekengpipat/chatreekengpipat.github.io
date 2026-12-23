/* Scenario stage · fi-tax-lab/glossary.html · worlds "ledger" + "taxline", movers kit.
   A Y: the search line (search box, category chips, the term list) forks by two arms. The
   back branch is the list view (TODO check, link to a Lab page), the front branch is the
   flashcard view (flip, next card). The hub is the glossary bank the page loads. Every term,
   definition, count and label below is printed on the page; nothing is added. */
CKStage.define('lab-glossary', {
  world: ['ledger', 'taxline'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'G',
  levels: ['Search', 'Category', 'Term', 'Definition', 'Lab page'],
  camera: { yaw: -0.45, pitch: 0.58, fit: 1.05, phone: { pitch: 0.64, fit: 1.05 } },
  stations: [
    { id: 'q', part: 'ledger:console', at: [-4.8, 0], opt: { name: 'SEARCH', rows: 3 },
      label: 'ค้นหาศัพท์', sub: 'พิมพ์ได้เลย ( / )',
      about: 'ค้นแบบ instant: เช่น OB40, VAT36, ACDOCA, retrofit, 50BIS · ค้นทั้งศัพท์ คำแปล คำอธิบาย และหมวด' },
    { id: 'cat', part: 'ledger:cabinet', at: [-2.4, 0], opt: { name: 'CATEGORY', drawer: 2, drawer2: 6 },
      label: 'หมวด', sub: 'chips · 6 หมวด',
      about: 'ทั้งหมด · Tax concepts · Thai statutory · SAP tables · Config / T-code · Delivery / WRICEF · Ledger / Currency' },
    { id: 'terms', part: 'ledger:table', at: [0, 0], opt: { name: 'GLOSSARY', rows: 6, row: 3 },
      label: 'Glossary', sub: 'แสดง n / 141 คำ',
      about: 'รายการศัพท์ที่ตรงคำค้น: ศัพท์ · คำแปลไทย · หมวด · คำอธิบาย · ลิงก์ไปหน้าใน Lab' },
    { id: 'todo', part: 'taxline:desk', at: [2.6, -1.8], opt: { label: 'TODO' },
      label: 'TODO: verify', sub: 'ยังไม่ยืนยัน',
      about: 'ศัพท์เฉพาะโปรเจกต์ที่ยังไม่ยืนยันเต็มที่มีคำว่า TODO: verify ในคำอธิบาย เพื่อให้ยังค้นเจอ' },
    { id: 'link', part: 'taxline:slot', at: [5.0, -1.8], opt: { label: 'LAB PAGE', sign: 'LINK' },
      label: 'Lab page', sub: 'ลิงก์ไปหน้าที่เกี่ยว',
      about: 'ศัพท์ที่มีหน้าใน Lab มีลิงก์ไปหน้านั้น เช่น WHT page · Indirect page · LC rules · WRICEF page' },
    { id: 'fc', part: 'ledger:exploder', at: [2.6, 1.8], opt: { name: 'FLASHCARD', tags: ['TERM', 'TH', 'DEF'] },
      label: 'Flashcard', sub: 'Space = เฉลย',
      about: 'Flashcard mode เพื่อ active recall: แตะ / Space เพื่อเฉลย' },
    { id: 'next', part: 'taxline:dial', at: [5.0, 1.8], opt: { label: 'NEXT CARD', periods: 12, period: 3 },
      label: 'การ์ดถัดไป', sub: '← → เปลี่ยน · S สลับ',
      about: 'คีย์ลัด: Space/Enter = เฉลย · ← → = เปลี่ยนการ์ด · S = สลับ' },
    { id: 'hub', part: 'controller', at: [-3.6, -2.0], opt: { name: 'KIT_GLOSSARY', deck: 0.6 },
      label: 'Glossary bank', sub: 'data/glossary.js · 141 คำ',
      about: 'โหลดผ่าน data/glossary.js (window.KIT_GLOSSARY) · 141 คำ ใน 6 หมวด' }
  ],
  tracks: [
    { id: 'find', kind: 'ledger:rail', via: ['q', 'cat', 'terms'] },
    { id: 'list', kind: 'arm', via: ['terms', 'todo'] },
    { id: 'go', kind: 'taxline:belt', via: ['todo', 'link'] },
    { id: 'cards', kind: 'arm', via: ['terms', 'fc'] },
    { id: 'flip', kind: 'taxline:belt', via: ['fc', 'next'] }
  ],
  scenarios: [
    {
      id: 'wht', name: 'ค้น “WHT”',
      blurb: 'พิมพ์คำเดียว ได้คำอธิบาย หมวด และลิงก์ไปหน้า WHT',
      token: { part: 'ledger:key', label: 'WHT', opt: {} },
      steps: [
        { at: 'q', act: 'type', level: 0, code: [1, 1], say: 'พิมพ์ WHT ในช่องค้นหา: ค้นแบบ instant' },
        { at: 'q', act: 'run', level: 0, code: [2, 2], say: 'ค้นทั้งศัพท์ คำแปล คำอธิบาย และหมวด แล้ว highlight คำที่ตรง' },
        { at: 'cat', act: 'seek', level: 1, code: [3, 3], say: 'หมวด Tax concepts (26)' },
        { at: 'terms', act: 'key', level: 2, code: [4, 5], set: { state: 'hit' }, say: 'WHT · หัก ณ ที่จ่าย: หักภาษีไว้แทนผู้รับตอนจ่ายเงิน แล้วนำส่งกรมสรรพากร' },
        { at: 'todo', act: 'inspect', level: 3, code: [6, 6], say: 'ประเทศไทยหักตอนจ่ายเป็นหลัก · คำอธิบายนี้ไม่มีป้าย TODO: verify' },
        { at: 'link', act: 'accept', level: 4, code: [7, 7], say: 'ลิงก์ WHT page พาไปหน้าที่อธิบายต่อ' }
      ],
      code: { lang: 'json', title: 'data/glossary.js · WHT', lines: [
        '{ "t": "WHT",',
        '  "th": "หัก ณ ที่จ่าย",',
        '  "c": "tax",',
        '  "d": "Withholding Tax: หักภาษีไว้แทนผู้รับตอนจ่ายเงิน',
        '        แล้วนำส่งกรมสรรพากร ประเทศไทยหักตอนจ่ายเป็นหลัก",',
        '  "ln": "wht.html",',
        '  "lt": "WHT page" }'
      ] },
      result: { title: 'ผลค้น WHT', head: ['Field', 'Value'], rows: [
        ['ศัพท์', 'WHT'],
        ['คำแปล', 'หัก ณ ที่จ่าย'],
        ['หมวด', 'Tax concepts'],
        ['ลิงก์', 'WHT page']
      ], note: 'คำค้นเดียว ได้ทั้งคำนิยาม หมวด และทางไปหน้าที่ลึกกว่า' }
    },
    {
      id: 'ob40', name: 'หมวด Config / T-code',
      blurb: 'กด chip Config / T-code แล้วอ่าน OB40: ผูก tax code → GL',
      token: { part: 'ledger:key', label: 'OB40', opt: {} },
      camera: { yaw: -0.2, pitch: 0.6 },
      steps: [
        { at: 'cat', act: 'seek2', level: 1, code: [1, 1], say: 'กด chip Config / T-code (30)' },
        { at: 'cat', act: 'open2', level: 1, code: [2, 2], say: 'รายการเหลือเฉพาะหมวดนี้: แสดง 30 / 141 คำ · Config / T-code' },
        { at: 'terms', act: 'read', level: 2, code: [3, 4], set: { state: 'hit' }, say: 'OB40: Account determination สำหรับภาษี ผูก tax code → GL (ไม่ใช่ OBYC)' },
        { at: 'todo', act: 'inspect', level: 3, code: [5, 5], say: 'ในหมวดเดียวกัน: FTXP = Maintain tax code กำหนดอัตรา + คุณสมบัติของ tax code' },
        { at: 'link', act: 'accept', level: 4, code: [6, 6], say: 'OB40 มีลิงก์ไป Indirect page' }
      ],
      code: { lang: 'json', title: 'Config / T-code', lines: [
        '{ "t": "OB40", "c": "config",',
        '  "d": "Account determination สำหรับภาษี',
        '       : ผูก tax code → GL (ไม่ใช่ OBYC)",',
        '  "ln": "indirect-tax.html", "lt": "Indirect page" }',
        '{ "t": "FTXP", "c": "config",',
        '  "d": "Maintain tax code: กำหนดอัตรา + คุณสมบัติของ tax code" }'
      ] },
      result: { title: 'Chips · จำนวนคำ', head: ['หมวด', 'คำ'], rows: [
        ['Tax concepts', '26'], ['Thai statutory', '14'], ['SAP tables', '29'],
        ['Config / T-code', '30'], ['Delivery / WRICEF', '28'], ['Ledger / Currency', '14']
      ], note: 'รวม 141 คำ · chip กรองหมวดก่อน แล้วค่อยค้นในหมวด' }
    },
    {
      id: 'card', name: 'Flashcard · LC1/LC2/LC3',
      blurb: 'สลับไปโหมด Flashcard: เห็นศัพท์ก่อน กด Space แล้วค่อยเห็นคำอธิบาย',
      token: { part: 'taxline:form', label: 'LC1/LC2/LC3', opt: {} },
      camera: { yaw: -0.7, pitch: 0.56 },
      steps: [
        { at: 'cat', act: 'seek', level: 1, code: [1, 1], say: 'หมวด Ledger / Currency (14) · กดแท็บ 🃏 Flashcards' },
        { at: 'terms', act: 'read', level: 2, code: [2, 2], say: 'การ์ดหน้า: LC1 / LC2 / LC3 · แตะ / Space เพื่อเฉลย' },
        { at: 'fc', act: 'open', level: 3, code: [3, 4], set: { state: 'signed' }, say: 'เฉลย: type 10 / 30 / 40 · TH = THB / USD / USDTH' },
        { at: 'fc', act: 'close', level: 3, code: [5, 5], say: 'LC3 เฉพาะ CoCd ไทย ledger 0L & T1 · set ตอน post โดย GL-ENH-1' },
        { at: 'next', act: 'advance', level: 4, code: [6, 6], say: '→ การ์ดถัดไป · S = สลับลำดับ · ทำซ้ำจนจำได้' }
      ],
      code: { lang: 'text', title: 'Flashcard · active recall', lines: [
        'front   LC1 / LC2 / LC3          (Ledger / Currency)',
        '        แตะ / Space เพื่อเฉลย',
        'back    type 10 / 30 / 40',
        '        TH = THB / USD / USDTH',
        '        LC3 เฉพาะ CoCd ไทย ledger 0L & T1 · GL-ENH-1',
        'keys    Space/Enter = เฉลย · ← → = เปลี่ยนการ์ด · S = สลับ'
      ] },
      result: { title: 'LC1 / LC2 / LC3', head: ['Layer', 'Type', 'TH'], rows: [
        ['LC1', '10', 'THB'], ['LC2', '30', 'USD'], ['LC3', '40', 'USDTH']
      ], note: 'Active recall: ตอบในใจก่อน แล้วค่อยเฉลย' }
    },
    {
      id: 'todo', name: 'F5A49 · TODO: verify',
      blurb: 'ศัพท์ที่ยังไม่ยืนยันเต็มที่ ยังค้นเจอ แต่มีป้าย TODO: verify สีแดง',
      token: { part: 'ledger:key', label: 'F5A49', opt: {} },
      stream: { count: 0 },
      camera: { yaw: -0.25, pitch: 0.58, at: ['q', 'cat', 'terms', 'todo', 'link', 'hub'] },
      steps: [
        { at: 'q', act: 'type', level: 0, code: [1, 1], say: 'ค้น F5A49 ในหมวด Ledger / Currency' },
        { at: 'terms', act: 'key', level: 2, code: [2, 3], say: 'Error “Item 005 must be corrected” ตอน post FB60 / FB70 ที่มีบรรทัด FX ของ VAT' },
        { at: 'todo', act: 'inspect', level: 3, code: [4, 4], say: 'ไม่เกิดผ่าน TAX-ENH-3 / F-04' },
        { at: 'todo', act: 'flag', level: 3, code: [5, 5], set: { state: 'miss' }, say: 'TODO: verify ว่าปิดแล้วหรือยัง: ป้ายแดงบอกว่ายังไม่ยืนยัน' },
        { at: 'link', act: 'accept', level: 4, code: [6, 6], say: 'ลิงก์ Indirect ไปอ่านเรื่อง account ต่อ' }
      ],
      code: { lang: 'json', title: 'data/glossary.js · F5A49', lines: [
        '{ "t": "F5A49", "c": "fx",',
        '  "d": "Error “Item 005 must be corrected” ตอน post FB60 / FB70',
        '        ที่มีบรรทัด FX ของ VAT · SAP incident (ID removed)',
        '        · ไม่เกิดผ่าน TAX-ENH-3 / F-04',
        '        · TODO: verify ว่าปิดแล้วหรือยัง",',
        '  "ln": "indirect-tax.html#account", "lt": "Indirect" }'
      ] },
      result: { title: 'ป้ายในคำอธิบาย', head: ['ส่วน', 'สถานะ'], rows: [
        ['คำนิยาม', 'ค้นเจอปกติ'],
        ['TODO: verify', 'ป้ายแดง · ยังไม่ยืนยัน'],
        ['ลิงก์', 'Indirect']
      ], note: 'ศัพท์ที่ยังไม่ยืนยันไม่ถูกซ่อน: ค้นเจอได้ แต่บอกชัดว่าต้องตรวจ' }
    },
    {
      id: 'none', name: 'ไม่พบศัพท์',
      blurb: 'คำค้นไม่ตรงอะไรเลย: รายการว่าง แล้วลองคำใหม่จาก placeholder',
      token: { part: 'ledger:key', label: 'VAT36', opt: {} },
      stream: { count: 0 },
      camera: { yaw: -0.35, pitch: 0.6, at: ['q', 'cat', 'terms', 'todo', 'hub'] },
      steps: [
        { at: 'q', act: 'type', level: 0, code: [1, 1], say: 'พิมพ์คำที่ไม่มีใน glossary' },
        { at: 'q', act: 'empty', level: 0, code: [2, 2], set: { state: 'miss' }, say: 'ไม่พบศัพท์ที่ตรงกับการค้นหา' },
        { at: 'q', act: 'type', level: 0, code: [3, 3], set: { state: 'none' }, say: 'ลองคำจาก placeholder: เช่น OB40, VAT36, ACDOCA, retrofit, 50BIS' },
        { at: 'q', act: 'run', level: 0, code: [4, 4], say: 'ค้น VAT36 · แสดงผลทันที' },
        { at: 'terms', act: 'key', level: 2, code: [5, 6], set: { state: 'hit' }, say: 'VAT36: reverse-charge VAT ตอนจ่ายค่าบริการต่างประเทศ · ยื่น PP36' },
        { at: 'todo', act: 'inspect', level: 3, code: [7, 7], say: 'Liability สร้างด้วย ZTAXA_R02 · หมวด Thai statutory' }
      ],
      code: { lang: 'text', title: 'ค้นหา · ไม่พบ แล้วลองใหม่', lines: [
        'q = (คำที่ไม่มี)',
        '-> ไม่พบศัพท์ที่ตรงกับการค้นหา',
        'placeholder  OB40, VAT36, ACDOCA, retrofit, 50BIS',
        'q = VAT36',
        'VAT36  (Thai statutory)',
        '  reverse-charge VAT ตอนจ่ายค่าบริการต่างประเทศ · ยื่น PP36',
        '  liability สร้างด้วย ZTAXA_R02   ->  Indirect page'
      ] },
      result: { title: 'VAT36', head: ['Field', 'Value'], rows: [
        ['หมวด', 'Thai statutory'],
        ['แบบยื่น', 'PP36'],
        ['ลิงก์', 'Indirect page']
      ], note: 'รายการว่างไม่ได้แปลว่าไม่มีความรู้นั้น: ลองคำที่ใกล้เคียงหรือเปลี่ยนหมวด' }
    }
  ]
});
