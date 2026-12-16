const phases = {
  NEW_MOON:'삭(새달)', WAXING_CRESCENT:'초승달', FIRST_QUARTER:'상현달', WAXING_GIBBOUS:'차오르는 달',
  FULL_MOON:'보름달', WANING_GIBBOUS:'기우는 달', LAST_QUARTER:'하현달', WANING_CRESCENT:'그믐달',
};
const angles = {CONJUNCTION:'합', SEXTILE:'육각', SQUARE:'사각', TRINE:'삼각', OPPOSITION:'충'};
const themes = {
  'SW08:UPRIGHT':['막막한 날에는 이미 정해진 조건과 아직 물어보지 않은 일을 나눠 보는 게 먼저예요.',
    '답장을 쓰다 손이 멈췄다면, 상대가 어렵다고 말한 일과 내가 어려울 거라 짐작한 일이 섞여 있을 수 있어요. 둘 사이에 남은 여백이 오늘 다시 볼 선택지입니다.'],
  'SW08:REVERSED':['계획이 달라져 마음이 복잡하다면, 그 변화 덕에 새로 보이는 선택도 있을 수 있어요.',
    '약속 시간이 바뀌면 처음에는 일정 전체가 꼬인 듯 느껴질 수 있습니다. 잠시 뒤에는 전에는 어려웠던 다른 시간도 눈에 들어올지 몰라요.'],
};
function dailyLead(text) {
  const endings=[['한다.','하는'],['본다.','보는'],['살핀다.','살피는'],['고른다.','고르는'],
    ['나눈다.','나누는'],['찾는다.','찾는'],['적는다.','적는'],['가른다.','가르는'],
    ['바꾼다.','바꾸는'],['알아차린다.','알아차리는'],['만든다.','만드는'],['세운다.','세우는'],
    ['남긴다.','남기는'],['좁힌다.','좁히는'],['밝힌다.','밝히는'],['둔다.','두는'],
    ['떠올린다.','떠올리는'],['드러낸다.','드러내는']];
  const ending=endings.find(([from])=>text.endsWith(from));
  return ending && !/[.!?。].+\S/u.test(text)
    ? '오늘은 '+text.slice(0,-ending[0].length)+ending[1]+' 일이 먼저예요.' : text;
}
export function dailyReading(report, knownTime) {
  const detail=report.cards[0];
  const validDay=report.period?.timeZone==='Asia/Seoul' && report.period.startDate===report.period.endDate
    && /^\d{4}-\d{2}-\d{2}$/.test(report.period.startDate);
  const day=validDay?report.period.startDate:null;
  const limited={day,lead:'이 자리에는 선택한 주제에 적용할 카드 풀이가 충분하지 않아요.',sky:[],evidence:[],scene:null,fallback:false};
  if(report.fortuneType!=='DAILY'||report.cards.length!==1||detail?.role!=='TODAY')return limited;
  if(detail.interpretationPolicy==='CARD_NOT_IN_RELEASE')return {...limited,lead:'이 카드 방향에는 아직 발행된 풀이가 없어요.'};
  const {cardId,orientation}=detail.card;
  if(!['UPRIGHT','REVERSED'].includes(orientation))return limited;
  const policy=detail.interpretationPolicy;
  const situational=['ROMANCE','RECONNECTION','CAREER','MONEY','RELATIONSHIPS'].includes(report.topic);
  const validPolicy=report.topic==='GENERAL'?policy==='GENERAL':situational&&['SPECIFIC','GENERAL_FALLBACK'].includes(policy);
  const id='TAROT:'+cardId+':'+orientation;
  const matches=report.evidence.filter(e=>e.kind==='TAROT'&&e.id===id);
  if(!validPolicy||!detail.evidenceIds?.includes(id)||matches.length!==1||!matches[0].text?.trim())return limited;
  const cardEvidence=matches[0];
  const evidence=[cardEvidence],sky=[];
  const cited=new Set();
  for(const connection of detail.celestialConnections){
    if(connection.evidenceIds?.includes(id))for(const ref of connection.evidenceIds)cited.add(ref);
  }
  for(const e of report.evidence){
    if(!day||e.kind!=='ASTROLOGY'||!cited.has(e.id)||!e.text||report.evidence.filter(x=>x.id===e.id).length!==1)continue;
    const moon=report.celestial?.dailyMoon;
    const aspect=report.celestial?.dailyNatalMoonAspect;
    if(e.id.startsWith('LOCAL:LUNAR_PHASE:') && e.id!=='LOCAL:LUNAR_PHASE:'+moon?.phase)continue;
    if(e.id.startsWith('LOCAL:MOON_ASPECT:') && e.id!=='LOCAL:MOON_ASPECT:'+aspect?.aspect)continue;
    if(moon?.id==='FACT:DAILY:MOON'&&e.factIds?.includes(moon.id)&&Object.hasOwn(phases,moon.phase)){
      sky.push({id:e.id,fact:'이 리딩의 기준 시각에 달의 위상은 '+phases[moon.phase]+'이에요.',symbol:e.text,
        values:[['위상 황경차',moon.phaseLongitudeDeg,'°'],['조명률',Number.isFinite(moon.illuminatedFraction)?100*moon.illuminatedFraction:null,'%']]});
      evidence.push(e);
    }else if(knownTime&&report.celestial?.natal?.some(n=>n.body==='MOON')&&aspect?.id==='FACT:DAILY:NATAL_MOON_ASPECT'&&aspect.transitBody==='MOON'&&aspect.natalBody==='MOON'&&e.factIds?.includes(aspect.id)&&Object.hasOwn(angles,aspect.aspect)){
      sky.push({id:e.id,fact:'기준 시각의 달과 출생 당시 달이 있던 자리 사이에는 '+angles[aspect.aspect]+'에 해당하는 각이 있어요.',symbol:e.text,
        values:[['황경 간격',aspect.separationDeg,'°'],['기준 각',aspect.aspectAngleDeg,'°'],['오브',aspect.orbDeg,'°']]});
      evidence.push(e);
    }else if(report.celestial?.natal?.some(n=>(n.body==='SUN'||(knownTime&&n.body==='MOON'))&&n.id&&e.factIds?.includes(n.id))){
      evidence.push(e);
    }
  }
  const reviewed=report.versions?.knowledgeSha256==='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e';
  let example=reviewed && policy==='GENERAL' && cardEvidence.text===detail.symbolism && themes[cardId+':'+orientation];
  if(reviewed && policy==='SPECIFIC' && report.topic==='MONEY' && cardId==='PE01' && orientation==='REVERSED'
      && cardEvidence.text==='표시된 혜택에 적용 기간과 수수료·유지비를 적고, 내가 실제로 쓸 혜택이 얼마인지 확인한다.') {
    example=['오늘은 혜택의 크기보다 내가 실제로 쓸 수 있는 몫이 먼저예요. 적용 기간과 유지비에 따라 같은 혜택도 달라질 수 있어요.',
      '할인 안내를 읽을 때 내게 필요한 날에도 적용되는지, 이용료를 내고도 남는 혜택인지에 따라 처음 보인 금액의 뜻이 달라질 수 있습니다.'];
  }
  return {day,lead:example?example[0]:policy==='SPECIFIC'?cardEvidence.text:dailyLead(cardEvidence.text),sky,evidence,
    scene:example?example[1]:null,fallback:policy==='GENERAL_FALLBACK'};
}

