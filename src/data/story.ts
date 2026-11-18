/**
 * 스토리 · 탐색 콘텐츠
 * 판정 규칙/정답은 건드리지 않는다. 기억 구슬의 'reveal'은 SPEC 4.4 의 진실 공개를
 * 질문 대신 탐색으로도 할 수 있게 한 것 (질문 reveal 과 같은 결과).
 */
import type { EndingType } from '../engine/ending';

export type Speaker = 'yeomra' | 'staff' | 'me' | 'ghost' | 'narr' | string; // string = 망자 id
export interface Line { who: Speaker; text: string }

export const SPEAKER_NAME: Record<string, string> = {
  yeomra: '염라대왕',
  staff: '깨비 (저승 직원)',
  me: '나',
  ghost: '유령 몽실이',
  merchant: '구름 할멈 (구름당 주인)',
  narr: '',
  'npc-mart': '행복마트 사장',
  'npc-granny': '경로당 김 할머니',
  'npc-director': '햇살 보육원 원장',
  'npc-rookie': '신입 사원 지호',
  'npc-kid': '골목 꼬마 다온',
  'npc-tteok': '장터 떡집 아주머니',
};

/** 일차 시작 컷신 */
export const DAY_STORY: Line[][] = [
  [
    { who: 'narr', text: '새벽 3시 17분. 모니터 불빛, 식어 버린 커피, 끝나지 않는 보고서.' },
    { who: 'narr', text: '그리고… 암전.' },
    { who: 'narr', text: '눈을 떠 보니, 붉은 초롱이 흔들리는 낯선 관문 앞이었다.' },
    { who: 'staff', text: '앗, 깨어나셨다! 안녕하세요~ 저승 접수창구 직원 깨비예요!' },
    { who: 'me', text: '…저승? 저 죽은 거예요? 내일 아침 보고서 마감인데.' },
    { who: 'staff', text: '그 보고서는 이제 안 내셔도 돼요. 대신 부탁이 하나 있는데요…' },
    { who: 'yeomra', text: '크흠. 자네가 그 야근하다 넘어온 친구로군.' },
    { who: 'yeomra', text: '요즘 저승도 일손이 모자라네. 49일 동안 내 창구에서 심판관 알바를 하게.' },
    { who: 'yeomra', text: '잘 해내면 환생. 못 하면… 영원히 저승 공무원일세. 정년도 없지.' },
    { who: 'me', text: '…거절할 수는 있나요?' },
    { who: 'yeomra', text: '없네.' },
    { who: 'me', text: '…잠깐, 내 손이 비쳐 보여요. 몸이 둥둥 떠요!' },
    { who: 'staff', text: '놀라지 마세요. 여기 저승에서 심판관님은 혼령, 그러니까 반투명한 귀신 모습이에요. 몸 주위에 은은한 영혼의 빛이 돌고, 걸으면 살짝 떠다니죠.' },
    { who: 'yeomra', text: '하지만 조사를 하려면 이승에도 내려가야 하네. 그래서 자네에게 특별히 "관문 통행패"를 내주지.' },
    { who: 'yeomra', text: '관문을 지나 이승에 들어서면 49일 동안만 생전의 모습, 그러니까 셔츠 차림의 평범한 사람으로 돌아가네. 산 사람들 눈에도 보이고, 말도 통하고, 물건도 만질 수 있지.' },
    { who: 'staff', text: '정리하면 이래요! 이승에서는 "사람의 모습" — 마을 사람들과 대화하고, 증거를 줍고, 두 발로 걷고 뛰어요.' },
    { who: 'staff', text: '저승에서는 "귀신의 모습" — 망자들과 이야기하고, 재판장에서 심판하고, 상점·사후세계를 오가요. 떠다니듯 움직이고, 점프도 사뿐하게 해요.' },
    { who: 'staff', text: '모습은 관문을 지날 때 저절로 바뀌어요. 문이 열리고 빛과 꽃잎이 감싸면서 사람 ↔ 귀신으로 변신하죠. 처음엔 좀 어지러울 수도 있어요!' },
    { who: 'me', text: '…그러니까 이승에선 살아 있는 척, 저승에선 죽은 대로. 알바치고는 꽤 복잡하네요.' },
    { who: 'yeomra', text: '한 가지 명심하게. 이승의 모습은 빌린 것일세. 49일이 지나면 그 통행패도 끝이야. 크흠.' },
    { who: 'staff', text: '하루 일과를 알려드릴게요! 먼저 관문을 통해 이승 마을로 내려가요. 오늘 올 망자들이 살던 마을을 조사하는 거예요.' },
    { who: 'staff', text: '조이스틱(PC는 WASD·방향키)으로 걷고, 파랗게 빛나는 단서나 사람 근처에서 오른쪽 버튼(E)을 누르면 조사하거나 말을 걸어요. 이승에선 사람 모습, 저승에선 귀신 모습이 돼요!' },
    { who: 'staff', text: '모은 증거는 수첩(J)에 정리돼요. 마우스 드래그(모바일은 화면 드래그)로 시점을 돌리고, Space로 점프, Shift로 달릴 수 있어요. 조사가 끝나면 마을 서쪽 끝 이승 관문으로 돌아오세요.' },
    { who: 'staff', text: '마당 왼쪽 안쪽 "공정당"이 심판관님 재판장이에요. 판결석에 앉아 증거를 들이밀고 판결하면 염라대왕님이 구름을 주세요!' },
    { who: 'staff', text: '구름으로는 오른쪽 "구름당"에서 물건을 사서 재판장을 꾸밀 수 있어요. 자, 출근이에요!' },
  ],
  [
    { who: 'staff', text: '일주일 버티셨네요! 다른 알바생들은 사흘 만에 도망갔는데.' },
    { who: 'yeomra', text: '오늘부터 새 지시일세. 남의 목숨을 구한 자는 다른 행적과 상관없이 천국이야.' },
    { who: 'ghost', text: '(속닥속닥) 심판관님, 마당에 망자들의 기억이 구슬로 떨어져 있대요. 주우면 그 사람 사정을 알 수 있어요.' },
    { who: 'me', text: '…그러고 보니 나는 왜 쓰러졌더라. 기억이 흐릿해.' },
  ],
  [
    { who: 'yeomra', text: '요즘 기록을 조작해서 올라오는 놈들이 있다는군. 붉은 얼룩이 묻은 카드를 조심하게.' },
    { who: 'staff', text: '마당 어딘가에 붉게 빛나는 기억 구슬이 있으면 꼭 주워 보세요. 조작된 기록의 진실이 들어 있어요!' },
    { who: 'me', text: '창구에서 질문으로 캐내든, 마당에서 구슬로 찾든… 진짜 기록을 봐야겠군.' },
  ],
  [
    { who: 'staff', text: '심판관님… 오늘 명단에 아는 이름이 있어요.' },
    { who: 'me', text: '…김만수 부장님? 그리고 이정숙 선생님까지?' },
    { who: 'yeomra', text: '사사로운 정에 휘둘리지 말게. 그리고 봉투를 내미는 놈은 무조건 지옥이야.' },
    { who: 'yeomra', text: '…받는 놈도 언젠가는 대가를 치르지. 크흠.' },
  ],
  [
    { who: 'narr', text: '49일째 아침. 마당이 이상하리만치 조용하다.' },
    { who: 'staff', text: '오늘 손님은… 딱 한 명이에요.' },
    { who: 'yeomra', text: '마당에 자네 기억이 구슬로 흩어져 있을 걸세. 다 주워 보고 창구에 앉게.' },
    { who: 'yeomra', text: '마지막 판정은 자네 스스로 하게. 남에게 했던 것처럼, 공정하게.' },
  ],
];

