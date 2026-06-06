# gmgn2wechat

Bun 版 GMGN Trenches Completed 监听器：

```text
gmgn-cli market trenches --chain bsc --type completed --raw
  ↓
JSON parse
  ↓
SQLite 去重
  ↓
微信机器人 webhook / command 推送
```

## 前置依赖

- Bun
- `gmgn-cli` 可执行命令
- 微信推送方式，二选一：
  - `WECHAT_WEBHOOK_URL`
  - `WECHAT_COMMAND`：从 stdin 读取消息并发送微信的命令

说明：之前提到的 `clawbot` 不是本机已有命令；npm/pip 上虽然有同名包，但未确认就是你的微信机器人。因此本项目不绑定 clawbot，统一抽象为 `WECHAT_WEBHOOK_URL` 或 `WECHAT_COMMAND`。如果后续确认某个机器人命令可用，把它填到 `WECHAT_COMMAND` 即可。

## 配置

复制配置：

```bash
cp .env.example .env
```

核心变量：

```bash
GMGN_CHAIN=bsc
GMGN_TRENCHES_TYPE=completed
GMGN_LAUNCHPAD_PLATFORMS=fourmeme,flap
POLL_INTERVAL_MS=5000
DB_PATH=./data/gmgn2wechat.sqlite

# 推送二选一
WECHAT_WEBHOOK_URL=
WECHAT_COMMAND=

# 如果使用 danni-cool/wechatbot-webhook：
WECHAT_WEBHOOK_MODE=wechatbot-webhook
WECHAT_TO=接收人昵称或群名
WECHAT_IS_ROOM=0

# 首次启动默认只种子去重库，不推送历史 completed
PUSH_ON_STARTUP_EXISTING=0
```

## 运行

初始化数据库：

```bash
bun run init-db
```

只跑一次：

```bash
bun run once
```

常驻监听：

```bash
bun run start
```

默认就是模拟推送，只打印日志，不实际推微信：

```bash
LOG_ONLY=1 bun run once
```

后续要真实推送时再设置：

```bash
LOG_ONLY=0
```

## 过滤

```bash
MIN_LIQUIDITY=10000
MIN_MARKET_CAP=50000
GMGN_FILTER_PRESET=safe
```

## 监听范围

只监听 Four：

```bash
GMGN_LAUNCHPAD_PLATFORMS=fourmeme bun run start
```

只监听 Flap：

```bash
GMGN_LAUNCHPAD_PLATFORMS=flap bun run start
```

near completion 预警：

```bash
GMGN_TRENCHES_TYPE=near_completion bun run start
```

## PM2 运行

当前已支持 PM2，配置文件：

```bash
/data/gmgn2wechat/ecosystem.config.cjs
```

启动：

```bash
cd /data/gmgn2wechat
pm2 start ecosystem.config.cjs
pm2 save
```

查看状态：

```bash
pm2 status gmgn2wechat
```

查看日志：

```bash
pm2 logs gmgn2wechat
```

当前默认是模拟运行：

```env
LOG_ONLY=1
GMGN_CLI=./mock-gmgn-cli.sh
```

这会每 5 秒轮询 mock GMGN 数据，只打印 `[SIMULATED_PUSH]`，不真实推微信。

切换真实 GMGN 数据源时：

1. 确认 `gmgn-cli` 已安装。
2. 配置 `GMGN_API_KEY`。
3. 把 `ecosystem.config.cjs` 里的：

```js
GMGN_CLI: "./mock-gmgn-cli.sh"
```

改成：

```js
GMGN_CLI: "gmgn-cli",
GMGN_API_KEY: "你的 GMGN API KEY"
```

然后：

```bash
pm2 restart gmgn2wechat --update-env
pm2 logs gmgn2wechat
```

## 推荐微信推送方案：wechatbot-webhook

我查到最接近本项目需求的是：

- GitHub: `danni-cool/wechatbot-webhook`
- 特点：Docker / npm 部署；扫码登录个人微信；提供 HTTP API 发文本、图片、文件；可发个人或群；适合本项目这种“HTTP 通知 → 微信”的场景。
- 风险：它基于 Web 微信能力，README 明确提示有被微信限制/掉线风险，大约可能两天一掉线；不适合强 SLA 生产依赖。

快速部署：

```bash
docker run -d --name wxBotWebhook -p 3001:3001 \
  -v ~/wxBot_logs:/app/log \
  dannicool/docker-wechatbot-webhook
```

查看登录二维码/API token：

```bash
docker logs -f wxBotWebhook
```

配置本项目：

```env
WECHAT_WEBHOOK_URL=http://127.0.0.1:3001/webhook/msg/v2?token=你的token
WECHAT_WEBHOOK_MODE=wechatbot-webhook
WECHAT_TO=接收人昵称或群名
WECHAT_IS_ROOM=0
```

发群消息时：

```env
WECHAT_IS_ROOM=1
```

## systemd

修改 `deploy/gmgn2wechat.service` 里的路径后：

```bash
sudo cp deploy/gmgn2wechat.service /etc/systemd/system/gmgn2wechat.service
sudo systemctl daemon-reload
sudo systemctl enable --now gmgn2wechat
sudo journalctl -u gmgn2wechat -f
```
