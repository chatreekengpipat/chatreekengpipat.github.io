/* Scenario stage · operating-model.html · world "blueprint" + systems parts, movers kit.
   The Target Operating Model as a planning table: strategy at the left end, the
   capabilities that matter most, then the seven dimensions of the page in order
   (Process, Organisation, Information, Technology, Partners & Sourcing, Locations,
   Governance & Performance). Design questions, current and future states and
   levers are the page's; the shifts are illustrative, as the page says. */
CKStage.define('operating-model', {
  world: ['blueprint', 'systems'],
  hub: 'strat',
  tags: 'OM',
  levels: ['Strategy', 'Capability', 'Dimension', 'Governance'],
  camera: { yaw: 0.72, pitch: 0.6, fit: 1.08, phone: { yaw: 1.2, pitch: 0.74, fit: 1.05 } },
  stations: [
    { id: 'strat', part: 'beacon', at: [-5.6, 0], rot: -Math.PI / 2, opt: { label: 'STRATEGY' }, label: 'Strategy', sub: 'sets direction',
      about: 'Strategy sets direction. The operating model says how the enterprise is organised to run its capabilities toward it.' },
    { id: 'cap', part: 'block', at: [-3.3, 1.7], opt: { label: 'CAPABILITY', level: 3, priority: 3 }, label: 'Capabilities', sub: 'the ones that matter most',
      about: 'A TOM takes the capabilities that matter most and decides how they will be delivered.' },
    { id: 'proc', part: 'gate', at: [-1.0, 1.7], opt: { label: 'PROCESS', word: 'PROCESS' }, label: '1 Process', sub: 'siloed > value-stream aligned',
      about: 'How is work performed end to end, and where is it standardised vs differentiated? Levers: process ownership, standardisation, automation.' },
    { id: 'org', part: 'systems:board', at: [1.3, 1.7], opt: { name: 'ORGANISATION', rows: 4, cols: 4 }, label: '2 Organisation', sub: 'function > capability-aligned',
      about: 'How are people structured, and who owns which capability and decision? Levers: structure, roles, spans & layers, accountability.' },
    { id: 'info', part: 'systems:vault', at: [3.6, 1.7], opt: { name: 'INFORMATION' }, label: '3 Information', sub: 'fragmented > single source',
      about: 'What information does the model run on, and is it trusted and shared? Levers: information model, data governance, master data.' },
    { id: 'tech', part: 'systems:tower', at: [3.6, -1.7], flip: true, opt: { name: 'TECHNOLOGY' }, label: '4 Technology', sub: 'point tools > integrated',
      about: 'Which applications and platforms enable the capabilities, and how integrated? Levers: application landscape, integration, platform strategy.' },
    { id: 'part', part: 'systems:gateway', at: [1.3, -1.7], flip: true, opt: { name: 'PARTNERS' }, label: '5 Partners', sub: 'ad-hoc > managed ecosystem',
      about: 'Partners & Sourcing: what is done in-house vs by partners, and how are they managed? Levers: sourcing strategy, partner management, service model.' },
    { id: 'loc', part: 'crane', at: [-1.0, -1.7], flip: true, opt: { label: 'LOCATIONS', level: 1 }, label: '6 Locations', sub: 'dispersed > right-shored',
      about: 'Where is work done: centralised, shared services, offshore, or at the edge? Levers: footprint, shared services, onshore / offshore mix.' },
    { id: 'gov', part: 'gauge', at: [-3.3, -1.7], flip: true, opt: { label: 'GOVERNANCE', face: 'KPI' }, label: '7 Governance', sub: 'reactive > clear KPIs',
      about: 'Governance & Performance: how are decisions made and performance measured against strategy? Levers: decision rights, KPIs & metrics, investment governance.' }
  ],
  tracks: [
    { id: 'front', kind: 'stream', via: ['cap', 'proc', 'org', 'info'] },
    { id: 'turn', kind: 'gantry', via: ['info', 'tech'] },
    { id: 'back', kind: 'stream', via: ['tech', 'part', 'loc', 'gov'] },
    { id: 'loop', kind: 'arm', via: ['gov', 'strat', 'cap'] }
  ],
  scenarios: [
    {
      id: 'whole', name: 'Seven dimensions together',
      blurb: 'A TOM designs the future across seven dimensions, changed together.',
      token: { part: 'crate', label: 'TOM', opt: { state: 'open' } },
      steps: [
        { at: 'cap', act: 'assess', level: 1, code: [1, 2], say: 'A TOM takes the capabilities that matter most and decides how they are delivered.' },
        { at: 'proc', act: 'pass', level: 2, code: [4, 6], say: 'Process: siloed, function-owned processes become value-stream aligned.' },
        { at: 'org', act: 'add', level: 2, code: [7, 9], say: 'Organisation: from function and hierarchy to capability-aligned, clear accountability.' },
        { at: 'info', act: 'store', level: 2, code: [10, 12], say: 'Information: fragmented, duplicated data becomes one trusted, governed source.' },
        { at: 'tech', act: 'process', level: 2, code: [13, 15], say: 'Technology: point solutions and manual hand-offs become an integrated platform.' },
        { at: 'part', act: 'map', level: 2, code: [16, 18], say: 'Partners & Sourcing: ad-hoc outsourcing becomes deliberate build, buy or partner.' },
        { at: 'loc', act: 'build', level: 2, code: [19, 21], say: 'Locations: from dispersed to right-shored, shared services plus local delivery.' },
        { at: 'gov', act: 'measure', level: 3, code: [22, 24], set: { state: 'approved' }, say: 'Governance & Performance: capability-based planning and clear KPIs.' }
      ],
      code: { lang: 'text', title: 'Target Operating Model · current > future', lines: [
        'TOM   7 dimensions · process > governance',
        'view  current > future shift per dimension',
        '',
        '1 Process',
        '  Siloed, function-owned processes',
        '  > Value-stream aligned, standardised where it should be',
        '2 Organisation',
        '  Structured by function / hierarchy',
        '  > Capability-aligned, clear accountability',
        '3 Information',
        '  Fragmented, duplicated data',
        '  > Single trusted source, governed & shared',
        '4 Technology',
        '  Point solutions, manual hand-offs',
        '  > Integrated platform, real-time flows',
        '5 Partners & Sourcing',
        '  Ad-hoc outsourcing',
        '  > Deliberate build/buy/partner, managed ecosystem',
        '6 Locations',
        '  Dispersed, inconsistent',
        '  > Right-shored: shared services + local delivery',
        '7 Governance & Performance',
        '  Reactive, unclear ownership',
        '  > Capability-based planning, clear KPIs'
      ] },
      result: { title: 'Seven shifts', head: ['Dimension', 'Future state'], rows: [
        ['Process', 'value-stream aligned'],
        ['Organisation', 'capability-aligned'],
        ['Information', 'single trusted source'],
        ['Technology', 'integrated platform'],
        ['Sourcing, Locations', 'managed, right-shored'],
        ['Governance', 'clear KPIs']
      ], note: 'Illustrative shifts. Designing across one set of dimensions keeps the answer coherent.' }
    },
    {
      id: 'ops', name: 'Process and organisation',
      blurb: 'How work is performed, and who owns which capability and decision.',
      token: { part: 'need', label: 'Design', opt: { state: 'open' } },
      camera: { at: ['cap', 'proc', 'org', 'info'], yaw: 0.5, pitch: 0.5 },
      steps: [
        { at: 'proc', act: 'check', level: 2, code: [1, 2], say: 'Design question: how is work performed end to end, standardised or differentiated?' },
        { at: 'proc', act: 'pass', level: 2, code: [3, 5], say: 'Current: siloed and function-owned. Future: value-stream aligned.' },
        { at: 'org', act: 'add', level: 2, code: [7, 8], say: 'Organisation: how are people structured, and who owns which decision?' },
        { at: 'org', act: 'move', level: 2, code: [9, 10], say: 'Current: structured by function and hierarchy. The card moves to capability-aligned.' },
        { at: 'org', act: 'done', level: 2, code: [11, 11], set: { state: 'approved' }, say: 'Clear accountability. Levers: structure, roles, spans & layers, accountability.' }
      ],
      code: { lang: 'text', title: 'Dimensions 1 and 2', lines: [
        '1 Process',
        '  How is work performed end to end, and where is it',
        '  standardised vs differentiated?',
        '  current  Siloed, function-owned processes',
        '  future   Value-stream aligned, standardised where it should be',
        '  levers   Process ownership · Standardisation · Automation',
        '2 Organisation',
        '  How are people structured, and who owns which',
        '  capability and decision?',
        '  current  Structured by function / hierarchy',
        '  future   Capability-aligned, clear accountability',
        '  levers   Structure · Roles · Spans & layers · Accountability'
      ] },
      result: { title: 'Two dimensions', head: ['Dimension', 'Current', 'Future'], rows: [
        ['Process', 'siloed, function-owned', 'value-stream aligned'],
        ['Organisation', 'function / hierarchy', 'capability-aligned']
      ], note: 'Illustrative shift. The design question is the real method.' }
    },
    {
      id: 'run', name: 'Information and technology',
      blurb: 'What the model runs on, and the platforms that enable the capabilities.',
      token: { part: 'value', label: 'Data', opt: { state: 'open' } },
      steps: [
        { at: 'info', act: 'store', level: 2, code: [1, 4], say: 'Information: what does the model run on? Today, fragmented and duplicated data.' },
        { at: 'info', act: 'fetch', level: 2, code: [5, 6], say: 'Future: a single trusted source, governed and shared. Levers include master data.' },
        { at: 'tech', act: 'receive', level: 2, code: [8, 10], say: 'Technology: which platforms enable the capabilities? Today, point solutions.' },
        { at: 'tech', act: 'send', level: 2, code: [11, 13], set: { state: 'approved' }, say: 'Future: an integrated platform with real-time flows, no manual hand-offs.' }
      ],
      code: { lang: 'text', title: 'Dimensions 3 and 4', lines: [
        '3 Information',
        '  What information does the model run on,',
        '  and is it trusted and shared?',
        '  current  Fragmented, duplicated data',
        '  future   Single trusted source, governed & shared',
        '  levers   Information model · Data governance · Master data',
        '',
        '4 Technology',
        '  Which applications and platforms enable the capabilities?',
        '  current  Point solutions, manual hand-offs',
        '  future   Integrated platform, real-time flows',
        '  levers   Application landscape · Integration ·',
        '           Platform strategy'
      ] },
      result: { title: 'Two dimensions', head: ['Dimension', 'Current', 'Future'], rows: [
        ['Information', 'fragmented, duplicated', 'single trusted source'],
        ['Technology', 'point solutions', 'integrated, real-time']
      ], note: 'Illustrative shift. The design question is the real method.' }
    },
    {
      id: 'source', name: 'Sourcing, locations, KPIs',
      blurb: 'Who does the work, where it is done, and how it is held to strategy.',
      token: { part: 'crate', label: 'Delivery', opt: { state: 'open' } },
      steps: [
        { at: 'part', act: 'map', level: 2, code: [1, 3], say: 'Partners & Sourcing: ad-hoc outsourcing becomes deliberate build, buy or partner.' },
        { at: 'loc', act: 'build', level: 2, code: [5, 7], say: 'Locations: dispersed today; right-shored as shared services plus local delivery.' },
        { at: 'gov', act: 'measure', level: 3, code: [9, 11], say: 'Governance & Performance: decisions made and performance measured on clear KPIs.' },
        { at: 'strat', act: 'align', level: 0, code: [12, 13], set: { state: 'approved' }, say: 'Measured against strategy: the model and the direction line up.' }
      ],
      code: { lang: 'text', title: 'Dimensions 5, 6 and 7', lines: [
        '5 Partners & Sourcing',
        '  current  Ad-hoc outsourcing',
        '  future   Deliberate build/buy/partner, managed ecosystem',
        '',
        '6 Locations',
        '  current  Dispersed, inconsistent',
        '  future   Right-shored: shared services + local delivery',
        '',
        '7 Governance & Performance',
        '  current  Reactive, unclear ownership',
        '  future   Capability-based planning, clear KPIs',
        '  levers   Decision rights · KPIs & metrics ·',
        '           Investment governance'
      ] },
      result: { title: 'Three dimensions', head: ['Dimension', 'Future state'], rows: [
        ['Partners & Sourcing', 'managed ecosystem'],
        ['Locations', 'shared services + local'],
        ['Governance & Performance', 'clear KPIs']
      ], note: 'Illustrative shift. Governance closes the loop back to strategy.' }
    },
    {
      id: 'piece', name: 'One piece at a time',
      blurb: 'Concept case: technology changes alone and the rest of the model stays.',
      token: { part: 'crate', label: 'TOM', opt: { state: 'open' } },
      stream: { count: 0 },
      steps: [
        { at: 'tech', act: 'process', level: 2, code: [1, 2], say: 'Concept case: only Technology changes. An integrated platform goes in.' },
        { at: 'gov', act: 'low', level: 3, code: [3, 4], say: 'Decisions stay reactive, ownership unclear: the KPI needle falls.' },
        { at: 'strat', act: 'dark', level: 0, code: [5, 5], say: 'The model no longer lines up with strategy: the beacon goes dark.' },
        { at: 'proc', act: 'hold', level: 2, code: [6, 8], set: { state: 'blocked' }, say: 'Processes stay siloed and function-owned: the line stops at the gate.' }
      ],
      code: { lang: 'text', title: 'Changed alone (concept)', lines: [
        'changed    4 Technology        integrated platform',
        '',
        'unchanged  7 Governance        reactive, unclear ownership',
        '                               KPIs off track (concept)',
        'drift      strategy            not lined up',
        'unchanged  1 Process           siloed, function-owned',
        '',
        'A transformation changes the whole model together,',
        'not one piece at a time.'
      ] },
      result: { title: 'One dimension moved', head: ['Dimension', 'State'], rows: [
        ['Technology', 'future'],
        ['Governance & Performance', 'current'],
        ['Process', 'current'],
        ['Four others', 'current']
      ], note: 'Concept case. Designing across all dimensions keeps the model coherent.' }
    }
  ]
});
