import { useStore, useActions } from '../store.jsx';
import { HOLIDAYS, ROUTE, dn } from '../lib/engine.js';
import { fd } from '../lib/format.js';
import { PageHeader, SectionTitle, Person, Badge } from '../components/ui.jsx';
import { HelpButton } from '../help.jsx';

export default function Settings() {
  const { st, W } = useStore();
  const act = useActions();
  return (
    <div>
      <PageHeader kicker="Нормы и календарь" title="Параметры расчёта" help={<HelpButton topic="settings" />}
        sub="Всё, от чего зависит прогноз отгрузки: мощность участков, рабочие субботы, нормочасы изделий и производственный календарь. Изменения сразу пересчитывают сроки." />

      <div className="card overflow-hidden mb-4">
        <div className="p-6 pb-3"><SectionTitle title="Участки" sub="Часов в день — суммарно по всем людям и станкам участка. Один заказ на сборке и в КД получает не больше 8 ч в день." /></div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[820px]">
            <thead className="bg-ink-50/70 border-y hairline"><tr><th className="th pl-6">Участок</th><th className="th">Мастер</th><th className="th text-right">Часов в день</th><th className="th">Суббота</th><th className="th pr-6">Особенности</th></tr></thead>
            <tbody>
              {st.wcs.map((w) => (
                <tr key={w.id} className="border-b hairline last:border-0">
                  <td className="td pl-6 font-medium text-ink-900">{w.name}</td>
                  <td className="td"><Person id={w.master} /></td>
                  <td className="td text-right"><input type="number" min={2} max={32} step={1} className="input h-9 w-20 text-right num" value={w.cap} onChange={(e) => { const v = Math.max(2, Math.min(32, Number(e.target.value) || 0)); if (v !== w.cap) act.setCap(w.id, v); }} /></td>
                  <td className="td"><label className="inline-flex items-center gap-2 text-[13px] text-ink-600"><input type="checkbox" className="h-4 w-4 accent-[#bf6533]" checked={!!w.sat} onChange={(e) => act.setSat(w.id, e.target.checked)} />рабочая</label></td>
                  <td className="td pr-6 text-[13px] text-ink-600">{w.note}{w.lag ? ` · после этапа ${w.lag} дня сушки` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card overflow-hidden mb-4">
        <div className="p-6 pb-3"><SectionTitle title="Шаблоны изделий" sub="Маршрут и нормочасы по участкам. Робот подставляет их в производственный заказ при создании из сделки; «0» — этапа нет в маршруте." /></div>
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full min-w-[900px]">
            <thead className="bg-ink-50/70 border-y hairline"><tr><th className="th pl-6">Изделие</th>{ROUTE.map((k) => <th key={k} className="th text-right">{W[k].s}</th>)}<th className="th text-right pr-6">Всего</th></tr></thead>
            <tbody>
              {st.tpls.map((t) => (
                <tr key={t.id} className="border-b hairline last:border-0">
                  <td className="td pl-6 font-medium text-ink-900">{t.name}</td>
                  {ROUTE.map((k) => <td key={k} className="td text-right"><input type="number" min={0} max={80} className="input h-8 w-16 text-right num text-[13px]" value={t.r[k]} onChange={(e) => act.setNorm(t.id, k, Math.max(0, Math.min(80, Number(e.target.value) || 0)))} /></td>)}
                  <td className="td text-right pr-6 num font-semibold">{Object.values(t.r).reduce((a, b) => a + b, 0)} ч</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <SectionTitle title="Производственный календарь" sub="Нерабочие дни цеха, кроме воскресений и суббот" />
          <div className="flex flex-wrap gap-2">{HOLIDAYS.map((h) => <Badge key={h} tone="neutral" icon={false}>{fd(dn(h))}</Badge>)}</div>
          <p className="mt-3 text-[13px] text-ink-500">Демо-календарь. При внедрении — производственный календарь фабрики на год.</p>
        </div>
        <div className="card p-6">
          <SectionTitle title="Как считается срок" />
          <ol className="list-decimal space-y-1.5 pl-5 text-[13.5px] leading-relaxed text-ink-700">
            <li>Заказы берутся по очереди — сверху вниз.</li>
            <li>Нормочасы каждого этапа раскладываются по дням на свободные часы участка.</li>
            <li>Этап не начинается раньше предыдущего и раньше прихода материала, который для него нужен.</li>
            <li>После покраски — сушка; выходные, праздники и субботы участка учитываются.</li>
            <li>Отгрузка — следующий рабочий день после упаковки; запас = рабочие дни до срока по договору.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
