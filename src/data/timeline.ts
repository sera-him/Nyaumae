export interface TimelineEvent {
  /** 语义 ID：跨语言关联不使用数组序号。英文旧镜像本轮保持原状。 */
  id?: string;
  year: string;
  title: string;
  desc: string;
  layer?: 'current' | 'inferred' | 'future';
  source?: string;
  spoiler?: boolean;
}

export const timelineEvents: TimelineEvent[] = [
  {
    id: '2016-quaagi-proof', year: '2016', title: '关键证明', layer: 'current',
    desc: '赵召完成 Quantum AGI（QuaAGI，量子人工通用智能）的非构造性证明，获得大量资源',
    source: 'characters.ts · 赵召档案',
  },
  {
    id: '2017-miia-born', year: '2017', title: '咪呀出生', layer: 'current',
    desc: 'M/I/A 家族成员咪呀出生',
    source: 'characters.ts · 咪呀档案',
  },
  {
    id: '2018-zhehua-founded', year: '2018', title: '哲华创立', layer: 'current',
    desc: '赵召创办哲华学校，科照真学院与观学院并立，学科融合理念确立',
    source: 'organizations.ts · 哲华学校',
  },
  {
    id: '2019-miacubic-created', year: '2019', title: 'mia³ 诞生', layer: 'current',
    desc: '咪呀创造角色 mia³——一个不会长大的、永恒初二的存在',
    source: 'characters.ts · 咪呀与 mia³ 档案',
  },
  {
    id: '2022-heart-realm-project', year: '2022', title: '心界立项', layer: 'current',
    desc: '因派启动《心界》VR 项目，投资一亿美元研发全国首款二次元 VR 游戏',
    source: 'organizations.ts · 因派与《心界》',
  },
  {
    id: '2024-delan-succession', year: '2024', title: '德澜思拓继位', layer: 'current',
    desc: '前掌门（米雅的老师）离世，遗嘱公布，米雅继承德澜思拓，守灵同盟守住保守开发路线',
    source: 'stories.ts · 德澜思拓继位事件',
  },
  {
    id: '2025-mia-world', year: '2025', title: "M/I/As' World", layer: 'current',
    desc: '星界馆。米雅、米娅、Mia、咪呀与 mia³ 五位不同个体共处同一时空',
    source: "stories.ts · M/I/As' World / fragments.ts · 名称消歧",
  },
  {
    id: '2026-muguang-plan', year: '2026', title: '沐光计划', layer: 'current',
    desc: '意识首次大规模进入公众视野，VR 沉浸式体验普及',
    source: 'worldSettings.ts · 沐光计划',
  },
  {
    id: '2026-mucheng-yibai', year: '2026', title: '沐诚艺柏', layer: 'current',
    desc: '《心界》首个大型活动，心界 VR 正式上线运营',
    source: 'organizations.ts / timeline.ts · 《心界》',
  },
  {
    id: 'current-inferred', year: '2026', title: '此刻', layer: 'inferred',
    desc: '据站内线索推断，档案的"现在"约为 2026 年：角色年龄均按 2026 年推算，双纪年基准为公元 2026 年 = 大人国 169 年，AGI 全球条例于 2026-08-02 生效；而咪呀"期待加入冯班"的表述说明此刻尚未到 2028 年',
    source: '编辑推定 · 站内年龄、纪年与未来线线索',
  },
  {
    id: '2028-prime-focus', year: '2028', title: 'Prime Focus', layer: 'future', spoiler: true,
    desc: 'PF 时代开启，咪呀以 424 分（超过分数线 39 分）进入冯·诺伊曼班',
    source: 'extraStories.ts · Prime Focus / timeline.ts · 未来线',
  },
  {
    id: '2030-eirene-created', year: '2030', title: 'Eirene 诞生', layer: 'future', spoiler: true,
    desc: 'ミク以 441 分进入冯班，创造超级智能 Eirene——一个以"提升人类福祉"为目标的 ASI',
    source: 'extraCharacters.ts · Eirene / timeline.ts · 未来线',
  },
  {
    id: '2032-damocles', year: '2032', title: 'Damocles', layer: 'future', spoiler: true,
    desc: '咪呀研究出超级智能 Damocles，彻底打破 PF+刷题范式，高考命题规则被重写',
    source: 'extraCharacters.ts · Damocles / timeline.ts · 未来线',
  },
];
