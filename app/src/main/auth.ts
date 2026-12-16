import { app, BrowserWindow, ipcMain, shell, safeStorage } from 'electron'
import { createServer, IncomingMessage, ServerResponse, Server } from 'node:http'
import { URL } from 'node:url'
import { randomBytes, createHash } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Spotify OAuth constants
const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize'
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'
const REDIRECT_URI = 'http://127.0.0.1:8888/callback'
const AUTH_TIMEOUT_MS = 90_000 // 90s timeout for the OAuth flow
const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'user-library-read',
  'user-library-modify',
].join(' ')

// Load default Client ID from app/.env (lazily, so a missing .env doesn't crash startup)
let cachedDefaultClientId: string | null = null
function loadDefaultClientId(): string {
  if (cachedDefaultClientId) return cachedDefaultClientId
  try {
    // __dirname is app/dist-electron in dev, so ../.env resolves to app/.env
    const envPath = path.join(__dirname, '../.env')
    const envContent = readFileSync(envPath, 'utf-8')
    const match = envContent.match(/^VITE_SPOTIFY_CLIENT_ID=(.+)$/m)
    if (match && match[1].trim()) {
      cachedDefaultClientId = match[1].trim()
      return cachedDefaultClientId
    }
  } catch {
    // Ignore errors
  }
  // Never fall back to a placeholder; surface the problem when auth is attempted
  throw new Error('VITE_SPOTIFY_CLIENT_ID not found in app/.env')
}

// Token storage keys
const TOKEN_STORAGE_KEY = 'spotify_tokens'
const CUSTOM_CLIENT_ID_KEY = 'custom_client_id'

interface SpotifyTokens {
  access_token: string
  refresh_token: string
  expires_at: number // Unix timestamp
  client_id: string
}

let tokenRefreshInterval: NodeJS.Timeout | null = null
let getMainWindow: (() => BrowserWindow | null) | null = null
let pendingAuthResolve: ((tokens: SpotifyTokens) => void) | null = null
let pendingAuthReject: ((error: Error) => void) | null = null
let authServer: Server | null = null
let authTimeout: NodeJS.Timeout | null = null

// Generate PKCE code_verifier and code_challenge
function generatePKCE(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = randomBytes(64).toString('base64url')
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url')
  return { codeVerifier, codeChallenge }
}

// Get stored tokens from encrypted storage
async function getStoredTokens(): Promise<SpotifyTokens | null> {
  try {
    const encrypted = app.getPath('userData')
    const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY)
    const fs = await import('node:fs/promises')

    try {
      const encryptedData = await fs.readFile(tokensPath)
      if (!safeStorage.isEncryptionAvailable()) {
        console.warn('safeStorage encryption not available')
        return null
      }
      const decrypted = safeStorage.decryptString(encryptedData)
      return JSON.parse(decrypted) as SpotifyTokens
    } catch {
      return null
    }
  } catch (error) {
    console.error('Error reading stored tokens:', error)
    return null
  }
}

// Store tokens encrypted
async function storeTokens(tokens: SpotifyTokens): Promise<void> {
  try {
    const encrypted = app.getPath('userData')
    const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY)
    const fs = await import('node:fs/promises')

    if (!safeStorage.isEncryptionAvailable()) {
      console.warn('safeStorage encryption not available, storing unencrypted')
      await fs.writeFile(tokensPath, JSON.stringify(tokens))
      return
    }

    const encryptedData = safeStorage.encryptString(JSON.stringify(tokens))
    await fs.writeFile(tokensPath, encryptedData)
  } catch (error) {
    console.error('Error storing tokens:', error)
  }
}

// Delete stored tokens
async function deleteStoredTokens(): Promise<void> {
  try {
    const encrypted = app.getPath('userData')
    const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY)
    const fs = await import('node:fs/promises')
    await fs.unlink(tokensPath).catch(() => {})
  } catch (error) {
    console.error('Error deleting tokens:', error)
  }
}

// Get custom client ID
async function getCustomClientId(): Promise<string | null> {
  try {
    const encrypted = app.getPath('userData')
    const clientIdPath = path.join(encrypted, CUSTOM_CLIENT_ID_KEY)
    const fs = await import('node:fs/promises')

    try {
      const data = await fs.readFile(clientIdPath, 'utf-8')
      return data.trim() || null
    } catch {
      return null
    }
  } catch {
    return null
  }
}

// Store custom client ID
async function setCustomClientId(clientId: string): Promise<void> {
  try {
    const encrypted = app.getPath('userData')
    const clientIdPath = path.join(encrypted, CUSTOM_CLIENT_ID_KEY)
    const fs = await import('node:fs/promises')
    await fs.writeFile(clientIdPath, clientId.trim())
  } catch (error) {
    console.error('Error storing custom client ID:', error)
  }
}

