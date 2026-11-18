import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../App';
import { SETS, SHOP } from '../data/world';
import { world } from '../three/world';
import { sfx } from '../audio/sfx';
import { Btn, Portrait } from './common';

type Mode = { kind: 'idle' } | { kind: 'placing'; itemId: string } | { kind: 'moving'; uid: string; itemId: string };

const snap = (v: number) => Math.round(v * 4) / 4;

/** 재판장 꾸미기 — 드래그(마우스·터치)로 위치, 회전, 놓기, 회수. 배치는 저장된다. */
export function DecorateMode({ onClose }: { onClose: () => void }) {
  const { s, dispatch, portraits } = useGame();
  const practice = !s.seenGuides.includes('deco');
  const [placedOnce, setPlacedOnce] = useState(false);
  const [mode, setMode] = useState<Mode>({ kind: 'idle' });
  const [pos, setPos] = useState({ x: 0, z: -2.6 });
  const [rot, setRot] = useState(0);
  const dragging = useRef(false);
  const owned = SHOP.filter((i) => (s.inventory[i.id] ?? 0) > 0);
  const thumbs = useMemo(() => Object.fromEntries(SHOP.map((i) => [i.id, (s.inventory[i.id] ?? 0) > 0 ? world.itemThumb(i.id) : ''])), [s.inventory]);
  const activeId = mode.kind === 'idle' ? null : mode.itemId;
  const item = SHOP.find((i) => i.id === activeId);
  const ok = !!item && world.canPlace(pos.x, pos.z, item.radius, mode.kind === 'moving' ? mode.uid : undefined);

  useEffect(() => {
    world.setShot('decorate');
    return () => { world.setPreview(null); world.setShot('explore'); };
  }, []);
  useEffect(() => {
    world.syncDecor(s.placements);
  }, [s.placements]);
  useEffect(() => {
    world.setPreview(activeId, pos.x, pos.z, rot, ok, mode.kind === 'moving' ? mode.uid : undefined);
  }, [activeId, pos.x, pos.z, rot, ok]);

  const place = () => {
    if (!item || !ok) { sfx.wrong(); return; }
    sfx.stamp();
    const uid = mode.kind === 'moving' ? mode.uid : `${item.id}-${Date.now().toString(36)}`;
    dispatch({ type: 'PLACE', placement: { uid, itemId: item.id, x: pos.x, z: pos.z, rot, r: item.radius } });
    setMode({ kind: 'idle' });
    setPlacedOnce(true);
  };
  const recall = () => {
    if (mode.kind !== 'moving') return;
    sfx.page();
    dispatch({ type: 'UNPLACE', uid: mode.uid });
    setMode({ kind: 'idle' });
  };
  const rotate = () => { sfx.click(); setRot((r) => r + Math.PI / 4); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'r') rotate();
      if (key === 'enter') place();
      if (key === 'escape') (mode.kind === 'idle' ? onClose() : setMode({ kind: 'idle' }));
      if (key === 'delete' || key === 'backspace') recall();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const onPointer = (e: React.PointerEvent, phase: 'down' | 'move' | 'up') => {
    if (phase === 'up') { dragging.current = false; return; }
    if (phase === 'move' && !dragging.current) return;
    const p = world.pickFloor(e.clientX, e.clientY);
    if (!p) return;
    if (phase === 'down') {
      dragging.current = true;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      if (mode.kind === 'idle') {
        const hit = s.placements.find((d) => Math.hypot(d.x - p.x, d.z - p.z) < Math.max(0.45, d.r));
        if (hit) { sfx.click(); setMode({ kind: 'moving', uid: hit.uid, itemId: hit.itemId }); setRot(hit.rot); setPos({ x: hit.x, z: hit.z }); }
        return;
      }
    }
    setPos({ x: snap(p.x), z: snap(p.z) });
  };

  const placedIds = new Set(s.placements.map((p) => p.itemId));
  return (
    <div className="decorate">
      <div className="deco-head">
        <div>
          <b>재판장 꾸미기</b>
          <small>{mode.kind === 'idle' ? '아래에서 물건을 고르거나, 놓인 물건을 눌러 옮기세요.' : '드래그해서 옮기고 ‘놓기’를 누르세요. (PC: R 회전 · Enter 놓기 · Del 회수)'}</small>
        </div>
        <Btn kind="seal" className="deco-done" onClick={() => { if (practice && placedOnce) dispatch({ type: 'SEEN_GUIDE', key: 'deco' }); onClose(); }}>완료</Btn>
      </div>
      {practice && (
        <div className="deco-coach">
          <Portrait src={portraits.__merchant} name="할" size={40} className="round" />
          <p>
            {placedOnce
              ? '③ 잘했네! 놓은 물건을 누르면 다시 옮기거나 "회수"로 가방에 넣을 수 있어. 다 됐으면 "완료"를 누르게.'
              : mode.kind === 'idle'
                ? '① 아래 가방에서 선물받은 "붉은 전통 등불"을 눌러 고르게.'
                : '② 바닥을 끌어 원하는 곳으로 옮기고, "회전"으로 방향을 바꿔 보게. 초록 원일 때 "놓기"!'}
          </p>
          <span className="coach-step">{placedOnce ? 3 : mode.kind === 'idle' ? 1 : 2}/3</span>
        </div>
      )}
      <div className="deco-sets">
        {Object.entries(SETS).map(([k, set]) => {
          const n = set.need.filter((id) => placedIds.has(id)).length;
          return <span key={k} className={n === set.need.length ? 'done' : ''}>{set.name} {n}/{set.need.length}{n === set.need.length ? ' · 효과 발동!' : ''}</span>;
        })}
      </div>
      <div
        className="deco-stage"
        onPointerDown={(e) => onPointer(e, 'down')}
        onPointerMove={(e) => onPointer(e, 'move')}
        onPointerUp={(e) => onPointer(e, 'up')}
        onPointerCancel={(e) => onPointer(e, 'up')}
      />
      {mode.kind !== 'idle' && (
        <div className="deco-actions">
          <span className={`deco-state ${ok ? 'ok' : 'bad'}`}>{ok ? '놓을 수 있어요' : '여기엔 놓을 수 없어요'}</span>
          <Btn kind="wood" onClick={rotate}>회전</Btn>
          {mode.kind === 'moving' && <Btn kind="wood" onClick={recall}>회수</Btn>}
          <Btn kind="ghost" onClick={() => setMode({ kind: 'idle' })}>취소</Btn>
          <Btn kind="seal" disabled={!ok} onClick={place}>놓기</Btn>
        </div>
      )}
      <div className="deco-tray">
        {owned.length === 0 && <p className="muted small">가방이 비었어요. 마당 오른쪽 ‘구름당’에서 물건을 사 오세요.</p>}
        {owned.map((it) => (
          <button
            key={it.id}
            type="button"
            className={`tray-item ${activeId === it.id && mode.kind === 'placing' ? 'on' : ''}`}
            onClick={() => { sfx.click(); setMode({ kind: 'placing', itemId: it.id }); setRot(0); setPos({ x: 0, z: -2.6 }); }}
          >
            {thumbs[it.id] && <img src={thumbs[it.id]} alt="" />}
            <span>{it.name}</span>
            <em>×{s.inventory[it.id]}</em>
          </button>
        ))}
      </div>
    </div>
  );
}
