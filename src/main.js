
const { app, BrowserWindow, WebContentsView, ipcMain } = require('electron');
const path = require('path');

let win;
let tabs = [];
let activeTab = null;
let nextId = 1;

const TOOLBAR_HEIGHT = 138;

function sendTabs() {
  if (!win || win.isDestroyed()) return;

  win.webContents.send('tabs-updated', {
    tabs: tabs.map(tab => ({
      id: tab.id,
      title: tab.title || 'Neuer Tab',
      active: tab === activeTab
    }))
  });
}

function updateLayout() {
  if (!win || !activeTab) return;

  const [width, height] = win.getContentSize();

  activeTab.view.setBounds({
    x: 0,
    y: TOOLBAR_HEIGHT,
    width,
    height: Math.max(100, height - TOOLBAR_HEIGHT)
  });
}

function activateTab(tab) {
  if (!tab) return;

  if (activeTab) {
    activeTab.view.setBounds({ x: 0, y: 0, width: 0, height: 0 });
  }

  activeTab = tab;
  updateLayout();
  sendTabs();
}

function getDestination(value) {
  const address = String(value || '').trim();

  if (/^https?:\/\//i.test(address)) return address;

  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(address)) {
    return 'https://' + address;
  }

  return 'https://duckduckgo.com/?q=' + encodeURIComponent(address);
}

function createTab(url = 'https://duckduckgo.com/') {
  const view = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  const tab = {
    id: nextId++,
    view,
    title: 'Neuer Tab'
  };

  tabs.push(tab);
  win.contentView.addChildView(view);

  activateTab(tab);

  view.webContents.on('page-title-updated', (_event, title) => {
    tab.title = title || 'Neuer Tab';
    sendTabs();
  });

  view.webContents.on('page-favicon-updated', () => sendTabs());

  view.webContents.setWindowOpenHandler(({ url }) => {
    createTab(url);
    return { action: 'deny' };
  });

  view.webContents.loadURL(getDestination(url));
  return tab.id;
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'MAHIO',
    frame: false,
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
}

ipcMain.handle('window-control', (_event, action) => {
  if (!win) return;

  if (action === 'minimize') win.minimize();
  if (action === 'maximize') {
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  }
  if (action === 'close') win.close();

  return win.isMaximized();
});

ipcMain.handle('new-tab', (_event, url) => {
  return createTab(url || 'https://duckduckgo.com/');
});

ipcMain.handle('switch-tab', (_event, id) => {
  const tab = tabs.find(item => item.id === id);
  if (tab) activateTab(tab);
});

ipcMain.handle('close-tab', (_event, id) => {
  const index = tabs.findIndex(item => item.id === id);
  if (index === -1) return;

  const closing = tabs[index];
  const wasActive = closing === activeTab;

  win.contentView.removeChildView(closing.view);
  closing.view.webContents.close();
  tabs.splice(index, 1);

  if (wasActive) {
    activeTab = null;

    if (tabs.length) {
      activateTab(tabs[Math.min(index, tabs.length - 1)]);
    }
  }

  if (!tabs.length) {
    sendTabs();
  } else {
    sendTabs();
  }
});

ipcMain.handle('navigate', (_event, url) => {
  const destination = getDestination(url);

  if (!activeTab) {
    createTab(destination);
    return;
  }

  activeTab.view.webContents.loadURL(destination);
});

ipcMain.handle('browser-action', (_event, action) => {
  if (!activeTab) return;

  const contents = activeTab.view.webContents;

  if (action === 'back' && contents.canGoBack()) contents.goBack();
  if (action === 'forward' && contents.canGoForward()) contents.goForward();
  if (action === 'reload') contents.reload();
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
