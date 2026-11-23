# findings-action · 星际战线 / 箱子对决 / 超级24点

- 审查日期：2026-11-22
- 审查方式：代码静态审查 + Edge（playwright-core 无头）真机操作 + 引擎直测（esbuild 打包 `src/game/*` 至 `E:\app\tmp\` 后 node 直跑）双查
- 运行环境：本地 dev server `http://127.0.0.1:5173`（Vite 7 / Node v22.23.2），视口 1440×900；未切换云主机；未修改任何已跟踪源码
- 规则文本来源：游戏内规则/帮助面板与组件文案 → `src/pages/Playground.tsx` 第 62-85 行 → 引擎/模型代码
- 跳过范围：`/chat`、`/chat/ocean`、`/chat/sweetdream`、`/chat/aurora`、`/settings/ai`、`/api` 及一切 AI 助手/BYOK/对话功能，本次未展开
- 真机脚本：`tools/stellar-browser.mjs`、`tools/stellar-reload.mjs`、`tools/stellar-engine-test.mjs`、`tools/stellar-flow-test.mjs`、`tools/stellar-debug-collision.mjs`、`tools/box-browser.mjs`、`tools/box-debug.mjs`、`tools/box-accept.mjs`、`tools/box-negotiate-shot.mjs`、`tools/s24-browser.mjs`、`tools/s24-extra.mjs`

---

## 覆盖清单

### 星际战线 `/playground/games/stellar`

- 路由：正常加载；菜单 → 关卡选择（8 张卡片）→ Stage 1 战前配装 → 战场 → 通关结算屏 → 重载后「继续 Stage 2」链路均跑通。
- 代码审查文件：`src/sections/SpaceGame.tsx`、`src/game/engine.ts`、`src/game/data.ts`、`src/game/math.ts`、`src/game/types.ts`、`src/game/stores/gameStore.ts`。
- 真机会话（2 次无头会话）：
  - 会话 A：新存档开局；进入 Stage 1；5 只 Grunt 上场；随机瞄准射击约 8.1s 后通关（战线已清除，2 星）；结算屏三条条件：不受伤通关「未完成」（受击 3）、切武器不超过 10 次「完成」（切枪 0）、只用弱点伤害击杀「完成」；奖励 45.0 Stellar Matter。
  - 会话 B：同一存档内通关 Stage 1 后刷新页面；`localStorage` 中 `stageProgress.1 = {cleared:true, bestStars:2, clearCount:1}`、物质 1045、武器 5 把、快捷栏 5 槽均恢复；菜单按钮变为「继续 Stage 2」。
- 引擎直测：武器清单/弱点倍率、5 条关卡条件边界判定、胜负与失败生命周期、切枪守卫、Flow 累积/点燃/衰减/回落、换弹冷却三档，均由 node 脚本直接调用引擎函数验证。
- 真机截图：`stellar-01-menu.png`、`stellar-02-stages.png`、`stellar-03-loadout.png`、`stellar-04-battle-start.png`、`stellar-05-battle-mid.png`、`stellar-07-after-reload.png`。
- Console：无 `pageerror`、无 `console.error`；仅全站 avif 预加载 warning（与本游戏无关）。

### 箱子对决 `/playground/games/box-battle`

- 路由：正常加载；设置屏（玩家类型/轮次）→ 选箱 → 开箱 → 资本家出价 → 参赛者决策（接受/拒绝/议价）→ 结算 → 第 2 轮角色轮换链路部分跑通。
- 代码审查文件：`src/sections/BoxDuel.tsx`。
- 真机会话（3 次无头会话）：
  - 会话 A：2 轮、双人类；选 1 号箱；开箱至第 6 个触发出价；资本家手动出价 $50,000；议价弹窗提交 $60,000；资本家拒绝议价后尝试继续开箱，箱子无响应（见 B-01）。
  - 会话 B：2 轮、双人类；选箱后开箱至节点 6；出价 $40,000；参赛者接受；结算：参赛者 +$40,000，资本家 −$39,950（箱子实际 $50）；等待过渡后第 2 轮自动开始，角色互换（P2 参赛者 / P1 资本家），面板重置、精神力 1/1、比分保留。
  - 会话 C：补截取议价弹窗证据；出价 $40,000 后打开议价弹窗，提示「当前出价: $0」。
