/* Scenario stage · organization-map.html · world "enterprise" (planning table, organisation
   towers, information vault, system cabinet) with machines from "taxline" and "systems",
   movers kit (three arms). Back row: three towers, one per reporting level (Operations
   Executive, Board & Executive, Corporate Services). Front row: the units and partners
   that do the work. An arm from front to back is a reporting line. Units, roles, decision rights, capabilities and partners are the page's;
   nothing is added. Illustrative reference model, not a client assessment. */
CKStage.define('organization-map', {
  world: ['enterprise', 'taxline', 'systems'],
  hub: 'board',
  tags: 'U',
  levels: ['Partner', 'Shared', 'Core', 'Governance'],
  camera: { yaw: .5, pitch: .64, phone: { pitch: .7 } },
  stations: [
    { id: 'coo', part: 'enterprise:towers', at: [-3.1, -1.7], opt: { label: 'COO', floors: 5, floor: 4 }, label: 'Ops Executive', sub: 'COO',
      about: 'Runs the market-facing and delivery units end to end: the accountability line for revenue and fulfilment.' },
    { id: 'board', part: 'enterprise:towers', at: [0, -1.7], opt: { label: 'BOARD', floors: 4, floor: 4 }, label: 'Board & Exec', sub: 'CEO office',
      about: 'The top of the enterprise: sets strategy, allocates investment and holds every other unit accountable.' },
    { id: 'corp', part: 'enterprise:towers', at: [3.1, -1.7], opt: { label: 'CFO', floors: 5, floor: 1 }, label: 'Corporate Svcs', sub: 'CFO / enabling lead',
      about: 'The enabling backbone: finance, people, technology and legal that every other unit depends on.' },
    { id: 'strat', part: 'enterprise:vault', at: [-5.2, 1.7], opt: { label: 'MODELS', cell: 4 }, label: 'Strategy & EA', sub: 'EA / BA function',
      about: 'The Strategy & Architecture Office maintains the capability, value-stream, information and organization models.' },
    { id: 'ops', part: 'taxline:gears', at: [-3.1, 1.7], opt: { label: 'DELIVERY' }, label: 'Ops & Delivery', sub: 'Make & deliver',
      about: 'Fulfils demand: order capture, production and delivery, inventory and warehousing.' },
    { id: 'vendor', part: 'systems:station', at: [-1.05, 1.7], opt: { name: 'ERP VENDOR' }, label: 'ERP Vendor', sub: 'Delivery partner',
      about: 'The cloud-ERP provider and remote development team that builds and hosts the platform.' },
    { id: 'it', part: 'enterprise:rack', at: [1.05, 1.7], opt: { label: 'IT', sys: 'ERP', blade: 3 }, label: 'IT', sub: 'Information Technology',
      about: 'Runs the applications, infrastructure and data platform, including the ERP the enterprise depends on.' },
    { id: 'fin', part: 'taxline:balance', at: [3.1, 1.7], opt: { label: 'FI / CO' }, label: 'Finance', sub: 'Finance & Accounting',
      about: 'Keeps the books and the cash: accounting, close, AR/AP, tax and management reporting.' },
    { id: 'rev', part: 'taxline:slot', at: [5.2, 1.7], opt: { label: 'TAX', sign: 'FILINGS' }, label: 'Revenue Dept', sub: 'Tax authority',
      about: 'The tax authority the enterprise files VAT and withholding to: a compliance counterpart, not a supplier.' }
  ],
  tracks: [
    { id: 'units', kind: 'thread', via: ['strat', 'ops', 'vendor', 'it', 'fin', 'rev'] },
    { id: 'exec', kind: 'thread', via: ['coo', 'board'] },
    { id: 'toCoo', kind: 'arm', via: ['ops', 'coo'], opt: { side: -1 } },
    { id: 'toCorp', kind: 'arm', via: ['fin', 'corp'], opt: { side: 1 } },
    { id: 'toBoard', kind: 'arm', via: ['corp', 'board'], opt: { side: 1 } }
  ],
  scenarios: [
    {
      id: 'line', name: 'A reporting line',
      blurb: 'Pick Finance & Accounting and follow its reporting line to the top.',
      token: { part: 'badge', label: 'Finance', opt: { text: 'FIN', state: 'active' } },
      steps: [
        { at: 'fin', act: 'weigh', level: 1, code: [1, 3], say: 'Finance & Accounting keeps the books and the cash: accounting, close, AR/AP, tax.' },
        { at: 'corp', act: 'rise', level: 1, code: [4, 5], say: 'It reports to Corporate Services, the CFO: the enabling backbone.' },
        { at: 'board', act: 'rise', level: 3, code: [6, 7], set: { state: 'ok' }, say: 'Corporate Services reports to the Board & Executive, the top of the enterprise.' },
        { at: 'board', act: 'cascade', level: 3, code: [8, 8], say: 'The Board holds every unit accountable: A for strategy, investment and enterprise risk.' }
      ],
      code: { lang: 'text', title: 'Organization map · reporting line', lines: [
        'finance   Finance & Accounting     shared  FI / CO',
        '  raci    A: books & close · A: cash · R: statutory reporting',
        '  parent  corp',
        'corp      Corporate Services       shared  CFO / enabling lead',
        '  parent  board',
        'board     Board & Executive        gov     CEO office',
        '  parent  null',
        '  raci    A: strategy · A: investment · A: enterprise risk'
      ] },
      result: { title: 'Reporting line', head: ['Unit', 'Reports to', 'Decision rights'], rows: [
        ['Finance & Accounting', 'Corporate Services', 'A: books & close · A: cash'],
        ['Corporate Services', 'Board & Executive', 'A: enabling services · A: budget'],
        ['Board & Executive', 'none', 'A: strategy · A: investment']
      ], note: 'Click any unit on the map to light its reporting line, the units it oversees and its partners.' }
    },
    {
      id: 'coo', name: 'Five units under the COO',
      blurb: 'One executive, five core units, one accountability line to the board.',
      token: { part: 'badge', label: 'Operations', opt: { text: 'OPS', state: 'active' } },
      steps: [
        { at: 'ops', act: 'run', level: 2, code: [1, 3], say: 'Operations & Delivery fulfils demand: order capture, delivery, inventory and warehousing.' },
        { at: 'coo', act: 'floor4', level: 2, code: [4, 4], say: 'It reports to the Operations Executive, the COO.' },
        { at: 'coo', act: 'cascade', level: 2, code: [5, 9], say: 'The COO oversees five core units: sales, service, product, operations and procurement.' },
        { at: 'coo', act: 'floor3', level: 2, code: [6, 6], say: 'Each holds its own decision rights, such as A for on-time delivery or A for spend control.' },
        { at: 'board', act: 'floor3', level: 3, code: [10, 11], set: { state: 'ok' }, say: 'The COO reports to the Board: the accountability line for revenue and fulfilment.' }
      ],
      code: { lang: 'text', title: 'Organization map · core units', lines: [
        'operations   Operations & Delivery   core  Make & deliver',
        '  raci       A: on-time delivery · R: inventory accuracy',
        '             R: quality',
        '  parent     coo',
        'sales        Sales & Marketing       A: acquisition',
        'operations   Operations & Delivery   A: on-time delivery',
        'service      Customer Service        A: resolution SLA',
        'product      Product & Portfolio     A: portfolio',
        'procurement  Procurement             A: spend control',
        'coo          Operations Executive    core  COO',
        '  raci       A: revenue · A: fulfilment · A: service'
      ] },
      result: { title: 'Oversees · 5', head: ['Unit', 'Role', 'Decision right'], rows: [
        ['Sales & Marketing', 'Demand generation', 'A: acquisition'],
        ['Customer Service', 'Support & success', 'A: resolution SLA'],
        ['Product & Portfolio', 'Offering management', 'A: portfolio'],
        ['Operations & Delivery', 'Make & deliver', 'A: on-time delivery'],
        ['Procurement', 'Source & buy', 'A: spend control']
      ], note: 'The Operations Executive runs the market-facing and delivery units end to end.' }
    },
    {
      id: 'owner', name: 'An owner per capability',
      blurb: 'The capability map says what the business does; this map says who owns it.',
      token: { part: 'cube', label: 'Order Mgmt', opt: { state: 'open' } },
      steps: [
        { at: 'strat', act: 'fetch', level: 3, code: [1, 2], say: 'The Strategy & Architecture Office keeps the capability map. Take Order Management.' },
        { at: 'strat', act: 'relate1', level: 3, code: [3, 3], say: 'The organization map cross-maps each capability to the unit that owns it.' },
        { at: 'ops', act: 'run', level: 2, code: [4, 8], set: { state: 'linked' }, say: 'Owner: Operations & Delivery. It owns four capabilities and drives Order to Cash.' },
        { at: 'coo', act: 'floor4', level: 2, code: [9, 10], say: 'Its line runs up to the COO: who is accountable when the stream underperforms.' }
      ],
      code: { lang: 'text', title: 'Organization map · cross-map', lines: [
        'strategy     Strategy & Architecture Office   gov',
        '  raci       R: architecture models · A: change portfolio',
        'cross-map    unit -> capability ownership',
        'operations   Operations & Delivery',
        '  caps       Order Management',
        '             Operations & Delivery',
        '             Inventory & Asset Management',
        '             Supply Chain Management',
        '  streams    Order to Cash',
        '  parent     coo'
      ] },
      result: { title: 'Owned by Operations & Delivery', head: ['Capability', 'Owner', 'Stream'], rows: [
        ['Order Management', 'Operations & Delivery', 'Order to Cash'],
        ['Operations & Delivery', 'Operations & Delivery', 'Order to Cash'],
        ['Inventory & Asset Management', 'Operations & Delivery', 'Order to Cash'],
        ['Supply Chain Management', 'Operations & Delivery', 'Order to Cash']
      ], note: 'It assigns an owner to every capability and an accountability to every value stream.' }
    },
    {
      id: 'file', name: 'Partners along the line',
      blurb: 'A partner link is not a reporting line: from ERP vendor to tax authority.',
      token: { part: 'taxline:form', label: 'Filing' },
      steps: [
        { at: 'vendor', act: 'import', level: 0, code: [1, 2], say: 'The ERP / Technology Vendor partners IT, Finance and Operations.' },
        { at: 'it', act: 'write', level: 1, code: [3, 3], say: 'Information Technology runs the ERP the enterprise depends on.' },
        { at: 'fin', act: 'weigh', level: 1, code: [4, 6], say: 'Finance & Accounting keeps the books; its partners: the Bank and the Revenue Department.' },
        { at: 'rev', act: 'accept', level: 0, code: [7, 9], say: 'It files VAT and withholding to the Revenue Department: a counterpart, not a supplier.' }
      ],
      code: { lang: 'text', title: 'Organization map · partners', lines: [
        'erp_vendor  ERP / Technology Vendor   partner',
        '  partners  it · finance · operations',
        'it          Information Technology    A: systems availability',
        'finance     Finance & Accounting      shared',
        '  raci      A: books & close · A: cash · R: statutory reporting',
        '  partners  bank · revenue',
        'revenue     Revenue Department        partner  Tax authority',
        '  raci      A: tax rules · consumes: filings',
        '  partners  finance · risk'
      ] },
      result: { title: 'Partner links', head: ['Partner', 'Works with', 'Decision rights'], rows: [
        ['ERP / Technology Vendor', 'IT · Finance · Operations', 'R: development · R: hosting'],
        ['Bank', 'Finance · Risk', 'R: payment settlement'],
        ['Revenue Department', 'Finance · Risk', 'A: tax rules · consumes: filings']
      ], note: 'The Revenue Department is a compliance counterpart, not a supplier: it sets the rules, the enterprise files.' }
    },
    {
      id: 'platform', name: 'The ERP behind the units',
      blurb: 'The vendor builds and hosts the platform; IT runs it and reports to the CFO.',
      token: { part: 'badge', label: 'IT', opt: { text: 'IT', state: 'active' } },
      steps: [
        { at: 'vendor', act: 'import', level: 0, code: [1, 3], say: 'The ERP / Technology Vendor builds and hosts the platform, behind every go-live.' },
        { at: 'it', act: 'write', level: 1, code: [4, 6], say: 'Information Technology runs the applications and the ERP: A for systems availability.' },
        { at: 'it', act: 'read', level: 1, code: [7, 7], say: 'It holds R for the ERP roadmap; the vendor is consulted on it.' },
        { at: 'corp', act: 'floor3', level: 1, code: [8, 9], set: { state: 'ok' }, say: 'IT reports to Corporate Services, beside Finance, HR, Legal and Facilities.' }
      ],
      code: { lang: 'text', title: 'Organization map · platform', lines: [
        'erp_vendor  ERP / Technology Vendor   partner',
        '  raci      R: development · R: hosting · C: roadmap',
        '  partners  it · finance · operations',
        'it          Information Technology    shared  Systems & data',
        '  caps      Information Technology · Data & Analytics',
        '  raci      A: systems availability · A: data governance',
        '            R: ERP roadmap',
        '  parent    corp',
        'corp        oversees finance · hr · it · legal · facilities'
      ] },
      result: { title: 'Who does what on the platform', head: ['Party', 'Tier', 'Decision rights'], rows: [
        ['ERP / Technology Vendor', 'External partner', 'R: development · R: hosting · C: roadmap'],
        ['Information Technology', 'Shared service', 'A: systems availability · R: ERP roadmap'],
        ['Corporate Services', 'Shared service', 'A: enabling services · A: budget']
      ], note: 'The vendor is a partner, not a unit: it builds, IT is accountable.' }
    },
    {
      id: 'one', name: 'Concentration risk',
      blurb: 'The honest picture: one consultant holds Finance, Operations and IT.',
      token: { part: 'badge', label: 'One person', opt: { text: 'ONE', state: 'active' } },
      stream: { count: 0 },
      steps: [
        { at: 'ops', act: 'run', level: 2, code: [1, 2], say: 'One consultant holds the Operations accountability...' },
        { at: 'it', act: 'write', level: 1, code: [3, 3], say: '...the IT accountability...' },
        { at: 'fin', act: 'weigh', level: 1, code: [4, 5], say: '...and Finance, for a 3-branch, ~200-user enterprise, with an ERP vendor as partner.' },
        { at: 'corp', act: 'gap', level: 1, code: [6, 7], set: { state: 'open' }, say: 'Cross-mapped to the value streams, that concentration reads as a risk: amber.' }
      ],
      code: { lang: 'text', title: 'Organization map · concentration', lines: [
        'operations  A: on-time delivery    held by  one consultant',
        'it          A: systems availability  held by  one consultant',
        'finance     A: books & close      held by  one consultant',
        'enterprise  3-branch · ~200-user',
        'partner     ERP vendor (delivery)',
        'cross-map   value streams',
        'reading     concentration = risk'
      ] },
      result: { title: 'Accountabilities (concept)', head: ['Accountability', 'Held by', 'Read as'], rows: [
        ['Finance', 'one consultant', 'concentrated'],
        ['Operations', 'one consultant', 'concentrated'],
        ['IT', 'one consultant', 'concentrated']
      ], note: 'You cannot redesign spans, layers or decision rights until you can see who owns what today.' }
    }
  ]
});
