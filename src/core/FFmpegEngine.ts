import { spawn, ChildProcess } from 'child_process';
import { createInterface } from 'readline';
import { createLogger } from './Logger';

const log = createLogger('FFmpegEngine');

export interface FFmpegRenderPayload {
  input: string;
  output: string;
  start?: number;
  duration?: number;
  videoFilter?: string;
  audioFilter?: string;
  videoCodec?: string;
  audioCodec?: string;
  videoBitrate?: string;
  audioBitrate?: string;
  width?: number;
  height?: number;
  fps?: number;
  extraArgs?: string[];
}

export interface FFmpegRenderProgress {
  frame: number;
  fps: number;
  q: number;
  size: string;
  time: string;
  bitrate: string;
  speed: number;
  outTimeUs: number;
  percent: number;
}

export interface FFmpegRenderResult {
  outputPath: string;
  exitCode: number;
  duration: number;
}

interface EncoderCache {
  value: string;
  expiresAt: number;
}

export class FFmpegEngine {
  private static instance: FFmpegEngine;

  private readonly ffmpegBin: string;
  private readonly ffprobeBin: string;
  private readonly activeRenders = new Map<string, ChildProcess>();
  private encoderCache: EncoderCache | null = null;

  private constructor() {
    this.ffmpegBin = process.env.FFMPEG_BIN || 'ffmpeg';
    this.ffprobeBin = process.env.FFPROBE_BIN || 'ffprobe';
    log.info(`FFmpegEngine initialized [ffmpeg=${this.ffmpegBin}, ffprobe=${this.ffprobeBin}]`);
  }

  static getInstance(): FFmpegEngine {
    if (!FFmpegEngine.instance) {
      FFmpegEngine.instance = new FFmpegEngine();
    }
    return FFmpegEngine.instance;
  }

  async probe(input: string): Promise<any> {
    log.debug(`Probing ${input}`);
    const { stdout } = await this.run(this.ffprobeBin, [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_streams',
      '-show_format',
      input,
    ]);

    const parsed = JSON.parse(stdout);
    log.info(`Probe complete [file=${input}, streams=${parsed.streams?.length ?? 0}]`);
    return parsed;
  }

