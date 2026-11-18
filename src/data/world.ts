/**
 * 세계 데이터 — 이승 조사 / 증거 / 재판 증언 / 이승 NPC / 상점 카탈로그
 * 판정 정답(engine/verdict.ts)은 바꾸지 않는다. 증거는 '진실 공개'와 '사정 이해'를 여는 수단이고,
 * 구름 보상(공정성·조사·구제)에 반영된다.
 */
import type { Line } from './story';

export type MapId = 'iseung' | 'jeoseung' | 'court' | 'shop' | 'heaven' | 'reborn' | 'hell' | 'office';
export const MAP_NAME: Record<MapId, string> = {
  iseung: '이승 · 달빛 마을',
  jeoseung: '저승 관청 마당',
  court: '나의 재판장',
  shop: '저승 상점 · 구름당',
  heaven: '천국 · 연화원',
  reborn: '환생 대기소',
  hell: '지옥 · 교화원',
  office: '저승 관청 본관',
};

// ───────────────────────── 증거 ─────────────────────────
export type EvidenceKind = 'doc' | 'photo' | 'object' | 'testimony';
export interface Evidence {
  id: string;
  soulId: string;
  day: number; // 이 일차에만 이승에 존재
  name: string;
  desc: string;
  kind: EvidenceKind;
  x: number; // 이승 맵 기준 좌표
  z: number;
  find: Line[]; // 발견 장면
}

