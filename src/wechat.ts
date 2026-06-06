import type { GmgnToken } from "./gmgn";
import { config } from "./config";
import { logPush } from "./db";

function n(value: unknown): number | undefined {
  const x = Number(value);
  return Number.isFinite(x) ? x : undefined;
}

function money(value: unknown): string {
  const x = n(value);
  if (x == null) return "-";
  if (x >= 1_000_000) return `$${(x / 1_000_000).toFixed(2)}M`;
  if (x >= 1_000) return `$${(x / 1_000).toFixed(2)}K`;
  return `$${x.toFixed(2)}`;
}

function ts(value: unknown): string {
  const x = n(value);
  if (!x) return "-";
  const ms = x > 10_000_000_000 ? x : x * 1000;
  return new Date(ms).toLocaleString("zh-CN", { hour12: false });
}

export function formatWechatMessage(token: GmgnToken): string {
  const platform = token.launchpad_platform || token.platform || "-";
  return [
    "🚀 GMGN BSC 已迁移外盘",
    "",
    `币种：${token.symbol || token.name || "-"}`,
    `平台：${platform}`,
    `CA：${token.address}`,
    `LP：${money(token.liquidity)}`,
    `市值：${money(token.usd_market_cap)}`,
    `1h 交易量：${money(token.volume_1h)}`,
    `Holder：${token.holder_count ?? "-"}`,
    `聪明钱：${token.smart_degen_count ?? "-"}`,
    `完成时间：${ts(token.complete_timestamp)}`,
    `开盘时间：${ts(token.open_timestamp)}`,
    "",
    `GMGN：https://gmgn.ai/bsc/token/${token.address}`,
  ].join("\n");
}

async function sendByWebhook(message: string): Promise<void> {
  const body = config.wechatWebhookMode === "wechatbot-webhook"
    ? {
        to: config.wechatTo,
        isRoom: config.wechatIsRoom,
        data: { type: "text", content: message },
      }
    : { text: message, message };

  if (config.wechatWebhookMode === "wechatbot-webhook" && !config.wechatTo) {
    throw new Error("WECHAT_TO is required when WECHAT_WEBHOOK_MODE=wechatbot-webhook");
  }

  const res = await fetch(config.wechatWebhookUrl!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}: ${await res.text()}`);
}

async function sendByCommand(message: string): Promise<void> {
  const cmd = config.wechatCommand!;
  const proc = Bun.spawn(["sh", "-lc", cmd], {
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
  proc.stdin.write(message);
  proc.stdin.end();
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) throw new Error(`command exited ${exitCode}: ${stderr || stdout}`);
}

export async function pushWechat(token: GmgnToken): Promise<void> {
  const message = formatWechatMessage(token);
  if (config.logOnly) {
    console.log("[SIMULATED_PUSH]\n" + message);
    logPush(token.address, "log-only", "ok", message);
    return;
  }

  if (config.wechatWebhookUrl) {
    await sendByWebhook(message);
    logPush(token.address, "webhook", "ok", message);
    return;
  }

  if (config.wechatCommand) {
    await sendByCommand(message);
    logPush(token.address, "command", "ok", message);
    return;
  }

  throw new Error("No push channel configured. Set WECHAT_WEBHOOK_URL or WECHAT_COMMAND, or DRY_RUN=1.");
}
