import {ConcernView} from './concern-view';
// The observatory controller draws into these canvases and manages the two pickers.
export function HomeView({ hidden }: { hidden: boolean }) {
  return (
    <section className="scene birth" id="birth" hidden={hidden} aria-label="천문 도서관">
      <div className="study" id="study">
        <div className="study-scene" aria-hidden="true">
          <canvas id="library-dome"></canvas>
        </div>
      </div>
      <SkyExplorer />
      <BirthDialog />
    </section>
  );
}

function SkyExplorer() {
  return (
      <section className="sky-explorer" id="sky-explorer" aria-label="지구 중심에서 본 현재 하늘">
        <div className="observatory-clock">
          <span className="observation-label"><i aria-hidden="true"></i> 지구 중심</span>
          <time id="sky-time" aria-label="현재 관측 시각"></time>
          <button type="button" className="constellation-action" id="study-motion">장면 멈추기</button>
        </div>
        <nav className="study-menu" aria-label="운세 선택">
          <ul className="study-fortunes" id="fortune-options"></ul>
          <ConcernView />
        </nav>
        <div className="sky-scene">
          <div className="sky-view" id="sky-view" role="region" tabIndex={0} aria-label="지금의 하늘" aria-describedby="sky-guide">
            <div className="constellation-targets" id="constellation-targets" role="group" aria-label="하늘에서 별자리 찾기"></div>
            <div className="constellation-tooltip" id="constellation-tooltip" hidden>
              <span id="constellation-tooltip-name"></span>
              <button type="button" className="constellation-action" id="visit-constellation" hidden>이 별자리로 이동 <span aria-hidden="true">↗</span></button>
            </div>
          </div>
          <div className="sky-readout">
            <p id="live-constellation-detail" className="live-constellation-detail" role="status" aria-atomic="true"></p>
            <div className="sky-caption">
              <p id="sky-guide">끌거나 방향키로 회전</p>
              <output id="sky-direction" aria-live="off" aria-label="시야의 적경과 적위"></output>
            </div>
            <button className="reset-sky constellation-action" id="reset-sky" type="button" hidden><span aria-hidden="true">⟲</span> 전체 하늘</button>
          </div>
        </div>
        <div className="observatory-dock">
          <div className="live-constellation-strip">
            <h2 id="live-constellation-heading">별자리</h2>
            <div id="live-constellations" className="live-constellations" role="group" aria-labelledby="live-constellation-heading"></div>
          </div>
          <div className="sky-ledger">
            <p className="zodiac-caption" title="계절점을 기준으로 황도를 12구간으로 나눠 표시합니다.">열대 황도대</p>
            <div className="observation-positions" id="sky-positions" role="group" aria-label="열대 황도대에서의 현재 태양과 달 위치">
              <button type="button" id="inspect-sun" aria-pressed="false" aria-controls="planet-inspection" disabled>
                <span className="planet-disc planet-disc-sun" aria-hidden="true"></span>
                <span className="planet-title">태양 <b id="sun-sign"></b></span>
              </button>
              <button type="button" id="inspect-moon" aria-pressed="false" aria-controls="planet-inspection" disabled>
                <span className="planet-disc planet-disc-moon" aria-hidden="true"></span>
                <span className="planet-title">달 <b id="moon-sign"></b></span>
              </button>
            </div>
            <aside className="planet-inspection" id="planet-inspection" hidden>
              <canvas width="240" height="240" id="planet-preview" aria-hidden="true"></canvas>
              <div>
                <h2 id="planet-name"></h2>
                <p id="sky-detail"></p>
                <p id="sky-source"></p>
              </div>
            </aside>
          </div>
        </div>
      </section>
  );
}

