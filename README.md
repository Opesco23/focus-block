# focus-block

Focus Block is a Pomodoro-style browser extension that runs a focus timer and blocks distracting websites while a focus session is active.

Contents
- `manifest.json` — extension manifest (MV3).
- `popup.html`, `popup.css`, `popup.js` — popup UI, timer controls, blocklist management.
- `background.js` — service worker that runs the timer using `chrome.alarms`, manages blocking rules and notifications.
- `rules/blocked_sites.json` — placeholder static rules file used by the manifest (dynamic rules are applied at runtime).
- `icons/` — placeholder icons (`icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`).

Permissions
- `storage` — save blocklist and timer state.
- `alarms` — run countdown even when popup is closed.
- `declarativeNetRequest` / `scripting` — block websites while timer is active.
- `notifications` — notify when a session completes.

Quick start — load unpacked
1. Open Brave/Chrome and enable Developer mode on `chrome://extensions/`.
2. Click "Load unpacked" and select this folder: the `extension` directory.

Run from terminal (examples)
- Google Chrome / Chromium:
```bash
BROWSER=$(command -v google-chrome || command -v google-chrome-stable || command -v chromium || command -v chromium-browser)
"$BROWSER" --user-data-dir=/tmp/focus-block-profile --disable-extensions-except="$PWD" --load-extension="$PWD"
```
- Brave (Chromium-based):
```bash
BROWSER=$(command -v brave-browser || command -v brave)
"$BROWSER" --user-data-dir=/tmp/focus-block-profile --disable-extensions-except="$PWD" --load-extension="$PWD"
```


How to test
1. Load the unpacked extension (see above).
2. Click the extension icon to open the popup.
3. Add a site to the blocklist (example: `youtube.com`) and press `Add`.
4. Press `Start` to begin a 25:00 focus session (default). While running, try navigating to the blocked site — the request should be blocked by the browser.
5. Press `Pause` or `Reset` and confirm the site becomes accessible again.
6. When the timer completes, a desktop notification will appear: "Your focus session is complete!"

License
MIT

