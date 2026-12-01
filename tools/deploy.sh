#!/usr/bin/env bash
# Cloudflare에 배포: 바이너리는 KV에, 나머지는 Worker 스크립트에.
# 필요: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID (토큰은 Workers Scripts/KV 편집 권한)
set -euo pipefail
cd "$(dirname "$0")/.."
A="${CLOUDFLARE_ACCOUNT_ID:?}"
API="https://api.cloudflare.com/client/v4/accounts/$A"
AUTH=(-H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN:-proxy}")
NAME=burger-collector
TMP=$(mktemp -d)
# KV 네임스페이스 (없으면 만들기)
NS=$(curl -s "${AUTH[@]}" "$API/storage/kv/namespaces?per_page=100" | python3 -c "import json,sys; print(next((n['id'] for n in json.load(sys.stdin)['result'] if n['title']=='$NAME-assets'), ''))")
if [ -z "$NS" ]; then
  NS=$(curl -s "${AUTH[@]}" -X POST "$API/storage/kv/namespaces" -H 'content-type: application/json' -d "{\"title\":\"$NAME-assets\"}" | python3 -c "import json,sys; print(json.load(sys.stdin)['result']['id'])")
fi
echo "KV namespace: $NS"
# 바이너리 업로드
node tools/build-worker.mjs --list-binaries | while read -r key; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "${AUTH[@]}" -X PUT "$API/storage/kv/namespaces/$NS/values/$key" -H 'content-type: application/octet-stream' --data-binary "@$key")
  echo "  $code $key"
done
# Worker 업로드
node tools/build-worker.mjs > "$TMP/worker.js"
cat > "$TMP/meta.json" <<JSON
{"main_module":"worker.js","compatibility_date":"2026-11-01","bindings":[{"type":"kv_namespace","name":"ASSETS","namespace_id":"$NS"}]}
JSON
curl -s "${AUTH[@]}" -X PUT "$API/workers/scripts/$NAME" -F "metadata=@$TMP/meta.json;type=application/json" -F "worker.js=@$TMP/worker.js;type=application/javascript+module" \
  | python3 -c "import json,sys; d=json.load(sys.stdin); print('worker upload:', d['success'], d['errors'])"
rm -rf "$TMP"
