/* ============================================================
   Global command-palette search — self-contained, loads on every
   page (both design systems). Open with Cmd/Ctrl-K or "/" or the
   nav search button. Injects its own styles + overlay + index.
   No dependencies.
   ============================================================ */
(function () {
  'use strict';
  if (window.__ckSearch) return; window.__ckSearch = true;

  /* ---- Record this page as visited (read-progress; hubs read this) ---- */
  try {
    var _vk = 'ck-visited';
    var _vv = JSON.parse(localStorage.getItem(_vk) || '{}') || {};
    var _pg = (location.pathname || '/index.html').replace(/^\/+/, '').replace(/\/+$/, '/index.html');
    if (!_pg) _pg = 'index.html';
    _vv[_pg] = Date.now();
    localStorage.setItem(_vk, JSON.stringify(_vv));
  } catch (e) {}

  /* ---- Search index (curated: pages + key reference terms) ---- */
  var IDX = [
    // Primary pages
    { t: 'Home', u: 'index.html', c: 'Page', k: 'portfolio overview start chatree kengpipat cee sap fi/co consultant fico' },
    { t: 'Background', u: 'index.html#start', c: 'Portfolio', k: 'about career education experience' },
    { t: 'SAP FI/CO', alias: 'FI/CO', u: 'index.html#sap-tax', c: 'Portfolio', k: 'fico finance controlling consultant accenture posting tax' },
    { t: 'Cloud ERP', u: 'index.html#impact', c: 'Portfolio', k: 'projects implementation go-live' },
    { t: 'Contact', u: 'index.html#contact', c: 'Portfolio', k: 'email hire available phone linkedin ติดต่อ' },
    // >>> sap-new-top
    { t: 'The Tax Machine — SAP S/4HANA FI-Tax, end to end', u: 'sap-tax-machine.html', c: 'SAP FI/CO', k: 'sap fi tax sap fi-tax tax machine fi-tax story current role accenture wht vat pnd54 pp36 reconciliation report case files review game 3d engine fut sit kut findings' },
    { t: 'SAP Expert Track: lessons and labs', u: 'sap-expert-track.html', c: 'SAP FI/CO', k: 'expert track lessons labs curriculum self study sap fi tax recreated screens standard before custom' },
    { t: 'SAP Table Explorer: search tables like SE16N', u: 'sap-table-explorer.html', c: 'SAP FI/CO', k: 'se16n se16h table search transactional master data bkpf bseg acdoca bset with_item lfa1 kna1 but000 t001 t007a t059z tcurr fields keys joins guideline simulator bsik bsak ekko ekpo ekbe rbkp rseg a003 konp lfbw select where missions relationship map ตาราง' },
    // <<< sap-new-top
    { t: 'Résumé / CV', u: 'cv.html', c: 'Page', k: 'cv resume print pdf download' },
    { t: 'Colophon — how this site is built', u: 'colophon.html', c: 'Page', k: 'system design tokens stack' },
    // Portfolio chapter titles and the names visitors use for them.
    { t: 'Tech journey', alias: 'Career timeline', u: 'index.html#career', c: 'Portfolio', k: 'tech career experience work history timeline chula mitsubishi muvmi smart mobility learn balance accenture ประสบการณ์' },
    { t: 'Agentic enterprise finance', u: 'index.html#agentic', c: 'Portfolio', k: 'agentic system ai agents multi agent crew script executor evidence analyst reporter review testing automation agentic' },
    { t: 'Autonomous car · senior project in 3D', u: 'index.html#autonomy', c: 'Portfolio', k: 'formula autonomous vehicle machine learning reinforcement learning ddpg llm car senior project code architecture adaptive cruise control acc smooth steering carla simulation use case รถ ขับเอง' },
    { t: 'Inspection arm · MATLAB kinematics', u: 'index.html#robotics', c: 'Portfolio', k: 'matlab matrix convolution conv conv2 kinematics forward inverse jacobian quintic trajectory robot arm robotics code หุ่นยนต์ แขนกล' },
    { t: 'Industrial robot scenarios · cell to ledger', u: 'index.html#robotics', c: 'Portfolio', k: 'industrial digital transformation industry 4.0 smart factory scenario pick place palletizing machine tending sealing fastening sorting kitting predictive maintenance digital twin plc mes erp finance robot cell to ledger automation pyramid opc ua journal entry debit credit t-account account determination bsx gbb โรงงาน อุตสาหกรรม บัญชี' },
    { t: 'Smart factory line · ten machines in 3D', u: 'index.html#factory', c: 'Portfolio', k: 'smart factory systematic integration robotics machines robot arms conveyor gantry amr mobile robot machining laser transport handoff takt line controller plc mes erp finance goods issue 261 goods receipt 101 co11n qm ewm production order concept simulation โรงงาน หุ่นยนต์ สายการผลิต' },
    { t: 'About me', u: 'index.html#about', c: 'Portfolio', k: 'profile bio chatree cee' },
    { t: 'Featured achievement · MMTh award', u: 'index.html#featured-award', c: 'Portfolio', k: 'mitsubishi internship fpdu รางวัล' },
    { t: 'Engineering background', u: 'index.html#academic', c: 'Portfolio', k: 'robot robotics inspection arm 3d chula lidar ev engineering วิศวกรรม หุ่นยนต์' },
    { t: 'Education & certifications', u: 'index.html#education', c: 'Portfolio', k: 'academic chulalongkorn university degree การศึกษา' },
    { t: 'Tools & tech', u: 'index.html#tools', c: 'Portfolio', k: 'skills software stack' },
    { t: 'Simulate a posting', u: 'index.html#playground', c: 'Portfolio', k: 'sap playground interactive simulator journal' },
    { t: 'Selected Cloud ERP projects', u: 'index.html#projects', c: 'Portfolio', k: 'xeersoft case studies' },
    { t: 'Delivery evidence', u: 'index.html#delivered', c: 'Portfolio', k: 'power bi dashboard erp' },
    { t: 'How I work', u: 'index.html#methodology', c: 'Portfolio', k: 'method approach methodology' },
    // >>> sap-new-lessons
    { t: 'Lesson · The finance landscape in S/4HANA', u: 'lesson-fi-landscape.html', c: 'SAP Lesson', k: 'company code ledger universal journal acdoca org structure profit center segment business place p2p o2c r2r month end close jva' },
    { t: 'Lesson · Invoices and credit memos, both sides: FB60, FB65, FB70, FB75', u: 'lesson-ap-ar-invoices.html', c: 'SAP Lesson', k: 'fb60 fb65 fb70 fb75 bp business partner vendor customer invoice credit memo posting key calculate tax withholding enjoy' },
    { t: 'Lesson · Payments and clearing: F-53, F110, F-04, FBRA, FBR2, FB08', u: 'lesson-payments-clearing.html', c: 'SAP Lesson', k: 'f-53 f110 f-04 fbr2 fbra fb08 payment run clearing reset reverse open items proposal' },
    { t: 'Lesson · The tables behind a document: where every number lives', u: 'lesson-essential-tables.html', c: 'SAP Lesson', k: 'bkpf bseg bset with_item acdoca se16n tables fields t007a t059z tcurr join trace data model' },
    { t: 'Lesson · Tax foundations: tax codes, withholding codes and business places', u: 'lesson-tax-foundations.html', c: 'SAP Lesson', k: 'tax code ftxp withholding type code t059p t059z business place fb03 bset with_item pnd3 pnd53 vat' },
    { t: 'Lesson · The standard VAT engine: from calculation procedure to the VAT return', u: 'lesson-vat-engine.html', c: 'SAP Lesson', k: 'vat calculation procedure ob40 obq3 fs00 tax category rfumsv00 rfumsv50 deferred vat pp30 pp36 reconciliation advance return' },
    { t: 'Lesson · The tax process map: every scenario from posting to filing', u: 'lesson-tax-process-map.html', c: 'SAP Lesson', k: 'tax process map scenario thailand malaysia myanmar oman pnd54 pp36 pnd3 pnd53 50 tawi wht vat filing calendar' },
    { t: 'Lesson · Validate Tax Posting: a field-by-field check for any FI document', u: 'lesson-validate-tax-posting.html', c: 'SAP Lesson', k: 'validate tax posting fb03 document review verification checklist expected value defect evidence sit integration test' },
    { t: 'Lesson · Three currencies on one document and the WHT FX adjustment', u: 'lesson-three-currencies.html', c: 'SAP Lesson', k: 'lc1 lc2 lc3 parallel currency exchange rate ob08 translation date wht fx adjustment acdoca hsl ksl osl' },
    { t: 'Lesson · How a line gets its segment: tax-regime segments and substitution', u: 'lesson-segment-derivation.html', c: 'SAP Lesson', k: 'segment derivation profit center cost center substitution tax regime document splitting ke53 ks03' },
    // <<< sap-new-lessons
    // Business Architecture
    { t: 'Business Architecture Hub', u: 'business-architecture.html', c: 'Business Arch', k: 'bizbok togaf archimate primer' },
    { t: 'Capability Map', u: 'capability-map.html', c: 'Business Arch', k: 'capability heat map maturity bizbok' },
    { t: 'Value Streams', u: 'value-streams.html', c: 'Business Arch', k: 'value stream stakeholder stage cross map' },
    { t: 'Information Map', u: 'information-map.html', c: 'Business Arch', k: 'information map bizbok conceptual data model entity customer invoice journal acdoca cardinality core four' },
    { t: 'Organization Map', u: 'organization-map.html', c: 'Business Arch', k: 'organization org map bizbok business unit reporting line partner raci decision rights capability ownership core four' },
    { t: 'Traceability Explorer', u: 'traceability.html', c: 'Business Arch', k: 'traceability golden thread strategy capability initiative ricefw test lineage togaf' },
    { t: 'Target Operating Model', u: 'operating-model.html', c: 'Business Arch', k: 'tom operating model current future dimensions' },
    { t: 'Business Architecture Glossary', u: 'ba-glossary.html', c: 'Business Arch', k: 'bizbok togaf adm archimate glossary' },
    // SAP design cluster
    { t: 'Technical Coding & Business Flow', u: 'sap-design.html', c: 'SAP Design', k: 'abap code viewer posting simulator ricefw' },
    { t: 'FI/CO Configuration Simulator', u: 'fico-config-simulator.html', c: 'SAP Design', k: 'interactive config posting journal entry tax code obyc vkoa reconciliation account valuation class ftxp t007 debit credit balanced fi document simulator migo miro vf01' },
    { t: 'Functional Specification (FD)', u: 'functional-specification.html', c: 'SAP Design', k: 'fsd functional spec requirement traceability' },
    { t: 'Business Process Master List', u: 'business-process-map.html', c: 'SAP Design', k: 'bpml r2r o2c p2p process' },
    { t: 'Data Migration & Cutover', u: 'data-migration-cutover.html', c: 'SAP Design', k: 'migration ltmc cutover go no go runbook' },
    { t: 'Integration Architecture', u: 'integration-architecture.html', c: 'SAP Design', k: 'interface idoc bapi odata cpi integration' },
    // SAP reference
    { t: 'SAP Knowledge Hub', u: 'knowledge-hub.html', c: 'SAP Reference', k: 'sap hub map reading path' },
    { t: 'Reference Data & API — canonical dataset', u: 'knowledge-data.html', c: 'SAP Reference', k: 'json dataset api export download raw data single source of truth canonical knowledge t-codes terms bizbok schema' },
    { t: 'SAP Glossary & T-codes', u: 'glossary.html', c: 'SAP Reference', k: 'glossary tcode reference search' },
    { t: 'RICEFW Register', u: 'ricefw-register.html', c: 'SAP Reference', k: 'ricefw report interface conversion enhancement form workflow' },
    { t: 'Metrics, Audited', u: 'metrics.html', c: 'SAP Reference', k: 'metrics kpi reconcile transparency' },
    // SAP FI/CO
    { t: 'Functional Module of Finance — SAP FI', u: 'finance-functional-module.html', c: 'SAP FI/CO', k: 'fi tax vat wht close journal gl acdoca bset ledger currency' },
    { t: 'FI Document Simulator — every table, every column', u: 'fi-document-simulator.html', c: 'SAP FI/CO', k: 'fi document simulator posting bkpf bseg acdoca bset with_item universal journal posting key transaction key ktosl bschl document splitting entry view general ledger view currency wsl hsl ksl field dictionary fiori ob40 ftxp obyc obcn withholding gross up reverse charge pp36 number range' },
    { t: 'SAP FI/CO Consultant — Scope of Work', u: 'fi-tax-consultant-scope.html', c: 'SAP FI/CO', k: 'fi tax scope petroleum pita hypercare readiness accenture energy key user training testing' },
    { t: 'Oman VAT Report — forensic FUT case', u: 'oman-vat-report-case-study.html', c: 'SAP FI/CO', k: 'oman vat report fut forensic testing jva cash call defect hypothesis matrix' },
    // Static destinations let the portfolio palette search the Lab without
    // fetching all chapters or loading the separate Lab application shell.
    { t: 'FI-Tax Lab', u: 'fi-tax-lab/index.html', c: 'SAP FI/CO', k: 'fi tax knowledge lab tax learning hub ภาษี' },
    { t: 'FI-Tax design overview', u: 'fi-tax-lab/overview.html', c: 'FI-Tax Lab', k: 's4hana ledgers ภาพใหญ่' },
    { t: 'Tax blueprint & systems', u: 'fi-tax-lab/blueprint.html', c: 'FI-Tax Lab', k: 'bpe integration d2.1 landscape' },
    { t: 'WHT · Withholding tax', u: 'fi-tax-lab/wht.html', c: 'FI-Tax Lab', k: 'extended tax 301 gross up ภาษีหัก ณ ที่จ่าย' },
    { t: 'VAT & VAT36 · Indirect tax', u: 'fi-tax-lab/indirect-tax.html', c: 'FI-Tax Lab', k: 'tax codes ftxp ob40 ภาษีมูลค่าเพิ่ม' },
    { t: 'Statutory filing', u: 'fi-tax-lab/statutory.html', c: 'FI-Tax Lab', k: 'filing deadlines calendar pnd1 pnd2 pnd3 pnd53 pnd54 pp30 pp36 กำหนดยื่น' },
    { t: 'WRICEF portfolio', u: 'fi-tax-lab/wricef-portfolio.html', c: 'FI-Tax Lab', k: 'objects dependencies custom development' },
    { t: 'WHT engine X-ray', u: 'fi-tax-lab/wht-engine-xray.html', c: 'FI-Tax Lab', k: 'ztaxa_r01 wricef event routing' },
    { t: 'SAP Model Lab', u: 'fi-tax-lab/model-lab.html', c: 'FI-Tax Lab', k: '3d interactive models payee split lines' },
    { t: 'PND54 and VAT36 reconciliation · TAX-RPT-1', u: 'fi-tax-lab/rpt1-wht-vat-recon.html', c: 'FI-Tax Lab', k: 'recon wht report functional design' },
    { t: 'Test evidence · FUT · TAX-RPT-1', u: 'fi-tax-lab/rpt1-fut-evidence.html', c: 'FI-Tax Lab', k: 'findings defect field notes หลักฐานการทดสอบ' },
    { t: 'Oman VAT and cash calls · TAX-RPT-2', u: 'fi-tax-lab/rpt2-oman-vat.html', c: 'FI-Tax Lab', k: 'jva bset bseg' },
    { t: 'PND attachment · TAX-FRM-1', u: 'fi-tax-lab/frm1-wht-attachment.html', c: 'FI-Tax Lab', k: 'pnd3 pnd53 pnd54 pdf ใบแนบ ภ.ง.ด.' },
    { t: 'RD text files · TAX-ENH-1', u: 'fi-tax-lab/enh1-rd-text-files.html', c: 'FI-Tax Lab', k: 'pnd1 pnd1a pnd2 pnd2a pnd3 pnd53 e filing dmeex ภ.ง.ด.' },
    { t: 'Myanmar WHT certificate · TAX-FRM-2', u: 'fi-tax-lab/frm2-mm-wht-certificate.html', c: 'FI-Tax Lab', k: 'withholding tax form mmk' },
    { t: 'FI document verification', u: 'fi-tax-lab/doc-verification.html', c: 'FI-Tax Lab', k: 'lc1 lc2 lc3 segment posting validation ตรวจเอกสาร' },
    { t: 'Key user training · KUT', u: 'fi-tax-lab/kut.html', c: 'FI-Tax Lab', k: 'preparation planning course ฝึกอบรม' },
    { t: 'FUT · Functional unit testing', u: 'fi-tax-lab/delivery-fut.html', c: 'FI-Tax Lab', k: 'wricef delivery lifecycle ทดสอบ' },
    { t: 'SIT · System integration testing', u: 'fi-tax-lab/sit.html', c: 'FI-Tax Lab', k: 'execution e2e scripts test evidence ทดสอบ' },
    { t: 'Decisions & open points', u: 'fi-tax-lab/decisions.html', c: 'FI-Tax Lab', k: 'gaps confirmation' },
    { t: 'Tables & Q&A', u: 'fi-tax-lab/tables-qa.html', c: 'FI-Tax Lab', k: 'acdoca bseg dictionary reference ตาราง' },
    { t: 'SE16N · Data extraction', u: 'fi-tax-lab/se16n.html', c: 'FI-Tax Lab', k: 'fields export subtotals ดึงข้อมูล' },
    { t: 'FI-Tax glossary', u: 'fi-tax-lab/glossary.html', c: 'FI-Tax Lab', k: 'vocabulary flashcards คำศัพท์' },
    { t: 'FI-Tax quiz', u: 'fi-tax-lab/quiz.html', c: 'FI-Tax Lab', k: 'practice active recall แบบทดสอบ' },
    { t: 'Current tax · Thailand · TAX-RPT-3', u: 'fi-tax-lab/rel-current-tax-th.html', c: 'FI-Tax Lab', k: 'th ภาษี ไทย' },
    { t: 'Current tax · International · TAX-RPT-4', u: 'fi-tax-lab/rel-current-tax-intl.html', c: 'FI-Tax Lab', k: 'overseas ต่างประเทศ' },
    { t: 'Loss carryforward · TAX-RPT-5', u: 'fi-tax-lab/rel-loss-carryforward.html', c: 'FI-Tax Lab', k: 'loss carried forward lcf ขาดทุน' },
    { t: 'SAP FI/CO & Business Architecture Quiz', u: 'quiz.html', c: 'Practice', k: 'quiz practice questions sap fi co business architecture' },
    // Projects
    { t: 'Inventory & Procurement (P2P)', u: 'project1.html', c: 'Project', k: 'procurement inventory p2p mm' },
    { t: 'Strategic Pricing & AR', u: 'project2.html', c: 'Project', k: 'pricing ar receivables sd' },
    { t: 'CRM Star Reward Loyalty', u: 'project3.html', c: 'Project', k: 'loyalty crm uat defect' },
    { t: 'STEM Portfolio Financial Tracking', u: 'project4.html', c: 'Project', k: 'stem billing profitability copa' },
    { t: 'FPDU Assist Device (MMTh Award)', u: 'project5.html', c: 'Project', k: 'fpdu mmth mitsubishi award sap procurement' },
    { t: 'MUVMI Regen-Brake', u: 'muvmi.html', c: 'Project', k: 'muvmi ev regen brake' },
    { t: 'LiDAR Autonomous Driving (DDPG)', u: 'senior-project.html', c: 'Project', k: 'lidar ddpg reinforcement learning ai' },
    // Key SAP T-codes → glossary
    { t: 'OB40 — tax account determination', u: 'glossary.html', c: 'T-code', k: 'ob40 tax account gl' },
    { t: 'FTXP — define tax codes', u: 'glossary.html', c: 'T-code', k: 'ftxp tax code vat' },
    { t: 'OBYC — MM account determination', u: 'glossary.html', c: 'T-code', k: 'obyc bsx wrx inventory' },
    { t: 'VKOA — revenue account determination', u: 'glossary.html', c: 'T-code', k: 'vkoa sd revenue' },
    { t: 'FB60 / FB70 — post AP / AR invoice', u: 'glossary.html', c: 'T-code', k: 'fb60 fb70 invoice post' },
    { t: 'MIGO / MIRO — goods receipt / invoice', u: 'glossary.html', c: 'T-code', k: 'migo miro goods receipt' },
    { t: 'PP30 — Thai VAT filing', u: 'glossary.html', c: 'T-code', k: 'pp30 vat filing thai' },
    { t: 'OB52 — open/close posting periods', u: 'glossary.html', c: 'T-code', k: 'ob52 period close' },
    { t: 'ACDOCA — Universal Journal', u: 'glossary.html', c: 'Concept', k: 'acdoca universal journal s4hana' },
    { t: 'RICEFW — custom development types', u: 'glossary.html', c: 'Concept', k: 'ricefw report interface conversion' },
    { t: 'LTMC — S/4HANA Migration Cockpit', u: 'glossary.html', c: 'T-code', k: 'ltmc migration cockpit' },
    { t: 'Condition technique — SAP pricing', u: 'glossary.html', c: 'Concept', k: 'condition technique pricing' },
    // BA terms → ba-glossary
    { t: 'BIZBOK — Business Architecture body of knowledge', u: 'ba-glossary.html', c: 'BA term', k: 'bizbok guild framework' },
    { t: 'TOGAF ADM — architecture development method', u: 'ba-glossary.html', c: 'BA term', k: 'togaf adm phase b bdat' },
    { t: 'Business Capability', u: 'ba-glossary.html', c: 'BA term', k: 'capability what noun' },
    { t: 'Value Stream (BIZBOK)', u: 'ba-glossary.html', c: 'BA term', k: 'value stream stakeholder' },
    { t: 'Capability-Based Planning', u: 'ba-glossary.html', c: 'BA term', k: 'capability based planning' },
    { t: 'Target Operating Model (TOM)', u: 'ba-glossary.html', c: 'BA term', k: 'tom operating model' },
    { t: 'Heat Map (capability)', u: 'capability-map.html', c: 'Technique', k: 'heat map maturity assessment' },
    // Capabilities → capability-map
    { t: 'Customer Management (capability)', u: 'capability-map.html', c: 'Capability', k: 'customer management' },
    { t: 'Finance Management (capability)', u: 'capability-map.html', c: 'Capability', k: 'finance management accounting' },
    { t: 'Data & Analytics (capability)', u: 'capability-map.html', c: 'Capability', k: 'data analytics governance' },
    { t: 'Supply Chain Management (capability)', u: 'capability-map.html', c: 'Capability', k: 'supply chain' },
    { t: 'Strategy Management (capability)', u: 'capability-map.html', c: 'Capability', k: 'strategy management' },
    // Value streams
    { t: 'Order to Cash (value stream)', u: 'value-streams.html', c: 'Value stream', k: 'order to cash o2c' },
    { t: 'Acquire to Onboard (value stream)', u: 'value-streams.html', c: 'Value stream', k: 'acquire onboard customer' }
  ];

  /* ---- Styles (self-contained; readable on any page/theme) ---- */
  var css = [
    '.cks-ov{position:fixed;inset:0;z-index:3000;display:none;align-items:flex-start;justify-content:center;',
    'background:rgba(2,6,23,.6);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);padding:12vh 1rem 1rem;}',
    '.cks-ov.on{display:flex;}',
    '.cks-modal{width:100%;max-width:640px;background:var(--surface,var(--deep,#111f33));color:var(--text,var(--mist,#f2f1e8));border:1px solid var(--border,var(--steel,#30435b));border-radius:16px;',
    'box-shadow:0 30px 80px -20px rgba(0,0,0,.7);overflow:hidden;font-family:Inter,system-ui,sans-serif;',
    'animation:cksIn .16s cubic-bezier(0.16,1,0.3,1);}',
    '@keyframes cksIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}',
    '.cks-inwrap{display:flex;align-items:center;gap:.6rem;padding:.9rem 1.1rem;border-bottom:1px solid var(--border,var(--steel,#30435b));}',
    '.cks-inwrap svg{flex-shrink:0;color:var(--text-muted,var(--haze,#b5c2d0));}',
    '.cks-in{flex:1;background:transparent;border:0;outline:none;color:var(--text,var(--mist,#f2f1e8));font-size:1.05rem;font-family:inherit;}',
    '.cks-in::placeholder{color:var(--text-subtle,var(--haze,#95a3a3));}',
    '.cks-esc{font-family:ui-monospace,"JetBrains Mono",monospace;font-size:.62rem;color:var(--text-subtle,var(--haze,#a69696));border:1px solid var(--border,var(--steel,#30435b));border-radius:5px;padding:.15rem .4rem;}',
    '.cks-list{max-height:52vh;overflow-y:auto;padding:.4rem;overscroll-behavior:contain;}',
    '.cks-cat{font-family:ui-monospace,"JetBrains Mono",monospace;font-size:.58rem;letter-spacing:.08em;text-transform:uppercase;color:var(--gold-text,var(--gold,#e2ca8d));padding:.6rem .8rem .25rem;}',
    '.cks-item{display:flex;align-items:center;gap:.7rem;padding:.55rem .8rem;border-radius:9px;cursor:pointer;color:var(--text,var(--mist,#f2f1e8));text-decoration:none;}',
    '.cks-item .nm{flex:1;font-size:.92rem;line-height:1.3;}',
    '.cks-item .tag{font-family:ui-monospace,"JetBrains Mono",monospace;font-size:.56rem;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--accent,var(--gas,#a7c5e8));background:var(--accent-bg,var(--deep,#182a40));border:1px solid color-mix(in srgb,var(--accent,var(--gas,#a7c5e8)) 35%,transparent);border-radius:5px;padding:.1rem .38rem;flex-shrink:0;}',
    '.cks-item.sel,.cks-item:hover{background:var(--surface-2,var(--steel,#1a2b43));}',
    '.cks-item.sel .nm{color:var(--text-strong,var(--mist,#fff9ed));}',
    '.cks-item mark{background:color-mix(in srgb,var(--gold,#e2ca8d) 38%,transparent);color:inherit;border-radius:2px;padding:0 1px;}',
    '.cks-empty{padding:1.6rem;text-align:center;color:var(--text-muted,var(--haze,#b5c2d0));font-size:.9rem;}',
    '.cks-foot{display:flex;gap:1.1rem;padding:.55rem 1.1rem;border-top:1px solid var(--border,var(--steel,#30435b));font-family:ui-monospace,"JetBrains Mono",monospace;font-size:.62rem;color:var(--text-muted,var(--haze,#b5c2d0));}',
    '.cks-foot b{color:var(--text,var(--mist,#f2f1e8));font-weight:600;}',
    '.cks-btn{appearance:none;display:inline-flex;align-items:center;gap:.4rem;background:transparent;border:1px solid currentColor;color:inherit;',
    'opacity:.7;border-radius:7px;padding:.3rem .55rem;cursor:pointer;font:inherit;font-size:.72rem;transition:opacity .2s;margin-right:.3rem;}',
    '.cks-btn:hover{opacity:1;}',
    '.cks-li{list-style:none;display:flex;align-items:center;}',
    '.cks-btn .kbd{font-family:ui-monospace,"JetBrains Mono",monospace;font-size:.6rem;opacity:.8;}',
    '@media(max-width:640px){.cks-btn .kbd{display:none;}.cks-ov{padding-top:6vh;}}',
    '@media(prefers-reduced-motion:reduce){.cks-modal{animation:none;}}',
    '.tcode{cursor:pointer;}',
    '.tcode.cks-copied{outline:2px solid var(--accent,var(--gas,#a7c5e8));outline-offset:1px;}',
    '.cks-toast{position:fixed;left:50%;bottom:2.4rem;transform:translateX(-50%) translateY(10px);z-index:3100;background:var(--surface,var(--deep,#111f33));color:var(--text,var(--mist,#f2f1e8));border:1px solid var(--border,var(--steel,#30435b));border-radius:100px;padding:.5rem 1.15rem;font-family:Inter,system-ui,sans-serif;font-size:.82rem;box-shadow:0 14px 34px -12px rgba(0,0,0,.4);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;}',
    '.cks-toast.on{opacity:1;transform:translateX(-50%) translateY(0);}'
  ].join('');
  var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  /* ---- Overlay DOM ---- */
  var ov = document.createElement('dialog');
  ov.className = 'cks-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Search the site');
  ov.innerHTML =
    '<div class="cks-modal">' +
      '<div class="cks-inwrap"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg>' +
      '<input class="cks-in" type="text" placeholder="Search pages…" aria-label="Search" autocomplete="off" spellcheck="false">' +
      '<button type="button" class="cks-esc" aria-label="Close search">×</button></div>' +
      '<div class="cks-list" id="cksList"></div><span class="cks-status" role="status"></span>' +
      '<div class="cks-foot"><span><b>↑↓</b> navigate</span><span><b>↵</b> open</span><span><b>esc</b> close</span></div>' +
    '</div>';
  document.body.appendChild(ov);
  var input = ov.querySelector('.cks-in');
  var list = ov.querySelector('#cksList');
  var lastFocus = null, results = [], sel = 0;

  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function hl(text, q) {
    if (!q) return esc(text);
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }
  // Allow FI/CO, FI-CO and FI CO, while retaining Thai combining marks.
  function normalize(s) {
    return s.toLowerCase().replace(/\b([a-z])\.(?=[a-z]\b)/g, '$1')
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  }
  var searchable = IDX.map(function (it) {
    var route = it.u.split('/').pop().replace(/\.html/g, '');
    var title = normalize(it.t), alias = normalize(it.alias || '');
    var terms = normalize(it.k + ' ' + route + ' ' + it.c);
    return { item: it, title: title, alias: alias, terms: terms, all: ' ' + title + ' ' + terms + ' ' };
  });
  function search(q) {
    q = normalize(q);
    if (!q) return IDX.slice(0, 8);
    var words = q.split(' '), phrase = ' ' + q + ' ';
    var scored = [];
    searchable.forEach(function (row) {
      var score;
      if (row.title === q || row.alias === q) score = 0;
      else if (row.title.startsWith(q + ' ')) score = 1;
      else if ((' ' + row.title + ' ').includes(phrase)) score = 2;
      else if ((' ' + row.terms + ' ').includes(phrase)) score = 3;
      else if (row.title.startsWith(q)) score = 4;
      else if (words.every(function (word) { return row.all.includes(' ' + word); })) score = 5;
      else if (q.length > 3 && row.all.includes(q)) score = 6;
      else return;
      scored.push({ it: row.item, score: score });
    });
    scored.sort(function (a, b) { return a.score - b.score; });
    return scored.slice(0, 30).map(function (s) { return s.it; });
  }
  function render() {
    var q = input.value;
    results = search(q);
    sel = 0;
    list.scrollTop = 0;
    ov.querySelector('.cks-status').textContent = results.length + (results.length === 1 ? ' search result' : ' search results');
    if (!results.length) { list.innerHTML = '<div class="cks-empty">No match for “' + esc(q.trim()) + '”.</div>'; return; }
    var html = '', lastCat = null;
    results.forEach(function (it, i) {
      if (it.c !== lastCat) { html += '<div class="cks-cat">' + esc(it.c) + '</div>'; lastCat = it.c; }
      html += '<a class="cks-item' + (i === 0 ? ' sel' : '') + '" href="' + it.u + '" data-i="' + i + '">' +
        '<span class="nm">' + hl(it.t, q.trim()) + '</span><span class="tag">' + esc(it.c) + '</span></a>';
    });
    list.innerHTML = html;
    list.querySelectorAll('.cks-item').forEach(function (el) {
      el.addEventListener('mouseenter', function () { setSel(+el.getAttribute('data-i')); });
    });
  }
  function setSel(i) {
    var items = list.querySelectorAll('.cks-item');
    if (!items.length) return;
    sel = (i + items.length) % items.length;
    items.forEach(function (el, k) { el.classList.toggle('sel', k === sel); });
    var cur = items[sel];
    if (cur) {
      cur.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      ov.querySelector('.cks-status').textContent = cur.querySelector('.nm').textContent;
    }
  }
  function go() {
    var items = list.querySelectorAll('.cks-item');
    // Use the same dialog dismissal and fragment navigation as a pointer click.
    if (items[sel]) items[sel].click();
  }
  function open() {
    if (ov.open || document.querySelector('dialog[open]')) return;
    document.dispatchEvent(new Event('ck:searchopen'));
    lastFocus = document.activeElement;
    input.value = '';
    render();
    ov.classList.add('on');
    ov.showModal();
    input.focus();
  }
  function close() {
    ov.classList.remove('on');
    if (ov.open) ov.close();
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }
  ov.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  ov.querySelector('.cks-esc').addEventListener('click', close);
  list.addEventListener('click', function (e) {
    if (e.target.closest('a')) close();
  });

  input.addEventListener('input', render);
  ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(sel - 1); }
    else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });

  // Global shortcuts: Cmd/Ctrl-K, or "/" when not typing
  document.addEventListener('keydown', function (e) {
    var mod = e.metaKey || e.ctrlKey;
    if (mod && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); ov.classList.contains('on') ? close() : open(); return; }
    if (e.key === '/' && !ov.classList.contains('on')) {
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
      e.preventDefault(); open();
    }
  });

  // Discoverable trigger: insert a search button before the theme toggle
  function makeBtn() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cks-btn'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-label', 'Search the portfolio'); b.title = 'Search — Ctrl/⌘ K';
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg><span class="kbd">' + (isMac ? '⌘K' : 'Ctrl K') + '</span>';
    b.addEventListener('click', open);
    return b;
  }
  function mount() {
    var themeBtn = document.getElementById('theme-toggle') || document.getElementById('themeBtn');
    if (themeBtn && themeBtn.parentNode && !document.querySelector('.cks-btn')) {
      var host = themeBtn.closest('li') || themeBtn, btn = makeBtn();
      if (host.tagName === 'LI') { var li = document.createElement('li'); li.className = 'cks-li'; li.appendChild(btn); host.parentNode.insertBefore(li, host); }   /* a <ul> may only hold <li> */
      else host.parentNode.insertBefore(btn, host);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  /* ---- Click-to-copy on T-codes / code chips (delegated; works for dynamic ones) ---- */
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'cks-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    if (toastT) clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1100);
  }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('.tcode') : null;
    if (!el || el.closest('a')) return;              // don't hijack T-codes that are links
    var txt = (el.textContent || '').trim();
    if (!txt) return;
    var ok = function () { el.classList.add('cks-copied'); setTimeout(function () { el.classList.remove('cks-copied'); }, 900); toast('Copied “' + txt + '”'); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, function () {}); }
    else { try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); ok(); } catch (_) {} }
  });
})();

