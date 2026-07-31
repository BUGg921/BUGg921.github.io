#!/usr/bin/env bash

set -euo pipefail

SERVER_ALIAS="${BUGG_SERVER_ALIAS:-server}"
LOCAL_API_PORT="${BUGG_LOCAL_API_PORT:-18080}"

ssh \
  -o BatchMode=yes \
  -o ExitOnForwardFailure=yes \
  -N \
  -L "127.0.0.1:${LOCAL_API_PORT}:127.0.0.1:8080" \
  "${SERVER_ALIAS}" &
TUNNEL_PID=$!

cleanup() {
  kill "${TUNNEL_PID}" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

for attempt in $(seq 1 20); do
  if nc -z 127.0.0.1 "${LOCAL_API_PORT}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! nc -z 127.0.0.1 "${LOCAL_API_PORT}" >/dev/null 2>&1; then
  echo "SSH API 隧道启动失败" >&2
  exit 1
fi

export VITE_ADMIN_API_BASE_URL="http://127.0.0.1:${LOCAL_API_PORT}/api/v1"

printf '%s\n' \
  "管理 API 隧道已连接：127.0.0.1:${LOCAL_API_PORT}" \
  "本地管理页：http://localhost:1212/admin"

pnpm exec vite --port 1212
