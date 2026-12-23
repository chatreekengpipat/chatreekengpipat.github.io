/* Scenario stage · fi-tax-consultant-scope.html · worlds "taxline" + "ledger", movers kit.
   The role as a closed loop: read the set-up, predict the posting, post on
   test data, prove it in the document, follow it into the return. Eight
   machines stand on a ring conveyor round the journal (the hub); two arms
   reach in and out of it. Every T-code, rate, amount, GL and form below is on
   the page (its calculator defaults, its ticket example, its hypercare
   incident). Illustrative standard SAP; nothing is added. */
CKStage.define('fi-tax-consultant-scope', {
  world: ['taxline', 'ledger'],
  hub: 'acd',
  tags: 'S',
  levels: ['Set-up', 'Document', 'Journal', 'Evidence', 'Return'],
  camera: { yaw: 1, pitch: .58, turn: false, phone: { yaw: 1.15, pitch: .62 } },
  stations: [
    { id: 'ftxp', part: 'gears', at: [-2.4, 2.2], flip: true, opt: { label: 'FTXP' }, label: 'Tax code', sub: 'FTXP · TAXTH · rate',
      about: 'Read in display mode: the calculation procedure TAXTH and the tax codes with their rates and types in FTXP. Type A is output tax, type V is input tax.' },
    { id: 'ob40', part: 'splitter', at: [-4.8, 0], rot: Math.PI / 2, opt: { label: 'OB40', lanes: 3, lane: 2 }, label: 'Account key', sub: 'OB40 · key to GL',
      about: 'Account determination maps each tax transaction key to the GL account it posts to. FS00 sets the tax category on that GL master.' },
    { id: 'post', part: 'press', at: [-2.4, -2.2], opt: { label: 'FB60', head: 'POST' }, label: 'Posting', sub: 'FB60 · FB70 · MIRO',
      about: 'Tax flows in from MM (the tax code on a purchase order or invoice verification), from SD (output tax via condition records) and from direct FI postings.' },
    { id: 'pay', part: 'clamp', at: [0, -2.2], opt: { label: 'F-53' }, label: 'Payment', sub: 'F-53 · WHT withheld',
      about: 'Post an outgoing payment: where Extended WHT is realised and withheld. The WHT type and code are assigned on the vendor master.' },
    { id: 'proof', part: 'desk', at: [2.4, -2.2], opt: { label: 'FB03' }, label: 'Proof', sub: 'FB03 · SE16N · evidence',
      about: 'Evidence before action: the table trace in SE16N, the document in FB03, then the configuration. A ticket without a document number is an opinion.' },
    { id: 'md', part: 'ledger:cabinet', at: [4.8, 0], rot: Math.PI / 2, flip: true, opt: { name: 'MASTER', drawer: 6, drawer2: 3 }, label: 'Master data', sub: 'vendor · customer · GL',
      about: 'Tax classification on customer, vendor and material, the Extended WHT type and code on the vendor master, VAT registration numbers, the tax category on the GL master.' },
    { id: 'rpt', part: 'gearbox', at: [2.4, 2.2], flip: true, opt: { label: 'RFUMSV00', outputs: 3 }, label: 'Tax reports', sub: 'RFUMSV00 · S_P00_07000134',
      about: 'The advance return for tax on sales/purchases is the VAT report feeding PP30. Generic withholding-tax reporting feeds the WHT certificate and the PND output.' },
    { id: 'form', part: 'printer', at: [0, 2.2], flip: true, opt: { label: 'PP30' }, label: 'Returns', sub: 'PP30 · PP36 · PND',
      about: 'Output VAT minus input VAT is filed monthly on PP30. Withholding is filed on PND 3 / 53 / 54 with WHT certificates. Self-assessed VAT goes on PP36.' },
    { id: 'acd', part: 'ledger:slabs', at: [0, 0], opt: { name: 'ACDOCA', layers: 3 }, label: 'Journal', sub: 'ACDOCA · one line item',
      about: 'On S/4HANA every VAT and WHT posting sits in one auditable line of the Universal Journal, drillable to its source document.' }
  ],
  tracks: [
    { id: 'setup', kind: 'belt', via: ['ftxp', [-4.8, 2.2], 'ob40', [-4.8, -2.2], 'post'] },
    { id: 'doc', kind: 'belt', via: ['post', 'pay', 'proof'] },
    { id: 'close', kind: 'belt', via: ['proof', [4.8, -2.2], 'md', [4.8, 2.2], 'rpt'] },
    { id: 'file', kind: 'belt', via: ['rpt', 'form', 'ftxp'] },
    { id: 'jrnl', kind: 'arm', via: ['post', 'acd'], opt: { side: -1, grip: .42 } },
    { id: 'check', kind: 'arm', via: ['acd', 'proof'], opt: { side: -1, grip: .42 } }
  ],
  scenarios: [
    {
      id: 'fb60', name: 'FB60 · VAT 7% and WHT 3%',
      blurb: 'A vendor invoice of 100,000.00 the way FB60, then F-53, post it.',
      token: { part: 'doc', label: 'FB60 · 100,000', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { yaw: 1, pitch: .58 },
      steps: [
        { at: 'ftxp', act: 'run', level: 0, code: [9, 10], say: 'FTXP: input VAT 7% on a base of 100,000.00 is 7,000.00.' },
        { at: 'ob40', act: 'route2', level: 0, code: [3, 3], say: 'OB40 routes the tax key to the Input VAT GL account.' },
        { at: 'post', act: 'stamp', level: 1, code: [1, 4], set: { state: 'posted' }, say: 'FB60 posts: Dr Expense 100,000.00, Dr Input VAT 7,000.00, Cr Vendor 107,000.00.',
          emit: [{ token: 'row', to: 'acd', kind: 'air', label: 'Journal line' }] },
        { at: 'pay', act: 'clear', level: 1, code: [5, 8], set: { state: 'cleared' }, say: 'F-53 withholds 3% of the base: 3,000.00. The bank pays 104,000.00.',
          emit: [{ token: 'coin', to: 'acd', kind: 'air', label: 'WHT 3,000.00' }] },
        { at: 'proof', act: 'inspect', level: 3, code: [5, 8], say: 'FB03: read the tax and WHT line items to verify the posting.' },
        { at: 'rpt', act: 'select2', level: 4, code: [12, 13], say: 'Generic withholding-tax reporting feeds the certificate and the PND 53 output.' },
        { at: 'form', act: 'print', level: 4, code: [13, 13], say: 'The vendor is paid the net. The 3% is remitted to the Revenue Department.' }
      ],
      code: { lang: 'posting', title: 'FB60, then F-53 · base 100,000.00 THB', lines: [
        'FB60  vendor (AP) invoice',
        '  Dr  Expense / GR-IR          100,000.00',
        '  Dr  Input VAT                  7,000.00',
        '  Cr  Vendor (AP)              107,000.00',
        'F-53  outgoing payment · WHT realised and withheld',
        '  Dr  Vendor (AP)              107,000.00',
        '  Cr  WHT payable                3,000.00',
        '  Cr  Bank                     104,000.00',
        'Base amount                    100,000.00',
        'Input VAT (7%)                   7,000.00',
        'Gross invoice (base + VAT)     107,000.00',
        'WHT withheld (3%) · PND 53       3,000.00',
        'Net paid to vendor             104,000.00'
      ] },
      result: { title: 'Invoice, then payment', head: ['', 'Account', 'Amount'], rows: [
        ['Dr', 'Expense / GR-IR', '100,000.00'],
        ['Dr', 'Input VAT', '7,000.00'],
        ['Cr', 'Vendor (AP)', '107,000.00'],
        ['Dr', 'Vendor (AP)', '107,000.00'],
        ['Cr', 'WHT payable', '3,000.00'],
        ['Cr', 'Bank', '104,000.00']
      ], note: 'Standard illustrative rates: VAT 7%, WHT on services 3%. The journal is predicted first, then proven in FB03.' }
    },
    {
      id: 'fb70', name: 'FB70 · output VAT O7',
      blurb: 'A customer invoice: the core order-to-cash tax test, through to PP30.',
      token: { part: 'doc', label: 'FB70 · O7', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { yaw: 1.14, pitch: .52 },
      steps: [
        { at: 'ftxp', act: 'run', level: 0, code: [3, 5], say: 'O7 is an output tax code: tax type A in FTXP, 7% under TAXTH.' },
        { at: 'ob40', act: 'route3', level: 0, code: [6, 7], say: 'OB40 routes its tax key to the Output VAT GL.' },
        { at: 'post', act: 'stamp', level: 1, code: [8, 8], set: { state: 'posted' }, say: 'FB70 posts the customer invoice with output VAT.' },
        { at: 'acd', act: 'write', level: 2, code: [8, 8], say: 'One auditable line in ACDOCA, drillable to its source document.' },
        { at: 'proof', act: 'inspect', level: 3, code: [8, 8], say: 'FB03: read the tax line items to verify the posting.' },
        { at: 'rpt', act: 'select1', level: 4, code: [9, 9], say: 'RFUMSV00, the advance return, is the VAT report feeding PP30.' },
        { at: 'form', act: 'print', level: 4, code: [10, 10], say: 'Output minus input is the VAT payable for the month, filed on PP30.' }
      ],
      code: { lang: 'config', title: 'Setup workflow · VAT (Tax on Sales/Purchases)', lines: [
        'step 1  OBBG         assign TH -> TAXTH',
        'step 2  FTXP         define codes and rates (7%)',
        '          O7   output tax   tax type A',
        '          A7   input tax    tax type V',
        '          the code\'s own name does not set the type',
        'step 3  OB40         map tax keys -> GL accounts',
        'step 4  FS00         set tax category on GL',
        'step 5  FB60 / FB70  test input and output VAT',
        'step 6  RFUMSV00     run VAT report -> PP30',
        'Output - Input = VAT payable for the month'
      ] },
      result: { title: 'Output VAT · on sales', head: ['Point', 'What is read'], rows: [
        ['SAP mechanism', 'output tax code O7 in FTXP under TAXTH'],
        ['Routing', 'OB40 to the Output VAT GL'],
        ['Posting / form', 'attaches on FB70; reported on PP30']
      ], note: 'The configuration is read in display mode only. It predicts the posting before the test.' }
    },
    {
      id: 'miro', name: 'MIRO · tax code from a PO',
      blurb: 'Integration test: the tax code arrives from a purchase order.',
      token: { part: 'form', label: 'PO · A7' },
      camera: { at: ['ftxp', 'ob40', 'post', 'acd', 'proof'], yaw: .9, pitch: .56, fit: .95 },
      steps: [
        { at: 'ftxp', act: 'run', level: 0, code: [7, 8], say: 'Input code A7, tax type V, now arrives on a purchase order.' },
        { at: 'post', act: 'stamp', level: 1, code: [7, 8], say: 'MIRO, logistics invoice verification: input VAT on a PO-based invoice.' },
        { at: 'acd', act: 'write', level: 2, code: [7, 8], say: 'The document that reaches FI was created by someone else\'s transaction.' },
        { at: 'proof', act: 'inspect', level: 3, code: [11, 11], set: { state: 'signed' }, say: 'Tax review of that FI document, with evidence at each tax-relevant point.' }
      ],
      code: { lang: 'text', title: 'The ladder each object climbs', lines: [
        'UT    developer',
        '      the code does what the technical design says',
        'FUT   functional unit test · behind me',
        '      the object meets the functional design,',
        '      one object at a time, in isolation',
        'SIT   system integration test · now',
        '      end-to-end business scenarios hold together',
        '      across MM, SD, FI and the interfaces',
        'UAT   user acceptance test · next',
        '      the business accepts it',
        'FUT proves the object. SIT proves the business process.'
      ] },
      result: { title: 'What each phase proves', head: ['Phase', 'Proves'], rows: [
        ['FUT', 'the object, one at a time, in isolation'],
        ['SIT', 'the business process, end to end']
      ], note: 'An object can pass FUT perfectly and still fail SIT. Most of the interesting tax defects live in that gap.' }
    },
    {
      id: 'pair', name: 'WHT on the gross: a pair',
      blurb: 'Two documents that differ in exactly one variable. The difference is the cause.',
      token: { part: 'doc', label: 'Doc 19…12', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['ob40', 'post', 'pay', 'proof', 'md', 'acd'], yaw: .86, pitch: .5, fit: .96 },
      steps: [
        { at: 'post', act: 'stamp', level: 1, code: [9, 10], say: 'Document 19…12: an invoice with VAT. Gross 107,000, net 100,000.' },
        { at: 'pay', act: 'clear', level: 1, code: [9, 10], say: 'The payment withheld on the gross 107,000 instead of the net 100,000.' },
        { at: 'pay', act: 'reset', level: 1, code: [11, 12], set: { state: 'error' }, say: 'Document 19…13, same vendor, no VAT: withheld correctly.' },
        { at: 'proof', act: 'inspect', level: 3, code: [4, 5], say: 'One document is an anecdote; a pair is an argument.' },
        { at: 'proof', act: 'flag', level: 3, code: [13, 13], say: 'So the base type on the WHT type is including tax. That ticket gets fixed.' }
      ],
      code: { lang: 'text', title: 'How a defect is worked', lines: [
        '1  Evidence before action',
        '   table trace (SE16N), the document (FB03),',
        '   then the configuration',
        '2  Isolate with a pair',
        '   two documents differing in exactly one variable',
        '3  Three layers, in order',
        '   master data? configuration? what was posted?',
        'TICKET',
        'document 19…12 withheld on the gross 107,000',
        '  instead of the net 100,000,',
        'while document 19…13 with the same vendor and no VAT',
        '  withheld correctly,',
        'so the base type on the WHT type is including tax'
      ] },
      result: { title: 'The pair', head: ['Document', 'VAT', 'Withheld'], rows: [
        ['19…12', 'with VAT', 'on the gross 107,000, not the net 100,000'],
        ['19…13', 'no VAT', 'correctly']
      ], note: 'A ticket that says "WHT is wrong" gets bounced. One defect, one document, one discriminating argument.' }
    },
    {
      id: 'pp36', name: 'Reverse charge · PP36',
      blurb: 'An overseas service used in Thailand: output and input VAT together.',
      token: { part: 'doc', label: 'Import service', opt: { state: 'open', lines: 2 } },
      stream: { count: 1 },
      camera: { yaw: .88, pitch: .64 },
      steps: [
        { at: 'ftxp', act: 'ratio', level: 0, code: [2, 3], say: 'A service paid to an overseas supplier but used in Thailand.' },
        { at: 'ob40', act: 'split', level: 0, code: [4, 5], say: 'The self-assessment tax code books output and input VAT together.',
          emit: [{ token: 'coin', to: 'acd', kind: 'air', label: 'Output VAT' }, { token: 'coin', to: 'acd', kind: 'air', label: 'Input VAT' }] },
        { at: 'post', act: 'stamp', level: 1, code: [1, 1], set: { state: 'posted' }, say: 'Reverse-charge VAT, 7%: common and high-value for an upstream operator.' },
        { at: 'acd', act: 'fan', level: 2, code: [4, 5], say: 'Both tax lines sit in the journal, each traceable to the document.' },
        { at: 'rpt', act: 'select3', level: 4, code: [6, 6], say: 'The output VAT is remitted via PP36.' },
        { at: 'form', act: 'print', level: 4, code: [7, 7], say: 'It is reclaimed as input VAT on PP30 in the next period.' }
      ],
      code: { lang: 'text', title: 'Reverse-charge VAT · imported services', lines: [
        'Reverse-charge VAT · imported services     7% · PP36',
        'Base            service paid to an overseas supplier',
        '                but used in Thailand',
        'SAP mechanism   self-assessment tax code that books',
        '                output and input VAT together',
        'Posting / form  remit output VAT via PP36;',
        '                reclaim as input on PP30 next period',
        'Legal           Revenue Code §83/6',
        'SAP watch       dedicated self-assessment tax code',
        '                + PP36 reporting'
      ] },
      result: { title: 'Two forms, one service', head: ['Form', 'What it carries'], rows: [
        ['PP36', 'output VAT remitted for the overseas supplier'],
        ['PP30, next period', 'the same VAT reclaimed as input']
      ], note: 'Three self-assessed-VAT defects were found, fixed and retested in integration test.' }
    },
    {
      id: 'p1', name: 'P1 · output VAT, wrong GL',
      blurb: 'A representative hypercare incident: isolate the layer, fix, retest.',
      token: { part: 'doc', label: 'Branch 2000', opt: { state: 'error' } },
      stream: { count: 0 },
      camera: { yaw: 1.05, pitch: .66 },
      steps: [
        { at: 'proof', act: 'flag', level: 3, code: [1, 4], say: 'P1, go-live day, 08:40: branch 2000 sales invoices post output VAT to the wrong GL.' },
        { at: 'md', act: 'seek', level: 0, code: [7, 8], say: 'Customer master: reconciliation account and tax classification, not the tax GL.' },
        { at: 'ftxp', act: 'run', level: 0, code: [5, 6], say: 'FTXP sets the rate and the key MWS. The 7% is right, so the cause is not here.' },
        { at: 'ob40', act: 'route1', level: 0, code: [9, 11], say: 'OB40 has no output-VAT GL for key MWS on this path: a default account.' },
        { at: 'ob40', act: 'route2', level: 0, code: [12, 13], set: { state: 'open' }, say: 'Fix: GL 175000 for key MWS, in a transport through QA into production.' },
        { at: 'post', act: 'stamp', level: 1, code: [14, 14], say: 'Retest: re-post the branch 2000 invoice.' },
        { at: 'acd', act: 'write', level: 2, code: [14, 14], say: 'The output VAT line now lands on 175000.' },
        { at: 'proof', act: 'inspect', level: 3, code: [14, 15], set: { state: 'posted' }, say: 'FB03 confirms 175000. Ticket cleared, a regression case left behind.' }
      ],
      code: { lang: 'config', title: 'P1 · Go-live · root cause, fix, retest', lines: [
        'P1 · Go-live     08:40, go-live day',
        'Symptom          branch 2000 sales invoices post the',
        '                 7% output VAT to the wrong GL account',
        '                 the VAT amount is correct',
        'FTXP             defines the rate and the MWS tax key;',
        '                 it sets the key, not the GL behind it',
        'Customer master  reconciliation account, tax class.;',
        '                 not the tax GL: rule it out',
        'OB40             maps each tax key (MWS) to a GL account',
        'CAUSE   no output-VAT GL for key MWS on this path;',
        '        the posting fell to a default account',
        'FIX     add GL 175000 for key MWS in OB40,',
        '        transport through QA into production',
        'RETEST  re-post the invoice, confirm 175000 in FB03,',
        '        clear the ticket, leave a regression case'
      ] },
      result: { title: 'Your first move: where do you look?', head: ['Layer', 'Verdict'], rows: [
        ['FTXP · the tax code', 'plausible, but not it'],
        ['Customer master data', 'unlikely: rule it out'],
        ['OB40 · account determination', 'correct: that is the layer']
      ], note: 'Representative incident; specifics vary. The method: reproduce, isolate the layer, fix in config, retest.' }
    },
    {
      id: 'month', name: 'Month-end · PP30 and PND',
      blurb: 'Ahead on the programme: the first month-end VAT and WHT filings.',
      token: { part: 'file', label: 'Month-end', opt: { state: 'open' } },
      camera: { at: ['acd', 'proof', 'md', 'rpt', 'form'], yaw: 1.14, pitch: .54, fit: .92 },
      steps: [
        { at: 'acd', act: 'read1', level: 2, code: [1, 1], say: 'Every VAT and WHT posting of the month sits in one journal.' },
        { at: 'proof', act: 'inspect', level: 3, code: [6, 6], say: 'FBL1N and FBL5N: reconcile the tax and WHT balances.' },
        { at: 'rpt', act: 'select1', level: 4, code: [2, 2], say: 'RFUMSV00: the advance return for tax on sales/purchases, feeding PP30.' },
        { at: 'rpt', act: 'select2', level: 4, code: [3, 3], say: 'S_P00_07000134: generic withholding-tax reporting, feeding the PND output.' },
        { at: 'form', act: 'print', level: 4, code: [7, 9], set: { state: 'posted' }, say: 'PP30 is due by the 15th of the next month, PND by the 7th.' }
      ],
      code: { lang: 'config', title: 'RUN · Periodic tax reporting', lines: [
        'RUN · Periodic tax reporting',
        'RFUMSV00        Advance Return for Tax on Sales/Purchases',
        'S_P00_07000134  Generic Withholding Tax Reporting',
        'PP30            Thai VAT filing (output/input VAT)',
        'PND 3/53/54     Thai withholding returns & certificates',
        'FBL1N / FBL5N   reconcile tax & WHT balances',
        'Filing deadlines',
        '  PP30  by the 15th of the next month (23rd via e-filing)',
        '  PND   by the 7th (extended for e-WHT)',
        'SAP watch  posting periods, the tax reporting date and',
        '           report-run timing must line up with these dates'
      ] },
      result: { title: 'Two returns, two reports', head: ['Return', 'Fed by', 'Due'], rows: [
        ['PP30 (VAT)', 'RFUMSV00', '15th of the next month, 23rd via e-filing'],
        ['PND (WHT)', 'S_P00_07000134', '7th, extended for e-WHT']
      ], note: 'The first live filing is still ahead. Tested so far: the tax line of the close, its reports, forms and files.' }
    },
    {
      id: 'levy', name: 'Petroleum levy · provision',
      blurb: 'Royalty, SRB and PITA post as period-end GL provisions, not as tax codes.',
      token: { part: 'coin', label: 'Provision' },
      stream: { count: 1 },
      camera: { at: ['ftxp', 'ob40', 'post', 'acd', 'proof'], yaw: .82, pitch: .62, fit: .95 },
      steps: [
        { at: 'ftxp', act: 'zero', level: 0, code: [10, 10], say: 'Royalty, SRB and PITA are not standard transactional tax codes.' },
        { at: 'post', act: 'stamp', level: 1, code: [4, 5], say: 'They land as GL provisions: period-end postings, not per document.' },
        { at: 'acd', act: 'write', level: 2, code: [6, 8], set: { state: 'cleared' }, say: 'Royalty and SRB are deducted first, then PITA on the remaining petroleum profit.' },
        { at: 'proof', act: 'inspect', level: 3, code: [10, 10], say: 'In scope: the right GL accounts and postings exist. Not the legal computation.' }
      ],
      code: { lang: 'text', title: 'Upstream · tax on profit', lines: [
        'Upstream E&P · tax on PROFIT',
        '  Revenue (gas / crude sold)',
        '- Operating cost',
        '- Capital allowance (depreciation)',
        '- Royalty (5-15% gross · PSC 10%)    deductible',
        '- SRB (windfall)                     deductible',
        '= Taxable petroleum profit',
        '- PITA (PSC 20% / concession 50%)',
        '= Company net profit',
        'SAP  period-end GL provisions, never FTXP tax codes'
      ] },
      result: { title: 'How SAP posts the levies', head: ['Levy', 'SAP mechanism'], rows: [
        ['Royalty', 'a cost / royalty GL provision and posting'],
        ['SRB', 'periodic computation provisioned in GL'],
        ['PITA', 'income-tax provision, period-end posting']
      ], note: 'Illustrative, for learning. The computation logic is handed off to specialist provisioning.' }
    },
    {
      id: 'rate', name: 'If the 7% decree lapses',
      blurb: 'A rate decision is not the tester\'s. The proof of the new rate is.',
      token: { part: 'doc', label: 'New rate', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { at: ['ftxp', 'ob40', 'post', 'pay', 'proof'], yaw: 1, pitch: .5, fit: .92 },
      steps: [
        { at: 'ftxp', act: 'ratio', level: 0, code: [1, 3], say: 'The statutory 10% VAT is reduced to 7%, renewed periodically by Royal Decree.' },
        { at: 'ftxp', act: 'run', level: 0, code: [4, 5], say: 'Configuration owners maintain the tax-code rate with validity dates.' },
        { at: 'ob40', act: 'rest', level: 0, code: [7, 7], say: 'The rate decision belongs to the Tax SME, Accountable for the law.' },
        { at: 'post', act: 'stamp', level: 1, code: [11, 12], set: { state: 'posted' }, say: 'In scope: predict what SAP must post, then prove it with test evidence.' },
        { at: 'pay', act: 'rest', level: 1, code: [5, 5], say: 'A rate-change cutover is planned for if the decree lapses.' },
        { at: 'proof', act: 'inspect', level: 3, code: [8, 9], say: 'Responsible for the proof: test design, execution and evidence.' }
      ],
      code: { lang: 'text', title: 'Legal watch-list · VAT-rate Royal Decree', lines: [
        'VAT-rate Royal Decree (7% reduction)',
        '  governs    the statutory 10% VAT reduced to 7%,',
        '             renewed periodically by Royal Decree',
        '  SAP watch  maintain the tax-code rate with validity',
        '             dates; plan for a rate-change cutover',
        'RACI                             Me  Lead  SME  ABAP',
        'Tax requirement & rate decision  C   C     A/R  -',
        'Reading & testing the config     R   A     C    -',
        'Tax test execution               R   A     C    I',
        'OUT OF SCOPE, HANDED OFF',
        '  legal interpretation & rate-setting -> Tax SME',
        '  maintaining configuration & transports -> owners'
      ] },
      result: { title: 'RACI', head: ['Activity', 'Me', 'Lead', 'Tax SME'], rows: [
        ['Tax requirement & rate decision', 'C', 'C', 'A/R'],
        ['Reading & testing the config', 'R', 'A', 'C'],
        ['Tax test execution', 'R', 'A', 'C']
      ], note: 'Reference only, not legal or tax advice. The boundary is the scope.' }
    }
  ]
});
