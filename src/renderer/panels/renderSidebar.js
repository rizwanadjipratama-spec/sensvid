function renderExplorer(state, actions) {
  return `
    <div class="sidebar-section">
      <div class="section-title"><span>Project</span><span>${state.projectTree.length}</span></div>
      <div class="tree-list">
        ${state.projectTree.map((item) => `
          <button class="tree-item">
            <span class="asset-name">${item.name}</span>
            <span class="asset-meta">${item.meta}</span>
          </button>
        `).join('')}
      </div>
    </div>
    <div class="sidebar-section">
      <div class="section-title">
        <span>Assets</span>
        <button class="ghost-button" data-import="true">Import</button>
      </div>
      <div class="asset-list">
        ${state.assets.map((asset) => `
          <button class="asset-item ${state.ui.selectedAssetId === asset.id ? 'is-active' : ''}" data-asset="${asset.id}">
            <div class="asset-row">
              <span class="asset-name">${asset.name}</span>
              <span class="badge ${asset.status === 'Ready' ? 'success' : 'accent'}">${asset.status}</span>
            </div>
            <span class="asset-meta">${asset.type.toUpperCase()} · ${asset.duration} · ${asset.resolution}</span>
            <span class="asset-meta">${asset.source}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function renderAgents(state) {
  return `
    <div class="sidebar-section">
      <div class="section-title"><span>Workflow</span><span>${state.workflow.length} stages</span></div>
      <div class="workflow-list">
        ${state.workflow.map((item) => `
          <article class="workflow-item ${item.status === 'running' ? 'is-active' : ''}">
            <div class="workflow-row">
              <span class="asset-name">${item.name}</span>
              <span class="badge ${item.status === 'done' ? 'success' : item.status === 'running' ? 'accent' : 'warning'}">${item.status}</span>
            </div>
            <div class="workflow-meta">${item.owner}</div>
            <div class="workflow-meta">${item.detail}</div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function renderPublish(state) {
  const activeJob = state.exportQueue.jobs.find((job) => job.id === state.exportQueue.activeJobId) || null;
  const selectedTarget = state.publish.targets.find((target) => target.id === state.publish.selectedTargetId) || state.publish.targets[0];

  return `
    <div class="sidebar-section">
      <div class="section-title">
        <span>Channels</span>
        <button class="ghost-button" data-prepare-all="true">Prepare All</button>
      </div>
      <div class="channel-list">
        ${state.channels.map((channel) => `
          <button class="channel-item ${state.publish.selectedTargetId === channel.id ? 'is-active' : ''}" data-target="${channel.id}">
            <div class="channel-row">
              <span class="asset-name">${channel.name}</span>
              <span class="badge ${channel.connected ? 'success' : 'warning'}">${channel.mode}</span>
            </div>
            <div class="channel-meta">${channel.target}</div>
            <div class="channel-meta">${channel.status}</div>
          </button>
        `).join('')}
        ${selectedTarget ? `
          <article class="inspector-card">
            <div class="asset-name">${selectedTarget.id}</div>
            <div class="channel-badges">
              <span class="badge ${selectedTarget.readiness === 'ready' ? 'success' : selectedTarget.readiness === 'handoff-ready' ? 'accent' : 'warning'}">${selectedTarget.readiness}</span>
              <span class="badge">${selectedTarget.auth}</span>
              <span class="badge">${selectedTarget.handoff}</span>
            </div>
            <div class="field-hint" style="margin-top:8px;">${selectedTarget.note}</div>
            <div class="field-hint" style="margin-top:6px;">Last prepared: ${selectedTarget.lastPreparedAt}</div>
            <div class="command-actions">
              <button class="primary-button" data-prepare-target="${selectedTarget.id}">Prepare</button>
              <button class="ghost-button" data-connect-target="${selectedTarget.id}">Auth Handoff</button>
            </div>
          </article>
        ` : ''}
      </div>
    </div>
    <div class="sidebar-section">
      <div class="section-title">
        <span>Export Queue</span>
        <button class="ghost-button" data-queue-bundle="true">Queue Bundle</button>
      </div>
      <div class="prompt-list">
        ${activeJob ? `
          <article class="inspector-card">
            <div class="asset-name">Active: ${activeJob.preset}</div>
            <div class="asset-meta">${activeJob.sequenceName}</div>
            <div class="progress-rail" style="margin-top:10px;"><div class="progress-bar" style="width:${activeJob.progress}%"></div></div>
            <div class="field-hint" style="margin-top:8px;">${activeJob.summary}</div>
          </article>
        ` : '<div class="empty-state">No active render job. Queue a bundle or render the active sequence.</div>'}
        ${state.exportQueue.jobs.map((job) => `
          <article class="workflow-item ${job.id === state.exportQueue.activeJobId ? 'is-active' : ''}">
            <div class="workflow-row">
              <span class="asset-name">${job.preset}</span>
              <span class="badge ${job.status === 'completed' ? 'success' : job.status === 'running' ? 'accent' : job.status === 'failed' ? 'warning' : 'warning'}">${job.status}</span>
            </div>
            <div class="workflow-meta">${job.sequenceName}</div>
            <div class="workflow-meta">${job.progress}% · ${job.summary}</div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function renderCommands(state, actions) {
  return `
    <div class="sidebar-section">
      <div class="section-title"><span>Command Center</span><span>Live</span></div>
      <div class="prompt-list">
        <article class="inspector-card">
          <div class="asset-name">Operator Prompt</div>
          <div class="field-hint">Try: <code>split</code>, <code>playhead 12</code>, <code>move clip right 2</code>, <code>vertical</code>, <code>captions</code>, <code>render</code>.</div>
          <textarea class="command-input" data-command-input="true">${state.command.draft || ''}</textarea>
          <div class="command-actions">
            <button class="primary-button" data-run-command="true">Run Command</button>
            <button class="ghost-button" data-rerun="true">Run AI Pass</button>
          </div>
        </article>
      </div>
    </div>
    <div class="sidebar-section">
      <div class="section-title"><span>Execution Plan</span><span>${state.command.execution.status}</span></div>
      <div class="prompt-list">
        <article class="inspector-card">
          <div class="asset-name">${state.command.execution.summary}</div>
          <div class="field-grid">
            ${state.command.execution.steps.length
              ? state.command.execution.steps.map((step) => `
                <article class="workflow-item ${step.status === 'running' ? 'is-active' : ''}">
                  <div class="workflow-row">
                    <span class="asset-name">${step.label}</span>
                    <span class="badge ${step.status === 'done' ? 'success' : step.status === 'running' ? 'accent' : 'warning'}">${step.status}</span>
                  </div>
                  <div class="workflow-meta">${step.summary}</div>
                </article>
              `).join('')
              : '<div class="empty-state">Run a longer prompt to generate a multi-step execution plan.</div>'}
          </div>
        </article>
      </div>
    </div>
    <div class="sidebar-section">
      <div class="section-title"><span>Saved Prompts</span><span>${state.prompts.length}</span></div>
      <div class="prompt-list">
        ${state.prompts.map((prompt) => `
          <button class="prompt-item ${state.ui.selectedPromptId === prompt.id ? 'is-active' : ''}" data-prompt="${prompt.id}">
            <span class="asset-name">${prompt.name}</span>
            <span class="asset-meta">${prompt.body}</span>
          </button>
        `).join('')}
      </div>
    </div>
    <div class="sidebar-section">
      <div class="section-title"><span>Recent Runs</span><span>${state.command.history.length}</span></div>
      <div class="prompt-list">
        ${state.command.history.map((entry) => `
          <article class="workflow-item ${entry.status === 'done' ? 'is-active' : ''}">
            <div class="workflow-row">
              <span class="asset-name">${entry.text}</span>
              <span class="badge ${entry.status === 'done' ? 'success' : 'warning'}">${entry.status}</span>
            </div>
            <div class="workflow-meta">${entry.summary}</div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function renderSettings(state) {
  return `
    <div class="sidebar-section">
      <div class="section-title"><span>Workspace</span><span>Project</span></div>
      <div class="prompt-list">
        <article class="inspector-card">
          <div class="asset-name">${state.shell.workspaceName}</div>
          <div class="asset-meta">Branch: ${state.shell.branch}</div>
          <div class="asset-meta">Platform: ${state.bootstrap.platform}</div>
        </article>
      </div>
    </div>
  `;
}

function renderSidebar(element, state, actions) {
  const titleMap = {
    explorer: 'Explorer',
    agents: 'AI Operators',
    publish: 'Publish',
    command: 'Commands',
    settings: 'Project Settings',
  };

  let content = '';
  if (state.ui.activity === 'explorer') content = renderExplorer(state, actions);
  if (state.ui.activity === 'agents') content = renderAgents(state);
  if (state.ui.activity === 'publish') content = renderPublish(state);
  if (state.ui.activity === 'command') content = renderCommands(state, actions);
  if (state.ui.activity === 'settings') content = renderSettings(state);

  element.innerHTML = `
    <div class="sidebar-header">
      <span>${titleMap[state.ui.activity]}</span>
      <span class="tiny-label">${state.shell.status}</span>
    </div>
    <div class="sidebar-content">${content}</div>
  `;

  const importButton = element.querySelector('[data-import]');
  if (importButton) importButton.addEventListener('click', () => actions.importMedia());

  element.querySelectorAll('[data-asset]').forEach((button) => {
    button.addEventListener('click', () => actions.selectAsset(button.dataset.asset));
  });

  element.querySelectorAll('[data-prompt]').forEach((button) => {
    button.addEventListener('click', () => actions.selectPrompt(button.dataset.prompt));
  });

  const commandInput = element.querySelector('[data-command-input]');
  if (commandInput) {
    commandInput.addEventListener('input', (event) => actions.setCommandDraft(event.target.value));
    commandInput.addEventListener('keydown', async (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        await actions.runCommand(commandInput.value);
      }
    });
  }

  const runButton = element.querySelector('[data-run-command]');
  if (runButton && commandInput) {
    runButton.addEventListener('click', async () => {
      await actions.runCommand(commandInput.value);
    });
  }

  const rerunButton = element.querySelector('[data-rerun]');
  if (rerunButton) rerunButton.addEventListener('click', () => actions.rerunAutomation());

  const queueBundleButton = element.querySelector('[data-queue-bundle]');
  if (queueBundleButton) queueBundleButton.addEventListener('click', () => actions.queueSequenceBundle());

  element.querySelectorAll('[data-target]').forEach((button) => {
    button.addEventListener('click', () => actions.selectPublishTarget(button.dataset.target));
  });

  const prepareAllButton = element.querySelector('[data-prepare-all]');
  if (prepareAllButton) {
    prepareAllButton.addEventListener('click', async () => {
      for (const target of state.publish.targets) {
        await actions.preparePublishTarget(target.id);
      }
    });
  }

  const prepareTargetButton = element.querySelector('[data-prepare-target]');
  if (prepareTargetButton) {
    prepareTargetButton.addEventListener('click', () => actions.preparePublishTarget(prepareTargetButton.dataset.prepareTarget));
  }

  const connectTargetButton = element.querySelector('[data-connect-target]');
  if (connectTargetButton) {
    connectTargetButton.addEventListener('click', () => actions.connectPublishTarget(connectTargetButton.dataset.connectTarget));
  }
}

module.exports = { renderSidebar };
