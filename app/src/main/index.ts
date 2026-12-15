import { app, BrowserWindow, globalShortcut, ipcMain, screen } from 'electron'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

let mainWindow: BrowserWindow | null = null
let isExpanded = false
let isVisible = true

const INITIAL_WIDTH = 318
const INITIAL_HEIGHT = 40
const EXPANDED_WIDTH = 400
const EXPANDED_HEIGHT = 480

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay()
  const { workArea } = primaryDisplay

  mainWindow = new BrowserWindow({
    width: INITIAL_WIDTH,
    height: INITIAL_HEIGHT,
    x: Math.round(workArea.x + (workArea.width - INITIAL_WIDTH) / 2),
    y: workArea.y + 8, // 8px from top
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // macOS: visible on all workspaces including fullscreen
  if (process.platform === 'darwin') {
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
    mainWindow.setAlwaysOnTop(true, 'floating')
  }

  // Load the renderer
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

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
    mainWindow.setBounds({
      x: currentX - (width - mainWindow.getBounds().width) / 2,
      y: currentY,
      width,
      height,
    })
  }
})

ipcMain.handle('notch:move', (_event, deltaX: number, deltaY: number) => {
  if (mainWindow) {
    const [x, y] = mainWindow.getPosition()
    mainWindow.setPosition(Math.round(x + deltaX), Math.round(y + deltaY))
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
        // Toggle expand/collapse
        const newExpanded = !isExpanded
        isExpanded = newExpanded
        mainWindow.webContents.send('notch:expand-changed', newExpanded)
        mainWindow.setSize(
          newExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH,
          newExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT
        )
        // Re-center horizontally
        const primaryDisplay = screen.getPrimaryDisplay()
        const { workArea } = primaryDisplay
        const [, y] = mainWindow.getPosition()
        const newWidth = newExpanded ? EXPANDED_WIDTH : INITIAL_WIDTH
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

app.whenReady().then(() => {
  createWindow()
  registerGlobalHotkey()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll()
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
})