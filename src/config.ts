export type LaunchpadPlatform = "fourmeme" | "flap" | "fourmeme_agent" | "bn_fourmeme" | "four_xmode_agent" | string;

export interface AppConfig {
  chain: string;
  type: string;
  launchpadPlatforms: LaunchpadPlatform[];
  intervalMs: number;
  dbPath: string;
  gmgnCli: string;
  wechatWebhookUrl?: string;
  wechatCommand?: string;
  wechatWebhookMode: string;
  wechatTo?: string;
  wechatIsRoom: boolean;
  logOnly: boolean;
  filterPreset?: string;
  minLiquidity?: number;
  minMarketCap?: number;
  pushOnStartupExisting: boolean;
}

function splitList(value: string | undefined, fallback: string[]): string[] {
  if (!value || !value.trim()) return fallback;
  return value.split(",").map((x) => x.trim()).filter(Boolean);
}

function num(name: string, fallback: number): number {
  const raw = Bun.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) throw new Error(`${name} must be a number`);
  return n;
}

function bool(name: string, fallback = false): boolean {
  const raw = Bun.env[name];
  if (raw == null || raw === "") return fallback;
  return ["1", "true", "yes", "y", "on"].includes(raw.toLowerCase());
}

export const config: AppConfig = {
  chain: Bun.env.GMGN_CHAIN || "bsc",
  type: Bun.env.GMGN_TRENCHES_TYPE || "completed",
  launchpadPlatforms: splitList(Bun.env.GMGN_LAUNCHPAD_PLATFORMS, ["fourmeme", "flap"]),
  intervalMs: num("POLL_INTERVAL_MS", 5000),
  dbPath: Bun.env.DB_PATH || "./data/gmgn2wechat.sqlite",
  gmgnCli: Bun.env.GMGN_CLI || "gmgn-cli",
  wechatWebhookUrl: Bun.env.WECHAT_WEBHOOK_URL || Bun.env.CLAWBOT_WEBHOOK_URL,
  wechatCommand: Bun.env.WECHAT_COMMAND || Bun.env.CLAWBOT_COMMAND,
  wechatWebhookMode: Bun.env.WECHAT_WEBHOOK_MODE || "generic",
  wechatTo: Bun.env.WECHAT_TO,
  wechatIsRoom: bool("WECHAT_IS_ROOM", false),
  // 默认只打印模拟推送日志，避免未配置微信机器人时误报错或误推送。
  logOnly: bool("LOG_ONLY", Bun.env.DRY_RUN == null ? true : bool("DRY_RUN", true)),
  filterPreset: Bun.env.GMGN_FILTER_PRESET || undefined,
  minLiquidity: Bun.env.MIN_LIQUIDITY ? num("MIN_LIQUIDITY", 0) : undefined,
  minMarketCap: Bun.env.MIN_MARKET_CAP ? num("MIN_MARKET_CAP", 0) : undefined,
  pushOnStartupExisting: bool("PUSH_ON_STARTUP_EXISTING", false),
};
