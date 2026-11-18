import { createContext, useContext, useEffect, useReducer, useRef, useState, type Dispatch } from 'react';
import { gameReducer, initialState, type Action, type GameState, currentSoul } from './state/gameReducer';
import { useTimer } from './hooks/useTimer';
import { probeAi } from './api/interrogate';
import { world } from './three/world';
import { MERCHANT_LOOK, SELF_BASE, allSouls } from './data/days';
import { LIVING } from './data/world';
import { loadGame, saveGame } from './state/save';
import { computeEnding } from './engine/ending';
import { TitleScreen } from './components/TitleScreen';
import { MemoScreen } from './components/MemoScreen';
import { StoryScreen } from './components/StoryScreen';
import { ExploreScreen } from './components/ExploreScreen';
import { PlayScreen } from './components/PlayScreen';
import { DayEndScreen } from './components/DayEndScreen';
import { EndingScreen } from './components/EndingScreen';
import { Fade } from './components/common';
import { isMuted, music, setMuted, sfx } from './audio/sfx';

interface Ctx { s: GameState; dispatch: Dispatch<Action>; portraits: Record<string, string> }
export { loadGame };
const GameCtx = createContext<Ctx>(null as unknown as Ctx);
export const useGame = () => useContext(GameCtx);

/** 3D 무대를 게임 상태와 동기화 */
function useStageSync(s: GameState, ready: boolean) {
  const prevScreen = useRef<string>('title');
  const soul = currentSoul(s);
  const soulKey = s.screen === 'play' && soul ? `${s.day}-${s.idx}-${soul.id}` : '';
  useEffect(() => {
    if (!ready) return;
    const shot = s.screen === 'story' ? (s.story === 'day' && s.day === 0 ? 'title' : s.story === 'epilogue' ? 'dayEnd' : 'memo') : s.screen;
    if (s.screen === 'explore') {
      world.ensurePlayer(SELF_BASE.look);
      // 판결석에서 일어나면 재판장 안, 하루를 시작하면 이승 골목(또는 마당 관문)에서
      if (prevScreen.current === 'play') world.setMap('court', [1.9, 1.6, Math.PI]);
      else if (prevScreen.current !== 'explore') world.setMap(s.map, s.map === 'iseung' ? [-10.6, 0, Math.PI / 2] : s.map === 'jeoseung' ? [-4.4, -5.6, Math.PI] : [0, 2.6, Math.PI]);
    }
    world.setShot(shot);
    prevScreen.current = s.screen;
    if (s.screen === 'ending') {
      const type = computeEnding(s.correct, s.judged, s.mercy, s.bribes);
      world.setMood(type === 'hell' ? 'hell' : type === 'officer' ? 'gray' : 'dawn');
      world.showSelf(SELF_BASE.look);
      world.clearSoul();
    } else {
      world.setMood('night');
      world.showSelf(null);
    }
    if (s.screen === 'memo' || s.screen === 'dayEnd' || s.screen === 'story') {
      world.yeomraExpression(s.screen === 'dayEnd' && s.dayJudged > 0 && s.dayCorrect / s.dayJudged < 0.6 ? 'angry' : 'smile');
      setTimeout(() => world.yeomraTalk(2600), 700);
    }
    if (s.screen !== 'play') world.clearSoul();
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
  const [q, setQ] = useState<'high' | 'low'>(() => { try { return (localStorage.getItem('jeoseung.quality') as 'high' | 'low') ?? 'high'; } catch { return 'high'; } });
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
    if (!ready || (s.screen !== 'play' && s.screen !== 'explore')) return;
    const next: Record<string, string> = {};
    s.daySouls.forEach((soul, i) => {
      const url = world.portrait(soul.id, soul.look, i + s.day * 7);
      if (url) next[soul.id] = url;
    });
    // 사후세계에서 다시 만나는 망자들
    allSouls().filter((k) => s.verdicts[k.id] && !portraits[k.id]).forEach((k, i) => {
      const url = world.portrait(k.id, k.look, 70 + i);
      if (url) next[k.id] = url;
    });
    setPortraits((p) => ({ ...p, ...next }));
  }, [ready, s.screen, s.day, s.daySouls, Object.keys(s.verdicts).length]);
  useEffect(() => {
    if (!ready) return;
    const y = world.portrait('__yeomra', 'yeomra');
    const st = world.portrait('__staff', 'staff');
    const me = world.portrait('__me', SELF_BASE.look, 3);
    const gh = world.portrait('__ghost', 'ghost');
    const mc = world.portrait('__merchant', MERCHANT_LOOK, 13);
    const living = Object.fromEntries(LIVING.map((n, i) => [n.id, world.portrait(n.id, n.look, 40 + i)]));
    setPortraits((p) => ({ ...p, __yeomra: y, __staff: st, __me: me, __ghost: gh, __merchant: mc, ...living }));
  }, [ready]);

  useTimer(s, dispatch);
  useStageSync(s, ready);

  // 자동 저장 (심판 진행 중 제외)
  useEffect(() => {
    const id = setTimeout(() => saveGame(s), 400);
    return () => clearTimeout(id);
  }, [s.screen, s.map, s.day, s.idx, s.coins, s.evidence.length, s.inventory, s.placements, s.orbsTaken.length]);

  // 배경음악: 화면·맵에 따라 (첫 터치 이후 재생 — 브라우저 자동재생 정책)
  useEffect(() => {
    const track = s.screen === 'title' ? 'title' : s.screen === 'explore' ? (s.map === 'office' ? 'court' : s.map) : s.screen === 'play' ? 'court' : s.screen === 'ending' ? (computeEnding(s.correct, s.judged, s.mercy, s.bribes) === 'hell' ? 'hell' : 'heaven') : 'jeoseung';
    const start = () => music.play(track as Parameters<typeof music.play>[0]);
    start();
    window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, [s.screen, s.map]);

  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!s.toast) return;
    setToast(s.toast.text);
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [s.toast?.id]);

  return (
    <GameCtx.Provider value={{ s, dispatch, portraits }}>
      <div ref={stageRef} className="stage3d" aria-hidden="true" />
      {!ready && <div className="stage-fallback" />}
      <div className="frame">
        {s.screen === 'title' && <button type="button" className="qual" onClick={() => { const q = world.quality === 'high' ? 'low' : 'high'; world.setQuality(q); setQ(q); }} aria-label="그래픽 품질 전환">
          {q === 'high' ? '그래픽: 고화질' : '그래픽: 저사양'}
        </button>}
        <button
          type="button"
          className="mute"
          aria-label={muted ? '소리 켜기' : '소리 끄기'}
          onClick={() => { setMuted(!muted); setMute(!muted); }}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{muted ? <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />}</svg>
        </button>
        {s.screen === 'title' && <Fade k="title"><TitleScreen /></Fade>}
        {toast && <div className="toast global" role="status">{toast}</div>}
        {s.screen === 'story' && <Fade k={`story${s.story}${s.day}`}><StoryScreen /></Fade>}
        {s.screen === 'memo' && <Fade k={`memo${s.day}`}><MemoScreen /></Fade>}
        {s.screen === 'explore' && <Fade k={`explore${s.day}`}><ExploreScreen /></Fade>}
        {s.screen === 'play' && <Fade k={`play${s.day}`}><PlayScreen /></Fade>}
        {s.screen === 'dayEnd' && <Fade k={`end${s.day}`}><DayEndScreen /></Fade>}
        {s.screen === 'ending' && <Fade k="ending" className="slow"><EndingScreen /></Fade>}
      </div>
    </GameCtx.Provider>
  );
}
