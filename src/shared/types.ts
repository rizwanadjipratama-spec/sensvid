// =============================================================================
// SensVid — Shared Domain Types
// Single source of truth for all data flowing between main, renderer, extensions.
// Prefer `interface` for objects; `type` for unions/literal unions/enums.
// No `any` unless truly dynamic (IPC metadata, user-provided JSON).
// =============================================================================

// ---------------------------------------------------------------------------
// 0. Primitive Utility Types
// ---------------------------------------------------------------------------

/** Unix timestamp in milliseconds (Date.now() format). */
export type TimestampMs = number;

/** Duration in seconds as a floating-point value. */
export type DurationSecs = number;

/** UUID v4 string. */
export type UUID = string;

/** Framerate expressed as a rational (e.g. 24000/1001 = 23.976). */
export type FrameRate = number;

/** Bitrate in bits per second. */
export type BitRate = number;

/** CSS-compatible color string (hex, rgb, hsl, or named). */
export type CSSColor = string;

/** Percentage value clamped 0–100. */
export type Percentage = number;

/** Normalized scalar clamped 0–1. */
export type Normalized = number;

/** Log level for agent / service logging. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

// ---------------------------------------------------------------------------
// 1. Media / Asset System
// ---------------------------------------------------------------------------

/** Discriminated union of supported asset categories. */
export type AssetType = 'video' | 'audio' | 'image';

/** Lifecycle status of an asset within the pipeline. */
export type AssetStatus = 'idle' | 'importing' | 'proxying' | 'ready' | 'error';

/** Metadata extracted from a media file via FFprobe or equivalent. */
export interface AssetMetadata {
  /** Encoder/decoder name, e.g. "h264", "aac", "png". */
  codec: string;
  /** Display width in pixels (video/image only). */
  resolution?: { width: number; height: number };
  /** Exact framerate of the source (video only). */
  fps?: FrameRate;
  /** Average bitrate in bits per second (video/audio). */
  bitrate?: BitRate;
  /** Total duration in seconds (video/audio). */
  duration?: DurationSecs;
  /** Number of audio channels (audio/video-with-audio). */
  audioChannels?: number;
  /** Audio sample rate in Hz (audio/video-with-audio). */
  sampleRate?: number;
  /** Pixel format string, e.g. "yuv420p". */
  pixelFormat?: string;
  /** Color space string, e.g. "bt709". */
  colorSpace?: string;
  /** File size in bytes on disk. */
  fileSize: number;
  /** MIME type string, e.g. "video/mp4". */
  mimeType?: string;
}

/** Tracks the state of a proxy (low-res edit-friendly) file. */
export interface ProxyState {
  /** Absolute path to the original high-resolution media. */
  originalPath: string;
  /** Absolute path to the generated proxy file. Empty string when not generated. */
  proxyPath: string;
  /** Current proxy generation status. */
  status: 'none' | 'generating' | 'ready' | 'failed';
  /** Resolution override for the proxy file. */
  proxyResolution?: { width: number; height: number };
  /** Target codec used for the proxy, e.g. "prores_ks" or "libx264". */
  proxyCodec?: string;
  /** Timestamp when proxy generation was queued. */
  queuedAt?: TimestampMs;
  /** Timestamp when proxy generation completed (success or failure). */
  completedAt?: TimestampMs;
}

/** Core representation of a media file in the SensVid workspace. */
export interface MediaAsset {
  /** Unique identifier for this asset. */
  id: UUID;
  /** Display name shown in the media bin and timeline. */
  name: string;
  /** Absolute filesystem path to the source media. */
  path: string;
  /** Discriminated asset category. */
  type: AssetType;
  /** Current pipeline status. */
  status: AssetStatus;
  /** Deep metadata extracted at import time. */
  metadata: AssetMetadata;
  /** Proxy generation state and paths. */
  proxy: ProxyState;
  /** Timestamp when this asset was first imported. */
  importedAt: TimestampMs;
  /** Human-readable error description when status is 'error'. */
  errorMessage?: string;
  /** SHA-256 hash of the file contents for deduplication. */
  contentHash?: string;
  /** User-assigned tags for organization. */
  tags: string[];
}

// ---------------------------------------------------------------------------
// 2. Timeline System
// ---------------------------------------------------------------------------

/** Discriminates between video and audio track types. */
export type TrackType = 'video' | 'audio';

/** 2D spatial transform applied to a clip on the canvas. */
export interface ClipTransform {
  /** Horizontal offset in pixels from the anchor point. */
  x: number;
  /** Vertical offset in pixels from the anchor point. */
  y: number;
  /** Horizontal scale factor (1.0 = original size). */
  scaleX: number;
  /** Vertical scale factor (1.0 = original size). */
  scaleY: number;
  /** Rotation angle in degrees clockwise. */
  rotation: number;
  /** Opacity as a normalized 0–1 value. */
  opacity: Normalized;
  /** Crop inset from the top in pixels. */
  cropTop: number;
  /** Crop inset from the right in pixels. */
  cropRight: number;
  /** Crop inset from the bottom in pixels. */
  cropBottom: number;
  /** Crop inset from the left in pixels. */
  cropLeft: number;
  /** CSS blend mode applied during compositing. */
  blendMode: 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten'
    | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference'
    | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';
}