/* Instant navigation. Same-site pages are fetched just before they are needed.
   Chromium gets declarative speculation rules (prefetch on hover or touch);
   other browsers warm the HTTP cache with one low-priority fetch on the same
   intent. Prefetch only, never prerender: pages record a visit in localStorage
   when they load, so they must not run before the visitor really opens them.
   Skipped on Save-Data and 2G connections. */
(function () {
  try {
    if (window.__ckInstant) return; window.__ckInstant = true;
    var c = navigator.connection || {};
    if (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')) return;
    if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
      var s = document.createElement('script');
      s.type = 'speculationrules';
      s.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { selector_matches: '[target=_blank],[download],[rel~=external],[href$=".pdf"],[href$=".zip"]' } }] }, eagerness: 'moderate' }] });
      document.head.appendChild(s);
      return;
    }
    if (!window.fetch || !window.URL) return;
    var seen = {}, count = 0, timer = 0;
    function warm(a) {
      if (!a || count >= 6) return;
      var url; try { url = new URL(a.href, location.href); } catch (e) { return; }
      if (url.origin !== location.origin || a.target === '_blank' || a.hasAttribute('download')) return;
      if (!/(\/|\.html)$/.test(url.pathname) || url.pathname === location.pathname) return;
      var key = url.pathname + url.search;
      if (seen[key]) return; seen[key] = 1; count++;
      fetch(url.href, { credentials: 'same-origin', priority: 'low' }).catch(function () {});
    }
    function link(e) { return e.target && e.target.closest ? e.target.closest('a[href]') : null; }
    document.addEventListener('touchstart', function (e) { warm(link(e)); }, { passive: true, capture: true });
    document.addEventListener('mouseover', function (e) {
      var a = link(e); clearTimeout(timer);
      if (a) timer = setTimeout(function () { warm(a); }, 80);
    }, { passive: true, capture: true });
  } catch (e) {}
})();

/* Evidence-first experience layer. Loaded after search so every root page gets
   the same visitor lens, proof taxonomy, focus mode and local bookmarks. */
(function () {
  if (window.CKExperienceRequested) return;
  window.CKExperienceRequested = true;
  var script = document.createElement('script');
    script.src = 'experience.js?v=6';
  script.async = false;
  document.head.appendChild(script);
})();
