/* Scenario stage · colophon.html · world "pressroom", movers kit.
   How the site is built and checked. A page is written by hand, set in one of
   three page shells, counted on the page map, checked for accessibility and the
   house conventions, cleared of anything confidential, committed and served by
   GitHub Pages, then made findable. Every fact below is on colophon.html. */
CKStage.define('colophon', {
  world: ['pressroom'],
  hub: 'hub',
  levels: ['Write', 'Shell', 'Check', 'Confidential', 'Live'],
  camera: { yaw: .6, pitch: .52 },
  stations: [
    { id: 'src', part: 'typecase', at: [-4.8, -1.7], opt: { label: 'HTML', drawer: 1 }, label: 'Hand-written', sub: 'HTML · CSS · vanilla JS',
      about: 'Every page is a single self-contained document. No framework, no bundler, no build step.' },
    { id: 'shell', part: 'platen', at: [-2.4, -1.7], opt: { label: 'SHELL' }, label: 'Page shell', sub: 'three shells, one palette',
      about: 'Editorial (styles.css), the SAP workbench (inline CSS) and the FI-Tax Lab (fi-tax-lab/theme.css) share the Private Ledger palette.' },
    { id: 'map', part: 'counter', at: [0, -1.7], opt: { label: 'PAGE MAP', values: [46, 27, 3] }, label: 'Page map', sub: '46 pages · 27 in the lab',
      about: '2 + 7 + 8 + 7 + 10 + 5 + 7 = 46 pages in the repository root. The FI-Tax Lab has 27 pages, counted on its own.' },
    { id: 'a11y', part: 'proof', at: [2.4, -1.7], opt: { label: 'A11Y' }, label: 'Accessibility', sub: 'WCAG 2.1 AA · both themes',
      about: 'Contrast holds in both themes, every control is keyboard-reachable with a visible focus ring, and a skip link leads each page.' },
    { id: 'conv', part: 'gate', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { label: 'RULES', sign: 'HONEST', checks: 3 }, label: 'Conventions', sub: 'honesty · one source · motion',
      about: 'Evidence levels stay explicit. Every number reconciles to one file. Reveals enhance, never gate.' },
    { id: 'redact', part: 'redactor', at: [2.4, 1.7], flip: true, opt: { label: 'PRIVATE' }, label: 'Confidential', sub: 'no names · no data · no shots',
      about: 'No client names, data or screenshots. Custom objects carry neutral codes; the client and programme are never named.' },
    { id: 'live', part: 'rack', at: [0, 1.7], flip: true, opt: { label: 'PAGES', sign: 'LIVE', slot: 2 }, label: 'GitHub Pages', sub: 'git commit & deploy',
      about: 'Hosted on GitHub Pages. Git commit and deploy: there is no build step.' },
    { id: 'find', part: 'rack', at: [-2.4, 1.7], flip: true, opt: { label: 'SITEMAP', sign: 'SITEMAP', slot: 3 }, label: 'Discovery', sub: 'sitemap · robots · JSON-LD',
      about: 'sitemap.xml and robots.txt, per-page Open Graph, Twitter and canonical tags, JSON-LD and a 1200×630 share card.' },
    { id: 'hub', part: 'controller', at: [-4.9, 0.2], rot: Math.PI / 2, opt: { name: 'GIT', deck: 0.6 }, label: 'Repository', sub: 'one repo · edit & deploy',
      about: 'Hand-written files in one repository. The one build-time tool, sharp, was run once locally for WebP and is not shipped.' }
  ],
  tracks: [
    { id: 'in', kind: 'feed', via: ['src', 'shell', 'map', 'a11y'] },
    { id: 'turn', kind: 'arm', via: ['a11y', 'conv', 'redact'] },
    { id: 'lift', kind: 'gantry', via: ['redact', 'live'], opt: { side: -1, grip: 0.45 } },
    { id: 'out', kind: 'feed', via: ['live', 'find'] }
  ],
  scenarios: [
    {
      id: 'newpage', name: 'A new page goes live',
      blurb: 'One self-contained page: written by hand, shelled, checked, then deployed.',
      token: { part: 'page', label: 'new page' },
      steps: [
        { at: 'src', act: 'set', level: 0, code: [1, 1], say: 'A single self-contained document: static HTML, CSS and vanilla JS.' },
        { at: 'shell', act: 'print', level: 1, code: [2, 2], set: { state: 'proof' }, say: 'The editorial shell, styles.css, in the one Private Ledger palette.' },
        { at: 'map', act: 'count', level: 1, code: [3, 3], say: 'The page map counts it: 2 + 7 + 8 + 7 + 10 + 5 + 7 = 46 pages.' },
        { at: 'a11y', act: 'pass', level: 2, code: [4, 4], say: 'WCAG 2.1 AA: contrast in both themes, a focus ring, a skip link.' },
        { at: 'conv', act: 'scan', level: 2, code: [5, 6], say: 'Honesty: the evidence level stays explicit. Motion never gates the content.' },
        { at: 'redact', act: 'clear', level: 3, code: [7, 7], set: { state: 'approved' }, say: 'No client names, data or screenshots.' },
        { at: 'live', act: 'post', level: 4, code: [8, 8], set: { state: 'published' }, say: 'Git commit and deploy to GitHub Pages. No build step.' },
        { at: 'find', act: 'post', level: 4, code: [9, 9], say: 'Made findable: sitemap.xml, robots.txt, Open Graph, canonical, JSON-LD.' }
      ],
      code: { lang: 'text', title: 'One page, from file to live', lines: [
        'page.html  static HTML · CSS · vanilla JS · no framework',
        'shell      styles.css · Private Ledger palette',
        'page map   2 + 7 + 8 + 7 + 10 + 5 + 7 = 46 pages',
        'a11y       WCAG 2.1 AA · both themes · focus ring · skip link',
        'honesty    evidence level stays explicit',
        'motion     reveals enhance, never gate',
        'private    no client names, data or screenshots',
        'deploy     git commit · GitHub Pages · build: none',
        'find       sitemap.xml · robots.txt · Open Graph · JSON-LD'
      ] },
      result: { title: 'One page, live', head: ['Check', 'Rule'], rows: [
        ['Shell', 'styles.css, one palette'],
        ['Page map', '46 pages in the root'],
        ['Accessibility', 'WCAG 2.1 AA'],
        ['Confidential', 'no client names, data or screenshots'],
        ['Build', 'none: edit and deploy']
      ], note: 'Static HTML on GitHub Pages: no framework, no bundler, no build step.' }
    },
    {
      id: 'screen', name: 'A recreated SAP screen',
      blurb: 'Written as data, drawn in HTML with sample data. Nothing is a screenshot.',
      token: { part: 'page', label: 'SAP screen' },
      camera: { yaw: .85, pitch: .5 },
      steps: [
        { at: 'src', act: 'pull3', level: 0, code: [1, 2], say: 'sapkit.js and sapkit.css: the screen is written as data.' },
        { at: 'shell', act: 'print', level: 1, code: [3, 3], set: { state: 'proof' }, say: 'It is drawn in HTML as a recreated SAP screen, with numbered callouts and a legend.' },
        { at: 'a11y', act: 'read', level: 2, code: [3, 3], say: 'The screen keeps its own scoped palette inside the page.' },
        { at: 'conv', act: 'pass', level: 2, code: [4, 4], say: 'Show, don\'t tell: something you can operate rather than a static claim.' },
        { at: 'redact', act: 'redact', level: 3, code: [5, 6], set: { state: 'redacted' }, say: 'Sample data only. Custom objects carry neutral codes; the client is never named.' },
        { at: 'live', act: 'post1', level: 4, code: [7, 7], set: { state: 'published' }, say: 'Nothing is fetched and nothing is a screenshot.' }
      ],
      code: { lang: 'text', title: 'SAP screen kit', lines: [
        'kit       sapkit.js + sapkit.css',
        'screen    written as data, drawn in HTML',
        'callouts  numbered, with a legend · scoped screen palette',
        'rule      show, don\'t tell: something to operate',
        'data      sample data only',
        'objects   neutral codes · client and programme never named',
        'source    nothing fetched · nothing a screenshot'
      ] },
      result: { title: 'A recreated screen', head: ['Part', 'How'], rows: [
        ['Screen', 'data, drawn in HTML'],
        ['Callouts', 'numbered, with a legend'],
        ['Data', 'sample data, neutral codes'],
        ['Screenshots', 'none']
      ], note: 'Every SAP screen on the site is recreated in HTML with sample data.' }
    },
    {
      id: 'lab', name: 'The Thai FI-Tax Lab',
      blurb: '27 Thai-language pages in their own shell, on the same palette and theme.',
      token: { part: 'page', label: 'lab page' },
      camera: { yaw: .45, pitch: .55 },
      steps: [
        { at: 'src', act: 'pull4', level: 0, code: [1, 1], say: 'A study page with its prose in Thai, in the fi-tax-lab folder.' },
        { at: 'shell', act: 'print', level: 1, code: [2, 3], set: { state: 'proof' }, say: 'Its own shell, fi-tax-lab/theme.css: Inter + IBM Plex Sans Thai, JetBrains Mono.' },
        { at: 'map', act: 'count2', level: 1, code: [4, 4], say: 'Counted on its own: 27 pages, apart from the 46 in the root.' },
        { at: 'a11y', act: 'pass', level: 2, code: [5, 5], say: 'The same Private Ledger palette and the same theme preference.' },
        { at: 'live', act: 'post3', level: 4, code: [6, 6], set: { state: 'published' }, say: 'Edit and deploy, like every other page.' }
      ],
      code: { lang: 'text', title: 'fi-tax-lab/', lines: [
        'folder   fi-tax-lab/ · 27 pages · prose in Thai',
        'shell    fi-tax-lab/theme.css · its own navigation',
        'type     Inter + IBM Plex Sans Thai · JetBrains Mono',
        'count    27, on its own (the root has 46)',
        'palette  Private Ledger · same theme preference',
        'deploy   edit & deploy · no build step'
      ] },
      result: { title: 'The FI-Tax Lab', head: ['Item', 'Value'], rows: [
        ['Pages', '27, prose in Thai'],
        ['Shell', 'fi-tax-lab/theme.css'],
        ['Palette', 'Private Ledger, shared'],
        ['Theme', 'the same preference']
      ], note: 'A separate folder with its own shell, counted on its own.' }
    },
    {
      id: 'themes', name: 'Both themes, every key',
      blurb: 'Contrast in light and dark, a focus ring, a skip link, motion that never gates.',
      token: { part: 'page', label: 'page' },
      camera: { yaw: .75, pitch: .5 },
      steps: [
        { at: 'shell', act: 'ink', level: 1, code: [1, 2], say: 'One palette, two grounds: pure white or pure black, deep blue and light gold.' },
        { at: 'a11y', act: 'read', level: 2, code: [3, 3], say: 'WCAG 2.1 AA: contrast holds in both themes.' },
        { at: 'conv', act: 'scan', level: 2, code: [4, 5], set: { state: 'approved' }, say: 'Every control is keyboard-reachable with a visible focus ring. A skip link leads.' },
        { at: 'live', act: 'post', level: 4, code: [6, 6], set: { state: 'published' }, say: 'Reveals enhance, never gate: prefers-reduced-motion is respected.' }
      ],
      code: { lang: 'text', title: 'Accessibility and motion', lines: [
        'ground   pure white (light) · pure black (dark)',
        'accent   deep blue #173d69 · light gold #c5aa70',
        'a11y     WCAG 2.1 AA · contrast in both themes',
        'keys     every control reachable · visible focus ring',
        'skip     a skip link leads each page',
        'motion   reveals enhance, never gate · reduced-motion aware'
      ] },
      result: { title: 'Accessible in both themes', head: ['Rule', 'Holds'], rows: [
        ['Contrast', 'both themes'],
        ['Keyboard', 'every control, visible focus'],
        ['Skip link', 'every page'],
        ['Motion', 'reduced-motion aware']
      ], note: 'WCAG 2.1 AA in light and dark. Content is visible by default.' }
    },
    {
      id: 'leak', name: 'A client name slips in',
      blurb: 'Concept: a draft names a client. The confidential press stops it.',
      token: { part: 'page', label: 'draft' },
      stream: { count: 0 },
      camera: { at: ['a11y', 'conv', 'redact', 'live'], yaw: .75, pitch: .5, fit: .9 },
      steps: [
        { at: 'src', act: 'set', level: 0, code: [1, 1], say: 'A draft page is written by hand.' },
        { at: 'shell', act: 'print', level: 1, code: [1, 1], set: { state: 'proof' }, say: 'It is set in the editorial shell like any other page.' },
        { at: 'conv', act: 'scan', level: 2, code: [2, 2], say: 'The conventions are read: evidence level, one source.' },
        { at: 'redact', act: 'stop', level: 3, code: [3, 4], set: { state: 'error' }, say: 'It names a client. No client names, data or screenshots: it stops here.' }
      ],
      code: { lang: 'text', title: 'The confidential rule', lines: [
        'draft    a new page, written by hand',
        'rule     no client names, data or screenshots',
        'rule     the client and programme are never named',
        'result   held before commit · rewritten in neutral terms'
      ] },
      result: { title: 'Held', head: ['Check', 'Outcome'], rows: [
        ['Conventions', 'read'],
        ['Client name', 'found'],
        ['Publish', 'held until rewritten']
      ], note: 'Concept scenario of the page\'s own rule. No real case is shown.' }
    }
  ]
});
