/* Synthetic TH01 posting from lesson 09. Every branch starts in document currency. */
(() => {
  'use strict';
  const root = document.querySelector('.fi-demo');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const layers = [...root.querySelectorAll('.fi-layer')];
  const inputs = [...root.querySelectorAll('.fi-formula input')];
  const [amount, euro, dollar] = inputs;
  const modal = document.getElementById('fi-posting');
  const trace = find('.fi-trace');
  const message = find('.fi-message');
  const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const branches = [
    { type: 'M', field: 'HSL', unit: 'THB', rates: ['42.60'] },
    { type: 'GRP', field: 'KSL', unit: 'USD', rates: ['42.4606', '36.40'] },
    { type: 'TAX', field: 'OSL', unit: 'USD', rates: ['42.2454', '36.20'] }
  ];
  let active, data, rates, scene;
  // Integer fixed-point arithmetic keeps the half-cent in 9,506.975 exact.
  function scaled(value, places) {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole + fraction.padEnd(places, '0'));
  }
  function money(cents) {
    return number.format(Number(cents) / 100);
  }
  function convert(cents, [toBaht, fromUSD = '1']) {
    const denominator = scaled(fromUSD, 4);
    return money((cents * scaled(toBaht, 4) + denominator / 2n) / denominator);
  }
  function update() {
    const invalid = inputs.map((input, i) => {
      const used = i !== 2 || active !== 0;
      const pattern = i ? /^\d{1,3}(\.\d{1,4})?$/ : /^\d{1,6}(\.\d{1,2})?$/;
      const bad = used && (!pattern.test(input.value) || Number(input.value) <= 0);
      input.setAttribute('aria-invalid', String(bad));
      return bad;
    });
    trace.disabled = invalid.some(Boolean);
    message.toggleAttribute("data-valid", !trace.disabled);
    message.textContent = !trace.disabled ? '' : invalid[0]
      ? 'Use a positive invoice up to 999999.99 EUR with up to two decimal places.'
      : 'Use a positive rate below 1000 with up to four decimal places.';
    rates[active] = active ? [euro.value, dollar.value] : [euro.value];
    const cents = invalid[0] ? null : scaled(amount.value, 2);
    data = branches.map((branch, index) => {
      const result = !cents || (index === active && trace.disabled) ? '—' : convert(cents, rates[index]);
      layers[index].querySelector('strong span').textContent = result;
      return result;
    });
    scene?.select(active);
  }
  function select(index) {
    // Never retain an incomplete quote in a hidden branch.
    if (active != null && (euro.matches('[aria-invalid=true]') || dollar.matches('[aria-invalid=true]'))) {
      rates[active] = [...branches[active].rates];
    }
    active = index;
    layers.forEach((el,i) => el.setAttribute('aria-pressed', String(i === index)));
    find('#fi-type').textContent = 'LC' + (index+1) + ' / ' + branches[index].type;
    euro.value = rates[index][0];
    dollar.value = rates[index][1] || '';
    dollar.parentElement.hidden = !index;
    dollar.parentElement.previousElementSibling.hidden = !index;
    update();
  }
  function reset() {
    amount.value = amount.defaultValue;
    rates = branches.map(b => [...b.rates]);
    active = null;
    select(1);
    scene?.reset();
  }
  function openTrace() {
    const source = money(scaled(amount.value, 2));
    const rules = modal.querySelector('.fi-rules');
    const table = modal.querySelector('tbody');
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
    row('WSL', source, 'EUR');
    branches.forEach(({type,field,unit},i) => {
      const rule = document.createElement('div');
      rule.textContent = 'LC' + (i + 1) + ' / ' + type + ' · ' + source + ' × ' +
        rates[i].join(' ÷ ') + ' = ' + data[i] + ' ' + unit;
      rules.append(rule);
      row(field, data[i], unit);
    });
    modal.querySelector("details").open = false;
    modal.showModal();
    modal.scrollTop = 0;
    scene?.suspend(true);
  }

  layers.forEach((el,i) => {
    el.disabled = false;
    el.addEventListener('click', () => select(i));
  });
  inputs.forEach(input => {
    input.addEventListener('focus', () => input.select());
    input.addEventListener('input', update);
    input.addEventListener('change', () => {
      if (!trace.disabled) message.textContent = branches[active].field + ' · ' + data[active] + ' ' + branches[active].unit;
    });
  });
  find('.fi-reset').addEventListener('click', reset);
  trace.addEventListener('click', openTrace);
  modal.querySelector('button').addEventListener('click', () => modal.close());
  modal.addEventListener('close', () => scene?.suspend(false));
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  find('.fi-sample').hidden = false;
  reset();
  scene = window.createLedgerScene?.(find('.fi-model'), select);
})();
