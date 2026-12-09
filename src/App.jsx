import { useEffect, useMemo, useState, createContext, useContext } from 'react';
import { CalendarClock, ClipboardList, Factory, Truck, CalendarCheck2, BarChart3, SlidersHorizontal, BookOpen, Database, RotateCcw, HelpCircle, Undo2 } from 'lucide-react';
import { useStore, useActions } from './store.jsx';
import { cx, Segmented, Modal } from './components/ui.jsx';
import { TODAY, dn, wdBetween } from './lib/engine.js';
import { fdf, plural } from './lib/format.js';
import { CATS } from './data/seed.js';
import Deadlines from './screens/Deadlines.jsx';
import Orders from './screens/Orders.jsx';
import Shop from './screens/Shop.jsx';
import Supply from './screens/Supply.jsx';
import PromiseScreen from './screens/Promise.jsx';
import Analytics from './screens/Analytics.jsx';
import Settings from './screens/Settings.jsx';
import Guide from './screens/Guide.jsx';
import DealTab from './screens/DealTab.jsx';

const CatCtx = createContext(['all', () => {}]);
export const useCat = () => useContext(CatCtx);

const NAV = [
  { id: 'deadlines', label: 'Сроки заказов', Icon: CalendarClock },
  { id: 'orders', label: 'Производственные заказы', Icon: ClipboardList },
  { id: 'shop', label: 'Загрузка цеха', Icon: Factory },
  { id: 'supply', label: 'Снабжение', Icon: Truck },
  { id: 'promise', label: 'Срок для клиента', Icon: CalendarCheck2 },
  { id: 'analytics', label: 'Аналитика', Icon: BarChart3 },
  { id: 'settings', label: 'Параметры расчёта', Icon: SlidersHorizontal },
  { id: 'guide', label: 'Инструкция', Icon: BookOpen },
];
const SCREENS = { deadlines: Deadlines, orders: Orders, shop: Shop, supply: Supply, promise: PromiseScreen, analytics: Analytics, settings: Settings, guide: Guide, deal: DealTab };

export const parseHash = () => {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [screen, ...rest] = h.split('/');
  return { screen: SCREENS[screen] ? screen : 'deadlines', param: rest.length ? decodeURIComponent(rest.join('/')) : null };
};
export const go = (screen, param) => { window.location.hash = `#/${screen}${param ? `/${encodeURIComponent(param)}` : ''}`; };

export function Logo({ compact }) {
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 36 36" width={compact ? 32 : 38} height={compact ? 32 : 38} aria-hidden>
        <rect width="36" height="36" rx="10" fill="#b95e2e" />
        <path d="M10 0h16a10 10 0 0 1 10 10v8L0 18v-8A10 10 0 0 1 10 0z" fill="#d27f4f" opacity=".45" />
        <rect x="8" y="9" width="20" height="4.6" rx="2.3" fill="#fff" />
        <rect x="5.5" y="15.7" width="25" height="4.6" rx="2.3" fill="#fff" opacity=".88" />
        <rect x="10.5" y="22.4" width="15" height="4.6" rx="2.3" fill="#fff" opacity=".72" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-[0.04em] text-ink-800">КЕДР</div>
          <div className="text-[12px] text-ink-500">Производство и сроки</div>
        </div>
      )}
    </div>
  );
}

// Шапка: дата и сколько рабочих дней до новогодних каникул
function TodayInfo() {
  const left = wdBetween(TODAY, dn('2026-12-30')) + 1;
  return (
    <div className="group relative hidden md:flex items-center gap-2 text-[13px] text-ink-600" tabIndex={0}>
      <CalendarClock size={16} className="text-ink-400" />
      <span>Сегодня {fdf(TODAY)}</span>
      <span className="text-ink-300">·</span>
      <span>до каникул <b className="font-semibold text-ink-900">{left} {plural(left, 'рабочий день', 'рабочих дня', 'рабочих дней')}</b></span>
      <HelpCircle size={15} className="text-ink-400 transition group-hover:text-ink-700" />
      <div className="pointer-events-none absolute right-0 top-full z-40 mt-2 w-[360px] rounded-2xl bg-white p-4 text-[12.5px] leading-relaxed text-ink-700 opacity-0 shadow-lift ring-1 ring-ink-900/5 transition duration-150 group-hover:opacity-100 group-focus:opacity-100">
        <div className="mb-1 text-[13px] font-semibold text-ink-900">Почему это важно</div>
        Цех не работает 31 декабря и 1–8 января. Последняя отгрузка в этом году — <b>30 декабря</b>, следующая — <b>11 января</b>.
        <div className="mt-2 text-ink-500">Заказ, который не успевает до 30-го, уезжает через праздники. Календарь и рабочие субботы настраиваются в «Параметрах расчёта». В демо «сегодня» зафиксировано на 9 декабря 2026.</div>
      </div>
    </div>
  );
}

