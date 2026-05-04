<p align="center">
  <img src="build/icon.png" alt="SensVid Logo" width="128" height="128" />
</p>

<h1 align="center">SensVid</h1>

<p align="center">
  <strong>SensVid — The AI-native video editor. VS Code for Hollywood-grade filmmaking. Free forever.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-2.0.0-blue" alt="Version" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License" />
  <img src="https://img.shields.io/badge/electron-30.x-9feaf9" alt="Electron" />
  <img src="https://img.shields.io/badge/platform-win%20%7C%20macOS%20%7C%20linux-8A2BE2" alt="Platform" />
</p>

---

## Why SensVid

SensVid is **not** a toy editor. SensVid is a production-grade video workstation built on the same philosophy that made VS Code the king of code editors:

- **Extensions** — install video-editing extensions from GitHub just like VS Code
- **Skills** — install automation recipes (ingest → edit → publish) as shareable packages
- **MCP Protocol** — Model Context Protocol built-in; third-party AI tools connect natively
- **Multi-Provider AI** — up to 100 API keys from any provider, with automatic smart fallback
- **Fully Autonomous** — type `"edit and upload to TikTok"` and walk away. The AI handles everything: ingest, analyze, cut, b-roll, captions, mix, color, export, upload, verify, and even fixes copyright issues and re-uploads
- **Local-First** — Ollama supported for 100% offline editing
- **Hollywood-Grade** — multi-track timeline, real-time preview, color grading, audio mixing, safe areas, caption rendering
- **Cross-Platform** — Windows, macOS, and every Linux distro. Install like Chrome — one click and done

## Quick Start

### Install (like Chrome — one click)

| Platform | Download |
|----------|----------|
| Windows | `SensVid-Setup-2.0.0.exe` |
| macOS | `SensVid-2.0.0.dmg` |
| Linux | `SensVid-2.0.0.AppImage` / `.deb` / `.rpm` |

### Build from Source

```bash
# Prerequisites: Node.js >= 18.17, npm >= 9
git clone https://github.com/saintce/sensvid.git
cd sensvid
npm install
npm run build
npm start
```

### First Video

1. Launch SensVid
2. Click **Import** — drag or select your video files
3. Type in the Command Bar: `"transcribe, detect hooks, add captions, export for YouTube"`
4. Hit Enter
5. Watch the AI work in real-time — timeline populates, cuts appear, captions render, audio mixes
6. Export. Upload. Done.

**Zero manual editing required.** The AI is the editor. You are the director.

## Features

### VS Code-Style Workspace

```
┌─────────────────────────────────────────────────────┐
│  Activity Bar  │  Sidebar  │  Preview  │  Inspector │
│  (left icons)  │  (files,  │  (center  │  (right    │
│                │   agents, │   video)  │   panel)   │
│                │   publish)│           │            │
├─────────────────────────────────────────────────────┤
│                Multi-Track Timeline                  │
├─────────────────────────────────────────────────────┤
│                   Status Bar                         │
└─────────────────────────────────────────────────────┘
```

- **Activity Bar** — Explorer, Agents, Publish, Command Center, Settings
- **Sidebar** — contextual panel for each activity
- **Preview Stage** — center-stage video playback with overlays, captions, safe area
- **Inspector** — clip transform, crop, position, scale, opacity, blend mode, speed, audio gain
- **Multi-Track Timeline** — unlimited video/audio tracks, playhead, trim, split, ripple delete, markers, snapping, zoom
- **Agent Feed** — real-time log of every AI action and tool call
- **Command Palette** — `Ctrl+Shift+P` for quick actions

### Extension System

SensVid ships with a full VS Code-compatible extension host:

```json
// .sensvid/extensions.json
{
  "extensions": [
    "saintce.saintce-ai",
    "anthropic.claude-code",
    "openai.codex"
  ]
}
```

- Install from GitHub, npm, or local `.vsix`-style packages
- **Saintce AI** (default, shiped) — Multi-provider vault: add up to 100 API keys from OpenAI, Anthropic, Google, Groq, Together, DeepSeek, OpenRouter, Ollama, LM Studio, and more. Smart fallback: if one provider hits rate limit, the next key in the list automatically takes over with full context preserved. No interruptions.
- **Claude Code** (installable) — Claude-powered editing agent. Uses your Claude Pro subscription or API key
- **Codex** (installable) — OpenAI Codex-powered editing agent
- **Any MCP server** — connect external tools via the Model Context Protocol

### Skill Marketplace

Skills are shareable automation recipes. Install from GitHub with one command:

```bash
sensvid skill install github.com/creator/tiktok-viral-pack
```

