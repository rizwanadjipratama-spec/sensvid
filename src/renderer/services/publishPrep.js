function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createPublishPrep(store) {
  async function prepareTarget(targetId) {
    updateTarget(targetId, {
      readiness: 'preparing',
      note: 'Running publish readiness checks.',
    });

    await sleep(260);

    const state = store.getState();
    const target = state.publish.targets.find((entry) => entry.id === targetId);
    if (!target) return null;

    const preparedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (target.auth === 'connected') {
      updateTarget(targetId, {
        readiness: 'ready',
        handoff: 'none',
        note: 'Target verified and ready for autonomous upload queue.',
        lastPreparedAt: preparedAt,
      });
      return { ok: true, status: 'ready', summary: 'Target verified for autonomous upload.' };
    }

    updateTarget(targetId, {
      readiness: 'handoff-ready',
      handoff: 'browser-login',
      note: 'Ready for browser login handoff and final upload handover.',
      lastPreparedAt: preparedAt,
    });
    return { ok: true, status: 'handoff-ready', summary: 'Target prepared for browser-auth handoff.' };
  }

  async function connectTarget(targetId) {
    updateTarget(targetId, {
      readiness: 'preparing',
      note: 'Opening auth handoff path.',
    });

    await sleep(320);

    const preparedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateTarget(targetId, {
      readiness: 'handoff-ready',
      auth: 'session-pending',
      handoff: 'browser-login',
      note: 'Browser session handoff requested. Waiting for operator login.',
      lastPreparedAt: preparedAt,
    });

    return { ok: true, status: 'handoff-ready', summary: 'Browser auth handoff initiated.' };
  }

  function updateTarget(targetId, patch) {
    store.setState((state) => {
      state.publish.targets = state.publish.targets.map((target) =>
        target.id === targetId ? { ...target, ...patch } : target
      );
      return state;
    });
  }

  return { prepareTarget, connectTarget };
}

module.exports = { createPublishPrep };
