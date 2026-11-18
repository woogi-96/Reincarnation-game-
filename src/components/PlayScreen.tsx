import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import type { Verdict } from '../data/types';
import { currentSoul, MAX_QUESTIONS } from '../state/gameReducer';
import { sumScore } from '../engine/verdict';
import { world } from '../three/world';
import { sfx } from '../audio/sfx';
import { Btn, Hanji, Portrait, Seal, VERDICT_META } from './common';
import { EvidenceSheet, InterrogateSheet, RulesSheet } from './Sheets';
import { TrialGuide } from './TrialGuide';
import { TRIALS } from '../data/world';

function Hud() {
  const { s } = useGame();
  const day = DAYS[s.day];
  const [bump, setBump] = useState(false);
  const prev = useRef(s.coins);
  useEffect(() => {
    if (s.coins > prev.current) {
      setBump(true);
      sfx.coin();
      const t = setTimeout(() => setBump(false), 600);
      prev.current = s.coins;
      return () => clearTimeout(t);
    }
    prev.current = s.coins;
  }, [s.coins]);
  return (
    <div className="hud">
      <div className="hud-day">
        <b>{day.label}</b>
        <span>
          손님 {Math.min(s.idx + 1, s.daySouls.length)}/{s.daySouls.length}
        </span>
      </div>
      <div className={`hud-coins ${bump ? 'bump' : ''}`}>
        <i className="cloud-ico" aria-hidden="true" />
        <b>{s.coins.toLocaleString()}</b>
        <span>구름</span>
      </div>
    </div>
  );
}

function TimerBar() {
  const { s } = useGame();
  const total = DAYS[s.day].time;
  const pct = Math.max(0, Math.min(100, (s.timeLeft / total) * 100));
  const warn = s.timeLeft <= 10;
  const paused = s.sheet !== 'none' || s.waiting;
  return (
    <div className={`timer ${warn ? 'warn' : ''} ${paused ? 'paused' : ''}`} role="timer" aria-label={`남은 시간 ${Math.ceil(s.timeLeft)}초`}>
      <div className="timer-track">
        <div className="timer-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="timer-num">{paused && !s.locked ? '⏸ ' : ''}{Math.ceil(s.timeLeft)}초</span>
    </div>
  );
}

function SpeechBubble() {
  const { s, dispatch } = useGame();
  const soul = currentSoul(s)!;
  const lastNpc = [...s.chatLog].reverse().find((l) => l.role === 'npc');
  const text = s.lastResult?.outcome === 'timeout' ? '…너무하네. 기다리다 지쳤소.' : lastNpc?.text ?? soul.words;
  const offer = !!soul.bribe && !s.bribeTaken && !s.locked;
  // 질문 답을 기다릴 때만 '…' (튜토리얼·도장 대기 중에는 원래 대사 유지)
  const typing = s.waiting && s.sheet !== 'none';
  return (
    <div className={`bubble ${typing ? 'typing' : ''}`} key={text}>
      <p>{typing ? <span className="dots"><i /><i /><i /></span> : text}</p>
      {offer && (
        <div className="bribe">
          <span>✉ 봉투를 내민다 · 구름 {soul.bribe}</span>
          <Btn kind="chip" className="bribe-btn" onClick={() => dispatch({ type: 'TAKE_BRIBE' })}>
            몰래 받기
          </Btn>
        </div>
      )}
      {s.bribeTaken && <div className="bribe taken">봉투를 받았다… (구름 +{soul.bribe})</div>}
    </div>
  );
}

