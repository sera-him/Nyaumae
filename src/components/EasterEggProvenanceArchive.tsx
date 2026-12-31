import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BookMarked, Search } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import archiveUrl from '@/data/generated/easterEggProvenance.json?url';

type Category = 'A' | 'B' | 'C';
type Filter = 'all' | Category;

interface ProvenanceRecord {
  id: string;
  name: string;
  category: Category;
  canonLabel: string;
  scene: string;
  appearance: string;
  interaction: string;
  purpose: string;
  source: string;
  canon: string;
  candidateSubareaLabel: string;
  reason: string;
  evidenceLabel: string;
  novelEvidence: { chapter: string; line: number; quote: string }[];
}

type Archive = typeof import('@/data/generated/easterEggProvenance.json');

const CATEGORY_STYLE: Record<Category, string> = {
  A: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
  B: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
  C: 'bg-amber-500/15 text-amber-200 border-amber-400/25',
};

export default function EasterEggProvenanceArchive() {
  const en = useLocale() === 'en';
  const [data, setData] = useState<Archive | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(archiveUrl, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(String(response.status));
        const archive: Archive = await response.json();
        if (!Array.isArray(archive.records) || archive.records.length !== archive.summary?.total || !archive.summary.counts) {
          throw new Error('Incomplete archive');
        }
        if (!controller.signal.aborted) setData(archive);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  if (data) return <ArchiveContents data={data} />;
  return (
    <div className="mt-10 text-sm text-nc-text-secondary" role="status">
      {failed ? (
        <button type="button" onClick={() => { setFailed(false); setAttempt(n => n + 1); }}>
          {en ? 'Archive unavailable. Retry' : '彩蛋档案暂时无法加载，点击重试'}
        </button>
      ) : (en ? 'Loading the archive…' : '正在加载彩蛋档案…')}
    </div>
  );
}

function ArchiveContents({ data }: { data: Archive }) {
  const en = useLocale() === 'en';
  const records = data.records as ProvenanceRecord[];
  const summary = data.summary;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (filter !== 'all' && r.category !== filter) return false;
      if (!q) return true;
      return [r.id, r.name, r.scene, r.appearance, r.reason, r.candidateSubareaLabel]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [query, filter, records]);

  const filterLabels: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: en ? 'All traced' : '全部溯源', count: summary.total },
    { key: 'A', label: en ? 'Novel motif verified' : '小说母题已核实', count: summary.counts.A },
    { key: 'B', label: en ? 'Candidate placement grounded' : '候选场所可溯源', count: summary.counts.B },
    { key: 'C', label: en ? 'Kept pending' : '保留待审', count: summary.counts.C },
  ];

  return (
    <section
      className="mt-10 rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-7"
      aria-label={en ? 'Easter-egg setting provenance' : '隐藏彩蛋设定溯源档案'}
      data-provenance-archive
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h3 className="flex items-center gap-2 text-xl font-semibold text-nc-text">
          <BookMarked className="w-5 h-5 text-nc-cyan" />
          {en ? 'Hidden Easter-Egg Settings: Source Trace' : '隐藏彩蛋设定溯源档案（140 条）'}
        </h3>
        <span className="text-xs text-nc-text-muted">{en ? 'Non-3D archive · no save impact' : '非 3D 溯源档案 · 不影响探索进度'}</span>
      </div>

      <p className="text-sm text-nc-text-secondary leading-relaxed mb-4">
        {en
          ? `${summary.non3DIntegrated} records have traceable source or placement evidence (3 novel-motif verified with embellishment notes, ${summary.counts.B} candidate placements); ${summary.keptPending} remain pending. None is promoted to locked canon or added as 3D geometry here.`
          : `140 条均因主题字段「隐藏彩蛋」被上游脚本机械归入待定块。逐条回查原文后：${summary.counts.A} 条小说母题有原文依据（只采信已核实母题并指出 WG2 加工差异）、${summary.counts.B} 条原文场所可唯一对应既有候选子片（仍标候选），另有 ${summary.keptPending} 条保留待审。全部保持「未升正史」，此处不做 3D 建模落位。`}
      </p>
      <p className="text-xs text-nc-text-muted mb-4">
        {en
          ? 'Related canon source: '
          : '三条母题出处作品：'}
        <Link to="/stories/little-girl-in-giant-country" className="text-nc-cyan underline underline-offset-4">
          {en ? 'The Little Girl in the Giant Country (full text)' : '《大人国的小女孩》完整原文'}
        </Link>
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {filterLabels.map((f) => (
          <button
            key={f.key}
            type="button"
            data-prov-filter={f.key}
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
              filter === f.key ? 'border-nc-cyan/60 bg-nc-cyan/15 text-nc-text' : 'border-white/10 text-nc-text-muted hover:text-nc-text'
            }`}
          >
            {f.label} · {f.count}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 mb-5">
        <Search className="w-4 h-4 text-nc-text-muted shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={en ? 'Search id, name, scene, reason…' : '按编号、名称、场所或溯源理由筛选…'}
          aria-label={en ? 'Filter provenance records' : '筛选溯源记录'}
          className="w-full bg-transparent text-sm text-nc-text outline-none"
        />
      </label>

      <p className="text-xs text-nc-text-muted mb-3" data-prov-shown-count>
        {en ? `Showing ${filtered.length} of ${records.length}` : `显示 ${filtered.length} / ${records.length} 条`}
      </p>

      <div className="space-y-2.5">
        {filtered.map((r) => (
          <details key={r.id} className="rounded-xl border border-white/10 bg-black/15 px-4 py-3" data-prov-item={r.id} data-prov-category={r.category}>
            <summary className="cursor-pointer flex flex-wrap items-center gap-2 text-sm text-nc-text">
              <span className={`px-2 py-0.5 rounded-full border text-[11px] ${CATEGORY_STYLE[r.category]}`}>
                {r.category === 'A' ? (en ? 'Motif verified' : '母题核实') : r.category === 'B' ? (en ? 'Candidate zone' : '候选归区') : (en ? 'Pending' : '待审')}
              </span>
              <span className="font-mono text-xs text-nc-text-muted">{r.id}</span>
              <span className="font-medium">{r.name}</span>
            </summary>
            <div className="mt-3 space-y-2 text-xs sm:text-sm leading-relaxed text-nc-text-secondary">
              <p><b className="text-nc-text">{en ? 'Source status' : '来源标记'}：</b>{r.canonLabel}（原标签：{r.canon || '候选·待 canon 复核'}）</p>
              {r.candidateSubareaLabel && <p><b className="text-nc-text">{en ? 'Candidate subarea' : '候选子片'}：</b>{r.candidateSubareaLabel}</p>}
              <p><b className="text-nc-text">{en ? 'Scene' : '所在场景'}：</b>{r.scene}</p>
              <p><b className="text-nc-text">{en ? 'Appearance' : '外观/材质'}：</b>{r.appearance}</p>
              <p><b className="text-nc-text">{en ? 'Interaction' : '可交互性'}：</b>{r.interaction}</p>
              <p><b className="text-nc-text">{en ? 'Purpose' : '场景作用'}：</b>{r.purpose}</p>
              <p className="text-amber-100/85"><b>{en ? 'Provenance note' : '溯源结论'}：</b>{r.reason}</p>
              {r.novelEvidence.length > 0 && (
                <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                  <p className="mb-1.5 text-xs text-emerald-200">{en ? 'Verified novel excerpts (exact lines)' : '已核实小说原文（精确行号）'}</p>
                  <ul className="space-y-1 font-mono text-[11px] sm:text-xs text-nc-text-secondary">
                    {r.novelEvidence.map((q) => (
                      <li key={`${q.line}-${q.quote}`}>L{q.line}（{q.chapter}）：{q.quote}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="text-[11px] text-nc-text-muted">{r.evidenceLabel} · {en ? 'Original source note' : '原 source'}：{r.source}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
