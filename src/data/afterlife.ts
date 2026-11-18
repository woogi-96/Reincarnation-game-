/**
 * 사후세계 — 판결 이후의 삶, 재등장 대사, 재심, 세계 운영
 * 판정 정답(SPEC)은 바꾸지 않는다. 재심은 '억울함을 풀어 주는' 후속 이야기이며
 * 원래 정확도 통계는 그대로 두고, 재심 기록·구름·세계 지표에만 반영한다.
 */
import type { Soul, Verdict } from './types';
import type { Line } from './story';

export type AfterMap = 'heaven' | 'reborn' | 'hell';
export const AFTER_NAME: Record<AfterMap, string> = { heaven: '천국 · 연화원', reborn: '환생 대기소', hell: '지옥 · 교화원' };
export const placeOf = (v: Verdict | 'timeout'): AfterMap => (v === '천국' ? 'heaven' : v === '지옥' ? 'hell' : 'reborn');

/** 공정하게 판결받은 뒤의 한마디 (망자별) */
export const AFTER_OK: Record<string, string> = {
  'park-sunja': '여긴 급식소가 없어서 심심혀. 그래서 연못 잉어들 밥 주는 당번 맡았어. 고마워, 총각.',
  'choi-gangcheol': '…여기선 다들 월급 대신 반성문을 쓰더군. 직원들 얼굴이 자꾸 떠올라. 그래, 내가 잘못했어.',
  'lee-minji': '다음 생엔 볼펜 한 자루도 안 가져갈 거예요. 치즈랑 까망이 같은 고양이로 태어나도 좋고요.',
  'jung-daeho': '환생 줄에서 그 부하 직원 이름을 계속 생각했소. 다음 생엔 공을 나눠 줄 줄 아는 사람이 되겠소.',
  'han-jisu': '그 꼬마, 오늘 학교에서 상 받았대요. 구름다리에서 내려다봤어요. 그거면 충분해요.',
  'kim-cheolmin': '여기서도 장학회를 하나 만들었소. 천국 아이들 서당 학비라오. 허허.',
  'oh-jinsu': '교화원에서 경제 교육을 받는 중이에요. …진짜 경제요. 피해자 명단을 매일 외워요.',
  'seo-jia': '동생 수능 날, 환생 대기소 창문으로 응원했어요. 엄마한테 못 한 말은 다음 생에 먼저 할게요.',
  'kang-doyun': '복실이도 여기 같이 있소. 녀석이 매일 연못가를 뛰어다니지. …고맙소, 심판관 양반.',
  'moon-taesik': '…교화원 장부를 맡았소. 한 푼도 안 빼돌리고 맞추는 게 이렇게 어려운 줄 몰랐소. 크흠.',
  'yoo-haneul': '믿어 주셔서 고마워요. 다음 생엔 억울한 사람 편에 서는 변호사가 되고 싶어요.',
  'song-mija': '다음 생엔 저울 눈금 똑바로 볼 거여. 덤은 그대로 듬뿍 주고.',
  'jang-eunyoung': '여기서 아기들 돌보는 일을 해요. …제 죗값은 여기서 갚을게요. 기록을 봐 주셔서 고마웠어요.',
  'nam-gihun': '교화원에서 매일 "죄송합니다"를 백 번 써요. 처음엔 화가 났는데… 요즘은 진짜 죄송해요.',
  'hwang-geumcheol': '봉투 같은 건 여기선 아무 쓸모가 없더구먼. 땅 대신 꽃밭을 가꾸고 있네.',
  'kim-mansu': '막내야, 다음 생엔 정시 퇴근하는 회사 차릴 거다. 너도 꼭 칼퇴해라.',
  'lee-jeongsuk': '천국 서당 훈장 노릇 하고 있다. 회초리는 없다. 지각 대장, 너는 지각하지 마라.',
  'go-malsun': '여기서도 국밥 끓여. 공짜로. 우리 손녀 몫까지 오래오래.',
  'ma-dongpal': '형씨, 여기선 흥정이 안 통하더라. 그래도 축구팀은 여기도 만들었어.',
  me: '…나는 여기 있으면 안 되는데.',
};

/** 사정을 봐준(mercy) 망자 */
export const AFTER_MERCY: Record<string, string> = {
  'jang-eunyoung': '심판관님이 보내 주신 덕에 다음 생을 기다려요. 이번엔 아이 손을 놓지 않을 거예요. 평생 잊지 않을게요.',
  'go-malsun': '나 같은 늙은이를 사람으로 봐 줘서 고마워. 다음 생엔 외상 없이 국밥 사 먹을게.',
};

