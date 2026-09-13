const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");

process.env.GROUPMIX_ELECTRON_NO_AUTO_START = "1";

const { app, BrowserWindow } = require("electron");
const { registerDesktopIpc } = require("./main.cjs");

async function main() {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "groupmix-electron-smoke-"));

  app.setPath("userData", path.join(tempRoot, "userData"));
  await app.whenReady();
  registerDesktopIpc();

  const window = new BrowserWindow({
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  await window.loadURL("data:text/html,<html><body>GroupMix smoke</body></html>");

  const result = await window.webContents.executeJavaScript(`
    (async () => {
      const project = {
        id: "smoke-project",
        name: "Smoke Project",
        tempo: 120,
        bars: 1,
        stepsPerBar: 16,
        tracks: [],
        channels: [],
        patterns: [],
        patternClips: [],
        updatedAt: new Date().toISOString()
      };
      const api = window.groupmixDesktop;
      const path = ${JSON.stringify(path.join(tempRoot, "Smoke Project"))};
      const savedPath = await api.writeProjectFile(path, "smoke contents");
      const contents = await api.readProjectFile(savedPath);
      await api.saveLastProject(project);
      const restored = await api.loadLastProject();

      return {
        hasApi: Boolean(api),
        isRuntime: await api.isRuntime(),
        savedPath,
        contents,
        restoredProjectName: restored?.name ?? null
      };
    })();
  `);

  window.destroy();
  await fs.rm(tempRoot, { recursive: true, force: true });

  if (
    !result.hasApi ||
    !result.isRuntime ||
    !result.savedPath.endsWith(".gmxp") ||
    result.contents !== "smoke contents" ||
    result.restoredProjectName !== "Smoke Project"
  ) {
    throw new Error(`Electron bridge smoke test failed: ${JSON.stringify(result)}`);
  }

  console.log("Electron bridge smoke test passed.");
  app.quit();
}

main().catch((error) => {
  console.error(error);
  app.exit(1);
});
