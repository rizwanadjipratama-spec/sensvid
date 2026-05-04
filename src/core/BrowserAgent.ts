export interface UploadTarget {
  id: string;
  label: string;
  mode: 'api' | 'browser-session';
  connected: boolean;
}

export class BrowserAgent {
  private readonly defaultTargets: UploadTarget[] = [
    { id: 'youtube', label: 'YouTube', mode: 'api', connected: true },
    { id: 'tiktok', label: 'TikTok', mode: 'browser-session', connected: false },
    { id: 'reels', label: 'Instagram Reels', mode: 'browser-session', connected: false },
    { id: 'shorts', label: 'YouTube Shorts', mode: 'api', connected: true },
  ];

  listTargets() {
    return this.defaultTargets;
  }

  async prepareUploadSession(targetId: string) {
    const target = this.defaultTargets.find((entry) => entry.id === targetId);
    if (!target) throw new Error(`Unknown upload target: ${targetId}`);

    return {
      targetId,
      status: target.connected ? 'ready' : 'requires-auth',
      mode: target.mode,
      note: target.connected
        ? 'Target already connected and ready for queueing.'
        : 'Requires browser login handoff before autonomous publishing.',
    };
  }
}
