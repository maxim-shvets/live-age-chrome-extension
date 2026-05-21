/* ─── Life Clock — newtab.js ──────────────────────────────────────── */

const DEFAULT_MESSAGES = [
  "You're not getting any younger.",
  "Go spend time with family.",
  "Every second counts.",
  "Have you called your parents today?",
  "Make it matter.",
  "Time flies. Are you having fun?",
  "What are you waiting for?",
  "Live with intention.",
  "Tick tock.",
  "Do the thing you've been putting off.",
];

const DEFAULT_SETTINGS = {
  birthDate: '',
  birthTime: '00:00',
  birthTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  currentTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  bgColor: 'lavender',
  theme: 'auto',
  font: 'Poppins',
  showSearch: true,
  secondsOnly: false,
  showMilliseconds: false,
  showMessages: true,
  messageRotation: 'timed',
  messageInterval: 8,
  messageSize: 1,
  messages: [...DEFAULT_MESSAGES],
};

let settings = { ...DEFAULT_SETTINGS };
let tickInterval = null;
let messageInterval = null;
let lastMessageIndex = -1;

// ─── Utilities ──────────────────────────────────────────────────────

function getTimezoneOffsetMs(date, timezone) {
  // Returns the UTC offset in ms for a given timezone at a given date
  const utcStr = date.toLocaleString('en-US', { timeZone: 'UTC' });
  const tzStr  = date.toLocaleString('en-US', { timeZone: timezone });
  return Date.parse(utcStr) - Date.parse(tzStr);
}

function parseBirthUtcMs(birthDate, birthTime, birthTimezone) {
  // Create a Date from the naive "local" birth datetime, then shift by timezone offset
  const naiveDateStr = `${birthDate}T${birthTime || '00:00'}:00`;
  const naiveDate = new Date(naiveDateStr);
  if (isNaN(naiveDate)) return null;
  // Adjust: naiveDate was parsed as local; re-interpret as birthTimezone
  const localOffset = naiveDate.getTimezoneOffset() * 60 * 1000; // local UTC offset in ms
  const birthOffset = getTimezoneOffsetMs(naiveDate, birthTimezone);
  // UTC timestamp of birth
  return naiveDate.getTime() + localOffset - birthOffset;
}

function computeAge(birthUtcMs, currentTimezone) {
  const nowUtc = Date.now();
  // Get "now" in the user's current timezone as a wall-clock date
  const nowInTz = new Date(nowUtc);

  // We compute using Date math in the current timezone
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: currentTimezone,
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
    hour12: false,
  });

  const birthDate = new Date(birthUtcMs);

  // Parse birth components in birth timezone
  const bParts = parseDateParts(birthDate, settings.birthTimezone);
  // Parse now components in current timezone
  const nParts = parseDateParts(nowInTz, currentTimezone);

  let years = nParts.year - bParts.year;
  let months = nParts.month - bParts.month;
  let days = nParts.day - bParts.day;
  let hours = nParts.hour - bParts.hour;
  let minutes = nParts.minute - bParts.minute;
  let seconds = nParts.second - bParts.second;

  // Cascade borrows
  if (seconds < 0) { seconds += 60; minutes -= 1; }
  if (minutes < 0) { minutes += 60; hours -= 1; }
  if (hours < 0)   { hours += 24; days -= 1; }

  if (days < 0) {
    // Days in previous month (relative to "now" month)
    const prevMonth = new Date(nParts.year, nParts.month - 1, 0); // last day of prev month
    days += prevMonth.getDate();
    months -= 1;
  }

  if (months < 0) { months += 12; years -= 1; }

  const weeks = Math.floor(days / 7);
  const remainDays = days % 7;

  return { years, months, weeks, days: remainDays, hours, minutes, seconds };
}

function parseDateParts(date, timezone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
    hour12: false,
  });
  const parts = {};
  fmt.formatToParts(date).forEach(({ type, value }) => {
    if (type !== 'literal') parts[type] = parseInt(value, 10);
  });
  // Normalize midnight represented as 24
  if (parts.hour === 24) parts.hour = 0;
  return parts;
}

// ─── DOM helpers ─────────────────────────────────────────────────────

function $(id) { return document.getElementById(id); }

function pad(n) { return String(n).padStart(2, '0'); }

// ─── Apply theme / appearance ─────────────────────────────────────────

function applyAppearance(s) {
  const body = document.body;
  body.setAttribute('data-color', s.bgColor || 'lavender');
  body.setAttribute('data-font', s.font || 'Poppins');
  body.style.setProperty('--message-size', `${s.messageSize ?? 1}rem`);

  const theme = s.theme || 'auto';
  if (theme === 'auto') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    body.setAttribute('data-theme', dark ? 'dark' : 'light');
  } else {
    body.setAttribute('data-theme', theme);
  }
}

// ─── Tick ─────────────────────────────────────────────────────────────

