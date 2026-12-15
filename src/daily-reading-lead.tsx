import type { FortuneReport } from './view-model';

export function DailyReadingLead({report}: {report: FortuneReport}) {
  const saved = report.finalDailyParagraphs;
  const valid = Array.isArray(saved) && saved.length > 0 &&
    saved.every(text => typeof text === 'string' && text.trim().length > 0);
  const paragraphs = valid ? saved : [report.summary.text, report.synthesis.text];
  return <>{paragraphs.map((text, index) => <p key={index}>{text}</p>)}</>;
}