  async render(
    payload: FFmpegRenderPayload,
    onProgress?: (progress: FFmpegRenderProgress) => void,
    sendToRenderer?: (channel: string, data: unknown) => void,
  ): Promise<FFmpegRenderResult> {
    const jobId = payload.output;
    const encoder = payload.videoCodec || await this.detectEncoder();
    const args = this.buildRenderArgs(payload, encoder);

    log.info(`Starting render [jobId=${jobId}]`, { input: payload.input, output: payload.output, encoder });

    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const child = spawn(this.ffmpegBin, args, {
        stdio: ['ignore', 'pipe', 'pipe', 'pipe'],
      });

      this.activeRenders.set(jobId, child);

      let stderr = '';
      let totalDurationUs = 0;
      const lastProgress: Partial<FFmpegRenderProgress> = {};

      const progressReader = createInterface({
        input: child.stdio![3] as NodeJS.ReadableStream,
      });

      progressReader.on('line', (raw: string) => {
        const line = raw.trim();
        if (!line) return;

        const eq = line.indexOf('=');
        if (eq === -1) return;

        const key = line.slice(0, eq).trim();
        const value = line.slice(eq + 1).trim();

        switch (key) {
          case 'out_time_us':
            lastProgress.outTimeUs = parseInt(value, 10);
            break;
          case 'out_time_ms':
            lastProgress.outTimeUs = parseInt(value, 10) * 1000;
            break;
          case 'out_time':
            lastProgress.time = value;
            break;
          case 'fps':
            lastProgress.fps = parseFloat(value);
            break;
          case 'speed':
            const speedStr = value.replace('x', '');
            lastProgress.speed = parseFloat(speedStr);
            break;
          case 'frame':
            lastProgress.frame = parseInt(value, 10);
            break;
          case 'q':
            lastProgress.q = parseFloat(value);
            break;
          case 'size':
            lastProgress.size = value;
            break;
          case 'bitrate':
            lastProgress.bitrate = value;
            break;
          case 'total_size':
            break;
          case 'progress':
            if (value === 'end') {
              return;
            }

            lastProgress.percent = totalDurationUs > 0
              ? Math.min(100, ((lastProgress.outTimeUs || 0) / totalDurationUs) * 100)
              : 0;

            const progress: FFmpegRenderProgress = {
              frame: lastProgress.frame ?? 0,
              fps: lastProgress.fps ?? 0,
              q: lastProgress.q ?? 0,
              size: lastProgress.size ?? 'N/A',
              time: lastProgress.time ?? '00:00:00.00',
              bitrate: lastProgress.bitrate ?? 'N/A',
              speed: lastProgress.speed ?? 0,
              outTimeUs: lastProgress.outTimeUs ?? 0,
              percent: lastProgress.percent,
            };

            onProgress?.(progress);

            if (sendToRenderer) {
              sendToRenderer('ffmpeg:render-progress', {
                jobId,
                progress: progress.percent,
                fps: progress.fps,
                eta: progress.speed > 0
                  ? ((totalDurationUs - (progress.outTimeUs || 0)) / 1000000) / progress.speed
                  : 0,
                frame: progress.frame,
              });
            }
        }
      });

      progressReader.on('error', (err) => {
        log.warn(`Progress reader error [jobId=${jobId}]`, { error: err.message });
      });

      child.stderr!.on('data', (chunk: Buffer) => {
        const text = chunk.toString();
        stderr += text;

        if (totalDurationUs === 0) {
          const durMatch = text.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
          if (durMatch) {
            totalDurationUs =
              (parseInt(durMatch[1], 10) * 3600 +
                parseInt(durMatch[2], 10) * 60 +
                parseInt(durMatch[3], 10)) *
              1000000 +
              parseInt(durMatch[4], 10) * 10000;
          }
        }
      });

      child.on('error', (err) => {
        this.activeRenders.delete(jobId);
        progressReader.close();
        log.error(`Render spawn error [jobId=${jobId}]`, { error: err.message });
        reject(err);
      });

      child.on('close', (code) => {
        this.activeRenders.delete(jobId);
        progressReader.close();
        const elapsed = (Date.now() - startTime) / 1000;

        if (code === 0 || (code !== 0 && stderr.includes('Output file is empty'))) {
          const exitCode = code ?? -1;
          log.info(`Render complete [jobId=${jobId}, code=${exitCode}, duration=${elapsed}s]`);
          resolve({
            outputPath: payload.output,
            exitCode,
            duration: elapsed,
          });
        } else {
          const shortErr = stderr.slice(-500);
          log.error(`Render failed [jobId=${jobId}, code=${code}]`, { stderr: shortErr });
          reject(new Error(shortErr || `ffmpeg exited with code ${code}`));
        }
      });
    });
  }

  cancelRender(jobId: string): void {
    const child = this.activeRenders.get(jobId);
    if (!child) {
      log.warn(`No active render to cancel [jobId=${jobId}]`);
      return;
    }

    log.info(`Sending SIGTERM to render [jobId=${jobId}]`);
    child.kill('SIGTERM');

    setTimeout(() => {
      if (this.activeRenders.has(jobId)) {
        log.warn(`SIGKILL after timeout [jobId=${jobId}]`);
        child.kill('SIGKILL');
      }
    }, 5000);
  }

  async getThumbnail(input: string, timeSeconds: number, outputPath: string): Promise<string> {
    log.debug(`Extracting thumbnail [input=${input}, time=${timeSeconds}s]`);
    await this.run(this.ffmpegBin, [
      '-ss', String(timeSeconds),
      '-i', input,
      '-vframes', '1',
      '-q:v', '2',
      '-y',
      outputPath,
    ]);
    log.info(`Thumbnail saved [path=${outputPath}]`);
    return outputPath;
  }

  async extractAudio(input: string, outputPath: string): Promise<string> {
    log.debug(`Extracting audio [input=${input}]`);
    await this.run(this.ffmpegBin, [
      '-i', input,
      '-vn',
      '-acodec', 'copy',
      '-y',
      outputPath,
    ]);
    log.info(`Audio extracted [path=${outputPath}]`);
    return outputPath;
  }

  async concat(inputs0: string[], outputPath: string): Promise<string> {
    if (inputs0.length === 0) {
      throw new Error('concat requires at least one input');
    }

    if (inputs0.length === 1) {
      const { copyFile } = await import('fs/promises');
      await copyFile(inputs0[0], outputPath);
      return outputPath;
    }

    log.debug(`Concatenating ${inputs0.length} inputs`);

    const listContent = inputs0.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n');

    const { writeFile, unlink } = await import('fs/promises');
    const listPath = outputPath + '.concat.txt';

    await writeFile(listPath, listContent, 'utf-8');

    try {
      await this.run(this.ffmpegBin, [
        '-f', 'concat',
        '-safe', '0',
        '-i', listPath,
        '-c', 'copy',
        '-y',
        outputPath,
      ]);
      log.info(`Concat complete [path=${outputPath}]`);
      return outputPath;
    } finally {
      await unlink(listPath).catch(() => {});
    }
  }

  async detectScenes(input: string, threshold = 0.3): Promise<Array<{ time: number; score: number }>> {
    log.debug(`Detecting scenes [input=${input}, threshold=${threshold}]`);
    const { stderr } = await this.run(this.ffmpegBin, [
      '-hide_banner',
      '-i', input,
      '-vf', `select='gt(scene,${threshold})',showinfo`,
      '-f', 'null',
      '-',
    ]);

    const times: Array<{ time: number; score: number }> = [];
    const lines = stderr.split('\n');
    let lastScore = 0;

    for (const line of lines) {
      const scoreMatch = line.match(/scene_score:\s*([\d.]+)/);
      if (scoreMatch) lastScore = parseFloat(scoreMatch[1]);

      const ptsMatch = line.match(/pts_time:\s*([\d.]+)/);
      if (ptsMatch) {
        times.push({ time: parseFloat(ptsMatch[1]), score: lastScore });
        lastScore = 0;
      }
    }

    log.info(`Scene detection complete [cuts=${times.length}]`);
    return times;
  }

  async analyzeLoudness(input: string): Promise<Record<string, number>> {
    log.debug(`Analyzing loudness [input=${input}]`);
    const { stderr } = await this.run(this.ffmpegBin, [
      '-hide_banner',
      '-i', input,
      '-af', 'loudnorm=print_format=json',
      '-f', 'null',
      '-',
    ]);

    const jsonMatch = stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
    if (!jsonMatch) {
      log.warn('Loudness analysis did not return expected JSON');
      return {};
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]) as Record<string, number>;
      log.info(`Loudness analysis complete [input_i=${parsed.input_i}]`);
      return parsed;
    } catch {
      log.warn('Failed to parse loudness JSON');
      return {};
    }
  }

  async detectSilence(input: string, noiseDb = -50, minDuration = 0.5): Promise<Array<{ start: number; end: number }>> {
    log.debug(`Detecting silence [input=${input}, noise=${noiseDb}dB, duration=${minDuration}s]`);
    const { stderr } = await this.run(this.ffmpegBin, [
      '-hide_banner',
      '-i', input,
      '-af', `silencedetect=noise=${noiseDb}dB:d=${minDuration}`,
      '-f', 'null',
      '-',
    ]);

    const segments: Array<{ start: number; end: number }> = [];
    let currentStart: number | null = null;

    for (const line of stderr.split('\n')) {
      const startMatch = line.match(/silence_start:\s*([\d.]+)/);
      const endMatch = line.match(/silence_end:\s*([\d.]+)/);

      if (startMatch) currentStart = parseFloat(startMatch[1]);
      if (endMatch && currentStart !== null) {
        segments.push({ start: currentStart, end: parseFloat(endMatch[1]) });
        currentStart = null;
      }
    }

    log.info(`Silence detection complete [segments=${segments.length}]`);
    return segments;
  }

  async extractThumbnailGrid(input: string, outputPath: string, cols = 4, rows = 4): Promise<string> {
    log.debug(`Extracting thumbnail grid [input=${input}, output=${outputPath}, ${cols}x${rows}]`);
    const totalTiles = cols * rows;
    const duration = totalTiles * 5;

    await this.run(this.ffmpegBin, [
      '-hide_banner',
      '-i', input,
      '-vf', `fps=1/5,scale=320:-1,tile=${cols}x${rows}`,
      '-frames:v', '1',
      '-q:v', '3',
      '-y',
      outputPath,
    ]);

    log.info(`Thumbnail grid saved [path=${outputPath}]`);
    return outputPath;
  }

  private async detectEncoder(): Promise<string> {
    const now = Date.now();
    if (this.encoderCache && this.encoderCache.expiresAt > now) {
      return this.encoderCache.value;
    }

    log.debug('Detecting hardware encoders');
    try {
      const { stdout, stderr } = await this.run(this.ffmpegBin, ['-hide_banner', '-encoders']);
      const output = stdout + stderr;

      const checks: Array<[string, string]> = [
        ['hevc_nvenc', 'nvenc_hevc'],
        ['h264_nvenc', 'nvenc_h264'],
        ['hevc_vaapi', 'vaapi_hevc'],
        ['h264_vaapi', 'vaapi_h264'],
        ['hevc_videotoolbox', 'videotoolbox_hevc'],
        ['h264_videotoolbox', 'videotoolbox_h264'],
        ['hevc_amf', 'amf_hevc'],
        ['h264_amf', 'amf_h264'],
      ];

      for (const [codec, label] of checks) {
        if (output.includes(codec)) {
          log.info(`Hardware encoder detected: ${codec}`);
          this.encoderCache = { value: codec, expiresAt: now + 60000 };
          return codec;
        }
      }
    } catch (err) {
      log.warn('Encoder detection failed, falling back to libx264', { error: (err as Error).message });
    }

    log.info('No hardware encoder found, using libx264');
    this.encoderCache = { value: 'libx264', expiresAt: now + 60000 };
    return 'libx264';
  }

  private buildRenderArgs(payload: FFmpegRenderPayload, encoder: string): string[] {
    const args: string[] = ['-y', '-hide_banner'];

    if (typeof payload.start === 'number') {
      args.push('-ss', String(payload.start));
    }

    args.push('-i', payload.input);

    if (typeof payload.duration === 'number') {
      args.push('-t', String(payload.duration));
    }

    if (payload.videoFilter) {
      args.push('-vf', payload.videoFilter);
    }

    if (payload.audioFilter) {
      args.push('-af', payload.audioFilter);
    }

    args.push('-c:v', encoder);

    if (encoder.includes('nvenc')) {
      args.push('-preset', 'p5', '-cq', '23');
      if (payload.videoBitrate) args.push('-b:v', payload.videoBitrate);
    } else if (encoder.includes('vaapi')) {
      args.push('-vaapi_device', '/dev/dri/renderD128');
      if (payload.videoBitrate) args.push('-b:v', payload.videoBitrate);
    } else if (encoder.includes('videotoolbox')) {
      args.push('-allow_sw', '1');
      if (payload.videoBitrate) args.push('-b:v', payload.videoBitrate);
    } else if (encoder.includes('amf')) {
      args.push('-quality', 'quality');
      if (payload.videoBitrate) args.push('-b:v', payload.videoBitrate);
    } else {
      args.push('-preset', 'medium');
      if (payload.videoBitrate) {
        args.push('-b:v', payload.videoBitrate);
      } else {
        args.push('-crf', '20');
      }
    }

    if (payload.width && payload.height) {
      args.push('-vf', `scale=${payload.width}:${payload.height}`);
    }

    if (typeof payload.fps === 'number') {
      args.push('-r', String(payload.fps));
    }

    const audioCodec = payload.audioCodec || 'aac';
    const audioBitrate = payload.audioBitrate || '192k';
    args.push('-c:a', audioCodec, '-b:a', audioBitrate);

    if (payload.extraArgs) {
      args.push(...payload.extraArgs);
    }

    args.push('-progress', 'pipe:3', payload.output);

    return args;
  }

  private run(
    binary: string,
    args: string[],
  ): Promise<{ stdout: string; stderr: string; code: number }> {
    return new Promise((resolve, reject) => {
      const child = spawn(binary, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';

      child.stdout!.on('data', (chunk: Buffer) => {
        stdout += chunk.toString();
      });

      child.stderr!.on('data', (chunk: Buffer) => {
        stderr += chunk.toString();
      });

      child.on('error', (err) => {
        reject(new Error(`Failed to spawn ${binary}: ${err.message}`));
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve({ stdout, stderr, code: 0 });
        } else {
          reject(new Error(stderr || `${binary} exited with code ${code}`));
        }
      });
    });
  }
}