import { useGame } from '../App';
import { allSouls, DAYS } from '../data/days';
import type { Verdict } from '../data/types';
import { trueDeeds, sumScore } from '../engine/verdict';
import { sfx } from '../audio/sfx';
import { Btn, Portrait, VERDICT_META } from './common';
import { Sheet } from './Sheets';

/** 재심 — 진짜 기록 전체를 보고 다시 판결한다 (원래 정확도 통계는 바뀌지 않는다) */
export function RetrialSheet({ soulId, onClose }: { soulId: string; onClose: () => void }) {
  const { s, dispatch, portraits } = useGame();
  const soul = allSouls().find((k) => k.id === soulId);
  const rec = s.verdicts[soulId];
  if (!soul || !rec) return null;
  const deeds = trueDeeds(soul);
  const rules = DAYS.slice(0, rec.day + 1).flatMap((d) => d.rules);
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">재심 법정 · {soul.name}</b>}>
      <div className="rules-body">
        <div className="retrial-head">
          <Portrait src={portraits[soul.id]} name={soul.name} size={60} />
          <div>
            <b>{soul.name} ({soul.age}세)</b>
            <p className="small muted">원래 판결: {rec.verdict === 'timeout' ? '시간 초과' : rec.verdict} · {DAYS[rec.day].label}</p>
            {soul.bribe ? <p className="small hint-red">이 망자는 봉투를 내밀었다.</p> : null}
          </div>
        </div>
        <h4 className="ev-h">진짜 기록 (합계 {sumScore(deeds)})</h4>
        <ul className="nb-list">
          {deeds.map((d) => (
            <li key={d.text}><span>{d.text}{d.save && <em className="save">생명 구함</em>}</span><b className={d.score >= 0 ? 'pos' : 'neg'}>{d.score > 0 ? '+' : ''}{d.score}</b></li>
          ))}
        </ul>
        {soul.story && <div className="story"><b>사연</b> {soul.story}</div>}
        <h4 className="ev-h">그날의 규칙</h4>
        <ol className="rules-list compact">{rules.map((r) => <li key={r}>{r}</li>)}</ol>
        <div className="verdicts retrial-v">
          {(['천국', '환생', '지옥'] as Verdict[]).map((v) => (
            <Btn key={v} kind={VERDICT_META[v].kind} onClick={() => { sfx.stamp(); dispatch({ type: 'RETRIAL', soulId, verdict: v }); onClose(); }}>
              <small>{VERDICT_META[v].hanja}</small>{v}
            </Btn>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
