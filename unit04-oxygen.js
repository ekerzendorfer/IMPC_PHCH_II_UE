// Valence-only numbering and orbital order follow L23, slides 33–34.
(() => {
  const navy = '#162740';
  const indigo = '#4338ca';
  const teal = '#087868';
  const accent = '#b84d24';
  const centre = 356;
  const atomCentres = [124, 588];
  const atomicLines = { width: 36, pitch: 45 };
  const molecularLines = { width: 62, pitch: 74 };
  const atoms = [
    { shell: '2p', y: 143, occupation: [2, 1, 1] },
    { shell: '2s', y: 310, occupation: [2] }
  ];
  // Each member of a degenerate pair has its own line and occupation.
  const orbitals = [
    { name: '2σ', parity: 'u', star: true,  shell: '2p', y: 61,  occupation: [0] },
    { name: '1π', parity: 'g', star: true,  shell: '2p', y: 113, occupation: [1, 1] },
    { name: '1π', parity: 'u', star: false, shell: '2p', y: 173, occupation: [2, 2] },
    { name: '2σ', parity: 'g', star: false, shell: '2p', y: 228, occupation: [2] },
    { name: '1σ', parity: 'u', star: true,  shell: '2s', y: 283, occupation: [2] },
    { name: '1σ', parity: 'g', star: false, shell: '2s', y: 338, occupation: [2] }
  ];

  function spin(x, y, down, colour) {
    const tip = down ? y - 4 : y - 24;
    const tail = down ? y - 24 : y - 4;
    const wing = tip + (down ? -7 : 7);
    return `<path d="M${x} ${tail}V${tip} M${x - 4.5} ${wing}L${x} ${tip}L${x + 4.5} ${wing}"
      fill="none" stroke="${colour}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function levels(x, row, atomic, filled) {
    const { width, pitch } = atomic ? atomicLines : molecularLines;
    const left = x - pitch * (row.occupation.length - 1) / 2;
    const colour = atomic ? indigo : teal;
    return row.occupation.map((count, i) => {
      const position = left + i * pitch;
      const line = `<path d="M${position - width / 2} ${row.y}h${width}" stroke="${colour}" stroke-width="3"/>`;
      if (!filled || count === 0) return line;
      if (count === 1) return line + spin(position, row.y, false, atomic ? navy : accent);
      return line + spin(position - 7, row.y, false, navy) + spin(position + 7, row.y, true, navy);
    }).join('');
  }

  function connections() {
    return orbitals.map(row => {
      const atom = atoms.find(item => item.shell === row.shell);
      const atomEdge = (atomicLines.width + (atom.occupation.length - 1) * atomicLines.pitch) / 2;
      const moleculeEdge = (molecularLines.width + (row.occupation.length - 1) * molecularLines.pitch) / 2;
      return `<path d="M${atomCentres[0] + atomEdge} ${atom.y}L${centre - moleculeEdge} ${row.y}
        M${atomCentres[1] - atomEdge} ${atom.y}L${centre + moleculeEdge} ${row.y}"/>`;
    }).join('');
  }

  function orbitalLabel(row) {
    const offset = row.star ? -5 : 0;
    return `<g transform="translate(${centre + offset} ${row.y + 19})" text-anchor="start">
        <text x="-11" text-anchor="end">${row.name}</text>
        <text x="-10" y="4" font-size="13">${row.parity}</text>
        ${row.star ? '<text x="0" y="-6" font-size="14">∗</text>' : ''}
        <text x="${row.star ? 13 : 3}" font-size="16" font-weight="400">(${row.shell})</text>
      </g>`;
  }

  const descriptions = {
    empty: 'All atomic and molecular orbitals are left empty for you to fill.',
    atomic: 'Each oxygen atom shows a 2s pair and four 2p electrons, one pair and two parallel single spins. The molecular orbitals are empty.',
    ten: 'Each atom shows 2s² 2p⁴. Ten electrons fill the molecular levels through 1πu. The two higher levels are empty.',
    full: 'Each atom shows 2s² 2p⁴. Ten electrons fill the molecular levels through 1πu. Two more electrons occupy the two 1πg star orbitals separately with parallel spins. The highest orbital is empty.'
  };

  for (const host of document.querySelectorAll('[data-oxygen]')) {
    const stage = host.dataset.oxygen;
    if (!Object.hasOwn(descriptions, stage)) continue;
    const description = 'O₂ valence orbital diagram. Energy increases upwards. From low to high, the centre shows 1σg, 1σu star, 2σg, the 1πu pair, the 1πg star pair and 2σu star. ' + descriptions[stage];
    const sides = atomCentres.map(x => `
      <text x="${x}" y="25" fill="${indigo}">O atom · AOs</text>
      ${atoms.map(row => levels(x, row, true, stage !== 'empty') +
        `<text x="${x}" y="${row.y + 21}">${row.shell}</text>`).join('')}`).join('');
    const middle = orbitals.map(row => {
      const isPiStar = row.name === '1π' && row.star;
      const filled = stage === 'full' || (stage === 'ten' && !isPiStar);
      return levels(centre, row, false, filled) + orbitalLabel(row);
    }).join('');
    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 688 374"
        role="img" aria-label="${description}" lang="en"
        style="display:block;width:100%;max-width:740px;height:auto;margin-inline:auto"
        fill="${navy}" font-family="system-ui, sans-serif" font-size="17" font-weight="600" text-anchor="middle">
      <title>O₂ valence orbitals</title>
      <desc>${description}</desc>
      <rect x="261" y="1" width="190" height="372" rx="10" fill="#eff8f6"/>
      <path d="M32 343V50 M26 60L32 50L38 60" fill="none" stroke="${navy}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
      <text transform="translate(21 197) rotate(-90)">Energy</text>
      <g fill="none" stroke="#8595a8" stroke-dasharray="5 4" stroke-width="1.5">${connections()}</g>
      ${sides}
      <text x="${centre}" y="25" fill="${teal}">O₂ molecule · MOs</text>
      ${middle}
    </svg>`;
  }
})();
