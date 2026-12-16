import { reviewedRelease } from './annual-story.mjs';

// Keep the approved predicate and its conditions. Only change a recognized
// sentence ending. Unfamiliar forms, including topic-specific copy, stay verbatim.
const endings = [
  ['한다.', '하는'], ['살핀다.', '살피는'], ['고른다.', '고르는'],
  ['본다.', '보는'], ['나눈다.', '나누는'], ['찾는다.', '찾는'],
  ['적는다.', '적는'], ['가른다.', '가르는'], ['바꾼다.', '바꾸는'],
  ['알아차린다.', '알아차리는'], ['만든다.', '만드는'], ['세운다.', '세우는'],
  ['남긴다.', '남기는'], ['좁힌다.', '좁히는'], ['밝힌다.', '밝히는'],
  ['둔다.', '두는'], ['떠올린다.', '떠올리는'], ['드러낸다.', '드러내는'],
];
function passage(detail, report) {
  if (!detail || !['GENERAL','GENERAL_FALLBACK','SPECIFIC'].includes(detail.interpretationPolicy)) return null;
  if (!['UPRIGHT','REVERSED'].includes(detail.card.orientation)) return null;
  if (detail.interpretationPolicy === 'GENERAL' && report.topic !== 'GENERAL') return null;
  if (detail.interpretationPolicy === 'SPECIFIC' && report.topic === 'GENERAL') return null;
  const id = 'TAROT:'+detail.card.cardId+':'+detail.card.orientation;
  if (!detail.evidenceIds?.includes(id)) return null;
  const matches = report.evidence.filter(e=>e.kind==='TAROT' && e.id===id);
  if (matches.length!==1 || !matches[0].text?.trim()) return null;
  return {text:matches[0].text.trim(), policy:detail.interpretationPolicy};
}
function phrase(p) {
  if (p.policy==='SPECIFIC' || /[.!?。].+\S/u.test(p.text)) return null;
  for (const [ending, replacement] of endings) {
    if (p.text.endsWith(ending)) return p.text.slice(0,-ending.length)+replacement;
  }
  return null;
}
export function annualIntroduction(report) {
  const limit='이 배치에서 확인할 수 있는 범위는 아래 카드별 해석에 담았습니다.';
  if (report.fortuneType!=='NEW_YEAR_2027' || report.cards.length!==3 || !reviewedRelease(report)) return limit;
  const roles=['YEAR_THEME','OPPORTUNITY','ACTION_DIRECTION'];
  if (!report.cards.every((c,i)=>c.role===roles[i])) return limit;
  const first=passage(report.cards[0],report);
  const next=passage(report.cards[1],report);
  const last=passage(report.cards[2],report);
  const sentences=[];
  if (first) {
    const theme=phrase(first);
    sentences.push(theme?'올해는 '+theme+' 일이 중요해질 수 있어요.':'올해의 주제를 보여 주는 첫 카드의 뜻은 이렇습니다. '+first.text);
  }
  const support=next??last;
  if (support && support.text!==first?.text) {
    const action=phrase(support);
    const label=next?'기회':'실천';
    sentences.push(action?(next?'기회는 '+action+' 데서 생길 수 있습니다.':'작은 실마리는 '+action+' 데 있을 수 있어요.'):label+'의 자리에 놓인 카드는 이렇게 읽습니다. '+support.text);
  }
  if (!sentences.length) return limit;
  if ([first,support].some(p=>p?.policy==='GENERAL_FALLBACK')) sentences.push('선택한 주제의 전용 풀이가 없는 자리에는 카드의 기본 뜻을 사용했어요.');
  return sentences.join(' ');
}
