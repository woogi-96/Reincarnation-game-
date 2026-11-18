import { DAYS, allSouls } from '../data/days';
import { TASKS, type AfterMap } from '../data/afterlife';
import type { ChatLine, Soul, Verdict } from '../data/types';
import { buildSelfCard } from '../engine/selfCard';
import { judge, type JudgeResult } from '../engine/verdict';
import { EVIDENCE, SHOP, TRIALS, type MapId } from '../data/world';

export interface Placement { uid: string; itemId: string; x: number; z: number; rot: number; r: number }
export interface RewardLine { label: string; amount: number }

export const MAX_QUESTIONS = 4;
export const QUESTION_COST = 6;

export type Screen = 'title' | 'story' | 'memo' | 'explore' | 'play' | 'dayEnd' | 'ending';
export const PERFECT_BONUS = 50;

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
  sheet: 'none' | 'ask' | 'rules' | 'evidence';
  chatLog: ChatLine[];
  lastResult?: JudgeResult & { coinDelta: number; perfect?: boolean };
  selfVerdict?: { verdict: Verdict | 'timeout'; answer: Verdict };
  aiMode: 'checking' | 'online' | 'offline';
  /** 행적 진실 공개 애니메이션 트리거 */
  revealTick: number;
  /** 'day' = 일차 시작 컷신, 'epilogue' = 엔딩 직전 */
  story: 'day' | 'epilogue';
  /** 기억 구슬·질문으로 진실이 드러난 망자 id (일차를 넘어 유지) */
  revealedIds: string[];
  orbsTaken: string[];
  coinsTaken: string[];
  perfects: number;
  /** 현재 탐색 중인 맵 */
  map: MapId;
  evidence: string[];
  /** 증거 제시 성공 `${soulId}:${claimId}` */
  presented: string[];
  inventory: Record<string, number>;
  placements: Placement[];
  cloudLog: { day: number; label: string; amount: number }[];
  verdicts: Record<string, { verdict: Verdict | 'timeout'; outcome: string; day: number }>;
  lastReward?: { lines: RewardLine[]; total: number };
  retried: string[];
  tasksDone: string[];
  gifts: string[];
  toast?: { text: string; id: number };
  /** '두 가지 모습' 안내를 봤는지 */
  seenForms: boolean;
  /** 재판 안내를 본 항목 (trial · save · stain · bribe · self) */
  seenGuides: string[];
  /** 휴게실 휴식 → 다음 재판 시간 보너스(초) */
  timeBuff: number;
  restDays: number[];
  reportDays: number[];
  interviewed: string[];
}

export type Action =
  | { type: 'START' }
  | { type: 'BEGIN_DAY' }
  | { type: 'TICK'; dt: number }
  | { type: 'OPEN_SHEET'; sheet: 'ask' | 'rules' | 'evidence' }
  | { type: 'CLOSE_SHEET' }
  | { type: 'ASK_START'; text: string; id?: string }
  | { type: 'ASK_ANSWER'; text: string; reveal: boolean; suspicion: number }
  | { type: 'ASK_FAIL' }
  | { type: 'SYSTEM'; text: string }
  | { type: 'TAKE_BRIBE' }
  | { type: 'JUDGE'; verdict: Verdict | 'timeout'; perfect?: boolean }
  | { type: 'HOLD'; on: boolean }
  | { type: 'STORY_DONE' }
  | { type: 'SIT' }
  | { type: 'PICK_ORB'; id: string; revealSoul?: string }
  | { type: 'COIN'; id: string; value: number }
  | { type: 'NEXT_EXPLORE' }
  | { type: 'MOVE_MAP'; map: MapId }
  | { type: 'COLLECT'; id: string }
  | { type: 'PRESENT'; claimId: string; ok: boolean }
  | { type: 'BUY'; itemId: string }
  | { type: 'PLACE'; placement: Placement }
  | { type: 'UNPLACE'; uid: string }
  | { type: 'TOAST'; text: string }
  | { type: 'LOAD'; state: GameState }
  | { type: 'RETRIAL'; soulId: string; verdict: Verdict }
  | { type: 'TASK'; place: AfterMap }
  | { type: 'REST' }
  | { type: 'SEEN_FORMS' }
  | { type: 'SEEN_GUIDE'; key: string }
  | { type: 'GIFT_ITEM'; item: string; text: string }
  | { type: 'REPORT' }
  | { type: 'INTERVIEW'; soulId: string; reveal: boolean }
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
  story: 'day',
  revealedIds: [],
  orbsTaken: [],
  coinsTaken: [],
  perfects: 0,
  map: 'jeoseung',
  evidence: [],
  presented: [],
  inventory: {},
  placements: [],
  cloudLog: [],
  verdicts: {},
  retried: [],
  tasksDone: [],
  gifts: [],
  timeBuff: 0,
  restDays: [],
  reportDays: [],
  interviewed: [],
  seenForms: false,
  seenGuides: [],
};

