/* Scenario stage · traceability.html · world "enterprise" (planning table, organisation
   tower, operating plates, system cabinet, traceability spools, information vault) with
   machines from "taxline", movers kit (one arm). Six layers, one machine each: strategy,
   capability and value stream along the back, then the initiative; an arm brings the
   requirement to the front, where deliverable and validation run back to the spools that
   draw the golden thread. Stories, nodes and wording are the page's guided tour; nothing is
   added. Illustrative reference model, not a client assessment. */
CKStage.define('traceability', {
  world: ['enterprise', 'taxline'],
  hub: 'thread',
  tags: 'L',
  levels: ['Strategy', 'Capability', 'Value Stream', 'Initiative', 'Deliverable', 'Validation'],
  camera: { yaw: .5, pitch: .64, phone: { pitch: .7 } },
  stations: [
    { id: 'obj', part: 'enterprise:towers', at: [-4.6, -1.7], opt: { label: 'STRATEGY', floors: 4 }, label: 'Strategy', sub: 'Strategic objective',
      about: 'Layer 1. The business objective every build below has to ladder up to.' },
    { id: 'cap', part: 'enterprise:plates', at: [-2.3, -1.7], opt: { label: 'CAPABILITY' }, label: 'Capability', sub: 'BIZBOK capability',
      about: 'Layer 2. Something the business must be good at; an objective needs one to stand on.' },
    { id: 'vs', part: 'taxline:gears', at: [0, -1.7], opt: { label: 'VALUE' }, label: 'Value Stream', sub: 'How value flows',
      about: 'Layer 3. A capability only creates value inside a flow.' },
    { id: 'init', part: 'taxline:press', at: [2.3, -1.7], opt: { label: 'CHANGE' }, label: 'Initiative', sub: 'Change / project',
      about: 'Layer 4. Where strategy becomes a scoped, funded change.' },
    { id: 'del', part: 'enterprise:rack', at: [2.3, 1.7], flip: true, opt: { label: 'RICEFW', sys: 'OBJECT', blade: 2 }, label: 'Deliverable', sub: 'RICEFW object',
      about: 'Layer 5. The concrete SAP object the initiative produced: where architecture meets ABAP.' },
    { id: 'test', part: 'taxline:desk', at: [0, 1.7], flip: true, opt: { label: 'SIT / UAT' }, label: 'Validation', sub: 'Test scenario',
      about: 'Layer 6. Nothing is done until it is proven: the test that validates the delivered object.' },
    { id: 'thread', part: 'enterprise:spools', at: [-2.3, 1.7], flip: true, opt: { label: 'THREAD', count: 6, tags: ['S', 'C', 'V', 'I', 'D', 'T'], at: 3 }, label: 'Golden thread', sub: 'Strategy to test',
      about: 'The unbroken line from a strategic objective down to the test that validates the delivered object.' },
    { id: 'orphans', part: 'enterprise:vault', at: [-4.6, 1.7], flip: true, opt: { label: 'ORPHANS', cell: 2 }, label: 'Orphaned work', sub: 'Visible on sight',
      about: 'An initiative with no line back to an objective is scope with no sponsor. The thread makes it visible.' }
  ],
  tracks: [
    { id: 'up', kind: 'thread', via: ['obj', 'cap', 'vs', 'init'] },
    { id: 'down', kind: 'arm', via: ['init', 'del'], opt: { side: 1 } },
    { id: 'proof', kind: 'thread', via: ['del', 'test', 'thread', 'orphans'] }
  ],
  scenarios: [
    {
      id: 'pricing', name: 'Pricing & AR',
      blurb: 'One requirement, six layers: from growing revenue to an SIT scenario.',
      token: { part: 'tag', label: 'Pricing', opt: { text: 'PRICE', state: 'open' } },
      steps: [
        { at: 'obj', act: 'rise', level: 0, code: [1, 1], say: 'Every build ladders up to an objective. Here: grow the recurring revenue base.' },
        { at: 'cap', act: 'stack', level: 1, code: [2, 2], say: 'It stands on a capability the business must be good at: Sales Management.' },
        { at: 'vs', act: 'run', level: 2, code: [3, 3], say: 'That capability creates value inside a flow: Order to Cash, order to collect.' },
        { at: 'init', act: 'stamp', level: 3, code: [4, 4], say: 'To strengthen the flow, a change is funded: the Strategic Pricing & AR project.' },
        { at: 'del', act: 'write', level: 4, code: [5, 5], say: 'It produces a concrete SAP object: a pricing routine, a RICEFW enhancement.' },
        { at: 'test', act: 'inspect', level: 5, code: [6, 6], say: 'Nothing is done until proven: an SIT scenario, tiered pricing across siblings.' },
        { at: 'thread', act: 'draw', level: 5, code: [7, 7], set: { state: 'traced' }, say: 'The thread is now unbroken, strategy to test.' }
      ],
      code: { lang: 'text', title: 'Traceability · pricing', lines: [
        'S  s_rev    Grow recurring revenue          OBJECTIVE',
        'C  c_sales  Sales Management                CAPABILITY',
        'V  v_otc    Order to Cash                   VALUE STREAM',
        'I  i_price  Strategic Pricing & AR          PROJECT',
        'D  d_price  pricing routine                 ENHANCEMENT',
        'T  t_price  tiered pricing across siblings  SIT',
        'golden thread  6 nodes across 6 layers'
      ] },
      result: { title: 'Golden thread', head: ['Layer', 'Node', 'Type'], rows: [
        ['Strategy', 'Grow recurring revenue', 'Objective'],
        ['Capability', 'Sales Management', 'Capability'],
        ['Value Stream', 'Order to Cash', 'Value stream'],
        ['Initiative', 'Strategic Pricing & AR', 'Project'],
        ['Deliverable', 'Pricing routine', 'Enhancement'],
        ['Validation', 'Tiered pricing across siblings', 'SIT']
      ], note: 'Why are we building this, and how do we know it worked? One line answers both.' }
    },
    {
      id: 'tax', name: 'Tax & Compliance',
      blurb: 'From a regulatory objective to a UAT tied to the PND53 filing.',
      token: { part: 'tag', label: 'WHT', opt: { text: 'WHT', state: 'open' } },
      steps: [
        { at: 'obj', act: 'rise', level: 0, code: [1, 1], say: 'A regulatory objective: strengthen tax & compliance. Wrong here is a legal cost.' },
        { at: 'cap', act: 'stack', level: 1, code: [2, 2], say: 'It rests on Finance Management: accounting, tax determination, statutory reporting.' },
        { at: 'vs', act: 'run', level: 2, code: [3, 3], say: 'Exercised inside Record to Report, where tax is calculated, posted and filed.' },
        { at: 'init', act: 'stamp', level: 3, code: [4, 4], say: 'Delivered through FI-Tax Localization: Thai withholding tax and VAT.' },
        { at: 'del', act: 'write', level: 4, code: [5, 5], say: 'Producing the WHT certificate form: the artefact the tax office actually receives.' },
        { at: 'test', act: 'inspect', level: 5, code: [6, 6], say: 'Signed off by a UAT scenario tied to the PND53 filing.' },
        { at: 'thread', act: 'draw', level: 5, code: [7, 7], set: { state: 'traced' }, say: 'Compliance you can trace from statute to test.' }
      ],
      code: { lang: 'text', title: 'Traceability · tax', lines: [
        'S  s_comp   Strengthen tax & compliance     OBJECTIVE',
        'C  c_fin    Finance Management              CAPABILITY',
        'V  v_r2r    Record to Report                VALUE STREAM',
        'I  i_fitax  FI-Tax Localization             INITIATIVE',
        'D  d_wht    WHT certificate form            FORM',
        'T  t_wht    WHT certificate (PND53)         UAT',
        'golden thread  6 nodes across 6 layers'
      ] },
      result: { title: 'Golden thread', head: ['Layer', 'Node', 'Type'], rows: [
        ['Strategy', 'Strengthen tax & compliance', 'Objective'],
        ['Capability', 'Finance Management', 'Capability'],
        ['Value Stream', 'Record to Report', 'Value stream'],
        ['Initiative', 'FI-Tax Localization', 'Initiative'],
        ['Deliverable', 'WHT certificate form', 'Form'],
        ['Validation', 'WHT certificate (PND53)', 'UAT']
      ], note: 'A tax requirement traced from the objective to the test that signs it off.' }
    },
    {
      id: 'loyalty', name: 'Loyalty / CX',
      blurb: 'A retention objective, traced to an SIT on accrual and redemption.',
      token: { part: 'tag', label: 'Loyalty', opt: { text: 'CX', state: 'open' } },
      steps: [
        { at: 'obj', act: 'rise', level: 0, code: [1, 1], say: 'A growth objective aimed at retention: elevate the customer experience.' },
        { at: 'cap', act: 'stack', level: 1, code: [2, 2], say: 'Anchored in Customer Management, the capability that owns the relationship.' },
        { at: 'vs', act: 'run', level: 2, code: [3, 3], say: 'Lived through Acquire to Onboard: how a customer is won and brought in.' },
        { at: 'init', act: 'stamp', level: 3, code: [4, 4], say: 'Realised by the loyalty initiative.' },
        { at: 'del', act: 'write', level: 4, code: [5, 5], say: 'Its core object: the loyalty accrual enhancement, which earns and books points.' },
        { at: 'test', act: 'inspect', level: 5, code: [6, 6], say: 'Proven by an SIT scenario covering accrual & redemption.' },
        { at: 'thread', act: 'draw', level: 5, code: [7, 7], set: { state: 'traced' }, say: 'Experience, made measurable and testable.' }
      ],
      code: { lang: 'text', title: 'Traceability · loyalty', lines: [
        'S  s_cx     Elevate customer experience     OBJECTIVE',
        'C  c_cust   Customer Management             CAPABILITY',
        'V  v_a2o    Acquire to Onboard              VALUE STREAM',
        'I  i_loy    loyalty initiative              PROJECT',
        'D  d_accr   Loyalty accrual enhancement     ENHANCEMENT',
        'T  t_accr   accrual & redemption            SIT',
        'golden thread  6 nodes across 6 layers'
      ] },
      result: { title: 'Golden thread', head: ['Layer', 'Node', 'Type'], rows: [
        ['Strategy', 'Elevate customer experience', 'Objective'],
        ['Capability', 'Customer Management', 'Capability'],
        ['Value Stream', 'Acquire to Onboard', 'Value stream'],
        ['Initiative', 'Loyalty initiative', 'Project'],
        ['Deliverable', 'Loyalty accrual enhancement', 'Enhancement'],
        ['Validation', 'Accrual & redemption', 'SIT']
      ], note: 'A retention goal, made testable at the bottom of the thread.' }
    },
    {
      id: 'close', name: 'S/4HANA Close',
      blurb: 'A faster, cleaner close, reconciled by a cutover scenario on ACDOCA.',
      token: { part: 'tag', label: 'Close', opt: { text: 'ACDOCA', state: 'open' } },
      steps: [
        { at: 'obj', act: 'rise', level: 0, code: [1, 1], say: 'The CFO\'s objective: a faster, cleaner close, without losing control.' },
        { at: 'cap', act: 'stack', level: 1, code: [2, 2], say: 'It depends on Finance Management, the capability that runs period end.' },
        { at: 'vs', act: 'run', level: 2, code: [3, 3], say: 'Inside Record to Report, where sub-ledgers roll up into the statements.' },
        { at: 'init', act: 'stamp', level: 3, code: [4, 4], say: 'Advanced by the S/4HANA Close initiative: a close on a single source of truth.' },
        { at: 'del', act: 'write', level: 4, code: [5, 5], say: 'Turning on the Universal Journal migration: ACDOCA, one line-item table for FI + CO.' },
        { at: 'test', act: 'inspect', level: 5, code: [6, 6], say: 'Reconciled by a cutover scenario on ACDOCA.' },
        { at: 'thread', act: 'draw', level: 5, code: [7, 7], set: { state: 'traced' }, say: 'A faster close you can actually prove balances.' }
      ],
      code: { lang: 'text', title: 'Traceability · close', lines: [
        'S  s_close   Faster, cleaner close          OBJECTIVE',
        'C  c_fin     Finance Management             CAPABILITY',
        'V  v_r2r     Record to Report               VALUE STREAM',
        'I  i_s4      S/4HANA Close                  INITIATIVE',
        'D  d_acdoca  Universal Journal migration    CONVERSION',
        'T  t_acdoca  ACDOCA reconciliation          CUTOVER',
        'golden thread  6 nodes across 6 layers'
      ] },
      result: { title: 'Golden thread', head: ['Layer', 'Node', 'Type'], rows: [
        ['Strategy', 'Faster, cleaner close', 'Objective'],
        ['Capability', 'Finance Management', 'Capability'],
        ['Value Stream', 'Record to Report', 'Value stream'],
        ['Initiative', 'S/4HANA Close', 'Initiative'],
        ['Deliverable', 'Universal Journal migration', 'Conversion'],
        ['Validation', 'ACDOCA reconciliation', 'Cutover']
      ], note: 'It turns "is this done?" into a concrete question with a test attached.' }
    },
    {
      id: 'orphan', name: 'Scope with no sponsor',
      blurb: 'An initiative with no line back to an objective. The thread shows it on sight.',
      token: { part: 'tag', label: 'Orphan', opt: { text: 'INIT', state: 'open' } },
      stream: { count: 0 },
      steps: [
        { at: 'init', act: 'stamp', level: 3, code: [1, 1], say: 'A change is scoped as an initiative, with no line back to a strategic objective.' },
        { at: 'del', act: 'write', level: 4, code: [2, 2], say: 'It can still produce a RICEFW object.' },
        { at: 'test', act: 'inspect', level: 5, code: [3, 3], say: 'And a test can still validate that object.' },
        { at: 'thread', act: 'break', level: 5, code: [4, 5], set: { state: 'error' }, say: 'Traced upward, the thread breaks above the initiative: scope with no sponsor.' },
        { at: 'orphans', act: 'orphan', level: 3, code: [6, 6], say: 'Orphaned work, made visible on sight. The portfolio stays honest.' }
      ],
      code: { lang: 'text', title: 'Traceability · orphan check', lines: [
        'I  initiative   scoped · no line back',
        'D  deliverable  RICEFW object',
        'T  validation   test scenario',
        'ancestry   I -> V -> C -> S',
        'found      no strategic objective',
        'reading    scope with no sponsor'
      ] },
      result: { title: 'Thread check (concept)', head: ['Check', 'Expected', 'Seen'], rows: [
        ['Line down to a test', 'yes', 'yes'],
        ['Line back to an objective', 'yes', 'none (sim)']
      ], note: 'An objective with no line down to a deliverable and a test is a slogan; this is the mirror case.' }
    }
  ]
});
