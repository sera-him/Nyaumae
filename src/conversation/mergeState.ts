import type { ConversationState } from './storage.ts';
import { addProgress, createProfile } from './levelProgress.ts';
import type { LevelEvent, LevelProfile } from './types.ts';

type Stamped = { updatedAt?: string; createdAt?: string; isDeleted?: boolean; isReverted?: boolean };

function time(item: Stamped): number {
  return Date.parse(item.updatedAt || item.createdAt || '') || 0;
}

function union<T extends Stamped>(remote: T[], local: T[], key: (row: T) => string): T[] {
  // Existing cloud order is retained on equal timestamps. Deletion and
  // reversal take precedence on ties, including old append-only event logs.
  const records = new Map<string, T>();
  for (const item of [...remote, ...local]) {
    const id = key(item);
    const old = records.get(id);
    if (!old || time(item) > time(old) ||
        (time(item) === time(old) && (item.isDeleted || item.isReverted))) {
      records.set(id, item);
    }
  }
  return Array.from(records.values());
}

const byId = (row: { id: string }) => row.id;

function uniqueEvents(remote: LevelEvent[], local: LevelEvent[]): LevelEvent[] {
  // Two devices can independently award the same completed session.
  // Keep reversal records for the old IDs, but score an active trigger once.
  const triggers = new Set<string>();
  return union(remote, local, byId).filter(event => {
    if (event.isReverted || !event.metadata.dedupKey) return true;
    const key = JSON.stringify([event.metadata.userId, event.metadata.dedupKey]);
    if (triggers.has(key)) return false;
    triggers.add(key);
    return true;
  });
}

function mergeLevels(remote: ConversationState, local: ConversationState) {
  const levelEvents = uniqueEvents(remote.levelEvents, local.levelEvents);
  const levelProfiles = union(remote.levelProfiles, local.levelProfiles, p => p.userId).map(latest => {
    const { userId } = latest;
    const a = remote.levelProfiles.find(p => p.userId === userId);
    const b = local.levelProfiles.find(p => p.userId === userId);
    if (!a || !b) return latest;
    const active = (e: LevelEvent) => !e.isReverted && e.metadata.userId === userId;
    const known = (profile: LevelProfile, events: LevelEvent[]) =>
      uniqueEvents(events, []).filter(active).reduce((sum, e) => sum + e.points, 0) === profile.interactionPoints;
    // Some older profiles do not carry their full event log. Never replace
    // these with a smaller score inferred from incomplete records.
    if (!known(a, remote.levelEvents) || !known(b, local.levelEvents)) return latest;
    const events = levelEvents.filter(active).sort((x, y) => time(x) - time(y) || x.id.localeCompare(y.id));
    const previous = uniqueEvents((latest === a ? remote : local).levelEvents, []).filter(active);
    const applied = new Set(previous.map(e => e.id));
    if (events.length === applied.size && events.every(e => applied.has(e.id))) return latest;
    const profile = createProfile(userId);
    for (const event of events) addProgress(profile, event.points, event.metadata);
    profile.unlockedFeatures = [...new Set([...profile.unlockedFeatures, ...a.unlockedFeatures, ...b.unlockedFeatures])];
    profile.updatedAt = latest.updatedAt;
    return profile;
  });
  return { levelEvents, levelProfiles };
}

function sinceReset(state: ConversationState, reset: string | undefined): ConversationState {
  if (!reset || state.clearedAt === reset) return state;
  const cutoff = Date.parse(reset);
  const keep = (row: Stamped) => time(row) > cutoff;
  return {
    ...state,
    conversations: state.conversations.filter(keep),
    messages: state.messages.filter(keep),
    memories: state.memories.filter(keep),
    levelEvents: state.levelEvents.filter(keep),
    levelProfiles: state.levelProfiles.filter(keep),
    prompts: state.prompts.filter(keep),
  };
}

/** Merge v1 snapshots without allowing a newer unrelated edit to erase other records. */
export function mergeConversationStates(localState: ConversationState, remoteState: ConversationState): ConversationState {
  const clearedAt = [localState.clearedAt, remoteState.clearedAt].sort().reverse().find(Boolean);
  const local = sinceReset(localState, clearedAt);
  const remote = sinceReset(remoteState, clearedAt);
  const purged = new Set([...(remote.purgedConversationIds ?? []), ...(local.purgedConversationIds ?? [])]);
  const removed = new Set([...(remote.removedMessageIds ?? []), ...(local.removedMessageIds ?? [])]);
  const conversations = union(remote.conversations, local.conversations, byId).filter(c => !purged.has(c.id));
  const deleted = new Set(conversations.filter(c => c.isDeleted).map(c => c.id));
  const messages = union(remote.messages, local.messages, byId)
    .filter(m => !purged.has(m.conversationId) && !deleted.has(m.conversationId) && !removed.has(m.id))
    .sort((a, b) => (Date.parse(a.createdAt) || Infinity) - (Date.parse(b.createdAt) || Infinity));
  const memories = union(remote.memories, local.memories, byId)
    .filter(m => m.scope !== 'conversation' || !m.sourceId || !purged.has(m.sourceId))
    .map(m => m.scope === 'conversation' && m.sourceId && deleted.has(m.sourceId) ? { ...m, isDeleted: true } : m);

  return {
    schemaVersion: local.schemaVersion,
    conversations, messages, memories,
    ...mergeLevels(remote, local),
    prompts: union(remote.prompts, local.prompts, p => JSON.stringify([p.id, p.version])),
    updatedAt: time(local) > time(remote) ? local.updatedAt : remote.updatedAt,
    ...(clearedAt && { clearedAt }),
    ...(purged.size && { purgedConversationIds: [...purged] }),
    ...(removed.size && { removedMessageIds: [...removed] }),
  };
}
