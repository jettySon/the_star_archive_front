#!/bin/zsh
cd "${0:A:h}" || exit 1
url=http://127.0.0.1:4173/press.html
if curl --silent --fail --head "$url" >/dev/null; then
  open "$url"
  exit
fi
if ! command -v node >/dev/null; then
  open dist/press.html
  exit
fi
PORT=4173 node server.mjs &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
for n in {1..30}; do
  if curl --silent --fail --head "$url" >/dev/null; then
    open "$url"
    wait "$server"
    exit
  fi
  kill -0 "$server" 2>/dev/null || break
  sleep .25
done
echo "로컬 서버를 열지 못해 오프라인 빌드를 엽니다."
open dist/press.html
