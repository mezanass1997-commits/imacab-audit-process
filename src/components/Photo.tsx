import { useLiveQuery } from 'dexie-react-hooks';
import { ImageOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { cx } from '../lib/utils';

export function usePhotoUrl(id: string) {
  const photo = useLiveQuery(() => db.photos.get(id), [id]);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) return;
    const u = URL.createObjectURL(photo.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [photo]);
  return { url, missing: photo === undefined ? false : !photo };
}

export function PhotoThumb({ id, className, onClick }: { id: string; className?: string; onClick?: () => void }) {
  const { url } = usePhotoUrl(id);
  return (
    <button type="button" onClick={onClick} className={cx('overflow-hidden rounded-xl bg-slate-200 dark:bg-ink-800', className)}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <ImageOff className="m-auto text-slate-400" size={20} />}
    </button>
  );
}

export function PhotoViewer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { url } = usePhotoUrl(id ?? '');
  if (!id) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-3" onClick={onClose}>
      {url && <img src={url} alt="" className="max-h-full max-w-full rounded-lg" />}
    </div>
  );
}
