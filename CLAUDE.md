# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development

No build step. Load the extension directly in Chrome:

1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select this directory
4. After any code change, click the **↻ refresh** button on the extension card

There are no tests, linter, or package manager.

## Architecture

This is a Chrome Manifest V3 extension that replaces the new tab page.

**Entry points:**
- `newtab.html` / `newtab.js` — the new tab override; always active, no on/off toggle
- `popup.html` / `popup.js` — toolbar popup (currently has no active functionality; kept for potential future use)

**Settings flow:**
- `settings.js` exposes a single function `initSettingsDrawer(currentSettings, onSave)` which builds and injects the settings UI into `#drawer-body` inside `newtab.html`. It operates on a `draft` copy and calls `onSave(newSettings)` when the user clicks Save.
- `newtab.js` owns the `settings` object (merged from `DEFAULT_SETTINGS` + `chrome.storage.sync`), calls `initSettingsDrawer`, and handles persistence via `chrome.storage.sync.set`.
- All settings are stored flat in `chrome.storage.sync`. The shape is defined by `DEFAULT_SETTINGS` in `newtab.js`.

**Rendering:**
- `applyAppearance(s)` sets `data-color`, `data-font`, `data-theme` attributes on `<body>` and the `--message-size` CSS custom property. All visual theming flows through CSS attribute selectors and CSS variables — no inline styles for theme.
- `renderPage()` switches between the setup-prompt state (no birth date) and the live counter state.
- `tick()` runs every second via `setInterval` and updates the age counter DOM directly.

**Key settings fields** (defined in `DEFAULT_SETTINGS`):
- `birthDate`, `birthTime`, `birthTimezone`, `currentTimezone` — age calculation inputs
- `bgColor`, `theme`, `font` — appearance
- `showMessages`, `messageRotation`, `messageInterval`, `messageSize`, `messages[]` — motivational message behaviour
