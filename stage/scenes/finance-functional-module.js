/* Scenario stage · finance-functional-module.html · worlds "taxline" + "ledger", movers kit.
   An S in three rows. The back row builds the tax code (FTXP, OB40, FS00); an arm
   turns the line down into the posting row, which runs back right to left through
   the two invoices (FB60, FB70) into the General Ledger (the hub) and the return.
   A second arm turns it into the front row, the month-end close (FBL3N, F.01, OB52).
   Accounts, codes and amounts are the page's own (journal base ฿100,000; the
   walkthrough's ฿100 invoice). */
CKStage.define('finance-functional-module', {
  world: ['taxline', 'ledger'],
  hub: 'gl',
  tags: 'F',
  levels: ['Config', 'Posting', 'Ledger', 'Return', 'Close'],
  camera: { yaw: .38, pitch: .74, fit: 1.05, phone: { pitch: .8 } },
  stations: [
    { id: 'ftxp', part: 'drum', at: [-3.9, -2.3], opt: { label: 'FTXP', steps: 5, ring: 3 }, label: 'Tax code', sub: 'FTXP · TH · TAXTH',
      about: 'Define the code: tax country TH, procedure TAXTH, tax type A (output) or V (input), the rate and the transaction key.' },
    { id: 'ob40', part: 'splitter', at: [-1.3, -2.3], opt: { label: 'OB40', lanes: 2, lane: 2 }, label: 'Account det.', sub: 'OB40 · key → GL',
      about: 'Which GL account each tax transaction key posts to. Every document posted with the code routes its tax there: no manual tax line.' },
    { id: 'fs00', part: 'desk', at: [1.3, -2.3], opt: { label: 'FS00' }, label: 'Tax GL', sub: 'FS00 · tax category',
      about: 'The tax GL master. Its tax category is what permits, or refuses, a tax code on a posting.' },
    { id: 'fb60', part: 'press', at: [3.9, 0], flip: true, opt: { label: 'FB60', head: 'AP' }, label: 'Vendor inv.', sub: 'FB60 · input VAT · WHT',
      about: 'Accounts Payable. Vendor invoice FB60, outgoing payment F-53. Input VAT and WHT attach here.' },
    { id: 'fb70', part: 'press', at: [1.3, 0], flip: true, opt: { label: 'FB70', head: 'AR' }, label: 'Customer inv.', sub: 'FB70 · output VAT',
      about: 'Accounts Receivable. Customer invoice FB70. Output VAT attaches here; open items and dunning live here.' },
    { id: 'gl', part: 'ledger:slabs', at: [-1.3, 0], flip: true, opt: { name: 'FI-GL', layers: 3 }, label: 'General Ledger', sub: 'FI-GL · statutory truth',
      about: 'The single source of statutory truth. Every sub-ledger and module posts here.' },
    { id: 'ret', part: 'gearbox', at: [-3.9, 0], flip: true, opt: { label: 'RETURNS', outputs: 3, pick: 1 }, label: 'Returns', sub: 'PP30 · PND 3/53/54',
      about: 'PP30, the monthly VAT return: output VAT less input VAT. Withholding files separately on PND 3, 53 or 54, by payee.' },
    { id: 'recon', part: 'balance', at: [-2.6, 2.3], opt: { label: 'FBL3N' }, label: 'Reconcile', sub: 'FBL3N · FS10N',
      about: 'Close step 07: reconcile the GL with the sub-ledgers.' },
    { id: 'fs', part: 'printer', at: [0, 2.3], opt: { label: 'F.01' }, label: 'Statements', sub: 'F.01 · FS version',
      about: 'Close step 08: financial statements from the Financial Statement Version.' },
    { id: 'period', part: 'dial', at: [2.6, 2.3], opt: { label: 'OB52', periods: 12, period: 9 }, label: 'Period close', sub: 'OB52 · FAGLGVTR',
      about: 'Close step 09: close the period and carry forward. OB52 also blocks the posting period at step 01.' }
  ],
  tracks: [
    { id: 'config', kind: 'belt', via: ['ftxp', 'ob40', 'fs00'] },
    { id: 'turnR', kind: 'arm', via: ['fs00', 'fb70'], opt: { base: [2.85, -1.2], turn: 1.5708, grip: .42 } },
    { id: 'post', kind: 'rail', via: ['fb60', 'fb70', 'gl', 'ret'] },
    { id: 'turnL', kind: 'arm', via: ['ret', 'recon'], opt: { base: [-4.6, 1.3], grip: .42 } },
    { id: 'close', kind: 'belt', via: ['recon', 'fs', 'period'] }
  ],
  scenarios: [
    {
      id: 'cfg', name: 'Build a Thai VAT code',
      blurb: 'Define O7, point it at a GL, post ฿100 with it, then file it: the whole chain.',
      token: { part: 'doc', label: 'O7 · ฿100', opt: { state: 'open', lines: 3 } },
      steps: [
        { at: 'ftxp', act: 'select3', level: 0, code: [1, 2], say: 'FTXP, country TH, procedure TAXTH: code O7, tax type A (output), 7%, key MWS.' },
        { at: 'ob40', act: 'route2', level: 0, code: [3, 3], say: 'OB40: transaction key MWS posts to the Output-VAT-payable GL.' },
        { at: 'fs00', act: 'inspect', level: 0, code: [4, 4], say: 'FS00: that account carries tax category > (output), so the engine may post to it.' },
        { at: 'fb70', act: 'stamp', level: 1, code: [5, 5], set: { state: 'posted' }, say: 'FB70, a ฿100 customer invoice with O7: SAP derives ฿7 and posts three lines.' },
        { at: 'gl', act: 'write', level: 2, code: [6, 8], say: 'Customer Dr 107, revenue Cr 100, output VAT payable Cr 7. No manual tax line.',
          emit: [{ token: 'taxline', to: 'ret', kind: 'air', label: 'MWS · 7' }] },
        { at: 'ret', act: 'select1', level: 3, code: [9, 10], say: 'PP30: output VAT less input VAT, filed monthly. WHT files on PND 3/53/54.' }
      ],
      code: { lang: 'config', title: 'A Thai VAT code, end to end', lines: [
        'FTXP  country TH  procedure TAXTH',
        '      O7  tax type A (output)  7%  key MWS',
        'OB40  MWS  ->  Output VAT payable GL',
        'FS00  Output VAT payable  tax category >  (output)',
        'FB70  customer invoice 100  code O7  ->  tax 7',
        '      Dr  Customer (AR)              107',
        '      Cr  Revenue                    100',
        '      Cr  Output VAT payable           7',
        'PP30  net = output VAT - input VAT, filed monthly',
        '      S_ALR_87012357   WHT: PND 3 / 53 / 54'
      ] },
      result: { title: 'FB70 with O7', head: ['Account', 'Dr', 'Cr'], rows: [
        ['Customer (AR)', '107', ''],
        ['Revenue', '', '100'],
        ['Output VAT payable', '', '7']
      ], note: 'Define, point, post, file: every document with O7 routes its 7% to that GL.' }
    },
    {
      id: 'sale', name: 'Domestic sale · O7',
      blurb: 'A ฿100,000 customer invoice: the receivable posts gross, the VAT is a liability.',
      token: { part: 'doc', label: 'FB70 · O7', opt: { state: 'open', lines: 3 } },
      camera: { at: ['fb60', 'fb70', 'gl', 'ret'], yaw: .3, pitch: .66, fit: .8 },
      steps: [
        { at: 'fb70', act: 'stamp', level: 1, code: [1, 1], set: { state: 'posted' }, say: 'FB70, code O7, base ฿100,000: the 7% VAT of ฿7,000 computes itself.' },
        { at: 'gl', act: 'write', level: 2, code: [2, 3], say: 'Customer 121000 Dr ฿107,000. Revenue 410000 Cr ฿100,000.',
          emit: [{ token: 'taxline', to: 'ret', kind: 'air', label: 'MWS · 7,000' }] },
        { at: 'gl', act: 'read1', level: 2, code: [4, 4], say: 'Output VAT payable 175000 Cr ฿7,000 on key MWS: a liability you collect.' },
        { at: 'ret', act: 'select1', level: 3, code: [5, 6], say: 'To the State: ฿7,000, remitted net of input VAT on PP30.' }
      ],
      code: { lang: 'posting', title: 'FB70 · customer invoice · O7', lines: [
        'FB70  customer invoice  O7 output VAT 7%  base 100,000',
        '  Dr  121000  Customer (A/R)        107,000',
        '  Cr  410000  Revenue               100,000',
        '  Cr  175000  Output VAT payable      7,000   MWS',
        'Debit 107,000 = Credit 107,000',
        'To the State: 7,000, output VAT collected  ->  PP30'
      ] },
      result: { title: 'Customer invoice', head: ['GL', 'Account', 'Dr', 'Cr', 'Key'], rows: [
        ['121000', 'Customer (A/R)', '฿107,000', '', ''],
        ['410000', 'Revenue', '', '฿100,000', ''],
        ['175000', 'Output VAT payable', '', '฿7,000', 'MWS']
      ], note: 'Output VAT is collected for the State and remitted, net of input VAT, on PP30.' }
    },
    {
      id: 'vendor', name: 'Vendor service + WHT 3%',
      blurb: 'A ฿100,000 service invoice: reclaim 7% input VAT, withhold 3% for the State.',
      token: { part: 'doc', label: 'FB60 · I7', opt: { state: 'open', lines: 4 } },
      camera: { at: ['fb60', 'fb70', 'gl', 'ret'], yaw: .5, pitch: .62, fit: .8 },
      steps: [
        { at: 'fb60', act: 'stamp', level: 1, code: [1, 1], set: { state: 'posted' }, say: 'FB60, a ฿100,000 vendor service invoice: input VAT 7% and WHT 3% (PND 53).' },
        { at: 'gl', act: 'write', level: 2, code: [2, 3], say: 'Expense 520000 Dr ฿100,000. Input VAT 154000 Dr ฿7,000 on key VST.' },
        { at: 'gl', act: 'read2', level: 2, code: [4, 6], say: 'WHT payable 176000 Cr ฿3,000. The base excludes VAT: 3,000, not 3,210.',
          emit: [{ token: 'coin', to: 'ret', kind: 'air', label: 'WHT · 3,000' }] },
        { at: 'ret', act: 'select2', level: 3, code: [7, 8], say: 'The vendor 211000 is paid net ฿104,000. The ฿3,000 is remitted on PND 53.' }
      ],
      code: { lang: 'posting', title: 'FB60 · vendor service · WHT', lines: [
        'FB60  vendor service invoice  I7 input VAT 7%  WHT 3%',
        '  Dr  520000  Expense, services     100,000',
        '  Dr  154000  Input VAT               7,000   VST',
        '  Cr  211000  Vendor (A/P)          104,000',
        '  Cr  176000  WHT payable             3,000   PND',
        'WHT base excludes VAT: 100,000 x 3% = 3,000, not 3,210',
        'Debit 107,000 = Credit 107,000',
        'To the State: 3,000 withheld  ->  PND 53'
      ] },
      result: { title: 'Vendor invoice', head: ['GL', 'Account', 'Dr', 'Cr', 'Key'], rows: [
        ['520000', 'Expense · services', '฿100,000', '', ''],
        ['154000', 'Input VAT', '฿7,000', '', 'VST'],
        ['211000', 'Vendor (A/P)', '', '฿104,000', ''],
        ['176000', 'WHT payable', '', '฿3,000', 'PND']
      ], note: 'The vendor is paid net; debits and credits still balance. Calculating WHT on the gross overstates every certificate.' }
    },
    {
      id: 'export', name: 'Zero-rated export · O0',
      blurb: 'An export invoice at 0%: no VAT line posts, but the sale is still reported.',
      token: { part: 'doc', label: 'FB70 · O0', opt: { state: 'open', lines: 2 } },
      camera: { at: ['fb70', 'gl', 'ret', 'recon'], yaw: .2, pitch: .66, fit: .8 },
      steps: [
        { at: 'fb70', act: 'stamp', level: 1, code: [1, 1], set: { state: 'posted' }, say: 'FB70 export invoice with code O0: output VAT 0%, zero-rated.' },
        { at: 'gl', act: 'write', level: 2, code: [2, 3], say: 'Customer 121000 Dr ฿100,000, Revenue · export 411000 Cr ฿100,000. No VAT line.' },
        { at: 'ret', act: 'select1', level: 3, code: [4, 4], say: 'The sale is still declared on PP30.' },
        { at: 'ret', act: 'run1', level: 3, code: [5, 5], say: 'To the State: ฿0. Zero-rated, it supports input-VAT recovery.' }
      ],
      code: { lang: 'posting', title: 'FB70 · export · O0', lines: [
        'FB70  export invoice  O0 output VAT 0% (zero-rated)',
        '  Dr  121000  Customer (A/R)        100,000',
        '  Cr  411000  Revenue · export      100,000',
        'PP30  the sale is still declared',
        'To the State: 0, zero-rated, supports input-VAT recovery'
      ] },
      result: { title: 'Export invoice', head: ['GL', 'Account', 'Dr', 'Cr'], rows: [
        ['121000', 'Customer (A/R)', '฿100,000', ''],
        ['411000', 'Revenue · export', '', '฿100,000']
      ], note: 'No VAT line posts, yet the sale is still declared on PP30.' }
    },
    {
      id: 'refused', name: 'Tax category says no',
      blurb: 'The code exists and the key has an account, but FS00 refuses the code.',
      token: { part: 'doc', label: 'O7 · posting', opt: { state: 'open', lines: 3 } },
      stream: { count: 0 },
      camera: { at: ['ftxp', 'ob40', 'fs00'], yaw: .3, pitch: 1, fit: .7 },
      steps: [
        { at: 'ftxp', act: 'select3', level: 0, code: [1, 1], say: 'The code exists in FTXP under TAXTH, with its rate and its key.' },
        { at: 'ob40', act: 'route2', level: 0, code: [2, 2], say: 'OB40 has a GL account for the key.' },
        { at: 'fs00', act: 'inspect', level: 0, code: [3, 4], say: 'FS00 reads the tax category of that account: it permits or refuses a code.' },
        { at: 'fs00', act: 'flag', level: 0, code: [5, 5], set: { state: 'error' }, say: 'Here the category does not fit the code. The posting is refused.' }
      ],
      code: { lang: 'text', title: 'Config right, posting refused', lines: [
        'FTXP  code defined   country TH, procedure TAXTH',
        'OB40  key -> GL      account assigned',
        'FS00  account        tax category on the company-code level',
        '      the tax category permits or refuses a tax code',
        'posting  refused     (concept case)'
      ] },
      result: { title: 'Three checks, one refusal', head: ['Check', 'Result'], rows: [
        ['FTXP code', 'defined'],
        ['OB40 account', 'assigned'],
        ['FS00 tax category', 'refuses']
      ], note: 'Structure first, configuration second, posting third: the GL master has the last word.' }
    },
    {
      id: 'close', name: 'Month-end close',
      blurb: 'Nine steps from sub-ledger close to signed statements. Step 06 is the tax line.',
      token: { part: 'ledger:row', label: 'Period close', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['gl', 'ret', 'recon', 'fs', 'period'], yaw: .3, pitch: .72, fit: .76 },
      steps: [
        { at: 'gl', act: 'write', level: 2, code: [1, 1], say: '01 Sub-ledger close: AP and AR, OB52 blocks the posting period.' },
        { at: 'gl', act: 'fan', level: 2, code: [2, 5], say: '02 to 05: GR/IR F.13, FX valuation FAGL_FCV, accruals FBS1 · F.14, AFAB.' },
        { at: 'ret', act: 'select1', level: 3, code: [6, 6], say: '06 Tax reports for output and input VAT and WHT: PP30 and PND.' },
        { at: 'recon', act: 'weigh', level: 4, code: [7, 7], say: '07 Reconcile the GL with the sub-ledgers: FBL3N, FS10N.' },
        { at: 'fs', act: 'print', level: 4, code: [8, 8], say: '08 Financial statements from the Financial Statement Version: F.01.' },
        { at: 'period', act: 'close', level: 4, code: [9, 9], set: { state: 'cleared' }, say: '09 Close the period and carry forward: OB52, FAGLGVTR.' }
      ],
      code: { lang: 'text', title: 'The FI month-end sequence', lines: [
        '01  Sub-ledger close, AP / AR, block period     OB52',
        '02  GR/IR clearing and maintenance              F.13 · MR11',
        '03  Foreign-currency valuation                  FAGL_FCV',
        '04  Accruals, deferrals, recurring entries      FBS1 · F.14',
        '05  Asset depreciation run                      AFAB',
        '06  Tax reports: output / input VAT, WHT        PP30 · PND',
        '07  Reconcile GL with sub-ledgers               FBL3N · FS10N',
        '08  Financial statements, FS version            F.01 · Fiori',
        '09  Close the period, carry-forward             OB52 · FAGLGVTR'
      ] },
      result: { title: 'Close progress', head: ['Steps', 'Where'], rows: [
        ['01 to 05', 'sub-ledgers and the GL'],
        ['06', 'tax reports, PP30 · PND'],
        ['07 to 09', 'reconcile, statements, close']
      ], note: 'A representative S/4HANA close; exact steps and cadence vary by client.' }
    }
  ]
});