/** 엔딩 직전 에필로그 */
export const EPILOGUE: Record<EndingType, Line[]> = {
  reborn: [
    { who: 'yeomra', text: '49일 동안 수고했네. 이제 가 보게.' },
    { who: 'yeomra', text: '다음 생엔… 야근하지 마라.' },
    { who: 'me', text: '…네. 일단 엄마한테 전화부터 할게요.' },
    { who: 'staff', text: '심판관님, 가끔 생각날 거예요! 안녕히~!' },
  ],
  heir: [
    { who: 'yeomra', text: '규칙만 보는 놈은 많아도, 사람을 보는 심판관은 드물지.' },
    { who: 'yeomra', text: '이 도장, 이제 자네가 맡게. 나는 좀 쉬어야겠어.' },
    { who: 'staff', text: '와아! 새 사장님이다!' },
    { who: 'me', text: '…알바에서 사장이라니. 여기도 승진은 빠르네.' },
  ],
  hell: [
    { who: 'yeomra', text: '봉투 맛은 어땠나?' },
    { who: 'yeomra', text: '도장은 압수일세. 이번엔 자네가 줄을 서게.' },
    { who: 'me', text: '……' },
  ],
  officer: [
    { who: 'staff', text: '축하해요! 정규직 전환이에요!' },
    { who: 'yeomra', text: '사원증일세. 정년은… 없네.' },
    { who: 'me', text: '…내일도 야근이구나.' },
  ],
};

