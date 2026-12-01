#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
pid=$(lsof -nP -tiTCP:4273 -sTCP:LISTEN || true)
if [[ $pid == <-> ]]; then
  command=$(ps -ww -p "$pid" -o command=)
  binary=${command%% *}
  if [[ ${binary:t} == node && ${command#* } == "$PWD/mac-bridge.mjs" ]]; then kill -TERM "$pid"; fi
fi
docker compose -f "/Users/xiaochen/Work/docker/compose-env/docker-compose.yml" stop harnessstudio
