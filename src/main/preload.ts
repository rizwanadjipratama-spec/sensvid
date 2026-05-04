import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('sensvid', {
  getBootstrap: () => ipcRenderer.invoke('app:get-bootstrap'),
  getUserDataPath: () => ipcRenderer.invoke('app:get-user-data-path'),
  quit: () => ipcRenderer.invoke('app:quit'),
  openMediaDialog: () => ipcRenderer.invoke('dialog:open-media'),
  listDirectory: (directoryPath: string) => ipcRenderer.invoke('fs:list-directory', directoryPath),
  probeMedia: (filePath: string) => ipcRenderer.invoke('ffmpeg:probe', filePath),
  renderMedia: (payload: {
    input: string;
    output: string;
    filters?: string;
    start?: number;
    duration?: number;
  }) => ipcRenderer.invoke('ffmpeg:render', payload),
  analyzeScenes: (filePath: string) => ipcRenderer.invoke('ffmpeg:analyze-scenes', filePath),
  analyzeLoudness: (filePath: string) => ipcRenderer.invoke('ffmpeg:analyze-loudness', filePath),
  detectSilence: (filePath: string) => ipcRenderer.invoke('ffmpeg:detect-silence', filePath),
  thumbnailGrid: (filePath: string, outputPath: string) =>
    ipcRenderer.invoke('ffmpeg:thumbnail-grid', { filePath, outputPath }),
  onRenderProgress: (callback: (data: { jobId: string; progress: number; fps: number; eta: number; frame: number }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: any) => callback(data);
    ipcRenderer.on('ffmpeg:render-progress', handler);
    return () => ipcRenderer.off('ffmpeg:render-progress', handler);
  },
  cancelRender: (outputPath: string) => ipcRenderer.invoke('ffmpeg:cancel-render', outputPath),
});
