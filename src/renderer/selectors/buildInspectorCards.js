const { getSelectedAsset } = require('./getSelectedAsset');
const { getSelectedClip } = require('./getSelectedClip');

function buildInspectorCards(state) {
  const asset = getSelectedAsset(state);
  const clip = getSelectedClip(state);

  if (!asset) {
    return [
      { label: 'Selection', value: 'No asset selected' },
      { label: 'Timeline', value: 'Choose a clip or import media' },
    ];
  }

  return [
    { label: 'Asset', value: asset.name },
    { label: 'Type', value: `${asset.type.toUpperCase()} / ${asset.resolution}` },
    { label: 'Duration', value: asset.duration || '--' },
    { label: 'Source', value: asset.source || 'Workspace' },
    { label: 'FPS', value: asset.fps || '--' },
    { label: 'Codec', value: asset.codec || '--' },
    { label: 'Clip', value: clip ? clip.name : 'No clip selected' },
    { label: 'Clip Meta', value: clip ? clip.meta : 'Select a timeline clip for edit controls' },
  ];
}

module.exports = { buildInspectorCards };
