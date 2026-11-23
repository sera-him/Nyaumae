# 英文模式 i18n 与 `/analytics` 列表 key 修复 changelog（2026-11-22）

负责条目：**P2-1**（EN 模式残留，覆盖 /okcomputer、/nctb、/characters、/math/*、/analytics、/playground/games/fractal-echo、/playground/games/hell-maze-vi、/playground/games/cunning-rabbit）、**P2-19**（analytics React key 重复）、**MAZE-02**（迷宫键盘绑定）、**MAZE-03**（迷宫反馈文案口径）。

独占文件（仅改动这些）：`src/lib/translations/**`、`src/sections/okcomputer/**`、`src/nctb/indices.ts`、`src/nctb/interactive/trials.ts`、`src/nctb/interactive/InteractiveTrials.tsx`、`src/pages/CharactersPage.tsx`、`src/pages/MathModelsPage.tsx`、`src/pages/DataStatsPage.tsx`、`src/sections/FractalEcho.tsx`、`src/game/hellMaze/mazeGen.ts`、`src/sections/HellMaze.tsx`、`src/game/threeHoles/puzzleGen.ts`、`src/sections/ThreeHoles.tsx`。

未触碰：`src/routes.tsx`、`src/components/RouteMetadata.tsx`、`index.html`、`Playground.tsx`、`CatMouseGame.tsx`、`GiantCatch.tsx`、`NeuralEcho.tsx`；AI 范围（`src/conversation/**`、`/chat*`、`/settings/ai`、`/api`）未动。未改任何游戏规则、数值、胜负、费用；未跑 `npm run build` / `npm run lint` / `npx tsc -b`；未做 git commit / stash。

**翻译实现取向**：数据结构里已有 `english` 字段的（nctb 指数/任务标题）优先直接取字段；含变量的动态句子走组件内 `useLocale() === 'en'` 分支，不塞词典（精确匹配匹配不上）；纯标签在组件内建 EN 映射表；少量整句短文案进 `MANUAL_EXTRA`。

**真机验证环境**：dev `http://127.0.0.1:5173`（未杀），Edge headless + playwright-core（`channel: msedge`，`waitUntil: 'commit'` + `waitForTimeout`）；EN 通过 `localStorage` 写 `"nc:locale:v1" = "\"en\""` 并 dispatch `nc:locale-change`。脚本：`tools/verify-after.mjs`、`verify-analytics.mjs`、`verify-maze-key.mjs`、`verify-rabbit-game.mjs`、`verify-roster.mjs`；结果快照 `tools/verify-after.json`。8 页 console **0 error / 0 pageerror**，analytics **0 条 same-key 告警**。

> 说明：页面右下角语言按钮在 EN 下显示「中文」，是"切换回中文"的目标语言名（`src/components/SiteAids.tsx:112`，非本次所有权），属预期，不计残留。

---

## 逐条记录

### 1. `/okcomputer` 整页
- **文件:行**：
  - `src/sections/okcomputer/Header.tsx`（标题、六项导航 总览/逐条档案/功能域/时间线/模式洞察/就诊摘要、短标签、aria-label）
  - `src/sections/okcomputer/Footer.tsx`（标题、免责声明整句）
  - `src/sections/okcomputer/Hero.tsx`（5 个统计标签、h1、长段说明、「阅读边界」段落）
  - `src/sections/okcomputer/Overview.tsx`（维度总览标题、4 条 dimDesc、计数注、维度分布图注、维度名/标签映射）
  - `src/sections/okcomputer/Timeline.tsx`（时间线标题、导语、6 个年代 label/sub/note 映射）
  - `src/sections/okcomputer/Archive.tsx`（逐条档案标题、导语、搜索框/按钮/阅读模式/维度页签/功能域筛选/计数/空态/清除条件等全部 chrome；维度与功能域本地 EN 映射）
  - `src/sections/okcomputer/Domains.tsx`（功能域视图标题、导语、6 条 domainDesc、功能域名映射、计数单位）
  - `src/sections/okcomputer/Insights.tsx`（模式洞察标题、导语、5 条洞察标题映射、「涉及条目」）
  - `src/sections/okcomputer/Clinic.tsx`（就诊摘要标题、导语、6 组核心标签映射、下一步建议、三个操作按钮、反馈提示、底部注）
  - `src/sections/okcomputer/ObservationLink.tsx`（跳转 aria-label）
- **改法**：目录原先完全没接翻译；逐个文件引入 `useLocale()`，组件自有文案走 `_en` 分支；来自数据层的短标签（维度、功能域、年代、洞察标题、核心标签）在组件内建 `*_EN` 映射表按 key 取值，未改数据文件。
- **验证结果**：EN 下标题/导航/段落/标签/按钮全部英文；`tools/verify-roster.mjs` 对 h1/h2/h3/button/span/label/select/option 抽样，CJK 仅剩语言按钮「中文」。
- **边界（未译， deliberate）**：46 条观察原文（`observation.text`）、整理线索（`observation.note`）、洞察正文、时间线 note、就诊摘要 desc/next 均来自 **`src/data/okcomputerObservations.ts`**（不在本次独占文件清单内），属个人档案正文（类比诗歌正文），保留原文；未改动该数据文件。
- **新增词典条目**：0（本页全部走组件分支/本地映射）。

### 2. `/nctb` 互动分测验（指数 + 任务）
- **文件:行**：
  - `src/nctb/indices.ts:29-101`：接口新增 `descriptionEn`；6 个指数各补英文描述。
  - `src/nctb/interactive/trials.ts:34-194`：接口新增 `taglineEn`；9 个任务各补英文 tagline。
  - `src/nctb/interactive/InteractiveTrials.tsx`：引入 `useLocale()`；指数卡标题/描述（原 :102/:105）、任务卡标题/tagline（原 :130/:132）、面板 h3 改为 EN 取 `english` / `descriptionEn` / `taglineEn`，ZH 维持原 `L()` 通路；EN 下隐藏重复的英文小标。
- **改法（取向理由）**：数据结构已有 `english` 字段但渲染处没用；按派单优先「EN 时取字段」，比往词典塞 15 条更稳。`description`/`tagline` 原无英文字段，故在同一数据结构内补 `descriptionEn`/`taglineEn`（文件在所有权内），渲染处按语言分支，未进词典。
- **验证结果**：/nctb 等待 3.2s 重渲染后，指数名/描述、9 个任务名/tagline 全英文（截图 `P2-1-nctb-en.png`）；CJK 仅剩语言按钮。说明：`trials.ts` 实际为 9 个任务（派单写 12 个，以代码为准）。
- **新增词典条目**：0。

### 3. `/characters` 一览表性别/职业列
- **文件:行**：`src/pages/CharactersPage.tsx:75-95`（新增 `GENDER_EN` / `OCCUPATION_EN` 映射表）；渲染 `:367`（性别）、`:369`（职业）。
- **改法**：性别 3 值（女/男/未知）、职业 14 值（含非通用词「猫兔子→Cat-rabbit」「赛博朋克游侠→Cyberpunk Ranger」「声优→Voice actor」「外卖员→Delivery rider」「纺织→Textile worker」等）显式给英文；角色名作为专有名词保留原文；年龄单位已有的 `_en` 分支沿用。
- **验证结果**：一览表表头与性别/职业列英文（截图 `P2-1-characters-en.png`、`P2-1-characters-top.png`）；残留 CJK 仅为 33 个角色名（专有名词，按要求保留）+ 语言按钮。
- **新增词典条目**：0（本地映射表）。

### 4. `/math/*` 主标题 h1
- **文件:行**：`src/pages/MathModelsPage.tsx:366`。
- **改法**：硬编码 `<h1>MathModels</h1>` 改为 `{_en ? 'Math Models' : '数学模型'}`；中文模式下显示中文，英文模式显示英文，与既有副标题「数学模型、排名系统与量化分析」一致。未动排名数值/公式。
- **验证结果**：`/math/fsiii` EN 下 h1 = "Math Models"（截图 `P2-1-math-fsiii-en.png` / `P2-1-math-top.png`）；CJK 仅剩语言按钮。
- **新增词典条目**：0。

### 5. `/analytics` 常见跳转标签 i18n
- **文件:行**：`src/pages/DataStatsPage.tsx:488`（渲染处）。
- **改法**：`transition.from` / `transition.to` 直出中文记录标签，现包 `L(...)`，与同页 RECENT PATH / TOP PAGES 的处理方式一致；计数后缀 `L("次")` 原本已正常，未动。
- **验证结果**：预浏览 3 个页面后打开 /analytics，常见跳转行英文（如 "All characters → Story index · 1 uses"、"Story index → FSIII rankings · 1 uses"，脚本 dump 见 `verify-analytics.mjs` 输出；截图 `P2-1-analytics-en.png`、`P2-1-analytics-transitions.png`）；CJK 仅剩语言按钮。
- **补充词典条目**：`"自我观察档案": "Self-Observation Archive"`（该路由标签作为历史记录 label 出现在最近路径/跳转里，精确匹配补齐）。

### 6. `/analytics` React key 重复（P2-19）
- **文件:行**：`src/pages/DataStatsPage.tsx:59-62`（`TransitionSummary` 接口加 `key` 字段）、`:297-301`（聚合时保存 path 键）、`:488`（渲染 `key={transition.key}`）。
- **改法**：原 key 用 `from-to` 中文标签对，不同路径同标签会碰撞；改用聚合条目已有的唯一路径键 `` `${previous.path}→${current.path}` ``（与 :297 生成的 `key` 同源），不再用文案做 key。未改聚合/排序/计数逻辑。
- **验证结果**：真机浏览多页后打开 /analytics，console **0 条** `Encountered two children with the same key` 告警（两次独立运行均为 0；`keyWarnings: []`，见 `tools/verify-after.json`）。
- **新增词典条目**：0。

### 7. `/playground/games/fractal-echo`
- **文件:行**：`src/sections/FractalEcho.tsx`
  - 模式区 :65-68（MODES 名称 + "8/16/32/64 次"）、AI 选项 :72-76（AI_OPTIONS）
  - 本地标签助手 `localColorLabel` / `localControllerLabel`（替代引擎返回的中文 蓝/橙/中立/空）
  - `cellDescription` :146-151、`reactionDetail` :157-159、`resolveWinner` :162-174（四条判定原因）、`winnerLabel` :178-180、`ControllerChip`
  - `aiTerrainText` :306-311、行动序列蓝/橙 :389、行动方卡片 :409-411、坐标说明 :415-417、同步命中/目标卡 :421-427、广播按钮 :433、终局横幅 :440、日志行动方 :450、AI 状态 :455；确认弹窗 :268-269 分支。
- **改法**：结构常量补 `en` / `noteEn` 字段；含变量的句子与结算原因走 `_en` 分支；引擎 `colorLabel/controllerLabel/coordinateLabel`（`src/game/recursiveEcho/engine.ts`，非本次所有权）不在组件内改，组件侧用本地助手按语言返回英文。
- **验证结果**：EN 下模式名（Rush/Light/Medium/Intense + actions）、AI 选项（Off (default) / Minor · 1 …）、序列 Blue/Orange、行动方/坐标/命中/结算/日志文案全英文（截图 `P2-1-fractal-echo-en.png` / `P2-1-fractal-echo-top.png`）；CJK 仅剩语言按钮；0 console 错误。
- **新增词典条目**：0。

### 8. `/playground/games/hell-maze-vi`（难度名 + MAZE-03 口径 + MAZE-02 键盘）
- **文件:行**：
  - `src/game/hellMaze/mazeGen.ts:14-17` 后新增 `DIFFICULTY_EN` 映射（12 个难度名）；未改 `Difficulty` 类型（`types.ts` 非所有权）。
  - `src/sections/HellMaze.tsx`：欢迎下拉 :224、对局副标题 :253 取 EN 名；反馈卡标签/aria :343-354；键盘监听 effect（新增 `turnLeftAction/moveForwardAction/turnRightAction` 与 `useEffect`）；三个操作按钮改挂同一组受守卫回调。
- **MAZE-03 文案口径（只改文案，未动 `getFeedback` 计算）**：
  - 第一位：原「前进成功 / 前进受阻」→ 改为 **「前方可通行 / Path ahead」**，口径对齐实现 `canMove`（当前朝向前方是否可通行），不是「上次前进是否成功」。
  - 第三位：原「出口就在当前位置 / 当前不在出口」→ 改为 **「正对出口门 / Facing exit door」**，aria 口径为「位于出口格且正对出口门」，对齐实现 `atExit && facingExit`，不是笼统「出口就在当前位置」。
  - 第二位「目标点 / Target point」维持；反馈摘要句同步改为新口径。
- **MAZE-02 键盘绑定**：监听 `ArrowLeft/KeyA` 左转、`ArrowUp/KeyW` 前进、`ArrowRight/KeyD` 右转；`event.repeat` 直接忽略（按住连发不跳步，每次 keydown 只走一步）；焦点在 `INPUT/SELECT/TEXTAREA/contenteditable` 时不触发；游戏结束/投降后不响应；`preventDefault` 避免页面滚动。未与页面其他快捷键冲突（其余 keydown 监听均挂在各自浮层/组件激活态）。
- **验证结果**：
  - 12 个下拉选项全英文（Very easy / Easy / Medium / Normal / Hard / Very hard / Nightmare / Hell / Purgatory / Phantasm / Phantasm EX / Ragnarok，脚本 dump 见 `verify-maze-key.mjs` 输出）。
  - 进入对局后反馈卡：Path ahead ✓ / Target point ○ / Facing exit door ☆（截图 `P2-1-hell-maze-ingame.png`）。
  - 键盘实测：`ArrowUp` 前进后 Steps 1，`ArrowLeft`/`ArrowRight` 转向生效，0 console 错误（截图 `P2-1-hell-maze-top.png`、`P2-1-hell-maze-en.png`）。
- **补充词典条目**：`"迷 宫 揭 秘": "Maze revealed"`；修正既有 `"目标点"` 首字母大写、更新过时的布尔反馈句译文。

### 9. `/playground/games/cunning-rabbit`（难度名 + 局内文案）
- **文件:行**：`src/game/threeHoles/puzzleGen.ts:17-22`（接口加 `en`）、`:56-69`（12 个难度补 `en`）；`src/sections/ThreeHoles.tsx:278`（下拉）、`:367`（副标题）、结果卡 :378-383、格子 aria :427-435、状态标签 :479/:483、冲突提示 :501、加载失败 :170、确认弹窗 :348-349。
- **改法**：难度名随 `Difficulty.en` 字段走（接口在所有权内，可直接加字段）；局内动态句子/aria 走 `_en` 分支。
- **验证结果**：欢迎页难度 "Very easy (4×4, k=1)"；开局后局内标记工具、图例、状态、约束进度、操作说明、结果卡全英文（截图 `P2-1-cunning-rabbit-top.png`、`P2-1-cunning-rabbit-ingame.png`）；CJK 仅剩语言按钮；0 console 错误。
- **新增词典条目**：0。

---

## 词典条目统计（`src/lib/translations/manualExtra.ts`）

- **新增**：2 条 —— `自我观察档案`、`迷 宫 揭 秘`。
- **调整既有条目**：2 条 —— `目标点`（target point → Target point）、`三条布尔反馈…`（译文口径同步 MAZE-03）。
- 其余翻译均通过：数据结构 `english`/`*En` 字段、组件内 `_en` 分支、本地 EN 映射表完成，未向词典塞动态/模板句。

## 残留与边界（人工判断后保留中文）

1. **`/okcomputer` 46 条观察原文 + 整理线索 + 洞察正文 + 时间线/就诊摘要长句**：来自 `src/data/okcomputerObservations.ts`，非本次独占文件；属个人档案正文（类比诗歌正文），保留原文。如需 EN 全文翻译，需数据文件负责人配合。
2. **`/characters` 角色名**：专有名词，按要求保留原文（含日文名 `初音ミク` / `あいえふちゃん`）。
3. **语言切换按钮「中文」**：目标语言名，预期行为（见上）。
4. **`src/data/fullSearchIndex.ts` 等生成语料**：不在本次改动范围。

## 截图清单（`docs/audit-2026-11-22/after-fix/`）

- `P2-1-okcomputer-en.png` / `P2-1-okcomputer-top.png`
- `P2-1-nctb-en.png`
- `P2-1-characters-en.png` / `P2-1-characters-top.png`
- `P2-1-math-fsiii-en.png` / `P2-1-math-top.png`
- `P2-1-analytics-en.png` / `P2-1-analytics-top.png` / `P2-1-analytics-transitions.png`
- `P2-1-fractal-echo-en.png` / `P2-1-fractal-echo-top.png`
- `P2-1-hell-maze-en.png` / `P2-1-hell-maze-top.png` / `P2-1-hell-maze-ingame.png`
- `P2-1-cunning-rabbit-en.png` / `P2-1-cunning-rabbit-top.png` / `P2-1-cunning-rabbit-ingame.png`

---

## 类型 / lint 收尾（主控 tsc 复核后）

1. **TS1117 重复键**（`src/lib/translations/manualExtra.ts`）：`"迷 宫 揭 秘"` 出现两次——旧条目（原 :410，译文 `M A Z E · U N V E I L E D`）与本次新增条目（:549，`Maze revealed`）。删除旧条目，保留新口径；复核全目录 21 个翻译文件无其它重复键，对象字面量可正常解析（881 条）。
2. **TS2741 缺 `en` 属性**（`src/sections/FractalEcho.tsx:218`）：`ControllerChip` 调用处补传 `en={en}`（沿用父组件作用域内已有的 `en` 布尔）；其余两处调用（:239、:374）本就已传参。
3. **React Hook 缺依赖**（`src/sections/ThreeHoles.tsx:172`）：`start` 的 `useCallback` 依赖数组由 `[difficultyIndex]` 改为 `[difficultyIndex, _en]`；同文件另两个 `useCallback`（`updateCell`、`applyDragAt`）未引用 `_en`，无需调整。

