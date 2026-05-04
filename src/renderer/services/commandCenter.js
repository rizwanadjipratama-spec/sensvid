function parseNumber(text) {
  const match = text.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildPlan(command) {
  const lower = command.toLowerCase();
  const steps = [];

  const push = (id, label, run) => {
    if (!steps.some((step) => step.id === id)) {
      steps.push({ id, label, run });
    }
  };

  if (/\b(import|ingest|load media|bring in)\b/.test(lower)) {
    push('import', 'Import media', async (actions) => {
      await actions.importMedia();
      return 'Import dialog triggered and media intake started.';
    });
  }

  if (/\b(build|assemble|autonomous|rough cut|hero cut|highlight|edit)\b/.test(lower)) {
    push('autonomous', 'Run autonomous assembly', async (actions) => {
      actions.rerunAutomation();
      return 'Autonomous assembly pipeline restarted.';
    });
  }

  if (/\b(caption|subtitles|text overlay)\b/.test(lower)) {
    push('captions', 'Insert caption layer', async (actions) => {
      actions.insertCaptionClip();
      return 'Caption layer inserted on graphics track.';
    });
  }

  if (/\b(vertical|9:16|shorts|tiktok|reels)\b/.test(lower)) {
    push('vertical', 'Apply vertical preset', async (actions) => {
      actions.applyVerticalPreset();
      return 'Vertical packaging preset applied.';
    });
  }

  if (/\b(queue|publish|youtube|upload|distribution)\b/.test(lower)) {
    push('queue', 'Queue connected channels', async (actions) => {
      actions.queueConnectedChannels();
      return 'Connected channels queued for delivery.';
    });
  }

  if (/\b(prepare|readiness|handoff|auth)\b/.test(lower)) {
    push('prepare-targets', 'Prepare publish targets', async (actions) => {
      await actions.preparePublishTarget('youtube');
      await actions.preparePublishTarget('shorts');
      await actions.preparePublishTarget('tiktok');
      await actions.preparePublishTarget('reels');
      return 'Publish targets checked and handoff states updated.';
    });
  }

  if (/\b(render|export)\b/.test(lower)) {
    push('render', 'Render active output', async (actions) => {
      if (/\b16:9\b/.test(lower) && /\b9:16\b/.test(lower)) {
        await actions.queueSequenceBundle();
        return 'Sequence bundle queued for master and vertical outputs.';
      }
      await actions.renderCurrent();
      return 'Render request sent to export queue.';
    });
  }

  return steps;
}

async function runSingleCommand(command, actions, store) {
  const lower = command.toLowerCase();

  if (lower.includes('import')) {
    await actions.importMedia();
    return { ok: true, summary: 'Import dialog triggered.' };
  }

  if (lower.includes('render') || lower.includes('export')) {
    await actions.renderCurrent();
    return { ok: true, summary: 'Render action sent to export bridge.' };
  }

  if (lower.includes('run ai') || lower.includes('rerun') || lower.includes('autonomous')) {
    actions.rerunAutomation();
    return { ok: true, summary: 'Autonomous pipeline restarted.' };
  }

  if (lower.includes('split')) {
    actions.splitSelectedClip();
    return { ok: true, summary: 'Selected clip split at playhead.' };
  }

  if (lower.includes('select next clip')) {
    actions.selectAdjacentClip(1);
    return { ok: true, summary: 'Advanced selection to next clip.' };
  }

  if (lower.includes('select previous clip')) {
    actions.selectAdjacentClip(-1);
    return { ok: true, summary: 'Moved selection to previous clip.' };
  }

  if (lower.includes('playhead')) {
    const seconds = parseNumber(lower);
    if (seconds !== null) {
      actions.seekPlayheadSeconds(seconds);
      return { ok: true, summary: `Playhead moved to ${seconds}s.` };
    }
  }

  if (lower.includes('trim right')) {
    const seconds = parseNumber(lower);
    if (seconds !== null) {
      actions.nudgeSelectedClipEdge('right', seconds);
      return { ok: true, summary: `Extended selected clip end by ${seconds}s.` };
    }
  }

  if (lower.includes('trim left')) {
    const seconds = parseNumber(lower);
    if (seconds !== null) {
      actions.nudgeSelectedClipEdge('left', seconds);
      return { ok: true, summary: `Adjusted selected clip start by ${seconds}s.` };
    }
  }

  if (lower.includes('move clip') || lower.includes('nudge clip')) {
    const seconds = parseNumber(lower);
    if (seconds !== null) {
      const direction = lower.includes('left') ? -1 : 1;
      actions.nudgeSelectedClip(direction * seconds);
      return { ok: true, summary: `Moved selected clip by ${direction * seconds}s.` };
    }
  }

  if (lower.includes('vertical')) {
    actions.applyVerticalPreset();
    return { ok: true, summary: 'Vertical delivery preset applied to preview and channels.' };
  }

  if (lower.includes('captions')) {
    actions.insertCaptionClip();
    return { ok: true, summary: 'Caption layer inserted on graphics track.' };
  }

  if (lower.includes('queue') || lower.includes('publish')) {
    actions.queueConnectedChannels();
    return { ok: true, summary: 'Connected channels queued and handoff targets marked.' };
  }

  if (lower.includes('prepare publish') || lower.includes('prepare targets')) {
    await actions.preparePublishTarget('youtube');
    await actions.preparePublishTarget('shorts');
    await actions.preparePublishTarget('tiktok');
    await actions.preparePublishTarget('reels');
    return { ok: true, summary: 'Publish targets prepared and handoff states refreshed.' };
  }

  if (lower.includes('select asset')) {
    const state = store.getState();
    const target = state.assets.find((asset) => lower.includes(asset.name.toLowerCase()));
    if (target) {
      actions.selectAsset(target.id);
      return { ok: true, summary: `Selected asset ${target.name}.` };
    }
  }

  return {
    ok: false,
    summary: 'Command not recognized yet. Try render, split, playhead 12, move clip right 2, vertical, captions, queue, or rerun autonomous.',
  };
}

function createCommandCenter(store) {
  async function execute(rawCommand, actions) {
    const command = String(rawCommand || '').trim();
    if (!command) return { ok: false, summary: 'Empty command ignored.' };

    const plan = buildPlan(command);
    if (plan.length > 1) {
      actions.startCommandExecution(command, plan);

      for (let index = 0; index < plan.length; index += 1) {
        const step = plan[index];
        actions.updateCommandExecutionStep(index, {
          status: 'running',
          summary: `${step.label} in progress`,
        });

        try {
          const summary = await step.run(actions);
          actions.updateCommandExecutionStep(index, {
            status: 'done',
            summary,
          });
          await sleep(220);
        } catch (error) {
          const summary = error instanceof Error ? error.message : `Step failed: ${step.label}`;
          actions.updateCommandExecutionStep(index, {
            status: 'failed',
            summary,
          });
          actions.finishCommandExecution('failed', summary);
          return { ok: false, summary };
        }
      }

      const summary = `Executed ${plan.length} coordinated steps from one prompt.`;
      actions.finishCommandExecution('done', summary);
      return { ok: true, summary };
    }

    return runSingleCommand(command, actions, store);
  }

  return { execute };
}

module.exports = { createCommandCenter };
