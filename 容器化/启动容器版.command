#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
compose_file="/Users/xiaochen/Work/docker/compose-env/docker-compose.yml"
export HARNESS_DATA_DIR="/Users/xiaochen/Work/docker/docker-harnessstudio/data"
if ! docker info >/dev/null 2>&1; then
  open -a Docker
  for attempt in {1..45}; do docker info >/dev/null 2>&1 && break; sleep 2; done
  docker info >/dev/null || { print -u2 '请在 Docker Desktop 完成启动，再双击本脚本。'; exit 1; }
fi
mkdir -p "$HARNESS_DATA_DIR/缓存"
docker compose -f "$compose_file" up -d --no-deps --build --wait harnessstudio
if ! curl --noproxy '*' -fsS http://127.0.0.1:4273/api/health 2>/dev/null | grep -q 'harness-mac-bridge'; then
  nohup node "$PWD/mac-bridge.mjs" </dev/null >>"$HARNESS_DATA_DIR/缓存/容器客户端.log" 2>&1 &!
  for attempt in {1..30}; do
    curl --noproxy '*' -fsS http://127.0.0.1:4273/api/health 2>/dev/null | grep -q 'harness-mac-bridge' && break
    sleep 0.2
  done
fi
curl --noproxy '*' -fsS http://127.0.0.1:4273/api/health | grep -q 'harness-mac-bridge' || { print -u2 '容器已启动，但 Mac 客户端服务未就绪。请检查 数据/缓存/容器客户端.log'; exit 1; }
open http://127.0.0.1:4272
