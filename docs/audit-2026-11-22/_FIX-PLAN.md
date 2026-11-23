# 修复计划 · 2026-11-22（判定标准：只修“有明确规则/明确行为契约”的问题）

权威依据：`E:\app\docs\网站问题审查报告-2026-11-22.md`（60 条）。
判定标准：玩家可见规则面板 / 规则速查 / 文档写死的数值·顺序·胜负·费用·冷却，或代码对外承诺的具体行为。**只有名字或宣传语、没有规则细节的，一律不实现、不改文案。**

## 三张清单

### A. 要修（29 条）

| ID | 内容 | 负责人 | 验收要点 |
|---|---|---|---|
| P0-1 | 技能井字棋 AI 透支满层死锁 | B | `canUseSkill` 校验透支上限；AI 不再选中失效技能；Store 对无效动作用可见提示而非静默；引擎级回归测试 |
| P0-2 | 箱子拒绝出价/拒绝议价后开箱永久拦截 | C | 人类分支 `continueOpening` 复位 `blockRef`；真机拒绝后可继续开箱；回归测试 |
| P1-2 | 复合象棋中毒：移除阈值 / 移动限制阶梯 / ≥4 层技能失效 | A | 以 `chessRulesModel.ts` 面板为准；仅改面板写明的项；同步修正 `docs/中毒等级价值对照表.md:174` 冲突段并注明“以面板为准” |
| P2-1 | 英文模式 i18n 12 处 | D(8处) + E(404) + C(猫鼠标题/大人国日志/神经回响名称) | 切 EN 后逐处无中文残留 |
| P2-2 | 首页 hero preload 对全路由生效 | E | 仅首页注入或移除静态 preload |
| P2-3 | `/okcomputer` 元数据误判 404 | E | title/desc/robots 正常 |
| P2-4 | `/playground/rules` 元数据误判 404 | E | 同上 |
| P2-6 | 技能井字棋满盘无 SP 无兜底 | B | 显示“无合法行动”+ 可重开入口；**不自创平局规则** |
| P2-9 | 象棋暂停不停表 | A | 暂停期间双方钟面冻结 |
| P2-10 | 象棋外壳“重新开始”不 reset | A | 重开回到 setup，钟面/手数清零 |
| P2-11 | 猫鼠图例盖住方向键 | C | 鼠标可直接点 ↑/← |
| P2-12 | 大人国鼠方被围无跳过 | C | 无合法走法时给可见提示 + 跳过/停留入口（不自创规则，仅解锁回合） |
| P2-18 | 箱子议价弹窗 $0 陈旧闭包 | C | 提示真实出价、下限校验生效 |
| P2-19 | analytics React key 重复 | D | console 无 key 告警 |
| ENG-04 | `chart.tsx` no-control-regex | E | lint 该项消失（保留原防御语义） |
| ENG-08 | 标题重复词缀 | E | `/characters`、`/codex` 标题不重复 |
| ENG-09 | GameCard 按钮缺 `type="button"` | A | `Playground.tsx:354` 补 type |
| TTT-03 | Probability Surge 日志“下回合” | B | 改为“本回合”，与规则数据一致 |
| TTT-04 | SP 不足仍可点 Buy Lightning Rod | B | 按钮置灰 |
| TTT-11 | Rolling Thunder 费用未先取整 | B | 与 `⌊r²/42⌋` 公式一致 |
| TTT-12 | 透支惩罚未体现在格子概率 | B | 显示概率含扣减 |
| MAZE-02 | 地狱迷宫无键盘绑定 | D | 方向键可操作，不跳步 |
| MAZE-03 | 两条反馈文案口径 | D | 文案与 `getFeedback` 实际语义一致 |
| CHESS-09 | 终局后仍显示“走子”徽标 | A | 终局只留胜方徽标 |
| CHESS-10 | 中毒后价值颜色不刷新 | A | 按 `chessRulesModel` 中毒等级表刷新颜色/徽章 |
| CHASE-03 | `GIANT &AMP; TINY` 字面量 | C | 显示 `GIANT & TINY` |
| CHASE-06 | 神经回响后半局重开跳过确认 | C | 全程走确认弹窗 |
| CM-01 | 零食暗格“2 鱼干”与实际价格 | C | 以明确文案为准：价格改为 2（或等价一致） |
| BB-03 | `sm:grid-cols-13` 无效类 | C | 宽屏真 13 列或改用有效写法 |

### B. 明确不修（30 条，无明确规则 / 纯宣传 / 死代码 / 注释）

