# findings-site

> 审查簇：`site`（站点页面、路由、导航、国际化、响应式、内容自洽性）。
> 环境：本地 Vite dev server `http://127.0.0.1:5173`，Edge（msedge）headless，playwright-core；视口 1440×900，响应式复核 375×812 / 768×1024。
> 只读红线：未修改 `E:\app` 下任何已跟踪源码；脚本、JSON 证据与截图均在 `docs/audit-2026-11-22/` 内。

## 覆盖清单

### 访问过的路由（均真实在浏览器打开，非仅看代码）

**合法页面**
- `/`（首页 Portal）：正常，0 条 pageerror。
- `/world`（别名 → `/world/settings`）、`/world/settings`、`/world/overview`、`/world/qet`、`/world/timeline`、`/world/organizations`、`/world/dictionary`、`/world/prime-focus`、`/world/pacific-islands`：全部正常渲染。
- `/characters`、`/characters/all`（301 → `/characters`）、`/characters/zhehua`（301 → `?group=zhehua`）、`/characters?group=mia-family`、详情 `/characters/gpt`、`/characters/miiya`、`/characters/linkmo`、`/characters/mimi`、`/characters/xiaohe`、`/characters/xiaogu`：全部正常；详情 h1 与列表名一致。
- `/stories`、`/stories/mia-world`（→ `chapters/1`）、`/stories/mia-world/chapters/1`、`/stories/mia-world/chapters/3`、`/stories/fox-penguin/chapters/9`、`/stories/zhenhai-refining/chapters/8`、`/stories/agi-land/chapters/1`、`/stories/star-child/chapters/1`、`/stories/little-girl-in-giant-country/parts/1/chapters/1`、`/stories/delan-succession/chapters/5`：全部正常。
- `/miia`（→ `/miia/world`）、`/miia/world`、`/miia/math`、`/miia/poems`：正常。
- `/math`（→ `/math/fsiii`）、`/math/fsiii`、`/math/fla`、`/math/height-weight`：正常（h1 文案问题见 [site-04]）。
- `/codex`（全站搜索/内容地图）：正常。
- `/nctb`（认知实验室）：正常（分测验区块文案问题见 [site-02]）。
- `/analytics`（数据统计）：正常（见 [site-06]、[site-07]）。
- `/okcomputer`：正常（整页文案问题见 [site-01]）。
- `/other`：正常。
- `/playground/games`、`/playground/scratch`、`/playground/rules`：列表正常；`/playground/games/quiz`（遗留入口）、`/playground/rules/reach-finish` 详情正常。

**非法 / 404 路由**（全部正确落到 404 页，地址栏 URL 未被意外改写）
- `/this-does-not-exist`
- `/playground/games/not-a-game`、`/playground/scratch/not-a-game`、`/playground/rules/not-a-game`
- `/world/not-a-section`、`/math/not-a-section`、`/miia/not-a-section`
- `/characters/not-a-character`、`/stories/not-a-story`
- 章节非法：`/stories/mia-world/chapters/0`、`/stories/mia-world/chapters/abc`、`/stories/mia-world/chapters/99`、`/stories/little-girl-in-giant-country/parts/99/chapters/1`：均 404。

**导航 / 搜索 / 页脚实测**
- 顶部 8 个主入口（咪呀 / 世界观 / 故事 / 角色 / 数学 / 游戏 / AI / 其他）href 正确；按路由复核当前项高亮全部正确。
- 移动端汉堡菜单可打开（展开后 39 个链接）、可关闭。
- `/` 快捷键与导航搜索按钮均可打开搜索弹窗；“喵呜”命中 11 条、“猫”命中 9 条；点击首条结果跳转 `/characters/miaowu` 并关闭弹窗。
- 页脚外链 `https://space.bilibili.com/396073700` 返回 200，`target="_blank" rel="noopener noreferrer"`。
- Scratch 11 个外链（`https://www.haohaodada.com/new/Scratch3/index.html?id=<id>`）HTTP 全部 200；详情锚点 `target="_blank" rel="noopener noreferrer"`（`src/pages/Playground.tsx:493`）。

