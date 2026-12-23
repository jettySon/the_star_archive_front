#!/bin/zsh -f
set -eu
cd "${0:A:h}"
umask 077
mkdir -p .local
if [[ -L .local || ! -O .local ]]; then
  print -u2 "로컬 설정 폴더의 소유권을 확인하세요."
  exit 1
fi
read -rs 'secret?OpenAI API 키를 붙여넣고 Enter를 누르세요. 화면에 표시되지 않습니다. '
print
if [[ ! $secret =~ '^sk-[A-Za-z0-9_-]{30,}$' ]]; then
  print -u2 '키 형식을 확인하세요. 기존 설정은 유지됩니다.'
  exit 1
fi
temp=$(mktemp .local/openai.XXXXXXXX)
print -r -- "$secret" > "$temp"
unset secret
mv -f "$temp" .local/openai.key
print '개발용 키를 로컬에 저장했습니다. GPT 모드에서 다음 새 리딩부터 적용됩니다.'
