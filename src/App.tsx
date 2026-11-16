import { createContext, useContext, useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import { gameReducer, initialState, type Action, type GameState, currentSoul } from './state/gameReducer';
import { useTimer } from './hooks/useTimer';
import { probeAi } from './api/interrogate';
import { world } from './three/world';
import { SELF_BASE } from './data/days';
import { computeEnding } from './engine/ending';
import { TitleScreen } from './components/TitleScreen';
import { MemoScreen } from './components/MemoScreen';
import { PlayScreen } from './components/PlayScreen';
import { DayEndScreen } from './components/DayEndScreen';
import { EndingScreen } from './components/EndingScreen';
import { Fade } from './components/common';
import { isMuted, setMuted, sfx } from './audio/sfx';

interface Ctx { s: GameState; dispatch: Dispatch<Action>; portraits: Record<string, string> }
const GameCtx = createContext<Ctx>(null as unknown as Ctx);
export const useGame = () => useContext(GameCtx);

/** 3D 무대를 게임 상태와 동기화 */
function useStageSync(s: GameState, ready: boolean) {
  const soul = currentSoul(s);
  const soulKey = s.screen === 'play' && soul ? `${s.day}-${s.idx}-${soul.id}` : '';
  useEffect(() => {
    if (!ready) return;
    const shot = s.screen === 'play' ? 'play' : s.screen;
    world.setShot(shot);
    if (s.screen === 'ending') {
      const type = computeEnding(s.correct, s.judged, s.mercy, s.bribes);
      world.setMood(type === 'hell' ? 'hell' : type === 'officer' ? 'gray' : 'dawn');
      world.showSelf(SELF_BASE.look);
      world.clearSoul();
    } else {
      world.setMood('night');
      world.showSelf(null);
    }
    if (s.screen === 'memo' || s.screen === 'dayEnd') {
      world.yeomraExpression(s.screen === 'dayEnd' && s.dayJudged > 0 && s.dayCorrect / s.dayJudged < 0.6 ? 'angry' : 'smile');
      setTimeout(() => world.yeomraTalk(2600), 700);
    }
    if (s.screen === 'title' || s.screen === 'memo') world.clearSoul();
  }, [s.screen, ready]);

  useEffect(() => {
    if (!ready || !soulKey || !soul) return;
    world.presentSoul(soul.look, s.idx + s.day * 7);
    sfx.bell();
    setTimeout(() => world.soulTalk(1800), 900);
  }, [soulKey, ready]);

  useEffect(() => {
    if (ready && s.screen === 'play') world.soulSuspicion(s.suspicion);
  }, [s.suspicion, ready]);

  const lastLen = useRef(0);
  useEffect(() => {
    const last = s.chatLog[s.chatLog.length - 1];
    if (ready && s.chatLog.length > lastLen.current && last?.role === 'npc') world.soulTalk(Math.min(3000, last.text.length * 70));
    lastLen.current = s.chatLog.length;
  }, [s.chatLog.length, ready]);

  useEffect(() => {
    if (!ready || !s.lastResult) return;
    const v = s.lastResult.chosen;
    if (v !== 'timeout') {
      world.stampSlam(v);
      setTimeout(() => world.dismissSoul(v), 650);
    } else world.dismissSoul('timeout');
  }, [s.lastResult, ready]);
}

export default function App() {
  const [s, dispatch] = useReducer(gameReducer, initialState);
  const [ready, setReady] = useState(false);
  const [portraits, setPortraits] = useState<Record<string, string>>({});
  const [muted, setMute] = useState(isMuted());
  const stageRef = useRef<HTMLDivElement>(null);

  // 3D 무대 초기화 (폰트가 로드된 뒤 — 현판 글씨용)
  useEffect(() => {
    if (!stageRef.current || world.running) return;
    const el = stageRef.current;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    const go = () => {
      if (world.running) return;
      try {
        world.init(el);
        world.setShot('title', true);
        setReady(true);
      } catch (e) {
        console.error('3D 초기화 실패', e);
        setReady(false);
      }
    };
    const timeout = setTimeout(go, 2500);
    Promise.all([fonts?.load('900 40px "Noto Serif KR"', '冥府閻羅王'), fonts?.load('800 40px "Nanum Myeongjo"')]).finally(() => { clearTimeout(timeout); go(); });
  }, []);

  useEffect(() => {
    probeAi().then((ok) => dispatch({ type: 'AI_MODE', mode: ok ? 'online' : 'offline' }));
  }, []);

  // 그날 망자 초상화 미리 렌더
  useEffect(() => {
    if (!ready || s.screen !== 'play') return;
    const next: Record<string, string> = {};
    s.daySouls.forEach((soul, i) => {
      const url = world.portrait(soul.id, soul.look, i + s.day * 7);
      if (url) next[soul.id] = url;
    });
    setPortraits((p) => ({ ...p, ...next }));
  }, [ready, s.screen, s.day, s.daySouls]);
  useEffect(() => {
    if (!ready) return;
    const y = world.portrait('__yeomra', 'yeomra');
    const st = world.portrait('__staff', 'staff');
    setPortraits((p) => ({ ...p, __yeomra: y, __staff: st }));
  }, [ready]);

  useTimer(s, dispatch);
  useStageSync(s, ready);

  return (
    <GameCtx.Provider value={{ s, dispatch, portraits }}>
      <div ref={stageRef} className="stage3d" aria-hidden="true" />
      {!ready && <div className="stage-fallback" />}
      <div className="frame">
        <button
          type="button"
          className="mute"
          aria-label={muted ? '소리 켜기' : '소리 끄기'}
          onClick={() => { setMuted(!muted); setMute(!muted); }}
        >
          {muted ? '🔇' : '🔊'}
        </button>
        {s.screen === 'title' && <Fade k="title"><TitleScreen /></Fade>}
        {s.screen === 'memo' && <Fade k={`memo${s.day}`}><MemoScreen /></Fade>}
        {s.screen === 'play' && <Fade k={`play${s.day}`}><PlayScreen /></Fade>}
        {s.screen === 'dayEnd' && <Fade k={`end${s.day}`}><DayEndScreen /></Fade>}
        {s.screen === 'ending' && <Fade k="ending" className="slow"><EndingScreen /></Fade>}
      </div>
    </GameCtx.Provider>
  );
}
