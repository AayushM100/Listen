import { app, globalShortcut, BrowserWindow } from 'electron';
import { createNotchWindow, getNotchWindow } from './window';
import { setupAuthIpc } from './auth';
import { setupPlaybackIpc } from './playback';

// Disable hardware acceleration for transparent window
app.disableHardwareAcceleration();

// Ensure single instance
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    // Someone tried to run a second instance, focus our window instead
    const window = getNotchWindow();
    if (window) {
      if (window.isMinimized()) window.restore();
      window.focus();
    }
  });

  app.whenReady().then(async () => {
    // Create the notch window
    createNotchWindow();

    // Setup IPC handlers
    setupAuthIpc();
    setupPlaybackIpc();

    // Register global hotkey: Ctrl+Shift+Space (Win) / Cmd+Shift+Space (Mac)
    const isMac = process.platform === 'darwin';
    const accelerator = isMac ? 'Command+Shift+Space' : 'Control+Shift+Space';

    const registered = globalShortcut.register(accelerator, () => {
      const window = getNotchWindow();
      if (window) {
        // Toggle expand/collapse via IPC to renderer
        window.webContents.send('hotkey:toggle');
      }
    });

    if (!registered) {
      console.error('Failed to register global hotkey:', accelerator);
    }
  });

  app.on('will-quit', () => {
    // Unregister all shortcuts
    globalShortcut.unregisterAll();
  });

  app.on('window-all-closed', () => {
    // On macOS it's common to keep the app running even after all windows are closed
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('activate', () => {
    // On macOS re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createNotchWindow();
    }
  });
}
