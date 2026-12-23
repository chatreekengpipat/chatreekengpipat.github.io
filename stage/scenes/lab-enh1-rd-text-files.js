/* Scenario stage · fi-tax-lab/enh1-rd-text-files.html · worlds "taxline" + "ledger", movers kit.
   A Z-shaped file line that leaves through the RD gateway. The back row is the read side of
   ZTAXB_R01 (selection, CEPC / T8JJ validation, ACDOCA KTOSL WIT, WITH_ITEM) with an SE16N
   console on an arm for tracing; an overhead gantry carries the data diagonally across the
   plant to the front row, the file side (DMEEX tree, the two EXITs, ZTAXA_E01, the split by
   Business Place / PC / RECID) and the e-filing slot. Every table, field, test and number is
   printed on that page. */
CKStage.define('lab-enh1-rd-text-files', {
  world: ['taxline', 'ledger'],
  hub: 'r01',
  tags: 'E',
  levels: ['Selection', 'Validate', 'Read', 'DMEEX', 'Split', 'RD'],
  camera: { yaw: -.18, pitch: .68, phone: { pitch: .72 } },
  stations: [
    { id: 'r01', part: 'gearbox', at: [-4.8, -2.0], opt: { label: 'ZTAXB_R01', outputs: 3, pick: 3 }, label: 'ZTAXB_R01', sub: 'Generic WHT Reporting',
      about: 'โปรแกรมเดียวกับ TAX-RPT-1 (ALV recon) และ TAX-FRM-1 (Adobe PDF) · ENH-1 คือ output DMEEX .txt' },
    { id: 'cepc', part: 'table', at: [-2.4, -2.0], opt: { name: 'CEPC/T8JJ', rows: 4, row: 2 }, label: 'Validation', sub: 'CEPC-PRCTR · T8JJ-RECID',
      about: 'Profit Center เช็คกับ CEPC-PRCTR · Recovery Indicator เช็คกับ T8JJ-RECID โดยส่งคู่กับ BUKRS' },
    { id: 'acdoca', part: 'slabs', at: [0, -2.0], opt: { name: 'ACDOCA', layers: 2, tags: ['0L', 'WIT'] }, label: 'ACDOCA', sub: 'KTOSL = WIT · PRCTR · RECID',
      about: 'ตัวชี้ขาดว่าบรรทัดไหนคือ WHT = KTOSL WIT · Gap: กลไก PC/RI คาดว่า inherit จาก ACDOCA 0L (TBC)' },
    { id: 'wit', part: 'table', at: [2.4, -2.0], opt: { name: 'WITH_ITEM', rows: 6 }, label: 'WITH_ITEM', sub: 'WITHT · QSREC · WT_WITHCD',
      about: 'ชั้น 1 WITHT บอกว่าเป็นภาษีอะไร · ชั้น 2 QSREC ยืนยันแบบยื่น · ชั้น 3 WT_WITHCD ประเภทเงินได้' },
    { id: 'se16n', part: 'console', at: [4.8, -2.0], opt: { name: 'SE16N', rows: 4 }, label: 'SE16N', sub: 'ไล่ 4 ชั้นก่อนโทษโปรแกรม',
      about: 'ก่อนรัน เตรียมข้อมูล 4 ตาราง: WITH_ITEM → ACDOCA → CEPC → T8JJ' },
    { id: 'tree', part: 'drum', at: [-4.8, 1.8], opt: { label: 'DMEEX', steps: 6, ring: 6 }, label: 'DMEEX tree', sub: 'ZWHTFILE_* · 6 ต้น = 6 แบบ',
      about: 'PND1 13 · P01A 15 · P02 13 · P02A 18 · P03 16 · P53 14 fields · ECC ใช้ KOR แทน ก, S/4 ใช้ A' },
    { id: 'exit', part: 'gears', at: [-2.4, 1.8], opt: { label: 'EXIT' }, label: 'EXIT', sub: 'WHT_BASE · WHT_AMT',
      about: 'ZDMEE_EXIT_WHT_BASE ฐานภาษี · ZDMEE_EXIT_WHT_AMT ภาษีหักและนำส่ง · ใช้ร่วมกันทุกต้น' },
    { id: 'e01', part: 'clamp', at: [0, 1.8], opt: { label: 'ZTAXA_E01' }, label: 'ZTAXA_E01', sub: 'Sum partner · sort',
      about: 'retrofit จาก ECC · รวมยอดต่อ partner ของ ภ.ง.ด.1ก · sort CoCd → Partner → WHT Code' },
    { id: 'bp', part: 'splitter', at: [2.4, 1.8], opt: { label: 'BUS PLACE', lanes: 3, lane: 2 }, label: 'แยกไฟล์', sub: 'Business Place · PC · RECID',
      about: 'ไฟล์แยกตาม Business Place เสมอ เพราะ RD ยื่นรายสาขา · เลือก PC / RECID แล้วแตกเพิ่ม' },
    { id: 'rd', part: 'slot', at: [4.8, 1.8], opt: { label: 'RD', sign: 'E-FILE' }, label: 'RD e-Filing', sub: '.txt ต่อสาขา · อัปโหลด',
      about: 'Object นี้คือตัวออกไฟล์ e-Filing ไม่ใช่รายงานให้คนอ่าน · text file ที่ RD อ่าน' }
  ],
  tracks: [
    { id: 'read', kind: 'belt', via: ['r01', 'cepc', 'acdoca', 'wit'] },
    { id: 'trace', kind: 'arm', via: ['wit', 'se16n'], opt: { grip: .45 } },
    { id: 'cross', kind: 'gantry', via: ['wit', 'tree'], opt: { height: 3.0, grip: .45 } },
    { id: 'file', kind: 'belt', via: ['tree', 'exit', 'e01', 'bp', 'rd'] }
  ],
  scenarios: [
    {
      id: 'tc001', name: 'TC-001 · ไฟล์ ภ.ง.ด.53',
      blurb: 'ไม่เลือก PC / RECID: แบบยื่น × สาขา เหมือน ECC เดิม · .txt ต่อสาขาไป RD',
      token: { part: 'doc', label: 'PND53', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 2], say: 'ZTAXB_R01 · Output group E04 = PND3/53 · ไม่เลือก PC และ RECID' },
        { at: 'acdoca', act: 'read2', level: 2, code: [3, 3], say: 'ACDOCA: บรรทัดที่ KTOSL = WIT คือรายการ WHT' },
        { at: 'wit', act: 'read', level: 2, code: [4, 5], say: 'WITH_ITEM: WITHT 4A–4F · QSREC 53 · WT_WITHCD ไม่ว่าง → ภ.ง.ด.53' },
        { at: 'tree', act: 'select6', level: 3, code: [6, 6], say: 'DMEEX tree ZWHTFILE_P53 · 14 fields · ไม่มี Page No และ Title' },
        { at: 'exit', act: 'run', level: 3, code: [7, 8], say: 'ZDMEE_EXIT_WHT_BASE ให้ฐานภาษี · ZDMEE_EXIT_WHT_AMT ให้ภาษีหัก' },
        { at: 'bp', act: 'split', level: 4, code: [9, 9], say: 'ไฟล์แยกตาม Business Place เสมอ เพราะ RD ยื่นรายสาขา',
          emit: [{ token: 'file', to: 'rd', kind: 'air', label: 'สาขา' }] },
        { at: 'rd', act: 'accept', level: 5, code: [10, 10], set: { state: 'posted' }, say: '.txt ต่อสาขา อัปโหลดเข้า RD · ไฟล์ = แบบยื่น × สาขา' }
      ],
      code: { lang: 'config', title: 'TC-001 · ภ.ง.ด.53 ไม่เลือก PC / RECID', lines: [
        'ZTAXB_R01   Output group E04 (PND3/53)',
        'Further     Profit Center: -   Recovery Indicator: -',
        'ACDOCA      KTOSL = WIT  (WHT line identifier)',
        'WITH_ITEM   WITHT 4A-4F  QSREC 53',
        '            WT_WITHCD not blank -> PND53',
        'DMEEX       ZWHTFILE_P53  14 fields',
        'EXIT        ZDMEE_EXIT_WHT_BASE -> WHT Base',
        '            ZDMEE_EXIT_WHT_AMT  -> WHT Amount',
        'split       always by Business Place',
        'output      .txt per branch -> RD upload'
      ] },
      result: { title: 'จำนวนไฟล์ (mental model)', head: ['เลือก', 'ไฟล์แตกตาม'], rows: [
        ['ไม่เลือก PC / RECID', 'แบบยื่น × สาขา'],
        ['เลือก Profit Center', 'แบบยื่น × สาขา × PC'],
        ['เลือก Recovery Indicator', 'แบบยื่น × สาขา × RECID']
      ], note: 'TC-001: text file ครบตามข้อมูลที่กำหนด · TC-005: รันตาม Company Code + Business Place ผลออกตามสาขา' }
    },
    {
      id: 'tc002', name: 'TC-002 · แตกตาม PC',
      blurb: 'เลือก Profit Center: validate กับ CEPC-PRCTR แล้วไฟล์แตกตาม PC ที่เลือก',
      token: { part: 'doc', label: 'PC', opt: { state: 'open' } },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'Further Selections: Profit Center · CHAR(10) · From, To + multiple selection' },
        { at: 'cepc', act: 'key', level: 1, code: [2, 2], say: 'เช็ค Profit Center กับ CEPC-PRCTR · ไม่มีในตาราง = Error' },
        { at: 'acdoca', act: 'read2', level: 2, code: [3, 3], say: 'ACDOCA: KTOSL WIT และ PRCTR ตามที่เลือก' },
        { at: 'wit', act: 'read', level: 2, code: [4, 4], say: 'WITH_ITEM: WITHT / QSREC / WT_WITHCD ของเอกสารนั้น' },
        { at: 'tree', act: 'select6', level: 3, code: [5, 5], say: 'ZWHTFILE_P53 · โครงไฟล์และ EXIT ไม่เปลี่ยน (retrofit)' },
        { at: 'bp', act: 'split', level: 4, code: [6, 6], say: 'แตกไฟล์: แบบยื่น × สาขา × Profit Center ที่เลือก',
          emit: [{ token: 'file', to: 'rd', kind: 'air', label: 'PC 1' }, { token: 'file', to: 'rd', kind: 'air', label: 'PC 2' }] },
        { at: 'rd', act: 'accept', level: 5, code: [7, 7], set: { state: 'posted' }, say: 'ไฟล์ถูกแตกตาม profit center ที่เลือก' }
      ],
      code: { lang: 'config', title: 'TC-002 · เลือก Profit Center', lines: [
        'Further     Profit Center  CHAR(10)  From, To + multiple',
        'validate    CEPC-PRCTR  (not in table -> Error)',
        'ACDOCA      KTOSL = WIT  and  PRCTR in selection',
        'WITH_ITEM   WITHT / QSREC / WT_WITHCD',
        'DMEEX       ZWHTFILE_P53  (tree unchanged)',
        'split       form x Business Place x Profit Center',
        'output      one .txt per PC per branch'
      ] },
      result: { title: 'Delta S/4: 2 field ใหม่', head: ['Field', 'Type', 'Validation'], rows: [
        ['Profit Center', 'CHAR(10)', 'CEPC-PRCTR'],
        ['Recovery Indicator', 'CHAR(2)', 'T8JJ-RECID + BUKRS']
      ], note: 'ทุก object ในกลุ่มนี้ validate Profit Center จาก CEPC เหมือนกันหมด' }
    },
    {
      id: 'tc003', name: 'TC-003 · แตกตาม RECID',
      blurb: 'Recovery Indicator validate คู่กับ BUKRS ใน T8JJ แล้วไฟล์แตกตาม RECID',
      token: { part: 'doc', label: 'RECID', opt: { state: 'open' } },
      camera: { yaw: -.32, pitch: .66 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'Further Selections: Recovery Indicator · CHAR(2) · multiple selection' },
        { at: 'cepc', act: 'key', level: 1, code: [2, 2], say: 'T8JJ-RECID ส่งคู่กับ BUKRS · RECID เดียวกันใช้ต่างกันในแต่ละ company code' },
        { at: 'acdoca', act: 'read2', level: 2, code: [3, 3], say: 'ACDOCA: KTOSL WIT และ RECID ตามที่เลือก' },
        { at: 'wit', act: 'read', level: 2, code: [4, 4], say: 'WITH_ITEM: WITHT 3A–3F · QSREC 03 → ภ.ง.ด.3' },
        { at: 'tree', act: 'select5', level: 3, code: [5, 5], say: 'ZWHTFILE_P03 · 16 fields · มี Tax Rate และ Remarks' },
        { at: 'exit', act: 'run', level: 3, code: [6, 6], say: 'EXIT ชุดเดียวใช้ร่วมกันทุกต้น: WHT Base และ WHT Amount' },
        { at: 'bp', act: 'split', level: 4, code: [7, 7], say: 'แตกไฟล์: แบบยื่น × สาขา × Recovery Indicator',
          emit: [{ token: 'file', to: 'rd', kind: 'air', label: 'RI 1' }, { token: 'file', to: 'rd', kind: 'air', label: 'RI 2' }] },
        { at: 'rd', act: 'accept', level: 5, code: [8, 8], set: { state: 'posted' }, say: 'ไฟล์ถูกแตกตาม recovery indicator' }
      ],
      code: { lang: 'config', title: 'TC-003 · เลือก Recovery Indicator', lines: [
        'Further     Recovery Indicator  CHAR(2)  multiple',
        'validate    T8JJ-RECID together with BUKRS',
        'ACDOCA      KTOSL = WIT  and  RECID in selection',
        'WITH_ITEM   WITHT 3A-3F  QSREC 03 -> PND3',
        'DMEEX       ZWHTFILE_P03  16 fields',
        'EXIT        WHT_BASE / WHT_AMT, shared by all trees',
        'split       form x Business Place x RECID',
        'output      one .txt per RECID per branch'
      ] },
      result: { title: 'ทำไม RECID ต้องคู่ BUKRS', head: ['ส่วน', 'ความหมาย'], rows: [
        ['T8JJ', 'ตาราง JVA (Joint Venture Accounting)'],
        ['RECID ตัวเดียวกัน', 'ความหมาย / การใช้ต่างกันในแต่ละ company code']
      ], note: 'validate ลอย ๆ ปล่อยค่าที่ไม่ควรใช้ผ่านเข้ามา แล้วได้ไฟล์เปล่า ซึ่งแย่กว่า error' }
    },
    {
      id: 'tc004', name: 'TC-004 · PC + RECID',
      blurb: 'เลือกทั้งสองพร้อมกัน: ไฟล์ต้องแตกตามทั้งสองเงื่อนไข ไม่ใช่อันใดอันหนึ่ง',
      token: { part: 'doc', label: 'PC + RI', opt: { state: 'open', lines: 4 } },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'TC-004: เลือก Profit Center และ Recovery Indicator พร้อมกัน' },
        { at: 'cepc', act: 'scan', level: 1, code: [2, 2], say: 'เช็คทั้ง CEPC-PRCTR และ T8JJ-RECID คู่ BUKRS' },
        { at: 'acdoca', act: 'fan', level: 2, code: [3, 3], say: 'ข้อมูลทดสอบ: profit center หนึ่งมีหลาย recovery indicator' },
        { at: 'wit', act: 'read', level: 2, code: [4, 4], say: 'WITH_ITEM: WITHT 4A–4F · QSREC 53' },
        { at: 'tree', act: 'select6', level: 3, code: [5, 5], say: 'ZWHTFILE_P53 · ต้นเดียวกัน แต่ไฟล์จะแตกละเอียดขึ้น' },
        { at: 'bp', act: 'split', level: 4, code: [6, 6], say: 'แตกตามทั้งสองเงื่อนไขพร้อมกัน: PC × RECID ในแต่ละสาขา',
          emit: [{ token: 'file', to: 'rd', kind: 'air', label: 'PC · RI 1' }, { token: 'file', to: 'rd', kind: 'air', label: 'PC · RI 2' }] },
        { at: 'rd', act: 'accept', level: 5, code: [7, 7], set: { state: 'posted' }, say: 'ไฟล์อาจมากกว่าที่คาดมาก · Gap: สาขา + PC/RI รวมได้กี่ไฟล์ ยังไม่ได้กำหนด' }
      ],
      code: { lang: 'config', title: 'TC-004 · PC และ RECID พร้อมกัน', lines: [
        'Further     Profit Center  +  Recovery Indicator',
        'validate    CEPC-PRCTR  and  T8JJ-RECID + BUKRS',
        'test data   one PC with several RECID',
        'WITH_ITEM   WITHT 4A-4F  QSREC 53',
        'DMEEX       ZWHTFILE_P53',
        'split       Business Place x PC x RECID (both at once)',
        'gap         file count for BP + PC/RI not defined'
      ] },
      result: { title: 'TC-004', head: ['เงื่อนไข', 'ผล'], rows: [
        ['PC + RECID พร้อมกัน', 'แตกตามทั้งสองเงื่อนไข'],
        ['แตกตามอันใดอันหนึ่ง', 'ไม่ผ่าน TC-004']
      ], note: 'test ที่คนมักคิดไม่ถึง · FD ระบุว่าต้องออกไฟล์ได้ตามทั้งสองเงื่อนไขพร้อมกัน' }
    },
    {
      id: 'p1a', name: 'ภ.ง.ด.1ก · sum partner',
      blurb: 'แบบสรุปทั้งปีต่อคน: ZTAXA_E01 ยุบหลายบรรทัดของ partner เดียวกันเป็นบรรทัดเดียว',
      token: { part: 'doc', label: 'PND1A', opt: { state: 'open', lines: 4 } },
      camera: { yaw: -.08, pitch: .64 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'Output group E1K = PND1A (1ก) · แบบสรุปทั้งปีต่อคน' },
        { at: 'wit', act: 'read', level: 2, code: [2, 2], say: 'WITH_ITEM: WITHT 1A, 1B, 1D, 1E · QSREC 01 → ภ.ง.ด. 1 / 1ก' },
        { at: 'tree', act: 'select2', level: 3, code: [3, 4], say: 'ZWHTFILE_P01A · 15 fields · ไม่มี Company Tax ID, Business Place, Page No' },
        { at: 'exit', act: 'run', level: 3, code: [5, 5], say: 'EXIT ฐานภาษีและภาษีหัก · 1 และ 1ก ไม่มี Tax Rate' },
        { at: 'e01', act: 'clear', level: 3, code: [6, 7], set: { lines: 1 }, say: 'ZTAXA_E01 sum partner: หลายบรรทัดของคนเดียว → 1 บรรทัด · sort ตาม Partner' },
        { at: 'rd', act: 'accept', level: 5, code: [8, 8], set: { state: 'posted' }, say: 'field 13 = ยอดรวมทั้งปีต่อคน · ถ้าไม่รวม 1ก จะมีคนเดิมซ้ำ ซึ่ง RD ไม่รับ' }
      ],
      code: { lang: 'config', title: 'ภ.ง.ด.1ก · ZTAXA_E01', lines: [
        'Output group E1K -> PND1A',
        'WITH_ITEM   WITHT 1A, 1B, 1D, 1E  QSREC 01',
        'DMEEX       ZWHTFILE_P01A  15 fields',
        '            no Company Tax ID / Business Place / Page No',
        'EXIT        WHT_BASE / WHT_AMT  (no Tax Rate in 1 / 1A)',
        'ZTAXA_E01   sum partner: one line per person',
        '            sort CoCd -> Partner -> WHT Code',
        'field 13    Payment Amount = total paid in the year'
      ] },
      result: { title: 'ทำไมต้องเป็น ABAP', head: ['งาน', 'อยู่ที่'], rows: [
        ['mapping / attribute / constant / condition', 'DMEEX format tree'],
        ['ฐานภาษี / ภาษีหัก', 'EXIT FM 2 ตัว'],
        ['sum partner (1ก) + sort', 'ZTAXA_E01']
      ], note: 'ส่วนที่ DMEEX ทำไม่ได้ (รวมยอดต่อ partner และการ sort) ถึงจะไปอยู่ใน ABAP enhancement' }
    },
    {
      id: 'tc006', name: 'TC-006 · exclude code/type',
      blurb: 'Negative: exclude WHT code / type บน selection screen ไฟล์ของมันต้องไม่ถูกสร้าง',
      token: { part: 'doc', label: 'EXCLUDE', opt: { state: 'open' } },
      camera: { yaw: -.3, pitch: .62 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'General Selections: Extended WH Tax Type / Code แบบ exclude' },
        { at: 'acdoca', act: 'read2', level: 2, code: [2, 2], say: 'ACDOCA ยังมีบรรทัด KTOSL WIT ของ type ที่ถูก exclude' },
        { at: 'wit', act: 'scan', level: 2, code: [3, 3], say: 'WITH_ITEM: กรอง WITHT / WT_WITHCD ตามช่วงที่ exclude' },
        { at: 'wit', act: 'miss', level: 2, code: [4, 4], set: { state: 'parked' }, say: 'ไม่มีแถวส่งต่อ: ไฟล์ของ code / type ที่ถูก exclude ต้องไม่ถูกสร้าง' }
      ],
      code: { lang: 'config', title: 'TC-006 · Negative', lines: [
        'General     Extended WH Tax Type / Code  (exclude)',
        'ACDOCA      KTOSL = WIT',
        'WITH_ITEM   WITHT / WT_WITHCD in exclude list -> drop',
        'expected    no file for the excluded code / type'
      ] },
      result: { title: 'TC-006', head: ['ตัวกรอง', 'ผลที่ต้องได้'], rows: [
        ['exclude WHT code', 'ไม่มีไฟล์ของ code นั้น'],
        ['exclude WHT type', 'ไม่มีไฟล์ของ type นั้น']
      ], note: 'ตัวกรองหลักทุกตัวเป็นช่วง / หลายค่า และ exclude ได้' }
    },
    {
      id: 'tc007', name: 'TC-007 · reversal ไม่ออก',
      blurb: 'คู่ตัวจริง + ตัวกลับรายการต้องไม่มีไฟล์ออก · เช็ค BKPF-STBLG / XREVERSAL',
      token: { part: 'doc', label: 'คู่ reversal', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { yaw: -.3, pitch: .62 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'กลับรายการ WHT ทำให้เกิดคู่เอกสาร: ตัวจริง + ตัวกลับ' },
        { at: 'acdoca', act: 'read2', level: 2, code: [2, 2], say: 'ACDOCA: ทั้งสองบรรทัดมี KTOSL = WIT' },
        { at: 'wit', act: 'key', level: 2, code: [3, 3], say: 'เช็ค BKPF-STBLG / XREVERSAL · วิธีตัดยังไม่ระบุใน FD' },
        { at: 'wit', act: 'miss', level: 2, code: [4, 5], set: { state: 'parked' }, say: 'คู่ reversal ถูกตัดออก ไม่มีบรรทัดไปถึง DMEEX · ไม่มีไฟล์ออก' }
      ],
      code: { lang: 'config', title: 'TC-007 · reversal document', lines: [
        'pair        original + reversal (WHT reversal)',
        'ACDOCA      both lines KTOSL = WIT',
        'check       BKPF-STBLG / XREVERSAL  (method TBC)',
        'expected    pair skipped -> no line in any file',
        'cases       same period / cross period / reverse + re-post'
      ] },
      result: { title: 'เตรียม 3 เคส', head: ['เคส', 'หมายเหตุ'], rows: [
        ['(ก) กลับรายการในงวดเดียวกัน', 'ต้องไม่ออกไฟล์'],
        ['(ข) กลับรายการข้ามงวด', 'พลาดบ่อยที่สุด'],
        ['(ค) กลับแล้วตั้งใหม่', 'ตรวจคู่ original / reversal']
      ], note: 'เอกสารกลับรายการต้องไม่ออกไฟล์ · บั๊กคลาสสิกของงานตระกูลนี้' }
    },
    {
      id: 'revbug', name: 'Defect · นับคู่ reversal',
      blurb: 'ถ้าโปรแกรมนับทั้งคู่: ยอดในไฟล์เป็น 0 แต่บรรทัดเกิน · RD เห็นรายการที่ไม่ควรมี',
      token: { part: 'doc', label: 'คู่ reversal', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { yaw: -.05, pitch: .66 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'เคส (ข) กลับรายการข้ามงวด: ตัวที่ทำให้โปรแกรมพลาดบ่อยที่สุด' },
        { at: 'wit', act: 'read', level: 2, code: [2, 2], say: 'ไม่ตัดด้วย STBLG / XREVERSAL: ตัวจริงและตัวกลับไปต่อทั้งคู่' },
        { at: 'tree', act: 'select6', level: 3, code: [3, 3], say: 'ทั้งสองบรรทัดเข้า ZWHTFILE_P53' },
        { at: 'exit', act: 'zero', level: 3, code: [4, 4], say: 'EXIT รวมยอด: ตัวจริง + ตัวกลับ ได้ยอด 0' },
        { at: 'e01', act: 'clear', level: 3, code: [5, 5], say: 'sort CoCd → Partner → WHT Code: สองบรรทัดเรียงติดกันในไฟล์' },
        { at: 'e01', act: 'reset', level: 3, code: [5, 5], set: { state: 'error' }, say: 'ยอดในไฟล์เป็น 0 แต่จำนวนบรรทัดเกิน' },
        { at: 'rd', act: 'bounce', level: 5, code: [6, 7], say: 'RD เห็นรายการที่ไม่ควรมี · แก้โดยตัดคู่ด้วย BKPF-STBLG / XREVERSAL' }
      ],
      code: { lang: 'config', title: 'Defect · reversal ไม่ถูกตัด', lines: [
        'bug         reversal pair not filtered',
        'WITH_ITEM   original + reversal both selected',
        'DMEEX       both lines -> ZWHTFILE_P53',
        'EXIT        amounts net to 0',
        'file        amount 0 but extra lines',
        'RD          sees lines that should not exist',
        'fix         skip pair via BKPF-STBLG / XREVERSAL'
      ] },
      result: { title: 'ผลของบั๊ก', head: ['ด้าน', 'ในไฟล์'], rows: [
        ['ยอด', '0'],
        ['จำนวนบรรทัด', 'เกิน'],
        ['RD', 'เห็นรายการที่ไม่ควรมี']
      ], note: 'TC-007 ครอบเคสนี้ · คู่ original / reversal ต้องไม่ออกในไฟล์' }
    },
    {
      id: 'trace', name: 'ยอดไม่ครบ · ไล่ 4 ชั้น',
      blurb: 'user บอกยอดในไฟล์ไม่ครบ: ไล่ KTOSL → WITHT → QSREC → WT_WITHCD ด้วย SE16N',
      token: { part: 'doc', label: 'QSREC', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: -.36, pitch: .64 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'user บอกว่า "ยอดในไฟล์ไม่ครบ" · ไล่ย้อน 3 ชั้นตามลำดับ' },
        { at: 'acdoca', act: 'read2', level: 2, code: [2, 2], say: '(1) บรรทัดนั้นมี KTOSL = WIT ไหม' },
        { at: 'wit', act: 'read', level: 2, code: [3, 3], say: '(2) WITHT อยู่ในลิสต์ของแบบนั้นไหม' },
        { at: 'wit', act: 'miss', level: 2, code: [4, 4], set: { state: 'error' }, say: '(3) QSREC ไม่ตรงกับแบบ → รายการหายไปจากไฟล์เงียบ ๆ' },
        { at: 'se16n', act: 'type', level: 2, code: [5, 6], say: 'SE16N บน WITH_ITEM ก่อนโทษโปรแกรม' },
        { at: 'se16n', act: 'run', level: 2, code: [5, 6], say: '(4) WT_WITHCD ว่างไหม · ส่วนใหญ่หลุดที่ข้อ 3 หรือ 4 = master data ของ vendor' }
      ],
      code: { lang: 'config', title: 'ไล่ 4 ชั้นเมื่อยอดไม่ครบ', lines: [
        'symptom     "amount in the file is incomplete"',
        '(1)         line has KTOSL = WIT ?',
        '(2)         WITHT in the list of that form ?',
        '(3)         QSREC matches the form ?',
        '(4)         WT_WITHCD blank ?',
        'tool        SE16N on WITH_ITEM before blaming the code'
      ] },
      result: { title: 'ลำดับไล่', head: ['ชั้น', 'Field', 'ตาราง'], rows: [
        ['0', 'KTOSL = WIT', 'ACDOCA'],
        ['1', 'WITHT', 'WITH_ITEM'],
        ['2', 'QSREC', 'WITH_ITEM'],
        ['3', 'WT_WITHCD', 'WITH_ITEM']
      ], note: 'ส่วนใหญ่ 80% หลุดที่ข้อ 3 หรือ 4 ซึ่งเป็น master data ของ vendor ไม่ใช่โค้ด' }
    },
    {
      id: 'empty', name: 'RECID ลอย ๆ · ไฟล์เปล่า',
      blurb: 'ภาพแนวคิด: validate RECID โดยไม่ส่ง BUKRS ค่าผ่านได้ แต่ไฟล์ออกมาเปล่า',
      token: { part: 'doc', label: 'RECID', opt: { state: 'open' } },
      stream: { count: 0 },
      steps: [
        { at: 'r01', act: 'select3', level: 0, code: [1, 1], say: 'ภาพแนวคิด: ใส่ Recovery Indicator แต่ validate ลอย ๆ ไม่ส่ง BUKRS' },
        { at: 'cepc', act: 'key', level: 1, code: [2, 2], say: 'T8JJ มี RECID นี้ใน company code อื่น จึงผ่าน · ไม่ error' },
        { at: 'wit', act: 'miss', level: 2, code: [3, 3], say: 'company code ที่รันไม่มีบรรทัด KTOSL WIT ของ RECID นี้' },
        { at: 'tree', act: 'select6', level: 3, code: [4, 4], say: 'DMEEX ยังเขียนไฟล์ แต่ไม่มีรายการ' },
        { at: 'rd', act: 'accept', level: 5, code: [5, 6], set: { state: 'parked', lines: 1 }, say: 'ไฟล์เปล่า: ไม่ error แต่ไม่มีข้อมูล ซึ่งแย่กว่า error' }
      ],
      code: { lang: 'config', title: 'ภาพแนวคิด · RECID ไม่คู่ BUKRS', lines: [
        'concept     RECID validated without BUKRS',
        'T8JJ        RECID found -> passes, no error',
        'ACDOCA      no WIT line for that RECID in this CoCd',
        'DMEEX       file still written',
        'result      empty file: no error, no data',
        'rule        validate T8JJ-RECID together with BUKRS'
      ] },
      result: { title: 'Notification level (ตีความ)', head: ['Ref', 'Level', 'ใช้กับ'], rows: [
        ['1', 'Error', 'PC / RECID ที่ไม่มีในตาราง'],
        ['2', 'Warning', 'ไม่พบข้อมูลของบางสาขา'],
        ['3', 'Info', 'จำนวนไฟล์ / บรรทัดที่สร้าง']
      ], note: 'ภาพจำลองแนวคิด · ข้อความ exception จริงยังเป็น N/A ใน FD v0.1' }
    }
  ]
});