P1-1（象棋立体空间·相位：仅名字）、P1-3（星际十把武器：无数值定义）、P2-5（井字棋突进击退替身：仅名字）、P2-7（神经交锋“自动结算”：规则速查未承诺）、P2-8（递归回响 AI 计票：未禁止）、P2-13（一晚八班：仅宣传，游戏内已澄清）、P2-14（猫咪机陈旧索引词）、P2-15（敌人伤害内部字段）、P2-16（“即时切换”描述性）、P2-17（符文/升级无 UI：无规则）、ENG-05（SettingsHub 死页面）、ENG-06（注释“giant-catch 无源码”）、ENG-07（gameHintTexts 元数据不一致）、TTT-05（选格弹窗可点占用格：交互偏好，未承诺）、TTT-07（日志去重）、TTT-08（skipTurn 死代码）、TTT-10（决胜链未用稳定核：规则未写顺序）、CHESS-07（退出残留：与“仅本页保留”不冲突）、CHESS-08（认输：未承诺）、CHESS-11（饱和度旧文案：不影响行为）、CHESS-12（刷新无提示：未承诺）、CHASE-04（恒等三元）、CB-01（tick 纯度隐患，无可见故障）、CM-02（存档边缘）、CM-03（事件确定性，未承诺随机）、ST-05（舰船死功能）、ST-06（注释/预览漂移）、S24-01（错误提示泛化：未承诺具体原因）、SITE-08（故事计数/manifest）、SITE-09（375 标签横滑）。

### C. 口径待定（1 条，不改行为，仅报告标注）

ECHO-03：递归回响“根盘 5 票即胜”是否应在中途提前终局——简介与规则补充说明两处口径不一致，**不动代码**，报告标注“口径待定”。

## 文件所有权（严格互斥，禁止跨域写）

| 负责人 | 独占文件 |
|---|---|
| **A 象棋** | `src/pages/Playground.tsx`、`src/game/chess/{rules,moves,engine}.ts`、`src/sections/ChessGameBoard.tsx`、`src/stores/chessStore.ts`、`docs/中毒等级价值对照表.md`、`tests/chess-regression.test.mjs` |
| **B 井字棋** | `src/game/ttt3/{engine,ai}.ts`、`src/stores/ttt3Store.ts`、`src/sections/SkillTicTacToe.tsx`、`src/data/skillTicTacToe.ts`、`tests/ttt-regression.test.mjs` |
| **C 箱子/追逐/猫咪机** | `src/sections/BoxDuel.tsx`、`src/pages/CatMouseGame.tsx`、`src/pages/CatMouseGame.css`、`src/sections/GiantCatch.tsx`、`src/sections/CatMachine.tsx`、`src/sections/NeuralEcho.tsx`、`tests/box-regression.test.mjs` |
| **D i18n 内容页** | `src/lib/translations/**`、`src/sections/okcomputer/**`、`src/nctb/indices.ts`、`src/nctb/interactive/{trials,InteractiveTrials}.ts(x)`、`src/pages/CharactersPage.tsx`、`src/pages/MathModelsPage.tsx`、`src/pages/DataStatsPage.tsx`、`src/sections/FractalEcho.tsx`、`src/game/hellMaze/mazeGen.ts`、`src/sections/HellMaze.tsx`、`src/game/threeHoles/puzzleGen.ts`、`src/sections/ThreeHoles.tsx` |
| **E 元数据/壳层** | `index.html`、`src/pages/Portal.tsx`、`src/components/RouteMetadata.tsx`、`src/routes.tsx`、`src/components/ui/chart.tsx` |
| **主控（我）** | `package.json`、`docs/网站问题审查报告-2026-11-22.md`、`docs/网站问题修复记录-2026-11-22.md`、`docs/audit-2026-11-22/**` |

## 纪律

- 不 `git commit`，不 stash，不回退/覆盖工作区已有的 AI 未提交改动。
- 不改本表以外的文件；确实需要改他人文件时，停下来在返回里说明，由主控协调。
- 每处改动写进返回的 changelog（ID / 文件:行 / 改法 / 验证 / 测试）。
- P0/P1 修复必须浏览器真机复跑，after 截图存 `docs/audit-2026-11-22/after-fix/<id>-*.png`（修复前截图已在 `shots/`）。
- 不实现“只有名字”的功能；不自创新的胜负/平局规则；规则冲突时只标注不改行为。
- 全量 `lint / tsc / test:unit / test:city-builder / build` 由主控统一跑，子智能体只跑自己簇的定向测试与真机脚本。