- 真机截图：`box-01-setup.png`、`box-02-select.png`、`box-03-first-offer.png`、`box-04-decision.png`、`box-04-second-offer.png`、`box-05-accept-deal.png`、`box-06-round2.png`、`box-07-negotiate-hint.png`、`box-08-cap-decide.png`、`box-debug-state.png`。
- Console：无 `pageerror`、无 `console.error`。

### 超级24点 `/playground/games/super-24`

- 路由：正常加载；出题 → 提交表达式 → 评分/满分弹窗 → 新游戏链路跑通。
- 代码审查文件：`src/sections/Super24.tsx`（含 `SuperNumber` 大整数类、表达式递归下降解析器、`Super24Game` 校验/评分）。
- 真机会话（2 次无头会话）：
  - 会话 A：第 1 题 [1,6,3,5,5,17,15,15]，查看答案后提交官方表达式 `√(6)+√(1)*15+5!-5-15+17-3` → 满分 100；新游戏换题 [1,1,2,12,16,7,14,5]；依次试非法表达式 `1+1`（重复使用 1）、`1/0`、`999^999`、`√(-9)`、`1 1`（空格裸数字），均被拦截并给出中文提示；第 2 题再提交官方表达式 → 满分 100。
  - 会话 B：新题 [16,11,8,11,12,3,10,12]；构造 `√(3-16)+11+8+11+12+10+12` 触发负数开方；`√(16)!+…`（4! 合法）；重复数字 `(11-11)/(11-11)+…` 被数字多重集合校验拦截。
- 真机截图：`s24-01-initial.png`、`s24-02-answer.png`、`s24-03-correct.png`、`s24-04-newgame.png`、`s24-05-illegal-dup.png`、`s24-06-illegal.png`、`s24-07-correct2.png`、`s24-08-negative-sqrt.png`。
- Console：无 `pageerror`、无 `console.error`。

---

## 一、星际战线（stellar）

### 规则点逐条结论

| # | 规则点 | 结论 | 说明 |
|---|--------|------|------|
| 1 | 俯视角实时射击 | **一致** | 战场画布 960×540，玩家在底部移动、鼠标指向按住射击；真机 8.1s 内 5 只 Grunt 被消灭并通关（stellar-04 / stellar-05）。 |
| 2 | 「十武器」 | **不符** | 对外文案承诺 10 把武器，实际武器库仅 5 把，且不存在第 6~10 把的解锁路径（见 ST-01）。 |
| 3 | 弱点识别与弱点倍率 | **一致** | 5 把武器弱点倍率 2.0 / 2.0 / 2.5 / 2.5 / 3.0，与 `data.ts` 定义逐项相符；引擎直测 Pulse 对 Grunt（主目标）×2.0、对非目标 ×1.0；UI 配装面板「弱点 ×2.0」等显示一致。 |
| 4 | Stellar Flow 触发 / 衰减 / 倍率 | **一致（引擎层）** | 直测：切枪窗口 1.5s 内切换武器后打出弱点伤害 → Flow +1（上限 20）；Flow 19 时再命中弱点 → Flow=20 点燃 Stellar 5s；Stellar 结束回落 Flow=10；2.5s 无新命中 Flow 衰减为 0。阈值倍率（flow≥2/3/5/10、Stellar 1.3×射速/1.2×伤害/1.2×移速）见 `engine.ts:218-227,239,388-409`，HUD 仅显示 `FLOW ×N` / `STELLAR Xs`，未承诺具体数值文案。 |
| 5 | 切枪即时性 | **不符** | 文案承诺「即时切换」，引擎基础换弹冷却 0.3s，期间无法开火；仅 Flow≥8 冷却为 0、Stellar 期间 0.09s（见 ST-03）。 |
| 6 | 敌人行为与伤害 | **行为一致，伤害不符** | chase/dash/shoot/circle 四种行为与 `ENEMY_DEFS` 一致；但声明的敌人伤害数值未被引擎使用（见 ST-02）。 |
| 7 | 关卡条件：60 秒通关 | **判定生效** | 引擎直测：clearTime 59.9 通过、60.1 失败、60.0 通过（`data.ts:230`）。 |
| 8 | 关卡条件：不受伤通关 | **判定生效** | 直测：hitsTaken 0 通过、1 失败（`data.ts:231`）；真机结算屏受击 3 → 条件「未完成」，与判定一致。 |
| 9 | 关卡条件：切枪 ≤10 次 | **判定生效** | 直测：计数 10 通过、11 失败（`data.ts:232`）；真机切枪 0 → 「完成」。 |
| 10 | 关卡条件：全弱点击杀 | **判定生效（口径偏严）** | 直测：allWeakness true 通过、false 失败（`data.ts:233`）；代码对任何非弱点命中即置 false，比文案「只用弱点伤害击杀」更严（见 ST-06）。 |
| 11 | 关卡条件：携带低级武器通关 | **判定生效** | 直测：最低武器等级 4 通过、5 失败（`data.ts:234`）；等级在开火时记录（`engine.ts:398`）。 |
| 12 | 胜负 / 通关 / 失败 / 重开 / 下一关 | **一致** | 全灭敌人 → completed 通关；HP≤0 → failed；直测两条路径均正确；真机通关屏有「再来一次」「下一战区」。 |
| 13 | 承诺「支持本机存档」 | **一致** | 通关后物质/星级/武器/快捷栏写入 localStorage；真机刷新后进度、物质 1045、5 把武器、快捷栏 5 槽全部恢复，菜单显示「继续 Stage 2」（stellar-07-after-reload.png）。 |