/** An effect applied to a clip: audio filter, video filter, or transition. */
export interface ClipEffect {
  /** Unique identifier for this effect instance. */
  id: UUID;
  /** Effect type key, e.g. "blur", "eq", "volume", "chromakey", "lut". */
  type: string;
  /** Effect parameters as a key-value map whose shape depends on `type`. */
  params: Record<string, number | string | boolean>;
  /** Whether this effect is currently enabled on the track. */
  enabled: boolean;
  /** Display name shown in the inspector, e.g. "Gaussian Blur". */
  displayName: string;
}

/** A single clip segment on a timeline track. */
export interface TimelineClip {
  /** Unique identifier for this clip. */
  id: UUID;
  /** Reference to the parent MediaAsset. */
  assetId: UUID;
  /** Reference to the parent TimelineTrack. */
  trackId: UUID;
  /** In-point on the timeline (seconds from timeline start). */
  inPoint: DurationSecs;
  /** Out-point on the timeline (seconds from timeline start). */
  outPoint: DurationSecs;
  /** Source media in-point (seconds from media start). */
  sourceIn: DurationSecs;
  /** Source media out-point (seconds from media start). */
  sourceOut: DurationSecs;
  /** Pixel x-position on the timeline ruler for rendering. */
  position: number;
  /** Pixel offset from the left edge of the timeline viewport. */
  left: number;
  /** Pixel width of the clip on the timeline ruler. */
  width: number;
  /** Spatial transform applied for preview compositing. */
  transform: ClipTransform;
  /** Ordered array of effects applied to this clip. */
  effects: ClipEffect[];
  /** Caption / subtitle text when this clip carries dialogue. */
  captionText: string;
  /** User-visible label in the timeline header. */
  label: string;
  /** Speed multiplier (1.0 = normal, 2.0 = 2x). */
  speed: number;
  /** Whether this clip is locked against accidental edits. */
  locked: boolean;
  /** Whether this clip is hidden in the preview canvas. */
  hidden: boolean;
}

/** A single track in the timeline (one row per type). */
export interface TimelineTrack {
  /** Unique identifier for this track. */
  id: UUID;
  /** Discriminated track category. */
  type: TrackType;
  /** Ordered clips on this track. */
  clips: TimelineClip[];
  /** Whether the track is muted (no audio output / invisible video). */
  muted: boolean;
  /** Whether the track is locked against edits. */
  locked: boolean;
  /** Human-readable track label shown in the track header. */
  label: string;
  /** Track height override in pixels (0 = auto). */
  height?: number;
  /** Whether this track is collapsed in the UI. */
  collapsed: boolean;
}

/** A marker placed at a specific time on the timeline ruler. */
export interface TimelineMarker {
  /** Unique marker identifier. */
  id: UUID;
  /** Time position on the timeline in seconds. */
  time: DurationSecs;
  /** Short label displayed below the marker. */
  label: string;
  /** Color swatch key for the marker pin. */
  color: CSSColor;
  /** Optional user notes attached to this marker. */
  notes?: string;
}

/** Top-level timeline state stored in the renderer store. */
export interface TimelineState {
  /** All tracks that make up the sequence. */
  tracks: TimelineTrack[];
  /** Current playhead position in seconds. */
  playhead: DurationSecs;
  /** Zoom level as pixels-per-second of the timeline ruler. */
  zoom: number;
  /** Whether snapping to markers / clip edges is on. */
  snapping: boolean;
  /** All markers placed on the ruler. */
  markers: TimelineMarker[];
}

// ---------------------------------------------------------------------------
// 3. Preview System
// ---------------------------------------------------------------------------

/** Type discriminator for preview overlays. */
export type PreviewOverlayType = 'caption' | 'safe-area' | 'title-safe' | 'custom';

/** Position descriptor for overlay placement. */
export interface OverlayPosition {
  /** Horizontal anchor: "left" | "center" | "right". */
  xAlign: 'left' | 'center' | 'right';
  /** Vertical anchor: "top" | "center" | "bottom". */
  yAlign: 'top' | 'center' | 'bottom';
  /** Offset from the anchor in pixels. */
  offsetX: number;
  /** Offset from the anchor in pixels. */
  offsetY: number;
}

/** CSS-like style object for overlay rendering. */
export interface OverlayStyle {
  /** Font family string, e.g. '"Helvetica Neue", sans-serif'. */
  fontFamily?: string;
  /** Font size in pixels. */
  fontSize?: number;
  /** Font weight (400, 700, etc.). */
  fontWeight?: number;
  /** Text color. */
  color?: CSSColor;
  /** Background color with alpha. */
  backgroundColor?: CSSColor;
  /** Opacity as a normalized 0–1 value. */
  opacity?: Normalized;
  /** CSS border string, e.g. "2px dashed #ff0000". */
  border?: string;
}

