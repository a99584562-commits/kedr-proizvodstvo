import { useMemo, useState } from 'react';
import { OctagonAlert, AlertTriangle, PackageSearch, CheckCircle2, Search, ArrowDownUp, CalendarCheck2, Lightbulb, ArrowRight } from 'lucide-react';
import { useStore, useActions, useDecisions } from '../store.jsx';
import { useCat, go } from '../App.jsx';
import { TODAY, dn } from '../lib/engine.js';
import { fd, plural, rub } from '../lib/format.js';
import { COMPANY, STAGE_NAME } from '../data/seed.js';
import { StatTile, PageHeader, SectionTitle, Segmented, StateBadge, Person, Badge, cx, STATE_META } from '../components/ui.jsx';
import { QueueMap } from '../components/charts.jsx';
import { HelpButton } from '../help.jsx';

const SORTS = {
  queue: (a, b) => a.qpos - b.qpos,
  urgency: (a, b) => STATE_META[a.state].order - STATE_META[b.state].order || a.slack - b.slack,
  deadline: (a, b) => a.dln - b.dln,
  sum: (a, b) => b.sum - a.sum,
};

export function Decisions({ items, limit = 4 }) {
  const act = useActions();
  const run = (a) => {
    if (a.kind === 'move') act.move(a.id, a.to);
    else if (a.kind === 'need') act.applyNeed(a.id, a.need);
    else if (a.kind === 'both') act.both(a.id, a.need, a.to);
    else if (a.kind === 'go') go(a.to);
  };
  const ic = { critical: [OctagonAlert, 'text-crit-500 bg-crit-50'], warning: [AlertTriangle, 'text-warn-600 bg-warn-50'], good: [CheckCircle2, 'text-good-600 bg-good-50'] };
  return (
    <div className="divide-y divide-ink-900/[0.06]">
      {items.slice(0, limit).map((d) => {
        const [Icon, cls] = ic[d.tone];
        return (
          <div key={d.title} className="flex flex-wrap items-start gap-4 py-3.5 first:pt-0 last:pb-0">
            <span className={cx('mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', cls)}><Icon size={18} /></span>
            <div className="min-w-[240px] flex-1">
              <div className="text-[14.5px] font-semibold text-ink-900">
                {d.order ? <button type="button" className="hover:underline" onClick={() => go('orders', d.order.id)}>{d.title}</button> : d.title}
              </div>
              <div className="mt-0.5 text-[13.5px] leading-relaxed text-ink-600">{d.text}</div>
            </div>
            {d.action && <button type="button" className={d.action.kind === 'go' ? 'btn-ghost btn-sm' : 'btn-dark btn-sm'} onClick={() => run(d.action)}>{d.action.label}{d.action.kind === 'go' && <ArrowRight size={14} />}</button>}
          </div>
        );
      })}
    </div>
  );
}

