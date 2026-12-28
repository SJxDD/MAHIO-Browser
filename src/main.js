
const { app, BrowserWindow, WebContentsView, ipcMain } = require('electron');
const path = require('path');

let win;
let tabs = [];
let activeTab = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'MAHIO',
    backgroundColor: '#111111',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('resize', updateLayout);

  // MAHIO zeigt zuerst das eigene Startmenü.
  // Eine Browserseite wird erst bei einer Suche geöffnet.
}

function updateLayout() {
  if (!win || !activeTab) return;

  const [width, height] = win.getContentSize();

  activeTab.setBounds({
    x: 0,
    y: 88,
    width,
    height: Math.max(100, height - 88)
  });
}

function createTab(url) {
  const view = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  tabs.push(view);
  activeTab = view;

  win.contentView.addChildView(view);
  updateLayout();

  view.webContents.loadURL(url);

  view.webContents.setWindowOpenHandler(({ url }) => {
    createTab(url);
    return { action: 'deny' };
  });

  return tabs.length;
}

function getDestination(value) {
  const address = String(value || '').trim();

  if (/^https?:\/\//i.test(address)) return address;

  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(address)) {
    return 'https://' + address;
  }

  return 'https://duckduckgo.com/?q=' + encodeURIComponent(address);
}

ipcMain.handle('new-tab', (_event, url) => {
  return createTab(getDestination(url || 'https://duckduckgo.com/'));
});

ipcMain.handle('navigate', (_event, url) => {
  const destination = getDestination(url);

  if (!activeTab) {
    createTab(destination);
    return;
  }

  activeTab.webContents.loadURL(destination);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
