import { useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import { EVIDENCE, TRIALS } from '../data/world';
import { sumScore } from '../engine/verdict';
import { sfx } from '../audio/sfx';
import { Btn, Portrait } from './common';
import { Sheet } from './Sheets';

/** 기록 보관소 — 오늘 망자들의 기록 카드 열람 (얼룩 카드는 가려진 채로) */
export function RecordsSheet({ onClose }: { onClose: () => void }) {
  const { s, portraits } = useGame();
  const souls = s.daySouls.slice(s.idx);
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">記錄庫 · 기록 보관소</b>}>
      <div className="rules-body">
        {souls.length === 0 && <p className="muted small">오늘 남은 망자 기록이 없다.</p>}
        {souls.map((soul) => {
          const truth = s.revealedIds.includes(soul.id) && soul.truth;
          const deeds = truth ? soul.truth! : soul.deeds;
          return (
            <div key={soul.id} className="rec-card">
              <div className="retrial-head">
                <Portrait src={portraits[soul.id]} name={soul.name} size={52} />
                <div>
                  <b>{soul.name} ({soul.age}세)</b>
                  <p className="small muted">사인: {soul.cause}{soul.known ? ` · 아는 사람(${soul.known})` : ''}</p>
                  {soul.stain && <p className={`small ${truth ? 'pos' : 'hint-red'}`}>{truth ? '진실 공개됨' : '붉은 얼룩 — 조작 의심 기록'}</p>}
                </div>
              </div>
              <ul className="nb-list">
                {deeds.map((d) => <li key={d.text}><span>{d.text}{d.save && <em className="save">생명 구함</em>}</span><b className={d.score >= 0 ? 'pos' : 'neg'}>{d.score > 0 ? '+' : ''}{d.score}</b></li>)}
                <li className="sum"><span>합계</span><b>{sumScore(deeds)}</b></li>
              </ul>
            </div>
          );
        })}
        <p className="small muted">{DAYS[s.day].label} 규칙: {DAYS.slice(0, s.day + 1).flatMap((d) => d.rules).join(' / ')}</p>
      </div>
    </Sheet>
  );
}

/** 심문실 — 재판 전 망자 한 명당 한 번, 시간 제한 없이 첫 질문을 던진다 */
export function InterviewSheet({ onClose }: { onClose: () => void }) {
  const { s, dispatch, portraits } = useGame();
  const [log, setLog] = useState<{ who: string; text: string }[]>([]);
  const souls = s.daySouls.slice(s.idx).filter((k) => k.questions?.length);
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">審問室 · 사전 면담</b>}>
      <div className="rules-body">
        <p className="small muted">재판 전에 망자 한 명당 한 번, 시간 제한 없이 질문할 수 있다.</p>
        <div className="iv-list">
          {souls.map((soul) => {
            const done = s.interviewed.includes(soul.id);
            const q = soul.questions![0];
            return (
              <button key={soul.id} type="button" className={`claim ${done ? 'done' : ''}`} disabled={done} onClick={() => {
                sfx.click();
                dispatch({ type: 'INTERVIEW', soulId: soul.id, reveal: !!q.reveal });
                setLog((l) => [...l, { who: '나', text: `${soul.name}에게: ${q.q}` }, { who: soul.name, text: q.a }]);
              }}>
                <Portrait src={portraits[soul.id]} name={soul.name} size={30} className="round tiny" /> {done ? '✓ ' : ''}{soul.name} — “{q.q}”
              </button>
            );
          })}
          {souls.length === 0 && <p className="muted small">면담할 망자가 없다.</p>}
        </div>
        {log.length > 0 && <div className="chat iv-log">{log.map((l, i) => <div key={i} className={`line ${l.who === '나' ? 'player' : 'npc'}`}><p>{l.text}</p></div>)}</div>}
      </div>
    </Sheet>
  );
}

/** 증거 조사실 — 모은 증거가 누구의 어떤 증언과 이어지는지 분석 */
export function EvidenceLabSheet({ onClose }: { onClose: () => void }) {
  const { s } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const mine = EVIDENCE.filter((e) => s.evidence.includes(e.id));
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">證據室 · 증거 분석</b>}>
      <div className="rules-body">
        {mine.length === 0 && <p className="muted small">분석할 증거가 없다. 이승 마을을 조사해 보자.</p>}
        {mine.map((e) => {
          const claim = Object.entries(TRIALS).flatMap(([sid, t]) => t.claims.map((c) => ({ sid, c }))).find((x) => x.c.evidence === e.id);
          const used = claim && s.presented.includes(`${claim.sid}:${claim.c.id}`);
          return (
            <div key={e.id} className="ev-card">
              <span className="ev-mark">證</span>
              <div>
                <b>{e.name}</b>
                <p>{e.desc}</p>
                {open === e.id ? (
                  <p className="lab-hint">{claim ? `분석 결과: 이 증거는 “${claim.c.text}”라는 증언을 반박할 수 있다.${used ? ' (재판에서 이미 제시함)' : ''}` : '분석 결과: 아직 연결되는 증언이 없다.'}</p>
                ) : (
                  <Btn kind="chip" onClick={() => { sfx.reveal(); setOpen(e.id); }}>분석하기</Btn>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
