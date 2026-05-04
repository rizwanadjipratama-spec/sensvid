function renderTopbar(element, state, actions) {
  element.innerHTML = `
    <div class="titlebar-section">
      <span class="brand-mark"></span>
      <span class="titlebar-name">SensVid</span>
    </div>
    <div class="titlebar-section">
      <span class="titlebar-name">${state.shell.workspaceName}</span>
      <span class="titlebar-muted">${state.shell.branch}</span>
    </div>
    <div class="titlebar-section">
      <span class="titlebar-muted">${state.preview.sequenceName}</span>
      <span class="status-pill">${state.preview.aspect}</span>
      <span class="status-pill">${state.preview.fps} FPS</span>
    </div>
    <div class="titlebar-section">
      <button class="chip-button" data-import="true">Import Media</button>
      <button class="chip-button" data-render="true">Render Queue</button>
      <button class="primary-button" data-rerun="true">Run AI Pass</button>
    </div>
  `;

  element.querySelector('[data-import]').addEventListener('click', () => actions.importMedia());
  element.querySelector('[data-render]').addEventListener('click', () => actions.renderCurrent());
  element.querySelector('[data-rerun]').addEventListener('click', () => actions.rerunAutomation());
}

module.exports = { renderTopbar };