const dailyStories = {
  "TAROT:SW01:UPRIGHT": {
    phrasing: {"openings": ["달력에서 같은 날짜를 짚어도", "날짜 하나를 먼저 골라 놓으면"], "endings": ["빈칸으로 보이는 날과 실제로 비울 수 있는 날 사이에 차이가 있을 수 있어요.", "누가 그 시간을 내야 하는지는 대화에서 빠지기 쉬워요."]},
    title: "결정할 일이 또렷해지는 날",
    meaning: "모호한 쟁점을 선명한 말로 정리하되 결단이 주변에 미칠 영향도 함께 살핀다.",
    paragraphs: [
      "오늘은 무엇을 결정해야 하는지가 또렷해질수록, 그 결정이 누구에게 닿는지도 눈에 들어올 수 있어요.",
      "가령 함께 일정을 잡으며 ‘빨리 정하자’는 말만 오간다면, 날짜를 고르는 일과 그날 시간을 비워야 하는 사람의 사정은 조금 다른 문제예요. 어느 쪽을 이야기하는지 분명해지면, 결론을 서두르지 않아도 다음 말이 한결 쉬워질 수 있어요."
    ]
  },
  "TAROT:PEQU:REVERSED": {
    phrasing: {"openings": ["원고를 펼쳐 보기 전에는", "몇 쪽인지 모르는 동안에는"], "endings": ["잠깐 읽는 일과 저녁 내내 읽는 일이 같은 부탁처럼 들릴 수 있어요.", "‘좀 봐 달라’는 한마디가 실제 분량보다 더 크게 들릴 수 있어요."]},
    "title": "조금만 내어 주어도 되는 날",
    "meaning": "쓸 수 있는 자원이 불확실하다고 느낄 때, 현실의 부족과 걱정이 키운 판단을 구분한다.",
    "paragraphs": [
      "오늘은 작은 부탁 하나가 내 시간 전부를 가져갈 것처럼 느껴질 수 있어요. 펜타클 여왕이 거꾸로 놓인 날엔 내 몫의 여유가 줄었다는 느낌이 먼저 와서, 상대의 말이 끝나기도 전에 마음속으로 거절하고 싶어질 수 있거든요.",
      "퇴근길에 “이 원고 좀 봐 줄래?” 하는 연락이 온다면 첫 장만 읽어 달라는 건지, 처음부터 끝까지 봐 달라는 건지 아직 모르잖아요. 분량이 보이고 나면 부담스럽던 연락도 조금 다르게 느껴질 수 있어요."
    ]
  },
  "TAROT:PEQU:UPRIGHT": {
    phrasing: {"openings": ["만날 곳을 내가 골라도 되는 순간에는", "어디가 편한지 묻는 그 한마디에"], "endings": ["늘 약속에 맞추느라 들였던 내 시간도 떠오를 수 있어요.", "편한 곳의 이름 하나쯤은 먼저 말해 보고 싶어질 수 있어요."]},
    "title": "챙기는 마음이 돌아오는 날",
    "meaning": "자원을 넉넉하게 쓰는 일과 자신의 기반을 돌보는 일을 함께 계획해, 오래 지속할 수 있는 돌봄을 고른다.",
    "paragraphs": [
      "오늘은 먼저 내어 준 다정함이 뜻밖에 내 쪽의 여유로 돌아올 수 있어요. 바로 선 펜타클 여왕은 호의가 한 사람의 몫으로 굳지 않을 때 더 오래 이어지는 관계를 보여줘요.",
      "늘 내가 시간을 맞추던 약속에서 상대가 먼저 “오늘은 네가 편한 데서 보자”고 할 수도 있어요. 약속 장소 하나가 바뀐 것뿐인데, 오늘은 그 작은 배려가 한동안 마음에 남겠어요. 내가 누군가를 챙기는 데 익숙한 만큼, 나도 챙김받고 싶었다는 걸 알아차릴 수 있으니까요."
    ]
  },
  "TAROT:SW08:UPRIGHT": {
    phrasing: {"openings": ["빈칸 하나만 보고 있으면", "서명을 받을 길이 당장 보이지 않으면"], "endings": ["서류 한 장이 막힌 것과 접수 자체가 끝난 것이 같은 말처럼 들릴 수 있어요.", "아직 묻지 못한 일까지 이미 거절당한 것처럼 느껴질 수 있어요."]},
    "title": "막힌 줄 알았던 길에 틈이 보이는 날",
    "meaning": "움직일 수 없다고 느낄 때 현실의 제한과 아직 확인하지 않은 가능성을 나누어 본다.",
    "paragraphs": [
      "오늘은 이미 끝났다고 생각했던 일에 다른 길이 보일 수 있어요. 눈이 가려진 소드 8의 인물처럼, 막힌 곳 하나를 보고 나머지 길도 닫혀 있다고 짐작하기 쉬운 날이에요.",
      "가령 신청서에 서명 한 칸이 비어 있고 담당자가 자리를 비웠다면, 이번엔 글렀다고 느낄 수 있어요. 그런데 안내문에 적힌 건 접수 마감까지고, 서명을 나중에 보완할 수 있는지는 아직 아무도 답해주지 않았어요. 오늘의 작은 반전은 일이 단번에 풀리는 데보다, 더 물어볼 곳이 남아 있었다는 데 있을지 몰라요."
    ]
  }
};