### 发现（星际战线）

#### [ST-01] 宣传「十把武器」，实际仅 5 把且无解锁路径
- 级别：P1
- 类型：规则不符（承诺功能缺失）
- 页面路由：/playground/games/stellar
- 复现步骤：1) 打开 `/playground/games/stellar`；2) 进入 Stage 1 战前配装；3) 查看左侧武器库与右侧快捷栏。
- 预期：对外文案承诺「十把武器 / ten weapons」，玩家可在 10 把武器间调度。
- 实际：武器库只有 Pulse Rifle / Blaze Cannon / Drill Shot / Star Sniper / Venom Burst 共 5 把；快捷栏 10 个槽位中 6~0 号为空槽禁用；代码中 `unlockWeapon`、`generateWeaponForEnemy` 定义后从未被任何组件调用，第 6~10 把武器不存在产出路径。
- 代码位置：`src/pages/Playground.tsx:64`（「十武器即时切换」）；`src/sections/SpaceGame.tsx:390`（「在十把武器间高速调度」）；`src/game/data.ts:85`（`STARTING_WEAPONS` 仅 5 项）；`src/game/stores/gameStore.ts:151-153`（初始快捷栏即 5 把）；`src/game/data.ts:181`（`generateWeaponForEnemy` 死代码）；i18n：`src/lib/translations/entries/batch4.ts:272`、`batch5-games.ts:108`、`manualExtra.ts:509`。
- 证据：`shots/stellar-03-loadout.png`（武器库 5 项、5 个空槽）；`shots/stellar-01-menu.png`（文案「十把武器」）；真机 DOM 快照 `inventory weapon count: 5`，快捷栏 `6~0 空槽位`。
- 置信度：已复现
- 规则原文：`俯视角实时射击与十武器即时切换。识别弱点，连续正确切枪，点燃 Stellar Flow。`（来源：`src/pages/Playground.tsx:64`）；`识别敌人弱点，在十把武器间高速调度。……`（来源：`src/sections/SpaceGame.tsx:390`）