export const EVIDENCE: Evidence[] = [
  // 1일차 — 박순자
  { id: 'ev-sunja-roster', soulId: 'park-sunja', day: 0, kind: 'doc', name: '급식소 봉사 명부', desc: '1994년부터 30년 치. 매주 화·목 "박순자" 이름이 빠짐없이 적혀 있다.', x: 6.6, z: -4.6, find: [{ who: 'narr', text: '경로당 게시판 아래, 손때 묻은 명부. 30년 동안 단 한 주도 빠지지 않은 이름.' }] },
  { id: 'ev-sunja-hwatu', soulId: 'park-sunja', day: 0, kind: 'object', name: '고쳐 쓴 화투 점수표', desc: '연필로 두 번 고친 흔적. 옆에 "붕어빵 값"이라는 메모.', x: 4.6, z: -4.4, find: [{ who: 'narr', text: '구겨진 화투 점수표. 숫자를 지우고 고친 흔적이 두 군데. 구석에 "붕어빵 값"이라고 적혀 있다.' }] },
  // 1일차 — 최강철
  { id: 'ev-gang-payslip', soulId: 'choi-gangcheol', day: 0, kind: 'doc', name: '밀린 월급 독촉 문자', desc: '직원들이 보낸 문자 46통. 같은 날 사장은 새 외제차를 계약했다.', x: 1.6, z: 2.9, find: [{ who: 'narr', text: '회사 앞에 떨어진 휴대폰. "사장님, 석 달째예요." 같은 날짜, 외제차 계약서 사진.' }] },
  // 8일차 — 한지수 · 강도윤 · 오진수
  { id: 'ev-jisu-letter', soulId: 'han-jisu', day: 1, kind: 'doc', name: '구조된 아이의 편지', desc: '삐뚤빼뚤한 글씨. "누나 덕분에 살았어요. 하늘나라에서 꼭 행복하세요."', x: 8.8, z: 7.7, find: [{ who: 'narr', text: '강변 난간에 국화 한 다발과 편지. "누나 덕분에 살았어요." 크레파스로 그린 누나 얼굴이 웃고 있다.' }] },
  { id: 'ev-doyun-cctv', soulId: 'kang-doyun', day: 1, kind: 'photo', name: '강변 CCTV 영상 캡처', desc: '불어난 강물로 뛰어드는 노인. 품에 젖은 강아지를 안고 기어 나온다.', x: 11.2, z: 7.7, find: [{ who: 'narr', text: '강변 관리소 모니터. 아무도 움직이지 않던 그때, 지팡이를 던지고 물에 뛰어드는 노인이 보인다.' }] },
  { id: 'ev-jinsu-chat', soulId: 'oh-jinsu', day: 1, kind: 'doc', name: '피해자 단톡방 캡처', desc: '"원금 돌려 달라고 하면 가족 신상 푼다." 오진수가 보낸 메시지.', x: 10.4, z: 1.6, find: [{ who: 'narr', text: '태식산업 앞 벤치에 버려진 휴대폰. 300명 피해자 단톡방. "신고하면 가족 신상 푼다"는 메시지가 고정되어 있다.' }] },
  // 30일차 — 김만수 · 고말순 · 마동팔 · 황금철
  { id: 'ev-mansu-letter', soulId: 'kim-mansu', day: 3, kind: 'doc', name: '부장의 시말서 사본', desc: '"본 사고의 책임은 전적으로 부장인 본인에게 있음." 막내의 실수가 적힌 날짜.', x: 0.2, z: 3.0, find: [{ who: 'narr', text: '한빛상사 인사팀 서랍. 막내가 실수한 날짜, 부장 이름으로 된 시말서. "책임은 전적으로 본인에게 있음."' }] },
  { id: 'ev-malsun-ledger', soulId: 'go-malsun', day: 3, kind: 'doc', name: '할매국밥 외상 장부', desc: '"고말순 할머니 — 받지 말 것." 사장의 글씨. 옆에 손녀 학비 송금 영수증.', x: -4.0, z: 2.9, find: [{ who: 'narr', text: '국밥집 계산대의 외상 장부. 할머니 이름 옆에 사장이 적어 둔 메모: "받지 말 것. 손녀 학비 보내시느라."' }] },
  { id: 'ev-dongpal-deal', soulId: 'ma-dongpal', day: 3, kind: 'doc', name: '보험 합의서', desc: '가짜 진단서로 받아 낸 합의금. 서명란에 마동팔.', x: -6.4, z: 2.2, find: [{ who: 'narr', text: '병원 앞 쓰레기통에 구겨진 합의서. 멀쩡히 걸어 다니던 날짜의 "전치 8주" 진단서가 붙어 있다.' }] },
  // 15일차 — 장은영
  { id: 'ev-eun-cctv', soulId: 'jang-eunyoung', day: 2, kind: 'photo', name: '마트 CCTV 캡처', desc: '가방에 넣은 것은 분유 두 통과 기저귀 한 팩뿐. 다섯 번 모두 같은 물건.', x: -9.4, z: -4.6, find: [{ who: 'narr', text: '마트 사무실 모니터. 새벽 4시, 아기 띠를 멘 여자가 분유만 가방에 넣는다. 다섯 번 모두.' }] },
  { id: 'ev-eun-wage', soulId: 'jang-eunyoung', day: 2, kind: 'doc', name: '석 달 밀린 급여명세서', desc: '편의점·식당·물류센터. 세 곳 모두 급여 미지급.', x: -4.2, z: -4.6, find: [{ who: 'narr', text: '반지하 방 냉장고에 붙은 명세서 세 장. "미지급" 도장이 찍혀 있다. 냉장고 안은 텅 비었다.' }] },
  { id: 'ev-eun-memo', soulId: 'jang-eunyoung', day: 2, kind: 'object', name: '계산대에 남긴 쪽지', desc: '"꼭 갚을게요. 죄송합니다." 영수증 다섯 장이 클립으로 묶여 있다.', x: -8.0, z: -4.4, find: [{ who: 'narr', text: '계산대 밑 상자 속 쪽지. "꼭 갚을게요. 죄송합니다." 훔친 물건 값을 적은 영수증이 꼼꼼히 묶여 있다.' }] },
  // 15일차 — 문태식
  { id: 'ev-moon-guestbook', soulId: 'moon-taesik', day: 2, kind: 'doc', name: '햇살 보육원 방명록', desc: '10년간 "문태식" 서명은 단 한 번. 그날 기자 세 명이 함께 왔다.', x: -9.2, z: 2.9, find: [{ who: 'narr', text: '보육원 현관의 낡은 방명록. 회장님 서명은 딱 한 번. 바로 아래 "○○일보 기자" 세 줄.' }] },
  { id: 'ev-moon-ledger', soulId: 'moon-taesik', day: 2, kind: 'doc', name: '재단 이중 장부', desc: '장학금 지급 0원. 회장 개인 계좌로 매달 이체.', x: 1.4, z: -4.6, find: [{ who: 'narr', text: '재단 빌딩 서랍 깊숙한 곳의 장부. 장학금 지급 "0원". 대신 회장 개인 계좌로 매달 큰돈이 빠져나갔다.' }] },
  // 15일차 — 유하늘
  { id: 'ev-yoo-diary', soulId: 'yoo-haneul', day: 2, kind: 'doc', name: '신입 사원의 일기', desc: '"오늘도 부장이 소리를 질렀다. 하늘 선배가 막아 줬다. 선배가 없었으면 나는…"', x: 2.8, z: 2.6, find: [{ who: 'narr', text: '회사 앞 벤치에 놓인 일기장. 몇 달 치 괴롭힘의 기록. 마지막 장: "하늘 선배가 나 대신 맞서 줬다."' }] },
];

