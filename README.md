# Listen

**Change the song. Stay in your work.**

Listen is an always-on-top, pure-black (`#000000`) floating Spotify Notch for **Windows** and **macOS**. Control playback, like songs, scrub timelines, adjust volume, and switch playlists without ever leaving your editor, browser, or game.

Built with **Electron**, **React**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, and the **Spotify Web API (OAuth 2.0 PKCE)**.

## The Problem

Skipping a single song or switching a playlist shouldn't break your focus. Without Listen, every time you want to change your music you have to:

1. Leave what you're doing (Alt-Tab out of VS Code, Chrome, or a fullscreen app).

2. Find the Spotify window buried behind 10 other windows.

3. Hunt for the song, heart icon, or playlist.

4. Click it.

5. Find your way back and rebuild your focus.

## How Listen Fixes It

Listen floats a sleek, minimalist **Notch** right at the top of your screen—always on top, zero clutter, and pure black so it blends into your display bezel:

* **Collapsed Pill**: Album art, track title, animated 4-bar equalizer, and instant Prev / Play-Pause / Next controls.

* **Expanded Notch**: Full transport bar (Shuffle, Prev, Play/Pause, Next, Repeat), interactive seek bar, volume slider, Heart toggle (Like/Unlike synced with Spotify), and a collapsible **Playlists** drawer.

* **One Global Hotkey**: Press `Ctrl + Shift + Space` anytime to expand or collapse.

* **Drag Anywhere**: Grab any empty area of the Notch to pin it wherever you want on screen.

* **Secure by Design**: Uses **OAuth 2.0 PKCE** with zero Client Secret and encrypts your tokens locally with Electron `safeStorage`.

## Project Workflow

```
flowchart LR
    A["User clicks Listen Notch"] --> B["React Renderer (App.tsx)"]
    B -->|IPC via Preload Bridge| C["Electron Main Process"]
    C -->|OAuth 2.0 PKCE| D["127.0.0.1:8888/callback"]
    D -->|Encrypted Tokens| E["Electron safeStorage"]
    B -->|Spotify Web API + Bearer Token| F["api.spotify.com/v1"]
    F -->|Playback / Library / Playlists| G["Active Spotify Desktop App"]
    F -->|5s Poll + 1s Local Timer + 429 Backoff| B

```

### How It Works Under the Hood

| Layer | Responsibility | 
| ----- | ----- | 
| **Renderer (`app/src/renderer/`)** | Pure-black Notch UI, drag/expand logic, optimistic controls, drift-resistant 1s timer, 5s server polling, and automatic `429 Retry-After` backoff. | 
| **Spotify API Client (`api/spotify.ts`)** | Handles playback state, play/pause/skip/seek/volume, playlists (`GET /me/playlists`), and Liked Songs (`GET /me/library/contains`, `PUT/DELETE /me/library`). | 
| **Preload Bridge (`app/src/preload/`)** | Exposes safe IPC methods (`notchResize`, `notchMove`, `authLogin`, `authGetToken`, `authSetCustomClientId`) to the renderer. | 
| **Main Process (`app/src/main/`)** | Manages the transparent frameless window, global hotkey (`Ctrl+Shift+Space`), loopback PKCE OAuth server (`http://127.0.0.1:8888/callback`), and encrypted token storage via `safeStorage`. | 
| **Landing Page (`web/`)** | Interactive showcase website with live Notch preview and direct download link to GitHub Releases. | 

## Requirements

* **OS**: Windows 10 / 11 (64-bit) or macOS (build from source)

* **Spotify Premium**: Required by Spotify's Web API for playback control endpoints

* **Active Spotify Device**: Spotify Desktop (or mobile app) open on your account

## Installation

### Option A: Quick Install for End Users (Recommended)

