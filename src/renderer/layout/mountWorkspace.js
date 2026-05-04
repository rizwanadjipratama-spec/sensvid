const { renderActivityBar } = require('../panels/renderActivityBar');
const { renderSidebar } = require('../panels/renderSidebar');
const { renderTopbar } = require('../panels/renderTopbar');
const { renderEditor } = require('../panels/renderEditor');
const { renderTimeline } = require('../panels/renderTimeline');
const { renderStatusBar } = require('../panels/renderStatusBar');

function mountWorkspace(root, store, actions) {
  root.innerHTML = `
    <div class="workspace-shell">
      <div class="titlebar" id="titlebar"></div>
      <aside class="activity-bar" id="activity-bar"></aside>
      <aside class="sidebar" id="sidebar"></aside>
      <main class="editor-main" id="editor-main"></main>
      <section class="timeline-panel" id="timeline-panel"></section>
      <footer class="status-bar" id="status-bar"></footer>
    </div>
  `;

  const elements = {
    topbar: root.querySelector('#titlebar'),
    activityBar: root.querySelector('#activity-bar'),
    sidebar: root.querySelector('#sidebar'),
    editorMain: root.querySelector('#editor-main'),
    timeline: root.querySelector('#timeline-panel'),
    statusBar: root.querySelector('#status-bar'),
  };

  const renderAll = () => {
    const state = store.getState();
    renderTopbar(elements.topbar, state, actions);
    renderActivityBar(elements.activityBar, state, actions);
    renderSidebar(elements.sidebar, state, actions);
    renderEditor(elements.editorMain, state, actions);
    renderTimeline(elements.timeline, state, actions);
    renderStatusBar(elements.statusBar, state, actions);
  };

  renderAll();
  store.subscribe(renderAll);
}

module.exports = { mountWorkspace };
