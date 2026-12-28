(() => {
  'use strict';
  const root = document.getElementById('c1');
  if (!root) return;
  const byId = (id) => root.querySelector('#' + id);
  const all = (selector) => Array.from(root.querySelectorAll(selector));

  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos,
    rad = pi / 180;
  const dflt = 'Top view. The sketches use the same projected radius. Numbers track identical atoms.';
  let pose = 'top',
    mode = '',
    angle = 0,
    raf = null;
  const el = (name, spec, text = '') =>
    '<' +
    name +
    ' ' +
    Object.entries(spec)
      .map(([k, v]) => k + '="' + v + '"')
      .join(' ') +
    '>' +
    text +
    '</' +
    name +
    '>';
  function draw(place, ammonia, pose, mode, degrees, answer = false) {
    // An orthogonal projection. z is the principal axis. The other test axis
    // is the x line through the central atom. Its direction is fixed in space.
    const yaw = pose === 'top' ? 0 : pose === 'side' ? -0.19 : -0.13;
    const tilt = pose === 'top' ? pi / 2 : pose === 'side' ? 0 : mode === 'three' ? 0.85 : 0.235;
    const size = pose === 'top' ? 99 : pose === 'side' ? 112 : mode === 'three' ? 90 : 105,
      mid = pose === 'top' ? 124 : mode === 'three' ? 104 : 122;
    const project = ([x, y, z]) => {
      const u = x * cos(yaw) - y * sin(yaw),
        v = x * sin(yaw) + y * cos(yaw);
      return [150 + size * u, mid - size * (v * sin(tilt) + z * cos(tilt)), z * sin(tilt) - v * cos(tilt)];
    };
    const rotate = ([x, y, z]) => {
      let t = degrees * rad;
      return mode === 'two'
        ? [x, y * cos(t) - z * sin(t), y * sin(t) + z * cos(t)]
        : [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t), z];
    };
    const initial = [0, 1, 2].map((i) => [
      cos((i * 2 * pi) / 3),
      sin((i * 2 * pi) / 3),
      ammonia ? -0.405 : 0,
    ]);
    const origin = project([0, 0, 0]),
      start = initial.map(project),
      ends = initial.map(rotate).map(project);
    const edge = (a, b, color, width, dash = '') =>
      el('line', {
        x1: a[0],
        y1: a[1],
        x2: b[0],
        y2: b[1],
        stroke: color,
        'stroke-width': width,
        'stroke-linecap': 'round',
        'stroke-dasharray': dash,
      });
    const circ = ([cx, cy], r, fill, stroke, width = 1.5, dash = '') =>
      el('circle', { cx, cy, r, fill, stroke, 'stroke-width': width, 'stroke-dasharray': dash });
    const label = (x, y, t, c, s) =>
      el(
        'text',
        { x, y: y + s * 0.34, fill: c, 'font-size': s, 'text-anchor': 'middle', 'font-weight': 690 },
        t,
      );
    const axis = mode === 'two' ? '#ad4916' : '#474fae';
    let s = '';
    if (mode === 'two') {
      s += edge(project([-1.34, 0, 0]), project([1.34, 0, 0]), axis, 2.4, '6 5');
    } else if (mode === 'three') {
      s += edge(project([0, 0, -1.23]), project([0, 0, 1.23]), axis, 2.5, '6 5');
    }
    if (mode) for (const p of start) s += circ(p, 21, '#d9e7ef30', '#70859f', 1.8, '4 4');
    for (const p of ends)
      s += edge(origin, p, '#8da0b1', 7.6) + edge([origin[0], origin[1] - 1], [p[0], p[1] - 1], '#b8c8d6', 3);
    const outer = ammonia ? 'H' : 'F';
    let atoms = ends.map((p, i) => ({ p, i }));
    atoms.push({ p: origin, i: -1 });
    atoms.sort((a, b) => a.p[2] - b.p[2]);
    for (const { p, i } of atoms) {
      const center = i === -1;
      const r = center ? 17.1 : 15.4;
      const color = center ? (ammonia ? '#22549c' : '#8c4961') : ammonia ? '#f4f8fc' : '#c8f3e5';
      const outline = center ? (ammonia ? '#103f80' : '#7b344f') : ammonia ? '#839cb4' : '#16806b';
      s += circ(p, r, color, outline, 1.5);
      s += label(
        p[0],
        p[1],
        center ? (ammonia ? 'N' : 'B') : outer + ['₁', '₂', '₃'][i],
        center ? 'white' : '#152b44',
        center ? 18 : 16,
      );
    }

    if (answer)
      s += label(
        150,
        225,
        ammonia ? 'H atoms above their original sites' : 'F₂ and F₃ exchange positions',
        '#435975',
        15,
      );
    let desc = (ammonia ? 'NH₃' : 'BF₃') + ' · ' + pose + ' view';
    if (mode)
      desc +=
        ' · ' + degrees + '° ' + (mode === 'two' ? 'about a perpendicular line' : 'about the main axis');
    if (answer)
      desc = ammonia
        ? 'After the half-turn all three H atoms are on the opposite side of the plane through N.'
        : 'The half-turn leaves B and F1 fixed and swaps F2 and F3.';
    const svg = el('svg', { viewBox: '0 0 300 245', role: 'img', 'aria-label': desc }, s);
    byId(place).innerHTML = svg;
  }
  function paint() {
    draw('a', true, pose, mode, angle);
    draw('b', false, pose, mode, angle);
    byId('pos').value = angle;
    byId('angle').textContent = angle + '°';
  }
  function pause() {
    if (raf !== null) cancelAnimationFrame(raf);
    raf = null;
    byId('play').textContent = 'Play';
  }
  function status() {
    const obs = byId('observation');
    if (mode) {
      const end = angle === Number(byId('pos').max);
      obs.textContent =
        (mode === 'two'
          ? 'The orange line passes through the central atom.'
          : 'The blue line is the principal axis.') + ' Dashed rings mark the starting positions.';
      byId('c1-guide').textContent = end
        ? mode === 'two'
          ? 'Where is each outer atom now? Which atoms stayed on the axis? Compare the three starting positions with the three final positions.'
          : 'Which positions are occupied again? Follow atom 1 to its new position.'
        : 'Move the slider or press Play. Compare the starting and final positions. Intermediate positions are for tracking the atoms.';
    } else {
      obs.textContent =
        pose === 'top'
          ? dflt
          : pose === 'tilt'
            ? 'Tilted view. Trace the triangle of outer atoms. Where is the central atom relative to it?'
            : 'Side view. Trace a horizontal line through each central atom. On which side of it are the outer atoms?';
      byId('c1-guide').textContent =
        'Choose a rotation to test your prediction. The camera moves to an oblique view so that all three outer atoms are visible.';
    }
  }
  function setup(view, test) {
    pause();
    pose = view;
    mode = test;
    angle = 0;
    byId('scrub').hidden = !mode;
    byId('pos').max = mode === 'three' ? 120 : 180;
    all('[data-pose]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === pose)));
    all('[data-test]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.test === mode)));
    paint();
    status();
  }
  all('[data-pose]').forEach((b) => (b.onclick = () => setup(b.dataset.pose, '')));
  all('[data-test]').forEach((b) => (b.onclick = () => setup('tilt', b.dataset.test)));
  byId('reset').onclick = () => setup('top', '');
  byId('pos').oninput = (e) => {
    pause();
    angle = Number(e.target.value);
    paint();
    status();
  };
  byId('end').onclick = () => {
    pause();
    angle = +byId('pos').max;
    paint();
    status();
  };
  byId('play').onclick = () => {
    if (raf !== null) {
      pause();
      return;
    }
    const max = +byId('pos').max;
    if (angle === max) angle = 0;
    const from = angle,
      t0 = performance.now();
    byId('play').textContent = 'Pause';
    status();
    function tick(t) {
      angle = Math.min(max, Math.max(from, Math.round(from + (t - t0) * 0.061)));
      paint();
      if (angle === max) {
        pause();
        status();
      } else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  };
  const targets = { a: ['c3', '0', 'c3v'], b: ['c3', '3', 'd3h'] };
  const names = { a: 'NH₃', b: 'BF₃' };
  const fields = all('.responses input');
  // Keep the pair's sketches and checks independent of the solution release.
  const progressKey = 'PC2_UE04_C1_V1';
  try {
    const values = JSON.parse(localStorage.getItem(progressKey));
    fields.forEach((i) => {
      if (typeof values?.[i.id] === 'string') i.value = values[i.id].slice(0, 12);
    });
  } catch {
    /* Continue without saved entries. */
  }
  function saveEntries() {
    try {
      const values = Object.fromEntries(fields.map((i) => [i.id, i.value]));
      if (fields.some((i) => i.value)) localStorage.setItem(progressKey, JSON.stringify(values));
      else localStorage.removeItem(progressKey);
    } catch {
      /* Local storage may be disabled. */
    }
  }
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/₃/g, '3')
      .replace(/₂/g, '2')
      .replace(/ᵥ/g, 'v')
      .replace(/ₕ/g, 'h')
      .replace(/[\s_{}]/g, '');
  const result = byId('result'),
    original = result.textContent;
  function unmark(i) {
    i.removeAttribute('aria-invalid');
    i.classList.remove('good', 'retry');
  }
  fields.forEach((i) => {
    i.autocomplete = 'off';
    i.maxLength = 12;
    i.oninput = () => {
      saveEntries();
      unmark(i);
      result.textContent = original;
    };
    i.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        byId('check').click();
      }
    };
  });
  byId('clear').onclick = () => {
    fields.forEach((i) => {
      i.value = '';
      unmark(i);
    });
    result.textContent = original;
    saveEntries();
    fields[0].focus();
  };
  byId('check').onclick = () => {
    let n = 0,
      count = 0,
      issues = [];
    for (const input of fields) {
      unmark(input);
      const mol = input.id[0],
        row = Number(input.id[1]),
        raw = clean(input.value);
      if (!raw) continue;
      count++;
      if (raw === targets[mol][row]) {
        input.classList.add('good');
        n++;
      } else {
        input.classList.add('retry');
        input.setAttribute('aria-invalid', 'true');
        issues.push(
          names[mol] +
            ' · ' +
            [
              'Axis — use C and the highest order. What turn takes one outer atom to the next?',
              'Crosswise axes — count the lines that pass the half-turn test. Where do the outer atoms land?',
              'Point group — check the C₂ branch first, then test the mirror planes.',
            ][row],
        );
      }
    }
    result.textContent =
      n === 6
        ? 'All six entries match. Now justify the dipole directions on paper.'
        : count
          ? [
              n +
                ' of ' +
                count +
                ' checked entries correct.' +
                (count < 6 ? ' Complete the empty fields.' : ''),
              ...issues,
            ].join('\n')
          : 'Enter at least one result. You can check one entry at a time.';
  };
  let restore;
  window.addEventListener('beforeprint', () => {
    pause();
    restore = [mode, angle, pose];
    mode = '';
    pose = 'top';
    angle = 0;
    paint();
    status();
  });
  window.addEventListener('afterprint', () => {
    if (restore) {
      [mode, angle, pose] = restore;
      paint();
      status();
    }
  });

  window.addEventListener('pagehide', pause);
  window.addEventListener('hashchange', pause);
  setup('top', '');
  const solution = byId('solution-c1');
  solution.addEventListener('toggle', () => {
    if (!solution.hidden && solution.open) {
      draw('aa', true, 'tilt', 'two', 180, true);
      draw('bb', false, 'tilt', 'two', 180, true);
    }
  });
})();
