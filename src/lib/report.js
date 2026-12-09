// Условные данные для аналитики: 24 месяца (дек 2024 — ноя 2026) по трём направлениям
import { MN, MNF } from './format.js';

export const RCATS = {
  kitchen: { n: 21, avg: 420e3, late: 0.12, cr: 0.065, w: [3, 3, 2, 2, 4, 2], cl: 11 },
  wardrobe: { n: 26, avg: 165e3, late: 0.07, cr: 0.045, w: [2, 3, 4, 2, 0, 2], cl: 7 },
  office: { n: 4, avg: 720e3, late: 0.09, cr: 0.055, w: [4, 2, 2, 3, 1, 1], cl: 9 },
};
export const REASONS = ['Повреждение при доставке', 'Скол или брак кромки', 'Не совпали размеры', 'Фурнитура', 'Дефект покраски', 'Ошибка монтажа'];
const SEAS = [0.62, 0.78, 0.95, 1, 0.9, 0.74, 0.7, 0.86, 1.05, 1.2, 1.3, 1.24];
const MONTHS = Array.from({ length: 26 }, (_, k) => ({ y: 2024 + Math.floor((9 + k) / 12), m: (9 + k) % 12 }));

export const REP = (() => {
  let seed = 20261209; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const out = {};
  for (const [c, f] of Object.entries(RCATS)) {
    const signed = MONTHS.map(({ m }, k) => Math.max(1, Math.round(f.n * SEAS[m] * (1 + 0.011 * k) * (0.88 + r() * 0.24))));
    out[c] = MONTHS.map(({ m }, k) => {
      const shN = k < 2 ? signed[k] : Math.round(0.6 * signed[k - 1] + 0.4 * signed[k - 2]);
      const peak = m >= 9 ? 1 : 0, late = Math.round(shN * (f.late + 0.08 * peak + r() * 0.04)), compl = Math.round(shN * (f.cr + 0.015 * peak + r() * 0.02));
      const tw = f.w.reduce((a, b) => a + b, 0), rs = [0, 0, 0, 0, 0, 0];
      for (let q = 0; q < compl; q++) { let x = r() * tw, j = 0; while (j < 5 && x >= f.w[j]) { x -= f.w[j]; j++; } rs[j]++; }
      const s = signed[k];
      return { sales: s * f.avg * (0.93 + r() * 0.14), ship: shN * f.avg * (0.93 + r() * 0.14), shN, late, compl, rs, leads: Math.round(s / (0.17 + r() * 0.05)), zam: Math.round(s / (0.42 + r() * 0.08)), pr: Math.round(s / (0.66 + r() * 0.08)), sig: s, cl: f.cl * compl };
    }).slice(2);
  }
  return out;
})();
const M2 = MONTHS.slice(2);
export const LABELS = M2.map(({ y, m }) => `${MN[m]}${m === 0 || m === 11 ? ` ${String(y).slice(2)}` : ''}`);
export const LABELS_FULL = M2.map(({ y, m }) => `${MNF[m]} ${y}`);

export function rows(cat) {
  const cats = cat === 'all' ? Object.keys(RCATS) : [cat];
  return LABELS.map((lab, k) => {
    const o = { lab, labFull: LABELS_FULL[k], sales: 0, ship: 0, shN: 0, late: 0, compl: 0, rs: [0, 0, 0, 0, 0, 0], leads: 0, zam: 0, pr: 0, sig: 0, cl: 0 };
    for (const c of cats) { const x = REP[c][k]; for (const f of ['sales', 'ship', 'shN', 'late', 'compl', 'leads', 'zam', 'pr', 'sig', 'cl']) o[f] += x[f]; x.rs.forEach((v, j) => { o.rs[j] += v; }); }
    return o;
  });
}
export const agg = (rs) => rs.reduce((a, x) => { for (const f of ['sales', 'ship', 'shN', 'late', 'compl', 'leads', 'zam', 'pr', 'sig', 'cl']) a[f] += x[f]; x.rs.forEach((v, j) => { a.rs[j] += v; }); return a; }, { sales: 0, ship: 0, shN: 0, late: 0, compl: 0, leads: 0, zam: 0, pr: 0, sig: 0, cl: 0, rs: [0, 0, 0, 0, 0, 0] });
