function fallback(method, value) {
  return async () => {
    console.warn(`SensVid fallback client used for ${method}.`);
    return value;
  };
}

function createElectronClient() {
  const api = window.sensvid || {};

  return {
    getBootstrap: api.getBootstrap || fallback('getBootstrap', { platform: 'browser', versions: {} }),
    getUserDataPath: api.getUserDataPath || fallback('getUserDataPath', { userData: '', exportsDir: '' }),
    quit: api.quit || fallback('quit', true),
    openMediaDialog: api.openMediaDialog || fallback('openMediaDialog', []),
    listDirectory: api.listDirectory || fallback('listDirectory', []),
    probeMedia: api.probeMedia || fallback('probeMedia', null),
    renderMedia: api.renderMedia || fallback('renderMedia', { success: true, stdout: '', stderr: '' }),
    analyzeScenes: api.analyzeScenes || fallback('analyzeScenes', []),
    analyzeLoudness: api.analyzeLoudness || fallback('analyzeLoudness', {}),
    detectSilence: api.detectSilence || fallback('detectSilence', []),
    thumbnailGrid: api.thumbnailGrid || fallback('thumbnailGrid', ''),
    onRenderProgress: api.onRenderProgress || (() => () => {}),
    cancelRender: api.cancelRender || fallback('cancelRender', undefined),
  };
}

module.exports = { createElectronClient };
