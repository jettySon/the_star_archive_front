#!/bin/bash
# Regenerate committed web derivatives only when the original art or cover text changes.
# Requires cwebp and fonttools[woff]. The standalone edition uses the originals.
set -eu
cd "$(dirname "$0")/../src/press/assets"
variant(){
  cwebp -quiet -m 4 -q "$3" -resize "$2" 0 "$1" -o "press/fast-$4.webp"
}
variant press/palm.webp 704 75 palm
variant press/palm.webp 1184 75 palm-wide
variant press/crescent.webp 272 75 crescent
variant press/crescent.webp 480 75 crescent-wide
variant press/pass.webp 752 79 pass
variant lunar.webp 112 82 moon
variant press/natal-zodiac.webp 520 82 portraits
variant press/nocturne.webp 820 78 night
# Only these two patches of the 1586 x 992 sheet are visible on the cover.
cwebp -quiet -q 90 -crop 894 118 144 144 art.jpg -o press/fast-sun.webp
cwebp -quiet -q 90 -crop 890 182 127 127 art.jpg -o press/fast-dot.webp

# Match the fixed Korean type on the covers, including every moon phase and the pause notice.
# Dynamic names and full readings keep their fallback fonts.
letters='별도서관 오늘의 운세 신년 종합 고민 상담 읽은 기록 내 프로필 목차 천문관 닫기 다음 이전 판본 열기 이용 안내 보기 다시 읽기 열람 확인함 새로 보기 새 편지 봉인하기 방문자 님이 뽑은 카드 삭 초승달 상현달 차오르는 달 보름달 기우는 달 하현달 그믐달 년 월 일 요일 남음 총 회 장 질문 원문은 저장하지 않아요 개인 정보는 빼 주세요 과 천체 위치를 외부 해석 서비스로 보내요 답신 이 브라우저에 잠시 쉬어 갑니다 기다리는 동안 지난 와 을 다시 읽어 보세요 모두 이용했어요 한 번 무료 언제든 지난 답신에서 볼 수 있어요 편지를 보낸 하늘이 건넨 한 장 오늘이 남긴 나를 이루는 별들 열두 달의 궤도 새로운 일을 시작해도 좋을까요'
for weight in Regular Bold; do
  python3 -m fontTools.subset "ArchiveSerif-$weight.woff2" --flavor=woff2 \
    --unicodes='U+0020-007E,U+00A0,U+00B7,U+2018-201D,U+2009,U+3000' --text="$letters" \
    --output-file="press/fast-$weight.woff2" --name-IDs='*'
done

# Tiny first-frame print, delivered before the application script.
cwebp -quiet -m 6 -q 62 -resize 276 0 press/palm.webp -o press/intro-palm.webp
cwebp -quiet -m 6 -q 60 -resize 106 0 press/crescent.webp -o press/intro-crescent.webp
