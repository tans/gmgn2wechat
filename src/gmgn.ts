export interface GmgnToken {
  address: string;
  symbol?: string;
  name?: string;
  liquidity?: number | string;
  usd_market_cap?: number | string;
  open_timestamp?: number | string;
  complete_timestamp?: number | string;
  holder_count?: number | string;
  smart_degen_count?: number | string;
  volume_1h?: number | string;
  launchpad_platform?: string;
  platform?: string;
  [key: string]: unknown;
}

function flattenTokens(payload: unknown): GmgnToken[] {
  if (Array.isArray(payload)) return payload.filter(isToken);
  if (!payload || typeof payload !== "object") return [];

  const obj = payload as Record<string, unknown>;
  const candidates = [
    obj.data,
    obj.list,
    obj.tokens,
    obj.rows,
    obj.result,
    obj.items,
    obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>).list : undefined,
    obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>).tokens : undefined,
    obj.data && typeof obj.data === "object" ? (obj.data as Record<string, unknown>).items : undefined,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate.filter(isToken);
  }
  return [];
}

function isToken(x: unknown): x is GmgnToken {
  return !!x && typeof x === "object" && typeof (x as Record<string, unknown>).address === "string";
}

export async function fetchCompletedTokens(opts: {
  gmgnCli: string;
  chain: string;
  type: string;
  platform?: string;
  filterPreset?: string;
}): Promise<GmgnToken[]> {
  const args = ["market", "trenches", "--chain", opts.chain, "--type", opts.type, "--raw"];
  if (opts.platform) args.push("--launchpad-platform", opts.platform);
  if (opts.filterPreset) args.push("--filter-preset", opts.filterPreset);

  let proc: ReturnType<typeof Bun.spawn>;
  try {
    proc = Bun.spawn([opts.gmgnCli, ...args], {
      stdout: "pipe",
      stderr: "pipe",
    });
  } catch (err) {
    const e = err as Error & { code?: string };
    if (e.code === "ENOENT" || e.message.includes("Executable not found")) {
      throw new Error(`GMGN CLI not found: ${opts.gmgnCli}. Install gmgn-cli or set GMGN_CLI=/absolute/path/to/gmgn-cli`);
    }
    throw err;
  }

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  if (exitCode !== 0) {
    throw new Error(`gmgn-cli exited ${exitCode}: ${stderr || stdout}`);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(stdout);
  } catch (err) {
    throw new Error(`Failed to parse gmgn-cli JSON: ${(err as Error).message}; output=${stdout.slice(0, 500)}`);
  }

  return flattenTokens(payload);
}
