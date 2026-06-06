module.exports = {
  apps: [
    {
      name: "gmgn2wechat",
      cwd: "/data/gmgn2wechat",
      script: "/root/.bun/bin/bun",
      args: "run start",
      interpreter: "none",
      env: {
        NODE_ENV: "production",
        LOG_ONLY: "1",
        PUSH_ON_STARTUP_EXISTING: "1",
        POLL_INTERVAL_MS: "5000",
        DB_PATH: "./data/gmgn2wechat.sqlite",
        GMGN_CHAIN: "bsc",
        GMGN_TRENCHES_TYPE: "completed",
        GMGN_LAUNCHPAD_PLATFORMS: "fourmeme,flap",
        GMGN_CLI: "gmgn-cli",
        // 申请到后再加：GMGN_API_KEY: "你的 GMGN API KEY"
      },
      time: true,
      max_restarts: 10,
      restart_delay: 3000,
      out_file: "/data/gmgn2wechat/logs/pm2.out.log",
      error_file: "/data/gmgn2wechat/logs/pm2.err.log",
      merge_logs: true
    }
  ]
};
