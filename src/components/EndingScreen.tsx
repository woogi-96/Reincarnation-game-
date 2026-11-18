import { useEffect, useState } from 'react';
import { useGame } from '../App';
import { accuracy, computeEnding, ENDINGS, selfJudgeLine } from '../engine/ending';
import { sfx } from '../audio/sfx';
import { Btn, Hanji, Seal } from './common';

export function EndingScreen() {
  const { s, dispatch } = useGame();
  const type = computeEnding(s.correct, s.judged, s.mercy, s.bribes);
  const e = ENDINGS[type];
  const acc = Math.round(accuracy(s.correct, s.judged) * 100);
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => { setPhase(1); sfx.stamp(); }, 1400);
    const b = setTimeout(() => setPhase(2), 2300);
    const c = setTimeout(() => (type === 'hell' ? sfx.wrong() : type === 'officer' ? sfx.page() : sfx.mercy()), 2500);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, [type]);
  return (
    <div className={`ending-screen ending-${type}`}>
      <div className="ending-glow" aria-hidden="true" />
      <div className="ending-top">
        {phase >= 1 && <Seal text={e.stamp} size={104} color={e.color === '#d9b44a' ? '#c0902a' : e.color} className="stamp-slam ending-seal" />}
      </div>
      <Hanji className={`ending-card ${phase >= 2 ? 'show' : ''}`} seed={41}>
        <h2>{e.title}</h2>
        <p className="ending-body">{e.body}</p>
        <dl className="stats compact">
          <div><dt>정확도</dt><dd><b>{acc}%</b> <small>({s.correct}/{s.judged})</small></dd></div>
          <div><dt>사정 봐줌</dt><dd><b>{s.mercy}</b>명</dd></div>
          <div><dt>뇌물</dt><dd className={s.bribes ? 'neg' : ''}><b>{s.bribes}</b>번</dd></div>
          <div><dt>염라의 구름</dt><dd><b>{s.coins.toLocaleString()}</b></dd></div>
        </dl>
        <div className="self-line">
          <small>나에 대한 판정</small>
          <p>
            {s.selfVerdict && s.selfVerdict.verdict !== 'timeout' && <b className={`v-${s.selfVerdict.verdict}`}>{s.selfVerdict.verdict}</b>}
            {selfJudgeLine(s.selfVerdict)}
          </p>
        </div>
        <Btn kind="seal" className="btn-xl" onClick={() => dispatch({ type: 'RESTART' })}>
          처음부터 다시
        </Btn>
      </Hanji>
    </div>
  );
}