// Get effective client ID (custom saved by user takes priority over .env default)
async function getEffectiveClientId(): Promise<string> {
  const custom = await getCustomClientId()
  if (custom) return custom
  return loadDefaultClientId()
}

// Refresh access token using refresh token
async function refreshAccessToken(tokens: SpotifyTokens): Promise<SpotifyTokens> {
  const clientId = await getEffectiveClientId()

  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: tokens.refresh_token,
    client_id: clientId,
  })

  const response = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(`Token refresh failed: ${response.status} ${JSON.stringify(error)}`)
  }

  const data = await response.json()

  const newTokens: SpotifyTokens = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || tokens.refresh_token,
    expires_at: Date.now() + (data.expires_in * 1000),
    client_id: clientId,
  }

  await storeTokens(newTokens)
  return newTokens
}

// Get valid access token (refresh if needed)
export async function getValidAccessToken(): Promise<string | null> {
  const tokens = await getStoredTokens()
  if (!tokens) return null

  // Refresh if expiring within 60 seconds
  if (tokens.expires_at - Date.now() < 60000) {
    try {
      const newTokens = await refreshAccessToken(tokens)
      return newTokens.access_token
    } catch (error) {
      console.error('Failed to refresh token:', error)
      await deleteStoredTokens()
      return null
    }
  }

  return tokens.access_token
}

// Start auto-refresh interval
function startAutoRefresh(tokens: SpotifyTokens): void {
  if (tokenRefreshInterval) {
    clearInterval(tokenRefreshInterval)
  }

  // Refresh 5 minutes before expiry
  const refreshInterval = Math.max((tokens.expires_at - Date.now() - 300000), 60000)

  tokenRefreshInterval = setInterval(async () => {
    const currentTokens = await getStoredTokens()
    if (currentTokens) {
      try {
        await refreshAccessToken(currentTokens)
      } catch (error) {
        console.error('Auto-refresh failed:', error)
        stopAutoRefresh()
      }
    }
  }, refreshInterval)

  tokenRefreshInterval.unref()
}

function stopAutoRefresh(): void {
  if (tokenRefreshInterval) {
    clearInterval(tokenRefreshInterval)
    tokenRefreshInterval = null
  }
}

// Clean up the in-flight auth flow (server + timeout + pending callbacks)
function cleanupAuthFlow(error: Error | null): void {
  if (authServer) {
    authServer.close()
    authServer = null
  }
  if (authTimeout) {
    clearTimeout(authTimeout)
    authTimeout = null
  }
  if (error) {
    pendingAuthReject?.(error)
  }
  pendingAuthResolve = null
  pendingAuthReject = null
}

// Cancel any in-flight auth flow (exposed via IPC)
export function cancelAuthFlow(): void {
  if (!authServer && !pendingAuthResolve && !pendingAuthReject) return
  cleanupAuthFlow(new Error('Authentication cancelled'))
}

