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

  // Relative energies in units B = |β|. The centre is α and the radius represents 2B.
  const orbitals = Array.from({ length: 7 }, (_, m) => {
    const angle = 2 * Math.PI * m / 7;
    return {
      m,
      group: Math.min(m, 7 - m),
      height: -2 * Math.cos(angle),
      x: 172 + 112 * Math.sin(angle),
      y: 170 + 112 * Math.cos(angle)
    };
  });

  function decimal(value) {
    return (value < 0 ? '−' : '+') + Math.abs(value).toFixed(3);
  }

  function electrons(x, y) {
    return `<path class="electron" d="M${x - 5} ${y - 4}v-18m-4 5l4 -5 4 5
      M${x + 5} ${y - 22}v18m-4 -5l4 5 4 -5"/>`;
  }

  function frostDiagram(stage, unit, chosen) {
    const unitLabel = unit === 1 ? '|β|' : '2|β|';
    const showLevels = stage >= 2;
    const points = orbitals.map(o => o.x + ',' + o.y).join(' ');
    const descriptions = [];
    let svg = `<path class="axis" d="M24 296V40m-5 7 5 -7 5 7"/>
      <text x="24" y="29">E</text>
      <circle class="circumference" cx="172" cy="170" r="112"/>
      <path class="centre" d="M39 170H566"/>
      <text x="581" y="175">α</text>`;
    if (stage > 0) svg += `<polygon points="${points}"/>`;
    if (showLevels) {
      svg += `<text x="395" y="25">π orbitals</text>
        <text x="535" y="25">(E − α) / ${unitLabel}</text>`;
      for (const level of orbitals.slice(0, 4)) {
        const { group, x, y, height } = level;
        const filled = stage === 3 && group < 2;
        const highlight = chosen === group;
        const answerHidden = stage === 2 && group > 1 && !checked.has(group);
        const number = answerHidden ? '?' : decimal(height / unit);
        const members = group === 0 ? '0' : group + ', ' + (7 - group);
        descriptions.push(`m = ${members} at ${number}${filled ? ', doubly occupied per orbital' : ''}`);
        svg += `<g class="${highlight ? 'selected' : ''}">
          <path class="guide" d="M${x} ${y}H466"/>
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
        <text x="${labelX}" y="${labelY + 5}">${m}</text></g>`;
    }
    if (!showLevels) {
      svg += `<text x="437" y="105" class="guide-label">${stage ? 'Which pairs' : 'Draw a regular'}</text>
        <text x="437" y="131" class="guide-label">${stage ? 'share a height?' : 'heptagon.'}</text>
        <text x="437" y="220">m = 0</text>
        <path class="guide" d="M437 231V282H182"/>`;
    }
    const label = showLevels ? 'Relative energies in ' + unitLabel + '. ' + descriptions.join('. ')
      : stage ? 'Heptagon with m = 0 at the bottom, numbered anticlockwise.' : 'Circle with its lowest vertex marked zero.';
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
  const units = board.querySelector('.switch');
  const picker = board.querySelector('.level-picker');
  let stage = 0;
  let unit = 1;
  let chosen = null;
  const checked = new Set();

  function redraw() {
    units.hidden = picker.hidden = stage < 2;
    for (const button of units.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', Number(button.dataset.unit) === unit);
    }
    for (const button of picker.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button.dataset.m === String(chosen ?? 'all'));
    }
    board.querySelector('.ring').innerHTML = frostDiagram(stage, unit, chosen);
    const caption = board.querySelector('figcaption');
    if (stage === 0) {
      caption.textContent = 'The centre line is α. Place the first vertex at the bottom of the circle.';
    } else if (stage === 1) {
      caption.textContent = 'The labels are orbital indices m. Each vertex stands for one π orbital.';
    } else {
      const unitName = unit === 1 ? '|β|' : '2|β|';
      if (chosen === null) {
        const note = stage === 3 ? 'Six electrons occupy the three lowest orbitals.'
          : checked.size < 2 ? 'Calculate m = 2 and 3, then select each pair to check.' : 'Select a pair to trace its height.';
        caption.textContent = note + ' Heights are in units of ' + unitName + '.';
      } else {
        const indices = chosen === 0 ? '0' : chosen + ' and ' + (7 - chosen);
        const count = chosen === 0 ? 'One orbital' : 'Two orbitals';
        const height = decimal(orbitals[chosen].height / unit);
        caption.textContent = count + ' at m = ' + indices + '. E − α ≈ ' + height + ' × ' + unitName + '.';
      }
    }
  }

  units.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    unit = Number(button.dataset.unit);
    redraw();
  });
  picker.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    chosen = button.dataset.m === 'all' ? null : Number(button.dataset.m);
    if (chosen > 1) checked.add(chosen);
    redraw();
  });
  followSteps(lesson, current => {
    if (stage !== current) checked.clear();
    stage = current;
    chosen = null;
    if (stage < 2) unit = 1;
    redraw();
  });
})();