function tick() {
  if (!settings.birthDate) return;

  const birthUtcMs = parseBirthUtcMs(settings.birthDate, settings.birthTime, settings.birthTimezone);
  if (birthUtcMs === null) return;

  const nowMs = Date.now();
  const elapsedMs = nowMs - birthUtcMs;
  const ms = elapsedMs % 1000;

  if (settings.secondsOnly) {
    const totalSeconds = Math.floor(elapsedMs / 1000);
    $('num-total-seconds').textContent = totalSeconds.toLocaleString();
    if (settings.showMilliseconds) {
      $('num-total-ms').textContent = '.' + String(ms).padStart(3, '0');
    }
  } else {
    const age = computeAge(birthUtcMs, settings.currentTimezone);
    $('num-years').textContent   = age.years;
    $('num-months').textContent  = age.months;
    $('num-weeks').textContent   = age.weeks;
    $('num-days').textContent    = age.days;
    $('num-hours').textContent   = age.hours;
    $('num-minutes').textContent = pad(age.minutes);
    $('num-seconds').textContent = pad(age.seconds);
    if (settings.showMilliseconds) {
      $('num-ms').textContent = String(ms).padStart(3, '0');
    }
  }
}

// ─── Messages ─────────────────────────────────────────────────────────

function pickMessage(messages) {
  if (!messages || messages.length === 0) return '';
  if (messages.length === 1) return messages[0];
  let idx;
  do { idx = Math.floor(Math.random() * messages.length); }
  while (idx === lastMessageIndex);
  lastMessageIndex = idx;
  return messages[idx];
}

function showMessage(text) {
  const el = $('message-text');
  el.textContent = text;
}

function cycleMessage() {
  const el = $('message-text');
  el.classList.add('fade-out');
  setTimeout(() => {
    el.textContent = pickMessage(settings.messages);
    el.classList.remove('fade-out');
  }, 620);
}

function startMessageCycling() {
  stopMessageCycling();

  if (!settings.showMessages || !settings.messages?.length) {
    $('message-area').classList.add('hidden');
    return;
  }

  $('message-area').classList.remove('hidden');
  showMessage(pickMessage(settings.messages));

  if (settings.messageRotation === 'timed') {
    const interval = Math.max(3, settings.messageInterval || 8) * 1000;
    messageInterval = setInterval(cycleMessage, interval);
  }
}

function stopMessageCycling() {
  if (messageInterval) { clearInterval(messageInterval); messageInterval = null; }
}

// ─── Counter control ──────────────────────────────────────────────────

function startCounter() {
  stopCounter();
  tick();
  const interval = settings.showMilliseconds ? 50 : 1000;
  tickInterval = setInterval(tick, interval);
}

function stopCounter() {
  if (tickInterval) { clearInterval(tickInterval); tickInterval = null; }
}

// ─── Render page state ────────────────────────────────────────────────

function renderPage() {
  applyAppearance(settings);

  const ageCounter  = $('age-counter');
  const setupPrompt = $('setup-prompt');
  const settingsBtn = $('settings-btn');

  if (!settings.birthDate) {
    // First-launch state
    ageCounter.classList.add('hidden');
    setupPrompt.classList.remove('hidden');
    settingsBtn.classList.add('pulse');
    $('message-area').classList.add('hidden');
    stopCounter();
  } else {
    ageCounter.classList.remove('hidden');
    setupPrompt.classList.add('hidden');
    settingsBtn.classList.remove('pulse');
    $('search-bar').classList.toggle('hidden', !settings.showSearch);

    const secondsOnly = !!settings.secondsOnly;
    const showMs = !!settings.showMilliseconds;
    $('counter-breakdown').classList.toggle('hidden', secondsOnly);
    $('counter-total-seconds').classList.toggle('hidden', !secondsOnly);
    $('col-ms').classList.toggle('hidden', !showMs || secondsOnly);
    $('num-total-ms').classList.toggle('hidden', !showMs || !secondsOnly);

    startCounter();
    startMessageCycling();
  }
}

// ─── Boot ─────────────────────────────────────────────────────────────

function boot() {
  chrome.storage.sync.get(null, (stored) => {
    settings = { ...DEFAULT_SETTINGS, ...stored };

    // Auto theme listener
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
      if (settings.theme === 'auto') applyAppearance(settings);
    });

    // Search
    $('search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('search-input').value.trim();
      if (q) window.location.href = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
    });

    // Open / close settings drawer
    $('settings-btn').addEventListener('click', openDrawer);
    $('drawer-close').addEventListener('click', closeDrawer);
    $('settings-scrim').addEventListener('click', closeDrawer);

    renderPage();
  });
}

function openDrawer() {
  const drawer = $('settings-drawer');
  const scrim  = $('settings-scrim');
  initSettingsDrawer(settings, saveSettings);
  scrim.classList.remove('hidden');
  requestAnimationFrame(() => {
    scrim.classList.add('visible');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  });
}

function closeDrawer() {
  const drawer = $('settings-drawer');
  const scrim  = $('settings-scrim');
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  scrim.classList.remove('visible');
  setTimeout(() => scrim.classList.add('hidden'), 350);
}

function saveSettings(newSettings) {
  settings = { ...settings, ...newSettings };
  chrome.storage.sync.set(settings, () => {
    closeDrawer();
    renderPage();
    startMessageCycling();
  });
}

document.addEventListener('DOMContentLoaded', boot);
