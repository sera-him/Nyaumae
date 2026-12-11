/**
 * Single source of truth for story cover images, shared by the stories page
 * (grid covers) and RouteMetadata (per-story og:image) so the two can never
 * drift apart.
 */
const STORY_COVERS: Record<string, string[]> = {
  'mia-world': ['/story-mia-world-1.webp'],
  // 统一绘本风封面系统：4:5 竖版，纸张纹理与柔和边框一致，仅替换核心意象。
  'fox-penguin': ['/media/stories/fox-penguin-cover.webp'],
  'agi-land': ['/story-agi-land.webp'],
  'zhenhai-refining': ['/story-zhenhai-refining.png'],
  'little-girl-in-giant-country': ['/story-miia-dream-generated.png'],
  'star-child': ['/star-pavilion.webp'],
  'delan-succession': ['/org-delan.webp'],
};

export function getStoryCovers(storyId: string): string[] {
  return STORY_COVERS[storyId] ?? [`/story-${storyId}.jpg`];
}

export function getStoryCover(storyId: string): string | undefined {
  return STORY_COVERS[storyId]?.[0];
}