/** 염라대왕의 업적 선물 — 조건을 처음 달성하면 희귀 장식을 준다 */
const GIFTS: { id: string; item: string; text: string; test: (s: GameState) => boolean }[] = [
  { id: 'g-first', item: 'scroll', text: '첫 공정한 판결! 염라대왕이 "公正" 족자를 선물했다.', test: (s) => s.correct >= 1 },
  { id: 'g-five', item: 'orb', text: '공정한 판결 5회! 염라대왕이 빛나는 구슬을 선물했다.', test: (s) => s.correct >= 5 },
  { id: 'g-evidence', item: 'cloudlamp', text: '증거 제시 5회! 염라대왕이 구름 등불을 선물했다.', test: (s) => s.presented.length >= 5 },
  { id: 'g-retrial', item: 'starlight', text: '첫 재심으로 억울함을 풀었다! 별빛 장식을 선물받았다.', test: (s) => s.retried.length >= 1 },
  { id: 'g-ten', item: 'goldchair', text: '공정한 판결 10회! 염라대왕이 황금 의자를 하사했다.', test: (s) => s.correct >= 10 },
];

export function applyGifts(s: GameState): GameState {
  const due = GIFTS.find((g) => !s.gifts.includes(g.id) && g.test(s));
  if (!due) return s;
  return applyGifts({ ...s, gifts: [...s.gifts, due.id], inventory: { ...s.inventory, [due.item]: (s.inventory[due.item] ?? 0) + 1 }, toast: { text: `염라대왕의 선물 — ${due.text} (가방에 추가)`, id: Date.now() } });
}

