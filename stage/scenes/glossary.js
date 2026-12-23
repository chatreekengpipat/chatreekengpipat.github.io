/* Scenario stage · glossary.html · world "library" (+ ledger console, cabinet and table), movers kit.
   The glossary tool as a reading room: the dataset vault feeds the search console, the area cabinet
   (twelve drawers, twelve areas) and the A to Z drum; a mobile robot takes the term to the term press,
   which prints its card; the card's link gate leads to the pages and to the table row behind a term.
   Every term, count and message below is on the page or in the dataset the page renders. */
CKStage.define('glossary', {
  world: ['library', 'ledger'],
  hub: 'query',
  tags: 'G',
  levels: ['Source', 'Search', 'Area', 'Card', 'Link'],
  camera: { yaw: 0.6, pitch: 0.54, fit: 1.15, phone: { yaw: 1.05, pitch: 0.72, fit: 1.1 } },
  stations: [
    { id: 'src', part: 'datavault', at: [-3.6, 1.6], opt: { label: 'SAP SET', tag: 'SAP', layer: 1 }, label: 'sets.sap', sub: 'data/knowledge.js',
      about: 'The entries come from the shared canonical dataset. Edit terms there, not here.' },
    { id: 'query', part: 'ledger:console', at: [-1.2, 1.6], opt: { name: 'SEARCH', rows: 3 }, label: 'Search', sub: 'T-code, table or concept',
      about: 'Search live: term and definition, case-insensitive, each match highlighted. The query goes into ?q=.' },
    { id: 'area', part: 'ledger:cabinet', at: [1.2, 1.6], opt: { name: 'AREAS', drawer: 5, drawer2: 6 }, label: 'Areas', sub: 'All + 12 areas',
      about: 'Filter by area: Config, Postings, Reporting, Master data, Tax & WHT, Tables, Account keys and more.' },
    { id: 'index', part: 'indexer', at: [3.6, 1.6], opt: { label: 'A TO Z', letter: 'O', letter2: 'B' }, label: 'Entries', sub: '149 entries',
      about: 'Each entry: the term, its area tag and a plain-language definition.' },
    { id: 'card', part: 'termpress', at: [3.6, -1.6], flip: true, opt: { label: 'CARD', head: 'OB40' }, label: 'Card', sub: 'term · area · definition',
      about: 'The card the grid shows: term, area tag, definition, and a link where one exists.' },
    { id: 'link', part: 'api', at: [1.2, -1.6], flip: true, opt: { label: 'LINK' }, label: 'Link', sub: '16 entries carry one',
      about: 'Some entries link to the page where the term is used: the FI Tax scope, the simulator, the register.' },
    { id: 'pages', part: 'shelf', at: [-1.2, -1.6], flip: true, opt: { label: 'PAGES', tags: ['SCOPE', 'DOC', 'FD'], row: 1 }, label: 'Pages', sub: 'where the term is used',
      about: 'The pages the links lead to: the FI Tax scope, the FI Document Simulator, a worked FD.' },
    { id: 'row', part: 'ledger:table', at: [-3.6, -1.6], flip: true, opt: { name: 'BSET', rows: 4, row: 2 }, label: 'BSET', sub: 'the tax lines',
      about: 'BSET: one row per tax code per document, base and tax in every currency. The VAT return reads it.' }
  ],
  tracks: [
    { id: 'look', kind: 'path', via: ['src', 'query', 'area', 'index'] },
    { id: 'turn', kind: 'amr', via: ['index', 'card'] },
    { id: 'follow', kind: 'rail', via: ['card', 'link', 'pages', 'row'] }
  ],
  scenarios: [
    {
      id: 'search', name: 'Search a T-code',
      blurb: 'Type OB40: the search reads every term and definition, live.',
      token: { part: 'card', label: 'OB40', opt: { state: 'draft' } },
      steps: [
        { at: 'query', act: 'type', level: 1, code: [1, 2], say: 'Type OB40: the search reads term and definition, case-insensitive.' },
        { at: 'query', act: 'run', level: 1, code: [3, 4], say: '3 of 149 entries: OB40, MWS / VST and T030K, each match highlighted.' },
        { at: 'index', act: 'seek', level: 2, code: [5, 5], say: 'OB40 sits in Config: tax account determination.' },
        { at: 'card', act: 'print', level: 3, code: [5, 6], set: { state: 'defined' }, say: 'Its card: map each tax transaction key to the GL account it posts to.' },
        { at: 'link', act: 'pass', level: 4, code: [7, 7], set: { state: 'linked' }, say: 'The card links on: FI Tax scope.' },
        { at: 'pages', act: 'pull1', level: 4, code: [7, 7], say: 'The scope page opens where the term is used in the role.' }
      ],
      code: { lang: 'text', title: 'Search · glossary.html?q=OB40', lines: [
        'search   OB40',
        'reads    term + definition, case-insensitive',
        'count    3 of 149 entries · matching "OB40"',
        'hits     OB40 · MWS / VST · T030K',
        'OB40     Config  Tax account determination',
        '         map each tax transaction key to its GL account',
        'link     FI Tax scope -> fi-tax-consultant-scope.html'
      ] },
      result: { title: 'Three hits', head: ['Entry', 'Area', 'Why it matches'], rows: [
        ['OB40', 'Config', 'the term itself'],
        ['MWS / VST', 'Tax/WHT', 'named in the definition'],
        ['T030K', 'Table', 'maintained in OB40']
      ], note: 'The query goes into the address as ?q=, so a search is a link you can share.' }
    },
    {
      id: 'area', name: 'Filter by area',
      blurb: 'Thirteen buttons above the grid: All, then twelve areas of the vocabulary.',
      token: { part: 'card', label: 'Area chip', opt: { state: 'draft' } },
      camera: { at: ['query', 'area', 'index'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'area', act: 'seek', level: 2, code: [1, 3], say: 'Thirteen buttons: All, then twelve areas.' },
        { at: 'area', act: 'open', level: 2, code: [4, 4], set: { state: 'defined' }, say: 'Tax & WHT: 16 of 149 entries.' },
        { at: 'area', act: 'seek2', level: 2, code: [5, 5], say: 'Tables: 22 entries, ACDOCA and BSET among them.' },
        { at: 'area', act: 'open2', level: 2, code: [5, 5], say: 'The counter names the area: 22 of 149 entries, Table.' },
        { at: 'index', act: 'file', level: 3, code: [6, 6], set: { state: 'linked' }, say: 'Search and area combine: a term inside one area.' }
      ],
      code: { lang: 'text', title: 'Areas · sets.sap', lines: [
        'All            149',
        'Config 16  Postings 13  Reporting 13  Master data 4',
        'Tax/WHT 16  Table 22  Acct key 10  Field 10',
        'Tax & WHT  ->  16 of 149 entries · Tax/WHT',
        'Tables     ->  22 of 149 entries · Table',
        'Lifecycle 10  Migration 3  Integration 7  Concept 25'
      ] },
      result: { title: 'Twelve areas', head: ['Area', 'Entries'], rows: [
        ['Concepts', '25'],
        ['Tables', '22'],
        ['Config · Tax & WHT', '16 each'],
        ['Postings · Reporting', '13 each'],
        ['Account keys · Fields · Lifecycle', '10 each'],
        ['Integration · Master data · Migration', '7 · 4 · 3']
      ], note: 'Counts are read from the dataset, not typed: 149 entries across twelve areas.' }
    },
    {
      id: 'tables', name: 'From a term to its row',
      blurb: 'Search BSET, read its card, follow the link to the row it describes.',
      token: { part: 'card', label: 'BSET', opt: { state: 'draft' } },
      steps: [
        { at: 'query', act: 'type', level: 1, code: [1, 1], say: 'Search BSET.' },
        { at: 'query', act: 'run', level: 1, code: [2, 2], say: '4 of 149 entries mention it: BSET, FWBAS / FWSTE, NVV and the leading ledger.' },
        { at: 'index', act: 'seek2', level: 2, code: [3, 4], say: 'BSET sits in Tables: the tax lines.' },
        { at: 'card', act: 'print', level: 3, code: [3, 5], set: { state: 'defined' }, say: 'One row per tax code per document, not per line item.' },
        { at: 'link', act: 'pass', level: 4, code: [6, 6], set: { state: 'linked' }, say: 'Its link: See a BSET row, in the FI Document Simulator.' },
        { at: 'row', act: 'read', level: 4, code: [5, 6], say: 'Base and tax in every currency: this is what the VAT return reads.' }
      ],
      code: { lang: 'text', title: 'BSET · Tables', lines: [
        'search   BSET  ->  4 of 149 entries',
        'hits     BSET · FWBAS / FWSTE · NVV · Leading ledger (0L)',
        'BSET     Table  The tax lines',
        '         one row per tax code per document',
        '         base and tax in every currency',
        'link     See a BSET row -> fi-document-simulator.html'
      ] },
      result: { title: 'Term to row', head: ['Step', 'Where'], rows: [
        ['Search BSET', 'glossary.html?q=BSET'],
        ['Read the card', 'Tables · the tax lines'],
        ['See a BSET row', 'fi-document-simulator.html']
      ], note: 'The definition says what the table holds; the link shows a row of it.' }
    },
    {
      id: 'source', name: 'One dataset underneath',
      blurb: 'The glossary keeps no copy: its entries come from data/knowledge.js.',
      token: { part: 'dataset', label: 'sets.sap', opt: { state: 'live' } },
      camera: { at: ['src', 'query', 'area'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'src', act: 'read1', level: 0, code: [1, 2], say: 'The entries come from the shared dataset: data/knowledge.js, sets.sap.' },
        { at: 'query', act: 'type', level: 1, code: [3, 3], say: 'Edit terms there, not here: three pages read the same file.' },
        { at: 'query', act: 'run', level: 1, code: [4, 4], say: 'With no search, the grid shows all 149 entries.' },
        { at: 'area', act: 'seek', level: 2, code: [5, 5], set: { state: 'live' }, say: 'The area names come from the same file: one cats lookup.' }
      ],
      code: { lang: 'text', title: 'glossary.html · where the entries come from', lines: [
        'source   window.CK_KNOWLEDGE.sets.sap',
        '         data/knowledge.js, the shared canonical dataset',
        'readers  glossary · ba-glossary · knowledge-data',
        'grid     149 of 149 entries',
        'areas    sets.sap.cats  (12)'
      ] },
      result: { title: 'No second copy', head: ['Read from the file', 'Used for'], rows: [
        ['entries', 'the grid and the count'],
        ['cats', 'the area tag on each card'],
        ['length', 'the 149 in the hero']
      ], note: 'Edit a term once in data/knowledge.js and the glossary shows the change.' }
    },
    {
      id: 'nomatch', name: 'No entry matches',
      blurb: 'A typo finds nothing: the page says so and suggests a shorter term.',
      token: { part: 'card', label: 'dunnning', opt: { state: 'draft' } },
      stream: { count: 0 },
      camera: { at: ['src', 'query', 'area'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'query', act: 'type', level: 1, code: [1, 1], say: 'A typo: dunnning.' },
        { at: 'query', act: 'empty', level: 1, code: [2, 4], set: { state: 'stale' }, say: 'No entry matches. Try a shorter term or clear the filter.' },
        { at: 'query', act: 'type', level: 1, code: [5, 5], set: { state: 'draft' }, say: 'Shorter: dunning.' },
        { at: 'query', act: 'run', level: 1, code: [6, 6], set: { state: 'defined' }, say: '3 of 149 entries: FBMP, F150 and Dunning.' }
      ],
      code: { lang: 'text', title: 'Search · no match', lines: [
        'search   dunnning',
        'count    0 of 149 entries · matching "dunnning"',
        'grid     No entry matches.',
        '         Try a shorter term or clear the filter.',
        'search   dunning',
        'count    3 of 149 entries · FBMP · F150 · Dunning'
      ] },
      result: { title: 'Nothing, then three', head: ['Search', 'Entries'], rows: [
        ['dunnning', '0 of 149'],
        ['dunning', '3 of 149']
      ], note: 'An empty grid says why it is empty and what to try next.' }
    }
  ]
});
