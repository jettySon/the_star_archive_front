# 실행과 검증

Node.js 22 이상에서 `front` 디렉터리로 이동해 `npm ci`를 실행한다. `npm start`로 Node 서버를 띄운다. Node 서버와 오프라인 HTML은 동일한 esbuild 설정으로 React·TypeScript와 Three.js를 묶는다. 완성된 HTML은 별도 패키지 없이 브라우저에서 열 수 있다.

| 명령 | 동작 |
| --- | --- |
| `npm start` / `npm run dev` | Node 서버 시작. 기본 주소는 `http://127.0.0.1:4173`. `PORT`로 포트 변경 가능 |
| `npm run build` | 서버 없이 열 수 있는 `dist/the-star-archive.html` 생성 |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run verify` | 타입 검사와 천체·별하늘 좌표, 리딩, 덱 선택, 서버 경로, 오프라인 빌드 회귀 실행 |
| `npm run test:dom` | 첫 화면 시계, 별자리 선택, 지구 중심 시야 회전, 출생 정보 입력, 덱·리딩 흐름 검증 |

실제 리딩에는 발행된 해석 자료가 활성화된 API가 필요하다. Node 서버는 카드 세션·선택·해석 요청을 `http://127.0.0.1:18080`으로 전달한다. 다른 API 주소를 쓰는 환경에서는 `FORTUNE_API_URL`을 지정한 뒤 `npm start`를 실행한다.

DOM 검증은 `npm install --no-save --package-lock=false jsdom@29.1.1`로 준비할 수 있다. 이미 설치한 jsdom을 사용하려면 `JSDOM_MODULE`에 해당 패키지의 절대 경로를 지정한다. 이 의존성은 프론트 실행 파일에 포함되지 않는다.

## 변경 범위별 검증

| 변경 | 확인할 결과 |
| --- | --- |
| 출생 정보·시간대·천체 계산 | 입력 전 현재 시각과 태양·달 표시, 공식 표의 월면 밝은 비율과 거리, 표 범위 밖 출처 표기, 적경 순환, 윤일, 지역별 현지 날짜와 UTC 변환, 서머타임 전환과 UTC 시차 직접 입력, 출생 시간 모름, 별자리 경계 |
| 별하늘 관측 | 대표 별자리 확대 상태로 시작, 좌우·상하 360° 회전과 천구의 극 통과, 전체 하늘에서 수록 별자리의 이름 확인과 이동 |
| 운세 메뉴 | 첫 화면에서 `오늘의 운세`, `2027 신년운세`, `내 운세 총합` 선택, 출생 입력을 닫으면 선택한 메뉴로 초점 복귀, 도서관 첫 화면에서 입력 없이 별자리 관측 |
| 출생 날짜·시간 선택 | 연도 직접 입력과 월 이동, 윤일, 미래 날짜 제한, 24시간제와 1분 단위 입력, 시간 모름 전환, Escape로 선택기 닫기와 초점 복귀 |
| 카드 목록·선택·제스처 | 78장 원형 배치와 순환, 드래그 중 선택 방지 및 놓았을 때 중앙 카드 갱신, 운세별 최대 1장·3장·5장, 선택 시 금빛 테두리와 모서리 별빛, 선택 취소, 덱 펼침과 무작위 섞기 |
| 장면·애니메이션·스타일 | 대각선 고리 한 바퀴와 회전 여백, 짧은 가로 화면의 고리 하단, 금테의 반사·홈·보석 세팅, 마우스 클릭 시 관측 영역 테두리 없음, WebGL 초기화 실패 시 Canvas 표시, 키보드 초점 안내와 모션 감소 |
| 화면 테마 | 관측·입력·차트·카드·해석에서 가죽과 종이 질감, 옅은 종이 위 글자와 선택 표시 가독성, 짧은 화면의 시작 버튼, 오프라인 HTML에 질감 내장 |
| 결과·배포용 빌드 | API가 확정한 카드와 역할 순서, 종합 해석·카드별 해석·근거 표시, 출생 달 생략, 요청 실패 뒤 같은 선택과 요청 ID로 재시도, 오프라인 HTML에서 선택 카드와 해석 안내 표시 |

