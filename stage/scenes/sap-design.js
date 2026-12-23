/* Scenario stage · sap-design.html · worlds "taxline" + "ledger" + "systems", movers kit.
   A hairpin. Two config lanes run left to right, procure-to-pay at the back and
   pricing-to-billing in the middle; two arms merge them into ACDOCA, the hub; a
   third arm swings the posted line forward to the CO-PA derivation. The test and
   cutover workstream runs its own short rail along the front. Every T-code,
   table, key, account and amount below is on the page; nothing is added. */
CKStage.define('sap-design', {
  world: ['taxline', 'ledger', 'systems'],
  hub: 'hub',
  tags: 'SD',
  levels: ['Flow', 'Config', 'RICEFW', 'Ledger', 'Test'],
  camera: { yaw: .5, pitch: .58, fit: 1.08, phone: { pitch: .64, fit: 1 } },
  stations: [
    { id: 'po', part: 'desk', at: [-4.8, -2.4], opt: { label: 'ME21N' }, label: 'PR and PO', sub: 'ME51N · ME21N · class 032',
      about: 'Purchase requisition in ME51N, PO in ME21N. PO release strategy via classification class type 032.' },
    { id: 'obyc', part: 'gears', at: [-2.4, -2.4], opt: { label: 'OBYC' }, label: 'Goods receipt', sub: 'MIGO 101 · OBYC',
      about: 'OBYC, automatic account determination: one movement reads BSX, WRX, PRD, GBB by valuation class and builds the FI document with no manual GL line.' },
    { id: 'miro', part: 'clamp', at: [0, -2.4], opt: { label: 'MIRO' }, label: 'Invoice', sub: 'MIRO · 3-way match',
      about: 'The 3-way match (PO, GR, invoice) posts the vendor liability. GR/IR, credited by the GR and debited by the invoice, nets to zero.' },
    { id: 'v08', part: 'drum', at: [-4.8, 0], opt: { label: 'V/08', steps: 4, ring: 4 }, label: 'Pricing', sub: 'V/08 · VK11 · ZTIR',
      about: 'Condition technique: condition tables, access sequence, condition types, pricing procedure V/08. Condition ZTIR calls VOFM routine 601.' },
    { id: 'vf01', part: 'printer', at: [-2.4, 0], opt: { label: 'VF01' }, label: 'Billing', sub: 'VF01 · VBRK / VBRP',
      about: 'Billing releases to accounting, which posts the receivable to FI-AR.' },
    { id: 'ar', part: 'ledger:table', at: [0, 0], opt: { name: 'BSID', rows: 4, row: 2 }, label: 'AR posting', sub: 'VKOA · KOFI / KOFK · BSID',
      about: 'SD to FI revenue account determination VKOA: account keys via condition types KOFI / KOFK. The open receivable sits in BSID; FBL5N lists it.' },
    { id: 'hub', part: 'ledger:slabs', at: [2.4, -1.2], opt: { name: 'ACDOCA', layers: 2, tags: ['FI', 'CO'] }, label: 'Ledger', sub: 'ACDOCA · Universal Journal',
      about: 'Account-based CO-PA in S/4: the Universal Journal. Every flow on this page ends here.' },
    { id: 'kedr', part: 'splitter', at: [3.8, 1.6], opt: { label: 'KEDR', lanes: 2, lane: 1 }, label: 'CO-PA', sub: 'KEDR · segment = subject',
      about: 'CO-PA derivation: the profitability segment is derived from each billing line, so margin reports (KE30) read from the same source.' },
    { id: 'uat', part: 'systems:bench', at: [-3.6, 2.7], opt: { checks: 5, failAt: 4 }, label: 'UAT cycles', sub: 'Cloud ALM · Realize',
      about: 'SAP Activate Realize / Deploy test discipline: test suite and test cases, defect management with severity, triage and retest.' },
    { id: 'sign', part: 'systems:stamp', at: [-1.2, 2.7], opt: { name: 'SIGN-OFF' }, label: 'Go-live ready', sub: 'cutover sign-off · Deploy',
      about: 'Go-live readiness ends in the cutover sign-off; the cutover then moves by transport in Deploy.' }
  ],
  tracks: [
    { id: 'p2p', kind: 'belt', via: ['po', 'obyc', 'miro'] },
    { id: 'o2c', kind: 'belt', via: ['v08', 'vf01', 'ar'] },
    { id: 'postMM', kind: 'arm', via: ['miro', 'hub'], opt: { base: [1.4, -2.9], grip: .44 } },
    { id: 'postAR', kind: 'arm', via: ['ar', 'hub'], opt: { base: [1.3, .6], grip: .44 } },
    { id: 'derive', kind: 'arm', via: ['hub', 'kedr'], opt: { base: [4.2, .2], grip: .44 } },
    { id: 'test', kind: 'systems:rail', via: ['uat', 'sign'] }
  ],
  scenarios: [
    {
      id: 'p2p', name: 'Procure to pay · MM',
      blurb: 'A PO is received, invoiced and paid. GR/IR and the vendor end at zero.',
      token: { part: 'doc', label: 'PO · 10,000', opt: { state: 'open' } },
      steps: [
        { at: 'po', act: 'inspect', level: 0, code: [1, 1], say: 'ME51N raises the PR. ME21N releases the PO through strategy class type 032.' },
        { at: 'obyc', act: 'run', level: 1, code: [2, 4], say: 'MIGO 101: OBYC reads BSX 130000 and WRX 191100. Stock 10,000 against GR/IR.',
          emit: [{ token: 'taxline', to: 'hub', kind: 'air', label: 'GR 10,000' }] },
        { at: 'miro', act: 'clear', level: 3, code: [5, 8], set: { state: 'posted' }, say: 'MIRO 3-way match: GR/IR 10,000 clears, input VAT 700, vendor 10,700.' },
        { at: 'hub', act: 'write', level: 3, code: [9, 11], set: { state: 'cleared' }, say: 'F-53 pays the vendor 10,700 from bank 113000. Vendor and GR/IR end at zero.' }
      ],
      code: { lang: 'posting', title: 'Procure-to-Pay · MM -> FI', lines: [
        'ME51N PR  ->  ME21N PO, release strategy class 032',
        'MIGO 101  Goods Receipt',
        '  Dr  BSX  130000  Inventory / stock      10,000',
        '  Cr  WRX  191100  GR/IR clearing         10,000',
        'MIRO      Invoice Receipt, 3-way match',
        '  Dr  WRX  191100  GR/IR clearing         10,000',
        '  Dr  VST  154000  Input VAT                 700',
        '  Cr  KBS  200000  Vendor (AP)            10,700',
        'F-53      Outgoing Payment',
        '  Dr  KBS  200000  Vendor (AP)            10,700',
        '  Cr  GL   113000  Bank / Cash            10,700'
      ] },
      result: { title: 'Balances after three postings', head: ['Account', 'Key', 'Balance'], rows: [
        ['Inventory / stock', 'BSX', 'Dr 10,000'],
        ['GR/IR clearing', 'WRX', '0 · clear'],
        ['Input VAT', 'VST', 'Dr 700'],
        ['Vendor (AP)', 'KBS', '0 · clear'],
        ['Bank / Cash', 'GL', 'Cr 10,700']
      ], note: 'GR/IR and the vendor clear to zero: inventory ฿10,000, input VAT ฿700 recoverable.' }
    },
    {
      id: 'prd', name: 'Price variance · PRD',
      blurb: 'The PO price and the standard price disagree. The delta takes its own key.',
      token: { part: 'doc', label: 'PO · std price', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['po', 'obyc', 'miro', 'hub'], yaw: .35, pitch: .55, fit: .95 },
      steps: [
        { at: 'po', act: 'inspect', level: 0, code: [1, 2], say: 'A PO is released at a price that differs from the material standard price.' },
        { at: 'obyc', act: 'ratio', level: 1, code: [6, 8], say: 'OBYC engages another key: the delta posts to PRD 231500, not to stock.' },
        { at: 'miro', act: 'clear', level: 3, code: [7, 7], set: { state: 'posted' }, say: 'MIRO still matches PO, GR and invoice; GR/IR nets to zero.' },
        { at: 'hub', act: 'write', level: 3, code: [11, 12], say: 'Inventory keeps its value. That is why standard-price materials stay clean.' }
      ],
      code: { lang: 'config', title: 'OBYC · MM -> FI account determination', lines: [
        '* OBYC - automatic account determination, MM -> FI',
        '* Goods movement 101 resolves each key by valuation class',
        '',
        '  key   posting                    val.class 3000   7920',
        '  ----  -------------------------  --------------   ------',
        '  BSX   Inventory / stock          130000           131000',
        '  WRX   GR/IR clearing             191100           191100',
        '  PRD   Price difference           231500           231500',
        '  GBB   Offsetting / consumption   400000           400000',
        '',
        '* One movement reads these keys and builds the FI document',
        '* with no manual GL line.'
      ] },
      result: { title: 'Where each part goes', head: ['Key', 'Posting', 'Account'], rows: [
        ['BSX', 'Inventory / stock', '130000'],
        ['WRX', 'GR/IR clearing', '191100'],
        ['PRD', 'Price difference', '231500']
      ], note: 'The variance never distorts inventory value: it has its own key and its own account.' }
    },
    {
      id: 'price', name: 'Tiered price · ZTIR',
      blurb: 'A sale priced by a custom routine, billed and posted to FI-AR.',
      token: { part: 'doc', label: 'Sales order', opt: { state: 'open' } },
      camera: { at: ['v08', 'vf01', 'ar', 'hub'], yaw: .62, pitch: .55, fit: .95 },
      steps: [
        { at: 'v08', act: 'spin', level: 1, code: [1, 2], say: 'V/08 runs the condition technique: tables, access sequence, condition types.' },
        { at: 'v08', act: 'select4', level: 2, code: [4, 12], say: 'Condition ZTIR calls VOFM routine 601: volume rolled up across sibling accounts.' },
        { at: 'v08', act: 'spin', level: 2, code: [14, 22], say: 'The tier comes from Z-table ZTIR_SCALE; XKWERT returns the condition value.' },
        { at: 'vf01', act: 'print', level: 0, code: [22, 22], say: 'VF01 bills the order: VBRK / VBRP, released to accounting.' },
        { at: 'ar', act: 'write', level: 3, code: [22, 22], set: { state: 'posted' }, say: 'VKOA finds the revenue accounts via KOFI / KOFK. The receivable lands in BSID.' },
        { at: 'hub', act: 'write', level: 3, code: [24, 24], say: 'The open item is in the ledger. The dunning run F150 walks it by dunning level.' }
      ],
      code: { lang: 'abap', title: 'FRM_KONDI_WERT_601 · VOFM routine', lines: [
        '* FRM_KONDI_WERT_601 - VOFM pricing value routine',
        '* Condition ZTIR, attached in V/08, tiered volume, sibling-aware',
        '',
        'FORM frm_kondi_wert_601.',
        '  DATA: lv_qty  TYPE komp-mgame,   " rolled-up sibling qty',
        '        lv_tier TYPE konp-kbetr.   " resolved unit rate',
        '',
        '* 1 Standard conditions price one sold-to at a time:',
        '*   roll quantity up across the customer\'s siblings first.',
        '  PERFORM read_sibling_qty USING    komk-kunnr',
        '                           CHANGING lv_qty.',
        '',
        '* 2 Resolve which price tier that combined volume earns.',
        '  SELECT SINGLE kbetr INTO lv_tier',
        '    FROM ztir_scale',
        '   WHERE vkorg    = komk-vkorg',
        '     AND qty_from <= lv_qty',
        '     AND qty_to   >= lv_qty.',
        '',
        '* 3 Return the value; SAP posts XKWERT as the condition.',
        '',
        '  xkwert = komp-mgame * lv_tier.',
        '',
        'ENDFORM.'
      ] },
      result: { title: 'Order to cash, priced', head: ['Step', 'T-code', 'Object'], rows: [
        ['Pricing', 'V/08', 'condition ZTIR, routine 601'],
        ['Billing', 'VF01', 'VBRK / VBRP'],
        ['AR posting', 'VKOA', 'BSID'],
        ['Dunning', 'F150', 'by dunning level']
      ], note: 'One export parameter, XKWERT, and the whole chain follows: order, billing, revenue posting.' }
    },
    {
      id: 'copa', name: 'Billing to CO-PA',
      blurb: 'One tuition invoice posts the receivable and derives its own profit segment.',
      token: { part: 'doc', label: 'VF01 · ZS1', opt: { state: 'open' } },
      camera: { at: ['vf01', 'ar', 'hub', 'kedr'], yaw: .75, pitch: .55, fit: .95 },
      steps: [
        { at: 'vf01', act: 'print', level: 0, code: [1, 2], say: 'VF01 bills a STEM tuition invoice: billing type ZS1, item category ZTAN.' },
        { at: 'ar', act: 'write', level: 3, code: [3, 3], set: { state: 'posted' }, say: 'VKOA posts the receivable to FI-AR, table BSID.' },
        { at: 'hub', act: 'fan', level: 3, code: [3, 3], say: 'Account-based CO-PA: the same line lives in the Universal Journal, ACDOCA.' },
        { at: 'kedr', act: 'split', level: 2, code: [4, 9], say: 'KEDR derives the segment: WWSEG = subject; VV010 net revenue, VV020 cost.' },
        { at: 'kedr', act: 'route1', level: 3, code: [10, 10], say: 'KE30 reads margin by segment from the same source, with no allocation run.' }
      ],
      code: { lang: 'config', title: 'KEDR · CO-PA derivation rule', lines: [
        'VF01  billing type ZS1, STEM tuition invoice',
        '      item category ZTAN',
        'VKOA  receivable -> FI-AR (BSID), ACDOCA',
        '* KEDR - CO-PA derivation, per billing line',
        '  IF   billing_type = \'ZS1\'       " STEM tuition invoice',
        '  AND  item_categ   = \'ZTAN\'.',
        '       WWSEG = matnr->zzsubj.        " segment = subject',
        '       VV010 = netwr.                " net revenue',
        '       VV020 = kwert( \'ZKST\' ).      " cost to deliver',
        'KE30  profitability by segment, same source'
      ] },
      result: { title: 'One billing line, two views', head: ['View', 'Where', 'What'], rows: [
        ['Receivable', 'FI-AR · BSID', 'open item'],
        ['Segment', 'CO-PA · WWSEG', 'subject'],
        ['Margin', 'KE30', 'VV010 less VV020']
      ], note: 'Every invoice line reports its own segment margin without a separate allocation run.' }
    },
    {
      id: 'uat', name: 'Loyalty UAT · retest',
      blurb: 'The loyalty enhancement is tested; a defect is triaged, retested, signed off.',
      token: { part: 'systems:ticket', label: 'ZE loyalty', opt: { state: 'new' } },
      stream: { count: 0 },
      camera: { at: ['uat', 'sign', 'vf01', 'v08'], yaw: .45, pitch: .62, fit: .78 },
      steps: [
        { at: 'uat', act: 'test', level: 4, code: [1, 3], say: 'A Cloud ALM test cycle runs the enhancement: accrual, tier recalculation, awards.' },
        { at: 'uat', act: 'fail', level: 4, code: [4, 5], set: { state: 'open' }, say: 'The duplicate-award check fails. The defect gets a severity and goes to triage.' },
        { at: 'uat', act: 'retest', level: 4, code: [6, 7], set: { state: 'closed' }, say: 'Fixed and retested; billing and member master stay in the regression set.' },
        { at: 'sign', act: 'approve', level: 4, code: [8, 9], say: 'Go-live readiness: cutover sign-off, then the cutover transport in Deploy.' }
      ],
      code: { lang: 'text', title: 'Sub-unit test plan · loyalty', lines: [
        '01 Points accrual / earn rules 02 Bulk star import',
        '03 Tier recalculation         04 Tier-boundary edges',
        '05 Points reversal            06 Lifetime vs term rollup',
        '07 Member enrollment          08 Duplicate-award / idempotency',
        'defect management: severity, triage, retest',
        '09 Leaderboard report         10 Authorisation / staff scope',
        'regression: billing / member master in the test set',
        'go-live readiness: cutover sign-off',
        'cutover: transport, Deploy'
      ] },
      result: { title: 'Test and cutover workstream', head: ['Phase', 'Span'], rows: [
        ['Test strategy', '1w'],
        ['Test cycles', '4w'],
        ['Cutover readiness', '1w'],
        ['Defect resolution', 'in parallel']
      ], note: 'The value of this card is the discipline that de-risks one enhancement, not new config.' }
    }
  ]
});
