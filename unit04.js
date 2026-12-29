(() => {
  'use strict';

  // Each guided step has its own illustration. Closing the last one restores the blank sheet.
  function followSteps(section, render) {
    const steps = [...section.querySelectorAll('.steps details')];
    for (const step of steps) {
      step.addEventListener('toggle', () => {
        if (step.open) {
          for (const peer of steps) {
            if (peer !== step) peer.open = false;
          }
        }
        render(steps.findIndex(item => item.open) + 1);
      });
    }
    render(steps.findIndex(item => item.open) + 1);
  }

  const oxygen = document.querySelector('#g1');
  if (oxygen) {
    const drawings = oxygen.querySelectorAll('[data-oxygen]');
    const captions = oxygen.querySelectorAll('figcaption span');
    followSteps(oxygen, current => {
      drawings.forEach((drawing, i) => { drawing.hidden = i !== current; });
      captions.forEach((caption, i) => { caption.hidden = i !== current; });
    });
  }

  // The lecture measures heights from alpha in B = |beta|. A radius spans 2B.
  const orbitals = Array.from({ length: 7 }, (_, m) => {
    const angle = m * 2 * Math.PI / 7 - Math.PI / 2;
    const height = 2 * Math.sin(angle);
    return {
      m, group: Math.min(m, 7 - m), height,
      x: 172 + 112 * Math.cos(angle), y: 170 - 56 * height
    };
  });

  function decimal(value) {
    return (value < 0 ? '−' : '+') + Math.abs(value).toFixed(2);
  }

  function electrons(x, y) {
    return `<path class="electron" d="M${x - 5} ${y - 4}v-18m-4 5l4 -5 4 5
      M${x + 5} ${y - 22}v18m-4 -5l4 5 4 -5"/>`;
  }

  // Localised double bonds 1–2, 3–4, 5–6 and formal charge on the remaining carbon.
  function resonanceForm() {
    const points = r => orbitals.map(({x, y}) =>
      [455 + r * (x - 172), 143 + r * (y - 170)].join(','));
    const inside = points(.55);
    return `<text x="455" y="37">C₇H₇⁺</text>
      <polygon class="structure" points="${points(.67).join(' ')}"/>
      <path class="structure" d="${[1, 3, 5].map(i => 'M' + inside[i] + 'L' + inside[i+1]).join(' ')}"/>
      <text x="455" y="244" class="charge">+</text>
      <text x="455" y="285" class="guide-label">One resonance form</text>`;
  }

  function frostDiagram(stage, chosen, checked) {
    const points = orbitals.map(o => o.x + ',' + o.y).join(' ');
    const descriptions = [];
    let svg = `<path class="axis" d="M24 296V40m-5 7 5 -7 5 7"/>
      <text x="24" y="29">E</text>
      <circle class="circumference" cx="172" cy="170" r="112"/>`;
    if (stage) svg += `<polygon points="${points}"/>`;
    svg += `<path class="centre" d="M39 170H${stage ? 566 : 300}"/>
      <text x="${stage ? 581 : 315}" y="175">α</text>`;
    if (!stage) {
      svg += resonanceForm() + `<text x="172" y="34">Frost circle</text>
        <path class="radius" d="M172 171V278M167 177L172 171L177 177M167 272L172 278L177 272"/>
        <text x="196" y="230">2B</text>`;
    } else {
      svg += `<text x="172" y="24">m</text><text x="395" y="24">π orbitals</text>
        <text x="535" y="24">${stage === 1 ? 'Lines' : '(E − α) / B'}</text>`;
      for (const { group, x, y, height } of orbitals.slice(0, 4)) {
        const filled = stage === 3 && group < 2;
        const hidden = stage === 2 && group > 1 && !checked.has(group);
        const number = stage === 1 ? (group ? '2' : '1') : hidden ? '?' : decimal(height);
        const members = group === 0 ? '0' : group + ' and ' + (7 - group);
        descriptions.push(`m = ${members}, ${stage === 1 ? number + ' orbital(s)' : hidden ? 'height unknown' : 'height ' + number}${filled ? ', two electrons per orbital' : ''}`);
        svg += `<g class="${chosen === group ? 'selected' : ''}">
          <path class="guide" d="M${x} ${y}H${group === 0 ? 363 : 327}"/>
          <text x="535" y="${y + 6}" class="value">${number}</text>`;
        for (const centre of group === 0 ? [395] : [359, 431]) {
          svg += `<path class="orbital" d="M${centre - 24} ${y}h48"/>`;
          if (filled) svg += electrons(centre, y);
        }
        svg += '</g>';
      }
    }
    for (const { m, group, x, y } of orbitals) {
      if (!stage && m !== 0) continue;
      const labelX = 172 + (x - 172) * 1.17;
      const labelY = 170 + (y - 170) * 1.17;
      svg += `<g class="${chosen === group ? 'selected' : ''}">
        <circle class="vertex" cx="${x}" cy="${y}" r="5"/>
        <text x="${labelX}" y="${labelY + 5}">${stage ? m : 'm = 0'}</text></g>`;
    }
    const label = stage ? 'Heptagon with m = 0 at the bottom. ' + descriptions.join('. ')
      : 'Circle with its lowest vertex at m = 0. Tropylium has three double bonds and a positive charge in one resonance form.';
    return `<svg role="img" aria-label="${label}" viewBox="0 0 600 325" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
  }

  const dialog = document.querySelector('.magnifier');
  const enlarged = dialog.querySelector('.zoom-content');
  for (const trigger of document.querySelectorAll('.zoom')) {
    if (!dialog.showModal) { trigger.hidden = true; continue; }
    trigger.addEventListener('click', () => {
      const figure = trigger.closest('figure');
      const drawing = figure.querySelector('[data-oxygen]:not([hidden]) svg, .ring svg');
      dialog.querySelector('#zoom-title').textContent = trigger.parentNode.firstChild.textContent.trim();
      enlarged.classList.toggle('ring', Boolean(figure.querySelector('.ring')));
      enlarged.replaceChildren(drawing.cloneNode(true));
      dialog.showModal();
      enlarged.scrollLeft = enlarged.classList.contains('ring') ? 0 : (enlarged.scrollWidth - enlarged.clientWidth) / 2;
    });
  }
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => enlarged.replaceChildren());

  const lesson = document.querySelector('#g2');
  if (!lesson) return;
  const board = lesson.querySelector('.board');
  const picker = board.querySelector('.level-picker');
  const test = board.querySelector('.height-test');
  const feedback = board.querySelector('#height-feedback');
  const inputs = [2,3].map(i => board.querySelector('#frost-h' + i));
  const checked = new Set();
  let stage = 0;
  let chosen = null;

  function redraw() {
    picker.hidden = stage === 0;
    test.hidden = stage !== 2;
    const missing = stage === 2 && checked.size < 2;
    const all = picker.querySelector('[data-m="all"]');
    all.textContent = missing ? 'Reveal both' : 'All';
    for (const button of picker.querySelectorAll('button')) {
      const match = chosen === null ? (!missing && button === all) : button.dataset.m === String(chosen);
      button.setAttribute('aria-pressed', String(match));
    }
    board.querySelector('.ring').innerHTML = frostDiagram(stage, chosen, checked);
    const caption = board.querySelector('figcaption');
    if (!stage) {
      caption.textContent = 'Draw a regular heptagon inside the circle with one vertex at the bottom. The positive charge is spread over the ring.';
    } else if (stage === 1) {
      caption.textContent = chosen === null ? 'Count the lines from the bottom up. There are 1 + 2 + 2 + 2 orbitals.'
        : chosen === 0 ? 'A single vertex at the bottom gives one orbital.'
        : 'Vertices ' + chosen + ' and ' + (7 - chosen) + ' have the same height. Draw two separate lines side by side.';
    } else if (chosen === null) {
      caption.textContent = stage === 3 ? 'Six arrows fill three orbitals. The two upper pairs of orbitals remain empty.'
        : missing ? 'Calculate the two missing heights. Enter your values below or select a pair to reveal its answer.'
        : 'All heights are shown. Add the electrons on paper before opening step 3.';
    } else {
      const indices = chosen === 0 ? '0' : chosen + ' and ' + (7 - chosen);
      const note = stage === 2 ? (chosen ? 'Two orbitals.' : 'One orbital.')
        : ['One orbital, two electrons.', 'Two orbitals, four electrons.', 'Two empty orbitals.', 'Two empty orbitals.'][chosen];
      caption.textContent = 'm = ' + indices + ' · Height ' + decimal(orbitals[chosen].height) + ' in units of B. ' + note;
    }
  }

  picker.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    chosen = button.dataset.m === 'all' ? null : Number(button.dataset.m);
    if (stage === 2) {
      if (chosen === null) { checked.add(2); checked.add(3); }
      else if (chosen > 1) checked.add(chosen);
    }
    redraw();
  });

  function check(input, m) {
    const raw = input.value.trim().replace('−', '-').replace(',', '.');
    if (!raw) return null;
    const value = Number(raw);
    const target = orbitals[m].height;
    let hint = '';
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw) || !Number.isFinite(value)) {
      hint = 'Enter a number without units.';
    } else if (Math.abs(value - target) < .005) {
      checked.add(m);
    } else if (value < 0) {
      hint = 'Check the sign. This vertex lies above α.';
    } else if (Math.abs(value - target / 2) < .005) {
      hint = 'Remember the factor 2 for the radius.';
    } else if (Math.abs(value - orbitals[5-m].height) < .005) {
      hint = 'This is the other height. Check the index m.';
    } else {
      hint = 'Use DEG and enter 2*sin(' + m + '*360/7-90). Round only at the end.';
    }
    input.setAttribute('aria-invalid', String(Boolean(hint)));
    return 'm = ' + m + ' · ' + (hint || 'Correct.');
  }
  test.addEventListener('submit', event => {
    event.preventDefault();
    const messages = inputs.map((input,i) => check(input, i + 2)).filter(Boolean);
    const wrong = inputs.findIndex(input => input.getAttribute('aria-invalid') === 'true');
    feedback.dataset.kind = wrong >= 0 ? 'retry' : messages.length ? 'pass' : '';
    feedback.textContent = messages.join(' ') || 'Enter one or both heights to check your work.';
    chosen = wrong >= 0 ? wrong + 2 : messages.length === 1 ? (inputs[0].value.trim() ? 2 : 3) : null;
    redraw();
  });
  test.addEventListener('input', event => {
    feedback.textContent = '';
    event.target.removeAttribute('aria-invalid');
  });
  followSteps(lesson, current => {
    if (stage !== current) {
      checked.clear();
      test.reset();
      feedback.textContent = '';
      for (const input of inputs) input.removeAttribute('aria-invalid');
    }
    stage = current;
    chosen = current === 1 ? 1 : null;
    redraw();
  });
})();
