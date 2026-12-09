import { useMemo, useState } from 'react';
import { OctagonAlert, ShoppingCart, PackagePlus, Truck, Search } from 'lucide-react';
import { useStore, useActions } from '../store.jsx';
import { useCat, go } from '../App.jsx';
import { TODAY, dn, wdBetween } from '../lib/engine.js';
import { fd, plural } from '../lib/format.js';
import { MST } from '../data/seed.js';
import { PageHeader, SectionTitle, StatTile, Segmented, Badge, Person } from '../components/ui.jsx';
import { HelpButton } from '../help.jsx';

export default function Supply() {
  const { orders, W } = useStore();
  const act = useActions();
  const [cat] = useCat();
  const [f, setF] = useState('all');
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const out = [];
    orders.filter((o) => cat === 'all' || o.cat === cat).forEach((o) => o.m.forEach((m) => out.push({ o, m, s: o.st.find((x) => x.w === m.f) })));
    const rk = (r) => (r.m.block ? 0 : r.m.st === 'need' ? 1 : r.m.st !== 'stock' ? 2 : 3);
    return out.sort((a, b) => rk(a) - rk(b) || (a.m.needBy ?? 999) - (b.m.needBy ?? 999));
  }, [orders, cat]);
  const blk = rows.filter((r) => r.m.block);
  const need = rows.filter((r) => r.m.st === 'need');
  const now = need.filter((r) => r.m.orderBy != null && r.m.orderBy <= TODAY + 1);
  const week = rows.filter((r) => (r.m.st === 'ord' || r.m.st === 'way') && dn(r.m.eta) <= TODAY + 6);
  const list = rows.filter((r) => (f === 'all' || (f === 'block' && r.m.block) || (f === 'need' && r.m.st === 'need') || (f === 'way' && (r.m.st === 'ord' || r.m.st === 'way')) || (f === 'stock' && r.m.st === 'stock'))
    && (!q || `${r.m.n} ${r.m.sup} ${r.o.id} ${r.o.cl}`.toLowerCase().includes(q.toLowerCase())));

  const sups = useMemo(() => {
    const m = {};
    rows.filter((r) => r.m.st !== 'stock').forEach((r) => { const s = (m[r.m.sup] = m[r.m.sup] || { n: r.m.sup, open: 0, block: 0, lead: r.m.lead }); s.open++; if (r.m.block) s.block++; });
    return Object.values(m).sort((a, b) => b.block - a.block || b.open - a.open);
  }, [rows]);

  const verdict = ({ o, m, s }) => {
    if (m.block) return <Badge tone="critical">держит {o.id} на {wdBetween(s.matWait.from - 1, m.ready - 1)} раб. дн.</Badge>;
    if (m.st === 'need') return m.orderBy <= TODAY ? <Badge tone="warning">заказать сегодня</Badge> : <Badge tone="warning">заказать до {fd(m.orderBy)}</Badge>;
    if (m.st === 'stock') return <Badge tone="good">на складе</Badge>;
    if (m.needBy == null) return <Badge tone="neutral" icon={false}>этап пройден</Badge>;
    return <Badge tone="good">успевает, запас {Math.max(0, wdBetween(m.ready - 1, m.needBy))} дн.</Badge>;
  };

  return (
    <div>
      <PageHeader kicker="Смарт-процесс «Закупка»" title="Снабжение" help={<HelpButton topic="supply" />}
        sub="Каждый материал привязан к заказу и к этапу, на который он нужен. «Нужно к» и «заказать до» считаются из плана цеха — снабженец видит, какая поставка держит какой заказ."
        right={<Person id="zakharov" />} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatTile tone="critical" icon={OctagonAlert} label="Задерживают заказы" value={blk.length} active={f === 'block'} onClick={() => setF(f === 'block' ? 'all' : 'block')} sub={blk.length ? <>Из-за них стоят: {[...new Set(blk.map((r) => r.o.id))].join(', ')}</> : 'Все поставки успевают к этапам'} />
        <StatTile tone="warning" icon={ShoppingCart} label="Заказать сегодня–завтра" value={now.length} active={f === 'need'} onClick={() => setF(f === 'need' ? 'all' : 'need')} sub="Иначе материал не успеет к этапу" />
        <StatTile tone="brand" icon={PackagePlus} label="Ещё не заказано" value={need.length} sub={`${need.length} ${plural(need.length, 'позиция', 'позиции', 'позиций')} по заказам, которые ещё в КД`} />
        <StatTile tone="info" icon={Truck} label="Придут на этой неделе" value={week.length} active={f === 'way'} onClick={() => setF(f === 'way' ? 'all' : 'way')} sub="Заказано и в пути" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 p-5">
            <label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" /><input className="input pl-9 w-[240px] max-w-full" placeholder="Материал, поставщик, заказ" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <Segmented value={f} onChange={setF} options={[{ value: 'all', label: 'Все', count: rows.length }, { value: 'block', label: 'Задерживают', count: blk.length }, { value: 'need', label: 'Не заказано', count: need.length }, { value: 'way', label: 'В пути', count: rows.filter((r) => r.m.st === 'ord' || r.m.st === 'way').length }, { value: 'stock', label: 'На складе', count: rows.filter((r) => r.m.st === 'stock').length }]} />
          </div>
          <div className="overflow-x-auto scroll-thin">
            <table className="w-full min-w-[1000px]">
              <thead className="bg-ink-50/70 border-y hairline"><tr><th className="th pl-5">Материал</th><th className="th">Заказ</th><th className="th">Статус</th><th className="th">Поставка</th><th className="th text-right">Нужно к</th><th className="th pr-5">Итог</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.o.id + r.m.n} className="border-b hairline last:border-0">
                    <td className="td pl-5"><div className="font-medium text-ink-900">{r.m.n}</div><div className="text-[12px] text-ink-500">{r.m.q} · {r.m.sup} · для этапа «{W[r.m.f].s}»</div></td>
                    <td className="td"><button type="button" className="text-left hover:underline" onClick={() => go('orders', r.o.id)}><div className="font-medium text-ink-800">{r.o.id}</div><div className="text-[12px] text-ink-500">{r.o.cl}</div></button></td>
                    <td className="td"><select className="input h-9 text-[13px]" value={r.m.st} onChange={(e) => act.setMat(r.o.id, r.m.n, { st: e.target.value })}>{Object.entries(MST).map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></td>
                    <td className="td">{r.m.st === 'stock' ? <span className="text-ink-400">—</span> : r.m.st === 'need' ? <span className="text-[12.5px] text-ink-500">≈{fd(r.m.ready - 1)}, если заказать сегодня<br />срок поставщика {r.m.lead} дн.</span> : <input type="date" className="input h-9 text-[13px]" value={r.m.eta} onChange={(e) => e.target.value && act.setMat(r.o.id, r.m.n, { eta: e.target.value })} />}</td>
                    <td className="td text-right num">{r.m.needBy != null ? fd(r.m.needBy) : '—'}</td>
                    <td className="td pr-5">{verdict(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card p-6 self-start">
          <SectionTitle title="Поставщики" sub="Открытые позиции и что они держат" />
          <div className="divide-y divide-ink-900/[0.06]">
            {sups.map((s) => (
              <div key={s.n} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0"><div className="truncate text-[13.5px] font-medium text-ink-900">{s.n}</div><div className="text-[12px] text-ink-500">{s.open} {plural(s.open, 'позиция', 'позиции', 'позиций')} в работе</div></div>
                {s.block ? <Badge tone="critical">держит {s.block}</Badge> : <Badge tone="good" icon={false}>в срок</Badge>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
