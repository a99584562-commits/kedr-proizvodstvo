import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { plan, TODAY, iso, dn, prevWork, ROUTE, loss } from './lib/engine.js';
import { fd, plural, slk } from './lib/format.js';
import { ORD0, WC0, PEOPLE, STAGE_NAME, TEMPLATES, SHIPPED, MST } from './data/seed.js';
import { useToast } from './components/ui.jsx';

const KEY = 'kedr-demo-v1';
const clone = (x) => JSON.parse(JSON.stringify(x));
export const strip = (o) => ({ id: o.id, deal: o.deal, cl: o.cl, it: o.it, cat: o.cat, mgr: o.mgr, sum: o.sum, signed: o.signed, dl: o.dl, at: o.at, p: o.p, r: o.r, rework: o.rework, isNew: o.isNew,
  m: o.m.map((m) => ({ n: m.n, q: m.q, sup: m.sup, st: m.st, eta: m.eta, f: m.f, lead: m.lead })) });
const initial = () => ({ v: 1, orders: ORD0.map(strip), wcs: clone(WC0), tpls: clone(TEMPLATES), shipped: clone(SHIPPED), log: [], hist: [] });

function loadState() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && Array.isArray(s.orders)) return { ...s, hist: [] }; } catch { /* нет хранилища */ }
  return initial();
}
const now = () => { const d = new Date(); return `${iso(TODAY)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

function reducer(st, a) {
  if (a.type === 'reset') return initial();
  if (a.type === 'undo') {
    if (!st.hist.length) return st;
    const prev = st.hist[st.hist.length - 1];
    return { ...st, ...prev, hist: st.hist.slice(0, -1) };
  }
  if (a.type === 'mut') {
    const next = { orders: clone(st.orders), wcs: clone(st.wcs), tpls: clone(st.tpls), shipped: clone(st.shipped) };
    a.fn(next);
    const entries = (a.log || []).map((l) => ({ ts: now(), ...l }));
    return { ...st, ...next, log: [...entries, ...st.log].slice(0, 200), hist: [...st.hist.slice(-30), { orders: st.orders, wcs: st.wcs, tpls: st.tpls, shipped: st.shipped, log: st.log }] };
  }
  return st;
}

// Журнал «до демо»: отметки этапов мастерами, создание заказов роботом, заказы материалов
function seedLog() {
  const o = ORD0.map(strip); plan(o, clone(WC0));
  const out = [];
  let k = 7;
  const tm = () => { k = (k * 37 + 11) % 97; return `${String(9 + (k % 9)).padStart(2, '0')}:${String((k * 7) % 60).padStart(2, '0')}`; };
  for (const x of o) {
    out.push({ ts: `${x.signed} ${tm()}`, who: 'robot', order: x.id, text: `Создан из сделки №${x.deal} на стадии «Договор и предоплата»` });
    for (const s of x.st) if (s.done) out.push({ ts: `${iso(s.e)} ${tm()}`, who: WC0.find((w) => w.id === s.w).master, order: x.id, text: `Отметил этап «${STAGE_NAME[s.w]}» выполненным` });
    for (const m of x.m) if (m.st === 'ord' || m.st === 'way') out.push({ ts: `${iso(Math.min(TODAY, dn(x.signed) + 3))} ${tm()}`, who: 'zakharov', order: x.id, text: `Заказал «${m.n}», поставка ${fd(dn(m.eta))}` });
  }
  return out.sort((a, b) => b.ts.localeCompare(a.ts));
}
const SEED_LOG = seedLog();

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [st, dispatch] = useReducer(reducer, undefined, loadState);
  const toast = useToast();
  useEffect(() => {
    try { const { hist, ...rest } = st; localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* ignore */ }
  }, [st]);

  const derived = useMemo(() => {
    const orders = clone(st.orders);
    const res = plan(orders, st.wcs);
    const W = Object.fromEntries(st.wcs.map((w) => [w.id, w]));
    orders.forEach((o, i) => { o.qpos = i + 1; });
    return { orders, load: res.load, jobs: res.jobs, W };
  }, [st.orders, st.wcs]);

  const log = useMemo(() => [...st.log, ...SEED_LOG], [st.log]);

  // Любое изменение: считаем план до и после, показываем, у кого сдвинулся срок
  const commit = useCallback((fn, { title, log: lg, quiet } = {}) => {
    const before = Object.fromEntries(derived.orders.map((o) => [o.id, o.slack]));
    const next = { orders: clone(st.orders), wcs: clone(st.wcs), tpls: clone(st.tpls), shipped: clone(st.shipped) };
    fn(next);
    const after = clone(next.orders); plan(after, next.wcs);
    const ch = after.filter((o) => before[o.id] != null && before[o.id] !== o.slack);
    dispatch({ type: 'mut', fn, log: lg });
    if (!quiet) {
      toast({
        title,
        text: ch.length ? `Пересчитаны сроки: ${ch.slice(0, 4).map((o) => `${o.id} ${slk(before[o.id])} → ${slk(o.slack)}`).join(', ')}${ch.length > 4 ? ` и ещё ${ch.length - 4}` : ''}.` : 'Сроки остальных заказов не изменились.',
      });
    }
  }, [derived, st, toast]);

  const value = useMemo(() => ({ st, ...derived, log, commit, dispatch, toast }), [st, derived, log, commit, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

export const applyNeed = (o, need) => {
  for (const [n, d] of Object.entries(need)) { const m = o.m.find((z) => z.n === n); if (m.st === 'need') m.st = 'ord'; m.eta = iso(d); }
};

export function useActions() {
  const { commit, dispatch, orders, W, toast } = useStore();
  return useMemo(() => ({
    move: (id, to) => commit((s) => { const i = s.orders.findIndex((o) => o.id === id); const [x] = s.orders.splice(i, 1); s.orders.splice(Math.max(0, Math.min(s.orders.length, to)), 0, x); },
      { title: `${id} — ${to + 1}-й в очереди`, log: [{ who: 'mironov', order: id, text: `Поставил заказ ${to + 1}-м в очереди цеха` }] }),
    complete: (id) => {
      const o = orders.find((x) => x.id === id); const route = ROUTE.filter((k) => o.r[k]); const i = route.indexOf(o.at);
      const who = W[o.at].master;
      if (i === route.length - 1) {
        commit((s) => { const k = s.orders.findIndex((x) => x.id === id); const [x] = s.orders.splice(k, 1); s.shipped.push({ id: x.id, cl: x.cl, it: x.it, sum: x.sum, dl: x.dl, ship: iso(TODAY) }); },
          { title: `${id} готов к отгрузке`, log: [{ who, order: id, text: 'Отметил «ОТК и упаковка»: заказ готов к отгрузке' }, { who: 'robot', order: id, text: 'Сделка переведена в «Доставка и монтаж», логисту поставлена задача' }] });
      } else {
        const nk = route[i + 1];
        commit((s) => { const x = s.orders.find((z) => z.id === id); x.at = nk; x.p = 0; },
          { title: `${id}: этап «${STAGE_NAME[o.at]}» выполнен`, log: [{ who, order: id, text: `Отметил этап «${STAGE_NAME[o.at]}» выполненным` }, { who: 'robot', order: id, text: `Ответственный — ${PEOPLE[W[nk].master].name}, уведомление отправлено` }] });
      }
    },
    setStage: (id, k) => {
      const o = orders.find((x) => x.id === id); const route = ROUTE.filter((r) => o.r[r]);
      if (!route.includes(k)) { toast({ tone: 'error', title: `У изделия нет этапа «${STAGE_NAME[k]}»`, text: `Маршрут ${id}: ${route.map((r) => W[r].s).join(' → ')}` }); return; }
      if (k === o.at) return;
      commit((s) => { const x = s.orders.find((z) => z.id === id); x.at = k; x.p = 0; },
        { title: `${id} → «${STAGE_NAME[k]}»`, log: [{ who: W[o.at].master, order: id, text: `Перенёс карточку на стадию «${STAGE_NAME[k]}»` }] });
    },
    setMat: (id, name, patch) => commit((s) => { const m = s.orders.find((z) => z.id === id).m.find((z) => z.n === name); Object.assign(m, patch); if (patch.st === 'stock') m.eta = ''; if (patch.st && patch.st !== 'stock' && patch.st !== 'need' && !m.eta) m.eta = iso(TODAY + m.lead); },
      { title: `«${name}»: ${patch.st ? MST[patch.st].toLowerCase() : `поставка ${fd(dn(patch.eta))}`}`, log: [{ who: 'zakharov', order: id, text: patch.st ? `Статус «${name}»: ${MST[patch.st].toLowerCase()}` : `Поставщик сдвинул «${name}» на ${fd(dn(patch.eta))}` }] }),
    applyNeed: (id, need) => commit((s) => applyNeed(s.orders.find((z) => z.id === id), need),
      { title: `Даты поставки для ${id} обновлены`, log: [{ who: 'zakharov', order: id, text: `Согласовал поставку: ${Object.entries(need).map(([n, d]) => `«${n}» к ${fd(d)}`).join(', ')}` }] }),
    both: (id, need, to) => commit((s) => { const k = s.orders.findIndex((z) => z.id === id); applyNeed(s.orders[k], need); const [x] = s.orders.splice(k, 1); s.orders.splice(to, 0, x); },
      { title: `${id}: поставка ускорена, заказ поднят в очереди`, log: [{ who: 'mironov', order: id, text: `Поднял заказ на ${to + 1}-е место и согласовал ускоренную поставку` }] }),
    setDeadline: (id, dl) => commit((s) => { s.orders.find((z) => z.id === id).dl = dl; }, { title: `${id}: срок по договору ${fd(dn(dl))}`, log: [{ who: orders.find((o) => o.id === id)?.mgr, order: id, text: `Изменил срок по договору на ${fd(dn(dl))}` }] }),
    setCap: (wid, cap) => commit((s) => { s.wcs.find((w) => w.id === wid).cap = cap; }, { title: `${W[wid].name}: ${cap} ч в день`, log: [{ who: 'mironov', text: `Мощность участка «${W[wid].name}»: ${cap} ч в день` }] }),
    setSat: (wid, v) => commit((s) => { s.wcs.find((w) => w.id === wid).sat = v; }, { title: `${W[wid].name}: ${v ? 'работаем' : 'не работаем'} в субботу`, log: [{ who: 'mironov', text: `${W[wid].name}: ${v ? 'рабочие субботы' : 'без суббот'}` }] }),
    setNorm: (tid, k, v) => commit((s) => { s.tpls.find((t) => t.id === tid).r[k] = v; }, { title: 'Норма обновлена', quiet: true }),
    addOrder: (o, pos) => commit((s) => { s.orders.splice(pos ?? s.orders.length, 0, o); },
      { title: `${o.id} запущен в производство`, log: [{ who: 'robot', order: o.id, text: `Создан из сделки №${o.deal} на стадии «Договор и предоплата»` }] }),
    undo: () => dispatch({ type: 'undo' }),
    reset: () => dispatch({ type: 'reset' }),
  }), [commit, dispatch, orders, W, toast]);
}

// «Что решить сегодня»: перебор вариантов спасти опаздывающие заказы
export function useDecisions() {
  const { st, orders, W } = useStore();
  return useMemo(() => {
    const out = [];
    const late = orders.filter((o) => o.state === 'late');
    const n0 = late.length;
    const sim = (mut) => { const t = st.orders.map(strip); mut(t); plan(t, clone(st.wcs)); return t; };
    for (const o of late) {
      const i = orders.indexOf(o);
      const mw = o.st.filter((s) => !s.done && s.matWait);
      let mfix = null;
      if (mw.length) {
        const need = {}; let tx;
        for (let it = 0; it < 4; it++) {
          const t = sim((a) => applyNeed(a[i], need)); tx = t[i];
          const blk = tx.st.filter((s) => !s.done && s.matWait); if (!blk.length) break;
          for (const s of blk) for (const m of s.matWait.mats) need[m.n] = Math.max(TODAY, prevWork(s.ready - 1));
        }
        mfix = { need, ok: tx.state !== 'late' };
      }
      let up = null;
      for (let p = i - 1; p >= 0 && !up; p--) {
        let x;
        const t = sim((a) => { [x] = a.splice(i, 1); a.splice(p, 0, x); });
        if (x.state !== 'late' && t.filter((z) => z.state === 'late').length < n0) up = { p, before: orders[p] };
      }
      let both = null;
      if (mfix && !mfix.ok) for (let p = i - 1; p >= 0 && !both; p--) {
        let x;
        const t = sim((a) => { applyNeed(a[i], mfix.need); [x] = a.splice(i, 1); a.splice(p, 0, x); });
        if (x.state !== 'late' && t.filter((z) => z.state === 'late').length < n0) both = { p, before: orders[p] };
      }
      const worst = o.st.filter((s) => !s.done).map((s) => ({ s, L: loss(s, W) })).sort((a, b) => b.L.t - a.L.t)[0];
      const why = worst && worst.L.t ? `теряет ${worst.L.t} ${plural(worst.L.t, 'рабочий день', 'рабочих дня', 'рабочих дней')} на участке «${W[worst.s.w].s}» — он занят заказами выше в очереди` : 'стоит в очереди за заказами выше';
      const names = mfix ? Object.entries(mfix.need).map(([n, d]) => `«${n}» ${d <= TODAY ? 'уже сегодня' : `к ${fd(d)}`}`).join(', ') : '';
      const base = { tone: 'critical', order: o, title: `${o.id} · ${o.cl} опаздывает на ${-o.slack} ${plural(o.slack, 'рабочий день', 'рабочих дня', 'рабочих дней')}` };
      if (mfix && mfix.ok) out.push({ ...base, text: `Ждёт материал. Чтобы успеть, нужна поставка ${names}.`, action: { label: 'Поставщик подтвердил даты', kind: 'need', id: o.id, need: mfix.need } });
      else if (up) out.push({ ...base, text: `Заказ ${why}. Поставьте его ${up.p + 1}-м, перед ${up.before.id}: он успевает, и никто другой не начинает опаздывать.`, action: { label: `Поставить ${up.p + 1}-м`, kind: 'move', id: o.id, to: up.p } });
      else if (both) out.push({ ...base, text: `Две причины — материал и очередь. Если придёт ${names} и поставить заказ ${both.p + 1}-м, перед ${both.before.id}, — успевает.`, action: { label: 'Сделать оба шага', kind: 'both', id: o.id, need: mfix.need, to: both.p } });
      else if (mfix) out.push({ ...base, text: `Ждёт материал (${names}), но и с ним опоздает. Добавьте часы на загруженном участке или согласуйте с клиентом ${fd(o.ship)}.`, action: { label: 'Открыть загрузку цеха', kind: 'go', to: 'shop' } });
      else out.push({ ...base, text: `Перестановкой в очереди не спасти. Добавьте часы на загруженном участке или согласуйте с клиентом ${fd(o.ship)}.`, action: { label: 'Открыть загрузку цеха', kind: 'go', to: 'shop' } });
    }
    const today = []; orders.forEach((o) => o.m.forEach((m) => { if (m.st === 'need' && m.orderBy != null && m.orderBy <= TODAY + 1) today.push(m); }));
    if (today.length) out.push({ tone: 'warning', title: `Заказать сегодня–завтра: ${today.length} ${plural(today.length, 'позиция', 'позиции', 'позиций')}`, text: `${today.slice(0, 3).map((m) => `«${m.n}»`).join(', ')}${today.length > 3 ? ' и др.' : ''}. Иначе сдвинутся сроки заказов.`, action: { label: 'Открыть снабжение', kind: 'go', to: 'supply' } });
    const ny = orders.filter((o) => o.dln < dn('2026-12-31') && o.ship > dn('2026-12-30'));
    if (ny.length) out.push({ tone: 'warning', title: 'Новогодние каникулы', text: `Последняя отгрузка в 2026 году — 30 декабря, следующая — 11 января. За праздники ${plural(ny.length, 'уезжает', 'уезжают', 'уезжают')} ${ny.length} ${plural(ny.length, 'заказ', 'заказа', 'заказов')} со сроком в декабре: ${ny.map((x) => x.id).join(', ')}.` });
    if (!n0) out.unshift({ tone: 'good', title: 'Все заказы успевают', text: 'Опозданий по прогнозу нет. Следите за заказами «впритык».' });
    return out;
  }, [st, orders, W]);
}
