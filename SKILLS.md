# SKILLS.md — Implementation Playbooks

## Skill 1: Electron Always-on-Top Notch Window
- Create `BrowserWindow` with: `frame: false`, `transparent: true`, `alwaysOnTop: true`, `skipTaskbar: true`, `resizable: false`, `hasShadow: false`.
- On macOS, call `win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })` and `win.setAlwaysOnTop(true, 'floating')`.
- Position at top-center of primary display (`screen.getPrimaryDisplay().workArea`).
- Dynamically resize window via IPC (`ipcMain.handle('notch:resize', (_, w, h) => ...)`).
- **Click vs Drag:** Track `mousedown` screen coordinates in renderer; only fire expand/collapse if `Math.hypot(dx, dy) < 4`, otherwise send window move delta via IPC.

## Skill 2: Spotify OAuth 2.0 PKCE (Desktop Loopback)
1. Generate 64-char random `code_verifier` + SHA-256 base64url `code_challenge`.
2. Spin up a temporary Node `http.createServer` listening on `127.0.0.1:8888`.
3. Open Spotify `/authorize` URL in user's default browser (`shell.openExternal`).
4. Catch `?code=...` on `/callback`, close the temporary server, exchange code for `access_token` + `refresh_token` at `https://accounts.spotify.com/api/token`.
5. Store `refresh_token` locally using Electron `safeStorage` (or encrypted JSON in `app.getPath('userData')`). Auto-refresh before the 3600s expiry.

## Skill 3: Rate-Limit-Safe Playback Polling
- Poll `GET /v1/me/player` every `5000ms` ONLY when Notch is expanded and window is visible.
- Immediately pause polling when collapsed or when `is_playing === false` (resume on user interaction).
- Interpolate track elapsed time locally every `1000ms` between API polls so the progress bar ticks smoothly without extra API calls.
- On HTTP `429`, read `Retry-After` header and back off cleanly.

## Skill 4: Packaging with `electron-builder`
- Configure `electron-builder.yml` with `appId: com.aayush.listen`, `productName: Listen`.
- Build targets: `nsis` (Windows `.exe`) and `dmg` (macOS `.dmg`).