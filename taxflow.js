/* ============================================================
   taxflow.js · SAP FI/CO · tax flow (index.html#sap-tax)
   A guided tour of the Thai / overseas tax chain:
   set-up → posting → adjustment programs → reporting engine →
   outputs → filing. Five threads can be played step by step;
   select an object to see what feeds it, what it feeds and
   what breaks if it fails.
   Object codes are the neutral codes of the FI-Tax Knowledge Lab
   (anonymized); SAP standard objects keep their real names.
   Client-configured values (document types, output groups, rate
   types, batch times) are described by what they do, not by code.
   No data leaves the browser. Without JS a static outline shows.
   ============================================================ */
(function () {
  'use strict';
  var d = document;
  var root = d.getElementById('taxflow');
  if (!root) return;
  var reduce = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var LAB = 'fi-tax-lab/';
  /* lessons of the SAP Expert Track that explain a node in standard-SAP terms: [href, label] */
  var LESSON = {
    codes: ['lesson-tax-foundations.html', 'Tax codes, withholding codes, business places'],
    lc: ['lesson-three-currencies.html', 'LC1, LC2, LC3 and the WHT FX adjustment'],
    seg: ['lesson-segment-derivation.html', 'How a line gets its segment'],
    check: ['lesson-validate-tax-posting.html', 'Validate Tax Posting, field by field']
  };
  var LANES = [
    { n: '01', t: 'Set up' },
    { n: '02', t: 'Post' },
    { n: '03', t: 'Adjust' },
    { n: '04', t: 'Report' },
    { n: '05', t: 'Output' },
    { n: '06', t: 'File & hand over' }
  ];
  /* kind: cfg = configuration / master data · std = standard SAP · wricef = custom object · tool = SAP tool · file = statutory deadline */
  var NODES = [
    /* 01 set up */
    { id: 'cfg-bp', lane: 0, short: 'Partner', kind: 'cfg', code: 'MASTER DATA', t: 'Business partner: WHT, tax ID, payee', when: 'Set up once',
      does: 'The vendor carries its WHT types and codes and its tax ID. When someone else is paid, the payee travels on the document itself.',
      rw: 'BP · LFBW · DFKKBPTAXNUM · BSEC', risk: 'No WHT code on the vendor → no WHT at payment. Payee read from the wrong place → the certificate and the filed return name different people.', href: LAB + 'frm1-wht-attachment.html' },
    { id: 'cfg-wht', lane: 0, short: 'WHT', kind: 'cfg', code: 'CONFIG', t: 'Extended WHT types & codes', when: 'Set up once',
      does: 'The WHT type decides when tax is taken (invoice or payment) and on what base; the WHT code carries the rate, the recipient type (PND3 / 53 / 54) and the income type.',
      rw: 'T059P (types) · T059Z (codes)', risk: 'A missing recipient type or a wrong rate flows into every WHT report, attachment, text file and certificate.', href: LAB + 'wht.html#codes', lesson: LESSON.codes },
    { id: 'cfg-lc', lane: 0, short: 'LC1–3', kind: 'wricef', code: 'GL-ENH-1', t: 'Three local currencies LC1 · LC2 · LC3', when: 'Set up once · runs on every posting',
      does: 'Every Thai document is valued in THB, USD and a third currency whose rate depends on the segment. The line type decides the rate type and the date (input VAT takes its own rate type, dated the day before).',
      rw: 'ACDOCA · HSL / KSL / OSL', risk: 'Rate rule wrong → the three currencies do not balance and realized-FX lines appear where they should not.', href: LAB + 'doc-verification.html#lc', lesson: LESSON.lc },
    { id: 'cfg-seg', lane: 0, short: 'Segment', kind: 'wricef', code: 'TAX-ENH-4', t: 'Segment derivation (= tax regime)', when: 'Set up once · runs on every posting',
      does: 'A substitution derives the segment on every line from G/L, cost center and profit center. The segment is the tax regime and decides the LC3 rate.',
      rw: 'Substitution rules → ACDOCA-SEGMENT', risk: 'Wrong segment → wrong LC3 amount, and the line lands in the wrong regime’s tax report.', href: LAB + 'doc-verification.html#segment', lesson: LESSON.seg },
    { id: 'cfg-proc', lane: 0, short: 'Codes', mini: 'Tax codes', kind: 'cfg', code: 'CONFIG', t: 'Tax procedure, tax codes & accounts', when: 'Set up once',
      does: 'The country tax procedure holds the tax codes; each code has a rate and an account key, and the key points at a G/L account. A Thai purchase code can park VAT in a deferred (not yet claimable) account.',
      rw: 'FTXP · OB40 · T007A', risk: 'Wrong rate or account → every invoice posts the wrong VAT and the VAT report inherits it.', href: LAB + 'indirect-tax.html#codes', lesson: LESSON.codes },
    /* 02 post */
    { id: 'tx-pay', lane: 1, short: 'Payment', mini: 'Pay', kind: 'std', code: 'F110 · F-53', t: 'Payment with WHT', when: 'Payment day',
      does: 'The payment clears the invoice and withholds tax: the bank pays the net, WHT payable is created and WITH_ITEM stores base, tax and recipient type.',
      rw: 'writes ACDOCA (WIT line) · WITH_ITEM · BSAK', risk: 'WITH_ITEM not updated with the G/L amount → every WHT output reads the wrong figure.', href: 'fi-document-simulator.html', lesson: LESSON.check },
    { id: 'tx-inv', lane: 1, short: 'Invoice', kind: 'std', code: 'FB60 · MIRO', t: 'Vendor invoice', when: 'Invoice day',
      does: 'Expense, VAT and the vendor line post as one document; business place, tax code and segment sit on every line.',
      rw: 'writes BKPF · ACDOCA · BSET', risk: 'Missing business place or tax code → the line never reaches the VAT report or PP36.', href: 'fi-document-simulator.html', lesson: LESSON.check },
    { id: 'tx-ar', lane: 1, short: 'Billing', kind: 'std', code: 'VF01 · F-28', t: 'Customer billing & receipt', when: 'Billing / receipt day',
      does: 'Billing posts revenue and output VAT. For services VAT is due when the customer pays, so it waits in a deferred output-VAT account.',
      rw: 'writes ACDOCA · BSET', risk: 'Receipt split wrong → deferred VAT released in the wrong month.', href: 'fi-document-simulator.html' },
    { id: 'tx-jv', lane: 1, short: 'JV call', kind: 'wricef', code: 'JVA-ENH-1', t: 'Joint-venture cash call', when: 'Monthly',
      does: 'Partners are billed by an uploaded cash call. The document has partner lines but no tax line, so a substitution adds the tax code the Oman VAT report needs.',
      rw: 'writes BSEG · ACDOCA (no BSET)', risk: 'Tax code not substituted → the cash call is missing from the Oman return; the clearing document must NOT get it.', href: LAB + 'rpt2-oman-vat.html#jva' },
    /* 03 adjust */
    { id: 'en-whtfx', lane: 2, short: 'WHT FX', kind: 'wricef', code: 'TAX-ENH-2', t: 'WHT FX adjustment', when: 'Next day · batch',
      does: 'G/L books WHT at the posting-date rate; the return needs a Bank of Thailand rate tied to the payment: the previous business day for a paper certificate, while e-WHT follows its own rate date. The batch re-rates WHT on foreign-currency payments.',
      rw: 'reads WITH_ITEM · posts an adjustment document of its own', risk: 'Not run yet → the reconciliation’s FX-adjustment column is empty. Run order, not a bug.', href: LAB + 'wht.html#fx', lesson: LESSON.lc },
    { id: 'en-defin', lane: 2, short: 'Input VAT', mini: 'VAT in', kind: 'wricef', code: 'TAX-ENH-8', t: 'Deferred input VAT → input VAT', when: 'Daily',
      does: 'Once the vendor is paid and the tax invoice is in, the deferred input VAT moves to claimable input VAT.',
      rw: 'posts a deferred-tax transfer document', risk: 'Transfer posted in the wrong period → input VAT claimed in the wrong PP30 month.', href: LAB + 'indirect-tax.html#deferred' },
    { id: 'en-v36', lane: 2, short: 'VAT36', kind: 'wricef', code: 'TAX-ENH-3', t: 'VAT36 liability (self-assessment)', when: 'After payment',
      does: 'Once a foreign service invoice is paid, self-assesses 7% VAT on it for PP36 and records the same amount as input VAT to claim in a later PP30.',
      rw: 'reads paid foreign invoices · posts its own liability document', risk: 'Not run yet → the VAT36 document number in the reconciliation is empty and PP36 has nothing to file.', href: LAB + 'indirect-tax.html#vat36' },
    { id: 'en-defout', lane: 2, short: 'Output VAT', mini: 'VAT out', kind: 'wricef', code: 'AR-ENH-1', t: 'Deferred output VAT → output VAT', when: 'Batch, on receipt',
      does: 'When the customer pays, deferred output VAT becomes due.',
      rw: 'posts a deferred-tax transfer document', risk: 'Not run → output VAT is short in the month’s VAT report.', href: LAB + 'indirect-tax.html#deferred' },
    /* 04 report */
    { id: 'rp-wht', lane: 3, short: 'WHT', kind: 'wricef', code: 'WHT ENGINE', t: 'One WHT reporting engine', when: 'Month-end',
      does: 'An enhanced copy of the standard generic WHT report (RFIDYYWT). One selection screen serves every WHT output; the output group decides whether you get a certificate, an attachment, a text file or the reconciliation.',
      rw: 'reads WITH_ITEM · ACDOCA · BSAK · BKPF', risk: 'A selection or profit-center filter bug here shows up in every output to its right at once — test them together.', href: LAB + 'wht-engine-xray.html' },
    { id: 'rp-mm', lane: 3, short: 'Myanmar', mini: 'MM WHT', kind: 'wricef', code: 'TAX-RPT-8', t: 'Myanmar WHT report', when: 'Monthly',
      does: 'The country WHT report the Myanmar certificate reads from (document, LC1 and LC2 amounts).',
      rw: 'reads WITH_ITEM', risk: 'A change here ripples straight into the certificate.', href: LAB + 'frm2-mm-wht-certificate.html' },
    { id: 'rp-vat', lane: 3, short: 'Net VAT', kind: 'wricef', code: 'TAX-RPT-6', t: 'VAT report + net VAT clearing', when: 'Month-end',
      does: 'Lists output and input VAT for PP30 (including the deferred-VAT transfer documents) and clears them against each other into net VAT payable.',
      rw: 'reads BSET · posts the clearing document', risk: 'Run before the deferred-VAT transfers are complete → PP30 is short.', href: LAB + 'indirect-tax.html#objects' },
    { id: 'rp-oman', lane: 3, short: 'Oman', kind: 'wricef', own: 1, code: 'TAX-RPT-2', t: 'Oman VAT report incl. cash calls', when: 'Monthly',
      does: 'A custom copy of the standard VAT report (RFUMSV00) with two data paths: standard documents through BSET, JV cash calls through BSEG + ACDOCA. Profit-center and recovery-indicator filters on top.',
      rw: 'reads BKPF ⋈ BSET · BSEG ⋈ ACDOCA', risk: 'A fix on one data path misses the other; with a profit-center filter, the total must still equal the lines shown.', href: 'oman-vat-report-case-study.html' },
    /* 05 output */
    { id: 'out-50', lane: 4, short: '50 Tawi', kind: 'wricef', code: 'TAX-FRM-3', t: '50 Tawi certificate + PND54 form', when: 'With payment / month-end',
      does: 'Its own output group of the engine: the certificate the payee receives, and the PND54 form.',
      rw: 'reads WITH_ITEM', risk: 'Base or payee different from the attachment → the payee’s certificate does not match the filed return.', href: LAB + 'wht.html#outputs' },
    { id: 'out-att', lane: 4, short: 'PDF', kind: 'wricef', own: 1, code: 'TAX-FRM-1', t: 'PND3 / 53 / 54 attachment (PDF)', when: 'Month-end',
      does: 'Its own output group: one line per payee; one attachment per profit center when none is selected; payee tax ID from the business partner.',
      rw: 'reads ACDOCA (WIT) → WITH_ITEM', risk: 'Alternative payee printed from the BP instead of the document → name differs from the 50 Tawi.', href: LAB + 'frm1-wht-attachment.html' },
    { id: 'out-txt', lane: 4, short: 'RD file', kind: 'wricef', own: 1, code: 'TAX-ENH-1', t: 'RD e-filing text files', when: 'Month-end',
      does: 'One output group per file: DMEE format trees build the Revenue Department upload files for PND1 / 2 / 3 / 53, split by business place.',
      rw: 'reads WITH_ITEM · ADRC (address)', risk: 'Missing sub-district in the address → the RD rejects the file.', href: LAB + 'enh1-rd-text-files.html' },
    { id: 'out-recon', lane: 4, short: 'PND54 ↔ VAT36', mini: 'Match', kind: 'wricef', own: 1, code: 'TAX-RPT-1', t: 'PND54 ↔ VAT36 reconciliation', when: 'Month-end',
      does: 'One row per WHT line: the PND54 side next to the matching VAT36 side in THB, with profit center and recovery indicator, so Tax can reconcile both returns before filing.',
      rw: 'reads WITH_ITEM · BSAK · BSET · ENH-2 + ENH-3 documents', risk: 'Empty FX or VAT36 columns until ENH-2 and ENH-3 have run; split lines and one-payment-many-invoices need one row per line.', href: LAB + 'rpt1-wht-vat-recon.html' },
    { id: 'out-pp36', lane: 4, short: 'PP36', kind: 'wricef', code: 'TAX-RPT-12', t: 'PP36 report', when: 'Month-end',
      does: 'Lists the month’s self-assessed VAT for the PP36 return.',
      rw: 'reads the ENH-3 documents', risk: 'Empty until ENH-3 has run.', href: LAB + 'indirect-tax.html#vat36' },
    { id: 'out-mm', lane: 4, short: 'MM cert.', kind: 'wricef', own: 2, code: 'TAX-FRM-2', t: 'Myanmar WHT certificate', when: 'Monthly',
      does: 'Certificate in MMK, USD or document currency, with a tax-treaty remark.',
      rw: 'reads the Myanmar WHT report', risk: 'Currency column taken from the wrong amount field → certificate total differs from the report.', href: LAB + 'frm2-mm-wht-certificate.html' },
    { id: 'out-drc', lane: 4, short: 'PP30 file', kind: 'tool', code: 'SAP DRC', t: 'PP30 e-filing text file', when: 'Month-end',
      does: 'Document & Reporting Compliance builds the PP30 upload file (used for this file only).',
      rw: 'reads the VAT return data', risk: 'VAT report not final → the file carries last week’s numbers.', href: LAB + 'statutory.html#drcmap' },
    /* 06 file */
    { id: 'fl-payee', lane: 5, short: 'Payee', kind: 'file', code: 'HAND OVER', t: 'Certificates to the payee', when: 'With payment · monthly',
      does: '50 Tawi (Thailand) and the Myanmar certificate go to the payee. Base and tax must equal the filed attachment.',
      rw: '—', risk: 'A mismatch is visible to the vendor and to the Revenue Department.', href: LAB + 'statutory.html' },
    { id: 'fl-pnd', lane: 5, short: 'PND', kind: 'file', code: 'BY THE 7TH', t: 'PND3 · PND53 · PND54', when: 'By the 7th · e-filing 15th',
      does: 'Monthly WHT returns with the attachment. Control before filing: return total = G/L = Σ certificates.',
      rw: '—', risk: 'Late or wrong → surcharge and a re-filed return.', href: LAB + 'statutory.html' },
    { id: 'fl-pp36', lane: 5, short: 'PP36', kind: 'file', code: 'BY THE 7TH', t: 'PP36', when: 'By the 7th · e-filing 15th',
      does: 'Self-assessed VAT on foreign services; it becomes input VAT in a later PP30.',
      rw: '—', risk: 'Not filed → the input VAT cannot be claimed.', href: LAB + 'statutory.html' },
    { id: 'fl-pp30', lane: 5, short: 'PP30', kind: 'file', code: 'BY THE 15TH', t: 'PP30', when: 'By the 15th · e-filing 23rd',
      does: 'Monthly VAT return: output VAT minus input VAT.',
      rw: '—', risk: 'Short output or input VAT → additional tax or a lost claim.', href: LAB + 'statutory.html' },
    { id: 'fl-om', lane: 5, short: 'Oman', kind: 'file', code: 'OMAN', t: 'Oman VAT return', when: 'Oman tax calendar',
      does: 'Prepared from the Oman VAT report, including the JV cash calls.',
      rw: '—', risk: 'Cash calls missing → under-declared VAT.', href: 'oman-vat-report-case-study.html' }
  ];
  var EDGES = [
    ['cfg-bp', 'tx-inv'], ['cfg-bp', 'tx-pay'], ['cfg-wht', 'tx-pay'], ['cfg-lc', 'tx-inv'], ['cfg-lc', 'tx-pay'],
    ['cfg-seg', 'tx-inv'], ['cfg-seg', 'tx-pay'], ['cfg-seg', 'tx-ar'], ['cfg-proc', 'tx-inv'], ['cfg-proc', 'tx-ar'], ['cfg-proc', 'tx-jv'],
    ['tx-pay', 'en-whtfx'], ['tx-pay', 'en-defin'], ['tx-inv', 'en-defin'], ['tx-inv', 'en-v36'], ['tx-ar', 'en-defout'],
    ['tx-pay', 'rp-wht'], ['en-whtfx', 'rp-wht'], ['tx-pay', 'rp-mm'], ['en-defin', 'rp-vat'], ['en-defout', 'rp-vat'], ['tx-inv', 'rp-vat'],
    ['tx-inv', 'rp-oman'], ['tx-ar', 'rp-oman'], ['tx-jv', 'rp-oman'],
    ['rp-wht', 'out-50'], ['rp-wht', 'out-att'], ['rp-wht', 'out-txt'], ['rp-wht', 'out-recon'], ['en-v36', 'out-recon'], ['en-v36', 'out-pp36'],
    ['rp-mm', 'out-mm'], ['rp-vat', 'out-drc'],
    ['out-50', 'fl-payee'], ['out-mm', 'fl-payee'], ['out-att', 'fl-pnd'], ['out-txt', 'fl-pnd'], ['out-recon', 'fl-pnd'], ['out-recon', 'fl-pp36'],
    ['out-pp36', 'fl-pp36'], ['out-drc', 'fl-pp30'], ['rp-oman', 'fl-om']
  ];
  var THREADS = [
    { id: 'A', label: 'A · Thai vendor · WHT 3%', steps: [
      { when: 'Set up once', n: ['cfg-bp', 'cfg-wht', 'cfg-seg', 'cfg-proc'], say: 'Before the first invoice: the vendor’s business partner carries WHT type + code (PND53, 3%, deducted at payment) and its tax ID; the purchase tax code parks VAT in a deferred input-VAT account; the segment substitution is active.' },
      { when: 'Day 1 · invoice', n: ['tx-inv'], say: 'Invoice 100,000 + VAT 7,000 → Dr expense 100,000 · Dr deferred input VAT 7,000 / Cr vendor 107,000. Business place, tax code and segment land on every line.' },
      { when: 'Day 15 · payment run', n: ['tx-pay'], say: 'Dr vendor 107,000 / Cr bank 104,000 · Cr WHT payable 3,000. WITH_ITEM stores base 100,000, tax 3,000 and the PND53 recipient type.' },
      { when: 'Day 15', n: ['en-defin'], say: 'Paid, tax invoice in hand → the VAT becomes claimable: Dr input VAT 7,000 / Cr deferred input VAT 7,000, on a transfer document of its own.' },
      { when: 'Month-end', n: ['rp-wht', 'out-att', 'out-txt', 'out-50'], say: 'One engine, three outputs from the same rows: the PND53 attachment, the RD text file and the 50 Tawi. They agree by construction — and a selection bug breaks all three together.' },
      { when: 'Month-end', n: ['rp-vat', 'out-drc'], say: 'The VAT report picks up the transfer document as input VAT and clears output against input into net VAT payable; DRC builds the PP30 file.' },
      { when: 'By the 7th · 15th', n: ['fl-payee', 'fl-pnd', 'fl-pp30'], say: 'PND53 by the 7th (e-filing 15th), PP30 by the 15th (e-filing 23rd), 50 Tawi to the vendor. Control: PND53 total = G/L = Σ 50 Tawi.' }
    ] },
    { id: 'B', label: 'B · Foreign service · PND54 + VAT36', steps: [
      { when: 'Set up once', n: ['cfg-bp', 'cfg-wht', 'cfg-lc'], say: 'Overseas vendor: WHT code for PND54 (15%; a tax treaty may lower it), paid in USD. Every line is valued in THB, USD and LC3.' },
      { when: 'Day 1 · invoice', n: ['tx-inv'], say: 'USD invoice with no Thai VAT on it: Dr service expense / Cr vendor, in three currencies.' },
      { when: 'Day 20 · payment', n: ['tx-pay'], say: 'WHT 15% withheld; G/L books it at the posting-date rate.' },
      { when: 'Day 21 · batch', n: ['en-whtfx'], say: 'For a paper certificate the return needs the Bank of Thailand rate of the previous business day; e-WHT follows its own rate date. The batch re-rates the WHT in THB and posts an adjustment document of its own.' },
      { when: 'After payment', n: ['en-v36'], say: 'The invoice is paid, so the program self-assesses 7% VAT on the service for PP36 and posts the liability. The same amount becomes input VAT for a later PP30.' },
      { when: 'Month-end', n: ['rp-wht', 'out-50', 'out-recon', 'out-pp36'], say: 'Engine → PND54 form and 50 Tawi. The reconciliation puts PND54 and VAT36 side by side in THB; its FX and VAT36 columns are filled only because ENH-2 and ENH-3 ran first.' },
      { when: 'By the 7th · 15th', n: ['fl-payee', 'fl-pnd', 'fl-pp36'], say: 'PND54 and PP36 filed by the 7th (e-filing 15th); the certificate goes to the overseas vendor.' }
    ] },
    { id: 'C', label: 'C · Sales & purchases · PP30', steps: [
      { when: 'Set up once', n: ['cfg-seg', 'cfg-proc'], say: 'Output tax codes; service VAT is due on receipt, so billing posts it to deferred output VAT first.' },
      { when: 'Day 1 · billing', n: ['tx-ar'], say: 'Billing: Dr customer / Cr revenue · Cr deferred output VAT.' },
      { when: 'On receipt', n: ['en-defout'], say: 'The customer pays → deferred output VAT becomes due, on a deferred-tax document of its own.' },
      { when: 'During the month', n: ['tx-inv', 'en-defin'], say: 'Purchases: input VAT becomes claimable through the deferred-VAT transfer once paid (thread A), or posts directly.' },
      { when: 'Month-end', n: ['rp-vat'], say: 'VAT report: output VAT against input VAT, both including the deferred-VAT transfers, cleared into net VAT payable. It must run after those transfers are complete.' },
      { when: 'Month-end', n: ['out-drc'], say: 'DRC builds the PP30 e-filing text file.' },
      { when: 'By the 15th · 23rd', n: ['fl-pp30'], say: 'PP30 filed and net VAT paid by the 15th (e-filing 23rd).' }
    ] },
    { id: 'D', label: 'D · Oman VAT · JV cash calls', steps: [
      { when: 'Set up once', n: ['cfg-proc'], say: 'Oman tax codes; JV cash calls get a tax code by substitution because they have no tax line of their own.' },
      { when: 'During the month', n: ['tx-inv', 'tx-ar'], say: 'Standard purchase and sales documents carry tax lines (BSET).' },
      { when: 'Monthly', n: ['tx-jv'], say: 'Cash calls are uploaded: partner lines only, no tax line — the substitution adds the tax code. The clearing document must not get it.' },
      { when: 'Month-end', n: ['rp-oman'], say: 'Two data paths: standard documents via BSET, cash calls via BSEG + ACDOCA. With a profit-center filter the total must equal the lines shown.' },
      { when: 'Filing', n: ['fl-om'], say: 'The Oman VAT return is prepared from the report.' }
    ] },
    { id: 'E', label: 'E · Myanmar WHT certificate', steps: [
      { when: 'Set up once', n: ['cfg-bp', 'cfg-wht'], say: 'Myanmar WHT codes on the vendor.' },
      { when: 'Payment day', n: ['tx-pay'], say: 'Payment with WHT; WITH_ITEM holds document, LC1 and LC2 amounts.' },
      { when: 'Monthly', n: ['rp-mm'], say: 'The country WHT report.' },
      { when: 'Monthly', n: ['out-mm'], say: 'Certificate in MMK, USD or document currency, with a tax-treaty remark.' },
      { when: 'Monthly', n: ['fl-payee'], say: 'Certificate handed to the payee.' }
    ] }
  ];

  var byId = {};
  NODES.forEach(function (n) { byId[n.id] = n; n.up = []; n.dn = []; });
  EDGES.forEach(function (e) { byId[e[0]].dn.push(e[1]); byId[e[1]].up.push(e[0]); });
  function closure(id, dir) { var seen = {}, st = [id]; while (st.length) { byId[st.pop()][dir].forEach(function (x) { if (!seen[x]) { seen[x] = 1; st.push(x); } }); } return seen; }
  var KIND = { cfg: 'Configuration · master data', std: 'Standard SAP posting', wricef: 'Custom object (WRICEF)', tool: 'SAP standard tool', file: 'Statutory deadline' };

  /* ---------- build (lazily — see the trigger at the end) ---------- */
  function init() {
  if (!window.GraphUI || root.classList.contains('tf-on')) return;
  root.classList.add('tf-on');
  const G = window.GraphUI;
  const S = { th: 'A', i: 0, playing: false, t: 0, sp: 1, sel: null, fail: false };
  const app = G.element('div', 'tf-app');
  // Every arrow occupies a separate gap. Stages show process order.
  // Only the detail panel and list describe actual object dependencies.
  const arrow = '<svg class="tf-arrow" viewBox="0 0 20 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 8h17m-6-6 6 6-6 6"/></svg>';
  const icons = [
    'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 4h4v4H7zM13 10h4v4h-4zM8 16h4v4H8z',
    'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h4',
    'M3 8h17l-4-4m5 12H4l4 4',
    'M4 3v17h17M9 16v-5m5 5V6m5 10V9',
    'M5 10V4h14v6M3 10h5l2 3h4l2-3h5v10H3zM9 7h6',
    'M21 11v1a9 9 0 1 1-6-8.5M8 11l4 4 9-10'
  ];
  const options = G.element('div', 'gr-bar tf-views');
  const list = G.element('div', 'tf-list');
  const nodeEl = {};
  let mode = 0;
  const toggles = ['Guide', 'All ' + NODES.length, 'List'].map((name, i) => G.button(name, () => {
    stop();
    mode = i;
    layout();
    // On small screens a view change can leave the last stage below the fold.
    const target = mode === 1 ? $('.tf-map') : mode === 0 ? $('.tf-guide') : null;
    if (target && target.getBoundingClientRect().bottom > window.innerHeight) {
      target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  }));
  const expand = G.expand(app, 'SAP FI/CO · Tax flow');
  expand.setAttribute('aria-label', 'Full screen');
  expand.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M2 7V2h5m6 0h5v5m0 6v5h-5m-6 0H2v-5"/></svg><span>Full screen</span>';
  options.append(...toggles, expand);
  app.innerHTML =
    '<div class="tf-bar"><select class="tf-route" aria-label="Tax scenario">' +
      THREADS.map(t => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join('') +
    '</select></div>' +
    '<div class="tf-guide" role="group" aria-label="Stages from setup to filing">' +
      LANES.map((lane, i) =>
        '<div class="tf-stop">' +
          '<button type="button" class="tf-stage" data-stage="' + i + '">' +
            '<span class="tf-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[i] + '"/></svg></span>' +
            '<span class="tf-caption"><b><span class="tf-ln">' + lane.n + '</span> ' + esc(lane.t) + '</b><span class="tf-summary"></span></span>' +
            '<span class="tf-state" aria-hidden="true"></span>' +
          '</button>' + (i < LANES.length - 1 ? arrow : '') +
        '</div>').join('') +
    '</div>' +
    '<div class="tf-ctrl">' +
      '<button type="button" class="pg-btn ghost" data-a="prev" aria-label="Previous step">←</button>' +
      '<button type="button" class="pg-btn" data-a="next" aria-label="Next step">Next →</button>' +
      '<select class="tf-position" aria-label="Go to scenario step"></select>' +
      '<button type="button" class="pg-btn ghost" data-a="play" aria-label="Play">▶<span>Play</span></button>' +
      '<select class="tf-speed" aria-label="Playback speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>' +
      '<button type="button" class="pg-btn ghost" data-a="reset" aria-label="Back to the start">↺</button>' +
    '</div>' +
    '<div class="tf-map"><div class="tf-lanes">' +
      LANES.map((lane, k) =>
        '<div class="tf-lane"><div class="tf-lh"><span class="tf-ln">' + lane.n + '</span><b>' + esc(lane.t) + '</b>' +
          (k < LANES.length - 1 ? arrow : '') + '</div><div class="tf-nodes">' +
          NODES.filter(n => n.lane === k).map(n =>
            '<button type="button" class="tf-node k-' + n.kind + '" data-id="' + n.id + '" aria-label="' + esc(n.code + ' — ' + n.t) + '">' +
              '<span class="tf-code">' + esc(n.code) + '</span><span class="tf-t">' + esc(n.t) + '</span>' +
              '<span class="tf-short">' + esc(n.short) + '</span>' +
              (n.mini ? '<span class="tf-mini">' + esc(n.mini) + '</span>' : '') +
              (n.own ? '<span class="tf-own" title="' + (n.own === 2 ? 'Object I own (scope to be confirmed)' : 'Object I own') + '">★</span>' : '') +
            '</button>').join('') +
        '</div></div>').join('') +
    '</div></div>' +
    '<div class="tf-legend"><span><i class="lg-cfg"></i>Set-up</span><span><i class="lg-std"></i>Standard SAP</span><span><i class="lg-wricef"></i>Custom WRICEF</span><span><i class="lg-file"></i>Deadline</span><span><b>★</b> objects I own</span></div>' +
    '<div class="tf-panel" tabindex="-1" aria-live="polite"></div>';
  root.appendChild(app);
  const $ = s => app.querySelector(s);
  const stages = [...app.querySelectorAll('.tf-stage')];
  const panel = $('.tf-panel'), playBtn = $('[data-a="play"]');
  $('.tf-bar').append(options);
  $('.tf-map').after(list);
  app.querySelectorAll('.tf-node').forEach(b => { nodeEl[b.dataset.id] = b; });
  LANES.forEach((lane, index) => {
    const part = G.element('details', 'gr-branch');
    const members = NODES.filter(n => n.lane === index);
    const entries = G.element('ol');
    part.open = true;
    part.append(G.element('summary', '', lane.n + ' · ' + lane.t + ' (' + members.length + ')'), entries);
    members.forEach(n => {
      const row = G.element('li', 'tf-entry');
      const choose = id => {
        const item = byId[id];
        const b = G.button(item.code + ' · ' + item.t);
        b.dataset.pick = id;
        return b;
      };
      const start = choose(n.id);
      start.dataset.origin = n.id;
      row.append(start);
      if (!n.dn.length) row.append(G.element('span', '', 'End of this path'));
      for (const id of n.dn) {
        const link = G.element('div', 'tf-destination');
        link.append(G.element('span', '', 'Feeds →'), choose(id));
        row.append(link);
      }
      entries.append(row);
    });
    list.append(part);
  });

  function layout() {
    $('.tf-route').hidden = mode !== 0;
    $('.tf-guide').hidden = $('.tf-ctrl').hidden = mode !== 0;
    $('.tf-map').hidden = $('.tf-legend').hidden = mode !== 1;
    list.hidden = mode !== 2;
    panel.hidden = mode !== 0 && !S.sel;
    toggles.forEach((b,i) => b.setAttribute('aria-pressed', String(mode === i)));
    if (mode === 2) {
      list.querySelectorAll('[data-pick]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pick === S.sel)));
    }
  }

  function readPanel() {
    panel.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function thread() { return THREADS.find(t => t.id === S.th); }

  // A step can span several stages, and a stage can recur in a later step.
  // Resolve jumps from the scenario, never from an assumed lane-to-lane edge.
  function renderStep(animate) {
    S.sel = null;
    S.fail = false;
    const { steps, id } = thread();
    const step = steps[S.i];
    const position = $('.tf-position');
    if (position.dataset.scenario !== id) {
      position.dataset.scenario = id;
      position.replaceChildren(...steps.map((s, i) =>
        new Option((i + 1) + ' / ' + steps.length + ' · ' + s.when, i)
      ));
    }
    position.value = S.i;
    const last = S.i === steps.length - 1;
    NODES.forEach(n => {
      nodeEl[n.id].className = 'tf-node k-' + n.kind;
      nodeEl[n.id].setAttribute('aria-pressed', 'false');
    });
    stages.forEach((b, lane) => {
      const visits = [];
      const revealed = [];
      steps.forEach((s, i) => {
        const members = s.n.map(key => byId[key]).filter(n => n.lane === lane);
        if (!members.length) return;
        visits.push(i);
        if (i <= S.i) revealed.push(...members.map(n => n.short));
      });
      const active = visits.includes(S.i);
      const next = visits.includes(S.i + 1);
      const skipped = !visits.length;
      const advance = (active && !last) || next;
      b.disabled = skipped;
      b.dataset.jump = skipped ? '' : advance ? S.i + 1 : visits[0];
      b.dataset.state = skipped ? 'skip' : active ? 'current' : next ? 'next' : revealed.length ? 'done' : 'future';
      if (byId[step.n[0]].lane === lane) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
      const label = skipped ? 'Not used here' : revealed.length ? revealed.join(' · ') :
        next ? 'Tap to reveal' : steps[visits[0]].when;
      b.querySelector('.tf-summary').textContent = label;
      b.querySelector('.tf-state').textContent = active && !last ? '●' : next ? '+' : revealed.length ? '✓' : '';
      const action = skipped ? '' : advance ? 'Next step' : 'Go to step ' + (visits[0] + 1);
      b.setAttribute('aria-label', [LANES[lane].n, LANES[lane].t, label, action].join(' '));
      if (active && animate && !reduce() && b.animate) {
        b.animate([{ opacity: .4, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
      }
    });
    $('[data-a="prev"]').disabled = S.i === 0;
    const forward = $('[data-a="next"]');
    forward.textContent = last ? 'Restart' : 'Next →';
    forward.setAttribute('aria-label', last ? 'Restart scenario' : 'Next step');
    panel.innerHTML = '<div class="tf-k">Scenario ' + id + ' · Step ' + (S.i + 1) + ' of ' + steps.length + ' · ' + esc(step.when) + '</div>' +
      '<div class="tf-chips">' + step.n.map(key => {
        const n = byId[key];
        return '<button type="button" class="tf-chip" data-pick="' + key + '">' + esc(n.code) + ' · ' + esc(n.t) + ' →</button>';
      }).join('') + '</div><p class="tf-say">' + esc(step.say) + '</p>';
    layout();
  }

  function go(i, animate) {
    S.i = Math.max(0, Math.min(thread().steps.length - 1, i));
    renderStep(animate);
  }
  function stop() {
    if (!S.playing) return;
    S.playing = false;
    clearTimeout(S.t);
    playBtn.setAttribute('aria-label', 'Play');
    playBtn.innerHTML = '▶<span>Play</span>';
  }
  function play() {
    const steps = thread().steps;
    if (S.i === steps.length - 1) go(0, false);
    else if (S.sel) go(S.i, false);
    S.playing = true;
    playBtn.setAttribute('aria-label', 'Pause');
    playBtn.innerHTML = 'Ⅱ<span>Pause</span>';
    function tick() {
      go(S.i + 1, true);
      if (S.i === steps.length - 1) stop();
      else S.t = setTimeout(tick, (3600 + 300 * steps[S.i].n.length) / S.sp);
    }
    S.t = setTimeout(tick, 400);
  }

  /* Only draw direct links. The failure simulation still follows every descendant. */
  function select(id) {
    stop();
    S.sel = id;
    const n = byId[id];
    const dn = closure(id, 'dn');
    NODES.forEach(x => {
      const el = nodeEl[x.id];
      let mark = 'dim';
      if (x.id === id) mark = S.fail ? 'sel fail' : 'sel';
      else if (n.up.includes(x.id)) mark = 'up';
      else if (S.fail && dn[x.id]) mark = 'hit';
      else if (n.dn.includes(x.id)) mark = 'dn';
      el.className = 'tf-node k-' + x.kind + ' ' + mark;
      el.setAttribute('aria-pressed', String(x.id === id));
    });
    const related = (keys, cls, title) =>
      '<div class="tf-side ' + cls + '"><b>' + title + '</b><div class="tf-chips">' +
      keys.map(key => '<button type="button" class="tf-chip ' + cls + '" data-pick="' + key + '">' +
        esc(byId[key].code) + ' · ' + esc(byId[key].t) + '</button>').join('') +
      '</div></div>';
    const dnList = Object.keys(dn);
    panel.innerHTML =
      '<div class="tf-selection"><div class="tf-k">' + esc(KIND[n.kind]) +
        (n.own ? ' · <span class="tf-ownk">★ object I own' + (n.own === 2 ? ' (scope to be confirmed)' : '') + '</span>' : '') +
        ' · ' + esc(n.when) + '</div><button type="button" class="pg-btn ghost" data-a="back">↑ Back to flow</button></div>' +
      '<div class="tf-rel">' +
        (n.up.length ? related(n.up, 'u', 'Fed by') + arrow : '') +
        '<h3><span class="tf-code2">' + esc(n.code) + '</span> ' + esc(n.t) + '</h3>' +
        (n.dn.length ? arrow + related(n.dn, 'dd', 'Feeds') : '') +
      '</div>' +
      '<div class="tf-cols"><div><b>What it does</b><p>' + esc(n.does) + '</p></div><div><b>Reads / writes</b><p class="pg-mono">' + esc(n.rw) + '</p></div><div><b>If it is missing or wrong</b><p>' + esc(n.risk) + '</p></div></div>' +
      (S.fail ? '<p class="tf-failnote">⚡ If <b>' + esc(n.code) + '</b> fails, <b>' + dnList.length + '</b> downstream object' + (dnList.length === 1 ? '' : 's') + ' inherit the error' + (dnList.length ? ': ' + dnList.map(function (x) { return esc(byId[x].kind === 'file' ? byId[x].t : byId[x].code); }).join(' · ') : '') + '.</p>' : '') +
      '<div class="tf-act"><button type="button" class="pg-btn' + (S.fail ? '' : ' ghost') + '" data-a="fail" aria-pressed="' + S.fail + '">⚡ What breaks if this fails?</button>' +
      (n.href ? '<a class="pg-btn ghost" href="' + esc(n.href) + '">Open the detail →</a>' : '') +
      (n.lesson ? '<a class="pg-btn ghost" href="' + esc(n.lesson[0]) + '">Lesson: ' + esc(n.lesson[1]) + ' →</a>' : '') +
      '</div>';
    layout();
  }

  function back() {
    const origin = S.sel;
    go(S.i, false);
    const target = mode === 2 ? list.querySelector('[data-origin="' + origin + '"]') :
      mode === 1 ? nodeEl[origin] : $('.tf-stage[aria-current]');
    const focus = target?.getClientRects().length ? target : toggles[mode];
    focus.focus({ preventScroll: true });
    const overview = mode === 0 ? $('.tf-guide') : mode === 1 ? $('.tf-map') : null;
    const fits = overview && overview.clientHeight <= window.innerHeight - 76;
    (fits ? overview : focus).scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  $('.tf-route').addEventListener('change', e => {
    stop();
    S.th = e.target.value;
    go(0, false);
  });
  $('.tf-position').addEventListener('change', e => {
    stop();
    go(Number(e.target.value), true);
  });
  $('.tf-speed').addEventListener('change', e => { S.sp = Number(e.target.value); });
  app.addEventListener('click', e => {
    const stage = e.target.closest('.tf-stage');
    if (stage) {
      stop();
      go(Number(stage.dataset.jump), true);
      return;
    }
    const pick = e.target.closest('.tf-node, [data-pick]');
    if (pick) {
      S.fail = false;
      select(pick.dataset.id || pick.dataset.pick);
      readPanel();
      return;
    }
    const act = e.target.closest('[data-a]')?.dataset.a;
    if (act === 'play') S.playing ? stop() : play();
    else if (act === 'prev') { stop(); go(S.i - 1, true); }
    else if (act === 'next') { stop(); go(S.i === thread().steps.length - 1 ? 0 : S.i + 1, true); }
    else if (act === 'reset') { stop(); go(0, false); }
    else if (act === 'fail') {
      S.fail = !S.fail;
      select(S.sel);
      panel.querySelector('[data-a="fail"]').focus();
    }
    else if (act === 'back') back();
  });
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.sel && !app.closest('dialog')) back();
  });

  go(0, false);
  window.KitTaxFlow = { nodes: NODES, edges: EDGES, threads: THREADS, go: go, select: select, state: S };
  }

  /* the map sits below the fold: build it when it is about a screen away, or when the browser is idle after load —
     keeps the first paint on phones light; the static outline shows until then */
  var started = false, near;
  function start() {
    if (started) return;
    started = true;
    if (near) near.disconnect();
    d.removeEventListener('click', prepareJump, true);
    init();
  }
  // The interactive map is taller than the outline. Build it before the browser
  // measures a fragment below it, including a chapter clicked before idle.
  function followsMap(hash) {
    var target = hash && d.getElementById(hash.slice(1));
    return target && (root.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
  }
  function prepareJump(event) {
    var link = event.target.closest('a[href^="#"], a[href^="index.html#"]');
    if (link && followsMap(link.hash)) start();
  }
  if (followsMap(location.hash) || !('IntersectionObserver' in window)) {
    start();
    return;
  }
  d.addEventListener('click', prepareJump, true);
  near = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) start();
  }, { rootMargin: '900px 0px' });
  near.observe(root);
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 1200); };
  if (d.readyState === 'complete') idle(start, { timeout: 3000 }); else window.addEventListener('load', function () { idle(start, { timeout: 3000 }); });
})();
