# Brave Videochat Companion

A small, local-first Chromium Manifest V3 extension for Brave. It provides manual video-element selection, blur/hide/mute controls, Picture-in-Picture, and local playback statistics.

## Features

- Enable the extension on a website only after a user click and a per-origin permission grant.
- Manually select a visible HTML video element.
- Blur, hide, or mute that selected video.
- Request Picture-in-Picture through the browser's standard media API.
- Count approximate playback time and sessions locally.
- Exclude specific hostnames from injection.
- Minimal popup and settings page, with no remote scripts or analytics.

## Install in Brave

1. Download the latest extension ZIP from the GitHub Actions artifact or Releases page.
2. Extract the ZIP to a permanent folder.
3. Open \`brave://extensions\`.
4. Enable **Developer mode**.
5. Select **Load unpacked** and choose the extracted \`projects/brave-videochat-companion\` folder (or the extracted package folder containing \`manifest.json\`).
6. Open a supported video-chat page, click the extension icon, and select **Enable on this website**.
7. Approve the requested host permission. The panel appears on the page.

The project does not contain hidden site-specific automation. Site permission does not guarantee that every site's video players support every control; protected, cross-origin, or custom players may behave differently.

## Keyboard shortcut

\`Alt+Shift+V\` toggles the panel on a page where the content script is already active. Manage it at \`brave://extensions/shortcuts\`.

## Development and tests

No package installation is needed.

\`\`\`sh
npm test
\`\`\`

Load the project folder in Brave using **Load unpacked**. After changing files, reload the extension at \`brave://extensions\` and refresh the test page.

## Security and privacy boundaries

- Host permissions are optional and requested per site, not at installation.
- No external analytics, telemetry, account, or backend service.
- No remote code execution or externally hosted JavaScript.
- No peer IP harvesting, geolocation inference, VPN/proxy bypass, fingerprinting, moderation evasion, or identity recognition.
- No automatic skipping, scraping, or modification of third-party platform internals.
- Camera and microphone access remain under the website and browser's normal permission controls.

## Compatibility

Designed for current Chromium-based Brave builds that support Manifest V3. A clean manifest and JavaScript syntax check are part of CI. Actual compatibility still needs manual verification against the current Brave release and each target video-chat site.

## License

MIT.