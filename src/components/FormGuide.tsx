import { useMemo } from 'react';
import { SELF_BASE, SELF_HUMAN_LOOK } from '../data/days';
import { world } from '../three/world';
import { Btn } from './common';
import { Sheet } from './Sheets';

const ROWS: [string, string, string][] = [
  ['모습', '셔츠 차림의 평범한 사람. 피부와 옷이 그대로 보인다.', '반투명한 귀신. 몸 주위에 푸른 영혼의 빛이 돈다.'],
  ['움직임', '두 발로 걷고 달린다. 점프는 힘차게.', '땅에서 살짝 떠서 미끄러지듯 움직인다. 점프는 사뿐하게.'],
  ['나를 보는 이', '산 사람들(마을 주민)이 보고 말을 건다.', '망자·저승 직원·염라대왕이 본다. 산 사람은 못 본다.'],
  ['할 수 있는 일', '마을 사람 탐문, 증거 줍기, 사건 현장 조사', '망자와 대화, 기억 구슬 줍기, 재판, 상점, 사후세계 관리'],
  ['바뀌는 곳', '저승 마당 왼쪽 안쪽 "이승 관문"을 지나면', '이승 마을 서쪽 끝 "저승 관문"을 지나면'],
];

/** 이승의 나 / 저승의 나 — 두 가지 모습 안내 */
export function FormGuideBody() {
  const human = useMemo(() => world.portrait('__form_human', SELF_HUMAN_LOOK, 3), []);
  const ghost = useMemo(() => world.portrait('__form_ghost', { ...SELF_BASE.look, pose: 'walk' }, 3, true), []);
  return (
    <div className="forms">
      <p className="forms-lead">같은 주인공이지만, 어느 세계에 있느냐에 따라 모습과 할 수 있는 일이 달라진다.</p>
      <div className="forms-cards">
        <figure className="form-card human">
          <div className="form-img">{human && <img src={human} alt="이승에서의 사람 모습" />}</div>
          <figcaption><b>이승의 나</b><span>사람의 모습</span></figcaption>
        </figure>
        <div className="form-arrow" aria-hidden="true"><span>門</span><small>관문에서<br />변신</small></div>
        <figure className="form-card ghost">
          <div className="form-img">{ghost && <img src={ghost} alt="저승에서의 귀신 모습" />}</div>
          <figcaption><b>저승의 나</b><span>귀신의 모습</span></figcaption>
        </figure>
      </div>
      <table className="forms-table">
        <thead><tr><th /><th>이승 · 사람</th><th>저승 · 귀신</th></tr></thead>
        <tbody>{ROWS.map(([k, a, b]) => <tr key={k}><th>{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
      </table>
      <p className="small muted">이승의 모습은 염라대왕이 49일 동안만 빌려준 것이다. 49일째, 그 이유가 밝혀진다.</p>
    </div>
  );
}

export function FormGuideSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">나의 두 가지 모습</b>}>
      <div className="rules-body">
        <FormGuideBody />
        <Btn kind="seal" className="btn-xl forms-ok" onClick={onClose}>알겠어요, 조사하러 가요</Btn>
      </div>
    </Sheet>
  );
}
