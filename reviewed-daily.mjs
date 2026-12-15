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
