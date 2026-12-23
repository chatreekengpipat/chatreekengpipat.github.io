/* Scenario stage · functional-specification.html · worlds "taxline" + "ledger" + "systems", movers kit.
   An S of two offset rows, the page's own chain: requirement, FD, pricing
   engine and sibling roll-up on the far row, a return lane down the middle,
   then scale table, routine 601, billing and the test bench on the near row.
   The FD is the hub: every step reports back to it, the way every design
   point carries a requirement ID. The six plays
   are the six test scenarios T01 to T06 of section 7. Every object, field,
   message and expected result below is on the page; nothing is added. */
CKStage.define('functional-specification', {
  world: ['taxline', 'ledger', 'systems'],
  hub: 'fd',
  tags: 'F',
  levels: ['Requirement', 'FD', 'ABAP', 'Test'],
  camera: { yaw: .5, pitch: .6, phone: { yaw: 1.15, pitch: .6 } },
  stations: [
    { id: 'req', part: 'systems:board', at: [-4.8, -2], opt: { name: 'REQUIREMENT', rows: 5, cols: 3 }, label: 'Register', sub: 'Requirements · R1 to R5',
      about: 'The requirements register. Every design point carries a requirement ID, and the same IDs reappear in the test table.' },
    { id: 'fd', part: 'systems:desk', at: [-2.4, -2], opt: { name: 'FD' }, label: 'The FD', sub: 'ZTIR_PRICE_001 · v1.0',
      about: 'The functional specification translates a business requirement into a design an ABAP developer can build against, unambiguously. Object ZTIR_PRICE_001, an enhancement in SD pricing.' },
    { id: 'v08', part: 'drum', at: [0, -2], opt: { label: 'V/08', steps: 5, ring: 3 }, label: 'Pricing engine', sub: 'VA01 · V/08 · ZTIR',
      about: 'The routine is called by the pricing engine during sales-document processing (VA01 / VA02) for every line carrying condition type ZTIR, via VOFM value formula 601 assigned in V/08.' },
    { id: 'sib', part: 'ledger:cabinet', at: [2.4, -2], opt: { name: 'SIBLINGS', drawer: 5, drawer2: 7 }, label: 'Sibling rollup', sub: 'KOMK-KUNNR · KOMP-MGAME',
      about: 'Read the customer\'s linked sibling accounts and sum their order quantity into a single volume for tiering. Requirement R2.' },
    { id: 'scale', part: 'ledger:table', at: [-2.4, 2], opt: { name: 'ZTIR_SCALE', rows: 6, row: 3 }, label: 'Scale table', sub: 'QTY_FROM · QTY_TO · KBETR',
      about: 'The tier scale lives in ZTIR_SCALE, not in the ABAP. The business maintains tiers with no transport; the maintenance view is guarded by S_TABU_NAM, auth group ZTIR.' },
    { id: 'r601', part: 'gears', at: [0, 2], opt: { label: 'VOFM 601' }, label: 'Routine 601', sub: 'lv_tier × MGAME → XKWERT',
      about: 'Multiply the resolved unit rate by the line quantity and place the result in XKWERT, the value SAP posts as the condition.' },
    { id: 'bill', part: 'printer', at: [2.4, 2], opt: { label: 'VF01' }, label: 'Billing', sub: 'VF01 · VKOA · FI-AR',
      about: 'Billing, revenue determination and AR postings are unchanged by design (R5). No standard SAP object is modified.' },
    { id: 'test', part: 'systems:bench', at: [4.8, 2], opt: { checks: 6, failAt: 5 }, label: 'Test', sub: 'T01 to T06',
      about: 'Each scenario maps back to a requirement. The test lead executes T01 to T06, logs and retests defects.' }
  ],
  tracks: [
    { id: 'spec', kind: 'systems:pipe', via: ['req', 'fd'] },
    { id: 'build', kind: 'arm', via: ['fd', 'v08'], opt: { grip: .42 } },
    { id: 'price', kind: 'belt', via: ['v08', 'sib'] },
    { id: 'pool', kind: 'ledger:rail', via: ['sib', [3.9, -2], [3.9, -.3], [-3.9, -.3], [-3.9, 2], 'scale'] },
    { id: 'tier', kind: 'ledger:rail', via: ['scale', 'r601'] },
    { id: 'value', kind: 'belt', via: ['r601', 'bill'] },
    { id: 'uat', kind: 'arm', via: ['bill', 'test'], opt: { grip: .42 } }
  ],
  scenarios: [
    {
      id: 't01', name: 'T01 · single account',
      blurb: 'Single account, volume in mid tier. Traces R1.',
      token: { part: 'doc', label: 'Order line', opt: { state: 'open' } },
      stream: { count: 1 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [7, 7], say: 'R1: price is a tiered unit rate resolved by purchased volume band.' },
        { at: 'fd', act: 'review', level: 1, code: [1, 1], say: 'FD §4: resolve the tier, then compute and return the value.' },
        { at: 'v08', act: 'spin', level: 2, code: [2, 3], say: 'VA01: the pricing engine calls formula 601 for the line carrying ZTIR.' },
        { at: 'scale', act: 'read', level: 2, code: [4, 5], say: 'ZTIR_SCALE: the band where the volume falls between QTY_FROM and QTY_TO.' },
        { at: 'r601', act: 'run', level: 2, code: [6, 6], say: 'lv_tier × MGAME goes into XKWERT, the value SAP posts as the condition.' },
        { at: 'test', act: 'test', level: 3, code: [7, 9], set: { state: 'posted' }, say: 'T01 expects the mid-tier unit rate applied; value = rate × qty.' }
      ],
      code: { lang: 'text', title: 'FD §4 · field mapping', lines: [
        '§4 Field mapping     source · field -> target · rule',
        'Header (KOMK)     KUNNR             -> sibling rollup key',
        'Item (KOMP)       MGAME             -> volume for tiering',
        'Table ZTIR_SCALE  QTY_FROM / QTY_TO -> tier band match',
        'Table ZTIR_SCALE  KBETR             -> lv_tier',
        'Routine result    lv_tier x MGAME   -> XKWERT',
        '§7 T01  Single account, volume in mid tier    traces R1',
        '        expected: mid-tier unit rate applied;',
        '                  value = rate x qty',
        'ZTIR 003  S  Tier &1 applied on rolled-up volume of &2 units.'
      ] },
      result: { title: 'Test scenario T01', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T01', 'Single account, volume in mid tier', 'R1', 'Mid-tier unit rate applied; value = rate × qty.']
      ], note: 'ZTIR 003, type S: the tier applied is confirmed in the pricing analysis.' }
    },
    {
      id: 't02', name: 'T02 · three siblings',
      blurb: 'An order split across 3 sibling accounts. Traces R2.',
      token: { part: 'doc', label: 'Sibling line', opt: { state: 'open' } },
      stream: { count: 2 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [9, 9], say: 'R2: volume is pooled across the customer\'s sibling accounts, not per sold-to.' },
        { at: 'fd', act: 'review', level: 1, code: [1, 2], say: 'FD §4, step 1: roll up sibling quantity. ABAP line 11.' },
        { at: 'v08', act: 'spin', level: 2, code: [1, 1], say: 'As-is, each sold-to prices on its own and lands in a lower tier.' },
        { at: 'sib', act: 'open', level: 2, code: [2, 4], say: 'KUNNR gives the sibling set. MGAME is summed across the siblings.' },
        { at: 'scale', act: 'read', level: 2, code: [5, 7], say: 'The pooled volume falls in a higher band of ZTIR_SCALE.' },
        { at: 'r601', act: 'run', level: 2, code: [8, 8], say: 'Each line is valued at the resolved rate: lv_tier × MGAME.' },
        { at: 'test', act: 'test', level: 3, code: [9, 11], set: { state: 'posted' }, say: 'T02 expects the pooled volume to lift all lines to the correct higher tier.' }
      ],
      code: { lang: 'text', title: 'FD §4 · processing logic', lines: [
        '§4 Processing logic',
        '1  Roll up sibling quantity             R2 · ABAP line 11',
        '   read the customer\'s linked sibling accounts and sum',
        '   their order quantity into a single volume for tiering',
        '2  Resolve the tier             R1 R3 · ABAP lines 15-19',
        '   the scale row from ZTIR_SCALE for the sales org where',
        '   the rolled-up volume is between QTY_FROM and QTY_TO',
        '3  Compute & return the value      R1 R5 · ABAP line 22',
        '§7 T02  Order split across 3 sibling accounts  traces R2',
        '        expected: pooled volume lifts all lines',
        '                  to the correct higher tier'
      ] },
      result: { title: 'Test scenario T02', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T02', 'Order split across 3 sibling accounts', 'R2', 'Pooled volume lifts all lines to the correct higher tier.']
      ], note: 'As-is, the split order overpays versus the agreed deal and disputes land in AR as short-payments.' }
    },
    {
      id: 't03', name: 'T03 · on a tier boundary',
      blurb: 'Volume exactly on a tier boundary. Traces R1.',
      token: { part: 'doc', label: 'On the edge', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .78, pitch: .5 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [9, 9], say: 'R1 again, at its edge: volume exactly on a tier boundary.' },
        { at: 'fd', act: 'review', level: 1, code: [1, 4], say: 'FD §4, step 2: the row where the volume falls between QTY_FROM and QTY_TO.' },
        { at: 'scale', act: 'key', level: 2, code: [10, 11], say: 'The boundary resolves to one single band: no overlap, no gap.' },
        { at: 'r601', act: 'run', level: 2, code: [5, 8], say: 'One indexed SELECT SINGLE per line on a small scale table.' },
        { at: 'test', act: 'test', level: 3, code: [9, 11], set: { state: 'posted' }, say: 'T03 expects the boundary to resolve to the correct single band.' }
      ],
      code: { lang: 'text', title: 'FD §4 step 2 · §6 performance', lines: [
        '§4 step 2  Resolve the tier                      R1 R3',
        '  select the scale row from ZTIR_SCALE for the sales org',
        '  where the rolled-up volume falls between',
        '  QTY_FROM and QTY_TO',
        '§6 Performance',
        '  one indexed SELECT SINGLE per line on a small scale table',
        '  sibling roll-up buffered per document',
        '  negligible added runtime vs standard pricing',
        '§7 T03  Volume exactly on a tier boundary      traces R1',
        '        expected: boundary resolves to the correct',
        '                  single band (no overlap / gap)'
      ] },
      result: { title: 'Test scenario T03', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T03', 'Volume exactly on a tier boundary', 'R1', 'Boundary resolves to the correct single band (no overlap / gap).']
      ], note: 'Scale is per sales org; currency and unit of measure follow the sales document.' }
    },
    {
      id: 't04', name: 'T04 · tier edited',
      blurb: 'A tier is edited in ZTIR_SCALE and the order is re-priced. Traces R3.',
      token: { part: 'doc', label: 'Re-price', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { yaw: .36, pitch: .66 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [3, 3], say: 'R3: the business maintains tier boundaries in a table. No code change, no transport.' },
        { at: 'fd', act: 'review', level: 1, code: [1, 5], say: 'Design decision: the tier scale lives in ZTIR_SCALE, not in the ABAP.' },
        { at: 'scale', act: 'write', level: 2, code: [6, 9], say: 'The pricing team edits a band. S_TABU_NAM, auth group ZTIR, guards the view.' },
        { at: 'r601', act: 'ratio', level: 2, code: [4, 5], say: 'Re-price: the code resolves and applies a tier, it never defines one.' },
        { at: 'test', act: 'test', level: 3, code: [12, 14], set: { state: 'posted' }, say: 'T04 expects the new rate to apply immediately; no transport required.' }
      ],
      code: { lang: 'text', title: 'Design decision · §6 authorization', lines: [
        'Design decision',
        '  the tier scale lives in ZTIR_SCALE, not in the ABAP',
        '  satisfies R3: business maintains tiers, no transport',
        '  the code resolves and applies a tier,',
        '  it never defines one',
        '§6 Authorization',
        '  maintenance view for ZTIR_SCALE',
        '  auth object S_TABU_NAM, auth group ZTIR',
        '  only the pricing team maintains tiers',
        '  the routine only reads; no new authorization',
        '  requirement for order entry',
        '§7 T04  Tier edited in ZTIR_SCALE, re-price    traces R3',
        '        expected: new rate applies immediately;',
        '                  no transport required'
      ] },
      result: { title: 'Test scenario T04', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T04', 'Tier edited in ZTIR_SCALE, re-price', 'R3', 'New rate applies immediately; no transport required.']
      ], note: 'The enhancement stays thin: the business re-negotiates, edits the table, and no developer is needed.' }
    },
    {
      id: 't05', name: 'T05 · no maintained band',
      blurb: 'A volume with no band in the scale table. Traces R4.',
      token: { part: 'doc', label: 'No tier', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { yaw: .7, pitch: .66 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [12, 12], say: 'R4: with no tier configured, the order must not price silently wrong.' },
        { at: 'fd', act: 'review', level: 1, code: [1, 2], say: 'FD §4, step 4: the no-tier fallback. Do not return zero.' },
        { at: 'scale', act: 'miss', level: 2, code: [2, 3], set: { state: 'error' }, say: 'No scale row matches the volume. Message ZTIR 001, type E, is raised.' },
        { at: 'r601', act: 'zero', level: 2, code: [4, 5], say: 'XKWERT is left untouched, so the list-price condition applies.' },
        { at: 'test', act: 'test', level: 3, code: [12, 13], set: { state: 'parked' }, say: 'T05 expects ZTIR 001 raised and list price applied, not zero.' }
      ],
      code: { lang: 'text', title: 'FD §4 step 4 · §5 messages', lines: [
        '§4 step 4  No-tier fallback          R4 · defensive design',
        '  if no scale row matches, do not return zero',
        '  raise message ZTIR 001 E',
        '  leave XKWERT untouched so the list-price condition applies',
        '  the pricing analyst maintains the missing band',
        '§5 Messages',
        'ZTIR 001  E  No price tier maintained for volume &1',
        '             in sales org &2.',
        'ZTIR 002  W  Sibling roll-up (&1 units) crosses the top',
        '             tier ceiling.',
        'ZTIR 003  S  Tier &1 applied on rolled-up volume of &2 units.',
        '§7 T05  Volume with no maintained band        traces R4',
        '        expected: ZTIR 001 raised; list price, not zero'
      ] },
      result: { title: 'Test scenario T05', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T05', 'Volume with no maintained band', 'R4', 'ZTIR 001 raised; list price applies, not zero.']
      ], note: 'The pricing team maintains the band in ZTIR_SCALE; the order falls back to list price meanwhile.' }
    },
    {
      id: 't06', name: 'T06 · bill and post',
      blurb: 'Bill and post the priced order. Traces R5.',
      token: { part: 'doc', label: 'Priced order', opt: { state: 'open' } },
      stream: { count: 1 },
      camera: { yaw: .86, pitch: .56 },
      steps: [
        { at: 'req', act: 'add', level: 0, code: [12, 12], say: 'R5: no change to downstream billing, revenue determination or FI-AR postings.' },
        { at: 'fd', act: 'review', level: 1, code: [6, 9], say: 'FD §3: VF01, VKOA and AR postings are out of scope, unchanged by design.' },
        { at: 'r601', act: 'run', level: 2, code: [10, 11], say: 'The routine returns the price to the standard pricing engine. Nothing more.' },
        { at: 'bill', act: 'print', level: 2, code: [8, 9], say: 'VF01 bills the order. VKOA receives the priced value downstream.' },
        { at: 'test', act: 'test', level: 3, code: [12, 14], set: { state: 'posted' }, say: 'T06 expects billing, VKOA revenue and AR posting identical to the standard flow.' }
      ],
      code: { lang: 'text', title: 'FD §3 · scope', lines: [
        '§3 Scope',
        'In scope      VOFM value routine for condition ZTIR;',
        '              the ZTIR_SCALE table & maintenance view;',
        '              reading rolled-up sibling quantity;',
        '              resolving and returning the tier value',
        'Out of scope  changes to the pricing procedure sequence',
        '              or to any standard condition type;',
        '              billing (VF01), revenue determination (VKOA),',
        '              AR postings: unchanged by design (R5)',
        '§4 step 3  Compute & return the value   R1 R5 · line 22',
        '  XKWERT flows to billing and revenue unchanged',
        '§7 T06  Bill & post the priced order          traces R5',
        '        expected: billing, VKOA revenue & AR posting',
        '                  identical to standard flow'
      ] },
      result: { title: 'Test scenario T06', head: ['#', 'Scenario', 'Traces', 'Expected result'], rows: [
        ['T06', 'Bill & post the priced order', 'R5', 'Billing, VKOA revenue & AR posting identical to standard flow.']
      ], note: 'No standard SAP object is modified. A sample specification, written as a methodology exercise.' }
    }
  ]
});
