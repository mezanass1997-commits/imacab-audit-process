import { CalendarClock, Camera, Factory, MapPin, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { catById } from '../lib/constants';
import { targetLabel, type AppData } from '../lib/data';
import { isLate } from '../lib/filters';
import type { Ecart } from '../lib/types';
import { fmtDate } from '../lib/utils';
import { GraviteBadge, RefBadge, StatutBadge } from './ui';

export function EcartCard({ e, data }: { e: Ecart; data: AppData }) {
  const cat = catById(e.categoryId);
  const zone = data.zoneMap.get(e.zoneId);
  const late = isLate(e);
  return (
    <Link to={`/ecart/${e.id}`} className="card block p-3.5 active:scale-[.995]" style={{ borderLeft: `5px solid ${cat.color}` }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">
            <span className="font-mono">{e.ref}</span>
            <span>·</span>
            <span>{fmtDate(e.date)}</span>
          </div>
          <div className="mt-0.5 font-bold leading-snug">{e.titre}</div>
        </div>
        <GraviteBadge g={e.gravite} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold text-white" style={{ background: zone?.color ?? '#64748b' }}>
          <MapPin size={12} />{zone?.code ?? '?'}
        </span>
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-700 dark:bg-ink-800 dark:text-slate-200">
          <Factory size={12} />{targetLabel(e, data)}
        </span>
        <RefBadge r={e.referentiel} />
        <span className="rounded-md px-2 py-0.5 font-semibold" style={{ background: cat.color + '1f', color: cat.color }}>{cat.name}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          {e.responsable && <span className="inline-flex items-center gap-1"><User size={13} />{e.responsable}</span>}
          {e.delai && <span className={'inline-flex items-center gap-1 ' + (late ? 'font-bold text-red-600' : '')}><CalendarClock size={13} />{fmtDate(e.delai)}</span>}
          {e.photoIds.length > 0 && <span className="inline-flex items-center gap-1"><Camera size={13} />{e.photoIds.length}</span>}
        </div>
        <StatutBadge s={e.statut} late={late} />
      </div>
    </Link>
  );
}
