import { describe, expect, it } from 'vitest';
import { DAYS } from '../data/days';
import { correctVerdict, judge } from './verdict';
import { buildSelfCard } from './selfCard';
import { computeEnding } from './ending';

// SPEC 5.2 표의 정답
const TABLE: Record<string, string> = {
  박순자: '천국', 최강철: '지옥', 이민지: '환생', 정대호: '환생',
  한지수: '천국', 김철민: '천국', 오진수: '지옥', 서지아: '환생', 강도윤: '천국',
  문태식: '지옥', 유하늘: '환생', 송미자: '환생', 장은영: '지옥', 남기훈: '지옥',
  황금철: '지옥', 김만수: '환생', 이정숙: '천국', 고말순: '지옥', 마동팔: '지옥',
};

describe('correctVerdict', () => {
  it('19명 모두 SPEC 표의 정답과 일치', () => {
    let n = 0;
    DAYS.forEach((day, di) =>
      day.souls.forEach((s) => {
        expect(correctVerdict(s, di).verdict, s.name).toBe(TABLE[s.name]);
        n++;
      }),
    );
    expect(n).toBe(19);
  });
  it('일차별 망자 수 (4/5/5/5/0)', () => {
    expect(DAYS.map((d) => d.souls.length)).toEqual([4, 5, 5, 5, 0]);
    expect(DAYS.map((d) => d.time)).toEqual([45, 40, 50, 45, 60]);
  });
  it('조작 카드는 겉 기록과 진짜 기록의 판정이 다르다', () => {
    const stained = DAYS[2].souls.filter((s) => s.stain);
    expect(stained.map((s) => s.name)).toEqual(['문태식', '유하늘']);
    for (const s of stained) {
      const fake = correctVerdict({ ...s, truth: undefined }, 2).verdict;
      expect(fake).not.toBe(correctVerdict(s, 2).verdict);
      expect(s.questions!.some((q) => q.reveal)).toBe(true);
    }
  });
});

describe('judge', () => {
  const eunyoung = DAYS[2].souls.find((s) => s.name === '장은영')!;
  it('mercy 망자에게 환생 → 정답 처리 + 사정 봐줌', () => {
    expect(judge(eunyoung, 2, '환생', false).outcome).toBe('mercy');
    expect(judge(eunyoung, 2, '지옥', false).outcome).toBe('correct');
    expect(judge(eunyoung, 2, '천국', false).outcome).toBe('wrong');
  });
  it('시간 초과 → 오답 처리', () => {
    expect(judge(DAYS[0].souls[0], 0, 'timeout', false).outcome).toBe('timeout');
  });
  it('조작 카드를 확인하지 않고 틀리면 안내', () => {
    const moon = DAYS[2].souls[0];
    const r = judge(moon, 2, '천국', false);
    expect(r.outcome).toBe('wrong');
    expect(r.missedStain).toBe(true);
  });
});

describe('49일차 / 엔딩', () => {
  it('뇌물 받은 뒤 나의 카드 → 정답 지옥', () => {
    expect(correctVerdict(buildSelfCard(0, 1), 4).verdict).toBe('지옥');
  });
  it('뇌물 없으면 나의 카드 → 천국(생명 구함)', () => {
    expect(correctVerdict(buildSelfCard(2, 0), 4)).toEqual({ verdict: '천국', reason: '생명을 구한 기록' });
  });
  it('뇌물 0, mercy 2, 정확도 70% 이상 → 후계자 엔딩', () => {
    expect(computeEnding(14, 19, 2, 0)).toBe('heir');
  });
  it('엔딩 우선순위', () => {
    expect(computeEnding(19, 19, 2, 1)).toBe('hell');
    expect(computeEnding(14, 19, 1, 0)).toBe('reborn');
    expect(computeEnding(10, 19, 2, 0)).toBe('officer');
  });
});