#### [ST-02] 敌人声明伤害数值未被引擎使用，碰撞固定为 −5 / 子弹固定 −10
- 级别：P2
- 类型：规则不符（代码内部定义与实际行为不一致）
- 页面路由：/playground/games/stellar
- 复现步骤：静态比对 `data.ts` 的 `damage` 字段与 `engine.ts` 碰撞扣血逻辑。
- 预期：各敌人伤害按 `ENEMY_DEFS[*].damage` 结算（Grunt 10 / Dasher 15 / Tank 25 / Shooter 10 / Circler 10）。
- 实际：触碰敌人固定扣 5 HP；敌方子弹固定扣 10 HP；敌弹生成时虽把 `def.damage` 写入子弹对象（`engine.ts:498`），但命中玩家时该字段未被读取，`def.damage` 整体未参与结算。
- 代码位置：`src/game/engine.ts:358`（`player.hp -= 5` 触碰）；`src/game/engine.ts:342`（`player.hp -= 10` 敌弹，注释自注 "Simplified: flat damage for MVP"）；`src/game/engine.ts:498`（子弹携带 `damage: def.damage` 但命中处忽略）；对照 `src/game/data.ts:16,26,36,47,57`（各敌人 `damage`）。
- 证据：引擎直测输出 `enemy declared damage` 表（Grunt 10 / Dasher 15 / Tank 25 / Shooter 10 / Circler 10）与引擎固定值并列；UI 未展示敌人伤害数值，故玩家侧不可见，属内部规则不一致。
- 置信度：已复现（代码证据；真机未逐类敌人试伤）
- 规则原文：`ENEMY_DEFS` 各条目 `damage: LValue` 即敌人伤害定义（来源：`src/game/data.ts:11-61`）。

#### [ST-03] 「即时切换」名不副实：基础切枪有 0.3s 换弹冷却
- 级别：P2
- 类型：规则不符（文案与行为）
- 页面路由：/playground/games/stellar
- 复现步骤：引擎直测初始化战斗后切枪，读取 `swapTimer`。
- 预期：文案承诺武器「即时切换」，切枪后立即可开火。
- 实际：Flow=0 时切枪 `swapTimer=0.30s`，冷却结束前 `fireWeapon` 不发射；Flow≥8 冷却才为 0；Stellar Flow 期间为 0.09s。
- 代码位置：`src/game/engine.ts:144-145`（`fastSwap = flow >= 8 ? 0 : 0.3`，Stellar 内再 ×0.3）；`src/game/engine.ts:251`（`swapTimer > 0` 不开火）；文案 `src/pages/Playground.tsx:64`、`src/lib/translations/entries/batch4.ts:272`（`instant swapping`）。
- 证据：引擎直测 `swapTimer flow0=0.30` / `flow8=0.00` / `stellar=0.09`。
- 置信度：已复现（引擎直测）
- 规则原文：`俯视角实时射击与十武器即时切换。`（来源：`src/pages/Playground.tsx:64`）

#### [ST-04] 符文/武器升级/进化已在 store 实现并可入账，但无任何 UI 入口，获得后无法使用
- 级别：P2
- 类型：功能缺失
- 页面路由：/playground/games/stellar
- 复现步骤：1) 通关并拿 3 星；2) 在组件中寻找装备符文 / 升级 / 进化按钮。
- 预期：3 星奖励符文可装配到武器；武器可升级、进化。
- 实际：`addRune` 会把符文写入 `runeInventory`，但 `equipRune`、`unequipRune`、`upgradeWeapon`、`evolveWeapon` 全仓库无组件调用；`SpaceGame.tsx` 配装界面只有「选择武器 / 装配快捷栏」，没有升级、进化、符文槽操作。3 星奖励成为不可用资产。
- 代码位置：`src/sections/SpaceGame.tsx:352`（3 星 `addRune`）；`src/game/stores/gameStore.ts:164-197`（升级/进化/装备符文实现）；`src/game/stores/gameStore.ts:212-254`（`addRune`/符文移除）；全仓 grep 确认 `upgradeWeapon`/`evolveWeapon`/`equipRune` 无 UI 调用点。
- 证据：真机配装屏 `stellar-03-loadout.png` 仅武器选择与快捷栏；grep `upgradeWeapon|evolveWeapon|equipRune` 仅命中 store 定义。
- 置信度：疑似（代码证据；未真机拿 3 星后核对符文列表）

