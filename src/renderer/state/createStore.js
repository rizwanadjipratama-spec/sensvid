function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createStore(initialState) {
  let state = clone(initialState);
  const listeners = new Set();

  return {
    getState() {
      return state;
    },
    setState(updater) {
      const nextState = typeof updater === 'function' ? updater(clone(state)) : updater;
      state = nextState;
      listeners.forEach((listener) => listener(state));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

module.exports = { createStore };
