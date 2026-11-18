export type Verdict = '천국' | '환생' | '지옥';

export interface Deed {
  text: string;
  score: number; // 양수: 선행, 음수: 악행
  save?: boolean; // 생명 구함
}

export interface ScriptedQuestion {
  q: string;
  a: string;
  reveal?: boolean; // 이 질문을 하면 진짜 기록 공개 (오프라인 모드)
  suspicion?: number; // 이 답변 후 의심도(0~100) — 표정 연출용
}

/** 3D 캐릭터 외형 설정 (초상화·장면 공용) */
export type HairStyle =
  | 'short' | 'slick' | 'bun' | 'long' | 'bob' | 'perm' | 'bald' | 'spiky' | 'ponytail' | 'side';
export type Outfit =
  | 'suit' | 'hanbok_f' | 'hanbok_m' | 'casual' | 'cardigan' | 'work' | 'hospital' | 'apron'
  | 'jacket' | 'office' | 'padding' | 'robe_king' | 'robe_staff' | 'judge';

export interface CharacterLook {
  gender: 'm' | 'f';
  age: 'young' | 'mid' | 'old';
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  outfit: Outfit;
  color: string; // 주 의상색
  accent: string; // 보조색 (고름·넥타이·안감)
  build?: number; // 체격 (1 = 기본)
  glasses?: boolean;
  beard?: 'none' | 'stubble' | 'goatee' | 'full';
  mustache?: boolean;
  brows?: 'thin' | 'normal' | 'thick';
  eyes?: 'round' | 'sharp' | 'gentle' | 'tired';
  blush?: boolean;
  earrings?: boolean;
  scar?: boolean;
  pose?: 'counter' | 'clasp' | 'arms' | 'hold' | 'walk';
  prop?: 'none' | 'dog' | 'envelope' | 'book' | 'phone' | 'flower';
  hat?: 'none' | 'cap' | 'jeoseung' | 'beanie';
}

export interface NpcPersonaPublic {
  /** 추천 질문 칩 (AI 모드) */
  chips: string[];
}

export interface Soul {
  id: string;
  name: string;
  age: number;
  cause: string;
  deeds: Deed[];
  truth?: Deed[];
  stain?: boolean;
  mercy?: boolean;
  story?: string;
  bribe?: number;
  known?: string;
  words: string;
  questions?: ScriptedQuestion[];
  chips?: string[];
  portrait?: string;
  self?: boolean;
  selfBribe?: boolean;
  look: CharacterLook;
}

export interface Day {
  label: string;
  time: number;
  memo: string;
  rules: string[];
  souls: Soul[];
  self?: boolean;
}

export type ChatRole = 'player' | 'npc' | 'system';
export interface ChatLine {
  role: ChatRole;
  text: string;
}
