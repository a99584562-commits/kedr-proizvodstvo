import { useMemo, useState } from 'react';
import { CalendarCheck2, Rocket, Zap, Info } from 'lucide-react';
import { useStore, useActions, strip } from '../store.jsx';
import { go } from '../App.jsx';
import { plan, TODAY, iso, nextWork, isWork, ROUTE } from '../lib/engine.js';
import { fd, fdw, fdf, fh, rub, plural } from '../lib/format.js';
import { STAGE_NAME } from '../data/seed.js';
import { PageHeader, SectionTitle, Segmented, Badge, cx } from '../components/ui.jsx';
import { HelpButton } from '../help.jsx';

const clone = (x) => JSON.parse(JSON.stringify(x));
const SPECIAL = [
  { id: 'fac', label: 'Фасады у подрядчика', sub: 'плёнка, пластик, шпон — 14 дней', m: { n: 'Фасады у подрядчика', q: '1 к-т', sup: 'Фасад-Профи', f: 'sb', lead: 14 } },
  { id: 'stone', label: 'Столешница из камня', sub: 'кварц или акрил — 12 дней', m: { n: 'Столешница из камня', q: '1 шт', sup: 'Камень и плита', f: 'up', lead: 12 } },
  { id: 'hw', label: 'Нестандартная фурнитура', sub: 'подъёмники, системы хранения — 14 дней', m: { n: 'Фурнитура под заказ', q: '1 к-т', sup: 'Фурнитура-Маркет', f: 'sb', lead: 14 } },
  { id: 'glass', label: 'Стекло или зеркало', sub: 'с рисунком или нестандартное — 8 дней', m: { n: 'Стекло под заказ', q: '1 к-т', sup: 'Стекольная мастерская', f: 'sb', lead: 8 } },
];
const SIZES = { s: [0.75, 'Компактный'], m: [1, 'Стандартный'], l: [1.4, 'Большой'] };
const addWd = (n, k) => { let d = n; while (k > 0) { d++; if (isWork(d)) k--; } return d; };

