#!/bin/bash
# Prepare a new private release on the existing SSH target. No production cutover.
set -euo pipefail
cd "$(dirname "$0")/.."
cards=${STAR_REVIEWED_INPUT:-../api/.local/knowledge-expansion/release-preparation/publication-v7-r4/tarot-78-v7-r4.json}
STAR_REVIEWED_INPUT="$cards" node --input-type=module -e '
  import {reviewedContent} from "./scripts/reviewed-content.mjs";
  if(!reviewedContent(process.env.STAR_REVIEWED_INPUT))process.exit(1)'
npm run build:production
stage=$(mktemp -d "$PWD/dist/stage.XXXXXXXX")
trap 'rm -rf -- "${stage:?}"' EXIT
cp -R dist/production "$stage/app"
mkdir "$stage/private"
cp "$cards" "$stage/private/cards.json"
cp deploy/{compose.yaml,Caddyfile.site,smoke.sh,smoke.mjs} "$stage/"
release=$(date -u +%Y%m%dT%H%M%SZ)
path=/opt/star-archive/releases/$release
echo "$path"
COPYFILE_DISABLE=1 tar --format=ustar -czf - -C "$stage" app private compose.yaml Caddyfile.site smoke.sh smoke.mjs |
  ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ClearAllForwardings=yes -o ForwardAgent=no remory "
    set -eu
    sudo -n mkdir -p /opt/star-archive/releases
    sudo -n mkdir -m 0750 '$path'
    cd /opt/star-archive
    sudo -n tar --no-same-owner -xzf - -C '$path'
    sudo -n chmod -R u=rwX,go=rX '$path/app'
    sudo -n chown root:10001 '$path/private/cards.json'
    sudo -n chmod 0440 '$path/private/cards.json'
    sudo -n install -d -m 0700 /opt/star-archive/shared
    if ! sudo -n test -e /opt/star-archive/shared/data; then
      sudo -n install -d -m 0700 -o 10001 -g 10001 /opt/star-archive/shared/data
    fi
    sudo -n bash '$path/smoke.sh'
  "
