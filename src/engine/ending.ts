import type { Verdict } from '../data/types';

export type EndingType = 'hell' | 'heir' | 'reborn' | 'officer';

export interface EndingInfo {
  type: EndingType;
  stamp: string; // 도장 글자
  title: string;
  body: string;
  color: string;
}

export const ENDINGS: Record<EndingType, EndingInfo> = {
  hell: {
    type: 'hell',
    stamp: '地獄',
    title: '지옥 엔딩',
    body: '도장을 압수당했다. 받아 챙긴 구름은 저승에서 아무 쓸모가 없었다. 이번엔 당신이 줄을 선다. 창구 너머로, 낯선 심판관이 당신의 카드를 넘긴다.',
    color: '#c3342b',
  },
  heir: {
    type: 'heir',
    stamp: '後繼',
    title: '후계자 엔딩',
    body: '“사람을 보는 심판관은 드물지.” 염라대왕이 자신의 붉은 도장을 당신 손에 쥐여 준다. 규칙 너머의 사연을 읽어낸 당신은, 이제 저승 접수창구의 주인이다.',
    color: '#d9b44a',
  },
  reborn: {
    type: 'reborn',
    stamp: '還生',
    title: '환생 엔딩',
    body: '“다음 생엔 야근하지 마라.” 염라대왕이 등을 떠민다. 눈부신 빛 속으로 걸어가자, 어디선가 우렁찬 아기 울음소리가 들려온다.',
    color: '#2f7f78',
  },
  officer: {
    type: 'officer',
    stamp: '公務',
    title: '영원한 저승 공무원 엔딩',
    body: '축하하네, 정규직 전환일세. 사원증에는 ‘정년: 없음’이라고 적혀 있다. 내일도, 모레도, 영원히 창구 앞에는 망자들이 줄을 선다.',
    color: '#7a6f9a',
  },
};

export function accuracy(correct: number, judged: number): number {
  return judged === 0 ? 0 : correct / judged;
}

/** SPEC 4.6 — 엔딩 조건 (위에서부터 우선) */
export function computeEnding(correct: number, judged: number, mercy: number, bribes: number): EndingType {
  const acc = accuracy(correct, judged);
  if (bribes >= 1) return 'hell';
  if (acc >= 0.7 && mercy >= 2) return 'heir';
  if (acc >= 0.7) return 'reborn';
  return 'officer';
}

export function selfJudgeLine(selfVerdict: { verdict: Verdict | 'timeout'; answer: Verdict } | undefined): string {
  if (!selfVerdict || selfVerdict.verdict === 'timeout') return '마지막 순간, 당신은 자신에게 도장을 찍지 못했다.';
  if (selfVerdict.verdict === selfVerdict.answer) return '자신에게도 공정했다.';
  return '“남에겐 엄하고 자신에겐 다르구나.” — 염라대왕';
}

/** SPEC 3.5 — 일차 종료 코멘트 */
export function dayComment(correct: number, judged: number): string {
  const acc = accuracy(correct, judged);
  if (judged > 0 && acc >= 1) return '훌륭하군. 오늘도 수고했네.';
  if (acc >= 0.6) return '그럭저럭이군. 내일은 좀 더 꼼꼼히 보게.';
  return '자네… 혹시 저승 공무원 체질인가? 크흠.';
}
