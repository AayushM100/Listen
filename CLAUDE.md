# Listen — Project Rules for Claude Code

## Overview
"Listen" is an always-on-top, pure-black floating Notch widget (`app/`) that controls Spotify Desktop playback and switches playlists, paired with a Liquid Glass landing page (`web/`).

## Tech Stack
- `app/`: Electron + React + TypeScript + Tailwind CSS + Framer Motion (Vite + `electron-builder`)
- `web/`: React + TypeScript + Tailwind CSS + Framer Motion (Vite, deployed to Vercel/GitHub Pages)

## Mandatory Reading Before Coding
- Read `PRD.md` for feature scope and Spotify API endpoints.
- Read `DESIGN.md` for exact visual tokens, Notch layout, and Liquid Glass rules.
- Read `SKILLS.md` for PKCE OAuth, Electron window flags, and rate-limit patterns.

## Hard Engineering Rules
1. NEVER put a Spotify `Client Secret` anywhere in the repo. Use OAuth 2.0 PKCE (`http://127.0.0.1:8888/callback`).
2. NEVER use `localhost` for Spotify Redirect URI; always use `127.0.0.1:8888/callback`.
3. Keep `app/` and `web/` strictly separated; do not share `node_modules`.
4. Never build an entire page or app in one giant pass. Complete one milestone, verify it works, then move to the next.
5. Respect Spotify rate limits: poll `/v1/me/player` at most every 5s when expanded; pause polling when collapsed or paused.
6. Every button, slider, and playlist item must be wired to real state—no dead placeholders.