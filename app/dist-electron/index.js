import { BrowserWindow, app, globalShortcut, ipcMain, safeStorage, screen, shell } from "electron";
import path from "node:path";
import { URL, fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
// src/main/auth.ts
var __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
var SPOTIFY_AUTH_URL = "https://accounts.spotify.com/authorize";
var SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
var REDIRECT_URI = "http://127.0.0.1:8888/callback";
var AUTH_TIMEOUT_MS = 9e4;
var SCOPES = [
	"user-read-playback-state",
	"user-modify-playback-state",
	"user-read-currently-playing",
	"playlist-read-private",
	"user-library-read",
	"user-library-modify"
].join(" ");
var cachedDefaultClientId = null;
function loadDefaultClientId() {
	if (cachedDefaultClientId) return cachedDefaultClientId;
	try {
		const envPath = path.join(__dirname$1, "../.env");
		const match = readFileSync(envPath, "utf-8").match(/^VITE_SPOTIFY_CLIENT_ID=(.+)$/m);
		if (match && match[1].trim()) {
			cachedDefaultClientId = match[1].trim();
			return cachedDefaultClientId;
		}
	} catch {}
	throw new Error("VITE_SPOTIFY_CLIENT_ID not found in app/.env");
}
var TOKEN_STORAGE_KEY = "spotify_tokens";
var CUSTOM_CLIENT_ID_KEY = "custom_client_id";
var tokenRefreshInterval = null;
var getMainWindow = null;
var pendingAuthResolve = null;
var pendingAuthReject = null;
var authServer = null;
var authTimeout = null;
function generatePKCE() {
	const codeVerifier = randomBytes(64).toString("base64url");
	return {
		codeVerifier,
		codeChallenge: createHash("sha256").update(codeVerifier).digest("base64url")
	};
}
async function getStoredTokens() {
	try {
		const encrypted = app.getPath("userData");
		const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY);
		const fs = await import("node:fs/promises");
		try {
			const encryptedData = await fs.readFile(tokensPath);
			if (!safeStorage.isEncryptionAvailable()) {
				console.warn("safeStorage encryption not available");
				return null;
			}
			const decrypted = safeStorage.decryptString(encryptedData);
			return JSON.parse(decrypted);
		} catch {
			return null;
		}
	} catch (error) {
		console.error("Error reading stored tokens:", error);
		return null;
	}
}
async function storeTokens(tokens) {
	try {
		const encrypted = app.getPath("userData");
		const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY);
		const fs = await import("node:fs/promises");
		if (!safeStorage.isEncryptionAvailable()) {
			console.warn("safeStorage encryption not available, storing unencrypted");
			await fs.writeFile(tokensPath, JSON.stringify(tokens));
			return;
		}
		const encryptedData = safeStorage.encryptString(JSON.stringify(tokens));
		await fs.writeFile(tokensPath, encryptedData);
	} catch (error) {
		console.error("Error storing tokens:", error);
	}
}
async function deleteStoredTokens() {
	try {
		const encrypted = app.getPath("userData");
		const tokensPath = path.join(encrypted, TOKEN_STORAGE_KEY);
		await (await import("node:fs/promises")).unlink(tokensPath).catch(() => {});
	} catch (error) {
		console.error("Error deleting tokens:", error);
	}
}
async function getCustomClientId() {
	try {
		const encrypted = app.getPath("userData");
		const clientIdPath = path.join(encrypted, CUSTOM_CLIENT_ID_KEY);
		const fs = await import("node:fs/promises");
		try {
			return (await fs.readFile(clientIdPath, "utf-8")).trim() || null;
		} catch {
			return null;
		}
	} catch {
		return null;
	}
}
async function setCustomClientId(clientId) {
	try {
		const encrypted = app.getPath("userData");
		const clientIdPath = path.join(encrypted, CUSTOM_CLIENT_ID_KEY);
		await (await import("node:fs/promises")).writeFile(clientIdPath, clientId.trim());
	} catch (error) {
		console.error("Error storing custom client ID:", error);
	}
}
async function getEffectiveClientId() {
	const custom = await getCustomClientId();
	if (custom) return custom;
	return loadDefaultClientId();
}
async function refreshAccessToken(tokens) {
	const clientId = await getEffectiveClientId();
	const params = new URLSearchParams({
		grant_type: "refresh_token",
		refresh_token: tokens.refresh_token,
		client_id: clientId
	});
	const response = await fetch(SPOTIFY_TOKEN_URL, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: params.toString()
	});
	if (!response.ok) {
		const error = await response.json().catch(() => ({}));
		throw new Error(`Token refresh failed: ${response.status} ${JSON.stringify(error)}`);
	}
	const data = await response.json();
	const newTokens = {
		access_token: data.access_token,
		refresh_token: data.refresh_token || tokens.refresh_token,
		expires_at: Date.now() + data.expires_in * 1e3,
		client_id: clientId
	};
	await storeTokens(newTokens);
	return newTokens;
}
async function getValidAccessToken() {
	const tokens = await getStoredTokens();
	if (!tokens) return null;
	if (tokens.expires_at - Date.now() < 6e4) try {
		return (await refreshAccessToken(tokens)).access_token;
	} catch (error) {
		console.error("Failed to refresh token:", error);
		await deleteStoredTokens();
		return null;
	}
	return tokens.access_token;
}
function startAutoRefresh(tokens) {
	if (tokenRefreshInterval) clearInterval(tokenRefreshInterval);
	const refreshInterval = Math.max(tokens.expires_at - Date.now() - 3e5, 6e4);
	tokenRefreshInterval = setInterval(async () => {
		const currentTokens = await getStoredTokens();
		if (currentTokens) try {
			await refreshAccessToken(currentTokens);
		} catch (error) {
			console.error("Auto-refresh failed:", error);
			stopAutoRefresh();
		}
	}, refreshInterval);
	tokenRefreshInterval.unref();
}
function stopAutoRefresh() {
	if (tokenRefreshInterval) {
		clearInterval(tokenRefreshInterval);
		tokenRefreshInterval = null;
	}
}
function cleanupAuthFlow(error) {
	if (authServer) {
		authServer.close();
		authServer = null;
	}
	if (authTimeout) {
		clearTimeout(authTimeout);
		authTimeout = null;
	}
	if (error) pendingAuthReject?.(error);
	pendingAuthResolve = null;
	pendingAuthReject = null;
}
function cancelAuthFlow() {
	if (!authServer && !pendingAuthResolve && !pendingAuthReject) return;
	cleanupAuthFlow(/* @__PURE__ */ new Error("Authentication cancelled"));
}
async function startAuthFlow() {
	if (!getMainWindow) throw new Error("Main window getter not set");
	if (!getMainWindow()) throw new Error("Main window not available");
	cancelAuthFlow();
	const { codeVerifier, codeChallenge } = generatePKCE();
	const codeVerifierPath = path.join(app.getPath("userData"), "pkce_verifier");
	await (await import("node:fs/promises")).writeFile(codeVerifierPath, codeVerifier).catch(console.error);
	const clientId = await getEffectiveClientId();
	const authUrl = new URL(SPOTIFY_AUTH_URL);
	authUrl.searchParams.set("client_id", clientId);
	authUrl.searchParams.set("response_type", "code");
	authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
	authUrl.searchParams.set("scope", SCOPES);
	authUrl.searchParams.set("code_challenge_method", "S256");
	authUrl.searchParams.set("code_challenge", codeChallenge);
	authUrl.searchParams.set("show_dialog", "true");
	return new Promise((resolve, reject) => {
		pendingAuthResolve = resolve;
		pendingAuthReject = reject;
		const server = createServer(async (req, res) => {
			const url = new URL(req.url || "", `http://${req.headers.host}`);
			if (url.pathname === "/callback") {
				const code = url.searchParams.get("code");
				const error = url.searchParams.get("error");
				if (error) {
					res.writeHead(400, { "Content-Type": "text/html" });
					res.end("<h1>Authentication Failed</h1><p>You can close this window.</p>");
					cleanupAuthFlow(/* @__PURE__ */ new Error(`OAuth error: ${error}`));
					return;
				}
				if (!code) {
					res.writeHead(400, { "Content-Type": "text/html" });
					res.end("<h1>Authentication Failed</h1><p>No authorization code received.</p>");
					cleanupAuthFlow(/* @__PURE__ */ new Error("No authorization code received"));
					return;
				}
				let codeVerifier = "";
				try {
					codeVerifier = await (await import("node:fs/promises")).readFile(codeVerifierPath, "utf-8");
				} catch {}
				try {
					const tokenParams = new URLSearchParams({
						grant_type: "authorization_code",
						code,
						redirect_uri: REDIRECT_URI,
						client_id: await getEffectiveClientId(),
						code_verifier: codeVerifier
					});
					const tokenResponse = await fetch(SPOTIFY_TOKEN_URL, {
						method: "POST",
						headers: { "Content-Type": "application/x-www-form-urlencoded" },
						body: tokenParams.toString()
					});
					if (!tokenResponse.ok) {
						const error = await tokenResponse.json().catch(() => ({}));
						throw new Error(`Token exchange failed: ${tokenResponse.status} ${JSON.stringify(error)}`);
					}
					const data = await tokenResponse.json();
					const tokens = {
						access_token: data.access_token,
						refresh_token: data.refresh_token,
						expires_at: Date.now() + data.expires_in * 1e3,
						client_id: await getEffectiveClientId()
					};
					await storeTokens(tokens);
					startAutoRefresh(tokens);
					res.writeHead(200, { "Content-Type": "text/html" });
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
                <script>setTimeout(() => window.close(), 2000)<\/script>
              </body>
            </html>
          `);
					const win = getMainWindow?.();
					if (win) win.focus();
					cleanupAuthFlow(null);
					resolve(tokens);
				} catch (error) {
					res.writeHead(500, { "Content-Type": "text/html" });
					res.end("<h1>Authentication Failed</h1><p>You can close this window.</p>");
					cleanupAuthFlow(error instanceof Error ? error : new Error(String(error)));
				}
			} else {
				res.writeHead(404);
				res.end();
			}
		});
		authServer = server;
		authTimeout = setTimeout(() => {
			cleanupAuthFlow(/* @__PURE__ */ new Error("Authentication timed out after 90 seconds"));
		}, AUTH_TIMEOUT_MS);
		authTimeout.unref();
		server.listen(8888, "127.0.0.1", () => {
			shell.openExternal(authUrl.toString());
		});
		server.on("error", (error) => {
			if (error.code === "EADDRINUSE") {
				console.error("Port 8888 in use, trying to kill existing process...");
				cleanupAuthFlow(/* @__PURE__ */ new Error("Port 8888 is in use. Please close any other Listen instances."));
			}
		});
	});
}
async function logout() {
	await deleteStoredTokens();
	stopAutoRefresh();
}
async function isAuthenticated() {
	if (!await getStoredTokens()) return false;
	return !!await getValidAccessToken();
}
async function initializeAuth() {
	const tokens = await getStoredTokens();
	if (tokens) {
		if (tokens.expires_at - Date.now() < 0) try {
			startAutoRefresh(await refreshAccessToken(tokens));
		} catch {
			await deleteStoredTokens();
		}
		else startAutoRefresh(tokens);
	}
}
function setupAuthIpc(windowGetter) {
	getMainWindow = windowGetter;
	ipcMain.handle("auth:login", async () => {
		return startAuthFlow();
	});
	ipcMain.handle("auth:cancel", async () => {
		cancelAuthFlow();
		return { success: true };
	});
	ipcMain.handle("auth:getToken", async () => {
		return getValidAccessToken();
	});
	ipcMain.handle("auth:logout", async () => {
		await logout();
		return { success: true };
	});
	ipcMain.handle("auth:setCustomClientId", async (_event, clientId) => {
		await setCustomClientId(clientId);
		return { success: true };
	});
	ipcMain.handle("auth:getCustomClientId", async () => {
		return getCustomClientId();
	});
	ipcMain.handle("auth:isAuthenticated", async () => {
		return isAuthenticated();
	});
}
// src/main/index.ts
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var mainWindow = null;
var isExpanded = false;
var isVisible = true;
var COLLAPSED_WIDTH = 318;
var COLLAPSED_HEIGHT = 40;
var EXPANDED_WIDTH = 410;
var EXPANDED_HEIGHT = 480;
var AUTH_WIDTH = 320;
var AUTH_HEIGHT = 210;
function createWindow() {
	const { workArea } = screen.getPrimaryDisplay();
	mainWindow = new BrowserWindow({
		width: AUTH_WIDTH,
		height: AUTH_HEIGHT,
		x: Math.round(workArea.x + (workArea.width - AUTH_WIDTH) / 2),
		y: workArea.y + 8,
		frame: false,
		transparent: true,
		alwaysOnTop: true,
		skipTaskbar: true,
		resizable: false,
		hasShadow: false,
		show: false,
		webPreferences: {
			preload: path.join(__dirname, "../dist-electron/preload.js"),
			contextIsolation: true,
			nodeIntegration: false
		}
	});
	if (process.platform === "darwin") {
		mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
		mainWindow.setAlwaysOnTop(true, "floating");
	}
	if (process.platform === "win32") mainWindow.setAlwaysOnTop(true, "screen-saver");
	mainWindow.show();
	if (process.env.NODE_ENV === "development") mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
	else mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
	mainWindow.webContents.on("console-message", (_event, level, message) => {
		if (level === 3) console.error("Renderer console error:", message);
	});
	mainWindow.once("ready-to-show", () => {
		mainWindow?.show();
	});
	mainWindow.on("closed", () => {
		mainWindow = null;
	});
}
ipcMain.handle("notch:resize", (_event, width, height) => {
	if (mainWindow) {
		const [currentX, currentY] = mainWindow.getPosition();
		const bounds = mainWindow.getBounds();
		const workArea = screen.getPrimaryDisplay().workArea;
		const safeWidth = Math.max(1, Math.round(width));
		const safeHeight = Math.max(1, Math.round(height));
		const safeX = Math.round(currentX - (safeWidth - bounds.width) / 2);
		const safeY = currentY;
		const clampedX = Math.max(workArea.x, Math.min(safeX, workArea.x + workArea.width - safeWidth));
		const clampedY = Math.max(workArea.y, Math.min(safeY, workArea.y + workArea.height - safeHeight));
		mainWindow.setBounds({
			x: clampedX,
			y: clampedY,
			width: safeWidth,
			height: safeHeight
		});
		if (safeWidth === COLLAPSED_WIDTH && safeHeight === COLLAPSED_HEIGHT) isExpanded = false;
		else if (safeWidth === EXPANDED_WIDTH && safeHeight === EXPANDED_HEIGHT) isExpanded = true;
	}
});
ipcMain.handle("notch:move", (_event, deltaX, deltaY) => {
	if (mainWindow) {
		const workArea = screen.getPrimaryDisplay().workArea;
		const [x, y] = mainWindow.getPosition();
		const newX = Math.max(workArea.x, Math.min(Math.round(x + deltaX), workArea.x + workArea.width - mainWindow.getBounds().width));
		const newY = Math.max(workArea.y, Math.min(Math.round(y + deltaY), workArea.y + workArea.height - mainWindow.getBounds().height));
		mainWindow.setPosition(newX, newY);
	}
});
ipcMain.handle("notch:toggle-visibility", () => {
	if (mainWindow) {
		if (isVisible) mainWindow.hide();
		else mainWindow.show();
		isVisible = !isVisible;
	}
});
ipcMain.handle("notch:get-initial-state", () => {
	return {
		isExpanded,
		isVisible
	};
});
function registerGlobalHotkey() {
	const accelerator = process.platform === "darwin" ? "Cmd+Shift+Space" : "Ctrl+Shift+Space";
	if (!globalShortcut.register(accelerator, () => {
		if (mainWindow) {
			if (!isVisible) {
				mainWindow.show();
				isVisible = true;
			} else {
				const newExpanded = !isExpanded;
				isExpanded = newExpanded;
				mainWindow.webContents.send("notch:expand-changed", newExpanded);
				mainWindow.setSize(newExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH, newExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT);
				const { workArea } = screen.getPrimaryDisplay();
				const [, y] = mainWindow.getPosition();
				const newWidth = newExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH;
				mainWindow.setPosition(Math.round(workArea.x + (workArea.width - newWidth) / 2), y);
			}
		}
	})) console.error("Failed to register global hotkey:", accelerator);
}
app.whenReady().then(async () => {
	await initializeAuth();
	createWindow();
	setupAuthIpc(() => mainWindow);
	registerGlobalHotkey();
	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) createWindow();
	});
	app.on("render-process-gone", (_event, _webContents, details) => {
		console.error("Render process gone:", details.reason, "exitCode:", details.exitCode);
	});
});
app.on("window-all-closed", () => {
	globalShortcut.unregisterAll();
	if (process.platform !== "darwin") app.quit();
});
app.on("will-quit", () => {
	globalShortcut.unregisterAll();
});
export {};
