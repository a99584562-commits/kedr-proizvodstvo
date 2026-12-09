import { dt, wday } from './engine.js';

const MG = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MGF = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const MN = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export const MNF = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
export const fd = (n) => { const x = dt(n); return `${x.getUTCDate()} ${MG[x.getUTCMonth()]}`; };
export const fdf = (n) => { const x = dt(n); return `${x.getUTCDate()} ${MGF[x.getUTCMonth()]}`; };
export const fdw = (n) => `${fd(n)}, ${WD[wday(n)]}`;
export const fds = (n) => { const x = dt(n); return `${String(x.getUTCDate()).padStart(2, '0')}.${String(x.getUTCMonth() + 1).padStart(2, '0')}`; };
export const plural = (n, a, b, c) => { n = Math.abs(n); const t = n % 10, h = n % 100; return t === 1 && h !== 11 ? a : t >= 2 && t <= 4 && (h < 10 || h >= 20) ? b : c; };
export const fh = (h) => `${(Math.round(h * 10) / 10).toLocaleString('ru-RU')} ч`;
export const nf = (v) => Math.round(v).toLocaleString('ru-RU');
export const rub = (v) => (v >= 1e6 ? `${(v / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} млн ₽` : `${nf(v / 1e3)} тыс. ₽`);
export const wdTxt = (n) => `${n} ${plural(n, 'рабочий день', 'рабочих дня', 'рабочих дней')}`;
export const slk = (s) => `${s >= 0 ? '+' : '−'}${Math.abs(s)} дн.`;
