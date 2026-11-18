import { useGame } from '../App';
import { DAYS } from '../data/days';
import { sfx } from '../audio/sfx';
import { Btn, Hanji, Portrait, Seal } from './common';

export function MemoScreen() {
  const { s, dispatch, portraits } = useGame();
  const day = DAYS[s.day];
  const prevRules = DAYS.slice(0, s.day).flatMap((d) => d.rules);
  return (
    <div className="memo-screen">
      <div className="memo-spacer" />
      <Hanji className="memo-card scroll-in" seed={s.day + 3}>
        <div className="memo-rod top" />
        <div className="memo-head">
          <Portrait src={portraits.__yeomra} name="염" size={46} className="round" />
          <div>
            <div className="memo-day">{day.label}</div>
            <h2>염라대왕의 업무 지시</h2>
          </div>
        </div>
        <p className="memo-text">“{day.memo}”</p>
        <div className="memo-rules">
          <h3>누적 규칙</h3>
          <ol>
            {prevRules.map((r) => (
              <li key={r}>{r}</li>
            ))}
            {day.rules.map((r) => (
              <li key={r} className={s.day > 0 ? 'new' : ''}>
                {r} {s.day > 0 && <em>(신규)</em>}
              </li>
            ))}
          </ol>
        </div>
        <div className="memo-foot">
          <span>{day.self ? '손님 1명' : `손님 ${day.souls.length}명`} · 1인당 {day.time}초</span>
          <Seal text="閻羅" size={48} className="memo-seal" />
        </div>
        <div className="memo-rod bottom" />
      </Hanji>
      <Btn
        kind="seal"
        className="btn-xl memo-start"
        onClick={() => {
          sfx.page();
          dispatch({ type: 'BEGIN_DAY' });
        }}
      >
        마당으로 출근 →
      </Btn>
    </div>
  );
}
