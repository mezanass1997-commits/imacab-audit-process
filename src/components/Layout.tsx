import { ClipboardPlus, Factory, FileDown, LayoutDashboard, ListChecks, Settings, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { cx } from '../lib/utils';

const NAV = [
  { to: '/', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard, end: true },
  { to: '/ecart/nouveau', label: 'Nouvel écart', short: 'Saisie', icon: ClipboardPlus },
  { to: '/ecarts', label: 'Écarts', short: 'Écarts', icon: ListChecks },
  { to: '/machines', label: 'Zones & machines', short: 'Machines', icon: Factory },
  { to: '/export', label: 'Export Excel / PPT', short: 'Export', icon: FileDown },
  { to: '/parametres', label: 'Paramètres', short: 'Paramètres', icon: Settings },
];

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true);
    const b = () => setOn(false);
    window.addEventListener('online', a);
    window.addEventListener('offline', b);
    return () => {
      window.removeEventListener('online', a);
      window.removeEventListener('offline', b);
    };
  }, []);
  return on;
}

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex shrink-0 items-center rounded-lg bg-white px-2 py-1">
        <img src="./logo-imacab.png" alt="IMACAB" className="h-6 w-auto" />
      </span>
      <div className="min-w-0 leading-tight">
        <div className="text-[15px] font-extrabold tracking-wide text-white">AUDIT PROCESS</div>
        <div className="truncate text-[10px] font-semibold uppercase tracking-widest text-slate-400">Suivi des écarts d'audit</div>
      </div>
    </div>
  );
}

export function Layout() {
  const online = useOnline();
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 border-r border-ink-800 bg-ink-900 p-4 lg:flex">
        <Brand />
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] font-semibold transition', isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-ink-800')}>
              <n.icon size={20} />{n.label}
            </NavLink>
          ))}
        </nav>
        {!online && <div className="mt-auto flex items-center gap-2 text-sm font-semibold text-amber-300"><WifiOff size={16} />Hors ligne – données locales</div>}
      </aside>

      <header style={{ paddingTop: 'env(safe-area-inset-top)', height: 'calc(3.5rem + env(safe-area-inset-top))' }} className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-ink-900 px-4 text-white shadow lg:hidden">
        <Brand />
        <div className="flex items-center gap-1">
          {!online && <span className="flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300"><WifiOff size={14} />Hors ligne</span>}
          <NavLink to="/parametres" aria-label="Paramètres" className={({ isActive }) => cx('rounded-xl p-2.5', isActive ? 'bg-brand-600' : 'hover:bg-ink-800')}>
            <Settings size={22} />
          </NavLink>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 lg:pb-10 lg:pt-8">
        <Outlet />
      </main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-ink-800 dark:bg-ink-900/95 lg:hidden">
        <div className="grid grid-cols-5">
          {NAV.slice(0, 5).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => cx('flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold', isActive ? 'text-brand-600 dark:text-brand-400' : 'text-slate-500 dark:text-slate-400')}>
              {({ isActive }) => (
                <>
                  <span className={cx('rounded-full px-4 py-1', isActive && 'bg-brand-50 dark:bg-brand-500/15')}><n.icon size={22} /></span>
                  {n.short}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