브라우저에서 첫 화면을 열어 책장에 붙은 황동 명판, 중앙 관측 장치, 유리 돔의 별자리, 현재 KST와 태양·달 정보가 보이는지 확인한다. 중앙 관측 장치는 첫 화면부터 대표 별자리를 향해야 한다. 화면을 드래그하거나 방향키로 돌리면 별과 금빛 고리가 함께 움직인다. 태양·달을 번갈아 선택하면 해당 천체에 시야가 맞춰지고 확대 표면과 출처가 바뀐다. 같은 천체를 다시 선택하면 상세 정보가 닫힌다. 별자리나 전체 하늘에서 천체를 열었다면 해당 시야로 돌아간다. 달의 밝은 면이 표시된 위상과 맞는지 확인한다. `오늘의 운세` 명판을 누르면 입력창이 열리고 출생 날짜에 초점이 가는지 확인한다. 모션 감소 설정이나 WebGL 초기화 실패 시 입력란을 바로 열 수 있어야 한다. 닫기 또는 Escape로 닫으면 명판으로 초점이 돌아와야 한다. 모션 감소 설정에서는 별과 고리가 정적으로 표시되며, 별자리나 태양·달을 선택하면 해당 위치로 바로 이동한다.

`전체 하늘`에서 별자리 선이나 표식에 포인터를 올리거나 키보드 초점을 주어 이름을 확인한다. 선이나 표식을 누르고 `이 별자리로 이동`을 선택해 고리 방향이 바뀌는지 확인한다. 다시 `전체 하늘`을 누르면 방금 선택한 별자리 표식으로 초점이 돌아온다. 짧은 가로 화면에서도 고리 전체가 관측 영역 안에 보이는지 확인한다.

가상의 생년월일 `1997-04-12`, 시간 `15:40`으로 카드 결과까지 진행할 수 있다. 시간 있음과 시간 모름을 각각 실행하고, 모바일 너비에서 스와이프, 데스크톱에서 마우스 드래그와 방향키를 확인한다. 카드 앞면은 1장·3장·5장 모두 빈 프레임이어야 한다. 다시 섞으면 선택이 초기화되고, 카드가 모였다가 무작위 순서로 다시 펼쳐진다. 모션 감소 설정에서는 이동 없이 새 순서를 바로 적용한다.

Chrome에서 윤일 `2000-02-29`와 `15:37`을 맞춤 선택기로 입력하고 차트 진입까지 확인했다. 390×844에서 달력의 선택 표시, 320×568에서 가로 잘림 없이 시간 선택까지 확인했다.

`오늘의 운세`를 선택하면 `두 순간의 하늘`에 출생 현지 날짜·시각과 리딩 기준 시각(KST)이 표시된다. 태어난 날의 천체판이 먼저 빛나고 오늘의 천체판이 뒤이어 열린다. 신년운세와 총운에는 태어난 날의 천체판 한 개가 표시된다. 모션 감소 설정에서는 천체판이 즉시 보인다. 출생 시각을 모르면 출생 천체판에는 달을 표시하지 않는다. 출생 태양이 두 별자리의 경계에 있으면 단일 별자리의 해석을 적용하지 않는다. 각 경로에서 카드 뽑기 버튼이 선택한 운세에 맞는 장수의 덱을 여는지 확인한다.

덱 하단에서는 선택한 카드 열기에 별자리 각인이 보이는지 확인한다. 별자리 목록과 날짜·시간 선택기의 작은 조작에는 장식선과 밑줄이 없어야 한다. 정해진 장수를 고르기 전후의 열기 버튼 상태를 확인한다. 오프라인 HTML은 선택한 카드와 역할, 상세 해석을 볼 수 있는 환경을 안내한다. 결과 화면의 `처음으로`를 누르면 첫 화면으로 돌아간다.

운세 메뉴 개편 후 세 경로를 오프라인 HTML의 DOM 검사로 확인했다. 데스크톱 브라우저와 실제 모바일 기기에서 이번 개편의 시각 검증은 아직 진행하지 못했다.

운세 결과지 레이아웃은 이전에 인앱 데스크톱 브라우저와 320×844, 390×844 뷰포트에서 확인했다. API 연동 후에는 인앱 데스크톱 브라우저에서 오늘의 운세 1장, 신년운세 3장, 총운 5장을 직접 선택해 실제 API의 종합 해석과 카드별 해석이 표시되는 것을 확인했다. 일시적 API 실패 뒤 같은 선택 순서와 요청 ID로 재시도하는 경로는 DOM 회귀 검사로 확인했다.

