import type { ChatLine } from '../data/types';

export interface NpcReply {
  reply: string;
  revealTruth: boolean;
  suspicion: number;
}

/** API 기본 주소: ?api=https://... 로 덮어쓸 수 있다 (단일 HTML 업로드본에서 배포 서버 사용) */
function apiBase(): string {
  try {
    const q = new URLSearchParams(location.search).get('api');
    if (q && /^https:\/\//.test(q)) return q.replace(/\/$/, '');
  } catch { /* noop */ }
  return '';
}

export function forcedOffline(): boolean {
  try {
    const q = new URLSearchParams(location.search);
    // 공모전 업로드용 단일 HTML: 서버리스 함수가 없으므로 ?api= 를 주지 않으면 오프라인 질문 모드
    if (import.meta.env.MODE === 'single' && !q.get('api')) return true;
    return q.get('offline') === '1' || location.protocol === 'file:';
  } catch {
    return true;
  }
}

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  const id = setTimeout(() => ctl.abort(), ms);
  try {
    return await run(ctl.signal);
  } finally {
    clearTimeout(id);
  }
}

/** AI 모드 사용 가능 여부 (서버리스 함수가 있고 키가 설정됐는지) */
export async function probeAi(): Promise<boolean> {
  if (forcedOffline()) return false;
  try {
    return await withTimeout(3000, async (signal) => {
      const r = await fetch(`${apiBase()}/api/interrogate`, { method: 'GET', signal });
      if (!r.ok) return false;
      const j = await r.json();
      return j?.ok === true;
    });
  } catch {
    return false;
  }
}

/** 한 기기에서 하루에 쓸 수 있는 AI 질문 수 (서버 한도와 별도로 브라우저에서도 아낀다) */
const LOCAL_DAILY = 40;
const LOCAL_KEY = 'jeoseung.aiQuota';

export class AiLimitError extends Error {}

function takeLocalQuota(): boolean {
  try {
    const d = new Date().toISOString().slice(0, 10);
    const cur = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') as { d?: string; n?: number };
    const n = cur.d === d ? cur.n ?? 0 : 0;
    if (n >= LOCAL_DAILY) return false;
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ d, n: n + 1 }));
  } catch { /* 저장소를 못 쓰면 서버 한도만 적용 */ }
  return true;
}

/** SPEC 6.3 — 실패(오류·5초 타임아웃·JSON 파싱 실패) 시 throw → 호출 측에서 오프라인 전환 */
export async function interrogate(soulId: string, question: string, history: ChatLine[]): Promise<NpcReply> {
  if (!takeLocalQuota()) throw new AiLimitError('local');
  return withTimeout(5500, async (signal) => {
    const r = await fetch(`${apiBase()}/api/interrogate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ soulId, question, history: history.filter((h) => h.role !== 'system').slice(-8) }),
      signal,
    });
    if (r.status === 429) throw new AiLimitError('server');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as NpcReply;
    if (typeof j.reply !== 'string' || !j.reply) throw new Error('bad json');
    return { reply: j.reply, revealTruth: !!j.revealTruth, suspicion: Math.max(0, Math.min(100, Number(j.suspicion) || 0)) };
  });
}
