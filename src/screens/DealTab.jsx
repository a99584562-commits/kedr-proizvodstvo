import { CalendarClock, Hammer, PackageCheck, Copy, ArrowLeft } from 'lucide-react';
import { useStore } from '../store.jsx';
import { go } from '../App.jsx';
import { fdw, fd, plural } from '../lib/format.js';
import { reasons, clientMsg, stageState } from '../lib/explain.js';
import { PEOPLE, STAGE_NAME } from '../data/seed.js';
import { Avatar, cx, useToast, copyText } from '../components/ui.jsx';

// Вкладка «Производство» в карточке сделки (placement CRM_DEAL_DETAIL_TAB)
export function DealTabBody({ o }) {
  const { W } = useStore();
  const toast = useToast();
  const why = reasons(o, W);
  const open = o.m.filter((m) => m.st !== 'stock');
  const tone = o.state === 'late' ? ['bg-crit-50 ring-crit-500/20', 'text-crit-700'] : o.state === 'tight' ? ['bg-warn-50 ring-warn-500/25', 'text-warn-700'] : ['bg-good-50 ring-good-500/20', 'text-good-700'];
  const cur = o.st.find((s) => s.cur);
  return (
    <div>
      <h2 className="text-[18px] font-semibold text-ink-900">Производство по сделке «{o.it}»</h2>
      <p className="mt-1 text-[13px] text-ink-500">Производственный заказ {o.id} · обновляется сам, когда цех отмечает этапы или сдвигаются поставки.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className={cx('rounded-2xl p-4 ring-1 ring-inset', tone[0])}>
          <div className={cx('flex items-center gap-2 text-[13px] font-medium', tone[1])}><CalendarClock size={15} /> Прогноз отгрузки</div>
          <div className="mt-1 text-[22px] font-semibold text-ink-900">{fdw(o.ship)}</div>
          <div className="text-[12.5px] text-ink-600">срок по договору {fd(o.dln)} · {o.state === 'late' ? `опоздание ${-o.slack} раб. дн.` : `запас ${o.slack} раб. дн.`}</div>
        </div>
        <div className="rounded-2xl bg-info-50 p-4 ring-1 ring-inset ring-info-500/20">
          <div className="flex items-center gap-2 text-[13px] font-medium text-info-700"><Hammer size={15} /> Сейчас</div>
          <div className="mt-1 text-[22px] font-semibold text-ink-900">{STAGE_NAME[o.at]}</div>
          <div className="text-[12.5px] text-ink-600">мастер {PEOPLE[W[o.at].master].name} · до {fd(cur.e)}</div>
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-inset ring-ink-900/10">
          <div className="flex items-center gap-2 text-[13px] font-medium text-ink-700"><PackageCheck size={15} /> Материалы</div>
          <div className="mt-1 text-[22px] font-semibold text-ink-900">{open.length ? `${open.length} ${plural(open.length, 'позиция', 'позиции', 'позиций')} в закупке` : 'всё на складе'}</div>
          <div className="text-[12.5px] text-ink-600">{o.m.some((m) => m.block) ? 'есть задержка поставки' : 'поставки успевают'}</div>
        </div>
      </div>
      <div className="card-solid mt-4 p-5">
        <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${o.st.length}, minmax(0,1fr))` }}>
          {o.st.map((s, i) => {
            const k = stageState(s);
            return (
              <li key={s.w} className="relative pt-6 text-center">
                {i > 0 && <span className={cx('absolute top-[10px] right-1/2 h-[2px] w-full', s.done || s.cur ? 'bg-ink-800' : 'bg-ink-200')} />}
                <span className={cx('absolute top-1 left-1/2 -ml-[7px] h-3.5 w-3.5 rounded-full ring-2 z-10', k === 'done' ? 'bg-ink-800 ring-ink-800' : k === 'cur' ? 'bg-info-500 ring-info-500/30 ring-4' : k === 'wait' ? 'bg-white ring-warn-500' : 'bg-white ring-ink-200')} />
                <div className="text-[12.5px] font-semibold text-ink-800 truncate">{W[s.w].s}</div>
                <div className="text-[12px] text-ink-500">{s.done ? 'готово' : s.cur ? 'в работе' : fd(s.s)}</div>
              </li>
            );
          })}
        </ol>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div><div className="label mb-1.5">Почему такой срок</div><ul className="list-disc space-y-1 pl-5 text-[13.5px] leading-relaxed text-ink-700">{why.map((r) => <li key={r.text}>{r.text}</li>)}</ul></div>
          <div>
            <div className="label mb-1.5">Сообщение клиенту</div>
            <p className="rounded-xl bg-ink-50 p-3 text-[13.5px] leading-relaxed text-ink-700">{clientMsg(o)}</p>
            <button type="button" className="btn-primary btn-sm mt-2" onClick={async () => toast(await copyText(clientMsg(o)) ? { title: 'Текст скопирован', text: 'Вставьте его в чат или письмо клиенту' } : { tone: 'error', title: 'Не получилось скопировать', text: 'Выделите текст и скопируйте вручную.' })}><Copy size={14} /> Скопировать для клиента</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DealTab({ param }) {
  const { orders } = useStore();
  const o = orders.find((x) => x.id === param) || orders[0];
  return (
    <div>
      <button type="button" onClick={() => go('orders', o.id)} className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-ink-500 hover:text-ink-800"><ArrowLeft size={15} /> К заказу {o.id}</button>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1.5 text-brand-700">Как видит менеджер в Битрикс24</div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink-900">Вкладка «Производство» в сделке</h1>
          <p className="mt-1.5 max-w-3xl text-[14px] text-ink-600">Приложение встраивается в карточку сделки отдельной вкладкой. Менеджер не звонит в цех: дата, этап и причина задержки — здесь.</p>
        </div>
        <select className="input" value={o.id} onChange={(e) => go('deal', e.target.value)}>{orders.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.cl}</option>)}</select>
      </div>
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b hairline bg-white/60 px-5 py-3">
          <Avatar id={o.mgr} size={28} />
          <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-semibold text-ink-900">Сделка №{o.deal} · {o.cl}</div><div className="text-[12px] text-ink-500">Стадия «В производстве» · {PEOPLE[o.mgr].name}</div></div>
          <div className="hidden sm:flex gap-1 text-[13px]">{['Общие', 'Товары', 'Производство', 'История'].map((t) => <span key={t} className={cx('rounded-full px-3 py-1', t === 'Производство' ? 'bg-ink-900 text-white' : 'text-ink-500')}>{t}</span>)}</div>
        </div>
        <div className="p-5"><DealTabBody o={o} /></div>
      </div>
    </div>
  );
}
