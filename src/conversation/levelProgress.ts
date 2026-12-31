import type { LevelProfile, LevelRule } from './types.ts';

export const LEVEL_RULES: LevelRule[] = [
  { level: 1, name: 'Awake', requiredPoints: 0, unlocks: ['website-assistant'] },
  { level: 2, name: 'Observer', requiredPoints: 20, unlocks: ['conversation-memory'] },
  { level: 3, name: 'Wayfinder', requiredPoints: 60, unlocks: ['story-query'] },
  { level: 4, name: 'Resonant', requiredPoints: 140, unlocks: ['character-mode'] },
  { level: 5, name: 'Constellation Keeper', requiredPoints: 300, unlocks: ['relationship-memory'] },
  { level: 6, name: 'Atlas Builder', requiredPoints: 600, unlocks: ['world-exploration'] },
];

export function createProfile(userId: string): LevelProfile {
  return {
    userId,
    interactionPoints: 0,
    aiLevel: 1,
    relationshipLevels: {},
    trust: {},
    explorationProgress: {},
    unlockedFeatures: ['website-assistant'],
    unlockedStoryNodes: [],
    updatedAt: new Date(0).toISOString(),
  };
}

export function levelForPoints(points: number): number {
  return LEVEL_RULES.reduce((current, rule) => points >= rule.requiredPoints ? rule.level : current, 1);
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export interface LevelChange {
  relationshipCharacterId?: string;
  relationshipDelta?: number;
  trustDelta?: number;
  explorationId?: string;
  explorationDelta?: number;
  storyNodeId?: string;
}

// The same scoring rules apply to a live interaction and to replaying
// complete, merged histories from two devices.
export function addProgress(profile: LevelProfile, points: number, input: LevelChange): number {
  const nextPoints = profile.interactionPoints + points;
  const newLevel = levelForPoints(nextPoints);
  profile.interactionPoints = nextPoints;
  profile.aiLevel = newLevel;
  if (input.relationshipCharacterId && input.relationshipDelta) {
    profile.relationshipLevels[input.relationshipCharacterId] = Math.max(
      0,
      Math.min(100, (profile.relationshipLevels[input.relationshipCharacterId] ?? 0) + input.relationshipDelta),
    );
  }
  if (input.relationshipCharacterId && input.trustDelta) {
    profile.trust[input.relationshipCharacterId] = Math.max(
      0,
      Math.min(100, (profile.trust[input.relationshipCharacterId] ?? 0) + input.trustDelta),
    );
  }
  if (input.explorationId && input.explorationDelta) {
    profile.explorationProgress[input.explorationId] = Math.max(
      0,
      Math.min(100, (profile.explorationProgress[input.explorationId] ?? 0) + input.explorationDelta),
    );
  }
  if (input.storyNodeId && !profile.unlockedStoryNodes.includes(input.storyNodeId)) {
    profile.unlockedStoryNodes.push(input.storyNodeId);
  }
  for (const rule of LEVEL_RULES) {
    if (rule.level <= newLevel) {
      for (const feature of rule.unlocks) {
        if (!profile.unlockedFeatures.includes(feature)) profile.unlockedFeatures.push(feature);
      }
    }
  }
  return newLevel;
}
