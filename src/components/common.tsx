import { useMemo, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { sfx } from '../audio/sfx';

/** 낡은 종이 테두리 — 모서리를 살짝 뜯긴 듯한 clip-path */
export function raggedClip(seed: number, amp = 0.7): string {
  let s = seed * 9973 + 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts: string[] = [];
  const n = 18;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${r() * amp}%`);
  for (let i = 0; i <= n; i++) pts.push(`${100 - r() * amp * 0.6}% ${(i / n) * 100}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${100 - r() * amp}%`);
  for (let i = n; i >= 0; i--) pts.push(`${r() * amp * 0.6}% ${(i / n) * 100}%`);
  return `polygon(${pts.join(',')})`;
}

export function Hanji({ children, className = '', seed = 1, style }: { children: ReactNode; className?: string; seed?: number; style?: CSSProperties }) {
  const clip = useMemo(() => raggedClip(seed), [seed]);
  return (
    <div className={`hanji ${className}`} style={{ clipPath: clip, ...style }}>
      {children}
    </div>
  );
}

type BtnKind = 'seal' | 'wood' | 'ghost' | 'heaven' | 'reborn' | 'hell' | 'chip';
export function Btn({ kind = 'seal', className = '', children, onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind }) {
  return (
    <button
      type="button"
      className={`btn btn-${kind} ${className}`}
      onClick={(e) => {
        sfx.click();
        onClick?.(e);
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

/** 초상화 — 3D 렌더 이미지, 없으면 이름 첫 글자 원형 아바타 */
export function Portrait({ src, name, size = 84, className = '' }: { src?: string; name: string; size?: number; className?: string }) {
  if (!src) {
    return (
      <div className={`portrait portrait-fallback ${className}`} style={{ width: size, height: size * 1.2 }}>
        <span>{name.slice(0, 1)}</span>
      </div>
    );
  }
  return (
    <div className={`portrait ${className}`} style={{ width: size, height: size * 1.2 }}>
      <img src={src} alt={`${name} 초상화`} draggable={false} />
    </div>
  );
}

/** 붉은 인장 */
export function Seal({ text, sub, color = '#b3261e', size = 64, className = '', style }: { text: string; sub?: string; color?: string; size?: number; className?: string; style?: CSSProperties }) {
  const vertical = text.length === 2;
  return (
    <div className={`seal ${className}`} style={{ width: size, height: size, color, borderColor: color, ...style }}>
      <div className="seal-inner" style={{ borderColor: color }}>
        <span className={vertical ? 'seal-v' : ''} style={{ fontSize: size * (vertical ? 0.34 : 0.28) }}>{text}</span>
      </div>
      {sub && <em style={{ background: color }}>{sub}</em>}
    </div>
  );
}

export function Fade({ k, children, className = '' }: { k: string | number; children: ReactNode; className?: string }) {
  return (
    <div key={k} className={`fade-screen ${className}`}>
      {children}
    </div>
  );
}

export const VERDICT_META = {
  천국: { hanja: '天國', color: '#d9b44a', kind: 'heaven' as const },
  환생: { hanja: '還生', color: '#2f7f78', kind: 'reborn' as const },
  지옥: { hanja: '地獄', color: '#c3342b', kind: 'hell' as const },
};
