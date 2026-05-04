function appendLog(state, level, title, detail) {
  state.logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    level,
    title,
    detail,
  });
  state.logs = state.logs.slice(0, 24);
}

function updateWorkflow(state, stageId, status, detail) {
  state.workflow = state.workflow.map((item) => {
    if (item.id !== stageId) {
      if (status === 'running' && item.status === 'running') {
        return { ...item, status: 'done' };
      }
      return item;
    }
    return { ...item, status, detail: detail || item.detail };
  });
}

function createAutomationEngine(store, client) {
  let running = false;

  async function run() {
    const state = store.getState();
    const selectedAsset = state.assets.find((asset) => asset.id === state.ui.selectedAssetId);
    const hasMedia = selectedAsset && selectedAsset.path;

    if (!hasMedia) {
      store.setState((s) => {
        appendLog(s, 'INFO', 'Automation', 'No media selected. Import a file to run analysis.');
        s.shell.status = 'Import media to begin analysis';
        return s;
      });
      return;
    }

    if (running) return;
    running = true;

    const filePath = selectedAsset.path;

    const advance = (stageId, status, detail, previewHeadline) => {
      store.setState((s) => {
        updateWorkflow(s, stageId, status, detail);
        s.preview.headline = previewHeadline || s.preview.headline;
        s.shell.status = detail;
        appendLog(s, 'AGENT', s.workflow.find((w) => w.id === stageId)?.owner || 'Agent', detail);
        return s;
      });
    };

    try {
      // Ingest & Proxy
      advance('ingest', 'running', 'Probing media metadata and building proxy map.', 'Preparing media for analysis pipeline.');

      // Scene Analysis (real FFmpeg)
      advance('analysis', 'running', `Running scene detection on ${selectedAsset.name}...`, 'Analyzing visual cuts and scene transitions.');
      const scenes = await client.analyzeScenes(filePath);

      store.setState((s) => {
        s.analysis = { scenes, sceneCount: scenes.length };
        const lastScene = scenes[scenes.length - 1];
        if (lastScene) {
          const totalDurationSec = lastScene.time;
          s.preview.totalFrames = Math.round(totalDurationSec * s.preview.fps) || s.preview.totalFrames;
        }
        return s;
      });

      advance('analysis', 'done', `Detected ${scenes.length} scene cuts.`, 'Scene analysis complete. Building rough cut from detected segments.');

      // Audio Analysis (real FFmpeg)
      advance('assembly', 'running', 'Running loudness and silence analysis...', 'Evaluating audio profile for dialogue and dead air.');
      const [loudness, silenceSegments] = await Promise.all([
        client.analyzeLoudness(filePath),
        client.detectSilence(filePath),
      ]);

      store.setState((s) => {
        s.analysis.loudness = loudness;
        s.analysis.silenceSegments = silenceSegments;
        return s;
      });

      // Build timeline clips from scene cuts
      const clips = scenes.map((scene, index) => {
        const nextTime = scenes[index + 1] ? scenes[index + 1].time : (selectedAsset.durationSec || scene.time + 5);
        const width = Math.max(72, Math.round((nextTime - scene.time) * 16));
        return {
          id: `clip-auto-${Date.now()}-${index}`,
          name: index === 0 ? `${selectedAsset.name} / Hook` : `${selectedAsset.name} / Cut ${index + 1}`,
          left: Math.round(scene.time * 16),
          width,
          kind: 'video',
          meta: `Scene score ${(scene.score || 0).toFixed(2)}`,
        };
      });

      store.setState((s) => {
        s.timeline.tracks = s.timeline.tracks.map((track) => {
          if (track.id === 'track-v1') {
            return { ...track, clips };
          }
          return track;
        });
        s.ui.selectedClipId = clips[0]?.id || null;
        return s;
      });

      advance('assembly', 'done', `Assembled ${clips.length} clips on primary track.`, 'Rough cut assembled from detected scenes.');

      // Captions (honest placeholder)
      advance('captions', 'running', 'Caption timing requires speech-to-text model.', 'Waiting for speech-to-text provider to generate caption segments.');
      // No real caption generation yet — stays running until provider added
      store.setState((s) => {
        updateWorkflow(s, 'captions', 'needs-attention', 'Speech-to-text model not configured. Add an AI provider in Settings to enable captions.');
        return s;
      });

      // Finish (honest placeholder)
      advance('finish', 'running', 'Color grade and audio finish require manual LUT and compressor settings.', 'Apply LUTs and audio filters via the Inspector panel.');
      store.setState((s) => {
        updateWorkflow(s, 'finish', 'needs-attention', 'Finish pass pending manual review. Loudness analysis available in Inspector.');
        return s;
      });

      // Publish (honest)
      advance('publish', 'running', 'Preparing export presets and checking publish targets.', 'Review connected channels before final export queue.');
      store.setState((s) => {
        s.channels = s.channels.map((channel) => ({
          ...channel,
          status: channel.connected ? 'Ready for export' : 'Auth handoff needed',
        }));
        updateWorkflow(s, 'publish', 'done', 'Export presets staged. Queue render to generate deliverables.');
        s.preview.frameLabel = 'ANALYSIS / READY';
        s.preview.activeMode = 'Edit review';
        s.shell.status = 'Autonomous analysis complete — edit review required';
        appendLog(s, 'INFO', 'Pipeline Complete', 'Scene and audio analysis finished. Captions and finish pass need AI provider or manual input.');
        return s;
      });
    } catch (error) {
      store.setState((s) => {
        const msg = error instanceof Error ? error.message : String(error);
        appendLog(s, 'ERROR', 'Automation Failed', msg);
        s.shell.status = 'Automation error — see Agent Feed';
        return s;
      });
    } finally {
      running = false;
    }
  }

  return { run };
}

module.exports = { createAutomationEngine };
