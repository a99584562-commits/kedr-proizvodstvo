import { useMemo, useState } from 'react';
import { Minus, Plus, ChevronLeft, ChevronRight, Send, Factory, Gauge, CalendarRange, Hourglass } from 'lucide-react';
import { useStore, useActions } from '../store.jsx';
import { go } from '../App.jsx';
import { TODAY, isWork, wdBetween } from '../lib/engine.js';
import { fd, fdw, fh, plural } from '../lib/format.js';
import { PEOPLE, STAGE_NAME } from '../data/seed.js';
import { PageHeader, SectionTitle, StatTile, Avatar, cx, useToast, copyText } from '../components/ui.jsx';
import { LoadHeat } from '../components/charts.jsx';
import { HelpButton } from '../help.jsx';

export default function Shop() {
  const store = useStore();
  const { orders, load, jobs } = store;
  const wcs = store.st.wcs;
  const act = useActions();
  const toast = useToast();
  const [day, setDay] = useState(TODAY);

  const stats = useMemo(() => wcs.map((w) => {
    const days = Object.keys(load[w.id]).map(Number);
    const until = days.length ? Math.max(...days) : TODAY;
    let busy = 0, cap = 0, n = 0, free = null;
    for (let d = TODAY; n < 10; d++) if (isWork(d, w)) { busy += load[w.id][d] || 0; cap += w.cap; n++; }
    for (let d = TODAY; d < TODAY + 120 && free == null; d++) if (isWork(d, w) && (load[w.id][d] || 0) < w.cap * 0.5) free = d;
    return { w, until, util: cap ? busy / cap : 0, free: free ?? until + 1 };
  }), [wcs, load]);
  const bottleneck = [...stats].sort((a, b) => b.util - a.util || b.free - a.free)[0];
  const avgUtil = stats.reduce((a, s) => a + s.util, 0) / stats.length;

  const step = (dir) => { let n = day; do { n += dir; } while (!wcs.some((w) => isWork(n, w)) && Math.abs(n - day) < 20); if (n >= TODAY) setDay(n); };
  const shiftText = () => `Задание на смену, ${fdw(day)}\n` + wcs.map((w) => { const j = jobs[w.id][day] || []; return `${w.name} (${PEOPLE[w.master].name}): ${j.length ? j.map((x) => `${x.o} ${orders.find((o) => o.id === x.o).cl} — ${fh(x.h)}`).join('; ') : 'нет работ'}`; }).join('\n');

  return (
    <div>
      <PageHeader kicker="Участки цеха" title="Загрузка цеха" help={<HelpButton topic="shop" />}
        sub="Сколько часов каждого участка уже занято заказами по очереди. Добавьте часы или рабочую субботу — сроки всех заказов пересчитаются сразу."
        right={<button type="button" className="btn-primary" onClick={async () => { await copyText(shiftText()); toast({ title: 'Задания отправлены в чаты участков', text: `В демо текст скопирован. В Битрикс24 бот присылает его мастерам каждое утро в 7:30.` }); }}><Send size={16} /> Отправить задания в чаты</button>} />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatTile tone="critical" icon={Hourglass} label="Узкое место" value={bottleneck.w.s} sub={<>Загружен на <b className="text-ink-800">{Math.round(bottleneck.util * 100)}%</b> на две недели вперёд, свободные часы — с {fd(bottleneck.free)}</>} />
        <StatTile tone="info" icon={Gauge} label="Загрузка на 2 недели" value={`${Math.round(avgUtil * 100)}%`} sub="Средняя по участкам, от доступных часов" />
        <StatTile tone="brand" icon={Factory} label="В работе сегодня" value={wcs.reduce((a, w) => a + (jobs[w.id][TODAY] || []).length, 0)} sub="Работ по всем участкам в смене" />
        <StatTile icon={CalendarRange} label="Последняя отгрузка года" value="30 дек" sub="Дальше каникулы до 10 января включительно" />
      </div>

      <div className="card p-6 mb-6">
        <SectionTitle title="Загрузка по дням" sub="Чем темнее клетка, тем плотнее день. Наведите — увидите заказы. Ниже можно менять мощность участка." />
        <LoadHeat wcs={wcs} load={load} jobs={jobs} span={28} renderLeft={(w) => {
          const s = stats.find((x) => x.w.id === w.id);
          return (
            <div className="min-w-0">
              <div className="flex items-center gap-2"><Avatar id={w.master} size={22} /><span className="truncate text-[13.5px] font-medium text-ink-900">{w.name}</span></div>
              <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-500">
                <button type="button" className="btn-ghost !h-7 !w-7 !p-0" aria-label="Меньше часов" onClick={() => w.cap > 2 && act.setCap(w.id, w.cap - 2)}><Minus size={13} /></button>
                <span className="num w-[52px] text-center font-semibold text-ink-800">{w.cap} ч/д</span>
                <button type="button" className="btn-ghost !h-7 !w-7 !p-0" aria-label="Больше часов" onClick={() => w.cap < 32 && act.setCap(w.id, w.cap + 2)}><Plus size={13} /></button>
                <label className="ml-1 inline-flex items-center gap-1"><input type="checkbox" checked={!!w.sat} onChange={(e) => act.setSat(w.id, e.target.checked)} className="accent-[#bf6533]" />сб</label>
                <span className="ml-auto truncate">{Math.round(s.util * 100)}% · своб. с {fd(s.free)}</span>
              </div>
            </div>
          );
        }} />
      </div>

      <div className="card p-6">
        <SectionTitle title="Сменное задание" sub="Работы по участкам на день — в порядке очереди цеха. Так их видит мастер в чате участка."
          right={<div className="flex items-center gap-2"><button type="button" className="btn-ghost btn-sm !px-2" onClick={() => step(-1)} disabled={day <= TODAY} aria-label="Предыдущий день"><ChevronLeft size={16} /></button><b className="min-w-[150px] text-center text-[14px] text-ink-900">{fdw(day)}{day === TODAY ? ', сегодня' : ''}</b><button type="button" className="btn-ghost btn-sm !px-2" onClick={() => step(1)} aria-label="Следующий день"><ChevronRight size={16} /></button></div>} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {wcs.map((w) => {
            const j = jobs[w.id][day] || [], tot = j.reduce((a, x) => a + x.h, 0);
            return (
              <div key={w.id} className="rounded-2xl bg-white/70 p-4 ring-1 ring-ink-900/5">
                <div className="flex items-center gap-2"><Avatar id={w.master} size={26} /><div className="min-w-0"><div className="truncate text-[14px] font-semibold text-ink-900">{w.name}</div><div className="text-[12px] text-ink-500">{PEOPLE[w.master].name}</div></div></div>
                <div className="mt-3 h-1.5 rounded-full bg-info-100"><div className="h-full rounded-full bg-info-500" style={{ width: `${Math.min(100, (tot / w.cap) * 100)}%` }} /></div>
                <div className="mt-1 text-[12px] text-ink-500">{fh(tot)} из {w.cap} ч</div>
                <ul className="mt-2 divide-y divide-ink-900/[0.06]">
                  {j.map((x) => { const o = orders.find((z) => z.id === x.o); return (
                    <li key={x.o} className="flex items-start justify-between gap-2 py-2 text-[13px]">
                      <button type="button" className="min-w-0 text-left hover:underline" onClick={() => go('orders', x.o)}><span className="block font-medium text-ink-800">{x.o} · {o.cl}</span><span className="block truncate text-[12px] text-ink-500">{o.it}</span></button>
                      <span className="num shrink-0 text-ink-700">{fh(x.h)}</span>
                    </li>); })}
                  {!j.length && <li className="py-2 text-[13px] text-ink-400">{isWork(day, w) ? 'Работ по очереди нет — можно взять задел' : 'Выходной'}</li>}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
