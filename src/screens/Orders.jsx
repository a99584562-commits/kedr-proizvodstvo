import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUp, ArrowDown, CheckCircle2, Search, PanelRightOpen, Clock, CircleDot, Package, Copy, LayoutList, Columns3 } from 'lucide-react';
import { useStore, useActions } from '../store.jsx';
import { useCat, go } from '../App.jsx';
import { TODAY, ROUTE, dn, iso } from '../lib/engine.js';
import { fd, fds, fdw, fh, rub, plural } from '../lib/format.js';
import { reasons, clientMsg, stageState } from '../lib/explain.js';
import { CATS, STAGE_NAME, PEOPLE, MST } from '../data/seed.js';
import { PageHeader, SectionTitle, Segmented, StateBadge, Badge, Avatar, Person, cx, useToast, copyText } from '../components/ui.jsx';
import { HelpButton } from '../help.jsx';

const DOT = { done: 'bg-ink-800 ring-ink-800', cur: 'bg-info-500 ring-info-500/30 ring-4', wait: 'bg-white ring-2 ring-warn-500', queue: 'bg-white ring-2 ring-ink-300', plan: 'bg-white ring-2 ring-ink-200' };
const ST_TXT = { done: 'сделано', cur: 'в работе', wait: 'ждёт материал', queue: 'ждёт участок', plan: 'по плану' };

export function StageDots({ o }) {
  return (
    <div className="flex items-center">
      {o.st.map((s, i) => {
        const k = stageState(s);
        return (
          <div key={s.w} className="flex items-center" title={`${STAGE_NAME[s.w]} — ${ST_TXT[k]}${s.done ? '' : `, ${fd(s.s)}`}`}>
            {i > 0 && <span className={cx('h-[2px] w-4', s.done || s.cur ? 'bg-ink-700' : 'bg-ink-200')} />}
            <span className={cx('h-2.5 w-2.5 rounded-full ring-1', DOT[k])} />
          </div>
        );
      })}
    </div>
  );
}

