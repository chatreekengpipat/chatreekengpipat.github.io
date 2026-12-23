/* Scenario stage · fi-tax-lab/blueprint.html · world "systems", movers kit.
   The system integration landscape as a "Z": capture and the S/4HANA core run
   along the back, a mobile robot crosses the floor, and compliance, approval,
   submit / pay and archive run along the front. S/4HANA is the hub.
   Every system, step, WRICEF id and rule below is printed on the page. */
CKStage.define('lab-blueprint', {
  world: 'systems',
  hub: 's4',
  tags: 'B',
  levels: ['Capture', 'S/4 core', 'Compliance', 'Approve', 'Submit · pay', 'Archive'],
  camera: { yaw: -.3, pitch: .66, phone: { pitch: .72 } },
  stations: [
    { id: 'bn', part: 'queue', at: [-4.8, -2.2], opt: { name: 'BN', slots: 5, fill: 2 }, label: 'BN workflow', sub: 'payment init · vendor invoice',
      about: 'Workflow กลาง: payment initiation (tax team = internal vendor) + vendor invoice processing' },
    { id: 'vim', part: 'gateway', at: [-2.4, -2.2], opt: { name: 'VIM' }, label: 'OpenText VIM', sub: 'tax screening · tax code',
      about: 'Vendor Invoice Mgmt: รับ invoice, tax screening/advisory (MY/MM), review/update tax code, payment request' },
    { id: 's4', part: 'tower', at: [0, -2.2], opt: { name: 'S/4HANA', tall: true }, label: 'S/4HANA', sub: 'tax engine · ACDOCA · WRICEF',
      about: 'FI/tax engine: posting, tax determination (tax codes → OB40), Extended WHT, tax ledgers 0L/T1, ACDOCA, WRICEF programs' },
    { id: 'recon', part: 'loader', at: [2.4, -2.2], opt: { name: 'RECON' }, label: 'Verify + recon', sub: 'report ต้อง = GL',
      about: 'Backbone ขั้น 4: verify + reconcile · report ต้อง = GL' },
    { id: 'sac', part: 'monitor', at: [4.8, -2.2], opt: { screens: 3, alertAt: 2 }, label: 'SAC', sub: 'PITA · GloBE · deferred tax',
      about: 'SAP Analytics Cloud: PITA, BEPS/GloBE, deferred/current tax, cost recovery, tax analysis' },
    { id: 'drc', part: 'desk', at: [-4.8, 2.2], opt: { name: 'DRC' }, label: 'SAP DRC', sub: 'P.P.30 text file · e-Tax',
      about: 'P.P.30 text file (input จาก TAX-RPT-6), e-tax invoice listing, MY e-invoice · DRC statutory forms ไม่ใช้ (CR-A dropped)' },
    { id: 'doa', part: 'stamp', at: [-2.4, 2.2], opt: { name: 'DOA' }, label: 'Review · DoA', sub: 'Tax Manager · Finance Manager',
      about: 'Backbone ขั้น 6–7: review + comment โดย Tax Manager / Finance Manager แล้ว approve ตาม DoA' },
    { id: 'portal', part: 'gateway', at: [0, 2.2], opt: { name: 'PORTAL' }, label: 'Tax Portal', sub: 'RD · MySST · IRD',
      about: 'ยื่น + รับ receipt: RD e-filing (TH), MySST (MY), IRD (MM)' },
    { id: 'bank', part: 'tower', at: [2.4, 2.2], opt: { name: 'BANK' }, label: 'Banks · e-WHT', sub: 'จ่าย RD ใน 4 วัน',
      about: 'e-WHT: ธนาคารจ่าย WHT ให้ RD ใน 4 วัน, FX = BOT rate T-2, ออกหลักฐานแทน (ไม่ 50BIS ผ่าน DRC)' },
    { id: 'xecm', part: 'vault', at: [4.8, 2.2], opt: { name: 'XECM' }, label: 'xECM', sub: 'แบบ · receipt · 50BIS',
      about: 'จัดเก็บเอกสาร: แบบยื่น, receipt, 50BIS, working paper ตาม retention (tax มีสิทธิ์ display)' }
  ],
  tracks: [
    { id: 'capture', kind: 'belt', via: ['bn', 'vim'] },
    { id: 'core', kind: 'pipe', via: ['vim', 's4', 'recon'] },
    { id: 'analytics', kind: 'rail', via: ['recon', 'sac'] },
    { id: 'cross', kind: 'amr', via: ['recon', 'drc'], opt: { speed: 1.5 } },
    { id: 'comply', kind: 'belt', via: ['drc', 'doa', 'portal', 'bank', 'xecm'] }
  ],
  scenarios: [
    {
      id: 'backbone', name: 'Backbone 10 ขั้น',
      blurb: 'มาตรฐานเดียวทุกภาษี: คัดกรอง, รัน report, recon, เตรียมแบบ, อนุมัติ, ยื่น, จ่าย, archive',
      token: { part: 'idoc', label: 'Tax run' },
      stream: { count: 1 },
      steps: [
        { at: 'vim', act: 'map', level: 0, code: [2, 2], say: '2 คัดกรอง: tax screening ใน VIM · review / update tax code' },
        { at: 's4', act: 'process', level: 1, code: [3, 3], say: '3 รัน WRICEF report / program บน S/4HANA (custom Z-report)' },
        { at: 'recon', act: 'reconcile', level: 1, code: [4, 4], say: '4 verify + reconcile: report ต้อง = GL' },
        { at: 'drc', act: 'write', level: 2, code: [5, 5], say: '5 เตรียมแบบ: draft ใน SAP DRC หรือ manual (paper / online form)' },
        { at: 'doa', act: 'approve', level: 3, code: [6, 7], say: '6–7 review + approve ตาม DoA · Tax Manager / Finance Manager' },
        { at: 'portal', act: 'pass', level: 4, code: [8, 8], say: '8 ยื่น (submit): Online Portal / paper' },
        { at: 'bank', act: 'send', level: 4, code: [9, 9], say: '9 จ่ายเงิน: AP ผ่าน VIM / BN · e-WHT ผ่าน bank' },
        { at: 'xecm', act: 'store', level: 5, code: [10, 10], say: '10 รับ receipt + archive: xECM / Document Center' }
      ],
      code: { lang: 'text', title: 'Process backbone · มาตรฐานเดียวทุกภาษี', lines: [
        '1   แชร์ข้อมูล / trial balance      revenue · expense · asset',
        '2   คัดกรอง / extract               tax screening ใน VIM',
        '3   รัน WRICEF report / program     S/4HANA (custom Z-report)',
        '4   verify + reconcile              report ต้อง = GL',
        '5   เตรียมแบบ / ฟอร์ม draft          SAP DRC หรือ manual',
        '6   review + comment            Tax Manager / Finance Manager',
        '7   approve (per DoA)               digital / physical sign-off',
        '8   ยื่น (submit)                    Online Portal / paper',
        '9   จ่ายเงิน                      AP ผ่าน VIM/BN · e-WHT ผ่าน bank',
        '10  รับ receipt + archive            xECM / Document Center'
      ] },
      result: { title: 'System integration landscape', head: ['ช่วง', 'ระบบ'], rows: [
        ['Capture', 'Business Network · OpenText VIM'],
        ['Core', 'S/4HANA'],
        ['Compliance', 'SAP DRC · SAC'],
        ['Submit & Pay', 'Online Tax Portals · Banks'],
        ['Archive', 'xECM / Doc Center']
      ], note: 'ทุก L4 คือ backbone นี้ + WRICEF / แบบยื่นเฉพาะของตัวเอง' }
    },
    {
      id: 'vat', name: 'Indirect .02 · P.P.30',
      blurb: 'VAT ไทย: invoice ผ่าน VIM, deferred VAT, RPT-6 แล้ว DRC ทำ P.P.30 text file',
      token: { part: 'idoc', label: 'Vendor invoice' },
      camera: { at: ['bn', 'vim', 's4', 'recon', 'drc', 'doa', 'portal'], yaw: -.45, pitch: .6 },
      steps: [
        { at: 'bn', act: 'enqueue', level: 0, code: [1, 1], say: 'Vendor invoice เข้า Business Network (BN) workflow กลาง' },
        { at: 'vim', act: 'map', level: 0, code: [2, 2], say: 'VIM รับ invoice · screen / update tax code' },
        { at: 's4', act: 'process', level: 1, code: [3, 3], say: 'Transfer deferred VAT: TAX-ENH-8 (input รอเคลม → input ปกติ)' },
        { at: 's4', act: 'send', level: 1, code: [4, 4], say: 'Run indirect tax report: TAX-RPT-6 Net VAT Clearing Report + PP30' },
        { at: 'recon', act: 'reconcile', level: 1, code: [5, 5], say: 'Recon: report ต้อง = GL' },
        { at: 'drc', act: 'write', level: 2, code: [6, 6], say: 'SAP DRC ทำ P.P.30 text file จาก TAX-RPT-6 (ไม่ใช้ DRC statutory forms)' },
        { at: 'doa', act: 'approve', level: 3, code: [7, 7], say: 'Review / approve ตาม DoA ก่อนยื่น' },
        { at: 'portal', act: 'pass', level: 4, code: [8, 8], say: 'Submit: RD e-filing (TH)' }
      ],
      code: { lang: 'text', title: 'L4 01.01.07.02 · Indirect', lines: [
        'รับ invoice (VIM) · BN workflow กลาง',
        'screen / update tax code',
        'transfer deferred VAT        TAX-ENH-8',
        'run indirect tax report      TAX-RPT-6 · RPT-10 · RPT-11 ...',
        'recon                        report = GL',
        'เตรียมแบบ (DRC)               P.P.30 text file จาก RPT-6',
        'review / approve             DoA',
        'submit -> pay -> archive'
      ] },
      result: { title: 'Indirect .02', head: ['ขั้น', 'WRICEF / ระบบ'], rows: [
        ['Transfer deferred VAT', 'TAX-ENH-8'],
        ['Net VAT + PP30', 'TAX-RPT-6'],
        ['P.P.30 text file', 'SAP DRC'],
        ['Submit', 'RD e-filing']
      ], note: 'ทุก process มีขั้น Transfer Deferred VAT และ DoA approval ก่อนยื่น' }
    },
    {
      id: 'wht', name: 'WHT-TH .03* · e-WHT',
      blurb: 'WHT ไทย: แบบและไฟล์ออกจาก ZTAXB_R01 ไม่ใช่ DRC · ธนาคารจ่าย e-WHT ใน 4 วัน',
      token: { part: 'doc', label: 'PND · 50BIS' },
      camera: { at: ['s4', 'recon', 'drc', 'doa', 'portal', 'bank', 'xecm'], yaw: -.15, pitch: .62 },
      steps: [
        { at: 's4', act: 'process', level: 1, code: [1, 1], say: 'Auto WHT FX update: TAX-ENH-2 (ZTAXA_R03)' },
        { at: 's4', act: 'send', level: 1, code: [2, 3], say: 'Generate 50BIS (FRM-3) แจก vendor · compile monthly · PND forms / files' },
        { at: 'recon', act: 'reconcile', level: 1, code: [4, 4], say: 'Check GL → validate' },
        { at: 'drc', act: 'review', level: 2, code: [5, 5], say: 'แบบ / ใบแนบ / ไฟล์ WHT ไทยออกจาก ZTAXB_R01 ไม่ใช่ DRC (FRM-5 ยกเลิก)' },
        { at: 'doa', act: 'approve', level: 3, code: [6, 6], say: 'Review / approve ตาม DoA' },
        { at: 'portal', act: 'pass', level: 4, code: [7, 7], say: 'Submit RD: paper / e-WHT' },
        { at: 'bank', act: 'send', level: 4, code: [8, 8], say: 'e-WHT: ธนาคารจ่าย WHT ให้ RD ใน 4 วัน · FX = BOT rate T-2' },
        { at: 'xecm', act: 'store', level: 5, code: [9, 9], say: 'Archive: แบบยื่น, receipt, 50BIS ใน xECM / Doc Center' }
      ],
      code: { lang: 'text', title: 'L4 01.01.07.03* · WHT-TH', lines: [
        'auto WHT FX update           TAX-ENH-2 (ZTAXA_R03)',
        'generate 50BIS + แจก vendor  TAX-FRM-3',
        'compile monthly -> generate PND forms / files',
        'check GL -> validate',
        'แบบ / ใบแนบ / ไฟล์           ZTAXB_R01 (TAX-FRM-5 ยกเลิก)',
        'review / approve             DoA',
        'submit RD                    paper / e-WHT',
        'e-WHT                        bank จ่าย RD ใน 4 วัน · BOT T-2',
        'archive                      xECM / Doc Center'
      ] },
      result: { title: 'WHT-TH .03* · WRICEF', head: ['WRICEF', 'ทำอะไร'], rows: [
        ['TAX-ENH-2', 'WHT FX update'],
        ['TAX-FRM-3', '50BIS'],
        ['TAX-FRM-1 · FRM-4', 'ใบแนบ PDF'],
        ['TAX-ENH-1 · ENH-5 · ENH-6', 'text files'],
        ['TAX-RPT-1 · RPT-13', 'recon · listing']
      ], note: 'ห้ามออก 50BIS ผ่าน DRC · e-WHT ธนาคารออกหลักฐานแทน' }
    },
    {
      id: 'direct', name: 'Direct .01 · SAC',
      blurb: 'CIT + PITA: extract reports, prepare tax comp แล้ววิเคราะห์ใน SAC',
      token: { part: 'packet', label: 'Tax comp' },
      camera: { at: ['vim', 's4', 'recon', 'sac'], yaw: -.6, pitch: .55 },
      steps: [
        { at: 's4', act: 'process', level: 1, code: [1, 2], say: 'Extract reports: TAX-RPT-5 · RPT-9 · RPT-25 · RPT-26' },
        { at: 'recon', act: 'reconcile', level: 1, code: [3, 3], say: 'ขอข้อมูล F&A → prepare tax comp' },
        { at: 'sac', act: 'trend', level: 2, code: [4, 5], say: 'SAC: PITA · GloBE · deferred / current tax · cost recovery' },
        { at: 'sac', act: 'clear', level: 2, code: [6, 7], say: 'SAC-RPT-1 Cost Recovery · SAC-RPT-2 BEPS 2.0 GloBE Return' }
      ],
      code: { lang: 'text', title: 'L4 01.01.07.01 · Direct', lines: [
        'Direct Tax (CIT, PITA)  advance / quarterly / annual',
        'extract reports   TAX-RPT-5 · RPT-9 · RPT-25 · RPT-26',
        'ขอข้อมูล F&A -> prepare tax comp -> review / approve',
        'SAC   PITA · BEPS/GloBE · deferred/current tax',
        '      cost recovery · tax analysis',
        'SAC-RPT-1  Tax Report for Cost Recovery',
        'SAC-RPT-2  BEPS 2.0 · GloBE Return report',
        'แบบ   PND50/51 · ภ.ง.ป.70/71 · GloBE/CbCR'
      ] },
      result: { title: 'Direct .01', head: ['', ''], rows: [
        ['ภาษี', 'CIT · PITA · Pillar Two'],
        ['แบบ', 'PND50/51 · ภ.ง.ป.70/71 · GloBE/CbCR'],
        ['Analytics', 'SAC-RPT-1 · SAC-RPT-2 · SAC-RPT-5 · SAC-RPT-6']
      ], note: 'Client = ปิโตรเลียม: เสีย CIT + PITA · Segment = tax regime ขับการแยกภาษี' }
    },
    {
      id: 'drcform', name: 'DRC form · dropped',
      blurb: 'BPE ยังเขียนว่าแบบ WHT ออกจาก DRC แต่ CR-A dropped: ถูกตีกลับที่ review',
      token: { part: 'doc', label: 'PND form' },
      stream: { count: 0 },
      camera: { at: ['s4', 'recon', 'drc', 'doa'], yaw: -.35, pitch: .58 },
      steps: [
        { at: 's4', act: 'process', level: 1, code: [1, 1], say: 'BPE ยังเขียน DRC ให้แบบ WHT (TAX-FRM-5)' },
        { at: 'recon', act: 'reconcile', level: 1, code: [2, 2], say: 'Report = GL แล้ว พร้อมเตรียมแบบ' },
        { at: 'drc', act: 'write', level: 2, code: [3, 4], say: 'DRC statutory forms ไม่ใช้: CR-A dropped, Jul-2026' },
        { at: 'doa', act: 'reject', level: 3, code: [5, 6], say: 'TAX-FRM-5 ถูกยกเลิก · แบบ WHT ไทยออกจาก ZTAXB_R01 output groups' }
      ],
      code: { lang: 'text', title: 'DRC · ใช้กับอะไร', lines: [
        'BPE        แบบ PND ผ่าน DRC  (TAX-FRM-5)',
        'recon      report = GL',
        'DRC ใช้    P.P.30 text file · e-Tax listing · MY e-invoice',
        'DRC ไม่ใช้  statutory forms  (CR-A dropped, Jul-2026)',
        'TAX-FRM-5  ยกเลิก',
        'WHT ไทย    แบบ / ใบแนบ / ไฟล์ จาก ZTAXB_R01 output groups'
      ] },
      result: { title: 'แบบไหนออกจากไหน', head: ['ผลลัพธ์', 'ออกจาก'], rows: [
        ['P.P.30 text file', 'SAP DRC (จาก TAX-RPT-6)'],
        ['e-Tax listing · MY e-invoice', 'SAP DRC'],
        ['แบบ / ใบแนบ / ไฟล์ WHT ไทย', 'ZTAXB_R01 output groups'],
        ['50BIS', 'ไม่ผ่าน DRC']
      ], note: 'แม้ BPE ยังเขียน DRC: TAX-FRM-5 ถูกยกเลิก และแบบ WHT ไทยออกจาก ZTAXB_R01' }
    }
  ]
});