function BirthDialog() {
  return (
      <dialog className="birth-dialog" id="birth-dialog" aria-labelledby="fortune-heading">
        <div className="fortune-entry">
          <div className="birth-form-header">
            <h2 id="fortune-heading"></h2>
            <button type="button" className="close-scope" id="close-birth" aria-label="운세 입력 닫기"></button>
          </div>
          <form id="birth-form" className="birth-form" aria-labelledby="fortune-heading" aria-describedby="fortune-intro" noValidate hidden>
            <p className="fortune-intro" id="fortune-intro"></p>
            <div className="birth-field">
              <label htmlFor="profile-choice">이 브라우저의 프로필</label>
              <select id="profile-choice" defaultValue=""><option value="">직접 입력</option></select>
            </div>
            <div className="birth-field">
              <label id="birth-date-label" htmlFor="birth-date-trigger">생년월일</label>
              <input type="date" id="birth-date" name="date" min="1900-01-01" required hidden />
              <button type="button" className="birth-picker-trigger" id="birth-date-trigger" aria-labelledby="birth-date-label birth-date-display" aria-controls="birth-date-panel" aria-expanded="false">
                <i className="birth-picker-icon birth-picker-icon--date" aria-hidden="true"></i>
                <span id="birth-date-display">날짜 선택</span>
              </button>
              <div className="birth-picker-panel" id="birth-date-panel" role="group" aria-label="생년월일 달력" hidden></div>
            </div>
            <div className="birth-field">
              <div className="time-label">
                <label id="birth-time-label" htmlFor="birth-time-trigger">태어난 시간</label>
                <label className="check"><input type="checkbox" id="unknown-time" name="unknown" /> 시간 모름</label>
              </div>
              <input type="time" id="birth-time" name="time" required hidden />
              <button type="button" className="birth-picker-trigger" id="birth-time-trigger" aria-labelledby="birth-time-label birth-time-display" aria-controls="birth-time-panel" aria-expanded="false">
                <i className="birth-picker-icon birth-picker-icon--time" aria-hidden="true"></i>
                <span id="birth-time-display">시간 선택</span>
              </button>
              <div className="birth-picker-panel" id="birth-time-panel" role="group" aria-label="출생 시간 선택기" hidden></div>
            </div>
            <div className="birth-field">
              <label htmlFor="birth-zone">출생 지역</label>
              <select id="birth-zone" name="zone" defaultValue="Asia/Seoul">
                <option value="Asia/Seoul">한국</option>
                <optgroup label="아시아">
                  <option value="Asia/Tokyo">일본</option>
                  <option value="Asia/Shanghai">중국</option>
                  <option value="Asia/Taipei">대만</option>
                  <option value="Asia/Bangkok">태국</option>
                  <option value="Asia/Ho_Chi_Minh">베트남</option>
                  <option value="Asia/Singapore">싱가포르</option>
                  <option value="Asia/Kolkata">인도</option>
                </optgroup>
                <optgroup label="북미">
                  <option value="America/New_York">미국 · 뉴욕</option>
                  <option value="America/Chicago">미국 · 시카고</option>
                  <option value="America/Denver">미국 · 덴버</option>
                  <option value="America/Los_Angeles">미국 · 로스앤젤레스</option>
                  <option value="Pacific/Honolulu">미국 · 호놀룰루</option>
                  <option value="America/Toronto">캐나다 · 토론토</option>
                  <option value="America/Vancouver">캐나다 · 밴쿠버</option>
                </optgroup>
                <optgroup label="유럽">
                  <option value="Europe/London">영국 · 런던</option>
                  <option value="Europe/Paris">프랑스</option>
                  <option value="Europe/Berlin">독일</option>
                </optgroup>
                <optgroup label="오세아니아">
                  <option value="Australia/Sydney">호주 · 시드니</option>
                  <option value="Australia/Perth">호주 · 퍼스</option>
                  <option value="Pacific/Auckland">뉴질랜드 · 오클랜드</option>
                </optgroup>
                <option value="manual">다른 지역 · UTC 시차 직접 입력</option>
              </select>
            </div>
            <div className="birth-field" id="manual-zone" hidden>
              <label htmlFor="birth-offset">출생 당시 UTC 시차 <small>(예 +05:45)</small></label>
              <input id="birth-offset" name="offset" type="text" maxLength={6} placeholder="+05:45" autoComplete="off" spellCheck={false} disabled />
            </div>
            <details><summary>이 브라우저에 기억하기</summary>
              <p>저장하면 이 브라우저를 쓰는 다른 사람도 출생 정보를 볼 수 있어요. 공용 기기에서는 직접 입력을 이용해 주세요.</p>
              <label htmlFor="profile-alias">프로필 별칭</label>
              <input id="profile-alias" maxLength={40} autoComplete="off" />
              <button type="button" id="profile-save">입력한 프로필 저장</button>
              <button type="button" id="profile-delete">선택한 프로필 삭제</button>
              <button type="button" id="profile-clear">모두 지우기</button>
              <p role="status" id="profile-status"></p>
            </details>
            <button type="submit" className="constellation-action constellation-action--primary"><span id="birth-submit-label"></span> <span className="scope-arrow" aria-hidden="true"></span></button>
            <p id="form-error" className="form-error" role="alert"></p>
          </form>
        </div>
      </dialog>
  );
}