#### [ST-05] 飞船生产/离线收益/舰船升级为未接线死功能；`totalKills` 只按通关 +1 且不展示
- 级别：P3
- 类型：死代码 / 实现隐患
- 页面路由：/playground/games/stellar
- 复现步骤：全仓检索 store 中舰船相关 action 的调用点。
- 预期：若存在生产/离线收益机制，应有对应 UI 与结算；击杀数按实际击杀累计。
- 实际：`collectShipStorage`（收取仓储）、`upgradeShip`（升级舰船）无任何 UI 调用，`shipState.currentStorage` 永远无法收取、`productionRate` 永远无法提升；`calculateOfflineIncome` 仅在 `loadGame` 内部调用，且离线收益直接累加进仓储、未按 `storageCap` 截断（注释称调用方处理，实际未处理）；`recordStageClear` 中 `totalKills` 每通关 +1（而非按击杀数），且 UI 不展示；`recordStageClear` 接口声明第三参 `isFirst`，实现中未使用；`math.ts` 的 `lFormat` 无调用方（线上只用 `lFormatCompact`）。
- 代码位置：`src/game/stores/gameStore.ts:292-301`（收取/升级舰船无 UI）；`src/game/stores/gameStore.ts:351,376-381`（离线收益入账、未按容量截断）；`src/game/stores/gameStore.ts:274`（totalKills +1）；`src/game/stores/gameStore.ts:259`（第三参忽略）；`src/game/math.ts:94`（`lFormat` 未被引用）。
- 证据：grep `collectShipStorage|upgradeShip|totalKills|lFormat(` 命中点如上。
- 置信度：已复现（代码证据）

#### [ST-06] 条件口径/注释/预览阵容与代码细节不一致
- 级别：P3
- 类型：文案 / 注释不一致
- 页面路由：/playground/games/stellar
- 复现步骤：对照条件文案、HP 公式注释、预览阵容与引擎实现。
- 实际：
  1. `weak_all` 文案「只用弱点伤害击杀」，代码对任意非弱点命中（无论是否击杀）即置 `allWeakness=false`，口径比文案严；
  2. 敌人 HP 公式注释写 `10^(stageId*0.3)`，代码指数为 `0.035`；
  3. 战前预览 `generateRoster` 与引擎 `getStageRoster` 在 Stage 5 之后的选怪规则不同（预览按基础 5 类循环，引擎第 6 只起回退 `enemy_0`）。
- 代码位置：`src/game/engine.ts:320`（非弱点命中置 false）；`src/game/math.ts:136-139`（注释 0.3 vs 代码 0.035）；`src/game/data.ts:245-265` vs `src/game/engine.ts:148-160`。
- 证据：引擎直测与静态阅读对照。
- 置信度：已复现（代码证据）

### 星际战线未覆盖项

- Stage 2 及以后关卡未在真机内通关；Dasher / Tank / Shooter / Circler 的真机走位与受击仅做代码核对，未逐类观察。
- Stellar Flow 点燃（Flow 20）未在真机战斗中打出来（单武器作战 Flow 未累积）；触发/衰减/回落由引擎直测确定性验证。
- 通关屏「再来一次」未在真机点击；重开战局路径由 `startBattle` → `initBattle` 引擎直测覆盖。
- 英文站文案在本游戏内未单独切换点击；英文描述取自 i18n 键值静态核对。
- 3 星通关后的符文入账流程未真机复现（ST-04 为代码证据）。

---

## 二、箱子对决（box-battle）

### 规则点逐条结论

