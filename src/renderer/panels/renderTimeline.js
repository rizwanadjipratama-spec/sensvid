const { bindTimelineInteractions } = require('../services/timelineInteractions');
const { TIMELINE } = require('../constants/timeline');

function renderTimeline(element, state, actions) {
  element.style.setProperty('--playhead-left', `${state.timeline.playheadLeft}px`);

  element.innerHTML = `
    <div class="timeline-header">
      <div>
        <div class="panel-title">Timeline</div>
        <div class="status-note">${state.preview.sequenceName}</div>
      </div>
      <div class="panel-actions">
        <button class="toolbar-button" data-split="true">Split Clip</button>
        <span class="status-pill">${state.timeline.tracks.length} tracks</span>
        <span class="status-pill">${state.preview.aspect}</span>
      </div>
    </div>
    <div class="timeline-scroll">
      <div class="timeline-ruler">
        ${state.timeline.ruler.map((label) => `<span>${label}</span>`).join('')}
      </div>
      <div class="playhead"></div>
      ${state.timeline.tracks.map((track) => `
        <div class="track-row">
          <div class="track-label-cell">
            <div class="panel-title">${track.name}</div>
            <div class="status-note">${track.description}</div>
          </div>
          <div class="track-canvas">
            ${track.clips.map((clip) => `
              <button
                class="clip-card ${clip.kind} ${state.ui.selectedClipId === clip.id ? 'is-active' : ''}"
                data-clip="${clip.id}"
                data-left="${clip.left}"
                data-width="${clip.width}"
                style="left:${clip.left}px; width:${clip.width}px;"
              >
                <span class="clip-handle left" data-handle="trim-left"></span>
                <div class="clip-name">${clip.name}</div>
                <div class="clip-meta">${clip.meta}</div>
                <span class="clip-handle right" data-handle="trim-right"></span>
              </button>
            `).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  element.querySelectorAll('[data-clip]').forEach((button) => {
    button.addEventListener('click', () => actions.selectClip(button.dataset.clip));
  });

  const splitButton = element.querySelector('[data-split]');
  if (splitButton) {
    splitButton.addEventListener('click', () => actions.splitSelectedClip());
  }

  const ruler = element.querySelector('.timeline-ruler');
  if (ruler) {
    ruler.addEventListener('click', (event) => {
      const rect = ruler.getBoundingClientRect();
      const left = event.clientX - rect.left;
      actions.setPlayhead(left);
    });
  }

  bindTimelineInteractions(element, actions, TIMELINE);
}

module.exports = { renderTimeline };