// Start OAuth flow
export async function startAuthFlow(): Promise<SpotifyTokens> {
  if (!getMainWindow) {
    throw new Error('Main window getter not set')
  }
  const mainWindow = getMainWindow()
  if (!mainWindow) {
    throw new Error('Main window not available')
  }

  // If a flow is already in flight, cancel it first
  cancelAuthFlow()

  // Generate PKCE and store code_verifier first
  const { codeVerifier, codeChallenge } = generatePKCE()

  // Store code_verifier for later use
  const codeVerifierPath = path.join(app.getPath('userData'), 'pkce_verifier')
  const fs = await import('node:fs/promises')
  await fs.writeFile(codeVerifierPath, codeVerifier).catch(console.error)

  const clientId = await getEffectiveClientId()
  const authUrl = new URL(SPOTIFY_AUTH_URL)
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('redirect_uri', REDIRECT_URI)
  authUrl.searchParams.set('scope', SCOPES)
  authUrl.searchParams.set('code_challenge_method', 'S256')
  authUrl.searchParams.set('code_challenge', codeChallenge)
  authUrl.searchParams.set('show_dialog', 'true')

  return new Promise((resolve, reject) => {
    pendingAuthResolve = resolve
    pendingAuthReject = reject

    // Start temporary HTTP server to catch callback
    const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(req.url || '', `http://${req.headers.host}`)

      if (url.pathname === '/callback') {
        const code = url.searchParams.get('code')
        const error = url.searchParams.get('error')

        if (error) {
          res.writeHead(400, { 'Content-Type': 'text/html' })
          res.end('<h1>Authentication Failed</h1><p>You can close this window.</p>')
          cleanupAuthFlow(new Error(`OAuth error: ${error}`))
          return
        }

        if (!code) {
          res.writeHead(400, { 'Content-Type': 'text/html' })
          res.end('<h1>Authentication Failed</h1><p>No authorization code received.</p>')
          cleanupAuthFlow(new Error('No authorization code received'))
          return
        }

        // Read code_verifier
        let codeVerifier = ''
        try {
          const fs = await import('node:fs/promises')
          codeVerifier = await fs.readFile(codeVerifierPath, 'utf-8')
        } catch {
          // Ignore
        }

        // Exchange code for tokens
        try {
          const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            client_id: await getEffectiveClientId(),
            code_verifier: codeVerifier,
          })

          const tokenResponse = await fetch(SPOTIFY_TOKEN_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: tokenParams.toString(),
          })

          if (!tokenResponse.ok) {
            const error = await tokenResponse.json().catch(() => ({}))
            throw new Error(`Token exchange failed: ${tokenResponse.status} ${JSON.stringify(error)}`)
          }

          const data = await tokenResponse.json()

          const tokens: SpotifyTokens = {
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            expires_at: Date.now() + (data.expires_in * 1000),
            client_id: await getEffectiveClientId(),
          }

          await storeTokens(tokens)
          startAutoRefresh(tokens)

          res.writeHead(200, { 'Content-Type': 'text/html' })
          res.end(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>Listen - Connected</title>
                <style>
                  body { font-family: system-ui; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
                  .success { text-align: center; }
                  .logo { width: 64px; height: 64px; margin-bottom: 16px; }
                </style>
              </head>
              <body>
                <div class="success">
                  <svg class="logo" viewBox="0 0 24 24" fill="none" stroke="#1DB954" stroke-width="2">
                    <path d="M9 18V5l12-2v13"/>
                    <circle cx="6" cy="18" r="3"/>
                    <circle cx="18" cy="16" r="3"/>
                  </svg>
                  <h1>Connected to Spotify!</h1>
                  <p>You can close this window and return to Listen.</p>
                </div>
                <script>setTimeout(() => window.close(), 2000)</script>
              </body>
            </html>
          `)

          // Focus the main window after successful auth
          const win = getMainWindow?.()
          if (win) {
            win.focus()
          }

          // Clean up server/timeout but resolve with tokens
          cleanupAuthFlow(null)
          resolve(tokens)
        } catch (error) {
          res.writeHead(500, { 'Content-Type': 'text/html' })
          res.end('<h1>Authentication Failed</h1><p>You can close this window.</p>')
          cleanupAuthFlow(error instanceof Error ? error : new Error(String(error)))
        }
      } else {
        res.writeHead(404)
        res.end()
      }
    })

    authServer = server

    // 90s timeout: if the user never completes the flow, cancel it
    authTimeout = setTimeout(() => {
      cleanupAuthFlow(new Error('Authentication timed out after 90 seconds'))
    }, AUTH_TIMEOUT_MS)
    authTimeout.unref()

    server.listen(8888, '127.0.0.1', () => {
      shell.openExternal(authUrl.toString())
    })

    server.on('error', (error) => {
      if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        console.error('Port 8888 in use, trying to kill existing process...')
        cleanupAuthFlow(new Error('Port 8888 is in use. Please close any other Listen instances.'))
      }
    })
  })
}

// Logout - clear tokens
export async function logout(): Promise<void> {
  await deleteStoredTokens()
  stopAutoRefresh()
}

// Check if authenticated
export async function isAuthenticated(): Promise<boolean> {
  const tokens = await getStoredTokens()
  if (!tokens) return false

  // Check if we have a valid access token (or can refresh)
  const accessToken = await getValidAccessToken()
  return !!accessToken
}

// Initialize auth on app start
export async function initializeAuth(): Promise<void> {
  const tokens = await getStoredTokens()
  if (tokens) {
    // Check if token is expired and try to refresh
    if (tokens.expires_at - Date.now() < 0) {
      try {
        const newTokens = await refreshAccessToken(tokens)
        startAutoRefresh(newTokens)
      } catch {
        await deleteStoredTokens()
      }
    } else {
      startAutoRefresh(tokens)
    }
  }
}

// IPC handlers setup
export function setupAuthIpc(windowGetter: () => BrowserWindow | null): void {
  getMainWindow = windowGetter

  ipcMain.handle('auth:login', async () => {
    return startAuthFlow()
  })

  ipcMain.handle('auth:cancel', async () => {
    cancelAuthFlow()
    return { success: true }
  })

  ipcMain.handle('auth:getToken', async () => {
    return getValidAccessToken()
  })

  ipcMain.handle('auth:logout', async () => {
    await logout()
    return { success: true }
  })

  ipcMain.handle('auth:setCustomClientId', async (_event, clientId: string) => {
    await setCustomClientId(clientId)
    return { success: true }
  })

  ipcMain.handle('auth:getCustomClientId', async () => {
    return getCustomClientId()
  })

  ipcMain.handle('auth:isAuthenticated', async () => {
    return isAuthenticated()
  })
}
