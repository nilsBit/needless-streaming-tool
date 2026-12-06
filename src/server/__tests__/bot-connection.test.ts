import { describe, it, expect, beforeEach, vi } from 'vitest';

/**
 * One NST, one chat connection (06.12.): in the stream of 06.12. every chat
 * command was counted twice and answered twice — the tool held two Twitch
 * chat connections at once. connectBot() made a new client each time and
 * left an older one running: one whose first connect failed keeps
 * reconnecting on its own (tmi.js), one still connecting is not "connected"
 * yet. Every client hears every chat line.
 */

type FakeClient = {
  connect: () => Promise<unknown>;
  disconnect: () => Promise<unknown>;
  removeAllListeners: () => void;
  on: () => void;
  settle: (ok: boolean) => void;
  live: boolean;
};

const clients = vi.hoisted(() => [] as FakeClient[]);

vi.mock('tmi.js', () => {
  class Client {
    live = false;
    private resolve: (() => void) | null = null;
    private reject: ((err: Error) => void) | null = null;
    constructor() { clients.push(this as unknown as FakeClient); }
    on() {}
    removeAllListeners() {}
    connect() {
      // A client that was asked to connect goes on trying, whatever its first answer.
      this.live = true;
      return new Promise<void>((resolve, reject) => { this.resolve = resolve; this.reject = reject; });
    }
    async disconnect() { this.live = false; }
    settle(ok: boolean) { if (ok) this.resolve?.(); else this.reject?.(new Error('Connection closed.')); }
  }
  return { default: { Client }, Client };
});

vi.mock('../bot/config', () => ({
  loadBotToken: async () => {},
  getBotConfig: () => ({ channel: 'chain_des', username: 'chain_des', oauth_token: 'oauth:x' }),
  botTokenProblem: () => null,
}));
vi.mock('../bot/commands', () => ({ registerCommands: () => {} }));
vi.mock('../bot/events', () => ({ registerEvents: () => {} }));
vi.mock('../bot/eventsub', () => ({ connectEventSub: async () => {}, disconnectEventSub: () => {} }));
vi.mock('../bot/shoutout', () => ({ botHelix: () => null }));
vi.mock('../points/earn', () => ({ refreshLive: async () => {} }));
vi.mock('../quests/flags', () => ({ markQuestFlag: () => {} }));
vi.mock('../websocket/index', () => ({ broadcast: () => {} }));

const flush = () => new Promise((r) => setTimeout(r, 0));
const liveClients = () => clients.filter((c) => c.live).length;

describe('the bot keeps one chat connection', () => {
  let bot: typeof import('../bot/index');

  beforeEach(async () => {
    clients.length = 0;
    vi.resetModules();
    bot = await import('../bot/index');
  });

  it('connects once when asked twice while still connecting', async () => {
    const first = bot.connectBot();
    const second = bot.connectBot();
    await flush();
    clients.forEach((c) => c.settle(true));
    await Promise.all([first, second]);
    expect(liveClients()).toBe(1);
  });

  it('stops a client whose first connect failed before making a new one', async () => {
    const first = bot.connectBot();
    await flush();
    clients[0].settle(false);
    expect(await first).toBe(false);

    // E.g. a new Twitch login in the app.
    const again = bot.connectBot();
    await flush();
    clients.at(-1)!.settle(true);
    expect(await again).toBe(true);
    expect(liveClients()).toBe(1);
  });

  it('disconnecting stops a client that never got connected', async () => {
    const first = bot.connectBot();
    await flush();
    clients[0].settle(false);
    await first;
    await bot.disconnectBot();
    expect(liveClients()).toBe(0);
  });
});
