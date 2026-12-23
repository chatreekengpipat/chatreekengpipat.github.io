/* Scenario stage · lesson-segment-derivation.html · worlds "taxline" + "ledger", movers kit.
   Two lanes that merge, then two readers. Far lane: the standard chain, cost object to
   profit centre. Near lane: the two mapping questions of the substitution. Two arms set
   the line on the splitter, a belt carries it to ACDOCA (the hub), and it ends at the
   listing by regime or at the zero balance per segment.
   Every T-code, table, account, date and amount below is on the page; nothing is added. */
CKStage.define('lesson-segment-derivation', {
  world: ['taxline', 'ledger'],
  hub: 'acdoca',
  tags: 'S',
  levels: ['Line input', 'Master data', 'Rule', 'Ledger line', 'Readers'],
  camera: { yaw: .5, pitch: .58 },
  stations: [
    { id: 'obj', part: 'ledger:archive', at: [-4.8, -1.7], opt: { name: 'CSKS' }, label: 'Cost object', sub: 'KS03 · KO03 · CJ13',
      about: 'A posting line names a cost object. The cost object\'s master record names a profit centre: CSKS-PRCTR, AUFK-PRCTR or PRPS-PRCTR. Each line has exactly one real cost object.' },
    { id: 'pc', part: 'ledger:cabinet', at: [-2.4, -1.7], opt: { name: 'CEPC', drawer: 6, drawer2: 11 }, label: 'Profit centre', sub: 'KE53 · CEPC-SEGMENT',
      about: 'The profit centre\'s master record names a segment. One profit centre carries exactly one segment: here SEG-A on 1010 and SEG-B on 2010.' },
    { id: 'gl', part: 'ledger:table', at: [-4.8, 1.7], opt: { name: 'G/L MAP', rows: 4, row: 2 }, label: 'G/L mapping', sub: 'account + date · always wins',
      about: 'Company code + G/L account + posting date inside the row\'s validity. For accounts that belong to one regime whatever they are posted with, such as long-term loans.' },
    { id: 'co', part: 'ledger:table', at: [-2.4, 1.7], opt: { name: 'OBJ MAP', rows: 3, row: 2 }, label: 'Object mapping', sub: 'cost centre + date',
      about: 'Company code + cost centre, with the internal order where the row names one, + posting date inside validity. For cost objects whose regime differs from their profit centre\'s, like 101020.' },
    { id: 'split', part: 'splitter', at: [0, -.34], opt: { label: 'SPLIT', lanes: 2, lane: 2 }, label: 'Splitting', sub: 'vendor and tax lines',
      about: 'Document splitting gives the vendor and tax lines, which have no cost object, the segments of the expense lines, in proportion to their amounts. It works on segments the substitution has already written.' },
    { id: 'acdoca', part: 'ledger:slabs', at: [2.4, 0], opt: { name: 'ACDOCA', layers: 3 }, label: 'Ledger line', sub: 'ACDOCA · SEGMENT · PRCTR',
      about: 'One row per split line, so the tax line appears once per segment. The evidence quoted in a test result. Read the leading ledger, 0L.' },
    { id: 'rep', part: 'gearbox', at: [4.8, -1.7], opt: { label: 'BY REGIME', outputs: 2 }, label: 'Tax by regime', sub: 'reads the posted tax lines',
      about: 'A listing by regime reads the segment of the posted tax line. If the split was wrong, the report is wrong while the VAT amount itself is right.' },
    { id: 'fagl', part: 'balance', at: [4.8, 1.7], opt: { label: 'FAGLL03H' }, label: 'Zero balance', sub: 'FAGLL03H · per segment',
      about: 'With document splitting each segment of a document balances to zero. FAGLL03H, leading ledger, with the segment as a selection: expense plus tax minus vendor.' }
  ],
  tracks: [
    { id: 'chain', kind: 'rail', via: ['obj', 'pc'] },
    { id: 'ladder', kind: 'rail', via: ['gl', 'co'] },
    { id: 'std', kind: 'arm', via: ['pc', 'split'], opt: { base: [-1.9, -.6] } },
    { id: 'subst', kind: 'arm', via: ['co', 'split'], opt: { base: [-1.9, .45] } },
    { id: 'post', kind: 'belt', via: ['split', 'acdoca'] },
    { id: 'list', kind: 'belt', via: ['acdoca', 'rep'] },
    { id: 'prove', kind: 'belt', via: ['acdoca', 'fagl'] }
  ],
  scenarios: [
    {
      id: 'two', name: 'Two segments, 60:40',
      blurb: 'Two cost centres, one tax line. Which regime claims the 7,000.00?',
      token: { part: 'doc', label: 'VAT 7,000.00', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'obj', act: 'fetch', level: 0, code: [1, 2], say: 'KS03: cost centre 101010 names profit centre 1010. Cost centre 201010 names 2010.' },
        { at: 'pc', act: 'open', level: 1, code: [3, 4], say: 'KE53: profit centre 1010 carries SEG-A, 2010 carries SEG-B. No mapping row matches.' },
        { at: 'split', act: 'split', level: 2, code: [5, 8], set: { state: 'posted', lines: 6 }, say: 'The VAT line has no cost object. Splitting divides it 60:40: 4,200.00 and 2,800.00.',
          emit: [{ token: 'coin', to: 'acdoca', kind: 'air', label: '4,200.00 SEG-A' }, { token: 'coin', to: 'acdoca', kind: 'air', label: '2,800.00 SEG-B' }] },
        { at: 'acdoca', act: 'write', level: 3, code: [9, 10], say: 'ACDOCA holds one row per split line: the tax line appears once per segment.' },
        { at: 'rep', act: 'select1', level: 4, code: [11, 12], say: 'The listing by regime reads those lines: SEG-A claims 4,200.00, SEG-B 2,800.00.' }
      ],
      code: { lang: 'text', title: 'General ledger view · the split', lines: [
        'KS03  CC 101010  ->  profit centre 1010',
        'KS03  CC 201010  ->  profit centre 2010',
        'KE53  1010  CEPC-SEGMENT  SEG-A',
        'KE53  2010  CEPC-SEGMENT  SEG-B',
        'Line        SEG-A        SEG-B        Total',
        'Expense     60,000.00    40,000.00    100,000.00',
        'Share       60%          40%          100%',
        'Input VAT    4,200.00     2,800.00      7,000.00',
        'Vendor      64,200.00-   42,800.00-   107,000.00-',
        'Balance          0.00         0.00          0.00',
        'Tax by regime  SEG-A   4,200.00',
        '               SEG-B   2,800.00'
      ] },
      result: { title: 'Which regime claims the 7,000.00?', head: ['Line', 'SEG-A', 'SEG-B', 'Total'], rows: [
        ['Expense', '60,000.00', '40,000.00', '100,000.00'],
        ['Input VAT', '4,200.00', '2,800.00', '7,000.00'],
        ['Vendor', '64,200.00-', '42,800.00-', '107,000.00-'],
        ['Segment balance', '0.00', '0.00', '0.00']
      ], note: 'That answer is only as good as the segment on each expense line.' }
    },
    {
      id: 'map', name: 'Cost-object mapping',
      blurb: 'Cost centre 101020, posted 12.11.2026: SEG-B under profit centre 1010.',
      token: { part: 'doc', label: 'CC 101020', opt: { state: 'open', lines: 3 } },
      camera: { yaw: .78, pitch: .56 },
      steps: [
        { at: 'gl', act: 'miss', level: 1, code: [1, 3], say: 'The substitution asks first: is the G/L account mapped? 6100100 has no row.' },
        { at: 'co', act: 'key', level: 1, code: [4, 6], say: 'Then the cost object: 101020 has a row, valid from 01.07.2026. Posted 12.11.2026.' },
        { at: 'split', act: 'split', level: 2, code: [7, 8], set: { state: 'posted', lines: 6 }, say: 'SEG-B is written over the profit centre\'s SEG-A. Splitting follows that segment.' },
        { at: 'acdoca', act: 'write', level: 3, code: [9, 10], say: 'Document 1900000442, ledger 0L: profit centre 1010 next to SEG-B. Exactly right.' },
        { at: 'fagl', act: 'weigh', level: 4, code: [11, 13], say: 'FAGLL03H, segment SEG-B: three lines, and the total is zero.' }
      ],
      code: { lang: 'text', title: 'Document 1900000442 · TH01', lines: [
        'GGB1  substitution at line item    OBBH  activates it',
        'G/L mapping  rows for 2400100 and 6500100',
        '  account 6100100: no row',
        'Cost-object mapping  CC 101020  from 01.07.2026',
        '  posted 12.11.2026: inside validity  ->  SEG-B',
        'Baseline  CC 101020 -> PC 1010 -> SEG-A   overruled',
        'Expense    60,000.00 SEG-A    40,000.00 SEG-B',
        'Input VAT   4,200.00 SEG-A     2,800.00 SEG-B',
        'ACDOCA  0L  1900000442  six rows',
        '  line 4  PRCTR 1010  SEGMENT SEG-B  ACCASTY KS',
        'FAGLL03H  0L  TH01  1900000442  segment SEG-B',
        '  1540100   2,800.00     6100100  40,000.00',
        '  2100100  42,800.00-    total 0.00   3 items'
      ] },
      result: { title: 'FAGLL03H · segment SEG-B', head: ['Account', 'Profit centre', 'Segment', 'Amount'], rows: [
        ['1540100', '1010', 'SEG-B', '2,800.00'],
        ['2100100', '1010', 'SEG-B', '42,800.00-'],
        ['6100100', '1010', 'SEG-B', '40,000.00'],
        ['Total', '', '', '0.00']
      ], note: 'Profit centre 1010 next to SEG-B: only a mapping row explains that pair, and the row is there.' }
    },
    {
      id: 'gl', name: 'G/L mapping wins',
      blurb: 'Account 6500100 on cost centre 101020: two rows match, one decides.',
      token: { part: 'doc', label: '6500100', opt: { state: 'open', lines: 2 } },
      stream: { count: 1 },
      camera: { yaw: .24, pitch: .62 },
      steps: [
        { at: 'gl', act: 'key', level: 1, code: [1, 3], say: 'First question: is the account mapped? 6500100, Interest on loans: SEG-A.' },
        { at: 'co', act: 'key', level: 1, code: [4, 4], say: 'The cost centre has a row too: 101020 says SEG-B. It exists, and it is outranked.' },
        { at: 'split', act: 'route1', level: 2, code: [5, 7], set: { state: 'posted' }, say: 'SEG-A is written on the line. The G/L mapping always wins.' },
        { at: 'acdoca', act: 'write', level: 3, code: [8, 9], say: 'ACDOCA shows SEG-A. The cost-object row was ignored: by design, not a defect.' },
        { at: 'acdoca', act: 'read', level: 3, code: [10, 10], say: 'Pair C proves which input decided: 6100100 gives SEG-B, 6500100 gives SEG-A.' }
      ],
      code: { lang: 'config', title: 'Test case 4 · both mappings', lines: [
        'Mapping      Key                        From        Segment',
        'G/L account  2400100 Long-term loans    01.01.2026  SEG-A',
        'G/L account  6500100 Interest on loans  01.01.2026  SEG-A',
        'Cost object  cost centre 101020         01.07.2026  SEG-B',
        'Precedence  1  G/L-account mapping: it always wins',
        '            2  cost-object mapping',
        '            3  standard: nothing matched',
        'Posted   account 6500100 on cost centre 101020',
        'Result   SEG-A',
        'Pair C   6100100 -> SEG-B     6500100 -> SEG-A'
      ] },
      result: { title: 'Pair C · the account', head: ['Account', 'Cost centre', 'Segment', 'Decided by'], rows: [
        ['6100100', '101020', 'SEG-B', 'cost-object mapping'],
        ['6500100', '101020', 'SEG-A', 'G/L mapping']
      ], note: 'Two documents that differ in exactly one input prove which input decided.' }
    },
    {
      id: 'date', name: 'Outside validity',
      blurb: 'Cost centre 101020 posted 30.06.2026, one day before its row starts.',
      token: { part: 'doc', label: '30.06.2026', opt: { state: 'open', lines: 2 } },
      stream: { count: 0 },
      camera: { at: ['gl', 'co', 'pc', 'split', 'acdoca'], yaw: .95, pitch: .56, fit: .92 },
      steps: [
        { at: 'gl', act: 'miss', level: 1, code: [1, 1], say: 'Is the account mapped? 6100100 has no row.' },
        { at: 'co', act: 'miss', level: 1, code: [2, 4], say: 'Is the cost object mapped? The row for 101020 starts 01.07.2026. Posted 30.06.2026.',
          emit: [{ token: 'key', to: 'pc', kind: 'air', label: 'PC 1010' }] },
        { at: 'split', act: 'route1', level: 2, code: [5, 6], set: { state: 'posted' }, say: 'Nothing matched. The substitution leaves the line alone: no message, no error.' },
        { at: 'acdoca', act: 'write', level: 3, code: [7, 7], say: 'The segment stays as profit centre 1010 gave it: SEG-A.' },
        { at: 'acdoca', act: 'read', level: 3, code: [8, 10], say: 'Pair A: the same invoice posted 01.07.2026 gives SEG-B. Only the date changed.' }
      ],
      code: { lang: 'config', title: 'Test case 6 · outside validity', lines: [
        'G/L mapping          account 6100100: no row',
        'Cost-object mapping  CC 101020',
        '  valid from 01.07.2026   valid to 31.12.9999',
        '  posting date 30.06.2026: outside validity',
        'Standard: nothing matched',
        '  the line is left alone, no message, no error',
        'Master data  CC 101020 -> PC 1010 -> SEG-A',
        'Pair A  the date',
        '  30.06.2026  SEG-A',
        '  01.07.2026  SEG-B'
      ] },
      result: { title: 'Pair A · the date', head: ['Posting date', 'Cost centre', 'Segment'], rows: [
        ['30.06.2026', '101020', 'SEG-A'],
        ['01.07.2026', '101020', 'SEG-B']
      ], note: 'A mapped cost object with the profit centre\'s segment: check the posting date first. Not a defect.' }
    },
    {
      id: 'cent', name: 'One cent of rounding',
      blurb: 'Tax is calculated once on the summed base, and only then split.',
      token: { part: 'taxline', label: '5,250.01', opt: { state: 'posted' } },
      stream: { count: 0 },
      camera: { at: ['split', 'acdoca', 'rep', 'fagl'], yaw: .7, pitch: .54, fit: .92 },
      steps: [
        { at: 'split', act: 'split', level: 2, code: [1, 3], say: 'Bases 45,000.05 and 30,000.05. 7% of the total 75,000.10 is 5,250.01.' },
        { at: 'split', act: 'route2', level: 2, code: [4, 7], say: '7% of each line rounds to 3,150.00 and 2,100.00. They add up to 5,250.00.' },
        { at: 'acdoca', act: 'write', level: 3, code: [8, 9], say: 'The posted tax line is 5,250.01, so one part carries the extra cent.' },
        { at: 'fagl', act: 'weigh', level: 4, code: [10, 11], say: 'The check: the parts add back to the posted line, each within one cent of its share.' }
      ],
      code: { lang: 'text', title: 'Splitting · the extra cent', lines: [
        'Tax is calculated once per tax code on the summed base',
        'Base      45,000.05  +  30,000.05  =  75,000.10',
        '7% of the total                        5,250.01',
        'then the tax line is split',
        '7% of 45,000.05   rounds to            3,150.00',
        '7% of 30,000.05   rounds to            2,100.00',
        'sum of the two                         5,250.00',
        'Posted tax line                        5,250.01',
        'one part carries the extra cent',
        'Check 1  the parts add up to the posted tax line',
        'Check 2  each part within one cent of its exact share'
      ] },
      result: { title: 'Once on the total, then split', head: ['Calculation', 'Tax'], rows: [
        ['7% of 75,000.10', '5,250.01'],
        ['7% of 45,000.05 + 7% of 30,000.05', '5,250.00'],
        ['Posted tax line', '5,250.01']
      ], note: 'Which line gets the cent is not predicted. The parts must add back to the posted tax line.' }
    }
  ]
});
