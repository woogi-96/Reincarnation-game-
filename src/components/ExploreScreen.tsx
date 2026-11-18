import { useEffect, useRef, useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import { LOBBY, NPC_TALK, ORBS, ORB_COLOR, COINS, type Line } from '../data/story';
import { world, type Interactable } from '../three/world';
import { sfx } from '../audio/sfx';
import { Btn } from './common';
import { DialogueBox } from './Dialogue';
import { RulesSheet } from './Sheets';

/** 가상 조이스틱 (터치·마우스) */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, on: false });
  const pid = useRef<number | null>(null);
  const move = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    const R = r.width / 2;
    let dx = cx - (r.left + R), dy = cy - (r.top + R);
    const l = Math.hypot(dx, dy);
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
    setKnob({ x: dx, y: dy, on: true });
    world.setMoveInput(dx / R, -dy / R);
  };
  const end = () => {
    pid.current = null;
    setKnob({ x: 0, y: 0, on: false });
    world.setMoveInput(0, 0);
  };
  return (
    <div
      ref={base}
      className={`joy ${knob.on ? 'on' : ''}`}
      aria-label="이동 조이스틱"
      onPointerDown={(e) => { pid.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (pid.current === e.pointerId) move(e.clientX, e.clientY); }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="joy-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

export function ExploreScreen() {
  const { s, dispatch } = useGame();
  const [near, setNear] = useState<Interactable | null>(null);
  const [dlg, setDlg] = useState<{ lines: Line[]; title?: string; after?: () => void } | null>(null);
  const [rules, setRules] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const day = DAYS[s.day];
  const remaining = s.daySouls.slice(s.idx);
  const orbs = ORBS[s.day].filter((o) => !s.orbsTaken.includes(o.id));
  const coinsLeft = COINS[s.day].filter((_, i) => !s.coinsTaken.includes(`c${s.day}-${i}`)).length;

  // 3D 무대 연결
  useEffect(() => {
    world.onNearest = (it) => setNear(it);
    world.onCoin = (id) => { sfx.coin(); dispatch({ type: 'COIN', id, value: 10 }); };
    return () => { world.onNearest = undefined; world.onCoin = undefined; world.setMoveInput(0, 0); };
  }, [dispatch]);
  useEffect(() => {
    world.setQueue(remaining.map((soul, i) => ({ id: soul.id, look: soul.look, seed: s.idx + i + s.day * 7 })));
  }, [s.idx, s.day, s.daySouls]);
  useEffect(() => {
    world.setOrbs(orbs.map((o) => ({ id: o.id, x: o.x, z: o.z, color: ORB_COLOR[o.kind] })));
  }, [s.orbsTaken.length, s.day]);
  useEffect(() => {
    world.setCoins(COINS[s.day].map(([x, z], i) => ({ id: `c${s.day}-${i}`, x, z })).filter((c) => !s.coinsTaken.includes(c.id)));
  }, [s.day]);

  const interact = () => {
    if (!near || dlg) return;
    sfx.click();
    if (near.kind === 'booth') {
      if (remaining.length === 0) return;
      sfx.page();
      dispatch({ type: 'SIT' });
      return;
    }
    if (near.kind === 'orb') {
      const o = ORBS[s.day].find((k) => k.id === near.id);
      if (!o) return;
      sfx.reveal();
      setDlg({
        title: `✦ ${o.title}`,
        lines: o.lines,
        after: () => {
          dispatch({ type: 'PICK_ORB', id: o.id, revealSoul: o.kind === 'reveal' ? o.soulId : undefined });
          if (o.kind === 'reveal') { setToast('진실을 알아냈다! 창구에서 이 망자의 진짜 기록이 보입니다.'); setTimeout(() => setToast(null), 3200); }
        },
      });
      return;
    }
    if (near.kind === 'soul') {
      const soul = s.daySouls.find((k) => k.id === near.id);
      const lines = soul?.self ? [{ who: 'me', text: '…줄 맨 앞에 서 있는 건, 나잖아.' }, { who: 'me', text: '창백한 얼굴. 넥타이도 못 푼 채로. 정말 열심히도 살았네.' }] : LOBBY[near.id] ?? (soul ? [{ who: soul.id, text: soul.words }] : []);
      setDlg({ lines });
      return;
    }
    const who = near.kind as 'yeomra' | 'staff' | 'ghost';
    setDlg({ lines: NPC_TALK[who][s.day] ?? NPC_TALK[who][0] });
  };
  const interactRef = useRef(interact);
  interactRef.current = interact;

  // 키보드 (WASD / 방향키 / E·Space)
  useEffect(() => {
    const keys = new Set<string>();
    const sync = () => {
      const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const y = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      world.setMoveInput(x, y);
    };
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); sync(); e.preventDefault(); }
      if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat) { e.preventDefault(); interactRef.current(); }
    };
    const up = (e: KeyboardEvent) => { keys.delete(e.key.toLowerCase()); sync(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const objective = remaining.length === 0
    ? '오늘 손님을 모두 심판했다.'
    : day.self
      ? orbs.length > 0 ? `흩어진 내 기억을 찾자 (남은 구슬 ${orbs.length}개)` : '창구에 앉아 마지막 손님을 맞이하자'
      : `창구에 앉아 심판을 시작하자 · 남은 손님 ${remaining.length}명`;

  return (
    <div className="explore">
      <div className="hud">
        <div className="hud-day">
          <b>{day.label}</b>
          <span>저승 관청 마당</span>
        </div>
        <div className="hud-coins">
          <i className="coin" aria-hidden="true" />
          <b>{s.coins.toLocaleString()}</b>
          <span>냥</span>
        </div>
      </div>
      <div className="objective">
        <span className="obj-mark">目標</span>
        <p>{objective}</p>
        <small>
          {orbs.length > 0 && <>✦ 기억 구슬 {orbs.length} · </>}엽전 {coinsLeft}
        </small>
      </div>
      {toast && <div className="toast">{toast}</div>}
      <div className="explore-spacer" />
      <div className="explore-controls">
        <Joystick />
        <div className="explore-right">
          <Btn kind="wood" className="rules-mini" onClick={() => setRules(true)}>📜 규칙서</Btn>
          <button
            type="button"
            className={`act ${near ? 'ready' : ''} ${near?.kind === 'booth' ? 'booth' : ''} ${near?.kind === 'orb' ? 'orb' : ''}`}
            disabled={!near || (near.kind === 'booth' && remaining.length === 0)}
            onClick={interact}
          >
            <span className="act-icon">{near?.kind === 'booth' ? '印' : near?.kind === 'orb' ? '✦' : near ? '話' : '·'}</span>
            <span className="act-label">{near ? (near.kind === 'booth' && remaining.length === 0 ? '손님 없음' : near.label) : '가까이 가기'}</span>
          </button>
        </div>
      </div>
      {dlg && (
        <DialogueBox
          lines={dlg.lines}
          title={dlg.title}
          onDone={() => { const a = dlg.after; setDlg(null); a?.(); }}
        />
      )}
      {rules && <RulesOverlay onClose={() => setRules(false)} />}
    </div>
  );
}

function RulesOverlay({ onClose }: { onClose: () => void }) {
  return <RulesSheet onClose={onClose} />;
}
