import { useEffect, useRef, useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import { currentSoul, MAX_QUESTIONS, QUESTION_COST } from '../state/gameReducer';
import { interrogate, AiLimitError } from '../api/interrogate';
import { EVIDENCE, TRIALS } from '../data/world';
import { sfx } from '../audio/sfx';
import { Btn, Portrait } from './common';

export function Sheet({ title, children, onClose }: { title: React.ReactNode; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="sheet-layer" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          {title}
          <button type="button" className="sheet-close" onClick={onClose} aria-label="닫기">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function suspicionLabel(v: number) {
  if (v >= 70) return { t: '진땀', c: 'hi' };
  if (v >= 40) return { t: '당황', c: 'mid' };
  return { t: '평온', c: 'lo' };
}

export function InterrogateSheet() {
  const { s, dispatch, portraits } = useGame();
  const soul = currentSoul(s)!;
  const [text, setText] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const remaining = MAX_QUESTIONS - s.asked;
  const online = s.aiMode === 'online';
  const sus = suspicionLabel(s.suspicion);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [s.chatLog.length, s.waiting]);

  const askOffline = (qi: number) => {
    const q = soul.questions![qi];
    dispatch({ type: 'ASK_START', text: q.q, id: String(qi) });
    setTimeout(() => dispatch({ type: 'ASK_ANSWER', text: q.a, reveal: !!q.reveal, suspicion: q.suspicion ?? 30 }), 650);
  };

  const askOnline = async (question: string) => {
    const qText = question.trim().slice(0, 120);
    if (!qText || s.waiting || remaining <= 0) return;
    setText('');
    const history = s.chatLog;
    dispatch({ type: 'ASK_START', text: qText });
    try {
      const r = await interrogate(soul.id, qText, history);
      dispatch({ type: 'ASK_ANSWER', text: r.reply, reveal: r.revealTruth, suspicion: r.suspicion });
    } catch (e) {
      dispatch({ type: 'ASK_FAIL' });
      dispatch({ type: 'AI_MODE', mode: 'offline' });
      dispatch({
        type: 'SYSTEM',
        text: e instanceof AiLimitError
          ? '오늘 쓸 수 있는 AI 질문을 다 썼습니다. 오프라인 질문 모드로 계속합니다. (질문 횟수·시간은 차감되지 않았습니다)'
          : 'AI 연결이 불안정해 오프라인 질문 모드로 전환했습니다. (질문 횟수·시간은 차감되지 않았습니다)',
      });
    }
  };

  const chips = (soul.chips ?? soul.questions?.map((q) => q.q) ?? []).slice(0, 3);

  return (
    <Sheet
      onClose={() => dispatch({ type: 'CLOSE_SHEET' })}
      title={
        <div className="ask-title">
          <Portrait src={portraits[soul.id]} name={soul.name} size={44} className={`round sus-${sus.c}`} />
          <div>
            <b>{soul.name} 심문</b>
            <div className="ask-meta">
              <span className={`sus sus-${sus.c}`}>
                의심도 <i style={{ width: `${s.suspicion}%` }} /> {sus.t}
              </span>
            </div>
          </div>
          <span className="ask-left">
            남은 질문 <b>{remaining}</b>
            <small>질문당 -{QUESTION_COST}초</small>
          </span>
        </div>
      }
    >
      <div className="chat" ref={logRef}>
        {s.chatLog.length === 0 && <div className="chat-empty">{online ? '자유롭게 질문하세요. AI 망자가 성격대로 답합니다.' : '아래 질문을 골라 물어보세요.'}</div>}
        {s.chatLog.map((l, i) => (
          <div key={i} className={`line ${l.role}`}>
            {l.role === 'npc' && <Portrait src={portraits[soul.id]} name={soul.name} size={26} className="round tiny" />}
            <p>{l.text}</p>
          </div>
        ))}
        {s.waiting && (
          <div className="line npc">
            <Portrait src={portraits[soul.id]} name={soul.name} size={26} className="round tiny" />
            <p className="dots"><i /><i /><i /></p>
          </div>
        )}
      </div>
      {online ? (
        <div className="ask-input">
          <div className="chips">
            {chips.map((c) => (
              <Btn key={c} kind="chip" disabled={s.waiting || remaining <= 0} onClick={() => askOnline(c)}>{c}</Btn>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void askOnline(text); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={remaining > 0 ? '질문을 입력하세요…' : '질문 횟수를 모두 썼습니다'} disabled={s.waiting || remaining <= 0} enterKeyHint="send" />
            <Btn kind="seal" className="send" disabled={s.waiting || remaining <= 0 || !text.trim()} onClick={() => void askOnline(text)} aria-label="질문 보내기">➤</Btn>
          </form>
          <div className="ai-note">AI 심문 · Claude</div>
        </div>
      ) : (
        <div className="ask-offline">
          {soul.questions!.map((q, i) => {
            const used = s.askedIds.includes(String(i));
            return (
              <Btn key={i} kind="chip" className={used ? 'used' : ''} disabled={used || s.waiting || remaining <= 0} onClick={() => askOffline(i)}>
                {used ? '✓ ' : ''}{q.q}
              </Btn>
            );
          })}
          <div className="ai-note">오프라인 질문 모드</div>
        </div>
      )}
    </Sheet>
  );
}

export function RulesSheet({ onClose }: { onClose?: () => void } = {}) {
  const { s, dispatch } = useGame();
  const close = onClose ?? (() => dispatch({ type: 'CLOSE_SHEET' }));
  const rules = DAYS.slice(0, s.day + 1).flatMap((d, di) => d.rules.map((r) => ({ r, isNew: di === s.day, label: d.label })));
  return (
    <Sheet onClose={close} title={<b className="rules-title">저승 심판 규칙서</b>}>
      <div className="rules-body">
        <ol className="rules-list">
          {rules.map(({ r, isNew, label }) => (
            <li key={r} className={isNew && s.day > 0 ? 'new' : ''}>
              <span>{r}</span>
              <small>{label}{isNew && s.day > 0 ? ' · 신규' : ''}</small>
            </li>
          ))}
        </ol>
        <div className="rules-order">
          <b>판정 우선순위</b>
          <p>{s.day >= 3 && '① 뇌물 → 지옥 '}{s.day >= 1 && `${s.day >= 3 ? '②' : '①'} 생명 구함 → 천국 `}{`${s.day >= 3 ? '③' : s.day >= 1 ? '②' : '①'} 점수 합계`}</p>
          <div className="score-scale">
            <span className="hell">-3 이하<br />지옥</span>
            <span className="reborn">-2 ~ +2<br />환생</span>
            <span className="heaven">+3 이상<br />천국</span>
          </div>
          {s.day >= 2 && <p className="small">붉은 얼룩 카드는 질문으로 진짜 기록을 확인하세요.</p>}
        </div>
        <div className="trial-howto">
          <b>재판 진행 방법</b>
          <ol>
            <li>기록 카드의 행적 점수와 합계를 확인한다.</li>
            <li><b>질문</b>: 망자당 최대 4번, 한 번에 6초가 줄어든다. 질문 창이 열려 있는 동안엔 시간이 멈춘다.</li>
            <li><b>증거 제시</b>: 수상한 증언을 고르고 이승에서 모은 증거를 고른다. 맞으면 진실이 드러나거나 사정을 이해하게 되고, 틀리면 반박만 있을 뿐 벌점은 없다.</li>
            <li>천국·환생·지옥을 누르고, 원이 인장에 겹칠 때 탭하면 명판결 보너스를 받는다.</li>
            <li>공정한 판결은 염라의 구름을 받는다. 오판은 사후세계 재심으로 바로잡을 수 있다.</li>
            <li>준비: 관청 본관에서 기록 열람·사전 면담·증거 분석·휴식(+10초)을 할 수 있다.</li>
          </ol>
        </div>
        <p className="small muted">창구에서 규칙서를 보는 동안 타이머가 멈춥니다.</p>
      </div>
    </Sheet>
  );
}

/** 증거 제시 — 증언(주장)을 고르고 수첩의 증거를 들이민다 */
export function EvidenceSheet() {
  const { s, dispatch } = useGame();
  const soul = currentSoul(s)!;
  const trial = TRIALS[soul.id];
  const [claimId, setClaimId] = useState<string | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const mine = EVIDENCE.filter((e) => s.evidence.includes(e.id));
  const claim = trial?.claims.find((c) => c.id === claimId);
  return (
    <Sheet onClose={() => dispatch({ type: 'CLOSE_SHEET' })} title={<b className="rules-title">증거 제시 · {soul.name}</b>}>
      <div className="rules-body">
        {!trial && <p className="muted small">이 망자에 대한 이승 증거는 없다. 기록과 심문으로 판단하자.</p>}
        {trial && (
          <>
            <h4 className="ev-h">반박할 증언 고르기</h4>
            <div className="claims">
              {trial.claims.map((c) => {
                const done = s.presented.includes(`${soul.id}:${c.id}`);
                return (
                  <button key={c.id} type="button" className={`claim ${claimId === c.id ? 'on' : ''} ${done ? 'done' : ''}`} disabled={done || s.locked} onClick={() => { setClaimId(c.id); setReply(null); }}>
                    {done ? '✓ ' : ''}{c.text}
                  </button>
                );
              })}
            </div>
            {claim && (
              <>
                <h4 className="ev-h">제시할 증거 ({mine.length})</h4>
                {mine.length === 0 && <p className="muted small">수첩이 비어 있다. 이승에서 증거를 모아 와야 한다.</p>}
                <div className="ev-pick">
                  {mine.map((e) => (
                    <button key={e.id} type="button" className="ev-card btnlike" onClick={() => {
                      const ok = e.id === claim.evidence;
                      dispatch({ type: 'PRESENT', claimId: claim.id, ok });
                      setReply(ok ? claim.success[0]?.text ?? '' : trial.wrong[0]?.text ?? '');
                      if (ok) { sfx.reveal(); setClaimId(null); } else sfx.wrong();
                    }}>
                      <span className="ev-mark">證</span>
                      <div><b>{e.name}</b><p>{e.desc}</p></div>
                    </button>
                  ))}
                </div>
              </>
            )}
            {reply && <div className="ev-reply">“{reply}”</div>}
          </>
        )}
      </div>
    </Sheet>
  );
}