Built-in default skills:
- **Auto Upload** — publish to YouTube, TikTok, Instagram Reels, Shorts
- **Copyright Fixer** — detects copyright flags, auto-reworks the video, re-uploads until cleared
- **Viral Short Packer** — convert long-form to 9:16 with auto-reframe, hook detection, caption styling
- **Podcast to Clips** — transcribe, detect best moments, generate short clips

### Fully Autonomous Pipeline

The AI agent executes end-to-end without human interaction:

1. **Ingest** — import media, probe metadata, generate proxies
2. **Analyze** — scene detection, transcription, hook detection, narrative analysis
3. **Rough Cut** — assemble timeline, place best takes
4. **B-Roll** — overlay relevant footage
5. **Captions** — generate, style, place
6. **Audio Mix** — level, EQ, noise reduction
7. **Color Grade** — match shots, apply LUT
8. **Export** — render master + variant presets
9. **Upload** — auto-upload to connected platforms
10. **Verify** — check upload status, detect copyright claims
11. **Fix & Re-upload** — if copyright flagged, re-edit and re-upload automatically. Repeats until cleared or max attempts reached.
12. **Report** — full audit log of every action taken

### AI Provider Matrix

Saintce AI (default extension) supports all major providers:

| Provider | API Key | Model Access | Rate Limit Handling |
|----------|---------|-------------|-------------------|
| OpenAI | ✅ | GPT-4o, GPT-4.5, o3, o4-mini | Auto-fallback |
| Anthropic | ✅ | Claude Opus 4, Sonnet 4, Haiku | Auto-fallback |
| Google | ✅ | Gemini 2.5 Pro, Flash | Auto-fallback |
| Groq | ✅ | Llama 3, Mixtral | Auto-fallback |
| Together | ✅ | 200+ open models | Auto-fallback |
| DeepSeek | ✅ | DeepSeek-V3, R1 | Auto-fallback |
| OpenRouter | ✅ | All models | Auto-fallback |
| Ollama | ✅ | Local models (free) | No limit |
| LM Studio | ✅ | Local models (free) | No limit |
| **Custom** | ✅ | Any OpenAI-compatible endpoint | Configurable |

Add up to 100 keys. SensVid routes intelligently — high-priority keys used first, fallback keys activate on rate limit or error, context preserved across fallbacks.

## Architecture

```
src/
├── main/              Electron main process, IPC handlers
│   ├── main.ts        Window creation, service bootstrap
│   └── preload.ts     contextBridge API
├── core/              Service layer (all real, no stubs)
│   ├── FFmpegEngine.ts       Render/probe via child_process
│   ├── VisionHandler.ts      Scene detection, shot analysis
│   ├── Orchestrator.ts       Pipeline planner (LLM-backed)
│   ├── BrowserAgent.ts       Publish session manager
│   ├── MCPBridge.ts          MCP server + tool registry
│   ├── ExtensionHost.ts      VS Code-compatible ext host
│   ├── ProviderGateway.ts    Multi-provider AI router
│   ├── SkillLoader.ts        Skill package loader
│   ├── ProjectStore.ts       SQLite persistence layer
│   ├── PresetManager.ts      Render preset CRUD
│   └── Logger.ts             Structured logging
├── renderer/          UI workspace (panels, state, services)
│   ├── app.ts          Entry point
│   ├── state/          Central store
│   ├── panels/         Panel renderers
│   ├── services/       Client-side orchestrators
│   └── layout/         Shell mounting
├── shared/            Types/constants (main ↔ renderer)
│   ├── types.ts        Domain types
│   └── ipc-channels.ts IPC channel registry
extensions/
└── default/           Bundled extensions
    ├── saintce-ai/     Multi-provider vault
    ├── claude-code/    Claude agent
    └── codex/          Codex agent
skills/
└── default/           Bundled skills
    ├── auto-upload/
    ├── copyright-fix/
    ├── viral-short/
    └── podcast-clips/
```

## Development

```bash
npm install          # install deps
npm run build        # compile TypeScript
npm run typecheck    # strict type checking (must pass: zero errors)
npm run dev          # launch with hot-reload
npm run dist         # package for distribution
```

## Contributing

SensVid is MIT-licensed and community-owned. PRs welcome.

**Rules:**
1. No dummy data. Every UI element must be backed by real state
2. No swallowed errors. Surface to UI via IPC events
3. Heavy work in child processes. Never block main event loop
4. Preload-only API. No raw Node in renderer
5. Small files. < 400 lines. One responsibility per module

## License

MIT © 2026 Saintce Agency — free forever, no strings attached.

---

<p align="center">
  Built with ❤️ by <a href="https://saintce.com">Saintce Agency</a>
</p>