카드 열기 중 API가 `DRAW_SESSION_NOT_FOUND`를 반환하면 새 세션을 한 번 열고 선택 위치를 순서대로 다시 확정한다. 새 세션의 해석에는 새 요청 ID를 사용한다. 로컬 API에 존재하지 않는 세션의 선택 요청을 한 번 전달한 뒤 인앱 브라우저가 신년운세 종합 해석과 카드별 해석 3개를 표시하는 과정까지 확인했다. 선택 확정 뒤 해석 요청에서 세션을 잃는 경로도 DOM 회귀 검사로 확인한다.

신년운세 결과에서 제목 서체와 세 카드의 순차 등장 간격을 인앱 브라우저로 확인했다. 320×844에서 제목이 한 줄에 들어왔고 가로 넘침은 없었다. 폰트의 로컬 응답과 오프라인 내장을 자동 검사로 확인했다. 실제 모바일 기기와 운영체제의 모션 감소 설정은 브라우저에서 확인하지 않았다.

결과지 양옆 여백에는 크기와 밝기를 달리한 CSS 별빛만 표시한다. 인앱 브라우저 2532×1261 뷰포트에서 한쪽에 17개씩 표시되는 것과 작은 별 및 밝은 별의 대비를 확인했다. 실제 모바일 기기에서는 확인하지 않았다.

<details>
<summary>결과지 이미지 생성 프롬프트</summary>

내장 ImageGen으로 생성하고 WebP로 변환했다.

**`assets/reading-night-sky.webp`**

> Use case: stylized-concept. Asset type: original full-bleed celestial background art for The Star Archive’s scrollable Korean fortune report. Portrait 2:3. The user’s reference is mood guidance: midnight navy, lit astrological engraving, delicate luminous highlights. Design an entirely original composition with two overlapping hand-engraved brass orrery arcs entering from the upper right and sweeping toward the upper center, a tiny pierced golden eight-point star where they intersect, and a much smaller matching arc near the lower left. Deep indigo interstellar sky with exquisite fine stars and soft painterly blue dust at the margins and lower quarter, a few subtle warm glints, near-black rich navy quiet center through most of the image so pale live HTML text will be exceptionally legible. High-end astronomical atlas illustration, polished gold leaf and deep blue-black, textured and dimensional but visually restrained. Ornament built into the art near the outer perimeter. No text, words, letters, logos, UI controls, rulers with text, cards, panels, watermarks, or characters. Full-bleed flat background asset, no mockup.

**`assets/reading-card-frame.webp`**

> Use case: stylized-concept. Asset type: original tarot card frame artwork for a report interface, portrait 2:3 flat edge-to-edge design, use as a shared decorative front frame across the deck. The Star Archive theme is a midnight blue sky and delicately engraved warm gold. Create a finely machined gold-leaf frame with astrolabe flourishes, intricate small curves in the corners, nested hairline rules, and small gold ornaments near the top and bottom edges. Deep ink-blue enamel inset panel, quiet empty unillustrated center for optional live HTML markings; no figures or depiction of a specific tarot card. Elegant antique astronomy instrument, gold foil catching restrained glints against indigo, detailed at the edges and clearly visible at thumbnail size. Exactly one full frame, no surroundings, no perspective or shadows outside it, no text, no numbers, no typography, no watermark.

**`assets/reading-charm-ornament.webp`**

> Use case: stylized-concept. Isolated transparent cutout asset for the narrow left margin of The Star Archive’s dark celestial reading page. Create an original antique astronomy-themed hanging jewelry ornament as a tall, narrow grouping: three exceptionally fine, vertically hanging warm antique gold chains with a few small beads, different lengths, descending from the top edge. One elegant finely engraved crescent moon pendant, one smaller eight-pointed celestial star, and two or three faceted pale smoky blue crystal teardrops which catch and refract tiny points of warm light. Airy vertical rhythm and generous negative space, readable and graceful at 120px wide. Elegant detailed goldsmithing, photographic facets, restrained warm golden glints, cool silvery blues, clean silhouette. Keep the whole charm grouping centered horizontally, fill about 75 percent of canvas width, fitting safely with clear side padding, taller than wide, with the chains reaching the upper edge and all pendants fully visible. Canvas portrait 2:3, background must be truly transparent, no background sky or panel or text or large bloom. The user's reference informs the jewelry palette and hanging motifs, create original artwork.

**`assets/reading-orbit-ornament.webp`**

