// The reserve and homework exercises never change the release state.
(() => {
  'use strict';
  const el = (id) => document.getElementById(id);
  if (!el('c2')) return;
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem('PC2_UE04_' + key + '_V1')) || {};
    } catch {
      return {};
    }
  };
  const write = (key, data) => {
    try {
      localStorage.setItem('PC2_UE04_' + key + '_V1', JSON.stringify(data));
    } catch {}
  };
  const number = (field) => {
    const value = field.value.trim().replace(/−/g, '-').replace(',', '.');
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) && Number.isFinite(Number(value))
      ? Number(value)
      : NaN;
  };
  function clearResult(row) {
    row.removeAttribute('data-good');
    row.querySelector('output').textContent = '';
    row.querySelectorAll('input').forEach((n) => n.removeAttribute('aria-invalid'));
  }
  function result(row, pass, msg) {
    row.dataset.good = pass ? 'yes' : 'no';
    row.querySelector('output').textContent = msg;
  }
  const orb = [...el('c2-ladder').querySelectorAll('button')],
    order = el('c2-order'),
    first = el('c2-a'),
    second = el('c2-b');
  let pick = -1;
  function choose(i) {
    pick = i;
    orb.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    el('c2-selection').textContent =
      i < 0 ? 'No orbital selected' : orb[i].getAttribute('aria-label').split(',').slice(0, 2).join(' · ');
    clearResult(first);
  }
  const saveC2 = () => write('C2', { pick, value: order.value });
  const old = read('C2');
  if (typeof old.value === 'string') order.value = old.value;
  if (Number.isInteger(old.pick) && orb[old.pick]) choose(old.pick);
  orb.forEach(
    (b, i) =>
      (b.onclick = () => {
        choose(i);
        saveC2();
      }),
  );
  order.oninput = () => {
    clearResult(second);
    saveC2();
  };
  first.onsubmit = (e) => {
    e.preventDefault();
    const selected = orb[pick]?.dataset.level;
    result(
      first,
      selected === 'pistar',
      !selected
        ? 'Select a line on the neutral diagram first.'
        : selected === 'sigstar'
          ? 'That level is empty. Look for an occupied orbital.'
          : selected === 'pistar'
            ? 'Correct. Decide whether this electron helped or opposed bonding.'
            : 'Start with the occupied orbital of highest energy. Is there another occupied level above this one?',
    );
  };
  second.onsubmit = (e) => {
    e.preventDefault();
    const n = number(order);
    const valid = n === 2.5;
    order.setAttribute('aria-invalid', String(!valid));
    result(
      second,
      valid,
      valid
        ? 'Correct. Explain the change from neutral O₂ on paper.'
        : !Number.isFinite(n)
          ? 'Use a decimal number. Both point and comma work.'
          : n === 2
            ? 'That is the neutral value. One of the two electron counts changes.'
            : n === 1.5
              ? 'Check the sign of the contribution of the electron that was removed.'
              : n === 5
                ? 'Have you divided the difference by two?'
                : 'Recount all eleven valence electrons. Subtract the antibonding count from the bonding count, then halve the difference.',
    );
  };
  el('c2-clear').onclick = () => {
    choose(-1);
    order.value = '';
    clearResult(second);
    saveC2();
    orb[0].focus();
  };
  const forms = [...el('h1').querySelectorAll('form[data-row]')];
  const entries = (rows) => rows.flatMap((f) => Array.from(f.querySelectorAll('input')));
  const inputs = entries(forms),
    history = read('H1');
  inputs.forEach((n, j) => {
    if (typeof history[j] === 'string') n.value = history[j];
  });
  function saveH1() {
    write(
      'H1',
      inputs.map((n) => n.value),
    );
  }
  function trace(row) {
    forms.forEach((form, i) =>
      form.querySelector('.h1-trace').setAttribute('aria-pressed', String(i === row)),
    );
    el('h1')
      .querySelectorAll('[data-h1-band]')
      .forEach((n) => n.setAttribute('opacity', Number(n.dataset.h1Band) === row ? '1' : '0'));
    el('h1')
      .querySelectorAll('[data-h1-vertex]')
      .forEach((n) => n.classList.toggle('h1-active', Number(n.dataset.h1Vertex) === row));
  }
  const expected = [
    [-2, 1, 2],
    [-1, 2, 4],
    [1, 2, 0],
    [2, 1, 0],
  ];
  forms.forEach((form, i) => {
    const traceBtn = form.querySelector('.h1-trace');
    traceBtn.onclick = () => {
      trace(i);
      if (el('h1').querySelector('.h1-board').getBoundingClientRect().top < 0)
        el('h1').querySelector('.h1-board').scrollIntoView({ block: 'center' });
    };
    form.onfocusin = () => trace(i);
    form.oninput = () => {
      clearResult(form);
      saveH1();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      trace(i);
      const fields = entries([form]);
      let filled = 0;
      const issues = [];
      fields.forEach((field, j) => {
        if (!field.value.trim()) {
          field.removeAttribute('aria-invalid');
          return;
        }
        filled++;
        const n = number(field);
        const correct = j === 0 ? Math.abs(n - expected[i][j]) < 1e-8 : n === expected[i][j];
        field.setAttribute('aria-invalid', String(!correct));
        if (!correct)
          issues.push(
            j === 0
              ? Math.abs(n * 2 - expected[i][0]) < 1e-8
                ? 'Height: the radius is 2B. Use B as the unit.'
                : 'Height: check DEG mode and the sign relative to α.'
              : j === 1
                ? 'Orbitals: count vertices at the same height.'
                : 'Electrons: fill from below. Each orbital can hold two.',
          );
      });
      result(
        form,
        filled > 0 && !issues.length,
        issues.length
          ? issues.join(' ')
          : filled === 3
            ? 'All three values match. Explain your filling.'
            : filled
              ? 'Your entries match so far. Complete this row.'
              : 'Enter at least one value in this row.',
      );
    };
  });
  el('h1-clear').onclick = () => {
    inputs.forEach((n) => (n.value = ''));
    forms.forEach(clearResult);
    trace(-1);
    saveH1();
  };
})();

