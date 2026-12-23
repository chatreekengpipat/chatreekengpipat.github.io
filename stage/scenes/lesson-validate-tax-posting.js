/* Scenario stage · lesson-validate-tax-posting.html · worlds "systems" + "ledger" + "taxline", movers kit.
   A review line with a rework loop. The main line runs straight through the
   middle: expected values, FB03, SE16N, the compare bench, sign-off, and an arm
   stores the evidence at the back. A failed compare is lifted by an arm into
   the defect bin in front, a belt takes it to the classify board, and a mobile
   robot brings a re-posted document back to the start. The test script is the
   hub. Every document, amount, segment and wording is on the page. */
CKStage.define('lesson-validate-tax-posting', {
  world: ['systems', 'ledger', 'taxline'],
  hub: 'script',
  levels: ['Expected', 'Views', 'Tables', 'Compare', 'Classify', 'Verdict'],
  camera: { at: ['desk', 'fb03', 'se16n', 'bench', 'stamp', 'vault', 'script', 'bin', 'board'], yaw: .55, pitch: .7, fit: 1, phone: { pitch: .72, fit: .98 } },
  stations: [
    { id: 'desk', part: 'taxline:desk', at: [-5, .3], opt: { label: 'EXPECTED' }, label: 'Expected', sub: 'computed before FB03',
      about: 'If I open the document first, I end up agreeing with it. Every number is computed from the scenario before I look.' },
    { id: 'fb03', part: 'ledger:exploder', at: [-2.6, .3], opt: { name: 'FB03', tags: ['BKPF', 'BSEG', 'BSET'] }, label: 'FB03 views', sub: 'six views · ledger 0L',
      about: 'Each view shows one truth and hides another: identity in the header, split and segment in the ledger view, base in Taxes.' },
    { id: 'se16n', part: 'ledger:console', at: [-.2, .3], opt: { name: 'SE16N', rows: 3 }, label: 'Tables', sub: 'SE16N · BSET · WITH_ITEM',
      about: 'With many documents I read the tables in SE16N for all of them at once, then capture FB03 per document.' },
    { id: 'bench', part: 'bench', at: [2.3, .3], opt: { checks: 4, failAt: 3 }, label: 'Compare', sub: '16 fields · base × rate',
      about: 'Sixteen fields, from header to universal journal, one rule for each. Base times rate must give the amount, within 0.01.' },
    { id: 'stamp', part: 'stamp', at: [4.8, .3], opt: { name: 'SIGN-OFF' }, label: 'Sign-off', sub: 'as expected result',
      about: 'A pass is short and in the agreed wording. The first line is always the FI document number.' },
    { id: 'vault', part: 'vault', at: [4.8, -2.3], flip: true, opt: { name: 'EVIDENCE' }, label: 'Evidence', sub: 'one block per step',
      about: 'Evidence a stranger can verify: the whole screen, ledger 0L zoomed out, tight red boxes, one-line captions.' },
    { id: 'script', part: 'controller', at: [.6, -2.3], opt: { name: 'TEST SCRIPT', deck: .62 }, label: 'Test script', sub: 'step · expected · actual',
      about: 'The script step reads: post the supplier invoice, then Validate Tax Posting. Each step gets its own evidence block.' },
    { id: 'bin', part: 'bin', at: [3.6, 2.6], flip: true, opt: { name: 'DEFECT' }, label: 'Variance', sub: 'expected against actual',
      about: 'A difference between posted and expected. It is not a defect until it has been classified.' },
    { id: 'board', part: 'desk', at: [1.2, 2.6], flip: true, opt: { name: 'CLASSIFY' }, label: 'Classify', sub: 'four kinds, one is a defect',
      about: 'Defect, agreed design decision, test-data problem or reviewer error. Only the first is raised as a defect.' }
  ],
  tracks: [
    { id: 'review', kind: 'ledger:rail', via: ['desk', 'fb03', 'se16n'] },
    { id: 'toBench', kind: 'arm', via: ['se16n', 'bench'], opt: { grip: .42 } },
    { id: 'pass', kind: 'belt', via: ['bench', 'stamp'] },
    { id: 'store', kind: 'arm', via: ['stamp', 'vault'], opt: { base: [5.9, -1], turn: 1.5708, grip: .3 } },
    { id: 'fail', kind: 'arm', via: ['bench', 'bin'], opt: { base: [3.9, 1.4], grip: .3 } },
    { id: 'triage', kind: 'belt', via: ['bin', 'board'] },
    { id: 'repost', kind: 'amr', via: ['board', [-5.8, 2.6], 'desk'], opt: { radius: .7 } }
  ],
  scenarios: [
    {
      id: 'pass', name: 'Supplier invoice · pass',
      blurb: 'D7 on 200,000.00, two segments, withholding at payment: every field as expected.',
      token: { part: 'systems:doc', label: '1900000481' },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 3], say: 'Expected first, from the scenario: D7, base 200,000.00, tax 14,000.00.' },
        { at: 'fb03', act: 'open', level: 1, code: [4, 5], say: 'FB03 1900000481, ledger 0L: six lines. Splitting divides vendor and tax by segment.' },
        { at: 'se16n', act: 'type', level: 2, code: [6, 6], say: 'SE16N on BSET: one row for D7, 200,000.00 and 14,000.00.' },
        { at: 'se16n', act: 'run', level: 2, code: [7, 7], say: 'WITH_ITEM: W2, S3, base 200,000.00, amount 0.00. It posts at payment.' },
        { at: 'bench', act: 'test', level: 3, code: [8, 8], say: 'Sixteen fields compared. Split 75%: 10,500.00, and the last line takes 3,500.00.' },
        { at: 'stamp', act: 'approve', level: 5, code: [9, 15], say: 'All line items have correct TAX parameters, as expected result.' },
        { at: 'vault', act: 'store', level: 5, code: [9, 9], say: 'One evidence block per step. The first line is the FI document number.' }
      ],
      code: { lang: 'text', title: 'The written result · 1900000481', lines: [
        'Expected  D7  base 200,000.00  tax 14,000.00',
        '          W2 / S3  base 200,000.00, amount at payment',
        '          split 75% / 25%: 10,500.00 + 3,500.00',
        'FB03      TH01 1900000481 2026  ledger 0L, six lines',
        '          Taxes: one row per tax code',
        'SE16N     BSET  D7  200,000.00  14,000.00',
        '          WITH_ITEM  W2  S3  200,000.00  0.00',
        'compare   16 fields, header to universal journal',
        'Accounting Document: 1900000481',
        'Company Code: TH01 · Fiscal Year: 2026',
        'Tax Code D7, Tax Base 200,000.00, Tax Amount 14,000.00',
        'WHT type W2, code S3; amount posts at payment.',
        'Business Place 0001; BP Branch Code 00000 = BP master',
        'Segment SEG-A and SEG-B per cost centre on all lines',
        'All line items have correct TAX parameters.'
      ] },
      result: { title: 'The written result', head: ['Field', 'Value'], rows: [
        ['Accounting Document', '1900000481'],
        ['Tax Code · Base · Amount', 'D7 · 200,000.00 · 14,000.00'],
        ['WHT type · code', 'W2 · S3, amount posts at payment'],
        ['Business Place · Branch Code', '0001 · 00000'],
        ['Segment', 'SEG-A and SEG-B per cost centre']
      ], note: 'A pass is short and in the agreed wording, ending "as expected result".' }
    },
    {
      id: 'base', name: 'Total ties, base does not',
      blurb: 'The total and the VAT match the paper. The tax base does not.',
      token: { part: 'systems:doc', label: '127,000.00' },
      stream: { count: 0 },
      camera: { at: ['desk', 'fb03', 'se16n', 'bench', 'bin'], yaw: .45, pitch: .58, fit: .9 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 3], say: 'Spare parts 100,000.00 at 7%, books 20,000.00 with no VAT. Expected base 100,000.00.' },
        { at: 'fb03', act: 'open', level: 1, code: [4, 5], say: 'Total 127,000.00, VAT line 7,000.00. Both match the vendor\'s paper.' },
        { at: 'fb03', act: 'close', level: 1, code: [6, 6], say: 'Then Taxes: V7, base 120,000.00. The books line was coded V7 too.' },
        { at: 'bench', act: 'fail', level: 3, code: [7, 8], say: '7% of 120,000.00 is 8,400.00. Base and amount cannot both be right.' },
        { at: 'bin', act: 'drop', level: 4, code: [9, 10], say: 'Tax keyed by hand, the warning passed: the base is 20,000.00 too high.' }
      ],
      code: { lang: 'text', title: 'The total matched; the base did not', lines: [
        'Scenario  spare parts 100,000.00 at 7%',
        '          technical books 20,000.00, no VAT',
        'Expected  base 100,000.00   VAT 7,000.00',
        'Paper     total 127,000.00  VAT 7,000.00',
        'FB03      total 127,000.00  VAT line 7,000.00',
        'Taxes     V7  base 120,000.00  tax 7,000.00',
        'Rule      tax = base x rate, at most 0.01 apart',
        '          120,000.00 x 7% = 8,400.00, posted 7,000.00',
        'Found     the books line carries V7',
        '          purchase tax report base 20,000.00 too high'
      ] },
      result: { title: 'Expected against posted', head: ['Field', 'Expected', 'Posted'], rows: [
        ['Total', '127,000.00', '127,000.00'],
        ['VAT', '7,000.00', '7,000.00'],
        ['Tax base', '100,000.00', '120,000.00']
      ], note: 'A check that stops at the total would pass it. The base going to the tax report was 20,000.00 too high.' }
    },
    {
      id: 'segment', name: 'Split line, wrong segment',
      blurb: 'The split tax line shows SEG-B in 0L and SEG-A in 2L: a defect, reproduced.',
      token: { part: 'systems:doc', label: '1900000489' },
      stream: { count: 0 },
      camera: { at: ['desk', 'fb03', 'bench', 'bin', 'board'], yaw: .38, pitch: .58, fit: .86 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [7, 8], say: 'Expected: cost centre 201010, profit centre 2010, so segment SEG-B.' },
        { at: 'fb03', act: 'open', level: 1, code: [5, 5], say: 'Ledger 0L, line 000006, the VAT split from cost centre 201010: SEG-B.' },
        { at: 'fb03', act: 'close', level: 1, code: [6, 6], say: 'Other Ledger, 2L, the same line: segment SEG-A.' },
        { at: 'bench', act: 'fail', level: 3, code: [6, 8], say: 'Design says the same segment in every ledger. The data was right.' },
        { at: 'bin', act: 'drop', level: 4, code: [9, 9], say: 'Reproduced on 1900000491, same set-up, other vendor. It is a defect.' },
        { at: 'board', act: 'write', level: 4, code: [1, 4], say: 'Action wanted: correct the segment of split tax lines in 2L to equal 0L.' }
      ],
      code: { lang: 'text', title: 'A defect note, written to be acted on', lines: [
        'Title: Segment of split VAT line differs between',
        '  leading ledger and tax ledger',
        'Action wanted: Please correct the segment of split',
        '  tax lines in ledger 2L so it equals ledger 0L.',
        'Document: TH01 1900000489 2026, ledger line 000006',
        'However, Segment in ledger 2L shows SEG-A.',
        'Expected SEG-B, as in ledger 0L: cost centre 201010',
        '  belongs to profit centre 2010, segment SEG-B.',
        'Reproduced on: TH01 1900000491 2026, other vendor.',
        'Evidence: ledger 0L, ledger 2L, cost centre master'
      ] },
      result: { title: 'Ledger line 000006', head: ['Ledger', 'Segment', 'Expected'], rows: [
        ['0L', 'SEG-B', 'SEG-B'],
        ['2L', 'SEG-A', 'SEG-B']
      ], note: 'The system breaks its own design, the data is right, a second document repeats it: a defect.' }
    },
    {
      id: 'testdata', name: 'Service code on goods',
      blurb: 'The code was copied from the purchase order: test data, fixed and retested.',
      token: { part: 'systems:doc', label: 'goods invoice' },
      stream: { count: 0 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 2], say: 'Expected: goods take V7. The tax code is the one the scenario prescribes.' },
        { at: 'fb03', act: 'open', level: 1, code: [3, 3], say: 'Column Tx: the invoice carries a service tax code on goods.' },
        { at: 'bench', act: 'fail', level: 3, code: [3, 4], say: 'Tax code differs from the scenario. The system did what it was told.' },
        { at: 'bin', act: 'drop', level: 4, code: [4, 5], say: 'It copied the code faithfully from the purchase order: a test-data problem.' },
        { at: 'board', act: 'write', level: 4, code: [6, 6], say: 'Not raised as a defect. The step owner fixes the order and re-posts.' },
        { at: 'desk', act: 'inspect', level: 0, code: [7, 7], say: 'The re-posted document comes back. Expected values are written first again.' },
        { at: 'bench', act: 'retest', level: 3, code: [8, 8], say: 'Retest: V7 on goods, as the scenario prescribes. The red lamp clears.' },
        { at: 'stamp', act: 'approve', level: 5, code: [9, 9], say: 'All line items have correct TAX parameters, as expected result.' }
      ],
      code: { lang: 'text', title: 'Classify before you raise', lines: [
        'Tax code   BSEG-MWSKZ, column Tx',
        '           goods V7, domestic service D7, foreign S7',
        'Found      a service tax code on goods',
        'Cause      copied faithfully from the purchase order',
        'Kind       test-data problem: did what it was told',
        'Goes to    the step owner, to fix and post again',
        'Retest     expected values first, then the new document',
        'Tax code   V7 on goods',
        'Verdict    as expected result'
      ] },
      result: { title: 'Four explanations, one defect', head: ['Kind', 'What happened'], rows: [
        ['Defect', 'the system breaks its own design'],
        ['Agreed design decision', 'looks wrong, was decided'],
        ['Test-data problem', 'the system did what it was told'],
        ['Reviewer error', 'my expected value was wrong']
      ], note: 'Raising the other three costs every team a day. This one went back to the step owner.' }
    },
    {
      id: 'payment', name: 'Payment · WHT from base',
      blurb: 'Pattern 3: the withholding is born at the payment, from the invoice base.',
      token: { part: 'systems:doc', label: '1500000252' },
      camera: { at: ['desk', 'fb03', 'se16n', 'bench', 'stamp', 'vault'], yaw: .62, pitch: .56, fit: .88 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 1], say: 'Pattern 3: tax moves later. The base comes from the invoice it clears.' },
        { at: 'fb03', act: 'open', level: 1, code: [2, 3], say: 'F-53 payment 1500000252, 30.11.2026: the vendor is cleared at 214,000.00.' },
        { at: 'se16n', act: 'type', level: 2, code: [4, 4], say: 'WITH_ITEM: W2, S3, base 200,000.00. 3% of the base is 6,000.00.' },
        { at: 'bench', act: 'test', level: 3, code: [5, 6], say: 'Never the gross: 3% of 214,000.00 is 6,420.00, wrong by 420.00.' },
        { at: 'stamp', act: 'approve', level: 5, code: [7, 7], say: 'The bank pays out less and the withholding line takes the difference.' },
        { at: 'vault', act: 'store', level: 5, code: [8, 8], say: 'ACDOCA, leading ledger: each line compared with the shares written first.' }
      ],
      code: { lang: 'text', title: 'Rule 2 · from the base, never the gross', lines: [
        'Pattern 3  payment with withholding',
        'Payment    F-53  1500000252  30.11.2026',
        '           vendor cleared at 214,000.00',
        'WITH_ITEM  W2  S3  base 200,000.00',
        'Expected   3% of 200,000.00 = 6,000.00',
        '           3% of 214,000.00 = 6,420.00  wrong by 420.00',
        'Posting    bank pays out less, WHT takes the difference',
        'ACDOCA     leading ledger, each line against its share'
      ] },
      result: { title: 'Withholding at payment', head: ['Road', 'Arithmetic', 'Amount'], rows: [
        ['From the base', '3% of 200,000.00', '6,000.00'],
        ['From the gross', '3% of 214,000.00', '6,420.00'],
        ['Gap', 'the withholding on the VAT', '420.00']
      ], note: 'The beam only levels when the withholding is computed from the base.' }
    },
    {
      id: 'none', name: 'Goods receipt · no tax',
      blurb: 'Pattern 1: the absence of tax has to be shown, not assumed.',
      token: { part: 'systems:doc', label: 'goods receipt' },
      camera: { at: ['desk', 'fb03', 'se16n', 'bench', 'stamp'], yaw: .5, pitch: .56, fit: .86 },
      steps: [
        { at: 'desk', act: 'inspect', level: 0, code: [1, 3], say: 'Pattern 1: a goods receipt carries no tax. No row in BSET, none in WITH_ITEM.' },
        { at: 'fb03', act: 'open', level: 1, code: [4, 5], say: 'Columns Tx and WT are blank. Segment and the three currencies still apply.' },
        { at: 'se16n', act: 'type', level: 2, code: [6, 6], say: 'Shown, not assumed: SE16N on the tax table with the document key.' },
        { at: 'se16n', act: 'empty', level: 2, code: [7, 7], say: 'No rows. The tax table proves there is no tax line.' },
        { at: 'stamp', act: 'approve', level: 5, code: [8, 8], say: 'N/A - material document, no tax line. The reason fits the document.' }
      ],
      code: { lang: 'text', title: 'Pattern 1 · no tax', lines: [
        'Pattern 1  goods receipt, goods issue,',
        '           service entry, plain payment',
        'Expected   no row in BSET, none in WITH_ITEM',
        'FB03       Tx and WT blank on every line',
        '           still check segment and three currencies',
        'SE16N      BSET with the document key',
        '           no rows',
        'Verdict    N/A - material document, no tax line'
      ] },
      result: { title: 'N/A wording', head: ['Situation', 'N/A wording I use'], rows: [
        ['Goods receipt, goods issue', 'N/A - material document, no tax line'],
        ['Invoice without withholding', 'N/A - no WHT on this document'],
        ['No partner line', 'BP Branch Code N/A - no vendor / customer line']
      ], note: 'The N/A reason must fit the document, or the reader learns the check was not done.' }
    }
  ]
});
