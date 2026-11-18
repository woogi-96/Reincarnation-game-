import { useGame } from '../App';
import { DAYS } from '../data/days';
import { accuracy, dayComment } from '../engine/ending';
import { sfx } from '../audio/sfx';
import { Btn, Hanji, Portrait, Seal } from './common';

export function DayEndScreen() {
  const { s, dispatch, portraits } = useGame();
  const day = DAYS[s.day];
  const acc = Math.round(accuracy(s.dayCorrect, s.dayJudged) * 100);
  const nextDay = DAYS[s.day + 1];
  return (
    <div className="dayend-screen">
      <div className="memo-spacer" />
      <Hanji className="dayend-card scroll-in" seed={s.day + 11}>
        <div className="memo-day center">{day.label} 결과</div>
        <dl className="stats">
          <div>
            <dt>정확도</dt>
            <dd>
              <b>{acc}%</b> <small>({s.dayCorrect}/{s.dayJudged})</small>
            </dd>
          </div>
          <div>
            <dt>사정 봐줌</dt>
            <dd><b>{s.dayMercy}</b>명</dd>
          </div>
          <div>
            <dt>오늘 받은 구름</dt>
            <dd className="gold"><b>+{s.dayCoins}</b></dd>
          </div>
          <div>
            <dt>보유 구름</dt>
            <dd><b>{s.coins.toLocaleString()}</b></dd>
          </div>
        </dl>
        <div className="yeomra-quote">
          <Portrait src={portraits.__yeomra} name="염" size={52} className="round" />
          <p>“{dayComment(s.dayCorrect, s.dayJudged)}”</p>
        </div>
        <Seal text={acc >= 100 ? '優秀' : acc >= 60 ? '通過' : '再考'} size={64} className="dayend-seal" />
      </Hanji>
      <Btn
        kind="seal"
        className="btn-xl memo-start"
        onClick={() => {
          sfx.page();
          dispatch({ type: 'NEXT_DAY' });
        }}
      >
        {nextDay?.self ? '…그리고 49일째 →' : `${nextDay?.label ?? '다음 날'}로 →`}
      </Btn>
    </div>
  );
}
