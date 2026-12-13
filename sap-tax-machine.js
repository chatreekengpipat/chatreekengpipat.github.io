/* ============================================================
   sap-tax-machine.js — page script for "The Tax Machine"

   Wires the figures (sap3d-figures.js) and the screen kit
   (sapkit.js) to this page's controls. Everything here is
   progressive: the page reads completely without it, and every
   control still works when WebGL is missing.
   ============================================================ */
(function () {
  'use strict';
  var d = document, w = window;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n, dec) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function r2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  var reduce = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var Fig = w.SAPFig || {};

  function inView(el, fn, margin) {
    if (!el) return;
    if (!w.IntersectionObserver) { fn(); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { io.disconnect(); fn(); } }); }, { rootMargin: margin || '0px 0px -10% 0px' });
    io.observe(el);
  }

  /* roving-tabindex tablist; returns select(i) */
  function tabs(list, items, render, cls, onSelect) {
    var btns = items.map(function (it, i) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = cls; b.setAttribute('role', 'tab');
      b.id = list.parentNode.id + '-tab-' + i;
      b.innerHTML = render(it, i);
      b.addEventListener('click', function () { select(i, true); });
      list.appendChild(b);
      return b;
    });
    function select(i, user) {
      btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
      onSelect(i, btns[i], user);
    }
    list.addEventListener('keydown', function (e) {
      var cur = btns.indexOf(d.activeElement), n = cur;
      if (cur < 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (cur + 1) % btns.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (cur - 1 + btns.length) % btns.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = btns.length - 1;
      else return;
      e.preventDefault(); btns[n].focus(); select(n, true);
    });
    return { select: select, btns: btns };
  }

  /* ---------------- count-ups and bars ---------------- */
  $$('[data-count]').forEach(function (b) {
    var to = parseFloat(b.getAttribute('data-count')), suf = b.getAttribute('data-suffix') || '';
    if (reduce || !w.requestAnimationFrame) return;
    inView(b, function () {
      var t0 = 0, dur = 900 + Math.min(700, to * 2);
      function step(ts) {
        if (!t0) t0 = ts;
        var u = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - u, 3);
        b.textContent = Math.round(to * e) + suf;
        if (u < 1) requestAnimationFrame(step);
      }
      b.textContent = '0' + suf; requestAnimationFrame(step);
    });
  });
  $$('.tm-bar i[data-w]').forEach(function (i) {
    if (reduce) { i.style.width = i.getAttribute('data-w') + '%'; return; }
    inView(i.parentNode, function () { setTimeout(function () { i.style.width = i.getAttribute('data-w') + '%'; }, 120); });
  });

  /* ---------------- chapter strip ---------------- */
  (function () {
    var strip = $('.tm-strip'); if (!strip) return;
    var links = $$('a', strip), secs = links.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    var ol = $('ol', strip), cur = -1, tick = 0;
    function measure() {
      tick = 0;
      var best = -1;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < w.innerHeight * 0.38) best = i; });
      if (best === cur) return; cur = best;
      links.forEach(function (a, i) { a.classList.toggle('is-cur', i === best); if (i === best) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (best >= 0 && ol.scrollWidth > ol.clientWidth) {
        var a = links[best], x = a.offsetLeft - (ol.clientWidth - a.offsetWidth) / 2;
        try { ol.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { ol.scrollLeft = x; }
      }
    }
    w.addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(measure); }, { passive: true });
    measure();
  })();

  /* ============================================================
     HERO — the machine as a map
     ============================================================ */
  var line = $('#tmLine');
  // Defer each figure separately. The chapter controls and their readable
  // state remain available before a figure is mounted and after GL failure.
  function mount(host, build) {
    if (host) inView(host, build, '260px');
  }
  mount($('#tmHero'), function () {
    var host = $('#tmHero'); if (!Fig.machine) return;
    var m = Fig.machine(host, { hint: 'Drag to orbit · choose a station to read about it' });
    if (!m) return;
    m.on('pick', function (i) { if (line && line._go) line._go(i); });
    // One tour on the model's visible-time clock. User control takes over
    // immediately. No interval or timer runs in another chapter or tab.
    var station = -1, next = 1.4, stopped = m.view.reduce;
    function stop() { stopped = true; }
    ['pointerdown', 'wheel', 'keydown'].forEach(function (ev) { host.addEventListener(ev, stop, { passive:true, once:true }); });
    m.view.on('motion',stop);
    m.view.onFrame(function (_, t) {
      if (stopped || m.view.reduce) return false;
      if (t >= next) {
        station++;
        if (station === m.count) { stopped = true; m.overview(); }
        else m.go(station, { camera:false, run:4 });
        next = t + 2.1;
      }
      return !stopped;
    });
  });

  /* ============================================================
     1 · THE SEAT — stage by stage
     ============================================================ */
  var MONTHS = [
    { m: 'Joining', s: 'defect fixing', ph: 'Joining · the build phase, during unit test', h: 'Joining during unit-test defect fixing', li: [
      'First object: a custom Oman VAT return that also has to show joint-venture cash calls, the funding requests between a venture’s operator and its partners. Running it with the joint-venture split of tax lines off and then on showed that the report reads two independent data paths; a one-day run isolated the cash-call path.',
      'Listed every Oman tax code from the tax-code configuration before trusting any report total.',
      'Learned the defect format the programme uses: description, current result, steps to reproduce, expected result, proposed fix.'] },
    { m: 'Unit test', s: 'primary report', ph: 'Unit test · the primary report', h: 'The primary report: exchange rates, evidence, nine test cases', li: [
      'The primary object, the PND54 ↔ VAT36 reconciliation report, sets withholding tax on payments abroad against the self-assessed VAT on the same payments, each at its own exchange rate. I computed expected values for both by hand and kept them apart until the open question, which rate the self-assessed-VAT column uses, was decided: the table rate of the day before payment.',
      'Proved that one currency defect sat in the posting, not in the report: on a third-currency invoice paid in USD with a withholding line, the bank line was converted at the invoice-date rate.',
      'Wrote nine unit-test cases. The filter case uses four runs: baseline, a filter that should match, a filter that should match nothing, and a second filter field.',
      'The report passed its unit-test review.'] },
    { m: 'Edge cases', s: 'end of unit test', ph: 'End of unit test · edge cases', h: 'The specimens that standard cases never reach', li: [
      'One payment clearing several invoices: the report resolved a single voucher per payment and stamped its invoice columns on every row. Logged with two specimens and a fix direction, and seven more test cases drafted for it.',
      'One payment across several profit centres: once the split-line display was confirmed, delivered an expected-result workbook to the developer and one more test case. Seventeen in all.',
      'Oman report: reproduced on a single document a defect my lead had spotted. With a profit-centre filter, line items and totals were filtered by two different rules.',
      'Mapped the FI-Tax authorisation matrix (104 rows, 50 transaction codes) to roles and training courses, and started a twice-daily status tracker.'] },
    { m: 'Integration test', s: 'tax reviewer', ph: 'Integration test begins · a new seat', h: 'Tax reviewer on other workstreams’ scripts', li: [
      'New seat: after each posting in another team’s script, check the tax posting and write the evidence.',
      'Wrote unit-test scripts for two e-tax objects owned by a colleague: 22 and 24 test cases, taken one-to-one from the functional design.',
      'Tested how a profit-centre filter behaves on the e-filing text files and attachments; rule confirmed with the seniors: a matching item appears at its full amount.',
      'Then asked to work out how the tax team should write its own integration scripts.'] },
    { m: 'Scripts', s: 'data · training', ph: 'Integration test · scripts, test data, training', h: 'Three jobs at once', li: [
      'Tax integration scenarios scripted for Thailand, Malaysia, Myanmar, Oman and the overseas report.',
      'A two-day test-data session to feed them (the numbers are under Building tests).',
      'Six key-user training decks and five quizzes; three sessions delivered, two of them with my own objects presented live.',
      'Two impact analyses: a transport that fixed one report but would have broken another, and a change of decimal places for one currency across four objects.'] },
    { m: 'Now', s: 'five months in', now: 1, ph: 'Now · five months in', h: 'Execution, retests, and the long study track', li: [
      'Integration test continues. The tax steps still open are waiting for another team’s posting.',
      'Three defects from the PP36 scenario fixed and retested; the scenario is ready for review.',
      'A new amount rule proposed for split lines after proving the first version dropped the FX adjustment.',
      'Two more training sessions scheduled. Started the SAP Expert Track: eight modules of self-study, standard SAP first.'] }
  ];
  (function () {
    var box = $('#tmTime'); if (!box) return;
    var list = $('.tm-time-tabs', box), panel = $('#tmTimePanel');
    var T = tabs(list, MONTHS, function (m) { return '<b>' + esc(m.m) + '</b><small>' + esc(m.s) + '</small>'; }, 'tm-time-tab', function (i, btn) {
      var m = MONTHS[i];
      panel.setAttribute('aria-labelledby', btn.id);
      panel.innerHTML = '<span class="ph">' + esc(m.ph) + '</span><h3>' + esc(m.h) + '</h3><ul>' + m.li.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    });
    T.btns.forEach(function (b, i) { if (MONTHS[i].now) b.classList.add('is-now'); b.setAttribute('aria-controls', 'tmTimePanel'); });
    T.select(0);
  })();

  /* ============================================================
     2 · THE LINE — scrolly machine + business threads
     ============================================================ */
  var STN = ['Set up', 'Post', 'Adjust', 'Report', 'Output', 'File'];
  var THREADS = {
    all: { name: 'Whole line', live: [0, 1, 2, 3, 4, 5], out: 0, day: 7, t: [
      'Rules live in configuration and master data. Nothing is posted yet.',
      'A transaction applies the rules and writes one accounting document.',
      'Custom programs correct what the posting could not know.',
      'One engine reads the posted lines; a selection picks the output.',
      'Forms, certificates and files in the shape the tax office accepts.',
      'A statutory date. Everything before this exists to make it safe.'] },
    a: { name: 'Thai vendor · WHT 3%', live: [0, 1, 2, 3, 4, 5], out: 1, day: 7, t: [
      'The vendor master carries a PND53 withholding type that deducts at payment. The code holds the 3% rate.',
      'Invoice: expense 100,000.00, input VAT 7,000.00, vendor 107,000.00 (the document under The review). Payment: vendor 107,000.00, bank 104,000.00, withholding payable 3,000.00.',
      'A THB payment is not revalued in THB, but its withholding line is revalued in the group and tax currencies.',
      'The withholding report lists the payment under PND53, base 100,000.00, tax 3,000.00.',
      'A certificate (50 Tawi) for the vendor; the PND53 attachment and the e-filing text file for the return.',
      'PND53 by the 7th of the next month, the 15th when e-filed.'] },
    b: { name: 'Foreign service · PND54 + VAT36', live: [0, 1, 2, 3, 4, 5], out: 0, day: 7, t: [
      'An overseas vendor: a PND54 withholding type, and a self-assessment VAT code on the invoice line.',
      'The invoice posts in foreign currency. The vendor is credited with the base only; the VAT sits as deferred input against a payable.',
      'After payment, two programs run: the withholding line is revalued, and the VAT36 liability document is posted.',
      'Owned: the reconciliation report puts PND54 and VAT36 for the same payment side by side, each with its own exchange rate.',
      'The certificate and PND54 form, the PND54 attachment, the PP36 form. PND54 has no text file.',
      'PND54 and PP36 are both due by the 7th of the month after payment, the 15th when e-filed.'] },
    c: { name: 'Sales and purchases · PP30', live: [0, 1, 2, 3, 4, 5], out: 2, day: 15, t: [
      'Input and output VAT codes at 7%, with deferred variants, each mapped to its own G/L account.',
      'Supplier invoices post input VAT, customer billing posts output VAT. Where the tax point is payment, the VAT starts as deferred.',
      'Deferred VAT moves to claimable or payable only when cash moves, in a separate document.',
      'The VAT report totals input and output for the period and posts the net-VAT clearing.',
      'Input and output tax listings, then the PP30 return.',
      'PP30 by the 15th of the next month, the 23rd when e-filed.'] },
    d: { name: 'Oman VAT · JV cash calls', live: [0, 1, 3, 4], out: 0, day: null, t: [
      'Oman tax codes at 5%, 0%, exempt and out of scope. The rial carries three decimals.',
      'Ordinary invoices create tax records. A joint-venture cash call carries a 0% code on its line and creates none.',
      'No adjustment program on this path.',
      'Owned: the Oman VAT return report reads two paths, tax records for ordinary documents and line items for cash calls.',
      'A profit-centre extract for the tax team. The report itself posts nothing.',
      'The return is prepared by the client’s tax team from the extract; no filing step sits in my scope.'] },
    e: { name: 'Myanmar WHT certificate', live: [0, 1, 3, 4], out: 1, day: null, t: [
      'Myanmar withholding types for residents and non-residents, all deducted at payment.',
      'The withholding line appears on the payment document, not on the invoice.',
      'No FX adjustment program on this path.',
      'The same engine with a Myanmar output group: withholding by profit centre and recovery indicator.',
      'Assigned: the Myanmar withholding certificate, printed in company-code or document currency.',
      'Handed to the tax team with the certificate; no filing step sits in my scope.'] }
  };
  (function () {
    if (!line) return;
    var host = $('#tmMachine'), hud = $('#tmHud'), chips = $$('#tmThreads .tm-thread');
    var m = null;
    var th = 'all', stage = 0, steps = $$('.sx-step', line);
    function paint() {
      var T = THREADS[th], on = T.live.indexOf(stage) >= 0;
      if (hud) {
        hud.classList.toggle('is-th', th !== 'all');
        hud.innerHTML = '<b>' + esc(STN[stage]) + '</b> · station ' + (stage + 1) + ' of 6' + (th === 'all' ? '' : ' · ' + esc(T.name)) + (on ? '' : ' · <b>not on this path</b>') + '<span class="tm-hud-t">' + esc(T.t[stage]) + '</span>';
      }
      steps.forEach(function (st, i) {
        st.classList.toggle('is-skip', T.live.indexOf(i) < 0);
        var n = $('.tm-th-note', st);
        if (th === 'all') { if (n) n.remove(); return; }
        if (!n) { n = d.createElement('p'); n.className = 'tm-th-note'; var h = $('h3', st); h.parentNode.insertBefore(n, h.nextSibling); }
        n.innerHTML = '<span>' + esc(T.name) + '</span>' + esc(T.t[i]);
      });
    }
    function setThread(k) {
      th = k;
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-th') === k ? 'true' : 'false'); });
      var T = THREADS[k];
      if (m) m.thread({ live: T.live, out: T.out, day: T.day == null ? undefined : T.day });
      paint();
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { setThread(c.getAttribute('data-th')); }); });
    line.addEventListener('sx:step', function (e) { stage = e.detail.i; if (m) m.go(stage); paint(); });
    mount(host, function () {
      if (!Fig.machine) return;
      m = Fig.machine(host, { hint: 'Drag to orbit · scroll along the line' });
      if (!m) return;
      m.on('pick', function (i) { if (line._go) line._go(i); });
      setThread(th); m.go(stage);
    });
    paint();
  })();

  /* ============================================================
     3 · ONE DOCUMENT — the exploded stack
     ============================================================ */
  var LAYERS = [
    { id: 'BKPF', h: 'BKPF · document header', sub: 'one row per document', f: [
      ['BUKRS · BELNR · GJAHR', 'The key: company code, document number, fiscal year.'],
      ['BLART', 'Document type: vendor invoice, payment, adjustment.'],
      ['BUDAT · BLDAT', 'Posting date and document date.'],
      ['WAERS · KURSF · WWERT', 'Document currency, the exchange rate used, and the translation date that chose it.'],
      ['AWTYP · AWKEY', 'The source document this FI document was created from.'],
      ['STBLG', 'The reversal document, when there is one.']],
      p: 'What I read here: the translation date before any conclusion about a rate, the source key to get from a goods movement or an invoice to its FI document, and the reversal field before I count a document in a report.' },
    { id: 'BSEG', h: 'BSEG · line items', sub: 'the entry view: what the user keyed', f: [
      ['BUZEI · BSCHL · KOART', 'Line number, posting key, account type (vendor, customer, G/L).'],
      ['HKONT · LIFNR · KUNNR', 'G/L account, vendor, customer.'],
      ['WRBTR · DMBTR', 'Amount in document currency and in company-code currency.'],
      ['MWSKZ · BUPLA', 'Tax code and business place.'],
      ['KOSTL · PRCTR', 'Cost centre and profit centre as entered.'],
      ['AUGBL · AUGDT', 'Clearing document and date: the link from an invoice to its payment.']],
      p: 'What I read here: the tax code and business place on each line, and the clearing document, which is how a payment finds its invoice. A report that resolves this link per payment instead of per line goes wrong as soon as one payment clears several invoices.' },
    { id: 'BSET', h: 'BSET · tax data', sub: 'one row per tax code and account key', f: [
      ['MWSKZ · KTOSL', 'Tax code and the account key that picked the G/L account.'],
      ['FWBAS · HWBAS', 'Tax base in document currency and in company-code currency.'],
      ['FWSTE · HWSTE', 'Tax amount in document currency and in company-code currency.'],
      ['KBETR', 'The rate that was applied.'],
      ['H2BAS · H2STE', 'Base and tax in the second local currency.']],
      p: 'What I read here: base times rate equals tax, in every currency. And the absence of a row matters as much: a cash-call line that carries a tax code but created no tax record is invisible to any report that starts from this table.' },
    { id: 'WITH_ITEM', h: 'WITH_ITEM · withholding tax', sub: 'one row per vendor line, type and code', f: [
      ['WITHT · WT_WITHCD', 'Withholding type (when to deduct) and code (how much).'],
      ['WT_QSSHB · WT_QSSHH', 'Withholding base in document and company-code currency.'],
      ['WT_QBSHB · WT_QBSHH', 'Withholding amount in document and company-code currency.'],
      ['QSATZ', 'The rate.'],
      ['CTNUMBER', 'Certificate number, once certificates are numbered.'],
      ['WT_ACCO', 'The vendor account the tax belongs to.']],
      p: 'What I read here: whether the amount sits on the invoice or the payment, and the certificate number. The FX adjustment rewrites this table after payment, so report amounts must come from here. The first split-line version of my report read them from the journal, the source I had first advised myself, and lost the adjustment. Testing it against adjusted payments is how I found out, and why that advice was withdrawn.' },
    { id: 'ACDOCA', h: 'ACDOCA · universal journal', sub: 'the general ledger view, after document splitting', f: [
      ['RLDNR · RBUKRS · BELNR · DOCLN', 'Ledger, company code, document, six-digit line.'],
      ['RACCT · KTOSL', 'Account, and the transaction key that marks a tax or withholding line.'],
      ['WSL', 'Amount in transaction currency.'],
      ['HSL · KSL · OSL', 'LC1 company-code currency, LC2 group currency, LC3 the third currency kept for Thai company codes.'],
      ['PRCTR · SEGMENT · RCNTR', 'Profit centre, segment, cost centre on every line.'],
      ['RECID', 'Joint-venture recovery indicator: whether and how a line is billed on to the partners.']],
      p: 'What I read here: each currency column sums to zero on its own; a USD document repeats its amount in LC2 and LC3; the segment follows the line’s real cost object. For split payments, this is the only place that knows how much of a withholding line belongs to each profit centre.' }
  ];
  (function () {
    var host = $('#tmDoc'), list = $('#tmLayers'), panel = $('#tmDocPanel'), range = $('#tmExplode');
    if (!list || !panel) return;
    var home = panel.innerHTML;
    var doc = null, selected = null;
    var btns = LAYERS.map(function (L) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'tm-layer'; b.textContent = L.id; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { pick(b.getAttribute('aria-pressed') === 'true' ? null : L.id, true); });
      list.appendChild(b);
      return b;
    });
    function show(id) {
      selected = id;
      btns.forEach(function (b, i) { b.setAttribute('aria-pressed', LAYERS[i].id === id ? 'true' : 'false'); });
      var L = LAYERS.filter(function (x) { return x.id === id; })[0];
      if (!L) { panel.innerHTML = home; return; }
      panel.innerHTML = '<h3>' + esc(L.h) + '</h3><div class="sub">' + esc(L.sub) + '</div><table class="tm-fields"><tbody>' +
        L.f.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table><p style="margin-top:.8rem">' + esc(L.p) + '</p>';
    }
    function pick(id) { if (doc) doc.select(id); else show(id); }
    if (range) range.addEventListener('input', function () { if (doc) doc.explode(range.value / 100); });
    mount(host, function () {
      doc = Fig.document && Fig.document(host, { explode:range ? range.value/100 : 1 });
      if (!doc) { if (range) range.closest('.tm-range').hidden = true; return; }
      doc.on('select', show);
      if (selected) doc.select(selected);
    });
  })();

  /* ============================================================
     4 · THE REVIEW — score across the three documents
     ============================================================ */
  (function () {
    var box = $('#tmReview'), out = $('#tmScore'); if (!box || !out) return;
    var res = {}, PLANTED = 4;
    box.addEventListener('sg:review', function (e) {
      var st = e.target.closest('.sp-step'); if (!st) return;
      res[st.id] = e.detail;
      /* the kit hides the focused Submit button: hand keyboard focus to Try again instead of losing it */
      var again = $('.sg-rev-reset', e.target), ae = d.activeElement;
      if (again && !again.hidden && (!ae || ae === d.body || !e.target.contains(ae))) { try { again.focus({ preventScroll: true }); } catch (x) { again.focus(); } }
      var n = 0, hits = 0, fa = 0;
      Object.keys(res).forEach(function (k) { n++; hits += res[k].hits; fa += res[k].falses; });
      var s = '<b>Reviewed ' + n + ' of 3.</b> ' + hits + ' of ' + PLANTED + ' planted errors found, ' + fa + ' false alarm' + (fa === 1 ? '' : 's') + '.';
      if (n === 3) {
        s += ' ' + (hits === PLANTED && fa === 0
          ? 'A clean sheet: every error found and nothing invented. That is the standard a sign-off needs.'
          : hits === PLANTED ? 'Every error found, but each false alarm is a defect someone else would have had to disprove.'
          : 'In the real test a missed value is a document signed off wrong. Open the lesson below for the full method, then try again.');
      } else s += ' Open the next one from the list of documents or with Next document.';
      out.hidden = false; out.innerHTML = s;
    });
  })();

  /* ============================================================
     5 · CASE FILES
     ============================================================ */
  var CASES = [
    { v: 'Fixed · retest passed', c: 'is-fixed', t: 'A VAT liability posted at the wrong currency step', html: function () {
      return '<p>An invoice in GBP was paid in USD. The program that posts the self-assessed VAT liability after payment converted the GBP amount straight to THB with the USD rate. The step from GBP to USD was missing.</p>' +
        '<h4>The arithmetic</h4><div class="tm-math"><span class="dim">posted&nbsp;&nbsp;&nbsp;</span> 140.00 × 36.50000 = <span class="bad">5,110.00 THB</span><br><span class="dim">expected&nbsp;</span> 140.00 × 1.25000 = 175.00 USD → 175.00 × 36.50000 = <span class="good">6,387.50 THB</span><br><span class="dim">short by&nbsp;</span> 1,277.50 THB of VAT liability</div>' +
        '<h4>Try it</h4><div class="tm-calc" id="tmCalc1"><div class="tm-calc-row"><label>VAT in invoice currency <input type="number" step="0.01" value="140.00" data-k="amt" aria-label="VAT amount in invoice currency"></label><label>invoice currency → USD <input type="number" step="0.00001" value="1.25000" data-k="x" aria-label="Rate from invoice currency to USD"></label><label>USD → THB <input type="number" step="0.00001" value="36.50000" data-k="r" aria-label="Rate from USD to THB"></label></div><div class="tm-math" data-out aria-live="polite"></div></div>' +
        '<h4>Why it took a third currency</h4><p>Set the first rate to 1.00000, a USD invoice, and both routes agree. Test data in the company’s two everyday currencies could never have shown this. The scenario carried a GBP invoice on purpose.</p>' +
        '<h4>Outcome</h4><p>Raised with the single document, both calculations and the rate table entry. Fixed by the developer and retested on a fresh invoice and payment: passed.</p>';
    }, after: function (root) {
      var box = $('#tmCalc1', root); if (!box) return;
      var out = $('[data-out]', box);
      function calc() {
        var v = {}; $$('input', box).forEach(function (i) { v[i.getAttribute('data-k')] = parseFloat(i.value); });
        if (!(v.amt >= 0) || !(v.x > 0) || !(v.r > 0)) { out.textContent = 'Enter three positive numbers.'; return; }
        var one = r2(v.amt * v.r), usd = r2(v.amt * v.x), two = r2(usd * v.r), diff = r2(two - one);
        out.innerHTML = '<span class="dim">one step&nbsp;&nbsp;</span> ' + fmt(v.amt, 2) + ' × ' + v.r.toFixed(5) + ' = <span class="' + (diff === 0 ? 'good' : 'bad') + '">' + fmt(one, 2) + '</span><br>' +
          '<span class="dim">two steps&nbsp;</span> ' + fmt(v.amt, 2) + ' × ' + v.x.toFixed(5) + ' = ' + fmt(usd, 2) + ' → × ' + v.r.toFixed(5) + ' = <span class="good">' + fmt(two, 2) + '</span><br>' +
          '<span class="dim">gap&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span> ' + (diff === 0 ? 'none: with a rate of 1 the missing step cannot be seen' : fmt(diff, 2) + ' THB');
      }
      $$('input', box).forEach(function (i) { i.addEventListener('input', calc); });
      calc();
    } },
    { v: 'Accepted · not supported', c: 'is-design', t: 'Twenty-five hundredths that would not go away', html: function () {
      return '<p>After the withholding-tax FX adjustment ran on THB payments, one document kept a gain/loss of 0.25- in the group and tax currencies where 0.00 was expected. Every affected line used a withholding code with automatic gross-up.</p>' +
        '<h4>The arithmetic</h4><div class="tm-math"><span class="dim">gross-up&nbsp;</span> tax = base × rate ÷ (100 − rate)<br><span class="dim">posted&nbsp;&nbsp;&nbsp;</span> 10,000.00 × 3 ÷ 97 = 309.28 THB → 309.28 ÷ 36.50000 = <span class="good">8.47 USD</span><br><span class="dim">program&nbsp;&nbsp;</span> 10,000.00 × 3% = 300.00 THB → 300.00 ÷ 36.50000 = <span class="bad">8.22 USD</span><br><span class="dim">residual&nbsp;</span> 8.47 − 8.22 = 0.25</div>' +
        '<p>The adjustment program recomputes the tax as base times rate. For a grossed-up code that is not how the posting computed it, so the two never meet.</p>' +
        '<h4>The question that decided it</h4><p>Before raising a defect I read the same program in the legacy system. The logic was identical there. That makes it existing behaviour, not something the migration broke.</p>' +
        '<h4>Outcome</h4><p>Recorded with the calculation and the legacy comparison. The team accepted it as “gross-up is not supported by this program”, and the test step now uses documents without gross-up codes.</p>';
    } },
    { v: 'Fixed · four retests passed', c: 'is-fixed', t: 'A total that was filtered, but by a different rule', html: function () {
      return '<p>My functional lead spotted this one. My part was the one-document reproduction, the exact wording and checking each round of the fix.</p><p>The Oman VAT return report takes a profit-centre filter. With a filter set, the line items were filtered per split tax line, but the totals included the whole document as soon as any one of its lines matched. The precise wording mattered: the total <i>was</i> filtered, by a different criterion.</p>' +
        '<h4>One document is enough</h4><p>A single invoice with its tax split across two profit centres reproduces it. Pick a filter and compare.</p>' +
        '<div class="tm-calc" id="tmCalc3"><div class="tm-calc-row"><span>Profit-centre filter</span><span class="tm-seg" role="group" aria-label="Profit-centre filter"><button type="button" class="tm-thread" data-f="none" aria-pressed="true">none</button><button type="button" class="tm-thread" data-f="A" aria-pressed="false">centre A</button><button type="button" class="tm-thread" data-f="B" aria-pressed="false">centre B</button></span></div><div data-out aria-live="polite"></div></div>' +
        '<h4>Why it was worth three rounds</h4><p>A sister report uses the same total to post the net-VAT clearing, so a wrong total there becomes a wrong posting. The fix had to be identical in both. I checked each round against the standard program and a legacy baseline, and agreed the rule for the group-currency columns: tax amount from the journal per split line, tax base shared by each line’s ratio, the last line takes the rounding.</p>' +
        '<h4>Outcome</h4><p>Three fix rounds, 44 evidence captures mapped to their runs, and all four final profit-centre retests passed.</p>';
    }, after: function (root) {
      var box = $('#tmCalc3', root); if (!box) return;
      var out = $('[data-out]', box), rows = [['A', 1000.000, 50.000], ['B', 1200.000, 60.000]];
      function draw(f) {
        var vis = rows.filter(function (r) { return f === 'none' || r[0] === f; });
        var tb = 0, tt = 0, ab = 0, at = 0;
        vis.forEach(function (r) { tb += r[1]; tt += r[2]; }); rows.forEach(function (r) { ab += r[1]; at += r[2]; });
        var bad = f !== 'none';
        out.innerHTML = '<div class="xt-tablewrap"><table class="xt-table tm-mini"><thead><tr><th>Line items shown</th><th class="r">Tax base</th><th class="r">Tax</th></tr></thead><tbody>' +
          vis.map(function (r) { return '<tr><td>Profit centre ' + r[0] + '</td><td class="r">' + fmt(r[1], 3) + '</td><td class="r">' + fmt(r[2], 3) + '</td></tr>'; }).join('') +
          '<tr class="is-tot"><td>Total, before the fix</td><td class="r' + (bad ? ' bad' : '') + '">' + fmt(ab, 3) + '</td><td class="r' + (bad ? ' bad' : '') + '">' + fmt(at, 3) + '</td></tr>' +
          '<tr class="is-tot"><td>Total, after the fix</td><td class="r good">' + fmt(tb, 3) + '</td><td class="r good">' + fmt(tt, 3) + '</td></tr></tbody></table></div>' +
          '<p class="tm-fine" style="margin:.5rem 0 0">' + (bad ? 'The list shows one line; the old total still carries both. Amounts in OMR, three decimals.' : 'Without a filter the two totals agree, which is why the standard test cases passed.') + '</p>';
      }
      $$('button', box).forEach(function (b) { b.addEventListener('click', function () { $$('button', box).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(b.getAttribute('data-f')); }); });
      draw('none');
    } },
    { v: 'Fixed · verified', c: 'is-fixed', t: 'The right amount on the wrong profit centre', html: function () {
      return '<p>The Myanmar withholding-tax report shows each payment with its profit centre and joint-venture recovery indicator. It was taking both from the wrong G/L line of the payment instead of the withholding line, so a payment was reported under an indicator it did not belong to.</p>' +
        '<div class="tm-pair"><div class="is-bad"><small>Before</small>Amounts correct. Profit centre and recovery indicator read from another line of the same document.</div><div class="is-good"><small>After</small>Both read from the withholding line of the payment. Verified on five invoices across two profit centres, two indicators and two ventures.</div></div>' +
        '<h4>The part that needed judgement</h4><p>The fix travelled in the same transport (the package that carries a code change into the test system) as a new split-line version of my Thai reconciliation report, and I had already proven two faults in that version. It read the withholding amount from the journal, which had also been my own first advice (see Method), and so dropped the FX adjustment: on one payment 6,620.00 in the withholding table against 6,596.00 on the report, and 16 of 37 adjusted payments differed. It also stamped one withholding code on every row of a payment.</p>' +
        '<p>Importing the transport as it stood would have fixed Myanmar and broken evidence already signed off for Thailand. I listed the test steps at risk and raised the option that was taken: switch the new logic on for the Myanmar output only, and keep the Thai output on the old version until both faults are fixed.</p>' +
        '<h4>Outcome</h4><p>Myanmar fix verified and the step recaptured. For the Thai report I proposed a new amount rule, still being confirmed: amounts from the withholding table, shared out by each split line’s ratio in the journal.</p>';
    } },
    { v: 'My error · retracted', c: 'is-mine', t: 'An empty report that was my own test set-up', html: function () {
      return '<p>Two runs of the Oman report came back empty. I read that as a program fault in the venture selection and said so.</p>' +
        '<h4>What it was</h4><p>Placeholder text was sitting in two selection fields, left over from an earlier saved selection (a variant). The program was doing exactly what it was asked: selecting ventures that do not exist.</p>' +
        '<h4>What I did</h4><p>Withdrew the statement as soon as I saw the cause, and reran with clean fields. The real findings from that investigation survived because they were anchored to documents, not to an impression.</p>' +
        '<h4>What changed</h4><p>Every run now starts from the selection screen: clear the variant, read each field, then execute. The same pattern came back months later, when extra pages in a certificate run turned out to be leftover values in a multiple selection. That time the selection screen was the first place I looked.</p>';
    } }
  ];
  (function () {
    var box = $('#tmCases'); if (!box) return;
    var list = $('.tm-case-tabs', box), panel = $('#tmCasePanel');
    var T = tabs(list, CASES, function (c) { return '<span class="tm-verdict ' + c.c + '">' + esc(c.v) + '</span><b>' + esc(c.t) + '</b>'; }, 'tm-case-tab', function (i, btn, user) {
      var c = CASES[i];
      panel.setAttribute('aria-labelledby', btn.id);
      panel.innerHTML = '<span class="tm-verdict ' + c.c + '">' + esc(c.v) + '</span><h3>' + esc(c.t) + '</h3>' + c.html();
      if (c.after) c.after(panel);
      if (user && w.innerWidth < 900) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    });
    T.btns.forEach(function (b) { b.setAttribute('aria-controls', 'tmCasePanel'); });
    T.select(0);
  })();

  /* ============================================================
     6 · ONE ENGINE
     ============================================================ */
  var OUTS = [
    { k: 'Reconciliation', s: 'PND54 ↔ VAT36', own: 'owned', h: 'Reconciliation report',
      p: 'For each payment to an overseas payee: the withholding tax (PND54) and the self-assessed VAT (PP36) side by side, with profit centre and recovery indicator, so two returns can be tied to one payment. My primary object: I checked its exchange-rate logic against values computed by hand, wrote or ran 17 unit-test cases, logged the bundle-payment finding and proposed the split-line amount rule.' },
    { k: 'WHT report', s: 'all Thai forms', h: 'Withholding tax report',
      p: 'The monthly list behind every Thai withholding return. Not my object, but my month-end scenario runs it for every form and ties it back to the ledger, which is where two display findings came from.' },
    { k: 'Certificate', s: '50 Tawi · form', h: 'Certificate and PND54 form',
      p: 'The certificate handed to the payee. A pop-up asks whether the filing is ordinary or additional. In test, certificates are numbered in a test run without recording the numbers, so the same documents can be printed again.' },
    { k: 'Annual forms', s: 'PND1 Kor · 2 Kor', h: 'Annual summary forms',
      p: 'The year-end summaries for salary and interest withholding. Same read, a different output group and layout.' },
    { k: 'Attachments', s: 'PDF · text files', own: 'owned', h: 'Attachments and e-filing text files',
      p: 'The attachment pages for PND3, 53 and 54 as PDF, and the text files in the format the Revenue Department accepts. Rule confirmed in test: with a profit-centre filter, a matching item appears at its full amount, never prorated. Items remitted through the bank are excluded from the files by design. PND54 has no text file.' },
    { k: 'Myanmar report', s: 'by profit centre', h: 'Myanmar withholding report',
      p: 'The same engine with a Myanmar output group. This is where the wrong-line defect in case file 4 was found, fixed and verified.' },
    { k: 'Myanmar certificate', s: 'per payment', own: 'assigned', h: 'Myanmar withholding certificate',
      p: 'A printed certificate per payment, in company-code or document currency. Assigned to me, with the scope still being confirmed. For a study of a change in currency decimals I traced how this form picks the number of decimals it prints.' }
  ];
  (function () {
    var host = $('#tmEngine'), info = $('#tmEngInfo'), list = $('#tmEngList'); if (!list || !info) return;
    var eng = null, selected = 0;
    var btns = OUTS.map(function (o, i) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'tm-eng-btn'; b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span>' + esc(o.h) + '</span>' + (o.own ? '<span class="tm-own">★ ' + o.own + '</span>' : '');
      b.addEventListener('click', function () { if (eng) eng.select(i); else show(i); });
      list.appendChild(b);
      return b;
    });
    function show(i) {
      selected = i;
      var o = OUTS[i];
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      info.innerHTML = '<h3>' + esc(o.h) + (o.own ? ' <span class="tm-own">★ ' + o.own + '</span>' : '') + '</h3><p>' + esc(o.p) + '</p>';
    }
    show(0);
    mount(host, function () {
      eng = Fig.engine && Fig.engine(host, { outputs:OUTS.map(function (o) { return { k:o.k, s:o.s }; }), input:'Posted lines', inputSub:'read once', selected:selected });
      if (eng) eng.on('select', show);
    });
  })();

  /* ============================================================
     7 · SCENARIO FILTER
     ============================================================ */
  (function () {
    var bar = $('#tmFilter'), items = $$('#tmCat .tm-cat-item'); if (!bar) return;
    var btns = $$('button', bar);
    btns.forEach(function (b) {
      var c = b.getAttribute('data-c'), n = c === 'all' ? items.length : items.filter(function (it) { return it.getAttribute('data-c') === c; }).length;
      b.insertAdjacentHTML('beforeend', ' <span class="tm-n">' + n + '</span>');
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        items.forEach(function (it) { it.hidden = !(c === 'all' || it.getAttribute('data-c') === c); });
      });
    });
  })();

  /* ============================================================
     9 · LIBRARY — mark lessons already opened on this device
     ============================================================ */
  (function () {
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem('ck-visited') || '{}') || {}; } catch (e) {}
    $$('#tmLib a.xt-card').forEach(function (a) {
      var p = (a.getAttribute('href') || '').split('#')[0];
      if (seen[p]) a.classList.add('ckread');
    });
  })();
})();