function soulReset(s: GameState): Partial<GameState> {
  return {
    timeLeft: DAYS[s.day].time + s.timeBuff,
    timeBuff: 0,
    revealed: !!s.daySouls[s.idx] && s.revealedIds.includes(s.daySouls[s.idx].id),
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
  const next = reduce(s, a);
  return next !== s && (a.type === 'JUDGE' || a.type === 'PRESENT' || a.type === 'RETRIAL') ? applyGifts(next) : next;
}

function reduce(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'START': {
      // 개발 중 QA 용: ?debugDay=2 로 해당 일차부터 시작 (배포 빌드에서는 무시)
      let day = 0;
      if (import.meta.env.DEV) {
        try { day = Math.min(DAYS.length - 1, Math.max(0, Number(new URLSearchParams(location.search).get('debugDay') ?? 0) || 0)); } catch { /* noop */ }
      }
      return { ...initialState, aiMode: s.aiMode, screen: 'story', story: 'day', day };
    }
    case 'BEGIN_DAY': {
      const day = DAYS[s.day];
      const daySouls = day.self ? [buildSelfCard(s.mercy, s.bribes)] : day.souls;
      const hasCase = EVIDENCE.some((e) => e.day === s.day);
      return { ...s, screen: 'explore', map: hasCase ? 'iseung' : 'jeoseung', idx: 0, daySouls, dayCorrect: 0, dayJudged: 0, dayMercy: 0, dayCoins: 0, sheet: 'none' };
    }
    case 'STORY_DONE':
      return { ...s, screen: s.story === 'epilogue' ? 'ending' : 'memo' };
    case 'SIT': {
      if (s.screen !== 'explore' || s.idx >= s.daySouls.length) return s;
      const next = { ...s, screen: 'play' as const, map: 'court' as const };
      return { ...next, ...soulReset(next) };
    }
    case 'MOVE_MAP': {
      const cross = (s.map === 'iseung') !== (a.map === 'iseung');
      if (!cross) return { ...s, map: a.map };
      return { ...s, map: a.map, toast: { text: a.map === 'iseung' ? '사람의 모습이 되었다 — 이승에서는 산 사람들과 대화하고 증거를 주울 수 있다.' : '귀신의 모습이 되었다 — 저승에서는 망자를 만나고 심판할 수 있다.', id: Date.now() } };
    }
    case 'COLLECT':
      if (s.evidence.includes(a.id)) return s;
      return { ...s, evidence: [...s.evidence, a.id], toast: { text: `증거 획득: ${EVIDENCE.find((e) => e.id === a.id)?.name ?? ''}`, id: Date.now() } };
    case 'PRESENT': {
      const soul = currentSoul(s);
      if (!soul || s.locked) return s;
      if (!a.ok) return { ...s, suspicion: Math.max(0, s.suspicion - 10), chatLog: [...s.chatLog, { role: 'system', text: '증거가 맞지 않는다. 망자가 반박했다.' }] };
      const key = `${soul.id}:${a.claimId}`;
      if (s.presented.includes(key)) return s;
      const claim = TRIALS[soul.id]?.claims.find((c) => c.id === a.claimId);
      const reveal = claim?.effect === 'reveal' && !!soul.stain && !s.revealed;
      return {
        ...s,
        presented: [...s.presented, key],
        suspicion: Math.min(100, s.suspicion + 25),
        revealed: s.revealed || reveal,
        revealedIds: reveal ? [...s.revealedIds, soul.id] : s.revealedIds,
        revealTick: reveal ? s.revealTick + 1 : s.revealTick,
        chatLog: [...s.chatLog, ...(claim?.success ?? []).map((l) => ({ role: 'npc' as const, text: l.text })), { role: 'system', text: reveal ? '증거로 거짓말을 깨뜨렸다! 기록 카드가 진짜 기록으로 바뀐다.' : '증거가 증언과 맞아떨어졌다.' }],
      };
    }
    case 'BUY': {
      const item = SHOP.find((i) => i.id === a.itemId);
      if (!item || s.coins < item.price) return s;
      const owned = (s.inventory[item.id] ?? 0) + s.placements.filter((p) => p.itemId === item.id).length;
      if (!item.stackable && owned > 0) return s;
      return {
        ...s,
        coins: s.coins - item.price,
        inventory: { ...s.inventory, [item.id]: (s.inventory[item.id] ?? 0) + 1 },
        cloudLog: [...s.cloudLog, { day: s.day, label: `구매: ${item.name}`, amount: -item.price }],
        toast: { text: `${item.name} 구매 완료! 재판장에서 배치할 수 있어요.`, id: Date.now() },
      };
    }
    case 'PLACE': {
      const exists = s.placements.find((p) => p.uid === a.placement.uid);
      if (exists) return { ...s, placements: s.placements.map((p) => (p.uid === a.placement.uid ? a.placement : p)) };
      const have = s.inventory[a.placement.itemId] ?? 0;
      if (have <= 0) return s;
      return { ...s, placements: [...s.placements, a.placement], inventory: { ...s.inventory, [a.placement.itemId]: have - 1 } };
    }
    case 'UNPLACE': {
      const p = s.placements.find((k) => k.uid === a.uid);
      if (!p) return s;
      return { ...s, placements: s.placements.filter((k) => k.uid !== a.uid), inventory: { ...s.inventory, [p.itemId]: (s.inventory[p.itemId] ?? 0) + 1 } };
    }
    case 'RETRIAL': {
      const rec = s.verdicts[a.soulId];
      const soul = allSouls().find((k) => k.id === a.soulId);
      if (!rec || !soul || s.retried.includes(a.soulId)) return s;
      const r = judge(soul, rec.day, a.verdict, true);
      if (r.outcome !== 'correct' && r.outcome !== 'mercy') {
        return { ...s, toast: { text: '재심 판결도 기록과 맞지 않는다. 다시 살펴보자.', id: Date.now() } };
      }
      return {
        ...s,
        retried: [...s.retried, a.soulId],
        verdicts: { ...s.verdicts, [a.soulId]: { verdict: a.verdict, outcome: 'retried', day: rec.day } },
        coins: s.coins + 60,
        cloudLog: [...s.cloudLog, { day: s.day, label: `재심: ${soul.name}의 억울함을 풀어 줌`, amount: 60 }],
        toast: { text: `재심 완료! ${soul.name}이(가) ${a.verdict}(으)로 옮겨 갑니다. (구름 +60)`, id: Date.now() },
      };
    }
    case 'TASK': {
      const key = `${s.day}:${a.place}`;
      if (s.tasksDone.includes(key)) return s;
      const t = TASKS[a.place];
      return { ...s, tasksDone: [...s.tasksDone, key], coins: s.coins + t.reward, cloudLog: [...s.cloudLog, { day: s.day, label: `운영: ${t.name}`, amount: t.reward }], toast: { text: `${t.name} 완료! (구름 +${t.reward})`, id: Date.now() } };
    }
    case 'SEEN_GUIDE':
      return s.seenGuides.includes(a.key) ? s : { ...s, seenGuides: [...s.seenGuides, a.key] };
    case 'GIFT_ITEM':
      return { ...s, inventory: { ...s.inventory, [a.item]: (s.inventory[a.item] ?? 0) + 1 }, toast: { text: a.text, id: Date.now() } };
    case 'SEEN_FORMS':
      return { ...s, seenForms: true };
    case 'REST':
      if (s.restDays.includes(s.day)) return { ...s, toast: { text: '오늘은 이미 쉬었다. 깨비: "또 쉬시게요?"', id: Date.now() } };
      return { ...s, restDays: [...s.restDays, s.day], timeBuff: 10, toast: { text: '따뜻한 국화차 한 잔. 다음 재판 제한 시간 +10초!', id: Date.now() } };
    case 'REPORT': {
      if (s.reportDays.includes(s.day)) return { ...s, toast: { text: '오늘 보고는 이미 올렸다.', id: Date.now() } };
      if (s.dayJudged === 0) return { ...s, toast: { text: '염라대왕: "보고할 판결이 없지 않나? 일부터 하게."', id: Date.now() } };
      const amt = s.dayCorrect * 15 + 10;
      return { ...s, reportDays: [...s.reportDays, s.day], coins: s.coins + amt, cloudLog: [...s.cloudLog, { day: s.day, label: '염라대왕 업무 보고 결재', amount: amt }], toast: { text: `업무 보고 결재 완료! 염라의 구름 +${amt}`, id: Date.now() } };
    }
    case 'INTERVIEW': {
      if (s.interviewed.includes(a.soulId)) return s;
      const soul = s.daySouls.find((k) => k.id === a.soulId);
      const reveal = a.reveal && !!soul?.stain && !s.revealedIds.includes(a.soulId);
      return { ...s, interviewed: [...s.interviewed, a.soulId], revealedIds: reveal ? [...s.revealedIds, a.soulId] : s.revealedIds, toast: reveal ? { text: '사전 면담에서 진실이 드러났다! 재판 때 진짜 기록이 보입니다.', id: Date.now() } : s.toast };
    }
    case 'TOAST':
      return { ...s, toast: { text: a.text, id: Date.now() } };
    case 'LOAD':
      return { ...a.state, aiMode: s.aiMode };
    case 'PICK_ORB': {
      if (s.orbsTaken.includes(a.id)) return s;
      const revealedIds = a.revealSoul && !s.revealedIds.includes(a.revealSoul) ? [...s.revealedIds, a.revealSoul] : s.revealedIds;
      return { ...s, orbsTaken: [...s.orbsTaken, a.id], revealedIds };
    }
    case 'COIN':
      if (s.coinsTaken.includes(a.id)) return s;
      return { ...s, coinsTaken: [...s.coinsTaken, a.id], coins: s.coins + a.value, dayCoins: s.dayCoins + a.value };
    case 'HOLD':
      return { ...s, waiting: a.on };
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
        revealedIds: reveal && soul ? [...s.revealedIds, soul.id] : s.revealedIds,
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
      return { ...s, bribeTaken: true, bribes: s.bribes + 1, coins: s.coins + soul.bribe, dayCoins: s.dayCoins + soul.bribe, chatLog: [...s.chatLog, { role: 'system', text: `봉투를 슬쩍 받았다. (구름 +${soul.bribe})` }] };
    }
    case 'JUDGE': {
      const soul = currentSoul(s);
      if (!soul || s.locked) return s;
      const r = judge(soul, s.day, a.verdict, s.revealed);
      if (soul.self) {
        return { ...s, locked: true, sheet: 'none', selfVerdict: { verdict: a.verdict, answer: r.answer }, lastResult: { ...r, coinDelta: 0 } };
      }
      const ok = r.outcome === 'correct' || r.outcome === 'mercy';
      const perfect = ok && !!a.perfect;
      const lines: RewardLine[] = [];
      const shown = s.presented.filter((k) => k.startsWith(soul.id + ':')).length;
      const claims = TRIALS[soul.id]?.claims.length ?? 0;
      if (ok) {
        lines.push({ label: r.outcome === 'mercy' ? '사정을 헤아린 판결' : '공정한 판결', amount: 100 });
        if (r.outcome === 'mercy') lines.push({ label: '억울한 영혼 구제', amount: 40 });
        if (soul.stain && s.revealed) lines.push({ label: '조작된 기록의 진실 규명', amount: 40 });
        if (shown > 0) lines.push({ label: `증거 제시 ${shown}건`, amount: shown * 15 });
        if (perfect) lines.push({ label: '명판결 (도장 타이밍)', amount: PERFECT_BONUS });
        if (claims > 0 && shown === claims) lines.push({ label: '염라대왕의 특별 구름 · 사건 완전 해결', amount: 60 });
      }
      const coinDelta = lines.reduce((x, l) => x + l.amount, 0);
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
        perfects: s.perfects + (perfect ? 1 : 0),
        lastResult: { ...r, coinDelta, perfect },
        lastReward: { lines, total: coinDelta },
        cloudLog: [...s.cloudLog, ...lines.map((l) => ({ day: s.day, label: `${soul.name}: ${l.label}`, amount: l.amount }))],
        verdicts: { ...s.verdicts, [soul.id]: { verdict: a.verdict, outcome: r.outcome, day: s.day } },
      };
    }
    case 'NEXT_EXPLORE': {
      if (DAYS[s.day].self || s.idx + 1 >= s.daySouls.length) return gameReducer(s, { type: 'NEXT' });
      return { ...s, idx: s.idx + 1, screen: 'explore', map: 'court', locked: false, lastResult: undefined, sheet: 'none', chatLog: [] };
    }
    case 'NEXT': {
      const day = DAYS[s.day];
      if (day.self) return { ...s, screen: 'story', story: 'epilogue' };
      if (s.idx + 1 < s.daySouls.length) {
        const next = { ...s, idx: s.idx + 1 };
        return { ...next, ...soulReset(next) };
      }
      return { ...s, screen: 'dayEnd', sheet: 'none' };
    }
    case 'NEXT_DAY':
      return { ...s, screen: 'story', story: 'day', day: Math.min(DAYS.length - 1, s.day + 1) };
    case 'RESTART':
      return { ...initialState, aiMode: s.aiMode };
    case 'AI_MODE':
      return { ...s, aiMode: a.mode };
  }
}
