/* Scenario stage · knowledge-hub.html · world "library" (+ taxline press and balance), movers kit.
   The map of the SAP pages as a reading room: the suggested path runs along the front row on a
   reading rail, a mobile robot carries the reader to the design stop, the look-up layer runs back
   along the rear row and an arm hands it to the map. Every page name, count and rule below is on
   the page; nothing is added. */
CKStage.define('knowledge-hub', {
  world: ['library', 'taxline'],
  hub: 'map',
  tags: 'R',
  levels: ['The job', 'One case', 'The ground', 'The detail', 'Design', 'Reference'],
  camera: { yaw: 0.62, pitch: 0.56, phone: { yaw: 1.05, pitch: 0.72, fit: 1.1 } },
  stations: [
    { id: 'job', part: 'stop', at: [-4.8, 1.6], opt: { n: '1', label: 'THE JOB' }, label: 'The job', sub: 'The Tax Machine',
      about: 'Start here. The story of the current role, following one tax line from setup to filing.' },
    { id: 'case', part: 'stop', at: [-2.4, 1.6], opt: { n: '2', label: 'ONE CASE' }, label: 'One case', sub: 'Oman VAT report · tested',
      about: 'One custom VAT return taken apart in functional unit test: two data paths, seven findings.' },
    { id: 'ground', part: 'shelf', at: [0, 1.6], opt: { label: 'LESSONS', tags: ['GROUND', 'TAX', 'FIELD'], row: 1 }, label: 'Ten lessons', sub: 'Ground · Tax · Field craft',
      about: 'The SAP Expert Track: ten lessons on standard SAP finance and tax, on three shelves.' },
    { id: 'hands', part: 'taxline:press', at: [2.4, 1.6], opt: { label: 'HANDS ON', head: 'POST' }, label: 'Post a doc', sub: 'FI Document Simulator',
      about: 'Post a document and read what SAP wrote: BKPF, BSEG, ACDOCA, BSET and WITH_ITEM.' },
    { id: 'lab', part: 'stop', at: [4.8, 1.6], opt: { n: '5', label: 'THE DETAIL' }, label: 'FI-Tax Lab', sub: '27 pages · Thai',
      about: 'The whole workstream as working notes, anonymized. Prose in Thai, SAP terms in English.' },
    { id: 'design', part: 'stop', at: [4.8, -1.6], flip: true, opt: { n: '6', label: 'DESIGN' }, label: 'Design', sub: 'Cluster B · proposed',
      about: 'Four delivered ERP systems re-scoped as SAP designs: business flow, FD, BPML, migration, integration.' },
    { id: 'gloss', part: 'indexer', at: [2.4, -1.6], flip: true, opt: { label: 'GLOSSARY', letter: 'R' }, label: 'Glossary', sub: '149 terms · live search',
      about: '149 SAP FI/CO terms: T-codes, tables, document fields, account keys, tax and lifecycle vocabulary.' },
    { id: 'metrics', part: 'taxline:balance', at: [0, -1.6], flip: true, opt: { label: 'METRICS' }, label: 'Metrics', sub: 'single source of truth',
      about: 'Every number on the site defined and reconciled, and what each current-role count measures.' },
    { id: 'data', part: 'datavault', at: [-2.4, -1.6], flip: true, opt: { label: 'KNOWLEDGE', tag: 'JSON' }, label: 'Reference data', sub: 'one canonical dataset',
      about: 'The one dataset behind both glossaries: browse it with search and filters, or export the raw JSON.' },
    { id: 'map', part: 'controller', at: [-4.8, -1.6], flip: true, opt: { name: 'THE MAP', deck: 0.6 }, label: 'The map', sub: 'clusters A · B · C',
      about: 'This page: the SAP pages in three clusters, a reading path, the evidence level of each page and your progress.' }
  ],
  tracks: [
    { id: 'read', kind: 'path', via: ['job', 'case', 'ground', 'hands', 'lab'] },
    { id: 'turn', kind: 'amr', via: ['lab', 'design'] },
    { id: 'refs', kind: 'path', via: ['design', 'gloss', 'metrics', 'data'] },
    { id: 'hub', kind: 'arm', via: ['data', 'map'] }
  ],
  scenarios: [
    {
      id: 'path', name: 'The suggested path',
      blurb: 'The job, one case in full, then the standard system underneath it.',
      token: { part: 'book', label: 'New joiner' },
      steps: [
        { at: 'job', act: 'read', level: 0, code: [1, 1], set: { state: 'reading' }, say: 'The job: The Tax Machine follows one tax line from setup to filing.' },
        { at: 'case', act: 'read', level: 1, code: [2, 2], say: 'One case: the Oman VAT report, taken apart in functional unit test.' },
        { at: 'ground', act: 'pull1', level: 2, code: [3, 3], say: 'The ground: ten lessons on standard SAP finance and tax.' },
        { at: 'hands', act: 'stamp', level: 2, code: [4, 4], say: 'Hands on: post a document and read the tables SAP wrote.' },
        { at: 'lab', act: 'read', level: 3, code: [5, 5], say: 'The detail: the FI-Tax Lab, 27 pages of working notes in Thai.' },
        { at: 'design', act: 'mark', level: 4, code: [6, 7], set: { state: 'read' }, say: 'Design: four delivered ERP systems re-scoped as SAP designs.' }
      ],
      code: { lang: 'text', title: 'A reading path · knowledge-hub.html', lines: [
        'The job      The Tax Machine       sap-tax-machine.html',
        'One case     Oman VAT report       oman-vat-report-case-study',
        'The ground   Ten lessons           sap-expert-track.html',
        'Hands on     Post a document       fi-document-simulator.html',
        'The detail   FI-Tax Lab (Thai)     fi-tax-lab/index.html',
        'Design       Design -> code        sap-design.html',
        'The order I would walk a new joiner through.'
      ] },
      result: { title: 'The path', head: ['Stop', 'Page', 'Evidence'], rows: [
        ['The job', 'The Tax Machine', 'Current role'],
        ['One case', 'Oman VAT report', 'Tested'],
        ['The ground', 'Ten lessons', 'Illustrative'],
        ['The detail', 'FI-Tax Lab', 'Current role'],
        ['Design', 'Design -> code', 'Proposed']
      ], note: 'Start with the job, then one case in full, then the standard system underneath it.' }
    },
    {
      id: 'lessons', name: 'Ten lessons, three shelves',
      blurb: 'The Expert Track: standard SAP before custom objects, on three shelves.',
      token: { part: 'book', label: 'Expert Track', opt: { color: 'brass' } },
      camera: { at: ['ground', 'hands', 'case'], yaw: 0.45, pitch: 0.42, fit: 0.95 },
      steps: [
        { at: 'ground', act: 'pull1', level: 2, code: [1, 5], say: 'Ground, lessons 1 to 4: how finance postings are made and stored.' },
        { at: 'ground', act: 'pull2', level: 2, code: [6, 9], say: 'Tax, lessons 5 to 7: what the standard system does with a tax code.' },
        { at: 'ground', act: 'pull3', level: 2, code: [10, 13], say: 'Field craft, lessons 8 to 10: the checks run in integration testing.' },
        { at: 'hands', act: 'stamp', level: 2, code: [14, 14], set: { state: 'read' }, say: 'Then post one: the simulator shows BKPF, BSEG, ACDOCA, BSET and WITH_ITEM.' }
      ],
      code: { lang: 'text', title: 'SAP Expert Track · three shelves', lines: [
        'Ground       how finance postings are made and stored',
        ' 1  The finance landscape      GL AP AR CO JVA TAX',
        ' 2  Invoices and credit memos  FB60 FB65 FB70 FB75',
        ' 3  Payments, clearing         F-53 F110 FBRA FB08',
        ' 4  The tables behind a doc    BKPF BSEG BSET ACDOCA',
        'Tax          what the standard system does with a tax code',
        ' 5  Tax codes, WHT codes       FTXP T059Z BSET',
        ' 6  The standard VAT engine    OB40 RFUMSV00',
        ' 7  The tax process map        FB60 FB70 F-53 BSET',
        'Field craft  the checks I run in integration testing',
        ' 8  Validate Tax Posting       FB03 BSET WITH_ITEM',
        ' 9  LC1, LC2, LC3              TCURR ACDOCA',
        '10  How a line gets a segment  FB03 KS03 KE53',
        'Hands on     FI Document Simulator: post, then read the tables'
      ] },
      result: { title: 'Three shelves', head: ['Shelf', 'Lessons', 'Keys'], rows: [
        ['Ground', '1 to 4', 'FB60 · F-53 · BKPF · ACDOCA'],
        ['Tax', '5 to 7', 'FTXP · OB40 · RFUMSV00'],
        ['Field craft', '8 to 10', 'FB03 · TCURR · KS03']
      ], note: 'Standard SAP before custom objects, display or simulate only.' }
    },
    {
      id: 'evidence', name: 'An evidence level each',
      blurb: 'Every page states its evidence level. The chips are the short form of four.',
      token: { part: 'book', label: 'Any page', opt: { color: 'steelDark' } },
      stream: { count: 0 },
      steps: [
        { at: 'job', act: 'mark', level: 0, code: [1, 2], say: 'Current role: a public-safe summary of the FI-Tax work.',
          emit: [{ token: 'card', to: 'map', kind: 'air', label: 'Current role' }] },
        { at: 'case', act: 'mark', level: 1, code: [3, 4], say: 'Tested: an anonymized case grounded in testing I ran.',
          emit: [{ token: 'card', to: 'map', kind: 'air', label: 'Tested' }] },
        { at: 'ground', act: 'pull2', level: 2, code: [5, 6], say: 'Illustrative: standard SAP taught with illustrative data.',
          emit: [{ token: 'card', to: 'map', kind: 'air', label: 'Illustrative' }] },
        { at: 'design', act: 'mark', level: 4, code: [7, 8], set: { state: 'read' }, say: 'Proposed design: portfolio exercises, not production SAP builds.',
          emit: [{ token: 'card', to: 'map', kind: 'air', label: 'Proposed' }] }
      ],
      code: { lang: 'text', title: 'Honesty, throughout · four chips', lines: [
        'Current role   public-safe summary of my FI-Tax work',
        '               counts of my own work items',
        'Tested         an anonymized case grounded in testing I ran',
        '               identifying project data removed',
        'Illustrative   standard SAP taught with illustrative data',
        '               exact behaviour depends on release and config',
        'Proposed       portfolio exercises that show functional',
        '               reasoning, not production SAP builds'
      ] },
      result: { title: 'Four chips', head: ['Chip', 'Pages'], rows: [
        ['Current role', 'Tax Machine · Scope · FI-Tax Lab'],
        ['Tested', 'Oman VAT report'],
        ['Illustrative', 'Ten lessons · simulators'],
        ['Proposed', 'Design & Methodology']
      ], note: 'Current work, a tested case, teaching models and proposed designs are never mixed.' }
    },
    {
      id: 'lookup', name: 'The look-up layer',
      blurb: 'Cluster C: the reference pages that keep the rest precise and honest.',
      token: { part: 'card', label: 'RICEFW', opt: { state: 'draft' } },
      camera: { at: ['design', 'gloss', 'metrics', 'data', 'map'], yaw: 2.6, pitch: 0.5, fit: 0.92 },
      steps: [
        { at: 'design', act: 'read', level: 4, code: [1, 1], say: 'A design page speaks in RICEFW, FD and BPML.' },
        { at: 'gloss', act: 'seek', level: 5, code: [2, 2], set: { state: 'defined' }, say: 'Glossary: 149 SAP FI/CO terms, each with a plain-language definition.' },
        { at: 'metrics', act: 'weigh', level: 5, code: [3, 3], say: 'Metrics, Audited: every number on the site defined and reconciled.' },
        { at: 'data', act: 'read', level: 5, code: [4, 4], set: { state: 'linked' }, say: 'Reference Data & API: the one dataset behind both glossaries.' },
        { at: 'map', act: 'post', level: 5, code: [5, 7], say: 'Cluster C is the look-up layer that keeps the rest precise and honest.' }
      ],
      code: { lang: 'text', title: 'C · Reference & Transparency', lines: [
        'Design pages     RICEFW · FD · BPML · migration · integration',
        'Glossary         149 SAP FI/CO terms · live search & filter',
        'Metrics          every number defined and reconciled',
        'Reference Data   one canonical dataset · raw JSON export',
        'RICEFW Register  every custom object proposed, one catalogue',
        'Self-Test Quiz   18 questions · best score in your browser',
        'The look-up layer that keeps the rest precise and honest.'
      ] },
      result: { title: 'Reference & Transparency', head: ['Page', 'What it keeps'], rows: [
        ['Glossary', '149 terms, live search'],
        ['Metrics, Audited', 'every number reconciled'],
        ['Reference Data & API', 'one canonical dataset'],
        ['RICEFW Register', 'one catalogue of objects']
      ], note: 'One look-up layer under the role, the lessons and the designs.' }
    },
    {
      id: 'progress', name: 'Your progress',
      blurb: 'Pages you open are marked read on the map, and the bar counts them.',
      token: { part: 'book', label: 'Your visit', opt: { color: 'brass' } },
      camera: { at: ['job', 'case', 'ground'], yaw: 0.5, pitch: 0.46, fit: 0.95 },
      steps: [
        { at: 'job', act: 'read', level: 0, code: [1, 1], say: 'Open The Tax Machine: search.js records the visit under its own path.' },
        { at: 'job', act: 'mark', level: 0, code: [2, 5], set: { state: 'read' }, say: 'Back on the map, its card now carries a "read" chip.' },
        { at: 'case', act: 'mark', level: 1, code: [6, 7], say: 'Each visited card adds one to the bar of pages explored.' },
        { at: 'ground', act: 'pull1', level: 2, code: [8, 8], say: 'A read lesson shows "read" after its keys on the shelf.' }
      ],
      code: { lang: 'text', title: 'knowledge-hub.html · read progress', lines: [
        "var v = JSON.parse(localStorage.getItem('ck-visited') || '{}');",
        'entries.forEach(function (c) {',
        "  var h = c.getAttribute('href');",
        "  if (h && v[h]) { done++; c.classList.add('ckread'); }",
        '});',
        'var pct = Math.round(done / entries.length * 100);',
        "'<b>' + done + '</b> / ' + entries.length + ' pages explored'",
        ".kh-lesson.ckread .kh-lesson-k::after { content: ' · read'; }"
      ] },
      result: { title: 'What the map shows', head: ['Visited', 'Shown as'], rows: [
        ['A page card', 'a read chip'],
        ['A lesson', 'its keys, then "· read"'],
        ['All of them', 'done / total pages explored']
      ], note: 'The stats count what is on the page, so they cannot drift from the map.' }
    },
    {
      id: 'mixed', name: 'A design is not a build',
      blurb: 'A proposed design counted as current work: the map refuses it.',
      token: { part: 'card', label: 'Proposed', opt: { state: 'draft' } },
      stream: { count: 0 },
      camera: { at: ['design', 'gloss', 'metrics', 'data', 'map'], yaw: 2.6, pitch: 0.5, fit: 0.92 },
      steps: [
        { at: 'design', act: 'read', level: 4, code: [1, 2], say: 'Cluster B: design exercises tied to the four ERP systems I delivered.' },
        { at: 'design', act: 'mark', level: 4, code: [3, 3], say: 'Its chip says Proposed. None is a production SAP build.' },
        { at: 'metrics', act: 'tiltR', level: 5, code: [4, 5], set: { state: 'error' }, say: 'Counted as current work? Metrics define what each current-role count measures.' },
        { at: 'map', act: 'alarm', level: 5, code: [6, 7], say: 'Refused: current work and proposed designs are never mixed.' }
      ],
      code: { lang: 'text', title: 'B · Design & Methodology', lines: [
        'Proposed designs: portfolio exercises tied to the four',
        'ERP systems I delivered.',
        'None is a production SAP build.',
        'Metrics: the delivered ERP KPIs, the STEM figures,',
        'and what each current-role count measures.',
        'Every page in clusters A and B states its evidence level,',
        'so current work and proposed designs are never mixed.'
      ] },
      result: { title: 'Where it belongs', head: ['Card', 'Chip', 'Cluster'], rows: [
        ['The Tax Machine', 'Current role', 'A'],
        ['Oman VAT report', 'Tested', 'A'],
        ['Functional Specification', 'Proposed', 'B']
      ], note: 'Portfolio exercises show functional reasoning. They are not presented as production SAP builds.' }
    }
  ]
});
