const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_FILE = path.join(app.getPath('userData'), 'trades.json');
const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json');

let mainWindow;

// Load settings
function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  return {};
}

// Save settings
function saveSettings(settings) {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

function createWindow() {
  const settings = loadSettings();
  
  // Force default size to 320x520 if not explicitly set
  if (!settings.width || !settings.height) {
    settings.width = 320;
    settings.height = 520;
    saveSettings(settings);
  }
  
  const windowOptions = {
    width: 320,
    height: 520,
    x: settings.x,
    y: settings.y,
    minWidth: 280,
    minHeight: 480,
    frame: false,
    transparent: true,
    alwaysOnTop: settings.alwaysOnTop || false,
    resizable: true,
    skipTaskbar: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  };

  mainWindow = new BrowserWindow(windowOptions);
  mainWindow.loadFile('index.html');
  
  // Save window position when moved (but not size during programmatic resize)
  mainWindow.on('moved', () => {
    const bounds = mainWindow.getBounds();
    const settings = loadSettings();
    settings.x = bounds.x;
    settings.y = bounds.y;
    saveSettings(settings);
  });
  
  // Save always-on-top state
  mainWindow.on('always-on-top-changed', (event, isAlwaysOnTop) => {
    const settings = loadSettings();
    settings.alwaysOnTop = isAlwaysOnTop;
    saveSettings(settings);
  });
}

// Load trades data
function loadTrades() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading trades:', error);
  }
  return { trades: [] };
}

// Save trades data
function saveTrades(data) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error('Error saving trades:', error);
    return false;
  }
}

// IPC handlers
ipcMain.handle('get-trades', () => {
  return loadTrades();
});

ipcMain.handle('add-trade', (event, result) => {
  const data = loadTrades();
  data.trades.push({
    result: result,
    timestamp: Date.now()
  });
  saveTrades(data);
  return data;
});

ipcMain.handle('clear-trades', () => {
  saveTrades({ trades: [] });
  return { trades: [] };
});

ipcMain.handle('set-always-on-top', (event, flag) => {
  if (flag) {
    // Pin mode: always on top
    mainWindow.setAlwaysOnTop(true, 'floating');
  } else {
    // Unpinned: normal window behavior (can go behind other windows)
    mainWindow.setAlwaysOnTop(false, 'normal');
  }
  
  // Save the state
  const settings = loadSettings();
  settings.alwaysOnTop = flag;
  saveSettings(settings);
  
  return flag;
});

ipcMain.handle('get-always-on-top', () => {
  const settings = loadSettings();
  return settings.alwaysOnTop || false;
});

ipcMain.handle('set-auto-launch', (event, enable) => {
  app.setLoginItemSettings({
    openAtLogin: enable,
    path: app.getPath('exe')
  });
  
  const settings = loadSettings();
  settings.autoLaunch = enable;
  saveSettings(settings);
  
  return enable;
});

ipcMain.handle('get-auto-launch', () => {
  const loginSettings = app.getLoginItemSettings();
  return loginSettings.openAtLogin;
});

ipcMain.handle('resize-window', (event, width, height) => {
  const [currentX, currentY] = mainWindow.getPosition();
  mainWindow.setSize(width, height, true);
  mainWindow.setPosition(currentX, currentY);
  
  // Don't save expanded size, only save when returning to normal
  if (width === 320 && height === 520) {
    const settings = loadSettings();
    settings.width = width;
    settings.height = height;
    saveSettings(settings);
  }
  
  return { width, height };
});

ipcMain.on('close-app', () => {
  app.quit();
});

ipcMain.on('minimize-app', () => {
  mainWindow.minimize();
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
