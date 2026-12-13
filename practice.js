/* Guided practice alongside SAPKit. All examples and scoring stay in their lesson. */
(() => {
  'use strict';
  const track = 'sap-expert-track.html';
  const verify = 'lesson-validate-tax-posting.html';
  const steps = [
    ['trace', 'Trace the tables', 'lesson-essential-tables.html', 'Linked'],
    ['post', 'Balance the entry', track, 'Balanced'],
    ['review', 'Find the defects', track, 'Verified'],
    ['compare', 'Compare amounts', verify, 'Compared'],
    ['check', 'Check your work', verify, 'Passed']
  ];
  const key = 'ck-invoice-practice-v1';
  const here = location.pathname.split('/').pop();
  const link = ([id,,file]) => (file === here ? '' : file) + '#practice-' + id;
  const home = link(['path', '', track]);
  const one = (el, selector) => el.querySelector(selector);
  const all = (el, selector) => Array.from(el.querySelectorAll(selector));
  const set = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  const button = label => '<button type="button">' + label + '</button>';
  const data = host => JSON.parse(one(host, 'script[type="application/json"]').textContent);
  const status = '<div class="pr-feedback" role="status"></div>';
  let saved = true;
  function read() {
    let raw;
    try { raw = localStorage.getItem(key); } catch { saved = false; }
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length === steps.length &&
          arr.every(n => Number.isInteger(n) && n >= 0 && n <= 3)) return arr;
    } catch { /* Ignore malformed local state. */ }
    return steps.map(() => 0);
  }
  let progress = read(); // 0 new, 1 viewed, 2 attempted, 3 reached this activity's goal
  function update() {
    const root = document.getElementById('practice-path');
    if (!root) return;
    const done = progress.filter(n => n === 3).length;
    const next = progress.findIndex(n => n < 3);
    const cta = one(root, '.pr-resume');
    cta.href = link(steps[next < 0 ? 0 : next]);
    const started = progress.some(n => n >= 2);
    set(cta, next < 0 ? 'Revisit the trace' : (started ? 'Resume · ' : 'Start · ') + steps[next][1]);
    set(one(root, '.pr-count'), done + ' / ' + steps.length + ' complete');
    set(one(root, '.pr-save'), saved
      ? 'Milestones stay in this browser. Exercises reopen from the beginning.'
      : 'Browser storage unavailable. Progress lasts on this page only.');
    all(root, 'ol a').forEach((a, i) => {
      a.dataset.state = progress[i];
      a.classList.toggle('pr-current', i === next);
      set(one(a, 'small'), ['Ready', 'Viewed', 'Attempted', steps[i][3]][progress[i]]);
    });
  }
  function mark(i, state) {
    if (progress[i] >= state) return;
    if (saved) progress = read();
    if (progress[i] >= state) return;
    progress[i] = state;
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { saved = false; }
    update();
  }

  function glyph(i) {
    const strokes = [
      'M4 8V5h8v6H4V8Zm7 8h9v6h-9v-6ZM8 11v8h3M12 8h4a1 1 0 0 1 1 1v7',
      'M5 7h14M12 4v16M7 21h10M5 7l-4 8h8L5 7Zm14 0-4 8h8l-4-8Z',
      'M10 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm6-2 5 5M7 11l2 2 4-4',
      'M3 20h18M5 16v-5h4v5zm10 0V4h4v12zM3 7h7m-2-2 2 2-2 2',
      'M6 5H4v16h16V5h-2M8 3h8v4H8zM8 14l3 3 5-6'
    ];
    return '<svg width="25" height="25" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="' + strokes[i] + '"/></svg>';
  }
  function path(el) {
    el.innerHTML = '<div class="pr-line"><span>Guided practice</span><span class="pr-count"></span></div>' +
      '<div class="pr-lead"><div><h2>Follow an invoice</h2>' +
      '<p>Use separate sample documents to trace a payment, test a posting and review a discrepancy.</p></div>' +
      '<a class="pr-resume"></a></div><ol>' +
      steps.map((s,i) => '<li><a href="' + link(s) + '"><span class="pr-index">0' + (i+1) +
        '</span>' + glyph(i) + '<strong>' + s[1] + '</strong><small></small></a></li>').join('') +
      '</ol><div class="pr-foot"><span class="pr-save"></span>' + button('Clear progress') + '</div>';
    one(el, 'button').addEventListener('click', () => {
      if (!confirm('Clear the five practice milestones in this browser? Your quiz scores will stay saved.')) return;
      try { localStorage.removeItem(key); } catch { saved = false; }
      progress.fill(0);
      update();
    });
    update();
    const refresh = () => { if (saved) progress = read(); update(); };
    window.addEventListener('pageshow', refresh);
    window.addEventListener('storage', e => { if (!e.key || e.key === key) refresh(); });
  }

  function exercise(el, i, title, prompt) {
    el.innerHTML = '<div class="pr-line"><a href="' + home + '">Invoice practice</a>' +
      '<span>0' + (i+1) + ' / 05</span></div><h3>' + title + '</h3><p>' + prompt +
      '</p><div class="pr-body"></div>';
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          observer.disconnect();
          mark(i, 1);
        }
      });
      observer.observe(one(el, 'h3'));
    }
    return one(el, '.pr-body');
  }

  function onward(parent, i) {
    const next = steps[i+1];
    const a = document.createElement('a');
    a.className = 'pr-next';
    a.href = next ? link(next) : home;
    a.textContent = next ? 'Next · ' + next[1] : 'See practice progress';
    a.hidden = true;
    parent.append(a);
    return a;
  }

  function trace(el, i) {
    const graph = el.nextElementSibling;
    const paths = data(graph).paths;
    const index = paths.findIndex(p => p.ids.join('/') === 'BSEG/BSAK/BKPF');
    if (index < 0) return false;
    const route = paths[index];
    const body = exercise(el, i, 'From a vendor line to the payment header',
      'Which table holds the cleared item between these two records?');
    body.innerHTML = '<div class="pr-chain" aria-label="Invoice to payment"><span>BSEG</span>' +
      '<span class="pr-gap">?</span><span>BKPF</span></div><div class="pr-actions">' +
      ['BSET','BSAK','WITH_ITEM'].map(button).join('') + '</div>' + status;
    const next = onward(body, i);
    const reply = one(body, '.pr-feedback');
    const choices = all(body, 'button');
    choices.forEach(b => b.addEventListener('click', () => {
      const ok = b.textContent === route.ids[1];
      choices.forEach(o => o.classList.toggle('pr-correct', ok && o === b));
      mark(i, ok ? 3 : 2);
      one(body, '.pr-chain').classList.toggle('pr-linked', ok);
      one(body, '.pr-gap').textContent = ok ? route.ids[1] : '?';
      reply.textContent = ok ? route.d : 'Try again. Look for the cleared vendor item with the payment number in AUGBL.';
      next.hidden = !ok;
      if (ok) one(graph, '.xf-paths [data-path="' + index + '"]').click();
    }));
  }

  function post(el, i) {
    const journal = document.getElementById('sample-jx');
    const sample = data(journal);
    const body = exercise(el, i, 'Which side takes the next line?',
      'Choose debit or credit. A correct choice posts one line to the sample journal below.');
    body.innerHTML = '<div class="pr-entry"><div class="pr-account"></div><div class="pr-actions">' +
      button('Debit') + button('Credit') + button('Restart entry') + '</div></div>' +
      '<label class="pr-hint"><input type="checkbox" checked>Hide unposted amounts and keys</label>' + status;
    const mask = one(body, 'input');
    const applyMask = () => journal.classList.toggle('pr-mask', mask.checked);
    mask.addEventListener('change',applyMask);
    applyMask();
    const next = onward(body, i);
    const [debit,credit,reset] = all(body, 'button');
    const reply = one(body, '.pr-feedback');
    const step = one(journal, '.jx-next');
    const count = () => all(journal, 'tbody .is-in').length;
    let guided = 0;
    function sync() {
      const row = sample.lines[count()];
      set(one(body, '.pr-account'), row
        ? (count()+1) + ' / ' + sample.lines.length + ' · ' + row.acct + ' · ' +
          window.SAPKit.fmt(row.dr ?? row.cr, sample.dec) + ' ' + sample.cur
        : 'All lines posted');
      debit.disabled = credit.disabled = !row;
      if (!row && guided < sample.lines.length) {
        set(reply, 'Restart the entry to predict all lines with the debit and credit buttons.');
      }
    }
    for (const [control, side] of [[debit,'dr'],[credit,'cr']]) {
      control.addEventListener('click', () => {
        const row = sample.lines[count()];
        if (!row) return;
        mark(i, 2);
        if (row[side] == null) {
          reply.textContent = 'Try the other side. Check the line for ' + row.acct + ' on the sample FB03 screen above.';
          return;
        }
        guided++;
        step.click();
        sync();
        reply.textContent = control.textContent + ' · ' + row.acct + '. ' + (row.note || 'This is the expense in the sample.');
        if (!sample.lines[count()]) {
          if (guided === sample.lines.length && journal.classList.contains('is-bal')) {
            mark(i, 3);
            reply.textContent = sample.done;
            next.hidden = false;
            next.focus({preventScroll:true});
          } else {
            reset.focus({preventScroll:true});
            sync();
          }
        }
      });
    }
    function start() {
      guided = 0;
      next.hidden = true;
      reply.textContent = '';
      sync();
    }
    reset.addEventListener('click', () => { one(journal, '.jx-reset').click(); debit.focus({preventScroll:true}); });
    one(journal, '.jx-reset').addEventListener('click', start);
    // Direct play or reset also moves the journal. Never count those lines as predictions.
    new MutationObserver(sync).observe(one(journal, 'tbody'), {attributes:true, subtree:true, attributeFilter:['class']});
    sync();
  }

  function review(el, i) {
    const figure = document.getElementById('sample-review');
    exercise(el, i, 'Find the two root causes',
      'Compare the scenario with the copy below. Flag the source cells, then submit. Arrow keys move between cells and Space flags one.');
    const actions = document.createElement('div');
    actions.className = 'pr-follow';
    figure.after(actions);
    const next = onward(actions, i);
    figure.addEventListener('click', e => { if (e.target.closest('.sg-rev-reset')) next.hidden = true; });
    figure.addEventListener('sg:review', e => {
      const result = e.detail;
      const ok = result.total > 0 && !result.miss && !result.falses;
      mark(i, ok ? 3 : 2);
      next.hidden = !ok;
    });
  }

  function compare(el, i) {
    const calc = el.nextElementSibling;
    const fields = all(calc,'.xc-in [data-k]');
    const defaults = fields.map(field => field.value);
    const outputs = () => all(calc, '.xc-row b');
    const baseline = outputs().map(cell => cell.textContent);
    const body = exercise(el, i, 'What changes when one input moves?',
      'Try a 50% segment share or switch the sample to USD. Each preset starts from the original example. Changed rows show the original value below the new one.');
    body.innerHTML = '<div class="pr-actions">' + button('50% on SEG-A') + button('USD invoice') +
      button('Restore example') + '</div>' + status;
    const reply = one(body, '.pr-feedback');
    const jump = document.createElement('a');
    jump.className = 'pr-revisit';
    jump.textContent = 'See changed rows';
    jump.hidden = true;
    body.append(jump);
    const next = onward(body, i);
    function compareRows() {
      const cells = outputs();
      const changed = [];
      jump.hidden = true;
      jump.removeAttribute('href');
      mark(i,2);
      if (!baseline.length || cells.length !== baseline.length || cells.some(v => v.textContent === '—')) {
        set(reply,'Complete all fields and check the conversion rate to compare results.');
        next.hidden = true;
        return;
      }
      cells.forEach((cell,n) => {
        if (cell.textContent === baseline[n]) return;
        const prior = document.createElement('small');
        prior.className = 'pr-prior';
        prior.textContent = 'Was ' + baseline[n];
        cell.after(prior);
        if (!changed.length) cell.parentElement.id = 'invoice-difference';
        changed.push(n);
      });
      next.hidden = jump.hidden = !changed.length;
      if (changed.length) jump.href = '#invoice-difference';
      const edited = fields.filter((f,n) => f.value !== defaults[n]);
      if (!edited.length) return set(reply, 'Original example restored.');
      if (!changed.length) return set(reply, 'The displayed results still match the original example.');
      mark(i,3);
      const focus = edited.length === 1 ? edited[0].dataset.k : '';
      const hint = focus === 'share' ? 'Compare the SEG-A and SEG-B rows with the unchanged totals.'
        : focus === 'cur' ? 'Check which currency uses the rate to get the invoice total.' : '';
      set(reply, changed.length + ' of ' + baseline.length + ' results changed. ' + hint);
    }
    calc.addEventListener('input', compareRows);
    calc.addEventListener('change', compareRows);
    all(body,'button').forEach((b,n) => b.addEventListener('click', () => {
      fields.forEach((f,j) => f.value = defaults[j]);
      if (n === 0) one(calc,'[data-k="share"]').value = '50';
      if (n === 1) one(calc,'[data-k="cur"]').value = '1';
      fields[0].dispatchEvent(new Event('input',{bubbles:true}));
    }));
  }

  function check(el,i) {
    let quiz = el.nextElementSibling;
    const topics = ['views','views','views','expected','fields','classify','classify','evidence'];
    const titles = {views:'FB03 views',expected:'Expected values',fields:'Field checks',classify:'Classify a variance',evidence:'Evidence'};
    const count = all(quiz,'.kq-q').length;
    exercise(el, i, 'Make your judgement',
      'Answer all ' + count + ' questions. Review links appear beside missed questions. You need ' +
      quiz.dataset.pass + ' correct answers to pass.');
    const footer = document.createElement('div');
    footer.className = 'pr-follow';
    quiz.after(footer);
    const next = onward(footer,i);
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retake this check';
    retry.hidden = true;
    footer.append(retry);
    // Rebuild just this check with the original question source and the kit's own scoring.
    retry.addEventListener('click', () => {
      const wrapper = document.createElement('div');
      const fresh = quiz.cloneNode(false);
      fresh.append(one(quiz, 'script[type="application/json"]').cloneNode(true));
      wrapper.append(fresh);
      window.SAPKit.mount(wrapper);
      fresh.addEventListener('click', report);
      quiz.replaceWith(fresh);
      quiz = fresh;
      next.hidden = retry.hidden = true;
      one(quiz,'.kq-opt').focus();
    });
    quiz.addEventListener('click', report);
    function report(e) {
      const b = e.target.closest('.kq-opt');
      if (!b) return;
      const question = b.closest('.kq-q');
      const topic = topics[+question.dataset.i];
      if (topic && b.classList.contains('is-wrong') && !one(question, '.pr-revisit')) {
        const a = document.createElement('a');
        a.className = 'pr-revisit';
        a.href = '#' + topic;
        a.textContent = 'Review · ' + titles[topic];
        question.append(a);
      }
      const answered = all(quiz,'.kq-opt.is-right').length;
      const passed = answered === count && count - all(quiz,'.is-wrong').length >= +quiz.dataset.pass;
      mark(i, passed ? 3 : 2);
      retry.hidden = answered !== count;
      next.hidden = !passed;
    }
  }

  function boot() {
    if (!window.SAPKit) return;
    const init = {path,trace,post,review,compare,check};
    for (const el of all(document,'.pr-work')) {
      const id = el.dataset.practice;
      if (init[id](el, steps.findIndex(s => s[0] === id)) !== false) el.hidden = false;
    }
    one(document,'.pr-jump').hidden = false;
    // The initial fragment can be measured while this enhancement is still hidden.
    // Re-align once after fonts settle, unless the reader has already taken control.
    const first = document.getElementById(location.hash.slice(1));
    if (first?.matches('.pr-work') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
      const stop = new AbortController();
      const opts = {once:true, passive:true, signal:stop.signal};
      ['pointerdown','wheel','keydown'].forEach(type => window.addEventListener(type, () => stop.abort(), opts));
      window.addEventListener('load', () => document.fonts.ready.then(() => requestAnimationFrame(() => {
        if (!stop.signal.aborted && location.hash === '#' + first.id) {
          first.scrollIntoView({block:'start', behavior:'instant'});
        }
        stop.abort();
      })), {once:true});
    }
    // Direct same-document URLs bypass SAPKit's click handler. Reserve lazy screen
    // heights before positioning the fragment, just as the kit does on initial load.
    window.addEventListener('hashchange', () => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.matches('.pr-work')) return;
      all(document,'.sg-fig').forEach(fig => {
        if (fig.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) window.SAPKit.mountFig(fig);
      });
      target.scrollIntoView({block:'start', behavior:'instant'});
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
