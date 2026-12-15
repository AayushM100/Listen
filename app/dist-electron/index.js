import { BrowserWindow, app, globalShortcut, ipcMain, screen } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
// src/main/index.ts
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var mainWindow = null;
var isExpanded = false;
var isVisible = true;
var INITIAL_WIDTH = 318;
var INITIAL_HEIGHT = 40;
var EXPANDED_WIDTH = 400;
var EXPANDED_HEIGHT = 480;
function createWindow() {
	const { workArea } = screen.getPrimaryDisplay();
	mainWindow = new BrowserWindow({
		width: INITIAL_WIDTH,
		height: INITIAL_HEIGHT,
		x: Math.round(workArea.x + (workArea.width - INITIAL_WIDTH) / 2),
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
	if (process.env.NODE_ENV === "development") mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
	else mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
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
		mainWindow.setBounds({
			x: currentX - (width - mainWindow.getBounds().width) / 2,
			y: currentY,
			width,
			height
		});
	}
});
ipcMain.handle("notch:move", (_event, deltaX, deltaY) => {
	if (mainWindow) {
		const [x, y] = mainWindow.getPosition();
		mainWindow.setPosition(Math.round(x + deltaX), Math.round(y + deltaY));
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
				mainWindow.setSize(newExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH, newExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT);
				const { workArea } = screen.getPrimaryDisplay();
				const [, y] = mainWindow.getPosition();
				const newWidth = newExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH;
				mainWindow.setPosition(Math.round(workArea.x + (workArea.width - newWidth) / 2), y);
			}
		}
	})) console.error("Failed to register global hotkey:", accelerator);
}
app.whenReady().then(() => {
	createWindow();
	registerGlobalHotkey();
	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) createWindow();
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
