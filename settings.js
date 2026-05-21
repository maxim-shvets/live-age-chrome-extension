/* ─── Life Clock — settings.js ────────────────────────────────────── */

const COLORS = [
  { id: 'lavender', light: '#E6E0F8', dark: '#2A2440', label: 'Lavender' },
  { id: 'mint',     light: '#D4F0E0', dark: '#1A3328', label: 'Mint'     },
  { id: 'peach',    light: '#FFE5D0', dark: '#3D2010', label: 'Peach'    },
  { id: 'sky',      light: '#D0EAFF', dark: '#0F2A3D', label: 'Sky'      },
  { id: 'rose',     light: '#FFD6E0', dark: '#3D1020', label: 'Rose'     },
  { id: 'butter',   light: '#FFFBD0', dark: '#2E2A00', label: 'Butter'   },
  { id: 'lilac',    light: '#EDD5F5', dark: '#2A1038', label: 'Lilac'    },
  { id: 'seafoam',  light: '#C8F0EC', dark: '#0A2828', label: 'Seafoam'  },
];

const FONTS = ['Inter', 'Poppins', 'Playfair Display', 'JetBrains Mono'];

const TIMEZONES = Intl.supportedValuesOf('timeZone');

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const child of children) {
    if (typeof child === 'string') node.appendChild(document.createTextNode(child));
    else if (child) node.appendChild(child);
  }
  return node;
}

function makeTimezoneSelect(id, selectedValue) {
  const select = el('select', { id });
  for (const tz of TIMEZONES) {
    const opt = el('option', { value: tz }, tz);
    if (tz === selectedValue) opt.selected = true;
    select.appendChild(opt);
  }
  return select;
}

function makeField(labelText, inputEl) {
  return el('div', { class: 'field' },
    el('label', { class: 'field-label', for: inputEl.id || '' }, labelText),
    inputEl
  );
}

function makeToggle(id, checked, onChange) {
  const input = el('input', { type: 'checkbox', id, role: 'switch' });
  input.checked = checked;
  input.addEventListener('change', () => onChange(input.checked));
  return el('label', { class: 'toggle' },
    input,
    el('span', { class: 'toggle-track' })
  );
}

function makeSegmented(options, activeValue, onChange) {
  const wrap = el('div', { class: 'segmented' });
  for (const opt of options) {
    const btn = el('button', { class: 'seg-btn', type: 'button' }, opt.label);
    if (opt.value === activeValue) btn.classList.add('active');
    btn.addEventListener('click', () => {
      wrap.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onChange(opt.value);
    });
    wrap.appendChild(btn);
  }
  return wrap;
}

