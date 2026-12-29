// R1 · shared by the exercise page and the offline course file.
(() => {
  'use strict';
  if (!document.getElementById('r1-model')) return;
  // Orthographic software renderer. Real hydrogenic 3d angular functions share
  // one radial factor r^2 exp(-2r) in scaled coordinates. No external libraries.
  const orbitals3d = (() => {
    const pi = Math.PI,
      s = Math.sin,
      c = Math.cos,
      sqrt = Math.sqrt,
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const vec = (a, b, t) => a.map((v, i) => v + b[i] * t);
    const norm = (a) => a.map((v) => v / Math.hypot(...a));
    const mul = (a, f) => a.map((v) => v * f);
    const xyz = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [x, y, z] = xyz;
    const basis = [
      [x, y, z],
      [x, z, y],
      [y, z, x],
      [x, y, z],
      [z, x, y],
    ];
    const meshCache = new Map(),
      iso = 0.044;
    // |Q(unit direction)| = iso * exp(2r)/r^2. The inner and outer
    // roots meet at the ends of each component in the parametrisation.
    function h(r) {
      return (iso * Math.exp(2 * r)) / (r * r);
    }
    function root(A, a, b) {
      const first = h(a) > A;
      for (let i = 0; i < 50; i++) {
        let m = (a + b) / 2;
        if (h(m) > A === first) a = m;
        else b = m;
      }
      return (a + b) / 2;
    }
    function makeMesh(orb) {
      const pts = [],
        tri = [];
      const [u, v, w] = basis[orb],
        axial = orb === 4,
        K = Math.sqrt(3) / 2;
      const p = orb < 3 ? norm(vec(u, v, 1)) : u,
        q = orb < 3 ? norm(vec(u, v, -1)) : v;
      function patch(A, a, b, d, phase, ring = false) {
        const start = pts.length / 7,
          m = ring ? 84 : 48,
          n = ring ? 32 : 44;
        const lo = root(A, 0.001, 1),
          hi = root(A, 1, 5);
        for (let j = 0; j <= n; j++) {
          const r = (lo + hi) / 2 - ((hi - lo) / 2) * c((pi * j) / n),
            H = Math.min(A, h(r));
          for (let i = 0; i < m; i++) {
            let t = (2 * pi * i) / m,
              cs = c(t),
              sn = s(t);
            let L, grad;
            if (ring) {
              const zz = phase * sqrt(Math.max(0, (0.5 - H) / 1.5)),
                rho = sqrt(1 - zz * zz);
              L = [rho * cs, rho * sn, zz];
              grad = [L[0], L[1], -2 * zz];
            } else {
              const B = axial ? 0.5 : K,
                C = axial ? 0.5 : 0;
              const k = sqrt(Math.max(0, (A - H) / (A + B * cs * cs + C * sn * sn)));
              const ca = sqrt(1 - k * k),
                cb = k * cs,
                cd = k * sn;
              L = a.map((val, l) => val * ca + b[l] * cb + d[l] * cd);
              grad = a.map((val, l) => 2 * (A * val * ca - B * b[l] * cb - C * d[l] * cd));
            }
            const N = norm(L.map((val, l) => 2 * r * H * val - grad[l]));
            pts.push(r * L[0], r * L[1], r * L[2], ...N, ring ? -1 : phase);
            if (j < n) {
              const a0 = start + j * m + i,
                a1 = start + j * m + ((i + 1) % m);
              tri.push(a0, a1, a0 + m, a1, a1 + m, a0 + m);
            }
          }
        }
      }
      for (const sign of [-1, 1]) {
        patch(axial ? 1 : K, mul(p, sign), q, w, 1);
        if (axial) patch(0.5, z, x, y, sign, true);
        else patch(K, mul(q, sign), p, w, -1);
      }
      return { pts: new Float32Array(pts), tri: new Uint16Array(tri), screen: new Float32Array(pts.length) };
    }
    const colours = [
      [19, 164, 154],
      [100, 91, 209],
      [236, 155, 47],
      [86, 109, 139],
    ];
    function render(canvas, orb, az, el, ligands, cage, fast = false, width = 0) {
      const size = canvas.getBoundingClientRect();
      const W =
        width ||
        Math.max(
          300,
          Math.min(
            fast ? 560 : 1320,
            Math.round(size.width * (fast ? 1 : Math.min(2.35, Math.max(1.7, devicePixelRatio)))),
          ),
        );
      const H = width ? width : Math.round((W * size.height) / Math.max(1, size.width));
      if (!H || H < 2) return;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d'),
        im = ctx.createImageData(W, H),
        pix = im.data;
      const depth = new Float32Array(W * H).fill(-100);
      const a = (az * pi) / 180,
        e = (el * pi) / 180,
        U = [c(a), s(a), 0],
        V = [-s(a) * s(e), c(a) * s(e), c(e)],
        Z = [s(a) * c(e), -c(a) * c(e), s(e)];
      const midX = W / 2,
        midY = H / 2,
        R = 3.48,
        scale = Math.min(W, H) / 8.62;
      const project = (b) => [midX + scale * dot(U, b), midY - scale * dot(V, b), dot(Z, b)];
      const label = width
        ? W / 24
        : (Math.max(12, Math.min(15, Math.round(size.height * 0.041))) * W) / size.width;
      function shade(j, i, nx, ny, nz, zz) {
        const l = Math.max(0, -0.39 * nx + 0.61 * ny + 0.688 * nz);
        const gloss = Math.pow(Math.max(0, -0.214 * nx + 0.33 * ny + 0.919 * nz), 33);
        const power = (0.64 + 0.47 * l + 0.075 * nz) * (0.945 + 0.026 * zz);
        const shine = 66 * gloss + 23 * Math.pow(Math.max(0, 1 - nz), 3) + 22 * l * l;
        const k = j << 2,
          t = colours[i];
        pix[k] = power * t[0] + shine;
        pix[k + 1] = power * t[1] + shine;
        pix[k + 2] = power * t[2] + shine;
        pix[k + 3] = 255;
      }
      if (!meshCache.has(orb)) meshCache.set(orb, makeMesh(orb));
      const { pts: P, tri: T, screen: S } = meshCache.get(orb);
      for (let i = 0; i < P.length; i += 7) {
        const x = P[i],
          y = P[i + 1],
          z = P[i + 2],
          nx = P[i + 3],
          ny = P[i + 4],
          nz = P[i + 5];
        S[i] = midX + scale * (x * U[0] + y * U[1]);
        S[i + 1] = midY - scale * (x * V[0] + y * V[1] + z * V[2]);
        S[i + 2] = x * Z[0] + y * Z[1] + z * Z[2];
        S[i + 3] = nx * U[0] + ny * U[1];
        S[i + 4] = nx * V[0] + ny * V[1] + nz * V[2];
        S[i + 5] = nx * Z[0] + ny * Z[1] + nz * Z[2];
      }
      for (let t = 0; t < T.length; t += 3) {
        const A = T[t] * 7,
          B = T[t + 1] * 7,
          C = T[t + 2] * 7;
        const x0 = S[A],
          y0 = S[A + 1],
          xb = S[B],
          yb = S[B + 1],
          xc = S[C],
          yc = S[C + 1];
        const x1 = xb - x0,
          y1 = yb - y0,
          x2 = xc - x0,
          y2 = yc - y0,
          det = x1 * y2 - x2 * y1;
        if (Math.abs(det) < 0.00001) continue;
        const xMin = Math.ceil(Math.min(x0, xb, xc)),
          xMax = Math.floor(Math.max(x0, xb, xc)),
          yMin = Math.ceil(Math.min(y0, yb, yc)),
          yMax = Math.floor(Math.max(y0, yb, yc));
        const dx1 = y2 / det,
          dx2 = -y1 / det,
          dy1 = -x2 / det,
          dy2 = x1 / det;
        const phase = P[A + 6] > 0 ? 0 : 1;
        for (let y = yMin; y <= yMax; y++) {
          let b = (xMin - x0) * dx1 + (y - y0) * dy1,
            d = (xMin - x0) * dx2 + (y - y0) * dy2;
          for (let x = xMin; x <= xMax; x++, b += dx1, d += dx2) {
            const f = 1 - b - d;
            if (b < -0.00001 || d < -0.00001 || f < -0.00001) continue;
            const j = y * W + x,
              zz = f * S[A + 2] + b * S[B + 2] + d * S[C + 2];
            if (zz <= depth[j]) continue;
            depth[j] = zz;
            shade(
              j,
              phase,
              f * S[A + 3] + b * S[B + 3] + d * S[C + 3],
              f * S[A + 4] + b * S[B + 4] + d * S[C + 4],
              f * S[A + 5] + b * S[B + 5] + d * S[C + 5],
              zz,
            );
          }
        }
      }
      function sphere(pt, rad, colour) {
        const [x0, y0, z0] = pt,
          r = rad * scale;
        for (let y = Math.ceil(y0 - r); y <= y0 + r; y++)
          for (let x = Math.ceil(x0 - r); x <= x0 + r; x++) {
            const ux = (x - x0) / r,
              uy = (y0 - y) / r,
              rem = 1 - ux * ux - uy * uy;
            if (rem < 0) continue;
            const uz = sqrt(rem),
              zz = z0 + uz * rad,
              j = y * W + x;
            if (zz > depth[j]) {
              depth[j] = zz;
              shade(j, colour, ux, uy, uz, zz);
            }
          }
      }
      sphere([midX, midY, 0], 0.18, 3);
      const sites = [];
      let hidden = '';
      for (let i = 0; i < 3; i++) {
        if (Math.abs(Z[i]) > 0.985) {
          hidden = 'xyz'[i];
          continue;
        }
        for (let sign of [1, -1]) {
          const b = mul(xyz[i], R * sign),
            pos = project(b);
          sites.push({ i, sign, b, pos });
          if (ligands) sphere(pos, 0.255, 2);
        }
      }
      ctx.putImageData(im, 0, 0);
      // Hide line segments behind the true rendered surface. Thin edges are only guides.
      function segment(from, to, edge) {
        const [x, y, z] = from,
          dx = to[0] - x,
          dy = to[1] - y,
          dz = to[2] - z,
          n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
        ctx.lineWidth = label * (edge ? 0.065 : 0.092);
        ctx.strokeStyle = edge ? 'rgba(75,107,144,.30)' : 'rgba(52,79,106,.69)';
        ctx.setLineDash(edge ? [label * 0.29, label * 0.22] : []);
        ctx.beginPath();
        let run = false;
        for (let j = 0; j <= n; j++) {
          const f = j / n,
            xx = x + dx * f,
            yy = y + dy * f,
            visible = depth[Math.round(yy) * W + Math.round(xx)] <= z + dz * f;
          if (visible) {
            if (run) ctx.lineTo(xx, yy);
            else ctx.moveTo(xx, yy);
          }
          run = visible;
        }
        ctx.stroke();
      }
      if (cage && ligands)
        sites.forEach((g, i) =>
          sites.slice(i + 1).forEach((k) => {
            if (g.i !== k.i) segment(g.pos, k.pos, true);
          }),
        );
      for (let g of sites) segment([midX, midY, 0], g.pos, false);
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 650 ' + label + 'px system-ui';
      ctx.lineWidth = label * 0.24;
      ctx.strokeStyle = '#f7fbff';
      ctx.fillStyle = '#213950';
      const used = [];
      for (let g of sites.filter((g) => g.sign === 1)) {
        const [px, py] = g.pos,
          dx = px - midX,
          dy = py - midY,
          len = Math.hypot(dx, dy);
        let tx = px + (dx / len) * 0.545 * scale,
          ty = py + (dy / len) * 0.545 * scale;
        if (used.some(([u, v]) => Math.hypot(tx - u, ty - v) < 1.3 * label)) {
          tx -= (dy / len) * label * 1.35;
          ty += (dx / len) * label * 1.35;
        }
        tx = Math.max(label, Math.min(W - label, tx));
        ty = Math.max(label * 0.76, Math.min(H - label * 0.8, ty));
        used.push([tx, ty]);
        const str = 'xyz'[g.i];
        ctx.strokeText(str, tx, ty);
        ctx.fillText(str, tx, ty);
      }
      return hidden;
    }
    return { render };
  })();

  const $ = (id) => document.getElementById('r1-' + id);
  const all = (s) => Array.from($('model').querySelectorAll(s));
  const press = (s, key, val) =>
    all(s).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[key] === String(val))));
  const canvas = $('scene'),
    names = ['xy', 'xz', 'yz', 'x²−y²', 'z²'];
  const name = (i) => 'd<sub>' + names[i] + '</sub>';
  const descriptions = [
    'Its four lobes lie in the xy plane, halfway between the x and y axes.',
    'Its lobes point between x and z. Look along y to see all four lobes.',
    'Its lobes point between y and z. Look along x to see all four lobes.',
    'The four lobes point directly towards the ligand positions on the x and y axes.',
    'Two axial lobes point along z. The ring in the xy plane has the opposite phase. All three regions belong to one orbital.',
  ];
  const views = { tilt: [20, 55], z: [0, 90], x: [90, 0], y: [180, 0], ring: [32, 17] };
  let az = 20,
    el = 55,
    orb = 0,
    mode = 'tilt',
    drag = null,
    frame = 0;
  function render(fast = false) {
    if ($('model').hidden || !canvas.clientWidth) return;
    const on = $('ligands').checked;
    const hidden = orbitals3d.render(canvas, orb, az, el, on, $('cage').checked, fast);
    const msg = !on
      ? 'Ligand markers are hidden. The coordinate axes remain fixed to the orbital.'
      : hidden
        ? 'The two ligands along ' + hidden + ' are hidden to reveal the other four.'
        : 'Six equivalent sites surround the metal. Dashed edges are guides.';
    $('viewnote').textContent =
      on && !hidden && !$('cage').checked ? 'Six equivalent ligand sites surround the metal centre.' : msg;
    canvas.setAttribute('aria-label', 'Rotatable d ' + names[orb] + ' orbital. ' + $('viewnote').textContent);
    press('[data-view]', 'view', mode);
  }
  function request(fast = false) {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      render(fast);
    });
  }
  function view(id) {
    mode = id;
    [az, el] = views[id];
    request();
  }
  function chart() {
    const v = Number($('amount').value) / 100,
      high = orb >= 3,
      d = (high ? 0.6 : -0.4) * v;
    const gap = 150 * v,
      Y = 134,
      up = Y - 0.6 * gap,
      down = Y + 0.4 * gap;
    const sub = (n) => '<tspan dy="4" font-size="12">' + n + '</tspan>';
    const energy = (q) => (q === 0 ? '0' : (q < 0 ? '−' : '+') + Math.abs(q).toFixed(2));
    let out =
      '<g font-family="system-ui,sans-serif" fill="#485e73" text-anchor="middle" font-weight="570" font-size="15">';
    function txt(x, y, text, extra = '') {
      return '<text x="' + x + '" y="' + y + '" ' + extra + '>' + text + '</text>';
    }
    const rule = (x, y, x2, y2, extra = '') =>
      '<path d="M' +
      x +
      ' ' +
      y +
      ' L' +
      x2 +
      ' ' +
      y2 +
      '" fill="none" stroke="#698198" stroke-width="1.5" ' +
      extra +
      '/>';
    out +=
      rule(19, 209, 19, 30) +
      '<path d="M14 37L19 28L24 37" stroke="#698198" stroke-width="1.7" fill="none"/>' +
      txt(19, 19, 'E');
    out += rule(31, Y, 427, Y, 'stroke-dasharray="5 5"') + txt(8, Y + 5, '0');
    const t = Math.max(0, Math.min(1, (v - 0.24) * 2.6));
    for (let i = 0; i < 5; i++) {
      const y = i < 3 ? down : up,
        x = 67 + i * 59 + (i < 3 ? 59 : -88.5) * t,
        sel = i === orb;
      const colour = sel ? '#086c61' : '#566e86';
      out +=
        '<g data-line="' +
        i +
        '" style="cursor:pointer"><rect x="' +
        (x - 28) +
        '" y="' +
        (y - 17) +
        '" width="56" height="34" rx="5" fill="' +
        (sel ? '#e1f6ef' : '#f6f9fc') +
        '" stroke="' +
        colour +
        '" stroke-width="' +
        (sel ? 2 : 1.2) +
        '"/>';
      out +=
        txt(x, y + 4, 'd' + sub(names[i]), 'font-weight="700" fill="' + colour + '" font-size="16"') + '</g>';
    }
    if (v > 0) {
      const upper = Math.min(up, 80),
        lower = Math.max(down, 175);
      if (v < 0.62) {
        out += rule(333 - 88.5 * t, up, 351, upper);
        if (v < 0.25) out += rule(185, down + 19, 200, lower) + rule(200, lower, 351, lower);
        else out += rule(215 + 59 * t, down, 351, lower);
      }
      out +=
        txt(389, upper - 4, 'e' + sub('g'), 'fill="#142f49" font-weight="720" font-size="17"') +
        txt(389, upper + 18, energy(0.6 * v) + ' Δ' + sub('o'));
      out +=
        txt(389, lower - 4, 't' + sub('2g'), 'fill="#142f49" font-weight="720" font-size="17"') +
        txt(389, lower + 18, energy(-0.4 * v) + ' Δ' + sub('o'));
      if (v > 0.62) {
        out += rule(68, up, 68, down) + rule(63, up, 73, up) + rule(63, down, 73, down);
        const mid = (up + down) / 2;
        out +=
          '<rect x="28" y="' +
          (mid - 14) +
          '" width="82" height="26" fill="#fff"/>' +
          txt(
            68,
            mid + 4,
            (v === 1 ? '' : v.toFixed(2) + ' ') + 'Δ' + sub('o'),
            'fill="#152f4c" font-weight="700"',
          );
      }
    } else {
      out +=
        txt(211, 77, 'Spherical reference', 'font-weight="720" font-size="18" fill="#18354b"') +
        txt(211, 101, 'Five equal energies');
    }
    $('levels').innerHTML = out + '</g>';
    $('current').innerHTML = name(orb);
    $('fraction').textContent = Math.round(100 * v) + '%';
    $('amount').setAttribute('aria-valuetext', Math.round(100 * v) + ' percent of final gap');
    $('selected').innerHTML =
      name(orb) +
      ' &nbsp; · &nbsp; ' +
      (v
        ? (high ? 'e<sub>g</sub>' : 't<sub>2g</sub>') + ' &nbsp; · &nbsp; ' + energy(d) + ' Δ<sub>o</sub>'
        : 'Same energy as all other d orbitals');
    $('desc').textContent = v
      ? descriptions[orb]
      : 'All five orbitals have the same energy. The ligand markers show the directions for the final octahedral field.';
    $('levels').setAttribute(
      'aria-label',
      v
        ? 'Lower t2g at ' +
            energy(-0.4 * v) +
            ' and upper eg at ' +
            energy(0.6 * v) +
            ' in units of the final gap. Selected d ' +
            names[orb]
        : 'All five orbitals at zero relative energy.',
    );
    press('[data-orb]', 'orb', orb);
  }
  function select(i) {
    orb = Number(i);
    chart();
    request();
  }
  all('[data-orb]').forEach((b) => (b.onclick = () => select(b.dataset.orb)));
  all('[data-view]').forEach((b) => (b.onclick = () => view(b.dataset.view)));
  $('levels').onclick = (e) => {
    const el = e.target.closest('[data-line]');
    if (el) select(el.dataset.line);
  };
  $('amount').oninput = chart;
  function setGap(v) {
    $('amount').value = v;
    chart();
  }
  $('equal').onclick = () => setGap(0);
  $('full').onclick = () => setGap(100);
  $('cage').onchange = () => request();
  $('ligands').onchange = () => {
    $('cage').disabled = !$('ligands').checked;
    request();
  };
  const intro = $('coach').textContent;
  function show(i) {
    $('ligands').checked = true;
    $('cage').checked = true;
    $('cage').disabled = false;
    view(i === -1 ? 'tilt' : i === 2 ? 'ring' : 'z');
    select(i < 1 ? 0 : i === 1 ? 3 : 4);
    setGap(100);
    $('coach').textContent =
      i === -1
        ? intro
        : [
            'Trace a line through the metal and an x-axis ligand. Does it pass through a lobe? Keep this view and try the second comparison.',
            'Compare with view 1. The ligand sites are fixed. Which orbital experiences greater repulsion in the xy plane?',
            'Drag the model until you see the two lobes and the ring edge-on. How many different orbitals do these regions represent?',
          ][i];
    if (i >= 0 && $('scene').getBoundingClientRect().top < 0)
      $('model').querySelector('.r1-object').scrollIntoView();
  }
  all('[data-scene]').forEach((b) => (b.onclick = () => show(Number(b.dataset.scene))));
  $('reset').onclick = () => show(-1);
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, az, el, e.pointerId];
    canvas.style.cursor = 'grabbing';
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag[4] !== e.pointerId) return;
    az = drag[2] + (e.clientX - drag[0]) * 0.55;
    el = Math.max(-90, Math.min(90, drag[3] + (e.clientY - drag[1]) * 0.55));
    mode = 'free';
    request(true);
  };
  canvas.onlostpointercapture = canvas.onpointercancel = () => {
    drag = null;
    canvas.style.cursor = 'grab';
    request();
  };
  canvas.onkeydown = (e) => {
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (!dir) return;
    e.preventDefault();
    az += dir[0] * 8;
    el = Math.max(-90, Math.min(90, el + dir[1] * 8));
    mode = 'free';
    request();
  };
  window.addEventListener('resize', () => request());
  if (window.ResizeObserver) new ResizeObserver(() => request()).observe(canvas);
  function paper() {
    for (const [i, o, a, e] of [
      [0, 0, 0, 90],
      [1, 3, 0, 90],
      [2, 4, 32, 17],
    ]) {
      // Some print engines skip putImageData when replaying vector drawing commands.
      // Composite the pixels, axes and cage first, then print the complete bitmap.
      const surface = document.createElement('canvas');
      const target = $('shot' + i);
      orbitals3d.render(surface, o, a, e, true, true, false, 640);
      target.width = surface.width;
      target.height = surface.height;
      target.getContext('2d').drawImage(surface, 0, 0);
    }
  }
  window.addEventListener('beforeprint', () => {
    if (!$('model').closest('[hidden]')) paper();
  });
  window.addEventListener('afterprint', () => request());
  const fields = ['nt', 'ne', 'un', 'en'],
    progress = 'PC2_UE04_R1_V1';
  function read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  function save(key, d) {
    try {
      localStorage.setItem(key, d);
      return true;
    } catch {
      return false;
    }
  }
  function record() {
    const ok = save(progress, JSON.stringify(fields.map((id) => $(id).value)));
    if (!ok) $('save').textContent = 'Storage unavailable. Entries stay on this page only.';
  }
  function reset(row) {
    row.removeAttribute('data-good');
    row.querySelector('output').textContent = '';
    row.querySelectorAll('input').forEach((el) => el.removeAttribute('aria-invalid'));
  }
  let values;
  try {
    values = JSON.parse(read(progress));
  } catch {}
  fields.forEach((id, i) => {
    if (Array.isArray(values) && typeof values[i] === 'string') $(id).value = values[i];
    $(id).oninput = () => {
      reset($(id).form);
      record();
    };
  });
  $('clear').onclick = () => {
    fields.forEach((id) => {
      $(id).value = '';
      reset($(id).form);
    });
    record();
    $('nt').focus();
  };
  const num = (id) => {
    const a = $(id).value.trim().replace(/−/g, '-').replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(a)) return NaN;
    const n = Number(a);
    return Number.isFinite(n) ? n : NaN;
  };
  function feedback(row, good, message) {
    row.dataset.good = good ? 'yes' : 'no';
    row.querySelector('output').textContent = message;
    row.querySelectorAll('input').forEach((el) => el.setAttribute('aria-invalid', String(!good)));
  }
  $('occ').onsubmit = (e) => {
    e.preventDefault();
    const a = num('nt'),
      b = num('ne'),
      ok = a === 4 && b === 2;
    feedback(
      e.target,
      ok,
      ok
        ? 'Correct. Show both sets of arrows to your partner.'
        : ![a, b].every(Number.isInteger) || a < 0 || b < 0
          ? 'Enter a non-negative whole number in each field.'
          : a + b !== 6
            ? 'Count every arrow. The two entries must add up to six.'
            : b > 4
              ? 'How many electrons can two orbitals hold?'
              : a === 6
                ? 'That fills the lower set completely. Check which spin state is specified.'
                : a === 3
                  ? 'Once every orbital is occupied, a pair is unavoidable. Which set costs less?'
                  : 'Follow the high-spin instruction. Is there still an empty orbital when you start pairing?',
    );
  };
  $('spin').onsubmit = (e) => {
    e.preventDefault();
    let n = num('un');
    feedback(
      e.target,
      n === 4,
      n === 4
        ? 'Correct. Explain what this predicts for a magnetic field.'
        : !Number.isInteger(n) || n < 0
          ? 'Enter a non-negative whole number.'
          : n === 2
            ? 'Check both sets. Include every box with exactly one arrow.'
            : n > 5
              ? 'There are only five d orbitals. How many arrows can remain alone?'
              : n % 2
                ? 'Removing pairs from an even number leaves an even number.'
                : 'Check the spin state and count boxes containing exactly one arrow.',
    );
  };
  $('lfse').onsubmit = (e) => {
    e.preventDefault();
    const n = num('en'),
      ok = Math.abs(n + 0.4) < 1e-10;
    feedback(
      e.target,
      ok,
      ok
        ? 'Correct. State the energy change with its unit and sign.'
        : !Number.isFinite(n)
          ? 'Use a signed number, with a decimal point or comma. Omit units.'
          : Math.abs(n - 0.4) < 1e-10
            ? 'You have the magnitude. Did the energy rise or fall relative to the mean?'
            : n === 0
              ? 'Weight the shifts by electron counts. The numbers of orbitals would give the mean.'
              : 'Multiply each signed shift by its electron count, then add. Omit pairing energy.',
    );
  };
  chart();
  request();
  window.addEventListener('hashchange', () => request());
})();
