import { useMemo, useState } from 'react';
import { Banknote, Truck, Factory, MessageSquareWarning } from 'lucide-react';
import { useStore } from '../store.jsx';
import { useCat, go } from '../App.jsx';
import { dn } from '../lib/engine.js';
import { fd, nf, rub, plural } from '../lib/format.js';
import { rows as repRows, agg, REASONS } from '../lib/report.js';
import { COMPLAINTS, STAGE_NAME, CATS } from '../data/seed.js';
import { PageHeader, SectionTitle, StatTile, Segmented, Badge } from '../components/ui.jsx';
import { SalesShipLine, OnTimeColumns, HBars } from '../components/charts.jsx';
import { HelpButton } from '../help.jsx';

const pct = (a, b) => (b ? Math.round((a / b - 1) * 100) : null);
function Delta({ v, good = true, unit = '%' }) {
  if (v == null) return null;
  if (v === 0) return <span className="text-ink-500">без изменений к прошлому периоду</span>;
  const up = v > 0, ok = up === good;
  return <span><b className={ok ? 'text-good-700' : 'text-crit-600'}>{up ? '▲ +' : '▼ −'}{Math.abs(v).toLocaleString('ru-RU')}{unit}</b> к прошлому периоду</span>;
}

export default function Analytics() {
  const [cat] = useCat();
  const { st } = useStore();
  const [per, setPer] = useState(12);
  const all = useMemo(() => repRows(cat), [cat]);
  const cur = all.slice(-per), prev = all.slice(-2 * per, -per);
  const A = agg(cur), B = prev.length === per ? agg(prev) : null;
  const ot = A.shN ? Math.round((1 - A.late / A.shN) * 100) : 0, otB = B ? Math.round((1 - B.late / B.shN) * 100) : null;
  const cr = A.shN ? (A.compl / A.shN) * 100 : 0, crB = B ? (B.compl / B.shN) * 100 : null;
  const dS = B ? pct(A.sales, B.sales) : null;
  const reasons = REASONS.map((label, j) => ({ label, v: A.rs[j] })).sort((a, b) => b.v - a.v);
  const funnel = [['Заявки', A.leads], ['Замеры', A.zam], ['Проект и расчёт', A.pr], ['Договоры', A.sig]].map(([label, v], j, arr) => ({ label, v, text: `${nf(v)}${j ? ` · ${Math.round((v / arr[j - 1][1]) * 100)}%` : ''}` }));
  const shades = [100, 80, 62, 48];
  const dec = st.shipped;
  const decOnTime = dec.filter((s) => s.ship <= s.dl).length;

  return (
    <div>
      <PageHeader kicker={cat === 'all' ? 'Все направления' : CATS[cat]} title={dS == null ? 'Аналитика' : `Продажи ${dS >= 0 ? 'выросли' : 'снизились'} на ${Math.abs(dS)}%, в срок выпущено ${ot}% заказов`}
        help={<HelpButton topic="analytics" />}
        sub="Продажи, отгрузки, выпуск и рекламации — в сравнении с таким же прошлым периодом. В Битрикс24 этот дашборд собирается в BI-конструкторе из сделок и смарт-процессов."
        right={<Segmented value={per} onChange={setPer} options={[{ value: 3, label: '3 мес' }, { value: 6, label: '6 мес' }, { value: 12, label: '12 мес' }]} />} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatTile tone="info" icon={Banknote} label="Продажи (договоры)" value={rub(A.sales)} sub={<Delta v={dS} />} />
        <StatTile tone="brand" icon={Truck} label="Отгружено" value={rub(A.ship)} sub={<Delta v={B ? pct(A.ship, B.ship) : null} />} />
        <StatTile tone="good" icon={Factory} label="Выпущено заказов" value={`${nf(A.shN)} · ${ot}% в срок`} sub={<Delta v={otB == null ? null : ot - otB} unit=" п.п." />} />
        <StatTile tone="critical" icon={MessageSquareWarning} label="Рекламации" value={`${nf(A.compl)} · ${cr.toLocaleString('ru-RU', { maximumFractionDigits: 1 })}%`} sub={<Delta v={crB == null ? null : Math.round((cr - crB) * 10) / 10} good={false} unit=" п.п." />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] mb-4">
        <div className="card p-6">
          <SectionTitle title="Продажи и отгрузки по месяцам" sub="Договоры по дате подписания, отгрузки по дате отгрузки"
            right={<div className="flex gap-4 text-[12.5px] text-ink-600"><span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-5 rounded bg-info-500" />Продажи</span><span className="inline-flex items-center gap-1.5"><span className="h-[3px] w-5 rounded" style={{ background: '#e2702c' }} />Отгрузки</span></div>} />
          <SalesShipLine rows={cur} />
        </div>
        <div className="card p-6">
          <SectionTitle title="Выпуск заказов" sub="В срок по договору и с опозданием"
            right={<div className="flex gap-4 text-[12.5px] text-ink-600"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-info-500" />В срок</span><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[3px] bg-crit-500" />С опозданием</span></div>} />
          <OnTimeColumns rows={cur} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2 mb-4">
        <div className="card p-6">
          <SectionTitle title="Рекламации по причинам" sub={`В среднем закрываются за ${A.compl ? Math.round(A.cl / A.compl) : 0} дн.`} />
          <HBars items={reasons} />
        </div>
        <div className="card p-6">
          <SectionTitle title="Воронка продаж за период" sub="Конверсия от предыдущего шага" />
          <HBars items={funnel} shade={(j) => `color-mix(in oklab, #2a78d6 ${shades[j]}%, #ffffff)`} />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card overflow-hidden">
          <div className="p-6 pb-3"><SectionTitle title="Открытые рекламации" sub="Смарт-процесс «Рекламация»: переделка встаёт в общую очередь цеха" /></div>
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[680px]">
              <thead className="bg-ink-50/70 border-y hairline"><tr><th className="th pl-6">Рекламация</th><th className="th">Причина</th><th className="th">Стадия</th><th className="th text-right">Ответить до</th><th className="th pr-6">Переделка</th></tr></thead>
              <tbody>
                {COMPLAINTS.map((c) => (
                  <tr key={c.id} className="border-b hairline last:border-0">
                    <td className="td pl-6"><div className="font-medium text-ink-900">{c.id} · {c.cl}</div><div className="text-[12px] text-ink-500">по заказу {c.order}{c.wc ? ` · участок «${STAGE_NAME[c.wc]}»` : ''}</div></td>
                    <td className="td">{c.reason}</td>
                    <td className="td"><Badge tone={c.state === 'Новая' ? 'warning' : 'neutral'} icon={false}>{c.state}</Badge></td>
                    <td className="td text-right num">{fd(dn(c.due))}</td>
                    <td className="td pr-6">{c.rework ? <button type="button" className="text-[13px] font-medium text-info-600 hover:underline" onClick={() => go('orders', c.rework)}>{c.rework}</button> : <span className="text-ink-400">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card p-6">
          <SectionTitle title="Декабрь: отгружено" sub="Факт текущего месяца из производственных заказов" />
          <div className="text-[30px] font-semibold tracking-[-0.02em] text-ink-900">{rub(dec.reduce((a, s) => a + s.sum, 0))}</div>
          <div className="mt-1 text-[13px] text-ink-500">{dec.length} {plural(dec.length, 'заказ', 'заказа', 'заказов')}, в срок {decOnTime} из {dec.length}</div>
          <div className="mt-3 divide-y divide-ink-900/[0.06]">
            {[...dec].reverse().map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                <span className="min-w-0"><span className="block truncate font-medium text-ink-800">{s.id} · {s.cl}</span><span className="block truncate text-[12px] text-ink-500">{s.it}</span></span>
                <span className="shrink-0 text-right"><span className="block num">{fd(dn(s.ship))}</span>{s.ship <= s.dl ? <span className="text-[12px] text-good-700">в срок</span> : <span className="text-[12px] text-crit-600">с опозданием</span>}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 text-[12.5px] text-ink-500">Помесячные цифры условные, сгенерированы для демонстрации. При внедрении — из сделок и смарт-процессов Битрикс24.</p>
    </div>
  );
}