// ───────────────────────── 재판 증언 & 증거 제시 ─────────────────────────
export interface Claim {
  id: string;
  text: string; // 망자의 주장 / 의문점
  evidence: string; // 맞는 증거 id
  effect: 'reveal' | 'understand' | 'confirm';
  success: Line[];
}
export interface Trial { claims: Claim[]; wrong: Line[] }

export const TRIALS: Record<string, Trial> = {
  'park-sunja': {
    claims: [
      { id: 'c1', text: '"봉사? 그냥 밥 몇 번 퍼 준 거여."', evidence: 'ev-sunja-roster', effect: 'confirm', success: [{ who: 'park-sunja', text: '아이고, 그걸 다 세어 봤어? …30년이면 그렇게 되는구먼.' }] },
      { id: 'c2', text: '"화투는 정직하게 쳤어. 진짜여."', evidence: 'ev-sunja-hwatu', effect: 'confirm', success: [{ who: 'park-sunja', text: '…붕어빵 값이었어. 다 같이 먹으려고. 그래도 속인 건 속인 거지. 미안혀.' }] },
    ],
    wrong: [{ who: 'park-sunja', text: '그게 나랑 뭔 상관이여? 총각, 다시 잘 봐 봐.' }],
  },
  'choi-gangcheol': {
    claims: [
      { id: 'c1', text: '"회사가 어려워서 월급을 못 준 거야!"', evidence: 'ev-gang-payslip', effect: 'confirm', success: [{ who: 'choi-gangcheol', text: '…차는, 차는 영업용이라니까! …크흠. 알았어, 알았다고.' }] },
    ],
    wrong: [{ who: 'choi-gangcheol', text: '이게 뭐야? 엉뚱한 거 들이밀지 말고!' }],
  },
  'jang-eunyoung': {
    claims: [
      { id: 'c1', text: '기록: "마트 상습 절도범. 다섯 차례."', evidence: 'ev-eun-cctv', effect: 'understand', success: [{ who: 'jang-eunyoung', text: '…분유랑 기저귀만 가져갔어요. 제 건 하나도 안 샀어요. 진짜예요.' }] },
      { id: 'c2', text: '"왜 일을 해서 사지 않았나?" (심판관의 의문)', evidence: 'ev-eun-wage', effect: 'understand', success: [{ who: 'jang-eunyoung', text: '세 군데서 일했어요. 아무도 월급을 안 줬어요. 아기는 밤새 울고…' }] },
      { id: 'c3', text: '"갚을 생각이 있었나?" (심판관의 의문)', evidence: 'ev-eun-memo', effect: 'understand', success: [{ who: 'jang-eunyoung', text: '영수증 다 모아 뒀어요. 월급 받으면 제일 먼저 갚으려고… 그날이 안 왔네요.' }] },
    ],
    wrong: [{ who: 'jang-eunyoung', text: '그건… 저랑 상관없는 것 같아요.' }],
  },
  'han-jisu': {
    claims: [{ id: 'c1', text: '"그냥… 강가에서 미끄러진 거예요. 별일 아니에요."', evidence: 'ev-jisu-letter', effect: 'confirm', success: [{ who: 'han-jisu', text: '…그 애가 편지를 썼구나. 네. 제가 뛰어들었어요. 후회 안 해요.' }] }],
    wrong: [{ who: 'han-jisu', text: '그건 저랑 상관없는데요.' }],
  },
  'kang-doyun': {
    claims: [{ id: 'c1', text: '"난 평생 나쁜 놈이었소. 착한 일 같은 건 한 적 없소."', evidence: 'ev-doyun-cctv', effect: 'confirm', success: [{ who: 'kang-doyun', text: '…그걸 찍은 놈이 있었구먼. 저 녀석이 떠내려가는데, 그냥 볼 수가 없었소.' }] }],
    wrong: [{ who: 'kang-doyun', text: '그건 내 일이 아니오.' }],
  },
  'oh-jinsu': {
    claims: [{ id: 'c1', text: '"사기라뇨, 투자죠. 다들 자기 욕심에 들어온 거예요."', evidence: 'ev-jinsu-chat', effect: 'confirm', success: [{ who: 'oh-jinsu', text: '아, 그건… 겁만 주려고 한 거예요. 진짜로 그러려던 건… 아니, 죄송합니다.' }] }],
    wrong: [{ who: 'oh-jinsu', text: '형님, 엉뚱한 거 가져오셨네. 그런 걸로 저 못 잡아요.' }],
  },
  'kim-mansu': {
    claims: [{ id: 'c1', text: '"막내 실수? 난 모르는 일이네. 그냥 다 회사를 위해 한 거야."', evidence: 'ev-mansu-letter', effect: 'confirm', success: [{ who: 'kim-mansu', text: '…그걸 봤구먼. 자네가 잘리면 안 될 것 같았어. 그건 후회 안 해, 막내야.' }] }],
    wrong: [{ who: 'kim-mansu', text: '자네, 그건 엉뚱한 서류일세.' }],
  },
  'go-malsun': {
    claims: [{ id: 'c1', text: '기록: "국밥집 상습 무전취식 10회."', evidence: 'ev-malsun-ledger', effect: 'understand', success: [{ who: 'go-malsun', text: '사장님이 그렇게 써 놨어? …돈은 다 손녀한테 갔지. 그래도 공짜는 아니여. 미안혀.' }] }],
    wrong: [{ who: 'go-malsun', text: '그게 뭐여? 할미는 잘 모르겄네.' }],
  },
  'ma-dongpal': {
    claims: [{ id: 'c1', text: '"보험? 그건 진짜 사고였지. 나 다쳤었다니까."', evidence: 'ev-dongpal-deal', effect: 'confirm', success: [{ who: 'ma-dongpal', text: '…그 진단서까지 찾았어? 형씨, 독하네. 그래, 멀쩡했어.' }] }],
    wrong: [{ who: 'ma-dongpal', text: '하하, 그걸로 뭘 어쩌게? 천 냥 받고 끝내자니까.' }],
  },
  'moon-taesik': {
    claims: [
      { id: 'c1', text: '"고아원은 10년간 정기적으로 방문했소."', evidence: 'ev-moon-guestbook', effect: 'reveal', success: [{ who: 'moon-taesik', text: '그, 그건… 바빠서 서명을 안 한 날도… 크흠. …사진 찍을 때 한 번 갔소.' }] },
      { id: 'c2', text: '"장학 재단은 순수한 사회 공헌이오."', evidence: 'ev-moon-ledger', effect: 'reveal', success: [{ who: 'moon-taesik', text: '세, 세금 좀 아낀 게 무슨 죄요! …공장 일도 돈으로 다 정리했고.' }] },
    ],
    wrong: [{ who: 'moon-taesik', text: '허, 이런 걸로 날 몰아세우겠다고? 번지수가 틀렸소.' }],
  },
  'yoo-haneul': {
    claims: [
      { id: 'c1', text: '기록: "직장 상사를 일방적으로 폭행."', evidence: 'ev-yoo-diary', effect: 'reveal', success: [{ who: 'yoo-haneul', text: '…그 애가 일기를 썼군요. 네. 그 사람이 신입을 때리려고 해서, 밀쳤어요.' }] },
    ],
    wrong: [{ who: 'yoo-haneul', text: '…그건 아니에요.' }],
  },
};

