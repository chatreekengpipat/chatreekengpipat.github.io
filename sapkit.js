/* ============================================================
   sapkit.js · shared behaviour for the SAP story page and the
   Expert Track lessons. Vanilla, no dependencies.

   1. Recreated SAP screens. A screen is described as data
        <figure class="sg-fig"><script type="application/json">{…}</script></figure>
      and drawn here as a WebGUI-style frame with numbered red
      callouts and a legend — the marked-up-capture format of a lab
      manual. Hovering a number lights its legend line and back.
      "Quiz me" hides the marks and asks the visitor to find each one.
   2. Step player  (.sp)   one screen per step, rail + keys + deep links
   3. Self-check   (.kq)   multiple choice with explanations
   Data only: nothing is fetched, nothing leaves the browser.
   ============================================================ */
(function () {
  'use strict';
  if (window.SAPKit) return;
  var d = document;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* escaped text that may keep a few inline tags authors use for emphasis */
  function rich(s) { return esc(s).replace(/&lt;(\/?)(b|i|code|em|strong|br)&gt;/g, '<$1$2>'); }
  function co(n) { return n ? ' data-co="' + esc(n) + '"' : ''; }
  /* cop "r": the number sits at the right edge of its target instead of the top-left corner */
  function dot(n, cop) { return n ? '<span class="sg-n' + (cop === 'r' ? ' is-cop-r' : '') + '" aria-hidden="true">' + esc(n) + '</span>' : ''; }
  /* a planted defect for review mode: bug = why it is wrong, fix = the right value */
  function bug(c) { return !c ? '' : (c.bug ? ' data-bug="' + esc(c.bug) + '"' + (c.fix != null ? ' data-fix="' + esc(c.fix) + '"' : '') : '') + (c.dep && !c.bug ? ' data-dep="1"' : ''); }

  /* ---------------- screen → HTML ---------------- */
  function field(f) {
    if (f.gap) return '<div class="sg-row" aria-hidden="true"></div>';
    if (f.chk != null) return '<div class="sg-row"><span class="sg-l"></span>' + check(f) + '<span></span></div>';
    var cls = 'sg-v' + (f.ro ? ' is-ro' : '') + (f.num ? ' is-num' : '') + (f.f4 ? ' is-f4' : '') + (f.focus ? ' is-focus' : '') + (f.plain ? ' is-plain' : '');
    var w = f.w ? ' style="min-width:' + (+f.w + 1.6) + 'ch"' : '';
    var v = f.v == null ? '' : f.v;
    var v2 = f.v2 != null ? '<span class="' + cls + '"' + w + '>' + esc(f.v2) + '</span>' : '';
    return '<div class="sg-row"' + (f.lw ? ' style="--sg-lw:' + (+f.lw) + 'px"' : '') + '>' +
      '<span class="sg-l' + (f.req ? ' is-req' : '') + '">' + esc(f.l || '') + (f.l ? ':' : '') + '</span>' +
      '<span class="sg-vd"' + co(f.co) + bug(f) + '><span class="' + cls + '"' + w + '>' + esc(v) + '</span>' + v2 +
      (f.d ? '<span class="sg-d' + (f.dm ? ' is-muted' : '') + '">' + esc(f.d) + '</span>' : '') + dot(f.co, f.cop) + '</span></div>';
  }
  function check(c) {
    return '<span class="sg-chk' + (c.radio ? ' is-radio' : '') + (c.on ? ' is-on' : '') + '"' + co(c.co) + bug(c) + '><i></i>' + esc(c.chk) + dot(c.co, c.cop) + '</span>';
  }
  function button(b) {
    if (b === '|') return '<span class="sg-sep"></span>';
    if (typeof b === 'string') b = { t: b };
    return '<span class="sg-tb' + (b.emph ? ' is-emph' : '') + (b.ghost ? ' is-ghost' : '') + '"' + co(b.co) + '>' + (b.ic ? '<i class="sg-ic' + (b.ic === 'o' ? ' is-round' : '') + '"></i>' : '') + esc(b.t || '') + dot(b.co, b.cop) + '</span>';
  }
  function cell(c, col, tag) {
    if (c == null) c = '';
    if (typeof c !== 'object') c = { v: c };
    col = col || {};
    var cls = [];
    if (col.r || c.r) cls.push('is-r');
    if (col.c || c.c) cls.push('is-c');
    if (c.neg) cls.push('is-neg');
    if (c.b) cls.push('is-b');
    if (c.key) cls.push('is-key');
    if (c.dim) cls.push('is-dim');
    if (c['in']) cls.push('is-in');
    return '<' + tag + (cls.length ? ' class="' + cls.join(' ') + '"' : '') + co(c.co) + bug(c) + (c.span ? ' colspan="' + (+c.span) + '"' : '') + '>' + esc(c.v) + dot(c.co, c.cop) + '</' + tag + '>';
  }
  function grid(g) {
    var cols = (g.cols || []).map(function (c) { return typeof c === 'string' ? { t: c } : c; });
    var h = '<div class="sg-gridwrap">';
    if (g.bar) h += '<div class="sg-gridbar">' + g.bar.map(function (b) { return button(b === '' ? { ic: 1, ghost: 1 } : b); }).join('') + '</div>';
    h += '<table class="sg-grid' + (g.plain ? ' is-plain' : '') + (g.dense ? ' is-dense' : '') + '"><thead><tr>' + cols.map(function (c) {
      return '<th' + (c.r ? ' class="is-r"' : c.c ? ' class="is-c"' : '') + co(c.co) + (c.w ? ' style="min-width:' + esc(c.w) + '"' : '') + '>' + esc(c.t) + dot(c.co, c.cop) + '</th>';
    }).join('') + '</tr></thead><tbody>';
    (g.rows || []).forEach(function (r) {
      var cells = Array.isArray(r) ? r : r.c, o = Array.isArray(r) ? {} : r;
      var at = o.cop === 'r' ? cells.length - 1 : 0;   /* the row's number: first cell, or the last with cop "r" */
      h += '<tr' + (o.sel || o.total ? ' class="' + (o.sel ? 'is-sel ' : '') + (o.total ? 'is-total' : '') + '"' : '') + co(o.co) + '>' + cells.map(function (c, i) {
        var out = cell(c, cols[i], 'td');
        if (i === at && o.co) out = out.replace(/<\/td>$/, dot(o.co, o.cop) + '</td>');
        return out;
      }).join('') + '</tr>';
    });
    return h + '</tbody></table></div><div class="sg-over">scroll the grid \u2192</div>';
  }
  function listLine(l) {
    var cls = '', txt = l;
    if (typeof l === 'object') { txt = l.h != null ? l.h : l.t != null ? l.t : l.m != null ? l.m : l.v; cls = l.h != null ? 'h' : l.t != null ? 't' : l.m != null ? 'm' : ''; }
    var out = esc(txt).replace(/\{\{(\w+)\|([^}]*)\}\}/g, function (_, n, t) { return '<mark data-co="' + n + '">' + t + '<span class="sg-n" aria-hidden="true">' + n + '</span></mark>'; });
    return cls ? '<span class="' + cls + '">' + out + '</span>' : out;
  }
  function blocks(list) { return (list || []).map(block).join(''); }
  function block(b) {
    if (b.form) return '<div class="sg-form" style="--sg-cols:' + (b.cols || 1) + (b.lw ? ';--sg-lw:' + (+b.lw) + 'px' : '') + '">' + b.form.map(field).join('') + '</div>';
    if (b.h != null) return '<div class="sg-h">' + esc(b.h) + '</div>';
    if (b.tabs) return '<div class="sg-tabs">' + b.tabs.map(function (t, i) { var n = b.co && b.co[i]; return '<span class="sg-tab' + (i === (b.on || 0) ? ' is-on' : '') + '"' + co(n) + '>' + esc(t) + dot(n, b.cop) + '</span>'; }).join('') + '</div>';
    if (b.grid) return grid(b.grid);
    if (b.tree) return '<div class="sg-tree">' + b.tree.map(function (n) { return '<span class="sg-node' + (n.open ? ' is-open' : '') + (n.leaf ? ' is-leaf' : '') + (n.hot ? ' is-cur' : '') + '" style="--d:' + (n.d || 0) + '"' + co(n.co) + '><i></i>' + esc(n.t) + dot(n.co, n.cop) + '</span>'; }).join('') + '</div>';
    if (b.list) return '<pre class="sg-list">' + b.list.map(listLine).join('\n') + '</pre>';
    if (b.box != null) return '<div class="sg-box"' + co(b.co) + ' style="position:relative">' + (b.box ? '<div class="sg-box-t">' + esc(b.box) + '</div>' : '') + blocks(b.body) + dot(b.co, b.cop) + '</div>';
    if (b.cols && Array.isArray(b.cols)) return '<div class="sg-cols" style="--sg-n:' + b.cols.length + '">' + b.cols.map(function (c) { return '<div style="display:grid;gap:10px;min-width:0;align-content:start">' + blocks(c) + '</div>'; }).join('') + '</div>';
    if (b.text != null) return '<div class="sg-text' + (b.muted ? ' is-muted' : '') + '"' + co(b.co) + ' style="position:relative;width:max-content;max-width:100%">' + esc(b.text) + dot(b.co, b.cop) + '</div>';
    if (b.btns) return '<div class="sg-btns">' + b.btns.map(button).join('') + '</div>';
    if (b.checks) return '<div class="sg-checks" style="--sg-cols:' + (b.cols || 1) + '">' + b.checks.map(check).join('') + '</div>';
    if (b.pop) return '<div class="sg-dim"></div><div class="sg-pop"' + (b.pop.w ? ' style="--sg-pw:' + (+b.pop.w) + 'px"' : '') + co(b.pop.co) + '><div class="sg-pop-h"><span>' + esc(b.pop.title || '') + '</span></div><div class="sg-pop-b">' + blocks(b.pop.body) + '</div>' + (b.pop.btns ? '<div class="sg-pop-f">' + b.pop.btns.map(button).join('') + '</div>' : '') + dot(b.pop.co, b.pop.cop) + '</div>';
    return '';
  }
  function hasPop(list) { return (list || []).some(function (b) { return !!b.pop; }); }

  var STAMP = '<span class="sg-stamp">Recreated screen \u00b7 sample data</span>';
  function screenHTML(s) {
    var st = s.status, h = '';
    if (typeof st === 'string') st = st ? { text: st } : null;
    h += '<div class="sg' + (st === false ? ' no-status' : '') + '" role="img" aria-label="' + esc('Recreated SAP screen: ' + (s.title || '') + (s.tcode ? ' (' + s.tcode + ')' : '')) + '">';
    h += '<div class="sg-shellbar"><span class="sg-back"></span><span class="sg-mark">SAP</span><span class="sg-title">' + esc(s.title || '') + '</span><span class="sg-sys">' + esc(s.sys || 'S4H \u00b7 sample') + '</span></div>';
    if (s.menu) h += '<div class="sg-menu">' + s.menu.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + (s.exit === false ? '' : '<span class="sg-exit">Exit</span>') + '</div>';
    if (s.tools) h += '<div class="sg-tools">' + s.tools.map(button).join('') + '</div>';
    h += '<div class="sg-body' + (s.tight ? ' is-tight' : '') + (hasPop(s.body) ? ' has-pop' : '') + '">' + blocks(s.body) + '</div>';
    if (st !== false) {
      h += '<div class="sg-status' + (st && st.type ? ' is-' + esc(st.type) : '') + '"' + co(st && st.co) + '>';
      if (st && st.text) h += (st.type ? '<span class="sg-msg-ic">' + ({ S: '✓', W: '!', E: '!', I: 'i' }[st.type] || '') + '</span>' : '') + '<span>' + esc(st.text) + '</span>' + (st.link ? '<span class="sg-msg-link">' + esc(st.link) + '</span>' : '') + dot(st.co, st.cop);
      h += STAMP + '</div>';
    } else h += '<div class="sg-foot">' + STAMP + '</div>';
    h += '</div>';
    return h;
  }
  function legendHTML(s) {
    if (!s.callouts || !s.callouts.length) return '';
    return '<ol class="sg-legend">' + s.callouts.map(function (c) {
      return '<li data-for="' + esc(c.n) + '" tabindex="0"><span class="n">' + esc(c.n) + '</span><span class="d"><b>' + rich(c.t || '') + '</b>' + (c.d ? ': ' + rich(c.d) : '') + '</span>' + (c.w ? '<span class="w">' + rich(c.w) + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  /* ---------------- mount + interactions ---------------- */
  function mountFig(fig) {
    if (fig._sg) return;
    var src = fig.querySelector('script[type="application/json"]');
    if (!src) return;
    var s;
    try { s = JSON.parse(src.textContent); } catch (e) { fig.insertAdjacentHTML('beforeend', '<p class="sg-cap">Screen data could not be read.</p>'); return; }
    fig._sg = s;
    var html = screenHTML(s);
    if (s.cap) html += '<figcaption class="sg-cap">' + rich(s.cap) + '</figcaption>';
    var canQuiz = !s.review && s.quiz !== false && s.callouts && s.callouts.length >= 3;
    if (s.review) html += '<div class="sg-rev"><div class="sg-rev-bar"><span class="sg-rev-ask">' + rich(s.review.ask || 'Click every value you would not sign off, then submit your review.') + '</span><span class="sg-rev-n" aria-live="polite"></span><button type="button" class="sg-quizbtn sg-rev-go">Submit review</button><button type="button" class="sg-quizbtn sg-rev-reset" hidden>Try again</button></div><div class="sg-rev-out" aria-live="polite"></div></div>';
    if (canQuiz) html += '<div class="sg-quizbar"><button type="button" class="sg-quizbtn" aria-pressed="false">Quiz me on this screen</button><span class="sg-ask" aria-live="polite"></span><span class="sg-score"></span></div>';
    html += legendHTML(s);
    if (s.tip) html += '<div class="sg-tip">' + rich(s.tip) + '</div>';
    fig.insertAdjacentHTML('beforeend', html);

    var scr = fig.querySelector('.sg'), legend = fig.querySelector('.sg-legend');
    scr.querySelectorAll('.sg-gridwrap').forEach(function (g) {
      function chk() { g.classList.toggle('is-over', g.scrollWidth > g.clientWidth + 4 && g.scrollLeft + g.clientWidth < g.scrollWidth - 4); }
      chk(); g.addEventListener('scroll', chk, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(chk).observe(g);
    });
    function hot(n, on) {
      scr.querySelectorAll('[data-co="' + n + '"]').forEach(function (el) { el.classList.toggle('is-hot', on); });
      if (legend) legend.querySelectorAll('[data-for="' + n + '"]').forEach(function (el) { el.classList.toggle('is-hot', on); });
    }
    if (legend) {
      legend.querySelectorAll('li').forEach(function (li) {
        var n = li.getAttribute('data-for');
        li.addEventListener('mouseenter', function () { hot(n, true); });
        li.addEventListener('mouseleave', function () { hot(n, false); });
        li.addEventListener('focus', function () { hot(n, true); });
        li.addEventListener('blur', function () { hot(n, false); });
      });
      scr.querySelectorAll('[data-co]').forEach(function (el) {
        var n = el.getAttribute('data-co');
        el.addEventListener('mouseenter', function () { if (!scr.classList.contains('is-quiz')) hot(n, true); });
        el.addEventListener('mouseleave', function () { hot(n, false); });
      });
    }
    if (canQuiz) quiz(fig, scr, legend, s);
    if (s.review) review(fig, scr, s);
  }

  function quiz(fig, scr, legend, s) {
    var btn = fig.querySelector('.sg-quizbtn'), ask = fig.querySelector('.sg-ask'), score = fig.querySelector('.sg-score');
    var order = [], at = 0, right = 0, tries = 0, on = false, wait = 0;
    function next() {
      scr.querySelectorAll('.is-right,.is-wrong').forEach(function (e) { e.classList.remove('is-right', 'is-wrong'); });
      if (at >= order.length) {
        ask.innerHTML = 'Done: <b>' + right + ' of ' + order.length + '</b> found on the first click.';
        if (scr.contains(d.activeElement)) try { btn.focus({ preventScroll: true }); } catch (e) {}
        return;
      }
      ask.innerHTML = 'Click: <b>' + rich(order[at].t) + '</b>';
      score.textContent = (at + 1) + ' / ' + order.length;
    }
    /* during the quiz every target is a tab stop and answers to Enter / Space */
    function keys(add) {
      scr.querySelectorAll('[data-co]').forEach(function (x) {
        if (add) { x.tabIndex = 0; if (!/^(TD|TH|TR)$/.test(x.tagName)) x.setAttribute('role', 'button'); }
        else { x.removeAttribute('tabindex'); if (x.getAttribute('role') === 'button') x.removeAttribute('role'); }
      });
      if (add) { scr.setAttribute('role', 'group'); } else scr.setAttribute('role', 'img');
    }
    function stop() {
      clearTimeout(wait); wait = 0;
      if (on) keys(false);
      on = false; scr.classList.remove('is-quiz'); btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Quiz me on this screen';
      ask.textContent = ''; score.textContent = ''; if (legend) legend.hidden = false;
      scr.querySelectorAll('.is-right,.is-wrong').forEach(function (e) { e.classList.remove('is-right', 'is-wrong'); });
    }
    btn.addEventListener('click', function () {
      if (on) { stop(); return; }
      on = true; at = 0; right = 0; tries = 0;
      order = s.callouts.slice().sort(function (a, b) { return (String(a.t).length * 7 + (+a.n || 0) * 13) % 5 - (String(b.t).length * 7 + (+b.n || 0) * 13) % 5; });
      scr.classList.add('is-quiz'); btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Show the answers';
      if (legend) legend.hidden = true;
      keys(true);
      next();
      var f = scr.querySelector('[data-co]'); if (f) try { f.focus({ preventScroll: scr.getBoundingClientRect().top >= 0 }); } catch (e) { f.focus(); }
    });
    scr.addEventListener('keydown', function (e) {
      if (!on || (e.key !== 'Enter' && e.key !== ' ')) return;
      var k = e.target.closest && e.target.closest('[data-co]');
      if (k && scr.contains(k)) { e.preventDefault(); k.click(); }
    });
    scr.addEventListener('click', function (e) {
      if (!on || wait || at >= order.length) return;     /* a second click before the next prompt is not an answer */
      var want = String(order[at].n);
      var el = e.target.closest('[data-co="' + want + '"]') || e.target.closest('[data-co]');   /* inside the asked row or box counts */
      if (!el || !scr.contains(el)) return;
      if (el.getAttribute('data-co') === want) {
        if (!tries) right++;
        tries = 0;
        scr.querySelectorAll('[data-co="' + want + '"]').forEach(function (x) { x.classList.add('is-right'); });
        at++;
        wait = setTimeout(function () { wait = 0; next(); }, 520);
      } else {
        tries++;
        el.classList.remove('is-wrong'); void el.offsetWidth; el.classList.add('is-wrong');
      }
    });
  }

  /* ---------------- step player ---------------- */
  function mountPlayer(sp) {
    if (sp._sp) return; sp._sp = true;
    var steps = [].slice.call(sp.querySelectorAll('.sp-step'));
    if (steps.length < 2) return;
    var stage = sp.querySelector('.sp-stage');
    if (!stage) return;
    var rail = d.createElement('div');   /* not <nav>: the site styles every nav as the fixed top bar */
    rail.className = 'sp-rail'; rail.setAttribute('role', 'navigation'); rail.setAttribute('aria-label', sp.getAttribute('data-label') || 'Steps');
    rail.innerHTML = '<div class="sp-rail-t">' + esc(sp.getAttribute('data-label') || 'Steps') + '</div>' + steps.map(function (st, i) {
      return '<button type="button" class="sp-go" data-i="' + i + '"><span class="k">' + esc(st.getAttribute('data-k') || (i + 1)) + '</span><span class="t">' + esc(st.getAttribute('data-t') || (st.querySelector('.sp-title') || {}).textContent || '') + '</span></button>';
    }).join('');
    sp.insertBefore(rail, stage);
    var nextL = sp.getAttribute('data-next') || 'Next step', allL = sp.getAttribute('data-all') || 'Show all steps';
    var nav = d.createElement('div');
    nav.className = 'sp-nav';
    nav.innerHTML = '<button type="button" class="sp-btn" data-go="-1">← Back</button><span class="sp-count"></span><button type="button" class="sp-btn is-primary" data-go="1">' + esc(nextL) + ' →</button><button type="button" class="sp-btn sp-all" aria-pressed="false">' + esc(allL) + '</button><span class="sp-live" aria-live="polite"></span>';
    var bar = d.createElement('div'); bar.className = 'sp-bar'; bar.innerHTML = '<i></i>';
    stage.insertBefore(bar, stage.firstChild);
    stage.appendChild(nav);
    var cur = 0, all = false, live = nav.querySelector('.sp-live');
    function show(i, focus) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (st, k) { st.classList.toggle('is-cur', k === cur); });
      rail.querySelectorAll('.sp-go').forEach(function (b, k) {
        if (k === cur) { b.setAttribute('aria-current', 'step'); b.classList.add('is-seen'); if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft += b.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - b.offsetWidth) / 2; }
        else b.removeAttribute('aria-current');
      });
      /* aria-disabled, not disabled: the button keeps keyboard focus at the first and last step */
      nav.querySelector('[data-go="-1"]').setAttribute('aria-disabled', String(cur === 0));
      nav.querySelector('[data-go="1"]').setAttribute('aria-disabled', String(cur === steps.length - 1));
      nav.querySelector('.sp-count').textContent = (cur + 1) + ' / ' + steps.length;
      if (focus) live.textContent = 'Step ' + (cur + 1) + ' of ' + steps.length + ': ' + (rail.querySelectorAll('.sp-go .t')[cur] || {}).textContent;
      bar.firstChild.style.width = ((cur + 1) / steps.length * 100) + '%';
      steps[cur].querySelectorAll('.sg-fig').forEach(mountFig);
      if (focus) {
        var top = sp.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.6) { prepTo(sp); sp.scrollIntoView({ behavior: 'auto', block: 'start' }); }
        if (steps[cur].id && history.replaceState) history.replaceState(null, '', '#' + steps[cur].id);
      }
    }
    sp.classList.add('is-on');
    rail.addEventListener('click', function (e) { var b = e.target.closest('.sp-go'); if (b) { if (all) { steps[+b.getAttribute('data-i')].scrollIntoView({ block: 'start' }); } else show(+b.getAttribute('data-i'), true); } });
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) { if (!all && b.getAttribute('aria-disabled') !== 'true') show(cur + (+b.getAttribute('data-go')), true); return; }
      if (e.target.closest('.sp-all')) {
        all = !all; sp.classList.toggle('is-on', !all);
        e.target.closest('.sp-all').setAttribute('aria-pressed', String(all));
        e.target.closest('.sp-all').textContent = all ? 'One at a time' : allL;
        nav.querySelectorAll('[data-go], .sp-count').forEach(function (x) { x.style.display = all ? 'none' : ''; });
        if (all) steps.forEach(function (st) { st.querySelectorAll('.sg-fig').forEach(mountFig); });
        else if (sp.getBoundingClientRect().top < 0) sp.scrollIntoView({ block: 'start' });
      }
    });
    sp.addEventListener('keydown', function (e) {
      if (all || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input,textarea,select,.sg')) return;   /* .sg: review cells and quiz targets */
      var t = e.target;      /* a focused grid or table that scrolls sideways keeps its arrow keys */
      if (t !== sp && t.scrollWidth > t.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(t).overflowX)) return;
      var to = e.key === 'ArrowRight' ? cur + 1 : e.key === 'ArrowLeft' ? cur - 1 : -1;
      if (to < 0 && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      if (to >= 0 && to < steps.length) show(to, true);
    });
    /* the step that holds the #id in the URL: the step itself or anything inside it */
    function hit(st) { var t = null; try { t = location.hash.length > 1 && d.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {} return t && st.contains(t) ? t : null; }
    var start = 0;
    steps.forEach(function (st, k) { if (hit(st)) start = k; });
    show(start, false);
    window.addEventListener('hashchange', function () {
      steps.forEach(function (st, k) { var t = hit(st); if (t) { show(k, true); if (t !== st) { prepTo(t); t.scrollIntoView({ block: 'start' }); } } });
    });
  }

  /* ---------------- self-check quiz ---------------- */
  function mountQuiz(kq) {
    if (kq._kq) return; kq._kq = true;
    var src = kq.querySelector('script[type="application/json"]'); if (!src) return;
    var qs; try { qs = JSON.parse(src.textContent); } catch (e) { return; }
    var done = 0, right = 0;
    var h = qs.map(function (q, i) {
      return '<div class="kq-q" data-i="' + i + '"><h4>' + rich(q.q) + '</h4><div class="kq-opts">' + q.a.map(function (a, k) { return '<button type="button" class="kq-opt" data-k="' + k + '">' + rich(a) + '</button>'; }).join('') + '</div><div class="kq-why" hidden>' + rich(q.why || '') + '</div></div>';
    }).join('') + '<div class="kq-live" aria-live="polite"></div><div class="kq-score" aria-live="polite">Answer the ' + qs.length + ' questions; the score appears here.</div>';
    kq.insertAdjacentHTML('beforeend', h);
    var score = kq.querySelector('.kq-score'), live = kq.querySelector('.kq-live');
    kq.addEventListener('click', function (e) {
      var b = e.target.closest('.kq-opt'); if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      var box = b.closest('.kq-q'), q = qs[+box.getAttribute('data-i')], k = +b.getAttribute('data-k');
      /* aria-disabled keeps focus on the chosen answer; the marks say in words what the colours say */
      var okText = box.querySelectorAll('.kq-opt')[q.ok].textContent;
      box.querySelectorAll('.kq-opt').forEach(function (o, n) {
        o.setAttribute('aria-disabled', 'true');
        if (n === q.ok) { o.classList.add('is-right'); o.insertAdjacentHTML('beforeend', '<span class="kq-mark">\u2713 ' + (n === k ? 'Your answer · correct' : 'Correct answer') + '</span>'); }
        else if (n === k) o.insertAdjacentHTML('beforeend', '<span class="kq-mark">\u2717 Your answer</span>');
      });
      if (k !== q.ok) b.classList.add('is-wrong'); else right++;
      done++;
      var why = box.querySelector('.kq-why'); if (why.textContent) why.hidden = false;
      live.textContent = (k === q.ok ? 'Correct. ' : 'Not this one. The answer is: ' + okText + '. ') + why.textContent;
      var pass = +kq.getAttribute('data-pass') || 0;
      score.textContent = done < qs.length ? right + ' right so far · ' + (qs.length - done) + ' to go' : 'Score: ' + right + ' / ' + qs.length + (pass ? (right >= pass ? '. Pass (bar: ' + pass + ')' : '. Below the bar of ' + pass + ': read the lesson again') : '');
    });
  }


  /* ---------------- review mode: find the planted defects ---------------- */
  /* the value a flagged cell shows: its boxes joined by a space, without the description */
  function revLabel(c) {
    var vs = c.querySelectorAll('.sg-v');
    var t = vs.length ? [].map.call(vs, function (x) { return x.textContent.trim(); }).filter(Boolean).join(' ') : c.textContent.trim();
    if (c.classList.contains('sg-chk')) t = (c.classList.contains('is-on') ? '\u2611 ' : '\u2610 ') + t;
    return t || '(blank)';
  }
  function review(fig, scr, s) {
    var box = fig.querySelector('.sg-rev'), out = box.querySelector('.sg-rev-out'), nEl = box.querySelector('.sg-rev-n');
    var go = box.querySelector('.sg-rev-go'), again = box.querySelector('.sg-rev-reset'), done = false;
    var cells = [].slice.call(scr.querySelectorAll('.sg-grid tbody td, .sg-vd, .sg-chk'));
    scr.classList.add('is-review');
    scr.setAttribute('role', 'group');   /* not img: its cells are buttons */
    scr.setAttribute('aria-label', scr.getAttribute('aria-label') + '. Review: arrow keys move between values, Enter or Space flags one.');
    /* one tab stop per screen; the arrow keys move between the values */
    cells.forEach(function (c, i) {
      c.classList.add('sg-flaggable'); c.tabIndex = i ? -1 : 0; c.setAttribute('role', 'button'); c.setAttribute('aria-pressed', 'false');
    });
    function rove(c, foc) { cells.forEach(function (x) { x.tabIndex = x === c ? 0 : -1; }); if (foc) c.focus(); }
    function count() { var n = scr.querySelectorAll('.is-flag').length; nEl.textContent = n ? n + ' flagged' : ''; }
    function toggle(c) {
      if (done || !c.classList.contains('sg-flaggable')) return;
      var on = c.classList.toggle('is-flag'); c.setAttribute('aria-pressed', on ? 'true' : 'false'); count();
    }
    scr.addEventListener('click', function (e) { var c = e.target.closest('.sg-flaggable'); if (c) { rove(c); toggle(c); } });
    scr.addEventListener('keydown', function (e) {
      var c = e.target.closest('.sg-flaggable'); if (!c) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(c); return; }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var i = cells.indexOf(c), t = null;
      if (e.key === 'ArrowRight') t = cells[i + 1];
      else if (e.key === 'ArrowLeft') t = cells[i - 1];
      else if (e.key === 'Home') t = cells[0];
      else if (e.key === 'End') t = cells[cells.length - 1];
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var dn = e.key === 'ArrowDown';
        if (c.tagName === 'TD') { var r = c.parentNode[dn ? 'nextElementSibling' : 'previousElementSibling']; t = r && r.cells[c.cellIndex]; }
        if (!t || cells.indexOf(t) < 0) t = cells[i + (dn ? 1 : -1)];
      } else return;
      e.preventDefault(); e.stopPropagation();
      if (t && cells.indexOf(t) >= 0) rove(t, true);
    });
    go.addEventListener('click', function () {
      if (done) return;
      done = true; scr.classList.add('is-reviewed');
      var hits = 0, miss = 0, fa = 0, deps = 0, lines = [];
      cells.forEach(function (c) {
        var b = c.getAttribute('data-bug'), f = c.classList.contains('is-flag');
        if (b && f) { hits++; c.classList.add('is-hit'); }
        else if (b) { miss++; c.classList.add('is-miss'); }
        else if (c.hasAttribute('data-dep')) { c.classList.add('is-dep'); if (f) deps++; }
        else if (f) { fa++; c.classList.add('is-false'); }
        if (b) lines.push('<li class="' + (f ? 'is-hit' : 'is-miss') + '"><b>' + esc(revLabel(c)) + '</b> ' + rich(b) + (c.getAttribute('data-fix') ? ' <span class="sg-rev-fix">Expected: ' + esc(c.getAttribute('data-fix')) + '</span>' : '') + '</li>');
      });
      var total = hits + miss, h;
      if (!total) h = '<p class="sg-rev-verdict ' + (fa ? 'is-warn' : 'is-ok') + '">' + (fa ? 'This document was clean. ' + fa + ' value' + (fa > 1 ? 's were' : ' was') + ' flagged that would have passed.' : 'Correct: nothing to flag. This document passes.') + '</p>' + (s.review.clean ? '<p class="sg-rev-note">' + rich(s.review.clean) + '</p>' : '');
      else h = '<p class="sg-rev-verdict ' + (miss || fa ? 'is-warn' : 'is-ok') + '">' + hits + ' of ' + total + ' ' + esc(total > 1 ? (s.review.nouns || (s.review.noun ? s.review.noun + 's' : 'defects')) : (s.review.noun || 'defect')) + ' found' + (fa ? ' · ' + fa + ' false alarm' + (fa > 1 ? 's' : '') : '') + '</p><ul class="sg-rev-list">' + lines.join('') + '</ul>' + (scr.querySelector('.is-dep') ? '<p class="sg-rev-dep">Values with a dashed outline only repeat or follow from a defect above (the same amount in another currency column, a total built from it). Flagging them is not scored either way.</p>' : '') + (s.review.note ? '<p class="sg-rev-note">' + rich(s.review.note) + '</p>' : '');
      out.innerHTML = h;
      again.hidden = false; if (box.contains(d.activeElement) || d.activeElement === d.body) again.focus(); go.hidden = true; nEl.textContent = '';
      try { fig.dispatchEvent(new CustomEvent('sg:review', { bubbles: true, detail: { hits: hits, miss: miss, falses: fa, deps: deps, total: total } })); } catch (e) {}
    });
    again.addEventListener('click', function () {
      done = false; scr.classList.remove('is-reviewed');
      cells.forEach(function (c) { c.classList.remove('is-flag', 'is-hit', 'is-miss', 'is-false', 'is-dep'); c.setAttribute('aria-pressed', 'false'); });
      out.innerHTML = ''; go.hidden = false; if (box.contains(d.activeElement) || d.activeElement === d.body) go.focus(); again.hidden = true; count();
    });
  }

  /* ---------------- journal on a beam balance ---------------- */
  function fmt(n, dec) {
    n = Number(n); if (!isFinite(n)) return '\u2014';
    var t = n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return /^-[0.,]+$/.test(t) ? t.slice(1) : t;    /* never -0.00 */
  }
  function mountJournal(jx) {
    if (jx._jx) return;
    var src = jx.querySelector('script[type="application/json"]'); if (!src) return;
    var J; try { J = JSON.parse(src.textContent); } catch (e) { return; }
    jx._jx = J;
    var dec = J.dec == null ? 2 : J.dec, cur = J.cur || '', lines = J.lines || [], shown = 0, timer = 0;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var max = 0; lines.forEach(function (l) { max = Math.max(max, l.dr || 0, l.cr || 0); });
    var h = '<div class="jx-top"><div class="jx-title">' + rich(J.title || 'Journal entry') + '</div><div class="jx-ctl"><button type="button" class="sg-quizbtn jx-next">Post next line</button><button type="button" class="sg-quizbtn jx-all">Post all</button><button type="button" class="sg-quizbtn jx-reset">Reset</button></div></div>' +
      '<div class="jx-body"><svg class="jx-beam" viewBox="0 0 320 170" role="img" aria-label="Balance of debits and credits"><line class="jx-floor" x1="96" y1="160" x2="224" y2="160"/><path class="jx-post" d="M160 160V52"/><path class="jx-foot" d="M132 160l28-22 28 22z"/><g class="jx-arm"><line x1="40" y1="52" x2="280" y2="52"/><circle cx="160" cy="52" r="5"/><g class="jx-pan jx-pan-l"><line x1="40" y1="52" x2="40" y2="92"/><path d="M12 92h56l-8 12H20z"/><rect class="jx-load jx-load-l" x="20" y="92" width="40" height="0"/></g><g class="jx-pan jx-pan-r"><line x1="280" y1="52" x2="280" y2="92"/><path d="M252 92h56l-8 12h-40z"/><rect class="jx-load jx-load-r" x="260" y="92" width="40" height="0"/></g></g><text class="jx-lab" x="40" y="24" text-anchor="middle">Debit</text><text class="jx-lab" x="280" y="24" text-anchor="middle">Credit</text><text class="jx-sum jx-sum-l" x="40" y="40" text-anchor="middle">0.00</text><text class="jx-sum jx-sum-r" x="280" y="40" text-anchor="middle">0.00</text></svg>' +
      '<div class="jx-tablewrap"><table class="jx-table"><thead><tr><th>PK</th><th>Account</th>' + (J.tx === false ? '' : '<th>Tx</th>') + '<th class="n">Debit</th><th class="n">Credit</th></tr></thead><tbody>' +
      lines.map(function (l) { return '<tr class="' + (l.cr ? 'cr' : 'dr') + '"><td class="pk">' + esc(l.pk || '') + '</td><td>' + esc(l.acct || '') + (l.note ? '<small>' + rich(l.note) + '</small>' : '') + '</td>' + (J.tx === false ? '' : '<td class="pk">' + esc(l.tx || '') + '</td>') + '<td class="n">' + (l.dr ? fmt(l.dr, dec) : '') + '</td><td class="n">' + (l.cr ? fmt(l.cr, dec) : '') + '</td></tr>'; }).join('') +
      '</tbody></table></div></div><div class="jx-state" aria-live="polite"></div>' + (J.note ? '<p class="jx-note">' + rich(J.note) + '</p>' : '');
    jx.insertAdjacentHTML('beforeend', h);
    var arm = jx.querySelector('.jx-arm'), pl = jx.querySelector('.jx-pan-l'), prr = jx.querySelector('.jx-pan-r'), rows = jx.querySelectorAll('tbody tr');
    var sl = jx.querySelector('.jx-sum-l'), sr = jx.querySelector('.jx-sum-r'), ll = jx.querySelector('.jx-load-l'), lr = jx.querySelector('.jx-load-r'), state = jx.querySelector('.jx-state');
    var ang = { x: 0, v: 0 }, target = 0, raf = 0, last = 0;
    function pose() {
      var a = ang.x;
      arm.setAttribute('transform', 'rotate(' + a.toFixed(2) + ' 160 52)');
      pl.setAttribute('transform', 'rotate(' + (-a).toFixed(2) + ' 40 52)');
      prr.setAttribute('transform', 'rotate(' + (-a).toFixed(2) + ' 280 52)');
    }
    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      var acc = (target - ang.x) * 38 - ang.v * 4.2;
      ang.v += acc * dt; ang.x += ang.v * dt; pose();
      if (Math.abs(ang.v) > 0.02 || Math.abs(target - ang.x) > 0.02) raf = requestAnimationFrame(tick); else { ang.x = target; pose(); last = 0; }
    }
    function paint() {
      var dr = 0, cr = 0;
      rows.forEach(function (r, i) { r.classList.toggle('is-in', i < shown); if (i < shown) { dr += lines[i].dr || 0; cr += lines[i].cr || 0; } });
      sl.textContent = fmt(dr, dec); sr.textContent = fmt(cr, dec);
      var tot = Math.max(dr, cr, 1), hL = Math.round(34 * dr / tot), hR = Math.round(34 * cr / tot);
      ll.setAttribute('height', hL); ll.setAttribute('y', 92 - hL); lr.setAttribute('height', hR); lr.setAttribute('y', 92 - hR);
      var diff = dr - cr, bal = Math.abs(diff) < 0.005;
      target = bal ? 0 : Math.max(-13, Math.min(13, -(diff / tot) * 16));
      if (reduce) { ang.x = target; pose(); } else if (!raf) raf = requestAnimationFrame(tick);
      jx.classList.toggle('is-bal', bal && shown > 0); jx.classList.toggle('is-off', !bal);
      state.innerHTML = !shown ? 'Nothing posted yet.' : bal ? '<b>Σ debit = Σ credit.</b> ' + (shown === lines.length ? rich(J.done || 'The document balances and can be posted.') : 'Balanced so far.') : 'Out of balance by <b>' + fmt(Math.abs(diff), dec) + (cur ? ' ' + esc(cur) : '') + '</b> on the ' + (diff > 0 ? 'debit' : 'credit') + ' side. SAP will not post this document.';
      jx.querySelector('.jx-next').disabled = shown >= lines.length; jx.querySelector('.jx-all').disabled = shown >= lines.length;
    }
    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    jx.querySelector('.jx-next').addEventListener('click', function () { stop(); if (shown < lines.length) { shown++; paint(); } });
    jx.querySelector('.jx-all').addEventListener('click', function () {
      stop();
      if (reduce) { shown = lines.length; paint(); return; }
      timer = setInterval(function () { if (shown >= lines.length) return stop(); shown++; paint(); }, 620);
    });
    jx.querySelector('.jx-reset').addEventListener('click', function () { stop(); shown = 0; paint(); });
    shown = J.start == null ? 0 : J.start; paint();
  }

  /* ---------------- scroll-driven stage ---------------- */
  function mountScrolly(sx) {
    if (sx._sx) return; sx._sx = 1;
    var steps = [].slice.call(sx.querySelectorAll('.sx-step')), cur = -1;
    if (!steps.length) return;
    function set(i) {
      if (i === cur) return; cur = i;
      steps.forEach(function (st, k) { st.classList.toggle('is-cur', k === i); });
      try { sx.dispatchEvent(new CustomEvent('sx:step', { detail: { i: i, el: steps[i] } })); } catch (e) {}
    }
    var tick = 0;
    function measure() {
      tick = 0;
      var mid = window.innerHeight * (window.innerWidth < 900 ? 0.72 : 0.5), best = 0, bd = 1e9;
      steps.forEach(function (st, k) { var r = st.getBoundingClientRect(), c = r.top + r.height / 2, dd = Math.abs(c - mid); if (dd < bd) { bd = dd; best = k; } });
      var r0 = sx.getBoundingClientRect();
      if (r0.bottom < 0 || r0.top > window.innerHeight) return;
      set(best);
    }
    function req() { if (!tick) tick = requestAnimationFrame(measure); }
    window.addEventListener('scroll', req, { passive: true }); window.addEventListener('resize', req);
    sx.classList.add('is-live'); measure();
    /* page scripts that listen for sx:step may load after this one: announce the step again once they have */
    function again() { var c = cur; if (c >= 0) { cur = -1; set(c); } }
    if (d.readyState === 'complete') setTimeout(again, 0); else d.addEventListener('DOMContentLoaded', again);
    sx._go = function (i) { var st = steps[i], rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (st) st.scrollIntoView({ block: 'center', behavior: rm ? 'auto' : 'smooth' }); };
  }

  /* ---------------- one-shot reveal ---------------- */
  function mountReveal(root) {
    var els = [].slice.call(root.querySelectorAll('[data-rv]'));
    if (!els.length) return;
    if (!window.IntersectionObserver || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    d.documentElement.classList.add('sk-rv');
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    els.forEach(function (e) { io.observe(e); });
    // never leave content hidden if the observer misbehaves
    setTimeout(function () { els.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < window.innerHeight) e.classList.add('is-in'); }); }, 1800);
  }


  /* ---------------- declarative 3D figure + side panel (.xf) ----------------
     <div class="xf" data-fig="document|engine|graph"><script type="application/json">{…}</script></div>
     The JSON carries the figure options plus "info" (what to show for each
     item) and, for a graph, "paths" (named join paths to trace). Without
     WebGL the panel and its buttons still work. */
  function infoHTML(o) {
    if (!o) return '';
    return (o.h ? '<h3>' + rich(o.h) + '</h3>' : '') + (o.sub ? '<div class="sub">' + rich(o.sub) + '</div>' : '') +
      (o.f && o.f.length ? '<table class="xf-fields"><tbody>' + o.f.map(function (r) { return '<tr><td>' + rich(r[0]) + '</td><td>' + rich(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      (o.p ? '<p>' + rich(o.p) + '</p>' : '') + (o.more ? '<p><a class="xf-more" href="' + esc(o.more.href) + '">' + rich(o.more.t) + ' →</a></p>' : '');
  }
// The chip panel, spatial view and text view all share the lesson's JSON.
  function graphControls(xf, host, side, C, getFigure, pick) {
    const { element, button, expand } = window.GraphUI;
    const bar = element('div', 'gr-bar');
    const stage = element('div', 'gr-stage');
    const list = element('div', 'gr-list');
    const current = element('div', 'gr-status gr-current');
    current.textContent = C.nodes.length + ' nodes · ' + C.links.length + ' connections';
    const search = element('input', 'gr-search');
    const status = element('span', 'gr-status');
    const index = new Map(C.nodes.map(n => [n.id, n]));
    const label = id => {
      const item = index.get(id);
      return item.chip && item.chip !== id ? item.chip + ' · ' + id : id;
    };
    const title = C.label || 'Graph';
    xf.setAttribute('role', 'group');
    xf.setAttribute('aria-label', title);
    search.type = 'search';
    search.placeholder = 'Find a node or connection';
    search.setAttribute('aria-label', search.placeholder);
    status.setAttribute('role', 'status');
    const mapButton = button('Map', () => choose(false));
    const listButton = button('List', () => choose(true));
    const reset = button('Reset', () => {
      search.value = '';
      filter();
      if (getFigure()) getFigure().reset();
      else pick(null);
      setPan(false);
    });
    bar.append(mapButton, listButton, reset, expand(xf, title));
    stage.append(host, list, current);
    xf.prepend(bar, stage);
    const zoom = element('div', 'gr-bar gr-zoom');
    const pan = button('Pan', () => setPan(pan.getAttribute('aria-pressed') !== 'true'));
    function setPan(on) {
      if (getFigure()) getFigure().view.panning = on;
      pan.setAttribute('aria-pressed', String(on));
    }
    setPan(false);
    zoom.append(button('−', () => getFigure()?.view.zoom(1.25), 'Zoom out'),
      button('Fit', () => getFigure()?.fit(), 'Fit current selection'),
      button('+', () => getFigure()?.view.zoom(0.8), 'Zoom in'), pan);
    stage.append(zoom);
    list.append(search);
    const rows = [];
    function section(name) {
      const part = element('details', 'gr-branch');
      const head = element('summary', '', name);
      const ol = element('ol');
      part.open = true;
      part.append(head, ol);
      list.append(part);
      return ol;
    }
    const nodeList = section('Nodes · ' + C.nodes.length);
    const relations = section('Connections · ' + C.links.length);
    const groups = new Map(C.groups.map(g => [g.id, g.label]));
    function control(id) {
      const b = button(label(id), () => pick(id));
      b.dataset.node = id;
      b.setAttribute('aria-pressed', 'false');
      return b;
    }
    C.nodes.forEach(n => {
      const row = element('li');
      row.append(control(n.id), element('span', '', [groups.get(n.group), n.s].filter(Boolean).join(' · ')));
      nodeList.append(row);
      rows.push(row);
    });
    C.links.forEach(([from, to]) => {
      const row = element('li', 'gr-link');
      row.append(control(from), element('span', '', '→'), control(to));
      relations.append(row);
      rows.push(row);
    });
    function filter() {
      const term = search.value.trim().toLowerCase();
      let count = 0;
      for (const row of rows) {
        row.hidden = !!term && !row.textContent.toLowerCase().includes(term);
        if (!row.hidden) count++;
      }
      if (term) list.querySelectorAll('details').forEach(part => { part.open = true; });
      status.textContent = term ? count + ' matches' : C.nodes.length + ' nodes · ' + C.links.length + ' connections';
    }
    function choose(inList) {
      host.hidden = inList;
      list.hidden = !inList;
      zoom.hidden = inList;
      mapButton.setAttribute('aria-pressed', String(!inList));
      listButton.setAttribute('aria-pressed', String(inList));
    }
    search.addEventListener('input', filter);
    list.prepend(status);
    const detail = side.querySelector('.xf-panel');
    side.prepend(detail);
    choose(false);
    filter();
    return function (ids) {
      list.querySelectorAll('[data-node]').forEach(b => {
        b.setAttribute('aria-pressed', String(ids.includes(b.dataset.node)));
      });
      list.querySelectorAll('.gr-link').forEach(row => {
        row.classList.toggle('gr-related', !!row.querySelector('[aria-pressed="true"]'));
      });
      current.textContent = ids.length ? ids.map(label).join(' → ') : C.nodes.length + ' nodes · ' + C.links.length + ' connections';
      detail.scrollTop = 0;
    };
  }

  function mountXFig(xf) {
    if (xf._xf) return;
    var src = xf.querySelector('script[type="application/json"]'); if (!src) return;
    var C; try { C = JSON.parse(src.textContent); } catch (e) { return; }
    xf._xf = C;
    var kind = xf.getAttribute('data-fig'), F = window.SAPFig || {}, info = C.info || {};
    var host = d.createElement('div');
    host.className = 's3d-host xf-host'; host.setAttribute('role', 'group'); host.setAttribute('aria-label', C.label || 'Interactive figure');
    host.innerHTML = '<div class="s3d-fallback">' + rich(C.fallback || C.label || '') + '</div>';
    var side = d.createElement('div'); side.className = 'xf-side';
    var items = kind === 'document' ? (C.layers || [{ id: 'BKPF' }, { id: 'BSEG' }, { id: 'BSET' }, { id: 'WITH_ITEM' }, { id: 'ACDOCA' }]).map(function (L) { return { id: L.id, t: L.id }; })
      : kind === 'engine' ? (C.outputs || []).map(function (o, i) { return { id: i, t: o.h || o.k, key: o.k }; })
      : (C.nodes || []).filter(function (n) { return !n.small || info[n.id]; }).map(function (n) { return { id: n.id, t: n.chip || n.id }; });
    var h = '';
    if (kind === 'document' && C.explode !== false) h += '<label class="xf-range"><span>stacked</span><input type="range" min="0" max="100" value="100" aria-label="Pull the layers apart"><span>exploded</span></label>';
    if (C.paths && C.paths.length) h += '<div class="xf-paths" role="group" aria-label="Trace a path"><span class="xf-k">Trace</span>' + C.paths.map(function (p2, i) { return '<button type="button" class="xf-chip" data-path="' + i + '" aria-pressed="false">' + rich(p2.t) + '</button>'; }).join('') + '</div>';
    h += '<div class="xf-items' + (kind === 'engine' ? ' is-list' : '') + '" role="group" aria-label="' + esc(C.itemsLabel || 'Choose an item') + '">' + items.map(function (it, i) { return '<button type="button" class="xf-chip" data-i="' + i + '" aria-pressed="false">' + rich(it.t) + '</button>'; }).join('') + '</div>';
    h += '<div class="xf-panel" aria-live="polite"></div>';
    side.innerHTML = h;
    xf.appendChild(host); xf.appendChild(side);
    var panel = side.querySelector('.xf-panel'), chips = [].slice.call(side.querySelectorAll('.xf-items .xf-chip')), pchips = [].slice.call(side.querySelectorAll('.xf-paths .xf-chip'));
    var homeHTML = infoHTML(C.home || { h: 'Pick one', p: 'Use the buttons, or click the figure.' });
    var sync = kind === 'graph' && window.GraphUI ? graphControls(xf, host, side, C, function () { return fig; }, pick) : null;
    function show(id) {
      if (sync) sync(id == null ? [] : [id]);
      var idx = -1; items.forEach(function (it, i) { if (it.id === id) idx = i; });
      chips.forEach(function (c, i) { c.setAttribute('aria-pressed', i === idx ? 'true' : 'false'); });
      pchips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      var o = idx < 0 ? null : (info[items[idx].id] || info[items[idx].key] || info[items[idx].t]);
      panel.innerHTML = o ? infoHTML(o) : homeHTML;
    }
    var fig = null;
    function build() {
      if (fig || !F[kind]) return;
      var opt = {}; for (var k in C) if (k !== 'info' && k !== 'paths' && k !== 'home') opt[k] = C[k];
      if (kind === 'engine') opt.outputs = (C.outputs || []).map(function (o) { return { k: o.k, s: o.s }; });
      if (kind === 'document') opt.explode = 1;
      fig = F[kind](host, opt);
      if (!fig) { var r = side.querySelector('.xf-range'); if (r) r.hidden = true; return; }
      fig.on('select', function (id) { show(id); });
    }
    function pick(id) {
      if (!fig) { show(id); return; }
      if (kind === 'document') fig.select(id); else if (kind === 'engine') fig.select(id); else fig.focus(id);
    }
    chips.forEach(function (c, i) { c.addEventListener('click', function () {
      var id = items[i].id, on = c.getAttribute('aria-pressed') === 'true';
      if (kind === 'document' && on) pick(null); else pick(id);
    }); });
    pchips.forEach(function (c) { c.addEventListener('click', function () {
      var p2 = C.paths[+c.getAttribute('data-path')];
      chips.forEach(function (x) { x.setAttribute('aria-pressed', p2.ids.indexOf(items[+x.getAttribute('data-i')].id) >= 0 ? 'true' : 'false'); });
      pchips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
      if (sync) sync(p2.ids);
      if (fig && fig.trace) fig.trace(p2.ids);
      panel.innerHTML = infoHTML({ h: p2.t, sub: p2.ids.join(' → '), p: p2.d, f: p2.f });
    }); });
    var range = side.querySelector('.xf-range input');
    if (range) range.addEventListener('input', function () { if (fig) fig.explode(range.value / 100); });
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { io.disconnect(); build(); if (kind === 'engine') show(C.selected || 0); } }); }, { rootMargin: '300px' });
      io.observe(xf);
    } else build();
    if (kind === 'engine') show(C.selected || 0); else panel.innerHTML = homeHTML;
  }

  /* ---------------- calculator (.xc) ----------------
     inputs: [{k,l,v,step,unit}] or [{k,l,opts:[[label,value],…]}]
     out:    [{k?,l,f,dec,unit,cls,text}]  f is an expression over the input
             keys and earlier outputs; round(x,n) min max abs floor ceil exist. */
  function mountCalc(xc) {
    if (xc._xc) return;
    var src = xc.querySelector('script[type="application/json"]'); if (!src) return;
    var C; try { C = JSON.parse(src.textContent); } catch (e) { return; }
    xc._xc = C;
    var ins = C.inputs || [], outs = C.out || [];
    var h = (C.title ? '<div class="xc-title">' + rich(C.title) + '</div>' : '') + '<div class="xc-in">' + ins.map(function (i, n) {
      var id = 'xc' + Math.abs(hash(src.textContent)) + '-' + n;
      return '<label for="' + id + '"><span>' + rich(i.l) + '</span>' + (i.opts
        ? '<select id="' + id + '" data-k="' + esc(i.k) + '">' + i.opts.map(function (o, k) { return '<option value="' + k + '"' + (k === (i.sel || 0) ? ' selected' : '') + '>' + esc(o[0]) + '</option>'; }).join('') + '</select>'
        : '<span class="xc-num"><input id="' + id + '" type="number" inputmode="decimal" data-k="' + esc(i.k) + '" value="' + esc(i.v) + '" step="' + esc(i.step || 'any') + '"' + (i.min != null ? ' min="' + esc(i.min) + '"' : '') + '>' + (i.unit ? '<i>' + esc(i.unit) + '</i>' : '') + '</span>') + '</label>';
    }).join('') + '</div><div class="xc-out" aria-live="polite"></div>' + (C.note ? '<p class="xc-note">' + rich(C.note) + '</p>' : '');
    xc.insertAdjacentHTML('beforeend', h);
    var out = xc.querySelector('.xc-out');
    var lib = { round: function (x, n) { n = n == null ? 2 : n; if (typeof x !== 'number' || !isFinite(x)) return x; var sg = x < 0 ? -1 : 1, a = Math.abs(x); if (a < 1e-12) return 0; var v = Number(Math.round(Number(a.toFixed(Math.min(n + 6, 20)) + 'e' + n)) + 'e-' + n); return v ? sg * v : 0; }, min: Math.min, max: Math.max, abs: Math.abs, floor: Math.floor, ceil: Math.ceil };
    var fns = outs.map(function (o) {
      var code = String(o.f).replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g, '""');
      if (/[;{}`\\]|=>|\b(function|new|this|window|document|eval|import|constructor|prototype|globalThis|self|top|parent|fetch|XMLHttpRequest)\b/.test(code)) return null;
      try { return new Function('s', 'L', 'with (L) { with (s) { return (' + o.f + '); } }'); } catch (e) { return null; }
    });
    function calc() {
      var s = {}, bad = false;
      xc.querySelectorAll('[data-k]').forEach(function (el, n) {
        var i = ins[n];
        if (i.opts) s[i.k] = i.opts[+el.value][1]; else { var v = parseFloat(el.value); if (isNaN(v)) bad = true; s[i.k] = v; }
      });
      if (bad) { out.innerHTML = '<div class="xc-row"><span>Enter a number in every field.</span></div>'; return; }
      out.innerHTML = outs.map(function (o, n) {
        var v; try { v = fns[n] ? fns[n](s, lib) : ''; } catch (e) { v = ''; }
        if (o.k) s[o.k] = v;
        if (o.hide) return '';
        var txt = typeof v === 'number' ? (isFinite(v) ? fmt(Math.abs(v) < Math.pow(10, -(o.dec == null ? 2 : o.dec)) / 2 ? 0 : v, o.dec == null ? 2 : o.dec) + (o.unit ? ' ' + esc(o.unit) : '') : '\u2014') : rich(v);
        return '<div class="xc-row' + (o.cls ? ' is-' + esc(o.cls) : '') + (o.text ? ' is-text' : '') + '"><span>' + rich(o.l) + '</span><b>' + txt + '</b></div>';
      }).join('');
    }
    xc.addEventListener('input', calc); xc.addEventListener('change', calc);
    xc.addEventListener('keydown', function (e) { if (e.target.tagName === 'SELECT' && e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation(); });
    calc();
  }
  function shuffleIdx(n) {
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    var ks = [3, 5, 7, 2, 4, 6, 8, 9, 11];
    for (var t = 0; t < ks.length; t++) {
      var k = ks[t]; if (gcd(k, n) !== 1) continue;
      var o = []; for (var i = 0; i < n; i++) o.push((i * k + 2) % n);
      var id = true, rev = true; o.forEach(function (x, i) { if (x !== i) id = false; if (x !== n - 1 - i) rev = false; });
      if (!id && !rev) return o;
    }
    var r = []; for (var j = 0; j < n; j++) r.push((j + 1) % n); return r;
  }
  function hash(str) { var h2 = 0; for (var i = 0; i < str.length; i++) h2 = (h2 * 31 + str.charCodeAt(i)) | 0; return h2; }

  /* ---------------- put the steps in order (.xo) ----------------
     {"title","items":[…in the right order…],"why","start":[2,0,3,1]} */
  function mountOrder(xo) {
    if (xo._xo) return;
    var src = xo.querySelector('script[type="application/json"]'); if (!src) return;
    var C; try { C = JSON.parse(src.textContent); } catch (e) { return; }
    xo._xo = C;
    var n = C.items.length, order = (C.start && C.start.length === n) ? C.start.slice() : shuffleIdx(n);
    if (order.slice().sort(function (a, b) { return a - b; }).join() !== C.items.map(function (_, i) { return i; }).join()) order = C.items.map(function (_, i) { return n - 1 - i; });
    xo.insertAdjacentHTML('beforeend', (C.title ? '<div class="xo-title">' + rich(C.title) + '</div>' : '') + '<ol class="xo-list"></ol><div class="xo-bar"><button type="button" class="sg-quizbtn xo-check">Check the order</button><button type="button" class="sg-quizbtn xo-show">Show the answer</button><span class="xo-msg" aria-live="polite"></span></div>');
    var list = xo.querySelector('.xo-list'), msg = xo.querySelector('.xo-msg'), checked = false;
    function draw(focus) {
      list.innerHTML = order.map(function (id, pos) {
        var st = checked ? (id === pos ? ' is-right' : ' is-wrong') : '';
        return '<li class="xo-item' + st + '"><span class="xo-t">' + rich(C.items[id]) + '</span>' + (checked ? '<span class="xo-mark">' + (id === pos ? '\u2713 right' : '\u2717 wrong') + '<span class="sk-sr"> place</span></span>' : '') + '<span class="xo-mv"><button type="button" data-mv="-1" data-pos="' + pos + '" aria-label="Move up"' + (pos === 0 ? ' disabled' : '') + '>↑</button><button type="button" data-mv="1" data-pos="' + pos + '" aria-label="Move down"' + (pos === n - 1 ? ' disabled' : '') + '>↓</button></span></li>';
      }).join('');
      if (focus) { var b = list.querySelector('[data-pos="' + focus[0] + '"][data-mv="' + focus[1] + '"]'); if (b && !b.disabled) b.focus(); else { var alt = list.querySelector('[data-pos="' + focus[0] + '"]:not([disabled])'); if (alt) alt.focus(); } }
    }
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mv]'); if (!b) return;
      var pos = +b.getAttribute('data-pos'), to = pos + (+b.getAttribute('data-mv'));
      if (to < 0 || to >= n) return;
      var t = order[pos]; order[pos] = order[to]; order[to] = t; checked = false; msg.textContent = '';
      draw([to, b.getAttribute('data-mv')]);
    });
    xo.querySelector('.xo-check').addEventListener('click', function () {
      checked = true; draw();
      var ok = order.filter(function (id, pos) { return id === pos; }).length;
      msg.innerHTML = ok === n ? '<b>Correct.</b> ' + rich(C.why || '') : ok + ' of ' + n + ' in the right place.';
    });
    xo.querySelector('.xo-show').addEventListener('click', function () { order = C.items.map(function (_, i) { return i; }); checked = true; draw(); msg.innerHTML = rich(C.why || ''); });
    draw();
  }


  /* screens mount lazily and only then get their height: before any jump,
     mount every screen above the target so its offset is final */
  function prepTo(t) {
    if (!t || !t.compareDocumentPosition) return;
    d.querySelectorAll('.sg-fig').forEach(function (f) { if (!f._sg && (f.compareDocumentPosition(t) & 4)) mountFig(f); });
  }

  /* ---------------- in-page anchors ----------------
     The site's own handler scrolls to offsetTop - 80, which ignores sticky
     bars and scroll-margin. Inside .xt-main we take the click first. */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2 || !a.closest('.xt-main')) return;
    var t = d.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    e.preventDefault(); e.stopPropagation();
    var step = t.closest('.sp-step'), sp = step && step.closest('.sp.is-on');
    if (sp) {      /* the step player listens for hashchange; the same link twice must still work */
      if (location.hash === a.getAttribute('href')) { try { window.dispatchEvent(new HashChangeEvent('hashchange')); } catch (err) { window.dispatchEvent(new Event('hashchange')); } }
      else location.hash = a.getAttribute('href');
      return;
    }
    prepTo(t);
    t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    try { history.replaceState(null, '', a.getAttribute('href')); } catch (err) {}
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    try { t.focus({ preventScroll: true }); } catch (err) {}
  }, true);

  /* ---------------- sticky chapter strip, built from the hero's table of contents ---------------- */
  function mountStrip() {
    var toc = d.querySelector('.xt-hero .xt-toc'), hero = d.querySelector('.xt-hero');
    if (!toc || !hero || d.querySelector('.xt-strip, .tm-strip')) return;
    var src = [].slice.call(toc.querySelectorAll('a[href^="#"]')).filter(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    if (src.length < 3) return;
    var strip = d.createElement('div'); strip.className = 'xt-strip'; strip.setAttribute('role', 'navigation'); strip.setAttribute('aria-label', 'Chapters');
    strip.innerHTML = '<ol>' + src.map(function (a) { return '<li><a href="' + esc(a.getAttribute('href')) + '">' + esc(a.textContent) + '</a></li>'; }).join('') + '</ol>';
    hero.parentNode.insertBefore(strip, hero.nextSibling);
    var links = [].slice.call(strip.querySelectorAll('a')), secs = links.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); });
    var ol = strip.querySelector('ol'), cur = -2, tick = 0;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function measure() {
      tick = 0;
      var best = -1, line = window.innerHeight * 0.38;
      secs.forEach(function (sec, i) { if (sec.getBoundingClientRect().top < line) best = i; });
      strip.classList.toggle('is-on', hero.getBoundingClientRect().bottom < 70);
      if (best === cur) return; cur = best;
      links.forEach(function (a, i) { a.classList.toggle('is-cur', i === best); if (i === best) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (best >= 0 && ol.scrollWidth > ol.clientWidth) {
        var a = links[best], x = a.offsetLeft - (ol.clientWidth - a.offsetWidth) / 2;
        try { ol.scrollTo({ left: x, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { ol.scrollLeft = x; }
      }
    }
    window.addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(measure); }, { passive: true });
    window.addEventListener('resize', function () { if (!tick) tick = requestAnimationFrame(measure); });
    measure();
  }

  /* ---------------- process flow strip (.xt-flow): once it wraps on a narrow column it runs downward ---------------- */
  function mountFlows(root) {
    root.querySelectorAll('.xt-flow').forEach(function (f) {
      if (f._xfl) return; f._xfl = 1;
      var lastW = -1;
      function chk() {
        var w = f.clientWidth; if (w === lastW) return; lastW = w;
        f.classList.remove('is-stack');
        if (w >= 600 || getComputedStyle(f).display !== 'flex') return;
        var it = f.children, t0 = it.length ? it[0].offsetTop : 0;
        for (var i = 1; i < it.length; i++) if (it[i].offsetTop > t0 + 2) { f.classList.add('is-stack'); return; }
      }
      chk();
      if (window.ResizeObserver) new ResizeObserver(chk).observe(f); else window.addEventListener('resize', chk);
    });
  }

  /* ---------------- "read" marks on cards that link to pages this visitor has opened ---------------- */
  function markRead(root) {
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem('ck-visited') || '{}') || {}; } catch (e) {}
    root.querySelectorAll('a.xt-card[href]').forEach(function (a) {
      var h = (a.getAttribute('href') || '').split('#')[0].split('?')[0];
      if (h && /\.html$/.test(h) && seen[h]) a.classList.add('is-read');
    });
  }

  /* ---------------- boot ---------------- */
  function boot(root) {
    root = root || d;
    if (root === d) mountStrip();
    markRead(root);
    mountFlows(root);
    mountTableHints(root);
    root.querySelectorAll('.sp').forEach(mountPlayer);
    var figs = [].slice.call(root.querySelectorAll('.sg-fig'));
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { mountFig(en.target); io.unobserve(en.target); } }); }, { rootMargin: '600px' });
      figs.forEach(function (f) { if (!f._sg) io.observe(f); });
    } else figs.forEach(mountFig);
    root.querySelectorAll('.kq').forEach(mountQuiz);
    root.querySelectorAll('.jx').forEach(mountJournal);
    root.querySelectorAll('.sx').forEach(mountScrolly);
    root.querySelectorAll('.xf').forEach(mountXFig);
    root.querySelectorAll('.xc').forEach(mountCalc);
    root.querySelectorAll('.xo').forEach(mountOrder);
    mountReveal(root);
    window.addEventListener('beforeprint', function () { figs.forEach(mountFig); });
    if (root === d) deepLink();
  }
  /* wide .xt-table on a narrow screen: the same 'scroll' hint the screen grids show */
  function mountTableHints(root) {
    root.querySelectorAll('.xt-tablewrap').forEach(function (w) {
      if (w._hint) return; w._hint = 1;
      var h = d.createElement('div'); h.className = 'xt-over'; h.setAttribute('aria-hidden', 'true'); h.textContent = 'scroll the table \u2192';
      w.parentNode.insertBefore(h, w.nextSibling);
      function chk() { w.classList.toggle('is-over', w.scrollWidth > w.clientWidth + 4 && w.scrollLeft + w.clientWidth < w.scrollWidth - 4); }
      chk(); w.addEventListener('scroll', chk, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(chk).observe(w);
    });
  }
  /* a URL with #id: the browser aimed before the screens above it had their height */
  function deepLink() {
    var id = location.hash.slice(1), t = null;
    if (!id) return;
    try { t = d.getElementById(decodeURIComponent(id)); } catch (e) {}
    if (!t) return;
    var nav = window.performance && performance.getEntriesByType ? (performance.getEntriesByType('navigation')[0] || {}).type : '';
    if (nav === 'reload' || nav === 'back_forward') return;   /* the browser restores the reader's place */
    prepTo(t);
    function go() { if (location.hash.slice(1) === id) t.scrollIntoView({ block: 'start', behavior: 'instant' }); }
    go();
    if (d.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(go, 0); });
  }
  window.SAPKit = { screenHTML: screenHTML, legendHTML: legendHTML, mount: boot, mountFig: mountFig, mountJournal: mountJournal, esc: esc, rich: rich, fmt: fmt };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { boot(); }); else boot();
})();
