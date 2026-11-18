import { useEffect, useState } from 'react';
import { useGame } from '../App';
import { SPEAKER_NAME, type Line } from '../data/story';
import { allSouls } from '../data/days';
import { sfx } from '../audio/sfx';
import { world } from '../three/world';
import { Portrait } from './common';

const PORTRAIT_KEY: Record<string, string> = { yeomra: '__yeomra', staff: '__staff', ghost: '__ghost', me: '__me', merchant: '__merchant' };

export function speakerName(who: string): string {
  if (who in SPEAKER_NAME) return SPEAKER_NAME[who];
  return allSouls().find((s) => s.id === who)?.name ?? '';
}

/** 비주얼노벨식 대화창 — 탭하면 다음 줄 (글자가 다 나오기 전이면 즉시 완성) */
export function DialogueBox({ lines, onDone, title, onStep, place }: { lines: Line[]; onDone: () => void; title?: string; onStep?: (i: number) => void; place?: 'top' }) {
  const { portraits } = useGame();
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const line = lines[Math.min(i, lines.length - 1)];
  const full = line?.text ?? '';
  useEffect(() => { onStep?.(i); }, [i]);
  useEffect(() => {
    setShown(0);
    if (!line) return;
    if (line.who === 'yeomra' || line.who === 'staff') world.yeomraTalk(Math.min(2600, full.length * 55));
    else if (line.who.startsWith('npc-')) world.livingTalk(line.who, Math.min(2600, full.length * 55));
    else if (line.who === 'merchant') world.merchant?.talk(Math.min(2600, full.length * 55));
    else if (line.who !== 'narr' && line.who !== 'me' && line.who !== 'ghost') world.queueTalk(line.who, Math.min(2600, full.length * 55));
    const id = setInterval(() => setShown((n) => (n >= full.length ? n : n + 1)), 28);
    return () => clearInterval(id);
  }, [i, full]);
  if (!line) return null;
  const next = () => {
    if (shown < full.length) { setShown(full.length); return; }
    sfx.click();
    if (i + 1 >= lines.length) onDone();
    else setI(i + 1);
  };
  const narr = line.who === 'narr';
  const pk = PORTRAIT_KEY[line.who] ?? line.who;
  return (
    <div className={`dlg-layer ${place === 'top' ? 'top' : ''}`} onClick={next} role="dialog" aria-live="polite">
      <div className={`dlg ${narr ? 'narr' : ''} dlg-${line.who in PORTRAIT_KEY ? line.who : 'soul'}`}>
        {title && i === 0 && <div className="dlg-title">{title}</div>}
        {!narr && (
          <div className="dlg-who">
            <Portrait src={portraits[pk]} name={speakerName(line.who)} size={58} className="round" />
            <b>{speakerName(line.who)}</b>
          </div>
        )}
        <p>
          {full.slice(0, shown)}
          {shown < full.length && <span className="caret" />}
        </p>
        <div className="dlg-foot">
          <span>{i + 1}/{lines.length}</span>
          <span className="dlg-next">{shown < full.length ? '' : i + 1 >= lines.length ? '닫기 ▸' : '다음 ▸'}</span>
        </div>
      </div>
      {lines.length > 2 && (
        <button type="button" className="dlg-skip" onClick={(e) => { e.stopPropagation(); onDone(); }}>
          건너뛰기 ≫
        </button>
      )}
    </div>
  );
}
