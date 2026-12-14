# PRD — Listen (Floating Spotify Notch)

## 1. Problem & Goal
Users listening to Spotify Desktop must Alt-Tab or hunt for the Spotify window just to skip a song or switch playlists. **Listen** solves this with a tiny, always-on-top Notch docked at the top-center of the screen.

## 2. Core Features (`app/`)
1. **Compact Notch Pill (`318×40px`):**
   - Mini album art, current track title, animated 3-bar `#1DB954` equalizer.
   - Quick mini-controls: Previous, Play/Pause, Next, and Expand arrow.
2. **Expanded Notch (`410px` wide):**
   - Header: Album art, track title, artist name, Heart/Like toggle (`PUT /v1/me/tracks`), Playlist Drawer toggle, Collapse button.
   - Transport row (centered, top): Shuffle (`#1DB954` + dot when active), Previous, **White `#FFFFFF` circular Play/Pause**, Next, Repeat (`#1DB954` + dot when active).
   - Progress row (below transport): Live elapsed time (m:ss from Spotify's progress_ms, interpolated every 1s while playing), white-to-green hover seek bar (PUT /v1/me/player/seek), and total track duration (m:ss from item.duration_ms).
   - Playlist Drawer: Volume slider (`PUT /v1/me/player/volume`) + scrollable list of user playlists (`GET /v1/me/playlists`). Clicking a playlist calls `PUT /v1/me/player/play` with `context_uri`.
3. **Ergonomics:**
   - Draggable anywhere on screen; pointer movement `< 4px` = click, `>= 4px` = drag.
   - Global hotkey `Ctrl+Shift+Space` (Win) / `Cmd+Shift+Space` (Mac) to toggle expand/collapse or visibility.
   - Settings modal: Optional "Custom Spotify Client ID" input so >4 friends can use their own Spotify Developer app if the 5-user Dev Mode allowlist is full.

## 3. Spotify API Scopes Required
- `user-read-playback-state`
- `user-modify-playback-state`
- `user-read-currently-playing`
- `playlist-read-private`
- `user-library-read`
- `user-library-modify`

## 4. Landing Page (`web/`)
- Hero with live interactive Notch demo + OS-aware Download button (`.exe` / `.dmg` linked to GitHub Releases).
- Simulated workspace preview (VS Code, Chrome, Design Canvas) showing the Notch floating on top.
- 4-card Bento feature grid, 3-step friend setup guide, and FAQ accordion.