**响应式复核（375×812 / 768×1024）**
- 首页、`/characters`、`/stories` 阅读页、`/world/settings`、`/codex`、`/analytics`：文档级无横向溢出、无导航遮挡、无不可点击按钮；仅二级标签行在 375 下被裁切（见 [site-09]）。

**内容自洽性核对**
- 章节上下篇：第 1 章无上一篇、末章无下一篇；点“下一章/上一章”跳转章节号正确；未出现跳到第 0 章或超界章节（`/stories/mia-world/chapters/3` 末章有“上一章”按钮，diag-stories.mjs 实测确认）。
- 角色筛选计数（主网格 39 + 补充 6 = 45）：all 45、mia-family 13、zhehua 13、yin 9、delansi 7、grownup-country 16、other 17；详情名与列表一致。
- Analytics 播种 5 次访问 + 2 次搜索后，页面显示访问 6 / 浏览页面 6 / 活跃天数 1 / 搜索 2，与本机原始记录自洽。

### 跳过（按派单明确不做）
- `/chat*`、`/chat/ocean`、`/chat/sweetdream`、`/chat/aurora`、`/settings/ai`、`/api` 页面与 AI/BYOK/模型下载/对话相关代码。
- 14 个游戏的内部逻辑（胜负判定、状态机、结算、存档等，由另一子智能体负责）；本簇仅验证游戏入口卡片标题/描述/链接。
- Scratch 外链指向的外部游戏内容本身。

### 未能覆盖 / 存疑
- `/miia/poems` 诗歌正文按设计保留原文中文（非 i18n 缺陷），未逐句核对翻译策略。
- `/analytics` 中其余插值后缀（`DataStatsPage.tsx:459、477、482、492`）在英文模式实测已正常翻译（见 diag-analytics-en2 输出），未列为 finding；如后续词典调整需回归。
- 主维度网格在 `/nctb` 切换语言后约需 2.5s 重渲染；早期 1.3s 采样会误报主网格残留，3s 后采样确认主网格英文正常，问题仅限互动分测验区块（见 [site-02]）。

## 发现

### [site-01] `/okcomputer` 整页在英文模式下仍为中文
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/okcomputer`
- 复现步骤：1) 打开 `http://127.0.0.1:5173/okcomputer`；2) 右上角切换到 EN；3) 观察页头标题、导航项、Hero 标题与长段说明、维度总览标题/标签/描述、页脚免责声明。
- 预期：英文模式下标题、按钮、正文、免责声明均切换为英文（或走 `L()` 词典）。
- 实际：整页持续残留中文，包括页头“自我观察档案”、导航“总览 / 逐条档案 / 功能域 / 时间线 / 模式洞察 / 就诊摘要”、Hero“46 条自我观察，与两套神经多样性描述的逐条对照”及整段说明、“阅读边界”免责声明、维度总览“谱系相关 / 多动注意相关 / 交叉共享 / 时间标注”及其描述、页脚整句免责声明。
- 代码位置：
  - `src/sections/okcomputer/Header.tsx:16`（标题“自我观察档案”）；导航数组 `Header.tsx:2-7`（总览/逐条档案/功能域/时间线/模式洞察/就诊摘要），整文件未引入 `L`。
  - `src/sections/okcomputer/Footer.tsx:8`（“自我观察档案”）、`Footer.tsx:15`（免责声明整句）。
  - `src/sections/okcomputer/Hero.tsx:19-27`（h1 与长段说明）；`Hero.tsx:4-8` 统计标签“条自我观察 / 谱系相关主题 / 多动注意相关主题 / 交叉共享主题 / 个月｜最早语言发育线索”；`Hero.tsx:43,46-49`（“阅读边界”段落）。
  - 同目录 `Archive/Clinic/Domains/Insights/Overview/Timeline` 组件均未接入 i18n 词典。
- 证据：`shots/site-okcomputer-en.png`；`tools/followup2.json` → `okEn.cjk`（31 条中文残留样本）；`tools/i18n-scan.json` `/okcomputer` enResidual。
- 置信度：已复现

