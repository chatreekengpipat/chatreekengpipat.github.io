/* Scenario stage · knowledge-data.html · world "library" (+ ledger console, cabinet and exploder), movers kit.
   One canonical dataset as a works: a term is pressed once, filed in the dataset vault, read through
   one gateway by every consumer; a gantry carries it to the explorer row, where it is searched,
   filtered, opened as a schema entry and exported. Every name, count and rule below is on the page
   or in the dataset the page renders; nothing is added. */
CKStage.define('knowledge-data', {
  world: ['library', 'ledger'],
  hub: 'vault',
  tags: 'R',
  levels: ['Source', 'Sets', 'Consumers', 'Explorer', 'Export'],
  camera: { yaw: 0.58, pitch: 0.52, fit: 1.1, phone: { yaw: 1.05, pitch: 0.72, fit: 1.1 } },
  stations: [
    { id: 'edit', part: 'termpress', at: [-4.8, 1.6], opt: { label: 'EDIT ONCE', head: 'OB40' }, label: 'Edit once', sub: 'one entry, one place',
      about: 'Every term is defined once. Edit it here and every consumer updates; nothing is duplicated by hand.' },
    { id: 'vault', part: 'datavault', at: [-2.4, 1.6], opt: { label: 'DATASET', tag: 'JS', layer: 1 }, label: 'knowledge.js', sub: 'one file · v1.1',
      about: 'data/knowledge.js: the one source of truth, two sets (sets.sap and sets.ba), each with its own categories.' },
    { id: 'gate', part: 'api', at: [0, 1.6], opt: { label: 'READ' }, label: 'Read', sub: 'every consumer, same data',
      about: 'The SAP glossary, the BA glossary and this page all read the same dataset.' },
    { id: 'sap', part: 'indexer', at: [2.4, 1.6], opt: { label: 'SAP 149', letter: 'O', letter2: 'D' }, label: 'SAP glossary', sub: 'glossary.html · sets.sap',
      about: '149 SAP FI/CO entries: T-codes, tables, account keys, fields, tax and lifecycle terms.' },
    { id: 'ba', part: 'indexer', at: [4.8, 1.6], opt: { label: 'BA 52', letter: 'T', letter2: 'C' }, label: 'BA glossary', sub: 'ba-glossary.html · sets.ba',
      about: '52 Business Architecture entries: frameworks, blueprints, techniques, strategy, TOGAF, roles.' },
    { id: 'explorer', part: 'ledger:console', at: [4.8, -1.6], flip: true, opt: { name: 'EXPLORER', rows: 4 }, label: 'Explorer', sub: 'this page · search ?q=',
      about: 'Browse the dataset live: pick a set, search, and the query goes into the address as ?q=.' },
    { id: 'filter', part: 'ledger:cabinet', at: [2.4, -1.6], flip: true, opt: { name: 'CATEGORY', drawer: 1, drawer2: 9 }, label: 'Categories', sub: 'chips per set',
      about: 'Category chips for the current set: All, then each category of SAP FI/CO or Business Architecture.' },
    { id: 'schema', part: 'ledger:exploder', at: [0, -1.6], flip: true, opt: { name: 'ONE ENTRY', tags: ['TERM', 'CAT', 'DEF'] }, label: 'Schema', sub: 'term · category · def · link',
      about: 'One entry is an array: term, category, definition HTML and an optional [href, label] link.' },
    { id: 'export', part: 'api', at: [-2.4, -1.6], flip: true, opt: { label: 'EXPORT' }, label: 'Export', sub: 'copy · download knowledge.json',
      about: 'The export is built on demand from the single source: version, updated and sets.' }
  ],
  tracks: [
    { id: 'front', kind: 'path', via: ['edit', 'vault', 'gate', 'sap', 'ba'] },
    { id: 'cross', kind: 'gantry', via: ['ba', 'explorer'] },
    { id: 'rear', kind: 'rail', via: ['explorer', 'filter', 'schema', 'export'] }
  ],
  scenarios: [
    {
      id: 'once', name: 'Edit once, read everywhere',
      blurb: 'One term is defined once in data/knowledge.js and every consumer reads it.',
      token: { part: 'card', label: 'OB40', opt: { state: 'draft' } },
      steps: [
        { at: 'edit', act: 'print', level: 0, code: [1, 4], set: { state: 'defined' }, say: 'OB40 is written once: term, category, definition and a link to the FI Tax scope.' },
        { at: 'vault', act: 'write1', level: 1, code: [5, 5], say: 'It is filed in sets.sap, category Config, in the one file data/knowledge.js.' },
        { at: 'gate', act: 'fanout', level: 2, code: [6, 8], set: { state: 'linked' }, say: 'Every consumer reads the same dataset; nothing is duplicated by hand.',
          emit: [{ token: 'card', to: 'ba', kind: 'air', label: 'ba-glossary' }] },
        { at: 'sap', act: 'seek', level: 2, code: [6, 6], say: 'The SAP glossary finds OB40 under O, in Config.' },
        { at: 'explorer', act: 'type', level: 3, code: [8, 8], say: 'This page reads it too: type OB40 and the query goes into the address.' },
        { at: 'explorer', act: 'run', level: 3, code: [8, 8], set: { state: 'linked' }, say: 'One entry, one place: edit it once and every consumer updates.' }
      ],
      code: { lang: 'json', title: 'One entry · data/knowledge.js', lines: [
        '[ "OB40", "cfg",',
        '  "<b>Tax account determination</b> ...",',
        '  [ "fi-tax-consultant-scope.html", "FI Tax scope" ] ]',
        '// [term, category, definitionHTML, [href, label]?]',
        '// grouped under sets.sap / sets.ba, each with its own { cats }',
        '// consumers:  glossary.html      reads sets.sap',
        '//             ba-glossary.html   reads sets.ba',
        '//             knowledge-data.html reads both'
      ] },
      result: { title: 'Who reads OB40', head: ['Consumer', 'Reads', 'Copy kept'], rows: [
        ['glossary.html', 'sets.sap', 'none'],
        ['ba-glossary.html', 'sets.ba', 'none'],
        ['knowledge-data.html', 'both sets', 'none']
      ], note: 'Every term is defined once, in data/knowledge.js. Nothing is duplicated by hand.' }
    },
    {
      id: 'sets', name: 'Two sets, one file',
      blurb: 'SAP FI/CO and Business Architecture terms live side by side in one dataset.',
      token: { part: 'dataset', label: 'knowledge.js', opt: { state: 'live' } },
      camera: { at: ['vault', 'gate', 'sap', 'ba'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'vault', act: 'read1', level: 1, code: [1, 3], say: 'sets.sap: 149 SAP FI/CO entries in 12 categories.' },
        { at: 'vault', act: 'read2', level: 1, code: [4, 6], say: 'sets.ba: 52 Business Architecture entries in 7 categories.' },
        { at: 'gate', act: 'fanout', level: 2, code: [7, 7], say: '201 entries, two sets, three consumers, one version: v1.1.' },
        { at: 'sap', act: 'seek', level: 2, code: [1, 3], say: 'The SAP glossary indexes sets.sap: T-codes, tables, account keys.' },
        { at: 'ba', act: 'seek', level: 2, code: [4, 6], say: 'The BA glossary indexes sets.ba: frameworks, TOGAF, roles.' },
        { at: 'ba', act: 'file', level: 2, code: [8, 8], set: { state: 'live' }, say: 'Same file, same version: a term changed once is changed everywhere.' }
      ],
      code: { lang: 'text', title: 'sets · data/knowledge.js v1.1', lines: [
        'sets.sap   149 entries   SAP FI/CO',
        '  Config  Posting  Reporting  Master data  Tax/WHT  Table',
        '  Acct key  Field  Lifecycle  Migration  Integration  Concept',
        'sets.ba     52 entries   Business Architecture',
        '  Framework  Blueprint  Technique  Strategy  TOGAF',
        '  Role  Concept',
        'total      201 entries · 19 categories · 2 sets',
        'updated    2026-10-16'
      ] },
      result: { title: 'The dataset', head: ['Set', 'Entries', 'Categories'], rows: [
        ['sets.sap · SAP FI/CO', '149', '12'],
        ['sets.ba · Business Arch', '52', '7'],
        ['Total', '201', '19']
      ], note: 'Counts are computed from the file when the page loads, not typed by hand.' }
    },
    {
      id: 'browse', name: 'Browse, filter, search',
      blurb: 'Pick a set, a category chip and a search term; the view becomes a link.',
      token: { part: 'card', label: 'dunning', opt: { state: 'draft' } },
      camera: { at: ['explorer', 'filter', 'schema'], yaw: 0.4, pitch: 0.8, fit: 0.9 },
      steps: [
        { at: 'explorer', act: 'type', level: 3, code: [1, 2], say: 'Pick a set: All, SAP FI/CO or Business Arch.' },
        { at: 'explorer', act: 'run', level: 3, code: [3, 4], set: { state: 'defined' }, say: 'Search term and definition; the match is highlighted and the query goes into ?q=.' },
        { at: 'filter', act: 'seek', level: 3, code: [5, 5], say: 'Category chips follow the set: All, then each category of that set.' },
        { at: 'filter', act: 'open', level: 3, code: [6, 6], say: 'A chip narrows the grid; the counter reads N of 201 entries.' },
        { at: 'schema', act: 'open', level: 3, code: [7, 7], set: { state: 'linked' }, say: 'Each card shows the term, its category tag, the definition and its link.' }
      ],
      code: { lang: 'text', title: 'Explorer · knowledge-data.html', lines: [
        'set      All | SAP FI/CO | Business Arch',
        'search   term + definition, case-insensitive',
        'match    highlighted in term and definition',
        'address  knowledge-data.html?q=dunning',
        'chips    All, then the categories of the chosen set',
        'count    N of 201 entries · set · matching "q"',
        'card     term · category tag · definition · link'
      ] },
      result: { title: 'One view, one link', head: ['Control', 'Effect'], rows: [
        ['Set tab', 'SAP FI/CO or Business Arch'],
        ['Category chip', 'one category of that set'],
        ['Search', 'writes ?q= into the address']
      ], note: 'A filtered view is a link you can share; the page reads ?q= when it opens.' }
    },
    {
      id: 'export', name: 'Take the JSON with you',
      blurb: 'The export is built on demand from the single source: copy it or download it.',
      token: { part: 'dataset', label: 'knowledge.json', opt: { state: 'live' } },
      camera: { at: ['filter', 'schema', 'export'], yaw: 0.4, pitch: 0.8, fit: 0.9 },
      steps: [
        { at: 'schema', act: 'open', level: 4, code: [1, 3], say: 'One entry: term, category, definition HTML and an optional link.' },
        { at: 'schema', act: 'close', level: 4, code: [4, 4], say: 'Entries are grouped under sets.sap and sets.ba, each with its own cats.' },
        { at: 'export', act: 'pass', level: 4, code: [5, 7], say: 'The export is built on demand: version, updated and sets.' },
        { at: 'export', act: 'fanout', level: 4, code: [8, 9], set: { state: 'live' }, say: 'Copy JSON to the clipboard, or download knowledge.json.' }
      ],
      code: { lang: 'json', title: 'Export · knowledge.json', lines: [
        '{ "version": "1.1",',
        '  "updated": "2026-10-16",',
        '  "sets": {',
        '    "sap": { "cats": { ... }, "entries": [ ... 149 ] },',
        '    "ba":  { "cats": { ... }, "entries": [ ... 52 ] } } }',
        '// built on demand from the single source',
        '// JSON.stringify(exportObject(), null, 2)',
        '// Copy JSON          -> clipboard',
        '// Download           -> knowledge.json'
      ] },
      result: { title: 'Two ways out', head: ['Button', 'Gives you'], rows: [
        ['Copy JSON', 'the dataset on the clipboard'],
        ['Download knowledge.json', 'the same dataset as a file']
      ], note: 'Both read the same single source; there is no second copy to keep in step.' }
    },
    {
      id: 'blocked', name: 'Copy blocked: use Download',
      blurb: 'When the browser blocks the clipboard, the page says so and points to Download.',
      token: { part: 'dataset', label: 'knowledge.json', opt: { state: 'live' } },
      stream: { count: 0 },
      camera: { at: ['filter', 'schema', 'export'], yaw: 0.4, pitch: 0.8, fit: 0.9 },
      steps: [
        { at: 'filter', act: 'seek', level: 3, code: [1, 1], say: 'A reader filters the dataset, then asks for the raw JSON.' },
        { at: 'schema', act: 'open', level: 4, code: [2, 2], say: 'The export object is built from the single source.' },
        { at: 'schema', act: 'close', level: 4, code: [3, 3], say: 'Copy JSON asks the browser for the clipboard.' },
        { at: 'export', act: 'block', level: 4, code: [4, 6], set: { state: 'stale' }, say: 'The clipboard is blocked: the page says so and points to Download.' }
      ],
      code: { lang: 'text', title: 'Copy JSON · the fallback', lines: [
        'click Copy JSON',
        'build  JSON.stringify(exportObject(), null, 2)',
        'ask    navigator.clipboard.writeText(json)',
        'ok     toast: Copied N chars of JSON',
        'denied toast: Copy blocked, use Download',
        'none   toast: Clipboard unavailable, use Download'
      ] },
      result: { title: 'Clipboard refused', head: ['Case', 'Page says'], rows: [
        ['Allowed', 'Copied N chars of JSON'],
        ['Blocked', 'Copy blocked, use Download'],
        ['No clipboard', 'Clipboard unavailable, use Download']
      ], note: 'Download builds the same JSON as a file, so the reader still gets it.' }
    },
    {
      id: 'missing', name: 'The dataset does not load',
      blurb: 'If data/knowledge.js fails to load, the explorer says so in one line.',
      token: { part: 'card', label: 'knowledge.js', opt: { state: 'draft' } },
      stream: { count: 0 },
      camera: { at: ['edit', 'vault', 'gate', 'sap'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'edit', act: 'compose', level: 0, code: [1, 1], say: 'The page loads data/knowledge.js by a script tag.' },
        { at: 'edit', act: 'print', level: 0, code: [2, 2], set: { state: 'defined' }, say: 'The script looks for the dataset before it draws anything.' },
        { at: 'vault', act: 'lock', level: 1, code: [3, 4], set: { state: 'error' }, say: 'The dataset is missing: the explorer gets nothing to read.' },
        { at: 'gate', act: 'block', level: 2, code: [5, 6], say: 'The grid shows one line instead: reference data could not be loaded.' }
      ],
      code: { lang: 'text', title: 'Load check · knowledge-data.html', lines: [
        'K = window.CK_KNOWLEDGE',
        'if K and grid       flatten sets, count, render',
        'if K is missing     stop before drawing',
        '                    grid shows one line:',
        'Reference data could not be loaded (data/knowledge.js).',
        'On file:// it still loads via the script tag.'
      ] },
      result: { title: 'Fail visibly', head: ['Dataset', 'Explorer shows'], rows: [
        ['Loaded', 'stats, sets, chips, grid'],
        ['Missing', 'one line: could not be loaded']
      ], note: 'One source of truth fails in one place, and says so, instead of showing stale copies.' }
    }
  ]
});
