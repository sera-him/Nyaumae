import type { StoryChapter } from '@/data/stories';

// Shared parser used by the website reader and the native Qichao edition builder.
export interface TextStoryPart {
  title: string;
  chapters: StoryChapter[];
}

function isStoryFormattingArtifact(line: string): boolean {
  const trimmed = line.trim();
  return /^-+$/.test(trimmed) || /^=+$/.test(trimmed) || /^<a id="[^"]+"><\/a>$/.test(trimmed);
}

export function parseTextStory(source: string): TextStoryPart[] {
  const parts: TextStoryPart[] = [];
  let currentPart: TextStoryPart | null = null;
  let currentChapter: { title: string; lines: string[] } | null = null;

  const commitChapter = () => {
    if (!currentPart || !currentChapter) return;
    currentPart.chapters.push({
      title: currentChapter.title,
      content: currentChapter.lines.join('\n').trim(),
    });
    currentChapter = null;
  };

  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (isStoryFormattingArtifact(line)) continue;

    if (!line.startsWith('## ')) {
      if (currentChapter) currentChapter.lines.push(line);
      continue;
    }

    commitChapter();
    const title = line.slice(3).trim();

    // 中文文件：`## 第一篇 …` / `## 第二卷 …` / `## 第一章：…` / `## 尾声 …`
    // 英文文件：`## Part 1: …` / `## Part Six: …` / `## Chapter 1: …` / `## Epilogue: …`
    const isPartHeading = /^第.+[篇卷]/.test(title) || /^Part\b/i.test(title);
    const isChapterHeading = /^(第.+章|尾声)/.test(title) || /^(Chapter|Epilogue)\b/i.test(title);

    if (isPartHeading) {
      currentPart = { title, chapters: [] };
      parts.push(currentPart);
    } else if (isChapterHeading) {
      if (!currentPart) {
        currentPart = { title: '正文', chapters: [] };
        parts.push(currentPart);
      }
      currentChapter = { title, lines: [] };
    }
  }

  commitChapter();
  return parts.filter((part) => part.chapters.length > 0);
}