export default function Deadlines() {
  const { orders, W, st } = useStore();
  const act = useActions();
  const [cat] = useCat();
  const decisions = useDecisions();
  const rows = useMemo(() => orders.filter((o) => cat === 'all' || o.cat === cat), [orders, cat]);
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('queue');
  const [span, setSpan] = useState(56);

  const by = { late: rows.filter((o) => o.state === 'late'), tight: rows.filter((o) => o.state === 'tight'), ok: rows.filter((o) => o.state === 'ok') };
  const waitMat = rows.filter((o) => o.st.some((s) => !s.done && s.matWait));
  const matHold = waitMat.filter((o) => o.state !== 'ok');
  const lateSum = by.late.reduce((a, o) => a + o.sum, 0);
  const beforeNY = rows.filter((o) => o.ship <= dn('2026-12-30')).length;
  const worst = [...by.late].sort((a, b) => a.slack - b.slack)[0];
  const matNames = [...new Set(matHold.flatMap((o) => o.st.filter((s) => !s.done && s.matWait).flatMap((s) => s.matWait.mats.map((m) => m.n.split(' ')[0].toLowerCase()))))].slice(0, 3);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return rows.filter((o) => status === 'all' || o.state === status || (status === 'mat' && o.state !== 'ok' && o.st.some((s) => !s.done && s.matWait)))
      .filter((o) => !qq || `${o.id} ${o.cl} ${o.it}`.toLowerCase().includes(qq)).sort(SORTS[sort]);
  }, [rows, status, q, sort]);

  const reorder = (from, to) => act.move(from, st.orders.findIndex((o) => o.id === to));

  return (
    <div>
      <PageHeader
        kicker={COMPANY.full}
        title="Сроки заказов"
        help={<HelpButton topic="deadlines" />}
        sub="Прогноз отгрузки по каждому заказу — по нормочасам этапов, загрузке участков и поставкам материалов. Пересчитывается при любом изменении: закрыли этап, сдвинулась поставка, поменяли очередь."
        right={<button type="button" className="btn-primary" onClick={() => go('promise')}><CalendarCheck2 size={17} /> Проверить срок для клиента</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatTile tone="critical" icon={OctagonAlert} label="Опаздывают" value={by.late.length} active={status === 'late'} onClick={() => setStatus(status === 'late' ? 'all' : 'late')}
          sub={by.late.length ? <>Заказы на <b className="text-ink-800">{rub(lateSum)}</b>{worst ? <> · больше всех {worst.id}, −{-worst.slack} {plural(worst.slack, 'день', 'дня', 'дней')}</> : null}</> : 'По прогнозу все успевают'} />
        <StatTile tone="warning" icon={AlertTriangle} label="Впритык" value={by.tight.length} active={status === 'tight'} onClick={() => setStatus(status === 'tight' ? 'all' : 'tight')}
          sub="Запас 0–1 рабочий день: любая задержка — и опоздают" />
        <StatTile tone="info" icon={PackageSearch} label="Материал держит срок" value={matHold.length} active={status === 'mat'} onClick={() => setStatus(status === 'mat' ? 'all' : 'mat')}
          sub={matHold.length ? <>Ждут: {matNames.join(', ')}. Ещё {waitMat.length - matHold.length} {plural(waitMat.length - matHold.length, 'заказ ждёт', 'заказа ждут', 'заказов ждут')} поставку с запасом</> : 'Поставки не влияют на сроки'} />
        <StatTile tone="good" icon={CheckCircle2} label="Успевают" value={by.ok.length} active={status === 'ok'} onClick={() => setStatus(status === 'ok' ? 'all' : 'ok')}
          sub={<>До каникул по прогнозу отгрузим <b className="text-ink-800">{beforeNY} {plural(beforeNY, 'заказ', 'заказа', 'заказов')}</b></>} />
      </div>

      <div className="card p-6 mb-6">
        <SectionTitle title={<span className="inline-flex items-center gap-2"><Lightbulb size={18} className="text-brand-600" />Что решить сегодня</span>} sub="Варианты приложение перебрало само. Кнопка применяет решение — сроки пересчитаются, изменения можно отменить." />
        <Decisions items={decisions} />
      </div>

      <div className="card p-6 mb-6">
        <SectionTitle title="Карта сроков" sub="Очередь цеха сверху вниз. Перетащите строку, чтобы поменять очередь; нажмите — откроется заказ."
          right={<Segmented size="sm" value={span} onChange={setSpan} options={[{ value: 28, label: '4 недели' }, { value: 56, label: '8 недель' }, { value: 70, label: '10 недель' }]} />} />
        <QueueMap rows={rows} span={span} W={W} onOpen={(id) => go('orders', id)} onReorder={reorder} />
      </div>

      <div className="card overflow-hidden" id="dl-table">
        <div className="flex flex-wrap items-center gap-3 p-5">
          <label className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input className="input pl-9 w-[260px] max-w-full" placeholder="Заказ, клиент или изделие" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <Segmented value={status} onChange={setStatus} options={[
            { value: 'all', label: 'Все', count: rows.length }, { value: 'late', label: 'Опаздывают', count: by.late.length },
            { value: 'tight', label: 'Впритык', count: by.tight.length }, { value: 'ok', label: 'В срок', count: by.ok.length }]} />
          <div className="flex-1" />
          <label className="flex items-center gap-2 text-[13px] text-ink-500"><ArrowDownUp size={15} />
            <select className="input h-9" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="queue">По очереди</option><option value="urgency">По срочности</option><option value="deadline">По сроку договора</option><option value="sum">По сумме</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[980px]">
            <thead className="bg-ink-50/70 border-y hairline">
              <tr><th className="th pl-5">Статус</th><th className="th">Заказ</th><th className="th">Менеджер</th><th className="th">Этап сейчас</th><th className="th text-right">Срок по договору</th><th className="th text-right">Прогноз отгрузки</th><th className="th text-right">Сумма</th><th className="th text-right pr-5">Место</th></tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const cur = o.st.find((s) => s.cur);
                return (
                  <tr key={o.id} className="border-b hairline last:border-0 hover:bg-white cursor-pointer" onClick={() => go('orders', o.id)}>
                    <td className="td pl-5"><StateBadge o={o} /></td>
                    <td className="td"><div className="font-medium text-ink-900">{o.id} · {o.cl}</div><div className="text-[12px] text-ink-500">{o.it}{o.rework && <Badge tone="brand" icon={false} className="ml-2 h-5">переделка {o.rework}</Badge>}</div></td>
                    <td className="td"><Person id={o.mgr} sub={false} /></td>
                    <td className="td"><div className="text-ink-800">{STAGE_NAME[o.at]}</div><div className="text-[12px] text-ink-500">{cur?.matWait ? 'ждёт материал' : cur?.queue ? 'ждёт участок' : `до ${fd(cur.e)}`}</div></td>
                    <td className="td text-right num">{fd(o.dln)}</td>
                    <td className="td text-right"><div className={cx('num font-semibold', o.state === 'late' ? 'text-crit-600' : 'text-ink-900')}>{fd(o.ship)}</div><div className="text-[12px] text-ink-500">{o.state === 'late' ? `опоздание ${-o.slack} раб. дн.` : `запас ${o.slack} раб. дн.`}</div></td>
                    <td className="td text-right num">{o.sum ? rub(o.sum) : '—'}</td>
                    <td className="td text-right pr-5 num text-ink-500">{o.qpos}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <div className="py-12 text-center text-ink-500">Нет заказов по фильтру</div>}
      </div>
      <p className="mt-4 text-[12.5px] text-ink-500">«Сегодня» в демо — {fd(TODAY)} 2026. Заказы, клиенты и суммы условные.</p>
    </div>
  );
}
