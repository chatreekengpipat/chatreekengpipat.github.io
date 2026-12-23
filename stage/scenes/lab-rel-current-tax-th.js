/* Scenario stage · fi-tax-lab/rel-current-tax-th.html · worlds "taxline" + "ledger", movers kit.
   A T-junction: the GL node arm (ACDOCA, ZTAXA_T01) and the UP node arm (flat file,
   ZTAXA_T03) meet on one turn unit and run down the stem through the CL formula and the
   rate splitter; two arms hand the result to the LCF store and the control balance.
   Hub: the ZTAXA_R05 controller. Every table, node, rate and figure is on the page. */
CKStage.define('lab-rel-current-tax-th', {
  world: ['taxline', 'ledger'],
  hub: 'hub',
  tags: 'C',
  levels: ['Source', 'Mapping', 'Formula', 'Rate', 'Control'],
  camera: { yaw: .5, pitch: .6, phone: { pitch: .66 } },
  stations: [
    { id: 'gl', part: 'ledger:slabs', at: [-4.8, -2.4], opt: { name: 'ACDOCA', layers: 3, tags: ['HSL', 'KSL', 'OSL'] }, label: 'GL node', sub: 'ACDOCA · HSL / KSL / OSL',
      about: 'LC1 = HSL / RHCUR · LC2 = KSL / RKCUR · LC3 = OSL / ROCUR · ข้อมูลตีราคาใหม่อยู่ที่ LC3' },
    { id: 'map', part: 'ledger:table', at: [-2.4, -2.4], opt: { name: 'ZTAXA_T01', rows: 5, row: 3 }, label: 'GL mapping', sub: 'ZTAXA_T01 · Valid From / To',
      about: 'หาเลขบัญชี RACCT ผ่าน item type ใน layout · *999999999 รวม A999X042 + B_PC07 + C_PC34 ในแถวเดียว' },
    { id: 'file', part: 'printer', at: [4.8, -2.4], flip: true, opt: { label: 'ZTAXA_R06' }, label: 'Flat file', sub: 'ZTAXA_R06 · upload',
      about: 'UP node: flat file อัปโหลดด้วย ZTAXA_R06 · แก้โดยอัปโหลดใหม่ทับ' },
    { id: 'upl', part: 'ledger:table', at: [2.4, -2.4], flip: true, opt: { name: 'ZTAXA_T03', rows: 4, row: 2 }, label: 'UP node', sub: 'ZTAXA_T03 · RLDNR',
      about: 'เพิ่ม RLDNR (Ledger) · check table = FINSC_LD_CMP กันไม่ให้ใส่ ledger ที่บริษัทนั้นไม่มี' },
    { id: 'calc', part: 'drum', at: [0, 0], rot: -Math.PI / 2, opt: { label: 'ZTAXA_T06', steps: 5, ring: 3 }, label: 'CL node', sub: 'ANNUAL (P/L) AFTER LCF',
      about: 'ANNUAL (P/L) AFTER LCF = ANNUAL (P/L) − ALLOWANCES − LCF − LCF adjustment · ใช้กับทุก layout' },
    { id: 'rate', part: 'splitter', at: [0, 2.4], rot: -Math.PI / 2, opt: { label: 'T04 / T11', lanes: 2, lane: 1 }, label: 'Rate 3% / 20%', sub: 'ZTAXA_T04 · ZTAXA_T11',
      about: 'IBC: trading partner (VBUND) ใน ZTAXA_T04 = intercompany → 3% · ไม่ใช่ → 20% · ZTAXA_T11 = tax rate for tax filing' },
    { id: 'lcf', part: 'ledger:table', at: [-2.6, 2.4], flip: true, opt: { name: 'ZTAXB_T01', rows: 4, row: 2 }, label: 'LCF store', sub: 'ZTAXB_T01 · TAX-RPT-5',
      about: 'ปุ่ม “Update table for LCF” บนหน้า output เขียนค่าลง ZTAXB_T01 · ปีหน้าโผล่เป็น Loss carried forward' },
    { id: 'check', part: 'balance', at: [2.6, 2.4], opt: { label: 'D - C' }, label: 'Control', sub: 'Check difference · TB = Tax',
      about: 'IBC-T: Check difference = D − C ควรเป็น 0 · BOI: ยอดรวมฝั่ง TB = ยอดรวมฝั่ง Tax closing' },
    { id: 'hub', part: 'controller', at: [-4.6, 0.7], opt: { name: 'ZTAXA_R05', deck: .6 }, label: 'ZTAXA_R05', sub: 'TAX-RPT-3 · Current Tax TH',
      about: 'เครื่องคำนวณภาษีเงินได้นิติบุคคลรายเดือน · Monthly + Ad Hoc · มี option รัน background' }
  ],
  tracks: [
    { id: 'glArm', kind: 'belt', via: ['gl', 'map', [0, -2.4], 'calc'] },
    { id: 'upArm', kind: 'belt', via: ['file', 'upl'] },
    { id: 'upDrop', kind: 'arm', via: ['upl', 'calc'], opt: { side: -1, grip: .44 } },
    { id: 'stem', kind: 'belt', via: ['calc', 'rate'] },
    { id: 'toLcf', kind: 'arm', via: ['rate', 'lcf'], opt: { side: -1, grip: .44 } },
    { id: 'toCheck', kind: 'arm', via: ['rate', 'check'], opt: { side: 1, grip: .44 } }
  ],
  scenarios: [
    {
      id: 'cit', name: 'CIT_TH · ภาษีค้างจ่าย',
      blurb: 'กำไรบัญชี ± permanent / temporary diff − allowances / LCF × tax rate = ภาษีค้างจ่าย',
      token: { part: 'doc', label: 'TH01 · CIT_TH', opt: { state: 'open' } },
      steps: [
        { at: 'gl', act: 'read2', level: 0, code: [1, 2], say: 'GL node: ACDOCA ตามสกุลที่เลือก (default LC2 = KSL / RKCUR)' },
        { at: 'map', act: 'key', level: 1, code: [3, 4], say: 'ZTAXA_T01 หา RACCT ผ่าน item type · Valid From / To ให้รันย้อนหลังได้' },
        { at: 'calc', act: 'spin', level: 2, code: [5, 7], say: 'CL node: ANNUAL (P/L) − ALLOWANCES − LCF − LCF adjustment' },
        { at: 'rate', act: 'route1', level: 3, code: [8, 8], set: { state: 'posted' }, say: 'กำไรทางภาษี × อัตรา (ZTAXA_T11) = ภาษีที่ต้องตั้งค้างจ่าย' },
        { at: 'lcf', act: 'write', level: 4, code: [9, 10], say: 'ปุ่ม “Update table for LCF” → ZTAXB_T01 · ยอดเดบิต = ขาดทุน ยกไปปีหน้า' }
      ],
      code: { lang: 'config', title: 'ZTAXA_R05 · สูตรกลาง', lines: [
        'GL node   ACDOCA via ZTAXA_T01 (RACCT per item type)',
        '          LC1 HSL/RHCUR · LC2 KSL/RKCUR · LC3 OSL/ROCUR',
        'ZTAXA_T01 Valid From / Valid To',
        '          *999999999 = A999X042 + B_PC07 + C_PC34',
        'ANNUAL (PROFIT)/LOSS AFTER LCF',
        '  = ANNUAL (PROFIT)/LOSS - ALLOWANCES',
        '  - Loss carried forward (ZTAXB_T01) - LCF adjustment',
        'x tax rate (ZTAXA_T11) = ภาษีค้างจ่าย',
        'Update table for LCF -> ZTAXB_T01',
        'ปีหน้า: โผล่เป็น "Loss carried forward"'
      ] },
      result: { title: '3 ประเภท node', head: ['Node', 'แหล่งข้อมูล', 'แก้ไขยังไง'], rows: [
        ['GL', 'ACDOCA ผ่าน ZTAXA_T01', 'แก้ mapping หรือเอกสาร'],
        ['UP', 'flat file → ZTAXA_T03', 'อัปโหลดใหม่ทับ'],
        ['CL', 'สูตรจาก node อื่น', 'แก้ต้นทาง']
      ], note: 'สูตรกลางใช้กับทุก layout: CIT_TH · PITA1_TH · PITA3_TH · PSC_TH · SEG-J · IBC-S · IBC-T · BOI' }
    },
    {
      id: 'up', name: 'UP node · flat file',
      blurb: 'รายการปรับปรุงจากไฟล์: ZTAXA_R06 → ZTAXA_T03 ต้องระบุว่าปรับที่ ledger ไหน',
      token: { part: 'file', label: 'flat file', opt: { state: 'open', ext: 'TXT' } },
      camera: { yaw: .75 },
      steps: [
        { at: 'file', act: 'print', level: 0, code: [1, 1], say: 'UP node: flat file อัปโหลดด้วยโปรแกรม ZTAXA_R06' },
        { at: 'upl', act: 'write', level: 1, code: [2, 3], set: { state: 'posted' }, say: 'เก็บใน ZTAXA_T03 · เพิ่ม RLDNR เพราะ S/4HANA มีหลาย ledger (0L, T1)' },
        { at: 'calc', act: 'select3', level: 2, code: [4, 5], say: 'ประเภท node ระบุอยู่ใน ZTAXA_T06 · ไม่ต้องเดา' },
        { at: 'calc', act: 'spin', level: 2, code: [6, 6], say: 'CL node แก้ไม่ได้โดยตรง · ต้องแก้ node ต้นทางที่ป้อนเข้าสูตร' }
      ],
      code: { lang: 'text', title: 'ตัวเลขผิด? ถามก่อนว่าเป็น node ไหน', lines: [
        'UP   flat file (ZTAXA_R06) -> ZTAXA_T03 · อัปโหลดใหม่ทับ',
        '     RLDNR (Ledger) · check table FINSC_LD_CMP',
        '     S/4HANA มีหลาย ledger (0L, T1 ...)',
        'type ประเภท node ระบุอยู่ใน ZTAXA_T06',
        'GL   ไล่ mapping ZTAXA_T01 + ACDOCA',
        'CL   ไล่ node ต้นทางที่ป้อนเข้าสูตร'
      ] },
      result: { title: 'ZTAXA_T03 · delta', head: ['Field', 'Delta', 'Type'], rows: [
        ['RLDNR (Ledger)', 'เพิ่มใหม่', 'CHAR 2'],
        ['check table', 'FINSC_LD_CMP', 'ledger ต่อ company code']
      ], note: 'รายการปรับปรุงที่อัปโหลดต้องระบุว่าปรับที่ ledger ไหน' }
    },
    {
      id: 'ibct', name: 'IBC-T TH06 · 3% / 20%',
      blurb: 'อ่าน trading partner (VBUND) ระดับ line item: intercompany → 3% · ไม่ใช่ → 20%',
      token: { part: 'doc', label: 'TH06 · IBC-T', opt: { state: 'open' } },
      steps: [
        { at: 'gl', act: 'read1', level: 0, code: [1, 1], say: 'ดึงยอดจาก ACDOCA ระดับ line item · อ่าน trading partner = VBUND' },
        { at: 'map', act: 'key', level: 1, code: [2, 2], say: 'หา G/L account ที่ผูกกับ item type จาก ZTAXA_T01' },
        { at: 'calc', act: 'spin', level: 2, code: [3, 4], say: 'HCL4 Total Revenue = (HG3 หรือ HG3.1) + HG3.2 + HG3.4 + HG3.5' },
        { at: 'rate', act: 'route1', level: 3, code: [5, 5], say: 'VBUND อยู่ใน ZTAXA_T04 = intercompany → คอลัมน์ A · IBC 3%' },
        { at: 'rate', act: 'route2', level: 3, code: [6, 6], say: 'ไม่ใช่ intercompany → คอลัมน์ B · Non-IBC 20%' },
        { at: 'check', act: 'weigh', level: 4, code: [7, 8], set: { state: 'posted' }, say: 'C = A + B · Check difference = D − C = 0' }
      ],
      code: { lang: 'config', title: 'IBC-T · TH06', lines: [
        'ACDOCA line item · trading partner = VBUND',
        'ZTAXA_T01  G/L account per item type',
        'HCL4 Total Revenue',
        '  = (HG3 or HG3.1) + HG3.2 + HG3.4 + HG3.5',
        'ZTAXA_T04  intercompany -> A · IBC 3%',
        '           ไม่ใช่        -> B · Non-IBC 20%',
        'C = A + B',
        'Check difference = D - C   (should be 0)'
      ] },
      result: { title: 'IBC-T layout', head: ['คอลัมน์', 'S/4HANA', 'ความหมาย'], rows: [
        ['0% · 10%', 'ลบออก', 'ไม่ใช้แล้ว'],
        ['A · IBC 3%', 'มี', 'intercompany'],
        ['B · Non-IBC 20%', 'มี', 'ไม่ใช่ intercompany'],
        ['C · Total', 'เพิ่มใหม่', 'C = A + B']
      ], note: 'Check difference คือ built-in control: D คือยอดจริงจาก GL · C คือยอดที่ถูกปันแล้ว' }
    },
    {
      id: 'boi', name: 'BOI TH07 · เพดาน 2%',
      blurb: 'ดอกเบี้ยออมทรัพย์มีเพดาน 2% ของ Direct Income ของ BOI · ส่วนเกินไป Non-BOI คู่ของมัน',
      token: { part: 'doc', label: 'TH07 · BOI 1', opt: { state: 'open' } },
      camera: { yaw: .3 },
      steps: [
        { at: 'gl', act: 'read3', level: 0, code: [1, 2], say: 'Direct income ตาม TB: BOI 1 = 1,000,000 = 27.027% ของ 3,700,000' },
        { at: 'calc', act: 'spin', level: 2, code: [3, 3], say: 'เพดาน = 2% × 1,000,000 = 20,000 · คิดจาก DI ไม่ใช่จากยอดดอกเบี้ย' },
        { at: 'rate', act: 'route1', level: 3, code: [4, 5], say: 'BOI 1 ควรได้ 25,000 + 8,108.1 = 33,108.1 → Tax closing = 20,000' },
        { at: 'rate', act: 'route2', level: 3, code: [6, 7], say: 'ส่วนเกิน 5,000 + 8,108.1 ไป Non-BOI 1 = 19,729.72' },
        { at: 'check', act: 'weigh', level: 4, code: [8, 8], set: { state: 'posted' }, say: '20,000 + 40,000 + 19,729.72 + 17,270.25 = 97,000 = TB' }
      ],
      code: { lang: 'text', title: 'เพดาน 2% (ตัวเลขจาก FD)', lines: [
        'BOI 1 Direct income 1,000,000 · 27.027% of 3,700,000',
        'BOI 2 Direct income 2,000,000 · 54.054%',
        'cap   BOI 1 = 2% x 1,000,000 = 20,000 · BOI 2 = 40,000',
        'BOI 1 25,000 (TB) + 27.027% x 30,000 = 33,108.1',
        '      Tax closing BOI 1 = 20,000',
        'excess 5,000 + 8,108.1 = 13,108.1 -> Non-BOI 1',
        'Non-BOI 1 = 5,000 + 1,621.62 + 5,000 + 8,108.1 = 19,729.72',
        'check 20,000 + 40,000 + 19,729.72 + 17,270.25 = 97,000'
      ] },
      result: { title: 'Tax closing', head: ['Profit center', 'ตาม TB', 'Tax closing'], rows: [
        ['BOI 1', '25,000', '20,000'],
        ['BOI 2', '30,000', '40,000'],
        ['Non-BOI 1', '5,000', '19,729.72'],
        ['Non-BOI 2', '7,000', '17,270.25']
      ], note: 'ยอดรวมต้องไม่เปลี่ยน: 97,000 เท่ากับ TB · ส่วนเกินถูกโยนไป Non-BOI คู่ของมัน' }
    },
    {
      id: 'diff', name: 'Check difference ≠ 0',
      blurb: 'บางรายการปันไม่เข้าคอลัมน์ไหนเลย เช่น trading partner ไม่มีใน ZTAXA_T04',
      token: { part: 'doc', label: 'TH06 · D − C', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .9 },
      steps: [
        { at: 'gl', act: 'read1', level: 0, code: [1, 1], say: 'D = ยอดจริงจาก GL ราย profit center (ZTAXA_T01)' },
        { at: 'map', act: 'key', level: 1, code: [2, 2], say: 'อ่าน trading partner = VBUND ที่ระดับ line item' },
        { at: 'rate', act: 'route2', level: 3, code: [3, 4], say: 'trading partner ไม่มีใน ZTAXA_T04 → รายการปันไม่เข้าคอลัมน์ไหนเลย' },
        { at: 'check', act: 'tiltR', level: 4, code: [5, 6], set: { state: 'error' }, say: 'Check difference = D − C ≠ 0 · จุดแรกที่ต้องดูตอนกระทบยอด' }
      ],
      code: { lang: 'text', title: 'Checklist กระทบยอดรายเดือน', lines: [
        'D   ยอดจริงจาก GL (ZTAXA_T01 ราย profit center)',
        'VBUND ที่ line item -> ZTAXA_T04',
        'C   ยอดที่ถูกปันเข้า 3% / 20% แล้ว',
        'trading partner ไม่มีใน ZTAXA_T04 -> ปันไม่เข้า',
        'Check difference = D - C  ≠ 0',
        '-> จุดแรกที่ต้องดู ไม่ต้องไล่ทีละบรรทัด'
      ] },
      result: { title: '5 จุดก่อนส่งตัวเลข', head: ['#', 'ตรวจ'], rows: [
        ['1', 'node CL ทุกตัวมีต้นทางครบ'],
        ['2', 'IBC-T · Check difference = 0'],
        ['3', 'BOI · TB = Tax closing'],
        ['4', 'LCF ตรงกับ RPT-5'],
        ['5', 'manual adj 5 รายการ · เครื่องหมายถูกทิศ']
      ], note: 'ถ้า D − C ≠ 0 แปลว่ามีบางรายการปันไม่เข้าคอลัมน์ไหนเลย' }
    }
  ]
});
