// =============================================================================
// SensVid — IPC Channel Registry
// Single source of truth for ALL ipcMain.handle / ipcRenderer.invoke channels.
// Every channel uses  namespace:action  naming.  as const  ensures literal types.
// =============================================================================

// ---------------------------------------------------------------------------
// 0. Utility type to derive the union
// ---------------------------------------------------------------------------

type ValueOf<T> = T[keyof T];

// ---------------------------------------------------------------------------
// 1. IPC Channel Constants
// ---------------------------------------------------------------------------

export const IPC = {

  // =========================================================================
  // app — Application lifecycle and environment
  // =========================================================================
  app: {
    /** renderer→main — payload: void, response: BootstrapState — Retrieve boot-time config, binary paths & onboarding status. */
    GET_BOOTSTRAP: 'app:get-bootstrap',
    /** renderer→main — payload: void — Gracefully quit the application, prompting save for dirty projects. */
    QUIT: 'app:quit',
    /** renderer→main — payload: void, response: string — Return the current application version string. */
    GET_VERSION: 'app:get-version',
    /** renderer→main — payload: void, response: PlatformOS — Return the OS platform identifier (win32 / darwin / linux). */
    GET_PLATFORM: 'app:get-platform',
  },

  // =========================================================================
  // dialog — Native OS dialogs
  // =========================================================================
  dialog: {
    /** renderer→main — payload: DialogOpenFilePayload, response: DialogOpenFileResponsePayload — Open a native multi-select file dialog for importing media. */
    OPEN_MEDIA: 'dialog:open-media',
    /** renderer→main — payload: void, response: { filePath: string; cancelled: boolean } — Open a native save dialog to choose a project file destination. */
    SAVE_PROJECT: 'dialog:save-project',
    /** renderer→main — payload: void, response: { filePath: string; cancelled: boolean } — Open a native open dialog to select an existing project file. */
    OPEN_PROJECT: 'dialog:open-project',
  },

  // =========================================================================
  // fs — Filesystem operations
  // =========================================================================
  fs: {
    /** renderer→main — payload: { dirPath: string }, response: { name: string; isDirectory: boolean; size: number }[] — List directory contents at the given path. */
    LIST_DIRECTORY: 'fs:list-directory',
    /** renderer→main — payload: FsReadFilePayload, response: FsReadFileResponsePayload — Read file contents from disk (utf-8 text or base64-encoded binary). */
    READ_FILE: 'fs:read-file',
    /** renderer→main — payload: { filePath: string; data: string; encoding?: string } — Write data to a file, creating parent directories if needed. */
    WRITE_FILE: 'fs:write-file',
    /** renderer→main — payload: { filePath: string }, response: { size: number; mtime: TimestampMs; isDirectory: boolean } — Get filesystem stats for a path. */
    STAT_PATH: 'fs:stat-path',
    /** renderer→main — payload: { dirPath: string } — Create a directory recursively (mkdir -p). */
    MKDIR: 'fs:mkdir',
    /** renderer→main — payload: { filePath: string }, response: boolean — Check whether a path exists on the filesystem. */
    EXISTS_PATH: 'fs:exists-path',
    /** renderer→main — payload: { dirPath: string }, response: UUID — Start watching a directory for changes; returns a watcher ID. main→renderer emits change events on the same channel. */
    WATCH_DIRECTORY: 'fs:watch-directory',
    /** renderer→main — payload: void, response: { filePath: string; name: string; lastOpenedAt: TimestampMs }[] — Read the list of recently opened projects from the app data store. */
    READ_RECENT_PROJECTS: 'fs:read-recent-projects',
  },

  // =========================================================================
  // ffmpeg — Media processing
  // =========================================================================
  ffmpeg: {
    /** renderer→main — payload: FFmpegProbePayload, response: FFmpegProbeResponsePayload — Probe a media file and return its metadata JSON. */
    PROBE: 'ffmpeg:probe',
    /** renderer→main — payload: FFmpegRenderPayload — Start a render job with the given job, preset, timeline, and asset map. */
    RENDER: 'ffmpeg:render',
    /** main→renderer — payload: FFmpegRenderProgressPayload — Real-time render progress events emitted by ffmpeg (progress %, current fps, ETA, frame number). */
    RENDER_PROGRESS: 'ffmpeg:render-progress',
    /** renderer→main — payload: { jobId: UUID } — Cancel an in-progress ffmpeg render job. */
    CANCEL_RENDER: 'ffmpeg:cancel-render',
  },

  // =========================================================================
  // project — Project lifecycle and persistence
  // =========================================================================
  project: {
    /** renderer→main — payload: { name: string; description?: string }, response: ProjectState — Create a new project with the given name and optional description. */
    CREATE: 'project:create',
    /** renderer→main — payload: ProjectLoadPayload, response: ProjectLoadResponsePayload — Open an existing project from a .sensvid.json file on disk. */
    OPEN: 'project:open',
    /** renderer→main — payload: ProjectSavePayload, response: ProjectSaveResponsePayload — Save the current workspace state to a .sensvid.json file. */
    SAVE: 'project:save',
    /** renderer→main — payload: void, response: { filePath: string; name: string; lastOpenedAt: TimestampMs }[] — List recently opened projects. */
    LIST_RECENT: 'project:list-recent',
    /** renderer→main — payload: { projectId: UUID; outputPath: string } — Export the project as a self-contained archive (media + project file) to the given path. */
    EXPORT_ARCHIVE: 'project:export-archive',
    /** renderer→main — payload: { filePath: string }, response: ProjectState — Import a project from a previously exported archive file. */
    IMPORT_ARCHIVE: 'project:import-archive',
  },

  // =========================================================================
  // asset — Media asset management
  // =========================================================================
  asset: {
    /** renderer→main — payload: { filePath: string }, response: MediaAsset — Import a single media file, auto-probing metadata on import. */
    IMPORT: 'asset:import',
    /** renderer→main — payload: { filePaths: string[] }, response: MediaAsset[] — Import multiple media files in batch, probing each. */
    IMPORT_BATCH: 'asset:import-batch',
    /** renderer→main — payload: { assetId: UUID } — Remove an asset from the project (does not delete the source file). */
    REMOVE: 'asset:remove',
    /** renderer→main — payload: { assetId: UUID }, response: ProxyState — Get the current proxy status for the given asset. */
    GET_PROXY_STATUS: 'asset:get-proxy-status',
    /** renderer→main — payload: FFmpegProxyPayload — Generate a low-resolution proxy file for the given asset. */
    GENERATE_PROXY: 'asset:generate-proxy',
  },

  // =========================================================================
  // timeline — Timeline editing and state
  // =========================================================================
  timeline: {
    /** main→renderer — payload: { clipId: UUID; changes: Partial<TimelineClip> } — Notifies the renderer that an AI agent has modified a clip (e.g. trim, reposition). */
    CLIP_UPDATED: 'timeline:clip-updated',
    /** renderer→main — payload: { time: DurationSecs; label: string; color: CSSColor; notes?: string }, response: TimelineMarker — Add a new marker at the specified time on the timeline ruler. */
    MARKER_ADDED: 'timeline:marker-added',
    /** renderer→main — payload: { trackId: UUID; muted: boolean } — Mute or unmute a timeline track (audio silence / video hidden). */
    TRACK_MUTED: 'timeline:track-muted',
  },

  // =========================================================================
  // preview — Playback and canvas preview
  // =========================================================================
  preview: {
    /** renderer→main — payload: { time: DurationSecs } — Seek the preview playhead to a specific time position. */
    SEEK_TO: 'preview:seek-to',
    /** renderer→main — payload: { time: DurationSecs }, response: { dataUrl: string } — Capture a still frame from the current preview canvas at the given time. */
    FRAME_CAPTURE: 'preview:frame-capture',
    /** main→renderer — payload: { frameDataUrl: string; time: DurationSecs } — Notifies the renderer that a new preview frame has been rendered and is ready for display. */
    PREVIEW_READY: 'preview:preview-ready',
  },

  // =========================================================================
  // agent — AI agent command pipeline
  // =========================================================================
  agent: {
    /** renderer→main — payload: AgentExecutePayload, response: { commandId: UUID } — Execute a natural-language command via the AI agent pipeline. Returns the command ID for tracking. */
    EXECUTE_COMMAND: 'agent:execute-command',
    /** main→renderer — payload: AgentStageUpdatePayload — Streaming progress updates as each pipeline stage changes status. */
    AGENT_PROGRESS: 'agent:agent-progress',
    /** main→renderer — payload: AgentLogPayload — Real-time log entries emitted during agent command execution. */
    AGENT_LOG: 'agent:agent-log',
    /** renderer→main — payload: { commandId: UUID } — Cancel a running agent command. */
    CANCEL_COMMAND: 'agent:cancel-command',
    /** renderer→main — payload: void, response: AgentCommand[] — List all agent command history. */
    LIST_COMMANDS: 'agent:list-commands',
    /** renderer→main — payload: { commandId: UUID }, response: AgentCommand — Get the full details of a specific agent command. */
    GET_COMMAND: 'agent:get-command',
  },

  // =========================================================================
  // extension — VS Code-style extension management
  // =========================================================================
  extension: {
    /** renderer→main — payload: void, response: ExtensionState[] — List all installed extensions and their runtime state. */
    LIST: 'extension:list',
    /** renderer→main — payload: { source: string }, response: ExtensionState — Install an extension from a local path, URL, or GitHub repository. */
    INSTALL: 'extension:install',
    /** renderer→main — payload: { extensionId: string } — Uninstall an extension by its npm-style identifier. */
    UNINSTALL: 'extension:uninstall',
    /** renderer→main — payload: { extensionId: string } — Enable a previously disabled extension. */
    ENABLE: 'extension:enable',
    /** renderer→main — payload: { extensionId: string } — Disable an extension without uninstalling it. */
    DISABLE: 'extension:disable',
    /** renderer→main — payload: { extensionId: string }, response: ExtensionManifest — Get the manifest metadata for an installed extension. */
    GET_MANIFEST: 'extension:get-manifest',
    /** renderer→main — payload: { extensionId: string; event: ActivationEvent } — Send an activation event to trigger an extension to load. */
    ACTIVATE: 'extension:activate',
  },

  // =========================================================================
  // skill — Automation skill recipes (ingest → edit → publish)
  // =========================================================================
  skill: {
    /** renderer→main — payload: void, response: SkillManifest[] — List all installed skill manifests. */
    LIST: 'skill:list',
    /** renderer→main — payload: { source: string }, response: SkillManifest — Install a skill from a local path, URL, or GitHub repository. */
    INSTALL: 'skill:install',
    /** renderer→main — payload: { skillId: string } — Uninstall a skill by its identifier. */
    UNINSTALL: 'skill:uninstall',
    /** renderer→main — payload: { skillId: string; params: Record<string, unknown> }, response: SkillRun — Execute a skill recipe with the given parameters; returns the run record. */
    RUN: 'skill:run',
    /** main→renderer — payload: { runId: UUID; currentStep: number; status: SkillRunStatus; error?: string } — Progress updates emitted during skill recipe execution. */
    SKILL_PROGRESS: 'skill:skill-progress',
    /** renderer→main — payload: { runId: UUID } — Cancel a running skill execution. */
    CANCEL_RUN: 'skill:cancel-run',
  },

  // =========================================================================
  // export — Render and export queue
  // =========================================================================
  export: {
    /** renderer→main — payload: { presetId: UUID; outputPath: string; timeline: TimelineState; assets: Record<UUID, MediaAsset> }, response: RenderJob — Create and start a new render job. */
    START_RENDER: 'export:start-render',
    /** main→renderer — payload: { jobId: UUID; progress: Percentage; fps: number; eta: DurationSecs; frame: number } — Real-time export progress updates. */
    EXPORT_PROGRESS: 'export:export-progress',
    /** renderer→main — payload: { jobId: UUID } — Cancel an in-progress export job. */
    CANCEL_JOB: 'export:cancel-job',
    /** renderer→main — payload: void, response: RenderJob[] — List all render jobs (queued, running, and completed). */
    LIST_JOBS: 'export:list-jobs',
    /** renderer→main — payload: { jobId: UUID }, response: RenderJob — Get the full details of a specific render job. */
    GET_JOB: 'export:get-job',
    /** renderer→main — payload: void, response: RenderPreset[] — List all saved render/export presets. */
    LIST_PRESETS: 'export:list-presets',
    /** renderer→main — payload: Omit<RenderPreset, 'id'>, response: RenderPreset — Create a new render preset with the given configuration. */
    CREATE_PRESET: 'export:create-preset',
    /** renderer→main — payload: { presetId: UUID; changes: Partial<RenderPreset> }, response: RenderPreset — Update an existing render preset. */
    UPDATE_PRESET: 'export:update-preset',
    /** renderer→main — payload: { presetId: UUID } — Delete a render preset by its UUID. */
    DELETE_PRESET: 'export:delete-preset',
  },

  // =========================================================================
  // publish — Social media / platform publishing
  // =========================================================================
  publish: {
    /** renderer→main — payload: { platform: PublishPlatform }, response: PublishTarget — Initiate the OAuth / browser flow to connect a publish destination (YouTube, TikTok, etc.). */
    CONNECT_TARGET: 'publish:connect-target',
    /** renderer→main — payload: { targetId: UUID } — Disconnect and revoke access for a publish target. */
    DISCONNECT_TARGET: 'publish:disconnect-target',
    /** renderer→main — payload: { targetId: UUID; videoPath: string; title: string; description: string; tags: string[] }, response: UploadRecord — Prepare an upload by validating metadata and checking platform quotas. */
    PREPARE_UPLOAD: 'publish:prepare-upload',
    /** renderer→main — payload: { uploadId: UUID } — Start uploading a prepared video to the target platform. */
    START_UPLOAD: 'publish:start-upload',
    /** main→renderer — payload: { uploadId: UUID; progress: Percentage; bytesUploaded: number; bytesTotal: number } — Real-time upload progress events as bytes are transferred. */
    UPLOAD_PROGRESS: 'publish:upload-progress',
    /** renderer→main — payload: { uploadId: UUID }, response: { status: CopyrightStatus; matches: { title: string; url: string; similarity: number }[] } — Check a pending upload for potential copyright matches. */
    CHECK_COPYRIGHT: 'publish:check-copyright',
    /** renderer→main — payload: { uploadId: UUID }, response: { verified: boolean; platformVideoId?: string; url?: string } — Verify that an upload completed successfully on the platform. */
    VERIFY_UPLOAD: 'publish:verify-upload',
  },

  // =========================================================================
  // provider — AI provider configuration and vault management
  // =========================================================================
  provider: {
    /** renderer→main — payload: void, response: AIProvider[] — List all configured AI providers. */
    LIST_PROVIDERS: 'provider:list-providers',
    /** renderer→main — payload: Omit<AIProvider, 'id'>, response: AIProvider — Add a new AI provider configuration. */
    ADD_PROVIDER: 'provider:add-provider',
    /** renderer→main — payload: { providerId: UUID } — Remove an AI provider configuration. */
    REMOVE_PROVIDER: 'provider:remove-provider',
    /** renderer→main — payload: { providerId: UUID; changes: Partial<AIProvider> }, response: AIProvider — Update an existing AI provider configuration. */
    UPDATE_PROVIDER: 'provider:update-provider',
    /** renderer→main — payload: { providerId: UUID }, response: { ok: boolean; latencyMs: number; error?: string } — Test connectivity and API key validity by pinging the provider's API. */
    TEST_PROVIDER: 'provider:test-provider',
    /** renderer→main — payload: void, response: { newActiveId: UUID } — Rotate to the next available provider according to the fallback strategy. */
    ROTATE_FALLBACK: 'provider:rotate-fallback',
    /** renderer→main — payload: void, response: ProviderVault — Get the full provider vault configuration including fallback strategy. */
    GET_VAULT_CONFIG: 'provider:get-vault-config',
  },

  // =========================================================================
  // mcp — Model Context Protocol tool management
  // =========================================================================
  mcp: {
    /** renderer→main — payload: { serverId?: string }, response: { name: string; description: string; inputSchema: Record<string, unknown> }[] — List all registered MCP tools, optionally filtered by server. */
    LIST_TOOLS: 'mcp:list-tools',
    /** renderer→main — payload: { toolName: string; args: Record<string, unknown> }, response: { content: { type: string; text?: string; data?: string }[] } — Call an MCP tool with the given arguments. */
    CALL_TOOL: 'mcp:call-tool',
    /** renderer→main — payload: { toolName: string; description: string; inputSchema: Record<string, unknown>; handler: string } — Register a new MCP tool dynamically at runtime. */
    REGISTER_TOOL: 'mcp:register-tool',
    /** renderer→main — payload: { toolName: string } — Unregister a previously registered MCP tool. */
    UNREGISTER_TOOL: 'mcp:unregister-tool',
    /** main→renderer — payload: { toolName: string; callId: UUID; result: { content: { type: string; text?: string }[] }; error?: string } — Result of an asynchronous MCP tool call. */
    TOOL_RESULT: 'mcp:tool-result',
    /** renderer→main — payload: { serverId: string; config: { command: string; args: string[]; env?: Record<string, string> } } — Start an MCP server process with the given configuration. */
    START_SERVER: 'mcp:start-server',
    /** renderer→main — payload: { serverId: string } — Stop a running MCP server process. */
    STOP_SERVER: 'mcp:stop-server',
  },

  // =========================================================================
  // settings — Application and workspace settings
  // =========================================================================
  settings: {
    /** renderer→main — payload: { key: string }, response: unknown — Get the value of a single settings key. */
    GET: 'settings:get',
    /** renderer→main — payload: { key: string; value: unknown } — Set the value of a single settings key. */
    SET: 'settings:set',
    /** renderer→main — payload: void, response: Record<string, unknown> — Get all settings as a flat key-value object. */
    GET_ALL: 'settings:get-all',
    /** renderer→main — payload: { key?: string } — Reset settings to defaults; reset a single key if provided, otherwise reset all. */
    RESET: 'settings:reset',
    /** renderer→main — payload: void — Open the settings JSON file in the user's default text editor. */
    OPEN_SETTINGS_FILE: 'settings:open-settings-file',
  },

  // =========================================================================
  // shell — OS shell and desktop integration
  // =========================================================================
  shell: {
    /** renderer→main — payload: { url: string } — Open a URL in the user's default system browser. */
    OPEN_EXTERNAL: 'shell:open-external',
    /** renderer→main — payload: { filePath: string } — Reveal a file in the OS file manager (Finder / Explorer). */
    SHOW_ITEM_IN_FOLDER: 'shell:show-item-in-folder',
    /** renderer→main — payload: { filePath: string } — Open a file or directory with the system default handler. */
    OPEN_PATH: 'shell:open-path',
  },

  // =========================================================================
  // keychain — Secure credential storage (OS keychain / electron safeStorage)
  // =========================================================================
  keychain: {
    /** renderer→main — payload: { label: string; secret: string } — Securely store a secret value (API key, token) identified by label. */
    STORE_SECRET: 'keychain:store-secret',
    /** renderer→main — payload: { label: string }, response: string — Retrieve a previously stored secret by its label. Returns empty string if not found. */
    GET_SECRET: 'keychain:get-secret',
    /** renderer→main — payload: { label: string } — Delete a stored secret by its label. */
    DELETE_SECRET: 'keychain:delete-secret',
    /** renderer→main — payload: void, response: string[] — List all stored secret labels (never returns the actual secret values). */
    LIST_SECRETS: 'keychain:list-secrets',
    /** renderer→main — payload: void, response: boolean — Check whether the OS keychain / encrypted storage backend is available. */
    AVAILABLE: 'keychain:available',
  },

} as const;

// ---------------------------------------------------------------------------
// 2. Derived Types
// ---------------------------------------------------------------------------

/** Union of every namespaced IPC channel string literal. */
export type IPCChannel = ValueOf<{
  [NS in keyof typeof IPC]: ValueOf<(typeof IPC)[NS]>;
}>;