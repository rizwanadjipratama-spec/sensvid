function findClipLocation(state, clipId) {
  for (const track of state.timeline.tracks) {
    const clipIndex = track.clips.findIndex((clip) => clip.id === clipId);
    if (clipIndex >= 0) {
      return { trackId: track.id, clipIndex, clip: track.clips[clipIndex] };
    }
  }

  return null;
}

module.exports = { findClipLocation };
