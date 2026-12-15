let electron = require("electron");
// src/preload/index.ts
electron.contextBridge.exposeInMainWorld("electronAPI", {
	notchResize: (width, height) => electron.ipcRenderer.invoke("notch:resize", width, height),
	notchMove: (deltaX, deltaY) => electron.ipcRenderer.invoke("notch:move", deltaX, deltaY),
	notchToggleVisibility: () => electron.ipcRenderer.invoke("notch:toggle-visibility"),
	notchGetInitialState: () => electron.ipcRenderer.invoke("notch:get-initial-state"),
	onExpandChanged: (callback) => {
		electron.ipcRenderer.on("notch:expand-changed", (_event, expanded) => callback(expanded));
		return () => electron.ipcRenderer.removeAllListeners("notch:expand-changed");
	}
});
