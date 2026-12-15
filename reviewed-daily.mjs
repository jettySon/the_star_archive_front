import {createHash} from 'node:crypto';

const release='713484cf60c072fed4a8d7bec3a68d8afa3710201bd02e15a92c9c5eaeaa177e';
const stories=new Map([
  ['TAROT:CU03:UPRIGHT',['43e01f81926caeb97032eee9475ed67c1ec64a7d2b023c9df1d32eafee3c1ce9',
    '오늘은 기쁜 일이 생겼을 때 누구에게 먼저 알리고 싶은지 떠오를 수 있어요. 바로 선 컵 3은 그렇게 잔을 함께 들 만한 사람들 쪽으로 눈을 돌려요.',
    '여럿이 준비한 작은 행사가 끝나고 단체 사진 한 장이 올라온다면, 잘 나온 내 얼굴보다 옆에서 웃는 사람이 먼저 보일지도 몰라요. “우리 이거 해냈네”라는 한마디에 그동안 함께 준비하던 저녁들까지 담길 수 있겠어요.']],
  ['TAROT:CU03:REVERSED',['14deb19ceafa424269e69b71b64fa0d7ba3982003c38bcf6e460b00cd3f13c7f',
    '오늘은 즐거운 자리에서도 내게 딱 좋은 만큼이 어디까지인지 느껴질 수 있어요. 거꾸로 놓인 컵 3은 흥이 더 오르는 순간과 내가 더 머물고 싶은 순간이 꼭 같지는 않다는 걸 비춰요.',
    '저녁을 맛있게 먹고 일어서려는데 한 곳만 더 가자는 말이 나온다면, 방금까지 즐거웠던 마음 때문에 선뜻 따라나서고 싶을지도 몰라요. 오늘은 여기서 인사하고 싶은 마음도 그 즐거움의 일부일 수 있어요. 좋은 저녁이었다는 말은 끝까지 남아야만 건넬 수 있는 건 아니니까요.']],
  ['TAROT:SW01:REVERSED',['f4029d99f90e74c22559e2a4309ea890aa5860383ad1691cd03c008a43a2f4bd',
    '오늘은 답이 분명해 보일수록 그 답을 내리기까지 빠뜨린 말이 있는지 눈에 들어올 수 있어요. 거꾸로 놓인 소드 에이스는 한마디로 결론을 내리고 싶은 순간을 비춰요.',
    '가령 회의에서 “금요일에 끝내죠”라는 말에 모두 고개를 끄덕여도, 마지막으로 자료를 확인할 사람에게 시간이 얼마나 남는지는 아직 모를 수 있어요. 그 사람의 일정까지 듣고 나면 같은 금요일을 두고도 훨씬 정확한 이야기를 나눌 수 있겠어요.']],
  ['TAROT:MA00:UPRIGHT',['36dbd6e79236fdf92f67e626f7db0d8fc2e9271fc27c77623191d7e94d6476ab',
    '오늘은 처음 보는 일에 마음이 먼저 움직일 수 있어요. 바로 선 바보 카드의 설렘에는, 재미있겠다는 마음으로 아직 가 보지 않은 길까지 선뜻 약속하는 가벼움도 있어요.',
    '처음 들어 보는 수업이 마음에 들면 한 달 치 재료부터 사고 싶어질지도 몰라요. 첫 시간에 쓸 만큼만 들고 가도 그날의 재미는 충분히 누릴 수 있어요. 다음 주에도 가고 싶은지는 한 번 다녀온 뒤의 내가 더 잘 알 테니까요.']],
  ['TAROT:MA00:REVERSED',['8d9c4441b22b079dd5e23274dd41e5f91fe19bc5ac8fa8f99ed7df095f64e46f',
    '오늘은 익숙해서 건너뛴 한 단계가 뒤늦게 눈에 들어올 수 있어요. 거꾸로 나온 바보 카드는 출발이 잘못됐다는 예고보다, 발을 떼기 직전에 지나친 표시 하나에 가까워요.',
    '늘 타던 버스가 들어오면 번호만 보고 올라타기 쉽지요. 문 옆에 붙은 우회 안내가 보인다면 이번에도 평소 정류장에 서는지만 물어볼 수 있어요. 가려던 곳은 그대로인데, 짧은 확인 하나로 내릴 곳을 알고 가는 길이 될 수 있겠어요.']]
]);

