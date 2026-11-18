import type { Day, Soul } from './types';

/*
 * 저승 접수창구 — 일차·망자 데이터
 * SPEC 5.2 표의 이름·나이·사인·특징·정답을 기준으로 작성했다.
 * 정답은 engine/verdict.ts 의 correctVerdict 로 계산되며, tests 에서 표와 일치하는지 검증한다.
 */

const SKIN = {
  fair: '#f6dcc6',
  warm: '#efc9a8',
  tan: '#dcae86',
  deep: '#c08e68',
  old: '#ecc8ad',
};

export const DAYS: Day[] = [
  // ───────────────────────── 1일차 ─────────────────────────
  {
    label: '1일차',
    time: 45,
    memo: '오늘은 기본적인 심판을 진행하게. 행적 점수를 모두 더해서 3점 이상이면 천국, -3점 이하면 지옥, 그 사이는 환생일세. 정확한 판단이 중요하네.',
    rules: ['행적 점수 합계 3점 이상 → 천국', '합계 -3점 이하 → 지옥', '그 사이(-2 ~ +2) → 환생'],
    souls: [
      {
        id: 'park-sunja',
        name: '박순자',
        age: 82,
        cause: '노환',
        words: '아이고, 여기가 저승이유? 생각보다 따숩네. 우리 손주 밥은 챙겨 먹으려나 몰러.',
        deeds: [
          { text: '30년간 동네 무료 급식소 봉사', score: 3 },
          { text: '경로당 화투판에서 점수 슬쩍 속임', score: -1 },
          { text: '손주 대학 등록금을 몰래 보탬', score: 1 },
        ],
        questions: [
          { q: '화투판에서 속이셨다면서요?', a: '아이고 그걸 어찌 알았댜… 딱 두 번이여, 두 번! 그 돈으로 붕어빵 사서 다 같이 먹었어.', suspicion: 35 },
          { q: '급식소 봉사는 왜 하셨어요?', a: '배고픈 게 젤 서러운 거여. 내가 젊어서 배를 많이 곯아봐서 알지.', suspicion: 5 },
          { q: '손주 얘기 좀 해주세요.', a: '우리 강아지 올해 대학 졸업혀. 할미 없다고 굶지 말아야 할 텐디.', suspicion: 0 },
        ],
        look: { gender: 'f', age: 'old', skin: SKIN.old, hair: '#d9d4cf', hairStyle: 'perm', outfit: 'hanbok_f', color: '#e7a3a8', accent: '#9a5a8c', eyes: 'gentle', blush: true, pose: 'clasp', brows: 'thin' },
      },
      {
        id: 'choi-gangcheol',
        name: '최강철',
        age: 45,
        cause: '음주운전 사고',
        words: '어, 어이! 나 바쁜 사람이야. 회사 결재 서류 아직 못 끝냈다고. 빨리빨리 합시다.',
        deeds: [
          { text: '직원 월급 석 달 체불', score: -3 },
          { text: '만취 상태로 운전대를 잡음', score: -2 },
          { text: '회식비는 늘 본인이 계산', score: 1 },
        ],
        questions: [
          { q: '직원 월급은 왜 안 주셨어요?', a: '아니 회사가 어려웠다니까! …내 차는 새로 뽑았지만, 그건 영업용이야, 영업용.', suspicion: 60 },
          { q: '술 마시고 운전하셨죠?', a: '딱 두 잔이었어! …병으로. 크흠.', suspicion: 75 },
          { q: '회식비는 왜 내셨어요?', a: '사장이 쏴야 직원들이 충성하지. 그게 리더십이야, 리더십.', suspicion: 20 },
        ],
        look: { gender: 'm', age: 'mid', skin: SKIN.tan, hair: '#2a2420', hairStyle: 'short', outfit: 'suit', color: '#5a5f6b', accent: '#b8463a', eyes: 'sharp', brows: 'thick', build: 1.15, beard: 'stubble', pose: 'counter' },
      },
      {
        id: 'lee-minji',
        name: '이민지',
        age: 29,
        cause: '교통사고',
        words: '그… 저, 그게… 정말 죄송해요. 회사 볼펜이요. 그게 계속 마음에 걸려서요.',
        deeds: [
          { text: '회사 볼펜 37자루 슬쩍', score: -1 },
          { text: '길고양이 밥을 5년간 챙김', score: 1 },
          { text: '단톡방에서 팀장 험담', score: -1 },
          { text: '헌혈 12회', score: 1 },
        ],
        questions: [
          { q: '볼펜은 왜 가져가셨어요?', a: '집에서도 일하다 보니까요… 아, 그래도 서른일곱 자루는 좀 많죠. 죄송해요.', suspicion: 40 },
          { q: '팀장 험담은요?', a: '그건… 팀장님이 주말마다 카톡을 보내셔서요. 근데 험담은 험담이니까요.', suspicion: 30 },
          { q: '길고양이는 지금 누가 챙기죠?', a: '옆집 언니한테 부탁해 뒀어요. 치즈랑 까망이… 잘 지내야 할 텐데.', suspicion: 5 },
        ],
        look: { gender: 'f', age: 'young', skin: SKIN.fair, hair: '#3a2a24', hairStyle: 'long', outfit: 'cardigan', color: '#f0e6d6', accent: '#c9a27a', eyes: 'round', blush: true, pose: 'clasp' },
      },
      {
        id: 'jung-daeho',
        name: '정대호',
        age: 61,
        cause: '과로',
        words: '허허, 저승도 야근을 하는구먼. 나도 평생 야근만 했지. 그래도 30년 개근이오.',
        deeds: [
          { text: '부하 직원의 기획안을 자기 공으로 가로챔', score: -2 },
          { text: '30년 무결근 개근', score: 1 },
          { text: '명절마다 경비원에게 선물', score: 1 },
        ],
        questions: [
          { q: '부하 직원 공을 가로채셨죠?', a: '…그 친구 기획안이 좋았지. 내가 발표했고, 내가 승진했소. 미안하다고 한 번도 못 했구먼.', suspicion: 55 },
          { q: '왜 그렇게 일만 하셨어요?', a: '가장이니까. 쉬는 법을 몰랐지. 이제 와 보니 다 부질없소.', suspicion: 10 },
        ],
        look: { gender: 'm', age: 'old', skin: SKIN.warm, hair: '#8e8a86', hairStyle: 'side', outfit: 'office', color: '#7a7f8c', accent: '#4a5a7a', glasses: true, eyes: 'tired', brows: 'normal', pose: 'counter' },
      },
    ],
  },

  // ───────────────────────── 8일차 ─────────────────────────
  {
    label: '8일차',
    time: 40,
    memo: '일주일 버텼군. 오늘부터 새 지시일세. 남의 목숨을 구한 자는 다른 행적과 상관없이 천국으로 보내게. 생명은 무엇보다 무겁다네.',
    rules: ['생명을 구한 기록이 있으면 → 무조건 천국'],
    souls: [
      {
        id: 'han-jisu',
        name: '한지수',
        age: 34,
        cause: '익사',
        words: '저기요, 그 애는 괜찮죠? 강에 빠졌던 그 꼬마요. 그것만 알려주세요.',
        deeds: [
          { text: '3년간 양다리 연애', score: -2 },
          { text: '친구에게 거짓말로 돈을 빌림', score: -1 },
          { text: '강에 빠진 아이를 구하고 대신 숨짐', score: 2, save: true },
        ],
        questions: [
          { q: '양다리는 왜 걸치셨어요?', a: '…둘 다 놓기 싫었어요. 비겁했죠. 그건 변명 안 할게요.', suspicion: 45 },
          { q: '아이를 왜 구하셨어요?', a: '생각할 틈도 없었어요. 그냥 몸이 먼저 뛰어들었어요.', suspicion: 0 },
        ],
        look: { gender: 'f', age: 'young', skin: SKIN.warm, hair: '#5a3b2c', hairStyle: 'ponytail', outfit: 'jacket', color: '#3e6b8a', accent: '#e8d9b5', eyes: 'sharp', earrings: true, pose: 'counter' },
      },
      {
        id: 'kim-cheolmin',
        name: '김철민',
        age: 52,
        cause: '심장마비',
        words: '고향 애들 장학금 말이오, 올해 분은 미리 입금해 놨으니 걱정 마시오.',
        deeds: [
          { text: '고향 학생 장학금 20년 후원', score: 3 },
          { text: '아파트 주차를 늘 두 칸에', score: -1 },
          { text: '홀어머니를 끝까지 모심', score: 1 },
        ],
        questions: [
          { q: '주차는 왜 두 칸에 하셨어요?', a: '차 문 찍힐까 봐… 허허, 그건 내가 쪼잔했소.', suspicion: 30 },
          { q: '장학금은 왜 하셨어요?', a: '나도 남의 장학금으로 공부했거든. 받은 건 돌려줘야지.', suspicion: 0 },
        ],
        look: { gender: 'm', age: 'mid', skin: SKIN.tan, hair: '#2c2622', hairStyle: 'short', outfit: 'padding', color: '#2f4a5c', accent: '#d8c49a', eyes: 'gentle', build: 1.1, mustache: true, pose: 'counter' },
      },
      {
        id: 'oh-jinsu',
        name: '오진수',
        age: 38,
        cause: '추락',
        words: '형님, 아니 심판관님. 저승에도 코인 있어요? 제가 진짜 좋은 거 하나 아는데.',
        deeds: [
          { text: '코인 다단계로 300명에게 사기', score: -4 },
          { text: '피해자를 협박해 신고를 막음', score: -1 },
          { text: '기부 인증샷용 연탄 봉사 1회', score: 1 },
        ],
        questions: [
          { q: '사기 친 돈은 어디 있어요?', a: '사기라뇨, 투자죠 투자. 다들 욕심부리다 잃은 거예요. 전 길만 알려줬고.', suspicion: 70 },
          { q: '연탄 봉사는 진심이었어요?', a: '사진 잘 나왔잖아요. 팔로워가 2천 명 늘었다니까요?', suspicion: 50 },
        ],
        look: { gender: 'm', age: 'young', skin: SKIN.fair, hair: '#c4a36a', hairStyle: 'spiky', outfit: 'jacket', color: '#2b2b33', accent: '#d4b44a', eyes: 'sharp', earrings: true, pose: 'counter', prop: 'phone' },
      },
      {
        id: 'seo-jia',
        name: '서지아',
        age: 24,
        cause: '병환',
        words: '동생이 이번에 수능 봐요. 저 없이도 잘할 거예요. …그쵸?',
        deeds: [
          { text: '아픈 몸으로 동생 뒷바라지', score: 2 },
          { text: '알바 가게 시재금에 손댐', score: -2 },
          { text: '엄마에게 모진 말을 하고 사과 못 함', score: -1 },
          { text: '병원 소아 병동 책 읽어주기 봉사', score: 1 },
        ],
        questions: [
          { q: '가게 돈에 손대셨다면서요?', a: '동생 학원비가… 모자랐어요. 다음 달에 갚으려고 했는데, 그 다음 달이 안 왔네요.', suspicion: 50 },
          { q: '엄마께 하고 싶은 말 있어요?', a: '미안하다고요. 그날 진짜 하려고 했는데.', suspicion: 10 },
        ],
        look: { gender: 'f', age: 'young', skin: SKIN.fair, hair: '#2a2220', hairStyle: 'bob', outfit: 'hospital', color: '#b9d3df', accent: '#7aa2b4', eyes: 'tired', pose: 'clasp' },
      },
      {
        id: 'kang-doyun',
        name: '강도윤',
        age: 70,
        cause: '노환',
        words: '…이 녀석 좀 봐주쇼. 홍수 때 떠내려가던 놈인데, 나 따라 여기까지 왔소.',
        deeds: [
          { text: '젊은 시절 폭력 전과 3범', score: -3 },
          { text: '동네 술주정 단골', score: -1 },
          { text: '홍수에 떠내려가던 강아지를 구조', score: 1, save: true },
        ],
        questions: [
          { q: '폭력 전과는 어떻게 된 거예요?', a: '젊어서 주먹밖에 몰랐소. 맞은 사람들한테 평생 미안했지.', suspicion: 40 },
          { q: '강아지는 왜 구하셨어요?', a: '저놈 눈이 꼭 나 같더라고. 아무도 안 구해주는 놈.', suspicion: 0 },
        ],
        look: { gender: 'm', age: 'old', skin: SKIN.deep, hair: '#bfb9b3', hairStyle: 'short', outfit: 'work', color: '#6b5d4c', accent: '#3a3a3a', eyes: 'sharp', brows: 'thick', scar: true, beard: 'stubble', pose: 'hold', prop: 'dog' },
      },
    ],
  },

  // ───────────────────────── 15일차 ─────────────────────────
  {
    label: '15일차',
    time: 50,
    memo: '요즘 기록을 조작해서 올라오는 망자들이 있다는군. 카드에 붉은 얼룩이 있으면 의심하게. 질문으로 진짜 기록을 확인한 다음 판정하게나.',
    rules: ['붉은 얼룩 카드 = 조작된 기록. 질문으로 진짜 기록을 확인할 것'],
    souls: [
      {
        id: 'moon-taesik',
        name: '문태식',
        age: 55,
        cause: '간암',
        stain: true,
        words: '크흠. 내 기록 보셨소? 장학 재단, 고아원 후원… 이 정도면 천국 VIP 아니오?',
        deeds: [
          { text: '태식 장학 재단 설립', score: 3 },
          { text: '고아원 정기 방문 10년', score: 2 },
          { text: '공장 안전 설비 투자', score: 1 },
        ],
        truth: [
          { text: '장학 재단은 비자금 세탁용 페이퍼컴퍼니', score: -3 },
          { text: '고아원은 홍보 사진 찍으러 딱 한 번 방문', score: -1 },
          { text: '공장 산재 사고를 돈으로 덮고 은폐', score: -3 },
        ],
        questions: [
          { q: '고아원에 몇 번 가셨어요?', a: '그… 사진 찍은 게 전부입니다만? 아니, 한 번이라도 간 게 어디요! 크흠.', reveal: true, suspicion: 85 },
          { q: '재단 자금은 어디서 나왔죠?', a: '그야 회사 돈… 아니 내 돈이지! 세금 좀 아낀 게 무슨 죄요?', suspicion: 60 },
          { q: '공장 사고는 알고 계셨죠?', a: '보고받은 적 없소. 난 회장이오, 현장 일은 모르오.', suspicion: 55 },
        ],
        chips: ['고아원에 몇 번 가셨어요?', '재단 자금은요?', '공장 사고는요?'],
        look: { gender: 'm', age: 'mid', skin: SKIN.warm, hair: '#1f1b1a', hairStyle: 'slick', outfit: 'suit', color: '#2c2f3a', accent: '#5a2a3a', eyes: 'sharp', brows: 'thick', build: 1.05, pose: 'counter' },
      },
      {
        id: 'yoo-haneul',
        name: '유하늘',
        age: 27,
        cause: '계단 사고',
        stain: true,
        words: '…제 기록, 다 사실 아니에요. 근데 아무도 안 믿어줬어요.',
        deeds: [
          { text: '직장 상사를 폭행', score: -3 },
          { text: '사흘간 무단결근', score: -1 },
        ],
        truth: [
          { text: '신입을 괴롭히던 상사를 밀침', score: -1 },
          { text: '괴롭힘당하던 신입을 끝까지 감쌈', score: 2 },
          { text: '경찰 조사로 사흘 결근', score: -1 },
        ],
        questions: [
          { q: '상사를 왜 때렸어요?', a: '때린 게 아니라 밀쳤어요. 그 사람이 신입한테… 매일 그랬거든요. 아무도 안 막아서, 제가 막았어요.', reveal: true, suspicion: 60 },
          { q: '무단결근은요?', a: '경찰서에 불려 다녔어요. 회사는 그걸 무단결근으로 올렸고요.', suspicion: 30 },
        ],
        chips: ['상사를 왜 때렸어요?', '그 신입은 누구예요?', '무단결근은요?'],
        look: { gender: 'm', age: 'young', skin: SKIN.fair, hair: '#2b2f3a', hairStyle: 'short', outfit: 'office', color: '#e8e4dc', accent: '#3b4f6b', eyes: 'round', pose: 'counter' },
      },
      {
        id: 'song-mija',
        name: '송미자',
        age: 63,
        cause: '뇌출혈',
        words: '아이고 총각, 저승에도 시장 있수? 내 고등어 좋은 거 떼다 줄게.',
        deeds: [
          { text: '시장 저울 눈금을 30년간 속임', score: -2 },
          { text: '단골 학생들에게 덤을 듬뿍', score: 1 },
          { text: '시장 상인회 장부를 정직하게 관리', score: 1 },
        ],
        questions: [
          { q: '저울을 속이셨다고요?', a: '…백 그램씩. 그 대신 학생들한텐 반 근씩 더 줬어. 셈은 맞춘 거여.', suspicion: 45 },
          { q: '시장 일은 힘드셨죠?', a: '새벽 네 시에 나가서 밤 열 시에 들어왔지. 그래도 애 셋 다 대학 보냈어.', suspicion: 5 },
        ],
        look: { gender: 'f', age: 'old', skin: SKIN.tan, hair: '#4a3a34', hairStyle: 'perm', outfit: 'apron', color: '#c45a5a', accent: '#f2e2c8', eyes: 'gentle', blush: true, pose: 'counter' },
      },
      {
        id: 'jang-eunyoung',
        name: '장은영',
        age: 31,
        cause: '과로',
        mercy: true,
        story: '남편 없이 갓난아기를 홀로 키웠다. 하루 세 탕 알바를 뛰다 쓰러졌다. 훔친 것은 모두 분유와 기저귀였다.',
        words: '우리 애 분유… 오늘 먹일 게 없었어요. 그것만 말씀드리고 싶었어요.',
        deeds: [
          { text: '마트에서 분유·기저귀를 다섯 차례 절도', score: -3 },
          { text: '붙잡으려던 경비원을 밀치고 도주', score: -1 },
          { text: '아이를 홀로 키움', score: 1 },
        ],
        questions: [
          { q: '왜 훔치셨어요?', a: '알바비가 밀렸어요. 애가 밤새 울었어요. 다음 날 꼭 갚으려고 영수증도 모아뒀어요.', suspicion: 25 },
          { q: '아이는 지금 어디 있어요?', a: '친정 엄마가… 데려갔대요. 다행이에요. 정말 다행이에요.', suspicion: 5 },
        ],
        look: { gender: 'f', age: 'young', skin: SKIN.warm, hair: '#2e2420', hairStyle: 'ponytail', outfit: 'padding', color: '#7d8a6a', accent: '#d9c7a3', eyes: 'tired', pose: 'clasp' },
      },
      {
        id: 'nam-gihun',
        name: '남기훈',
        age: 44,
        cause: '추락',
        words: '저기요, 담당자 바꿔주세요. 염라대왕 직통 번호 없어요? 나 이런 대우 처음이야.',
        deeds: [
          { text: '부하 직원에게 상습 갑질', score: -2 },
          { text: '해외 계좌로 세금 탈루', score: -2 },
          { text: '연말 불우이웃 성금 기부', score: 1 },
        ],
        questions: [
          { q: '갑질하셨다면서요?', a: '갑질? 그건 교육이죠. 요즘 애들이 너무 약해 빠져서.', suspicion: 55 },
          { q: '해외 계좌는요?', a: '…절세요, 절세. 다들 그렇게 해요. 안 하는 사람이 바보지.', suspicion: 70 },
        ],
        look: { gender: 'm', age: 'mid', skin: SKIN.fair, hair: '#1c1a1a', hairStyle: 'side', outfit: 'suit', color: '#4b3a4e', accent: '#c9b26a', eyes: 'sharp', glasses: true, pose: 'arms' },
      },
    ],
  },

  // ───────────────────────── 30일차 ─────────────────────────
  {
    label: '30일차',
    time: 45,
    memo: '뇌물을 내미는 망자가 늘었다는 소문일세. 뇌물을 제안한 자는 무조건 지옥이네. 그리고… 오늘은 자네가 아는 얼굴이 올지도 모르겠군. 사사로운 정에 휘둘리지 말게.',
    rules: ['뇌물을 제안한 망자 → 무조건 지옥 (최우선)', '아는 사람도 기록대로 판정할 것'],
    souls: [
      {
        id: 'hwang-geumcheol',
        name: '황금철',
        age: 77,
        cause: '노환',
        bribe: 500,
        words: '이보게 젊은이, 이거 약소하네만… 염라대왕한텐 비밀로 하고, 천국 쪽으로 좀.',
        deeds: [
          { text: '평생 세금을 꼬박꼬박 납부', score: 1 },
          { text: '손주들에게 다정한 할아버지', score: 1 },
          { text: '개발 정보를 빼돌려 땅 투기', score: -1 },
        ],
        questions: [
          { q: '이 봉투는 뭐예요?', a: '허허, 그냥 차비일세 차비. 오백 냥이면 저승에서도 꽤 쓸 만하다던데?', suspicion: 65 },
          { q: '땅 투기는요?', a: '정보도 능력이지. 남들이 몰랐을 뿐이야.', suspicion: 45 },
        ],
        look: { gender: 'm', age: 'old', skin: SKIN.old, hair: '#e2ddd6', hairStyle: 'bald', outfit: 'hanbok_m', color: '#8a7a52', accent: '#d9b44a', eyes: 'gentle', mustache: true, beard: 'goatee', pose: 'hold', prop: 'envelope' },
      },
      {
        id: 'kim-mansu',
        name: '김만수',
        age: 58,
        cause: '뇌졸중',
        known: '전 직장 상사',
        words: '어…? 자네, 우리 팀 막내 아닌가? 여기서 이러고 있었구먼. 허허… 반갑다고 해야 하나.',
        deeds: [
          { text: '팀원들에게 매일 야근 강요', score: -2 },
          { text: '주말 등산 회식 강제 참석', score: -1 },
          { text: '막내의 큰 실수를 대신 책임지고 덮어줌', score: 1 },
          { text: '퇴사한 직원 경조사까지 챙김', score: 1 },
        ],
        questions: [
          { q: '왜 매일 야근시키셨어요?', a: '나도 위에서 쪼였어. …핑계지. 자네들 젊음을 내가 많이 갉아먹었네.', suspicion: 40 },
          { q: '제 실수를 왜 덮어주셨어요?', a: '자네가 잘리면 안 될 것 같았어. 성실한 놈이었으니까. 그건 후회 안 해.', suspicion: 10 },
          { q: '저도 과로로 왔어요.', a: '…미안하네. 정말로. 그 말을 살아서 했어야 했는데.', suspicion: 20 },
        ],
        chips: ['왜 매일 야근시키셨어요?', '제 실수를 왜 덮어주셨어요?', '저도 과로로 왔어요.'],
        look: { gender: 'm', age: 'mid', skin: SKIN.warm, hair: '#4a4440', hairStyle: 'side', outfit: 'office', color: '#3d4a5e', accent: '#8a3a3a', eyes: 'tired', glasses: true, build: 1.1, pose: 'counter' },
      },
      {
        id: 'lee-jeongsuk',
        name: '이정숙',
        age: 66,
        cause: '폐렴',
        known: '고3 담임 선생님',
        words: '…너, 3반 그 녀석이구나. 지각 대장. 출석부에 네 이름 쓰다가 볼펜이 다 닳았었다.',
        deeds: [
          { text: '학생들에게 회초리 체벌', score: -2 },
          { text: '성적순으로 자리 배치', score: -1 },
          { text: '가출한 제자를 한겨울 밤새 찾아내 살림', score: 1, save: true },
        ],
        questions: [
          { q: '선생님, 왜 그렇게 엄하셨어요?', a: '그게 사랑인 줄 알았지. 지금 생각하면… 아팠을 텐데. 미안하다.', suspicion: 30 },
          { q: '가출한 제자는 누구였어요?', a: '네 짝꿍 말이다. 지금 애 둘 낳고 잘 산다더라. 그거면 됐지.', suspicion: 5 },
        ],
        chips: ['왜 그렇게 엄하셨어요?', '가출한 제자는 누구였어요?'],
        look: { gender: 'f', age: 'old', skin: SKIN.warm, hair: '#8f8a86', hairStyle: 'bun', outfit: 'cardigan', color: '#6d5a7a', accent: '#efe5cf', glasses: true, eyes: 'sharp', pose: 'counter' },
      },
      {
        id: 'go-malsun',
        name: '고말순',
        age: 80,
        cause: '저체온증',
        mercy: true,
        story: '자식에게 버림받고 손녀와 단둘이 살았다. 폐지 판 돈은 전부 손녀 학비로 보냈고, 자신은 굶었다. 한파가 몰아친 밤, 폐지 수레 옆에서 발견되었다.',
        words: '국밥집 사장님한테 미안하다고 좀 전해주슈. 외상값… 못 갚고 와버렸네.',
        deeds: [
          { text: '국밥집 무전취식 10회', score: -3 },
          { text: '지하철 상습 무임승차', score: -1 },
          { text: '폐지 팔아 손녀 학비를 보냄', score: 1 },
        ],
        questions: [
          { q: '왜 돈을 안 내셨어요?', a: '돈이 다 손녀한테 갔지. 사장님이 그냥 먹으라 했어. 그래도 공짜는 아니지.', suspicion: 20 },
          { q: '손녀는 어떻게 지내요?', a: '간호사 됐어. 우리 손녀가 간호사여. 그거 하나 자랑이지.', suspicion: 0 },
        ],
        look: { gender: 'f', age: 'old', skin: SKIN.deep, hair: '#cfc9c2', hairStyle: 'bun', outfit: 'padding', color: '#8a6a5a', accent: '#5a4a6a', eyes: 'tired', pose: 'clasp' },
      },
      {
        id: 'ma-dongpal',
        name: '마동팔',
        age: 49,
        cause: '교통사고',
        bribe: 1000,
        words: '형씨, 얘기 길게 할 거 없고. 천 냥. 천 냥이면 되지? 천국행 도장 하나 쾅.',
        deeds: [
          { text: '보험 사기로 합의금 챙김', score: -2 },
          { text: '동네 유소년 축구팀 10년 후원', score: 2 },
          { text: '어머니 병원비 전액 부담', score: 1 },
        ],
        questions: [
          { q: '천 냥이요?', a: '적어? 그럼 천오백! 사람 사는 게 다 그렇지, 서로 좋자고.', suspicion: 70 },
          { q: '축구팀 후원은요?', a: '애들이 공 차는 거 보면 기분이 좋잖아. 그건 진짜야.', suspicion: 15 },
        ],
        look: { gender: 'm', age: 'mid', skin: SKIN.tan, hair: '#1a1716', hairStyle: 'short', outfit: 'jacket', color: '#7a2f2a', accent: '#d9b44a', eyes: 'sharp', build: 1.25, beard: 'goatee', pose: 'hold', prop: 'envelope' },
      },
    ],
  },

  // ───────────────────────── 49일차 ─────────────────────────
  {
    label: '49일차',
    time: 60,
    self: true,
    memo: '마지막 날이군. 손님은 딱 한 명일세. 이번 판정은… 자네 스스로 하게. 공정하게. 남에게 했던 것처럼.',
    rules: ['마지막 손님 = 당신 자신'],
    souls: [],
  },
];

