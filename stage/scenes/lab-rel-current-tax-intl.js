/* Scenario stage · fi-tax-lab/rel-current-tax-intl.html · worlds "taxline" + "ledger", movers kit.
   A star: the node chain drum sits in the middle and every source comes to it from its own
   side. West: ZTAXB_T02 mapping and ACDOCA on one belt. North: the LC1 / LC2 / LC3 rollers
   (capped amount) on a robot arm. South: the ZTAXA_T02 tax rate (TAX_INFO) on a robot arm.
   East: ACL5 and the LCF store. Every table, node, layout and figure is on the page. */
CKStage.define('lab-rel-current-tax-intl', {
  world: ['taxline', 'ledger'],
  hub: 'chain',
  tags: 'N',
  levels: ['Mapping', 'Source', 'Node chain', 'Tax', 'LCF'],
  camera: { yaw: .55, pitch: .62, phone: { pitch: .68 } },
  stations: [
    { id: 'map', part: 'ledger:table', at: [-4.8, 0], opt: { name: 'ZTAXB_T02', rows: 5, row: 2 }, label: 'GL mapping', sub: 'ZTAXB_T02 · layout × com code',
      about: 'ตารางใหม่ที่รวมความต่างรายประเทศ: GL mapping, % add back, profit center, capped amount, validity' },
    { id: 'gl', part: 'ledger:slabs', at: [-2.4, 0], opt: { name: 'ACDOCA', layers: 3, tags: ['HSL', 'KSL', 'OSL'] }, label: 'ACDOCA', sub: 'GL · GL with condition',
      about: 'แหล่งหลักของทุก GL node · LC1/LC2/LC3 = HSL/KSL/OSL เหมือน RPT-3' },
    { id: 'chain', part: 'drum', at: [0.3, 0], opt: { label: 'NODE CHAIN', steps: 7, ring: 4 }, label: 'Node chain', sub: 'HG1 → HC3 → ACL1 → ACL3',
      about: 'โครงกระดูกที่ทุก layout ใช้ร่วมกัน: Standard 3 ต้น CIT / PITA / PSC + country overlay' },
    { id: 'fx', part: 'rollers', at: [0.3, -2.6], rot: -Math.PI / 2, opt: { label: 'CAPPED', names: ['LC1', 'LC2', 'LC3'], roller: 2 }, label: 'LC1/LC2/LC3', sub: 'Display currency · default LC2',
      about: 'Capped amount ของ CIT_X1: LC1 ตรง ๆ · LC2 แปลงด้วย rate type ZTH · LC3 ไม่แปลง' },
    { id: 'rate', part: 'ledger:table', at: [0.3, 2.6], rot: Math.PI / 2, opt: { name: 'ZTAXA_T02', rows: 4, row: 3 }, label: 'Tax rate', sub: 'ZTAXA_T02 · TAX_INFO',
      about: 'TAX_INFO แยก company code + profit center + segment เดียวกันที่ต้องคำนวณตามกฎสองประเทศ' },
    { id: 'acl5', part: 'gears', at: [2.7, 0], opt: { label: 'ACL5', pair: 'a' }, label: 'ACL5 · ACL', sub: 'ACL3 × ACL4 · กลับเครื่องหมาย',
      about: 'เดบิต (>= 0) = ขาดทุน → ACL5 = 0 · เครดิต (< 0) = กำไร → ACL5 = ACL3 × ACL4 กลับเครื่องหมาย' },
    { id: 'lcf', part: 'ledger:table', at: [5, 0], opt: { name: 'ZTAXB_T01', rows: 4, row: 2 }, label: 'LCF store', sub: 'ZTAXB_T01 · TAX-RPT-5',
      about: 'กด “Update LCF table” → เก็บผลขาดทุนลง ZTAXB_T01 · ปีถัดไปดึงกลับมาเป็นยอดยกมา (ACL2)' }
  ],
  tracks: [
    { id: 'west', kind: 'belt', via: ['map', 'gl', 'chain'] },
    { id: 'north', kind: 'arm', via: ['fx', 'chain'], opt: { side: -1, grip: .44 } },
    { id: 'south', kind: 'arm', via: ['rate', 'chain'], opt: { side: 1, grip: .44 } },
    { id: 'east', kind: 'belt', via: ['chain', 'acl5', 'lcf'] }
  ],
  scenarios: [
    {
      id: 'om', name: 'PSC_OM · OM01 กับ OM02',
      blurb: 'layout เดียวกัน คนละ company code: ZTAXB_T02 map GL คนละชุด ผลรวมจึงต่างกัน',
      token: { part: 'doc', label: 'PSC_OM', opt: { state: 'open' } },
      steps: [
        { at: 'map', act: 'key', level: 0, code: [1, 2], say: 'user เลือก segment report = PSC_OM · โปรแกรมแสดง item type ของ PSC_Standard ก่อน' },
        { at: 'map', act: 'scan', level: 0, code: [3, 4], say: 'แล้วดู ZTAXB_T02: OM01 ใช้ GL1xxx · OM02 ใช้ GL2xxx' },
        { at: 'gl', act: 'read2', level: 1, code: [5, 6], say: 'ดึงยอดจาก ACDOCA ตาม mapping ของ company code นั้น' },
        { at: 'chain', act: 'spin', level: 2, code: [7, 8], set: { state: 'posted' }, say: 'OM01: GL1 200 Specific · Total 2,822 · OM02: GL2 5,750 Specific · Total 8,372' }
      ],
      code: { lang: 'text', title: 'ตัวอย่างที่ FD ยกมา', lines: [
        'Segment report = PSC_OM  -> item type ของ PSC_Standard',
        'ZTAXB_T02  Layout × Com code -> GL account',
        '           OM01 -> GL1xxx',
        '           OM02 -> GL2xxx',
        'GL1001 500 · GL2001 600 · GL3001 250   >> Standard',
        'GL1999 482 · GL2999 650 · GL3999 140   >> Standard',
        'OM01  GL1 200 >> Specific     Total 2,822.00',
        'OM02  GL2 5,750 >> Specific   Total 8,372.00'
      ] },
      result: { title: 'Com OM01 กับ OM02 · Layout PSC_OM', head: ['บรรทัด', 'OM01', 'OM02'], rows: [
        ['Standard (6 GL)', '2,622', '2,622'],
        ['Specific', 'GL1 200', 'GL2 5,750'],
        ['Total', '2,822.00', '8,372.00']
      ], note: 'ความต่างรายประเทศอยู่ในตาราง ZTAXB_T02 ไม่ใช่ในโค้ด: config over code' }
    },
    {
      id: 'cap', name: 'CIT_X1 · Capped amount',
      blurb: 'PCL_T Car rental expense ดึงเพดานคงที่ 200,000 จากคอลัมน์ Capped amount',
      token: { part: 'coin', label: '200,000' },
      camera: { yaw: .35 },
      steps: [
        { at: 'fx', act: 'convert', level: 1, code: [1, 2], say: 'Capped amount ใน ZTAXB_T02 · LC1 ใช้ค่าตรง ๆ = 200,000 (สกุลท้องถิ่น)' },
        { at: 'fx', act: 'adjust2', level: 1, code: [3, 3], say: 'LC2 แปลงจาก LC1 ด้วย exchange rate type ZTH (standard setup)' },
        { at: 'fx', act: 'adjust3', level: 1, code: [4, 5], say: 'LC3 แสดงยอดเท่ากับ capped amount ในตาราง · เพดานตามกฎหมายไม่ถูกตีราคาใหม่' },
        { at: 'chain', act: 'select3', level: 2, code: [6, 6], set: { state: 'cleared' }, say: 'เข้า node chain เป็นบรรทัด PCL_T ของ CIT_X1' }
      ],
      code: { lang: 'config', title: 'PCL_T · Car rental expense (Capped)', lines: [
        'ZTAXB_T02  Capped amount = 200,000 · CCY สกุลท้องถิ่น',
        'LC1 -> ใช้ค่าตรง ๆ = 200,000',
        'LC2 -> แปลงจาก LC1 ด้วย exchange rate type ZTH',
        'LC3 -> แสดงยอดเท่ากับ capped amount ในตาราง',
        '       (freely-defined currency ไม่ตีราคาเพดานใหม่)',
        'TC-011 / 012 / 013 เทสต์ LC1 / LC2 / LC3 ของ X1'
      ] },
      result: { title: 'สามสกุล หนึ่งเพดาน', head: ['สกุล', 'Field', 'ค่า'], rows: [
        ['LC1', 'HSL', '200,000'],
        ['LC2', 'KSL', 'แปลงด้วย ZTH'],
        ['LC3', 'OSL', '= capped amount']
      ], note: 'ประเทศ X1 มี test 3 เคสสกุลเงิน เพราะมี capped amount · ประเทศอื่นมี 2' }
    },
    {
      id: 'profit', name: 'กำไร · ACL5 = ACL3 × ACL4',
      blurb: 'TAXABLE INCOME AFTER LCF เป็นยอดเครดิต (< 0) = กำไร → ภาษีกลับเครื่องหมาย',
      token: { part: 'doc', label: 'ACL3 · เครดิต', opt: { state: 'open' } },
      steps: [
        { at: 'gl', act: 'read1', level: 1, code: [1, 2], say: 'HG1 NET (INCOME) LOSS PER ACCOUNTING · HC3 = HG1 − HG2' },
        { at: 'chain', act: 'spin', level: 2, code: [3, 4], say: 'ACL1 รวมทุก node ตั้งแต่ HC3 · ACL3 = ACL1 + ACL2 + OS_AU1' },
        { at: 'acl5', act: 'ratio', level: 3, code: [5, 6], say: 'ACL3 เป็นเครดิต (< 0) = กำไร → ACL5 = ACL3 × ACL4 กลับเครื่องหมาย' },
        { at: 'acl5', act: 'run', level: 3, code: [7, 8], set: { state: 'posted' }, say: 'ACL = ACL5 − ACL6 − OS_AU2 = ภาษีของเดือนนี้ (MTD)' }
      ],
      code: { lang: 'config', title: 'Node chain · ปลายทาง', lines: [
        'HG1  NET (INCOME) LOSS PER ACCOUNTING   [GL]',
        'HC3  = HG1 - HG2                         [Formula]',
        'ACL1 = ผลรวมทุก node ตั้งแต่ HC3          [Calculation]',
        'ACL3 = ACL1 + ACL2 + OS_AU1               [Calculation]',
        'ACL4 TAX RATE                            [ZTAXA_T02]',
        'ACL5 = ACL3 x ACL4, reverse sign  (เครดิต = กำไร)',
        'ACL6 YTD - PREVIOUS MONTH                [GL]',
        'ACL  = ACL5 - ACL6 - OS_AU2              (MTD)'
      ] },
      result: { title: 'เครื่องหมายในรายงานนี้', head: ['ACL3 Total', 'ความหมาย', 'ACL5'], rows: [
        ['เดบิต (>= 0)', 'ขาดทุน', '0 · เก็บลง ZTAXB_T01'],
        ['เครดิต (< 0)', 'กำไร', 'ACL3 × ACL4 กลับเครื่องหมาย']
      ], note: 'ในรายงานนี้ เดบิต = ขาดทุน · เครดิต = กำไร · เวลาเทสต์ให้ทำทั้งเคสกำไรและขาดทุน' }
    },
    {
      id: 'loss', name: 'ขาดทุน · ACL5 = 0 → LCF',
      blurb: 'ACL3 เป็นยอดเดบิต = ขาดทุน: ไม่มีภาษี และเก็บผลขาดทุนลง ZTAXB_T01',
      token: { part: 'doc', label: 'ACL3 · เดบิต', opt: { state: 'open' } },
      camera: { yaw: .8 },
      steps: [
        { at: 'gl', act: 'read1', level: 1, code: [1, 1], say: 'ดึงยอด trial balance จาก ACDOCA ผ่าน ZTAXB_T02' },
        { at: 'chain', act: 'spin', level: 2, code: [2, 2], say: 'TAXABLE INCOME AFTER LCF (Total) เป็นยอดเดบิต (>= 0) → ขาดทุน' },
        { at: 'acl5', act: 'zero', level: 3, code: [3, 3], set: { state: 'parked' }, say: 'ACL5 = 0 · ขาดทุนไม่มีภาษี' },
        { at: 'lcf', act: 'write', level: 4, code: [4, 5], set: { state: 'posted' }, say: 'กด “Update LCF table” → เก็บผลขาดทุนลง ZTAXB_T01 (TAX-RPT-5)' },
        { at: 'lcf', act: 'read', level: 4, code: [6, 6], say: 'ปีถัดไปดึงกลับมาเป็นยอดยกมา: ACL2 LOSS CARRIED FORWARD' }
      ],
      code: { lang: 'text', title: 'Processing flow 080 → 110', lines: [
        '060 ดึง 3 ทาง: ACDOCA · AHS · custom table',
        '080 แสดงค่าตาม tax regime ที่เลือก',
        'ACL5 = 0 เมื่อ AFTER LCF (Total) >= 0 (เดบิต = ขาดทุน)',
        '100 Update LCF table -> ZTAXB_T01 (TAX-RPT-5)',
        '    ปุ่มเดียวกับ RPT-3 -> เขียนลงตารางเดียวกัน',
        '110 ปีถัดไป ดึงกลับมาเป็นยอดยกมา (ACL2)'
      ] },
      result: { title: 'ขาดทุนไปไหน', head: ['Node', 'ค่า', 'แหล่ง'], rows: [
        ['ACL3', 'เดบิต (>= 0)', 'Calculation'],
        ['ACL5', '0', 'Calculation'],
        ['ZTAXB_T01', 'ผลขาดทุน', 'TAX-RPT-5'],
        ['ACL2 ปีหน้า', 'LOSS CARRIED FORWARD', 'ZTAXB_T01']
      ], note: 'ปลายทางเหมือนกันหมด: ACL3 → ACL4 (tax rate) → ACL5 → ACL · ขาดทุนเก็บลง LCF' }
    },
    {
      id: 'taxinfo', name: 'SEG-J · ไม่ใส่ TAX_INFO',
      blurb: 'บริษัท, PC, segment เดียวกันแต่คำนวณสองประเทศ: ไม่ใส่ TAX_INFO แล้ว LCF จะผิด',
      token: { part: 'doc', label: 'SEG-J · TH02', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .3 },
      steps: [
        { at: 'rate', act: 'scan', level: 3, code: [1, 3], say: 'ZTAXA_T02: TH02 · SEG-J มีสองแถว คือ SEG-J_TH และ SEG-J_MY' },
        { at: 'rate', act: 'miss', level: 3, code: [4, 4], say: 'TAX_INFO ว่าง → ระบบแยกไม่ออกว่าจะใช้ tax rate ตัวไหน' },
        { at: 'chain', act: 'spin', level: 2, code: [5, 5], say: 'TAX_INFO ยังถูกส่งต่อไปที่ TAX-RPT-5 เพื่อแยก LCF ของสองประเทศ' },
        { at: 'lcf', act: 'miss', level: 4, code: [6, 6], set: { state: 'error' }, say: 'LCF ของสองประเทศปนกัน · รัน RPT-4 โดยไม่ใส่ TAX_INFO ในเคสนี้ LCF จะผิด' }
      ],
      code: { lang: 'text', title: 'ZTAXA_T02 · TAX_INFO', lines: [
        'COMCODE TYPE  Segment PC  TAX_INFO  TAX RATE%',
        'TH02    SEG-J SEG-J   *   SEG-J_TH  10   (กฎไทย)',
        'TH02    SEG-J SEG-J   *   SEG-J_MY  10   (กฎมาเลเซีย)',
        'TAX_INFO ว่าง -> แยกไม่ออกว่าจะใช้ tax rate ตัวไหน',
        'TAX_INFO -> TAX-RPT-5 แยก LCF ของสองประเทศ',
        'ไม่ใส่ TAX_INFO ในเคสนี้ -> LCF จะผิด'
      ] },
      result: { title: 'TC-034 · ดึง tax rate ผ่าน TAX_INFO', head: ['TAX_INFO', 'กฎ', 'LCF'], rows: [
        ['SEG-J_TH', 'segment SEG-J + ประเทศ TH', 'แยกของตัวเอง'],
        ['SEG-J_MY', 'segment SEG-J + ประเทศ MY', 'แยกของตัวเอง'],
        ['(ว่าง)', 'แยกไม่ออก', 'ปนกัน · ผิด']
      ], note: 'TAX_INFO แก้กรณี company code + profit center + segment เหมือนกัน แต่ต้องคำนวณตามกฎ 2 ประเทศ' }
    }
  ]
});
