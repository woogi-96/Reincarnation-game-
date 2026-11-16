import { useEffect, useRef, type Dispatch } from 'react';
import type { Action, GameState } from '../state/gameReducer';
import { sfx } from '../audio/sfx';

/** SPEC — 100ms 간격 타이머. 판정·시트 오픈·AI 응답 대기 중에는 멈춘다 (리듀서에서 처리). */
export function useTimer(s: GameState, dispatch: Dispatch<Action>) {
  const running = s.screen === 'play' && !s.locked;
  const lastWarn = useRef(-1);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'TICK', dt: (now - last) / 1000 });
      last = now;
    }, 100);
    return () => clearInterval(id);
  }, [running, dispatch]);

  useEffect(() => {
    const sec = Math.ceil(s.timeLeft);
    if (running && s.sheet === 'none' && sec <= 10 && sec > 0 && sec !== lastWarn.current) {
      lastWarn.current = sec;
      sec <= 5 ? sfx.warn() : sfx.tick();
    }
  }, [s.timeLeft, running, s.sheet]);
}
