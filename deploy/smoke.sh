#!/bin/bash
# Run from the staged release as root. Never connect test services to live networks.
set -euo pipefail
cd "$(dirname "$0")"
test -f app/app.mjs
echo '713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e  private/cards.json' | sha256sum -c -
proxy_image=$(docker inspect remory-prod-https-1 --format '{{.Image}}')
docker network inspect remory-prod_https-public >/dev/null
# Check the combined config in a different container, without exposing the live file.
{ cat /opt/remory/caddy/Caddyfile; printf '\n'; cat Caddyfile.site; } |
  docker run --rm -i --network none --memory 96m --cpus 0.3 "$proxy_image" \
    caddy validate --config - --adapter caddyfile
export STAR_HOST=archive.invalid
STAR_STATE=$(mktemp -d /tmp/star-verify.XXXXXXXX)
export STAR_STATE
project="star-check-$$"
export STAR_NETWORK="$project" STAR_PROXY_HOST="$project-proxy"
compose=(docker compose -p "$project" -f compose.yaml)
cleanup(){
  docker rm -f "$STAR_PROXY_HOST" >/dev/null 2>&1 || true
  "${compose[@]}" down --timeout 5
  docker network rm "$STAR_NETWORK" >/dev/null
  rm -rf -- "${STAR_STATE:?}"
}
docker network create --internal "$STAR_NETWORK" >/dev/null
trap cleanup EXIT
install -d -m 0700 -o 10001 -g 10001 "$STAR_STATE/data"
printf 'sk-%048d\n' 0 > "$STAR_STATE/reading"
chown 10001:10001 "$STAR_STATE/reading"
chmod 0400 "$STAR_STATE/reading"
sed 's|^archive.invalid |http://archive.invalid |' Caddyfile.site > "$STAR_STATE/Caddyfile"
"${compose[@]}" up -d --wait --wait-timeout 40
docker run --detach --name "$STAR_PROXY_HOST" --network "$STAR_NETWORK" --memory 96m --cpus 0.3 \
  -v "$STAR_STATE/Caddyfile:/etc/caddy/Caddyfile:ro" "$proxy_image" >/dev/null
for attempt in {1..10}; do
  docker exec "$STAR_PROXY_HOST" caddy version >/dev/null && break
  sleep 1
done
"${compose[@]}" exec -T archive node --input-type=module < smoke.mjs
container=$("${compose[@]}" ps -q archive)
docker inspect "$container" --format 'Memory={{.HostConfig.Memory}} NanoCPUs={{.HostConfig.NanoCpus}} Ports={{json .HostConfig.PortBindings}}'
docker stats --no-stream --format '{{.Name}} {{.MemUsage}}' "$container"
before=$(sha256sum "$STAR_STATE/data/press-usage.sqlite")
"${compose[@]}" up -d --force-recreate --wait --wait-timeout 40
"${compose[@]}" exec -T archive node --input-type=module < smoke.mjs
test "$before" = "$(sha256sum "$STAR_STATE/data/press-usage.sqlite")"
echo 'PASS · SQLite preserved on container replacement'