// R2 · Independent worksheet and theory pages may also share one document.
(() => {
  'use strict';
  const $ = (id) => document.getElementById('r2-' + id);
  const e = 1.602176634e-19,
    D = 3.33564e-30;
  const theory = document.getElementById('dipole-model');
  if (theory) {
    const presets = theory.querySelectorAll('[data-pair]');
    function update() {
      const r = Number($('r').value),
        q = Number($('q').value) / 100;
      const x = 200 - r * 0.59,
        y = 400 - x,
        prod = q * r * e * 1e-12;
      $('plus').setAttribute('transform', 'translate(' + x + ' 0)');
      $('minus').setAttribute('transform', 'translate(' + y + ' 0)');
      $('length').setAttribute('d', 'M' + x + ' 72H' + y);
      $('bracket').setAttribute('d', 'M' + x + ' 103V126M' + y + ' 103V126M' + x + ' 117H' + y);
      $('qout').textContent = q.toFixed(2) + ' e';
      $('rout').textContent = r + ' pm';
      $('q').setAttribute('aria-valuetext', $('qout').textContent);
      $('r').setAttribute('aria-valuetext', $('rout').textContent);
      $('pval').textContent = '+' + $('qout').textContent;
      $('mval').textContent = '−' + $('qout').textContent;
      $('rval').textContent = $('rout').textContent;
      $('pair').setAttribute(
        'aria-label',
        'A pair of opposite charges of magnitude ' +
          $('qout').textContent +
          ' separated by ' +
          $('rout').textContent,
      );
      $('product').textContent =
        'μ = ' + q.toFixed(2) + ' e × ' + r + ' pm = ' + (q * r).toFixed(1) + ' e pm';
      $('debye').textContent =
        '≈ ' + (prod * 1e30).toFixed(3) + ' × 10⁻³⁰ C m ≈ ' + (prod / D).toFixed(3) + ' D';
      for (const b of presets)
        b.setAttribute('aria-pressed', String(b.dataset.pair === [$('q').value, $('r').value].join(',')));
    }
    for (const b of presets)
      b.onclick = () => {
        [$('q').value, $('r').value] = b.dataset.pair.split(',');
        update();
      };
    $('q').oninput = $('r').oninput = update;

    update();
    // On paper show the same starting pair as the written prediction.
    let state;
    window.addEventListener('beforeprint', () => {
      if (theory.closest('[hidden]')) return;
      state = [$('q').value, $('r').value];
      $('q').value = '20';
      $('r').value = '100';
      update();
    });
    window.addEventListener('afterprint', () => {
      if (state) {
        [$('q').value, $('r').value] = state;
        state = null;
        update();
      }
    });
  }
  if (!document.getElementById('r2')) return;
  const key = 'PC2_UE04_R2_V1',
    mu = 1.093 * D,
    ratio = (100 * mu) / (e * 127.5e-12);
  const ids = ['mu', 'pct'];
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(ids.map((id) => $(id).value)));
    } catch {
      $('save').textContent = 'Storage unavailable. Entries stay on this page only. Tolerance ±1%.';
    }
  }
  function clearStatus(input) {
    input.removeAttribute('aria-invalid');
    input.form.removeAttribute('data-good');
    input.form.querySelector('output').textContent = '';
  }
  let values;
  try {
    values = JSON.parse(localStorage.getItem(key));
  } catch {}
  ids.forEach((id, i) => {
    const input = $(id);
    if (Array.isArray(values) && typeof values[i] === 'string') input.value = values[i];
    input.oninput = () => {
      clearStatus(input);
      persist();
    };
    input.form.onsubmit = (evt) => {
      evt.preventDefault();
      const s = input.value.trim().replace(/−/g, '-').replace(',', '.');
      const v = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s) ? Number(s) : NaN;
      const factor = v / (i ? ratio : mu),
        good = Math.abs(factor - 1) <= 0.01 + 1e-12;
      const at = (f) => Math.abs(factor / f - 1) < 0.015;
      let hint;
      if (!Number.isFinite(v))
        hint = 'Enter a number only. For powers of ten, use e notation, for example 2.5e-12.';
      else if (v <= 0) hint = 'Use a positive magnitude. Check the exponent as well.';
      else if (good)
        hint = i
          ? 'Correct. Explain what you used as the reference.'
          : 'Correct. Keep the unrounded value for the next calculation.';
      else if (!i)
        hint = at(1e30)
          ? 'Include the power of ten when entering the full SI value.'
          : v > 1e-28 || v < 1e-31
            ? 'Check the exponent in the conversion from debye to C m.'
            : 'Multiply the value in debye by the conversion factor once.';
      else if (at(0.01)) hint = 'You have the fraction. How do you express it as a percentage?';
      else if (at(100)) hint = 'Check how many times you multiplied by 100.';
      else if (at(0.5) || at(2)) hint = 'Use the whole separation r and the magnitude of just one charge.';
      else if (at(1e-12) || at(1e3) || at(1e-3))
        hint = 'Convert the separation from picometres to metres before dividing.';
      else if (v < 1e-17)
        hint = 'If your answer is in coulombs, compare it with e before converting to a percentage.';
      else
        hint =
          'Check the separation in metres and the reference dipole er. Divide the measured dipole by that reference.';
      input.setAttribute('aria-invalid', String(!good));
      input.form.dataset.good = good ? 'yes' : 'no';
      input.form.querySelector('output').textContent = hint;
    };
  });
  $('clear').onclick = () => {
    for (const id of ids) {
      $(id).value = '';
      clearStatus($(id));
    }
    persist();
    $('mu').focus();
  };
})();

