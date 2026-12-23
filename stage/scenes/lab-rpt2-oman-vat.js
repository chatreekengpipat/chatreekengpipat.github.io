/* Scenario stage · fi-tax-lab/rpt2-oman-vat.html · worlds "taxline" + "ledger", movers kit.
   One program, two data paths, shaped like an X: two intakes (standard postings on a rail;
   JD/JK cash calls, which an arm hands to the substitution) meet in the program fork, which
   opens into a lens. Path A (standard, rail) runs over
   BSET, path B (cash call, belt) over the BSEG vendor line; ACDOCA sits between them as the
   hub; both meet in the ALV, which hands on to the GL balance (arm) or the cash-call block.
   Every program, table, document number and amount below is printed on that page. */
CKStage.define('lab-rpt2-oman-vat', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  tags: 'P',
  levels: ['Posting', 'Substitution', 'Path', 'Lookup', 'ALV', 'GL'],
  camera: { yaw: -.38, pitch: .66, phone: { pitch: .7 } },
  stations: [
    { id: 'post', part: 'press', at: [-3.6, -2.0], opt: { label: 'OM01', head: 'POST' }, label: 'Posting', sub: 'OM01 · 2xxx / 3xxx',
      about: 'ธุรกรรมภาษีในงวดถูก post · เอกสาร series 2xxx / 3xxx · VIM จับ tax invoice + scan date' },
    { id: 'jva', part: 'press', at: [-5.0, 2.0], opt: { label: 'JVA-ENH-1', head: 'JD/JK' }, label: 'JD / JK', sub: 'Excel upload · JVA-WFL-1',
      about: 'Cash call ไม่ได้ใช้ standard SAP cash call: มาจาก Excel upload JVA-ENH-1 + workflow JVA-WFL-1 · ไม่มีบรรทัดภาษี' },
    { id: 'subst', part: 'gears', at: [-2.6, 2.0], opt: { label: 'EJVA017' }, label: 'Substitution', sub: 'EJVA017 · tax code I0',
      about: 'เอกสาร JD/JK ไม่มีบรรทัดภาษี → Oman ต้องได้ tax code I0 ผ่าน substitution (user exit EJVA017)' },
    { id: 'fork', part: 'splitter', at: [-0.4, 0], opt: { label: 'ZTAXA_R04', lanes: 3, lane: 2 }, label: 'ZTAXA_R04', sub: 'copy of RFUMSV00',
      about: 'โปรแกรมเดียว สองทางเดิน: ทางปกติอ่าน BSET · ทาง cash call อ่าน BSEG บรรทัด vendor' },
    { id: 'bset', part: 'table', at: [2.0, -2.1], opt: { name: 'BSET', rows: 6 }, label: 'BSET', sub: 'path A · standard',
      about: 'tax segment ของเอกสาร (ฐานของ RFUMSV00) · ค่าภาษีจาก BSET · LC2 = ค่าที่ post แล้ว' },
    { id: 'acdoca', part: 'slabs', at: [2.0, 0], opt: { name: 'ACDOCA', layers: 3, tags: ['0L', 'S1', 'S2'] }, label: 'ACDOCA', sub: 'JVA lookup · RLDNR 0L',
      about: 'Venture / equity / RI / PC / KSL จาก ACDOCA แถวเดียวกันที่ match · key เต็ม BUKRS + BELNR + GJAHR' },
    { id: 'bseg', part: 'table', at: [2.0, 2.1], opt: { name: 'BSEG', rows: 4 }, label: 'BSEG', sub: 'path B · vendor line',
      about: 'Cash call base: BSEG บรรทัด vendor · DMBE2 = LC2' },
    { id: 'alv', part: 'gearbox', at: [4.4, 0], opt: { label: 'ALV', outputs: 3 }, label: 'ALV', sub: 'line items · balances',
      about: 'ตรวจ line items, Balance per company code, Balance of all company codes · export' },
    { id: 'gl', part: 'balance', at: [4.4, -2.2], flip: true, opt: { label: 'A212X020' }, label: 'GL ภาษี', sub: 'A149X017 · A212X020',
      about: 'กระทบกับ GL ภาษี (A149X017 input / A212X020 output) → ใช้เป็นฐาน Oman VAT return' },
    { id: 'cc', part: 'printer', at: [4.2, 2.2], flip: true, opt: { label: 'CASH CALL' }, label: 'Cash call', sub: 'USD 2 dp · ZVAR_CC',
      about: 'Cash-call block (path B): Trs ว่าง · พิมพ์ Curr USD 2 ทศนิยม แทน OMR 3' }
  ],
  tracks: [
    { id: 'intake', kind: 'arm', via: ['jva', 'subst'], opt: { base: [-3.8, .75], grip: .45 } },
    { id: 'feed', kind: 'belt', via: ['subst', 'fork'] },
    { id: 'feedA', kind: 'rail', via: ['post', 'fork'] },
    { id: 'pathA', kind: 'rail', via: ['fork', 'bset', 'alv'] },
    { id: 'pathB', kind: 'belt', via: ['fork', 'bseg', 'alv'] },
    { id: 'toGl', kind: 'arm', via: ['alv', 'gl'], opt: { base: [5.55, -1.1], turn: 1.5708, grip: .45 } },
    { id: 'toCc', kind: 'belt', via: ['alv', 'cc'] }
  ],
  scenarios: [
    {
      id: 'std', name: 'Path A · standard',
      blurb: 'Run A: เอกสาร standard มีบรรทัดภาษีใน BSET ยอดไปจบที่ Balance of all company codes',
      token: { part: 'doc', label: 'O1 · 3xxx', opt: { state: 'open' } },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'ธุรกรรมภาษีในงวด post แล้ว · เอกสาร series 2xxx / 3xxx · Trs VST / MWS' },
        { at: 'fork', act: 'route1', level: 2, code: [2, 3], say: 'ZTAXA_R04 · OM01 + งวด · เอกสารมีบรรทัดภาษีใน BSET → path A' },
        { at: 'bset', act: 'read', level: 3, code: [4, 4], say: 'ค่าภาษีจาก BSET · LC2 = ค่าที่ post แล้ว ไม่คำนวณใหม่',
          emit: [{ token: 'ledger:key', to: 'acdoca', kind: 'air', label: 'BELNR' }] },
        { at: 'alv', act: 'select1', level: 4, code: [5, 5], say: 'JVA attribute จาก ACDOCA แถวเดียวกันที่ match: VEN_C1 · C_PC29 · RI CP' },
        { at: 'alv', act: 'run1', level: 4, code: [6, 7], say: 'Output tax 482,428.571- · Input tax 3,311.619 (OMR)' },
        { at: 'gl', act: 'weigh', level: 5, code: [8, 9], set: { state: 'cleared' }, say: 'Balance of all company codes 479,116.952- กระทบกับ GL ภาษี A149X017 / A212X020' }
      ],
      code: { lang: 'config', title: 'ZTAXA_R04 · path A · ZVAR_FULL', lines: [
        'docs     series 2xxx / 3xxx · Trs VST / MWS',
        'run      CoCd OM01 · 01.01-27.07.2026 · ledger 0L',
        'path A   BKPF -> BSET -> (JVA split) -> ALV',
        'tax      from BSET · LC2 = posted value',
        'JVA      venture VEN_C1 · PC C_PC29 · RI CP / NN',
        'Output tax   482,428.571-   O0 · O1 · OX · OY',
        'Input tax      3,311.619    I0 · I1 · IX',
        'Balance of all company codes   479,116.952-',
        'GL       A149X017 input · A212X020 output'
      ] },
      result: { title: 'Amount bridge · OM01 · OMR', head: ['', 'Amount'], rows: [
        ['Output tax total', '482,428.571-'],
        ['Input tax (standard path)', '3,311.619'],
        ['Balance of all company codes', '479,116.952-']
      ], note: 'Run A 01.01–27.07.2026, ledger 0L: ยอดนี้กระทบกับ GL ภาษีแล้วใช้เป็นฐาน Oman VAT return' }
    },
    {
      id: 'cash', name: 'Path B · cash call I0',
      blurb: 'JK 7084321988 ไม่มีบรรทัดใน BSET โปรแกรมจึงอ่าน BSEG บรรทัด vendor แทน',
      token: { part: 'doc', label: 'JK 7084321988', opt: { state: 'open' } },
      camera: { yaw: -.62, pitch: .62 },
      steps: [
        { at: 'jva', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Cash call JK 7084321988 · FB01 · มาจาก Excel upload JVA-ENH-1' },
        { at: 'subst', act: 'zero', level: 1, code: [2, 2], say: 'EJVA017 substitute I0 (0%) · ไม่มีบรรทัดภาษีถูก post' },
        { at: 'fork', act: 'route3', level: 2, code: [3, 4], say: 'BSET 0 rows · END-OF-SELECTION → get_tax_data_from_bseg (path B)' },
        { at: 'bseg', act: 'read', level: 3, code: [5, 6], say: 'BSEG 2 vendor lines: key 2J A213X026 · key 3J A213X025 · ทั้งคู่ I0' },
        { at: 'bseg', act: 'key', level: 3, code: [7, 7], say: 'ACDOCA-DOCLN = BSEG-BUZEI: 1 → 000001 · 2 → 000002',
          emit: [{ token: 'ledger:key', to: 'acdoca', kind: 'air', label: 'DOCLN' }] },
        { at: 'alv', act: 'select2', level: 4, code: [8, 9], say: 'LC2 base = BSEG-DMBE2 · tax LC2 = 0.00 · VEN_N2 · N_PC39 · RI NN' },
        { at: 'cc', act: 'print', level: 4, code: [10, 10], set: { state: 'cleared' }, say: 'Cash-call block: 15 lines 6,930.00 USD · Curr USD 2 ทศนิยม แทน OMR 3' }
      ],
      code: { lang: 'config', title: 'ZTAXA_R04 · path B · ZVAR_CC', lines: [
        'doc      JK 7084321988 · FB01 · period 5 / 2026',
        'EJVA017  substitution -> tax code I0',
        'BSET     0 rows -> RFUMSV00 logic cannot see it',
        'path B   END-OF-SELECTION -> get_tax_data_from_bseg',
        'BSEG     Dr partner L key 2J A213X026  I0',
        '         Cr partner K key 3J A213X025  I0',
        'link     ACDOCA-DOCLN = BSEG-BUZEI',
        'LC2      base = BSEG-DMBE2 · tax LC2 = 0.00',
        'JVA      venture VEN_N2 · PC N_PC39 · RI NN · Trs blank',
        'block    15 lines 7084321988-7084322041 · 6,930.00 USD'
      ] },
      result: { title: 'Trace · 7084321988', head: ['Table', 'สิ่งที่เห็น'], rows: [
        ['BSET', '0 rows'],
        ['BKPF', '1 row · JK · FB01'],
        ['BSEG', '2 vendor lines · I0'],
        ['ACDOCA', '6 rows · DOCLN 1–2 × 0L / S1 / S2']
      ], note: 'Cash call ไม่มีบรรทัดภาษี RFUMSV00 logic จึงมองไม่เห็น และนี่คือเหตุผลที่ต้องมี path B' }
    },
    {
      id: 'runb', name: 'Run B · JVA split VEN_C1',
      blurb: 'ติ๊ก Activate JVA Splitting และกรอง VEN_C1: ผลเหมือน Run A ทุกตัว',
      token: { part: 'doc', label: 'VEN_C1', opt: { state: 'open' } },
      camera: { at: ['fork', 'bset', 'acdoca', 'alv', 'gl'], yaw: -.25, pitch: .62, fit: .74 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'งวด 01.01–27.07 · ธุรกรรม standard และ cash call' },
        { at: 'fork', act: 'route1', level: 2, code: [2, 3], say: 'ติ๊ก Activate JVA Splitting + JV filter VEN_C1 · venture filter จึงมีผล' },
        { at: 'bset', act: 'scan', level: 3, code: [4, 4], say: 'CL_JVA_ENRICH_TAX_LINES=>split ทำงานเพราะ par_xjvs' },
        { at: 'alv', act: 'select1', level: 4, code: [5, 6], say: 'ผลเหมือน Run A ทุกตัว: equity 100% ของ VEN_C1 · ไม่ error' },
        { at: 'gl', act: 'weigh', level: 5, code: [6, 6], set: { state: 'cleared' }, say: 'Output 482,428.571- · Input 3,311.619 · ยอดไม่เปลี่ยน' }
      ],
      code: { lang: 'config', title: 'JVA flag run matrix', lines: [
        'run  period       split  JV filter  result',
        'A    01.01-27.07  No     -          complete',
        'B    01.01-27.07  Yes    VEN_C1     same as A, no error',
        'split  CL_JVA_ENRICH_TAX_LINES=>split when par_xjvs',
        'VEN_C1 equity 100%',
        'output 482,428.571- · input 3,311.619 · cash call 6,930.00'
      ] },
      result: { title: 'Run A กับ Run B', head: ['Run', 'JVA split', 'ผล'], rows: [
        ['A', 'No', 'ครบ'],
        ['B', 'Yes · VEN_C1', 'เหมือน A ทุกตัว']
      ], note: 'Venture filter มีผลเมื่อติ๊ก Activate JVA Splitting เท่านั้น · Run B ไม่ error' }
    },
    {
      id: 'bug1', name: 'Bug 1 · ภาษีผีบน 0%',
      blurb: 'LC2 ของภาษีถูกคำนวณ 5% ตอน runtime แทนที่จะอ่านค่าที่ post',
      token: { part: 'doc', label: 'I0 · 0%', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['fork', 'bset', 'acdoca', 'alv', 'gl'], yaw: -.15, pitch: .6, fit: .74 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Discriminating pair: เอกสาร zero-tax คู่กับเอกสาร 5%' },
        { at: 'fork', act: 'route1', level: 2, code: [2, 2], say: 'บรรทัด 0% เดินทาง path A ผ่าน BSET' },
        { at: 'bset', act: 'read', level: 3, code: [3, 3], say: 'BSET ของบรรทัด 0%: ไม่มีภาษีที่ post' },
        { at: 'alv', act: 'select1', level: 4, code: [4, 4], set: { state: 'error' }, say: 'Bug 1: LC2 ของภาษีถูกคำนวณ 5% ตอน runtime แทนที่จะอ่าน' },
        { at: 'gl', act: 'tiltL', level: 5, code: [5, 6], say: 'ภาษีผีบนบรรทัด 0% + เศษปัดเพี้ยน · fix: ลบสูตรทิ้ง (closed)' }
      ],
      code: { lang: 'text', title: 'Bug 1 · computed vs read', lines: [
        'pair     zero-tax vs 5% document',
        'path A   BSET of the 0% line: no posted tax',
        'tax      read from BSET · LC2 = posted value',
        'Bug 1    LC2 of tax computed (5%) at runtime',
        'symptom  phantom tax on 0% lines + rounding drift',
        'fix      formula removed · closed in FUT',
        'TC-002   currency and LC2 columns: passed after Bug 1/2'
      ] },
      result: { title: 'Bug 1', head: ['บรรทัด', 'ควรเป็น', 'Bug 1'], rows: [
        ['0% (I0)', 'ภาษี = ค่าที่ post', 'ภาษีผี'],
        ['5%', 'ภาษี = ค่าที่ post', 'เศษปัดเพี้ยน']
      ], note: 'อ่านค่าที่ post แล้ว ห้ามคำนวณภาษีใหม่ · ปิดใน FUT (target 14-Aug met)' }
    },
    {
      id: 'bug2', name: 'Bug 2 · lookup ไม่มี BELNR',
      blurb: '7084321991 โชว์ 3,000.00- แทน 1,500.00 เพราะ key มีแค่ profit center',
      token: { part: 'doc', label: '7084321991', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['fork', 'bseg', 'acdoca', 'alv', 'cc'], yaw: -.55, pitch: .6, fit: .74 },
      steps: [
        { at: 'jva', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'หลายเอกสาร cash call ใช้ profit center เดียวกัน: PC ไม่เคย unique' },
        { at: 'fork', act: 'route3', level: 2, code: [2, 2], say: 'Cash call เดินทาง path B ผ่าน BSEG' },
        { at: 'bseg', act: 'read', level: 3, code: [3, 3], say: 'ACDOCA lookup ใช้ key แค่ profit center ไม่มี BELNR',
          emit: [{ token: 'ledger:key', to: 'acdoca', kind: 'air', label: 'PRCTR' }] },
        { at: 'alv', act: 'select2', level: 4, code: [4, 4], set: { state: 'error' }, say: 'แถวสะสมข้ามเอกสาร: 7084321991 โชว์ 3,000.00- แทน 1,500.00' },
        { at: 'cc', act: 'jam', level: 4, code: [5, 6], say: 'Fix: เปลี่ยนเป็น BSEG-DMBE2 + sign handling · ปิดแล้ว' }
      ],
      code: { lang: 'text', title: 'Bug 2 · key completeness', lines: [
        'pair     one PC across several documents',
        'path B   BSEG vendor line',
        'Bug 2    ACDOCA lookup without BELNR',
        'symptom  7084321991 shows 3,000.00- instead of 1,500.00',
        'fix      BSEG-DMBE2 + sign handling · closed',
        'rule     BUKRS + BELNR + GJAHR, RLDNR = 0L'
      ] },
      result: { title: 'Bug 2 · 7084321991', head: ['', 'ค่า'], rows: [
        ['รายงานโชว์ (Bug 2)', '3,000.00-'],
        ['ค่าที่ถูก', '1,500.00']
      ], note: 'attribute JVA ทุกตัวต้องมาจาก ACDOCA แถวเดียวกันที่ match และทุก read ต้องมี key เต็ม' }
    },
    {
      id: 'd2', name: 'D2 · path B ข้าม filter',
      blurb: 'Run D: กรอง VEN_C1 แต่ cash call ยังโชว์ venture VEN_N2',
      token: { part: 'doc', label: 'VEN_N2', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['subst', 'fork', 'bseg', 'alv', 'cc'], yaw: -.7, pitch: .58, fit: .74 },
      steps: [
        { at: 'jva', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Run D: 18.05 · Activate JVA Splitting · JV filter VEN_C1' },
        { at: 'subst', act: 'zero', level: 1, code: [2, 2], say: 'Cash call ได้ I0 ตามปกติ' },
        { at: 'fork', act: 'route3', level: 2, code: [3, 3], say: 'Output ว่าง · cash call 15 บรรทัดไป path B' },
        { at: 'bseg', act: 'read', level: 3, code: [4, 4], say: 'Path B ไม่อ่าน selection screen: บรรทัด cash call ไม่สนใจ venture filter' },
        { at: 'cc', act: 'jam', level: 4, code: [5, 5], set: { state: 'error' }, say: 'ยังโชว์ venture VEN_N2 ทั้งที่กรอง VEN_C1 → D2' }
      ],
      code: { lang: 'config', title: 'JVA flag run matrix · C / D', lines: [
        'run  period  split  JV filter  result',
        'C    18.05   No     VEN_C1     output blank · cash call 15 lines',
        'D    18.05   Yes    VEN_C1     same as C',
        'D2   path B does not read the selection screen',
        '     cash call still shows venture VEN_N2'
      ] },
      result: { title: 'Run C กับ Run D', head: ['Run', 'JVA split', 'Cash call'], rows: [
        ['C', 'No', '15 บรรทัด · 6,930.00'],
        ['D', 'Yes · VEN_C1', 'ยังโชว์ VEN_N2']
      ], note: 'D2: path B ไม่อ่าน selection screen · แก้ path เดียวแล้วอีก path จะกลับมาพัง' }
    },
    {
      id: 'allcc', name: 'Cash call กับ all CoCd',
      blurb: 'ยังเปิด: cash call เข้า Balance per company code แต่ไม่เข้า all company codes',
      token: { part: 'doc', label: '6,930.00 USD', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['bseg', 'acdoca', 'alv', 'gl', 'cc'], yaw: -.3, pitch: .62, fit: .74 },
      steps: [
        { at: 'jva', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'Reproduce ด้วย run 18.05.2026 ทั้งเปิดและปิด JVA splitting' },
        { at: 'fork', act: 'route3', level: 2, code: [2, 2], say: 'Cash call เดินทาง path B' },
        { at: 'bseg', act: 'read', level: 3, code: [3, 3], say: 'BSEG บรรทัด vendor · 6,930.00 USD' },
        { at: 'alv', act: 'select2', level: 4, code: [4, 4], say: 'Cash call 6,930.00 เข้า “Balance per company code”' },
        { at: 'gl', act: 'tiltR', level: 5, code: [5, 6], set: { state: 'error' }, say: 'แต่ไม่เข้า “Balance of all company codes” (page 6) · open · RPT-2 ABAP' }
      ],
      code: { lang: 'text', title: 'Open #1 · all company codes', lines: [
        'path B   cash call 6,930.00 USD',
        'repro    run 18.05.2026, JVA splitting on and off',
        'block    15 lines · Curr USD 2 dp instead of OMR 3',
        'ok       in "Balance per company code"',
        'open     not in "Balance of all company codes" (page 6)',
        'next     RPT-2 ABAP'
      ] },
      result: { title: 'Open #1', head: ['Balance', 'Cash call'], rows: [
        ['Balance per company code', 'เข้า'],
        ['Balance of all company codes', 'ไม่เข้า']
      ], note: 'ยังเปิดอยู่ (16-Oct): Balance of all company codes ยังไม่รวม cash call' }
    },
    {
      id: 'multipc', name: 'Multi-PC Total',
      blurb: 'กรอง PC แล้ว line items ถูก แต่ Total รวมทั้งเอกสาร (doc 3004322020)',
      token: { part: 'doc', label: '3004322020', opt: { state: 'open', lines: 4 } },
      stream: { count: 0 },
      camera: { at: ['fork', 'bset', 'acdoca', 'alv', 'gl'], yaw: -.2, pitch: .62, fit: .74 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'doc 3004322020 (O1) มีสอง PC: C_PC29 กับ N_PC38' },
        { at: 'fork', act: 'route1', level: 2, code: [3, 3], say: 'Further Selections: Profit Center C_PC29 · path A' },
        { at: 'bset', act: 'read', level: 3, code: [4, 4], say: 'Line items กรองต่อ tax line: 952.379- / 47.619-' },
        { at: 'alv', act: 'select3', level: 4, code: [5, 5], set: { state: 'error' }, say: 'แต่ Total/Balance รวมทั้งเอกสาร: 2,095.238- / 104.762-' },
        { at: 'gl', act: 'tiltL', level: 5, code: [6, 6], say: 'Root cause เดียวกับ TAX-RPT-6 · fix ต้องเหมือน RPT-6' }
      ],
      code: { lang: 'text', title: 'Open #2 · multi-PC Total', lines: [
        'doc 3004322020  O1',
        '  C_PC29   952.379- / 47.619-   N_PC38 1,142.859- / 57.143-',
        'filter  PC C_PC29',
        'lines   filtered per tax line     952.379- / 47.619-',
        'Total   whole document          2,095.238- / 104.762-',
        'fix     same as TAX-RPT-6 (Total drives clearing posting)'
      ] },
      result: { title: 'doc 3004322020 · กรอง C_PC29', head: ['', 'Base', 'Tax'], rows: [
        ['Line items (C_PC29)', '952.379-', '47.619-'],
        ['Total / Balance', '2,095.238-', '104.762-']
      ], note: 'ยังเปิดอยู่: ต้องแก้ร่วมกับ TAX-RPT-6 เพราะบน RPT-6 ยอด Total ขับ clearing posting' }
    },
    {
      id: 'tkt05', name: 'TKT-05 · SETLEAF',
      blurb: 'TC-004 เคย blocked: SETLEAF ยังเป็นค่า ECC จึงไม่มีใครเติม I0',
      token: { part: 'doc', label: 'JD / JK', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['jva', 'subst', 'fork', 'bseg'], yaw: -.5, pitch: .58, fit: .74 },
      steps: [
        { at: 'jva', act: 'stamp', level: 0, code: [1, 1], set: { state: 'posted' }, say: 'JD / JK cash call บน A213X025' },
        { at: 'subst', act: 'ratio', level: 1, code: [2, 3], set: { state: 'error' }, say: 'SETLEAF ยังเป็นค่า ECC CC_ECC-GL-1_I0 → substitution ไม่เติม I0' },
        { at: 'subst', act: 'run', level: 1, code: [4, 4], say: 'G1: SET อ่าน GL 8 หลัก แต่ S/4 ใช้ 10 หลัก' },
        { at: 'fork', act: 'route3', level: 2, code: [5, 5], say: 'ตรวจ: นับ JD/JK จาก dynamic selection' },
        { at: 'bseg', act: 'miss', level: 3, code: [6, 6], say: 'จำนวน JD/JK ไม่ตรงกับแถว cash call ในรายงาน: TC-004 blocked' }
      ],
      code: { lang: 'config', title: 'TKT-05 · SETLEAF of the cash-call set', lines: [
        'doc      JD / JK on A213X025',
        'S/4      JD_A213X025_I0 / JK_A213X025_I0',
        'ECC      CC_ECC-GL-1_I0  -> I0 is not filled',
        'G1       SET reads an 8-digit GL, S/4 uses 10',
        'check    count JD/JK from dynamic selection',
        '         vs cash-call rows in the report'
      ] },
      result: { title: 'SETLEAF', head: ['ค่า', 'ผล'], rows: [
        ['JD_A213X025_I0 / JK_A213X025_I0', 'I0 ถูกเติม'],
        ['CC_ECC-GL-1_I0 (ค่า ECC)', 'I0 ไม่ถูกเติม']
      ], note: 'Root cause ของ TKT-05: เช็ก BSEG-MWSKZ ของ JD/JK บน A213X025 + GGB1' }
    },
    {
      id: 'rc', name: 'R3 / R4 reverse charge',
      blurb: 'ภาพจำลองแนวคิด: code ที่ยังไม่มีเอกสารทดสอบ ควรลงสองบรรทัดภาษี',
      token: { part: 'doc', label: 'R3 · RC', opt: { state: 'open' } },
      camera: { at: ['fork', 'bset', 'acdoca', 'alv', 'gl'], yaw: -.35, pitch: .62, fit: .74 },
      steps: [
        { at: 'post', act: 'stamp', level: 0, code: [1, 2], set: { state: 'posted' }, say: 'ภาพจำลองแนวคิด: R3 RC service ยังไม่มีเอกสารทดสอบ' },
        { at: 'fork', act: 'route1', level: 2, code: [3, 3], say: 'Reverse charge มีบรรทัดภาษีใน BSET → path A' },
        { at: 'bset', act: 'write', level: 3, code: [4, 4], say: 'ควรลง ESA ในฝั่ง output และ ESE ในฝั่ง input',
          emit: [{ token: 'taxline', to: 'gl', kind: 'air', label: 'ESA' }, { token: 'taxline', to: 'gl', kind: 'air', label: 'ESE' }] },
        { at: 'alv', act: 'select1', level: 4, code: [5, 5], say: 'แถวภาษีคือ KTOSL ใน MWS / VST / ESA / ESE / NVV' },
        { at: 'gl', act: 'weigh', level: 5, code: [6, 7], set: { state: 'cleared' }, say: 'Run ครบควรเห็น 13 บรรทัดภาษี ไม่ใช่ 11 · U1 ควรมี NVV' }
      ],
      code: { lang: 'config', title: 'Tax-code coverage · ZTXP_OM', lines: [
        '11 codes   I0 I1 IX IY O0 O1 OX OY R3 R4 U1',
        'no docs    IY · R3 · R4 · U1',
        'R3 / R4    reverse charge: tax lines in BSET',
        '           ESA on the output side, ESE on the input side',
        'tax row    KTOSL in MWS / VST / ESA / ESE / NVV',
        'full run   13 tax lines, not 11',
        'U1         account key NVV (non-deductible column)'
      ] },
      result: { title: 'Coverage (concept)', head: ['Code', 'ควรลง', 'ข้อมูลทดสอบ'], rows: [
        ['R3 · R4', 'ESA + ESE', 'ยังไม่มี'],
        ['U1', 'NVV', 'ยังไม่มี'],
        ['IY', '-', 'ยังไม่มี']
      ], note: 'ภาพจำลองแนวคิด: 7 / 11 code มีข้อมูลทดสอบ · ส่วนที่เหลือเล่นด้วย logic เดียวกัน ไม่มีตัวเลขใหม่' }
    }
  ]
});
