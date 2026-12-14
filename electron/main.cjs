const { app, BrowserWindow, protocol, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_SCHEME = 'app';
const APP_HOST = '-';
const DIST_DIR = path.resolve(__dirname, '../dist');
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const SMOKE_TEST_MODE = process.env.STRUDEL_ELECTRON_SMOKE_TEST === '1';
const SMOKE_SCREENSHOT_PATH = process.env.STRUDEL_SMOKE_SCREENSHOT || '';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.flac': 'audio/flac',
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

// Register a privileged secure custom scheme (`app://-/`) so ES modules,
// AudioWorklet (superdough), Clipboard API, and localStorage run in a real
// Secure Context instead of opaque `file://` origins.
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
  const indexHtmlPath = path.join(DIST_DIR, 'index.html');

  protocol.handle(APP_SCHEME, async (request) => {
    try {
      const url = new URL(request.url);
      let relativePath = decodeURIComponent(url.pathname || '/');
      if (!relativePath || relativePath === '/') {
        relativePath = '/index.html';
      }

      // Strip leading slashes so path.resolve stays safely inside DIST_DIR (works inside app.asar)
      const cleanedRelative = relativePath.replace(/^\/+/, '');
      const candidatePath = path.resolve(DIST_DIR, cleanedRelative);
      const isInsideDist =
        candidatePath === DIST_DIR || candidatePath.startsWith(DIST_DIR + path.sep);

      let targetPath = isInsideDist ? candidatePath : indexHtmlPath;

      if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
        // Return 404 for missing static assets instead of silently serving HTML
        if (path.extname(cleanedRelative)) {
          console.error(`[electron:protocol] 404 missing asset: ${request.url} -> ${targetPath}`);
          return new Response('Not Found', {
            status: 404,
            headers: { 'content-type': 'text/plain; charset=utf-8' },
          });
        }
        targetPath = indexHtmlPath;
      }

      const data = await fs.promises.readFile(targetPath);
      return new Response(data, {
        status: 200,
        headers: {
          'content-type': getMimeType(targetPath),
          'cache-control': 'no-cache',
        },
      });
    } catch (err) {
      console.error(`[electron:protocol] Error serving ${request.url}:`, err);
      return new Response('Internal Protocol Error', {
        status: 500,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
      });
    }
  });
}

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    show: true,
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

  const rendererErrors = [];

  mainWindow.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
      const msg = `[electron:did-fail-load] code=${errorCode} desc="${errorDescription}" url="${validatedURL}" mainFrame=${isMainFrame}`;
      console.error(msg);
      rendererErrors.push(msg);
    },
  );

  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    const msg = `[electron:render-process-gone] reason=${details.reason} exitCode=${details.exitCode}`;
    console.error(msg);
    rendererErrors.push(msg);
  });

  mainWindow.webContents.on('console-message', (event) => {
    const level = event.level;
    const message = event.message;
    const line = event.lineNumber;
    const sourceId = event.sourceId;
    if (level === 'warning' || level === 'error' || level >= 2) {
      const tag = level === 'error' || level >= 3 ? 'ERROR' : 'WARN';
      const formatted = `[renderer:${tag}] ${message} (${sourceId}:${line})`;
      console.error(formatted);
      if (tag === 'ERROR') {
        rendererErrors.push(formatted);
      }
    }
  });

  // Open external links safely in the OS default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (SMOKE_TEST_MODE) {
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        await new Promise((r) => setTimeout(r, 1200));
        const testPresets = process.env.STRUDEL_TEST_PRESETS === '1';
        const report = await mainWindow.webContents.executeJavaScript(`(async () => {
          const root = document.getElementById('root');
          const text = root ? root.innerText : '';
          const base = {
            origin: window.location.origin,
            href: window.location.href,
            isSecureContext: window.isSecureContext,
            hasAudioContext: typeof window.AudioContext === 'function',
            hasAudioWorklet: typeof window.AudioWorkletNode === 'function',
            rootChildCount: root ? root.children.length : 0,
            hasTitle: text.includes('Strudel Mentor'),
            hasVersion210: text.includes('v2.1.0'),
            hasStudio: text.includes('Estudio Strudel'),
            hasBpm: text.includes('BPM'),
            hasFavorites: text.includes('Favoritos'),
            hasPresets: text.includes('French Touch Groove') && text.includes('Acid Live Trance'),
            hasPlayButton: !!document.querySelector('button[title*="Reproducir"]'),
            hasCodeMirror: !!document.querySelector('.cm-editor'),
            codeMirrorTextSample: (document.querySelector('.cm-content')?.textContent || '').slice(0, 80),
            presetChecks: [],
          };

          if (${testPresets ? 'true' : 'false'}) {
            const clickByText = (needle) => {
              const btn = Array.from(document.querySelectorAll('button')).find((b) =>
                (b.textContent || '').includes(needle)
              );
              btn?.click();
              return !!btn;
            };
            clickByText('Rápido');
            await new Promise((r) => setTimeout(r, 200));

            const presetNames = [
              'French Touch Groove',
              'Festival Future Rave Drop',
              'Hypnotic Peak-Time Techno',
              'Acid Live Trance',
            ];

            for (const name of presetNames) {
              if (!clickByText(name)) {
                clickByText('Presets Pro');
                await new Promise((r) => setTimeout(r, 200));
                clickByText(name);
              }
              await new Promise((r) => setTimeout(r, 1800));
              const statusText = document.querySelector('[role="status"]')?.textContent || '';
              const alertText = document.querySelector('[role="alert"]')?.textContent || '';
              const bpmVal = document.querySelector('input[aria-label="Valor numérico de BPM"]')?.value || '';
              const slidersCount = document.querySelectorAll('.strudel-editor-host .cm-slider input[type="range"]').length;
              const canvasCount = document.querySelectorAll('.strudel-editor-host canvas').length;
              base.presetChecks.push({
                name,
                statusText,
                alertText,
                bpmVal,
                slidersCount,
                canvasCount,
              });
            }
          }

          return base;
        })()`);

        if (SMOKE_SCREENSHOT_PATH) {
          const image = await mainWindow.webContents.capturePage();
          await fs.promises.writeFile(SMOKE_SCREENSHOT_PATH, image.toPNG());
        }

        const presetsOk =
          !testPresets ||
          (report.presetChecks.length === 4 &&
            report.presetChecks.every(
              (p) =>
                p.statusText.includes('En vivo') &&
                !p.alertText &&
                p.slidersCount >= 1 &&
                p.canvasCount >= 2,
            ));

        const passed =
          report.isSecureContext &&
          report.hasAudioContext &&
          report.hasAudioWorklet &&
          report.rootChildCount > 0 &&
          report.hasTitle &&
          report.hasVersion210 &&
          report.hasStudio &&
          report.hasBpm &&
          report.hasFavorites &&
          report.hasPresets &&
          report.hasPlayButton &&
          report.hasCodeMirror &&
          presetsOk &&
          rendererErrors.length === 0;

        console.log('SMOKE_TEST_RESULT=' + JSON.stringify({ passed, report, rendererErrors }));
        app.exit(passed ? 0 : 1);
      } catch (err) {
        console.error('SMOKE_TEST_EXCEPTION=', err);
        app.exit(1);
      }
    });
  }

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