function SoulCard() {
  const { s, portraits } = useGame();
  const soul = currentSoul(s)!;
  const deeds = s.revealed && soul.truth ? soul.truth : soul.deeds;
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (s.revealTick === 0) return;
    setFlash(true);
    sfx.reveal();
    const t = setTimeout(() => setFlash(false), 1600);
    return () => clearTimeout(t);
  }, [s.revealTick]);
  const meta = s.lastResult && s.lastResult.chosen !== 'timeout' ? VERDICT_META[s.lastResult.chosen] : null;
  return (
    <div className="card-wrap">
      <Hanji className={`soul-card ${soul.stain && !s.revealed ? 'stained' : ''} ${soul.self ? 'self' : ''}`} seed={soul.id.length + s.idx}>
        {soul.stain && <div className={`stain ${s.revealed ? 'gone' : ''}`} aria-hidden="true" />}
        <div className="card-top">
          <Portrait src={portraits[soul.id]} name={soul.name} size={76} />
          <div className="card-id">
            <div className="card-name">
              <b>{soul.name}</b>
              <span>({soul.age}세)</span>
            </div>
            <div className="card-cause">사인: {soul.cause}</div>
            <div className="tags">
              {soul.known && <span className="tag known">아는 사람 · {soul.known}</span>}
              {soul.stain && <span className={`tag stain-tag ${s.revealed ? 'ok' : ''}`}>{s.revealed ? '진실 공개' : '얼룩'}</span>}
              {soul.mercy && <span className="tag mercy">사연 있음</span>}
              {soul.self && <span className="tag self">나</span>}
            </div>
          </div>
        </div>
        <div className="deeds">
          <div className="deeds-head">
            <span>행적</span>
            <span className="sum">합계 {sumScore(deeds) > 0 ? '+' : ''}{sumScore(deeds)}</span>
          </div>
          <ul>
            {deeds.map((d, i) => (
              <li key={`${s.revealed}-${i}`} className={flash ? 'flash' : ''} style={{ animationDelay: `${i * 0.12}s` }}>
                <span className="deed-text">
                  {d.text}
                  {d.save && <em className="save">생명 구함</em>}
                </span>
                <span className={`score ${d.score > 0 ? 'pos' : d.score < 0 ? 'neg' : 'zero'}`}>{d.score > 0 ? `+${d.score}` : d.score}</span>
              </li>
            ))}
          </ul>
        </div>
        {soul.story && (
          <div className="story">
            <b>사연</b> {soul.story}
          </div>
        )}
      </Hanji>
      {meta && (
        <div className="stamp-slot">
          <Seal text={meta.hanja} sub={s.lastResult!.chosen} color={meta.color === '#d9b44a' ? '#c0902a' : meta.color} size={118} className="stamp-slam" />
        </div>
      )}
    </div>
  );
}

function ResultBox() {
  const { s, dispatch } = useGame();
  const r = s.lastResult!;
  const soul = currentSoul(s)!;
  const isLast = s.idx + 1 >= s.daySouls.length;
  useEffect(() => {
    if (soul.self) return;
    const t = setTimeout(() => (r.outcome === 'correct' ? sfx.correct() : r.outcome === 'mercy' ? sfx.mercy() : sfx.wrong()), 450);
    return () => clearTimeout(t);
  }, []);
  let title = '', cls = '';
  if (soul.self) { title = r.chosen === 'timeout' ? '도장을 찍지 못했다' : `스스로에게 ${r.chosen}`; cls = 'self'; }
  else if (r.outcome === 'correct') { title = r.perfect ? '명판결!' : '정확한 판정!'; cls = 'ok'; }
  else if (r.outcome === 'mercy') { title = '사정을 봐줬다'; cls = 'mercy'; }
  else if (r.outcome === 'timeout') { title = '시간 초과'; cls = 'bad'; }
  else { title = '오판…'; cls = 'bad'; }
  return (
    <div className={`result ${cls}`}>
      <div className="result-main">
        <b>{title}</b>
        {!soul.self && <span className="plus"><i className="cloud-ico sm" aria-hidden="true" /> +{r.coinDelta}</span>}
      </div>
      {!soul.self && s.lastReward && s.lastReward.lines.length > 0 && (
        <ul className="reward-lines">
          {s.lastReward.lines.map((l, i) => (
            <li key={l.label} style={{ animationDelay: `${0.5 + i * 0.12}s` }}><span>{l.label}</span><b>+{l.amount}</b></li>
          ))}
          <li className="sum"><span>누적 구름</span><b>{s.coins.toLocaleString()}</b></li>
        </ul>
      )}
      <div className="result-detail">
        {soul.self && <>당신의 판정이 기록되었다. 염라대왕이 조용히 장부를 덮는다.</>}
        {!soul.self && r.outcome === 'correct' && <>{r.answer} · {r.reason}</>}
        {!soul.self && r.outcome === 'mercy' && <>규칙대로라면 지옥. 하지만 사연을 보고 환생을 허락했다.</>}
        {!soul.self && r.outcome === 'timeout' && <>망자가 원망하며 떠났다. 정답은 <b>{r.answer}</b> ({r.reason})</>}
        {!soul.self && r.outcome === 'wrong' && (
          <>
            정답은 <b>{r.answer}</b> ({r.reason})
            {r.missedStain && <div className="hint">얼룩 카드였다. 이승 증거·질문·붉은 기억 구슬로 진짜 기록을 확인했어야 했다.</div>}
            <div className="hint">이번 심판의 구름 보상은 없다.</div>
          </>
        )}
      </div>
      {soul.self || isLast ? (
        <Btn kind="wood" className="btn-next" onClick={() => { sfx.page(); dispatch({ type: 'NEXT' }); }}>
          {soul.self ? '마지막 장부를 덮는다 →' : '오늘 업무 마감 →'}
        </Btn>
      ) : (
        <div className="result-actions">
          <Btn kind="ghost" className="btn-yard" onClick={() => { sfx.page(); dispatch({ type: 'NEXT_EXPLORE' }); }}>
            자리에서 일어나기
          </Btn>
          <Btn kind="wood" className="btn-next" onClick={() => { sfx.page(); dispatch({ type: 'NEXT' }); }}>
            다음 손님 →
          </Btn>
        </div>
      )}
    </div>
  );
}

