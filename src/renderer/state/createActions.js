const { secondsToClock, normalizeFrameRate, getVideoStream, getAudioStream } = require('../utils/formatMedia');
const { findClipLocation } = require('../selectors/findClipLocation');
const { TIMELINE } = require('../constants/timeline');

function deriveTypeFromPath(filePath) {
  const lower = filePath.toLowerCase();
  if (/\.(mp4|mov|mkv|webm)$/.test(lower)) return 'video';
  if (/\.(wav|mp3|aac)$/.test(lower)) return 'audio';
  return 'image';
}

function basename(filePath) {
  return filePath.split(/[\\/]/).pop() || filePath;
}

function resolveResolution(type, metadata) {
  if (!metadata) return type === 'audio' ? '48kHz' : 'Imported';
  const videoStream = getVideoStream(metadata);
  const audioStream = getAudioStream(metadata);

  if (videoStream) return `${videoStream.width || '?'}x${videoStream.height || '?'}`;
  if (audioStream?.sample_rate) return `${audioStream.sample_rate}Hz`;
  return 'Imported';
}

function resolveCodec(metadata) {
  const videoStream = getVideoStream(metadata);
  const audioStream = getAudioStream(metadata);
  return videoStream?.codec_name || audioStream?.codec_name || '--';
}

function pushLog(state, level, title, detail) {
  state.logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    level,
    title,
    detail,
  });
}

function getOrderedClips(state) {
  return state.timeline.tracks.flatMap((track) =>
    track.clips.map((clip) => ({ ...clip, trackId: track.id }))
  ).sort((a, b) => a.left - b.left);
}

function joinPath(a, b) {
  const sep = a.includes('\\') ? '\\' : '/';
  return a.replace(/[\\/]+$/, '') + sep + b.replace(/^[\\/]+/, '');
}

function buildOutputPath(exportsDir, inputPath, suffix) {
  const ts = Date.now();
  const safeSuffix = suffix.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!exportsDir) {
    return `sensvid-export-${safeSuffix}-${ts}.mp4`;
  }
  if (!inputPath) {
    return joinPath(exportsDir, `sensvid-export-${safeSuffix}-${ts}.mp4`);
  }
  const base = inputPath.split(/[\\/]/).pop() || 'export';
  return joinPath(exportsDir, base.replace(/(\.[^.]+)?$/, `.${safeSuffix}.mp4`));
}

