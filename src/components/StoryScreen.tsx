import { useGame } from '../App';
import { DAY_STORY, EPILOGUE } from '../data/story';
import { DAYS } from '../data/days';
import { computeEnding } from '../engine/ending';
import { DialogueBox } from './Dialogue';

export function StoryScreen() {
  const { s, dispatch } = useGame();
  const lines = s.story === 'epilogue' ? EPILOGUE[computeEnding(s.correct, s.judged, s.mercy, s.bribes)] : DAY_STORY[s.day] ?? [];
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
