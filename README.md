# Focus Block

A Pomodoro-style Chrome extension that runs a focus timer and blocks distracting websites during active sessions.

- Configure session duration (5–90 min) from the popup.
- Maintain a blocklist of sites to block during focus sessions.
- Uses `chrome.alarms` for reliable countdown, even when the popup is closed.
- Uses `chrome.declarativeNetRequest` to block requests to blocked sites.
- Desktop notification when a session completes.

## Files

- `manifest.json` — Extension manifest (MV3).
- `popup.html`, `popup.css`, `popup.js` — Popup UI: timer, controls, blocklist, duration selector.
- `background.js` — Service worker: timer engine via alarms, DNR blocking, notifications.
- `rules/blocked_sites.json` — Static DNR ruleset placeholder (dynamic rules applied at runtime).
- `icons/` — Extension icons (16, 32, 48, 128).
- `tests/functions.test.js` — Unit tests for pure utility functions.

## Quick start — load unpacked

1. Open Chrome/Brave and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this folder.

## Run from terminal

```bash
# Chrome / Chromium
BROWSER=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser)
"$BROWSER" --user-data-dir=/tmp/focus-block-profile --disable-extensions-except="$PWD" --load-extension="$PWD"

# Brave
BROWSER=$(command -v brave-browser || command -v brave)
"$BROWSER" --user-data-dir=/tmp/focus-block-profile --disable-extensions-except="$PWD" --load-extension="$PWD"
```

## How to test

1. Load the unpacked extension (see above).
2. Click the extension icon to open the popup.
3. Select a session duration (default 25 min).
4. Add a site to the blocklist (e.g. `youtube.com`).
5. Press **Start** — the timer counts down and blocked sites are inaccessible.
6. Press **Pause** or **Reset** — blocked sites become accessible again.
7. When the timer expires, a desktop notification appears.

## Run unit tests

```bash
node --test tests/
```

## Permissions

- `storage` — Persist blocklist and timer state.
- `alarms` — Reliable countdown when popup is closed.
- `notifications` — Notify when session completes.
- `declarativeNetRequest` — Block sites during focus sessions (no host permissions needed).

## License

MIT
