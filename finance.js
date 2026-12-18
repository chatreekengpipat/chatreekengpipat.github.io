/* Synthetic TH01 posting from lesson 09. Every branch starts in document currency. */
(() => {
  'use strict';
  const root = document.querySelector('.fi-demo');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const layers = [...root.querySelectorAll('.fi-layer')];
  const values = layers.map(layer => layer.querySelector('strong span'));
  const inputs = [...root.querySelectorAll('.fi-formula input')];
  const [amount, multiply, divide] = inputs;
  const modal = document.getElementById('fi-posting');
  const trace = find('.fi-trace');
  const message = find('.fi-message');
  const equation = find('.fi-equation');
  const same = find('.fi-same');
  const chips = find('.fi-chips');
  const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tones = ['var(--fi-blue)', 'var(--fi-green)', 'var(--fi-gold)'];
  const branches = [
    { type: 'M', field: 'HSL', unit: 'THB' },
    { type: 'GRP', field: 'KSL', unit: 'USD' },
    { type: 'TAX', field: 'OSL', unit: 'USD' }
  ];
  // Sample THB-per-unit rates for rate types M, GRP and TAX. Illustrative, not market data.
  const dollar = [null, '36.40', '36.20'];
  const currencies = {
    EUR: { name: 'Euro', places: 2, start: '8150.00', rates: ['42.60', '42.4606', '42.2454'] },
    USD: { name: 'US dollar', places: 2, start: '8150.00', rates: ['36.50', null, null] },
    GBP: { name: 'Pound sterling', places: 2, start: '8150.00', rates: ['49.20', '49.0672', '48.8338'] },
    JPY: { name: 'Japanese yen', places: 0, start: '815000', rates: ['0.2452', '0.2446', '0.2433'] },
    SGD: { name: 'Singapore dollar', places: 2, start: '8150.00', rates: ['28.35', '28.2828', '28.1310'] },
    MYR: { name: 'Malaysian ringgit', places: 2, start: '8150.00', rates: ['8.65', '8.6268', '8.5830'] },
    OMR: { name: 'Omani rial', places: 3, start: '8150.000', rates: ['94.85', '94.5490', '94.0657'] },
    THB: { name: 'Thai baht', places: 2, start: '8150.00', rates: [null, null, null] }
  };
  const first = 'EUR';
  let active, code = first, data, rates, scene, shown = '';
  const motion = values.map(() => ({ frame: 0, value: null }));

  // Integer fixed-point arithmetic keeps the half-cent in 9,506.975 exact.
  function scaled(value, places) {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole + fraction.padEnd(places, '0'));
  }
  function money(cents) {
    return number.format(Number(cents) / 100);
  }
  // [multiply, divide]: null means that step does not apply to this layer.
  function convert(units, places, [toBaht, fromUSD]) {
    const numerator = units * scaled(toBaht ?? '1', 4) * 100n;
    const denominator = 10n ** BigInt(places) * scaled(fromUSD ?? '1', 4);
    return money((numerator + denominator / 2n) / denominator);
  }
  function defaults(next) {
    return branches.map((branch, i) => branch.unit === next
      ? [null, null]
      : [currencies[next].rates[i], branch.unit === 'USD' ? dollar[i] : null]);
  }
  function source() {
    const places = currencies[code].places;
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })
      .format(Number(amount.value));
  }

  // Explain exactly why a field cannot be used, instead of one generic warning.
  function diagnose(raw, { rate, places, unit, example, divisor }) {
    const noun = rate ? 'Rate' : 'Amount';
    const text = raw.trim();
    const fail = (title, reason) => ({ title, reason });
    if (!text) {
      return fail(noun + ' is empty', rate
        ? 'Type the ' + unit + ' rate. Without it this layer cannot be translated.'
        : 'Type the invoice amount in ' + unit + '. Without it there is nothing to translate.');
    }
    if (/[๐-๙]/.test(text)) {
      return fail('Thai numerals are not supported', 'Use the digits 0–9, for example ' + example + '.');
    }
    const stray = [...new Set(text.match(/[^0-9.,+\-\s]/g) || [])];
    if (stray.length) {
      const label = text.length > 14 ? text.slice(0, 14) + '…' : text;
      return fail('“' + label + '” is not a number',
        'Remove ' + stray.slice(0, 3).map(c => '“' + c + '”').join(', ') + (stray.length > 3 ? ' and the other symbols' : '') +
        '. This field takes digits and one decimal point only, for example ' + example + '.');
    }
    if (/\s/.test(text)) return fail('Space inside the number', 'Remove the space, for example ' + example + '.');
    if (text.includes(',')) {
      return fail('Comma is not accepted',
        'Type ' + example + ' without a thousands separator, and use a point for decimals.');
    }
    if (/[+\-]/.test(text)) {
      return fail('Sign is not accepted', rate
        ? 'A rate is always positive. Remove the + or −.'
        : 'Enter the amount without + or −. In SAP the posting key sets debit or credit.');
    }
    const points = text.split('.').length - 1;
    if (points > 1) return fail('More than one decimal point', 'Keep a single point, for example ' + example + '.');
    const [whole, fraction = ''] = text.split('.');
    if (points && !places) {
      return fail(unit + ' has no decimal places', unit + ' is posted in whole units. Remove “.' + fraction + '”.');
    }
    if (!whole || (points && !fraction)) {
      return fail('Number is incomplete', 'Put digits on both sides of the decimal point, for example ' + example + '.');
    }
    if (fraction.length > places) {
      return fail('Too many decimal places', (rate
        ? 'Rates here take up to ' + places + ' decimal places.'
        : unit + ' is posted with ' + places + ' decimal places.') + ' You typed ' + fraction.length + '.');
    }
    if (whole.replace(/^0+(?=\d)/, '').length > (rate ? 3 : 6)) {
      return rate
        ? fail('Rate is too large', 'Use a rate below 1000.')
        : fail('Amount is too large',
          'This sample accepts up to 999,999' + (places ? '.' + '9'.repeat(places) : '') + ' ' + unit + '.');
    }
    if (!/[1-9]/.test(text)) {
      return rate
        ? fail('Rate is zero', divisor ? 'A rate of zero cannot be used as a divisor.' : 'A zero rate would turn every amount into 0.00.')
        : fail('Amount is zero', 'Enter an amount above zero. A zero line has nothing to translate.');
    }
    return null;
  }
  function report(problem) {
    message.toggleAttribute('data-valid', !problem);
    const key = problem ? problem.title + problem.reason : '';
    if (key === shown) return;
    shown = key;
    if (!problem) { message.textContent = ''; return; }
    const title = document.createElement('b');
    const reason = document.createElement('span');
    title.textContent = problem.title;
    reason.textContent = problem.reason;
    message.replaceChildren(title, reason);
  }

  // Count each amount up to its value; reveal adds the rise-and-sweep entrance.
  function show(index, text, reveal) {
    const span = values[index];
    const strong = span.parentElement;
    const state = motion[index];
    cancelAnimationFrame(state.frame);
    const target = text === '—' ? null : Number(text.replace(/,/g, ''));
    if (target == null || still.matches) {
      span.textContent = text;
      state.value = target;
      return;
    }
    const fresh = reveal || state.value == null;
    const from = fresh ? 0 : state.value;
    if (from === target && !fresh) { span.textContent = text; return; }
    strong.classList.remove('is-reveal', 'is-tick');
    void strong.offsetWidth;
    strong.classList.add(fresh ? 'is-reveal' : 'is-tick');
    if (fresh) span.textContent = number.format(0);
    const length = fresh ? 900 : 420;
    const begin = performance.now() + (fresh ? index * 90 : 0);
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - begin) / length));
      const eased = 1 - Math.pow(1 - t, 4);
      state.value = from + (target - from) * eased;
      if (t < 1) {
        span.textContent = number.format(state.value);
        state.frame = requestAnimationFrame(step);
      } else {
        state.value = target;
        span.textContent = text;
      }
    };
    state.frame = requestAnimationFrame(step);
  }
  function explain(problem) {
    equation.hidden = Boolean(problem);
    if (problem) return;
    const { field, unit } = branches[active];
    const [toBaht, fromUSD] = rates[active];
    const result = document.createElement('b');
    result.textContent = data[active] + ' ' + unit;
    equation.style.setProperty('--tone', tones[active]);
    equation.replaceChildren(
      source() + ' ' + code + (toBaht ? ' × ' + toBaht : '') + (fromUSD ? ' ÷ ' + fromUSD : '') + ' = ',
      result,
      toBaht || fromUSD ? ' → ACDOCA-' + field : ' → ACDOCA-' + field + ' · same currency, no translation');
  }
  function update(reveal) {
    const places = currencies[code].places;
    const pair = rates[active];
    const problems = [
      diagnose(amount.value, { places, unit: code, example: currencies[code].start }),
      pair[0] == null ? null : diagnose(multiply.value, { rate: true, places: 4, unit: 'THB / ' + code, example: currencies[code].rates[0] }),
      pair[1] == null ? null : diagnose(divide.value, { rate: true, places: 4, unit: 'THB / USD', example: '36.40', divisor: true })
    ];
    inputs.forEach((input, i) => {
      input.setAttribute('aria-invalid', String(Boolean(problems[i])));
      if (problems[i]) input.setAttribute('aria-describedby', 'fi-message');
      else input.removeAttribute('aria-describedby');
    });
    const problem = problems.find(Boolean);
    trace.disabled = Boolean(problem);
    report(problem);
    // Only a valid quote is stored, so a hidden branch never keeps a half-typed rate.
    if (pair[0] != null && !problems[1]) pair[0] = multiply.value;
    if (pair[1] != null && !problems[2]) pair[1] = divide.value;
    const units = problems[0] ? null : scaled(amount.value.trim(), places);
    data = branches.map((branch, index) => {
      const result = units == null || (index === active && problem) ? '—' : convert(units, places, rates[index]);
      show(index, result, reveal);
      return result;
    });
    explain(problem);
    scene?.select(active);
  }
  function select(index, reveal) {
    active = index;
    layers.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
    find('#fi-type').textContent = 'LC' + (index + 1) + ' / ' + branches[index].type;
    const [toBaht, fromUSD] = rates[index];
    multiply.value = toBaht ?? '';
    divide.value = fromUSD ?? '';
    multiply.parentElement.hidden = multiply.parentElement.previousElementSibling.hidden = toBaht == null;
    divide.parentElement.hidden = divide.parentElement.previousElementSibling.hidden = fromUSD == null;
    same.hidden = toBaht != null || fromUSD != null;
    same.textContent = '= LC' + (index + 1) + ' currency · no translation';
    update(reveal);
  }
  function setCurrency(next) {
    const before = currencies[code];
    const after = currencies[next];
    // Carry a valid amount across; only its decimal places follow the new currency.
    if (!diagnose(amount.value, { places: before.places, unit: code, example: before.start })) {
      amount.value = Number(amount.value).toFixed(after.places);
    }
    code = next;
    rates = defaults(code);
    amount.placeholder = after.places ? '0.' + '0'.repeat(after.places) : '0';
    document.querySelectorAll('[data-fi-ccy]').forEach(el => { el.textContent = code; });
    chips.querySelectorAll('input').forEach(input => { input.checked = input.value === code; });
    select(active ?? 1, true);
  }
  function reset() {
    code = first;
    amount.value = amount.defaultValue;
    active = null;
    setCurrency(first);
    scene?.reset();
  }
  function openTrace() {
    const rules = modal.querySelector('.fi-rules');
    const table = modal.querySelector('tbody');
    const origin = source();
    rules.replaceChildren();
    table.replaceChildren();
    function row(field, value, unit) {
      const line = table.insertRow();
      const head = document.createElement('th');
      head.scope = 'row';
      head.textContent = field + ' · ' + unit;
      line.append(head);
      line.insertCell().textContent = value;
      line.insertCell().textContent = value;
    }
    row('WSL', origin, code);
    branches.forEach(({ type, field, unit }, i) => {
      const [toBaht, fromUSD] = rates[i];
      const rule = document.createElement('div');
      rule.textContent = 'LC' + (i + 1) + ' / ' + type + ' · ' + origin +
        (toBaht ? ' × ' + toBaht : '') + (fromUSD ? ' ÷ ' + fromUSD : '') + ' = ' + data[i] + ' ' + unit +
        (toBaht || fromUSD ? '' : ' (same currency, no translation)');
      rules.append(rule);
      row(field, data[i], unit);
    });
    modal.querySelector('details').open = false;
    modal.showModal();
    modal.scrollTop = 0;
    scene?.suspend(true);
  }

  Object.entries(currencies).forEach(([key, { name }]) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    const text = document.createElement('span');
    input.type = 'radio';
    input.name = 'fi-ccy';
    input.value = key;
    label.title = name;
    text.textContent = key;
    input.setAttribute('aria-label', key + ' · ' + name);
    input.addEventListener('change', () => setCurrency(key));
    label.append(input, text);
    chips.append(label);
  });
  layers.forEach((el, i) => {
    el.disabled = false;
    el.querySelector('strong').style.setProperty('--i', i);
    el.addEventListener('click', () => select(i));
  });
  inputs.forEach(input => {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', () => update());
    input.addEventListener('change', () => {
      if (!trace.disabled) {
        shown = '';
        message.textContent = branches[active].field + ' · ' + data[active] + ' ' + branches[active].unit;
      }
    });
  });
  find('.fi-reset').addEventListener('click', reset);
  trace.addEventListener('click', openTrace);
  modal.querySelector('button').addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => scene?.suspend(false));
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  find('.fi-sample').hidden = false;
  reset();
  scene = window.createLedgerScene?.(find('.fi-model'), index => select(index));
})();