### [site-02] `/nctb` 互动分测验的指数组与任务卡标题/说明在英文模式残留中文
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/nctb`
- 复现步骤：1) 打开 `/nctb`；2) 切换 EN 并等待 ≥3s 重渲染；3) 滚动到 INTERACTIVE SUBTESTS 区块，查看指数组标题/描述与任务卡标题/tagline。
- 预期：英文模式下指数名（如 Verbal Comprehension）、任务名（如 Reflex）与说明句翻译为英文；数据中的 `english` 字段应作为英文标题使用。
- 实际：指数组与任务卡仍显示中文标题与整句说明。残留例：指数“言语理解 / 视觉空间 / 流体推理 / 工作记忆 / 加工速度 / 策略与迁移”及各自描述；任务“闪电反应 / 记忆矩阵 / 色词干扰 / 旋转归位 / 汉诺塔 / 目标搜索 / 符号译码 / 符号检索 / 数字广度”及各自 tagline。
- 代码位置：
  - 指数数据：`src/nctb/indices.ts:41,43,51,53,61,63,71,73,81,83,91,93`（title / description 中文字符串；同对象已有 `english` 字段但未用于英文模式）。
  - 任务数据：`src/nctb/interactive/trials.ts:62,64,77,79,92,94,107,109,122,124,137,139`（title / tagline 中文字符串；同对象已有 `english` 字段）。
  - 渲染处：`src/nctb/interactive/InteractiveTrials.tsx:102,105`（指数标题/描述）、`:130,132`（任务标题/tagline），虽包了 `L()`，但词典未收录这些字符串，`L` 回退原文。
- 证据：`shots/site-nctb-en-trials.png`（英文模式下“言语理解 / 视觉空间 / 旋转归位 / 流体推理”及中文说明清晰可见）；`tools/i18n-scan.json` `/nctb` enResidual（26 条）；`tools/diag-nctb2` 3s 后采样输出。
- 置信度：已复现

### [site-03] `/characters` 一览表的性别、职业列在英文模式残留中文
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/characters`
- 复现步骤：1) 打开 `/characters`；2) 切换 EN；3) 滚动到角色一览表（Roster Table），查看性别列与职业列。
- 预期：英文模式下性别（女/男/未知）、职业（学生/教授/猫/无/声优/外卖员/工程师……）翻译为英文；角色名为专有名词保留原文可接受。
- 实际：性别列残留“女 / 男 / 未知”，职业列残留“学生 / 猫兔子 / 无 / 猫 / 声优 / 外卖员 / 工程师 / 赛博朋克游侠 / 纺织”等中文原值；40 行表格全部未走翻译。
- 代码位置：`src/pages/CharactersPage.tsx:350`（`{row.gender}` 原值直出）、`:352`（`{row.occupation}` 原值直出）；数据源 `ROSTER_TABLE_ZH` 定义于 `CharactersPage.tsx:75` 起（40 行）。表头已做双语（`:340-343`），但单元格值未翻译。
- 证据：`shots/site-characters-roster-en.png`；`tools/followup2.json` → `charactersEn`（rowCount 40，cjkSample / firstRows 含 女/男/未知/学生/猫兔子/无）。
- 置信度：已复现

