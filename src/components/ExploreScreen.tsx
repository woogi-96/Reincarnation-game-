import { useEffect, useRef, useState } from 'react';
import { useGame } from '../App';
import { DAYS } from '../data/days';
import { JEO_INTRO, LOBBY, NPC_TALK, ORBS, ORB_COLOR, COINS, SHOP_INTRO, type Line } from '../data/story';
import { EVIDENCE, LIVING, MAP_NAME, MERCHANT_LINES, type MapId } from '../data/world';
import { world, type Interactable } from '../three/world';
import { sfx } from '../audio/sfx';
import { Btn } from './common';
import { DialogueBox } from './Dialogue';
import { RulesSheet } from './Sheets';
import { NotebookSheet } from './Notebook';
import { ShopSheet } from './Shop';
import { DecorateMode } from './Decorate';
import { EvidenceLabSheet, InterviewSheet, RecordsSheet } from './Office';
import { FormGuideSheet } from './FormGuide';
import { FaqSheet } from './Faq';
import { RetrialSheet } from './Retrial';
import { AFTER_MERCY, AFTER_OK, GUIDE_LINES, TASKS, afterWrongLines, placeOf, type AfterMap } from '../data/afterlife';
import { allSouls } from '../data/days';
import { correctVerdict } from '../engine/verdict';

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
  const end = () => { pid.current = null; setKnob({ x: 0, y: 0, on: false }); world.setMoveInput(0, 0); };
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

/** 카메라 드래그(회전) · 두 손가락 핀치(줌) 레이어 */
function CameraLayer() {
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  return (
    <div
      className="cam-layer"
      onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
      onPointerMove={(e) => {
        const prev = pts.current.get(e.pointerId);
        if (!prev) return;
        pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pts.current.size === 2) {
          const [a, b] = [...pts.current.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch.current) world.zoom(pinch.current / d);
          pinch.current = d;
        } else world.orbit(e.clientX - prev.x, e.clientY - prev.y);
      }}
      onPointerUp={(e) => { pts.current.delete(e.pointerId); pinch.current = 0; }}
      onPointerCancel={(e) => { pts.current.delete(e.pointerId); pinch.current = 0; }}
      onWheel={(e) => world.zoom(1 + e.deltaY * 0.0012)}
    />
  );
}

const ACT_ICON: Record<string, string> = { room: '室', booth: '判', orb: '✦', portal: '門', evidence: '證', merchant: '商', decorate: '飾', roster: '簿', task: '務', afterSoul: '話', guide: '問' };

