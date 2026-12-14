import { BrowserWindow, screen, ipcMain, app } from 'electron';
import * as path from 'path';

let notchWindow: BrowserWindow | null = null;

export function createNotchWindow(): BrowserWindow {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  // Initial compact size: 318×40px
  const initialWidth = 318;
  const initialHeight = 40;

  // Position at top-center
  const x = Math.round((screenWidth - initialWidth) / 2);
  const y = 14; // 14px from top as per DESIGN.md

  notchWindow = new BrowserWindow({
    width: initialWidth,
    height: initialHeight,
    x,
    y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    focusable: true,
    show: false, // Don't show until auth is complete
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // macOS specific: visible on all workspaces including fullscreen
  if (process.platform === 'darwin') {
    notchWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    notchWindow.setAlwaysOnTop(true, 'floating');
  }

  // Load the renderer
  if (app.isPackaged) {
    notchWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  } else {
    notchWindow.loadURL('http://localhost:5173');
    // Open DevTools in development
    notchWindow.webContents.openDevTools({ mode: 'detach' });
  }

  // Show window when ready
  notchWindow.once('ready-to-show', () => {
    notchWindow?.show();
  });

  // IPC: Dynamic resize from renderer
  ipcMain.handle('notch:resize', async (_event, width: number, height: number) => {
    if (notchWindow) {
      notchWindow.setSize(width, height, true); // animate
    }
  });

  // IPC: Move window (drag)
  ipcMain.handle('notch:move', async (_event, deltaX: number, deltaY: number) => {
    if (notchWindow) {
      const [currentX, currentY] = notchWindow.getPosition();
      notchWindow.setPosition(Math.round(currentX + deltaX), Math.round(currentY + deltaY));
    }
  });

  return notchWindow;
}

export function getNotchWindow(): BrowserWindow | null {
  return notchWindow;
}

export function showNotchWindow(): void {
  notchWindow?.show();
}

export function hideNotchWindow(): void {
  notchWindow?.hide();
}
