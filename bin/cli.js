#!/usr/bin/env node

const args = process.argv.slice(2);
const command = args[0];

function showHelp() {
  console.log(`
SensVid CLI v1.1

Usage:
  sensvid render <input> <output>
  sensvid inspect <file>
  sensvid plan <brief>

Notes:
  This CLI is a lightweight companion for the desktop app.
  Rendering and upload orchestration are still centered in the Electron workspace.
`);
}

if (!command) {
  showHelp();
  process.exit(0);
}

switch (command) {
  case 'render':
    console.log(`[SensVid CLI] Render requested for input: ${args[1] || '<missing>'} -> ${args[2] || '<missing>'}`);
    console.log('[SensVid CLI] Use the desktop app for active timeline state, preview, and queue orchestration.');
    break;
  case 'inspect':
    console.log(`[SensVid CLI] Metadata probe requested for: ${args[1] || '<missing>'}`);
    console.log('[SensVid CLI] Hook this command to FFprobe or project services when backend automation is expanded.');
    break;
  case 'plan':
    console.log(`[SensVid CLI] Automation brief: ${(args.slice(1).join(' ') || '<missing>')}`);
    console.log('[SensVid CLI] Planning hooks can be wired to the orchestrator service next.');
    break;
  case 'help':
    showHelp();
    break;
  default:
    console.log(`[SensVid CLI] Unknown command: ${command}`);
    showHelp();
}
