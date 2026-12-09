// Расчёт плана цеха: прямое планирование с конечной мощностью участков.
// День 0 = пн 7 декабря 2026 (UTC — без сдвигов часовых поясов).
export const E0 = Date.UTC(2026, 11, 7);
export const dn = (s) => { const [y, m, d] = s.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - E0) / 864e5); };
export const dt = (n) => new Date(E0 + n * 864e5);
export const iso = (n) => { const x = dt(n); return `${x.getUTCFullYear()}-${String(x.getUTCMonth() + 1).padStart(2, '0')}-${String(x.getUTCDate()).padStart(2, '0')}`; };
export const TODAY = dn('2026-12-09');
// Производственный календарь (демо): 31 декабря и 1–8 января — нерабочие
export const HOLIDAYS = ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'];
export const HOL = new Set(HOLIDAYS.map(dn));
export const wday = (n) => dt(n).getUTCDay();
export const isWork = (n, wc) => { if (HOL.has(n)) return false; const w = wday(n); if (w === 0) return false; if (w === 6) return !!(wc && wc.sat); return true; };
export const nextWork = (n) => { while (!isWork(n)) n++; return n; };
export const prevWork = (n) => { while (!isWork(n)) n--; return n; };
export const wdBetween = (a, b) => { let c = 0; if (b >= a) { for (let i = a + 1; i <= b; i++) if (isWork(i)) c++; return c; } for (let i = b + 1; i <= a; i++) if (isWork(i)) c--; return c; };
export const wdc = (a, b, w) => { let c = 0; for (let d = a; d <= b; d++) if (isWork(d, w)) c++; return c; };

export const ROUTE = ['kd', 'rsk', 'krm', 'prs', 'pkr', 'sb', 'up'];

export function matReady(m) {
  if (m.st === 'stock' || m.st === 'issued') return -999;
  if (m.st === 'need') return nextWork(TODAY + m.lead + 1);
  return nextWork(dn(m.eta) + 1);
}

export function plan(orders, wcs) {
  const W = Object.fromEntries(wcs.map((w) => [w.id, w]));
  const load = {}, jobs = {};
  wcs.forEach((w) => { load[w.id] = {}; jobs[w.id] = {}; });
  const LIM = TODAY + 240;
  for (const o of orders) {
    const route = ROUTE.filter((k) => o.r[k]);
    const idx = route.indexOf(o.at);
    o.st = [];
    let back = prevWork(TODAY - 1);
    const cur = W[o.at];
    let curStart = TODAY;
    if (o.p > 0) { let k = Math.max(1, Math.ceil(o.r[o.at] * o.p / Math.min(cur.one || cur.cap, 8))); curStart = TODAY; while (k > 0) { curStart--; if (isWork(curStart)) k--; } back = prevWork(curStart - 1); }
    for (let i = idx - 1; i >= 0; i--) {
      const k = route[i], w = W[k];
      let days = Math.max(1, Math.ceil(o.r[k] / Math.min(w.one || w.cap, 8))); const e = back; let s = back;
      while (days > 1) { s--; if (isWork(s)) days--; }
      o.st.unshift({ w: k, s, e, h: o.r[k], hTot: o.r[k], done: true });
      back = prevWork(s - 1 - (w.lag || 0));
    }
    let ready = TODAY;
    for (let i = idx; i < route.length; i++) {
      const k = route[i], w = W[k];
      let h = o.r[k] * (i === idx ? 1 - o.p : 1);
      const mats = o.m.filter((m) => m.f === k);
      const mr = Math.max(-999, ...mats.map(matReady));
      const start = Math.max(ready, mr);
      let d = start, first = null, last = null; const cap1 = w.one || w.cap;
      while (h > 1e-6 && d < LIM) {
        if (isWork(d, w)) {
          const free = w.cap - (load[k][d] || 0);
          const t = Math.min(free, h, cap1);
          if (t > 1e-6 && (t >= 0.5 || t >= h - 1e-6)) {
            load[k][d] = (load[k][d] || 0) + t;
            (jobs[k][d] = jobs[k][d] || []).push({ o: o.id, h: t, cur: i === idx });
            h -= t; if (first === null) first = d; last = d;
          }
        }
        d++;
      }
      if (first === null) { first = last = start; }
      const blk = mats.filter((m) => matReady(m) > ready);
      o.st.push({ w: k, s: first, e: last, h: o.r[k] * (i === idx ? 1 - o.p : 1), hTot: o.r[k], cur: i === idx, p: i === idx ? o.p : 0,
        ready, matWait: mr > ready ? { from: ready, to: mr, mats: blk } : null, queue: first > start ? first - start : 0, qFrom: start });
      ready = last + 1 + (w.lag || 0);
    }
    o.cs = curStart;
    o.fin = o.st[o.st.length - 1].e;
    o.ship = nextWork(o.fin + 1);
    o.dln = dn(o.dl);
    o.slack = wdBetween(o.ship, o.dln);
    o.state = o.slack >= 2 ? 'ok' : o.slack >= 0 ? 'tight' : 'late';
  }
  for (const o of orders) for (const m of o.m) {
    const s = o.st.find((x) => x.w === m.f);
    m.needBy = s ? (s.done ? null : (s.matWait && s.matWait.mats.includes(m) ? s.ready : s.s)) : null;
    m.ready = matReady(m);
    m.orderBy = m.needBy != null ? m.needBy - m.lead - 1 : null;
    m.block = !!(s && s.matWait && s.matWait.mats.includes(m));
  }
  return { load, jobs };
}

// Потери времени на этапе: ожидание участка + растяжение из-за общей мощности
export function loss(s, W) {
  const w = W[s.w], q = s.queue ? wdc(s.qFrom, s.s - 1, w) : 0, n = wdc(s.s, s.e, w), m = Math.max(1, Math.ceil(s.h / (w.one || w.cap) - 1e-6));
  return { q, sh: Math.max(0, n - m), n, m, t: q + Math.max(0, n - m) };
}
