import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  resizeWindow: (width: number, height: number) => ipcRenderer.invoke('notch:resize', width, height),
  moveWindow: (deltaX: number, deltaY: number) => ipcRenderer.invoke('notch:move', deltaX, deltaY),

  // Auth
  startAuth: (clientId: string) => ipcRenderer.invoke('auth:start', clientId),
  getStoredToken: () => ipcRenderer.invoke('auth:getStoredToken'),
  setCustomClientId: (clientId: string) => ipcRenderer.invoke('auth:setCustomClientId', clientId),

  // Playback
  getPlayback: () => ipcRenderer.invoke('playback:get'),
  playPause: () => ipcRenderer.invoke('playback:playPause'),
  nextTrack: () => ipcRenderer.invoke('playback:next'),
  previousTrack: () => ipcRenderer.invoke('playback:previous'),
  seek: (positionMs: number) => ipcRenderer.invoke('playback:seek', positionMs),
  setVolume: (volume: number) => ipcRenderer.invoke('playback:setVolume', volume),
  setShuffle: (state: boolean) => ipcRenderer.invoke('playback:setShuffle', state),
  setRepeat: (state: string) => ipcRenderer.invoke('playback:setRepeat', state),
  likeTrack: (trackId: string) => ipcRenderer.invoke('playback:likeTrack', trackId),
  getPlaylists: () => ipcRenderer.invoke('playback:getPlaylists'),
  playPlaylist: (contextUri: string) => ipcRenderer.invoke('playback:playPlaylist', contextUri),

  // Events
  onAuthComplete: (callback: (success: boolean) => void) =>
    ipcRenderer.on('auth:complete', (_event, success) => callback(success)),
  onPlaybackUpdate: (callback: (playback: any) => void) =>
    ipcRenderer.on('playback:update', (_event, playback) => callback(playback)),
  onWindowResize: (callback: (width: number, height: number) => void) =>
    ipcRenderer.on('window:resize', (_event, width, height) => callback(width, height)),
  onHotkeyToggle: (callback: () => void) =>
    ipcRenderer.on('hotkey:toggle', callback),

  // Send events to main process
  send: (channel: string, ...args: any[]) => ipcRenderer.send(channel, ...args),

  // Cleanup
  removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel),
});