function buildMessagesSection(draft, onUpdate) {
  const container = el('div', {});

  // On/Off toggle row
  const toggleRow = el('div', { class: 'toggle-row' },
    el('span', { class: 'toggle-row-label' }, 'Show motivational messages'),
    makeToggle('show-messages', draft.showMessages, (val) => {
      draft.showMessages = val;
      onUpdate(draft);
      renderMsgBody();
    })
  );
  container.appendChild(toggleRow);

  // Message size slider
  const sizeValue = el('span', { class: 'slider-value' }, `${draft.messageSize ?? 1}rem`);
  const sizeSlider = el('input', {
    type: 'range', id: 'msg-size', min: '0.6', max: '2.5', step: '0.1',
    value: String(draft.messageSize ?? 1),
  });
  sizeSlider.addEventListener('input', () => {
    const val = parseFloat(sizeSlider.value);
    draft.messageSize = val;
    sizeValue.textContent = `${val}rem`;
    document.body.style.setProperty('--message-size', `${val}rem`);
  });
  container.appendChild(el('div', { class: 'field-label', style: 'margin-top:0.7rem;margin-bottom:0.3rem' }, 'Message size'));
  container.appendChild(el('div', { class: 'slider-row' }, sizeSlider, sizeValue));

  const msgBody = el('div', { id: 'msg-body' });
  container.appendChild(msgBody);

  function renderMsgBody() {
    msgBody.innerHTML = '';
    if (!draft.showMessages) return;

    // Rotation mode
    msgBody.appendChild(el('div', { class: 'field-label', style: 'margin-bottom:0.3rem' }, 'Rotation'));
    const seg = makeSegmented(
      [{ label: 'On new tab', value: 'newtab' }, { label: 'Timed', value: 'timed' }],
      draft.messageRotation,
      (val) => {
        draft.messageRotation = val;
        onUpdate(draft);
        renderMsgBody();
      }
    );
    msgBody.appendChild(seg);

    if (draft.messageRotation === 'timed') {
      const intervalInput = el('input', {
        type: 'number', id: 'msg-interval', min: '3', max: '300',
        value: String(draft.messageInterval || 8), style: 'width:4rem;text-align:center'
      });
      intervalInput.addEventListener('input', () => {
        draft.messageInterval = Math.max(3, parseInt(intervalInput.value) || 8);
        onUpdate(draft);
      });
      const intervalRow = el('div', { class: 'interval-row' },
        el('span', {}, 'Rotate every'),
        intervalInput,
        el('span', {}, 'seconds')
      );
      msgBody.appendChild(intervalRow);
    }

    // Messages list
    msgBody.appendChild(el('div', { class: 'field-label', style: 'margin-top:0.8rem;margin-bottom:0.3rem' }, 'Messages'));

    const list = el('div', { class: 'messages-list' });

    function renderList() {
      list.innerHTML = '';
      draft.messages.forEach((msg, i) => {
        const input = el('input', { type: 'text', value: msg, placeholder: 'Message text…' });
        input.addEventListener('input', () => {
          draft.messages[i] = input.value;
          onUpdate(draft);
        });
        const del = el('button', { class: 'delete-msg-btn', type: 'button', title: 'Delete' }, '×');
        del.addEventListener('click', () => {
          draft.messages.splice(i, 1);
          onUpdate(draft);
          renderList();
        });
        list.appendChild(el('div', { class: 'message-row' }, input, del));
      });
    }

    renderList();
    msgBody.appendChild(list);

    const addBtn = el('button', { class: 'add-msg-btn', type: 'button' }, '＋ Add message');
    addBtn.addEventListener('click', () => {
      draft.messages.push('');
      onUpdate(draft);
      renderList();
      // Focus the new input
      setTimeout(() => {
        const inputs = list.querySelectorAll('input');
        if (inputs.length) inputs[inputs.length - 1].focus();
      }, 50);
    });
    msgBody.appendChild(addBtn);
  }

  renderMsgBody();
  return container;
}

