const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("groupmixDesktop", {
  isRuntime: () => ipcRenderer.invoke("desktop:is-runtime"),
  pickProjectToOpen: () => ipcRenderer.invoke("desktop:pick-project-to-open"),
  pickProjectSavePath: (defaultName) => ipcRenderer.invoke("desktop:pick-project-save-path", defaultName),
  readProjectFile: (path) => ipcRenderer.invoke("desktop:read-project-file", path),
  writeProjectFile: (path, contents) => ipcRenderer.invoke("desktop:write-project-file", path, contents),
  loadLastProject: () => ipcRenderer.invoke("desktop:load-last-project"),
  saveLastProject: (project) => ipcRenderer.invoke("desktop:save-last-project", project)
});
