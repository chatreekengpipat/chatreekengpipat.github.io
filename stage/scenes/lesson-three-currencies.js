/* Scenario stage · lesson-three-currencies.html · worlds "taxline" + "ledger", movers kit.
   A Z: the invoice row runs along the back on a belt (document, rate table,
   three-currency rollers, header, journal). A mobile robot crosses the floor
   diagonally from the journal (the hub) to the payment, and the payment row
   runs along the front on a rail: WHT FX run, adjustment press, WITH_ITEM,
   certificate. Every rate, amount, date and document is on the page. */
CKStage.define('lesson-three-currencies', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  levels: ['Document', 'Rate', 'Columns', 'Journal', 'Payment', 'Filing'],
  camera: { yaw: .42, pitch: .64, fit: 1.08, phone: { pitch: .68, fit: 1.02 } },
  stations: [
    { id: 'inv', part: 'press', at: [-4.8, -2.2], opt: { label: 'FB60', head: 'FB60' }, label: 'Invoice', sub: 'FB60 · MIRO · WRBTR',
      about: 'Every line is stored in the document currency and, at posting, in each currency of the company code: three in TH01.' },
    { id: 'tcurr', part: 'ledger:table', at: [-2.4, -2.2], opt: { name: 'TCURR', rows: 4, row: 2 }, label: 'Rate table', sub: 'OB08 · TCURR · type pair date',
      about: 'TCURR is keyed by rate type, currency pair and valid-from date. Get one of the three wrong and the column is wrong.' },
    { id: 'fx', part: 'rollers', at: [0, -2.2], opt: { label: 'FX', names: ['LC1', 'LC2', 'LC3'] }, label: 'Three columns', sub: 'DMBTR · DMBE2 · DMBE3',
      about: 'Each parallel currency is translated from the document amount, with its own rate type, and rounded on its own line.' },
    { id: 'bkpf', part: 'ledger:table', at: [2.4, -2.2], opt: { name: 'BKPF', rows: 4, row: 3 }, label: 'Header', sub: 'BKPF · WWERT · BUDAT · KURSF',
      about: 'The header translates every line at the translation date WWERT. Read it next to BUDAT before writing an expected value.' },
    { id: 'acdoca', part: 'ledger:slabs', at: [4.8, -2.2], opt: { name: 'ACDOCA', layers: 3, tags: ['HSL', 'KSL', 'OSL'] }, label: 'Journal', sub: 'ACDOCA · 0L · 2L',
      about: 'The universal journal carries all three local currencies, once per ledger: 0L and the tax-valuation ledger 2L.' },
    { id: 'pay', part: 'clamp', at: [-4.8, 2.2], opt: { label: 'F-53' }, label: 'Payment', sub: 'F-53 · F110 · BSAK-AUGBL',
      about: 'The program starts from payments and finds each invoice through the clearing number BSAK-AUGBL.' },
    { id: 'adj', part: 'gearbox', at: [-2.4, 2.2], opt: { label: 'WHT FX', outputs: 3 }, label: 'WHT FX run', sub: 'SA38 · test run, then update',
      about: 'A batch job runs it every business morning, after the rates are loaded. Test run is the default; a reversal is always manual.' },
    { id: 'post', part: 'press', at: [0, 2.2], opt: { label: 'ADJUSTMENT', head: 'SA' }, label: 'Adjustment', sub: 'doc type SA · 1000000761',
      about: 'Its own document takes the withholding off at the booked value and puts it on at the revalued value; the difference goes to realised FX.' },
    { id: 'withitem', part: 'ledger:table', at: [2.4, 2.2], opt: { name: 'WITH_ITEM', rows: 4, row: 2 }, label: 'Filing values', sub: 'WITH_ITEM · revalued THB',
      about: 'The program overwrites the THB base and amount in WITH_ITEM and keeps the originals in a custom table.' },
    { id: 'cert', part: 'printer', at: [4.8, 2.2], opt: { label: '50 TAWI' }, label: 'Certificate', sub: '50 Tawi · PND3 · PND53 · PND54',
      about: 'Thai withholding returns and the 50 Tawi are in THB, valued at the rate in force on the payment date.' }
  ],
  tracks: [
    { id: 'invoice', kind: 'belt', via: ['inv', 'tcurr', 'fx', 'bkpf', 'acdoca'] },
    { id: 'cross', kind: 'amr', via: ['acdoca', [4.2, 0], [-4.2, 0], 'pay'], opt: { radius: .7 } },
    { id: 'payment', kind: 'rail', via: ['pay', 'adj', 'post', 'withitem', 'cert'] }
  ],
  scenarios: [
    {
      id: 'eur', name: 'EUR invoice · 3 columns',
      blurb: 'One line, four amounts: the document amount and three translations of it.',
      token: { part: 'doc', label: '1900000447', opt: { state: 'open' } },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 1], say: 'FB60: a EUR invoice of 8,150.00, what the vendor billed.' },
        { at: 'tcurr', act: 'read', level: 1, code: [2, 3], say: 'TCURR, kept in OB08: a rate is a type, a pair and a date.' },
        { at: 'fx', act: 'convert', level: 2, code: [4, 4], say: 'LC1 · THB: 8,150.00 × 42.60 = 347,190.00.' },
        { at: 'fx', act: 'adjust2', level: 2, code: [5, 5], say: 'LC2 · USD: 8,150.00 × 42.4606 ÷ 36.40 = 9,506.98, from the EUR amount.' },
        { at: 'fx', act: 'adjust3', level: 2, code: [6, 6], say: 'LC3 · tax currency: 8,150.00 × 42.2454 ÷ 36.20 = 9,511.05.' },
        { at: 'bkpf', act: 'read', level: 3, code: [7, 7], say: 'BKPF keeps the rate and the translation date WWERT for every line.' },
        { at: 'acdoca', act: 'write', level: 3, code: [8, 9], set: { state: 'posted' }, say: 'ACDOCA, ledgers 0L and 2L: WSL, HSL, KSL, OSL. Each column sums to 0.00.' }
      ],
      code: { lang: 'text', title: 'Three conversions · 1900000447', lines: [
        'Document  EUR  8,150.00             WRBTR   WSL',
        'TCURR     rate type, currency pair, valid-from date',
        'OB08      three rate types side by side',
        'LC1  THB  8,150.00 x 42.60           = 347,190.00',
        'LC2  USD  8,150.00 x 42.4606 / 36.40 =   9,506.98',
        'LC3  tax  8,150.00 x 42.2454 / 36.20 =   9,511.05',
        'BKPF      WWERT, by default the posting date',
        'ACDOCA    HSL  KSL  OSL  in 0L and in 2L',
        'each column sums to 0.00 on its own',
        'key user: 347,190.00 / 36.40 = 9,538.19   never'
      ] },
      result: { title: 'One line, four amounts', head: ['Amount', 'BSEG', 'Value'], rows: [
        ['Document · EUR', 'WRBTR', '8,150.00'],
        ['LC1 · THB', 'DMBTR', '347,190.00'],
        ['LC2 · group, USD', 'DMBE2', '9,506.98'],
        ['LC3 · tax currency', 'DMBE3', '9,511.05']
      ], note: 'Three conversions, not one divided twice. The key user\'s 31.21 is the gap between two EUR rates.' }
    },
    {
      id: 'cent', name: 'The stray cent',
      blurb: 'Each currency is rounded on its own line, so a column can miss by a cent.',
      token: { part: 'doc', label: 'EUR 8,720.50', opt: { state: 'open', lines: 3 } },
      camera: { at: ['fx', 'bkpf', 'acdoca'], yaw: .5, pitch: .55, fit: .74 },
      steps: [
        { at: 'fx', act: 'convert', level: 2, code: [1, 3], say: 'Each line is translated and rounded alone: 9,506.98 and 665.49 in LC2.' },
        { at: 'fx', act: 'adjust2', level: 2, code: [4, 5], say: 'The lines sum to 10,172.47. The vendor line, translated once: 10,172.46.' },
        { at: 'acdoca', act: 'write', level: 3, code: [6, 7], set: { state: 'posted' }, say: 'The 0.01 lands on its own line: 0.00 in EUR and THB, the cent in LC2.' },
        { at: 'acdoca', act: 'fan', level: 3, code: [8, 9], say: 'Each column sums to zero. Two half-cents explain 0.01; they never explain 1.90.' }
      ],
      code: { lang: 'text', title: 'The LC2 cent · x 1.1665', lines: [
        'Line              EUR       LC2 before    posts',
        'Consulting fees   8,150.00  9,506.97500   9,506.98',
        'Input VAT           570.50    665.48825     665.49',
        'Sum of the lines  8,720.50                10,172.47',
        'Vendor, once      8,720.50  10,172.46325 10,172.46',
        'gap to carry                              0.01',
        'its own line: 0.00 EUR, 0.00 THB, 0.01 in LC2',
        'check: each column sums to zero',
        'two lines, two half-cents: 0.01 yes, 1.90 no'
      ] },
      result: { title: 'Gap to carry', head: ['Line', 'EUR', 'LC2', 'LC3'], rows: [
        ['Consulting fees', '8,150.00', '9,506.98', '9,511.05'],
        ['Input VAT', '570.50', '665.49', '665.77'],
        ['Sum of the two lines', '8,720.50', '10,172.47', '10,176.82'],
        ['Vendor line, once', '8,720.50', '10,172.46', '10,176.82'],
        ['Gap to carry', '', '0.01', '0.00']
      ], note: 'A line of 0.00 THB carries a rounding cent in LC2. Anything bigger than rounding is worth tracing.' }
    },
    {
      id: 'whtfx', name: 'WHT FX at payment',
      blurb: 'The return wants the payment-date rate. The ledger booked the invoice rate.',
      token: { part: 'doc', label: 'USD 12,480.00', opt: { state: 'open' } },
      steps: [
        { at: 'inv', act: 'stamp', level: 0, code: [1, 2], say: 'USD invoice 12,480.00 + 7% VAT, posted 12.10.2026. W2 / S3: 3% at payment.' },
        { at: 'tcurr', act: 'read', level: 1, code: [3, 3], say: 'Type M for 12.10.2026 is 36.50: the rate the invoice header keeps.' },
        { at: 'pay', act: 'clear', level: 4, code: [4, 5], say: 'Payment 1500000218, Wednesday 28.10.2026: 374.40 USD withheld, booked 13,665.60.' },
        { at: 'adj', act: 'select1', level: 4, code: [6, 6], say: 'The rate date counts back one business day: 27.10.2026, type M 36.215.' },
        { at: 'adj', act: 'run1', level: 4, code: [7, 7], say: 'Test run: 374.40 × 36.215 = 13,558.90 THB, 106.70 less liability.' },
        { at: 'post', act: 'stamp', level: 5, code: [8, 11], set: { state: 'posted' }, say: 'Update run posts 1000000761: off 2160100 at 13,665.60, on 2160200 at 13,558.90.' },
        { at: 'withitem', act: 'write', level: 5, code: [12, 12], say: 'WITH_ITEM now holds 13,558.90. The originals go to a custom table.' },
        { at: 'cert', act: 'print', level: 5, code: [13, 13], say: 'The 50 Tawi reads WITH_ITEM: 13,558.90 THB, the value the return wants.' }
      ],
      code: { lang: 'posting', title: 'WHT FX adjustment · 1000000761', lines: [
        'Invoice  12.10.2026  USD 12,480.00 + 7% VAT',
        '         W2 / S3  3% at payment',
        'M 12.10.2026  36.50   the invoice header',
        'Payment  1500000218  28.10.2026  374.40 USD withheld',
        '         374.40 x 36.50  = 13,665.60 THB booked',
        'M 27.10.2026  36.215  previous business day',
        '         374.40 x 36.215 = 13,558.90 THB to file',
        'SA  1000000761',
        '  40  2160100  WHT payable (as booked)   13,665.60',
        '  50  2160200  WHT payable (filing rate) 13,558.90-',
        '  50  7900100  Realised FX difference       106.70-',
        'WITH_ITEM  base and amount overwritten in THB',
        '50 Tawi    13,558.90 THB'
      ] },
      result: { title: 'Adjustment document 1000000761', head: ['PK', 'Account', 'Amount'], rows: [
        ['40', '2160100 WHT payable (as booked)', '13,665.60'],
        ['50', '2160200 WHT payable (filing rate)', '13,558.90-'],
        ['50', '7900100 Realised FX difference', '106.70-']
      ], note: 'Balanced: 13,665.60 = 13,558.90 + 106.70. The liability fell, so the difference is a gain.' }
    },
    {
      id: 'norate', name: 'No rate, no posting',
      blurb: 'The program never falls back to an older rate. The line turns red.',
      token: { part: 'doc', label: '150.00 EUR', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['pay', 'adj', 'post', 'withitem'], yaw: .4, pitch: .52, fit: .82 },
      steps: [
        { at: 'pay', act: 'clear', level: 4, code: [1, 1], say: 'Payment 1500000222: 150.00 EUR on 30.10.2026. The program starts from payments.' },
        { at: 'adj', act: 'select2', level: 4, code: [2, 3], say: 'It counts back to the rate date and reads the rate table. No rate is there.' },
        { at: 'adj', act: 'run2', level: 4, code: [4, 4], say: 'Test run: the line is red, Rate not found. No fallback to an older rate.' },
        { at: 'post', act: 'reject', level: 5, code: [5, 6], set: { state: 'error' }, say: 'Update run: the red line is untouched. Nothing posts until the rate is loaded.' }
      ],
      code: { lang: 'text', title: 'Test run · then update run', lines: [
        'selection  payments, withholding at payment',
        'OK  1500000218  374.40 USD  27.10.2026  106.70-',
        'X   1500000222  150.00 EUR  30.10.2026',
        '    Rate not found: never an older rate',
        'update run  green lines get a document',
        '            the red line is untouched',
        'load the rate in OB08, run again'
      ] },
      result: { title: 'Update run', head: ['Payment', 'Withheld', 'Status'], rows: [
        ['1500000218', '374.40 USD', '1000000761 posted'],
        ['1500000222', '150.00 EUR', 'Rate not found']
      ], note: 'No rate, no posting. Load the rate and run again.' }
    },
    {
      id: 'reverse', name: 'Reversal, values back',
      blurb: 'The reversal takes one adjustment document and restores WITH_ITEM.',
      token: { part: 'doc', label: '1000000761', opt: { state: 'posted' } },
      camera: { at: ['adj', 'post', 'withitem', 'cert'], yaw: .62, pitch: .54, fit: .82 },
      steps: [
        { at: 'adj', act: 'select3', level: 4, code: [1, 2], say: 'The reversal option of the same program takes one adjustment document.' },
        { at: 'post', act: 'stamp', level: 5, code: [3, 4], set: { state: 'cleared' }, say: 'It reverses only documents this program created, at the original rates.' },
        { at: 'withitem', act: 'write', level: 5, code: [5, 6], say: 'WITH_ITEM gets the saved values back: 13,665.60, the booked value.' },
        { at: 'withitem', act: 'read', level: 5, code: [7, 7], say: 'Check: the payment document is not touched. Only the direction differs.' }
      ],
      code: { lang: 'text', title: 'Reversal · same program', lines: [
        'option     reversal, one adjustment document',
        'input      1000000761',
        'scope      only documents this program created',
        'posts      the mirror, to the cent, never re-translated',
        'WITH_ITEM  originals back from the custom table',
        '           13,558.90 -> 13,665.60 as booked',
        'payment    1500000218 untouched'
      ] },
      result: { title: 'Test pair', head: ['Pair', 'Must differ', 'Must not'], rows: [
        ['Update run, then reversal', 'WITH_ITEM back to the booked values', 'the payment document']
      ], note: 'A reversal brings back the booked values. It mirrors the original to the cent.' }
    }
  ]
});
