function createInitialState() {
  return {
    bootstrap: {
      platform: 'desktop',
      versions: {},
    },
    exportsDir: '',
    analysis: {},
    ui: {
      activity: 'explorer',
      activeTab: 'campaign',
      selectedAssetId: null,
      selectedClipId: null,
      selectedPromptId: null,
    },
    command: {
      draft: '',
      history: [],
      execution: {
        status: 'idle',
        source: '',
        summary: 'No active command plan.',
        steps: [],
      },
    },
    shell: {
      workspaceName: 'sensvid-workspace',
      branch: 'production/refactor',
      status: 'Import media to begin editing',
      autosave: 'Ready',
    },
    activityItems: [
      { id: 'explorer', icon: 'files', label: 'Explorer' },
      { id: 'agents', icon: 'spark', label: 'AI Operators' },
      { id: 'publish', icon: 'rocket', label: 'Publish' },
      { id: 'command', icon: 'terminal', label: 'Commands' },
      { id: 'settings', icon: 'gear', label: 'Project Settings' },
    ],
    tabs: [
      { id: 'campaign', title: 'new-project.sensvid', dirty: false },
    ],
    assets: [],
    projectTree: [],
    prompts: [
      { id: 'prompt-1', name: 'Autonomous Launch Cut', body: 'Ingest assets, build a 60-second hero cut, caption it, export 16:9 + 9:16, then queue YouTube and Shorts.' },
      { id: 'prompt-2', name: 'Podcast Highlight Sweep', body: 'Detect hooks, generate three high-retention shorts, clean speech, and add kinetic captions.' },
      { id: 'prompt-3', name: 'Brand Safe Polish', body: 'Normalize loudness, apply brand lower thirds, and validate all exports against copyright-safe music rules.' },
    ],
    workflow: [
      { id: 'ingest', name: 'Ingest & Proxy', owner: 'Ingest Agent', status: 'idle', detail: 'Import media to begin analysis.' },
      { id: 'analysis', name: 'Narrative Analysis', owner: 'Story Agent', status: 'idle', detail: 'Waiting for media ingest.' },
      { id: 'assembly', name: 'Rough Cut Assembly', owner: 'Edit Agent', status: 'idle', detail: 'Waiting for media ingest.' },
      { id: 'captions', name: 'Caption & Motion Text', owner: 'Caption Agent', status: 'idle', detail: 'Waiting for media ingest.' },
      { id: 'finish', name: 'Color + Audio Finish', owner: 'Finish Agent', status: 'idle', detail: 'Waiting for media ingest.' },
      { id: 'publish', name: 'Export & Distribution', owner: 'Publish Agent', status: 'idle', detail: 'Waiting for media ingest.' },
    ],
    channels: [
      { id: 'youtube', name: 'YouTube', connected: false, mode: 'API', status: 'Not connected', target: '16:9 Longform' },
      { id: 'shorts', name: 'YouTube Shorts', connected: false, mode: 'API', status: 'Not connected', target: '9:16 Vertical' },
      { id: 'tiktok', name: 'TikTok', connected: false, mode: 'Browser Session', status: 'Not connected', target: '9:16 Vertical' },
      { id: 'reels', name: 'Instagram Reels', connected: false, mode: 'Browser Session', status: 'Not connected', target: '9:16 Vertical' },
    ],
    publish: {
      selectedTargetId: 'youtube',
      targets: [
        {
          id: 'youtube',
          readiness: 'needs-auth',
          auth: 'missing-session',
          handoff: 'none',
          note: 'API credentials required. Use Auth Handoff or enter API key in Settings.',
          lastPreparedAt: 'Not prepared',
        },
        {
          id: 'shorts',
          readiness: 'needs-auth',
          auth: 'missing-session',
          handoff: 'none',
          note: 'API credentials required. Use Auth Handoff or enter API key in Settings.',
          lastPreparedAt: 'Not prepared',
        },
        {
          id: 'tiktok',
          readiness: 'needs-auth',
          auth: 'missing-session',
          handoff: 'browser-login',
          note: 'Requires browser login handoff before autonomous publish.',
          lastPreparedAt: 'Not prepared',
        },
        {
          id: 'reels',
          readiness: 'needs-auth',
          auth: 'missing-session',
          handoff: 'browser-login',
          note: 'Requires browser login handoff before autonomous publish.',
          lastPreparedAt: 'Not prepared',
        },
      ],
    },
    exportQueue: {
      activeJobId: null,
      lastOutputPath: '',
      jobs: [],
    },
    preview: {
      sequenceName: 'No Sequence',
      frameLabel: 'READY',
      headline: 'SensVid Workspace Ready',
      subtitle: 'Import media to start AI-assisted video editing. The timeline, analysis, and export pipeline will activate once footage is loaded.',
      caption: 'Use Import Media or drag files into the asset explorer to begin.',
      fps: 30,
      currentFrame: 0,
      totalFrames: 0,
      aspect: '16:9',
      activeMode: 'Idle',
    },
    timeline: {
      playheadLeft: 0,
      ruler: ['00:00', '00:10', '00:20', '00:30', '00:40', '00:50', '01:00', '01:10'],
      tracks: [
        { id: 'track-v3', name: 'V3', kind: 'video', description: 'Motion graphics', clips: [] },
        { id: 'track-v2', name: 'V2', kind: 'video', description: 'B-roll', clips: [] },
        { id: 'track-v1', name: 'V1', kind: 'video', description: 'Primary edit', clips: [] },
        { id: 'track-a1', name: 'A1', kind: 'audio', description: 'Dialogue', clips: [] },
        { id: 'track-a2', name: 'A2', kind: 'audio', description: 'Music + FX', clips: [] },
      ],
    },
    inspector: {
      title: 'Selection Inspector',
    },
    telemetry: [
      { label: 'GPU', value: 'Encoder auto-detect ready' },
      { label: 'Audio', value: 'Idle' },
      { label: 'Uploads', value: '0 connected / 4 handoff needed' },
      { label: 'Autosave', value: 'Healthy' },
    ],
    logs: [
      { id: 'log-1', level: 'INFO', title: 'Workspace initialized', detail: 'SensVid shell ready. Import media to start the pipeline.' },
    ],
  };
}

module.exports = { createInitialState };
