import { useGame } from '../App';
import { DAY_STORY, EPILOGUE } from '../data/story';
import { DAYS } from '../data/days';
import { computeEnding } from '../engine/ending';
import { worldStats } from '../data/afterlife';
import type { Line } from '../data/story';
import { DialogueBox } from './Dialogue';

export function StoryScreen() {
  const { s, dispatch } = useGame();
  let lines: Line[] = s.story === 'epilogue' ? EPILOGUE[computeEnding(s.correct, s.judged, s.mercy, s.bribes)] : DAY_STORY[s.day] ?? [];
  if (s.story === 'epilogue') {
    const st = worldStats(s.verdicts, s.tasksDone, s.retried);
    const avg = Math.round((st.heaven + st.reborn + st.hell) / 3);
    lines = [
      { who: 'staff', text: avg >= 70 ? `사후세계 운영 평가가 나왔어요! 평균 ${avg}점… 역대 최고래요! 천국 영혼들이 심판관님 이름을 불러요.` : avg >= 45 ? `사후세계 운영 평가는 평균 ${avg}점. 그럭저럭 평온했어요.` : `사후세계 운영 평가는 평균 ${avg}점… 억울한 영혼들이 아직 웅성거려요.` },
      ...(s.retried.length ? [{ who: 'yeomra', text: `재심을 ${s.retried.length}번이나 열었다지. 실수를 바로잡는 것도 심판관의 일일세.` } as Line] : []),
      ...lines,
    ];
  }
  return (
    <div className="story-screen">
      <div className="story-chapter">
        <span>{s.story === 'epilogue' ? '終章' : `第${['一', '二', '三', '四', '五'][s.day]}章`}</span>
        <b>{s.story === 'epilogue' ? '마지막 장부' : DAYS[s.day].label}</b>
      </div>
      <DialogueBox key={`${s.story}${s.day}`} lines={lines} onDone={() => dispatch({ type: 'STORY_DONE' })} />
    </div>
  );
}