export interface OrbDef {
  id: string;
  x: number;
  z: number;
  kind: 'reveal' | 'memory' | 'lore';
  soulId?: string; // reveal 대상
  title: string;
  lines: Line[];
}

const C = { reveal: '#ff6a5a', memory: '#ffd76a', lore: '#7fe0d0' };
export const ORB_COLOR = C;

/** 일차별 기억 구슬 */
export const ORBS: OrbDef[][] = [
  [
    { id: 'd0-a', x: -4.2, z: -0.8, kind: 'lore', title: '어느 망자의 기억', lines: [{ who: 'narr', text: '갓 구운 붕어빵 냄새. "할매, 이거 다 같이 먹어유!" 경로당이 웃음으로 가득하다.' }] },
    { id: 'd0-b', x: 4.6, z: -3.4, kind: 'lore', title: '창구의 기억', lines: [{ who: 'narr', text: '이 창구를 거쳐 간 심판관만 천 명이 넘는다. 모두 사흘을 못 버텼다고.' }, { who: 'ghost', text: '(어디선가) 힘내요, 신입님~' }] },
  ],
  [
    { id: 'd1-a', x: -4.6, z: -5.6, kind: 'memory', title: '한지수의 기억', lines: [{ who: 'narr', text: '차가운 강물. 작은 손이 내 손을 꽉 잡았다. 놓치지 않으려고, 끝까지.' }] },
    { id: 'd1-b', x: 4.8, z: -1.0, kind: 'memory', title: '강도윤의 기억', lines: [{ who: 'narr', text: '흙탕물에 떠내려가는 강아지. 다들 구경만 했다. 늙은 몸이 먼저 뛰어들었다.' }] },
    { id: 'd1-c', x: -1.8, z: 2.2, kind: 'lore', title: '나의 기억 조각', lines: [{ who: 'me', text: '…휴대폰 화면. "엄마" 부재중 전화 3통. 나중에 걸어야지, 했었는데.' }] },
  ],
  [
    { id: 'd2-a', x: -5.0, z: -6.2, kind: 'reveal', soulId: 'moon-taesik', title: '고아원 원장의 기억', lines: [{ who: 'narr', text: '"회장님이요? 사진 찍을 때 딱 한 번 오셨죠. 기자들 데리고."' }, { who: 'narr', text: '"재단 통장은 늘 비어 있었어요. 공장에서 사람이 다쳤다는 얘기도… 쉬쉬하더라고요."' }] },
    { id: 'd2-b', x: 5.2, z: -2.2, kind: 'reveal', soulId: 'yoo-haneul', title: '신입 사원의 기억', lines: [{ who: 'narr', text: '"그 상사는 매일 저를 괴롭혔어요. 아무도 안 막았는데… 하늘 선배만 막아 줬어요."' }, { who: 'narr', text: '"선배가 상사를 밀친 건 저를 지키려다 그런 거예요. 결근은 경찰 조사 때문이었고요."' }] },
    { id: 'd2-c', x: -3.6, z: 1.6, kind: 'memory', title: '장은영의 기억', lines: [{ who: 'narr', text: '새벽 4시, 우는 아기. 텅 빈 분유통. 떨리는 손으로 계산대를 지나쳤다.' }] },
  ],
  [
    { id: 'd3-a', x: 4.9, z: -5.2, kind: 'memory', title: '김만수의 기억', lines: [{ who: 'narr', text: '빈 회의실. 부장님이 혼자 시말서를 쓰고 있었다. 막내의 실수를 자기 이름으로.' }] },
    { id: 'd3-b', x: -4.4, z: -6.0, kind: 'memory', title: '고말순의 기억', lines: [{ who: 'narr', text: '"할머니, 그냥 드세요. 외상은 안 갚으셔도 돼요." 국밥집 사장님이 고개를 저었다.' }] },
    { id: 'd3-c', x: -2.0, z: 2.3, kind: 'lore', title: '나의 기억 조각', lines: [{ who: 'me', text: '고3 겨울밤, 담임 선생님이 내 짝꿍을 찾아 온 동네를 뛰어다니던 모습. …선생님.' }] },
  ],
  [
    { id: 'd4-a', x: -4.4, z: -1.2, kind: 'memory', title: '나의 기억: 엄마', lines: [{ who: 'narr', text: '부재중 전화 23통. 마지막 문자. "밥은 먹고 다니냐. 바쁘면 답장 안 해도 돼."' }, { who: 'me', text: '…답장 한 번 하는 게 그렇게 어려웠나.' }] },
    { id: 'd4-b', x: 4.8, z: -4.6, kind: 'memory', title: '나의 기억: 후배', lines: [{ who: 'narr', text: '후배의 기획서. 밤새 고친 빨간 펜 자국. "선배 덕분에 살았어요."' }, { who: 'me', text: '그 기획서를 고치다 쓰러졌구나. 후회는… 안 해.' }] },
    { id: 'd4-c', x: -3.2, z: -6.8, kind: 'memory', title: '나의 기억: 출근길', lines: [{ who: 'narr', text: '출근길 횡단보도. 쓰러진 할아버지. 떨리는 손으로 누른 119.' }, { who: 'me', text: '그분은… 살았을까.' }, { who: 'ghost', text: '(속삭임) 살았대요. 손주 결혼식도 보셨대요.' }] },
  ],
];

