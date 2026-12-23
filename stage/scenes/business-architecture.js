/* Scenario stage · business-architecture.html · world "blueprint" + systems parts, movers kit.
   The hub page as a working model on a planning table: the strategy beacon at the
   left end, the core-four blueprints on the front row, the change and delivery side
   on the back row, the heat-map closing the loop back to strategy. Every count and
   term below is on the page (4 blueprints, 22 capabilities, 5 value streams,
   20 business units, 14 information concepts, the six-layer thread). */
CKStage.define('business-architecture', {
  world: ['blueprint', 'systems'],
  hub: 'strat',
  tags: 'BA',
  levels: ['Strategy', 'Blueprint', 'Initiative', 'Deliverable', 'Test'],
  camera: { yaw: 0.72, pitch: 0.6, fit: 1.08, phone: { yaw: 1.2, pitch: 0.74, fit: 1.05 } },
  stations: [
    { id: 'strat', part: 'beacon', at: [-5.6, 0], rot: -Math.PI / 2, opt: { label: 'STRATEGY' }, label: 'Strategy', sub: 'the direction',
      about: 'Business architecture connects strategy to execution. Every model on this table is there to serve the direction.' },
    { id: 'cap', part: 'block', at: [-3.3, 1.7], opt: { label: 'CAPABILITY', level: 3, priority: 5 }, label: 'Capability Map', sub: 'What · 22 capabilities',
      about: 'Stable, noun-based model of what the enterprise does, independent of process or org. A BIZBOK-aligned L1 to L3 model across four tiers.' },
    { id: 'val', part: 'gate', at: [-1.0, 1.7], opt: { label: 'VALUE', word: 'STAGE' }, label: 'Value Streams', sub: 'How · 5 streams',
      about: 'How value is delivered to a stakeholder, end to end, enabled by capabilities. Each stage is cross-mapped to the capabilities that enable it.' },
    { id: 'info', part: 'systems:vault', at: [1.3, 1.7], opt: { name: 'INFO MAP' }, label: 'Info Map', sub: 'With what · 14 concepts',
      about: 'The business information concepts the enterprise runs on: a business view, not a data model. 14 concepts across master, transactional and financial domains.' },
    { id: 'org', part: 'systems:board', at: [3.6, 1.7], opt: { name: 'ORG MAP', rows: 4, cols: 4 }, label: 'Org Map', sub: 'Who · 20 business units',
      about: 'Business units, partners and their relationships: who does the work. 20 units across governance, core, shared services and partners.' },
    { id: 'ini', part: 'crane', at: [3.6, -1.7], flip: true, opt: { label: 'INITIATIVE', level: 1 }, label: 'Initiative', sub: 'the change portfolio',
      about: 'Initiatives are aligned with strategy and planned against the capabilities they change. This is where the models meet the change portfolio.' },
    { id: 'del', part: 'systems:desk', at: [1.3, -1.7], flip: true, opt: { name: 'RICEFW' }, label: 'Deliverable', sub: 'RICEFW deliverable',
      about: 'The fifth layer of the golden thread: the RICEFW deliverable an initiative ships.' },
    { id: 'test', part: 'systems:bench', at: [-1.0, -1.7], flip: true, opt: { checks: 4, failAt: 3 }, label: 'Test', sub: 'the sixth layer',
      about: 'The last layer of the thread. Click any node in the Traceability Explorer to light its upstream ancestry and downstream descendants.' },
    { id: 'heat', part: 'heatmap', at: [-3.3, -1.7], flip: true, opt: { label: 'HEAT MAP' }, label: 'Heat-map', sub: 'maturity / priority',
      about: 'The Capability Map carries a maturity / priority heat-map: leaders see where to invest.' }
  ],
  tracks: [
    { id: 'core', kind: 'stream', via: ['cap', 'val', 'info', 'org'] },
    { id: 'turn', kind: 'gantry', via: ['org', 'ini'] },
    { id: 'deliver', kind: 'stream', via: ['ini', 'del', 'test', 'heat'] },
    { id: 'back', kind: 'arm', via: ['heat', 'strat', 'cap'] }
  ],
  scenarios: [
    {
      id: 'thread', name: 'Strategy to test',
      blurb: 'The golden thread: one goal traced through six layers, strategy to test.',
      token: { part: 'need', label: 'Goal', opt: { state: 'open' } },
      steps: [
        { at: 'strat', act: 'beam', level: 0, code: [1, 1], say: 'Strategy sets the direction. Every model on the table is drawn to serve it.' },
        { at: 'cap', act: 'assess', level: 1, code: [2, 2], say: 'Capability Map: the stable, noun-based model of what the enterprise does.' },
        { at: 'val', act: 'pass', level: 1, code: [3, 3], say: 'Value Streams: how value reaches a stakeholder, end to end, enabled by capabilities.' },
        { at: 'ini', act: 'build', level: 2, code: [4, 4], set: { state: 'approved' }, say: 'An initiative in the change portfolio is aligned with that strategy.' },
        { at: 'del', act: 'write', level: 3, code: [5, 5], say: 'The initiative ships a RICEFW deliverable.' },
        { at: 'test', act: 'test', level: 4, code: [6, 9], set: { state: 'delivered' }, say: 'A test closes the thread: six layers, from strategy to test.' }
      ],
      code: { lang: 'text', title: 'Traceability · the golden thread', lines: [
        'layer 1  strategy',
        'layer 2  capability          Capability Map',
        'layer 3  value stream        Value Streams',
        'layer 4  initiative          the change portfolio',
        'layer 5  RICEFW deliverable',
        'layer 6  test',
        '',
        'Click any node: its upstream ancestry and its',
        'downstream descendants light up.'
      ] },
      result: { title: 'The thread, six layers', head: ['Layer', 'What sits there'], rows: [
        ['1 · Strategy', 'the direction'],
        ['2 · Capability', 'Capability Map'],
        ['3 · Value stream', 'Value Streams'],
        ['4 · Initiative', 'change portfolio'],
        ['5 · Deliverable', 'RICEFW'],
        ['6 · Test', 'proves the deliverable']
      ], note: 'Strategy on one side, execution on the other. The bridge is business architecture.' }
    },
    {
      id: 'core4', name: 'The core-four blueprints',
      blurb: 'BIZBOK\'s four foundational blueprints: what, how, who and with what.',
      token: { part: 'value', label: 'Core-four', opt: { state: 'open' } },
      steps: [
        { at: 'strat', act: 'align', level: 0, code: [1, 1], say: 'BIZBOK organises the discipline around four foundational blueprints.' },
        { at: 'cap', act: 'rise4', level: 1, code: [2, 2], say: 'What: the Capability Map. 22 capabilities modelled.' },
        { at: 'val', act: 'check', level: 1, code: [3, 3], say: 'How: Value Streams. 5 streams, every stage enabled by capabilities.' },
        { at: 'info', act: 'store', level: 1, code: [5, 5], say: 'With what: the Information Map. 14 business information concepts.' },
        { at: 'org', act: 'add', level: 1, code: [4, 4], set: { state: 'delivered' }, say: 'Who: the Organization Map. 20 business units and their partners.' }
      ],
      code: { lang: 'text', title: 'BIZBOK · the core-four', lines: [
        'core-four   4 foundational blueprints',
        'What        Capability Map      22 capabilities',
        'How         Value Streams        5 value streams',
        'Who         Organization Map    20 business units',
        'With what   Information Map     14 information concepts',
        '',
        'Reading path: Capability Map > Value Streams >',
        'Information Map > Organization Map > Traceability >',
        'Operating Model > Glossary'
      ] },
      result: { title: 'Four blueprints', head: ['Question', 'Blueprint', 'Modelled'], rows: [
        ['What', 'Capability Map', '22 capabilities'],
        ['How', 'Value Streams', '5 streams'],
        ['Who', 'Organization Map', '20 units'],
        ['With what', 'Information Map', '14 concepts']
      ], note: 'Four models of one enterprise: what it does, how value flows, who does the work, with what.' }
    },
    {
      id: 'invest', name: 'Where to invest',
      blurb: 'The heat-map shows where to invest; the call is tied back to strategy.',
      token: { part: 'crate', label: 'Investment', opt: { state: 'open' } },
      camera: { at: ['heat', 'strat', 'cap', 'test'], yaw: 0.78, pitch: 0.5 },
      steps: [
        { at: 'heat', act: 'heat', level: 1, code: [1, 3], say: 'The Capability Map\'s heat-map: maturity and priority across four tiers.' },
        { at: 'heat', act: 'pick', level: 1, code: [4, 4], say: 'Click a capability to open its detail. Leaders see where to invest.' },
        { at: 'strat', act: 'beam', level: 0, code: [5, 6], set: { state: 'approved' }, say: 'The call is connected back to strategy.' },
        { at: 'cap', act: 'grow', level: 2, code: [7, 7], say: 'And to the change portfolio: work is planned against that capability.' }
      ],
      code: { lang: 'text', title: 'Business Capability Map', lines: [
        'Model    BIZBOK-aligned, L1 > L3',
        'Tiers    four',
        'Views    structure · maturity / priority heat-map',
        'Detail   click a capability: its sub-capabilities',
        'Leaders see what the business does, how value flows',
        'and where to invest, then connect those models',
        'to strategy and to the change portfolio.'
      ] },
      result: { title: 'From model to decision', head: ['Model', 'What it gives'], rows: [
        ['Heat-map', 'maturity / priority per capability'],
        ['Strategy', 'the direction the call must serve'],
        ['Change portfolio', 'the work planned against it']
      ], note: 'Where to invest is read off the model, then tied to strategy and the portfolio.' }
    },
    {
      id: 'orphan', name: 'Deliverable off the thread',
      blurb: 'Concept case: a deliverable that traces to no capability and no goal.',
      token: { part: 'crate', label: 'RICEFW item', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['del', 'test', 'heat', 'strat'], yaw: 0.78, pitch: 0.5 },
      steps: [
        { at: 'del', act: 'write', level: 3, code: [1, 1], say: 'A RICEFW deliverable is specified and built.' },
        { at: 'test', act: 'test', level: 4, code: [2, 2], say: 'Its test passes. The item works.' },
        { at: 'heat', act: 'gap', level: 1, code: [3, 4], set: { state: 'blocked' }, say: 'Traced upstream, it lands on no capability in the map.' },
        { at: 'strat', act: 'dark', level: 0, code: [5, 8], say: 'No capability, no strategy goal: the thread is broken. Red lamp.' }
      ],
      code: { lang: 'text', title: 'Traceability · upstream check (concept)', lines: [
        'node   RICEFW deliverable       found',
        'down   test                     found',
        'up     initiative               ?',
        'up     capability               none in the map',
        'up     strategy                 none',
        '',
        'Click any node to light its upstream ancestry',
        'and downstream descendants.'
      ] },
      result: { title: 'Upstream check', head: ['Layer', 'Found'], rows: [
        ['Test', 'yes'],
        ['RICEFW deliverable', 'yes'],
        ['Capability', 'no'],
        ['Strategy', 'no']
      ], note: 'Concept case. Business architecture exposes gaps and overlaps; untraced work is one of them.' }
    }
  ]
});
