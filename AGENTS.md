# SensVid — AI Coding Agent Conventions

## Project Identity
SensVid is an AI-native video editor: VS Code workspace for Hollywood-grade, fully autonomous video production. Built with Electron + TypeScript + plain DOM renderer.

## Coding Style
- Pure functions preferred. Keep side effects at module boundaries.
- Small files (< 400 lines ideal). One module = one responsibility.
- New code in strict TypeScript. Legacy `.js` in renderer may remain but prefer `.ts` for additions.
- Export types/interfaces separately from implementations.
- No dummy data. Every UI surface MUST be backed by real state and a real service integration.

## Architecture Layers
```
src/main/      → Electron main process, IPC handlers, window management
src/core/      → Service layer: FFmpeg, Vision, Orchestrator, BrowserAgent, MCP
src/renderer/  → UI workspace: panels, state, services, layout
src/shared/    → Types/constants shared between main and renderer
extensions/    → User-installable extensions (VS Code extension model)
skills/        → Automation skills (ingest→edit→publish recipes)
```

## Conventions
- IPC channels: use `namespace:action` naming (e.g. `ffmpeg:probe`, `project:save`).
- State: central store in renderer; main holds no UI state.
- Error handling: never swallow errors. Surface to renderer via IPC events (not just rejections).
- Heavy work (ffmpeg, whisper, scene detection): run in child processes. Never block the main process event loop.
- Preload: expose minimal API via `contextBridge`. Never expose raw Node primitives to renderer.

## Testing
Manual QA flow:
```bash
npm run typecheck     # zero errors expected
npm run dev           # launch app, test features manually
```

## No-Dummy Rule
If a feature appears in the UI, it must have:
1. Real state (not seeded/hardcoded beyond initial empty state)
2. Clear action path (button → action → service → IPC)
3. Visual feedback (loading, error, success states)
4. Integration path to backend/service

If not fully implemented, label honestly: "Not connected", "Requires auth", "Pending worker", "Queued". Never pretend success.
