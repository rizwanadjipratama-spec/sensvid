# SensVid Master Build Plan

## Mission
Bangun **Vibe Editor**:

- rasa workspace seperti VS Code
- fokus utama di preview video tengah
- AI agent benar-benar mengerjakan editing
- timeline, inspector, asset system, publish pipeline, dan automation flow modular
- arsitektur bersih, file terpisah, gampang debug

SensVid bukan landing page dan bukan fake demo. SensVid harus jadi fondasi software kerja sungguhan untuk autonomous video editing.

## Product North Star

SensVid adalah:

1. editor video desktop
2. orchestration layer untuk AI agents
3. automation system untuk ingest sampai publish
4. workspace yang memvisualkan keputusan AI secara real-time

## Non-Negotiables

1. Jangan ada UI lama yang misleading.
2. Jangan ada “dummy marketing feature” yang tidak punya jalur implementasi.
3. Semua domain harus punya file dan kategori sendiri.
4. Renderer harus aman, tidak boleh pakai akses Node mentah.
5. Semua fitur harus punya bentuk state yang jelas.

## Final UX Target

### 1. Shell
- Activity bar kiri
- Contextual sidebar
- Tab bar atas
- Preview stage di tengah
- Inspector dan agent feed di kanan
- Timeline multi-track di bawah
- Status bar bawah

### 2. AI Workflow
- import media
- probe metadata
- transcribe
- detect hooks
- analyze narrative
- build rough cut
- place b-roll
- generate captions
- mix audio
- color polish
- export variants
- publish / handoff upload

### 3. Editing Feature Families

#### Asset System
- media bin
- folder tree
- search / filters
- metadata panel
- proxy state
- import history

#### Timeline System
- multi-track video/audio
- playhead
- clip select
- trim
- split
- move
- ripple delete
- timeline zoom
- markers
- snapping

#### Preview System
- stage preview
- overlays
- captions preview
- safe area
- sequence mode switch
- active agent status

#### Inspector System
- clip transform
- crop
- position
- scale
- opacity
- blend mode
- speed
- audio gain
- caption style
- publish preset

#### AI Agent System
- agent feed
- active stage state
- command queue
- tool execution log
- prompt templates
- automation rerun

#### Export & Publish
- export presets
- 16:9 master
- 9:16 short
- YouTube
- Shorts
- TikTok
- Reels
- connected vs handoff state

## Architecture Rules

### Electron
- `src/main/*` untuk shell desktop dan IPC
- `src/core/*` untuk service layer
- `src/renderer/*` untuk UI workspace

### Renderer
- `data/` untuk seed dan catalog
- `state/` untuk store dan actions
- `services/` untuk orchestration helper
- `layout/` untuk shell mounting
- `panels/` untuk setiap panel UI

### Core
- `FFmpegEngine.ts` untuk render/probe
- `VisionHandler.ts` untuk analisis footage
- `Orchestrator.ts` untuk rencana pipeline
- `BrowserAgent.ts` untuk publish target session
- `MCPBridge.ts` untuk tool registry

## Current Status

### Done
- [x] shell Electron baru yang aman
- [x] preload bridge baru
- [x] workspace UI modular baru
- [x] jalur dummy UI/kernel lama dibuang dari path utama
- [x] compile TypeScript berhasil

### In Progress
- [x] preview real video binding dasar
- [x] timeline editing interaction dasar
- [x] asset import ke state + metadata probe real dasar
- [x] command center agent yang bisa trigger aksi nyata dasar
- [x] export queue yang pakai FFmpeg beneran dasar
- [x] upload handoff state yang jelas dasar

### Next Execution Order

#### Phase 1: Replace Fake Preview With Real Media
- [ ] bikin `PreviewPlayer` module sendiri
- [x] bind selected asset ke elemen video
- [ ] tampilkan duration, current time, frame estimate
- [x] play/pause dasar via native media controls

#### Phase 2: Real Asset Pipeline
- [ ] import file dari dialog
- [x] probe metadata via preload + ffprobe
- [x] simpan metadata ke asset store
- [x] tampilkan jenis asset, codec, fps, durasi

#### Phase 3: Real Timeline Engine
- [x] select clip
- [x] drag move
- [x] trim handles
- [x] split clip
- [x] update preview seek dari playhead

#### Phase 4: AI Command Center
- [x] prompt runner
- [x] stage-by-stage task execution dasar
- [x] log output per agent
- [x] command presets

#### Phase 5: Export & Publish
- [ ] render preset manager
- [x] render queue state
- [x] export progress UI
- [x] upload target preparation state

## Definition of “No Dummy”

Kalau sebuah fitur tampil di UI, maka minimal harus punya:

1. state yang nyata
2. aksi yang jelas
3. feedback visual
4. jalur integrasi ke backend/service

Kalau belum sampai full implementation, UI-nya harus jujur bilang “queued”, “requires auth”, “not connected”, atau “pending worker”, bukan pura-pura sukses.

## Working Principle

Build step-by-step sampai SensVid benar-benar bergerak menuju:

**Cursor for video editing**

tapi dengan:

- preview-centric workspace
- autonomous editing agents
- strong modularity
- production-ready structure
