# 별도서관 공유 서버 배포

## 비공개 준비

`front`에서 Node.js 24와 `npm ci`로 준비한다. `npm run verify`와 [화면 검증](../VERIFICATION.md)을 마친 뒤 아래 명령을 사용한다.

```sh
npm run build:production
bash deploy/stage.sh
```

첫 명령은 로컬 빌드만 한다. 두 번째 명령은 다시 빌드하고 SSH 별칭 `remory`에 접속한다. 서버의 `/opt/star-archive/releases/<UTC 시각>`에 새 디렉터리를 만들고 화면, 실행 파일, 정적 자산, 승인된 카드 JSON, 배포 설정과 검사 코드를 복사한다. 카드 파일은 기본적으로 기존 API 프로젝트의 승인본을 찾는다. 별도 사본은 `STAR_REVIEWED_INPUT`으로 지정한다. 개발용 키, 프로필, 사용 이력과 소스 트리는 복사하지 않는다.

검사는 운영 Caddyfile과 새 사이트 블록을 합쳐 별도 컨테이너에서 검증한다. 이어서 인터넷에 연결되지 않는 임시 네트워크에서 가짜 키, 임시 DB, 별도 Caddy로 접속과 컨테이너 교체를 검사한다. 실제 도메인, 과금되는 해석 요청, 공개 HTTPS는 검사 범위에서 제외한다. 검사만 다시 하려면 서버에서 해당 릴리스의 `smoke.sh`를 sudo로 실행한다.

## 최초 공개

다음은 실제 서비스 전환 절차다. 도메인과 공개 시점이 확정된 후 진행한다.

1. 도메인의 A 레코드를 서버의 고정 IPv4로 연결한다. 서버까지 연결되는 IPv6 주소가 있을 때만 AAAA를 설정한다. 이 구성은 방문자가 Caddy에 직접 접속하는 DNS 전용 구성을 전제로 한다. 추가 CDN을 두면 IP 판별을 먼저 다시 검증한다.
2. 서버의 `/opt/star-archive/shared/reading`에 운영용 해석 서비스 키 한 줄을 설치한다. 소유자는 `root:10001`, 권한은 `0440`이다. 키를 Git, 명령 인수, Compose 환경변수 또는 로그에 넣지 않는다. 로컬의 키 파일을 사용할 때는 아래 명령으로 최초 1회 전달할 수 있다.

   ```sh
   ssh -T remory 'sudo -n sh -ec "set -C; umask 077; cd /opt/star-archive/shared; cat > reading; chown root:10001 reading; chmod 0440 reading"' < .local/openai.key
   ```
3. 서버의 root 셸에서 `RELEASE`에 검증한 릴리스 디렉터리의 시각을 지정한다. `STAR_HOST`에는 소문자 도메인 한 개만 입력한다. 스킴, 포트와 경로는 제외한다.

   ```sh
   cd "/opt/star-archive/releases/${RELEASE:?검증한 릴리스 시각을 지정하세요}"
   export STAR_HOST='<확정한-도메인>'
   printf 'STAR_HOST=%s\n' "$STAR_HOST" > .env
   docker compose config --quiet
   docker compose up -d --wait --wait-timeout 45
   docker compose ps
   ```

4. 기존 Caddy는 관리 API가 꺼져 있고 설정 파일 하나를 직접 마운트한다. 아래 작업은 최초 연결 때만 수행한다. 기존 사이트에 영향을 줄 수 있는 짧은 재시작을 계획한다. 도메인 중복과 기존 설정 변경 여부를 확인하고 기존 파일의 백업과 검증을 먼저 마친다. 기존 파일의 inode를 유지한다.

   ```sh
   set -eu
   conf=/opt/remory/caddy/Caddyfile
   test ! -e Caddyfile.before
   cp -p "$conf" Caddyfile.before
   { cat Caddyfile.before; printf '\n'; sed "s/^archive\.invalid /$STAR_HOST /" Caddyfile.site; } > Caddyfile.next
   image=$(docker inspect remory-prod-https-1 --format '{{.Image}}')
   docker run --rm -i --network none "$image" caddy validate --config - --adapter caddyfile < Caddyfile.next
   cmp "$conf" Caddyfile.before
   cat Caddyfile.next > "$conf"
   docker restart remory-prod-https-1
   ```

5. 두 사이트의 HTTPS 응답을 확인한다. 사용량 조회에는 실제 해석 요청이 발생하지 않는다. 리모리 배포 자동화에서 Caddyfile을 다시 만드는 경우 새 사이트 블록도 보존한다.

   ```sh
   curl -fsSI https://remory.kr/
   curl -fsSI "https://$STAR_HOST/"
   curl -fsS -H "Origin: https://$STAR_HOST" -H 'Content-Type: application/json' \
     -d '{}' "https://$STAR_HOST/guest/press/usage"
   ```

