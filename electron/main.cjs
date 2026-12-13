const { app, BrowserWindow, protocol, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const APP_SCHEME = 'strudel-mentor';
const APP_HOST = 'app';
const DIST_DIR = path.join(__dirname, '..', 'dist');
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

// Register a privileged secure custom scheme so ES modules, AudioWorklet (superdough),
// Clipboard API, and localStorage work identically to HTTPS in packaged builds.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

function isLocalhostUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function configureLocalLlmCors(targetSession) {
  // Inject permissive CORS headers ONLY for local LLM servers (Ollama 11434, LM Studio 1234, etc.)
  // so desktop users can connect out-of-the-box without manually setting OLLAMA_ORIGINS.
  targetSession.webRequest.onHeadersReceived(
    {
      urls: ['http://localhost:*/*', 'http://127.0.0.1:*/*'],
    },
    (details, callback) => {
      if (!isLocalhostUrl(details.url)) {
        callback({ responseHeaders: details.responseHeaders });
        return;
      }

      const headers = { ...(details.responseHeaders || {}) };
      const hasHeader = (name) =>
        Object.keys(headers).some((key) => key.toLowerCase() === name.toLowerCase());

      if (!hasHeader('access-control-allow-origin')) {
        headers['Access-Control-Allow-Origin'] = ['*'];
      }
      if (!hasHeader('access-control-allow-headers')) {
        headers['Access-Control-Allow-Headers'] = ['Content-Type, Authorization, x-goog-api-key'];
      }
      if (!hasHeader('access-control-allow-methods')) {
        headers['Access-Control-Allow-Methods'] = ['GET, POST, OPTIONS'];
      }

      callback({ responseHeaders: headers });
    },
  );
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
    let relativePath = decodeURIComponent(url.pathname);
    if (!relativePath || relativePath === '/') {
      relativePath = '/index.html';
    }

    const resolvedPath = path.normalize(path.join(DIST_DIR, relativePath));
    const safePath = resolvedPath.startsWith(DIST_DIR)
      ? resolvedPath
      : path.join(DIST_DIR, 'index.html');

    const finalPath = fs.existsSync(safePath) && fs.statSync(safePath).isFile()
      ? safePath
      : path.join(DIST_DIR, 'index.html');

    const fileUrl = pathToFileURL(finalPath).toString();
    return fetch(fileUrl);
  });
}

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'Strudel Mentor — Live Coding Musical Asistido por IA',
    backgroundColor: '#09090b',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      // Keep audio running smoothly if the user switches windows while jamming
      backgroundThrottling: false,
    },
  });

  // Open external links safely in the OS default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (DEV_SERVER_URL) {
    void mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    void mainWindow.loadURL(`${APP_SCHEME}://${APP_HOST}/index.html`);
  }

  return mainWindow;
}

app.whenReady().then(() => {
  configureLocalLlmCors(session.defaultSession);

  if (!DEV_SERVER_URL) {
    registerAppProtocol();
  }

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
