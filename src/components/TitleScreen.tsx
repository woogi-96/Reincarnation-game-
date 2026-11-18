import { useGame } from '../App';
import { sfx } from '../audio/sfx';
import { Btn, Seal } from './common';
import { loadGame, clearSave } from '../state/save';
import { DAYS } from '../data/days';
import { MAP_NAME } from '../data/world';

export function TitleScreen() {
  const { s, dispatch } = useGame();
  const saved = loadGame();
  return (
    <div className="title-screen">
      <div className="title-logo">
        <h1>
          <span className="l1">저승</span>
          <span className="l2">접수창구</span>
        </h1>
        <Seal text="冥府" size={58} className="title-seal" />
      </div>
      <p className="title-tag">49일 동안, 저승의 심판관이 되어주세요!</p>

      <div className="title-bottom">
        <div className="title-story">
          야근하다 쓰러져 눈을 떠 보니 저승이었다.
          <br />그런데 일손이 모자란단다.
          <br />49일 동안 심판관 알바를 잘 해내면 <b>환생</b>,
          <br />못 하면… <b>영원히 저승 공무원.</b>
        </div>
        {saved && (
          <Btn kind="seal" className="btn-xl" onClick={() => { sfx.page(); dispatch({ type: 'LOAD', state: saved.state }); }}>
            이어하기
            <small className="cont-meta">{DAYS[saved.state.day]?.label} · {MAP_NAME[saved.state.map] ?? ''}</small>
          </Btn>
        )}
        <Btn
          kind={saved ? 'wood' : 'seal'}
          className={saved ? 'btn-new' : 'btn-xl'}
          onClick={() => {
            sfx.page();
            clearSave();
            dispatch({ type: 'START' });
          }}
        >
          {saved ? '처음부터 출근하기' : '출근하기'}
        </Btn>
        <div className="title-foot">
          <span className={`ai-pill ${s.aiMode}`}>
            {s.aiMode === 'online' ? 'AI 심문 연결됨' : s.aiMode === 'checking' ? 'AI 연결 확인 중…' : '오프라인 심문 모드'}
          </span>
          <span>1회차 약 15~20분 · 세로 화면 권장</span>
        </div>
      </div>
    </div>
  );
}