/** 일차별 엽전 위치 (각 10냥) */
export const COINS: [number, number][][] = [
  [[-3, -3], [3.6, -2.2], [-1.6, -7.2], [4.4, 1.6], [-6.6, -0.6]],
  [[-3.4, -4.2], [3.2, -5.4], [1.8, 2.2], [-6.2, -6.6], [5.8, -7.4], [-1.2, -3.8]],
  [[2.2, -7.4], [-2.2, -2.2], [6.2, -4.0], [-6.8, 1.4], [3.8, 1.8], [-4.0, -7.6]],
  [[-1.4, -7.6], [1.4, -4.4], [-6.4, -4.6], [6.0, 0.8], [-3.0, 0.6], [3.0, -6.6], [5.4, -2.8]],
  [[0, -7.4], [-5.4, 0.4], [5.6, -6.6]],
];
export const COIN_VALUE = 10;

/** 마당에서 망자에게 말 걸면 하는 말 (질문과 별개, 시간 소모 없음) */
export const LOBBY: Record<string, Line[]> = {
  'park-sunja': [{ who: 'park-sunja', text: '총각, 밥은 먹었어? 저승은 밥 안 주나 몰러. 내 주머니에 사탕 있어.' }],
  'choi-gangcheol': [{ who: 'choi-gangcheol', text: '줄이 왜 이렇게 길어! 어이, 나 VIP 줄 없어? …없어? 이런 데가 다 있나.' }],
  'lee-minji': [{ who: 'lee-minji', text: '저… 혹시 볼펜도 죄가 되나요? 서른일곱 자루요… 아니, 아무것도 아니에요.' }],
  'jung-daeho': [{ who: 'jung-daeho', text: '자네도 야근하다 왔다고? …허허, 우리 같은 사람이 많구먼.' }],
  'han-jisu': [{ who: 'han-jisu', text: '그 꼬마, 무사하대요? …다행이다. 그거면 됐어요.' }],
  'kim-cheolmin': [{ who: 'kim-cheolmin', text: '고향 애들 장학금, 올해 분은 미리 넣어 놨소. 그게 제일 걱정이었거든.' }],
  'oh-jinsu': [{ who: 'oh-jinsu', text: '형님, 저승 코인 상장 계획 있으세요? 제가 백서 써 드릴 수 있는데.' }],
  'seo-jia': [{ who: 'seo-jia', text: '동생이 수능 잘 봤으면 좋겠어요. 저 없이도… 잘하겠죠?' }],
  'kang-doyun': [{ who: 'kang-doyun', text: '…이 녀석 이름은 복실이요. 나 따라 여기까지 와 버렸어.' }],
  'moon-taesik': [{ who: 'moon-taesik', text: '크흠. 내 재단 얘기 들었소? 신문에도 났지. 사진도 아주 잘 나왔고.' }],
  'yoo-haneul': [{ who: 'yoo-haneul', text: '…제 기록, 믿지 마세요. 그 신입은 잘 지내고 있을까요.' }],
  'song-mija': [{ who: 'song-mija', text: '총각 얼굴이 반쪽이네! 고등어 먹어야 혀, 고등어. 내가 반 근 더 줄게.' }],
  'jang-eunyoung': [{ who: 'jang-eunyoung', text: '우리 애… 분유 시간인데. 누가 챙겨 주고 있겠죠? 그렇죠?' }],
  'nam-gihun': [{ who: 'nam-gihun', text: '담당자 불러와요. 아, 당신이 담당자야? 젊은 사람이 뭘 안다고.' }],
  'hwang-geumcheol': [{ who: 'hwang-geumcheol', text: '이보게, 창구에 앉으면 내 얘기 좀 잘 들어 주게. 섭섭지 않게 해 줄 테니.' }],
  'kim-mansu': [{ who: 'kim-mansu', text: '자네… 막내 아닌가? 이런 데서 만나다니. 할 말이 많네.' }],
  'lee-jeongsuk': [{ who: 'lee-jeongsuk', text: '지각 대장이 심판관이라니. 세상, 아니 저승 오래 살고 볼 일이다.' }],
  'go-malsun': [{ who: 'go-malsun', text: '우리 손녀가 간호사여. 간호사! 내 자랑이여.' }],
  'ma-dongpal': [{ who: 'ma-dongpal', text: '형씨, 창구에서 보자고. 내가 통 크게 해 줄게. 알지?' }],
};