## 운영과 복구

- 별도서관은 호스트 포트를 열지 않는다. Caddy와 `remory-prod_https-public`만 공유하고 리모리 DB 네트워크에 연결하지 않는다. Caddy의 실제 컨테이너 이름이 바뀌면 `STAR_PROXY_HOST`도 갱신한다. 리모리에서 공유 네트워크를 삭제하는 `compose down`은 피한다.
- 요청마다 HTML을 다시 만들지 않는다. 외부 해석 동시 호출은 최대 4개다. 한도에 걸린 요청은 무료 횟수를 차감하지 않는다. 이 한도는 일별 비용 상한을 보장하지 않는다.
- 사용량은 `/opt/star-archive/shared/data/press-usage.sqlite`에 저장한다. SQLite 온라인 백업 또는 앱을 중지한 뒤의 파일 사본으로 백업한다. 프로필과 읽은 기록은 브라우저의 도메인별 저장소에 남는다.
- 후속 배포는 새 릴리스에서 기존 `.env`를 복사한 후 같은 프로젝트 이름으로 `docker compose up -d --wait --wait-timeout 210`을 실행한다. 앱만 교체하며 이전 릴리스와 공유 데이터는 남긴다. 키 교체 시 컨테이너를 다시 만든다.
- 앱 복구는 직전 릴리스에서 같은 명령을 실행한다. 최초 연결을 취소하려면 이후 다른 변경이 없음을 확인한 뒤 `cat Caddyfile.before > /opt/remory/caddy/Caddyfile`로 복구하고 `docker restart remory-prod-https-1`을 실행한다. 리모리 HTTPS를 확인한 뒤 별도서관 릴리스에서 `docker compose stop`을 실행한다.

## 관리자 기능

운영 키를 설치하기 전에는 `/admin`과 관련 API가 404를 반환한다. 운영 키는 로컬 개발 키 및 외부 해석 키와 따로 만든다. 서버 root 셸에서 아래 명령을 실행하면 기존 키를 덮어쓰지 않고 생성할 수 있다.

```sh
(
  set -euC
  umask 077
  cd /opt/star-archive/shared/data
  openssl rand -hex 32 > admin.key
  chown root:10001 admin.key
  chmod 0440 admin.key
)
```

검증한 릴리스를 적용하고 컨테이너를 다시 시작하면 앱이 `/data/admin.key`를 읽는다. 운영 도메인의 HTTPS `/admin`에서 키로 로그인한다. 키 파일은 데이터 디렉터리 안에 있으므로 백업 접근 권한도 제한한다. 키를 교체하거나 제거한 경우 서버를 다시 시작한다. 세션은 초기화되고 기존 차단은 유지된다.

관리자 IP와 방문자 IP는 기존 Caddy의 `X-Real-IP` 덮어쓰기와 프록시 피어 검증을 함께 사용한다. 상태 점검은 컨테이너 내부의 `HEAD /healthz`로 수행한다. 차단을 시험할 때는 관리자와 다른 네트워크를 사용한다. [초기화와 이력 관리](../VERIFICATION.md#관리자-페이지)를 참고한다.

### 갱신 자료와 암호화 키

온라인 운세 요청 본문에는 카드, 천체 정보 및 고민 상담 질문이 들어 있다. 원본 요청과 최신 갱신 결과는 사용자별로 발급한 조회 키와 별도로 서버에서 암호화한다. 첫 실행에 `/data/press-usage.sqlite.replay-key`를 생성하며 권한은 `0600`이다. 이 파일은 로그인 키나 외부 API 키 교체와 관계없이 유지한다. 서버 이전 시 DB와 같은 시점의 키를 복원한 후 기동한다. 키를 잃으면 기존 요청과 갱신 결과를 복호화할 수 없다.

‘API 사용량’의 원문 조회 기능 적용 이후 새로 요청한 오늘·신년·종합 운세는 요청 본문과 모델 답변을 호출별로 암호화해 보관한다. 같은 키를 사용하며 갱신한 호출의 본문도 최초 이용 기록이 만료되면 삭제한다. 이전 이용 기록을 갱신해도 열람 대상에 포함되지 않는다. 고민 상담은 재요청에 필요한 자료만 암호화하고 관리자 열람용 본문을 저장하지 않는다.

키는 DB 사본과 분리해 접근을 제한한다. 운영 DB에서는 최초 이용일을 포함한 한국 날짜 90일 이후에 요청과 갱신 결과를 삭제한다. 백업 또는 복제본을 만드는 경우에도 이 기간을 넘겨 원문을 복구할 수 없도록 보관 정책을 적용한다. 갱신 기능 도입 전의 이용 기록에는 원본이 없다. 관리자 이력에서 갱신 버튼이 표시되지 않는 것이 정상이다.
