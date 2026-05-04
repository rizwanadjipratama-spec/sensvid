const { app, BrowserWindow, dialog, ipcMain } = require('electron');
import * as os from 'os';
import * as fs from 'fs';
import * as path from 'path';
import { FFmpegEngine } from '../core/FFmpegEngine';

const ffmpeg = FFmpegEngine.getInstance();

let mainWindow: InstanceType<typeof BrowserWindow> | null = null;

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1280,
    minHeight: 760,
    backgroundColor: '#181818',
    autoHideMenuBar: true,
    title: 'SensVid',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.maximize();
  win.loadFile(path.join(__dirname, '../../index.html'));
  mainWindow = win;

  win.on('closed', () => {
    mainWindow = null;
  });
};

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('app:get-bootstrap', (_event: any) => ({
    platform: process.platform,
    versions: process.versions,
}));

ipcMain.handle('app:get-user-data-path', () => {
  const userData = app.getPath('userData');
  const exportsDir = path.join(userData, 'sensvid-exports');
  if (!fs.existsSync(exportsDir)) {
    fs.mkdirSync(exportsDir, { recursive: true });
  }
  return { userData, exportsDir };
});

ipcMain.handle('app:quit', () => {
  app.quit();
});

ipcMain.handle('dialog:open-media', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Media', extensions: ['mp4', 'mov', 'mkv', 'webm', 'mp3', 'wav', 'aac', 'jpg', 'jpeg', 'png'] },
    ],
  });

  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle('fs:list-directory', async (_event: any, directoryPath: string) => {
  const absolutePath = path.resolve(directoryPath);
  if (!fs.existsSync(absolutePath)) return [];

  return fs.readdirSync(absolutePath).map((entry) => {
    const fullPath = path.join(absolutePath, entry);
    const stats = fs.statSync(fullPath);

    return {
      name: entry,
      path: fullPath,
      isDirectory: stats.isDirectory(),
      size: stats.size,
      modifiedAt: stats.mtime.toISOString(),
    };
  });
});

ipcMain.handle('ffmpeg:probe', async (_event: any, filePath: string) => {
    return ffmpeg.probe(filePath);
});

ipcMain.handle('ffmpeg:render', async (_event: any, payload: any) => {
    return ffmpeg.render(
      payload,
      undefined,
      (channel: string, data: unknown) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send(channel, data);
        }
      },
    );
});

ipcMain.handle('ffmpeg:analyze-scenes', async (_event: any, filePath: string) => {
    return ffmpeg.detectScenes(filePath);
});

ipcMain.handle('ffmpeg:analyze-loudness', async (_event: any, filePath: string) => {
    return ffmpeg.analyzeLoudness(filePath);
});

ipcMain.handle('ffmpeg:detect-silence', async (_event: any, filePath: string) => {
    return ffmpeg.detectSilence(filePath);
});

ipcMain.handle('ffmpeg:thumbnail-grid', async (_event: any, { filePath, outputPath }: { filePath: string; outputPath: string }) => {
    return ffmpeg.extractThumbnailGrid(filePath, outputPath);
});

ipcMain.handle('ffmpeg:cancel-render', async (_event: any, outputPath: string) => {
    ffmpeg.cancelRender(outputPath);
});
