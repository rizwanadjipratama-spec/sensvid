import { BrowserAgent } from './BrowserAgent';
import { VisionHandler } from './VisionHandler';

export interface AutomationPlan {
  summary: string;
  stages: Array<{ id: string; label: string; owner: string }>;
}

export class Orchestrator {
  constructor(
    private vision: VisionHandler,
    private browserAgent: BrowserAgent,
  ) {}

  async planFromAsset(filePath: string): Promise<AutomationPlan> {
    const report = await this.vision.analyzeVibe(filePath);
    const targets = this.browserAgent.listTargets();

    return {
      summary: `Build a ${report.detectedVibe} workflow and prep ${targets.length} distribution targets.`,
      stages: [
        { id: 'ingest', label: 'Ingest & technical audit', owner: 'Ingest Agent' },
        { id: 'story', label: 'Hook + script planning', owner: 'Story Agent' },
        { id: 'edit', label: 'Assemble rough cut', owner: 'Edit Agent' },
        { id: 'caption', label: 'Caption and motion text', owner: 'Caption Agent' },
        { id: 'publish', label: 'Export and distribution', owner: 'Publish Agent' },
      ],
    };
  }
}
