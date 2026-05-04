const { getSelectedAsset } = require('../selectors/getSelectedAsset');
const { buildInspectorCards } = require('../selectors/buildInspectorCards');
const { bindPreviewMedia } = require('../services/previewBindings');

function renderEditor(element, state, actions) {
  const activeAsset = getSelectedAsset(state) || state.assets[0];
  const selectedPrompt = state.prompts.find((prompt) => prompt.id === state.ui.selectedPromptId) || state.prompts[0];
  const inspectorCards = buildInspectorCards(state);
  const progress = Math.min(100, Math.round((state.preview.currentFrame / state.preview.totalFrames) * 100));
  const hasPlayableAsset = activeAsset && activeAsset.path && (activeAsset.type === 'video' || activeAsset.type === 'audio');
  const previewMedia = hasPlayableAsset
    ? activeAsset.type === 'audio'
      ? `<div class="audio-preview-card">
          <div class="panel-title">${activeAsset.name}</div>
          <div class="status-note">Audio preview</div>
          <audio class="preview-media" controls src="file://${activeAsset.path}"></audio>
        </div>`
      : `<video class="preview-media" controls src="file://${activeAsset.path}"></video>`
    : null;

  element.innerHTML = `
    <div class="tabs-bar">
      ${state.tabs.map((tab) => `
        <button class="tab ${state.ui.activeTab === tab.id ? 'is-active' : ''}" data-tab="${tab.id}">
          <span>${tab.title}</span>
          ${tab.dirty ? '<span class="tab-dot"></span>' : '<span class="tiny-label">×</span>'}
        </button>
      `).join('')}
    </div>
    <div class="preview-grid">
      <section class="preview-panel">
        <div class="panel-header">
          <div>
            <div class="panel-title">Preview</div>
            <div class="status-note">${state.preview.activeMode}</div>
          </div>
          <div class="panel-actions">
            <button class="toolbar-button" data-rerun="true">Rerun</button>
            <button class="toolbar-button" data-render="true">Render</button>
          </div>
        </div>
        <div class="preview-stage-wrap">
          <div class="preview-stage">
            ${previewMedia ? `
              <div class="preview-safe-area"></div>
              <div class="preview-overlay top">
                <span>${state.preview.sequenceName}</span>
                <span>${state.preview.frameLabel}</span>
              </div>
              <div class="preview-video-stage">${previewMedia}</div>
              <div class="preview-overlay bottom">
                <span>${activeAsset ? activeAsset.name : 'No asset selected'}</span>
                <span>${selectedPrompt ? selectedPrompt.name : 'Prompt unavailable'}</span>
              </div>
            ` : `
              <div class="preview-safe-area"></div>
              <div class="preview-overlay top">
                <span>${state.preview.sequenceName}</span>
                <span>${state.preview.frameLabel}</span>
              </div>
              <div class="preview-center">
                <div class="preview-title">${state.preview.headline}</div>
                <div class="preview-subtitle">${state.preview.subtitle}</div>
                <div class="preview-caption">${state.preview.caption}</div>
              </div>
              <div class="preview-overlay bottom">
                <span>${activeAsset ? activeAsset.name : 'No asset selected'}</span>
                <span>${selectedPrompt ? selectedPrompt.name : 'Prompt unavailable'}</span>
              </div>
            `}
          </div>
        </div>
        <div class="transport-strip">
          <div class="transport-meta">
            <span>${String(state.preview.currentFrame).padStart(4, '0')} / ${state.preview.totalFrames}</span>
            <span>${progress}% pipeline progress</span>
            <span>${state.shell.autosave}</span>
          </div>
          <div class="progress-rail"><div class="progress-bar" style="width:${progress}%"></div></div>
        </div>
      </section>
      <aside class="right-panel">
        <div class="panel-stack">
          <div class="stack-header">
            <div class="panel-title">Inspector</div>
            <div class="status-note">${activeAsset ? activeAsset.type : 'selection'}</div>
          </div>
          <div class="inspector-scroll">
            <article class="inspector-card">
              <div class="panel-title">${activeAsset ? activeAsset.name : 'No selection'}</div>
              <div class="field-grid">
                ${inspectorCards.map((field) => `
                  <div class="field-row">
                    <div class="field-label">${field.label}</div>
                    <div>${field.value}</div>
                  </div>
                `).join('')}
              </div>
            </article>
            <article class="telemetry-card">
              <div class="panel-title">Telemetry</div>
              <div class="field-grid">
                ${state.telemetry.map((item) => `
                  <div class="telemetry-row">
                    <span class="field-label">${item.label}</span>
                    <span>${item.value}</span>
                  </div>
                `).join('')}
              </div>
            </article>
          </div>
        </div>
        <div class="panel-stack">
          <div class="stack-header">
            <div class="panel-title">Agent Feed</div>
            <div class="status-note">${state.logs.length} entries</div>
          </div>
          <div class="agent-log-list">
            ${state.logs.map((log) => `
              <article class="log-card">
                <div class="log-head">
                  <span class="panel-title">${log.title}</span>
                  <span class="log-level">${log.level}</span>
                </div>
                <div class="log-meta">${log.detail}</div>
              </article>
            `).join('')}
          </div>
        </div>
      </aside>
    </div>
  `;

  element.querySelectorAll('[data-tab]').forEach((button) => {
    button.addEventListener('click', () => actions.selectTab(button.dataset.tab));
  });
  element.querySelectorAll('[data-rerun]').forEach((button) => {
    button.addEventListener('click', () => actions.rerunAutomation());
  });
  element.querySelectorAll('[data-render]').forEach((button) => {
    button.addEventListener('click', () => actions.renderCurrent());
  });

  bindPreviewMedia(element, state, actions);
}

module.exports = { renderEditor };
