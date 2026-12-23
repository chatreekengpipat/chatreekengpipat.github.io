/* Scenario stage · ba-glossary.html · world "enterprise" (planning table, glossary index drum,
   information vault, operating plates, traceability spools, system cabinet, organisation
   towers) with machines from "ledger" and "taxline", movers kit (one arm). A search console
   feeds the index drum; the card it finds goes on to a machine that shows the term at work:
   blueprints and techniques along the back, TOGAF, operating model and roles in front.
   Every term and definition is the page's own (the shared "ba" set); nothing is added.
   Illustrative reference model, not a client assessment. */
CKStage.define('ba-glossary', {
  world: ['enterprise', 'ledger', 'taxline'],
  hub: 'drum',
  tags: 'G',
  levels: ['Search', 'Index card', 'In use'],
  camera: { yaw: .5, pitch: .64, phone: { pitch: .7 } },
  stations: [
    { id: 'find', part: 'ledger:console', at: [-4.6, -1.7], opt: { name: 'SEARCH', rows: 4 }, label: 'Search', sub: 'Live search',
      about: 'Search live across term and definition, or filter by area: Frameworks, Blueprints, Techniques, Strategy, TOGAF, Roles, Concepts.' },
    { id: 'drum', part: 'enterprise:rolodex', at: [-2.3, -1.7], opt: { label: 'GLOSSARY' }, label: 'Glossary', sub: 'Term index',
      about: 'The working reference for the language of business architecture: each term with a plain-language definition.' },
    { id: 'maps', part: 'enterprise:vault', at: [0, -1.7], opt: { label: 'BLUEPRINT', cell: 3 }, label: 'Blueprints', sub: 'Core four',
      about: 'The core blueprints: capability, value stream, organisation and information. Relating two of them is cross-mapping.' },
    { id: 'gap', part: 'taxline:balance', at: [2.3, -1.7], opt: { label: 'GAP' }, label: 'Gap Analysis', sub: 'Current vs future',
      about: 'The difference between current and future state, which defines what must change.' },
    { id: 'smap', part: 'enterprise:spools', at: [4.6, -1.7], opt: { label: 'STRAT MAP', count: 4, tags: ['OBJ', 'CAP', 'INIT', 'OUT'], at: 2 }, label: 'Strategy Map', sub: 'Objective to outcome',
      about: 'A view linking objectives to the capabilities and initiatives that achieve them.' },
    { id: 'adm', part: 'taxline:dial', at: [-2.3, 1.7], opt: { label: 'ADM', periods: 10, period: 1 }, label: 'ADM', sub: 'TOGAF method',
      about: 'TOGAF\'s Architecture Development Method: the cycle from Preliminary and A Vision through the lettered phases.' },
    { id: 'bdat', part: 'enterprise:rack', at: [0, 1.7], opt: { label: 'BDAT', sys: 'DOMAINS', blade: 1 }, label: 'BDAT', sub: 'Four domains',
      about: 'The four TOGAF architecture domains: Business, Data, Application, Technology.' },
    { id: 'tom', part: 'enterprise:plates', at: [2.3, 1.7], opt: { label: 'TOM', tags: ['TECH', 'PROCESS', 'ORG'] }, label: 'TOM', sub: 'Operating model',
      about: 'How an enterprise is organised to deliver value. A TOM is the designed future model it is transforming toward.' },
    { id: 'roles', part: 'enterprise:towers', at: [4.6, 1.7], opt: { label: 'ROLES', floors: 3, floor: 1 }, label: 'Roles', sub: 'Three architects',
      about: 'Business, Enterprise and Solution Architect: who owns which part of the architecture.' }
  ],
  tracks: [
    { id: 'back', kind: 'thread', via: ['find', 'drum', 'maps', 'gap', 'smap'] },
    { id: 'cross', kind: 'arm', via: ['drum', 'adm'], opt: { side: -1 } },
    { id: 'front', kind: 'thread', via: ['adm', 'bdat', 'tom', 'roles'] }
  ],
  scenarios: [
    {
      id: 'vs', name: 'Look up: Value Stream',
      blurb: 'Type a term, pull its card, see the blueprint it names.',
      token: { part: 'card', label: 'Value Stream', opt: { state: 'open' } },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 1], say: 'Search live: type "value stream".' },
        { at: 'find', act: 'run', level: 0, code: [2, 2], say: 'Term and definition are both searched; the matches come back.' },
        { at: 'drum', act: 'seek', level: 1, code: [3, 4], set: { state: 'found' }, say: 'The card: an end-to-end sequence of stages that delivers value to a stakeholder.' },
        { at: 'maps', act: 'fetch', level: 2, code: [5, 5], say: 'A Blueprint, one of the core four with capability, organisation and information.' },
        { at: 'maps', act: 'relate1', level: 2, code: [6, 6], say: 'Each stage is enabled by capabilities. Relating the two maps is cross-mapping.' }
      ],
      code: { lang: 'text', title: 'Glossary · value stream', lines: [
        'q        value stream',
        'filter   all areas · term + definition',
        'term     Value Stream                     Blueprint',
        'def      end-to-end stages that deliver value to a stakeholder',
        'see      value-streams.html',
        'relates  Value Stream Stage · Value Item · Cross-Mapping'
      ] },
      result: { title: 'Related terms', head: ['Term', 'Area', 'Definition'], rows: [
        ['Value Stream', 'Blueprint', 'End-to-end stages that deliver value'],
        ['Value Stream Stage', 'Blueprint', 'A discrete step producing a value item'],
        ['Value Item', 'Blueprint', 'The unit of value a stakeholder receives'],
        ['Cross-Mapping', 'Technique', 'Relating two blueprints']
      ], note: 'Each entry carries a plain-language definition, and a link where the site models it.' }
    },
    {
      id: 'gap', name: 'Look up: Gap Analysis',
      blurb: 'Current state on one pan, future state on the other.',
      token: { part: 'card', label: 'Gap Analysis', opt: { state: 'open' } },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 1], say: 'Search live: type "gap".' },
        { at: 'find', act: 'run', level: 0, code: [2, 2], say: 'One technique comes back.' },
        { at: 'drum', act: 'seek', level: 1, code: [3, 4], set: { state: 'found' }, say: 'Gap Analysis: the difference between current and future state.' },
        { at: 'gap', act: 'tilt', level: 2, code: [5, 7], say: 'Current state against future state, the target: the gap defines what must change.' }
      ],
      code: { lang: 'text', title: 'Glossary · gap analysis', lines: [
        'q        gap',
        'filter   all areas · term + definition',
        'term     Gap Analysis                     Technique',
        'def      the difference between current and future state',
        'uses     Current State   the as-is, also the baseline',
        '         Future State    the to-be, also the target state',
        'then     Roadmap         initiatives, current to future'
      ] },
      result: { title: 'Technique chain', head: ['Term', 'Area', 'Definition'], rows: [
        ['Current State', 'Technique', 'The as-is architecture, the baseline'],
        ['Future State', 'Technique', 'The to-be architecture, the target'],
        ['Gap Analysis', 'Technique', 'The difference, which defines what must change'],
        ['Roadmap', 'Technique', 'Initiatives that move current to future']
      ], note: 'Four techniques that read as one sentence: as-is, to-be, the gap, the road.' }
    },
    {
      id: 'smap', name: 'Look up: Strategy Map',
      blurb: 'Objective, capability, initiative, outcome: one thread.',
      token: { part: 'card', label: 'Strategy Map', opt: { state: 'open' } },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 1], say: 'Filter by Strategy, then search "map".' },
        { at: 'find', act: 'run', level: 0, code: [2, 2], say: 'The Strategy Map entry comes back.' },
        { at: 'drum', act: 'seek', level: 1, code: [3, 4], set: { state: 'found' }, say: 'A view linking objectives to the capabilities and initiatives that achieve them.' },
        { at: 'smap', act: 'draw', level: 2, code: [5, 8], say: 'Objective, capability, initiative, business outcome: drawn as one thread.' }
      ],
      code: { lang: 'text', title: 'Glossary · strategy map', lines: [
        'q        map  · filter Strategy',
        'filter   strat',
        'term     Strategy Map                     Strategy',
        'def      links objectives to capabilities and initiatives',
        'OBJ      Objective         a measurable goal',
        'CAP      Business Capability  what a business does',
        'INIT     Initiative        changes capabilities for an outcome',
        'OUT      Business Outcome  the measurable result'
      ] },
      result: { title: 'On the thread', head: ['Tag', 'Term', 'Definition'], rows: [
        ['OBJ', 'Objective', 'A measurable goal'],
        ['CAP', 'Business Capability', 'What a business does'],
        ['INIT', 'Initiative', 'Changes capabilities for an outcome'],
        ['OUT', 'Business Outcome', 'The measurable result']
      ], note: 'Strategy terms are defined so each one points at the next.' }
    },
    {
      id: 'adm', name: 'TOGAF: ADM to BDAT',
      blurb: 'The ADM cycle turns to Phase B, where business architecture is built.',
      token: { part: 'card', label: 'Phase B', opt: { state: 'open' } },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 1], say: 'Filter by TOGAF and search "phase".' },
        { at: 'find', act: 'run', level: 0, code: [2, 2], say: 'Phase B, Architecture Vision, Requirements Management and Architecture Governance match.' },
        { at: 'drum', act: 'seek', level: 1, code: [3, 3], set: { state: 'found' }, say: 'Phase B: the Business Architecture phase of the TOGAF ADM.' },
        { at: 'adm', act: 'advance', level: 2, code: [4, 4], say: 'The ADM cycle: Preliminary, then A Vision...' },
        { at: 'adm', act: 'advance', level: 2, code: [5, 5], say: '...then B Business: capability, value, organisation and information views.' },
        { at: 'bdat', act: 'read1', level: 2, code: [6, 6], say: 'B is the first of the four domains: Business, Data, Application, Technology.' }
      ],
      code: { lang: 'text', title: 'Glossary · TOGAF', lines: [
        'q        phase · filter TOGAF',
        'hits     Phase B · Vision (A) · Governance (G) · Requirements',
        'term     Phase B                          TOGAF',
        'ADM      Preliminary',
        '         A Vision  ->  B Business  ->  C Information Systems ...',
        'BDAT     Business · Data · Application · Technology'
      ] },
      result: { title: 'TOGAF terms', head: ['Term', 'Area', 'Definition'], rows: [
        ['ADM', 'Framework', 'TOGAF\'s Architecture Development Method'],
        ['Architecture Vision', 'TOGAF', 'Phase A, scopes the work'],
        ['Phase B', 'TOGAF', 'The Business Architecture phase'],
        ['BDAT', 'TOGAF', 'Business, Data, Application, Technology']
      ], note: 'In TOGAF, business architecture is delivered in Phase B of the ADM.' }
    },
    {
      id: 'tom', name: 'Operating model and roles',
      blurb: 'From TOM to the three architects who own the blueprints.',
      token: { part: 'card', label: 'TOM', opt: { state: 'open' } },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 1], say: 'Search live: type "operating model".' },
        { at: 'find', act: 'run', level: 0, code: [2, 2], say: 'Four come back: Operating Model, TOM, Operating Model (MIT) and the canvas.' },
        { at: 'drum', act: 'seek', level: 1, code: [3, 3], set: { state: 'found' }, say: 'TOM: the designed future operating model an organisation is transforming toward.' },
        { at: 'tom', act: 'stack', level: 2, code: [4, 5], say: 'An operating model: processes, structure, information, technology, partners, locations.' },
        { at: 'roles', act: 'floor1', level: 2, code: [6, 6], say: 'A Business Architect owns the business blueprints and connects strategy to execution.' },
        { at: 'roles', act: 'rise', level: 2, code: [7, 8], say: 'Above: the Enterprise Architect, all domains; the Solution Architect, one solution.' }
      ],
      code: { lang: 'text', title: 'Glossary · operating model', lines: [
        'q        operating model',
        'hits     Operating Model · TOM · Operating Model (MIT) · Canvas',
        'term     Target Operating Model (TOM)     Concept',
        'def      Operating Model: processes, structure, information,',
        '         technology, partners, locations and governance',
        'role     Business Architect     owns the business blueprints',
        'role     Enterprise Architect   all domains, B · D · A · T',
        'role     Solution Architect     one solution or initiative'
      ] },
      result: { title: 'Roles', head: ['Role', 'Owns', 'Scope'], rows: [
        ['Business Architect', 'The business blueprints', 'Strategy to execution'],
        ['Enterprise Architect', 'The architecture', 'Business, data, application, technology'],
        ['Solution Architect', 'A solution design', 'One solution or initiative']
      ], note: 'See the operating model page for how a TOM is designed.' }
    },
    {
      id: 'miss', name: 'No entry matches',
      blurb: 'A term outside the set: the search says so instead of guessing.',
      token: { part: 'card', label: 'Unknown', opt: { state: 'open' } },
      stream: { count: 0 },
      steps: [
        { at: 'find', act: 'type', level: 0, code: [1, 2], say: 'Filter by Roles, then search "strategy map".' },
        { at: 'find', act: 'empty', level: 0, code: [3, 3], say: 'No entry matches: Strategy Map is filed under Strategy, not Roles.' },
        { at: 'drum', act: 'miss', level: 1, code: [4, 4], set: { state: 'error' }, say: 'The drum turns a full turn and finds no card under the pointer: amber.' },
        { at: 'drum', act: 'rest', level: 1, code: [5, 5], say: 'The page\'s advice: try a shorter term or clear the filter.' }
      ],
      code: { lang: 'text', title: 'Glossary · no match', lines: [
        'q        strategy map',
        'filter   role',
        'rows     0',
        'message  No entry matches',
        'hint     Try a shorter term or clear the filter.'
      ] },
      result: { title: 'Search', head: ['Search', 'Filter', 'Entries'], rows: [
        ['strategy map', 'Roles', '0'],
        ['strategy map', 'All', '1']
      ], note: 'A miss is shown as a miss; clearing the filter brings the entry back.' }
    }
  ]
});
