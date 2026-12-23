/* Scenario stage · oman-vat-report-case-study.html · worlds "taxline" + "ledger", movers kit.
   One report, two data paths. The standard path (BSET) and the cash-call path
   (BSEG / ACDOCA) run in on two lanes and meet at the report, the hub. Two lanes
   leave it: the output lane (balance pages, totals) and the evidence lane
   (SE16N, FB03). Every table, T-code, amount and finding below is on the page;
   the amounts are the page's own sample values. Nothing is added. */
CKStage.define('oman-vat-report-case-study', {
  world: ['taxline', 'ledger'],
  hub: 'rpt',
  tags: 'T',
  levels: ['Posted', 'Data path', 'Report', 'Totals', 'Evidence'],
  camera: { yaw: 1, pitch: .56, turn: false, phone: { yaw: 1.15, pitch: .6 } },
  stations: [
    { id: 'bset', part: 'ledger:table', at: [-4.8, -1.7], opt: { name: 'BSET', row: 3 }, label: 'Standard path', sub: 'BSET · tax lines',
      about: 'Tax lines are selected from table BSET, exactly as standard RFUMSV00 works. All balance pages are built on this path.' },
    { id: 'split', part: 'splitter', at: [-2.4, -1.7], opt: { label: 'SPLIT', lanes: 2, lane: 2 }, label: 'Split', sub: 'JVA · per split line',
      about: 'Divides tax lines among joint-venture partners by equity share. Gated by the activation checkbox plus a company-code JVA-active check, and applied only to the standard path.' },
    { id: 'bseg', part: 'ledger:table', at: [-4.8, 1.7], opt: { name: 'BSEG', row: 4 }, label: 'Cash-call path', sub: 'BSEG · no tax line',
      about: 'JVA cash calls post as vendor special-G/L transfers with no tax line at all. No BSET entry, so the standard logic cannot see them.' },
    { id: 'acd', part: 'ledger:slabs', at: [-2.4, 1.7], opt: { name: 'ACDOCA', layers: 3, tags: ['USD', 'OMR', 'LC2'] }, label: 'Journal', sub: 'ACDOCA · custom read',
      about: 'A custom read from BSEG / ACDOCA was added at END-OF-SELECTION to display the cash calls. Documents are posted in USD; local currency is OMR with three decimals; LC2 is the group currency.' },
    { id: 'rpt', part: 'gearbox', at: [0, 0], opt: { label: 'TAX-RPT-2', outputs: 3 }, label: 'The report', sub: 'clone of RFUMSV00',
      about: 'A custom clone of standard report RFUMSV00, extended to display JVA cash calls. One report, two data paths. It reads; it posts nothing.' },
    { id: 'pages', part: 'printer', at: [2.6, 1.7], opt: { label: 'BALANCE' }, label: 'Balance pages', sub: 'per CC · all CCs',
      about: 'Balance per company code, then the final Balance of all company codes. The return is prepared from these pages.' },
    { id: 'total', part: 'balance', at: [5, 1.7], opt: { label: 'TOTAL', side: 'right' }, label: 'Totals', sub: 'the filing basis',
      about: 'Quarterly VAT filing: the final balance page is the filing basis. That is why a wrong total matters.' },
    { id: 'se16n', part: 'ledger:console', at: [2.4, -1.7], opt: { name: 'SE16N' }, label: 'Ground truth', sub: 'SE16N · table trace',
      about: 'Ground truth via SE16N and FB03 before any conclusion. SE16N shows 3-decimal-currency fields as raw values: a reading trap.' },
    { id: 'fb03', part: 'desk', at: [4.8, -1.7], opt: { label: 'FB03' }, label: 'Document', sub: 'FB03 · posted values',
      about: 'Report values must equal what posting wrote to the ledger. The strongest evidence is an A/B contrast inside a single artifact.' }
  ],
  tracks: [
    { id: 'std', kind: 'rail', via: ['bset', 'split'] },
    { id: 'cash', kind: 'rail', via: ['bseg', 'acd'] },
    { id: 'std-in', kind: 'chute', via: ['split', 'rpt'] },
    { id: 'cash-in', kind: 'arm', via: ['acd', 'rpt'], opt: { side: 1, grip: .42 } },
    { id: 'out', kind: 'arm', via: ['rpt', 'pages'], opt: { side: 1, grip: .42 } },
    { id: 'proof', kind: 'arm', via: ['rpt', 'se16n'], opt: { side: -1, grip: .42 } },
    { id: 'pages', kind: 'belt', via: ['pages', 'total'] },
    { id: 'trace', kind: 'rail', via: ['se16n', 'fb03'] }
  ],
  scenarios: [
    {
      id: 'standard', name: 'Standard path, BSET',
      blurb: 'A tax line the standard logic can see, from BSET to the final balance page.',
      token: { part: 'doc', label: 'Tax line', opt: { state: 'open' } },
      camera: { yaw: 1, pitch: .56 },
      steps: [
        { at: 'bset', act: 'read', level: 0, code: [2, 3], say: 'Tax lines are selected from BSET, exactly as standard RFUMSV00 works.' },
        { at: 'split', act: 'rest', level: 1, code: [4, 4], say: 'The split call sits on this path only: a checkbox plus a JVA-active check.' },
        { at: 'rpt', act: 'select1', level: 2, code: [5, 5], say: 'All balance pages are built here, on the standard path.' },
        { at: 'pages', act: 'print', level: 3, code: [10, 12], say: 'Balance per company code, then Balance of all company codes.' },
        { at: 'total', act: 'weigh', level: 3, code: [12, 13], set: { state: 'posted' }, say: 'The final balance page is the basis of the quarterly VAT filing.' }
      ],
      code: { lang: 'text', title: 'One report, two data paths', lines: [
        'CUSTOM VAT REPORT   clone of standard RFUMSV00',
        'STANDARD PATH',
        '  tax lines selected from table BSET',
        '  JVA split: checkbox + company-code JVA-active check',
        '  all balance pages are built here',
        'CASH-CALL PATH',
        '  vendor special-G/L transfer, no tax line at all',
        '  no BSET entry: invisible to the standard logic',
        '  custom read from BSEG / ACDOCA at END-OF-SELECTION',
        'BALANCE PAGES',
        '  Balance per company code',
        '  Balance of all company codes   <- the filing basis',
        'CURRENCIES   OMR 3 decimals · posted in USD · LC2 group'
      ] },
      result: { title: 'The standard path', head: ['Stage', 'What the report does'], rows: [
        ['Selection', 'tax lines from BSET'],
        ['Balance pages', 'all built on this path'],
        ['Final balance page', 'the filing basis']
      ], note: 'The baseline: every column and behaviour is then checked on both paths before anyone reports it broken.' }
    },
    {
      id: 'cashcall', name: 'Cash call, no tax line',
      blurb: 'The custom path shows the cash call. The final balance page never gets it.',
      token: { part: 'coin', label: 'Cash call' },
      stream: { count: 1 },
      camera: { yaw: 1.08, pitch: .52 },
      steps: [
        { at: 'bseg', act: 'read', level: 0, code: [1, 2], say: 'A JVA cash call posts as a vendor special-G/L transfer with no tax line.',
          emit: [{ token: 'key', to: 'bset', kind: 'air', label: 'no BSET entry' }] },
        { at: 'acd', act: 'read2', level: 1, code: [2, 2], say: 'So a custom read from BSEG / ACDOCA was added to display it.' },
        { at: 'rpt', act: 'select2', level: 2, code: [3, 4], say: 'The read runs at END-OF-SELECTION. The amount reaches Balance per company code.' },
        { at: 'pages', act: 'jam', level: 3, code: [8, 9], say: 'The consolidation step for the custom path was left unimplemented in code.' },
        { at: 'total', act: 'tiltR', level: 3, code: [5, 7], set: { state: 'zero' }, say: 'Balance of all company codes, the page the return is filed from, never gets it.' }
      ],
      code: { lang: 'text', title: 'Finding · final balance page', lines: [
        'AREA        Final balance page',
        'PATH        cash-call (custom read, BSEG / ACDOCA)',
        'DEFECT      cash-call amounts reach',
        '            "Balance per company code"',
        '            but never the final',
        '            "Balance of all company codes"',
        '            the page the VAT return is filed from',
        'ROOT CAUSE  consolidation step for the custom path',
        '            left unimplemented in code',
        'EVIDENCE    the same amount present on one balance page',
        '            and absent on the next, in a single artifact',
        'RETEST      expected values pre-computed from posted data'
      ] },
      result: { title: 'Finding · final balance page', head: ['Balance page', 'Cash-call amount'], rows: [
        ['Balance per company code', 'present'],
        ['Balance of all company codes', 'absent']
      ], note: 'A feature built on the standard path and never carried to the custom one. One root cause, one ticket.' }
    },
    {
      id: 'nulltest', name: 'The null test',
      blurb: 'A trusted on/off comparison ran on a date with nothing to split.',
      token: { part: 'coin', label: 'Cash-call date' },
      stream: { count: 1 },
      camera: { at: ['bset', 'split', 'bseg', 'acd', 'rpt', 'se16n'], yaw: .92, pitch: .52, fit: .94 },
      steps: [
        { at: 'bseg', act: 'read', level: 0, code: [2, 3], say: 'The trusted on/off comparison ran on a cash-call-only date.' },
        { at: 'acd', act: 'read1', level: 1, code: [4, 7], say: 'Cash calls travel the custom path. The split is applied only to the standard path.' },
        { at: 'rpt', act: 'select1', level: 2, code: [8, 9], say: 'Split on, split off: identical totals. There was nothing to split.' },
        { at: 'se16n', act: 'type', level: 4, code: [8, 10], say: 'Identical totals fit "works at 100% equity share" and "does nothing" alike.' },
        { at: 'se16n', act: 'empty', level: 4, code: [11, 11], set: { state: 'zero' }, say: 'A test with nothing to act on is a null test, however clean it looks.' }
      ],
      code: { lang: 'text', title: 'Hypotheses · the on/off comparison', lines: [
        'FEATURE   JVA splitting: declared "broken" and "working"',
        'TEST      on/off comparison, trusted',
        'DATE      cash-call-only: nothing to split',
        'SPLIT CALL, located in code',
        '  gate 1  the activation checkbox',
        '  gate 2  company-code JVA-active check',
        '  scope   the standard path only',
        'H1  split works at 100% equity share -> identical totals',
        'H2  split does nothing               -> identical totals',
        'A positive result both hypotheses predict proves neither.',
        'VERDICT   a null test'
      ] },
      result: { title: 'What the comparison could decide', head: ['Hypothesis', 'Predicts', 'Seen'], rows: [
        ['Split works at 100% equity share', 'identical totals', 'identical totals'],
        ['Split does nothing', 'identical totals', 'identical totals']
      ], note: 'Nothing is decided. Next: the run whose outcome would come out different under each hypothesis.' }
    },
    {
      id: 'ventures', name: 'One document, two ventures',
      blurb: 'The discriminating run: the split works, and a new defect shows.',
      token: { part: 'doc', label: 'Two ventures', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { yaw: .94, pitch: .6 },
      steps: [
        { at: 'bset', act: 'read', level: 0, code: [1, 3], say: 'The decisive case: a single document spanning two ventures.' },
        { at: 'split', act: 'split', level: 1, code: [4, 6], say: 'The tax line splits into two, correctly pro-rated. The split works.',
          emit: [{ token: 'taxline', to: 'rpt', kind: 'air', label: 'Split line 1' }, { token: 'taxline', to: 'rpt', kind: 'air', label: 'Split line 2' }] },
        { at: 'rpt', act: 'select1', level: 2, code: [7, 10], say: 'The same run: both split lines carry the first venture\'s attributes.' },
        { at: 'se16n', act: 'type', level: 4, code: [13, 13], say: 'Per-line expected values come from the posted document.' },
        { at: 'se16n', act: 'run', level: 4, code: [10, 12], say: 'Cause: attributes are assigned per document instead of per split line.' },
        { at: 'fb03', act: 'flag', level: 4, code: [7, 10], set: { state: 'error' }, say: 'One partner\'s tax shown as another\'s. Arithmetically right, informationally useless.' }
      ],
      code: { lang: 'text', title: 'Run matrix · the decisive case', lines: [
        'RUN MATRIX   one variable per run',
        '             expected outcome per hypothesis, written first',
        'DECISIVE     a single document spanning two ventures',
        'RESULT       the tax line split into two',
        '             correctly pro-rated by equity share',
        '             -> the split works',
        'SAME RUN, NEW DEFECT',
        '  split line 1   the first venture\'s attributes',
        '  split line 2   the first venture\'s attributes',
        '  fields   Profit Center / Joint Venture / Equity Group',
        'ROOT CAUSE   attributes assigned per document',
        '             instead of per split line',
        'RAISED WITH  per-line expected values, posted document'
      ] },
      result: { title: 'JVA split output', head: ['Split line', 'Amount', 'Attributes'], rows: [
        ['Line 1', 'correctly pro-rated', 'first venture'],
        ['Line 2', 'correctly pro-rated', 'first venture, not its own']
      ], note: 'Design the run whose outcome differs under each hypothesis. Then the result actually decides something.' }
    },
    {
      id: 'currency', name: 'OMR shown as USD',
      blurb: 'Correct OMR amounts under a USD label: a statutory-currency defect.',
      token: { part: 'ledger:row', label: 'OMR amount', opt: { state: 'open' } },
      camera: { yaw: 1.12, pitch: .5 },
      steps: [
        { at: 'bseg', act: 'read', level: 0, code: [4, 4], say: 'Documents are posted in USD. The local currency is OMR, three decimals.' },
        { at: 'acd', act: 'fan', level: 1, code: [4, 4], say: 'On the cash-call path the amounts are already correct OMR values.' },
        { at: 'rpt', act: 'select1', level: 2, code: [2, 3], say: 'The cash-call block shows under USD, 2 decimals, with a blank transaction key.' },
        { at: 'se16n', act: 'type', level: 4, code: [5, 6], say: 'Cause: the reporting-currency key is never assigned on the custom path.' },
        { at: 'se16n', act: 'run', level: 4, code: [11, 12], say: 'Baseline: the currency key the standard applies to every line it outputs.' },
        { at: 'fb03', act: 'flag', level: 4, code: [7, 9], set: { state: 'error' }, say: 'Guard in the ticket: assign the currency key, do not convert again.' }
      ],
      code: { lang: 'text', title: 'Finding · currency display', lines: [
        'AREA        Currency display',
        'DEFECT      cash-call block shown under USD / 2 decimals',
        '            with a blank transaction key',
        'FACT        amounts were already correct OMR values',
        'ROOT CAUSE  reporting-currency key never assigned',
        '            on the custom path',
        'GUARD       assign the currency key,',
        '            do not convert again',
        '            (a double conversion corrupts correct values)',
        'RULE        read from the document, never recalculate',
        'COMPARISON  the currency key the standard applies',
        '            to every line it outputs',
        'ON RECORD   a statutory-currency defect'
      ] },
      result: { title: 'Cash-call block', head: ['', 'Shown', 'Expected'], rows: [
        ['Currency', 'USD', 'OMR'],
        ['Decimals', '2', '3'],
        ['Transaction key', 'blank', 'assigned'],
        ['Amounts', 'correct OMR values', 'left as posted']
      ], note: 'Kept on record as a statutory-currency defect, not "display beautification".' }
    },
    {
      id: 'columns', name: 'Four missing columns',
      blurb: 'A display gap, not a data gap: proven in SE16N before development started.',
      token: { part: 'ledger:row', label: 'LC2 pair', opt: { state: 'open' } },
      camera: { yaw: .9, pitch: .62 },
      steps: [
        { at: 'bset', act: 'key', level: 0, code: [2, 3], say: 'The FD requires four currency columns: an LC2 pair and a report-currency pair.' },
        { at: 'rpt', act: 'select1', level: 2, code: [4, 4], say: 'All four are absent from the field catalog.' },
        { at: 'se16n', act: 'type', level: 4, code: [5, 6], say: 'SE16N on the same BSET record and on the ACDOCA group-currency fields.' },
        { at: 'se16n', act: 'run', level: 4, code: [5, 7], set: { state: 'hit' }, say: 'The data sits there, fully posted. A display gap, not a data gap.' },
        { at: 'fb03', act: 'inspect', level: 4, code: [8, 8], say: 'Proven by SE16N before development started.' }
      ],
      code: { lang: 'text', title: 'Finding · report layout', lines: [
        'AREA      Report layout',
        'FD        four currency columns required',
        '          LC2 pair, report-currency pair',
        'REPORT    absent from the field catalog',
        'DATA      fully posted in the same BSET record',
        '          and in ACDOCA group-currency fields',
        'VERDICT   display gap, not data gap',
        'PROOF     SE16N, before development started',
        'LAYERS    document / local / group / report'
      ] },
      result: { title: 'Four currency columns', head: ['Where', 'State'], rows: [
        ['Functional design (FD)', 'required'],
        ['BSET record, ACDOCA', 'fully posted'],
        ['Field catalog of the report', 'absent']
      ], note: 'Reports read; they do not fix. Here the posted data was right and only the display was short.' }
    },
    {
      id: 'trap', name: 'The SE16N ×10 trap',
      blurb: 'Three-decimal fields read as raw values. A cross-check against FB03 catches it.',
      token: { part: 'doc', label: 'OMR amount', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['acd', 'rpt', 'pages', 'se16n', 'fb03'], yaw: 1, pitch: .5, fit: .92 },
      steps: [
        { at: 'acd', act: 'read2', level: 1, code: [9, 9], say: 'OMR is a 3-decimal currency. Report values must equal what posting wrote.' },
        { at: 'rpt', act: 'select1', level: 2, code: [2, 2], say: 'The selection screen is captured before every execute.' },
        { at: 'se16n', act: 'type', level: 4, code: [3, 3], say: 'Ground truth via SE16N and FB03 before any conclusion.' },
        { at: 'se16n', act: 'run', level: 4, code: [6, 7], say: 'SE16N shows 3-decimal-currency fields as raw values: a ×10 reading trap.' },
        { at: 'fb03', act: 'inspect', level: 4, code: [8, 8], set: { state: 'posted' }, say: 'Caught by cross-checking the arithmetic against FB03.' }
      ],
      code: { lang: 'text', title: 'Evidence discipline · environment traps', lines: [
        'EVIDENCE DISCIPLINE',
        '  selection screen captured before every execute',
        '  ground truth via SE16N / FB03 before any conclusion',
        '  A/B contrast inside a single artifact',
        'ENVIRONMENT TRAPS',
        '  SE16N shows 3-decimal-currency fields as raw values',
        '    a x10 reading trap',
        '    caught by cross-checking arithmetic against FB03',
        '  read from the document, never recalculate',
        '  update-run mode is never ticked during testing',
        '    it permanently stamps the documents'
      ] },
      result: { title: 'Environment traps, codified', head: ['Trap', 'Guard'], rows: [
        ['SE16N raw 3-decimal values', 'cross-check against FB03'],
        ['Update-run mode', 'never ticked during testing']
      ], note: 'Runtime conversion breaks reconciliation with the GL the moment a rate table moves.' }
    },
    {
      id: 'filter', name: 'Total with its own filter',
      blurb: 'Filter on profit centre A: the list shows one line, the total keeps both.',
      token: { part: 'doc', label: 'Centres A + B', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { at: ['split', 'acd', 'rpt', 'pages', 'total', 'fb03'], yaw: 1.05, pitch: .5, fit: .94 },
      steps: [
        { at: 'bset', act: 'read', level: 0, code: [1, 3], say: 'One invoice, two tax lines: centre A 1,000.000 / 50.000, centre B 1,200.000 / 60.000.' },
        { at: 'split', act: 'split', level: 1, code: [4, 5], say: 'Its tax is split across two profit centres. The filter is set to centre A.' },
        { at: 'rpt', act: 'select1', level: 2, code: [4, 4], say: 'The list keeps a line only when its own profit centre matches: 1,000.000 / 50.000.' },
        { at: 'pages', act: 'print', level: 3, code: [5, 5], say: 'The total keeps the whole document as soon as any one of its lines matches.' },
        { at: 'total', act: 'tiltR', level: 3, code: [7, 7], set: { state: 'error' }, say: 'Total printed: 2,200.000 / 110.000. Over the rows by 1,200.000 and 60.000.' }
      ],
      code: { lang: 'text', title: 'Hypothesis matrix · which rule explains the total?', lines: [
        'DOCUMENT   one invoice, two tax lines',
        '  profit centre A   base 1,000.000   tax  50.000',
        '  profit centre B   base 1,200.000   tax  60.000',
        'RULE, LINE ITEMS   per split line',
        'RULE, TOTAL        whole document',
        'RUN  no filter     agrees',
        'RUN  centre A      total over by 1,200.000',
        'RUN  centre B      total over by 1,000.000',
        'RUN  centre C      agrees',
        '2 of 4 runs reconcile under this pair of rules.',
        'observed on screen · arithmetic · inference'
      ] },
      result: { title: 'Report output · filter centre A', head: ['', 'Tax base', 'Tax'], rows: [
        ['Line item · profit centre A', '1,000.000', '50.000'],
        ['Rows shown, summed', '1,000.000', '50.000'],
        ['Total printed', '2,200.000', '110.000'],
        ['Total minus rows', '1,200.000', '60.000']
      ], note: 'Does not reconcile: the total carries a line no row explains. Sample values, OMR, three decimals.' }
    },
    {
      id: 'retest', name: 'Three rounds, four retests',
      blurb: 'The fix: the total follows the list, split line by split line.',
      token: { part: 'form', label: 'Retest', opt: { state: 'error' } },
      stream: { count: 3 },
      camera: { yaw: 1, pitch: .66 },
      steps: [
        { at: 'bset', act: 'read', level: 0, code: [1, 3], say: 'The same one-document reproduction: two rows, three decimals.' },
        { at: 'split', act: 'split', level: 1, code: [1, 3], say: 'One criterion: the total follows the list, split line by split line.' },
        { at: 'rpt', act: 'select1', level: 2, code: [4, 6], say: 'Three fix rounds, each checked against the standard program and a legacy baseline.' },
        { at: 'pages', act: 'print', level: 3, code: [1, 1], say: 'A sister report posts the net-VAT clearing from the same total. Same fix in both.' },
        { at: 'total', act: 'weigh', level: 3, code: [8, 8], set: { state: 'signed' }, say: 'All four final profit-centre retests passed.' }
      ],
      code: { lang: 'text', title: 'The fix · three rounds', lines: [
        'THE FIX    one criterion for both reports:',
        '           the total follows the list,',
        '           split line by split line',
        'ROUNDS     three, each one checked',
        '           against the standard program',
        '           against a baseline from the legacy system',
        'EVIDENCE   44 captures mapped to the runs behind them',
        'RETESTS    four final profit-centre retests: passed',
        'GROUP-CURRENCY COLUMNS OF A SPLIT LINE',
        '  tax amount   read from the journal per split line',
        '  tax base     shared out by each line\'s ratio',
        '  rounding     the last line takes it'
      ] },
      result: { title: 'After the last fix round', head: ['Check', 'Result'], rows: [
        ['Fix rounds', 'three, each one checked'],
        ['Final profit-centre retests', 'four of four passed'],
        ['Evidence captures', '44, mapped to their runs']
      ], note: 'A wrong total in the sister report becomes a wrong posting, so the fix had to be identical in both.' }
    },
    {
      id: 'pilot', name: 'The pilot scenario',
      blurb: 'Integration test: four scripted steps. The report run is step three.',
      token: { part: 'coin', label: 'Cash call' },
      camera: { yaw: 1.1, pitch: .56 },
      steps: [
        { at: 'bseg', act: 'write', level: 0, code: [2, 2], say: 'Step 1: a cash call is posted.' },
        { at: 'acd', act: 'write', level: 1, code: [3, 3], set: { state: 'cleared' }, say: 'Step 2: the bank payment follows.' },
        { at: 'rpt', act: 'select3', level: 2, code: [4, 4], say: 'Step 3: the report is run. It reads; it posts nothing.' },
        { at: 'pages', act: 'print', level: 3, code: [5, 5], say: 'Step 4: the profit-centre extract is taken.' },
        { at: 'total', act: 'weigh', level: 3, code: [6, 10], say: 'Does the process produce the documents the report expects? That is the question now.' }
      ],
      code: { lang: 'text', title: 'Integration test · the pilot scenario', lines: [
        'PILOT SCENARIO   the tax team\'s own script',
        '  step 1   a cash call is posted',
        '  step 2   the bank payment follows',
        '  step 3   the report is run',
        '  step 4   the profit-centre extract is taken',
        'UNIT TEST ASKED',
        '  does the report read documents correctly?',
        'INTEGRATION TEST ASKS',
        '  does the process produce the documents',
        '  the report expects?',
        'THE REPORT   reads; it posts nothing'
      ] },
      result: { title: 'The pilot scenario', head: ['Step', 'What happens'], rows: [
        ['1', 'A cash call is posted'],
        ['2', 'The bank payment follows'],
        ['3', 'The report is run'],
        ['4', 'The profit-centre extract is taken']
      ], note: 'Integration test is still running. The run only means something once steps one and two have posted.' }
    }
  ]
});
