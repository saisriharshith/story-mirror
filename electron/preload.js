const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getBackendUrl: () => ipcRenderer.invoke('get-backend-url'),

  // Ollama helpers
  checkOllama: () => ipcRenderer.invoke('check-ollama'),
  checkOllamaModel: () => ipcRenderer.invoke('check-ollama-model'),
  installOllamaModel: (model) => ipcRenderer.invoke('install-ollama-model', model),

  // System
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showItemInFolder: (path) => ipcRenderer.invoke('show-item-in-folder', path),

  // Platform
  platform: process.platform,
})