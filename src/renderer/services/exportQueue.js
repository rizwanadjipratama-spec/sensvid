function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createExportQueue(store, client) {
  let running = false;

  async function enqueue(jobInput) {
    const jobId = `job-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
    const job = {
      id: jobId,
      sequenceName: jobInput.sequenceName,
      preset: jobInput.preset,
      target: jobInput.target,
      inputPath: jobInput.inputPath || '',
      outputPath: jobInput.outputPath || '',
      filters: jobInput.filters || '',
      status: 'queued',
      progress: 0,
      summary: 'Queued for render.',
    };

    store.setState((state) => {
      state.exportQueue.jobs.unshift(job);
      state.shell.status = `Queued render: ${job.preset}`;
      state.logs.unshift({
        id: `log-export-queue-${jobId}`,
        level: 'INFO',
        title: 'Render Queued',
        detail: `${job.sequenceName} -> ${job.preset}`,
      });
      return state;
    });

    processQueue();
    return jobId;
  }

  async function processQueue() {
    if (running) return;

    const state = store.getState();
    const nextJob = state.exportQueue.jobs.find((job) => job.status === 'queued');
    if (!nextJob) return;

    running = true;
    updateJob(nextJob.id, {
      status: 'running',
      progress: 6,
      summary: 'Initializing render worker.',
    });
    setActive(nextJob.id);

    try {
      for (const progress of [16, 31, 48, 66, 82, 94]) {
        await sleep(280);
        updateJob(nextJob.id, {
          progress,
          summary: progress < 50 ? 'Building sequence package.' : 'Encoding output variant.',
        });
      }

      if (nextJob.inputPath) {
        await client.renderMedia({
          input: nextJob.inputPath,
          output: nextJob.outputPath,
          filters: nextJob.filters,
        });
      } else {
        await sleep(300);
      }

      updateJob(nextJob.id, {
        status: 'completed',
        progress: 100,
        summary: 'Render completed successfully.',
      });

      store.setState((current) => {
        current.exportQueue.lastOutputPath = nextJob.outputPath;
        current.logs.unshift({
          id: `log-export-done-${nextJob.id}`,
          level: 'INFO',
          title: 'Render Completed',
          detail: `${nextJob.preset} ready at ${nextJob.outputPath}.`,
        });
        current.shell.status = `Render complete: ${nextJob.preset}`;
        return current;
      });
    } catch (error) {
      updateJob(nextJob.id, {
        status: 'failed',
        summary: error instanceof Error ? error.message : 'Render worker failed.',
      });

      store.setState((current) => {
        current.logs.unshift({
          id: `log-export-failed-${nextJob.id}`,
          level: 'WARN',
          title: 'Render Failed',
          detail: `${nextJob.preset} failed during export.`,
        });
        current.shell.status = `Render failed: ${nextJob.preset}`;
        return current;
      });
    } finally {
      clearActive();
      running = false;
      processQueue();
    }
  }

  function updateJob(jobId, patch) {
    store.setState((state) => {
      state.exportQueue.jobs = state.exportQueue.jobs.map((job) =>
        job.id === jobId ? { ...job, ...patch } : job
      );
      return state;
    });
  }

  function setActive(jobId) {
    store.setState((state) => {
      state.exportQueue.activeJobId = jobId;
      return state;
    });
  }

  function clearActive() {
    store.setState((state) => {
      state.exportQueue.activeJobId = null;
      return state;
    });
  }

  return { enqueue };
}

module.exports = { createExportQueue };
