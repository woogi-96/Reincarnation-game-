import { useEffect, useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import type { Line } from '../data/story';
import { DialogueBox } from './Dialogue';

/** 각 대사가 가리키는 화면 요소 (강조 표시) */
type GLine = Line & { focus?: string };

const GUIDES: Record<string, GLine[]> = {
  trial: [
    { who: 'staff', text: '첫 재판이네요! 시작하기 전에 제가 재판하는 법을 하나씩 알려드릴게요. 설명하는 동안 시간은 멈춰 있으니 천천히 들으세요.' },
    { who: 'staff', text: '위쪽 막대가 제한 시간이에요. 1일차는 망자 한 명당 45초예요. 10초 남으면 빨갛게 깜빡이고, 다 지나면 망자가 원망하며 떠나서 오판이 돼요.', focus: '.timer' },
    { who: 'staff', text: '가운데 한지 카드가 망자의 기록이에요. 행적마다 점수가 붙어 있어요. 초록 +는 선행, 빨강 −는 잘못이고, 오른쪽 위에 합계가 나와요.', focus: '.soul-card' },
    { who: 'staff', text: '오늘 규칙은 간단해요. 합계 +3 이상이면 천국, −3 이하면 지옥, 그 사이(−2~+2)는 환생! 날이 갈수록 염라대왕님 규칙이 늘어나니, 헷갈리면 "규칙서"를 펼치세요. 보는 동안 시간이 멈춰요.', focus: '[data-tut="rules"]' },
    { who: 'staff', text: '"질문"으로 망자에게 직접 물어볼 수 있어요. 한 명당 최대 4번이고, 질문할 때마다 시간이 6초씩 줄어요. 질문 창이 열려 있는 동안엔 시간이 멈추고요.', focus: '[data-tut="ask"]' },
    { who: 'staff', text: '날카로운 질문을 하면 망자가 당황해서 땀을 흘리고 표정이 굳어요. 숨기는 게 있다는 신호예요!', focus: '[data-tut="ask"]' },
    { who: 'staff', text: '제일 중요한 "증거 제시"예요! 먼저 망자의 증언이나 기록 가운데 수상한 걸 하나 고르고, 이승 마을에서 모아 온 증거를 들이밀어요.', focus: '[data-tut="evidence"]' },
    { who: 'staff', text: '증거가 맞으면 거짓말이 깨지거나 숨은 사정이 드러나요. 판결이 공정하면 구름 보너스도 붙어요. 틀리면 망자가 반박할 뿐이고 벌점은 없어요!', focus: '[data-tut="evidence"]' },
    { who: 'staff', text: '어떤 증거가 어떤 증언에 맞는지 모르겠으면, 관청 본관 "증거 조사실"에서 미리 분석할 수 있어요. 심문실에서는 재판 전에 시간 걱정 없이 한 번 면담할 수 있고요.', focus: '[data-tut="evidence"]' },
    { who: 'staff', text: '판단이 서면 천국·환생·지옥 중 하나를 누르세요. 그러면 도장이 떨어지는데, 줄어드는 원이 인장 테두리에 딱 겹칠 때 화면을 탭하면 "명판결" 보너스예요!', focus: '.verdicts' },
    { who: 'staff', text: '공정하게 판결하면 염라대왕님이 "염라의 구름"을 주세요. 틀리면 구름은 없지만, 억울한 영혼은 나중에 사후세계에서 재심으로 바로잡을 수 있어요.' },
    { who: 'staff', text: '앞으로는 붉은 얼룩이 묻은 조작 카드, 봉투를 내미는 망자, 아는 얼굴도 와요. 그날이 되면 또 알려드릴게요. 자, 첫 손님 모실게요!' },
  ],
  save: [
    { who: 'staff', text: '오늘부터 새 규칙이에요! 기록에 초록색 "생명 구함" 배지가 있으면, 다른 점수와 상관없이 무조건 천국이에요.', focus: '.soul-card' },
    { who: 'staff', text: '점수 합계보다 이 규칙이 먼저예요. 카드에서 배지를 꼭 확인하세요!', focus: '.soul-card' },
  ],
  stain: [
    { who: 'staff', text: '조심하세요! 오늘은 붉은 얼룩이 묻은 "조작 카드"가 와요. 겉에 적힌 기록은 거짓이라, 그대로 계산하면 틀려요.', focus: '.soul-card' },
    { who: 'staff', text: '진짜 기록을 보는 방법은 세 가지예요. 이승 증거를 제시하거나, 날카로운 질문으로 실토하게 하거나, 마당의 붉은 기억 구슬을 줍는 거예요. 진실이 드러나면 카드가 노랗게 깜빡이며 바뀌어요.', focus: '[data-tut="evidence"]' },
    { who: 'staff', text: '그리고 기록에 "사연"이 붙은 망자도 있어요. 규칙대로라면 지옥이라도, 사정을 헤아려 환생을 줄 수도 있어요. …판단은 심판관님 몫이에요.' },
  ],
  bribe: [
    { who: 'staff', text: '오늘은 봉투를 내미는 망자가 와요. 말풍선에 "몰래 받기" 버튼이 보여도… 뇌물을 내민 망자는 무조건 지옥이에요. 이 규칙이 제일 먼저예요.', focus: '.bubble' },
    { who: 'staff', text: '봉투를 받으면 구름은 늘지만, 그 기록이 심판관님 장부에도 남아요. 그리고 오늘은 아는 얼굴도 와요. 정 때문에 흔들리지 말고 기록대로 판단하세요.', focus: '.soul-card' },
  ],
  self: [
    { who: 'staff', text: '…마지막 손님이에요. 심판관님 자신의 기록이에요.', focus: '.soul-card' },
    { who: 'staff', text: '규칙은 똑같아요. 남에게 했던 것처럼, 공정하게요. 이번 판결은 정확도에는 들어가지 않지만… 염라대왕님이 지켜보고 계세요.' },
  ],
};

function pendingGuide(day: number, seen: string[], isSelf: boolean): string | null {
  if (!seen.includes('trial')) return 'trial';
  if (isSelf && !seen.includes('self')) return 'self';
  if (day === 1 && !seen.includes('save')) return 'save';
  if (day === 2 && !seen.includes('stain')) return 'stain';
  if (day === 3 && !seen.includes('bribe')) return 'bribe';
  return null;
}

/** 재판 튜토리얼 — 깨비가 화면 요소를 가리키며 설명. 보는 동안 타이머 정지 */
export function TrialGuide() {
  const { s, dispatch } = useGame();
  const soul = s.daySouls[s.idx];
  const key = s.locked ? null : pendingGuide(s.day, s.seenGuides, !!soul?.self || !!DAYS[s.day].self);
  const [focus, setFocus] = useState<string | undefined>();
  useEffect(() => {
    if (!key) return;
    dispatch({ type: 'HOLD', on: true });
  }, [key]);
  useEffect(() => {
    document.querySelectorAll('.tut-focus').forEach((el) => el.classList.remove('tut-focus'));
    if (focus) document.querySelector(focus)?.classList.add('tut-focus');
    return () => document.querySelectorAll('.tut-focus').forEach((el) => el.classList.remove('tut-focus'));
  }, [focus]);
  if (!key) return null;
  const lines = GUIDES[key];
  return (
    <DialogueBox
      key={key}
      lines={lines}
      place="top"
      title={key === 'trial' ? '재판 안내' : '새 규칙 안내'}
      onStep={(i) => setFocus(lines[i]?.focus)}
      onDone={() => { setFocus(undefined); dispatch({ type: 'SEEN_GUIDE', key }); dispatch({ type: 'HOLD', on: false }); }}
    />
  );
}