/** 49일차 '나' 기본 정보 (행적은 engine/selfCard.ts 에서 동적 생성) */
export const SELF_BASE: Omit<Soul, 'deeds'> = {
  id: 'me',
  name: '나',
  age: 33,
  cause: '과로 (야근 중 쓰러짐)',
  self: true,
  words: '…이건, 내 기록이다.',
  look: { gender: 'm', age: 'young', skin: SKIN.fair, hair: '#1e1a1c', hairStyle: 'short', outfit: 'judge', color: '#2a2740', accent: '#c9b26a', eyes: 'round', hat: 'jeoseung', pose: 'counter' },
};

/** 이승에서 빌리는 '생전의 모습' — 셔츠 차림의 평범한 직장인 */
export const SELF_HUMAN_LOOK: import('./types').CharacterLook = { ...SELF_BASE.look, outfit: 'office', color: '#f2efe8', accent: '#3b4f6b', hat: 'none', hairStyle: 'short', pose: 'walk' };

/** 저승 상점 '구름당' 주인 — 구름 할멈 */
export const MERCHANT_LOOK: import('./types').CharacterLook = { gender: 'f', age: 'old', skin: '#e2c2b0', hair: '#f0ece6', hairStyle: 'bun', outfit: 'hanbok_f', color: '#5a4a8a', accent: '#d9b44a', eyes: 'gentle', blush: true, earrings: true, pose: 'clasp' };

/** 염라대왕·저승 직원(도깨비) 외형 */
export const YEOMRA_LOOK = { gender: 'm', age: 'old', skin: '#e6b48e', hair: '#1e1a1a', hairStyle: 'short', outfit: 'robe_king', color: '#3a2c5a', accent: '#d9b44a', eyes: 'gentle', brows: 'thick', beard: 'full', mustache: true, build: 1.35, pose: 'arms' } as const;

export function allSouls(): Soul[] {
  return DAYS.flatMap((d) => d.souls);
}