> Use case: stylized-concept. Isolated transparent cutout asset for the narrow right margin of a midnight-blue celestial reading page. Create an original delicate illustration of two interweaving orbit vortices, arranged along a tall slender diagonal, one centered near the upper right and the other near the bottom left. Multiple very fine antique champagne-gold elliptical lines intertwine with faint blue-silver lines, a luminous little eight-point star at each focal point, sparse tiny star points and two tiny planets. Hand-engraved astral atlas and metallic hairline ink, restrained luminous warmth, exquisite fine detail but clean and readable at 120px wide. Have an asymmetric taper at both ends, ample transparent negative space, no rectangular edge. Center entire motif horizontally with safety margins, occupy about 80 percent of the width and most of the height; portrait 2:3. True transparent background, no opaque backdrop or nebula field, no text, no border, no UI. The user's orbital reference informs the mood and flow; create original art.

**`assets/reading-charm-sky.webp`**

> Use case: stylized-concept. Full-bleed portrait 2:3 environmental panel art for the FAR LEFT SIDE of a wide desktop celestial fortune report. Original composition inspired by the user's hanging crystal/moon reference and The Star Archive's established antique engraved gold orrery background. Fill the majority of the panel with a graceful curtain of six to eight extraordinarily fine gold chains and sparsely spaced crystal beads, beginning at the top and ending at staggered depths from a quarter to nine tenths down. Several recognizable forms, including one exquisite large engraved crescent, a few octagram stars and luminous smoky pale-blue crystal teardrops. Visible across most of the canvas, balanced with deep midnight blue sky between clusters; more visual density along the left and middle, gradually falling to open very dark blue starry space at the right quarter so this edge can blend with a reading interface. Dense detail within the little ornaments, restrained overall spacing. Deep navy and subtle blue nebula dust, muted antique gold, delicate semi-realistic card-game atmospheric polish. Image goes edge to edge, with no panel borders or framing. No text, handwriting, logos, people, UI or typography.

**`assets/reading-orbit-sky.webp`**

> Use case: stylized-concept. Full-bleed portrait 2:3 environmental panel art for the FAR RIGHT SIDE of a wide desktop celestial fortune report. The user's orbital reference is mood guidance for an original continuous celestial chart. Use expansive flowing hairline orbits across most of the canvas, three or four distinct asymmetrical spiraling systems that mingle, fine champagne-gold and faint slate-blue elliptical lines weaving around softly radiant small center stars. Sprinkle delicate pinprick stars, very few miniature moons or planets. Keep markings more active in the middle and outer right, and let the left quarter fall off naturally into deep almost black navy with fine scattered stars to blend inward into the main interface. Deep blue-black midnight atmosphere, contemporary craft with the delicacy of an antique astronomer's engraved atlas, gentle dimensional grain, muted warm gold. Design occupies the entire canvas without framing, no single isolated motif, no text, numbers, logos, people, UI, or typography. No garish purple or neon, no harsh white hotspots.

</details>

Three.js는 도서관의 관측용 황동 고리와 별을 렌더링한다. 장면 효과를 멈춘 상태에서도 별자리를 돌리거나 선택할 수 있어야 한다. 데스크톱과 모바일에서 관측 영역과 책장 명판의 정렬을 확인한다. 모션 감소 설정에서는 고리와 별의 장식 애니메이션을 정지한다. WebGL 2 초기화 실패나 컨텍스트 유실 시 도서관은 일러스트와 돔의 별자리를 표시하고 관측 장치는 2D Canvas로 그린다. Chrome에서 가로 한 바퀴 회전, 세로 방향 천구의 극 통과, 전체 하늘의 별자리 9개, 남쪽 적위의 큰개자리 이동을 확인했다. 390×844, 844×390 뷰포트에서 관측 고리의 표시 범위를 확인했다. 도서관 첫 화면은 데스크톱 Chrome과 390×844 브라우저 뷰포트에서 확인했다. 실제 모바일 기기는 확인 범위에 포함하지 않았다.

## 계산 범위

도서관의 관측 시각 표시와 출생 차트는 태양·달의 지구 중심 황경을 계절점 기준 열대 황도 12궁으로 표시한다. 첫 화면 시계는 KST 기준으로 매초 갱신하며 천체 위치는 기기 시각을 기준으로 분이 바뀔 때 다시 계산한다. 출생 시각은 선택한 국가·도시의 시간대 기록에 따라 UTC로 변환한다. 목록에 없는 지역이나 시계가 되돌아가 두 번 있었던 시각에는 사용자가 당시 UTC 시차를 직접 입력할 수 있다. 리딩에 사용하는 출생 천체는 태양과 달이며, 상승궁과 하우스는 계산 범위 밖이다. 금빛 고리는 시야 방향을 따라 움직이는 관측 장치의 연출이다. 달의 밝은 면은 해당 시각의 조명률을 바탕으로 그린다.