1. Go to the [GitHub Releases](https://www.google.com/search?q=https%3A%2F%2Fgithub.com%2F%3Cyour-github-username%3E%2FListen%2Freleases%2Flatest) page.

2. Download the latest `Listen-Setup-*.exe` (Windows) installer.

3. Run the installer.

   * If **Windows SmartScreen** shows *"Windows protected your PC"*, click **More info** → **Run anyway**.

4. Open **Spotify** on your PC and play any song once so Spotify detects an active device.

5. Launch **Listen** and click **Connect Spotify**.

   * **Important (Spotify 5-User Limit):** Spotify Development Mode allows up to **5 users** per Client ID. If you aren't on the owner's allowlist, follow the 2-minute Custom Client ID steps below.

### Option B: Install & Run from Source (Step-by-Step Commands)

#### 1. Prerequisites

Install [Git](https://www.google.com/search?q=https%3A%2F%2Fgit-scm.com%2F) and [Node.js](https://www.google.com/search?q=https%3A%2F%2Fnodejs.org%2F) (v18 or newer). Verify with:

```
git --version
node -v
npm -v

```

#### 2. Clone the Repository

```
git clone https://github.com/AayushM100/Listen.git
cd Listen

```

#### 3. Install & Configure the Desktop App (`app/`)

```
cd app
npm install

```

Create a `.env` file inside `app/`:

```
# Windows (PowerShell)
echo "VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id_here" > .env

# macOS / Linux / Git Bash
echo 'VITE_SPOTIFY_CLIENT_ID=your_spotify_client_id_here' > .env

```

#### 4. Type-Check & Run in Development Mode

```
npx tsc --noEmit
npm run dev

```

#### 5. Build the Windows Installer (`.exe`)

```
npm run build

```

The compiled installer will be created inside `app/release/`.

#### 6. (Optional) Run the Landing Page Locally (`web/`)

```
cd ../web
npm install
npm run dev

```

## Setting Up Your Own Spotify Client ID (2 Minutes)

Because Spotify limits Development Mode apps to **5 allowlisted users**, anyone outside that list can create their own free Client ID:

1. Open the [Spotify Developer Dashboard](https://www.google.com/search?q=https%3A%2F%2Fdeveloper.spotify.com%2Fdashboard) and log in.

2. Click **Create app**.

3. Enter any **App name** (e.g. `Listen Notch`) and **App description**.

4. Under **Redirect URIs**, add **exactly**:

   ```
   http://127.0.0.1:8888/callback
   
   ```

   *(Do not use `localhost` — Spotify requires `127.0.0.1`.)*

5. Check **Web API**, then click **Save**.

6. Open your app's **Settings** and copy the **Client ID**.

7. In **Listen**, open **Settings** (gear icon) → paste your **Client ID** → click **Save** → click **Connect Spotify**.

## How to Use

| Control / Action | What It Does | 
| ----- | ----- | 
| `Ctrl + Shift + Space` | Expand or collapse the Notch from anywhere | 
| **Drag empty area** | Move and pin the Notch anywhere on your screen | 
| **Prev / Play-Pause / Next** | Control Spotify playback in Collapsed or Expanded view | 
| **Heart icon** | Save or remove the current track from Liked Songs | 
| **Progress bar** | Click or scrub anywhere to seek within the track | 
| **Playlists header** | Collapse or expand your Spotify playlist drawer | 
| **Volume slider** | Adjust the active Spotify device volume | 
| **Settings (gear icon)** | Enter a custom Spotify Client ID or log out | 

## Common Problems & How to Fix Them

| Problem | Cause | Solution | 
| ----- | ----- | ----- | 
| **"Windows protected your PC" (SmartScreen)** | Personal open-source builds aren't signed with a paid EV code-signing certificate. | Click **More info** → **Run anyway**. | 
| **`403 Forbidden` on Login or Heart Button** | Account lacks Spotify Premium, isn't on the Developer Dashboard allowlist, or has an outdated cached token. | Confirm you have **Spotify Premium**. Either ask the owner to add your email to their allowlist, or paste your own **Custom Client ID** in Settings. Then click **Settings → Log out → Connect Spotify** to refresh scopes. | 
| **Controls don't respond / "No active device"** | Spotify Desktop is closed or paused with no active Connect session. | Open the Spotify app, play any track once, then retry in Listen. | 
| **`INVALID_CLIENT: Invalid redirect URI`** | Redirect URI in Spotify Dashboard doesn't match exactly. | Set Redirect URI to **exactly** `http://127.0.0.1:8888/callback` (use `127.0.0.1`, not `localhost`, and no trailing slash). | 
| **Port `8888` already in use during login** | Another local app or previous Listen login attempt is occupying port `8888`. | Close any leftover Listen instances in Task Manager (or run \`netstat -ano | 
| **Songs or volume update late** | Spotify API rate limit (`429`) or network latency. | Listen automatically backs off when rate-limited and resumes polling on its own—avoid spamming skip/volume sliders rapidly. | 
| **Notch disappeared or moved off-screen** | Dragged past a monitor edge or display resolution changed. | Press `Ctrl + Shift + Space` or restart Listen from your taskbar / system tray. | 
| **`npm run dev` or `npm run build` fails** | Outdated Node.js version or missing dependencies. | Make sure Node.js v18+ is installed (`node -v`), delete `node_modules` inside `app/`, and run `npm install` again. | 

## Repository Structure

```
Listen/
├── app/                  # Electron + React + TypeScript desktop widget
│   ├── src/
│   │   ├── main/         # Main process, OAuth PKCE server, safeStorage
│   │   ├── preload/      # Safe ContextBridge IPC API
│   │   └── renderer/     # React UI (App.tsx) & Spotify API client (spotify.ts)
│   └── package.json
├── web/                  # Landing page (React + TypeScript + Tailwind v4 + Framer Motion)
│   └── src/
│       ├── config.ts     # GitHub repo, Releases URL, and app version
│       └── App.tsx
└── README.md

```

## Contributing

Contributions, bug reports, and feature requests are welcome!

1. Fork this repository.

2. Create a feature branch (`git checkout -b feat/my-feature`).

3. Commit your changes (`git commit -m "Add my feature"`).

4. Push to your branch (`git push origin feat/my-feature`) and open a Pull Request.

## License

<<<<<<< HEAD
MIT License. Not affiliated with Spotify or Apple.
=======
MIT License. Not affiliated with Spotify or Apple.
>>>>>>> a1b301f3bd465a2bade493b671cc4a123a60cc61
