/** Load the checked-in, public WG1 placement shards, without a machine-specific private map. */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parsePlacementTarget, type PlacementRow } from './placement-coverage-lib.ts';

type PublicPlacementEntry = {
  content_id: string; name: string; category: string; priority: string; zone: string;
  targetRaw: string; bucket: string; targets: string[]; interaction: string; notes: string;
};
export function readPublishedPlacementRows(root: string): PlacementRow[] {
  const dir = resolve(root, 'public/local-scene/placements');
  const rows: PlacementRow[] = [];
  const seen = new Map<string,string>();
  for (const file of readdirSync(dir).filter(name => name.endsWith('.json')).sort()) {
    const chunk = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as { zone: string; entryCount: number; entries: PublicPlacementEntry[] };
    if (!Array.isArray(chunk.entries) || chunk.entryCount !== chunk.entries.length) throw Error(`Invalid published placement count: ${file}`);
    for (const entry of chunk.entries) {
      if (typeof entry.content_id !== 'string' || typeof entry.targetRaw !== 'string') throw Error(`Invalid published placement entry: ${file}`);
      const parsed = parsePlacementTarget(entry.targetRaw);
      if (({ targets: '已承接', new: '待新建', none: '不立实体' }[parsed.bucket]) !== entry.bucket || JSON.stringify(parsed.targets) !== JSON.stringify(entry.targets)) throw Error(`Published placement target disagrees with its raw form: ${entry.content_id}`);
      const fingerprint = JSON.stringify(entry);
      const previous = seen.get(entry.content_id);
      if (previous !== undefined) { if (previous !== fingerprint) throw Error(`Conflicting published placement ID: ${entry.content_id}`); continue; }
      seen.set(entry.content_id, fingerprint);
      rows.push({ content_id: entry.content_id, name: entry.name, category: entry.category, recommended_zone: entry.zone, priority: entry.priority, target_entity_id: entry.targetRaw, interaction: entry.interaction, notes: entry.notes });
    }
  }
  if (!rows.length) throw Error('Published placement shards are empty');
  return rows;
}