지금 하늘은 해당 날짜의 평균 적도와 춘분점을 기준으로 별과 천체의 지구 중심 적경·적위를 그린다. Hipparcos 식별자와 J2000 좌표를 붙인 밝은 별 57개와 별자리 9개의 대표 연결선을 사용한다. 도서관 돔은 같은 좌표를 극 중심으로 투영해 유리창의 원근에 맞춰 표시한다. 전체 하늘은 천구의 남북 반구를 하나의 원에 투영하며 수록 별자리를 모두 표시한다. 별자리 이름은 IAU 체계를 따른다. 별의 고유운동과 관측지별 가시성은 계산 범위 밖이다.

프론트는 천체판에 계산한 위치와 시각을 표시한다. 로컬 덱에는 카드 ID와 한국어 이름만 있다. 결과지의 `FortuneReport`는 `FortuneReadingSnapshot`에서 화면이 사용하는 필드를 받는다. 카드별 해석은 응답의 순서와 역할을 사용하며, 상단 카드 이름은 응답 카드 ID로 덱 목록에서 조회한다.

프론트는 `POST /api/v1/fortune-draw-sessions`로 운세별 카드 세션을 열고, 선택한 위치를 순서대로 전달해 `PUT /api/v1/fortune-draw-sessions/{sessionId}/selection`으로 확정한다. `POST /api/v1/fortune-readings`로 받은 종합 해석과 카드별 해석을 한 결과지에 표시한다. 출생 원본은 브라우저에만 두고, 확정된 태양 별자리와 운세별 계약이 허용하는 달 정보를 리딩 요청에 사용한다. 오늘의 운세에는 천체판의 리딩 기준 시각을 함께 보낸다. [운세 API 계약](../api/docs/decisions/0010-fortune-readings.md)

| 천체 | 기본 데이터 |
| --- | --- |
| 태양 | JPL이 공개한 지구–달 질량중심 궤도 요소의 근사식으로 지구 중심 위치를 계산한다. |
| 달 | NASA SVS 2026년 표에서 11월 26일 00:00부터 12월 31일 18:00까지 UTC 기준 6시간 간격의 좌표·거리·밝은 비율을 내장하고 중간값을 보간한다. 표 범위 밖에서는 Schlyter 근사 모델을 사용하며 화면에 출처를 구분해 표시한다. |
| 수성·금성·화성·목성·토성 | 지금 하늘에서 JPL 공개 궤도 요소 표 1로 1800~2050년의 근사 위치를 계산한다. |

선택 사항인 `assets/ephemeris.bin`을 생성하려면 NumPy가 설치된 Python과 JPL의 `de440s.bsp` 원본이 필요하다. `front`에서 다음 명령을 실행한다. 생성된 6시간 간격의 DE440s 기반 표가 유효한 날짜에는 이 표를 우선 사용한다. 원본 커널을 확보하지 못한 환경에서는 생성 표를 포함하지 않았으며, 자동 테스트는 합성 이진 데이터로 입력 형식과 우선순위를 확인한다.

```sh
python3 scripts/generate_ephemeris.py /path/to/de440s.bsp assets/ephemeris.bin
npm run build
```

- [JPL 태양계 근사 궤도 요소](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- [NASA SVS 2026년 달 위상 표](https://svs.gsfc.nasa.gov/5587/)
- [NASA JPL DE440s 원본 커널](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp)
- [Paul Schlyter의 천체 위치 계산](https://stjarnhimlen.se/comp/ppcomp.html)
- [IAU 별자리의 정의와 경계](https://www.iau.org/IAU/Astronomy-FAQs/Constellations.aspx)
- [ESA Hipparcos 별 목록](https://cdsarc.cds.unistra.fr/viz-bin/Cat?cat=I%2F239)
- [NASA HEASARC 밝은 별 목록](https://heasarc.gsfc.nasa.gov/W3Browse/catalog/bsc5p.html)
- [USNO 평균 항성시 계산](https://aa.usno.navy.mil/faq/GAST)
- [NOAA 태양 고도와 박명 용어](https://www.gml.noaa.gov/grad/solcalc/glossary.html)
