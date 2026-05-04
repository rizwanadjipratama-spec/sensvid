const { TIMELINE } = require('../constants/timeline');

function bindPreviewMedia(root, state, actions) {
  const media = root.querySelector('.preview-media');
  if (!media) return;

  let isSeekingFromState = false;
  const targetTime = Math.max(0, state.timeline.playheadLeft / TIMELINE.PIXELS_PER_SECOND);

  const syncTimeFromState = () => {
    if (Math.abs((media.currentTime || 0) - targetTime) < 0.15) return;
    isSeekingFromState = true;
    media.currentTime = targetTime;
  };

  if (media.readyState >= 1) {
    syncTimeFromState();
  } else {
    media.addEventListener('loadedmetadata', syncTimeFromState, { once: true });
  }

  media.addEventListener('timeupdate', () => {
    if (isSeekingFromState) {
      isSeekingFromState = false;
      return;
    }

    actions.syncPlayheadFromPreview(media.currentTime, media.duration || 0);
  });

  media.addEventListener('seeking', () => {
    if (isSeekingFromState) return;
    actions.syncPlayheadFromPreview(media.currentTime, media.duration || 0);
  });
}

module.exports = { bindPreviewMedia };
