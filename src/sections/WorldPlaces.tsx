import { useEffect, useState } from 'react';
import { useLocale } from '@/hooks/useLocale';
type Archive = { id: string; notice: string; sections: { heading: string; intro: string[]; rows: string[][]; after: string[] }[] };
async function readArchive(lang: string): Promise<Archive> {
  const url = `/world/places/sea-breeze-park.${lang}.json`;
  const cache = await globalThis.caches?.open('nyaumae-place-archive-v1').catch(() => undefined);
  const live = await fetch(url).catch(() => undefined);
  const r = live?.ok ? live : await cache?.match(url);
  if (!r?.ok) throw Error('Archive unavailable');
  const copy = live?.ok && live.clone();
  const d = await r.json() as Archive;
  if (d.id !== 'donghai-sea-breeze-park' || d.sections?.[2]?.rows?.length !== 35 || d.sections?.[3]?.rows?.length !== 6) throw Error('Invalid archive');
  if (copy && cache) await cache.put(url, copy).catch(() => undefined);
  return d;
}
export default function WorldPlaces() {
  const en = useLocale() === 'en', lang = en ? 'en' : 'zh';
  const [result, set] = useState<[string, Archive?]>();
  useEffect(() => {
    let live = true;
    readArchive(lang).then(d => { if (live) set([lang, d]); }, () => { if (live) set([lang]); });
    return () => { live = false; };
  }, [lang]);
  const d = result?.[0] === lang ? result[1] : undefined, title = en ? 'Donghai Sea Breeze Park' : '东海海风乐园';
  return <section id="donghai-city" className="space-y-4 py-6">
    <h2 className="text-3xl font-bold">{en ? 'Donghai City' : '东海市'}</h2><a href="#donghai-sea-breeze-park" className="aurora-tab">{title} ↗</a>
    <article id="donghai-sea-breeze-park" className="space-y-4 scroll-mt-24"><h3 className="text-2xl font-bold">{title}</h3>
      {d ? <><p>{d.notice}</p>{d.sections.map((s, i) => <details key={s.heading} open={!i || undefined} className="rounded-xl border border-white/10 p-4"><summary className="font-bold cursor-pointer">{s.heading}</summary><div className="space-y-3 mt-3">{s.intro.map((x, j) => <p key={j}>{x}</p>)}<dl className="space-y-3">{s.rows.map((r,j) => <div key={j}><dt className="font-bold">{r[0]} · {r[1]}</dt><dd>{r[2]}</dd></div>)}</dl>{s.after.map((x,j) => <p key={j}>{x}</p>)}</div></details>)}</> : <p role="status">{result?.[0] === lang ? (en ? 'Archive unavailable. Connect for the first visit.' : '档案暂不可读，首次访问需联网。') : (en ? 'Loading…' : '正在读取…')}</p>}
    </article>
  </section>;
}