| # | 规则点 | 结论 | 说明 |
|---|--------|------|------|
| 1 | 26 个箱子 | **一致** | `AMOUNTS` 26 个唯一金额；真机开局网格 26 格，选箱后 25 格可开。 |
| 2 | 参赛者 / 资本家双角色 | **一致** | 每轮角色轮换，第 2 轮真机观测到 P2 参赛者 / P1 资本家互换；双方净收益分栏显示。 |
| 3 | 出价节点 6/11/15/18/20/21/22/23/24 | **一致** | `OFFER_NODES` 与规则面板文案一致；真机开箱至第 6 个触发 I 阶段出价。 |
| 4 | 箱内金额集合与移除 | **一致** | 开箱后该金额在右侧金额面板划线 ✕；真机 6 个已开金额（$0.01/$500/$5,000/$750/$50,000/$100,000 等）与面板消除项一一对应；参赛者自有箱金额始终保留未消除。 |
| 5 | 银行家出价公式 | **一致（AI）** | AI 出价 = 剩余金额均值 × risk(0.55→0.90 随节点) × jitter(0.9~1.1)，四舍五入到百元；人工资本家为手动输入价格，规则面板亦注明「手动输入价格」。 |
| 6 | 议价轮次上限 | **一致** | 每轮精神力 1 点，议价消耗 1 点，耗尽后议价按钮禁用；新一轮重置为 1/1（真机第 2 轮确认）。 |
| 7 | 接受 / 拒绝后结算 | **接受路径一致** | 接受：参赛者净收益 = 成交价，资本家净收益 = 实际金额 − 成交价，亏损标红；真机 $40,000 成交、箱内 $50 → 资本家 −$39,950，结算正确。**拒绝路径触发软锁，见 BB-01**。 |
| 8 | 谁赢判定 | **代码一致，未真机终局** | 多轮后比较总净收益，高者胜，相等为平局；代码 `BoxDuel.tsx:511`。未跑完第 2 轮终局结算屏。 |
| 9 | 非法操作拦截 | **部分一致** | 已开箱 / 自有箱不可再点（`opened || isPlayer` 守卫，真机按钮禁用）；负出价被拦截；议价金额下限校验因闭包陈旧失效（见 BB-02）。 |
| 10 | 重开 / 轮次重置 | **一致** | 新一轮开局重洗金额、清零已开数、重置精神力；真机第 2 轮面板全部回到 •、0/25。 |
| 11 | 金额显示与实际箱内金额 | **一致** | 开箱后箱面显示金额与日志、面板消除项一致；成交后日志披露自有箱实际金额（$50）。 |

### 发现（箱子对决）

#### [BB-01] 拒绝出价 / 拒绝议价后 `blockRef` 未复位，本轮开箱被永久拦截，整局软锁
- 级别：P0
- 类型：功能 bug（整局卡死不可继续）
- 页面路由：/playground/games/box-battle
- 复现步骤：1) 开局选箱，开箱至第 6 个触发出价；2) 资本家出价后，参赛者点「拒绝」（或先走「议价」→ 资本家「拒绝议价」）；3) 在开局阶段继续点击任意未开箱子。
- 预期：拒绝出价后回到开箱阶段，可继续开箱至下一节点或保留箱子终局。
- 实际：点击箱子无任何响应，已开数停在 6；提示条显示「继续打开箱子！还需打开 5 个箱子进入 II 阶段」，但所有开箱路径被 `blockRef.current === true` 守卫拦截。人类参赛者点 `openCase` 直接 return；AI 参赛者的自动开局 effect 同样因 `blockRef` 为 true 不再排程。本轮无法推进到后续出价或终局，只能刷新页面重开。
- 代码位置：`src/sections/BoxDuel.tsx:186`（`openCase` 守卫）；`src/sections/BoxDuel.tsx:204`（节点出价时置 `blockRef.current = true`）；`src/sections/BoxDuel.tsx:366-369`（`onReject` → `continueOpening`，未复位）；`src/sections/BoxDuel.tsx:371-387`（`continueOpening` 仅 AI 分支在超时里复位，人类分支无复位）；`src/sections/BoxDuel.tsx:314`（拒绝议价 → `continueOpening`，同一根因）；对照 AI 正常复位点 `:215,382`。
- 证据：`shots/box-debug-state.png`（提示继续开箱、箱子呈可点样式但点击无效）；真机日志 `opened=6 enabled=[]` 连续 14 次循环无变化；会话 A 拒绝议价后 30 次点击未再开箱；console 无报错（守卫静默 return）。
- 置信度：已复现
- 规则原文：`• 参赛者可选：接受 / 拒绝 / 议价`（来源：`src/sections/BoxDuel.tsx:485`）——拒绝后应回到开箱流程。

