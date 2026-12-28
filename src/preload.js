
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mahio', {
  newTab: (url) => ipcRenderer.invoke('new-tab', url),
  navigate: (url) => ipcRenderer.invoke('navigate', url),
  switchTab: (id) => ipcRenderer.invoke('switch-tab', id),
  closeTab: (id) => ipcRenderer.invoke('close-tab', id),
  browserAction: (action) => ipcRenderer.invoke('browser-action', action),
  windowControl: (action) => ipcRenderer.invoke('window-control', action),
  onTabsUpdated: (callback) => {
    ipcRenderer.on('tabs-updated', (_event, data) => callback(data));
  }
});
