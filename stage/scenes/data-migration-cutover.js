/* Scenario stage · data-migration-cutover.html · worlds "systems" + "taxline", movers kit.
   An L. The long leg at the back is the data path, in cutover order: legacy,
   locked extract, Migration Cockpit loader, reconciliation balance, go / no-go
   gate, PRD in the corner. The short leg on the right is the landscape, DEV and
   QAS, carrying config into PRD by transport. The runbook controller is the hub.
   Every T-minus phase, object, check and T-code below is on the page. */
CKStage.define('data-migration-cutover', {
  world: ['systems', 'taxline'],
  hub: 'hub',
  tags: 'DM',
  levels: ['Freeze', 'Extract', 'Load', 'Reconcile', 'Decide', 'Live'],
  camera: { yaw: .3, pitch: .6, fit: 1.12, phone: { pitch: .64, fit: 1 } },
  stations: [
    { id: 'legacy', part: 'tower', at: [-5.3, -2.2], opt: { name: 'LEGACY' }, label: 'Legacy', sub: 'T-7 freeze · T-5 extract',
      about: 'New master-data changes stop in the legacy system at T-7, so the extract is a stable baseline.' },
    { id: 'vault', part: 'vault', at: [-3.25, -2.2], opt: { name: 'EXTRACT' }, label: 'Extract', sub: 'versioned and locked',
      about: 'T-5: the definitive master and open-item extracts are pulled, versioned and locked.' },
    { id: 'loader', part: 'loader', at: [-1.2, -2.2], opt: { name: 'LTMC' }, label: 'LTMC loader', sub: 'LTMC · LSMW · MB1C',
      about: 'The S/4HANA Migration Cockpit loads twelve objects: six master, six transactional. Master data first, then the open items that reference it.' },
    { id: 'recon', part: 'taxline:balance', at: [.85, -2.2], opt: { label: 'FS10N' }, label: 'Reconcile', sub: 'FS10N · FBL5N',
      about: 'Record counts and control fields match the extract; the GL trial balance ties to legacy; sub-ledger aging ties to GL.' },
    { id: 'gate', part: 'gate', at: [2.9, -2.2], opt: { name: 'GO / NO-GO' }, label: 'Go / no-go', sub: 'six criteria · T-0',
      about: 'Every box, or you do not go. The verdict flips to GO only when all six criteria clear; otherwise the go-live slips.' },
    { id: 'prd', part: 'station', at: [4.95, -2.2], opt: { name: 'PRD' }, label: 'PRD', sub: 'OB52 · released to users',
      about: 'The target system. T-0: the posting period is opened in OB52 and the system is released to users. T+1: hypercare.' },
    { id: 'qas', part: 'station', at: [4.95, .3], rot: Math.PI / 2, opt: { name: 'QAS' }, label: 'QAS', sub: 'transport',
      about: 'Org structure and config travel by transport, not the Migration Cockpit.' },
    { id: 'dev', part: 'station', at: [4.95, 2.5], rot: Math.PI / 2, opt: { name: 'DEV' }, label: 'DEV', sub: 'org structure · config',
      about: 'Org structure and config are the container everything else loads into.' },
    { id: 'hyper', part: 'monitor', at: [.6, .9], flip: true, opt: { screens: 3, alertAt: 2 }, label: 'Hypercare', sub: 'T+1 · first live postings',
      about: 'T+1: watch the first real documents post and triage issues fast, with the team on standby.' },
    { id: 'hub', part: 'controller', at: [-2.9, 1.1], opt: { name: 'RUNBOOK' }, label: 'Runbook', sub: '9 phases · T-7 to T+1',
      about: 'The cutover is a countdown: freeze legacy, extract, load, reconcile, decide, open. Each phase reports here.' }
  ],
  tracks: [
    { id: 'extract', kind: 'rail', via: ['legacy', 'vault', 'loader'] },
    { id: 'toRecon', kind: 'arm', via: ['loader', 'recon'], opt: { side: -1 } },
    { id: 'toGate', kind: 'arm', via: ['recon', 'gate'], opt: { side: -1 } },
    { id: 'golive', kind: 'rail', via: ['gate', 'prd'] },
    { id: 'transport', kind: 'rail', via: ['dev', 'qas'] },
    { id: 'toPrd', kind: 'arm', via: ['qas', 'prd'], opt: { side: 1 } },
    { id: 'live', kind: 'amr', via: ['prd', 'hyper'] }
  ],
  scenarios: [
    {
      id: 'master', name: 'Master data first · T-3',
      blurb: 'Freeze, extract, load the six master objects in order, then count them.',
      token: { part: 'crate', label: 'Master data', opt: { accent: 'brass' } },
      steps: [
        { at: 'legacy', act: 'down', level: 0, code: [1, 1], say: 'T-7: legacy master data is frozen, so the extract is a stable baseline.' },
        { at: 'vault', act: 'store', level: 1, code: [2, 2], say: 'T-5: the final legacy extract is pulled, versioned and locked.' },
        { at: 'loader', act: 'load', level: 2, code: [3, 10], say: 'T-3: LTMC loads the masters in sequence: GL, CO, BP, material, asset, bank.' },
        { at: 'recon', act: 'weigh', level: 3, code: [11, 12], say: 'T-2: record counts and control fields match the extract.' }
      ],
      code: { lang: 'text', title: 'Master objects · load sequence', lines: [
        'T-7  freeze legacy master data       stable baseline',
        'T-5  final legacy extract            versioned, locked',
        'T-3  Migration Cockpit (LTMC), masters in sequence',
        'seq  object                 validation',
        '1    GL account master      account count + hierarchy check',
        '2    Cost / profit centers  count + standard hierarchy',
        '3    Business Partner       count + tax/bank fields',
        '4    Material master        count per material type',
        '5    Fixed asset master     count + APC values',
        '6    Bank master            count + IBAN validity',
        'T-2  reconcile master counts',
        '     record counts + control fields = the extract'
      ] },
      result: { title: 'Before any open item loads', head: ['Check', 'Against'], rows: [
        ['Record counts', 'the extract'],
        ['Control fields', 'the extract']
      ], note: 'Master data first: every open item that follows has a customer, vendor or account to point to.' }
    },
    {
      id: 'golive', name: 'Open items to GO · T-0',
      blurb: 'Balances and open items load, totals tie, all six boxes clear, PRD opens.',
      token: { part: 'crate', label: 'Open items', opt: { accent: 'brass' } },
      camera: { at: ['loader', 'recon', 'gate', 'prd', 'hyper'], yaw: .45, pitch: .55, fit: .9 },
      steps: [
        { at: 'vault', act: 'fetch', level: 1, code: [1, 1], say: 'The locked extract gives up the open items and balances.' },
        { at: 'loader', act: 'load', level: 2, code: [2, 7], say: 'T-1: GL balances, AR / AP open items, open POs, inventory and asset takeover load.' },
        { at: 'recon', act: 'weigh', level: 3, code: [8, 8], say: 'GL trial balance ties to legacy; sub-ledger aging ties to GL. FS10N / FBL5N.' },
        { at: 'gate', act: 'open', level: 4, code: [9, 9], say: 'T-0: all six criteria clear. The verdict flips to GO.' },
        { at: 'prd', act: 'import', level: 5, code: [10, 10], say: 'T-0: OB52 opens the posting period and PRD is released to users.' },
        { at: 'hyper', act: 'trend', level: 5, code: [11, 11], say: 'T+1: the first live documents post, watched in hypercare.' }
      ],
      code: { lang: 'text', title: 'Transactional objects · T-1 to T+1', lines: [
        'T-1  load open items & balances',
        '7    GL open items & balances   trial balance = legacy',
        '8    AR open items              aging = sub-ledger',
        '9    AP open items              aging = sub-ledger',
        '10   Open purchase orders       open qty + value',
        '11   Inventory balances, 561    qty + value per plant',
        '12   Asset accumulated depr.    NBV = legacy',
        'T-1  reconcile control totals   FS10N / FBL5N',
        'T-0  go / no-go                 6 / 6 criteria -> GO',
        'T-0  OB52 open posting period, release to users',
        'T+1  first live postings, hypercare'
      ] },
      result: { title: 'The decision gate', head: ['Criterion', 'State'], rows: [
        ['Master data reconciled 100%', 'cleared'],
        ['GL trial balance ties to legacy', 'cleared'],
        ['Open AR / AP tie to sub-ledger aging', 'cleared'],
        ['Critical RICEFW tested in target client', 'cleared'],
        ['Roles & authorizations assigned', 'cleared'],
        ['Fallback / rollback plan signed off', 'cleared']
      ], note: 'Every box ticked: the verdict flips to GO and the first live documents post under hypercare.' }
    },
    {
      id: 'order', name: 'Invoice before customer',
      blurb: 'An AR open item reaches the loader before its Business Partner exists.',
      token: { part: 'crate', label: 'AR open item', opt: { accent: 'brass' } },
      stream: { count: 0 },
      camera: { at: ['vault', 'loader', 'recon'], yaw: .3, pitch: .5, fit: .9 },
      steps: [
        { at: 'vault', act: 'fetch', level: 1, code: [1, 1], say: 'An AR open item (seq 8) is taken from the locked extract.' },
        { at: 'loader', act: 'rejectRow', level: 2, code: [2, 4], say: 'Its customer does not exist yet. The row is refused into the tray.' },
        { at: 'loader', act: 'load', level: 2, code: [5, 6], say: 'Sequence fixed: Business Partner (seq 3) loads first, then the AR item.' },
        { at: 'recon', act: 'weigh', level: 3, code: [7, 7], say: 'AR open items now tie: aging = sub-ledger.' }
      ],
      code: { lang: 'text', title: 'Load sequence · master before transactional', lines: [
        'AR open item (seq 8) taken from the extract',
        'You cannot load an open invoice before the customer exists.',
        'seq 8   AR open items      transactional   -> refused',
        'seq 3   Business Partner   master          not loaded yet',
        'seq 3   Business Partner   count + tax/bank fields',
        'seq 8   AR open items      loads',
        'check   aging = sub-ledger'
      ] },
      result: { title: 'Load order', head: ['Attempt', 'Sequence', 'Outcome'], rows: [
        ['First', 'AR before BP', 'refused'],
        ['Second', 'BP (3), then AR (8)', 'loaded']
      ], note: 'The sequence is the rule: master data first, then the open items that reference it.' }
    },
    {
      id: 'nogo', name: 'Totals do not tie · NO-GO',
      blurb: 'The trial balance does not tie to legacy. The gate stays shut and go-live slips.',
      token: { part: 'crate', label: 'GL balances', opt: { accent: 'brass' } },
      stream: { count: 0 },
      camera: { at: ['loader', 'recon', 'gate', 'prd'], yaw: .7, pitch: .55, fit: .9 },
      steps: [
        { at: 'vault', act: 'fetch', level: 1, code: [1, 1], say: 'The GL open items and balances come out of the locked extract.' },
        { at: 'loader', act: 'load', level: 2, code: [2, 2], say: 'T-1: the balances load with the other open items.' },
        { at: 'recon', act: 'tiltL', level: 3, code: [3, 4], say: 'FS10N against legacy: the GL trial balance does not tie.' },
        { at: 'gate', act: 'freeze', level: 4, code: [5, 7], say: 'The gate holds: NO-GO. The go-live slips; no exceptions on finance.',
          emit: [{ token: 'ticket', to: 'hub', kind: 'air', label: 'NO-GO' }] }
      ],
      code: { lang: 'text', title: 'Go / no-go · the rule', lines: [
        'T-5  extract: GL open items & balances',
        'T-1  load open items & balances',
        'T-1  reconcile control totals   FS10N / FBL5N',
        '     GL trial balance ties to legacy      -> no',
        'T-0  go / no-go decision',
        '     the gate is cleared, or the go-live slips',
        '     no exceptions on finance'
      ] },
      result: { title: 'Verdict', head: ['Criterion', 'State'], rows: [
        ['GL trial balance ties to legacy', 'not cleared'],
        ['Verdict', 'NO-GO']
      ], note: 'One open box is enough: the system does not go live until the trial balance ties.' }
    },
    {
      id: 'config', name: 'Config by transport',
      blurb: 'Org structure and config reach PRD by transport, never through the loader.',
      token: { part: 'packet', label: 'Config' },
      stream: { count: 1 },
      camera: { at: ['dev', 'qas', 'prd', 'gate'], yaw: .95, pitch: .55, fit: .9 },
      steps: [
        { at: 'dev', act: 'import', level: 2, code: [1, 3], say: 'Org structure and config are built in DEV.' },
        { at: 'qas', act: 'import', level: 2, code: [4, 4], say: 'A transport carries them to QAS, not the Migration Cockpit.' },
        { at: 'prd', act: 'import', level: 2, code: [5, 6], say: 'The same transport reaches PRD: the container everything else loads into.' },
        { at: 'prd', act: 'hold', level: 2, code: [7, 7], say: 'PRD now waits for the data: the masters load into it from T-3.' }
      ],
      code: { lang: 'text', title: 'Config travels by transport', lines: [
        'Org structure & config travel by transport,',
        'not the Migration Cockpit.',
        'DEV   org structure and config',
        'QAS   transport',
        'PRD   transport',
        '      the container everything else loads into',
        'T-3   master data loads into it, LTMC'
      ] },
      result: { title: 'Two roads into PRD', head: ['What', 'Road'], rows: [
        ['Org structure, config', 'transport DEV > QAS > PRD'],
        ['Master and open items', 'Migration Cockpit']
      ], note: 'The container travels by transport; only data goes through the loader.' }
    },
    {
      id: 'hyper', name: 'Hypercare · T+1',
      blurb: 'The gate clears, PRD opens and the first live postings are watched.',
      token: { part: 'ticket', label: 'First posting', opt: { state: 'new' } },
      stream: { count: 0 },
      camera: { at: ['gate', 'prd', 'hyper', 'qas'], yaw: .2, pitch: .6, fit: .9 },
      steps: [
        { at: 'gate', act: 'open', level: 4, code: [1, 2], say: 'T-0: the reconciliation gate is cleared. GO.' },
        { at: 'prd', act: 'import', level: 5, code: [3, 3], say: 'OB52 opens the posting period; the system is released to users.' },
        { at: 'hyper', act: 'alert', level: 5, code: [4, 5], set: { state: 'open' }, say: 'T+1: the first real documents post. An issue is raised.' },
        { at: 'hyper', act: 'clear', level: 5, code: [6, 6], set: { state: 'closed' }, say: 'It is triaged fast, with the team on standby.' }
      ],
      code: { lang: 'text', title: 'T-0 to T+1', lines: [
        'T-0  go / no-go decision    Steering + PM',
        '     the reconciliation gate is cleared',
        'T-0  open periods, unfreeze   OB52, release to users',
        'T+1  first live postings, hypercare     whole team',
        '     watch the first real documents post',
        '     triage issues fast, team on standby'
      ] },
      result: { title: 'After go-live', head: ['Phase', 'Owner'], rows: [
        ['Go / no-go decision', 'Steering + PM'],
        ['Open periods, unfreeze', 'Consultant'],
        ['Hypercare', 'Whole team']
      ], note: 'Go-live is not the end of the runbook: hypercare watches the first real documents post.' }
    }
  ]
});