#### [BB-02] 议价弹窗「当前出价」显示 $0（闭包捕获陈旧 offer），且议价下限校验对真实出价失效
- 级别：P2
- 类型：交互 / 规则不符
- 页面路由：/playground/games/box-battle
- 复现步骤：1) 开箱触发出价，资本家出价 $40,000；2) 决策弹窗点「议价」；3) 查看议价弹窗提示与可提交金额。
- 预期：议价弹窗提示当前出价 $40,000；议价金额应不低于当前出价。
- 实际：弹窗提示「当前出价: $0」；`submitNegotiate` 的 `if (val < offer) return` 中 `offer` 同样是陈旧闭包值 0，下限校验形同虚设，可提交任意非负金额。根因：`proceedToDecision` 在事件处理器内以旧渲染闭包构造弹窗按钮，`setOffer(val)` 的状态更新尚未刷新到该闭包。
- 代码位置：`src/sections/BoxDuel.tsx:52`（`offer` state）；`src/sections/BoxDuel.tsx:246`（人工出价 `setOffer(val)`）；`src/sections/BoxDuel.tsx:277-290`（`showNegotiate` 内 `inputHint: 当前出价: ${fmt(offer)}`）；`src/sections/BoxDuel.tsx:292-295`（`val < offer` 校验用陈旧 offer）；`src/sections/BoxDuel.tsx:287`（取消议价同样以陈旧 offer 回决策弹窗）。
- 证据：`shots/box-07-negotiate-hint.png`（出价 $40,000 时提示「当前出价: $0」）；真机输出 `negotiate modal: …当前出价: $0…`；随后提交 $60,000 进入资本家决策。
- 置信度：已复现
- 规则原文：`• 参赛者可选：接受 / 拒绝 / 议价`（来源：`src/sections/BoxDuel.tsx:485`）；议价弹窗自身承诺展示「当前出价」（`BoxDuel.tsx:284`）。

#### [BB-03] `sm:grid-cols-13` 不是 Tailwind 有效栅格类，桌面端回退 7 列
- 级别：P3
- 类型：样式 / 实现
- 页面路由：/playground/games/box-battle
- 复现步骤：桌面端（1440 宽）查看 26 格箱子网格列数。
- 预期：`sm:grid-cols-13` 意图为宽屏 13 列（两行布局）。
- 实际：Tailwind 默认栅格仅到 12，配置未扩展 `gridTemplateColumns`，该类不生成样式；桌面端实际按基础类 `grid-cols-7` 渲染为 7 列四行。功能不受影响，仅布局与设计意图不符。
- 代码位置：`src/sections/BoxDuel.tsx:576`（`grid grid-cols-7 sm:grid-cols-13`）；`tailwind.config.cjs` 无列数扩展。
- 证据：`shots/box-05-accept-deal.png`（宽屏下每行 7 格）。
- 置信度：已复现

### 箱子对决未覆盖项

- 第 2 轮终局结算屏（胜者 / 平局判定）未真机跑完；判定逻辑由代码核对（`BoxDuel.tsx:511`）。
- 「保留箱子」终局路径（`resolveKeep`，开箱至 25）未真机触发；代码核对：参赛者拿实际金额、资本家 0 收益。
- AI 参赛者 / AI 资本家路径仅做代码核对，未在双 AI 模式下完整对局。
- 顶栏「重新开始」未单独点击；局内重置由第 2 轮开局（重洗金额/清零已开数/精神力复位）真机验证。
- 人工资本家出价无上限校验（可输入任意大额），规则面板允许手动定价，记录为观察项，未单独立条。

---

## 三、超级24点（super-24）

### 规则点逐条结论