// ───────────────────────── 이승 NPC (산 사람) ─────────────────────────
export interface LivingNpc {
  id: string;
  name: string;
  x: number;
  z: number;
  look: import('./types').CharacterLook;
  lines: (day: number) => Line[];
}

const sk = { fair: '#f6dcc6', warm: '#efc9a8', tan: '#dcae86', old: '#ecc8ad' };
export const LIVING: LivingNpc[] = [
  {
    id: 'npc-mart', name: '행복마트 사장', x: -9.8, z: -3.0,
    look: { gender: 'm', age: 'mid', skin: sk.tan, hair: '#2a2420', hairStyle: 'short', outfit: 'apron', color: '#3d6b5a', accent: '#efe5cf', eyes: 'gentle', mustache: true, pose: 'walk' },
    lines: (d) => d === 2
      ? [{ who: 'npc-mart', text: '은영 씨요? 알죠. 매번 분유만 들고 가서… 신고는 본사 지시라 어쩔 수 없었어요.' }, { who: 'npc-mart', text: '쪽지랑 영수증은 계산대 밑 상자에 그대로 있어요. 차마 못 버리겠더라고.' }]
      : [{ who: 'npc-mart', text: '24시간 영업이라 밤에 별일 다 봐요. 요즘 동네가 좀 쓸쓸하네요.' }],
  },
  {
    id: 'npc-granny', name: '경로당 김 할머니', x: 5.4, z: -3.4,
    look: { gender: 'f', age: 'old', skin: sk.old, hair: '#e2ddd6', hairStyle: 'bun', outfit: 'hanbok_f', color: '#8ab0d0', accent: '#5a4a7a', eyes: 'gentle', blush: true, pose: 'clasp' },
    lines: (d) => d === 0
      ? [{ who: 'npc-granny', text: '순자 언니? 30년을 급식소에서 국 펐지. 명부 보면 알 겨. 게시판 밑에 있어.' }, { who: 'npc-granny', text: '화투는 좀 속였지. 그 돈으로 붕어빵 사서 다 같이 먹었어. 호호.' }]
      : d === 3 ? [{ who: 'npc-granny', text: '말순이? 폐지 줍던 그 양반. 국밥집 사장이 외상을 안 받았어. 장부에 다 적혀 있을 겨.' }, { who: 'npc-granny', text: '자기는 굶고 손녀 학비만 보냈지. 그 추운 날…' }]
      : [{ who: 'npc-granny', text: '순자 언니 없으니 경로당이 휑혀. 언니 몫까지 오래 살아야지.' }],
  },
  {
    id: 'npc-director', name: '햇살 보육원 원장', x: -8.0, z: 2.0,
    look: { gender: 'f', age: 'mid', skin: sk.warm, hair: '#4a3a34', hairStyle: 'bob', outfit: 'cardigan', color: '#d9a86a', accent: '#f4efe2', glasses: true, eyes: 'gentle', pose: 'clasp' },
    lines: (d) => d === 2
      ? [{ who: 'npc-director', text: '문 회장님이요? 사진 찍을 때 딱 한 번 오셨어요. 방명록 보시면 아실 거예요.' }, { who: 'npc-director', text: '재단에서 장학금이 왔다는 얘기는… 한 번도 못 들었어요.' }]
      : [{ who: 'npc-director', text: '아이들이 자고 있어요. 조용히 둘러보세요.' }],
  },
  {
    id: 'npc-rookie', name: '신입 사원 지호', x: 2.6, z: 1.6,
    look: { gender: 'f', age: 'young', skin: sk.fair, hair: '#2b2224', hairStyle: 'ponytail', outfit: 'office', color: '#f2efe8', accent: '#6a3a5a', eyes: 'round', pose: 'clasp' },
    lines: (d) => d === 2
      ? [{ who: 'npc-rookie', text: '하늘 선배는 폭행범이 아니에요! 저를 지켜 주다가… 아무도 제 말을 안 믿어 줬어요.' }, { who: 'npc-rookie', text: '제 일기장, 벤치에 두고 왔어요. 거기 다 적혀 있어요.' }]
      : d === 3 ? [{ who: 'npc-rookie', text: '김만수 부장님이요? 예전에 막내 실수를 자기가 다 뒤집어썼대요. 인사팀 서랍에 시말서가 있다던데.' }]
      : [{ who: 'npc-rookie', text: '오늘도 야근이에요. …선배 생각이 나요.' }],
  },
  {
    id: 'npc-tteok', name: '장터 떡집 아주머니', x: 9.4, z: 1.4,
    look: { gender: 'f', age: 'mid', skin: sk.warm, hair: '#3a2a24', hairStyle: 'bun', outfit: 'apron', color: '#e0a040', accent: '#f6ead2', eyes: 'gentle', blush: true, pose: 'walk' },
    lines: (d) => [
      { who: 'npc-tteok', text: d === 1 ? '코인 한다던 진수 총각 알지? 피해자들이 장터 구석에서 단톡방 캡처를 돌려 보더라고.' : d === 3 ? '말순 할매가 국밥집 외상을 달고 다녔다고? 사장님이 받을 생각이 없었어. 그 집 장부를 봐.' : '떡 한 조각 들고 가. …아이고, 유령이라 못 먹는구나!' },
    ],
  },
  {
    id: 'npc-kid', name: '골목 꼬마 다온', x: -1.0, z: -1.0,
    look: { gender: 'm', age: 'young', skin: sk.fair, hair: '#3a2a24', hairStyle: 'spiky', outfit: 'padding', color: '#e0b84a', accent: '#3a5a8a', eyes: 'round', blush: true, pose: 'counter' },
    lines: (d) => [
      { who: 'npc-kid', text: d === 0 ? '형, 투명해! 유령이야? 우와, 멋지다!' : d === 1 ? '형! 강가에서 누나가 우리 반 친구를 구했대. 할아버지는 강아지를 구했고! 강변(동쪽 끝)에 가 봐.' : '또 왔네, 유령 형! 오늘은 무슨 일 조사해?' },
      { who: 'npc-kid', text: '저기 골목 끝에 보라색 빛나는 문 있잖아. 거기로 들어가면 형네 동네(?)로 간대.' },
    ],
  },
];

