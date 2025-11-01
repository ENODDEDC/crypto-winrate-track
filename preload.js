const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getTrades: () => ipcRenderer.invoke('get-trades'),
  addTrade: (result) => ipcRenderer.invoke('add-trade', result),
  clearTrades: () => ipcRenderer.invoke('clear-trades'),
  setAlwaysOnTop: (flag) => ipcRenderer.invoke('set-always-on-top', flag),
  getAlwaysOnTop: () => ipcRenderer.invoke('get-always-on-top'),
  setAutoLaunch: (enable) => ipcRenderer.invoke('set-auto-launch', enable),
  getAutoLaunch: () => ipcRenderer.invoke('get-auto-launch'),
  resizeWindow: (width, height) => ipcRenderer.invoke('resize-window', width, height),
  closeApp: () => ipcRenderer.send('close-app'),
  minimizeApp: () => ipcRenderer.send('minimize-app')
});