| # | 规则点 | 结论 | 说明 |
|---|--------|------|------|
| 1 | 给定数字、每个恰好用一次 | **一致** | 校验同时比对使用数量与排序多重集合；真机重复使用 1、拼接裸数字、空格分隔均被拦截并列出所用数字与需用数字。 |
| 2 | 四则 / 括号 / √ / ! / ^ | **一致** | 解析器支持 + − × ÷、括号、后缀阶乘、前缀开方、右结合幂；官方答案表达式含 `√`、`!`、`^` 组合，真机两次满分。 |
| 3 | 除零拦截 | **代码一致，真机未触发** | 除法除数为 0 → `invalid('除以零')`（`Super24.tsx:126`）；出题数字为 1~20 且每个限用一次，难以在表达式内造出除数 0，真机未能构造，路径由代码核对。 |
| 4 | 负数开方拦截 | **一致（提示被泛化）** | 开方负数 → `invalid('负数的平方根')`（`:181`）；真机 `√(3-16)+…` 被拦截，但最终提示被复合运算包装为「运算中有非法值」（见 S24-01）。 |
| 5 | 阶乘合法性 / 溢出 | **代码一致** | 负整数、非整数阶乘拒绝（`:163-164`）；n>10000 走 Stirling 近似；真机 `√(16)!`=4! 合法参与评分，无崩溃。 |
| 6 | 幂运算上限 | **代码一致** | 负的非整数次幂拒绝（`:138`）；大数幂转对数尺度， mantissa 溢出归 `INF`，评分记 0 分（`:411`），不崩溃；真机 `999^999` 在校验层被数字集合规则先拦截。 |
| 7 | 结果与目标判定精度 | **一致** | 有限值走相对误差 `100·exp(−5·relErr)`，1e-300 以下走对数尺度；满分需四舍五入 ≥100，浮点近误不会被误判命中；两次官方答案均得 100.000。 |
| 8 | 无解题 / 提示 / 跳过 | **一致（按现有设计）** | 每题由隐藏表达式生成，天然有解；「查看答案」可揭示官方表达式；无跳过按钮，规则面板与 desc 未承诺跳过/提示以外的功能。 |
| 9 | 超时 / 计分 / 连击 | **未实现，规则亦未承诺** | 组件无倒计时、无连击机制；desc 仅承诺「构造表达式逼近目标值，支持 √ ! ^」，不构成违约。 |
| 10 | 重开换题 | **一致** | 「新游戏」重新出题，真机两轮数字集合不同；历史记录清空。 |

### 发现（超级24点）

#### [S24-01] 复合运算吞掉底层非法原因，错误提示统一退化为「运算中有非法值」
- 级别：P3
- 类型：文案 / 可诊断性
- 页面路由：/playground/games/super-24
- 复现步骤：1) 任取一题；2) 提交 `√(a-b)+…`（a<b，用完所有数字）；3) 读取结果提示。
- 预期：提示具体原因，如「负数的平方根」。
- 实际：开方返回的 `invalid` 在后续加法中被 `add` 统一包装为「运算中有非法值」，用户看不到原始错误类别；除零、阶乘非法等底层原因经复合表达式后同样会被泛化。
- 代码位置：`src/sections/Super24.tsx:99`（`add` 中 `b.kind==='invalid' → invalid('运算中有非法值')`）；对照 `:126`（除以零）、`:163-164`（阶乘）、`:181`（负数平方根）原始原因。
- 证据：`shots/s24-08-negative-sqrt.png`；真机输出 `negative-sqrt result: ❌ 非法结果: 运算中有非法值`（表达式 `√(3-16)+11+8+11+12+10+12`）。
- 置信度：已复现

### 超级24点未覆盖项

- 除零、非整数阶乘、超大幂溢出路径未在真机触发（出题数字范围与一次性使用限制所致），由代码守卫核对。
- 难度 12 / 20 / 30 / 42 未逐档开局；生成器 1000 次重试失败后回退为连加表达式，该回退分支未真机触发。
- 英文站文案未在本游戏内单独切换核对。

---

## 汇总

| 游戏 | P0 | P1 | P2 | P3 |
|------|----|----|----|----|
| 星际战线 stellar | 0 | 1 | 3 | 3 |
| 箱子对决 box-battle | 1 | 0 | 1 | 1 |
| 超级24点 super-24 | 0 | 0 | 0 | 1 |

### 最严重的 3 条

1. **[BB-01，P0]** 箱子对决拒绝出价/拒绝议价后 `blockRef` 不复位，本轮开箱永久失效，整局软锁，只能刷新重开。
2. **[ST-01，P1]** 星际战线对外承诺「十把武器 / ten weapons」，实际仅 5 把且无第 6~10 把解锁路径。
3. **[BB-02，P2]** 箱子对决议价弹窗因闭包陈旧显示「当前出价: $0」，议价下限校验对真实出价失效。
