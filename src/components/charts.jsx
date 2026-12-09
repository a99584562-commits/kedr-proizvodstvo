import { useState } from 'react';
import { scaleLinear, scaleBand } from 'd3-scale';
import { GripVertical } from 'lucide-react';
import { useTip, useWidth, cx } from './ui.jsx';
import { TODAY, HOL, isWork, dn, wdc } from '../lib/engine.js';
import { fd, fdw, fh, nf, rub } from '../lib/format.js';
import { PEOPLE, STAGE_NAME } from '../data/seed.js';

const C = { plan: '#2a78d6', done: '#c9c7bf', grid: '#ebe9e3', axis: '#cfcdc5', muted: '#8f8e88', ink: '#1f1f1e', ink2: '#575753', crit: '#d03b3b', orange: '#e2702c' };
const niceTicks = (max, n = 4) => scaleLinear().domain([0, max]).nice(n).ticks(n);

// Шкала дней: заголовок с понедельниками, «сегодня» и праздниками
export function DayHeader({ span, lw }) {
  const X = (n) => `${(n / span) * 100}%`;
  const mondays = [];
  for (let d = 0; d < span; d += 7) mondays.push(d);
  const h0 = dn('2026-12-31');
  return (
    <div className="grid" style={{ gridTemplateColumns: `${lw}px minmax(0,1fr)` }}>
      <div />
      <div className="relative h-9 text-[11.5px]">
        {mondays.map((d) => <span key={d} className="absolute top-0 pl-1 text-ink-400 border-l border-ink-200 h-4 leading-4" style={{ left: X(d) }}>{fd(d)}</span>)}
        <span className="absolute top-[18px] pl-1.5 font-semibold text-ink-900 border-l-2 border-ink-900 h-4 leading-4" style={{ left: X(TODAY) }}>сегодня</span>
        {h0 < span && <span className="absolute top-[18px] pl-1.5 text-ink-500 border-l border-ink-300 h-4 leading-4" style={{ left: X(h0) }}>каникулы</span>}
      </div>
    </div>
  );
}

export function DayOverlay({ span, lw, wc }) {
  const X = (n) => `${(n / span) * 100}%`;
  const cells = [];
  for (let d = 0; d < span; d++) if (!isWork(d, wc)) cells.push(d);
  return (
    <div className="pointer-events-none absolute top-0 bottom-0 right-0" style={{ left: lw }}>
      {cells.map((d) => <i key={d} className={cx('absolute top-0 bottom-0', HOL.has(d) ? 'hatch-off' : 'bg-ink-900/[0.03]')} style={{ left: X(d), width: `${100 / span}%` }} />)}
      <i className="absolute top-0 bottom-0 w-[2px] bg-ink-900/70" style={{ left: X(TODAY) }} />
    </div>
  );
}

