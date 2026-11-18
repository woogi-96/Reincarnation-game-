import { useMemo, useState } from 'react';
import { useGame } from '../App';
import { CATEGORY_NAME, RARITY_NAME, SHOP, type ItemCategory } from '../data/world';
import { world } from '../three/world';
import { sfx } from '../audio/sfx';
import { Btn } from './common';
import { Sheet } from './Sheets';

export function ShopSheet({ onClose }: { onClose: () => void }) {
  const { s, dispatch } = useGame();
  const [cat, setCat] = useState<ItemCategory>('light');
  const [flash, setFlash] = useState<string | null>(null);
  const items = SHOP.filter((i) => i.category === cat);
  const thumbs = useMemo(() => Object.fromEntries(items.map((i) => [i.id, world.itemThumb(i.id)])), [cat]);
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">구름당 · 저승 상점 <small className="shop-wallet"><i className="cloud-ico" aria-hidden="true" /> {s.coins.toLocaleString()}</small></b>}>
      <div className="tabs scroll-x" role="tablist">
        {(Object.keys(CATEGORY_NAME) as ItemCategory[]).map((c) => (
          <button key={c} type="button" role="tab" aria-selected={cat === c} className={`tab ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{CATEGORY_NAME[c]}</button>
        ))}
      </div>
      <div className="shop-grid">
        {items.map((it) => {
          const locked = s.day < it.unlockDay;
          const owned = (s.inventory[it.id] ?? 0) + s.placements.filter((p) => p.itemId === it.id).length;
          const soldOut = !it.stackable && owned > 0;
          const poor = s.coins < it.price;
          return (
            <div key={it.id} className={`shop-card r-${it.rarity} ${locked ? 'locked' : ''} ${flash === it.id ? 'bought' : ''}`}>
              <div className="shop-thumb">{thumbs[it.id] ? <img src={thumbs[it.id]} alt="" /> : null}</div>
              <div className="shop-info">
                <b>{it.name}</b>
                <span className={`rarity r-${it.rarity}`}>{RARITY_NAME[it.rarity]}</span>
                <p>{locked ? `${['1', '8', '15', '30', '49'][it.unlockDay]}일차에 입고 예정` : it.desc}</p>
                {owned > 0 && <small className="owned">보유 {owned}</small>}
              </div>
              <Btn
                kind="seal"
                className="buy"
                disabled={locked || soldOut || poor}
                onClick={() => {
                  sfx.coin();
                  dispatch({ type: 'BUY', itemId: it.id });
                  setFlash(it.id);
                  setTimeout(() => setFlash(null), 700);
                }}
              >
                {soldOut ? '보유 중' : <><i className="cloud-ico sm" aria-hidden="true" /> {it.price}</>}
              </Btn>
            </div>
          );
        })}
      </div>
      <p className="small muted shop-note">장식은 판결 결과에 영향을 주지 않아요. 재판장 입구 옆 ‘꾸미기’ 자리에서 배치합니다.</p>
    </Sheet>
  );
}
