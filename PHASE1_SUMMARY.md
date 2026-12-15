# Phase 1 Complete: Electron Notch Window

## Files Created/Modified

### 1. `app/vite.config.ts`
- Configured with `vite-plugin-electron/simple` (main entry `src/main/index.ts`, preload `src/preload/index.ts`)
- Added `@tailwindcss/vite` plugin
- Externalized `electron` from bundles

### 2. `app/src/main/index.ts`
- `BrowserWindow` with all required flags:
  - `frame: false`
  - `transparent: true`
  - `alwaysOnTop: true`
  - `skipTaskbar: true`
  - `resizable: false`
  - `hasShadow: false`
- Initial size: `318×40px` at top-center of primary display (8px from top)
- macOS guards: `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })` and `setAlwaysOnTop(true, 'floating')`
- IPC handlers:
  - `notch:resize` — dynamic width/height with horizontal re-centering
  - `notch:move` — drag delta window movement
  - `notch:toggle-visibility` — show/hide window
  - `notch:get-initial-state` — returns expand/visibility state
- Global hotkey: `Ctrl+Shift+Space` (Win) / `Cmd+Shift+Space` (Mac) toggles expand/collapse or visibility

### 3. `app/src/preload/index.ts`
- Context bridge exposing `electronAPI` with:
  - `notchResize(width, height)`
  - `notchMove(deltaX, deltaY)`
  - `notchToggleVisibility()`
  - `notchGetInitialState()`
  - `onExpandChanged(callback)` — returns cleanup function

### 4. `app/src/renderer/`
- `index.html` — loads `/src/renderer/main.tsx`
- `main.tsx` — React 19 root with `StrictMode`
- `index.css` — Tailwind v4 import, theme colors (surface `#000000`, text `#FFFFFF`/`#A1A1AA`, accent `#1DB954`), transparent background, Inter font
- `App.tsx` — Main notch component with:
  - Pure black (`#000000`) pill with `1px solid rgba(255,255,255,0.13)` border, `border-radius: 28px`
  - Click-vs-drag detection: `< 4px` = click (toggles expand/collapse), `≥ 4px` = drag (moves window)
  - Framer Motion spring: `stiffness: 420, damping: 32, mass: 0.8`
  - Collapsed state: centered white play button (`36×36px`, `#FFFFFF` bg, `#000000` icon) with `whileHover={scale:1.08}`, `whileTap={scale:0.88}`
  - Expanded state: placeholder with "Listen" title and collapse button (chevron up)
  - Double-click toggles visibility
  - Escape key collapses when expanded

## Design Compliance (DESIGN.md)
- ✅ Pure black surface `#000000`
- ✅ Border `1px solid rgba(255,255,255,0.13)`
- ✅ Border radius `24px–28px` (using 28px)
- ✅ White play circle `36×36px` with black icon (never green)
- ✅ Framer Motion spring transition exact values
- ✅ Button hover/tap scale animations exact values
- ✅ Initial size `318×40px` (collapsed)
- ✅ Top-center positioning

## SKILLS.md Compliance (Skill 1)
- ✅ `frame: false`, `transparent: true`, `alwaysOnTop: true`, `skipTaskbar: true`, `resizable: false`, `hasShadow: false`
- ✅ macOS `setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })` and `setAlwaysOnTop(true, 'floating')`
- ✅ Position at top-center of primary display (`screen.getPrimaryDisplay().workArea`)
- ✅ Dynamic resize via IPC `notch:resize`
- ✅ Click vs drag: track `mousedown` screen coordinates; fire expand/collapse if `Math.hypot(dx, dy) < 4`, otherwise send move delta via IPC
- ✅ Global hotkey registration