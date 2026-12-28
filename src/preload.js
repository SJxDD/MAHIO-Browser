const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('mahio', {
  newTab: (url) => ipcRenderer.invoke('new-tab', url),
  navigate: (url) => ipcRenderer.invoke('navigate', url)
});