export default function App() {
  const { orders, st } = useStore();
  const { reset, undo } = useActions();
  const [route, setRoute] = useState(parseHash());
  const [cat, setCat] = useState('all');
  const [resetOpen, setResetOpen] = useState(false);
  const inFrame = typeof window !== 'undefined' && window.self !== window.top && window.innerWidth < 1100;

  useEffect(() => {
    const on = () => { setRoute(parseHash()); document.getElementById('main-scroll')?.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const counts = useMemo(() => {
    const inC = orders.filter((o) => cat === 'all' || o.cat === cat);
    const late = inC.filter((o) => o.state === 'late').length;
    const supply = inC.reduce((a, o) => a + o.m.filter((m) => m.block || (m.st === 'need' && m.orderBy != null && m.orderBy <= TODAY + 1)).length, 0);
    return { deadlines: late, supply };
  }, [orders, cat]);

  const Screen = SCREENS[route.screen];
  const compact = inFrame;

  return (
    <CatCtx.Provider value={[cat, setCat]}>
      <div className="h-full flex">
        <aside className={cx('glass shrink-0 border-r hairline flex flex-col', compact ? 'w-[76px] items-center' : 'w-[76px] items-center lg:w-[256px] lg:items-stretch')}>
          <div className={cx('pt-6 pb-5', compact ? '' : 'lg:px-5')}>
            <span className={compact ? '' : 'lg:hidden'}><Logo compact /></span>
            {!compact && <span className="hidden lg:block"><Logo /></span>}
          </div>
          <nav className={cx('flex-1 flex flex-col gap-1 px-2', !compact && 'lg:px-3')}>
            {NAV.map(({ id, label, Icon }) => {
              const active = route.screen === id || (route.screen === 'deal' && id === 'orders');
              const badge = counts[id];
              return (
                <a key={id} href={`#/${id}`} title={label}
                  className={cx('relative flex items-center gap-3 rounded-2xl text-[14px] font-medium transition-colors h-12 w-12 justify-center', !compact && 'lg:h-11 lg:w-auto lg:justify-start lg:px-3.5',
                    active ? 'bg-white text-ink-900 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_8px_20px_-12px_rgba(0,0,0,0.25)]' : 'text-ink-600 hover:bg-white/60 hover:text-ink-900')}>
                  <Icon size={19} strokeWidth={active ? 2.3 : 2} className={cx('shrink-0', active && 'text-brand-600')} />
                  {!compact && <span className="hidden lg:block flex-1 truncate">{label}</span>}
                  {badge > 0 && (
                    <span className={cx('num rounded-full text-[11.5px] font-semibold absolute -top-1 -right-1 px-1.5 text-white', id === 'deadlines' ? 'bg-crit-500' : 'bg-warn-500',
                      !compact && (id === 'deadlines' ? 'lg:static lg:px-2 lg:py-0.5 lg:bg-crit-50 lg:text-crit-700' : 'lg:static lg:px-2 lg:py-0.5 lg:bg-warn-50 lg:text-warn-700'))}>{badge}</span>
                  )}
                </a>
              );
            })}
          </nav>
          {!compact && (
            <div className="hidden lg:block m-3 rounded-2xl bg-white/70 p-4 ring-1 ring-ink-900/5">
              <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink-700"><Database size={15} /> Источники данных</div>
              <div className="mt-2 space-y-1.5 text-[12.5px] text-ink-600">
                <div className="flex items-center justify-between"><span>Битрикс24 · CRM</span><span className="chip h-5 px-2 bg-warn-50 text-warn-700 text-[11px]">демо</span></div>
                <div className="flex items-center justify-between"><span>Склад и закупки</span><span className="chip h-5 px-2 bg-warn-50 text-warn-700 text-[11px]">демо</span></div>
                <div className="flex items-center justify-between"><span>Нормы участков</span><span className="chip h-5 px-2 bg-ink-100 text-ink-600 text-[11px]">параметры</span></div>
              </div>
              <p className="mt-2.5 text-[11.5px] leading-snug text-ink-500">Заказы, люди и цифры условные. При внедрении заказы и закупки берутся из смарт-процессов Битрикс24, остатки — из складского учёта.</p>
              <button type="button" onClick={() => setResetOpen(true)} className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-500 hover:text-ink-800"><RotateCcw size={13} /> Сбросить демо</button>
            </div>
          )}
        </aside>

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="glass sticky top-0 z-30 border-b hairline">
            <div className="flex flex-wrap items-center gap-3 px-4 sm:px-7 py-3">
              <Segmented value={cat} onChange={setCat} options={[{ value: 'all', label: 'Все направления' }, ...Object.entries(CATS).map(([value, label]) => ({ value, label }))]} />
              <div className="flex-1" />
              {st.hist.length > 0 && <button type="button" className="btn-ghost btn-sm" onClick={undo}><Undo2 size={15} /> Отменить</button>}
              <TodayInfo />
            </div>
          </header>
          <main id="main-scroll" className="flex-1 overflow-y-auto scroll-thin">
            <div className="mx-auto max-w-[1480px] px-4 sm:px-7 py-7 fade-up" key={route.screen + (route.param || '')}>
              <Screen param={route.param} />
            </div>
          </main>
        </div>
      </div>
      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Сбросить демо?"
        footer={<>
          <button type="button" className="btn-ghost" onClick={() => setResetOpen(false)}>Отмена</button>
          <button type="button" className="btn-dark" onClick={() => { reset(); setResetOpen(false); go('deadlines'); }}>Сбросить</button>
        </>}>
        <p className="text-[14px] text-ink-600 leading-relaxed">Очередь, мощности участков, даты поставок и заказы, созданные во время показа, вернутся к исходному виду. Журнал действий очистится.</p>
      </Modal>
    </CatCtx.Provider>
  );
}
