import { config } from "./config";
import { fetchCompletedTokens, type GmgnToken } from "./gmgn";
import { hasSeen, markPushed, saveSeen } from "./db";
import { pushWechat } from "./wechat";

const once = Bun.argv.includes("--once");
let firstRun = true;

function num(value: unknown): number {
  const x = Number(value);
  return Number.isFinite(x) ? x : 0;
}

function passFilters(token: GmgnToken): boolean {
  if (config.minLiquidity != null && num(token.liquidity) < config.minLiquidity) return false;
  if (config.minMarketCap != null && num(token.usd_market_cap) < config.minMarketCap) return false;
  return true;
}

async function tick(): Promise<void> {
  const all: GmgnToken[] = [];

  for (const platform of config.launchpadPlatforms) {
    const tokens = await fetchCompletedTokens({
      gmgnCli: config.gmgnCli,
      chain: config.chain,
      type: config.type,
      platform,
      filterPreset: config.filterPreset,
    });
    for (const token of tokens) {
      if (!token.launchpad_platform && !token.platform) token.launchpad_platform = platform;
      all.push(token);
    }
  }

  const uniq = new Map<string, GmgnToken>();
  for (const token of all) {
    if (!token.address || !passFilters(token)) continue;
    const key = token.address.toLowerCase();
    // 同一 CA 在多平台查询结果中重复出现时，保留第一次出现的来源，避免平台字段被后续结果覆盖。
    if (!uniq.has(key)) uniq.set(key, token);
  }

  let newCount = 0;
  for (const token of uniq.values()) {
    const address = token.address.toLowerCase();
    token.address = address;
    if (hasSeen(address)) continue;

    saveSeen(token, token);
    newCount++;

    if (firstRun && !config.pushOnStartupExisting) {
      console.log(`[seed] ${token.symbol || "-"} ${address}`);
      continue;
    }

    try {
      await pushWechat(token);
      markPushed(address);
      console.log(`[pushed] ${token.symbol || "-"} ${address}`);
    } catch (err) {
      console.error(`[push failed] ${address}:`, err);
    }
  }

  console.log(`[tick] ${new Date().toISOString()} fetched=${uniq.size} new=${newCount} firstRun=${firstRun}`);
  firstRun = false;
}

async function main(): Promise<void> {
  console.log("gmgn2wechat starting", {
    chain: config.chain,
    type: config.type,
    platforms: config.launchpadPlatforms,
    intervalMs: config.intervalMs,
    dbPath: config.dbPath,
    logOnly: config.logOnly,
  });

  await tick();
  if (once) return;

  setInterval(() => {
    tick().catch((err) => console.error("[tick failed]", err));
  }, config.intervalMs);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