// H2 · valence MO filling or dipole cancellation.
(() => {
  'use strict';
  const root = document.getElementById('h2');
  if (!root) return;
  const get = (id) => root.querySelector('#h2-' + id);
  const choices = [...get('choices').querySelectorAll('button')];
  const slots = [...root.querySelectorAll('.h2-slot')];
  const pairs = [...get('probe').querySelectorAll('[data-pair]')];
  const key = 'PC2_UE04_H2_V1';
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch (_) {}
  const counts = slots.map((slot, i) => ([1, 2].includes(saved.counts?.[i]) ? saved.counts[i] : 0));
  let choice = saved.choice === 'b' ? 'b' : 'a';
  function remember() {
    try {
      localStorage.setItem(key, JSON.stringify({ choice, counts }));
    } catch (_) {}
  }
  function select(value) {
    choice = value;
    choices.forEach((btn) => {
      const active = btn.getAttribute('aria-controls') === 'h2-' + choice;
      btn.setAttribute('aria-pressed', String(active));
      root.querySelector('#' + btn.getAttribute('aria-controls')).classList.toggle('h2-inactive', !active);
    });
    remember();
  }
  function followHash() {
    const target = location.hash.match(/^#(?:solution-h2|h2-)(a|b)$/);
    if (!target) {
      select(choice);
      return;
    }
    select(target[1]);
    const destination = document.getElementById(location.hash.slice(1));
    if (destination && !destination.hidden) requestAnimationFrame(() => destination.scrollIntoView());
  }
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#solution-h2"]');
    if (link && link.hash === location.hash) followHash();
  });
  choices.forEach((btn) =>
    btn.addEventListener('click', () => select(btn.getAttribute('aria-controls').slice(-1))),
  );
  get('choices').hidden = false;
  followHash();
  window.addEventListener('hashchange', followHash);
  function paint() {
    slots.forEach((slot, i) => {
      slot.querySelector('text').textContent = ['', '↑', '↑↓'][counts[i]];
      slot.setAttribute(
        'aria-label',
        slot.dataset.orbital +
          ', ' +
          ['empty', 'one electron', 'two electrons'][counts[i]] +
          '. Change occupancy.',
      );
    });
    const sum = counts.reduce((a, b) => a + b, 0);
    get('total').textContent = sum + (sum === 1 ? ' electron' : ' electrons');
    get('feedback').textContent = '';
    remember();
  }
  slots.forEach((slot, i) => {
    slot.setAttribute('role', 'button');
    slot.setAttribute('tabindex', '0');
    slot.addEventListener('click', () => {
      counts[i] = (counts[i] + 1) % 3;
      paint();
    });
    slot.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) slot.dispatchEvent(new Event('click'));
      }
    });
  });
  get('clear').addEventListener('click', () => {
    counts.fill(0);
    paint();
  });
  get('check').addEventListener('click', () => {
    get('feedback').textContent =
      counts.reduce((a, b) => a + b, 0) !== 8
        ? 'Recount the outer-shell electrons of both atoms.'
        : counts[4]
          ? 'Check whether a lower level still has room.'
          : 'Correct filling. Now identify the orbitals that affect bond order.';
  });
  get('input').hidden = false;
  paint();
  function showPair(value) {
    pairs.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.pair === value)));
    for (const axis of ['x', 'y', 'z'])
      get(axis).style.display = value === 'all' || value === axis ? '' : 'none';
    get('balance').textContent = {
      x: 'Compare the two horizontal arrows. What remains if you add them?',
      y: 'One arrow points towards you and one points away. How do their lengths compare?',
      z: 'Slide the lower arrow to the tip of the upper one. Where does it end?',
      all: 'Group the six arrows into pairs. What does each pair contribute to the total?',
    }[value];
  }
  pairs.forEach((btn) => btn.addEventListener('click', () => showPair(btn.dataset.pair)));
  showPair('x');
})();
