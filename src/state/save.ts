import { initialState, type GameState } from './gameReducer';

/** 저장 데이터 — 버전이 바뀌면 migrate 에서 보정한다 (향후 클라우드 저장도 같은 구조 사용) */
const KEY = 'jeoseung.save';
export const SAVE_VERSION = 3;

interface SaveFile { version: number; savedAt: number; state: GameState }

export function saveGame(s: GameState) {
  if (s.screen === 'title' || s.screen === 'play' || s.screen === 'ending') return;
  try {
    const data: SaveFile = { version: SAVE_VERSION, savedAt: Date.now(), state: { ...s, sheet: 'none', waiting: false, lastResult: undefined, toast: undefined, chatLog: [] } };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* 저장 공간 없음·차단 — 게임은 계속 */ }
}

export function loadGame(): { state: GameState; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const f = JSON.parse(raw) as SaveFile;
    if (!f || typeof f.version !== 'number' || !f.state) return null;
    // 이전 버전에 없던 필드는 기본값으로 채운다
    const state = { ...initialState, ...f.state } as GameState;
    if (!state.inventory) state.inventory = {};
    if (!state.retried) state.retried = [];
    if (!state.tasksDone) state.tasksDone = [];
    if (!state.gifts) state.gifts = [];
    for (const k of ['restDays', 'reportDays', 'interviewed'] as const) if (!state[k]) (state as unknown as Record<string, unknown[]>)[k] = [];
    if (typeof state.timeBuff !== 'number') state.timeBuff = 0;
    if (typeof state.seenForms !== 'boolean') state.seenForms = true;
    if (!Array.isArray(state.seenGuides)) state.seenGuides = [];
    return { state, savedAt: f.savedAt };
  } catch {
    return null;
  }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}
