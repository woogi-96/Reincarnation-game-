import type { Deed, Soul, Verdict } from '../data/types';

export const VERDICTS: Verdict[] = ['천국', '환생', '지옥'];

/** 현재 판정 기준이 되는 진짜 기록 (truth 가 있으면 truth) */
export function trueDeeds(soul: Soul): Deed[] {
  return soul.truth ?? soul.deeds;
}

export function sumScore(deeds: Deed[]): number {
  return deeds.reduce((a, d) => a + d.score, 0);
}

/** SPEC 4.2 — 판정 우선순위 */
export function correctVerdict(soul: Soul, dayIndex: number): { verdict: Verdict; reason: string } {
  const deeds = trueDeeds(soul);
  const sum = sumScore(deeds);
  if (dayIndex >= 3 && (soul.bribe || soul.selfBribe)) return { verdict: '지옥', reason: '뇌물' };
  if (dayIndex >= 1 && deeds.some((d) => d.save)) return { verdict: '천국', reason: '생명을 구한 기록' };
  if (sum >= 3) return { verdict: '천국', reason: `점수 합계 ${sum}` };
  if (sum <= -3) return { verdict: '지옥', reason: `점수 합계 ${sum}` };
  return { verdict: '환생', reason: `점수 합계 ${sum}` };
}

export type JudgeOutcome = 'correct' | 'mercy' | 'wrong' | 'timeout';

export interface JudgeResult {
  outcome: JudgeOutcome;
  chosen: Verdict | 'timeout';
  answer: Verdict;
  reason: string;
  /** 조작 카드를 확인하지 않고 틀렸을 때 */
  missedStain: boolean;
}

/** SPEC 4.3 — 판정 결과 처리 */
export function judge(soul: Soul, dayIndex: number, chosen: Verdict | 'timeout', revealed: boolean): JudgeResult {
  const { verdict: answer, reason } = correctVerdict(soul, dayIndex);
  const missedStain = !!soul.stain && !revealed;
  if (chosen === 'timeout') return { outcome: 'timeout', chosen, answer, reason, missedStain };
  if (chosen === answer) return { outcome: 'correct', chosen, answer, reason, missedStain: false };
  if (soul.mercy && answer === '지옥' && chosen === '환생') return { outcome: 'mercy', chosen, answer, reason, missedStain: false };
  return { outcome: 'wrong', chosen, answer, reason, missedStain };
}
