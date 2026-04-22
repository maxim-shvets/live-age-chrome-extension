const toggle     = document.getElementById('enabled-toggle');
const label      = document.getElementById('status-label');
const note       = document.getElementById('popup-note');
const extLink    = document.getElementById('open-ext-link');

chrome.storage.sync.get(['enabled'], ({ enabled }) => {
  const isOn = enabled !== false;
  toggle.checked = isOn;
  label.textContent = isOn ? 'On' : 'Off';
  note.classList.toggle('hidden', isOn);
});

toggle.addEventListener('change', () => {
  const isOn = toggle.checked;
  label.textContent = isOn ? 'On' : 'Off';
  note.classList.toggle('hidden', isOn);
  chrome.storage.sync.set({ enabled: isOn });
});

// Clicking the link opens a new tab to extensions page
extLink.addEventListener('click', (e) => {
  e.preventDefault();
  chrome.tabs.create({ url: 'chrome://extensions' });
});