// ——— Карта сроков: очередь цеха с этапами, ожиданиями и сроком по договору ———
export function QueueMap({ rows, span = 56, W, onOpen, onReorder, lw = 290 }) {
  const tip = useTip();
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const X = (n) => (n / span) * 100;
  const bar = (o, a, b, cls, content, style = {}, key) => {
    if (a == null || b < a || b < 0 || a > span - 1) return null;
    const A = Math.max(a, 0), B = Math.min(b, span - 1);
    return <span key={key} className={cx('absolute', cls)} style={{ left: `${X(A)}%`, width: `${((B - A + 1) / span) * 100}%`, ...style }}
      onMouseMove={(e) => tip.show(e, content)} onMouseLeave={tip.hide} onClick={(e) => { e.stopPropagation(); onOpen?.(o.id); }} />;
  };
  return (
    <div ref={tip.ref} className="relative">
      <div className="overflow-x-auto scroll-thin">
        <div style={{ minWidth: lw + span * 11 }}>
          <DayHeader span={span} lw={lw} />
          <div className="relative">
            <DayOverlay span={span} lw={lw} />
            {rows.map((o, ri) => {
              const els = [];
              if (o.slack < 0) els.push(bar(o, o.dln + 1, o.ship, 'top-[7px] bottom-[7px] rounded-md bg-crit-500/15', <div><div className="font-semibold text-crit-700">Опоздание {-o.slack} раб. дн.</div><div className="text-ink-500">Срок {fdw(o.dln)}, прогноз отгрузки {fdw(o.ship)}</div></div>, {}, 'late'));
              o.st.forEach((s, i) => {
                const w = W[s.w];
                if (s.done) { els.push(bar(o, s.s, s.e, 'top-1/2 h-3 -mt-1.5 rounded-full', <div><div className="font-semibold">{w.name}</div><div className="text-ink-500">Сделано · {fd(s.s)}–{fd(s.e)}</div></div>, { background: C.done }, `d${i}`)); return; }
                if (s.queue) els.push(bar(o, s.qFrom, s.s - 1, 'top-1/2 h-0 border-t-2 border-dotted border-ink-300', <div><div className="font-semibold">{w.name}: ждёт участок</div><div className="text-ink-500">{wdc(s.qFrom, s.s - 1, w)} раб. дн. — участок занят заказами выше в очереди</div></div>, {}, `q${i}`));
                if (s.matWait) els.push(bar(o, s.matWait.from, s.matWait.to - 1, 'top-1/2 h-3 -mt-1.5 rounded-[4px] hatch-warn', <div><div className="font-semibold text-warn-700">{w.name}: ждёт материал</div><div className="text-ink-600">{s.matWait.mats.map((m) => `${m.n}${m.st === 'need' ? ' — не заказан' : ` — поставка ${fd(dn(m.eta))}`}`).join('; ')}</div></div>, {}, `m${i}`));
                if (s.cur && o.cs < s.s) els.push(bar(o, o.cs, Math.min(TODAY - 1, s.s - 1), 'top-1/2 h-3 -mt-1.5 rounded-full', <div><div className="font-semibold">{w.name}</div><div className="text-ink-500">Начато {fd(o.cs)}, сделано {Math.round(s.p * 100)}%</div></div>, { background: C.done }, `c${i}`));
                els.push(bar(o, s.s, s.e, cx('top-1/2 h-3 -mt-1.5 rounded-full cursor-pointer', s.cur && 'stripe-cur'), <div><div className="font-semibold">{w.name}{s.cur ? ' · в работе' : ''}</div><div className="text-ink-500">{fd(s.s)}{s.e > s.s ? `–${fd(s.e)}` : ''} · {fh(s.h)}{s.cur ? ' осталось' : ''}</div><div className="text-ink-500">Мастер {PEOPLE[w.master].name}</div></div>, s.cur ? {} : { background: C.plan }, `s${i}`));
                if (w.lag) els.push(bar(o, s.e + 1, s.e + w.lag, 'top-1/2 h-3 -mt-1.5 rounded-r-full bg-info-100', <div><div className="font-semibold">Сушка после покраски</div><div className="text-ink-500">{w.lag} дня</div></div>, {}, `y${i}`));
              });
              return (
                <div key={o.id}
                  className={cx('relative grid cursor-pointer', ri % 2 ? 'bg-ink-900/[0.018]' : '', over === o.id && 'shadow-[inset_0_2px_0_#bf6533]')}
                  style={{ gridTemplateColumns: `${lw}px minmax(0,1fr)` }}
                  draggable={!!onReorder}
                  onDragStart={(e) => { setDrag(o.id); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', o.id); } catch { /* */ } }}
                  onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(o.id); } }}
                  onDragEnd={() => { setDrag(null); setOver(null); }}
                  onDrop={(e) => { e.preventDefault(); if (drag && drag !== o.id) onReorder(drag, o.id); setDrag(null); setOver(null); }}
                  onClick={() => onOpen?.(o.id)}>
                  <div className="flex items-center gap-2 py-1.5 pr-3 min-w-0">
                    {onReorder && <GripVertical size={15} className="shrink-0 text-ink-300 cursor-grab" />}
                    <span className="num w-5 shrink-0 text-right text-[12px] text-ink-400">{o.qpos}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink-900">{o.id} · {o.cl}</span>
                      <span className="block truncate text-[11.5px] text-ink-500">{o.it}</span>
                    </span>
                    <span className={cx('num shrink-0 text-[12px] font-semibold', o.state === 'late' ? 'text-crit-600' : o.state === 'tight' ? 'text-warn-600' : 'text-good-600')}>{o.state === 'late' ? `−${-o.slack}` : `+${o.slack}`}</span>
                  </div>
                  <div className="relative h-10">
                    {els}
                    {o.dln >= 0 && o.dln < span && (
                      <span className="absolute top-[5px] bottom-[5px] w-[2px]" style={{ left: `calc(${X(o.dln + 1)}% - 1px)`, background: o.slack < 0 ? C.crit : C.ink }}
                        onMouseMove={(e) => tip.show(e, <div><div className="font-semibold">Срок по договору</div><div className="text-ink-500">{fdw(o.dln)}</div></div>)} onMouseLeave={tip.hide}>
                        <span className="absolute top-0 left-[2px] border-y-[4px] border-y-transparent border-l-[8px]" style={{ borderLeftColor: o.slack < 0 ? C.crit : C.ink }} />
                      </span>
                    )}
                    {o.ship >= span && <span className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md bg-white px-1.5 text-[11.5px] font-semibold text-crit-600 ring-1 ring-crit-500/20">→ {fd(o.ship)}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-ink-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full" style={{ background: C.done }} />сделано</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full stripe-cur" />в работе</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full" style={{ background: C.plan }} />план по участку</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded-full bg-info-100" />сушка</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded hatch-warn" />ждёт материал</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-6 border-t-2 border-dotted border-ink-300" />ждёт участок</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-[2px] bg-ink-900" />срок по договору</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded bg-crit-500/15" />опоздание</span>
      </div>
      {tip.node}
    </div>
  );
}

// ——— Загрузка участка по дням ———
export function LoadHeat({ wcs, load, jobs, span = 28, lw = 230, renderLeft }) {
  const tip = useTip();
  const X = (n) => `${(n / span) * 100}%`;
  return (
    <div ref={tip.ref} className="relative">
      <div className="overflow-x-auto scroll-thin">
        <div style={{ minWidth: lw + span * 16 }}>
          <DayHeader span={span} lw={lw} />
          <div className="relative">
            <i className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-ink-900/70 z-10" style={{ left: `calc(${lw}px + (100% - ${lw}px) * ${TODAY / span})` }} />
            {wcs.map((w, ri) => {
              const cells = [];
              for (let d = 0; d < span; d++) {
                if (!isWork(d, w)) { cells.push(<i key={d} className="absolute top-2 bottom-2 rounded-[3px] hatch-off" style={{ left: X(d), width: `calc(${100 / span}% - 2px)` }} />); continue; }
                if (d < TODAY) continue;
                const l = load[w.id][d] || 0, u = l / w.cap, js = jobs[w.id][d] || [];
                cells.push(<i key={d} className="absolute top-2 bottom-2 rounded-[3px] cursor-default"
                  style={{ left: X(d), width: `calc(${100 / span}% - 2px)`, background: l ? `color-mix(in oklab, #2a78d6 ${Math.round(14 + 86 * u)}%, #ffffff)` : '#f1efea' }}
                  onMouseMove={(e) => tip.show(e, <div><div className="font-semibold">{w.s} · {fdw(d)}</div><div className="text-ink-500">{fh(l)} из {w.cap} ч ({Math.round(u * 100)}%)</div>{js.length > 0 && <div className="mt-1 text-ink-700">{js.map((j) => `${j.o} — ${fh(j.h)}`).join(', ')}</div>}</div>)}
                  onMouseLeave={tip.hide} />);
              }
              return (
                <div key={w.id} className={cx('relative grid', ri % 2 ? 'bg-ink-900/[0.018]' : '')} style={{ gridTemplateColumns: `${lw}px minmax(0,1fr)` }}>
                  <div className="py-2 pr-3 min-w-0">{renderLeft(w)}</div>
                  <div className="relative h-[58px]">{cells}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-ink-600">
        <span className="inline-flex items-center gap-2">загрузка <span className="h-2.5 w-28 rounded-full" style={{ background: 'linear-gradient(90deg, color-mix(in oklab,#2a78d6 14%,#fff), #2a78d6)' }} /> 100%</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-6 rounded hatch-off ring-1 ring-ink-200" />выходной или праздник</span>
      </div>
      {tip.node}
    </div>
  );
}

// ——— Продажи и отгрузки по месяцам (две линии, одна шкала) ———
export function SalesShipLine({ rows, H = 260 }) {
  const [ref, width] = useWidth();
  const tip = useTip();
  const [hover, setHover] = useState(null);
  const narrow = width < 560;
  const m = { t: 14, r: narrow ? 12 : 104, b: 26, l: 56 };
  const iw = Math.max(0, width - m.l - m.r), ih = H - m.t - m.b;
  const max = Math.max(1, ...rows.flatMap((r) => [r.sales, r.ship]));
  const ticks = niceTicks(max);
  const y = scaleLinear().domain([0, ticks[ticks.length - 1]]).range([ih, 0]);
  const x = (i) => (rows.length > 1 ? (i * iw) / (rows.length - 1) : iw / 2);
  const path = (f) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r[f]).toFixed(1)}`).join('');
  const L = rows.length - 1;
  const ends = [['sales', 'Продажи', C.plan], ['ship', 'Отгрузки', C.orange]].map(([f, n, c]) => ({ f, n, c, y: y(rows[L]?.[f] || 0), v: rows[L]?.[f] || 0 })).sort((a, b) => a.y - b.y);
  if (ends.length === 2 && ends[1].y - ends[0].y < 32) { const mid = (ends[0].y + ends[1].y) / 2; ends[0].y = mid - 16; ends[1].y = mid + 16; }
  const every = rows.length > 6 ? (narrow ? 3 : 2) : 1;
  return (
    <div ref={tip.ref} className="relative">
      <div ref={ref} className="w-full">
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label="Продажи и отгрузки по месяцам">
            <g transform={`translate(${m.l},${m.t})`}>
              {ticks.map((t) => (
                <g key={t} transform={`translate(0,${y(t)})`}>
                  <line x1={0} x2={iw} stroke={t === 0 ? C.axis : C.grid} />
                  <text x={-8} dy="0.32em" textAnchor="end" fontSize="11" fill={C.muted} className="num">{t ? `${(t / 1e6).toLocaleString('ru-RU')} млн` : '0'}</text>
                </g>
              ))}
              {rows.map((r, i) => (i % every === 0 || i === L) && <text key={r.lab} x={x(i)} y={ih + 17} textAnchor="middle" fontSize="11" fill={C.ink2}>{r.lab}</text>)}
              {hover != null && <line x1={x(hover)} x2={x(hover)} y1={0} y2={ih} stroke={C.axis} />}
              <path d={path('sales')} fill="none" stroke={C.plan} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              <path d={path('ship')} fill="none" stroke={C.orange} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {L >= 0 && <><circle cx={x(L)} cy={y(rows[L].sales)} r="4.5" fill={C.plan} stroke="#fff" strokeWidth="2" /><circle cx={x(L)} cy={y(rows[L].ship)} r="4.5" fill={C.orange} stroke="#fff" strokeWidth="2" /></>}
              {!narrow && ends.map((e) => <g key={e.f}><text x={iw + 10} y={e.y - 2} fontSize="12" fontWeight="600" fill={C.ink}>{e.n}</text><text x={iw + 10} y={e.y + 13} fontSize="11.5" fill={C.ink2}>{rub(e.v)}</text></g>)}
              {rows.map((r, i) => (
                <rect key={`h${i}`} x={x(i) - (rows.length > 1 ? iw / (rows.length - 1) / 2 : iw / 2)} y={0} width={rows.length > 1 ? iw / (rows.length - 1) : iw} height={ih} fill="transparent"
                  onMouseMove={(e) => { setHover(i); tip.show(e, <div><div className="font-semibold">{r.labFull || r.lab}</div><div className="text-ink-600">Продажи: {rub(r.sales)}</div><div className="text-ink-600">Отгрузки: {rub(r.ship)}</div></div>); }}
                  onMouseLeave={() => { setHover(null); tip.hide(); }} />
              ))}
            </g>
          </svg>
        )}
      </div>
      {tip.node}
    </div>
  );
}

// ——— Выпуск заказов: в срок и с опозданием (столбцы с накоплением) ———
export function OnTimeColumns({ rows, H = 260 }) {
  const [ref, width] = useWidth();
  const tip = useTip();
  const m = { t: 14, r: 6, b: 26, l: 36 };
  const iw = Math.max(0, width - m.l - m.r), ih = H - m.t - m.b;
  const max = Math.max(1, ...rows.map((r) => r.shN));
  const ticks = niceTicks(max);
  const y = scaleLinear().domain([0, ticks[ticks.length - 1]]).range([ih, 0]);
  const x = scaleBand().domain(rows.map((r) => r.lab)).range([0, iw]).paddingInner(0.3).paddingOuter(0.1);
  const bw = Math.min(24, x.bandwidth());
  const every = rows.length > 6 ? (width < 420 ? 3 : 2) : 1;
  const top = (x0, yb, yt, w, round) => { const r = round ? Math.max(0, Math.min(4, yb - yt, w / 2)) : 0; return `M${x0},${yb}V${yt + r}${r ? `Q${x0},${yt} ${x0 + r},${yt}H${x0 + w - r}Q${x0 + w},${yt} ${x0 + w},${yt + r}` : `H${x0 + w}`}V${yb}Z`; };
  return (
    <div ref={tip.ref} className="relative">
      <div ref={ref} className="w-full">
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label="Выпуск заказов в срок и с опозданием">
            <g transform={`translate(${m.l},${m.t})`}>
              {ticks.map((t) => (
                <g key={t} transform={`translate(0,${y(t)})`}>
                  <line x1={0} x2={iw} stroke={t === 0 ? C.axis : C.grid} />
                  <text x={-8} dy="0.32em" textAnchor="end" fontSize="11" fill={C.muted} className="num">{nf(t)}</text>
                </g>
              ))}
              {rows.map((r, i) => {
                const ok = r.shN - r.late, x0 = x(r.lab) + (x.bandwidth() - bw) / 2;
                return (
                  <g key={r.lab}>
                    {ok > 0 && <path d={top(x0, y(0), r.late ? y(ok) + 1 : y(ok), bw, !r.late)} fill={C.plan} />}
                    {r.late > 0 && <path d={top(x0, ok > 0 ? y(ok) - 1 : y(0), y(r.shN), bw, true)} fill={C.crit} />}
                    {(i % every === 0 || i === rows.length - 1) && <text x={x(r.lab) + x.bandwidth() / 2} y={ih + 17} textAnchor="middle" fontSize="11" fill={C.ink2}>{r.lab}</text>}
                    <rect x={x(r.lab) - (x.step() - x.bandwidth()) / 2} y={0} width={x.step()} height={ih} fill="transparent"
                      onMouseMove={(e) => tip.show(e, <div><div className="font-semibold">{r.labFull || r.lab}</div><div className="text-ink-600">Выпущено {nf(r.shN)}: в срок {nf(ok)}, с опозданием {nf(r.late)}</div></div>)} onMouseLeave={tip.hide} />
                  </g>
                );
              })}
            </g>
          </svg>
        )}
      </div>
      {tip.node}
    </div>
  );
}

// Горизонтальные полосы (HTML): причины, воронка
export function HBars({ items, max, shade }) {
  const mx = max || Math.max(1, ...items.map((i) => i.v));
  return (
    <div className="grid gap-x-3 gap-y-2.5 items-center text-[13px]" style={{ gridTemplateColumns: 'minmax(0,13em) minmax(0,1fr) auto' }}>
      {items.map((it, j) => (
        <div key={it.label} className="contents">
          <span className="truncate text-ink-700">{it.label}</span>
          <span className="h-4"><i className="block h-full rounded-r-[4px]" style={{ width: `${(it.v / mx) * 100}%`, background: shade ? shade(j) : C.plan }} /></span>
          <span className="num whitespace-nowrap text-right text-ink-800">{it.text ?? nf(it.v)}</span>
        </div>
      ))}
    </div>
  );
}

export { STAGE_NAME };
