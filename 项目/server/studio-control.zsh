#!/bin/zsh
set -eu
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "${0:A:h}/../.."
root=$PWD
entry=项目/server/serve.mjs
port=${HARNESS_PORT:-4271}
if [[ $port != <1-65535> ]]; then print -u2 'HARNESS_PORT 须为 1 到 65535 的整数。'; exit 1; fi
origin="http://127.0.0.1:$port"
log="${HARNESS_DATA_DIR:-$root/数据}/缓存/studio-$port.log"

listener() {
  lsof -nP -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true
}

# 同时核对监听者、入口和工作目录，支持从原版前台启动的 Studio。
is_studio() {
  local pid=$1 command cwd
  [[ $pid == <-> ]] || return 1
  command=$(ps -ww -p "$pid" -o command=) || return 1
  local binary=${command%% *}
  [[ ${binary:t} == node ]] || return 1
  [[ ${command#* } == "$root/$entry" ]] && return 0
  [[ ${command#* } == "$entry" ]] || return 1
  cwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null)
  [[ "$cwd" == *$'\n'n"$root" ]]
}

ready() {
  curl --noproxy '*' -fsS --max-time 1 "$origin/api/health" 2>/dev/null | grep -q '"service":"harness-studio"'
}
pid=$(listener)
if [[ -n $pid ]] && ! is_studio "$pid"; then
  print -u2 "端口 $port 已由其他程序使用。请检查端口或指定 HARNESS_PORT。"
  exit 1
fi
case "$1" in
  start)
    if [[ -z $pid ]]; then
      if ! node -e "require('node:sqlite').DatabaseSync" 2>/dev/null; then
        print -u2 '需要支持 node:sqlite 的 Node.js。已验证版本为 22.17.1。'; exit 1
      fi
      mkdir -p "${log:h}"
      nohup node "$root/$entry" </dev/null >>"$log" 2>&1 &!
    fi
    for attempt in {1..50}; do
      if ready && is_studio "$(listener)"; then
        print "HarnessStudio 已就绪：$origin"
        if [[ ${HARNESS_OPEN_BROWSER:-1} != 0 ]]; then open "$origin"; fi
        exit 0
      fi
      sleep 0.1
    done
    print -u2 "启动未就绪，请查看 $log"; exit 1
    ;;
  stop)
    if [[ -z $pid ]]; then print 'HarnessStudio 已停止。'; exit 0; fi
    kill -TERM "$pid"
    for attempt in {1..50}; do
      if [[ $(listener) != "$pid" ]]; then print 'HarnessStudio 已停止。'; exit 0; fi
      sleep 0.1
    done
    print -u2 '服务尚未释放端口。'; exit 1
    ;;
  *) print -u2 '请选择 start 或 stop'; exit 1 ;;
esac
