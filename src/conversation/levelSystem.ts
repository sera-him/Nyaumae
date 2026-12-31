import type { LevelEvent, LevelProfile } from './types.ts';
import { conversationRepository, type ConversationRepository } from './storage.ts';
import { createId, nowIso } from './utils.ts';

import { addProgress, clampScore, createProfile, levelForPoints } from './levelProgress.ts';
export { LEVEL_RULES } from './levelProgress.ts';

const EVENT_POINTS: Record<LevelEvent['eventType'], number> = {
  'valid-interaction': 4,
  'discover-knowledge': 8,
  'complete-story-node': 20,
  'complete-game': 24,
  'complete-test': 30,
  'important-choice': 16,
  'trust-gained': 12,
  'conflict-triggered': 5,
  'relationship-repaired': 18,
};

/** Idempotency key: one triggering message scores each event kind at most once. */
function dedupKeyOf(triggeredBy: string | undefined, eventType: LevelEvent['eventType']): string | undefined {
  return triggeredBy ? `${triggeredBy}::${eventType}` : undefined;
}

export class LevelSystem {
  private readonly persist: ConversationRepository;

  constructor(persist: ConversationRepository = conversationRepository) {
    this.persist = persist;
  }

  getProfile(userId = 'local-user'): LevelProfile {
    return this.persist.getLevelProfile(userId) ?? createProfile(userId);
  }

  applyEvent(input: {
    userId?: string;
    eventType: LevelEvent['eventType'];
    reason: string;
    triggeredBy?: string;
    relationshipCharacterId?: string;
    relationshipDelta?: number;
    trustDelta?: number;
    explorationId?: string;
    explorationDelta?: number;
    storyNodeId?: string;
    metadata?: Record<string, unknown>;
    reversible?: boolean;
  }): LevelEvent {
    const userId = input.userId ?? 'local-user';
    const profile = this.getProfile(userId);
    const points = EVENT_POINTS[input.eventType];
    const dedupKey = dedupKeyOf(input.triggeredBy, input.eventType);
    if (dedupKey) {
      const alreadyScored = this.persist.listLevelEvents(userId).find(
        (event) => !event.isReverted && event.metadata.dedupKey === dedupKey,
      );
      if (alreadyScored) return alreadyScored;
    }
    const previousLevel = profile.aiLevel;
    const previousRelationshipLevel = input.relationshipCharacterId
      ? profile.relationshipLevels[input.relationshipCharacterId] ?? 0
      : undefined;
    const newLevel = addProgress(profile, points, input);
    profile.updatedAt = nowIso();
    this.persist.saveLevelProfile(profile);
    const event: LevelEvent = {
      id: createId('level-event'),
      eventType: input.eventType,
      points,
      reason: input.reason,
      triggeredBy: input.triggeredBy,
      createdAt: nowIso(),
      previousLevel,
      newLevel,
      previousRelationshipLevel,
      newRelationshipLevel: input.relationshipCharacterId
        ? profile.relationshipLevels[input.relationshipCharacterId]
        : undefined,
      reversible: input.reversible ?? false,
      isReverted: false,
      metadata: {
        ...(input.metadata ?? {}),
        userId,
        dedupKey,
        relationshipCharacterId: input.relationshipCharacterId,
        relationshipDelta: input.relationshipDelta,
        trustDelta: input.trustDelta,
        explorationId: input.explorationId,
        explorationDelta: input.explorationDelta,
        storyNodeId: input.storyNodeId,
      },
    };
    return this.persist.saveLevelEvent(event);
  }

  revertEvent(eventId: string): LevelProfile | undefined {
    const event = this.persist.listLevelEvents().find((item) => item.id === eventId && !item.isReverted && item.reversible);
    if (!event) return undefined;
    const userId = typeof event.metadata.userId === 'string' ? event.metadata.userId : 'local-user';
    const profile = this.getProfile(userId);
    const meta = event.metadata;
    profile.interactionPoints = Math.max(0, profile.interactionPoints - event.points);

    const relationshipCharacterId = typeof meta.relationshipCharacterId === 'string' ? meta.relationshipCharacterId : undefined;
    if (relationshipCharacterId) {
      const relationshipDelta = typeof meta.relationshipDelta === 'number' ? meta.relationshipDelta : 0;
      if (relationshipDelta) {
        profile.relationshipLevels[relationshipCharacterId] = clampScore(
          (profile.relationshipLevels[relationshipCharacterId] ?? 0) - relationshipDelta,
        );
      }
      const trustDelta = typeof meta.trustDelta === 'number' ? meta.trustDelta : 0;
      if (trustDelta) {
        profile.trust[relationshipCharacterId] = clampScore(
          (profile.trust[relationshipCharacterId] ?? 0) - trustDelta,
        );
      }
    }

    const explorationId = typeof meta.explorationId === 'string' ? meta.explorationId : undefined;
    if (explorationId) {
      const explorationDelta = typeof meta.explorationDelta === 'number' ? meta.explorationDelta : 0;
      if (explorationDelta) {
        profile.explorationProgress[explorationId] = clampScore(
          (profile.explorationProgress[explorationId] ?? 0) - explorationDelta,
        );
      }
    }

    const storyNodeId = typeof meta.storyNodeId === 'string' ? meta.storyNodeId : undefined;
    if (storyNodeId) {
      const stillSupported = this.persist.listLevelEvents(userId).some(
        (item) => item.id !== event.id && !item.isReverted && item.metadata.storyNodeId === storyNodeId,
      );
      if (!stillSupported) {
        profile.unlockedStoryNodes = profile.unlockedStoryNodes.filter((node) => node !== storyNodeId);
      }
    }

    profile.aiLevel = levelForPoints(profile.interactionPoints);
    profile.updatedAt = nowIso();
    this.persist.saveLevelProfile(profile);
    this.persist.saveLevelEvent({ ...event, isReverted: true, metadata: { ...event.metadata, revertedAt: nowIso() } });
    return profile;
  }
}

export const levelSystem = new LevelSystem();
