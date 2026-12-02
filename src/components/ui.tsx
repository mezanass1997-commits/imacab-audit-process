import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { gravById, refById, statutById } from '../lib/constants';
import { cx } from '../lib/utils';

export function Modal({ open, onClose, title, children, footer, wide }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div className={cx('relative flex max-h-[94dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-ink-900 sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 pb-3 pt-4 dark:border-ink-700">
          <h2 className="text-lg font-bold leading-tight">{title}</h2>
          <button className="btn-ghost !min-h-[44px] !px-2.5" onClick={onClose} aria-label="Fermer"><X size={22} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <div className="safe-bottom flex gap-2 border-t border-slate-200 px-4 py-3 dark:border-ink-700">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ open, title, text, confirmLabel = 'Confirmer', danger, onConfirm, onClose }: {
  open: boolean; title: string; text: ReactNode; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}
      footer={<>
        <button className="btn-secondary flex-1" onClick={onClose}>Annuler</button>
        <button className={cx(danger ? 'btn-danger' : 'btn-primary', 'flex-1')} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</button>
      </>}>
      <div className="text-slate-600 dark:text-slate-300">{text}</div>
    </Modal>
  );
}

const TONES = {
  default: 'text-slate-500 bg-slate-100 dark:bg-ink-800 dark:text-slate-300',
  blue: 'text-brand-600 bg-brand-50 dark:bg-brand-500/15 dark:text-brand-400',
  red: 'text-red-600 bg-red-50 dark:bg-red-500/15 dark:text-red-400',
  amber: 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400',
  green: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400',
};

export function Kpi({ label, value, sub, icon, tone = 'default', onClick }: {
  label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: keyof typeof TONES; onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={cx('card flex min-w-0 flex-col gap-2 p-3.5 text-left', onClick && 'active:scale-[.99]')}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-bold uppercase leading-tight tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
        {icon && <span className={cx('shrink-0 rounded-lg p-1.5', TONES[tone])}>{icon}</span>}
      </div>
      <div className="text-[26px] font-extrabold leading-none tabular-nums">{value}</div>
      {sub && <div className="truncate text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </Tag>
  );
}

export function Progress({ value, className, color }: { value: number; className?: string; color?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-ink-700', className)}>
      <div className="h-full rounded-full transition-all" style={{ width: `${v}%`, background: color ?? (v >= 100 ? '#059669' : '#1d64c9') }} />
    </div>
  );
}

export const GraviteBadge = ({ g }: { g: string }) => {
  const x = gravById(g);
  return <span className={cx('whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold', x.cls)}>{x.label}</span>;
};

export const StatutBadge = ({ s, late }: { s: string; late?: boolean }) => {
  const x = statutById(s);
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cx('whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold', x.cls)}>{x.label}</span>
      {late && <span className="whitespace-nowrap rounded-md bg-red-600 px-2 py-0.5 text-xs font-bold text-white">En retard</span>}
    </span>
  );
};

export const RefBadge = ({ r }: { r: string }) => {
  const x = refById(r);
  return (
    <span className="whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: x.color }} title={x.label}>
      ISO {x.id}
    </span>
  );
};

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      {icon && <div className="text-slate-400">{icon}</div>}
      <div className="text-lg font-bold">{title}</div>
      {text && <div className="max-w-md text-sm text-slate-500 dark:text-slate-400">{text}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function PageTitle({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {sub && <div className="text-sm text-slate-500 dark:text-slate-400">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div className="fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-8">
      <div className="rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white shadow-2xl dark:bg-white dark:text-ink-900">{msg}</div>
    </div>
  );
}
