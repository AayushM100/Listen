import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  notchResize: (width: number, height: number) => ipcRenderer.invoke('notch:resize', width, height),
  notchMove: (deltaX: number, deltaY: number) => ipcRenderer.invoke('notch:move', deltaX, deltaY),
  notchToggleVisibility: () => ipcRenderer.invoke('notch:toggle-visibility'),
  notchGetInitialState: () => ipcRenderer.invoke('notch:get-initial-state'),
  onExpandChanged: (callback: (expanded: boolean) => void) => {
    ipcRenderer.on('notch:expand-changed', (_event, expanded) => callback(expanded))
    return () => ipcRenderer.removeAllListeners('notch:expand-changed')
  },
  // Auth methods
  authLogin: () => ipcRenderer.invoke('auth:login'),
  authCancel: () => ipcRenderer.invoke('auth:cancel'),
  authGetToken: () => ipcRenderer.invoke('auth:getToken'),
  authLogout: () => ipcRenderer.invoke('auth:logout'),
  authSetCustomClientId: (clientId: string) => ipcRenderer.invoke('auth:setCustomClientId', clientId),
  authGetCustomClientId: () => ipcRenderer.invoke('auth:getCustomClientId'),
  authIsAuthenticated: () => ipcRenderer.invoke('auth:isAuthenticated'),
})