export default function PromiseScreen() {
  const { st, orders, W } = useStore();
  const act = useActions();
  const [tid, setTid] = useState('k-mdf');
  const [size, setSize] = useState('m');
  const [sp, setSp] = useState(() => new Set());
  const [client, setClient] = useState('Кузьмины');
  const tpl = st.tpls.find((t) => t.id === tid);
  const k = SIZES[size][0];
  const sum = Math.round((tpl.avg * k) / 1000) * 1000;
  const nextNo = 1061 + st.orders.filter((o) => o.isNew).length;

  const res = useMemo(() => {
    const r = Object.fromEntries(ROUTE.map((x) => [x, tpl.r[x] ? Math.max(1, Math.round(tpl.r[x] * k * 2) / 2) : 0]));
    const mats = SPECIAL.filter((s) => sp.has(s.id)).map((s) => ({ ...s.m, st: 'need', eta: '' }));
    const neo = { id: `ПЗ-${nextNo}`, deal: 2270 + nextNo - 1061, cl: client || 'Новый клиент', it: `${tpl.name}${size !== 'm' ? `, ${SIZES[size][1].toLowerCase()}` : ''}`, cat: tpl.cat, mgr: 'lapteva', sum, signed: iso(TODAY), dl: iso(TODAY + 300), at: 'kd', p: 0, r, m: mats, isNew: true };
    const run = (pos) => { const t = st.orders.map(strip); t.splice(pos, 0, clone(neo)); plan(t, clone(st.wcs)); return t; };
    const end = run(st.orders.length), first = run(0);
    const e = end.find((o) => o.id === neo.id), f = first.find((o) => o.id === neo.id);
    const hurt = first.filter((o) => o.id !== neo.id && o.state === 'late' && orders.find((x) => x.id === o.id)?.state !== 'late');
    const promise = addWd(e.ship, 2);
    return { neo, e, f, hurt, promise };
  }, [st, orders, tpl, k, sp, client, sum, nextNo, size]);

  const toggle = (id) => setSp((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const launch = (pos) => {
    const o = { ...clone(res.neo), dl: iso(pos === 0 ? addWd(res.f.ship, 2) : res.promise) };
    act.addOrder(o, pos === 0 ? 0 : undefined);
    go('orders', o.id);
  };
  const worst = res.e.st.map((s) => ({ s, wait: (s.matWait ? s.matWait.to - s.matWait.from : 0) + (s.queue || 0) })).sort((a, b) => b.wait - a.wait)[0];

  return (
    <div>
      <PageHeader kicker="Для менеджера продаж" title="Срок для клиента" help={<HelpButton topic="promise" />}
        sub="Какую дату можно честно назвать клиенту ещё до договора — с учётом того, чем цех уже загружен. Новый заказ встаёт в конец очереди." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="card p-6 space-y-5">
          <div>
            <div className="label mb-2">Изделие</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {st.tpls.map((t) => (
                <button key={t.id} type="button" onClick={() => setTid(t.id)} className={cx('rounded-2xl px-4 py-3 text-left ring-1 transition', tid === t.id ? 'bg-white ring-2 ring-brand-400 shadow-card' : 'bg-white/60 ring-ink-900/10 hover:bg-white')}>
                  <div className="text-[14px] font-medium text-ink-900">{t.name}</div>
                  <div className="text-[12px] text-ink-500">{Object.values(t.r).reduce((a, b) => a + b, 0)} нормочасов · от {rub(t.avg * 0.75)}</div>
                </button>
              ))}
            </div>
          </div>
          <div><div className="label mb-2">Размер</div><Segmented value={size} onChange={setSize} options={Object.entries(SIZES).map(([value, [, label]]) => ({ value, label }))} /></div>
          <div>
            <div className="label mb-2">Материалы под заказ</div>
            <div className="space-y-2">
              {SPECIAL.filter((s) => s.m.f !== 'pkr' || tpl.r.pkr).map((s) => (
                <label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2 hover:bg-white/70">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[#bf6533]" checked={sp.has(s.id)} onChange={() => toggle(s.id)} />
                  <span><span className="block text-[14px] text-ink-900">{s.label}</span><span className="block text-[12px] text-ink-500">{s.sub}</span></span>
                </label>
              ))}
            </div>
          </div>
          <label className="block"><div className="label mb-2">Клиент</div><input className="input w-full" value={client} onChange={(e) => setClient(e.target.value)} /></label>
        </div>

        <div className="space-y-4">
          <div className="card p-7 overflow-hidden">
            <div className="pointer-events-none absolute inset-0 rounded-[22px] bg-gradient-to-br from-brand-500/14 to-transparent" />
            <div className="relative">
              <div className="flex items-center gap-2 text-[13px] font-medium text-ink-600"><CalendarCheck2 size={16} /> Можно обещать клиенту</div>
              <div className="mt-2 text-[44px] leading-none font-semibold tracking-[-0.03em] text-ink-900">{fdf(res.promise)}</div>
              <div className="mt-3 text-[14px] leading-relaxed text-ink-600">Цех готов отгрузить <b className="text-ink-900">{fdw(res.e.ship)}</b>; два рабочих дня — запас на непредвиденное. Сумма ориентировочно {rub(sum)}.</div>
              {worst && worst.wait > 0 && <div className="mt-3 flex gap-2 rounded-xl bg-white/70 px-3 py-2 text-[13px] text-ink-600"><Info size={15} className="mt-0.5 shrink-0 text-info-500" />Дольше всего заказ ждёт на этапе «{W[worst.s.w].s}»{worst.s.matWait ? ' — материал под заказ' : ' — участок занят заказами в очереди'}.</div>}
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={() => launch()}><Rocket size={16} /> Запустить в производство</button>
                <button type="button" className="btn-ghost" onClick={() => launch(0)}><Zap size={16} /> Срочно, первым</button>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <SectionTitle title="Если поставить первым в очередь" sub="Что даст срочность и кто из текущих заказов за это заплатит" />
            <div className="flex flex-wrap items-baseline gap-3"><span className="text-[24px] font-semibold text-ink-900">{fd(res.f.ship)}</span><span className="text-[13px] text-ink-500">на {Math.max(0, res.e.ship - res.f.ship)} {plural(res.e.ship - res.f.ship, 'день', 'дня', 'дней')} раньше</span></div>
            <div className="mt-3 flex flex-wrap gap-2">
              {res.hurt.length ? res.hurt.map((o) => <Badge key={o.id} tone="critical">{o.id} {o.cl} начнёт опаздывать</Badge>) : <Badge tone="good">Никто из текущих заказов не начнёт опаздывать</Badge>}
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6 mt-4">
        <SectionTitle title="Как сложился срок" sub="Этапы нового заказа по участкам при постановке в конец очереди" />
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[640px]">
            <thead><tr className="border-b hairline"><th className="th pl-0">Этап</th><th className="th text-right">Нормочасы</th><th className="th text-right">Даты</th><th className="th pr-0">Что влияет</th></tr></thead>
            <tbody>
              {res.e.st.map((s) => (
                <tr key={s.w} className="border-b hairline last:border-0">
                  <td className="td pl-0 font-medium text-ink-900">{STAGE_NAME[s.w]}</td>
                  <td className="td text-right num">{fh(s.hTot)}</td>
                  <td className="td text-right num">{fd(s.s)}{s.e > s.s ? `–${fd(s.e)}` : ''}</td>
                  <td className="td pr-0 text-[13px] text-ink-600">{s.matWait ? <Badge tone="wait">ждёт материал до {fd(s.matWait.to)}</Badge> : s.queue ? <Badge tone="info">участок занят до {fd(s.s - 1)}</Badge> : <span className="text-ink-400">сразу</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