/** 마당 NPC 잡담 (일차별) */
export const NPC_TALK: Record<'yeomra' | 'staff' | 'ghost', Line[][]> = {
  yeomra: [
    [{ who: 'yeomra', text: '점수를 더하게. 3 이상 천국, -3 이하 지옥, 그 사이는 환생. 간단하지?' }],
    [{ who: 'yeomra', text: '생명을 구한 기록은 무엇보다 무겁네. 잊지 말게.' }],
    [{ who: 'yeomra', text: '얼룩 묻은 카드는 겉만 보면 속네. 구슬을 줍든 질문을 하든 진짜를 보게.' }],
    [{ who: 'yeomra', text: '봉투는 받지 말게. 받는 순간, 자네 장부에도 적히는 걸세.' }],
    [{ who: 'yeomra', text: '…자네 기록은 자네가 제일 잘 알 걸세.' }],
  ],
  staff: [
    [{ who: 'staff', text: '재판장(공정당) 판결석에 앉으면 손님 한 명씩 심판해요. 증거 제시로 거짓 증언을 깨뜨리면 구름을 더 받아요!' }, { who: 'staff', text: '판정할 땐 원이 인장에 겹칠 때 탭하면 명판결 보너스가 있어요!' }],
    [{ who: 'staff', text: '창구에서 질문하면 타이머가 6초 줄어요. 마당에서 미리 얘기 들어 두면 좋아요.' }],
    [{ who: 'staff', text: '붉은 구슬! 붉은 구슬을 찾으세요! 진실이 들어 있어요!' }],
    [{ who: 'staff', text: '아는 사람을 심판하는 건… 저도 해 봤는데 마음이 이상하더라고요.' }],
    [{ who: 'staff', text: '오늘은 마지막 날이에요. 심판관님, 정말 수고 많으셨어요.' }],
  ],
  ghost: [
    [{ who: 'ghost', text: '뿌우~ 놀랐어요? 안 무서운 유령이에요. 몽실이라고 불러 주세요!' }],
    [{ who: 'ghost', text: '마당 곳곳에 구름 조각이 떨어져 있어요. 다 주우면 부자예요!' }],
    [{ who: 'ghost', text: '저 정장 아저씨, 아까부터 계속 헛기침만 해요. 수상해요…' }],
    [{ who: 'ghost', text: '봉투 냄새가 나요… 킁킁.' }],
    [{ who: 'ghost', text: '심판관님 기억, 마당에 다 떨어져 있어요. 같이 찾아요!' }],
  ],
};
