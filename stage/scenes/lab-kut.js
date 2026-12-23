/* Scenario stage · fi-tax-lab/kut.html · world "systems", movers kit.
   An amphitheatre: the course-preparation line runs along an arc that faces the
   room (programme, deck template, capture in client 300, FT Submit, Client Review,
   pre-read), an arm hands the deck to the KUT gate, and the training day runs
   along the front (pre / post-test, then EUT). The KUT gate is the hub.
   Every course, formula, slide number and date below is printed on the page. */
CKStage.define('lab-kut', {
  world: 'systems',
  hub: 'kut',
  tags: 'K',
  levels: ['Plan', 'Deck', 'Capture', 'Review', 'Training', 'EUT'],
  camera: { yaw: 0, pitch: .72, phone: { pitch: .76 } },
  stations: [
    { id: 'prog', part: 'board', at: [-4.71, 0.2], rot: 1.1345, opt: { name: 'PROGRAMME', rows: 5 }, label: 'KUT programme', sub: 're-plan Oct-2026',
      about: 'Tax KUT programme: TAX-404 → TAX-405 → TAX-402 → … · เปลี่ยนให้น้อยที่สุด · wave D4/D5 ย้ายไป EUT' },
    { id: 'tpl', part: 'desk', at: [-3.27, -1.64], rot: .6807, opt: { name: 'DECK' }, label: 'Deck template', sub: 'SI / Client · pre/post-test',
      about: 'Cover · Agenda · Objectives · Course overview · Pre-test · Key changes · Course details · System showcase · Post-test' },
    { id: 'cap', part: 'station', at: [-1.17, -2.67], rot: .2269, opt: { name: 'CLIENT 300' }, label: 'Capture 300', sub: 'CoCd TH01 · due 16-Oct',
      about: 'Capture หน้าจอใน client 300 · CoCd TH01 · capture ของ TAX-405 และ TAX-407 fix ไว้ที่ 16-Oct' },
    { id: 'ft', part: 'queue', at: [1.17, -2.67], rot: -.2269, opt: { name: 'FT SUBMIT', slots: 5, fill: 2 }, label: 'FT Submit', sub: 'WORKDAY(Training, −17)',
      about: 'FT Submit = WORKDAY(Training, −17) · Capture due = WORKDAY(FT Submit, −5, TH holidays)' },
    { id: 'rev', part: 'stamp', at: [3.27, -1.64], rot: -.6807, opt: { name: 'REVIEW' }, label: 'Client Review', sub: 'WORKDAY(FT Submit, +4)',
      about: 'Client Review = WORKDAY(FT Submit, +4) · Cancellation = Training − 15' },
    { id: 'pre', part: 'vault', at: [4.71, 0.2], rot: -1.1345, opt: { name: 'PRE-READ' }, label: 'Pre-read', sub: 'Training − 10',
      about: 'Pre-read = Training − 10' },
    { id: 'kut', part: 'gate', at: [2.6, 2.2], flip: true, opt: { name: 'KUT' }, label: 'KUT · TAX-405', sub: 'Bangkok · 26-Nov',
      about: 'KUT = สอน key user ของลูกค้า (train-the-trainer) · Bangkok · Nov–Dec 2026 · TAX-405 WHT – TH = 26-Nov' },
    { id: 'test', part: 'bench', at: [0, 2.2], flip: true, opt: { checks: 4, failAt: 4 }, label: 'Pre/post-test', sub: '300 นาที · pass 80%',
      about: 'Agenda 300 นาที · pass 80%: overview + pre-test 20 · course details + hands-on 240 · post-test + evaluation 15' },
    { id: 'eut', part: 'gateway', at: [-2.6, 2.2], flip: true, opt: { name: 'EUT' }, label: 'EUT', sub: 'Bangkok · TH · MY · MM',
      about: 'EUT: key user ไปสอนต่อที่ Bangkok, ไซต์ภูมิภาคในไทย, Malaysia, Myanmar' }
  ],
  tracks: [
    { id: 'prep', kind: 'belt', via: ['prog', 'tpl', 'cap', 'ft', 'rev', 'pre'] },
    { id: 'handover', kind: 'arm', via: ['pre', 'kut'], opt: { side: -1 } },
    { id: 'day', kind: 'belt', via: ['kut', 'test', 'eut'] }
  ],
  scenarios: [
    {
      id: 'deck405', name: 'TAX-405 · deck ถึงห้องเรียน',
      blurb: 'คอร์สหลักของซี: template, capture 300, FT Submit, Client Review, pre-read, KUT',
      token: { part: 'doc', label: 'TAX-405 deck' },
      steps: [
        { at: 'prog', act: 'add', level: 0, code: [1, 1], say: 'TAX-405 WHT – TH: order 2 ในแผน re-plan · training 26-Nov' },
        { at: 'tpl', act: 'write', level: 1, code: [2, 2], say: 'Deck template SI / Client · 45 slides · Course details → System showcase' },
        { at: 'cap', act: 'import', level: 2, code: [3, 3], say: 'Capture ใน client 300 · CoCd TH01 · due Fri 16-Oct' },
        { at: 'ft', act: 'enqueue', level: 3, code: [4, 4], say: 'FT Submit = WORKDAY(Training, −17)' },
        { at: 'rev', act: 'approve', level: 3, code: [5, 6], say: 'Client Review = WORKDAY(FT Submit, +4) · Cancellation = Training − 15' },
        { at: 'pre', act: 'store', level: 3, code: [7, 7], say: 'Pre-read = Training − 10' },
        { at: 'kut', act: 'open', level: 4, code: [8, 8], say: 'KUT TAX-405 · 26-Nov · 300 นาที' },
        { at: 'test', act: 'test', level: 4, code: [9, 9], say: 'Pre-test · course details + hands-on 240 · post-test · pass 80%' }
      ],
      code: { lang: 'text', title: 'Tracker formulas (Tax_KUT_Planning.xlsx)', lines: [
        'Course        TAX-405 WHT – TH        Training 26-Nov',
        'Template      SI / Client · 45 slides',
        'Capture due   WORKDAY(FT Submit, −5, TH holidays) · 16-Oct',
        'FT Submit     WORKDAY(Training, −17)',
        'Client Review WORKDAY(FT Submit, +4)',
        'Cancellation  Training − 15',
        'Pre-read      Training − 10',
        'KUT           26-Nov · Agenda 300 นาที',
        'Test          pre-test · post-test · pass 80%'
      ] },
      result: { title: 'Agenda 300 นาที · pass 80%', head: ['ช่วง', 'นาที'], rows: [
        ['Objectives', '3'],
        ['Overview + pre-test', '20'],
        ['Key changes', '12'],
        ['Course details + hands-on', '240'],
        ['Post-test + evaluation', '15'],
        ['Q&A', '10']
      ], note: 'วันหยุดไทยที่ใช้: 13-Oct, 23-Oct, 7-Dec (confirm), 10-Dec, 31-Dec, 1-Jan' }
    },
    {
      id: 'capture', name: 'Capture · client 300',
      blurb: 'แจกงาน capture ตาม object ที่ถือ · System showcase = live demo ไม่ต้อง capture',
      token: { part: 'doc', label: 'Slide map' },
      steps: [
        { at: 'tpl', act: 'write', level: 1, code: [1, 1], say: 'Slide map TAX-405: สีน้ำตาล = ส่วนของซี' },
        { at: 'cap', act: 'import', level: 2, code: [2, 5], say: 'SI owners: FRM-3/FRM-4 · INT-2/RPT-7 · run screen/ENH-6 · ENH-5' },
        { at: 'cap', act: 'import', level: 2, code: [6, 6], say: 'ซี: RPT-1 / FRM-1 / ENH-1 · slides 22, 23, 27, 28, 33 upper' },
        { at: 'cap', act: 'hold', level: 2, code: [7, 7], say: 'Demo 24, 30, 34 = System showcase · live demo ไม่ต้อง capture' },
        { at: 'ft', act: 'enqueue', level: 3, code: [8, 8], say: 'Capture ของ TAX-405 และ TAX-407 fix ไว้ที่ 16-Oct' }
      ],
      code: { lang: 'text', title: 'Capture assignments · client 300 · CoCd TH01', lines: [
        'slide map   สีน้ำตาล = ส่วนของซี',
        'FRM-3 / FRM-4          slides 16, 17, 32',
        'INT-2 / RPT-7          slides 18, 21',
        'Run screen / ENH-6     slides 26, 29',
        'ENH-5                  slide 33 lower',
        'ซี  RPT-1/FRM-1/ENH-1   22, 23, 27, 28, 33 upper',
        'demo 24, 30, 34        System showcase = live demo',
        'due Fri 16-Oct (ตกลงกับ Client Change team 8-Oct)'
      ] },
      result: { title: 'ส่วนของซีใน TAX-405', head: ['Slide', 'Object'], rows: [
        ['22–23', 'RPT-1'],
        ['24 · 30 · 34', 'Showcase (demo)'],
        ['27', 'FRM-1'],
        ['28 · 33 upper', 'ENH-1']
      ], note: 'ยังเปิด: T-code ของ RPT-7 ใน client 300 · output group ของ SWC' }
    },
    {
      id: 'replan', name: 'Re-plan · TAX-402 flag',
      blurb: 'เปลี่ยนให้น้อยที่สุด แต่ TAX-402 อยู่หลัง TAX-405: ผู้เรียนเห็น recon ก่อน VAT36',
      token: { part: 'doc', label: 'Re-plan' },
      steps: [
        { at: 'prog', act: 'add', level: 0, code: [1, 3], say: 'Re-plan: เปลี่ยนให้น้อยที่สุด · TAX-404 → TAX-405 → TAX-402' },
        { at: 'prog', act: 'move', level: 0, code: [4, 4], say: 'WRICEF ที่ยังไม่ผ่าน FUT หรือ wave D4/D5 ย้ายไปทีหลัง / ไป EUT' },
        { at: 'tpl', act: 'review', level: 1, code: [5, 5], say: 'Flag: TAX-402 (VAT36 / ENH-3) อยู่หลัง TAX-405 · RPT-1 เห็น recon ก่อน' },
        { at: 'tpl', act: 'write', level: 1, code: [6, 6], say: 'RPT-2 Oman, RPT-9 ไม่อยู่ในคอร์สใด → segment สั้นใน TAX-402 / TAX-408' }
      ],
      code: { lang: 'text', title: 'Tax KUT programme (re-plan Oct-2026)', lines: [
        '1  TAX-404 Indirect Tax – MY      24-Nov',
        '2  TAX-405 WHT – TH               26-Nov',
        '3  TAX-402 Indirect Tax – TH      1-Dec',
        'D4/D5 หรือยังไม่ผ่าน FUT → ทีหลัง / EUT',
        'flag  TAX-402 (VAT36 / ENH-3) อยู่หลัง TAX-405',
        'RPT-2 Oman, RPT-9 → segment สั้นใน TAX-402 / TAX-408'
      ] },
      result: { title: 'Programme · ลำดับ 1–6', head: ['#', 'Course', 'Date'], rows: [
        ['1', 'TAX-404 Indirect Tax – MY', '24-Nov'],
        ['2', 'TAX-405 WHT – TH', '26-Nov'],
        ['3', 'TAX-402 Indirect Tax – TH', '1-Dec'],
        ['4', 'TAX-401-1 Direct Tax', '15-Dec'],
        ['5', 'TAX-408 Current Tax', '17-Dec'],
        ['6', 'TAX-409 Deferred Tax', '18-Dec']
      ], note: '“(BEPS&PITA)” ในชื่อคอร์ส = กลุ่มผู้เข้าอบรม ไม่ใช่การแบ่ง content' }
    },
    {
      id: 'review401', name: 'TAX-401-1 · deck review',
      blurb: 'Review พบ objectives ≠ scope WRICEF, ถ้อยคำ LC3, placeholders · ขยายเป็น 36 slides',
      token: { part: 'doc', label: 'TAX-401-1' },
      steps: [
        { at: 'tpl', act: 'review', level: 1, code: [1, 2], say: 'Review พบ: objectives ≠ scope WRICEF · process steps ลอกมาจากคอร์ส GL' },
        { at: 'tpl', act: 'review', level: 1, code: [3, 4], say: 'ถ้อยคำ LC3 ต้องเป็น USDTH ใน 0L และ T1 · ลบ placeholders' },
        { at: 'tpl', act: 'write', level: 1, code: [5, 5], say: 'ขยาย 29 → 36 slides: SAC-RPT-2 / SAC-RPT-1 / SAC-RPT-5' },
        { at: 'tpl', act: 'review', level: 1, code: [6, 6], say: 'อย่าพูดผิด: CIT / PITA = covered taxes · ฐานคือ accounting profit' },
        { at: 'tpl', act: 'sign', level: 1, code: [7, 7], say: 'CM deck review: 10 decks · 26 must-fix · 9 nice-to-fix' }
      ],
      code: { lang: 'text', title: 'TAX-401-1 Direct Tax + CM deck review', lines: [
        'objectives ≠ scope WRICEF',
        'process steps ลอกมาจากคอร์ส GL',
        'ถ้อยคำ LC3  → USDTH ใน 0L และ T1',
        'placeholders',
        '29 → 36 slides   SAC-RPT-2 / SAC-RPT-1 / SAC-RPT-5',
        'BEPS (TH) = SAC-RPT-2 GloBE return · ฐาน = accounting profit',
        'CM decks   10 · must-fix 26 · nice-to-fix 9'
      ] },
      result: { title: 'CM deck review', head: ['', ''], rows: [
        ['Decks', '10'],
        ['Must-fix', '26'],
        ['Nice-to-fix', '9']
      ], note: 'โฟกัสเนื้อหาสำคัญ ไม่ใช่ความสวย' }
    },
    {
      id: 'eut', name: 'KUT → EUT',
      blurb: 'Key user เรียน KUT ที่ Bangkok แล้วไปสอนต่อเป็น EUT ที่ไทย, Malaysia, Myanmar',
      token: { part: 'doc', label: 'Key user' },
      steps: [
        { at: 'pre', act: 'fetch', level: 3, code: [1, 1], say: 'Pre-read ถึงผู้เรียน Training − 10' },
        { at: 'kut', act: 'open', level: 4, code: [2, 2], say: 'KUT: สอน key user ของลูกค้าให้ใช้ระบบใหม่ · Bangkok · Nov–Dec 2026' },
        { at: 'test', act: 'test', level: 4, code: [3, 4], say: 'Pre-test 20 · course details + hands-on 240 · post-test · pass 80%' },
        { at: 'eut', act: 'pass', level: 5, code: [5, 5], say: 'EUT: key user สอนต่อที่ Bangkok, ไซต์ภูมิภาคในไทย, Malaysia, Myanmar' }
      ],
      code: { lang: 'text', title: 'KUT → EUT', lines: [
        'pre-read   Training − 10',
        'KUT        key user ของลูกค้า · Bangkok · Nov–Dec 2026',
        'agenda     300 นาที · hands-on 240',
        'test       pre-test · post-test · pass 80%',
        'EUT        Bangkok · ไซต์ภูมิภาคในไทย · Malaysia · Myanmar'
      ] },
      result: { title: 'คอร์สที่ไปต่อที่ EUT', head: ['Course', 'WRICEFs'], rows: [
        ['TAX-403 Indirect Tax – MM', 'RPT-14, RPT-17 (D4/D5)'],
        ['TAX-401-2 Direct Tax (BEPS)', 'SAC-RPT-2 GloBE (D5)']
      ], note: 'Train-the-trainer: KUT สอน key user, key user สอน end user' }
    }
  ]
});