function Kanban({ rows, W }) {
  const act = useActions();
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  return (
    <div className="overflow-x-auto scroll-thin pb-2">
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${ROUTE.length}, minmax(200px, 1fr))`, minWidth: ROUTE.length * 210 }}>
        {ROUTE.map((k, j) => {
          const items = rows.filter((o) => o.at === k);
          return (
            <div key={k} className={cx('rounded-2xl bg-ink-900/[0.035] p-2 min-h-[420px] transition', over === k && 'ring-2 ring-brand-400/70')}
              onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(k); } }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); if (drag) act.setStage(drag, k); setDrag(null); setOver(null); }}>
              <div className="rounded-xl bg-white px-3 py-2 mb-2 border-t-[3px]" style={{ borderTopColor: `color-mix(in oklab, #2a78d6 ${35 + j * 11}%, #fff)` }}>
                <div className="text-[13.5px] font-semibold text-ink-900 truncate">{STAGE_NAME[k]}</div>
                <div className="text-[12px] text-ink-500">{items.length} · {items.length ? rub(items.reduce((a, o) => a + o.sum, 0)) : '—'}</div>
              </div>
              <div className="space-y-2">
                {items.map((o) => {
                  const wait = o.st.find((s) => !s.done && s.matWait);
                  return (
                    <div key={o.id} draggable onDragStart={() => setDrag(o.id)} onDragEnd={() => { setDrag(null); setOver(null); }}
                      onClick={() => go('orders', o.id)}
                      className={cx('card-solid !rounded-xl p-3 cursor-grab text-[12.5px] hover:shadow-lift transition-shadow', drag === o.id && 'opacity-40')}>
                      <div className="flex items-center justify-between gap-2"><b className="text-[13.5px] text-ink-900">{o.id}</b><StateBadge o={o} short /></div>
                      <div className="mt-1 truncate font-medium text-ink-800">{o.cl}</div>
                      <div className="truncate text-ink-500">{o.it}</div>
                      <div className="mt-1 text-ink-500">срок {fd(o.dln)} · отгр. {fd(o.ship)}</div>
                      {wait && <div className="mt-1 font-medium text-warn-700">Ждёт: {wait.matWait.mats[0].n}</div>}
                      <div className="mt-2 flex items-center justify-between">
                        <Avatar id={W[k].master} size={24} />
                        <span className="text-ink-500">{o.sum ? rub(o.sum) : 'переделка'}</span>
                        <button type="button" className="btn-ghost btn-sm !h-7 !px-2" title="Этап выполнен" onClick={(e) => { e.stopPropagation(); act.complete(o.id); }}><CheckCircle2 size={14} /></button>
                      </div>
                    </div>
                  );
                })}
                {!items.length && <div className="py-6 text-center text-[12.5px] text-ink-400">Нет заказов</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderList() {
  const { orders, W } = useStore();
  const [cat] = useCat();
  const [view, setView] = useState('table');
  const [q, setQ] = useState('');
  const [stage, setStage] = useState('all');
  const rows = useMemo(() => orders.filter((o) => (cat === 'all' || o.cat === cat) && (stage === 'all' || o.at === stage) && (!q || `${o.id} ${o.cl} ${o.it}`.toLowerCase().includes(q.toLowerCase()))), [orders, cat, stage, q]);
  const all = orders.filter((o) => cat === 'all' || o.cat === cat);
  return (
    <div>
      <PageHeader kicker="Смарт-процесс «Производственный заказ»" title="Производственные заказы" help={<HelpButton topic="orders" />}
        sub="Один элемент на заказ: этапы — это стадии, ответственный — мастер текущего участка. Заказ создаётся роботом из сделки, когда клиент внёс предоплату."
        right={<Segmented value={view} onChange={setView} options={[{ value: 'table', label: <span className="inline-flex items-center gap-1.5"><LayoutList size={15} />Список</span> }, { value: 'kanban', label: <span className="inline-flex items-center gap-1.5"><Columns3 size={15} />Канбан</span> }]} />} />
      <div className="card p-5 mb-4 flex flex-wrap items-center gap-3">
        <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input className="input pl-9 w-[260px] max-w-full" placeholder="Заказ, клиент или изделие" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <Segmented size="sm" value={stage} onChange={setStage} options={[{ value: 'all', label: 'Все', count: all.length }, ...ROUTE.map((k) => ({ value: k, label: W[k].s, count: all.filter((o) => o.at === k).length }))]} />
      </div>
      {view === 'kanban' ? (
        <div className="card p-4"><p className="mb-3 text-[13px] text-ink-500">Так заказы выглядят в канбане смарт-процесса. Перетащите карточку на следующую стадию — это то же, что «Отметить выполнение».</p><Kanban rows={rows} W={W} /></div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-ink-50/70 border-b hairline"><tr><th className="th pl-5">№</th><th className="th">Заказ</th><th className="th">Этапы</th><th className="th">Сейчас у</th><th className="th text-right">Срок · прогноз</th><th className="th pr-5">Статус</th></tr></thead>
              <tbody>
                {rows.map((o) => {
                  const cur = o.st.find((s) => s.cur);
                  return (
                    <tr key={o.id} className="border-b hairline last:border-0 hover:bg-white cursor-pointer" onClick={() => go('orders', o.id)}>
                      <td className="td pl-5 num text-ink-500">{o.qpos}</td>
                      <td className="td"><div className="font-medium text-ink-900">{o.id} · {o.cl}</div><div className="text-[12px] text-ink-500">{o.it}</div></td>
                      <td className="td"><StageDots o={o} /><div className="mt-1 text-[12px] text-ink-500">{STAGE_NAME[o.at]}{cur?.matWait ? ' · ждёт материал' : ''}</div></td>
                      <td className="td"><Person id={W[o.at].master} sub={W[o.at].name} /></td>
                      <td className="td text-right"><div className="num text-ink-800">{fd(o.dln)} → <b className={o.state === 'late' ? 'text-crit-600' : 'text-ink-900'}>{fd(o.ship)}</b></div></td>
                      <td className="td pr-5"><StateBadge o={o} short /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderPage({ id }) {
  const { orders, W, log } = useStore();
  const act = useActions();
  const toast = useToast();
  const o = orders.find((x) => x.id === id);
  if (!o) return <div className="card p-10 text-center"><div className="text-ink-700 font-medium">Заказ {id} уже отгружен или не найден</div><button type="button" className="btn-ghost mt-4" onClick={() => go('orders')}>К списку заказов</button></div>;
  const route = ROUTE.filter((k) => o.r[k]);
  const cur = o.st.find((s) => s.cur), ci = route.indexOf(o.at);
  const last = ci === route.length - 1;
  const myLog = log.filter((l) => l.order === o.id).slice(0, 8);
  const why = reasons(o, W);
  const toneCls = { warning: 'bg-warn-500', info: 'bg-info-500', neutral: 'bg-ink-300', good: 'bg-good-500' };
  return (
    <div>
      <PageHeader
        back={<button type="button" onClick={() => go('orders')} className="mb-2 inline-flex items-center gap-1.5 text-[13px] text-ink-500 hover:text-ink-800"><ArrowLeft size={15} /> Производственные заказы</button>}
        kicker={`Сделка №${o.deal} · ${CATS[o.cat]}`}
        title={`${o.id} · ${o.cl}`}
        sub={<>{o.it} · {o.sum ? rub(o.sum) : 'переделка без оплаты'} · менеджер {PEOPLE[o.mgr].name} · договор от {fds(dn(o.signed))}{o.rework && <> · по рекламации <b>{o.rework}</b></>}</>}
        right={<>
          <button type="button" className="btn-ghost" onClick={() => go('deal', o.id)}><PanelRightOpen size={16} /> Вкладка в сделке</button>
          <button type="button" className="btn-ghost" disabled={o.qpos === 1} onClick={() => act.move(o.id, o.qpos - 2)}><ArrowUp size={16} /> Выше</button>
          <button type="button" className="btn-ghost" disabled={o.qpos === orders.length} onClick={() => act.move(o.id, o.qpos)}><ArrowDown size={16} /> Ниже</button>
        </>}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] mb-4">
        <div className="card p-6 flex flex-wrap items-center gap-5">
          <Avatar id={W[o.at].master} size={52} />
          <div className="min-w-[220px] flex-1">
            <div className="label">Сейчас · этап {ci + 1} из {route.length}</div>
            <div className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-ink-900">{STAGE_NAME[o.at]}</div>
            <div className="mt-1 text-[13.5px] text-ink-600">Ответственный {PEOPLE[W[o.at].master].name} · план {fd(cur.s)}{cur.e > cur.s ? `–${fd(cur.e)}` : ''} · осталось {fh(cur.h)}{cur.matWait ? ' · ждёт материал' : ''}</div>
          </div>
          <button type="button" className="btn-primary" onClick={() => act.complete(o.id)}><CheckCircle2 size={17} /> {last ? 'Готов к отгрузке' : 'Отметить выполнение'}</button>
        </div>
        <div className={cx('card p-6 overflow-hidden')}>
          <div className={cx('pointer-events-none absolute inset-0 rounded-[22px] bg-gradient-to-br to-transparent', o.state === 'late' ? 'from-crit-500/12' : o.state === 'tight' ? 'from-warn-500/14' : 'from-good-500/10')} />
          <div className="relative flex items-start justify-between gap-3">
            <div><div className="text-[13px] font-medium text-ink-600">Прогноз отгрузки</div><div className="mt-1 text-[30px] leading-none font-semibold tracking-[-0.02em] text-ink-900">{fdw(o.ship)}</div></div>
            <StateBadge o={o} />
          </div>
          <div className="relative mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-600">
            <label className="inline-flex items-center gap-2">Срок по договору <input type="date" className="input h-8 text-[13px]" value={o.dl} onChange={(e) => e.target.value && act.setDeadline(o.id, e.target.value)} /></label>
            <span>{o.state === 'late' ? `опоздание ${-o.slack} раб. дн.` : `запас ${o.slack} раб. дн.`} · {o.qpos}-й в очереди</span>
          </div>
        </div>
      </div>

      <div className="card p-5 mb-4 overflow-x-auto scroll-thin">
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${o.st.length}, minmax(130px, 1fr))`, minWidth: o.st.length * 136 }}>
          {o.st.map((s, i) => {
            const k = stageState(s), w = W[s.w];
            return (
              <div key={s.w} className={cx('rounded-2xl p-3', s.cur && 'bg-brand-50 ring-1 ring-brand-500/20')}>
                <div className="flex items-center gap-1.5 text-[11.5px] font-medium uppercase tracking-[0.04em] text-ink-500"><span className={cx('h-2 w-2 rounded-full', k === 'done' ? 'bg-good-500' : k === 'cur' ? 'bg-info-500' : k === 'wait' ? 'bg-warn-500' : 'bg-ink-300')} />Этап {i + 1}</div>
                <div className="mt-1 text-[14px] font-semibold text-ink-900">{w.s}</div>
                <div className="mt-2 grid grid-cols-[auto_1fr] gap-x-2 text-[12.5px]">
                  <span className="text-ink-500">план</span><span className="num text-right text-ink-800">{fds(s.s)}{s.e > s.s ? `–${fds(s.e)}` : ''}</span>
                  <span className="text-ink-500">факт</span><span className={cx('num text-right', s.done ? 'text-good-700 font-medium' : 'text-ink-400')}>{s.done ? fds(s.e) : '—'}</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-600"><Avatar id={w.master} size={20} />{PEOPLE[w.master].name}</div>
                <div className={cx('mt-1 text-[12px]', k === 'done' ? 'text-good-700' : k === 'wait' ? 'text-warn-700' : 'text-ink-500')}>{ST_TXT[k]}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="card p-6">
            <SectionTitle title="Почему такой срок" sub="Что сейчас определяет дату отгрузки" />
            <ul className="space-y-2.5">{why.map((r) => <li key={r.text} className="flex gap-3 text-[14px] leading-relaxed text-ink-700"><span className={cx('mt-2 h-2 w-2 shrink-0 rounded-full', toneCls[r.tone])} />{r.text}</li>)}</ul>
          </div>
          <div className="card p-6">
            <SectionTitle title="Материалы" sub="Закупки по этому заказу — смарт-процесс «Закупка»" right={<button type="button" className="btn-ghost btn-sm" onClick={() => go('supply')}><Package size={14} /> Все закупки</button>} />
            <div className="overflow-x-auto scroll-thin">
              <table className="w-full min-w-[560px]">
                <thead><tr className="border-b hairline"><th className="th pl-0">Материал</th><th className="th">Статус</th><th className="th text-right">Поставка</th><th className="th text-right">Нужно к</th><th className="th pr-0"></th></tr></thead>
                <tbody>{o.m.map((m) => (
                  <tr key={m.n} className="border-b hairline last:border-0">
                    <td className="td pl-0"><div className="font-medium text-ink-900">{m.n}</div><div className="text-[12px] text-ink-500">{m.q} · {m.sup} · для этапа «{W[m.f].s}»</div></td>
                    <td className="td">{MST[m.st]}</td>
                    <td className="td text-right num">{m.st === 'stock' ? '—' : m.st === 'need' ? `≈${fd(m.ready - 1)}` : fd(dn(m.eta))}</td>
                    <td className="td text-right num">{m.needBy != null ? fd(m.needBy) : '—'}</td>
                    <td className="td pr-0 text-right">{m.block ? <Badge tone="critical">задерживает</Badge> : m.st === 'need' ? <Badge tone="warning">заказать до {fd(m.orderBy)}</Badge> : <Badge tone="good">успевает</Badge>}</td>
                  </tr>))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="card p-6">
            <SectionTitle title="Сообщение клиенту" sub="Менеджер видит его во вкладке сделки" />
            <p className="rounded-2xl bg-ink-50 p-4 text-[13.5px] leading-relaxed text-ink-700">{clientMsg(o)}</p>
            <button type="button" className="btn-ghost btn-sm mt-3" onClick={async () => toast(await copyText(clientMsg(o)) ? { title: 'Текст скопирован' } : { tone: 'error', title: 'Не получилось скопировать', text: 'Выделите текст и скопируйте вручную.' })}><Copy size={14} /> Скопировать</button>
          </div>
          <div className="card p-6">
            <SectionTitle title="Журнал" sub="Кто и когда отмечал этапы" />
            <div className="space-y-3">
              {myLog.map((l, i) => (
                <div key={i} className="flex gap-3">
                  {l.who === 'robot' ? <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-100 text-ink-500"><CircleDot size={13} /></span> : <Avatar id={l.who} size={24} />}
                  <div className="min-w-0"><div className="text-[13.5px] text-ink-800">{l.text}</div><div className="text-[12px] text-ink-500">{fds(dn(l.ts.slice(0, 10)))}.{l.ts.slice(2, 4)} {l.ts.slice(11)} · {l.who === 'robot' ? 'робот Битрикс24' : PEOPLE[l.who]?.name}</div></div>
                </div>
              ))}
              {!myLog.length && <div className="text-[13px] text-ink-500">Записей пока нет</div>}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[12.5px] text-ink-500"><Clock size={13} /> Факт этапа — день отметки мастера. Отметить задним числом нельзя.</p>
    </div>
  );
}

export default function Orders({ param }) {
  return param ? <OrderPage id={param} /> : <OrderList />;
}
