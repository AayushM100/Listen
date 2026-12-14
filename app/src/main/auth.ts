import { ipcMain, shell, app, safeStorage } from 'electron';
import * as http from 'http';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { getNotchWindow } from './window';

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REDIRECT_URI = 'http://127.0.0.1:8888/callback';
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'user-library-read',
  'user-library-modify',
].join(' ');

// Token storage paths
const USER_DATA_DIR = app.getPath('userData');
const TOKEN_FILE = path.join(USER_DATA_DIR, 'tokens.enc');
const CLIENT_ID_FILE = path.join(USER_DATA_DIR, 'client-id.enc');

// Default client ID from env
const DEFAULT_CLIENT_ID = process.env.VITE_SPOTIFY_CLIENT_ID || '';

// In-memory token cache
let tokenCache: {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
} | null = null;

function generateCodeVerifier(): string {
  // 64-char random string (43-128 chars per RFC 7636)
  return crypto.randomBytes(64).toString('base64url');
}

function generateCodeChallenge(codeVerifier: string): string {
  // SHA-256 + base64url encode
  return crypto.createHash('sha256').update(codeVerifier).digest('base64url');
}

function encryptData(data: string): Buffer {
  return safeStorage.encryptString(data);
}

function decryptData(encrypted: Buffer): string {
  return safeStorage.decryptString(encrypted);
}

function saveTokens(accessToken: string, refreshToken: string, expiresIn: number): void {
  const data = JSON.stringify({
    accessToken,
    refreshToken,
    expiresAt: Date.now() + expiresIn * 1000,
  });
  fs.writeFileSync(TOKEN_FILE, encryptData(data));
  tokenCache = JSON.parse(data);
}

function loadTokens(): { accessToken: string; refreshToken: string; expiresAt: number } | null {
  if (tokenCache) return tokenCache;

  try {
    if (fs.existsSync(TOKEN_FILE)) {
      const encrypted = fs.readFileSync(TOKEN_FILE);
      const data = JSON.parse(decryptData(encrypted));
      tokenCache = data;
      return data;
    }
  } catch (e) {
    console.error('Failed to load tokens:', e);
  }
  return null;
}

function saveCustomClientId(clientId: string): void {
  fs.writeFileSync(CLIENT_ID_FILE, encryptData(clientId));
}

function loadCustomClientId(): string | null {
  try {
    if (fs.existsSync(CLIENT_ID_FILE)) {
      const encrypted = fs.readFileSync(CLIENT_ID_FILE);
      return decryptData(encrypted);
    }
  } catch (e) {
    console.error('Failed to load custom client ID:', e);
  }
  return null;
}

function getEffectiveClientId(): string {
  return loadCustomClientId() || DEFAULT_CLIENT_ID;
}

async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; expiresIn: number } | null> {
  const clientId = getEffectiveClientId();

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
  });

  try {
    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Token refresh failed:', error);
      return null;
    }

    const data = await response.json();
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken, // Spotify may not return new refresh token
      expiresIn: data.expires_in,
    };
  } catch (e) {
    console.error('Token refresh error:', e);
    return null;
  }
}

async function getValidAccessToken(): Promise<string | null> {
  const tokens = loadTokens();
  if (!tokens) return null;

  // Check if token is expired or about to expire (30s buffer)
  if (Date.now() >= tokens.expiresAt - 30000) {
    const refreshed = await refreshAccessToken(tokens.refreshToken);
    if (refreshed) {
      saveTokens(refreshed.accessToken, refreshed.refreshToken, refreshed.expiresIn);
      return refreshed.accessToken;
    }
    return null;
  }

  return tokens.accessToken;
}

function startAuthFlow(): void {
  const clientId = getEffectiveClientId();
  if (!clientId) {
    getNotchWindow()?.webContents.send('auth:error', 'No Spotify Client ID configured');
    return;
  }

  const codeVerifier = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);

  // Store code verifier temporarily (in memory for this auth session)
  // In production, you might want to persist this if the server restarts
  const authState = { codeVerifier };

  const authUrl = new URL(SPOTIFY_AUTH_URL);
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  authUrl.searchParams.set('code_challenge_method', 'S256');
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('scope', SCOPES);
  authUrl.searchParams.set('show_dialog', 'true');

  // Create temporary HTTP server to catch callback
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '', `http://${req.headers.host}`);

    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      const error = url.searchParams.get('error');

      if (error) {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end('<h1>Authentication failed</h1><p>Please try again.</p>');
        server.close();
        getNotchWindow()?.webContents.send('auth:complete', false);
        return;
      }

      if (!code) {
        res.writeHead(400, { 'Content-Type': 'text/html' });
        res.end('<h1>No authorization code received</h1>');
        server.close();
        getNotchWindow()?.webContents.send('auth:complete', false);
        return;
      }

      // Exchange code for tokens
      try {
        const tokenParams = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          client_id: clientId,
          code_verifier: authState.codeVerifier,
        });

        const tokenResponse = await fetch(SPOTIFY_TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: tokenParams.toString(),
        });

        if (!tokenResponse.ok) {
          const error = await tokenResponse.json();
          console.error('Token exchange failed:', error);
          throw new Error('Token exchange failed');
        }

        const tokenData = await tokenResponse.json();
        saveTokens(tokenData.access_token, tokenData.refresh_token, tokenData.expires_in);

        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>Listen - Connected</title>
              <style>
                body { font-family: system-ui; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
                .container { text-align: center; }
                .success { color: #1db954; font-size: 48px; margin-bottom: 16px; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="success">✓</div>
                <h1>Listen connected to Spotify!</h1>
                <p>You can close this window and return to the app.</p>
              </div>
            </body>
          </html>
        `);
      } catch (e) {
        console.error('Token exchange error:', e);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end('<h1>Authentication failed</h1><p>Token exchange error.</p>');
      }

      server.close();
      getNotchWindow()?.webContents.send('auth:complete', true);
    }
  });

  server.listen(8888, '127.0.0.1', () => {
    // Open Spotify auth in default browser
    shell.openExternal(authUrl.toString());
  });
}

export function setupAuthIpc(): void {
  // Start OAuth flow
  ipcMain.handle('auth:start', async (_event, customClientId?: string) => {
    if (customClientId) {
      saveCustomClientId(customClientId);
    }
    startAuthFlow();
    return { success: true };
  });

  // Get stored access token (validates and refreshes if needed)
  ipcMain.handle('auth:getStoredToken', async () => {
    const token = await getValidAccessToken();
    return { token };
  });

  // Set custom client ID
  ipcMain.handle('auth:setCustomClientId', async (_event, clientId: string) => {
    saveCustomClientId(clientId);
    return { success: true };
  });

  // Check if authenticated
  ipcMain.handle('auth:isAuthenticated', async () => {
    const token = await getValidAccessToken();
    return { authenticated: !!token };
  });
}

// Export for playback module
export { getValidAccessToken };
