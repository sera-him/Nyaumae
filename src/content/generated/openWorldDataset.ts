// 本文件由 scripts/build-content.mjs 自动生成，请勿手动修改。
// 修改内容后运行 `npm run content:build` 重新生成。
import type { OpenWorldDataset } from '../openWorldTypes';

export const OPEN_WORLD_DATASET: OpenWorldDataset = {
  "version": 1,
  "zones": [
    {
      "id": "hub",
      "label": {
        "zh": "星界馆",
        "en": "Aurora Atlas"
      },
      "caption": "AURORA ATLAS / CENTRAL HUB",
      "description": {
        "zh": "全站的总枢纽。站在星图台前，八个区域的每一处去处都触手可及。",
        "en": "The central hub. From the atlas console every destination in the eight zones is one step away."
      },
      "route": "/",
      "color": 7993319,
      "cssColor": "#79f7e7",
      "radius": 22
    },
    {
      "id": "miia",
      "label": {
        "zh": "咪呀空间",
        "en": "Miia Space"
      },
      "caption": "MIIA / INNER SPACE",
      "description": {
        "zh": "内心独白、数学遐想与诗歌碎片，在粉色星尘里彼此回应。",
        "en": "Inner monologues, mathematical musings and poem fragments answering each other in pink stardust."
      },
      "route": "/miia/world",
      "color": 16748478,
      "cssColor": "#ff8fbe",
      "radius": 24
    },
    {
      "id": "world",
      "label": {
        "zh": "世界观",
        "en": "World Canon"
      },
      "caption": "WORLD / CANON",
      "description": {
        "zh": "设定、历史、组织与未来线，共同构成世界的坐标。",
        "en": "Settings, history, organizations and the future line together form the coordinates of the world."
      },
      "route": "/world/settings",
      "color": 6417111,
      "cssColor": "#61ead7",
      "radius": 30
    },
    {
      "id": "stories",
      "label": {
        "zh": "故事回廊",
        "en": "Story Cloister"
      },
      "caption": "STORIES / ARCHIVE",
      "description": {
        "zh": "七部作品各立一座书碑，走近即可逐章读完。",
        "en": "Seven works, seven steles. Walk up and read them chapter by chapter."
      },
      "route": "/stories",
      "color": 16752543,
      "cssColor": "#ff9f9f",
      "radius": 22
    },
    {
      "id": "characters",
      "label": {
        "zh": "角色广场",
        "en": "Character Plaza"
      },
      "caption": "CHARACTERS / NETWORK",
      "description": {
        "zh": "每一位角色都站在广场上等你搭话，关系星图把所有人连成一张网。",
        "en": "Every character stands on the plaza waiting to talk; the network map ties them all together."
      },
      "route": "/characters",
      "color": 11967231,
      "cssColor": "#b69aff",
      "radius": 36
    },
    {
      "id": "math",
      "label": {
        "zh": "数学庭园",
        "en": "Math Garden"
      },
      "caption": "MATH / MODELS",
      "description": {
        "zh": "FSIII、FLA、身高体重模型与认知实验室，把抽象规律变成可行走的结构。",
        "en": "FSIII, FLA, the height-weight model and the cognition lab turn abstract rules into walkable structures."
      },
      "route": "/math/fsiii",
      "color": 8581317,
      "cssColor": "#82f0c5",
      "radius": 20
    },
    {
      "id": "playground",
      "label": {
        "zh": "游戏实验场",
        "en": "Playground"
      },
      "caption": "PLAYGROUND / ARCADE",
      "description": {
        "zh": "十五台街机与十一台 Scratch 机体，走近就能直接开玩。",
        "en": "Fifteen arcade cabinets and eleven Scratch machines. Walk up and play right away."
      },
      "route": "/playground/games",
      "color": 8566271,
      "cssColor": "#82b5ff",
      "radius": 30
    },
    {
      "id": "ai",
      "label": {
        "zh": "神经连接塔",
        "en": "Neural Tower"
      },
      "caption": "AI / CONVERSATION",
      "description": {
        "zh": "海洋、甜梦与极光三座对话舱，再加上 AI 设置终端。",
        "en": "Three conversation pods — ocean, sweet dream and aurora — plus the AI settings terminal."
      },
      "route": "/chat",
      "color": 6484709,
      "cssColor": "#62f2e5",
      "radius": 20
    },
    {
      "id": "other",
      "label": {
        "zh": "观测档案站",
        "en": "Observatory"
      },
      "caption": "OTHER / OBSERVATORY",
      "description": {
        "zh": "全站搜索、数据统计、自我观察档案与关于本站。",
        "en": "Site search, statistics, the self-observation archive and the about page."
      },
      "route": "/other",
      "color": 16764797,
      "cssColor": "#ffcf7d",
      "radius": 20
    }
  ],
  "seeds": {
    "hub": [
      {
        "id": "hub:atlas",
        "kind": "index",
        "label": {
          "zh": "全站星图台",
          "en": "Site Atlas Console"
        },
        "caption": "SITE ATLAS",
        "hint": {
          "zh": "全站每一处去处都在这里。点一下即可抵达，或直接在世界内打开。",
          "en": "Every destination on the site. Click to travel there, or open it right inside the world."
        },
        "panel": {
          "type": "directory",
          "scope": "site"
        }
      }
    ],
    "miia": [
      {
        "id": "miia:index",
        "kind": "index",
        "label": {
          "zh": "咪呀空间总览",
          "en": "Miia Space Index"
        },
        "caption": "MIIA / INDEX",
        "hint": {
          "zh": "咪呀空间里的全部条目。",
          "en": "Everything in Miia Space."
        },
        "route": "/miia/world",
        "panel": {
          "type": "directory",
          "scope": "miia"
        }
      },
      {
        "id": "miia:text:text1",
        "kind": "stele",
        "label": {
          "zh": "文本1: 咪呀的故事",
          "en": "Text 1: Miia's story"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text1"
        }
      },
      {
        "id": "miia:text:text2",
        "kind": "stele",
        "label": {
          "zh": "文本2",
          "en": "Text 2"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text2"
        }
      },
      {
        "id": "miia:text:text3",
        "kind": "stele",
        "label": {
          "zh": "文本3",
          "en": "Text 3"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text3"
        }
      },
      {
        "id": "miia:text:text4",
        "kind": "stele",
        "label": {
          "zh": "文本4",
          "en": "Text 4"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text4"
        }
      },
      {
        "id": "miia:text:text5",
        "kind": "stele",
        "label": {
          "zh": "文本5",
          "en": "Text 5"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text5"
        }
      },
      {
        "id": "miia:text:text6",
        "kind": "stele",
        "label": {
          "zh": "文本6",
          "en": "Text 6"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text6"
        }
      },
      {
        "id": "miia:text:text7",
        "kind": "stele",
        "label": {
          "zh": "文本7",
          "en": "Text 7"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text7"
        }
      },
      {
        "id": "miia:text:text8",
        "kind": "stele",
        "label": {
          "zh": "文本8",
          "en": "Text 8"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text8"
        }
      },
      {
        "id": "miia:text:text9",
        "kind": "stele",
        "label": {
          "zh": "文本9",
          "en": "Text 9"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text9"
        }
      },
      {
        "id": "miia:text:text10",
        "kind": "stele",
        "label": {
          "zh": "文本10",
          "en": "Text 10"
        },
        "caption": "MIIA TEXT",
        "hint": {
          "zh": "咪呀的一篇内心独白。",
          "en": "One of Miia’s inner monologues."
        },
        "route": "/miia/world",
        "panel": {
          "type": "miia-text",
          "id": "text10"
        }
      },
      {
        "id": "miia:math",
        "kind": "stele",
        "label": {
          "zh": "数学笔记",
          "en": "Math Notes"
        },
        "caption": "MIIA / MATH",
        "hint": {
          "zh": "咪呀写下的数学遐想与公式。",
          "en": "Mathematical musings and formulas written by Miia."
        },
        "route": "/miia/math",
        "panel": {
          "type": "page",
          "page": "miia-math"
        }
      },
      {
        "id": "miia:poems",
        "kind": "stele",
        "label": {
          "zh": "诗歌碎片",
          "en": "Poem Fragments"
        },
        "caption": "MIIA / POEMS",
        "hint": {
          "zh": "三十余首诗与故事残片。",
          "en": "Thirty-odd poems and story fragments."
        },
        "route": "/miia/poems",
        "panel": {
          "type": "page",
          "page": "miia-poems"
        }
      },
      {
        "id": "miia:rules",
        "kind": "stele",
        "label": {
          "zh": "咪呀的学校规则",
          "en": "Miia’s School Rules"
        },
        "caption": "MIIA / SCHOOL RULES",
        "hint": {
          "zh": "十二条学校规则卡。",
          "en": "Twelve school rule cards."
        },
        "route": "/world/settings",
        "panel": {
          "type": "school-rules"
        }
      }
    ],
    "world": [
      {
        "id": "world:settings",
        "kind": "stele",
        "label": {
          "zh": "世界设定",
          "en": "World Settings"
        },
        "caption": "WORLD / SETTINGS",
        "hint": {
          "zh": "世界观的全部设定条目。",
          "en": "Every setting entry of the world."
        },
        "route": "/world/settings",
        "panel": {
          "type": "page",
          "page": "world-settings"
        }
      },
      {
        "id": "world:overview",
        "kind": "stele",
        "label": {
          "zh": "世界概览",
          "en": "World Overview"
        },
        "caption": "WORLD / OVERVIEW",
        "hint": {
          "zh": "人口、FSIII 与身高体重模型的总览。",
          "en": "Population, FSIII and the height-weight model at a glance."
        },
        "route": "/world/overview",
        "panel": {
          "type": "page",
          "page": "world-overview"
        }
      },
      {
        "id": "world:qet",
        "kind": "stele",
        "label": {
          "zh": "QET 选拔",
          "en": "QET Selection"
        },
        "caption": "WORLD / QET",
        "hint": {
          "zh": "量子能力选拔测试。",
          "en": "The quantum ability selection test."
        },
        "route": "/world/qet",
        "panel": {
          "type": "page",
          "page": "world-qet"
        }
      },
      {
        "id": "world:timeline",
        "kind": "stele",
        "label": {
          "zh": "编年史",
          "en": "Chronicle"
        },
        "caption": "WORLD / TIMELINE",
        "hint": {
          "zh": "完整编年史，或逐条走近散落的时间碑。",
          "en": "The full chronicle — or walk up to each scattered time stele."
        },
        "route": "/world/timeline",
        "panel": {
          "type": "page",
          "page": "world-timeline"
        }
      },
      {
        "id": "world:organizations",
        "kind": "stele",
        "label": {
          "zh": "组织机构",
          "en": "Organizations"
        },
        "caption": "WORLD / ORGANIZATIONS",
        "hint": {
          "zh": "五所组织与七个班级。",
          "en": "Five organizations and seven classes."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "page",
          "page": "world-organizations"
        }
      },
      {
        "id": "world:dictionary",
        "kind": "stele",
        "label": {
          "zh": "词典与诗歌",
          "en": "Dictionary & Poems"
        },
        "caption": "WORLD / DICTIONARY",
        "hint": {
          "zh": "两百余条词条与双语对照。",
          "en": "Two hundred entries with bilingual text."
        },
        "route": "/world/dictionary",
        "panel": {
          "type": "page",
          "page": "world-dictionary"
        }
      },
      {
        "id": "world:prime-focus",
        "kind": "stele",
        "label": {
          "zh": "未来线",
          "en": "Prime Focus"
        },
        "caption": "WORLD / PRIME FOCUS",
        "hint": {
          "zh": "革命、汇率与 AGI 就业条例。",
          "en": "Revolution, exchange rates and the AGI employment regulation."
        },
        "route": "/world/prime-focus",
        "panel": {
          "type": "page",
          "page": "world-prime-focus"
        }
      },
      {
        "id": "world:pacific",
        "kind": "stele",
        "label": {
          "zh": "西太平洋诸岛国",
          "en": "Western Pacific Islands"
        },
        "caption": "WORLD / PACIFIC",
        "hint": {
          "zh": "诸岛国政策、旅行与时间线。",
          "en": "Island nations, policy, travel and timeline."
        },
        "route": "/world/pacific-islands",
        "panel": {
          "type": "page",
          "page": "world-pacific"
        }
      },
      {
        "id": "world:event:2016-quaagi-proof",
        "kind": "stele",
        "label": {
          "zh": "2016 · 关键证明",
          "en": "2016 · Key proof"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "赵召完成 Quantum AGI（QuaAGI，量子人工通用智能）的非构造性证明，获得大量资源",
          "en": "Zhao Zhao completes the non-constructive proof of Quantum AGI (QuaAGI) and receives substantial resources"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2016-quaagi-proof"
        }
      },
      {
        "id": "world:event:2017-miia-born",
        "kind": "stele",
        "label": {
          "zh": "2017 · 咪呀出生",
          "en": "2017 · Miia is born"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "M/I/A 家族成员咪呀出生",
          "en": "Miia, a member of the M/I/A family, is born"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2017-miia-born"
        }
      },
      {
        "id": "world:event:2018-zhehua-founded",
        "kind": "stele",
        "label": {
          "zh": "2018 · 哲华创立",
          "en": "2018 · Zhehua founded"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "赵召创办哲华学校，科照真学院与观学院并立，学科融合理念确立",
          "en": "Zhao Zhao founds Zhehua School; the Kezhaozhen Academy and the Guan Academy stand side by side, establishing the interdisciplinary vision"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2018-zhehua-founded"
        }
      },
      {
        "id": "world:event:2019-miacubic-created",
        "kind": "stele",
        "label": {
          "zh": "2019 · mia³ 诞生",
          "en": "2019 · mia³ is born"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "咪呀创造角色 mia³——一个不会长大的、永恒初二的存在",
          "en": "Miia creates the character mia³ — an eternal 14-year-old who never grows up"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2019-miacubic-created"
        }
      },
      {
        "id": "world:event:2022-heart-realm-project",
        "kind": "stele",
        "label": {
          "zh": "2022 · 心界立项",
          "en": "2022 · Heart Realm greenlit"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "因派启动《心界》VR 项目，投资一亿美元研发全国首款二次元 VR 游戏",
          "en": "Yin Pai launches the \"Heart Realm\" VR project, investing $100 million in the country's first anime-style VR game"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2022-heart-realm-project"
        }
      },
      {
        "id": "world:event:2024-delan-succession",
        "kind": "stele",
        "label": {
          "zh": "2024 · 德澜思拓继位",
          "en": "2024 · The Delansi succession"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "前掌门（米雅的老师）离世，遗嘱公布，米雅继承德澜思拓，守灵同盟守住保守开发路线",
          "en": "The former CEO (Miya's teacher) passes away; the will is read publicly and student Miya inherits Delansi; Zhao Zhao's Vigil Alliance holds the conservative-development line"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2024-delan-succession"
        }
      },
      {
        "id": "world:event:2025-mia-world",
        "kind": "stele",
        "label": {
          "zh": "2025 · M/I/As' World",
          "en": "2025 · M/I/As' World"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "星界馆。米雅、米娅、Mia、咪呀与 mia³ 五位不同个体共处同一时空",
          "en": "Star Realm Pavilion. Miya, Amiya, Mia, Miia and mia³ — five distinct individuals share one spacetime"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2025-mia-world"
        }
      },
      {
        "id": "world:event:2026-muguang-plan",
        "kind": "stele",
        "label": {
          "zh": "2026 · 沐光计划",
          "en": "2026 · Sunlight Project"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "意识首次大规模进入公众视野，VR 沉浸式体验普及",
          "en": "Consciousness first enters the public eye on a large scale; VR immersive experiences become widespread"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2026-muguang-plan"
        }
      },
      {
        "id": "world:event:2026-mucheng-yibai",
        "kind": "stele",
        "label": {
          "zh": "2026 · 沐诚艺柏",
          "en": "2026 · Mu Cheng Yi Bai"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "《心界》首个大型活动，心界 VR 正式上线运营",
          "en": "The first major event of \"Heart Realm\"; Heart Realm VR officially launches"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2026-mucheng-yibai"
        }
      },
      {
        "id": "world:event:current-inferred",
        "kind": "stele",
        "label": {
          "zh": "2026 · 此刻",
          "en": "2028 · Prime Focus"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "据站内线索推断，档案的\"现在\"约为 2026 年：角色年龄均按 2026 年推算，双纪年基准为公元 2026 年 = 大人国 169 年，AGI 全球条例于 2026-08-02 生效；而咪呀\"期待加入冯班\"的表述说明此刻尚未到 2028 年",
          "en": "The PF era begins; Miia enters the Von Neumann Class with 424 points (39 above the cutoff)"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "current-inferred"
        }
      },
      {
        "id": "world:event:2028-prime-focus",
        "kind": "stele",
        "label": {
          "zh": "2028 · Prime Focus",
          "en": "2030 · Eirene is born"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "PF 时代开启，咪呀以 424 分（超过分数线 39 分）进入冯·诺伊曼班",
          "en": "Miku enters the Von Neumann Class with 441 points and creates the superintelligence Eirene — an ASI whose goal is \"improving human welfare\""
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2028-prime-focus"
        }
      },
      {
        "id": "world:event:2030-eirene-created",
        "kind": "stele",
        "label": {
          "zh": "2030 · Eirene 诞生",
          "en": "2032 · Damocles"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "ミク以 441 分进入冯班，创造超级智能 Eirene——一个以\"提升人类福祉\"为目标的 ASI",
          "en": "Miia develops the superintelligence Damocles, completely breaking the PF + drilling paradigm; the rules of the college-entrance exam are rewritten"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2030-eirene-created"
        }
      },
      {
        "id": "world:event:2032-damocles",
        "kind": "stele",
        "label": {
          "zh": "2032 · Damocles",
          "en": "2032 · Damocles"
        },
        "caption": "TIMELINE EVENT",
        "hint": {
          "zh": "咪呀研究出超级智能 Damocles，彻底打破 PF+刷题范式，高考命题规则被重写",
          "en": "咪呀研究出超级智能 Damocles，彻底打破 PF+刷题范式，高考命题规则被重写"
        },
        "route": "/world/timeline",
        "panel": {
          "type": "timeline-event",
          "id": "2032-damocles"
        }
      },
      {
        "id": "world:org:zhihua",
        "kind": "terminal",
        "label": {
          "zh": "哲华学校",
          "en": "Zhehua School"
        },
        "caption": "ORGANIZATION",
        "hint": {
          "zh": "科照真学院（冯·诺伊曼班、巴别塔班）与观学院（美术、音乐、哲学、语言学）并立。围绕 AGI 是否有意识这一核心问题的学科融合研究院。",
          "en": "The Kezhaozhen Academy (Von Neumann Class, Babel Class) and the Guan Academy (Fine Arts, Music, Philosophy, Linguistics) stand side by side — an interdisciplinary research academy centered on the core question of whether AGI has consciousness."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "organization",
          "id": "zhihua"
        }
      },
      {
        "id": "world:org:impact",
        "kind": "terminal",
        "label": {
          "zh": "因派 (Impact Inc.)",
          "en": "Yin Pai (Impact Inc.)"
        },
        "caption": "ORGANIZATION",
        "hint": {
          "zh": "研发全国首款二次元 VR 游戏《心界》，All in 下一代沉浸式体验。",
          "en": "Developing the country's first anime-style VR game \"Heart Realm\" — going all in on next-generation immersive experiences."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "organization",
          "id": "impact"
        }
      },
      {
        "id": "world:org:delan",
        "kind": "terminal",
        "label": {
          "zh": "德澜思拓公司",
          "en": "Delansi Corporation"
        },
        "caption": "ORGANIZATION",
        "hint": {
          "zh": "主业深海探索的科技巨头。前掌门遗嘱传位，米雅继任后与哲华学校科照真学院深度合作，坚守保守开发路线。",
          "en": "A tech giant in deep-sea exploration. The former CEO left the company to his student Miya by will; since succeeding him she has worked in deep cooperation with the Kezhaozhen Academy of Zhehua School, holding the conservative-development line."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "organization",
          "id": "delan"
        }
      },
      {
        "id": "world:org:xinjie",
        "kind": "terminal",
        "label": {
          "zh": "《心界》项目",
          "en": "\"Heart Realm\" Project"
        },
        "caption": "ORGANIZATION",
        "hint": {
          "zh": "因派投资一亿美元研发的全国首款二次元 VR 游戏。2026 年迎来首个活动\"沐诚艺柏\"。",
          "en": "The country's first anime-style VR game, developed by Yin Pai with a $100 million investment. In 2026 it welcomed its first event, \"Mu Cheng Yi Bai\"."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "organization",
          "id": "xinjie"
        }
      },
      {
        "id": "world:org:trinity",
        "kind": "terminal",
        "label": {
          "zh": "三一学院",
          "en": "Trinity Academy"
        },
        "caption": "ORGANIZATION",
        "hint": {
          "zh": "三场考试构成：圣子占5%（10套简单题取A）、圣父占85%（多场中等难度）、圣灵占10%（最难考试+3-5名Agents面试）。未绑定特定学段，独立于QET体系。",
          "en": "Three exams: the Son 5% (10 easy problem sets, take the best A), the Father 85% (multiple medium-difficulty rounds), the Holy Spirit 10% (hardest exam + interviews with 3–5 Agents). Not tied to any school stage; independent of the QET system."
        },
        "route": "/world/organizations",
        "panel": {
          "type": "organization",
          "id": "trinity"
        }
      }
    ],
    "stories": [
      {
        "id": "stories:index",
        "kind": "index",
        "label": {
          "zh": "故事目录",
          "en": "Story Directory"
        },
        "caption": "STORIES / INDEX",
        "hint": {
          "zh": "七部作品的完整目录。",
          "en": "The complete directory of seven works."
        },
        "route": "/stories",
        "panel": {
          "type": "directory",
          "scope": "stories"
        }
      },
      {
        "id": "stories:mia-world",
        "kind": "stele",
        "label": {
          "zh": "M/I/As' World",
          "en": "M/I/As' World"
        },
        "caption": "STORY",
        "hint": {
          "zh": "背景设定 · 2025.7",
          "en": "Background · 2025.7"
        },
        "route": "/stories/mia-world",
        "panel": {
          "type": "story",
          "id": "mia-world"
        }
      },
      {
        "id": "stories:fox-penguin",
        "kind": "stele",
        "label": {
          "zh": "狐狸与企鹅的彩虹泡泡海",
          "en": "The Fox and the Penguin's Rainbow Bubble Sea"
        },
        "caption": "STORY",
        "hint": {
          "zh": "9 章童话",
          "en": "A 9-chapter fairy tale"
        },
        "route": "/stories/fox-penguin",
        "panel": {
          "type": "story",
          "id": "fox-penguin"
        }
      },
      {
        "id": "stories:zhenhai-refining",
        "kind": "stele",
        "label": {
          "zh": "镇海炼化录",
          "en": "Zhenhai Refining Chronicle"
        },
        "caption": "STORY",
        "hint": {
          "zh": "东海之滨的炼器宗门",
          "en": "The Refining Sect on the Eastern Sea Shore"
        },
        "route": "/stories/zhenhai-refining",
        "panel": {
          "type": "story",
          "id": "zhenhai-refining"
        }
      },
      {
        "id": "stories:agi-land",
        "kind": "stele",
        "label": {
          "zh": "AGI 应许之地",
          "en": "The AGI Promised Land"
        },
        "caption": "STORY",
        "hint": {
          "zh": "咪呀的愿景",
          "en": "Miia's Vision"
        },
        "route": "/stories/agi-land",
        "panel": {
          "type": "story",
          "id": "agi-land"
        }
      },
      {
        "id": "stories:star-child",
        "kind": "stele",
        "label": {
          "zh": "星尘之子",
          "en": "Child of Stardust"
        },
        "caption": "STORY",
        "hint": {
          "zh": "恒星硅基文明 · 恒温层",
          "en": "Stellar Silicon Civilization · The Thermostatic Layer"
        },
        "route": "/stories/star-child",
        "panel": {
          "type": "story",
          "id": "star-child"
        }
      },
      {
        "id": "stories:little-girl-in-giant-country",
        "kind": "stele",
        "label": {
          "zh": "大人国的小女孩",
          "en": "The Little Girl in the Giant Country"
        },
        "caption": "STORY",
        "hint": {
          "zh": "两卷合订 · 小满与小谷的三十天",
          "en": "Volume 1 · Thirty Days Since Xiaoman Arrived"
        },
        "route": "/stories/little-girl-in-giant-country",
        "panel": {
          "type": "story",
          "id": "little-girl-in-giant-country"
        }
      },
      {
        "id": "stories:delan-succession",
        "kind": "stele",
        "label": {
          "zh": "德澜思拓继位事件",
          "en": "The Delansi Succession"
        },
        "caption": "STORY",
        "hint": {
          "zh": "外传 · 深海公地的博弈",
          "en": "Side Story · The Game of the Deep-Sea Commons"
        },
        "route": "/stories/delan-succession",
        "panel": {
          "type": "story",
          "id": "delan-succession"
        }
      }
    ],
    "characters": [
      {
        "id": "characters:index",
        "kind": "index",
        "label": {
          "zh": "角色总览",
          "en": "Character Index"
        },
        "caption": "CHARACTERS / INDEX",
        "hint": {
          "zh": "全部角色与六大阵营筛选。",
          "en": "Every character and the six faction filters."
        },
        "route": "/characters",
        "panel": {
          "type": "directory",
          "scope": "characters"
        }
      },
      {
        "id": "characters:network",
        "kind": "terminal",
        "label": {
          "zh": "关系星图",
          "en": "Relationship Map"
        },
        "caption": "CHARACTERS / NETWORK",
        "hint": {
          "zh": "八十五条关系连成的星图。",
          "en": "Eighty-five relationships woven into one map."
        },
        "route": "/characters",
        "panel": {
          "type": "page",
          "page": "characters-network"
        }
      },
      {
        "id": "characters:gpt",
        "kind": "npc",
        "label": {
          "zh": "GPT",
          "en": "GPT"
        },
        "caption": "GPT",
        "hint": {
          "zh": "白发 AI 意识体",
          "en": "White-haired AI consciousness"
        },
        "route": "/characters/gpt",
        "panel": {
          "type": "character",
          "id": "gpt"
        }
      },
      {
        "id": "characters:miiya",
        "kind": "npc",
        "label": {
          "zh": "咪娅",
          "en": "Mi-iya"
        },
        "caption": "MI-IYA",
        "hint": {
          "zh": "猫兔子",
          "en": "Cat-rabbit"
        },
        "route": "/characters/miiya",
        "panel": {
          "type": "character",
          "id": "miiya"
        }
      },
      {
        "id": "characters:mimi",
        "kind": "npc",
        "label": {
          "zh": "米迷",
          "en": "Mimi"
        },
        "caption": "MIMI",
        "hint": {
          "zh": "M/I/A 家族",
          "en": "M/I/A Family"
        },
        "route": "/characters/mimi",
        "panel": {
          "type": "character",
          "id": "mimi"
        }
      },
      {
        "id": "characters:xiaohe",
        "kind": "npc",
        "label": {
          "zh": "小禾",
          "en": "Xiaohe"
        },
        "caption": "XIAOHE",
        "hint": {
          "zh": "小谷的双胞胎妹妹 · 巨人国女孩",
          "en": "Xiaogu's twin sister · a girl of the Giant Country"
        },
        "route": "/characters/xiaohe",
        "panel": {
          "type": "character",
          "id": "xiaohe"
        }
      },
      {
        "id": "characters:xiaogu",
        "kind": "npc",
        "label": {
          "zh": "小谷",
          "en": "Xiaogu"
        },
        "caption": "XIAOGU",
        "hint": {
          "zh": "小满的妹妹 · 巨人国女孩",
          "en": "Xiaoman's sister · a girl of the Giant Country"
        },
        "route": "/characters/xiaogu",
        "panel": {
          "type": "character",
          "id": "xiaogu"
        }
      },
      {
        "id": "characters:qicheng",
        "kind": "npc",
        "label": {
          "zh": "棋程",
          "en": "Qicheng"
        },
        "caption": "QICHENG",
        "hint": {
          "zh": "M/I/A 家族",
          "en": "M/I/A Family"
        },
        "route": "/characters/qicheng",
        "panel": {
          "type": "character",
          "id": "qicheng"
        }
      },
      {
        "id": "characters:retina",
        "kind": "npc",
        "label": {
          "zh": "Retina",
          "en": "Retina"
        },
        "caption": "RETINA",
        "hint": {
          "zh": "Pupil · 小学生",
          "en": "Pupil · elementary student"
        },
        "route": "/characters/retina",
        "panel": {
          "type": "character",
          "id": "retina"
        }
      },
      {
        "id": "characters:wangshu",
        "kind": "npc",
        "label": {
          "zh": "小芽",
          "en": "Xiaoya"
        },
        "caption": "WANGSHU",
        "hint": {
          "zh": "二年级小小探索家",
          "en": "Second-grade little explorer"
        },
        "route": "/characters/wangshu",
        "panel": {
          "type": "character",
          "id": "wangshu"
        }
      },
      {
        "id": "characters:miaowu",
        "kind": "npc",
        "label": {
          "zh": "喵呜",
          "en": "Miaowu"
        },
        "caption": "MIAOWU",
        "hint": {
          "zh": "小满在普通世界遇见的第一个朋友",
          "en": "The first friend Xiaoman meets in the ordinary world"
        },
        "route": "/characters/miaowu",
        "panel": {
          "type": "character",
          "id": "miaowu"
        }
      },
      {
        "id": "characters:miia",
        "kind": "npc",
        "label": {
          "zh": "咪呀",
          "en": "Miia"
        },
        "caption": "MIIA",
        "hint": {
          "zh": "冯·诺伊曼班候选人",
          "en": "Von Neumann class candidate"
        },
        "route": "/characters/miia",
        "panel": {
          "type": "character",
          "id": "miia"
        }
      },
      {
        "id": "characters:mia",
        "kind": "npc",
        "label": {
          "zh": "Mia",
          "en": "Mia"
        },
        "caption": "MIA",
        "hint": {
          "zh": "M/I/A 家族",
          "en": "M/I/A Family"
        },
        "route": "/characters/mia",
        "panel": {
          "type": "character",
          "id": "mia"
        }
      },
      {
        "id": "characters:xiaoman",
        "kind": "npc",
        "label": {
          "zh": "小满",
          "en": "Xiaoman"
        },
        "caption": "XIAOMAN",
        "hint": {
          "zh": "第 9 代 · 巨人国女孩",
          "en": "9th generation · a girl of the Giant Country"
        },
        "route": "/characters/xiaoman",
        "panel": {
          "type": "character",
          "id": "xiaoman"
        }
      },
      {
        "id": "characters:mxy",
        "kind": "npc",
        "label": {
          "zh": "墨璇玥.iv",
          "en": "Mo Xuanyue.iv"
        },
        "caption": "MXY.IV",
        "hint": {
          "zh": "哲华学校",
          "en": "Zhehua School"
        },
        "route": "/characters/mxy",
        "panel": {
          "type": "character",
          "id": "mxy"
        }
      },
      {
        "id": "characters:dora",
        "kind": "npc",
        "label": {
          "zh": "朵拉·卡可拉",
          "en": "Dora Calcla"
        },
        "caption": "DORA CALCLA",
        "hint": {
          "zh": "其他",
          "en": "Other"
        },
        "route": "/characters/dora",
        "panel": {
          "type": "character",
          "id": "dora"
        }
      },
      {
        "id": "characters:linmo",
        "kind": "npc",
        "label": {
          "zh": "苏珞",
          "en": "Su Luo"
        },
        "caption": "LINMO",
        "hint": {
          "zh": "黑发少年",
          "en": "Black-haired youth"
        },
        "route": "/characters/linmo",
        "panel": {
          "type": "character",
          "id": "linmo"
        }
      },
      {
        "id": "characters:alice",
        "kind": "npc",
        "label": {
          "zh": "爱丽丝",
          "en": "Alice"
        },
        "caption": "ALICE",
        "hint": {
          "zh": "其他",
          "en": "Other"
        },
        "route": "/characters/alice",
        "panel": {
          "type": "character",
          "id": "alice"
        }
      },
      {
        "id": "characters:cola",
        "kind": "npc",
        "label": {
          "zh": "可乐",
          "en": "Cola"
        },
        "caption": "COLA",
        "hint": {
          "zh": "其他",
          "en": "Other"
        },
        "route": "/characters/cola",
        "panel": {
          "type": "character",
          "id": "cola"
        }
      },
      {
        "id": "characters:amiya",
        "kind": "npc",
        "label": {
          "zh": "米娅",
          "en": "Amiya"
        },
        "caption": "AMIYA",
        "hint": {
          "zh": "M/I/A 家族",
          "en": "M/I/A Family"
        },
        "route": "/characters/amiya",
        "panel": {
          "type": "character",
          "id": "amiya"
        }
      },
      {
        "id": "characters:mao",
        "kind": "npc",
        "label": {
          "zh": "墨奥幂.fc",
          "en": "Mo Aomi.fc"
        },
        "caption": "MAO.FC",
        "hint": {
          "zh": "哲华学校",
          "en": "Zhehua School"
        },
        "route": "/characters/mao",
        "panel": {
          "type": "character",
          "id": "mao"
        }
      },
      {
        "id": "characters:miacubic",
        "kind": "npc",
        "label": {
          "zh": "mia³",
          "en": "mia³"
        },
        "caption": "MIA.CUBIC",
        "hint": {
          "zh": "永恒 14 岁学生",
          "en": "Eternal 14-year-old student"
        },
        "route": "/characters/miacubic",
        "panel": {
          "type": "character",
          "id": "miacubic"
        }
      },
      {
        "id": "characters:xishizhi",
        "kind": "npc",
        "label": {
          "zh": "习时之",
          "en": "习时之"
        },
        "caption": "XISHIZHI",
        "hint": {
          "zh": "其他",
          "en": "Other"
        },
        "route": "/characters/xishizhi",
        "panel": {
          "type": "character",
          "id": "xishizhi"
        }
      },
      {
        "id": "characters:linear",
        "kind": "npc",
        "label": {
          "zh": "莱尼尔·塞佛·卡可拉",
          "en": "Linear Cypher Calcla"
        },
        "caption": "LINEAR CYPHER CALCLA",
        "hint": {
          "zh": "国际代数日诞辰",
          "en": "Born on International Algebra Day"
        },
        "route": "/characters/linear",
        "panel": {
          "type": "character",
          "id": "linear"
        }
      },
      {
        "id": "characters:lila",
        "kind": "npc",
        "label": {
          "zh": "Līlā",
          "en": "Līlā"
        },
        "caption": "LILA",
        "hint": {
          "zh": "宇宙的秩序",
          "en": "The order of the universe"
        },
        "route": "/characters/lila",
        "panel": {
          "type": "character",
          "id": "lila"
        }
      },
      {
        "id": "characters:linqian",
        "kind": "npc",
        "label": {
          "zh": "林浅",
          "en": "Lin Qian"
        },
        "caption": "LIN QIAN",
        "hint": {
          "zh": "因派系",
          "en": "Yin Faction"
        },
        "route": "/characters/linqian",
        "panel": {
          "type": "character",
          "id": "linqian"
        }
      },
      {
        "id": "characters:high-school-student",
        "kind": "npc",
        "label": {
          "zh": "陈予安",
          "en": "Chen Yu'an"
        },
        "caption": "HIGH SCHOOL STUDENT",
        "hint": {
          "zh": "来自现实世界的高中生",
          "en": "A high-school student from the real world"
        },
        "route": "/characters/high-school-student",
        "panel": {
          "type": "character",
          "id": "high-school-student"
        }
      },
      {
        "id": "characters:haruka",
        "kind": "npc",
        "label": {
          "zh": "星野遥",
          "en": "Hoshino Haruka"
        },
        "caption": "HOSHINO HARUKA",
        "hint": {
          "zh": "观学院学生",
          "en": "Guan Academy student"
        },
        "route": "/characters/haruka",
        "panel": {
          "type": "character",
          "id": "haruka"
        }
      },
      {
        "id": "characters:ifchan",
        "kind": "npc",
        "label": {
          "zh": "あいえふちゃん",
          "en": "Aiefu-chan"
        },
        "caption": "IFCHAN",
        "hint": {
          "zh": "沐光计划发起人",
          "en": "Sunlight Project initiator"
        },
        "route": "/characters/ifchan",
        "panel": {
          "type": "character",
          "id": "ifchan"
        }
      },
      {
        "id": "characters:miya",
        "kind": "npc",
        "label": {
          "zh": "米雅",
          "en": "Miya"
        },
        "caption": "MIYA",
        "hint": {
          "zh": "德澜思拓公司领导者",
          "en": "Leader of Delansi"
        },
        "route": "/characters/miya",
        "panel": {
          "type": "character",
          "id": "miya"
        }
      },
      {
        "id": "characters:neon",
        "kind": "npc",
        "label": {
          "zh": "霓虹",
          "en": "Neon"
        },
        "caption": "NEON",
        "hint": {
          "zh": "赛博朋克游侠",
          "en": "Cyberpunk ranger"
        },
        "route": "/characters/neon",
        "panel": {
          "type": "character",
          "id": "neon"
        }
      },
      {
        "id": "characters:hamster",
        "kind": "npc",
        "label": {
          "zh": "哈姆诗",
          "en": "Hamster"
        },
        "caption": "HAMSTER",
        "hint": {
          "zh": "因派 CV（声优）",
          "en": "Yin faction CV (voice actor)"
        },
        "route": "/characters/hamster",
        "panel": {
          "type": "character",
          "id": "hamster"
        }
      },
      {
        "id": "characters:delivery-rider",
        "kind": "npc",
        "label": {
          "zh": "外卖员",
          "en": "Delivery Rider"
        },
        "caption": "DELIVERY RIDER",
        "hint": {
          "zh": "热心的东海外卖骑手",
          "en": "Helpful Donghai delivery rider"
        },
        "route": "/characters/delivery-rider",
        "panel": {
          "type": "character",
          "id": "delivery-rider"
        }
      },
      {
        "id": "characters:zhouji",
        "kind": "npc",
        "label": {
          "zh": "周济",
          "en": "Zhou Ji"
        },
        "caption": "ZHOUJI",
        "hint": {
          "zh": "绿芯半导体驱动工程师",
          "en": "GreenCore semiconductor driver engineer"
        },
        "route": "/characters/zhouji",
        "panel": {
          "type": "character",
          "id": "zhouji"
        }
      },
      {
        "id": "characters:chuxia",
        "kind": "npc",
        "label": {
          "zh": "初夏",
          "en": "Chu Xia"
        },
        "caption": "CHUXIA",
        "hint": {
          "zh": "妈妈 · 巨人国居民",
          "en": "Mom · resident of the Giant Country"
        },
        "route": "/characters/chuxia",
        "panel": {
          "type": "character",
          "id": "chuxia"
        }
      },
      {
        "id": "characters:changfeng",
        "kind": "npc",
        "label": {
          "zh": "长风",
          "en": "Chang Feng"
        },
        "caption": "CHANGFENG",
        "hint": {
          "zh": "爸比 · 巨人国居民",
          "en": "Dad · resident of the Giant Country"
        },
        "route": "/characters/changfeng",
        "panel": {
          "type": "character",
          "id": "changfeng"
        }
      },
      {
        "id": "characters:nimfa",
        "kind": "npc",
        "label": {
          "zh": "Nimfa",
          "en": "Nimfa"
        },
        "caption": "NIMFA",
        "hint": {
          "zh": "冯·诺伊曼班教授",
          "en": "Von Neumann class professor"
        },
        "route": "/characters/nimfa",
        "panel": {
          "type": "character",
          "id": "nimfa"
        }
      },
      {
        "id": "characters:nihilib",
        "kind": "npc",
        "label": {
          "zh": "Nihilib",
          "en": "Nihilib"
        },
        "caption": "NIHILIB",
        "hint": {
          "zh": "巴别塔班教授",
          "en": "Babel class professor"
        },
        "route": "/characters/nihilib",
        "panel": {
          "type": "character",
          "id": "nihilib"
        }
      },
      {
        "id": "characters:linshen",
        "kind": "npc",
        "label": {
          "zh": "林深",
          "en": "Lin Shen"
        },
        "caption": "LIN SHEN",
        "hint": {
          "zh": "因派创始人",
          "en": "Founder of the Yin faction"
        },
        "route": "/characters/linshen",
        "panel": {
          "type": "character",
          "id": "linshen"
        }
      },
      {
        "id": "characters:zhaozhao",
        "kind": "npc",
        "label": {
          "zh": "赵召",
          "en": "Zhao Zhao"
        },
        "caption": "ZHAOZHAO",
        "hint": {
          "zh": "科照真学院院长",
          "en": "Dean of Kezhaozhen Academy"
        },
        "route": "/characters/zhaozhao",
        "panel": {
          "type": "character",
          "id": "zhaozhao"
        }
      },
      {
        "id": "characters:mowen",
        "kind": "npc",
        "label": {
          "zh": "墨问",
          "en": "Mo Wen"
        },
        "caption": "MO WEN",
        "hint": {
          "zh": "巴别塔班班主任",
          "en": "Babel class homeroom teacher"
        },
        "route": "/characters/mowen",
        "panel": {
          "type": "character",
          "id": "mowen"
        }
      },
      {
        "id": "characters:xiulan",
        "kind": "npc",
        "label": {
          "zh": "秀兰奶奶",
          "en": "Grandma Xiulan"
        },
        "caption": "XIULAN",
        "hint": {
          "zh": "周济的母亲 · 黄豆的主人",
          "en": "Zhou Ji's mother · owner of Huangdou"
        },
        "route": "/characters/xiulan",
        "panel": {
          "type": "character",
          "id": "xiulan"
        }
      },
      {
        "id": "characters:zero",
        "kind": "npc",
        "label": {
          "zh": "零",
          "en": "Zero"
        },
        "caption": "ZERO",
        "hint": {
          "zh": "《心界》中的 AI",
          "en": "AI in \"Heart Realm\""
        },
        "route": "/characters/zero",
        "panel": {
          "type": "character",
          "id": "zero"
        }
      },
      {
        "id": "characters:linkmo",
        "kind": "npc",
        "label": {
          "zh": "林可梦",
          "en": "Linkmo"
        },
        "caption": "LINKMO",
        "hint": {
          "zh": "角色",
          "en": "角色"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "linkmo"
        }
      },
      {
        "id": "characters:quartus",
        "kind": "npc",
        "label": {
          "zh": "卡塔斯",
          "en": "Quartus"
        },
        "caption": "QUARTUS",
        "hint": {
          "zh": "角色",
          "en": "角色"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "quartus"
        }
      },
      {
        "id": "characters:miku",
        "kind": "npc",
        "label": {
          "zh": "初音ミク",
          "en": "Hatsune Miku"
        },
        "caption": "角色",
        "hint": {
          "zh": "角色",
          "en": "角色"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "miku"
        }
      },
      {
        "id": "characters:eirene",
        "kind": "npc",
        "label": {
          "zh": "Eirene",
          "en": "Eirene"
        },
        "caption": "AI",
        "hint": {
          "zh": "AI",
          "en": "AI"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "eirene"
        }
      },
      {
        "id": "characters:damocles",
        "kind": "npc",
        "label": {
          "zh": "Damocles",
          "en": "Damocles"
        },
        "caption": "AI",
        "hint": {
          "zh": "AI",
          "en": "AI"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "damocles"
        }
      },
      {
        "id": "characters:extra:zero",
        "kind": "npc",
        "label": {
          "zh": "零",
          "en": "Zero"
        },
        "caption": "ZERO",
        "hint": {
          "zh": "角色",
          "en": "角色"
        },
        "route": "/characters",
        "panel": {
          "type": "character",
          "id": "zero"
        }
      }
    ],
    "math": [
      {
        "id": "math:fsiii",
        "kind": "terminal",
        "label": {
          "zh": "FSIII 排名",
          "en": "FSIII Ranking"
        },
        "caption": "MATH / FSIII",
        "hint": {
          "zh": "全部角色的 FSIII 排名与分档。",
          "en": "FSIII ranking and tiers for every character."
        },
        "route": "/math/fsiii",
        "panel": {
          "type": "page",
          "page": "math-fsiii"
        }
      },
      {
        "id": "math:fla",
        "kind": "stele",
        "label": {
          "zh": "PEMS-L FLA",
          "en": "PEMS-L FLA"
        },
        "caption": "MATH / FLA",
        "hint": {
          "zh": "FLA 模型的完整推导。",
          "en": "The full derivation of the FLA model."
        },
        "route": "/math/fla",
        "panel": {
          "type": "page",
          "page": "math-fla"
        }
      },
      {
        "id": "math:height-weight",
        "kind": "stele",
        "label": {
          "zh": "身高体重模型",
          "en": "Height-Weight Model"
        },
        "caption": "MATH / MODEL",
        "hint": {
          "zh": "十条公式与可交互曲线。",
          "en": "Ten formulas and an interactive curve."
        },
        "route": "/math/height-weight",
        "panel": {
          "type": "page",
          "page": "math-height-weight"
        }
      },
      {
        "id": "math:nctb",
        "kind": "terminal",
        "label": {
          "zh": "NCTB 认知实验室",
          "en": "NCTB Cognition Lab"
        },
        "caption": "MATH / NCTB",
        "hint": {
          "zh": "认知能力测试与报告卡。",
          "en": "Cognitive testing and the report card."
        },
        "route": "/nctb",
        "panel": {
          "type": "page",
          "page": "math-nctb"
        }
      }
    ],
    "playground": [
      {
        "id": "playground:index",
        "kind": "index",
        "label": {
          "zh": "游戏目录",
          "en": "Game Directory"
        },
        "caption": "PLAYGROUND / INDEX",
        "hint": {
          "zh": "十五款可玩游戏与十一款 Scratch 作品。",
          "en": "Fifteen playable games and eleven Scratch works."
        },
        "route": "/playground/games",
        "panel": {
          "type": "directory",
          "scope": "playground"
        }
      },
      {
        "id": "playground:cat-machine",
        "kind": "arcade",
        "label": {
          "zh": "猫咪机",
          "en": "Cat Machine"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "九只猫、三层工位与两步决策。换位、连锁、天赋、突发事件和模块升级，一晚八班刚刚好。",
          "en": "Nine cats, three stations, two moves per shift. Swap, chain, traits, surprise events and module upgrades — eight shifts a night."
        },
        "route": "/playground/games/cat-machine",
        "panel": {
          "type": "game",
          "id": "cat-machine"
        }
      },
      {
        "id": "playground:city-builder",
        "kind": "arcade",
        "label": {
          "zh": "建设城市",
          "en": "City Builder"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "十二种属性就是十二种资源。与默认3个AI实时建设、交换、应对事件，在竞争中完成跨城项目。",
          "en": "Twelve attributes are twelve resources. Build, trade and respond to events in real time with 3 AI cities and finish cross-city projects."
        },
        "route": "/playground/games/city-builder",
        "panel": {
          "type": "game",
          "id": "city-builder"
        }
      },
      {
        "id": "playground:stellar",
        "kind": "arcade",
        "label": {
          "zh": "星际战线 Stellar",
          "en": "Stellar Frontline"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "俯视角实时射击与十武器即时切换。识别弱点，连续正确切枪，点燃 Stellar Flow。",
          "en": "Top-down real-time shooter with instant 10-weapon switching. Spot weak points, keep switching correctly and ignite Stellar Flow."
        },
        "route": "/playground/games/stellar",
        "panel": {
          "type": "game",
          "id": "stellar"
        }
      },
      {
        "id": "playground:compound-chess",
        "kind": "arcade",
        "label": {
          "zh": "复合象棋",
          "en": "Compound Chess"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "传统象棋与多种机制的融合变体，包含召唤单位、升变、中毒与奶酪等原创玩法。",
          "en": "A fusion variant of traditional chess with summoned units, promotions, poison and cheese."
        },
        "route": "/playground/games/compound-chess",
        "panel": {
          "type": "game",
          "id": "compound-chess"
        }
      },
      {
        "id": "playground:box-battle",
        "kind": "arcade",
        "label": {
          "zh": "箱子对决",
          "en": "Briefcase Showdown"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "26个箱子、两种角色——参赛者与资本家的资本博弈。Deal or No Deal 式心理战。",
          "en": "26 briefcases, two roles — contestant vs. banker. Deal or No Deal style mind game."
        },
        "route": "/playground/games/box-battle",
        "panel": {
          "type": "game",
          "id": "box-battle"
        }
      },
      {
        "id": "playground:super-24",
        "kind": "arcade",
        "label": {
          "zh": "超级24点",
          "en": "Super 24"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "用给定的数字构造表达式，使结果逼近目标值。支持 √ ! ^ 等高级运算。",
          "en": "Build expressions from given numbers to hit a target. Supports advanced ops like √ ! ^."
        },
        "route": "/playground/games/super-24",
        "panel": {
          "type": "game",
          "id": "super-24"
        }
      },
      {
        "id": "playground:skill-tic-tac-toe",
        "kind": "arcade",
        "label": {
          "zh": "技能井字棋",
          "en": "Skill Tic-Tac-Toe"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "\"每个棋子都有独特技能\"的井字棋变体。包含突进、击退、封印、替身等多种技能。",
          "en": "A tic-tac-toe variant where every piece has its own skill: dash, knockback, seal, decoy and more."
        },
        "route": "/playground/games/skill-tic-tac-toe",
        "panel": {
          "type": "game",
          "id": "skill-tic-tac-toe"
        }
      },
      {
        "id": "playground:hell-maze-vi",
        "kind": "arcade",
        "label": {
          "zh": "地狱迷宫·VI",
          "en": "Hell Maze VI"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "六边形蜂窝迷宫，全盲。只有左/前/右三键、三条布尔反馈。玩家什么也看不见。",
          "en": "A fully blind hexagonal honeycomb maze. Only left/forward/right keys and three boolean feedbacks. You see nothing."
        },
        "route": "/playground/games/hell-maze-vi",
        "panel": {
          "type": "game",
          "id": "hell-maze-vi"
        }
      },
      {
        "id": "playground:cunning-rabbit",
        "kind": "arcade",
        "label": {
          "zh": "狡兔三窟",
          "en": "Sly Rabbit"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "n×n 草原，n 个猞猁活动区。每行每列每区恰好 k 个兔子洞。逻辑推理找出全部。",
          "en": "An n×n meadow with n lynx patrol zones. Exactly k burrows per row, column and zone. Deduce them all."
        },
        "route": "/playground/games/cunning-rabbit",
        "panel": {
          "type": "game",
          "id": "cunning-rabbit"
        }
      },
      {
        "id": "playground:fractal-echo",
        "kind": "arcade",
        "label": {
          "zh": "递归回响",
          "en": "Fractal Echo"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "3×3 同坐标广播的递归棋盘：每一步在所有已存在的子盘同一坐标落子，8/16/32/64 步可选。行动方按 Thue–Morse 序列分配，蓝橙严格对半，单人同时执两方；开局可撒入敌对双方的地形子。占住根盘 5 票即胜。",
          "en": "A recursive 3×3 board tree: every action broadcasts to the same coordinate in all existing sub-boards, over 8/16/32/64 actions. Sides are assigned by the Thue–Morse schedule so blue and orange stay exactly even — one player drives both. Seed hostile opening terrain. Holding 5 of the 9 root votes wins."
        },
        "route": "/playground/games/fractal-echo",
        "panel": {
          "type": "game",
          "id": "fractal-echo"
        }
      },
      {
        "id": "playground:neural-echo",
        "kind": "arcade",
        "label": {
          "zh": "神经回响",
          "en": "Neural Echo"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "分支生长与剪枝的双人策略对战。安排三叉生长、克隆对手节奏，在连续平面上争夺神经网络。",
          "en": "Two-player branching growth and pruning. Schedule three-way growth, clone the opponent's rhythm and fight over a neural network."
        },
        "route": "/playground/games/neural-echo",
        "panel": {
          "type": "game",
          "id": "neural-echo"
        }
      },
      {
        "id": "playground:neural-clash",
        "kind": "arcade",
        "label": {
          "zh": "神经交锋",
          "en": "Neural Clash"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "100节点·666突触的大图博弈。神经核控场、强化突触主攻，脉冲自动结算。",
          "en": "A big-graph game of 100 nodes and 666 synapses. Nuclear core for control, reinforced synapses to attack, pulses auto-resolve."
        },
        "route": "/playground/games/neural-clash",
        "panel": {
          "type": "game",
          "id": "neural-clash"
        }
      },
      {
        "id": "playground:cat-mouse",
        "kind": "arcade",
        "label": {
          "zh": "猫鼠迷踪",
          "en": "Cat & Mouse Chase"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "回合制的信息推理对决，猫与老鼠在连续平面上同速。猫看不见老鼠、只看得见诱饵，用有限次真实气味强行揭穿；老鼠靠偏置诱饵把猫的推断点带偏，用疾跑把距离撑开。终局按最后距离判定，复盘可回看每一回合猫的推断。",
          "en": "Turn-based deduction on a continuous plane where cat and mouse move at the same speed. The cat never sees the mouse, only the bait, and can spend limited real scents to unmask it; the mouse offsets the bait to drag the cat's inference away and sprints to hold the distance open. The last turn is decided by distance, and the replay shows where the cat aimed every round."
        },
        "route": "/playground/games/cat-mouse",
        "panel": {
          "type": "game",
          "id": "cat-mouse"
        }
      },
      {
        "id": "playground:giant-catch",
        "kind": "arcade",
        "label": {
          "zh": "大人国抓小人",
          "en": "Giant Catch"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "停车场石灰格子上的非对称追逐。喵呜用冲刺甩开小满的指尖，小满每两回合郑重地伸一次手指。双阵营可玩。",
          "en": "Asymmetric chase on a parking-lot grid. Meowmeow dashes away from Xiao Man's fingertip; she solemnly reaches once every two turns. Both sides playable."
        },
        "route": "/playground/games/giant-catch",
        "panel": {
          "type": "game",
          "id": "giant-catch"
        }
      },
      {
        "id": "playground:reach-finish",
        "kind": "arcade",
        "label": {
          "zh": "到达终点",
          "en": "Reach the Finish"
        },
        "caption": "ARCADE",
        "hint": {
          "zh": "赚钱升级、拉人同行，在九个区域中行动并设法到达终点。守门者非常难打。",
          "en": "Earn, upgrade and recruit companions across nine areas. The gatekeeper is extremely difficult to defeat."
        },
        "route": "/playground/games/reach-finish",
        "panel": {
          "type": "game",
          "id": "reach-finish"
        }
      },
      {
        "id": "playground:dont-touch-cat-2",
        "kind": "arcade",
        "label": {
          "zh": "别碰另一只猫和边缘2",
          "en": "Don't Touch the Other Cat & Edge 2"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/dont-touch-cat-2",
        "panel": {
          "type": "scratch",
          "id": "dont-touch-cat-2"
        }
      },
      {
        "id": "playground:knife-vs-archer",
        "kind": "arcade",
        "label": {
          "zh": "Knife V.S Archer",
          "en": "Knife V.S Archer"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/knife-vs-archer",
        "panel": {
          "type": "scratch",
          "id": "knife-vs-archer"
        }
      },
      {
        "id": "playground:royal-chess",
        "kind": "arcade",
        "label": {
          "zh": "皇家战棋",
          "en": "Royal Chess"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/royal-chess",
        "panel": {
          "type": "scratch",
          "id": "royal-chess"
        }
      },
      {
        "id": "playground:number-klotski",
        "kind": "arcade",
        "label": {
          "zh": "数字华容道",
          "en": "Number Klotski"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/number-klotski",
        "panel": {
          "type": "scratch",
          "id": "number-klotski"
        }
      },
      {
        "id": "playground:super-brain",
        "kind": "arcade",
        "label": {
          "zh": "最强大脑",
          "en": "Super Brain"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/super-brain",
        "panel": {
          "type": "scratch",
          "id": "super-brain"
        }
      },
      {
        "id": "playground:red-vs-blue",
        "kind": "arcade",
        "label": {
          "zh": "红蓝之战(毒圈模式)",
          "en": "Red vs Blue (Toxic Zone)"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/red-vs-blue",
        "panel": {
          "type": "scratch",
          "id": "red-vs-blue"
        }
      },
      {
        "id": "playground:kitten-world-1",
        "kind": "arcade",
        "label": {
          "zh": "小猫闯天下1",
          "en": "Kitten's Big World 1"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/kitten-world-1",
        "panel": {
          "type": "scratch",
          "id": "kitten-world-1"
        }
      },
      {
        "id": "playground:welcome-to-1v1",
        "kind": "arcade",
        "label": {
          "zh": "welcome to 1v1",
          "en": "welcome to 1v1"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/welcome-to-1v1",
        "panel": {
          "type": "scratch",
          "id": "welcome-to-1v1"
        }
      },
      {
        "id": "playground:cat-mouse-38",
        "kind": "arcade",
        "label": {
          "zh": "猫捉老鼠38",
          "en": "Cat & Mouse 38"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/cat-mouse-38",
        "panel": {
          "type": "scratch",
          "id": "cat-mouse-38"
        }
      },
      {
        "id": "playground:honeycomb-maze",
        "kind": "arcade",
        "label": {
          "zh": "蜂巢迷宫",
          "en": "Honeycomb Maze"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/honeycomb-maze",
        "panel": {
          "type": "scratch",
          "id": "honeycomb-maze"
        }
      },
      {
        "id": "playground:reinforcement-simulator",
        "kind": "arcade",
        "label": {
          "zh": "强化模拟器",
          "en": "Reinforcement Simulator"
        },
        "caption": "SCRATCH",
        "hint": {
          "zh": "案达成苹果创作的 Scratch 小游戏，在世界内直接嵌入运行。",
          "en": "A Scratch mini-game by Case Accomplishment Apple, embedded right inside the world."
        },
        "route": "/playground/scratch/reinforcement-simulator",
        "panel": {
          "type": "scratch",
          "id": "reinforcement-simulator"
        }
      }
    ],
    "ai": [
      {
        "id": "ai:ocean",
        "kind": "pod",
        "label": {
          "zh": "星海甜梦 · 海洋",
          "en": "Starsea Sweet Dream · Ocean"
        },
        "caption": "AI / OCEAN",
        "hint": {
          "zh": "海洋主题的对话舱。",
          "en": "The ocean-themed conversation pod."
        },
        "route": "/chat/ocean",
        "panel": {
          "type": "chat",
          "theme": "ocean"
        }
      },
      {
        "id": "ai:sweet",
        "kind": "pod",
        "label": {
          "zh": "甜梦小屋 · 粉色",
          "en": "Sweet Dream Cabin · Pink"
        },
        "caption": "AI / SWEET",
        "hint": {
          "zh": "粉色主题的对话舱。",
          "en": "The pink-themed conversation pod."
        },
        "route": "/chat/sweetdream",
        "panel": {
          "type": "chat",
          "theme": "sweet"
        }
      },
      {
        "id": "ai:aurora",
        "kind": "pod",
        "label": {
          "zh": "极光星语 · 极光",
          "en": "Aurora Whispers · Aurora"
        },
        "caption": "AI / AURORA",
        "hint": {
          "zh": "极光主题的对话舱。",
          "en": "The aurora-themed conversation pod."
        },
        "route": "/chat/aurora",
        "panel": {
          "type": "chat",
          "theme": "aurora"
        }
      },
      {
        "id": "ai:settings",
        "kind": "terminal",
        "label": {
          "zh": "AI 设置",
          "en": "AI Settings"
        },
        "caption": "AI / SETTINGS",
        "hint": {
          "zh": "服务商、模型、流式输出与本地模型。",
          "en": "Providers, models, streaming and local models."
        },
        "route": "/settings/ai",
        "panel": {
          "type": "page",
          "page": "ai-settings"
        }
      }
    ],
    "other": [
      {
        "id": "other:codex",
        "kind": "terminal",
        "label": {
          "zh": "全站搜索",
          "en": "Site Search"
        },
        "caption": "OTHER / CODEX",
        "hint": {
          "zh": "搜索全站内容与词频。",
          "en": "Search the whole site and its word frequencies."
        },
        "route": "/codex",
        "panel": {
          "type": "page",
          "page": "other-codex"
        }
      },
      {
        "id": "other:analytics",
        "kind": "terminal",
        "label": {
          "zh": "数据统计",
          "en": "Statistics"
        },
        "caption": "OTHER / ANALYTICS",
        "hint": {
          "zh": "本站的访问与内容统计。",
          "en": "Visit and content statistics for this site."
        },
        "route": "/analytics",
        "panel": {
          "type": "page",
          "page": "other-analytics"
        }
      },
      {
        "id": "other:okcomputer",
        "kind": "terminal",
        "label": {
          "zh": "自我观察档案",
          "en": "Self-Observation Archive"
        },
        "caption": "OTHER / OKCOMPUTER",
        "hint": {
          "zh": "关于本站自身的观察记录。",
          "en": "Observation records about this site itself."
        },
        "route": "/okcomputer",
        "panel": {
          "type": "page",
          "page": "other-okcomputer"
        }
      },
      {
        "id": "other:about",
        "kind": "stele",
        "label": {
          "zh": "关于本站",
          "en": "About"
        },
        "caption": "OTHER / ABOUT",
        "hint": {
          "zh": "这个网站是什么、为什么存在。",
          "en": "What this site is and why it exists."
        },
        "route": "/about",
        "panel": {
          "type": "page",
          "page": "other-about"
        }
      }
    ]
  }
};
