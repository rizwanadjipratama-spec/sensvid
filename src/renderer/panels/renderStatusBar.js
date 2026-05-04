function renderStatusBar(element, state) {
  element.innerHTML = `
    <div class="status-group">
      <span>${state.shell.status}</span>
      <span>${state.bootstrap.platform}</span>
      <span>${state.preview.currentFrame}/${state.preview.totalFrames} frames</span>
    </div>
    <div class="status-group">
      <span>${state.shell.autosave}</span>
      <span>Connected uploads: ${state.channels.filter((channel) => channel.connected).length}</span>
      <span>${state.workflow.filter((item) => item.status === 'done').length}/${state.workflow.length} stages done</span>
    </div>
  `;
}

module.exports = { renderStatusBar };
