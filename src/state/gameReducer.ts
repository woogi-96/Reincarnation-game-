import { DAYS } from '../data/days';
import type { ChatLine, Soul, Verdict } from '../data/types';
import { buildSelfCard } from '../engine/selfCard';
import { judge, type JudgeResult } from '../engine/verdict';

export const MAX_QUESTIONS = 4;
export const QUESTION_COST = 6;

export type Screen = 'title' | 'memo' | 'play' | 'dayEnd' | 'ending';

export interface GameState {
  screen: Screen;
  day: number;
  idx: number;
  daySouls: Soul[];
  coins: number;
  correct: number;
  judged: number;
  mercy: number;
  bribes: number;
  dayCorrect: number;
  dayJudged: number;
  dayMercy: number;
  dayCoins: number;
  timeLeft: number;
  revealed: boolean;
  askedIds: string[];
  asked: number;
  suspicion: number;
  bribeTaken: boolean;
  locked: boolean;
  waiting: boolean;
  sheet: 'none' | 'ask' | 'rules';
  chatLog: ChatLine[];
  lastResult?: JudgeResult & { coinDelta: number };
  selfVerdict?: { verdict: Verdict | 'timeout'; answer: Verdict };
  aiMode: 'checking' | 'online' | 'offline';
  /** 행적 진실 공개 애니메이션 트리거 */
  revealTick: number;
}

export type Action =
  | { type: 'START' }
  | { type: 'BEGIN_DAY' }
  | { type: 'TICK'; dt: number }
  | { type: 'OPEN_SHEET'; sheet: 'ask' | 'rules' }
  | { type: 'CLOSE_SHEET' }
  | { type: 'ASK_START'; text: string; id?: string }
  | { type: 'ASK_ANSWER'; text: string; reveal: boolean; suspicion: number }
  | { type: 'ASK_FAIL' }
  | { type: 'SYSTEM'; text: string }
  | { type: 'TAKE_BRIBE' }
  | { type: 'JUDGE'; verdict: Verdict | 'timeout' }
  | { type: 'NEXT' }
  | { type: 'NEXT_DAY' }
  | { type: 'RESTART' }
  | { type: 'AI_MODE'; mode: 'online' | 'offline' };

export const initialState: GameState = {
  screen: 'title',
  day: 0,
  idx: 0,
  daySouls: [],
  coins: 0,
  correct: 0,
  judged: 0,
  mercy: 0,
  bribes: 0,
  dayCorrect: 0,
  dayJudged: 0,
  dayMercy: 0,
  dayCoins: 0,
  timeLeft: 0,
  revealed: false,
  askedIds: [],
  asked: 0,
  suspicion: 0,
  bribeTaken: false,
  locked: false,
  waiting: false,
  sheet: 'none',
  chatLog: [],
  aiMode: 'checking',
  revealTick: 0,
};

function soulReset(s: GameState): Partial<GameState> {
  return {
    timeLeft: DAYS[s.day].time,
    revealed: false,
    askedIds: [],
    asked: 0,
    suspicion: 0,
    bribeTaken: false,
    locked: false,
    waiting: false,
    sheet: 'none',
    chatLog: [],
    lastResult: undefined,
  };
}

export function currentSoul(s: GameState): Soul | undefined {
  return s.daySouls[s.idx];
}

