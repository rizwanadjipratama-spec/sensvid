const icons = {
  files: '≡',
  spark: '✦',
  rocket: '⇪',
  terminal: '>_',
  gear: '⚙',
};

function renderActivityBar(element, state, actions) {
  const buttons = state.activityItems.map((item) => `
    <button
      class="activity-button ${state.ui.activity === item.id ? 'is-active' : ''}"
      data-activity="${item.id}"
      title="${item.label}"
    >
      <span>${icons[item.icon] || '•'}</span>
    </button>
  `).join('');

  element.innerHTML = `
    <div class="activity-actions">${buttons}</div>
    <div class="activity-actions">
      <button class="activity-button" data-quit="true" title="Quit">×</button>
    </div>
  `;

  element.querySelectorAll('[data-activity]').forEach((button) => {
    button.addEventListener('click', () => actions.selectActivity(button.dataset.activity));
  });

  const quitButton = element.querySelector('[data-quit]');
  if (quitButton) {
    quitButton.addEventListener('click', () => actions.quit());
  }
}

module.exports = { renderActivityBar };
