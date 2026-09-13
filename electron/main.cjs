const fs = require("node:fs/promises");
const path = require("node:path");
const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const { WebSocketServer } = require("ws");

const PROJECT_EXTENSION = "gmxp";
const LEGACY_PROJECT_EXTENSION = "groupmix";
const SYNC_PORT = Number(process.env.PORT ?? 8787);

let mainWindow = null;
let syncServer = null;

function getStorePath() {
  return path.join(app.getPath("userData"), "groupmix-state.json");
}

function getWindowStatePath() {
  return path.join(app.getPath("userData"), "window-state.json");
}

async function readJsonFile(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

async function writeJsonFile(filePath, value) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function normalizeProjectPath(filePath, allowLegacy) {
  const parsed = path.parse(filePath);
  const extension = parsed.ext ? parsed.ext.slice(1).toLowerCase() : PROJECT_EXTENSION;
  const legacyAllowed = allowLegacy && extension === LEGACY_PROJECT_EXTENSION;

  if (extension !== PROJECT_EXTENSION && !legacyAllowed) {
    throw new Error(`GroupMix project files must use the .${PROJECT_EXTENSION} extension.`);
  }

  return parsed.ext ? filePath : `${filePath}.${PROJECT_EXTENSION}`;
}

function projectFilters(includeLegacy = false) {
  const filters = [{ name: "GroupMix Project", extensions: [PROJECT_EXTENSION] }];

  if (includeLegacy) {
    filters.push({ name: "Legacy GroupMix Project", extensions: [LEGACY_PROJECT_EXTENSION] });
  }

  return filters;
}

async function loadWindowState() {
  const state = await readJsonFile(getWindowStatePath(), {});

  return {
    width: Number.isFinite(state.width) ? state.width : 1440,
    height: Number.isFinite(state.height) ? state.height : 900,
    x: Number.isFinite(state.x) ? state.x : undefined,
    y: Number.isFinite(state.y) ? state.y : undefined,
    maximized: Boolean(state.maximized)
  };
}

async function saveWindowState(window) {
  if (window.isDestroyed()) {
    return;
  }

  const bounds = window.getBounds();
  await writeJsonFile(getWindowStatePath(), {
    ...bounds,
    maximized: window.isMaximized()
  });
}

function startSyncServer() {
  syncServer = new WebSocketServer({ port: SYNC_PORT });
  const clients = new Map();

  syncServer.on("connection", (socket, request) => {
    const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
    const sessionId = url.searchParams.get("sessionId") ?? "local-prototype";
    const clientId = url.searchParams.get("clientId") ?? crypto.randomUUID();

    clients.set(socket, { id: clientId, sessionId, socket });

    socket.send(JSON.stringify({
      type: "hello",
      payload: {
        clientId,
        sessionId,
        message: "Connected to GroupMix sync scaffold"
      }
    }));

    socket.on("message", (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());

        if (!parsed.id || !parsed.sessionId || !parsed.clientId || !parsed.operation) {
          socket.send(JSON.stringify({ type: "error", payload: "Invalid sync envelope" }));
          return;
        }

        for (const client of clients.values()) {
          if (client.socket !== socket && client.sessionId === parsed.sessionId) {
            client.socket.send(JSON.stringify({ type: "operation", payload: parsed }));
          }
        }
      } catch {
        socket.send(JSON.stringify({ type: "error", payload: "Malformed JSON message" }));
      }
    });

    socket.on("close", () => {
      clients.delete(socket);
    });
  });

  syncServer.on("listening", () => {
    console.log(`GroupMix WebSocket sync server listening on ws://localhost:${SYNC_PORT}`);
  });

  syncServer.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.warn(`GroupMix sync server skipped because ws://localhost:${SYNC_PORT} is already in use.`);
      return;
    }

    console.error("GroupMix sync server error:", error);
  });
}

async function createWindow() {
  const windowState = await loadWindowState();

  mainWindow = new BrowserWindow({
    title: "GroupMix Studio",
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 1180,
    minHeight: 720,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (windowState.maximized) {
    mainWindow.maximize();
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("close", () => {
    void saveWindowState(mainWindow);
  });

  if (app.isPackaged) {
    await mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  } else {
    await mainWindow.loadURL("http://127.0.0.1:5173");
  }
}

function registerDesktopIpc() {
  ipcMain.handle("desktop:is-runtime", () => true);

  ipcMain.handle("desktop:pick-project-to-open", async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ["openFile"],
      filters: projectFilters(true)
    });

    return result.canceled ? null : result.filePaths[0] ?? null;
  });

  ipcMain.handle("desktop:pick-project-save-path", async (_event, defaultName) => {
    const result = await dialog.showSaveDialog(mainWindow, {
      defaultPath: `${defaultName}.${PROJECT_EXTENSION}`,
      filters: projectFilters()
    });

    return result.canceled ? null : result.filePath ?? null;
  });

  ipcMain.handle("desktop:read-project-file", async (_event, filePath) => {
    return fs.readFile(normalizeProjectPath(filePath, true), "utf8");
  });

  ipcMain.handle("desktop:write-project-file", async (_event, filePath, contents) => {
    const normalizedPath = normalizeProjectPath(filePath, false);

    await fs.mkdir(path.dirname(normalizedPath), { recursive: true });
    await fs.writeFile(normalizedPath, contents, "utf8");

    return normalizedPath;
  });

  ipcMain.handle("desktop:load-last-project", async () => {
    const store = await readJsonFile(getStorePath(), {});
    return store.lastProject ?? null;
  });

  ipcMain.handle("desktop:save-last-project", async (_event, project) => {
    await writeJsonFile(getStorePath(), { lastProject: project });
  });
}

async function runApp() {
  registerDesktopIpc();
  startSyncServer();
  await createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  syncServer?.close();
});

module.exports = {
  createWindow,
  normalizeProjectPath,
  registerDesktopIpc,
  runApp,
  startSyncServer
};

if (process.env.GROUPMIX_ELECTRON_NO_AUTO_START !== "1") {
  app.whenReady().then(runApp);
}
