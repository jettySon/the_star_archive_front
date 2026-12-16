const spread=[['YEAR_THEME','SW08','UPRIGHT'],['OPPORTUNITY','MA03','UPRIGHT'],['ACTION_DIRECTION','PE01','REVERSED']];
const releaseSHA='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e';
export function reviewedRelease(report) {
  return report.versions?.knowledge==='tarot-78-v7-r4' && report.versions.knowledgeSha256===releaseSHA;
}
export function reviewedSpread(report){
  if(report.fortuneType!=='NEW_YEAR_2027' || report.topic!=='GENERAL' || !reviewedRelease(report) || report.period?.startDate!=='2027-01-01'
    || report.period?.endDate!=='2027-12-31' || report.period?.timeZone!=='Asia/Seoul' || report.cards.length!==3)return false;
  return spread.every(([role,id,orientation],i)=>{
    const d=report.cards[i],ref='TAROT:'+id+':'+orientation;
    return d.role===role && d.card.cardId===id && d.card.orientation===orientation
      && d.interpretationPolicy==='GENERAL' && d.evidenceIds?.includes(ref)
      && report.evidence.some(e=>e.kind==='TAROT' && e.id===ref && e.text);
  });
}
export const stories={
  saturn:{
    lead:'맡을 일을 나누어야 내 시간도 남을 수 있는 해입니다. 어디까지 도울 수 있는지 서로 알게 되면, 좋은 마음으로 시작한 일도 오래 이어지기 쉬워요.',
    name:'토성', symbol:'점성술에서는 이 사각을 책임과 한계가 부딪히는 상징으로 읽습니다. 소드 8은 빠져나갈 길이 좁아 보이는 마음을, 여황제는 돌봄이 이어질 조건을 비춥니다.',
    cards:['작은 도서관 반납대에서 두 사람이 마감표를 봅니다. 빈칸은 하루인데 나머지 날도 내 몫처럼 느껴질 수 있어요. 동료가 함께 맡을 칸에 이름을 적으면, 막연하던 부담에도 가장자리가 생깁니다.',
      '반납대에 귤 두 개가 놓여 있습니다. 한 사람이 수레를 정리하는 동안 다른 사람이 반납 기록을 마친다면, 둘 다 잠깐 앉아 귤을 나눌 틈이 생길 수 있어요.',
      '문을 닫고 수레까지 밀어 넣으면 막차가 빠듯할 수 있습니다. 마감표에 수레와 문단속을 따로 적는 작은 차이가, 도와주고 싶은 마음과 제때 돌아갈 시간을 함께 지켜 줍니다.'],
    ending:'별의 도서관이 이 장에 남기는 것은 마감표 옆에서 서두르지 않고 나눈 귤 한 조각입니다.'
  },
  jupiter:{
    lead:'혼자 보면 두 가지뿐이던 선택에 다른 길이 보일 수 있는 해입니다. 먼저 해 본 사람 곁에서 잠깐 경험해 보는 것만으로도, 무엇을 더 해 보고 싶은지 분명해질 수 있어요.',
    name:'목성',symbol:'점성술에서는 이 삼각을 배움과 도움을 통해 선택의 폭이 넓어지는 상징으로 읽습니다. 소드 8이 비추는 막막함 옆에, 여황제가 뜻하는 자랄 자리가 생깁니다.',
    cards:['공방 작업대에서 처음 온 사람과 먼저 배운 사람이 흙 한 덩이를 사이에 두고 앉습니다. 한 달 과정을 신청하거나 돌아가야 하는 줄 알았는데, 옆 사람이 자기 판을 밀어 주면 한 번 빚어 볼 자리가 생깁니다.',
      '두 사람 사이로 물그릇이 옮겨 옵니다. 옆 사람도 자기 흙을 주무르기 시작하면, 서툰 손을 평가받는 기분보다 함께 배우는 즐거움이 앞설 수 있어요.',
      '작업대의 작은 요금표에는 굽는 비용이 따로 적혀 있습니다. 오늘은 흙을 다시 뭉쳐 봐도 괜찮다는 걸 알면, 호기심을 큰 약속으로 바꾸지 않고 간직할 수 있어요.'],
    ending:'별의 도서관은 두 사람 사이에 남은 흙 한 덩이에서 이 장을 덮습니다.'
  }
};
