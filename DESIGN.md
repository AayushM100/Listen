# DESIGN.md — Listen Visual & Motion Spec

## 1. Brand & Logo
- **Name:** Listen
- **Logo:** Custom inline SVG headphone silhouette (`#FFFFFF` headband arch, `#000000` earcups with `#1DB954` outline) with **"Listen"** (`Inter`, `font-weight: 700`, `#FFFFFF`) centered and filling the interior space inside the headphones.

## 2. Electron Notch UI (`app/`) — Pure Black Spotify Vibe
- **Colors (60-30-10):**
  - Surface: `#000000` pure black (`border: 1px solid rgba(255,255,255,0.13)`, `border-radius: 24px–28px`).
  - Text: `#FFFFFF` primary, `#A1A1AA` secondary.
  - Accent (10%): `#1DB954` (hover `#1ED760`) ONLY for active Shuffle/Repeat + 4px indicator dot, active equalizer bars, liked heart, active playlist highlight, and progress bar hover.
  - Play/Pause Button: **Pure `#FFFFFF` circle (`36×36px`) with `#000000` icon** (never green).
- **Exact Expanded Layout Order (Top to Bottom):**
  1. Track header (Art + Title/Artist + Heart + Playlist toggle + Collapse)
  2. Transport bar (Shuffle · Prev · White Play Circle · Next · Repeat)
  3. Progress bar (`0:29` · white bar turning `#1DB954` on hover · `2:25`)
  4. Playlist Switcher + Volume slider
- **Animations (Framer Motion):**
  - Morph expand/collapse: `transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.8 }}`
  - Buttons: `whileHover={{ scale: 1.08 }}`, `whileTap={{ scale: 0.88 }}`
  - Heart Like: pop keyframe `scale(1 -> 1.35 -> 1)`

## 3. Landing Page (`web/`) — Pro Liquid Glass
- **Canvas:** `#050507` deep obsidian + fixed SVG `feTurbulence` film grain (`opacity: 0.032`, `pointer-events: none`) + 2 slow-drifting blurred radial orbs (`#1DB954` at `14%`, `#94A3B8` at `9%`).
- **Z-Depth Refraction Spheres (CRITICAL):**
  - Place glowing radial spheres (`110px–176px`, `radial-gradient(circle at 35% 35%, ...)`) **behind** the edges of `.liquid-glass` cards across the Hero, Workspace Simulator, Bento Grid, and FAQ sections so `backdrop-filter` visibly refracts color.
- **`.liquid-glass` Surface:**
  - `background: linear-gradient(135deg, rgba(255,255,255,0.08), rgba(255,255,255,0.018))`
  - `backdrop-filter: blur(28px) saturate(180%)`
  - `border: 1px solid rgba(255,255,255,0.14)`
  - `box-shadow: inset 0 1px 0 rgba(255,255,255,0.26), inset 0 -1px 0 rgba(255,255,255,0.05), 0 24px 56px rgba(0,0,0,0.58)`
- **Cursor Specular Sheen:** Track `mousemove` on every `.liquid-glass` card to move a `280px` `radial-gradient(rgba(255,255,255,0.11), transparent 70%)` highlight across the card.
- **Hard Bans:** NO purple/pink neon borders, NO flat opaque grey cards, NO `alert()`/`confirm()`.