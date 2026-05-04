const { createStore } = require('./state/createStore');
const { createInitialState } = require('./data/workspaceSeed');
const { mountWorkspace } = require('./layout/mountWorkspace');
const { createActions } = require('./state/createActions');
const { createElectronClient } = require('./services/electronClient');
const { createAutomationEngine } = require('./services/automationEngine');
const { createCommandCenter } = require('./services/commandCenter');
const { createExportQueue } = require('./services/exportQueue');
const { createPublishPrep } = require('./services/publishPrep');

function boot() {
  const root = document.getElementById('app');
  const client = createElectronClient();
  const store = createStore(createInitialState());
  const automation = createAutomationEngine(store, client);
  const exportQueue = createExportQueue(store, client);
  const publishPrep = createPublishPrep(store);
  const actions = createActions(store, client, automation, exportQueue, publishPrep);
  const commandCenter = createCommandCenter(store);

  actions.runCommand = async (command) => {
    const result = await commandCenter.execute(command, actions);
    actions.pushCommandHistory({
      text: command,
      status: result.ok ? 'done' : 'needs-attention',
      summary: result.summary,
    });
  };

  mountWorkspace(root, store, actions);
  actions.bootstrap();
}

module.exports = { boot };
