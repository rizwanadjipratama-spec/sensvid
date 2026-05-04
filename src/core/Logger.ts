import * as fs from 'fs';
import * as path from 'path';

export interface StructuredLogEntry {
  timestamp: string;
  level: number;
  levelName: string;
  namespace: string;
  message: string;
  metadata?: Record<string, unknown>;
  error?: {
    message: string;
    stack?: string;
    cause?: unknown;
  };
}

const LEVEL_VALUES: Record<string, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  fatal: 4,
};

const LEVEL_NAMES = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'] as const;

const COLORS: Record<string, string> = {
  debug: '\x1b[90m',
  info: '\x1b[36m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  fatal: '\x1b[35;1m',
  reset: '\x1b[0m',
  dim: '\x1b[2m',
};

type OutputMode = 'console' | 'file' | 'memory' | 'ipc';

interface OutputConfig {
  console?: boolean;
  file?: string;
  memory?: boolean | number;
  ipc?: (entry: StructuredLogEntry) => void;
  maxFileSize?: number;
  maxRotations?: number;
}

export class Logger {
  private static instance: Logger;

  private static currentLevel = 0;
  private static outputs = new Set<OutputMode>(['console']);
  private static filePath: string | null = null;
  private static maxFileSize = 10 * 1024 * 1024;
  private static maxRotations = 5;
  private static memoryBuffer: StructuredLogEntry[] = [];
  private static maxMemoryEntries = 1000;
  private static ipcCallback: ((entry: StructuredLogEntry) => void) | null = null;

  private readonly namespace: string;

  private constructor(namespace = '') {
    this.namespace = namespace;
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setLevel(level: keyof typeof LEVEL_VALUES | number): void {
    Logger.currentLevel = typeof level === 'number' ? level : LEVEL_VALUES[level];
  }

  setOutputs(config: OutputConfig): void {
    Logger.outputs.clear();
    if (config.console) Logger.outputs.add('console');
    if (config.file) {
      Logger.outputs.add('file');
      Logger.filePath = config.file;
    }
    if (config.memory !== undefined && config.memory !== false) {
      Logger.outputs.add('memory');
      if (typeof config.memory === 'number') Logger.maxMemoryEntries = config.memory;
    }
    if (config.ipc) {
      Logger.outputs.add('ipc');
      Logger.ipcCallback = config.ipc;
    }
    if (config.maxFileSize) Logger.maxFileSize = config.maxFileSize;
    if (config.maxRotations !== undefined) Logger.maxRotations = config.maxRotations;
  }

  createLogger(namespace: string): Logger {
    return new Logger(namespace);
  }

  debug(message: string, metadata?: unknown): void {
    this._log('debug', message, metadata);
  }

  info(message: string, metadata?: unknown): void {
    this._log('info', message, metadata);
  }

  warn(message: string, metadata?: unknown): void {
    this._log('warn', message, metadata);
  }

  error(message: string, metadata?: unknown): void {
    this._log('error', message, metadata);
  }

  fatal(message: string, metadata?: unknown): void {
    this._log('fatal', message, metadata);
  }

  getRecentEntries(count?: number): StructuredLogEntry[] {
    const buf = Logger.memoryBuffer;
    if (!count || count >= buf.length) return [...buf];
    return buf.slice(buf.length - count);
  }

  private _log(levelName: string, message: string, metadata?: unknown): void {
    if (LEVEL_VALUES[levelName] < Logger.currentLevel) return;

    const entry = this._buildEntry(levelName, message, metadata);

    if (Logger.outputs.has('console')) this._writeConsole(entry, levelName);
    if (Logger.outputs.has('file')) this._writeFile(entry);
    if (Logger.outputs.has('memory')) this._writeMemory(entry);
    if (Logger.outputs.has('ipc') && Logger.ipcCallback) {
      Logger.ipcCallback(entry);
    }
  }

  private _buildEntry(
    levelName: string,
    message: string,
    metadata?: unknown,
  ): StructuredLogEntry {
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level: LEVEL_VALUES[levelName],
      levelName: levelName.toUpperCase(),
      namespace: this.namespace,
      message,
    };

    if (metadata === undefined || metadata === null) return entry;

    if (metadata instanceof Error) {
      entry.error = {
        message: metadata.message,
        stack: metadata.stack,
        cause: metadata.cause,
      };
      return entry;
    }

    if (typeof metadata === 'object') {
      const obj = metadata as Record<string, unknown>;
      const extractedError = obj['error'];
      const rest: Record<string, unknown> = {};

      for (const key of Object.keys(obj)) {
        if (key !== 'error') rest[key] = obj[key];
      }

      if (Object.keys(rest).length > 0) entry.metadata = rest;

      if (extractedError instanceof Error) {
        entry.error = {
          message: extractedError.message,
          stack: extractedError.stack,
          cause: extractedError.cause,
        };
      }
    }

    return entry;
  }

  private _writeConsole(entry: StructuredLogEntry, levelName: string): void {
    const color = COLORS[levelName] ?? COLORS.reset;
    const ts = entry.timestamp;
    const ns = entry.namespace
      ? ` ${COLORS.dim}[${entry.namespace}]${COLORS.reset}`
      : '';

    let line = `${COLORS.dim}[${ts}]${COLORS.reset} ${color}[${entry.levelName}]${COLORS.reset}${ns} ${entry.message}`;

    if (entry.metadata) {
      line += ` ${COLORS.dim}${JSON.stringify(entry.metadata)}${COLORS.reset}`;
    }

    if (entry.error) {
      line += `\n  ${color}Error:${COLORS.reset} ${entry.error.message}`;
      if (entry.error.stack) {
        const stackLines = entry.error.stack.split('\n').slice(1);
        line += '\n  ' + stackLines.map((l) => COLORS.dim + l.trim() + COLORS.reset).join('\n  ');
      }
    }

    const writable = LEVEL_VALUES[levelName] >= LEVEL_VALUES.error
      ? process.stderr
      : process.stdout;
    writable.write(line + '\n');
  }

  private _writeFile(entry: StructuredLogEntry): void {
    if (!Logger.filePath) return;

    try {
      this._rotateFile();
      fs.appendFileSync(Logger.filePath!, JSON.stringify(entry) + '\n');
    } catch {
      // Log subsystem must not crash the app.
    }
  }

  private _rotateFile(): void {
    const fp = Logger.filePath!;
    if (!fs.existsSync(fp)) return;

    const stat = fs.statSync(fp);
    if (stat.size < Logger.maxFileSize) return;

    for (let i = Logger.maxRotations - 1; i >= 0; i--) {
      const oldPath = i === 0 ? fp : `${fp}.${i}`;
      const newPath = `${fp}.${i + 1}`;
      if (fs.existsSync(oldPath)) {
        if (i === Logger.maxRotations - 1) {
          fs.unlinkSync(oldPath);
        } else {
          fs.renameSync(oldPath, newPath);
        }
      }
    }
  }

  private _writeMemory(entry: StructuredLogEntry): void {
    Logger.memoryBuffer.push(entry);
    if (Logger.memoryBuffer.length > Logger.maxMemoryEntries) {
      Logger.memoryBuffer.shift();
    }
  }
}

export const logger = Logger.getInstance();

const singletonLogger = logger;
export default singletonLogger;

export function createLogger(namespace: string): Logger {
  return logger.createLogger(namespace);
}