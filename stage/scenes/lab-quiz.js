/* Scenario stage · fi-tax-lab/quiz.html · worlds "ledger" + "taxline", movers kit.
   A T: the stem is the quiz run (question bank, topic chip, question, choice, check); the crossbar
   at the check splits a right answer to the explanation printer and a wrong one to the wrong-answer
   desk, from where a mobile robot takes it back to the question for the retry round. The hub is the
   score screen with its 80% pass mark. Every question, choice and explanation below is taken from
   the page's own question bank; no score number is added. */
CKStage.define('lab-quiz', {
  world: ['ledger', 'taxline'],
  kits: ['movers'],
  hub: 'hub',
  tags: 'Z',
  levels: ['Topic', 'Question', 'Answer', 'Explain', 'Score'],
  camera: { yaw: -0.55, pitch: 0.58, fit: 1.05, phone: { pitch: 0.64, fit: 1.0 } },
  stations: [
    { id: 'bank', part: 'ledger:cabinet', at: [-5.0, 0], opt: { name: 'QUIZ_BANK', drawer: 3, drawer2: 9 },
      label: 'Question bank', sub: 'data/quiz-bank.js · 36 ข้อ',
      about: 'window.QUIZ_BANK · แต่ละข้อมี id, topic, question, choices, answerIndex และ explanation' },
    { id: 'chips', part: 'taxline:drum', at: [-2.6, 0], opt: { label: 'TOPIC', steps: 7, ring: 1 },
      label: 'Topic filter', sub: 'chip · ทั้งหมด หรือทีละ topic',
      about: 'Thai WHT · Thai VAT · SAP WHT · SAP tax setup · Ledgers & currencies · Documents & tables · Testing' },
    { id: 'q', part: 'ledger:console', at: [-0.2, 0], opt: { name: 'QUESTION', rows: 3 },
      label: 'Question', sub: 'ข้อ i / n · progress bar',
      about: 'แสดงทีละข้อพร้อม topic และ progress bar · เลือก สลับลำดับข้อ (shuffle) ได้ก่อนเริ่ม' },
    { id: 'ans', part: 'taxline:gearbox', at: [2.2, 0], opt: { label: 'CHOICE', outputs: 4, pick: 1 },
      label: 'Choices', sub: 'กด 1–4 หรือคลิกเพื่อตอบ',
      about: 'คีย์ลัด: 1–4 ตอบ · Enter ถัดไป' },
    { id: 'chk', part: 'taxline:balance', at: [4.6, 0], opt: { label: 'ANSWER' },
      label: 'Check', sub: 'ถูกต้อง / ยังไม่ถูก',
      about: 'ตอบแล้วเห็นเฉลยทันที: ข้อที่ถูกขึ้น ✓ ข้อที่เลือกผิดขึ้น ✗ พร้อมคำอธิบาย' },
    { id: 'exp', part: 'taxline:printer', at: [4.6, -2.4], rot: Math.PI / 2, opt: { label: 'EXPLAIN' },
      label: 'คำอธิบาย', sub: 'เฉลย + explanation',
      about: 'มีเฉลย + คำอธิบายทันทีหลังตอบ แล้วกด Enter / → เพื่อไปต่อ' },
    { id: 'wrong', part: 'taxline:desk', at: [4.6, 2.4], rot: Math.PI / 2, flip: true, opt: { label: 'WRONG' },
      label: 'ข้อที่ตอบผิด', sub: 'คำตอบคุณ / คำตอบที่ถูก',
      about: 'หน้าผลแสดงข้อที่ตอบผิด: คำถาม คำตอบคุณ คำตอบที่ถูก และคำอธิบาย' },
    { id: 'hub', part: 'controller', at: [2.2, -2.4], opt: { name: 'PASS 80%', deck: 0.6 },
      label: 'Score', sub: 'เกณฑ์ผ่าน 80%',
      about: 'ring แสดง % · ผ่าน หรือ ยังไม่ผ่าน · เกณฑ์ผ่าน 80% เหมือน post-test จริง' }
  ],
  tracks: [
    { id: 'run', kind: 'taxline:belt', via: ['bank', 'chips', 'q', 'ans', 'chk'] },
    { id: 'right', kind: 'arm', via: ['chk', 'exp'], opt: { base: [5.6, -1.2] } },
    { id: 'miss', kind: 'arm', via: ['chk', 'wrong'], opt: { base: [5.6, 1.2] } },
    { id: 'score', kind: 'air', via: ['exp', 'hub'] },
    { id: 'retry', kind: 'amr', via: ['wrong', 'q'], opt: { via: [[4.6, 3.6], [-0.2, 3.6]] } }
  ],
  scenarios: [
    {
      id: 'pnd53', name: 'Thai WHT · PND53',
      blurb: 'เลือก topic Thai WHT แล้วตอบข้อแรก: WHT ค่าบริการที่จ่ายให้บริษัทไทย',
      token: { part: 'taxline:form', label: 'TH-WHT-01', opt: {} },
      steps: [
        { at: 'bank', act: 'seek', level: 0, code: [1, 1], say: 'Question bank 36 ข้อ โหลดจาก data/quiz-bank.js' },
        { at: 'chips', act: 'select1', level: 0, code: [1, 1], say: 'กด chip Thai WHT (7): เหลือ 7 ข้อ แล้วกด เริ่มทำ' },
        { at: 'q', act: 'type', level: 1, code: [2, 4], say: 'ข้อ 1 / 7: return ไหนใช้นำส่ง WHT ค่าบริการที่จ่ายให้บริษัทไทย' },
        { at: 'ans', act: 'select3', level: 2, code: [5, 5], say: 'กด 3 = PND53' },
        { at: 'chk', act: 'weigh', level: 2, code: [6, 6], set: { state: 'signed' }, say: 'ตรงกับ answerIndex: ถูกต้อง' },
        { at: 'exp', act: 'print', level: 3, code: [7, 9], say: 'PND53 = นิติบุคคลไทย · PND3 = บุคคล · PND1 = เงินเดือน · PND54 = ต่างประเทศ' },
        { at: 'hub', act: 'log', level: 4, code: [9, 9], say: 'กด Enter / → ไปข้อ 2 / 7' }
      ],
      code: { lang: 'json', title: 'data/quiz-bank.js · TH-WHT-01', lines: [
        '{ "id": "TH-WHT-01", "topic": "Thai WHT",',
        '  "question": "Which return does a Thai payer use to remit',
        '    withholding tax on a service fee paid to a Thai company',
        '    (juristic person)?",',
        '  "choices": ["PND1", "PND3", "PND53", "PND54"],',
        '  "answerIndex": 2,',
        '  "explanation": "PND53 covers payments to Thai juristic',
        '    persons. PND3 is for individuals, PND1 for employment',
        '    income and PND54 for payments to foreign companies." }'
      ] },
      result: { title: 'Return ตามผู้รับเงิน', head: ['Return', 'ใช้กับ'], rows: [
        ['PND1', 'employment income'],
        ['PND3', 'individuals'],
        ['PND53', 'Thai juristic persons'],
        ['PND54', 'foreign companies']
      ], note: 'answerIndex เริ่มที่ 0: ข้อ 3 บนจอ คือ answerIndex 2' }
    },
    {
      id: 'ob40', name: 'SAP tax setup · ตอบผิด',
      blurb: 'ตอบ OBYC ในข้อ tax account: ได้ ✗ เห็นคำตอบที่ถูก แล้วข้อนี้เข้ารายการข้อที่ตอบผิด',
      token: { part: 'taxline:form', label: 'S4-TAX-02', opt: {} },
      camera: { yaw: -0.75, pitch: 0.6 },
      steps: [
        { at: 'chips', act: 'select4', level: 0, code: [1, 1], say: 'กด chip SAP tax setup (4)' },
        { at: 'q', act: 'type', level: 1, code: [2, 3], say: 'transaction ไหน maintain GL ของ transaction key เช่น MWS และ VST' },
        { at: 'ans', act: 'select1', level: 2, code: [4, 4], say: 'กด 1 = OBYC' },
        { at: 'chk', act: 'tiltR', level: 2, code: [5, 5], set: { state: 'error' }, say: 'ยังไม่ถูก: ✗ ที่ OBYC และ ✓ ที่ OB40' },
        { at: 'wrong', act: 'inspect', level: 3, code: [6, 7], say: 'OB40 กำหนด tax account ต่อ transaction key · OBYC ใช้กับ MM automatic postings' },
        { at: 'wrong', act: 'flag', level: 4, code: [6, 7], say: 'ข้อนี้ขึ้นในรายการ ข้อที่ตอบผิด ตอนดูผล' }
      ],
      code: { lang: 'json', title: 'data/quiz-bank.js · S4-TAX-02', lines: [
        '{ "id": "S4-TAX-02", "topic": "SAP tax setup",',
        '  "question": "Which transaction maintains the G/L accounts',
        '    for tax transaction keys such as MWS and VST?",',
        '  "choices": ["OBYC", "OB40", "FS00", "OBA7"],',
        '  "answerIndex": 1,',
        '  "explanation": "OB40 defines tax accounts per transaction',
        '    key. OBYC is for MM automatic postings." }'
      ] },
      result: { title: 'ข้อที่ตอบผิด', head: ['', 'คำตอบ'], rows: [
        ['คำตอบคุณ', 'OBYC'],
        ['คำตอบที่ถูก', 'OB40'],
        ['คำอธิบาย', 'tax accounts per transaction key']
      ], note: 'ข้อผิดไม่หายไป: หน้าผลรวบไว้พร้อมคำอธิบาย และใช้เป็นชุด retry ได้' }
    },
    {
      id: 'hsl', name: 'ACDOCA · HSL',
      blurb: 'Ledgers & currencies: ช่องไหนใน ACDOCA เก็บยอด company code currency',
      token: { part: 'taxline:form', label: 'S4-LED-05', opt: {} },
      camera: { yaw: -0.4, pitch: 0.58 },
      steps: [
        { at: 'chips', act: 'select5', level: 0, code: [1, 1], say: 'กด chip Ledgers & currencies (5)' },
        { at: 'q', act: 'type', level: 1, code: [2, 3], say: 'ใน ACDOCA field ไหนเก็บยอด company code currency' },
        { at: 'ans', act: 'select2', level: 2, code: [4, 4], say: 'กด 2 = HSL' },
        { at: 'ans', act: 'run2', level: 2, code: [5, 5], say: 'คำตอบเดียว จากสี่ช่องที่ชื่อคล้ายกัน: WSL HSL KSL TSL' },
        { at: 'chk', act: 'weigh', level: 2, code: [5, 5], set: { state: 'signed' }, say: 'ถูกต้อง' },
        { at: 'exp', act: 'print', level: 3, code: [6, 8], say: 'HSL = company code · KSL = group · WSL = transaction · TSL = balance transaction' }
      ],
      code: { lang: 'json', title: 'data/quiz-bank.js · S4-LED-05', lines: [
        '{ "id": "S4-LED-05", "topic": "Ledgers & currencies",',
        '  "question": "In ACDOCA, which field holds the amount in',
        '    company code currency?",',
        '  "choices": ["WSL", "HSL", "KSL", "TSL"],',
        '  "answerIndex": 1,',
        '  "explanation": "HSL = company code currency, KSL = group',
        '    currency, WSL = transaction currency and TSL = balance',
        '    transaction currency." }'
      ] },
      result: { title: 'ACDOCA amount fields', head: ['Field', 'Currency'], rows: [
        ['HSL', 'company code currency'],
        ['KSL', 'group currency'],
        ['WSL', 'transaction currency'],
        ['TSL', 'balance transaction currency']
      ], note: 'คำอธิบายสอนทั้งสี่ช่อง ไม่ใช่แค่ช่องที่ถูก' }
    },
    {
      id: 'setup', name: 'Testing · test-setup error',
      blurb: 'รายงานว่างเพราะ placeholder ค้างใน selection screen: เป็น defect หรือไม่',
      token: { part: 'taxline:form', label: 'TEST-02', opt: {} },
      camera: { yaw: -0.65, pitch: 0.6 },
      steps: [
        { at: 'chips', act: 'select7', level: 0, code: [1, 1], say: 'กด chip Testing (4)' },
        { at: 'q', act: 'type', level: 1, code: [2, 4], say: 'รายงานไม่คืนค่า เพราะลืม placeholder ไว้ใน selection screen' },
        { at: 'ans', act: 'select2', level: 2, code: [5, 6], say: 'กด 2 = A test-setup error' },
        { at: 'chk', act: 'weigh', level: 2, code: [7, 7], set: { state: 'signed' }, say: 'ถูกต้อง' },
        { at: 'exp', act: 'print', level: 3, code: [8, 9], say: 'input ของ test ผิด = setup error · re-run ด้วยข้อมูลที่ถูกก่อน raise defect' },
        { at: 'hub', act: 'post', level: 4, code: [9, 9], say: 'ตอบครบทุกข้อแล้วกด ดูผล: ring % เทียบเกณฑ์ผ่าน 80%' }
      ],
      code: { lang: 'json', title: 'data/quiz-bank.js · TEST-02', lines: [
        '{ "id": "TEST-02", "topic": "Testing",',
        '  "question": "A report returns nothing because a placeholder',
        '    value was left in the selection screen.',
        '    How should this be classified?",',
        '  "choices": ["A code defect", "A test-setup error",',
        '    "A configuration defect", "A performance issue"],',
        '  "answerIndex": 1,',
        '  "explanation": "Wrong test input is a setup error. Re-run',
        '    with correct data before raising a defect." }'
      ] },
      result: { title: 'ก่อน raise defect', head: ['ตรวจ', 'ทำ'], rows: [
        ['input ของ test', 'แก้ placeholder ใน selection screen'],
        ['re-run', 'ด้วยข้อมูลที่ถูก'],
        ['ยังผิด', 'จึง raise defect']
      ], note: 'ข้อสอบชุดนี้วัดวิธีคิดตอนทดสอบด้วย ไม่ใช่แค่ config' }
    },
    {
      id: 'retry', name: 'ยังไม่ผ่าน · retry ข้อผิด',
      blurb: 'ผลต่ำกว่า 80%: ทำเฉพาะข้อผิด หุ่นยนต์ส่งข้อนั้นกลับไปที่คำถาม',
      token: { part: 'taxline:form', label: 'S4-TAX-02', opt: { state: 'error' } },
      stream: { count: 0 },
      camera: { yaw: -0.3, pitch: 0.6 },
      steps: [
        { at: 'wrong', act: 'inspect', level: 4, code: [1, 2], say: 'หน้าผล: ยังไม่ผ่าน · ข้อที่ตอบผิด (n) พร้อมคำตอบคุณและคำตอบที่ถูก' },
        { at: 'wrong', act: 'flag', level: 4, code: [3, 3], say: 'กด ทำเฉพาะข้อผิด ↻ หรือกด R' },
        { at: 'q', act: 'type', level: 1, code: [4, 4], set: { state: 'none' }, say: 'รอบ retry: topic ขึ้น · retry และเหลือเฉพาะข้อที่ผิด' },
        { at: 'ans', act: 'select2', level: 2, code: [5, 5], say: 'ข้อเดิม ตอบใหม่: กด 2 = OB40' },
        { at: 'chk', act: 'weigh', level: 2, code: [5, 5], set: { state: 'signed' }, say: 'ถูกต้อง' },
        { at: 'exp', act: 'print', level: 3, code: [6, 6], say: 'OB40 defines tax accounts per transaction key' },
        { at: 'hub', act: 'post', level: 4, code: [7, 7], say: 'ดูผลอีกครั้ง: บรรทัดผลบอก (โหมด retry)' }
      ],
      code: { lang: 'text', title: 'หน้าผล · retry', lines: [
        'verdict    ยังไม่ผ่าน   (correct / total < 80%)',
        'wronglist  ข้อที่ตอบผิด (n): คำตอบคุณ · คำตอบที่ถูก · คำอธิบาย',
        'acts       ทำเฉพาะข้อผิด (n) ↻   |   เริ่มใหม่ทั้งชุด',
        'retry      topic · retry  ·  ข้อ i / n',
        'S4-TAX-02  คำตอบ 2 = OB40',
        'explain    OB40 defines tax accounts per transaction key',
        'result     ... ข้อ · เกณฑ์ผ่าน 80% · (โหมด retry)'
      ] },
      result: { title: 'ปุ่มบนหน้าผล', head: ['ปุ่ม', 'คีย์ลัด'], rows: [
        ['ทำเฉพาะข้อผิด ↻', 'R'],
        ['เริ่มใหม่ทั้งชุด', 'Enter']
      ], note: 'วนเฉพาะข้อที่พลาดจนตอบถูก: active recall แบบเดียวกับ post-test' }
    }
  ]
});
