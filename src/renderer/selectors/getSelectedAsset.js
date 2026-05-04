function getSelectedAsset(state) {
  return state.assets.find((asset) => asset.id === state.ui.selectedAssetId) || null;
}

module.exports = { getSelectedAsset };
