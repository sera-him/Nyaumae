import { useMemo, useState } from 'react';
import { Navigation, Search, X } from 'lucide-react';
import { ENTITIES_BY_ZONE, ZONES } from '@/game/openWorld/atlas';
import type { ZoneId } from '@/game/openWorld/types';
import { useLocale } from '@/hooks/useLocale';

interface DirectoryPanelProps {
  scope: 'site' | ZoneId;
  onOpen: (id: string) => void;
  onTravel: (id: string) => void;
}

export default function DirectoryPanel({ scope, onOpen, onTravel }: DirectoryPanelProps) {
  const en = useLocale() === 'en';
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();

  const zones = useMemo(
    () => (scope === 'site' ? ZONES : ZONES.filter((zone) => zone.id === scope)),
    [scope],
  );

  return (
    <div className="ow-directory">
      {scope === 'site' && (
        <video className="mb-4 h-32 w-full rounded-xl object-cover" muted loop playsInline controls preload="none"
          src="/media/home/portal-ambient.mp4" poster="/media/home/portal-ambient-poster.webp"
          aria-label={en ? 'View from the central hub' : '星界馆风景'} />
      )}
      <div className="ow-map-search">
        <Search size={15} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={en ? 'Filter destinations…' : '筛选去处…'}
          aria-label={en ? 'Filter destinations' : '筛选去处'}
        />
        {query && <button onClick={() => setQuery('')} aria-label={en ? 'Clear' : '清除'}><X size={14} /></button>}
      </div>

      {zones.map((zone) => {
        const list = ENTITIES_BY_ZONE[zone.id].filter((entity) => (
          !needle
          || entity.label.zh.toLowerCase().includes(needle)
          || entity.label.en.toLowerCase().includes(needle)
          || entity.caption.toLowerCase().includes(needle)
        ));
        if (list.length === 0) return null;
        return (
          <section key={zone.id} className="ow-directory-zone" style={{ '--district': zone.cssColor } as React.CSSProperties}>
            <header>
              <div>
                <p className="ow-eyebrow">{zone.caption}</p>
                <h3>{zone.label[en ? 'en' : 'zh']}</h3>
              </div>
              <span>{list.length}</span>
            </header>
            <p className="ow-directory-desc">{zone.description[en ? 'en' : 'zh']}</p>
            <div className="ow-directory-list">
              {list.map((entity) => (
                <div key={entity.id} className="ow-map-entry">
                  <button className="ow-map-entry-name" onClick={() => onOpen(entity.id)}>
                    <b>{entity.label[en ? 'en' : 'zh']}</b>
                    <small>{entity.caption}</small>
                  </button>
                  <button className="ow-map-entry-open" onClick={() => onTravel(entity.id)} title={en ? 'Walk there' : '走过去'}>
                    <Navigation size={13} />{en ? 'Go' : '抵达'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
