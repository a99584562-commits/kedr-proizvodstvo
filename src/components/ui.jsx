import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, CheckCircle2, Info, OctagonAlert, Clock } from 'lucide-react';
import { PEOPLE } from '../data/seed.js';

export const cx = (...a) => a.filter(Boolean).join(' ');

// Статус всегда = иконка + подпись + цвет
const TONES = {
  critical: { cls: 'bg-crit-50 text-crit-700 ring-crit-500/20', Icon: OctagonAlert },
  warning: { cls: 'bg-warn-50 text-warn-700 ring-warn-500/25', Icon: AlertTriangle },
  good: { cls: 'bg-good-50 text-good-700 ring-good-500/20', Icon: CheckCircle2 },
  info: { cls: 'bg-info-50 text-info-700 ring-info-500/20', Icon: Info },
  neutral: { cls: 'bg-ink-100 text-ink-600 ring-ink-300/40', Icon: null },
  brand: { cls: 'bg-brand-50 text-brand-700 ring-brand-500/25', Icon: null },
  wait: { cls: 'bg-warn-50 text-warn-700 ring-warn-500/25', Icon: Clock },
};

export function Badge({ tone = 'neutral', icon = true, children, className }) {
  const t = TONES[tone] || TONES.neutral;
  const Icon = icon && t.Icon;
  return (
    <span className={cx('chip ring-1 ring-inset', t.cls, className)}>
      {Icon && <Icon size={13} strokeWidth={2.2} />}
      {children}
    </span>
  );
}

export const STATE_META = {
  late: { tone: 'critical', label: 'Опаздывает', order: 0 },
  tight: { tone: 'warning', label: 'Впритык', order: 1 },
  ok: { tone: 'good', label: 'В срок', order: 2 },
};
export function StateBadge({ o, short }) {
  const m = STATE_META[o.state];
  const txt = short ? (o.state === 'late' ? `−${-o.slack} дн.` : o.state === 'tight' ? 'впритык' : `+${o.slack} дн.`) : m.label;
  return <Badge tone={m.tone}>{txt}</Badge>;
}

export function Avatar({ id, size = 26 }) {
  const p = PEOPLE[id];
  if (!p) return null;
  const ini = p.name.split(/[\s.]+/).filter(Boolean).map((x) => x[0]).slice(0, 2).join('');
  return (
    <span
      title={`${p.name} · ${p.role}`}
      className="inline-flex shrink-0 items-center justify-center rounded-full text-white font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(160deg, ${p.hue}, ${p.hue}cc)`, boxShadow: '0 0 0 2px #fff' }}
    >
      {ini}
    </span>
  );
}

export function Person({ id, sub, size = 24 }) {
  const p = PEOPLE[id];
  if (!p) return <span className="text-ink-400">—</span>;
  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      <Avatar id={id} size={size} />
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] text-ink-800">{p.name}</span>
        {sub !== false && <span className="block truncate text-[11.5px] text-ink-500">{sub || p.role}</span>}
      </span>
    </span>
  );
}

export function Segmented({ value, onChange, options, size = 'md' }) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded-full bg-ink-100/80 p-1 ring-1 ring-inset ring-ink-200/60">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'shrink-0 rounded-full font-medium transition-all whitespace-nowrap',
            size === 'sm' ? 'h-7 px-3 text-[12.5px]' : 'h-8 px-3.5 text-[13.5px]',
            value === o.value ? 'bg-white text-ink-900 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_10px_-4px_rgba(0,0,0,0.15)]' : 'text-ink-500 hover:text-ink-800',
          )}
        >
          {o.label}
          {o.count != null && <span className={cx('ml-1.5 num', value === o.value ? 'text-ink-500' : 'text-ink-400')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function StatTile({ label, value, sub, tone, icon: Icon, onClick, active }) {
  const ring = { critical: 'from-crit-500/12', warning: 'from-warn-500/14', good: 'from-good-500/10', info: 'from-info-500/10', brand: 'from-brand-500/14' }[tone] || 'from-ink-500/5';
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx('card text-left p-5 overflow-hidden transition-shadow', onClick && 'hover:shadow-lift cursor-pointer', active && 'ring-2 ring-brand-400/70')}
    >
      <div className={cx('pointer-events-none absolute inset-0 rounded-[22px] bg-gradient-to-br to-transparent', ring)} />
      <div className="relative flex items-center gap-2 text-[13px] font-medium text-ink-600">
        {Icon && <Icon size={16} strokeWidth={2.1} />}
        {label}
      </div>
      <div className="relative mt-2 text-[30px] leading-none font-semibold tracking-[-0.02em] text-ink-900">{value}</div>
      {sub && <div className="relative mt-2 text-[12.5px] leading-snug text-ink-500">{sub}</div>}
    </Tag>
  );
}

export function SectionTitle({ title, sub, right }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-500">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function PageHeader({ title, sub, right, kicker, help, back }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        {back}
        {kicker && <div className="label mb-1.5 text-brand-700">{kicker}</div>}
        <div className="flex items-center gap-2.5">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink-900">{title}</h1>
          {help}
        </div>
        {sub && <div className="mt-1.5 max-w-3xl text-[14px] leading-relaxed text-ink-600">{sub}</div>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 520 }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/30" onClick={onClose} />
      <div className="pop relative card-solid w-full p-6 max-h-[90vh] overflow-y-auto scroll-thin" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[18px] font-semibold text-ink-900">{title}</h3>
          <button type="button" onClick={onClose} className="text-ink-400 hover:text-ink-700" aria-label="Закрыть"><X size={18} /></button>
        </div>
        <div className="mt-4">{children}</div>
        {footer && <div className="mt-6 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((t) => {
    const id = Math.random().toString(36).slice(2);
    setItems((x) => [...x.slice(-2), { id, ...t }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.ms || 6000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 w-[400px] max-w-[calc(100vw-40px)]">
          {items.map((t) => (
            <div key={t.id} className="pop card-solid px-4 py-3 flex gap-3 items-start">
              <span className={cx('mt-0.5', t.tone === 'error' ? 'text-crit-500' : t.tone === 'info' ? 'text-info-500' : 'text-good-500')}>
                {t.tone === 'error' ? <OctagonAlert size={18} /> : t.tone === 'info' ? <Info size={18} /> : <CheckCircle2 size={18} />}
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-medium text-ink-900">{t.title}</div>
                {t.text && <div className="mt-0.5 text-[13px] text-ink-600 leading-snug">{t.text}</div>}
              </div>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function Empty({ title, sub }) {
  return (
    <div className="py-14 text-center">
      <div className="text-[15px] font-medium text-ink-700">{title}</div>
      {sub && <div className="mt-1 text-[13px] text-ink-500">{sub}</div>}
    </div>
  );
}

// Подсказка для графиков: следует за курсором внутри контейнера
export function useTip() {
  const [tip, setTip] = useState(null);
  const ref = useRef(null);
  const show = (e, content) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    setTip({ x: e.clientX - box.left, y: e.clientY - box.top, w: box.width, content });
  };
  const hide = () => setTip(null);
  const node = tip && (
    <div
      className="pointer-events-none absolute z-20 rounded-xl bg-white px-3 py-2 text-[12.5px] leading-snug shadow-lift ring-1 ring-ink-900/5"
      style={{ left: Math.max(0, Math.min(tip.x + 14, tip.w - 260)), top: Math.max(0, tip.y + 16), width: 250 }}
    >
      {tip.content}
    </div>
  );
  return { ref, show, hide, node };
}

export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