/** 판결이 틀렸을 때 (억울/부당) */
export function afterWrongLines(soul: Soul, chosen: Verdict | 'timeout', answer: Verdict): Line[] {
  const order: Record<Verdict, number> = { 천국: 2, 환생: 1, 지옥: 0 };
  if (chosen === 'timeout') return [
    { who: soul.id, text: '창구 앞에서 한참 기다리다 그냥 떠밀려 왔소. 내 얘기는 아무도 안 들어 줬지.' },
    { who: soul.id, text: '…다시 한번 제대로 심판해 주시오.' },
  ];
  if (order[chosen] < order[answer]) return [
    { who: soul.id, text: `억울해요. 제가 ${chosen === '지옥' ? '지옥' : '여기'}에 올 만큼 나쁘게 살았나요?` },
    { who: soul.id, text: '기록을 다시 봐 주세요. 제발, 재심을 열어 주세요.' },
  ];
  return [
    { who: soul.id, text: '…솔직히 제가 여기 있어도 되는 건지 모르겠어요. 다들 저를 이상하게 봐요.' },
    { who: soul.id, text: '양심에 걸려요. 다시 심판받고 싶어요.' },
  ];
}

/** 세계 운영 과제 (사후세계 맵마다 하루 한 번) */
export interface WorldTask { id: AfterMap; name: string; x: number; z: number; lines: Line[]; reward: number }
export const TASKS: Record<AfterMap, WorldTask> = {
  heaven: { id: 'heaven', name: '꺼진 연꽃등 밝히기', x: 3.4, z: -2.6, reward: 20, lines: [{ who: 'narr', text: '연못가의 연꽃등에 불씨를 옮겨 붙였다. 꽃잎 사이로 금빛이 번지자 영혼들이 하나둘 모여든다.' }] },
  reborn: { id: 'reborn', name: '환생 대기표 정리', x: -3.6, z: -1.6, reward: 20, lines: [{ who: 'narr', text: '뒤엉킨 대기표를 순서대로 정리했다. "다음 생 희망: 고양이" "다음 생 희망: 정시 퇴근" …저마다의 바람이 적혀 있다.' }] },
  hell: { id: 'hell', name: '교화 서당에 붓 나눠 주기', x: -3.2, z: -2.8, reward: 20, lines: [{ who: 'narr', text: '교화 서당 영혼들에게 새 붓을 나눠 주었다. 반성문을 쓰던 손들이 잠시 멈추고, 누군가 작게 고맙다고 말했다.' }] },
};

export const STAT_NAME: Record<AfterMap, string> = { heaven: '천국 행복도', reborn: '환생 질서', hell: '지옥 교화율' };

/** 세계 지표 0~100 — 판결의 공정성과 운영 과제로 정해진다 */
export function worldStats(verdicts: Record<string, { verdict: Verdict | 'timeout'; outcome: string }>, tasksDone: string[], retried: string[]): Record<AfterMap, number> {
  const st: Record<AfterMap, number> = { heaven: 60, reborn: 60, hell: 50 };
  Object.entries(verdicts).forEach(([id, v]) => {
    const p = placeOf(v.verdict);
    const fair = v.outcome === 'correct' || v.outcome === 'mercy' || retried.includes(id);
    st[p] += fair ? 6 : -10;
  });
  tasksDone.forEach((t) => { const p = t.split(':')[1] as AfterMap; if (p in st) st[p] += 5; });
  (Object.keys(st) as AfterMap[]).forEach((k) => (st[k] = Math.max(0, Math.min(100, st[k]))));
  return st;
}

/** 사후세계 안내인 */
export const GUIDE_LINES: Record<AfterMap, Line[]> = {
  heaven: [{ who: 'ghost', text: '여기는 연화원! 공정하게 올라온 영혼들은 행복도를 올리고, 잘못 올라온 영혼은 분위기를 흐려요.' }],
  reborn: [{ who: 'staff', text: '환생 대기소예요. 위쪽 구름다리는 천국, 아래 붉은 계단은 지옥 교화원으로 이어져요. 억울한 영혼이 있으면 재심을 열어 줄 수 있어요!' }],
  hell: [{ who: 'staff', text: '지옥 교화원이에요. 무섭지 않죠? 여기선 벌보다 반성이 먼저예요. 억울하게 온 영혼이 없는지 살펴봐 주세요.' }],
};
