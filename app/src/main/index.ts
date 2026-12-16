import { app, BrowserWindow, globalShortcut, ipcMain, screen } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeAuth, setupAuthIpc } from './auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow: BrowserWindow | null = null
let isExpanded = false
let isVisible = true

const COLLAPSED_WIDTH = 318
const COLLAPSED_HEIGHT = 40
const EXPANDED_WIDTH = 410
const EXPANDED_HEIGHT = 480
const AUTH_WIDTH = 320
const AUTH_HEIGHT = 210

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { workArea } = primaryDisplay

  mainWindow = new BrowserWindow({
    width: AUTH_WIDTH,
    height: AUTH_HEIGHT,
    x: Math.round(workArea.x + (workArea.width - AUTH_WIDTH) / 2),
    y: workArea.y + 8, // 8px from top
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../dist-electron/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // macOS: visible on all workspaces including fullscreen
  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
    mainWindow.setAlwaysOnTop(true, 'floating')
  }

  if (process.platform === 'win32') {
    // Ensure visibility on startup - use screen-saver level for Windows
    mainWindow.setAlwaysOnTop(true, 'screen-saver')
  }

  // Always show the window regardless of ready-to-show state
  mainWindow.show()

  // Load the renderer
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL!)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  // Surface renderer console errors in the main process log (level 3 = error)
  mainWindow.webContents.on('console-message', (_event, level, message) => {
    if (level === 3) {
      console.error('Renderer console error:', message)
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// IPC Handlers
ipcMain.handle('notch:resize', (_event, width: number, height: number) => {
  if (mainWindow) {
    const [currentX, currentY] = mainWindow.getPosition()
    const bounds = mainWindow.getBounds()
    const primaryDisplay = screen.getPrimaryDisplay()
    const workArea = primaryDisplay.workArea

    // Clamp width/height to valid numbers and clamp to workArea
    const safeWidth = Math.max(1, Math.round(width))
    const safeHeight = Math.max(1, Math.round(height))
    const safeX = Math.round(currentX - (safeWidth - bounds.width) / 2)
    const safeY = currentY

    // Clamp position inside workArea so window can never move off-screen
    const clampedX = Math.max(workArea.x, Math.min(safeX, workArea.x + workArea.width - safeWidth))
    const clampedY = Math.max(workArea.y, Math.min(safeY, workArea.y + workArea.height - safeHeight))

    mainWindow.setBounds({
      x: clampedX,
      y: clampedY,
      width: safeWidth,
      height: safeHeight,
    })
    // Update internal state based on size
    if (safeWidth === COLLAPSED_WIDTH && safeHeight === COLLAPSED_HEIGHT) {
      isExpanded = false
    } else if (safeWidth === EXPANDED_WIDTH && safeHeight === EXPANDED_HEIGHT) {
      isExpanded = true
    }
  }
})

ipcMain.handle('notch:move', (_event, deltaX: number, deltaY: number) => {
  if (mainWindow) {
    const primaryDisplay = screen.getPrimaryDisplay()
    const workArea = primaryDisplay.workArea
    const [x, y] = mainWindow.getPosition()

    // Clamp position inside workArea so window can never move off-screen
    const newX = Math.max(workArea.x, Math.min(Math.round(x + deltaX), workArea.x + workArea.width - mainWindow.getBounds().width))
    const newY = Math.max(workArea.y, Math.min(Math.round(y + deltaY), workArea.y + workArea.height - mainWindow.getBounds().height))

    mainWindow.setPosition(newX, newY)
  }
})

ipcMain.handle('notch:toggle-visibility', () => {
  if (mainWindow) {
    if (isVisible) {
      mainWindow.hide()
    } else {
      mainWindow.show()
    }
    isVisible = !isVisible
  }
})

ipcMain.handle('notch:get-initial-state', () => {
  return { isExpanded, isVisible }
})

// Global hotkey: Ctrl+Shift+Space (Win) / Cmd+Shift+Space (Mac)
function registerGlobalHotkey() {
  const accelerator = process.platform === 'darwin' ? 'Cmd+Shift+Space' : 'Ctrl+Shift+Space'
  const success = globalShortcut.register(accelerator, () => {
    if (mainWindow) {
      if (!isVisible) {
        mainWindow.show()
        isVisible = true
      } else {
        // Toggle expand/collapse - only if authenticated (renderer handles auth state)
        const newExpanded = !isExpanded
        isExpanded = newExpanded
        mainWindow.webContents.send('notch:expand-changed', newExpanded)
        mainWindow.setSize(
          newExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH,
          newExpanded ? EXPANDED_HEIGHT : COLLAPSED_HEIGHT
        )
        // Re-center horizontally
        const primaryDisplay = screen.getPrimaryDisplay()
        const { workArea } = primaryDisplay
        const [, y] = mainWindow.getPosition()
        const newWidth = newExpanded ? EXPANDED_WIDTH : COLLAPSED_WIDTH
        mainWindow.setPosition(
          Math.round(workArea.x + (workArea.width - newWidth) / 2),
          y
        )
      }
    }
  })

  if (!success) {
    console.error('Failed to register global hotkey:', accelerator)
  }
}

app.whenReady().then(async () => {
  await initializeAuth()

  createWindow()
  setupAuthIpc(() => mainWindow)
  registerGlobalHotkey()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })

  // Log renderer crashes so a vanished notch is diagnosable from the terminal
  app.on('render-process-gone', (_event, _webContents, details) => {
    console.error('Render process gone:', details.reason, 'exitCode:', details.exitCode)
  })
})

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll()
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})