### [site-04] `/math/*` 页面 h1 在中文模式下硬编码英文 “MathModels”
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/math/fsiii`、`/math/fla`、`/math/height-weight`
- 复现步骤：1) 保持默认中文模式打开 `/math/fsiii`；2) 查看页面主标题；3) 再访问 `/math/fla`、`/math/height-weight` 复核。
- 预期：中文模式下 h1 显示中文标题（与副标题“数学模型、排名系统与量化分析”一致）；英文模式再显示英文。
- 实际：h1 恒为硬编码字符串 `MathModels`，中文模式下页面其余文案为中文，唯独主标题是英文。
- 代码位置：`src/pages/MathModelsPage.tsx:366`（`<h1 className="aurora-title">MathModels</h1>`，未接 `L()` / `_en` 分支）；同文件副标题 `:370` 已做双语分支，可对照。
- 证据：`shots/site-math-mathmodels-h1.png`（中文导航/副标题下 h1 为 MathModels）；`tools/probe-routes.json` 三条 math 路由 h1 均为 `MathModels`。
- 置信度：已复现

### [site-05] 404 页在英文模式下标题/描述残留中文，守卫 message 模板串未走词典
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/world/not-a-section`、`/math/not-a-section`、`/miia/not-a-section`、`/characters/not-a-character`、`/stories/not-a-story`、`/playground/*/not-a-game`、`/this-does-not-exist`
- 复现步骤：1) 切换 EN；2) 访问任一非法路由（如 `/world/not-a-section`）；3) 查看 404 页标题与描述句。
- 预期：英文模式下 404 标题、描述句（域名提示 + “可返回上一层或回到首页”）均为英文；按钮已翻译（实测 Go back / Back to home 正常）。
- 实际：标题残留中文域名前缀（如“世界领域 not found: not-a-section”），描述句整句残留中文：“世界中不存在这条内容路径，可以返回上一层或回到首页。”；部分守卫 message 为裸中文字符串，完全未包 `L()`。
- 代码位置：
  - 描述模板串未走词典：`src/routes.tsx:80`（`${domain}中不存在这条内容路径，可以返回上一层或回到首页。`）。
  - 守卫 message 经 `L()` 但插值模板未命中词典：`routes.tsx:96`（世界）、`:104`（咪呀空间）、`:112`（数学模型）、`:123`（角色）、`:137`（故事）、`:171`（游戏实验场）、`:180`（API 目录，属跳过范围，仅记录同源问题）。
  - 守卫 message 裸中文、未包 `L()`：`routes.tsx:141`（“章节路径无效”）、`:145`、`:152`（“未找到该章节”）。
- 证据：`shots/site-404-en.png`；`tools/followup.json` → `en404.cjk`（“世界领域”“世界中不存在这条内容路径，可以返回上一层或回到首页”）；按钮翻译正常：`en404.buttons` 含 Go back / Back to home。
- 置信度：已复现

### [site-06] `/analytics` 常见跳转列表的 from/to 标签在英文模式残留中文
- 级别：P2
- 类型：文案 i18n
- 页面路由：`/analytics`
- 复现步骤：1) 用英文模式依次访问几个站内页面产生浏览记录；2) 打开 `/analytics`；3) 查看 COMMON TRANSITIONS（常见跳转）列表。
- 预期：英文模式下跳转两侧页面标签翻译为英文（与同页 RECENT PATH / TOP PAGES 一致，后两者已走 `L()` / `CATEGORY_LABELS_EN`）。
- 实际：常见跳转列表 from/to 直接使用浏览记录里存的中文标签原值，残留“首页 / 全部角色 / 故事目录 / 世界设定 / 全站搜索”；计数后缀“uses”已正常翻译。
- 代码位置：渲染处 `src/pages/DataStatsPage.tsx:487`（`<strong>{transition.from}</strong>` / `{transition.to}` 未包 `L()`）；标签来源 `DataStatsPage.tsx:298`（`from: previous.label, to: current.label`，取本机记录中的原始中文 label）。
- 证据：`tools/diag-analytics-en2.mjs` 输出 COMMON TRANSITIONS 行：`首页 | 全部角色 | 1 uses … 全部角色 | 故事目录 … 故事目录 | 世界设定 … 世界设定 | 全站搜索`；同页其余卡片英文正常，仅本列表残留。
- 置信度：已复现