export function reviewedDaily(report){
  const detail=report.cards?.[0], period=report.period;
  if(report.fortuneType!=='DAILY'||report.cards?.length!==1||detail?.role!=='TODAY'||
    report.topic!=='GENERAL'||detail.interpretationPolicy!=='GENERAL'||report.versions?.knowledgeSha256!==release||
    period?.timeZone!=='Asia/Seoul'||!/^\d{4}-\d{2}-\d{2}$/.test(period.startDate)||period.startDate!==period.endDate)return null;
  const id='TAROT:'+detail.card?.cardId+':'+detail.card?.orientation;
  const story=stories.get(id),matches=report.evidence?.filter(row=>row.id===id);
  if(!story||!detail.evidenceIds?.includes(id)||matches?.length!==1)return null;
  const [{kind,text}]=matches;
  if(kind!=='TAROT'||typeof text!=='string'||text!==detail.symbolism||createHash('sha256').update(text).digest('hex')!==story[0])return null;
  return story.slice(1);
}

// Only the upstream one-card, no-other-position ending. Leave richer passages alone.
const multiPositionEnding='에서 확인할 점을 하나 골라, 다른 자리의 질문과 함께 돌아보세요.';
const singleScenes=new Map([
  ['TAROT:WA01:UPRIGHT',['3e252135898bbfbd4c6dea7a4bc82fdc7b01595daab2647b21ae24a6b65e9ed7','오늘은 떠오른 생각을 작게라도 눈앞에 놓아 보고 싶어질 수 있어요.','문득 그림책을 만들어 보고 싶다면, 첫 장에 나올 인물 하나를 종이 귀퉁이에 그려 보는 오후가 될지도 몰라요. 이야기를 끝까지 정하지 않아도 그 인물이 어디로 갈지 궁금해지는 데는 한 장이면 충분해요.']],
  ['TAROT:WA01:REVERSED',['9388e7e7d209ab031978e5fa23eea6b70e3018eb106c6bdafb5b7672c5fdd20a','시작이 늦어진다고 해서 하고 싶은 마음까지 사라진 건 아닐 수 있어요.','연습실을 쓰려던 날에 빈 시간이 없다면, 발목을 잡은 건 의욕보다 장소일 수 있지요. 집에서 곡의 첫 소절을 흥얼거리는 동안에도 다음 연습은 조금씩 모습을 갖출 수 있어요.']],
  ['TAROT:PEQU:UPRIGHT',['950ef416a306911243110a8e0a70068181b2d5966804eb32d90d320c532e532f','오늘은 내가 지치지 않고 건넬 수 있는 돌봄의 크기가 보일 수 있어요.','누군가에게 국을 끓여 주고 싶은 저녁이라면 내일 내 몫까지 한 냄비에 담을 수도 있겠지요. 내 끼니도 남겨 둔 덕분에 오늘의 다정함이 무리한 약속이 되지 않을 수 있어요.']],
  ['TAROT:PEQU:REVERSED',['3e48667995a52f9f8ab9634e86ad34c72a658b98ddc6d272a42063dc3fa277a2','오늘은 여유가 없다는 느낌이 실제 남은 시간보다 먼저 찾아올 수 있어요.','퇴근길에 원고를 봐 달라는 연락이 온다면 한 쪽을 말하는지 한 권을 말하는지 아직 모르잖아요. 분량을 알고 나면 내 저녁에서 내어 줄 수 있는 시간이 조금 더 또렷해질 수 있어요.']]
]);

export function singlePositionFallback(report){
  const detail=report.cards?.[0],period=report.period;
  if(report.fortuneType!=='DAILY'||report.cards?.length!==1||detail?.role!=='TODAY'||
    report.topic!=='GENERAL'||detail.interpretationPolicy!=='GENERAL'||report.versions?.knowledgeSha256!==release||
    period?.timeZone!=='Asia/Seoul'||!/^\d{4}-\d{2}-\d{2}$/.test(period.startDate)||period.startDate!==period.endDate||
    !report.synthesis?.text?.endsWith(multiPositionEnding))return null;
  const {cardId,orientation}=detail.card??{};
  if(!['UPRIGHT','REVERSED'].includes(orientation))return null;
  const id='TAROT:'+cardId+':'+orientation;
  const evidence=report.evidence?.filter(row=>row.id===id);
  if(!detail.evidenceIds?.includes(id)||evidence?.length!==1)return null;
  const [{kind,text}]=evidence;
  if(kind!=='TAROT'||typeof text!=='string'||!text.trim()||text!==detail.symbolism)return null;
  const scene=singleScenes.get(id);
  return scene&&createHash('sha256').update(text).digest('hex')===scene[0]?scene.slice(1):[text];
}
