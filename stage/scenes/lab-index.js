/* Scenario stage · fi-tax-lab/index.html (the lab's hub) · worlds "systems" + "taxline", movers kit.
   The lab's whole route as one loop of the delivery floor: FD on the desk, FUT on
   DEV, transport to QAS for SIT, the FB03 check of Role 2, KUT on 300 training,
   then EUT / UAT and a go-live gate that still reads TBC. JIRA stands in the middle.
   Every date, system, role and object id below is printed on the hub page. */
CKStage.define('lab-index', {
  world: ['systems', 'taxline'],
  hub: 'jira',
  tags: 'R',
  levels: ['FD', 'FUT', 'SIT', 'KUT', 'UAT', 'Go-live'],
  camera: { yaw: .3, pitch: .74, phone: { pitch: .74 } },
  stations: [
    { id: 'fd', part: 'desk', at: [-4.4, -2], opt: { name: 'FD' }, label: 'FD / Blueprint', sub: 'Foundation · Client design',
      about: 'ทุกหน้าอิง FD / Blueprint / สิ่งที่เห็นในระบบ · เริ่มจากภาพรวม FI-Tax design ก่อนลงหน้า object' },
    { id: 'dev', part: 'tower', at: [-2, -2], opt: { name: 'DEV' }, label: 'DEV', sub: 'FUT · 16-Jul-2026',
      about: '16-Jul-2026 Roll-in · Realize · FUT · ระบบของ FUT คือ DEV' },
    { id: 'fut', part: 'bench', at: [.4, -2], opt: { checks: 4, failAt: 3 }, label: 'FUT', sub: 'Role 4 · FUT loop',
      about: 'Role 4 · Delivery & FUT: plan on a page SG1–SG12 · WRICEF lifecycle · FUT loop · JIRA format · FUT backlog' },
    { id: 'qas', part: 'station', at: [2.8, -2], opt: { name: 'QAS' }, label: 'QAS', sub: 'SIT · 1-Oct',
      about: 'Role 5 · SIT Execution บน QAS ตั้งแต่ 1-Oct-2026 · script columns · check block · evidence standard' },
    { id: 'fb03', part: 'taxline:desk', at: [4.4, 2], flip: true, opt: { label: 'FB03' }, label: 'FB03', sub: 'Role 2 · FI doc verification',
      about: '11 ช่องที่ต้องถูกในทุก Tax step · กฎ LC 3 ข้อ · 5 quick checks · TAX-ENH-4 · FB03 tips · TH / MY / MM' },
    { id: 'trn', part: 'tower', at: [2, 2], flip: true, opt: { name: '300 TRAINING' }, label: '300 training', sub: 'KUT 24-Nov – 18-Dec',
      about: 'KUT 24-Nov – 18-Dec (TAX-405 = 26-Nov) · Role 3 สอน key user' },
    { id: 'kut', part: 'desk', at: [-.4, 2], flip: true, opt: { name: 'TAX-405' }, label: 'TAX-405 deck', sub: 'Role 3 · KUT',
      about: 'Tax course programme (re-plan Oct) · tracker formulas · deck template · TAX-405 slide map + capture · TAX-402 · TAX-401-1' },
    { id: 'uat', part: 'stamp', at: [-2.8, 2], flip: true, opt: { name: 'EUT · UAT' }, label: 'EUT · UAT', sub: '2027',
      about: 'หลัง KUT: 2027 EUT · UAT' },
    { id: 'live', part: 'gate', at: [-5.2, 2], rot: Math.PI, opt: { name: 'GO-LIVE' }, label: 'Go-live', sub: 'TBC',
      about: 'Go-live ยังเป็น TBC บน project timeline' },
    { id: 'jira', part: 'board', at: [-.8, 0], opt: { name: 'JIRA', rows: 4, cols: 4 }, label: 'JIRA', sub: 'defect · backlog 16-Oct',
      about: 'Systems: JIRA · TestRail · My current focus คือ backlog ณ 16-Oct' }
  ],
  tracks: [
    { id: 'build', kind: 'belt', via: ['fd', 'dev', 'fut'] },
    { id: 'transport', kind: 'rail', via: ['fut', 'qas'] },
    { id: 'hand', kind: 'gantry', via: ['qas', 'fb03'] },
    { id: 'train', kind: 'arm', via: ['fb03', 'trn'], opt: { side: -1 } },
    { id: 'deliver', kind: 'belt', via: ['trn', 'kut', 'uat', 'live'] }
  ],
  scenarios: [
    {
      id: 'route', name: 'เส้นทางทั้งหมด',
      blurb: 'หนึ่ง WRICEF จาก FD ถึง go-live: FUT, SIT, KUT, EUT · UAT แล้วรอ TBC',
      token: { part: 'crate', label: 'WRICEF' },
      stream: { count: 1 },
      steps: [
        { at: 'fd', act: 'write', level: 0, code: [9, 10], say: 'ทุกหน้าอิง FD / Blueprint · เริ่มจากภาพรวม FI-Tax design' },
        { at: 'dev', act: 'process', level: 1, code: [1, 2], say: '16-Jul-2026 Roll-in · Realize · FUT บน DEV' },
        { at: 'fut', act: 'test', level: 1, code: [7, 7], say: 'Role 4 · FUT: เทสทีละ object แล้วเปิด defect ใน JIRA' },
        { at: 'qas', act: 'import', level: 2, code: [3, 3], say: '1-Oct SIT บน QAS · Role 5 เทสข้ามโมดูล' },
        { at: 'fb03', act: 'inspect', level: 2, code: [8, 8], say: 'Role 2: ตรวจเอกสาร 11 ช่องที่ต้องถูกในทุก Tax step ด้วย FB03' },
        { at: 'trn', act: 'process', level: 3, code: [4, 4], say: '24-Nov – 18-Dec KUT บน 300 training · Role 3 สอน key user' },
        { at: 'uat', act: 'approve', level: 4, code: [5, 5], say: '2027 EUT · UAT' },
        { at: 'live', act: 'freeze', level: 5, code: [6, 6], say: 'Go-live: TBC · ประตูยังไม่เปิด' }
      ],
      code: { lang: 'text', title: 'Project timeline · Client S/4HANA', lines: [
        '16-Jul-2026      Roll-in · Realize · FUT',
        'system           DEV FUT',
        '1-Oct            SIT · QAS',
        '24-Nov – 18-Dec  KUT (TAX-405 = 26-Nov) · 300 training',
        '2027             EUT · UAT',
        'TBC              Go-live',
        'Roles            1 WRICEF owner · 4 FUT · 5 SIT',
        '                 2 FI doc verification',
        'Systems          JIRA · TestRail',
        'source           FD / Blueprint / สิ่งที่เห็นในระบบ'
      ] },
      result: { title: 'เส้นทางของ Lab', head: ['ช่วง', 'ระบบ', 'Role'], rows: [
        ['FUT', 'DEV', '4 · FUT'],
        ['SIT', 'QAS', '5 · SIT · 2 · FI doc verification'],
        ['KUT', '300 training', '3 · KUT'],
        ['EUT · UAT', '2027', ''],
        ['Go-live', 'TBC', '']
      ], note: 'Lab เรียงตามเส้นทางเดียวกัน: Foundation → My 5 WRICEFs → Roles 2–5 → Decisions' }
    },
    {
      id: 'fut', name: 'FUT บน DEV',
      blurb: 'Role 4: เทสทีละ object บน DEV · ไม่ตรง FD ก็เปิด defect ใน JIRA',
      token: { part: 'crate', label: 'WRICEF' },
      stream: { count: 0 },
      camera: { at: ['fd', 'dev', 'fut', 'jira'], yaw: .45, pitch: .55 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [1, 2], say: 'Role 4 · Plan on a page SG1–SG12 · WRICEF lifecycle · test phases' },
        { at: 'dev', act: 'process', level: 1, code: [6, 6], say: 'DEV คือระบบของ FUT · Roll-in · Realize ตั้งแต่ 16-Jul-2026' },
        { at: 'fut', act: 'fail', level: 1, code: [3, 4], say: 'FUT loop: ผลไม่ตรง FD · diagnostics: document trace · three-layer',
          emit: [{ token: 'ticket', to: 'jira', kind: 'air', label: 'defect' }] },
        { at: 'fut', act: 'retest', level: 1, code: [5, 5], say: 'เปิด defect ตาม JIRA format แล้ว retest · FUT backlog ปิดทีละข้อ' }
      ],
      code: { lang: 'text', title: 'Role 4 · Delivery & FUT', lines: [
        'Plan on a page      SG1–SG12',
        'WRICEF lifecycle · test phases',
        'FUT loop',
        'diagnostics         document trace · three-layer · row ladder',
        'JIRA format · FUT backlog',
        'system              DEV FUT',
        'when                ทุกครั้งที่เทส / เปิด defect'
      ] },
      result: { title: 'FUT loop', head: ['ขั้น', 'ที่ไหน'], rows: [
        ['เทส object', 'DEV'],
        ['ผลไม่ตรง FD', 'defect ใน JIRA'],
        ['แก้แล้ว', 'retest']
      ], note: 'Role 4 ใช้ทุกครั้งที่เทส / เปิด defect' }
    },
    {
      id: 'sit', name: 'SIT บน QAS · FB03',
      blurb: 'Role 5 เทสข้ามโมดูลบน QAS · Role 2 ตรวจเอกสารทุก Tax step ด้วย FB03',
      token: { part: 'idoc', label: 'Tax step' },
      camera: { at: ['fut', 'qas', 'fb03', 'trn', 'jira'], yaw: .45, pitch: .66, fit: .85 },
      steps: [
        { at: 'fut', act: 'test', level: 1, code: [1, 1], say: 'Object ผ่าน FUT แล้วจึงเข้า SIT' },
        { at: 'qas', act: 'import', level: 2, code: [2, 4], say: 'SIT เริ่ม 1-Oct-2026 บน QAS · script columns · check block' },
        { at: 'fb03', act: 'inspect', level: 2, code: [6, 8], say: 'Role 2: 11 ช่องที่ต้องถูก · กฎ LC 3 ข้อ · 5 quick checks · FB03' },
        { at: 'fb03', act: 'inspect', level: 2, code: [9, 9], say: 'Tax steps IG-MY-004 / IG-MM-002 / IG-MY-002 ตาม evidence standard',
          emit: [{ token: 'ticket', to: 'jira', kind: 'air', label: 'evidence' }] }
      ],
      code: { lang: 'text', title: 'Role 5 · SIT · Role 2 · FB03', lines: [
        'FUT ผ่าน -> SIT',
        'Role 5   SIT Execution  ตั้งแต่ 1-Oct-2026',
        'system   QAS',
        'script columns · check block · 2 document patterns',
        'evidence standard · scenario status · WRICEF test gates',
        'Role 2   FI document verification',
        '         11 ช่องที่ต้องถูกในทุก Tax step',
        '         กฎ LC 3 ข้อ · 5 quick checks · TAX-ENH-4 · FB03',
        'focus    IG-MY-004 / IG-MM-002 / IG-MY-002'
      ] },
      result: { title: 'SIT Tax steps · focus 16-Oct', head: ['Tax step', 'ตาม'], rows: [
        ['IG-MY-004', 'evidence standard'],
        ['IG-MM-002', 'evidence standard'],
        ['IG-MY-002', 'evidence standard']
      ], note: 'Role 2 ใช้ทุก Tax step ใน SIT · CoCds TH01 · MY01 · MM01 · OM01' }
    },
    {
      id: 'kut', name: 'KUT · TAX-405',
      blurb: 'Role 3 สอน key user บน 300 training: TAX-405 วันที่ 26-Nov',
      token: { part: 'doc', label: 'TAX-405' },
      stream: { count: 0 },
      camera: { at: ['trn', 'kut', 'uat', 'jira'], yaw: .2, pitch: .55 },
      steps: [
        { at: 'trn', act: 'process', level: 3, code: [2, 3], say: 'KUT 24-Nov – 18-Dec บน 300 training' },
        { at: 'kut', act: 'write', level: 3, code: [4, 5], say: 'Tax course programme (re-plan Oct) · tracker formulas · deck template' },
        { at: 'kut', act: 'review', level: 3, code: [6, 8], say: 'TAX-405 slides 22–23 · 27–28 · 33 + demo 24/30/34' },
        { at: 'kut', act: 'sign', level: 3, code: [2, 2], say: 'TAX-405 = 26-Nov · slide map + capture พร้อมก่อนวันสอน' },
        { at: 'uat', act: 'approve', level: 4, code: [10, 10], say: 'ต่อจาก KUT: 2027 EUT · UAT' }
      ],
      code: { lang: 'text', title: 'Role 3 · KUT preparation', lines: [
        'Role 3   KUT Preparation & Planning',
        'KUT      24-Nov – 18-Dec   (TAX-405 = 26-Nov)',
        'system   300 training',
        'Tax course programme   re-plan Oct',
        'tracker formulas · deck template',
        'TAX-405  slide map + capture',
        '         slides 22–23 · 27–28 · 33',
        '         demo 24/30/34',
        'also     TAX-402 · TAX-401-1',
        'next     2027 EUT · UAT'
      ] },
      result: { title: 'KUT', head: ['', 'วันที่'], rows: [
        ['KUT', '24-Nov – 18-Dec'],
        ['TAX-405', '26-Nov'],
        ['EUT · UAT', '2027']
      ], note: 'TAX-405 slides 22–23 · 27–28 · 33 + demo 24/30/34 คือ focus ของ 16-Oct' }
    },
    {
      id: 'owner', name: 'Role 1 · focus 16-Oct',
      blurb: 'WRICEF owner ห้าตัว: งานค้างของแต่ละตัว ณ 16-Oct-2026',
      token: { part: 'crate', label: 'RPT-1' },
      stream: { count: 0 },
      camera: { at: ['fd', 'dev', 'fut', 'jira', 'kut'], yaw: .15, pitch: .6 },
      steps: [
        { at: 'fd', act: 'review', level: 0, code: [1, 1], say: 'Role 1 · WRICEF owner: RPT-1 · RPT-2 · FRM-1 · ENH-1 · FRM-2' },
        { at: 'fd', act: 'write', level: 0, code: [5, 5], say: 'ENH-1: ADRC trace (Tambon) ก่อนเขียน mapping' },
        { at: 'dev', act: 'process', level: 1, code: [3, 3], say: 'RPT-2 multi-PC Total: fix ให้เหมือน RPT-6 · cash call ใน all company codes' },
        { at: 'fut', act: 'retest', level: 1, code: [2, 2], say: 'RPT-1 multi-invoice fix + split lines (TKT-01) retest · กฎแบ่ง WHT รอ D3' },
        { at: 'fut', act: 'test', level: 1, code: [4, 4], say: 'FRM-1: raise vendor-copy + alternative payee พร้อม specimens',
          emit: [{ token: 'ticket', to: 'jira', kind: 'air', label: 'FRM-1' }] }
      ],
      code: { lang: 'text', title: 'My current focus · backlog 16-Oct', lines: [
        'Role 1   RPT-1 · RPT-2 · FRM-1 · ENH-1 · FRM-2',
        'RPT-1    multi-invoice fix + split lines (TKT-01) retest',
        'RPT-2    multi-PC Total: fix ให้เหมือน RPT-6',
        'FRM-1    raise vendor-copy + alternative payee + specimens',
        'ENH-1    ADRC trace (Tambon) ก่อนเขียน mapping',
        'D3       กฎแบ่ง WHT รอ team lead'
      ] },
      result: { title: 'Focus · 16-Oct-2026', head: ['Object', 'งานค้าง'], rows: [
        ['RPT-1', 'multi-invoice fix + split lines (TKT-01) retest'],
        ['RPT-2', 'multi-PC Total ให้เหมือน RPT-6'],
        ['FRM-1', 'vendor-copy + alternative payee'],
        ['ENH-1', 'ADRC trace (Tambon)']
      ], note: 'รายละเอียดของแต่ละตัวอยู่ในหน้า My 5 WRICEFs และหน้าของ object' }
    }
  ]
});
