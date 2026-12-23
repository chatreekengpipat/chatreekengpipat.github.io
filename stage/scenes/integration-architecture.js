/* Scenario stage · integration-architecture.html · worlds "systems" + "taxline" + "ledger", movers kit.
   A bow tie round one ledger. Two lanes come in from the left (module postings
   on the back lane, the POS feed on the front lane), four robot arms hand every
   product into or out of ACDOCA (the hub), and two lanes leave on the right (the
   Revenue Department through CPI at the back, the bank at the front). Every
   T-code, key, format and table below is on the page; nothing is added. */
CKStage.define('integration-architecture', {
  world: ['systems', 'taxline', 'ledger'],
  hub: 'hub',
  tags: 'IF',
  levels: ['Trigger', 'Interface', 'Ledger', 'Partner', 'Errors'],
  camera: { yaw: .6, pitch: .56, fit: 1.05, phone: { pitch: .62, fit: 1 } },
  stations: [
    { id: 'log', part: 'taxline:printer', at: [-4.2, -1.9], opt: { label: 'MIGO VF01' }, label: 'Modules', sub: 'MM · SD · MIGO · VF01',
      about: 'Logistics posts through FI in real time. A goods receipt (MIGO), an invoice (MIRO) or a billing document (VF01) starts the posting.' },
    { id: 'acct', part: 'taxline:press', at: [-1.8, -1.9], opt: { label: 'OBYC VKOA', head: 'ACCT' }, label: 'Account det.', sub: 'OBYC · VKOA',
      about: 'OBYC resolves the G/L accounts of a goods movement (keys BSX, WRX, PRD). VKOA maps billing condition types to G/L accounts.' },
    { id: 'hub', part: 'ledger:slabs', at: [.6, 0], opt: { name: 'ACDOCA', layers: 2, tags: ['FI', 'CO'] }, label: 'S/4HANA', sub: 'ACDOCA · FI + CO',
      about: 'The Universal Journal: one line-item table for FI and CO. Every interface posts into it or reads out of it, so the ledger stays the single source of truth.' },
    { id: 'pos', part: 'tower', at: [-5, 1.9], opt: { name: 'POS / CRM' }, label: 'POS / CRM', sub: 'sales and customer feed',
      about: 'The front-end. A store sale or a new customer starts an inbound flow to SAP.' },
    { id: 'idoc', part: 'queue', at: [-2.8, 1.9], opt: { name: 'IDOC', slots: 5, fill: 2 }, label: 'IDoc queue', sub: 'asynchronous document',
      about: 'The sales feed arrives as IDocs (or OData for real time). A failed IDoc sits in error status for reprocessing, with no data loss.' },
    { id: 'we02', part: 'monitor', at: [-.6, 1.9], opt: { screens: 3, alertAt: 2 }, label: 'IDoc monitor', sub: 'WE02 · BD87',
      about: 'IDoc status monitoring. WE02 shows the status of each IDoc; BD87 reprocesses the ones in error.' },
    { id: 'cpi', part: 'gateway', at: [3, -1.9], opt: { name: 'CPI' }, label: 'SAP CPI', sub: 'Integration Suite',
      about: 'The middleware for external partners. It maps tax reports and e-Tax invoices to the required Thai format for the Revenue Department API.' },
    { id: 'rd', part: 'tower', at: [5.2, -1.9], opt: { name: 'REVENUE DEPT' }, label: 'Revenue Dept', sub: 'e-Tax · e-WHT',
      about: 'VAT and WHT reports and e-Tax invoices are submitted to its API, monthly or per document. Status is tracked per document.' },
    { id: 'bank', part: 'tower', at: [3, 1.9], opt: { name: 'BANK' }, label: 'Bank', sub: 'pain.001 · CAMT.053',
      about: 'Daily batch. The payment file goes out in ISO 20022 pain.001; the bank statement comes back as CAMT.053 or MT940.' },
    { id: 'clr', part: 'bin', at: [5.2, 1.9], opt: { name: 'CLEARING' }, label: 'Clearing', sub: 'unmatched statement lines',
      about: 'Statement lines that match open items reconcile by themselves. An unmatched line routes here, a clearing exception for manual assignment.' }
  ],
  tracks: [
    { id: 'modules', kind: 'taxline:belt', via: ['log', 'acct'] },
    { id: 'feed', kind: 'pipe', via: ['pos', 'idoc', 'we02'] },
    { id: 'postM', kind: 'arm', via: ['acct', 'hub'], opt: { base: [-1.5, -.5], grip: .44 } },
    { id: 'postI', kind: 'arm', via: ['we02', 'hub'], opt: { base: [1.2, 1.3] } },
    { id: 'outT', kind: 'arm', via: ['hub', 'cpi'], opt: { base: [2.8, -.6], grip: .44 } },
    { id: 'outB', kind: 'arm', via: ['hub', 'bank'], opt: { base: [2.8, .6], grip: .44 } },
    { id: 'tax', kind: 'pipe', via: ['cpi', 'rd'] },
    { id: 'stmt', kind: 'pipe', via: ['bank', 'clr'] },
    { id: 'dueList', kind: 'air', via: ['acct', 'log'] },
    { id: 'reject', kind: 'air', via: ['rd', 'cpi'] }
  ],
  scenarios: [
    {
      id: 'gr', name: 'Goods receipt · MM to FI',
      blurb: 'MIGO posts a goods receipt. The FI document is born in the same posting.',
      token: { part: 'taxline:doc', label: 'MIGO · GR', opt: { state: 'open' } },
      steps: [
        { at: 'log', act: 'print', level: 0, code: [1, 3], say: 'A goods receipt in MIGO (or an invoice in MIRO) starts the posting.' },
        { at: 'acct', act: 'stamp', level: 1, code: [4, 6], say: 'OBYC, automatic account determination, resolves the G/L accounts: BSX, WRX, PRD.' },
        { at: 'hub', act: 'write', level: 2, code: [6, 7], set: { state: 'posted' }, say: 'The FI document is created synchronously, in the same posting as the movement.' },
        { at: 'hub', act: 'fan', level: 2, code: [7, 8], say: 'FI and CO share one table, ACDOCA. No FI-CO reconciliation ledger is needed.' }
      ],
      code: { lang: 'config', title: 'Interface · MM -> FI', lines: [
        'Interface  MM -> FI              real-time posting',
        'Direction  goods movement / invoice -> FI document',
        'Trigger    goods receipt MIGO  or  invoice MIRO',
        'How        OBYC  automatic account determination',
        '           keys  BSX / WRX / PRD  ->  G/L accounts',
        '           FI document created in the same posting',
        'Ledger     ACDOCA  one line-item table for FI + CO',
        '           no periodic FI-CO reconciliation',
        'Errors     posting fails atomically',
        '           no GR without its FI document',
        '           missing OBYC entry stops the movement'
      ] },
      result: { title: 'MM to FI', head: ['Field', 'Value'], rows: [
        ['Trigger', 'MIGO / MIRO'],
        ['How', 'OBYC · BSX / WRX / PRD'],
        ['Ledger', 'ACDOCA, real time'],
        ['Errors', 'fails atomically']
      ], note: 'The ledger is never out of step with operations: no goods receipt without its FI document.' }
    },
    {
      id: 'bill', name: 'Billing held · VKOA',
      blurb: 'VF01 releases a billing document while VKOA is still incomplete.',
      token: { part: 'taxline:doc', label: 'VF01 · billing', opt: { state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['log', 'acct', 'hub'], yaw: .45, pitch: .54, fit: .9 },
      steps: [
        { at: 'log', act: 'print', level: 0, code: [1, 3], say: 'VF01 creates the billing document and releases it to accounting.' },
        { at: 'acct', act: 'reject', level: 4, code: [4, 5], set: { state: 'error' }, say: 'VKOA is incomplete for a condition type. Release to accounting is blocked.' },
        { at: 'log', act: 'jam', level: 4, code: [6, 6], say: 'The document sits in the billing due list until it is fixed.' },
        { at: 'acct', act: 'stamp', level: 1, code: [7, 8], set: { state: 'posted' }, say: 'VKOA now maps every condition type to a G/L account. Release goes through.' },
        { at: 'hub', act: 'write', level: 2, code: [9, 10], say: 'Receivable and output-VAT lines post to FI-AR in the same step.' }
      ],
      code: { lang: 'config', title: 'Interface · SD -> FI-AR', lines: [
        'Interface  SD -> FI-AR           real-time posting',
        'Direction  billing document -> FI-AR receivable',
        'Trigger    billing VF01, release to accounting',
        'How        VKOA  revenue account determination',
        '           condition type -> G/L   (incomplete)',
        'Errors     blocked from release -> billing due list',
        'Fix        complete VKOA, release again',
        '           condition type -> G/L   (complete)',
        'Posting    receivable line         FI-AR',
        '           output-VAT line         same step'
      ] },
      result: { title: 'SD to FI-AR', head: ['Attempt', 'VKOA', 'Outcome'], rows: [
        ['First release', 'incomplete', 'blocked, due list'],
        ['After the fix', 'complete', 'posted to FI-AR']
      ], note: 'An incomplete VKOA never posts half a document: the billing waits in the due list.' }
    },
    {
      id: 'pos', name: 'POS sale · IDoc in',
      blurb: 'A store sale reaches SAP as an IDoc; the customer master follows by BAPI.',
      token: { part: 'idoc', label: 'POS sale' },
      camera: { at: ['pos', 'idoc', 'we02', 'hub'], yaw: .7, pitch: .52, fit: .9 },
      steps: [
        { at: 'pos', act: 'send', level: 0, code: [1, 3], say: 'A store sale posts in the front-end. The sales feed leaves as an IDoc.',
          emit: [{ token: 'packet', to: 'hub', kind: 'air', label: 'BAPI · BP' }] },
        { at: 'idoc', act: 'enqueue', level: 1, code: [4, 5], say: 'The IDoc waits in the inbound queue: an asynchronous document.' },
        { at: 'we02', act: 'trend', level: 4, code: [8, 8], say: 'WE02 shows the status of every IDoc on its way in.' },
        { at: 'hub', act: 'write', level: 2, code: [6, 7], say: 'The IDoc creates the billing / FI posting. A BAPI keeps the Business Partner aligned.' }
      ],
      code: { lang: 'config', title: 'Interface · POS / CRM -> SAP', lines: [
        'Interface  POS / CRM -> SAP      real-time / batch',
        'Direction  POS sales & customer master -> SAP',
        'Trigger    store sale posted or customer created',
        'How        sales feed inbound as IDoc',
        '           (or OData for real-time)',
        '           creates the billing / FI posting',
        '           customer master syncs via BAPI -> BP',
        'Errors     IDoc status monitoring  WE02 / BD87'
      ] },
      result: { title: 'POS / CRM to SAP', head: ['Flow', 'Technology', 'Lands in'], rows: [
        ['Sales feed', 'IDoc (or OData)', 'billing / FI posting'],
        ['Customer master', 'BAPI', 'Business Partner']
      ], note: 'Store sales and customers reach the ledger without rekeying.' }
    },
    {
      id: 'idoc', name: 'Failed IDoc · BD87',
      blurb: 'An inbound IDoc fails, waits in error status, then BD87 reprocesses it.',
      token: { part: 'idoc', label: 'IDoc · error' },
      stream: { count: 0 },
      camera: { at: ['pos', 'idoc', 'we02', 'hub'], yaw: .35, pitch: .5, fit: .95 },
      steps: [
        { at: 'pos', act: 'send', level: 0, code: [1, 1], say: 'A sales feed leaves the POS as an IDoc.' },
        { at: 'idoc', act: 'stuck', level: 4, code: [2, 3], say: 'The IDoc fails and stays in error status. Its data is kept.' },
        { at: 'we02', act: 'alert', level: 4, code: [4, 4], say: 'WE02, IDoc status monitoring, shows the failed IDoc in red.' },
        { at: 'we02', act: 'clear', level: 4, code: [5, 6], say: 'BD87 reprocesses the IDoc from its error status.' },
        { at: 'hub', act: 'write', level: 2, code: [7, 7], say: 'The IDoc posts to FI. No data was lost on the way.' }
      ],
      code: { lang: 'text', title: 'IDoc error handling', lines: [
        'inbound IDoc   POS sales feed',
        'status         error',
        '               sits in error status, data kept',
        'WE02           IDoc status monitoring -> failed IDoc',
        'BD87           reprocess the IDoc in error',
        'status         processed',
        'result         billing / FI posting, no data loss'
      ] },
      result: { title: 'One failed IDoc', head: ['Stage', 'Tool', 'Status'], rows: [
        ['Arrives', 'IDoc queue', 'error'],
        ['Seen', 'WE02', 'error'],
        ['Reprocessed', 'BD87', 'posted']
      ], note: 'An asynchronous interface fails safely: the IDoc waits for reprocessing, no data is lost.' }
    },
    {
      id: 'bank', name: 'Payment run · F110',
      blurb: 'F110 sends a payment file to the bank; the statement comes back and is matched.',
      token: { part: 'taxline:file', label: 'pain.001', opt: { ext: 'PAIN' } },
      stream: { count: 1 },
      camera: { at: ['hub', 'bank', 'clr'], yaw: .9, pitch: .58, fit: .72 },
      steps: [
        { at: 'hub', act: 'read2', level: 0, code: [1, 3], say: 'Payment run F110 starts the outbound flow from the ledger.' },
        { at: 'bank', act: 'receive', level: 3, code: [4, 5], say: 'DMEE builds the file in the bank format, ISO 20022 pain.001. The bank takes it.' },
        { at: 'bank', act: 'send', level: 3, code: [6, 7], say: 'The bank statement comes back in, as CAMT.053 or MT940.',
          emit: [{ token: 'packet', to: 'hub', kind: 'air', label: 'CAMT.053' }] },
        { at: 'clr', act: 'drop', level: 4, code: [8, 9], set: { state: 'error' }, say: 'Matched lines clear open items. An unmatched line goes to a clearing exception.' }
      ],
      code: { lang: 'config', title: 'Interface · SAP -> Bank', lines: [
        'Interface  SAP -> Bank           daily batch',
        'Direction  payment file out, bank statement in',
        'Trigger    payment run F110 -> outbound',
        'How        DMEE / SAP CPI, bank format',
        '           ISO 20022 pain.001',
        'Inbound    statement import',
        '           CAMT.053 / MT940 -> auto-reconcile open items',
        'Errors     file acknowledgements, reprocessing queue',
        '           unmatched line -> clearing exception'
      ] },
      result: { title: 'SAP to Bank', head: ['Direction', 'Format', 'Lands in'], rows: [
        ['Out', 'pain.001', 'bank'],
        ['In', 'CAMT.053 / MT940', 'open items, cleared'],
        ['Exception', 'unmatched line', 'manual assignment']
      ], note: 'Payments leave and statements return on one interface; only the unmatched lines need a person.' }
    },
    {
      id: 'etax', name: 'e-Tax rejected · CPI',
      blurb: 'A VAT filing is rejected with an error code, corrected and resubmitted.',
      token: { part: 'taxline:file', label: 'VAT · WHT', opt: { ext: 'ETAX', state: 'open' } },
      stream: { count: 0 },
      camera: { at: ['hub', 'cpi', 'rd'], yaw: -.35, pitch: .62, fit: .85 },
      steps: [
        { at: 'hub', act: 'read1', level: 0, code: [1, 3], say: 'The month-end tax run picks the VAT and WHT reports and the e-Tax invoices.' },
        { at: 'cpi', act: 'map', level: 1, code: [4, 5], say: 'SAP CPI maps them to the required Thai format for the Revenue Department API.' },
        { at: 'rd', act: 'receive', level: 3, code: [6, 6], say: 'The Revenue Department API receives them. Status is tracked per document.' },
        { at: 'cpi', act: 'block', level: 4, code: [7, 7], set: { state: 'error' }, say: 'A reject returns an error code. It blocks the filing until corrected.' },
        { at: 'cpi', act: 'pass', level: 1, code: [8, 8], set: { state: 'posted' }, say: 'Corrected and resubmitted through the Integration Suite.' },
        { at: 'rd', act: 'receive', level: 3, code: [9, 9], say: 'The corrected filing reaches the API; its status is tracked per document.' }
      ],
      code: { lang: 'config', title: 'Interface · SAP -> Revenue Dept', lines: [
        'Interface  SAP -> Revenue Dept   monthly / per-doc',
        'Direction  VAT & withholding submission',
        'Trigger    month-end tax run, per-invoice e-document',
        'How        SAP CPI / Integration Suite',
        '           Revenue Department API, Thai format',
        'Status     tracked per document',
        'Reject     error code -> filing blocked',
        'Fix        correct, then resubmit',
        'Status     tracked per document'
      ] },
      result: { title: 'SAP to Revenue Dept', head: ['Attempt', 'Response', 'Filing'], rows: [
        ['First submission', 'error code', 'blocked'],
        ['Resubmission', 'status tracked', 'unblocked']
      ], note: 'A rejected e-Tax submission stops the filing instead of slipping through.' }
    }
  ]
});