/** A rendered overlay on the preview canvas. */
export interface PreviewOverlay {
  /** What kind of overlay this is. */
  type: PreviewOverlayType;
  /** Display text rendered on the overlay. */
  text: string;
  /** Where the overlay is placed on the canvas. */
  position: OverlayPosition;
  /** Visual styling applied to the overlay. */
  style: OverlayStyle;
  /** Whether this overlay is toggled visible. */
  visible: boolean;
}

/** Top-level preview state stored in the renderer store. */
export interface PreviewState {
  /** Current playback time in seconds. */
  currentTime: DurationSecs;
  /** Total sequence duration in seconds. */
  duration: DurationSecs;
  /** Whether playback is active. */
  isPlaying: boolean;
  /** Preview speaker volume as a 0–1 normalized value. */
  volume: Normalized;
  /** Whether preview audio is globally muted. */
  muted: boolean;
  /** ID of the clip currently active / selected for inspection. */
  activeClipId: UUID | null;
  /** All active overlays painted on the canvas. */
  overlays: PreviewOverlay[];
  /** Resolution of the preview canvas in pixels. */
  canvasResolution: { width: number; height: number };
  /** Current preview quality setting ('full', 'half', 'quarter'). */
  quality: 'full' | 'half' | 'quarter';
}

// ---------------------------------------------------------------------------
// 4. Inspector System
// ---------------------------------------------------------------------------

/** Style descriptor for captions rendered over a clip. */
export interface CaptionStyle {
  /** Font family name. */
  font: string;
  /** Font size in pixels. */
  size: number;
  /** Text color. */
  color: CSSColor;
  /** Semi-transparent background color behind the text. */
  backgroundColor: CSSColor;
  /** Vertical position: "top", "center", "bottom", or pixel offset from bottom. */
  position: 'top' | 'center' | 'bottom' | number;
  /** Horizontal text alignment. */
  alignment: 'left' | 'center' | 'right';
  /** Whether to use bold styling. */
  bold: boolean;
  /** Whether to render a text stroke for legibility. */
  stroke: boolean;
  /** Stroke color when stroke is enabled. */
  strokeColor?: CSSColor;
}

/** Top-level inspector state bound to the selected clip. */
export interface InspectorState {
  /** ID of the currently selected clip, or null when nothing selected. */
  selectedClipId: UUID | null;
  /** Full spatial transform of the selected clip. */
  transform: ClipTransform;
  /** Legacy crop object (mirrors transform.crop* for quick UI binding). */
  crop: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  /** Canvas position in pixels (mirrors transform.x/y). */
  position: { x: number; y: number };
  /** Uniform scale (mirrors transform.scaleX when locked). */
  scale: number;
  /** Opacity (mirrors transform.opacity). */
  opacity: Normalized;
  /** Blend mode (mirrors transform.blendMode). */
  blendMode: ClipTransform['blendMode'];
  /** Playback speed multiplier. */
  speed: number;
  /** Audio gain in dB (0 = unity gain). */
  audioGain: number;
  /** Caption style for the selected clip. */
  captionStyle: CaptionStyle;
  /** ID of the export preset currently selected in the inspector. */
  publishPresetId: UUID | null;
  /** Whether aspect ratio lock is enforced on scale. */
  lockAspectRatio: boolean;
}

// ---------------------------------------------------------------------------
// 5. AI Agent System
// ---------------------------------------------------------------------------

/** Status of a single agent pipeline stage. */
export type AgentStageStatus = 'queued' | 'running' | 'completed' | 'failed' | 'skipped';

/** A single stage within an agent command pipeline. */
export interface AgentStage {
  /** Machine-readable stage key, e.g. "scene-detect", "whisper-transcribe". */
  id: string;
  /** Human-readable label shown in the progress UI. */
  label: string;
  /** Current execution status. */
  status: AgentStageStatus;
  /** Timestamp when the stage started execution. */
  startedAt?: TimestampMs;
  /** Timestamp when the stage finished (success or failure). */
  completedAt?: TimestampMs;
  /** Freeform result payload produced by this stage. */
  result?: unknown;
  /** Error message when status is 'failed'. */
  error?: string;
  /** Estimated progress percentage 0–100. */
  progress?: Percentage;
  /** Dependencies — other stage ids that must complete before this runs. */
  dependsOn: string[];
}

/** The parsed intent derived from a natural-language prompt. */
export interface AgentIntent {
  /** High-level action verb, e.g. "edit", "transcribe", "color-grade". */
  action: string;
  /** Target clip or asset IDs the action applies to. */
  targetIds: UUID[];
  /** Key-value parameters extracted from the prompt. */
  params: Record<string, string | number | boolean>;
  /** Raw LLM confidence score 0–1. */
  confidence: Normalized;
}

/** A high-level plan produced before executing stages. */
export interface AgentPlan {
  /** Ordered list of stage IDs to execute. */
  stageIds: string[];
  /** Estimated total duration in seconds. */
  estimatedDuration: DurationSecs;
  /** Whether the user must approve execution before it begins. */
  requiresApproval: boolean;
  /** Summary of what the plan will do. */
  summary: string;
}