export function gameReducer(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'START': {
      // 개발 중 QA 용: ?debugDay=2 로 해당 일차부터 시작 (배포 빌드에서는 무시)
      let day = 0;
      if (import.meta.env.DEV) {
        try { day = Math.min(DAYS.length - 1, Math.max(0, Number(new URLSearchParams(location.search).get('debugDay') ?? 0) || 0)); } catch { /* noop */ }
      }
      return { ...initialState, aiMode: s.aiMode, screen: 'memo', day };
    }
    case 'BEGIN_DAY': {
      const day = DAYS[s.day];
      const daySouls = day.self ? [buildSelfCard(s.mercy, s.bribes)] : day.souls;
      const next = { ...s, screen: 'play' as const, idx: 0, daySouls, dayCorrect: 0, dayJudged: 0, dayMercy: 0, dayCoins: 0 };
      return { ...next, ...soulReset(next) };
    }
    case 'TICK': {
      if (s.screen !== 'play' || s.locked || s.sheet !== 'none' || s.waiting) return s;
      const t = Math.max(0, s.timeLeft - a.dt);
      if (t <= 0) return gameReducer({ ...s, timeLeft: 0 }, { type: 'JUDGE', verdict: 'timeout' });
      return { ...s, timeLeft: t };
    }
    case 'OPEN_SHEET':
      if (s.locked) return s;
      return { ...s, sheet: a.sheet };
    case 'CLOSE_SHEET':
      return { ...s, sheet: 'none', waiting: false };
    case 'ASK_START': {
      if (s.asked >= MAX_QUESTIONS || s.locked) return s;
      return {
        ...s,
        asked: s.asked + 1,
        askedIds: a.id ? [...s.askedIds, a.id] : s.askedIds,
        timeLeft: Math.max(1, s.timeLeft - QUESTION_COST),
        waiting: true,
        chatLog: [...s.chatLog, { role: 'player', text: a.text }],
      };
    }
    case 'ASK_ANSWER': {
      const soul = currentSoul(s);
      const reveal = a.reveal && !!soul?.stain && !s.revealed;
      return {
        ...s,
        waiting: false,
        suspicion: a.suspicion,
        revealed: s.revealed || reveal,
        revealTick: reveal ? s.revealTick + 1 : s.revealTick,
        chatLog: [...s.chatLog, { role: 'npc', text: a.text }, ...(reveal ? [{ role: 'system' as const, text: '진실이 드러났다! 기록 카드가 진짜 기록으로 바뀐다.' }] : [])],
      };
    }
    case 'ASK_FAIL':
      return { ...s, waiting: false, asked: Math.max(0, s.asked - 1), timeLeft: s.timeLeft + QUESTION_COST, chatLog: s.chatLog.slice(0, -1) };
    case 'SYSTEM':
      return { ...s, waiting: false, chatLog: [...s.chatLog, { role: 'system', text: a.text }] };
    case 'TAKE_BRIBE': {
      const soul = currentSoul(s);
      if (!soul?.bribe || s.bribeTaken || s.locked) return s;
      return { ...s, bribeTaken: true, bribes: s.bribes + 1, coins: s.coins + soul.bribe, dayCoins: s.dayCoins + soul.bribe, chatLog: [...s.chatLog, { role: 'system', text: `봉투를 슬쩍 받았다. (+${soul.bribe}냥)` }] };
    }
    case 'JUDGE': {
      const soul = currentSoul(s);
      if (!soul || s.locked) return s;
      const r = judge(soul, s.day, a.verdict, s.revealed);
      if (soul.self) {
        return { ...s, locked: true, sheet: 'none', selfVerdict: { verdict: a.verdict, answer: r.answer }, lastResult: { ...r, coinDelta: 0 } };
      }
      const ok = r.outcome === 'correct' || r.outcome === 'mercy';
      const coinDelta = ok ? 100 : 0;
      return {
        ...s,
        locked: true,
        sheet: 'none',
        waiting: false,
        judged: s.judged + 1,
        dayJudged: s.dayJudged + 1,
        correct: s.correct + (ok ? 1 : 0),
        dayCorrect: s.dayCorrect + (ok ? 1 : 0),
        mercy: s.mercy + (r.outcome === 'mercy' ? 1 : 0),
        dayMercy: s.dayMercy + (r.outcome === 'mercy' ? 1 : 0),
        coins: s.coins + coinDelta,
        dayCoins: s.dayCoins + coinDelta,
        lastResult: { ...r, coinDelta },
      };
    }
    case 'NEXT': {
      const day = DAYS[s.day];
      if (day.self) return { ...s, screen: 'ending' };
      if (s.idx + 1 < s.daySouls.length) {
        const next = { ...s, idx: s.idx + 1 };
        return { ...next, ...soulReset(next) };
      }
      return { ...s, screen: 'dayEnd', sheet: 'none' };
    }
    case 'NEXT_DAY':
      return { ...s, screen: 'memo', day: Math.min(DAYS.length - 1, s.day + 1) };
    case 'RESTART':
      return { ...initialState, aiMode: s.aiMode };
    case 'AI_MODE':
      return { ...s, aiMode: a.mode };
  }
}