export function dailyNarrative(report, knownTime) {
  const reading=dailyReading(report,knownTime);
  const evidence=reading.evidence[0];
  const view={...reading,title:'오늘의 흐름',paragraphs:[reading.lead,reading.scene].filter(Boolean),sky:[],evidence:evidence?[evidence]:[]};
  const story=evidence && dailyStories[evidence.id];
  if (!story || evidence.text!==story.meaning || report.topic!=='GENERAL'
      || report.cards[0].interpretationPolicy!=='GENERAL'
      || report.versions?.knowledgeSha256!=='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e') return view;
  const phase=evidence.id==='TAROT:PEQU:REVERSED' && reading.sky.find(s=>s.id==='LOCAL:LUNAR_PHASE:WAXING_CRESCENT'
      && s.symbol==='오늘의 성찰 초점은 ‘지금 할 수 있는 작은 첫 시도를 고르는 것’이에요.');
  return {...view,phrasing:story.phrasing,title:story.title,paragraphs:phase?[...story.paragraphs,'오늘의 초승달은 전부를 약속하지 않아도 시작할 수 있다는 쪽에 힘을 실어요. “첫 장은 오늘 볼 수 있어.” 그 정도의 답이면, 내 저녁을 지키면서도 상대에게 마음을 건넬 수 있겠어요.']:story.paragraphs,
    sky:phase?[{...phase,summary:'작게 시작한다는 초승달의 상징을, 부탁 전체 대신 첫 장만 함께 보는 장면에 연결했어요.'}]:[]};
}