function initSettingsDrawer(currentSettings, onSave) {
  const body = document.getElementById('drawer-body');
  body.innerHTML = '';

  // Working copy — deep-clone messages array
  const draft = {
    ...currentSettings,
    messages: [...(currentSettings.messages || [])],
  };

  // ── Birth Details ──────────────────────────────────────────────────
  const birthSection = el('div', { class: 'settings-section' },
    el('p', { class: 'section-label' }, 'Birth Details')
  );

  const birthDateInput = el('input', { type: 'date', id: 'birth-date', value: draft.birthDate || '' });
  const birthTimeInput = el('input', { type: 'time', id: 'birth-time', value: draft.birthTime || '00:00' });
  const birthTzSelect  = makeTimezoneSelect('birth-tz', draft.birthTimezone);
  const currTzSelect   = makeTimezoneSelect('curr-tz', draft.currentTimezone);

  birthSection.appendChild(makeField('Date of birth', birthDateInput));
  birthSection.appendChild(makeField('Time of birth', birthTimeInput));
  birthSection.appendChild(makeField('Timezone born in', birthTzSelect));
  birthSection.appendChild(makeField('Your current timezone', currTzSelect));
  body.appendChild(birthSection);

  // ── Appearance ─────────────────────────────────────────────────────
  const appearSection = el('div', { class: 'settings-section' },
    el('p', { class: 'section-label' }, 'Appearance')
  );

  // Font pills
  appearSection.appendChild(el('div', { class: 'field-label', style: 'margin-bottom:0.4rem' }, 'Font'));
  const fontPills = el('div', { class: 'font-pills' });
  FONTS.forEach(font => {
    const pill = el('button', { class: 'font-pill', type: 'button', style: `font-family:'${font}'` }, font.split(' ')[0]);
    if (font === draft.font) pill.classList.add('active');
    pill.addEventListener('click', () => {
      fontPills.querySelectorAll('.font-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      draft.font = font;
      // Live preview
      document.body.setAttribute('data-font', font);
    });
    fontPills.appendChild(pill);
  });
  appearSection.appendChild(fontPills);

  // Color swatches
  appearSection.appendChild(el('div', { class: 'field-label', style: 'margin-top:0.9rem;margin-bottom:0.4rem' }, 'Background color'));
  const colorGrid = el('div', { class: 'color-grid' });

  const currentThemeForSwatches = document.body.getAttribute('data-theme') || 'light';

  COLORS.forEach(color => {
    const bg = currentThemeForSwatches === 'dark' ? color.dark : color.light;
    const swatch = el('div', { class: 'color-swatch', title: color.label, style: `background:${bg}` });
    if (color.id === draft.bgColor) swatch.classList.add('active');
    swatch.addEventListener('click', () => {
      colorGrid.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
      swatch.classList.add('active');
      draft.bgColor = color.id;
      // Live preview
      document.body.setAttribute('data-color', color.id);
    });
    colorGrid.appendChild(swatch);
  });
  appearSection.appendChild(colorGrid);

  // Theme mode
  appearSection.appendChild(el('div', { class: 'field-label', style: 'margin-top:0.9rem;margin-bottom:0.4rem' }, 'Mode'));
  const modeSeg = makeSegmented(
    [{ label: 'Light', value: 'light' }, { label: 'Dark', value: 'dark' }, { label: 'Auto', value: 'auto' }],
    draft.theme,
    (val) => {
      draft.theme = val;
      // Live preview
      let effective = val;
      if (val === 'auto') {
        effective = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.body.setAttribute('data-theme', effective);
      // Update swatch colors to match new theme
      const newTheme = document.body.getAttribute('data-theme');
      colorGrid.querySelectorAll('.color-swatch').forEach((s, i) => {
        s.style.background = newTheme === 'dark' ? COLORS[i].dark : COLORS[i].light;
      });
    }
  );
  appearSection.appendChild(modeSeg);

  // Search bar toggle
  appearSection.appendChild(el('div', { class: 'field-label', style: 'margin-top:0.9rem;margin-bottom:0.4rem' }, 'Search bar'));
  appearSection.appendChild(el('div', { class: 'toggle-row' },
    el('span', { class: 'toggle-row-label' }, 'Show search bar'),
    makeToggle('show-search', draft.showSearch !== false, (val) => {
      draft.showSearch = val;
      const bar = document.getElementById('search-bar');
      if (bar) bar.classList.toggle('hidden', !val);
    })
  ));
  body.appendChild(appearSection);

  // ── Counter ────────────────────────────────────────────────────────
  const counterSection = el('div', { class: 'settings-section' },
    el('p', { class: 'section-label' }, 'Counter')
  );

  function syncCounterDisplay() {
    const secondsOnly = !!draft.secondsOnly;
    const showMs = !!draft.showMilliseconds;
    const breakdown = document.getElementById('counter-breakdown');
    const totalSec  = document.getElementById('counter-total-seconds');
    const colMs     = document.getElementById('col-ms');
    const totalMs   = document.getElementById('num-total-ms');
    if (breakdown) breakdown.classList.toggle('hidden', secondsOnly);
    if (totalSec)  totalSec.classList.toggle('hidden', !secondsOnly);
    if (colMs)     colMs.classList.toggle('hidden', !showMs || secondsOnly);
    if (totalMs)   totalMs.classList.toggle('hidden', !showMs || !secondsOnly);
  }

  counterSection.appendChild(el('div', { class: 'toggle-row' },
    el('span', { class: 'toggle-row-label' }, 'Seconds only'),
    makeToggle('seconds-only', !!draft.secondsOnly, (val) => {
      draft.secondsOnly = val;
      syncCounterDisplay();
    })
  ));

  counterSection.appendChild(el('div', { class: 'toggle-row' },
    el('span', { class: 'toggle-row-label' }, 'Show milliseconds'),
    makeToggle('show-ms', !!draft.showMilliseconds, (val) => {
      draft.showMilliseconds = val;
      syncCounterDisplay();
    })
  ));

  body.appendChild(counterSection);

  // ── Motivational Messages ──────────────────────────────────────────
  const msgSection = el('div', { class: 'settings-section' },
    el('p', { class: 'section-label' }, 'Motivational Messages')
  );
  msgSection.appendChild(buildMessagesSection(draft, () => {}));
  body.appendChild(msgSection);

  // ── Save ───────────────────────────────────────────────────────────
  const saveBtn = el('button', { class: 'save-btn', type: 'button' }, 'Save');
  saveBtn.addEventListener('click', () => {
    const newSettings = {
      ...draft,
      birthDate: birthDateInput.value,
      birthTime: birthTimeInput.value,
      birthTimezone: birthTzSelect.value,
      currentTimezone: currTzSelect.value,
    };
    onSave(newSettings);
  });
  body.appendChild(saveBtn);
}