### [site-07] `/analytics` 过渡路线列表 React key 重复，console 报 error
- 级别：P2
- 类型：console 报错（不影响主流程）
- 页面路由：`/analytics`
- 复现步骤：1) 浏览 2 个以上不同站内页面产生相邻跳转记录；2) 打开 `/analytics`；3) 查看浏览器 console。
- 预期：列表项 key 唯一，不产生 React key 重复告警。
- 实际：跳转列表以 `from-to` 中文标签对作为 key；多个不同页面共享同一标签（如两篇故事都记为“故事 · 1”“故事 · 2”），key 碰撞，console 反复报 `Encountered two children with the same key`。主流程不受影响，但后续渲染/状态维护存在被复用或遗漏的风险。
- 代码位置：`src/pages/DataStatsPage.tsx:487`（`key={`${transition.from}-${transition.to}`}`）；同一数据在聚合时已可用 path 作键（`DataStatsPage.tsx:297` `key = `${previous.path}→${current.path}``），渲染处应改用 path 或聚合条目唯一 id。
- 证据：`tools/content-checks.json` → `logs`：
  - `[error] Encountered two children with the same key … 故事 · 1-故事 · 2`
  - `[error] Encountered two children with the same key … 故事 · 2-故事 · 1`（各重复 2 次）
- 置信度：已复现

### [site-08] 故事数量文案与清单条目同实际 7 篇不一致，manifest 缺 `star-child` 条目
- 级别：P3
- 类型：文案 / 清单漂移
- 页面路由：`/`、`/stories`、`src/lib/routeManifest.ts`
- 复现步骤：1) 打开 `/stories` 统计故事卡片；2) 对照首页 Portal 英文卡片描述与 routeManifest 故事条目；3) 核对 `star-child`（星尘之子）是否在 manifest 清单内。
- 预期：文案计数、manifest 条目与故事目录实际篇数一致；每篇已上线故事都在 manifest 导航清单中。
- 实际：故事目录实测 7 篇（mia-world、fox-penguin、zhenhai-refining、agi-land、star-child、delan-succession、little-girl-in-giant-country）；但：
  - 首页英文卡片描述写 “Five story worlds”（5）；
  - routeManifest 描述写“六个故事世界”（6）；
  - routeManifest 的 stories items 列出 6 篇，缺 `/stories/star-child`（guardData 与 StoriesPage 均已收录该篇）。
- 代码位置：`src/pages/Portal.tsx:57`（EN `'Five story worlds & the full reading directory'`）；`src/lib/routeManifest.ts:146`（“六个故事世界与完整阅读目录”）；`routeManifest.ts:147-155`（items 数组缺 star-child）。
- 证据：`tools/followup.json` → `storiesList`（7 篇故事卡 + 1 个随机一章链接）；`tools/diag-routes2.mjs` 实测 `/stories/star-child` 200 → `/stories/star-child/chapters/1`；manifest 条目缺失经 `routeManifest.ts:147-155` 静态核对。
- 置信度：已复现

### [site-09] 375 视口下二级标签行被裁切，依赖横向滚动且无滚动提示
- 级别：P3
- 类型：响应式 / 可访问性
- 页面路由：`/characters`（分组筛选标签）、`/world/settings`（章节/设定标签）
- 复现步骤：1) 视口设为 375×812；2) 打开 `/characters` 与 `/world/settings`；3) 查看标签行右侧。
- 预期：窄屏下标签要么换行排列，要么有可见的可滚动/可滑动提示；所有标签可被点选。
- 实际：`.aurora-tabs` 行 `overflow-x: auto`，最右侧标签（如“大人国篇 / 其他”）在 375 宽度下被视口裁切；需横向滚动才能点到，且无渐变遮罩、箭头或“可滑动”提示。文档级无横向溢出，按钮滚得到，故定 P3。768 视口下未复现裁切。
- 代码位置：`src/styles/aurora-design-system.css:167`（`.aurora-tabs { … overflow-x: auto; overscroll-behavior-inline: contain; scrollbar-width: none; }`，滚动条被隐藏）；使用处 `CharactersPage.tsx` 筛选标签、WorldPage 设定章节标签。
- 证据：`shots/site-responsive-characters-375.png`、`shots/site-responsive-world-settings-375.png`；`tools/responsive.json` 375 档 offenders（角色标签 right 430/518/580，超出 375）。
- 置信度：已复现

---

### 级别统计
- P0：0
- P1：0
- P2：7（site-01、site-02、site-03、site-04、site-05、site-06、site-07）
- P3：2（site-08、site-09）
- 合计：9
