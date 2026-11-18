import { useState } from 'react';
import { useGame } from '../App';
import { FAQ } from '../data/faq';
import { NPC_TALK } from '../data/story';
import { sfx } from '../audio/sfx';
import { Portrait } from './common';
import { Sheet } from './Sheets';

/** 깨비에게 묻기 — 궁금한 규칙을 골라 다시 듣는다 */
export function FaqSheet({ onClose }: { onClose: () => void }) {
  const { s, portraits } = useGame();
  const [open, setOpen] = useState<string | null>(null);
  const list = FAQ.filter((f) => f.minDay <= s.day);
  const groups = [...new Set(list.map((f) => f.group))];
  const chat = NPC_TALK.staff[s.day] ?? NPC_TALK.staff[0];
  return (
    <Sheet onClose={onClose} title={<div className="faq-title"><Portrait src={portraits.__staff} name="깨" size={40} className="round" /><b className="rules-title">깨비에게 묻기</b></div>}>
      <div className="rules-body">
        <p className="faq-hello">“심판관님, 뭐가 궁금하세요? 몇 번이고 물어보셔도 돼요!”</p>
        {groups.map((g) => (
          <div key={g} className="faq-group">
            <h4 className="ev-h">{g}</h4>
            {list.filter((f) => f.group === g).map((f) => (
              <div key={f.id} className={`faq-item ${open === f.id ? 'on' : ''}`}>
                <button type="button" className="claim" onClick={() => { sfx.click(); setOpen(open === f.id ? null : f.id); }}>{f.q}</button>
                {open === f.id && (
                  <div className="faq-answer">
                    <Portrait src={portraits.__staff} name="깨" size={32} className="round tiny" />
                    <div>{f.a.map((t, i) => <p key={i}>{t}</p>)}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
        <div className="faq-group">
          <h4 className="ev-h">잡담</h4>
          <div className={`faq-item ${open === 'chat' ? 'on' : ''}`}>
            <button type="button" className="claim" onClick={() => setOpen(open === 'chat' ? null : 'chat')}>요즘 어때요?</button>
            {open === 'chat' && <div className="faq-answer"><Portrait src={portraits.__staff} name="깨" size={32} className="round tiny" /><div>{chat.map((l, i) => <p key={i}>{l.text}</p>)}</div></div>}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
