const { TIMELINE } = require('../constants/timeline');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function snap(value) {
  return Math.round(value / TIMELINE.SNAP_STEP) * TIMELINE.SNAP_STEP;
}

function bindTimelineInteractions(root, actions) {
  root.querySelectorAll('[data-clip]').forEach((clipElement) => {
    clipElement.addEventListener('pointerdown', (event) => {
      const mode = event.target.dataset.handle || 'move';
      const clipId = clipElement.dataset.clip;
      const startX = event.clientX;
      const startLeft = Number(clipElement.dataset.left || 0);
      const startWidth = Number(clipElement.dataset.width || 0);

      actions.selectClip(clipId);
      clipElement.setPointerCapture?.(event.pointerId);

      const onMove = (moveEvent) => {
        const delta = snap(moveEvent.clientX - startX);

        if (mode === 'trim-left') {
          const nextWidth = clamp(startWidth - delta, TIMELINE.MIN_CLIP_WIDTH, 4000);
          const widthDelta = startWidth - nextWidth;
          const nextLeft = startLeft + widthDelta;
          actions.previewClipTransform(clipId, { left: nextLeft, width: nextWidth });
          return;
        }

        if (mode === 'trim-right') {
          const nextWidth = clamp(startWidth + delta, TIMELINE.MIN_CLIP_WIDTH, 4000);
          actions.previewClipTransform(clipId, { left: startLeft, width: nextWidth });
          return;
        }

        const nextLeft = clamp(startLeft + delta, 0, 6000);
        actions.previewClipTransform(clipId, { left: nextLeft, width: startWidth });
      };

      const onUp = (upEvent) => {
        const delta = snap(upEvent.clientX - startX);

        if (mode === 'trim-left') {
          const nextWidth = clamp(startWidth - delta, TIMELINE.MIN_CLIP_WIDTH, 4000);
          const widthDelta = startWidth - nextWidth;
          const nextLeft = startLeft + widthDelta;
          actions.commitClipTransform(clipId, { left: nextLeft, width: nextWidth }, 'Trimmed clip start');
        } else if (mode === 'trim-right') {
          const nextWidth = clamp(startWidth + delta, TIMELINE.MIN_CLIP_WIDTH, 4000);
          actions.commitClipTransform(clipId, { left: startLeft, width: nextWidth }, 'Trimmed clip end');
        } else {
          const nextLeft = clamp(startLeft + delta, 0, 6000);
          actions.commitClipTransform(clipId, { left: nextLeft, width: startWidth }, 'Moved clip on timeline');
        }

        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });
  });
}

module.exports = { bindTimelineInteractions };
