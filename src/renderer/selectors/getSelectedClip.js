function getSelectedClip(state) {
  for (const track of state.timeline.tracks) {
    const clip = track.clips.find((item) => item.id === state.ui.selectedClipId);
    if (clip) return clip;
  }

  return null;
}

module.exports = { getSelectedClip };
