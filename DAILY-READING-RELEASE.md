> 이전 1장 리딩 출시 후보의 기록입니다. 현재 화면의 실행과 검증은 [검증 안내](VERIFICATION.md)를 따릅니다.

# 오늘의 운세 한 장 출시 후보

기준 작업본은 front `4e04f9e`, api `7c6042e`와 아래 변경이다. 진입점은 Node 서버의 `/`다. 독립 HTML은 해석 API를 사용하지 않는다.

## 파일 선정

| 현재 상태 | 경로 | 배송 판단 |
|---|---|---|
| front 추적 파일 수정 | `server.mjs`, `src/app.tsx`, `src/deck-view.tsx`, `src/reading-view.tsx`, `src/reading.mjs`, `src/view-model.ts`, `assets/cards.json`, `styles.css` | 세션 프록시·화면 전환·선택·결과·덱과 스타일을 검증한 조합으로 포함 |
| front 미추적 | `src/fortune-api.ts` | 앱이 직접 import하는 클라이언트. 배송 목록에 포함 |
| front 검증 | `test/reading.test.mjs`, `test/flow.dom.mjs`, `VERIFICATION.md` | 회귀 검사와 검증 안내. 서비스 실행에는 불필요 |
| front 미추적 선택 자산 | `assets/{armillary,celestial-orbits,celestial-orbits-mobile,first-sky,fortune-study,observatory,reading-charm-ornament,reading-charm-sky,reading-orbit-ornament,reading-orbit-sky,study-materials,twilight}.webp` | 12개 모두 제외한 복제본에서 한 장 경로 통과 |
| front 생성물·미리보기 | `dist/`, `the-star-archive.html`, `node_modules/` | 후보 소스에서 제외 |
| api 추적 소스 수정 | `AstronomyEngineEphemeris.java`, `ChartController.java`, `RequestJson.java`, `SkyController.java`, `ChartPreviewService.java`, `EphemerisPort.java` | 천체·차트 변경이 함께 있는 상태에서 검증했다. 한 장 출시를 이유로 이 변경을 일괄 반영하지 않는다. API HEAD 단독과의 기능 동등성은 별도 검증 대상 |
| api 테스트·문서 | `ChartPreviewContractTest.java`, `SkyContractTest.java`, `HorizonsAccuracyTest.java`, `harness/reference/horizons/venus-mars/{requests,venus,mars}.json`, `README.md`, `docs/api-contract.yaml`, `docs/decisions/0003-sky-api-pilot.md`, `docs/decisions/0004-chart-preview.md`, `docs/verification.md` | 천체 변경에 딸린 검증·계약 자료로 별도 검토 |
| 내부 자료 | `.local/`, `.env`, DB 덤프·로그·기존 JAR | 저장소 배송에서 제외. 승인 JSON 하나만 런타임에 별도 공급 |

## 지식 공급과 DB 등록

승인된 로컬 입력은 API 기준 `.local/knowledge-expansion/release-preparation/publication-v7-r4/tarot-78-v7-r4.json`이다. 공급받은 사본은 웹 공개 디렉터리 밖에 같은 파일명으로 둔다. 아래 명령은 공급 디렉터리에서 실행하며 실패하면 등록을 중단한다.

```sh
echo '713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e  tarot-78-v7-r4.json' | shasum -a 256 -c -
```

API 실행 시 `mysql` 프로필, `KNOWLEDGE_RELEASE_DIRECTORY`에 공급 디렉터리 절대 경로, `KNOWLEDGE_RELEASE_VERSION=tarot-78-v7-r4`를 지정한다. DB 연결값은 대상 환경에서 주입한다. Flyway V1~V4 성공 후 대상 DB의 `knowledge_release`에서 동일 버전을 먼저 조회한다. 행이 없을 때만 아래 등록문을 실행한다. 기존 행이면 상태와 해시가 정확히 일치하는지 확인하고 불일치 시 중단한다.

```sql
SELECT version, state, content_sha256
FROM knowledge_release WHERE version = 'tarot-78-v7-r4';

INSERT INTO knowledge_release (id, version, title, state, content_sha256)
VALUES (UUID(), 'tarot-78-v7-r4', '별도서관 타로 지식 v7-r4', 'PUBLISHED',
        '713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e');
```

등록 뒤 위 SELECT로 확인한다. 로컬 검증에서는 API를 `127.0.0.1:18480`에 바인딩하고 프론트에서 `PORT=18473 FORTUNE_API_URL=http://127.0.0.1:18480 node server.mjs`를 실행한다. 브라우저의 `/`에서 오늘의 운세 → 가상 출생 정보 → 천체판 → 한 장 선택 → 한국어 결과·성찰 질문·근거 펼치기를 확인한다. 세션 생성 201, 선택 200, 해석 200, 응답의 지식 버전·SHA와 등록값 일치, 템플릿 `ko-fortune-v7`가 통과 조건이다.

2026-12-14 격리 MySQL 검증에서 이 경로가 통과했다. 후보 반영 전 front HEAD만 복제한 검증에서는 첫 화면 200, 운세 세션 POST 404였다. 현재 파일 목록을 기록하는 것으로 Git HEAD는 바뀌지 않는다.
