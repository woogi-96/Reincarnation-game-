import { SELF_BASE } from '../data/days';
import type { Deed, Soul } from '../data/types';

/** SPEC 4.5 — 49일차 플레이어 자신의 카드 */
export function buildSelfCard(mercy: number, bribes: number): Soul {
  const deeds: Deed[] = [
    { text: '후배 실수를 대신 떠안고 밤샘', score: 2 },
    { text: '출근길 쓰러진 노인을 신고해 살림', score: 1, save: true },
    { text: '3년간 엄마 전화를 자주 피함', score: -2 },
  ];
  if (mercy > 0) deeds.push({ text: `저승에서 망자 ${mercy}명의 사정을 봐줌`, score: mercy });
  if (bribes > 0) deeds.push({ text: `저승에서 뇌물 ${bribes}번 받음`, score: -3 * bribes });
  return {
    ...SELF_BASE,
    deeds,
    selfBribe: bribes > 0,
    questions: [
      { q: '나는 왜 쓰러졌지?', a: '…후배 기획서를 마저 고치다가. 새벽 세 시였다. 커피가 식어 있었다.', suspicion: 20 },
      { q: '엄마 전화는 왜 피했지?', a: '“밥은 먹고 다니냐”는 말이 듣기 싫었다. 사실은 먹지 못하고 있었으니까.', suspicion: 40 },
    ],
  };
}
