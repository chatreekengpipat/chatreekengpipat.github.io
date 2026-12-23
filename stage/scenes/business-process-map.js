/* Scenario stage · business-process-map.html · worlds "systems" + "ledger" + "taxline", movers kit.
   Three cycles, one ledger. The spend cycle (P2P) runs on a rail at the back,
   the revenue cycle (O2C) on a rail at the front; each hands its document to
   ACDOCA with an arm. From the ledger an arm swings the close (R2R) into a
   column on the right that runs from the front to the back. One station per
   L2 process group. Every process id, T-code, role and KPI is on the page. */
CKStage.define('business-process-map', {
  world: ['systems', 'ledger', 'taxline'],
  hub: 'hub',
  tags: 'BP',
  levels: ['Trigger', 'Process', 'Control', 'Ledger', 'Report'],
  camera: { yaw: .55, pitch: .58, fit: 1.08, phone: { pitch: .64, fit: 1 } },
  stations: [
    { id: 'p1', part: 'desk', at: [-5, -1.9], opt: { name: 'ME51N' }, label: 'Requisition', sub: 'P2P-10/20 · ME51N · ME41',
      about: 'Requisition & sourcing. Purchase requisition and release (ME51N, requisitioner); source determination / RFQ (ME41, buyer).' },
    { id: 'p2', part: 'stamp', at: [-2.8, -1.9], opt: { name: 'ME21N' }, label: 'Order, receipt', sub: 'P2P-30/40 · ME21N · MIGO',
      about: 'Ordering & receipt. Purchase order and release strategy (ME21N, buyer); goods receipt, movement 101 (MIGO, warehouse).' },
    { id: 'p3', part: 'bench', at: [-.6, -1.9], opt: { checks: 3, failAt: 3 }, label: 'Invoice, pay', sub: 'P2P-50/60/70 · MIRO · F110',
      about: 'Invoice & payment. 3-way match (MIRO), GR/IR clearing (MR11, F.13), outgoing payment run (F110, F-53).' },
    { id: 'o1', part: 'gateway', at: [-5, 1.9], opt: { name: 'FD32' }, label: 'Order', sub: 'O2C-10/20 · VA01 · FD32',
      about: 'Order management. Sales order and pricing (VA01, V/08); credit check (FD32, credit controller).' },
    { id: 'o2', part: 'station', at: [-2.8, 1.9], opt: { name: 'VL01N' }, label: 'Deliver, bill', sub: 'O2C-30/40 · VL01N · VF01',
      about: 'Delivery & billing. Outbound delivery (VL01N, logistics); billing and revenue determination (VF01, VKOA).' },
    { id: 'o3', part: 'monitor', at: [-.6, 1.9], opt: { screens: 3, alertAt: 3 }, label: 'Receivables', sub: 'O2C-50/60/70 · FBL5N',
      about: 'Receivables & collection. AR posting and open items (FBL5N), dunning run (F150), incoming payment and clearing (F-28).' },
    { id: 'hub', part: 'ledger:slabs', at: [1.8, 0], opt: { name: 'ACDOCA', layers: 2, tags: ['FI', 'CO'] }, label: 'Ledger', sub: 'FI · CO',
      about: 'Both cycles post here: the spend side and the revenue side of the ledger. Record-to-Report closes it.' },
    { id: 'r1', part: 'taxline:dial', at: [4.4, 1.9], rot: Math.PI / 2, opt: { label: 'OB52', periods: 12 }, label: 'Period control', sub: 'R2R-10/20 · OB52 · FBS1',
      about: 'Sub-ledger & period control. Open / close posting periods (OB52); recurring entries, accruals and deferrals (FBS1, F.14).' },
    { id: 'r2', part: 'taxline:rollers', at: [4.4, 0], rot: Math.PI / 2, opt: { label: 'FAGL_FCV' }, label: 'Valuation', sub: 'R2R-30/40/50 · AFAB · KE30',
      about: 'Valuation & allocation. Foreign-currency valuation (FAGL_FCV), asset depreciation run (AFAB), overhead allocation and profitability (KE30, KEU5).' },
    { id: 'r3', part: 'taxline:gearbox', at: [4.4, -1.9], rot: Math.PI / 2, opt: { label: 'CLOSE', outputs: 3 }, label: 'Close, report', sub: 'R2R-60/70/80 · FS10N · F.01',
      about: 'Close & report. Tax reporting, VAT and WHT (PP30, PND); GL to sub-ledger reconciliation (FS10N, FBL3N); financial statements (F.01).' }
  ],
  tracks: [
    { id: 'spend', kind: 'rail', via: ['p1', 'p2', 'p3'] },
    { id: 'revenue', kind: 'rail', via: ['o1', 'o2', 'o3'] },
    { id: 'postP', kind: 'arm', via: ['p3', 'hub'], opt: { base: [1.4, -1.5], grip: .44 } },
    { id: 'postO', kind: 'arm', via: ['o3', 'hub'], opt: { base: [1.4, 1.5], grip: .44 } },
    { id: 'toClose', kind: 'arm', via: ['hub', 'r1'], opt: { grip: .44, turn: 1.5708 } },
    { id: 'close', kind: 'taxline:belt', via: ['r1', 'r2', 'r3'] }
  ],
  scenarios: [
    {
      id: 'p2p', name: 'Procure-to-Pay',
      blurb: 'From a need through the PO and goods receipt to the matched invoice and payment.',
      token: { part: 'taxline:doc', label: 'PR · P2P', opt: { state: 'open' } },
      steps: [
        { at: 'p1', act: 'write', level: 0, code: [2, 3], say: 'P2P-10: the requisitioner raises the purchase requisition in ME51N.' },
        { at: 'p2', act: 'approve', level: 1, code: [4, 6], say: 'P2P-30/40: the buyer releases the PO in ME21N; the warehouse posts MIGO 101.' },
        { at: 'p3', act: 'test', level: 2, code: [7, 8], set: { state: 'posted' }, say: 'P2P-50: MIRO, the 3-way match of PO, goods receipt and invoice.' },
        { at: 'hub', act: 'write', level: 3, code: [9, 10], set: { state: 'cleared' }, say: 'P2P-60/70: GR/IR is cleared; F110 or F-53 pays the vendor. The spend side posts.' }
      ],
      code: { lang: 'text', title: 'L1 P2P · Procure-to-Pay · MM · FI-AP', lines: [
        'id      L3 process                  T-codes      KPI',
        'L2 Requisition & sourcing',
        'P2P-10  PR & release                ME51N        PR -> PO time',
        'L2 Ordering & receipt',
        'P2P-30  PO & release strategy       ME21N        PO accuracy',
        'P2P-40  Goods receipt (mvt 101)     MIGO         GR on time',
        'L2 Invoice & payment',
        'P2P-50  Invoice verif. (3-way)      MIRO         match rate',
        'P2P-60  GR/IR clearing & maint.     MR11  F.13',
        'P2P-70  Outgoing payment run        F110  F-53'
      ] },
      result: { title: 'Procure-to-Pay, by role', head: ['Process', 'Role', 'KPI'], rows: [
        ['P2P-10 ME51N', 'Requisitioner', 'PR → PO cycle time'],
        ['P2P-50 MIRO', 'AP accountant', '3-way match rate'],
        ['P2P-70 F110', 'AP / treasury', 'On-time vendor payment']
      ], note: 'The spend side of the ledger: one cycle, seven processes, each with an owner and a KPI.' }
    },
    {
      id: 'o2c', name: 'Order-to-Cash',
      blurb: 'A priced order passes its credit check, is delivered and billed into the ledger.',
      token: { part: 'taxline:doc', label: 'Order · O2C', opt: { state: 'open' } },
      camera: { at: ['o1', 'o2', 'o3', 'hub'], yaw: .4, pitch: .52, fit: .95 },
      steps: [
        { at: 'o1', act: 'map', level: 0, code: [2, 3], say: 'O2C-10: sales takes the order in VA01; V/08 prices it.' },
        { at: 'o1', act: 'pass', level: 2, code: [4, 4], say: 'O2C-20: the FD32 credit check passes. KPI: credit exposure controlled.' },
        { at: 'o2', act: 'import', level: 1, code: [5, 7], say: 'O2C-30/40: VL01N delivers; VF01 bills and VKOA finds the revenue accounts.' },
        { at: 'o3', act: 'trend', level: 2, code: [8, 9], set: { state: 'posted' }, say: 'O2C-50: the receivable is an open item in FBL5N. KPI: days sales outstanding.' },
        { at: 'hub', act: 'write', level: 3, code: [9, 9], say: 'Receivable and revenue sit in the ledger: the revenue side of the cycle.' }
      ],
      code: { lang: 'text', title: 'L1 O2C · Order-to-Cash · SD · FI-AR', lines: [
        'id      L3 process                       T-codes      role',
        'L2 Order management',
        'O2C-10  Sales order & pricing            VA01  V/08   Sales',
        'O2C-20  Credit check                     FD32         Credit',
        'L2 Delivery & billing',
        'O2C-30  Outbound delivery                VL01N        Logistics',
        'O2C-40  Billing & revenue determination  VF01  VKOA   Billing',
        'L2 Receivables & collection',
        'O2C-50  AR posting & open items          FBL5N        AR'
      ] },
      result: { title: 'Order-to-Cash, by KPI', head: ['Process', 'KPI'], rows: [
        ['O2C-10 Sales order & pricing', 'Order & price accuracy'],
        ['O2C-20 Credit check', 'Credit exposure controlled'],
        ['O2C-40 Billing', 'Billing cycle time'],
        ['O2C-50 AR open items', 'Days sales outstanding']
      ], note: 'From a customer order and its price to the receivable: the revenue side of the ledger.' }
    },
    {
      id: 'dunning', name: 'Overdue, dunned, cleared',
      blurb: 'A receivable goes overdue, is dunned by F150 and cleared by a payment.',
      token: { part: 'taxline:doc', label: 'Invoice · AR', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['o2', 'o3', 'hub'], yaw: .7, pitch: .55, fit: .9 },
      steps: [
        { at: 'o2', act: 'import', level: 1, code: [1, 1], say: 'O2C-40: VF01 bills the delivery. The receivable posts.' },
        { at: 'o3', act: 'alert', level: 2, code: [2, 3], say: 'O2C-50/60: FBL5N shows it overdue; the F150 dunning run picks it up.' },
        { at: 'o3', act: 'clear', level: 2, code: [4, 4], set: { state: 'cleared' }, say: 'O2C-70: F-28 posts the incoming payment and clears the open item.' },
        { at: 'hub', act: 'write', level: 3, code: [5, 5], say: 'Cleared in the ledger. KPI: unapplied cash minimised.' }
      ],
      code: { lang: 'text', title: 'L2 Receivables & collection', lines: [
        'O2C-40  Billing & revenue determination  VF01  VKOA',
        'O2C-50  AR posting & open items   FBL5N  AR accountant',
        'O2C-60  Dunning run               F150   Collections',
        'O2C-70  Incoming payment & clearing  F-28  AR accountant',
        'KPIs    DSO · overdue % reduced · unapplied cash minimised'
      ] },
      result: { title: 'Collection, by KPI', head: ['Process', 'T-code', 'KPI'], rows: [
        ['AR open items', 'FBL5N', 'Days sales outstanding'],
        ['Dunning run', 'F150', 'Overdue % reduced'],
        ['Payment & clearing', 'F-28', 'Unapplied cash minimised']
      ], note: 'Concept walk of one item through the collection group; no figures, only the page\'s own KPIs.' }
    },
    {
      id: 'r2r', name: 'Record-to-Report',
      blurb: 'The close: period control, valuation, then statements and tax filing.',
      token: { part: 'taxline:doc', label: 'Period close', opt: { state: 'posted', lines: 5 } },
      camera: { at: ['hub', 'r1', 'r2', 'r3'], yaw: .85, pitch: .58, fit: 1.05 },
      steps: [
        { at: 'hub', act: 'fan', level: 3, code: [1, 1], say: 'Both sub-ledgers have posted. Record-to-Report starts on the ledger.' },
        { at: 'r1', act: 'advance', level: 1, code: [2, 4], say: 'R2R-10/20: OB52 period control; FBS1 and F.14 post accruals and recurring entries.' },
        { at: 'r2', act: 'convert', level: 2, code: [5, 8], say: 'R2R-30/40/50: FAGL_FCV revalues FX, AFAB depreciates, KE30 shows segment margin.' },
        { at: 'r3', act: 'select2', level: 2, code: [11, 11], say: 'R2R-70: FS10N against FBL3N, GL to sub-ledger. KPI: zero reconciling items.' },
        { at: 'r3', act: 'select3', level: 4, code: [10, 12], say: 'R2R-60/80: PP30 and PND tax filings; F.01 financial statements.' }
      ],
      code: { lang: 'text', title: 'L1 R2R · Record-to-Report · FI · CO', lines: [
        'id      L3 process                       T-codes',
        'L2 Sub-ledger & period control',
        'R2R-10  Open / close posting periods     OB52',
        'R2R-20  Recurring entries, accruals      FBS1  F.14',
        'L2 Valuation & allocation',
        'R2R-30  Foreign-currency valuation       FAGL_FCV',
        'R2R-40  Asset depreciation run           AFAB',
        'R2R-50  Overhead allocation, CO-PA       KE30  KEU5',
        'L2 Close & report',
        'R2R-60  Tax reporting, VAT & WHT         PP30  PND',
        'R2R-70  GL <-> sub-ledger recon          FS10N  FBL3N',
        'R2R-80  Financial statements (FSV)       F.01'
      ] },
      result: { title: 'Record-to-Report, by KPI', head: ['Process', 'KPI'], rows: [
        ['R2R-10 Posting periods', 'Periods locked on schedule'],
        ['R2R-60 Tax reporting', 'Filing on time, audit-ready'],
        ['R2R-70 Reconciliation', 'Zero reconciling items'],
        ['R2R-80 Statements', 'Close in hours, not days']
      ], note: 'The financial close, from sub-ledger control to signed statements and tax filing.' }
    },
    {
      id: 'locked', name: 'Posting a closed period',
      blurb: 'A late invoice meets a period that OB52 has already locked.',
      token: { part: 'taxline:doc', label: 'Late invoice', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['p3', 'hub', 'r1', 'r2'], yaw: .3, pitch: .58, fit: .9 },
      steps: [
        { at: 'p3', act: 'test', level: 2, code: [1, 1], say: 'A vendor invoice is matched in MIRO after its period has ended.' },
        { at: 'hub', act: 'rest', level: 3, code: [2, 2], say: 'Its posting date falls in the period that was just closed.' },
        { at: 'r1', act: 'close', level: 1, code: [3, 3], say: 'R2R-10: OB52 has locked that period. KPI: periods locked on schedule.' },
        { at: 'r1', act: 'blocked', level: 1, code: [4, 5], set: { state: 'error' }, say: 'The posting is refused: the period stays locked.' }
      ],
      code: { lang: 'text', title: 'R2R-10 · open / close posting periods', lines: [
        'P2P-50  Invoice verification (3-way)   MIRO',
        '        posting date in the closed period',
        'R2R-10  Open / close posting periods   OB52   GL accountant',
        '        period closed -> posting refused',
        'KPI     Periods locked on schedule'
      ] },
      result: { title: 'Period control', head: ['Check', 'Outcome'], rows: [
        ['Posting date in a closed period', 'refused'],
        ['Owner', 'GL accountant, OB52']
      ], note: 'Concept case of R2R-10: a locked period protects the close; no figures shown.' }
    }
  ]
});
