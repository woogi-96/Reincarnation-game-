import { useState } from 'react';
import { useGame } from '../App';
import { allSouls } from '../data/days';
import { EVIDENCE } from '../data/world';
import { Sheet } from './Sheets';
import { STAT_NAME, worldStats, type AfterMap } from '../data/afterlife';
import { FormGuideBody } from './FormGuide';

const KIND_MARK: Record<string, string> = { doc: '文', photo: '影', object: '物', testimony: '言' };

/** 조사 수첩 — 수집한 증거(망자별) · 판결 기록 · 구름 내역 */
export function NotebookSheet({ onClose }: { onClose: () => void }) {
  const { s } = useGame();
  const [tab, setTab] = useState<'ev' | 'verdict' | 'world' | 'cloud' | 'forms'>('ev');
  const stats = worldStats(s.verdicts, s.tasksDone, s.retried);
  const souls = allSouls();
  const got = EVIDENCE.filter((e) => s.evidence.includes(e.id));
  const bySoul = new Map<string, typeof got>();
  got.forEach((e) => bySoul.set(e.soulId, [...(bySoul.get(e.soulId) ?? []), e]));
  return (
    <Sheet onClose={onClose} title={<b className="rules-title">조사 수첩</b>}>
      <div className="tabs scroll-x" role="tablist">
        {([['ev', '증거'], ['verdict', '판결'], ['world', '세계 운영'], ['cloud', '구름'], ['forms', '나의 모습']] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div className="rules-body">
        {tab === 'ev' && (got.length === 0 ? <p className="muted small">아직 모은 증거가 없다. 이승에 내려가 빛나는 단서를 조사해 보자.</p> : [...bySoul].map(([sid, list]) => (
          <div key={sid} className="nb-group">
            <h4>{souls.find((k) => k.id === sid)?.name ?? sid} 관련</h4>
            {list.map((e) => (
              <div key={e.id} className="ev-card">
                <span className="ev-mark">{KIND_MARK[e.kind]}</span>
                <div><b>{e.name}</b><p>{e.desc}</p></div>
              </div>
            ))}
          </div>
        )))}
        {tab === 'verdict' && (Object.keys(s.verdicts).length === 0 ? <p className="muted small">아직 내린 판결이 없다.</p> : (
          <ul className="nb-list">
            {Object.entries(s.verdicts).map(([sid, v]) => (
              <li key={sid}>
                <b>{souls.find((k) => k.id === sid)?.name ?? '나'}</b>
                <span className={`v-chip v-${v.verdict}`}>{v.verdict === 'timeout' ? '시간 초과' : v.verdict}</span>
                <small>{v.outcome === 'correct' ? '공정' : v.outcome === 'mercy' ? '구제' : v.outcome === 'retried' ? '재심' : v.outcome === 'timeout' ? '놓침' : '오판'}</small>
              </li>
            ))}
          </ul>
        ))}
        {tab === 'world' && (
          <div className="world-stats">
            {(Object.keys(stats) as AfterMap[]).map((k) => (
              <div key={k} className={`ws ws-${k}`}>
                <div className="ws-top"><b>{STAT_NAME[k]}</b><span>{stats[k]}</span></div>
                <div className="ws-bar"><i style={{ width: `${stats[k]}%` }} /></div>
              </div>
            ))}
            <p className="small muted">공정한 판결은 지표를 올리고, 억울한 판결은 떨어뜨립니다. 來世門 너머 사후세계에서 운영 과제와 재심으로 회복할 수 있어요. 재심 {s.retried.length}건.</p>
          </div>
        )}
        {tab === 'forms' && <FormGuideBody />}
        {tab === 'cloud' && (
          <>
            <p className="nb-total"><i className="cloud-ico" aria-hidden="true" /> 보유 구름 <b>{s.coins.toLocaleString()}</b></p>
            <ul className="nb-list">
              {[...s.cloudLog].reverse().slice(0, 40).map((l, i) => (
                <li key={i}><span>{l.label}</span><b className={l.amount < 0 ? 'neg' : 'pos'}>{l.amount > 0 ? '+' : ''}{l.amount}</b></li>
              ))}
              {s.cloudLog.length === 0 && <li className="muted">아직 기록이 없다.</li>}
            </ul>
          </>
        )}
      </div>
    </Sheet>
  );
}