function createActions(store, client, automation, exportQueue, publishPrep) {
  return {
    async bootstrap() {
      const [bootstrap, paths] = await Promise.all([
        client.getBootstrap(),
        client.getUserDataPath(),
      ]);
      store.setState((state) => {
        state.bootstrap = bootstrap;
        state.exportsDir = paths.exportsDir || '';
        state.shell.status = 'Workspace ready';
        return state;
      });

      setTimeout(() => {
        automation.run();
      }, 320);
    },

    selectActivity(activityId) {
      store.setState((state) => {
        state.ui.activity = activityId;
        return state;
      });
    },

    selectTab(tabId) {
      store.setState((state) => {
        state.ui.activeTab = tabId;
        return state;
      });
    },

    selectAsset(assetId) {
      store.setState((state) => {
        state.ui.selectedAssetId = assetId;
        return state;
      });
    },

    selectClip(clipId) {
      store.setState((state) => {
        state.ui.selectedClipId = clipId;
        const location = findClipLocation(state, clipId);
        if (location) {
          state.timeline.playheadLeft = location.clip.left;
          state.preview.frameLabel = `EDIT / ${location.clip.name}`;
          state.preview.currentFrame = Math.round((location.clip.left / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        }
        return state;
      });
    },

    previewClipTransform(clipId, patch) {
      store.setState((state) => {
        const location = findClipLocation(state, clipId);
        if (!location) return state;

        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== location.trackId) return track;

          return {
            ...track,
            clips: track.clips.map((clip) => clip.id === clipId ? { ...clip, ...patch } : clip),
          };
        });

        state.timeline.playheadLeft = patch.left;
        state.preview.currentFrame = Math.round((patch.left / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        return state;
      });
    },

    commitClipTransform(clipId, patch, detail) {
      store.setState((state) => {
        const location = findClipLocation(state, clipId);
        if (!location) return state;

        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== location.trackId) return track;

          return {
            ...track,
            clips: track.clips.map((clip) => clip.id === clipId ? { ...clip, ...patch } : clip),
          };
        });

        state.timeline.playheadLeft = patch.left;
        state.ui.selectedClipId = clipId;
        state.preview.currentFrame = Math.round((patch.left / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        pushLog(state, 'EDIT', 'Timeline Updated', `${detail}: ${location.clip.name}`);
        state.shell.status = detail;
        return state;
      });
    },

    splitSelectedClip() {
      store.setState((state) => {
        const clipId = state.ui.selectedClipId;
        const location = findClipLocation(state, clipId);
        if (!location) return state;

        const { clip } = location;
        if (clip.width < TIMELINE.MIN_CLIP_WIDTH) return state;

        const relativeSplit = state.timeline.playheadLeft - clip.left;
        const safeSplit = Math.max(
          TIMELINE.MIN_CLIP_WIDTH / 2,
          Math.min(clip.width - TIMELINE.MIN_CLIP_WIDTH / 2, relativeSplit)
        );

        const leftWidth = Math.round(safeSplit);
        const rightWidth = clip.width - leftWidth;
        const rightClip = {
          ...clip,
          id: `${clip.id}-split-${Date.now()}`,
          left: clip.left + leftWidth,
          width: rightWidth,
          name: `${clip.name} / B`,
          meta: `${clip.meta} / split`,
        };
        const leftClip = {
          ...clip,
          width: leftWidth,
          name: `${clip.name} / A`,
        };

        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== location.trackId) return track;

          return {
            ...track,
            clips: track.clips.flatMap((item, index) => {
              if (index !== location.clipIndex) return [item];
              return [leftClip, rightClip];
            }),
          };
        });

        state.ui.selectedClipId = rightClip.id;
        state.timeline.playheadLeft = rightClip.left;
        state.preview.frameLabel = `SPLIT / ${rightClip.name}`;
        state.preview.currentFrame = Math.round((rightClip.left / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        pushLog(state, 'EDIT', 'Clip Split', `Created two timeline segments from ${clip.name}.`);
        state.shell.status = 'Clip split on timeline';
        return state;
      });
    },

    setPlayhead(left) {
      store.setState((state) => {
        state.timeline.playheadLeft = Math.max(0, left);
        state.preview.currentFrame = Math.round((state.timeline.playheadLeft / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        return state;
      });
    },

    syncPlayheadFromPreview(currentTime, duration) {
      store.setState((state) => {
        state.timeline.playheadLeft = Math.round(currentTime * TIMELINE.PIXELS_PER_SECOND);
        state.preview.currentFrame = Math.round(currentTime * state.preview.fps);
        if (duration > 0) {
          state.preview.totalFrames = Math.max(state.preview.totalFrames, Math.round(duration * state.preview.fps));
        }
        return state;
      });
    },

    selectPrompt(promptId) {
      store.setState((state) => {
        state.ui.selectedPromptId = promptId;
        const selectedPrompt = state.prompts.find((prompt) => prompt.id === promptId);
        if (selectedPrompt) {
          state.command.draft = selectedPrompt.body;
        }
        return state;
      });
    },

    setCommandDraft(value) {
      store.setState((state) => {
        state.command.draft = value;
        return state;
      });
    },

    pushCommandHistory(entry) {
      store.setState((state) => {
        state.command.history.unshift({
          id: `cmd-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
          ...entry,
        });
        state.command.history = state.command.history.slice(0, 10);
        return state;
      });
    },

    startCommandExecution(source, steps) {
      store.setState((state) => {
        state.command.execution = {
          status: 'running',
          source,
          summary: 'Executing multi-step command plan.',
          steps: steps.map((step, index) => ({
            id: `step-${Date.now()}-${index}`,
            label: step.label,
            status: 'queued',
            summary: 'Queued',
          })),
        };
        state.shell.status = 'Command plan running';
        pushLog(state, 'AGENT', 'Command Plan Started', source);
        return state;
      });
    },

    updateCommandExecutionStep(index, patch) {
      store.setState((state) => {
        const execution = state.command.execution;
        if (!execution?.steps?.[index]) return state;

        execution.steps = execution.steps.map((step, stepIndex) =>
          stepIndex === index ? { ...step, ...patch } : step
        );
        state.command.execution = {
          ...execution,
          summary: patch.summary || execution.summary,
        };
        return state;
      });
    },

    finishCommandExecution(status, summary) {
      store.setState((state) => {
        state.command.execution = {
          ...state.command.execution,
          status,
          summary,
        };
        state.shell.status = summary;
        pushLog(state, status === 'done' ? 'INFO' : 'WARN', 'Command Plan Finished', summary);
        return state;
      });
    },

    async importMedia() {
      const paths = await client.openMediaDialog();
      if (!paths.length) return;

      const importedAssets = await Promise.all(paths.map(async (filePath, index) => {
        const type = deriveTypeFromPath(filePath);
        let metadata = null;

        if (type === 'video' || type === 'audio') {
          try {
            metadata = await client.probeMedia(filePath);
          } catch (error) {
            metadata = null;
          }
        }

        const durationSec = metadata?.format?.duration ? Number(metadata.format.duration) : 0;
        const duration = durationSec > 0 ? secondsToClock(durationSec) : (type === 'image' ? '--' : 'Imported');
        const fps = normalizeFrameRate(getVideoStream(metadata)?.avg_frame_rate);
        const assetId = `asset-import-${Date.now()}-${index}`;
        const name = basename(filePath);

        return {
          id: assetId,
          name,
          path: filePath,
          type,
          duration,
          durationSec,
          resolution: resolveResolution(type, metadata),
          fps,
          codec: resolveCodec(metadata),
          source: 'Imported',
          status: metadata ? 'ready' : 'idle',
        };
      }));

      store.setState((state) => {
        importedAssets.reverse().forEach((asset) => {
          state.assets.unshift(asset);
        });

        if (importedAssets[0]) {
          state.ui.selectedAssetId = importedAssets[0].id;
          state.preview.sequenceName = importedAssets[0].name;
          state.preview.frameLabel = 'IMPORTED / READY';
          state.preview.headline = `Preview is now bound to ${importedAssets[0].name}.`;
          state.preview.subtitle = 'Imported media is available in the center stage so you can inspect what the AI will edit next.';
          if (importedAssets[0].fps !== '--') {
            state.preview.fps = Math.round(Number(importedAssets[0].fps)) || state.preview.fps;
          }
        }

        state.logs.unshift({
          id: `log-import-${Date.now()}`,
          level: 'INFO',
          title: 'Media Imported',
          detail: `${paths.length} asset(s) added to the workspace and metadata probe attempted.`,
        });

        state.shell.status = `${paths.length} asset(s) imported`;
        return state;
      });
    },

    rerunAutomation() {
      automation.run();
    },

    queueConnectedChannels() {
      store.setState((state) => {
        state.channels = state.channels.map((channel) => ({
          ...channel,
          status: channel.connected ? 'Queued for upload' : 'Manual auth handoff needed',
        }));
        state.publish.targets = state.publish.targets.map((target) => ({
          ...target,
          note: target.auth === 'connected'
            ? 'Target queued for autonomous upload after render completion.'
            : 'Waiting for browser handoff before final upload queue.',
        }));
        pushLog(state, 'AGENT', 'Distribution Queue Updated', 'Connected channels queued and handoff-only targets marked.');
        return state;
      });
    },

    selectPublishTarget(targetId) {
      store.setState((state) => {
        state.publish.selectedTargetId = targetId;
        return state;
      });
    },

    async preparePublishTarget(targetId) {
      store.setState((state) => {
        state.shell.status = `Preparing publish target: ${targetId}`;
        return state;
      });

      const result = await publishPrep.prepareTarget(targetId);
      store.setState((state) => {
        pushLog(state, 'AGENT', 'Publish Target Prepared', `${targetId}: ${result.summary}`);
        state.shell.status = result.summary;
        return state;
      });
    },

    async connectPublishTarget(targetId) {
      store.setState((state) => {
        state.shell.status = `Starting auth handoff: ${targetId}`;
        return state;
      });

      const result = await publishPrep.connectTarget(targetId);
      store.setState((state) => {
        pushLog(state, 'AGENT', 'Publish Handoff Started', `${targetId}: ${result.summary}`);
        state.shell.status = result.summary;
        return state;
      });
    },

    async queueSequenceBundle() {
      const state = store.getState();
      const selectedAsset = state.assets.find((asset) => asset.id === state.ui.selectedAssetId);
      const connectedTargets = state.channels.filter((channel) => channel.connected);

      if (!connectedTargets.length) return;

      for (const channel of connectedTargets) {
        const isVertical = channel.target.includes('9:16');
        await exportQueue.enqueue({
          sequenceName: state.preview.sequenceName,
          preset: isVertical ? `${channel.name} Vertical` : `${channel.name} Master`,
          target: channel.id,
          inputPath: selectedAsset?.path || '',
          outputPath: buildOutputPath(state.exportsDir, selectedAsset?.path, `${channel.id}-${isVertical ? 'vertical' : 'master'}`),
          filters: '',
        });
      }

      store.setState((current) => {
        current.publish.targets = current.publish.targets.map((target) => ({
          ...target,
          note: target.auth === 'connected'
            ? 'Render variant queued and waiting for export completion.'
            : target.note,
        }));
        return current;
      });
    },

    selectAdjacentClip(direction) {
      store.setState((state) => {
        const ordered = getOrderedClips(state);
        const currentIndex = ordered.findIndex((clip) => clip.id === state.ui.selectedClipId);
        if (currentIndex < 0) return state;
        const nextIndex = Math.max(0, Math.min(ordered.length - 1, currentIndex + direction));
        const next = ordered[nextIndex];
        state.ui.selectedClipId = next.id;
        state.timeline.playheadLeft = next.left;
        state.preview.frameLabel = `EDIT / ${next.name}`;
        state.preview.currentFrame = Math.round((next.left / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        return state;
      });
    },

    seekPlayheadSeconds(seconds) {
      store.setState((state) => {
        state.timeline.playheadLeft = Math.round(seconds * TIMELINE.PIXELS_PER_SECOND);
        state.preview.currentFrame = Math.round(seconds * state.preview.fps);
        state.preview.frameLabel = `SEEK / ${seconds.toFixed(2)}s`;
        return state;
      });
    },

    nudgeSelectedClip(seconds) {
      store.setState((state) => {
        const location = findClipLocation(state, state.ui.selectedClipId);
        if (!location) return state;
        const delta = Math.round(seconds * TIMELINE.PIXELS_PER_SECOND);
        const nextLeft = Math.max(0, location.clip.left + delta);
        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== location.trackId) return track;
          return {
            ...track,
            clips: track.clips.map((clip) => clip.id === location.clip.id ? { ...clip, left: nextLeft } : clip),
          };
        });
        state.timeline.playheadLeft = nextLeft;
        state.preview.currentFrame = Math.round((nextLeft / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        pushLog(state, 'EDIT', 'Clip Nudged', `${location.clip.name} moved to ${nextLeft}px.`);
        return state;
      });
    },

    nudgeSelectedClipEdge(edge, seconds) {
      store.setState((state) => {
        const location = findClipLocation(state, state.ui.selectedClipId);
        if (!location) return state;
        const delta = Math.round(seconds * TIMELINE.PIXELS_PER_SECOND);
        let nextLeft = location.clip.left;
        let nextWidth = location.clip.width;

        if (edge === 'left') {
          nextLeft = Math.max(0, location.clip.left + delta);
          nextWidth = Math.max(TIMELINE.MIN_CLIP_WIDTH, location.clip.width - delta);
        } else {
          nextWidth = Math.max(TIMELINE.MIN_CLIP_WIDTH, location.clip.width + delta);
        }

        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== location.trackId) return track;
          return {
            ...track,
            clips: track.clips.map((clip) => clip.id === location.clip.id ? { ...clip, left: nextLeft, width: nextWidth } : clip),
          };
        });
        state.timeline.playheadLeft = nextLeft;
        state.preview.currentFrame = Math.round((nextLeft / TIMELINE.PIXELS_PER_SECOND) * state.preview.fps);
        pushLog(state, 'EDIT', 'Clip Edge Nudged', `${location.clip.name} ${edge} edge adjusted.`);
        return state;
      });
    },

    applyVerticalPreset() {
      store.setState((state) => {
        state.preview.aspect = '9:16';
        state.preview.activeMode = 'Vertical packaging';
        state.preview.headline = 'Vertical preset applied for Shorts, TikTok, and Reels delivery.';
        state.channels = state.channels.map((channel) => ({
          ...channel,
          target: channel.connected ? '9:16 Vertical' : channel.target,
        }));
        pushLog(state, 'AGENT', 'Vertical Preset', 'Workspace reframed for vertical-first delivery.');
        return state;
      });
    },

    insertCaptionClip() {
      store.setState((state) => {
        const graphicsTrackId = 'track-v3';
        const newClip = {
          id: `clip-caption-${Date.now()}`,
          name: 'captions.auto',
          left: state.timeline.playheadLeft,
          width: 180,
          kind: 'video',
          meta: 'AI caption block / generated',
        };

        state.timeline.tracks = state.timeline.tracks.map((track) => {
          if (track.id !== graphicsTrackId) return track;
          return { ...track, clips: [...track.clips, newClip] };
        });
        state.ui.selectedClipId = newClip.id;
        pushLog(state, 'AGENT', 'Caption Layer Added', 'Generated caption segment inserted on V3.');
        return state;
      });
    },

    async renderCurrent() {
      const state = store.getState();
      const selectedAsset = state.assets.find((asset) => asset.id === state.ui.selectedAssetId);

      store.setState((state) => {
        state.shell.status = 'Render request sent';
        state.logs.unshift({
          id: `log-render-${Date.now()}`,
          level: 'INFO',
          title: 'Render Requested',
          detail: selectedAsset?.path
            ? `Renderer bridge invoked for ${selectedAsset.name}.`
            : 'Renderer bridge invoked but no imported media is selected yet.',
        });
        return state;
      });

      await exportQueue.enqueue({
        sequenceName: state.preview.sequenceName,
        preset: state.preview.aspect === '9:16' ? 'Vertical Sequence Export' : 'Sequence Master Export',
        target: state.preview.aspect === '9:16' ? 'shorts' : 'youtube',
        inputPath: selectedAsset?.type === 'image' ? '' : (selectedAsset?.path || ''),
        outputPath: buildOutputPath(state.exportsDir, selectedAsset?.path, state.preview.aspect === '9:16' ? 'vertical-render' : 'master-render'),
        filters: '',
      });
    },

    quit() {
      client.quit();
    },
  };
}

module.exports = { createActions };
