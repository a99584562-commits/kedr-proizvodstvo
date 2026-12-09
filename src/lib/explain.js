import { loss, dn } from './engine.js';
import { fd, plural } from './format.js';
import { CLIENT_STAGE } from '../data/seed.js';

// Причины текущего срока заказа — простыми словами
export function reasons(o, W) {
  const r = [];
  for (const s of o.st) {
    if (s.done) continue;
    const w = W[s.w], L = loss(s, W);
    if (s.matWait) r.push({ tone: 'warning', text: `«${w.s}» ждёт ${s.matWait.mats.map((m) => `«${m.n}»${m.st === 'need' ? ' (ещё не заказан)' : ` (поставка ${fd(dn(m.eta))})`}`).join(', ')} — до ${fd(s.matWait.to)}` });
    if (L.q) r.push({ tone: 'info', text: `Ждёт свободный участок «${w.s}»: ${L.q} ${plural(L.q, 'рабочий день', 'рабочих дня', 'рабочих дней')} — там заказы выше в очереди` });
    if (L.sh) r.push({ tone: 'info', text: `«${w.s}» делит мощность с заказами выше: ${L.n} ${plural(L.n, 'рабочий день', 'рабочих дня', 'рабочих дней')} вместо ${L.m}` });
  }
  if (o.st.some((s) => !s.done && W[s.w].lag)) r.push({ tone: 'neutral', text: 'Сушка фасадов после покраски — 2 дня' });
  if (o.ship - o.fin > 3) r.push({ tone: 'neutral', text: 'Отгрузка переносится через выходные и праздники' });
  return r.length ? r : [{ tone: 'good', text: 'Ничего не ждёт: этапы идут друг за другом' }];
}

export const clientMsg = (o) => `Здравствуйте! Ваш заказ «${o.it}» в работе, сейчас идёт этап «${CLIENT_STAGE[o.at]}». Плановая дата готовности к отгрузке — ${fd(o.ship)}${o.state === 'late' ? '. Мы ищем способ ускорить и сообщим, если получится раньше' : ''}. Если что-то изменится, сразу напишем.`;

export const stageState = (s) => (s.done ? 'done' : s.cur ? 'cur' : s.matWait ? 'wait' : s.queue ? 'queue' : 'plan');
