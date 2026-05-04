import { FFmpegEngine } from './FFmpegEngine';

export interface VibeReport {
  duration: number;
  resolution: string;
  frameRate: string;
  detectedVibe: string;
  suggestedEdits: string[];
}

export class VisionHandler {
  constructor(private engine: FFmpegEngine) {}

  async analyzeVibe(filePath: string): Promise<VibeReport> {
    const metadata = await this.engine.probe(filePath);
    const videoStream = metadata.streams.find((stream: any) => stream.codec_type === 'video');
    const duration = Number(metadata.format?.duration || 0);

    return {
      duration,
      resolution: videoStream ? `${videoStream.width}x${videoStream.height}` : 'Unknown',
      frameRate: videoStream?.avg_frame_rate || 'Unknown',
      detectedVibe: this.inferVibe(duration),
      suggestedEdits: [
        'Trim cold-open dead air',
        'Add animated captions for hook section',
        'Generate vertical safe crop for Shorts/TikTok',
      ],
    };
  }

  private inferVibe(duration: number) {
    if (duration <= 30) return 'Short-form hook driven';
    if (duration <= 180) return 'Explainer / social cut';
    return 'Long-form narrative';
  }
}