export function ExploreScreen() {
  const { s, dispatch } = useGame();
  const [near, setNear] = useState<Interactable | null>(null);
  const [dlg, setDlg] = useState<{ lines: Line[]; title?: string; after?: () => void } | null>(null);
  const [panel, setPanel] = useState<'none' | 'rules' | 'notebook' | 'shop' | 'decorate' | 'records' | 'interview' | 'lab' | 'faq'>('none');
  const [fade, setFade] = useState(false);
  const [retrial, setRetrial] = useState<string | null>(null);
  const day = DAYS[s.day];
  const remaining = s.daySouls.slice(s.idx);
  const orbs = ORBS[s.day].filter((o) => !s.orbsTaken.includes(o.id));
  const dayEvidence = EVIDENCE.filter((e) => e.day === s.day);
  const evLeft = dayEvidence.filter((e) => !s.evidence.includes(e.id));

  // 3D 무대 연결
  useEffect(() => {
    world.onNearest = (it) => setNear(it);
    world.onCoin = (id) => { sfx.coin(); dispatch({ type: 'COIN', id, value: 10 }); };
    return () => { world.onNearest = undefined; world.onCoin = undefined; world.setMoveInput(0, 0); };
  }, [dispatch]);
  useEffect(() => { world.setMap(s.map); }, []);
  useEffect(() => {
    world.setQueue(remaining.map((soul, i) => ({ id: soul.id, look: soul.look, seed: s.idx + i + s.day * 7 })));
    world.setMap(world.mapId);
  }, [s.idx, s.day, s.daySouls]);
  useEffect(() => { world.setOrbs(orbs.map((o) => ({ id: o.id, x: o.x, z: o.z, color: ORB_COLOR[o.kind] }))); }, [s.orbsTaken.length, s.day]);
  useEffect(() => { world.setCoins(COINS[s.day].map(([x, z], i) => ({ id: `c${s.day}-${i}`, x, z })).filter((c) => !s.coinsTaken.includes(c.id))); }, [s.day]);
  useEffect(() => { world.setEvidence(evLeft.map((e) => ({ id: e.id, x: e.x, z: e.z }))); }, [s.evidence.length, s.day]);
  useEffect(() => { world.syncDecor(s.placements); }, [s.placements]);
  // 판결받은 망자들 → 사후세계 주민
  useEffect(() => {
    const souls = allSouls();
    world.setAfterlife(Object.entries(s.verdicts).flatMap(([id, v], i) => {
      const soul = souls.find((k) => k.id === id);
      if (!soul) return [];
      const fair = v.outcome === 'correct' || v.outcome === 'mercy' || v.outcome === 'retried';
      return [{ id, look: soul.look, place: placeOf(v.verdict), seed: 70 + i, upset: !fair }];
    }));
  }, [s.verdicts]);
  useEffect(() => {
    world.setTasks((Object.keys(TASKS) as AfterMap[]).filter((m) => !s.tasksDone.includes(`${s.day}:${m}`)).map((m) => ({ id: 'task-' + m, place: m, x: TASKS[m].x, z: TASKS[m].z })));
  }, [s.tasksDone.length, s.day]);

  const goMap = (id: string) => {
    const pt = world.portalTarget(id);
    if (!pt) return;
    if (id === 'to-iseung' || id === 'to-jeo-1') {
      // 마법 관문: 실제 3D 변신 연출 후 맵 전환
      sfx.reveal();
      world.portalSequence(id, () => dispatch({ type: 'MOVE_MAP', map: pt.to as MapId }));
      return;
    }
    sfx.page();
    setFade(true);
    setTimeout(() => {
      world.setMap(pt.to, pt.spawn);
      dispatch({ type: 'MOVE_MAP', map: pt.to as MapId });
      setTimeout(() => setFade(false), 120);
    }, 380);
  };

  // 첫 방문 안내: 저승 마당(염라대왕·깨비 앞으로) / 구름당(할멈 앞으로)
  const guiding = useRef(false);
  useEffect(() => {
    const key = s.map === 'jeoseung' ? 'jeo' : s.map === 'shop' ? 'shop' : null;
    if (!key || s.seenGuides.includes(key) || guiding.current || !s.seenForms) return;
    const id = setInterval(() => {
      if (world.transition || dlg || panel !== 'none') return;
      clearInterval(id);
      guiding.current = true;
      const [x, z, h] = key === 'jeo' ? [-5.4, -1.3, -Math.PI / 2 - 0.35] : [0.9, -0.9, Math.PI + 0.3];
      world.autoWalk(x, z, h, () => {
        // 대화하는 동안은 상대와 나를 함께 담는 연출 카메라
        if (key === 'jeo') world.setCine([-3.2, 2.1, -2.6], [-7.0, 1.55, -2.2]);
        else world.setCine([-1.9, 1.9, 1.4], [0.2, 1.25, -2.4]);
        setDlg({
          lines: key === 'jeo' ? JEO_INTRO : SHOP_INTRO,
          after: () => {
            world.setCine(null);
            guiding.current = false;
            dispatch({ type: 'SEEN_GUIDE', key });
            if (key === 'shop') dispatch({ type: 'GIFT_ITEM', item: 'redlantern', text: '환영 선물: 붉은 전통 등불을 받았다! 공정당에 들어가면 생기는 “꾸미기” 버튼으로 놓아 보자.' });
          },
        });
      });
    }, 300);
    return () => clearInterval(id);
  }, [s.map, s.seenGuides.length, s.seenForms]);

  const interact = () => {
    if (!near || dlg || panel !== 'none') return;
    sfx.click();
    switch (near.kind) {
      case 'portal':
        goMap(near.id);
        return;
      case 'booth':
        if (remaining.length === 0) return;
        sfx.page();
        dispatch({ type: 'SIT' });
        return;
      case 'decorate':
        setPanel('decorate');
        return;
      case 'room': {
        if (near.id === 'archive') setPanel('records');
        else if (near.id === 'interrogation') setPanel('interview');
        else if (near.id === 'evidence') setPanel('lab');
        else if (near.id === 'lounge') setDlg({ lines: [{ who: 'staff', text: '심판관님, 국화차 한 잔 하세요. 마음이 차분해지면 판결도 빨라져요!' }], after: () => dispatch({ type: 'REST' }) });
        else if (near.id === 'yeomra') setDlg({ lines: [{ who: 'yeomra', text: s.dayJudged > 0 ? `오늘 ${s.dayJudged}건 중 ${s.dayCorrect}건이 공정했군. 크흠, 결재해 주지.` : '보고할 판결이 아직 없지 않나? 일부터 하게.' }], after: () => dispatch({ type: 'REPORT' }) });
        else if (near.id === 'waiting') setDlg({ lines: [{ who: 'ghost', text: ['대기실 소문: 오늘 온 망자 중에 봉투를 품은 사람이 있대요… 아, 아직 30일차는 아니구나.', '대기실 소문: 붉은 얼룩 카드 망자는 이승 마을에 흔적을 많이 남긴대요.', '대기실 소문: 얼룩 카드 회장님이 고아원 얘기만 나오면 헛기침을 한대요!', '대기실 소문: 오늘은 아는 얼굴이 올 거래요. 심판관님 표정이 궁금해요.', '대기실 소문: …오늘 대기 명단 맨 끝에 심판관님 이름이 있던데요?'][s.day] }] });
        return;
      }
      case 'merchant': {
        const owned = Object.values(s.inventory).reduce((a, b) => a + b, 0) + s.placements.length;
        setDlg({ lines: MERCHANT_LINES(s.day, owned), after: () => setPanel('shop') });
        return;
      }
      case 'roster': {
        const lines: Line[] = remaining.length
          ? [{ who: 'staff', text: `오늘 접수된 망자는 ${remaining.length}명이에요: ${remaining.map((r) => r.name).join(', ')}.` }, { who: 'staff', text: '심판은 왼쪽 안쪽 "공정당" 재판장의 판결석에서 해요. 이승 조사가 남았으면 관문으로 내려가 보세요!' }]
          : [{ who: 'staff', text: '오늘 접수는 끝났어요! 상점이나 재판장 꾸미기를 해 보세요.' }];
        setDlg({ lines });
        return;
      }
      case 'evidence': {
        const ev = EVIDENCE.find((e) => e.id === near.id);
        if (!ev) return;
        sfx.reveal();
        setDlg({ title: `證 ${ev.name}`, lines: ev.find, after: () => dispatch({ type: 'COLLECT', id: ev.id }) });
        return;
      }
      case 'afterSoul': {
        const soul = allSouls().find((k) => k.id === near.id);
        const rec = s.verdicts[near.id];
        if (!soul || !rec) return;
        const fair = rec.outcome === 'correct' || rec.outcome === 'mercy' || rec.outcome === 'retried';
        const answer = correctVerdict(soul, rec.day).verdict;
        if (fair) {
          const text = rec.outcome === 'mercy' ? AFTER_MERCY[near.id] ?? AFTER_OK[near.id] : rec.outcome === 'retried' ? `재심 덕분에 제자리를 찾았어요. ${AFTER_OK[near.id] ?? ''}` : AFTER_OK[near.id];
          setDlg({ lines: [{ who: near.id, text: text ?? soul.words }] });
        } else {
          setDlg({ lines: afterWrongLines(soul, rec.verdict, answer), after: () => setRetrial(near.id) });
        }
        world.afterTalk(near.id, 2200);
        return;
      }
      case 'task': {
        const m = near.id.replace('task-', '') as AfterMap;
        setDlg({ title: `務 ${TASKS[m].name}`, lines: TASKS[m].lines, after: () => dispatch({ type: 'TASK', place: m }) });
        return;
      }
      case 'guide': {
        const m = near.id.replace('guide-', '') as AfterMap;
        setDlg({ lines: GUIDE_LINES[m] });
        return;
      }
      case 'living': {
        const n = LIVING.find((k) => k.id === near.id);
        if (n) setDlg({ lines: n.lines(s.day) });
        return;
      }
      case 'orb': {
        const o = ORBS[s.day].find((k) => k.id === near.id);
        if (!o) return;
        sfx.reveal();
        setDlg({
          title: `✦ ${o.title}`,
          lines: o.lines,
          after: () => {
            dispatch({ type: 'PICK_ORB', id: o.id, revealSoul: o.kind === 'reveal' ? o.soulId : undefined });
            if (o.kind === 'reveal') dispatch({ type: 'TOAST', text: '진실을 알아냈다! 재판장에서 이 망자의 진짜 기록이 보입니다.' });
          },
        });
        return;
      }
      case 'soul': {
        const soul = s.daySouls.find((k) => k.id === near.id);
        const lines: Line[] = soul?.self ? [{ who: 'me', text: '…줄 맨 앞에 서 있는 건, 나잖아.' }, { who: 'me', text: '창백한 얼굴. 넥타이도 못 푼 채로. 정말 열심히도 살았네.' }] : LOBBY[near.id] ?? (soul ? [{ who: soul.id, text: soul.words }] : []);
        setDlg({ lines });
        return;
      }
      case 'staff':
        setPanel('faq');
        return;
      default: {
        const who = near.kind as 'yeomra' | 'staff' | 'ghost';
        setDlg({ lines: NPC_TALK[who]?.[s.day] ?? NPC_TALK[who]?.[0] ?? [] });
      }
    }
  };
  const interactRef = useRef(interact);
  interactRef.current = interact;

  // 키보드 (WASD / 방향키 / E·Space / J 수첩)
  useEffect(() => {
    const keys = new Set<string>();
    const sync = () => {
      const x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      const y = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      world.setMoveInput(x, y);
    };
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); sync(); e.preventDefault(); }
      if ((k === 'e' || k === 'enter') && !e.repeat) { e.preventDefault(); interactRef.current(); }
      if (k === ' ' && !e.repeat) { e.preventDefault(); world.jump(); }
      if (k === 'shift') world.setRun(true);
      if (k === 'j' && !e.repeat) setPanel((p) => (p === 'notebook' ? 'none' : 'notebook'));
      if (k === 'escape') setPanel('none');
    };
    const up = (e: KeyboardEvent) => { keys.delete(e.key.toLowerCase()); if (e.key === 'Shift') world.setRun(false); sync(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  let objective = '';
  if (remaining.length === 0) objective = '오늘 손님을 모두 심판했다. 상점·꾸미기 후 염라대왕께 보고하자.';
  else if (s.map === 'iseung') objective = evLeft.length > 0 ? `이승 조사: 망자들의 흔적을 찾자 (남은 단서 ${evLeft.length}개)` : '조사 완료! 마을 서쪽 끝 저승 관문으로 돌아가자.';
  else if (s.map === 'jeoseung') objective = day.self && orbs.length > 0 ? `흩어진 내 기억을 찾자 (남은 구슬 ${orbs.length}개)` : evLeft.length > 0 ? `관문으로 이승에 내려가 조사하거나, 공정당(재판장)에서 심판하자 · 손님 ${remaining.length}명` : `공정당(재판장) 판결석에서 심판하자 · 남은 손님 ${remaining.length}명`;
  else if (s.map === 'heaven' || s.map === 'reborn' || s.map === 'hell') {
    const here = Object.values(s.verdicts).filter((v) => placeOf(v.verdict) === s.map).length;
    const upset = Object.entries(s.verdicts).filter(([, v]) => placeOf(v.verdict) === s.map && !['correct', 'mercy', 'retried'].includes(v.outcome)).length;
    objective = `${here === 0 ? '아직 이곳에 보낸 영혼이 없다.' : `내가 보낸 영혼 ${here}명`}${upset ? ` · 억울한 영혼 ${upset}명(재심 가능)` : ''}${s.tasksDone.includes(`${s.day}:${s.map}`) ? '' : ' · 오늘의 운영 과제가 있다'}`;
  }
  else if (s.map === 'office') objective = '관청 본관: 기록 보관소·심문실·증거 조사실에서 재판을 준비하자. 휴게실에서 쉬면 다음 재판 시간이 늘어난다.';
  else if (s.map === 'court') objective = `판결석에 앉아 심판을 시작하자 · 남은 손님 ${remaining.length}명`;
  else objective = '구름으로 재판장을 꾸밀 물건을 사 보자.';

  // 구름당 선물 후 꾸미기 연습 안내
  if (s.seenGuides.includes('shop') && !s.seenGuides.includes('deco') && ['shop', 'jeoseung', 'court'].includes(s.map)) {
    objective = s.map === 'court' ? '연습: 오른쪽 아래에 생긴 "꾸미기" 버튼을 눌러 선물받은 등불을 놓아 보자' : '연습: 공정당(마당 왼쪽 안쪽 재판장)에 들어가 "꾸미기" 버튼으로 등불을 놓아 보자';
  }

  if (panel === 'decorate') return <DecorateMode onClose={() => setPanel('none')} />;

  return (
    <div className="explore">
      <div className="hud">
        <div className="hud-day">
          <b>{day.label}</b>
          <span>{MAP_NAME[s.map]}</span>
        </div>
        <div className="hud-coins">
          <i className="cloud-ico" aria-hidden="true" />
          <b>{s.coins.toLocaleString()}</b>
          <span>구름</span>
        </div>
      </div>
      <div className="objective">
        <span className="obj-mark">目標</span>
        <p>{objective}</p>
        <small>
          증거 {s.evidence.filter((id) => dayEvidence.some((e) => e.id === id)).length}/{dayEvidence.length}
          {orbs.length > 0 && <> · ✦ 기억 구슬 {orbs.length}</>} · 손님 {remaining.length}
        </small>
      </div>
      <CameraLayer />
      <div className="cam-hint">좌우: 방향 전환 · 드래그: 둘러보기 · 휠/핀치: 줌{s.timeBuff ? ` · 다음 재판 +${s.timeBuff}초` : ''}</div>
      <div className="explore-controls">
        <Joystick />
        <div className="explore-right">
          <div className="mini-row">
            <Btn kind="wood" className="rules-mini" onClick={() => setPanel('notebook')}>수첩</Btn>
            {s.map === 'court' && <Btn kind="wood" className="rules-mini deco-btn" onClick={() => setPanel('decorate')}>꾸미기</Btn>}
            <Btn kind="wood" className="rules-mini" onClick={() => setPanel('rules')}>규칙서</Btn>
          </div>
          <div className="act-row">
          <button type="button" className="jump-btn" onPointerDown={(e) => { e.preventDefault(); world.jump(); }} aria-label="점프">躍<small>점프</small></button>
          <button
            type="button"
            className={`act ${near ? 'ready' : ''} ${near ? `k-${near.kind}` : ''}`}
            disabled={!near || (near.kind === 'booth' && remaining.length === 0)}
            onClick={interact}
          >
            <span className="act-icon">{near ? ACT_ICON[near.kind] ?? '話' : '·'}</span>
            <span className="act-label">{near ? (near.kind === 'booth' && remaining.length === 0 ? '손님 없음' : near.label) : '가까이 가기'}</span>
          </button>
          </div>
        </div>
      </div>
      {dlg && <DialogueBox lines={dlg.lines} title={dlg.title} onDone={() => { const a = dlg.after; setDlg(null); a?.(); }} />}
      {panel === 'rules' && <RulesSheet onClose={() => setPanel('none')} />}
      {panel === 'notebook' && <NotebookSheet onClose={() => setPanel('none')} />}
      {panel === 'shop' && <ShopSheet onClose={() => setPanel('none')} />}
      {panel === 'faq' && <FaqSheet onClose={() => setPanel('none')} />}
      {panel === 'records' && <RecordsSheet onClose={() => setPanel('none')} />}
      {panel === 'interview' && <InterviewSheet onClose={() => setPanel('none')} />}
      {panel === 'lab' && <EvidenceLabSheet onClose={() => setPanel('none')} />}
      {fade && <div className="map-fade" />}
      {!s.seenForms && !dlg && panel === 'none' && <FormGuideSheet onClose={() => dispatch({ type: 'SEEN_FORMS' })} />}
      {retrial && <RetrialSheet soulId={retrial} onClose={() => setRetrial(null)} />}
    </div>
  );
}
