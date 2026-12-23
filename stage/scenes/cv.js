/* Scenario stage · cv.html · world "pressroom", movers kit.
   The résumé as a line of career stops. A skill token travels from stop to stop
   and each stop adds a ring: the degree, the internship, the ERP years with
   their go-lives and specs, the SAP FI/CO role with its tax review, the
   certifications in progress and the self-study. Dates are exactly as printed
   on cv.html; every count is on that page. */
CKStage.define('cv', {
  world: ['pressroom'],
  hub: 'hub',
  levels: ['Study', 'Intern', 'Deliver', 'SAP FI/CO', 'Next'],
  camera: { yaw: .6, pitch: .52 },
  stations: [
    { id: 'edu', part: 'stop', at: [-4.8, -1.7], opt: { label: 'B.ENG', date: '2019–2022' }, label: 'B.Eng', sub: '2019–2022 · GPAX 3.40',
      about: 'B.Eng Mechanical Engineering, 2019–2022. Second Class Honours, GPAX 3.40.' },
    { id: 'intern', part: 'stop', at: [-2.4, -1.7], opt: { label: 'INTERN', date: '2020' }, label: 'Intern', sub: '2020 · SAP end-user',
      about: 'Talent Engineering Intern and SAP end-user, 2020: the full procurement workflow. Best Achievement Award from the full intern cohort.' },
    { id: 'erp', part: 'stop', at: [0, -1.7], opt: { label: 'ERP', date: '2023 – 2026' }, label: 'ERP consultant', sub: '2023 – 2026 · sole consultant',
      about: 'ERP Implementation Consultant & Business Analyst on XeerSoft Cloud ERP, 2023 – 2026: sole on-site consultant, full lifecycle.' },
    { id: 'golive', part: 'counter', at: [2.4, -1.7], opt: { label: 'GO-LIVES', values: [4, 200, 3] }, label: 'Go-lives', sub: '4 systems · ~200 users',
      about: '4 systems end-to-end. About 200 users across 3 branches and 5 integrated modules.' },
    { id: 'fd', part: 'platen', at: [4.9, 0], rot: Math.PI / 2, flip: true, opt: { label: 'SPECS' }, label: 'Specs', sub: 'FD · Use Case · User Story',
      about: 'Embedded BA: requirements gathered and FDs, Use Cases and User Stories written for the remote development team.' },
    { id: 'sap', part: 'stop', at: [2.4, 1.7], flip: true, opt: { label: 'SAP FI/CO', date: 'Jul 2026 – present' }, label: 'SAP FI/CO', sub: 'Jul 2026 – present · Accenture',
      about: 'SAP FI/CO Consultant · Business Architecture Analyst at Accenture, Bangkok, on an energy-sector ECC to S/4HANA migration.' },
    { id: 'tax', part: 'gate', at: [0, 1.7], flip: true, opt: { label: 'TAX REVIEW', sign: 'FI DOCS', checks: 3 }, label: 'Tax review', sub: '3 ledger currencies',
      about: 'Tax reviewer of FI documents in integration test: BKPF, BSEG, BSET, WITH_ITEM and ACDOCA, in 3 ledger currencies.' },
    { id: 'cert', part: 'stop', at: [-2.4, 1.7], flip: true, opt: { label: 'CERTIFY', date: 'in progress' }, label: 'Certification', sub: 'C_TS4FI · C_TS4CO',
      about: 'SAP S/4HANA FI (C_TS4FI) and CO (C_TS4CO): in progress.' },
    { id: 'self', part: 'rack', at: [-4.8, 1.7], flip: true, opt: { label: 'SAMPLES', sign: 'SAMPLES', slot: 2 }, label: 'Work samples', sub: 'self-study since Dec 2026',
      about: 'The Tax Machine: how I test tax postings in SAP S/4HANA. SAP Expert Track: self-study since Dec 2026, ten web lessons and labs.' },
    { id: 'hub', part: 'controller', at: [-4.9, 0], rot: Math.PI / 2, opt: { name: 'RESUME', deck: 0.6 }, label: 'Résumé', sub: 'print / save as PDF',
      about: 'The résumé above prints as a two-page A4 copy. This stage stays on screen and is left out of print.' }
  ],
  tracks: [
    { id: 'in', kind: 'feed', via: ['edu', 'intern', 'erp', 'golive'] },
    { id: 'turn', kind: 'amr', via: ['golive', 'fd', 'sap'] },
    { id: 'out', kind: 'feed', via: ['sap', 'tax', 'cert', 'self'] }
  ],
  scenarios: [
    {
      id: 'path', name: 'Stop by stop',
      blurb: 'A skill token rides the résumé: every stop adds a ring.',
      token: { part: 'skill', label: 'skills', opt: { rings: 0 } },
      steps: [
        { at: 'edu', act: 'award', level: 0, code: [1, 1], set: { rings: 1 }, say: 'B.Eng Mechanical Engineering, 2019–2022: Second Class Honours, GPAX 3.40.' },
        { at: 'intern', act: 'award', level: 1, code: [2, 2], set: { rings: 2 }, say: '2020: Talent Engineering Intern and SAP end-user. Best Achievement Award.' },
        { at: 'erp', act: 'award', level: 2, code: [3, 3], set: { rings: 3 }, say: '2023 – 2026: ERP Implementation Consultant & Business Analyst.' },
        { at: 'golive', act: 'count', level: 2, code: [4, 4], say: 'XeerSoft Cloud ERP: 4 systems end-to-end, as the sole on-site consultant.' },
        { at: 'sap', act: 'award', level: 3, code: [5, 5], set: { rings: 4 }, say: 'Jul 2026 – present: SAP FI/CO Consultant at Accenture, Bangkok.' },
        { at: 'tax', act: 'scan', level: 3, code: [6, 6], say: 'Tax reviewer of FI documents, in 3 ledger currencies.' },
        { at: 'cert', act: 'hold', level: 4, code: [7, 7], set: { rings: 5, state: 'progress' }, say: 'C_TS4FI · C_TS4CO: in progress.' },
        { at: 'self', act: 'post', level: 4, code: [8, 8], say: 'SAP Expert Track: self-study since Dec 2026.' }
      ],
      code: { lang: 'text', title: 'Résumé · the stops', lines: [
        '2019–2022           B.Eng Mechanical Engineering · GPAX 3.40',
        '2020                Talent Engineering Intern · SAP End-User',
        '2023 – 2026         ERP Implementation Consultant & BA',
        '                    XeerSoft Cloud ERP · 4 go-lives',
        'Jul 2026 – present  SAP FI/CO Consultant · Accenture',
        '                    tax reviewer · 3 ledger currencies',
        'in progress         C_TS4FI · C_TS4CO',
        'Dec 2026            SAP Expert Track, self-study since'
      ] },
      result: { title: 'The path so far', head: ['When', 'Stop'], rows: [
        ['2019–2022', 'B.Eng Mechanical Engineering'],
        ['2020', 'Talent Engineering Intern · SAP End-User'],
        ['2023 – 2026', 'ERP Implementation Consultant & BA'],
        ['Jul 2026 – present', 'SAP FI/CO Consultant · Accenture'],
        ['since Dec 2026', 'SAP Expert Track, self-study']
      ], note: 'Dates exactly as printed on the résumé above.' }
    },
    {
      id: 'xeersoft', name: 'Four go-lives',
      blurb: '2023 – 2026 on XeerSoft Cloud ERP: four systems, about 200 users.',
      token: { part: 'skill', label: 'skills', opt: { rings: 2 } },
      camera: { yaw: .85, pitch: .5 },
      steps: [
        { at: 'erp', act: 'award', level: 2, code: [1, 3], set: { rings: 3 }, say: '2023 – 2026: sole on-site consultant, from configuration to hypercare.' },
        { at: 'golive', act: 'count', level: 2, code: [4, 5], say: '4 systems end-to-end: P2P, Pricing & AR, CRM Star Reward Loyalty, STEM Billing.' },
        { at: 'golive', act: 'count2', level: 2, code: [6, 6], say: 'About 200 users across 3 branches and 5 integrated modules.' },
        { at: 'fd', act: 'print', level: 2, code: [7, 7], set: { state: 'earned' }, say: 'Embedded BA: FDs, Use Cases and User Stories for the remote developers.' }
      ],
      code: { lang: 'text', title: 'ERP Implementation Consultant & BA', lines: [
        'ERP Implementation Consultant & Business Analyst · 2023 – 2026',
        'XeerSoft Cloud ERP · Bangkok',
        'role     sole on-site consultant, full lifecycle',
        'systems  P2P · Strategic Pricing & AR',
        '         CRM Star Reward Loyalty · STEM Billing & Profitability',
        'users    ~200 across 3 branches and 5 integrated modules',
        'BA       FDs · Use Cases · User Stories'
      ] },
      result: { title: 'Selected delivered results', head: ['Area', 'Result'], rows: [
        ['Procure-to-Pay', '68→87% vendor on-time · 30→0% unauthorised POs'],
        ['Pricing', '480→15 min pricing decision'],
        ['AR and dunning', '78→96% collection · 42→12 days overdue'],
        ['Billing', '฿2.18M billed · 49.6% margin'],
        ['UAT', '60 defects · 5 cycles · blockers 11→0']
      ], note: '4 go-lives, 2023–2026, as printed on the résumé.' }
    },
    {
      id: 'tax', name: 'Tax reviewer',
      blurb: 'Jul 2026 – present: five tax objects, FI documents in three currencies.',
      token: { part: 'skill', label: 'skills', opt: { rings: 3 } },
      camera: { yaw: .5, pitch: .52 },
      steps: [
        { at: 'sap', act: 'award', level: 3, code: [1, 2], set: { rings: 4 }, say: 'Jul 2026 – present: five custom tax objects across four countries.' },
        { at: 'tax', act: 'scan', level: 3, code: [3, 4], say: 'Tax reviewer: BKPF, BSEG, BSET, WITH_ITEM and ACDOCA, in 3 ledger currencies.' },
        { at: 'tax', act: 'pass', level: 3, code: [5, 7], say: '17 unit-test cases, 20+ integration scenarios, 16 findings logged.' },
        { at: 'cert', act: 'hold', level: 4, code: [8, 8], set: { rings: 5, state: 'progress' }, say: 'Preparing along the certification paths C_TS4FI · C_TS4CO.' }
      ],
      code: { lang: 'text', title: 'SAP FI/CO Consultant · Jul 2026 – present', lines: [
        'SAP FI/CO Consultant · Accenture · Jul 2026 – present',
        'objects   5 custom tax objects · 4 countries',
        'review    BKPF · BSEG · BSET · WITH_ITEM · ACDOCA',
        'ledgers   3 ledger currencies',
        'tests     17 unit-test cases · 20+ integration scenarios',
        'findings  16 logged · 3 self-assessed-VAT defects retested',
        'training  6 decks · 5 quizzes · 3 sessions',
        'next      C_TS4FI · C_TS4CO (in progress)'
      ] },
      result: { title: 'The current role', head: ['Count', 'What'], rows: [
        ['5', 'custom tax objects, 4 countries'],
        ['17', 'unit-test cases'],
        ['20+', 'tax integration scenarios'],
        ['16', 'findings logged'],
        ['3', 'training sessions delivered']
      ], note: 'Counts as printed on the résumé.' }
    },
    {
      id: 'start', name: 'Engineer to SAP user',
      blurb: '2019–2022 and 2020: the degree, then SAP as an end-user on the line.',
      token: { part: 'skill', label: 'skills', opt: { rings: 0 } },
      camera: { at: ['edu', 'intern', 'erp', 'golive'], yaw: .55, pitch: .5, fit: .95 },
      steps: [
        { at: 'edu', act: 'award', level: 0, code: [1, 2], set: { rings: 1 }, say: 'B.Eng Mechanical Engineering, 2019–2022.' },
        { at: 'intern', act: 'arrive', level: 1, code: [3, 3], say: '2020: Talent Engineering Intern, the FPDU Assist Device project.' },
        { at: 'intern', act: 'award', level: 1, code: [4, 5], set: { rings: 2 }, say: 'SAP as end-user for the procurement workflow MSR → e-AR → PR → PO.' },
        { at: 'erp', act: 'arrive', level: 2, code: [6, 6], say: 'Next stop, 2023 – 2026: ERP consultant on XeerSoft Cloud ERP.' }
      ],
      code: { lang: 'text', title: 'Before the ERP years', lines: [
        '2019–2022    B.Eng Mechanical Engineering',
        '             Second Class Honours · GPAX 3.40',
        '2020         Talent Engineering Intern · SAP End-User',
        '             MSR -> e-AR -> PR -> PO · FPDU Assist Device',
        '             Best Achievement Award, full intern cohort',
        '2023 – 2026  ERP Implementation Consultant & Business Analyst'
      ] },
      result: { title: 'The first two stops', head: ['When', 'What', 'Note'], rows: [
        ['2019–2022', 'B.Eng Mechanical Engineering', 'GPAX 3.40'],
        ['2020', 'Talent Engineering Intern', 'Best Achievement Award']
      ], note: 'Dates exactly as printed on the résumé above.' }
    }
  ]
});