/** 도장 타이밍 — 줄어드는 원이 인장 테두리와 겹칠 때 탭하면 명판결 */
const STAMP_T = 1100;
const PERFECT_AT = 0.78;
function StampTiming({ verdict, onDone }: { verdict: Verdict; onDone: (perfect: boolean) => void }) {
  const t0 = useRef(performance.now());
  const done = useRef(false);
  const finish = (perfect: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(perfect);
  };
  useEffect(() => {
    const id = setTimeout(() => finish(false), STAMP_T);
    return () => clearTimeout(id);
  }, []);
  const meta = VERDICT_META[verdict];
  return (
    <div
      className="stamp-timing"
      onPointerDown={(e) => {
        e.preventDefault();
        const k = (performance.now() - t0.current) / STAMP_T;
        finish(Math.abs(k - PERFECT_AT) < 0.1);
      }}
    >
      <div className="st-target" style={{ borderColor: meta.color }}>
        <span style={{ color: meta.color }}>{meta.hanja}</span>
      </div>
      <div className="st-ring" style={{ borderColor: meta.color, animationDuration: `${STAMP_T}ms` }} />
      <p>원이 인장에 겹칠 때 탭!</p>
    </div>
  );
}

function VerdictBar() {
  const { s, dispatch } = useGame();
  const [pending, setPending] = useState<Verdict | null>(null);
  const start = (v: Verdict) => {
    if (pending) return;
    sfx.click();
    dispatch({ type: 'HOLD', on: true });
    setPending(v);
  };
  return (
    <>
      <div className="verdicts">
        {(['천국', '환생', '지옥'] as Verdict[]).map((v) => (
          <Btn key={v} kind={VERDICT_META[v].kind} disabled={s.locked || !!pending} onClick={() => start(v)} aria-label={`${v} 판정`}>
            <small>{VERDICT_META[v].hanja}</small>
            {v}
          </Btn>
        ))}
      </div>
      {pending && (
        <StampTiming
          verdict={pending}
          onDone={(perfect) => {
            sfx.stamp();
            dispatch({ type: 'HOLD', on: false });
            dispatch({ type: 'JUDGE', verdict: pending, perfect });
            setPending(null);
          }}
        />
      )}
    </>
  );
}

export function PlayScreen() {
  const { s, dispatch } = useGame();
  const soul = currentSoul(s);
  const windowRef = useRef<HTMLDivElement>(null);

  // 3D 카메라가 '망자 창' 영역 가운데를 보도록
  useLayoutEffect(() => {
    const el = windowRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      const H = window.innerHeight;
      world.setPlayFocus((r.top + r.height * 0.4) / H, r.height / H);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); window.removeEventListener('resize', update); world.setPlayFocus(null, 0); };
  }, [s.idx]);

  if (!soul) return null;
  const canAsk = !!soul.questions?.length && !s.locked && s.asked < MAX_QUESTIONS;
  return (
    <div className="play">
      <Hud />
      <TimerBar />
      <div className="soul-window" ref={windowRef}>
        <SpeechBubble />
      </div>
      <div className="card-area" key={`${s.day}-${s.idx}`}>
        <SoulCard />
      </div>
      <div className="tools">
        <Btn kind="wood" data-tut="ask" disabled={!canAsk} onClick={() => dispatch({ type: 'OPEN_SHEET', sheet: 'ask' })}>
          問 질문 <small>{s.asked}/{MAX_QUESTIONS}</small>
        </Btn>
        <Btn kind="wood" data-tut="evidence" className={TRIALS[soul.id] ? 'has-ev' : ''} onClick={() => dispatch({ type: 'OPEN_SHEET', sheet: 'evidence' })} disabled={s.locked}>
          證 증거 제시
        </Btn>
        <Btn kind="wood" data-tut="rules" onClick={() => dispatch({ type: 'OPEN_SHEET', sheet: 'rules' })} disabled={s.locked}>
          규칙서
        </Btn>
      </div>
      <div className="bottom-bar">{s.locked && s.lastResult ? <ResultBox /> : <VerdictBar />}</div>
      <TrialGuide />
      {s.sheet === 'ask' && <InterrogateSheet />}
      {s.sheet === 'rules' && <RulesSheet />}
      {s.sheet === 'evidence' && <EvidenceSheet />}
    </div>
  );
}
