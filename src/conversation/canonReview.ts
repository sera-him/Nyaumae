import { canonGuard } from './canonGuard.ts';
import type { MemoryInput } from './types.ts';

export type ReviewDecision = 'approve' | 'request-changes' | 'reject';
export interface ReviewEntry {
  input: MemoryInput;
  reviewer: string;
  decision: ReviewDecision;
  note: string;
  at: string;
}

const log: ReviewEntry[] = [
  {
    input: {
      scope: 'world',
      type: 'constraint',
      title: '责任分离、规则制定者约束及四项制度衔接修订',
      content: '用户确认：一、责任分离原则仅针对以独自走夜路、穿着暴露等自主生活选择归责受害者的话语，不涵盖对实际法律过错的独立认定；二、“双标即作弊”指规则制定者必须遵守规则；三、传播过错条款增加依法报案、举证、保密专业求助及有效同意例外；四、无能力者保留永久等级，恢复前暂停按该等级对待；五、人类仅取得影像传播事项的并行管辖权；六、破产清算核销作为销毁资产核销的例外。',
      source: '2026-12-24 用户对话',
      userConfirmed: true,
      canonStatus: 'user-preference',
      confidence: 1,
      importance: 0.95,
      applicableProjects: ['Nyaumæ'],
      tags: ['rule-revision', 'user-clarification'],
    },
    reviewer: '用户（世界观作者）',
    decision: 'approve',
    note: '已同步 worldSettings.ts、worldSettings.en.ts、extraStories.ts、extraStories.en.ts；第 3、8 项及其余仅建议事项未改。',
    at: '2026-12-24T03:06:00+08:00',
  },
  {
    input: {
      scope: 'world',
      type: 'constraint',
      title: '争议制度定位与不关心他人痛苦的权利',
      content: '用户确认：秘密学籍交易是争议制度，Eirene 是争议思想，作者不作评价；上述定位说明不改变其原有设定内容。有钱有闲者自述痛苦时，其他人有权不关心他们，但这并不意味着他们的痛苦是假的。',
      source: '2026-12-24 用户对话',
      userConfirmed: true,
      canonStatus: 'user-preference',
      confidence: 1,
      importance: 0.95,
      applicableProjects: ['Nyaumæ'],
      tags: ['setting-status', 'right-not-to-care', 'user-clarification'],
    },
    reviewer: '用户（世界观作者）',
    decision: 'approve',
    note: '已同步中英文设定、角色文本、痛苦规则卡片标题与摘要，并在两份 CMS 原稿末尾追加修订说明；Eirene 隐藏档案及秘密学籍交易的实质内容未改。',
    at: '2026-12-24T03:35:00+08:00',
  },
  {
    input: {
      scope: 'world',
      type: 'constraint',
      title: '基于无知之幕的超级智能决策机制 v1.0',
      content: '用户确认将该构想直接制成卡片。定位为争议制度与政治哲学、超级智能治理思想实验，作者不作评价，不作为已生效正史。明确模拟同意不等于现实投票或授权；下一次出生只是反事实身份抽签；10σ 不自动解决系统性偏差、无限次尝试及真实授权问题；刑事责任年龄示例不修改现行正史。',
      source: '2026-12-24 用户附件及确认',
      userConfirmed: true,
      canonStatus: 'user-preference',
      confidence: 1,
      importance: 0.95,
      applicableProjects: ['Nyaumæ'],
      tags: ['new-setting', 'veil-of-ignorance', 'superintelligence-governance'],
    },
    reviewer: '用户（世界观作者）',
    decision: 'approve',
    note: '已制作中英文独立卡片并接入世界推演、全文检索及 CMS 原稿；十二项宪法级待决问题保留，未宣称与既有自主性原则无冲突。',
    at: '2026-12-24T14:16:00+08:00',
  },
  {
    input: {
      scope: 'world',
      type: 'constraint',
      title: '认筹规则新增可选判定方式二（百分比逐档共识）',
      content: '用户指出认筹规则原记录有误：在每人写一个 0～100% 百分数的申报之上，应有两种可选判定方式。方式一「份额合计制」：所有申报份额相加，达到 100% 启动划款，不足取消、分文不收。方式二「百分比逐档共识」：从 100% 往下逐档扫描（100%、99%、98%……），取最大的 p，使申报 ≥p 的人占全体人数的比例不少于 p%；该 p 为本次认筹的达成档位。两种方式二选一。',
      source: '2026-12-24 用户对话',
      userConfirmed: true,
      canonStatus: 'user-preference',
      confidence: 1,
      importance: 0.95,
      applicableProjects: ['Nyaumæ'],
      tags: ['rule-revision', 'fundraising', 'user-clarification'],
    },
    reviewer: '用户（世界观作者）',
    decision: 'approve',
    note: '已同步中英文设定（fundraisingRule 6 条改 7 条）、认筹计算器新增「判定方式」可选并实现逐档扫描、CMS 原稿追加修订说明与单元测试。',
    at: '2026-12-24T19:52:00+08:00',
  },
];

/**
 * Editorial review flow on top of CanonGuard:
 * draft -> review -> canon. Guard blocks silent overwrites;
 * this records the human decision for the changelog.
 */
export function submitForReview(input: MemoryInput): { verdict: string; needsReview: boolean } {
  const assessment = canonGuard.assessMemory(input);
  return { verdict: assessment.verdict, needsReview: assessment.verdict !== 'pass' || input.canonStatus === 'draft' };
}

export function recordDecision(entry: ReviewEntry): void {
  log.push(entry);
}

export function listDecisions(): ReviewEntry[] {
  return [...log];
}