/** Overall status of an agent command. */
export type AgentCommandStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

/** A natural-language command processed by the AI agent. */
export interface AgentCommand {
  /** Unique command identifier. */
  id: UUID;
  /** Raw prompt text entered by the user. */
  prompt: string;
  /** Parsed intent extracted by the LLM. */
  parsedIntent: AgentIntent;
  /** Execution plan derived from the intent. */
  plan: AgentPlan;
  /** Ordered pipeline stages that carry out the plan. */
  stages: AgentStage[];
  /** Overall execution status. */
  status: AgentCommandStatus;
  /** Timestamp when this command was created. */
  createdAt: TimestampMs;
  /** Timestamp when execution started. */
  startedAt?: TimestampMs;
  /** Timestamp when execution completed (success or failure). */
  completedAt?: TimestampMs;
  /** Top-level error message when status is 'failed'. */
  error?: string;
  /** Whether user confirmation is still pending. */
  awaitingConfirmation: boolean;
}

/** A log entry emitted by a running agent stage. */
export interface AgentLogEntry {
  /** Unique log entry identifier. */
  id: UUID;
  /** Which pipeline stage emitted this log. */
  stage: string;
  /** Severity level. */
  level: LogLevel;
  /** Human-readable log message. */
  message: string;
  /** Timestamp when this entry was emitted. */
  timestamp: TimestampMs;
  /** Arbitrary structured metadata for filtering / display. */
  metadata?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// 6. AI Provider Configuration
// ---------------------------------------------------------------------------

/** Discriminated union of supported AI provider types. */
export type AIProviderType =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'groq'
  | 'together'
  | 'deepseek'
  | 'ollama'
  | 'openrouter'
  | 'lmstudio'
  | 'custom';

/** A configured AI provider for LLM access. */
export interface AIProvider {
  /** Unique provider identifier. */
  id: UUID;
  /** Human-readable display name. */
  name: string;
  /** Discriminated provider type. */
  type: AIProviderType;
  /** API key (stored in electron safeStorage, never persisted in plaintext). */
  apiKey: string;
  /** Base URL override for custom or self-hosted endpoints. */
  baseUrl: string;
  /** Default model identifier for this provider, e.g. "gpt-4o". */
  defaultModel: string;
  /** Whether this provider is currently selected as active. */
  isActive: boolean;
  /** Fallback priority (lower number = higher priority). */
  priority: number;
  /** Whether context preservation (full conversation) is used for this provider. */
  contextPreservation: boolean;
  /** Optional model override for vision tasks. */
  visionModel?: string;
  /** Optional model override for reasoning / planning tasks. */
  reasoningModel?: string;
  /** Per-model temperature overrides. */
  temperatureOverrides?: Record<string, Normalized>;
}

/** Strategy for selecting the next provider when one fails. */
export type FallbackStrategy = 'priority-order' | 'round-robin' | 'cost-optimized';

/** Vault holding all configured AI providers and their failover policy. */
export interface ProviderVault {
  /** Up to 100 configured providers ordered by priority. */
  providers: AIProvider[];
  /** How to choose the next provider when the active one fails. */
  fallbackStrategy: FallbackStrategy;
}

// ---------------------------------------------------------------------------
// 7. Extension System
// ---------------------------------------------------------------------------

/** Type discriminator for VSCode-style activation events. */
export type ActivationEvent =
  | 'onStartupFinished'
  | 'onCommand:sensvid.import'
  | 'onCommand:sensvid.export'
  | 'onCommand:sensvid.publish'
  | 'onView:mediaBin'
  | 'onView:timeline'
  | 'string';

/** Describes a contribution point offered by an extension. */
export interface ExtensionContribution {
  /** Contribution type, e.g. "commands", "views", "menu". */
  type: string;
  /** Contribution payload whose shape depends on `type`. */
  definition: Record<string, unknown>;
}

/** Manifest describing an installed extension (VSCode extension model). */
export interface ExtensionManifest {
  /** Unique extension identifier in npm-style, e.g. "sensvid.h264-export". */
  id: string;
  /** Machine-readable extension name. */
  name: string;
  /** User-facing display name shown in the extension manager. */
  displayName: string;
  /** Semver version string. */
  version: string;
  /** Short description of what the extension does. */
  description: string;
  /** Extension author name or org. */
  author: string;
  /** Relative path to the extension's entry point JS file. */
  main: string;
  /** Activation events that trigger this extension to load. */
  activationEvents: ActivationEvent[];
  /** Contribution points registered by this extension. */
  contributes: ExtensionContribution[];
  /** Minimum SensVid engine version required. */
  engineVersion?: string;
  /** Extension icon path. */
  icon?: string;
  /** Whether this is a built-in extension (cannot be uninstalled). */
  builtIn?: boolean;
}

/** Runtime state of an installed extension. */
export interface ExtensionState {
  /** Static manifest data. */
  manifest: ExtensionManifest;
  /** Whether the extension is currently active / loaded. */
  isActive: boolean;
  /** Timestamp when the extension was installed. */
  installedAt: TimestampMs;
  /** Whether the extension is enabled (user can disable without uninstalling). */
  enabled: boolean;
  /** Accumulated error messages encountered during activation or runtime. */
  errors: string[];
}

// ---------------------------------------------------------------------------
// 8. Skill System
// ---------------------------------------------------------------------------

/** A single step in a skill automation recipe. */
export interface SkillStep {
  /** Machine-readable step identifier. */
  id: string;
  /** Human-readable label shown during execution. */
  label: string;
  /** Action key that maps to a registered handler (e.g. "ingest:import"). */
  action: string;
  /** Input parameters for this step. */
  input: Record<string, unknown>;
  /** Expected output shape description for validation. */
  expectedOutput: string;
  /** Timeout in milliseconds before this step is considered failed. */
  timeout: number;
  /** Whether this step requires user confirmation before proceeding. */
  requiresConfirmation: boolean;
}

/** Manifest describing a reusable skill recipe (ingest, edit, publish). */
export interface SkillManifest {
  /** Unique skill identifier, e.g. "sensvid.ingest-from-sd-card". */
  id: string;
  /** Machine-readable skill name. */
  name: string;
  /** Semver version string. */
  version: string;
  /** Short description of what the skill does. */
  description: string;
  /** Author name or org. */
  author: string;
  /** Ordered steps that comprise the skill recipe. */
  steps: SkillStep[];
  /** Tags for discoverability. */
  tags: string[];
}

/** Status of a skill run execution. */
export type SkillRunStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

/** Runtime execution record for a skill invocation. */
export interface SkillRun {
  /** Unique run identifier. */
  id: UUID;
  /** Reference to the SkillManifest this run is based on. */
  skillId: string;
  /** Current execution status. */
  status: SkillRunStatus;
  /** Index into skill.steps of the currently executing step. */
  currentStep: number;
  /** Timestamp when execution started. */
  startedAt: TimestampMs;
  /** Timestamp when execution completed. */
  completedAt?: TimestampMs;
  /** Ordered log entries produced during execution. */
  logs: AgentLogEntry[];
  /** Top-level error when status is 'failed'. */
  error?: string;
}

// ---------------------------------------------------------------------------
// 9. Export System
// ---------------------------------------------------------------------------

/** Target platform for render presets. */
export type ExportPlatform = 'youtube' | 'tiktok' | 'reels' | 'shorts' | 'custom';

/** A named render/export configuration preset. */
export interface RenderPreset {
  /** Unique preset identifier. */
  id: UUID;
  /** Human-readable preset name, e.g. "YouTube 4K H.264". */
  name: string;
  /** Output container format, e.g. "mp4", "mov", "webm". */
  format: string;
  /** Video codec string, e.g. "libx264", "libx265", "vp9". */
  codec: string;
  /** Output width in pixels. */
  width: number;
  /** Output height in pixels. */
  height: number;
  /** Output frame rate. */
  fps: FrameRate;
  /** Video target bitrate in bits per second. */
  bitrate: BitRate;
  /** Audio codec string, e.g. "aac", "libmp3lame", "libopus". */
  audioCodec: string;
  /** Audio target bitrate in bits per second. */
  audioBitrate: BitRate;
  /** Target platform for determining aspect ratio / constraints. */
  platform: ExportPlatform;
  /** Whether two-pass encoding is used for VBR quality. */
  twoPass: boolean;
  /** Whether hardware acceleration is preferred. */
  hardwareAccel: boolean;
  /** Additional FFmpeg flags as key-value pairs. */
  extraFlags: Record<string, string>;
}

/** Discriminated status for a render job. */
export type RenderJobStatus = 'queued' | 'preparing' | 'rendering' | 'completed' | 'failed';

/** A single render/export job in the queue. */
export interface RenderJob {
  /** Unique job identifier. */
  id: UUID;
  /** Reference to the RenderPreset to use. */
  presetId: UUID;
  /** Absolute path to the input sequence / project file. */
  inputPath: string;
  /** Absolute destination path for the rendered file. */
  outputPath: string;
  /** Current job status. */
  status: RenderJobStatus;
  /** Completion progress as a percentage 0–100. */
  progress: Percentage;
  /** Timestamp when the job was queued. */
  startedAt: TimestampMs;
  /** Timestamp when the job completed (success or failure). */
  completedAt?: TimestampMs;
  /** Error message when status is 'failed'. */
  error?: string;
  /** Estimated remaining time in seconds. */
  estimatedRemaining?: DurationSecs;
  /** Current rendering FPS. */
  renderFps?: number;
}

/** State of the export queue managed by the renderer. */
export interface ExportQueueState {
  /** All jobs in the queue (ordered by creation time). */
  jobs: RenderJob[];
  /** ID of the currently active job, or null when idle. */
  activeJobId: UUID | null;
  /** Whether the queue is paused. */
  paused: boolean;
}

// ---------------------------------------------------------------------------
// 10. Publish System
// ---------------------------------------------------------------------------

/** Supported social / video platforms for publishing. */
export type PublishPlatform = 'youtube' | 'tiktok' | 'instagram' | 'shorts';

/** Authentication status for a publish target. */
export type AuthStatus = 'connected' | 'expired' | 'handoff' | 'not-connected';

/** Upload lifecycle status. */
export type UploadStatus =
  | 'idle'
  | 'preparing'
  | 'uploading'
  | 'processing'
  | 'published'
  | 'copyright-flagged'
  | 'failed';

/** Copyright assessment result. */
export type CopyrightStatus =
  | 'none'
  | 'checking'
  | 'matched'
  | 'cleared'
  | 'blocked'
  | 'disputed';

/** A configured publish destination (YouTube channel, TikTok account, etc.). */
export interface PublishTarget {
  /** Unique target identifier. */
  id: UUID;
  /** Discriminated platform. */
  platform: PublishPlatform;
  /** Platform-specific channel or account ID. */
  channelId: string;
  /** Human-readable channel or account name. */
  channelName: string;
  /** Current authentication status with this platform. */
  authStatus: AuthStatus;
  /** Timestamp of the last successful video upload preparation. */
  lastPreparedAt?: TimestampMs;
  /** Upload status for the most recent / in-progress upload. */
  uploadStatus: UploadStatus;
  /** Opaque refresh token stored in safeStorage. */
  refreshToken?: string;
  /** Timestamp when the current access token expires. */
  tokenExpiresAt?: TimestampMs;
}

/** A record of a single video upload to a publish target. */
export interface UploadRecord {
  /** Unique upload record identifier. */
  id: UUID;
  /** Reference to the PublishTarget used. */
  targetId: UUID;
  /** Absolute path to the video file being uploaded. */
  videoPath: string;
  /** Video title set on the platform. */
  title: string;
  /** Video description text. */
  description: string;
  /** Tags / hashtags applied to the video. */
  tags: string[];
  /** Current upload lifecycle status. */
  status: UploadStatus;
  /** Upload progress as percentage 0–100. */
  progress: Percentage;
  /** URL to the published video, populated after 'published' status. */
  url?: string;
  /** Copyright assessment result reported by the platform. */
  copyrightStatus: CopyrightStatus;
  /** Platform-specific error code when status is 'failed'. */
  errorCode?: string;
  /** Timestamp when this upload was initiated. */
  createdAt: TimestampMs;
  /** Timestamp when this upload was finalized (success or failure). */
  completedAt?: TimestampMs;
}

// ---------------------------------------------------------------------------
// 11. Project System
// ---------------------------------------------------------------------------

/** A SensVid project record. */
export interface ProjectState {
  /** Unique project identifier. */
  id: UUID;
  /** Human-readable project name. */
  name: string;
  /** Timestamp when the project was first created. */
  createdAt: TimestampMs;
  /** Timestamp when the project was last saved. */
  modifiedAt: TimestampMs;
  /** Absolute path to the project file on disk (.sensvid.json). */
  workspacePath: string;
  /** Freeform description entered by the user. */
  description: string;
  /** Whether this project has unsaved changes. */
  isDirty: boolean;
  /** Sequence version number (increments on save). */
  version: number;
}

// ---------------------------------------------------------------------------
// 12. Workspace State
// ---------------------------------------------------------------------------

/** Parameters used during the initial bootstrap of the application. */
export interface BootstrapState {
  /** Whether first-run onboarding has been completed. */
  onboardingCompleted: boolean;
  /** Whether FFmpeg / FFprobe binaries have been located. */
  ffmpegLocated: boolean;
  /** Absolute path to the FFmpeg binary. */
  ffmpegPath?: string;
  /** Absolute path to the FFprobe binary. */
  ffprobePath?: string;
  /** Current application version string. */
  appVersion: string;
  /** Timestamp of the last bootstrap run. */
  lastBootAt: TimestampMs;
}

/** UI-specific configuration held at workspace scope. */
export interface UIConfig {
  /** Font size in pixels for the workspace UI. */
  fontSize: number;
  /** Active color theme key. */
  theme: string;
  /** Whether the timeline ruler is scrolled to follow playback. */
  timelineFollowPlayhead: boolean;
  /** Default preview quality when opening a project. */
  previewQuality: 'full' | 'half' | 'quarter';
  /** Waveform display mode: "none", "full", "half". */
  waveformMode: 'none' | 'full' | 'half';
  /** Language code for the UI, e.g. "en-US". */
  language: string;
}

/** Top-level workspace state — the single root of the renderer store. */
export interface WorkspaceState {
  /** Active project metadata. */
  project: ProjectState;
  /** Boot-time configuration and binary locations. */
  bootstrap: BootstrapState;
  /** UI-level preferences. */
  ui: UIConfig;
  /** All media assets in the project bin. */
  assets: MediaAsset[];
  /** Timeline tracks and playhead state. */
  timeline: TimelineState;
  /** Preview canvas state. */
  preview: PreviewState;
  /** Inspector panel state bound to the active clip. */
  inspector: InspectorState;
  /** Active agent pipeline stages. */
  agentStages: AgentStage[];
  /** History of agent commands. */
  agentCommands: AgentCommand[];
  /** Aggregated log entries from all agent runs. */
  agentLogs: AgentLogEntry[];
  /** Installed extensions and their runtime state. */
  extensions: ExtensionState[];
  /** Registered skill manifests and their run history. */
  skills: SkillManifest[];
  /** Completed and in-progress skill runs. */
  skillRuns: SkillRun[];
  /** Export queue state. */
  exportQueue: ExportQueueState;
  /** Configured publish targets. */
  publishTargets: PublishTarget[];
  /** Upload history records. */
  uploadRecords: UploadRecord[];
  /** AI provider configuration vault. */
  providerVault: ProviderVault;
}

// ---------------------------------------------------------------------------
// 13. UI Shell
// ---------------------------------------------------------------------------

/** Platform discriminator for Electron's process.platform. */
export type PlatformOS = 'win32' | 'darwin' | 'linux';

/** Version triple for the runtime environment. */
export interface RuntimeVersions {
  /** Node.js version string, e.g. "20.11.0". */
  node: string;
  /** Electron version string, e.g. "29.1.0". */
  electron: string;
  /** Chromium version string, e.g. "122.0.6261.57". */
  chrome: string;
}

/** Key identifying an activity in the sidebar (like VSCode's activity bar). */
export type ActivityType =
  | 'media-bin'
  | 'timeline'
  | 'agent'
  | 'extensions'
  | 'skills'
  | 'export'
  | 'publish'
  | 'settings';

/** Describes a tab in a panel area. */
export interface TabInfo {
  /** Unique tab identifier. */
  id: UUID;
  /** Tab label shown in the header. */
  label: string;
  /** Activity this tab belongs to. */
  activity: ActivityType;
  /** Whether this tab is the currently selected one. */
  isActive: boolean;
  /** Whether the tab content is pinned (persists across sessions). */
  isPinned: boolean;
}

/** Top-level shell state for the renderer window. */
export interface ShellState {
  /** Operating system identifier. */
  platform: PlatformOS;
  /** Runtime version triple. */
  versions: RuntimeVersions;
  /** Currently active sidebar activity. */
  activeActivity: ActivityType;
  /** ID of the currently active tab, or null if no tabs open. */
  activeTabId: UUID | null;
  /** ID of the currently visible sidebar panel. */
  activeSidebar: ActivityType | null;
  /** All open tabs across panels. */
  tabs: TabInfo[];
  /** Whether the sidebar is visible. */
  sidebarVisible: boolean;
  /** Whether the bottom panel is visible. */
  panelVisible: boolean;
  /** Whether the app is in fullscreen mode. */
  fullscreen: boolean;
}

// ---------------------------------------------------------------------------
// 14. IPC Payloads
// ---------------------------------------------------------------------------

// -- FFmpeg Channels --

/** Payload for ffmpeg:probe — requests media file metadata. */
export interface FFmpegProbePayload {
  /** Absolute path to the media file to analyze. */
  filePath: string;
  /** Whether to include stream-level detail in the response. */
  showStreams: boolean;
}

/** Payload for ffmpeg:probe-response — returns extracted metadata. */
export interface FFmpegProbeResponsePayload {
  /** The resolved asset metadata. */
  metadata: AssetMetadata;
  /** Raw FFprobe JSON for advanced consumers. */
  rawJson: Record<string, unknown>;
}

/** Payload for ffmpeg:render — starts a render job. */
export interface FFmpegRenderPayload {
  /** The render job to start. */
  job: RenderJob;
  /** The render preset configuration. */
  preset: RenderPreset;
  /** Timeline sequence state to render. */
  timeline: TimelineState;
  /** Asset lookup map keyed by asset ID. */
  assets: Record<UUID, MediaAsset>;
}

/** Payload for ffmpeg:render-progress — emitted during rendering. */
export interface FFmpegRenderProgressPayload {
  /** Job identifier. */
  jobId: UUID;
  /** Progress percentage 0–100. */
  progress: Percentage;
  /** Current render speed in frames per second. */
  fps: number;
  /** Estimated remaining time in seconds. */
  eta: DurationSecs;
  /** The current FFmpeg output frame number. */
  frame: number;
}

/** Payload for ffmpeg:render-complete — emitted on job completion. */
export interface FFmpegRenderCompletePayload {
  /** Job identifier. */
  jobId: UUID;
  /** Absolute path to the rendered output file. */
  outputPath: string;
  /** Final file size in bytes. */
  fileSize: number;
  /** Actual render duration in seconds. */
  duration: DurationSecs;
}

/** Payload for ffmpeg:proxy — generates a proxy file. */
export interface FFmpegProxyPayload {
  /** The asset to generate a proxy for. */
  assetId: UUID;
  /** Absolute source path. */
  sourcePath: string;
  /** Target proxy resolution. */
  targetResolution: { width: number; height: number };
  /** Target proxy codec. */
  codec: string;
}

/** Payload for ffmpeg:thumbnail — extracts a still frame at a given time. */
export interface FFmpegThumbnailPayload {
  /** Asset to extract from. */
  assetId: UUID;
  /** Absolute source path. */
  sourcePath: string;
  /** Time in seconds to capture. */
  time: DurationSecs;
  /** Thumbnail width override (maintains aspect ratio). */
  width?: number;
}

/** Payload for ffmpeg:thumbnail-response — returns base64-encoded thumbnail. */
export interface FFmpegThumbnailResponsePayload {
  /** Asset this thumbnail belongs to. */
  assetId: UUID;
  /** Base64-encoded PNG data. */
  dataUrl: string;
}

// -- Project Channels --

/** Payload for project:save — persists workspace to disk. */
export interface ProjectSavePayload {
  /** Full workspace state to serialize. */
  workspace: WorkspaceState;
  /** Absolute destination path for the .sensvid.json file. */
  filePath: string;
}

/** Payload for project:save-response — confirm save result. */
export interface ProjectSaveResponsePayload {
  /** Whether the save succeeded. */
  success: boolean;
  /** Absolute path that was written. */
  filePath: string;
  /** Error message if success is false. */
  error?: string;
}

/** Payload for project:load — reads a workspace from disk. */
export interface ProjectLoadPayload {
  /** Absolute path to the .sensvid.json file to open. */
  filePath: string;
}

/** Payload for project:load-response — returns deserialized workspace. */
export interface ProjectLoadResponsePayload {
  /** The loaded workspace state. */
  workspace: WorkspaceState;
  /** Whether the load succeeded. */
  success: boolean;
  /** Error message if success is false. */
  error?: string;
}

// -- Agent Channels --

/** Payload for agent:execute — runs an agent command pipeline. */
export interface AgentExecutePayload {
  /** The full agent command to execute. */
  command: AgentCommand;
  /** Provider ID to use for LLM calls. */
  providerId: UUID;
  /** Model identifier override (falls back to provider default). */
  model?: string;
}

/** Payload for agent:stage-update — emitted when a stage changes status. */
export interface AgentStageUpdatePayload {
  /** The command this stage belongs to. */
  commandId: UUID;
  /** The stage that was updated. */
  stage: AgentStage;
}

/** Payload for agent:log — emitted for each log entry during execution. */
export interface AgentLogPayload {
  /** The command this log belongs to. */
  commandId: UUID;
  /** The log entry. */
  entry: AgentLogEntry;
}

/** Payload for agent:confirm — user confirms or rejects an agent plan. */
export interface AgentConfirmPayload {
  /** The command to confirm or reject. */
  commandId: UUID;
  /** True if the user approved, false if rejected. */
  approved: boolean;
}

// -- Dialog / Filesystem Channels --

/** Payload for dialog:open-file — opens a native file picker. */
export interface DialogOpenFilePayload {
  /** Allowed file extensions, e.g. ["mp4", "mov", "mp3", "wav"]. */
  filters: Array<{ name: string; extensions: string[] }>;
  /** Whether to allow multi-select. */
  multiSelections: boolean;
}

/** Payload for dialog:open-file-response — returns selected paths. */
export interface DialogOpenFileResponsePayload {
  /** Absolute paths of the selected files. */
  filePaths: string[];
  /** Whether the user cancelled the dialog. */
  cancelled: boolean;
}

/** Payload for fs:read-file — reads a binary file from disk. */
export interface FsReadFilePayload {
  /** Absolute path to the file. */
  filePath: string;
  /** Desired encoding, or undefined for Buffer. */
  encoding?: BufferEncoding;
}

/** Payload for fs:read-file-response — returns file contents. */
export interface FsReadFileResponsePayload {
  /** File contents as a base64 string if binary, or utf-8 text. */
  data: string;
  /** Encoding used for the response. */
  encoding: string;
}

// -- Window Channels --

/** Payload for window:set-title — updates the renderer window title. */
export interface WindowSetTitlePayload {
  /** New window title string. */
  title: string;
}

/** Payload for window:open-inspector — opens devtools in the renderer. */
export interface WindowOpenInspectorPayload {
  /** Which DevTools mode to open. */
  mode: 'detach' | 'right' | 'bottom' | 'undocked';
}

// ---------------------------------------------------------------------------
// 15. IPC Channel Name Constants
// ---------------------------------------------------------------------------

/** Discriminated union of all IPC channel names for type-safe channel usage. */
export type IPCChannel =
  // FFmpeg
  | 'ffmpeg:probe'
  | 'ffmpeg:probe-response'
  | 'ffmpeg:render'
  | 'ffmpeg:render-progress'
  | 'ffmpeg:render-complete'
  | 'ffmpeg:proxy'
  | 'ffmpeg:thumbnail'
  | 'ffmpeg:thumbnail-response'
  // Project
  | 'project:save'
  | 'project:save-response'
  | 'project:load'
  | 'project:load-response'
  // Agent
  | 'agent:execute'
  | 'agent:stage-update'
  | 'agent:log'
  | 'agent:confirm'
  // Dialog
  | 'dialog:open-file'
  | 'dialog:open-file-response'
  // Filesystem
  | 'fs:read-file'
  | 'fs:read-file-response'
  // Window
  | 'window:set-title'
  | 'window:open-inspector';
