function getPublishTarget(state, targetId) {
  return state.publish.targets.find((target) => target.id === targetId) || null;
}

module.exports = { getPublishTarget };
