// Match the course's local, per-unit display controls for in-class and homework solutions.
(() => {
  'use strict';
  const form = document.getElementById('release-form');
  if (!form) return;
  const input = document.getElementById('release-code');
  const message = document.getElementById('release-status');
  const storageKey = 'PC2_UE04_RELEASE_V1';
  const normalise = (value) => (typeof value === 'string' ? value.trim().toUpperCase() : '');
  const groups = [
    ...new Set([...document.querySelectorAll('[data-release]')].map((el) => el.dataset.release)),
  ];
  const labels = { inclass: 'In-class', homework: 'Homework' };
  const released = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    for (const group of groups) released[group] = saved?.[group] === true;
  } catch {
    /* Local storage may be disabled. */
  }

  function showState() {
    for (const group of groups) {
      const open = released[group] === true;
      const status = document.getElementById('status-' + group);
      if (status) status.textContent = labels[group] + ' solutions ' + (open ? 'unlocked' : 'locked');
      document.querySelectorAll('[data-release="' + group + '"]').forEach((solution) => {
        if (!open) solution.open = false;
        solution.hidden = !open;
      });
      document.querySelectorAll('[data-lock-note="' + group + '"]').forEach((note) => {
        note.hidden = open;
      });
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const code = normalise(input.value);
    const config = window.PC2_CODES?.UE04;
    const codes = groups.map((group) => normalise(config?.[group]));
    if (!code) {
      message.textContent = 'Enter the code announced by your lecturer.';
      input.focus();
      return;
    }
    if (codes.some((value) => !value) || new Set(codes).size !== codes.length) {
      message.textContent = 'The Unit 04 codes are unavailable. Reload the page or ask your lecturer.';
      return;
    }
    const group = groups[codes.indexOf(code)];
    if (!group) {
      message.textContent = 'This code does not match Unit 04. Check the announcement and try again.';
      input.select();
      return;
    }
    // Retain a second code that may have been entered in another tab.
    try {
      const current = JSON.parse(localStorage.getItem(storageKey));
      for (const key of groups) if (current?.[key] === true) released[key] = true;
    } catch {
      /* Continue with the current page. */
    }
    released[group] = true;
    input.value = '';
    let saved = true;
    try {
      localStorage.setItem(storageKey, JSON.stringify(released));
    } catch {
      saved = false;
    }
    showState();
    message.textContent = labels[group] + ' solutions unlocked' + (saved ? '. ' : ' for this page only. ');
    const solutions = document.querySelectorAll('[data-release="' + group + '"]');
    solutions.forEach((solution, index) => {
      const jump = document.createElement('a');
      jump.href = '#' + solution.id;
      jump.textContent = solution.id.replace('solution-', '').toUpperCase() + ' solution ↓';
      message.append(index ? ' · ' : 'Go to ', jump);
    });
  });
  document.querySelectorAll('a[href="#release-form"]').forEach((link) => {
    link.addEventListener('click', () => requestAnimationFrame(() => input.focus({ preventScroll: true })));
  });
  showState();
})();