// ───────────────────────── 상점 ─────────────────────────
export type ItemCategory = 'furniture' | 'light' | 'decor' | 'nature' | 'magic' | 'rare';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legend';
export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  image: string; // 3D 썸네일 렌더 키 (world.itemThumb)
  price: number;
  rarity: Rarity;
  category: ItemCategory;
  unlockDay: number; // 해금 일차 index
  stackable: boolean;
  placeable: boolean;
  radius: number; // 배치 충돌 반경 (m)
  set?: string;
}

export const CATEGORY_NAME: Record<ItemCategory, string> = { furniture: '가구', light: '조명', decor: '장식품', nature: '자연', magic: '마법', rare: '희귀' };
export const RARITY_NAME: Record<Rarity, string> = { common: '일반', uncommon: '고급', rare: '희귀', legend: '전설' };

const I = (id: string, name: string, desc: string, price: number, rarity: Rarity, category: ItemCategory, unlockDay: number, radius: number, stackable = true, set?: string): ShopItem =>
  ({ id, name, desc, image: `item:${id}`, price, rarity, category, unlockDay, stackable, placeable: true, radius, set });

export const SHOP: ShopItem[] = [
  I('desk', '전통 심판 책상', '먹 향이 배어 있는 느티나무 책상.', 120, 'common', 'furniture', 0, 0.7),
  I('chair', '나무 의자', '등받이에 구름무늬를 새긴 의자.', 60, 'common', 'furniture', 0, 0.35),
  I('table', '작은 탁자', '찻잔 하나 올리기 좋은 소반.', 70, 'common', 'furniture', 0, 0.4),
  I('bookshelf', '책장', '망자들의 장부가 빼곡한 책장.', 160, 'uncommon', 'furniture', 0, 0.6),
  I('goldchair', '황금 의자', '앉으면 괜히 판결에 자신감이 생긴다.', 420, 'rare', 'furniture', 1, 0.45, false),
  I('redlantern', '붉은 전통 등불', '저승 골목마다 걸린 홍사초롱.', 50, 'common', 'light', 0, 0.3, true, 'light'),
  I('moonlamp', '달빛 조명', '은은한 달빛을 머금은 둥근 등.', 110, 'uncommon', 'light', 0, 0.35, true, 'light'),
  I('lotuslamp', '황금 연꽃 등불', '연꽃잎 사이로 금빛이 번진다.', 180, 'rare', 'light', 1, 0.35, true, 'light'),
  I('cloudlamp', '구름 등불', '작은 구름 속에 불씨가 산다.', 150, 'uncommon', 'light', 2, 0.35, true, 'light'),
  I('screen', '구름무늬 병풍', '여섯 폭 구름무늬 병풍.', 140, 'uncommon', 'decor', 0, 0.8),
  I('scroll', '전통 족자', '"公正" 두 글자가 쓰인 족자.', 80, 'common', 'decor', 0, 0.3),
  I('vase', '청자 꽃병', '비색 청자에 매화 한 가지.', 90, 'uncommon', 'decor', 0, 0.3),
  I('talisman', '신비로운 부적', '붉은 부적 기둥. 나쁜 기운을 막는다.', 70, 'common', 'decor', 1, 0.3),
  I('lotuspot', '연꽃 화분', '물 위에 핀 분홍 연꽃.', 90, 'common', 'nature', 0, 0.4, true, 'garden'),
  I('bamboo', '대나무', '바람이 없어도 사각거린다.', 80, 'common', 'nature', 0, 0.4),
  I('pond', '작은 연못', '물고기 두 마리가 사는 연못.', 220, 'uncommon', 'nature', 1, 0.9, false, 'garden'),
  I('bridge', '돌다리', '연못 위에 놓는 작은 돌다리.', 160, 'uncommon', 'nature', 1, 0.7, false, 'garden'),
  I('plumtree', '매화나무', '사계절 꽃이 지지 않는 저승 매화.', 260, 'rare', 'nature', 2, 0.8),
  I('cloud', '떠다니는 구름', '방 안을 천천히 떠다니는 구름.', 130, 'uncommon', 'magic', 0, 0.5),
  I('orb', '빛나는 구슬', '누군가의 따뜻한 기억이 담긴 구슬.', 120, 'uncommon', 'magic', 1, 0.3),
  I('starlight', '반짝이는 별빛', '머리 위로 은하수가 흐른다.', 300, 'rare', 'magic', 2, 0.5),
  I('throne', '염라대왕의 특별 왕좌', '염라대왕이 아끼던 왕좌. 단 하나뿐.', 900, 'legend', 'rare', 2, 0.8, false),
  I('goldscreen', '천상의 황금 병풍', '천국 장인이 수놓은 황금 병풍.', 700, 'legend', 'rare', 3, 0.9, false),
];

export const SETS: Record<string, { name: string; need: string[]; effect: string }> = {
  light: { name: '등불 모음', need: ['redlantern', 'moonlamp', 'lotuslamp'], effect: '재판장에 반딧불 같은 불씨가 떠다닌다.' },
  garden: { name: '연꽃 정원', need: ['lotuspot', 'pond', 'bridge'], effect: '연꽃잎이 흩날린다.' },
};

export const MERCHANT_LINES = (day: number, owned: number): Line[] => {
  if (owned === 0) return [{ who: 'merchant', text: '어서 오시게, 신입 심판관. 여기는 구름당일세. 염라님께 받은 구름으로 뭐든 살 수 있지.' }, { who: 'merchant', text: '재판장이 휑하지 않던가? 등불 하나만 놔도 판결할 맛이 날 걸세. 흐흐.' }];
  if (day >= 2) return [{ who: 'merchant', text: '요즘 저승이 시끌시끌하더구먼. 새 물건도 들어왔네. 별빛 장식은 천국 장인 솜씨지.' }];
  return [{ who: 'merchant', text: `벌써 ${owned}개나 사 갔구먼! 단골 대접해 줌세. 세트로 맞추면 재판장에 신기한 일이 생긴다네.` }];
};
