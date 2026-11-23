# findings-tttclash

## 覆盖清单

- 访问过的路由：
  - `/playground/games/skill-tic-tac-toe`（结论：正常加载，无 console 报错；人人对局可进行）
  - `/playground/games/neural-clash`（结论：正常加载，无 console 报错；脉冲流程可推进）
  - `/neural-clash`（结论：301/重定向到 `/playground/games/neural-clash`，正常，见 `routes.tsx:244`）
- 实际玩过的游戏与回合数：
  - 技能井字棋 · 人人：浏览器 6 回合（O/X 交替；3 次成功落子、3 次失败补偿），未走到三连终局。
  - 技能井字棋 · AI 对局：浏览器双方均设 AI Lv3，复现 AI 死锁，卡在回合 0、棋盘零棋子。
  - 技能井字棋 · 引擎模拟：Lv1 vs Lv1 两局均正常终局（O 胜，19 / 25 回合，0 非法着法）；Lv2 vs Lv2、Lv3 vs Lv3、Lv1 vs Lv3、Lv3 vs Lv1 全部死锁；胜负判定函数直测通过（横/竖/无胜）。
  - 神经交锋 · 浏览器：完成第 1 轮双方行动 → 手动释放第 1 轮脉冲 → 进入第 2 轮红方 3AP 行动；未走满 24 轮。
  - 神经交锋 · 引擎模拟：5 个种子均跑完 24 轮至 `finished`（随机策略均为平局），无 NaN / 负值 / 无限回合 / 死锁。
- 跳过：`/chat`、`/settings/ai` 等 AI/BYOK 范围（按规范跳过）。
- 未能覆盖 / 存疑：
  - 神经交锋画布上的直接扩张点击未在浏览器驱动成功（Canvas 坐标拾取受限，Inspector 邻居按钮在切换行动模式后被清空）；扩张/冲击/放电/反向脉冲路径由引擎模拟覆盖。
  - 技能井字棋未在浏览器走到三连终局（概率落子，6 回合未成型）；胜负判定由引擎直测与 Lv1 模拟对局覆盖。
  - AI Lv1 浏览器对局未单独开（引擎模拟已验证可终局）。

## 发现

### [TTTCLASH-01] AI Lv2/Lv3 在透支满层后反复施放 Overdraft Protocol，回合永不结束、整局卡死
- 级别：P0
- 类型：功能 bug
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：
  1. 进入游戏 → 设置，将 O、X 均设为 `AI Lv3 (MC)`（或 Lv2）→ 开始游戏。
  2. 等待约 7 秒以上：AI 先用 Probability Surge / Decoy / Mind Maze，随后连续 Overdraft 至 透 5/5。
  3. 此后 AI 每 600ms 重复一次“已达到最大透支次数”，回合数停留在 0，棋盘始终没有棋子。
- 预期：透支达到上限后该技能应被判定为不可用，AI 转而落子或选择其他可用技能，回合正常结束。
- 实际：`canUseSkill` 未校验透支层数上限，返回 `ok=true`；`applySkill` 内部上限检查失败后原样返回旧状态，AI 决策函数下一轮再次选中同一技能，形成无限循环；Store 对 `move=-1` 的空动作直接忽略，UI 侧无任何兜底推进。
- 代码位置：
  - `src/game/ttt3/engine.ts:461-489`（`canUseSkill` 缺少 overdraft 满层判断）
  - `src/game/ttt3/engine.ts:547-550`（满层判断只存在于 `applySkill` 的 OVERDRAFT 分支内）
  - `src/game/ttt3/ai.ts:201-203`（Lv2：`sp < 10` 即选 Overdraft）、`src/game/ttt3/ai.ts:280-282`（Lv3：`sp < 15` 即选 Overdraft）
  - `src/game/ttt3/ai.ts:30`（无合法着法时返回 `move: -1`）
  - `src/stores/ttt3Store.ts:237`（`action.move >= 0` 才执行，-1 被静默忽略）
- 证据：
  - `shots/ttt-06-AI对局-1.png`、`shots/ttt-07-AI对局-2.png`（回合 0 · O (AI Lv3)，O SP 0/30、透5/5，棋盘零棋子，日志停在“心灵迷宫”后反复“已达到最大透支次数”）
  - 引擎 trace（debug-ttt2.mjs 输出）：第 7 步起连续 `透支！+3 SP，当前透支 5 层` → `已达到最大透支次数 | ok=true` 重复 20+ 次，`turn=0` 不变。
  - 引擎模拟：Lv2/Lv3 各对局 400 守卫内均未结束回合；Lv1 不受影响。
- 置信度：已复现（浏览器 + 引擎 trace 双重证据）
- 规则原文：`src/data/skillTicTacToe.ts:201-205`：“Overdraft Protocol … 行动成功率 -3% × 透支次数。最大透支次数 = round(SP 上限 / 6)”（满层后不可再透支属于该规则的应有之义）。

### [TTTCLASH-02] 玩法描述声称含“突进、击退、替身”技能，实现中不存在
- 级别：P2
- 类型：文案 i18n（对外承诺与实现不符）
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：打开游戏实验场列表，查看“技能井字棋”卡片描述；对照游戏内技能表。
- 预期：描述中的技能名应与实现一致。
- 实际：中文描述为“包含突进、击退、封印、替身等多种技能”，英文为“dash, knockback, seal, decoy and more”；实际引擎/数据中没有任何位移（突进/击退）技能，也没有“替身”——Decoy Trap 是“诱饵陷阱”（显示假高概率、真实概率降低）。实现的技能为概率/SP/避雷针/封印/心灵迷宫/诱饵/命运之轮等，棋子本身不能移动。
- 代码位置：
  - `src/pages/Playground.tsx:88`（中文 desc）
  - `src/pages/Playground.tsx:221`（英文 desc）
  - 实现对照：`src/data/skillTicTacToe.ts:137-254`、`src/game/ttt3/engine.ts:492-689`
- 证据：游戏内“技能”面板（`shots/ttt-04-技能面板.png`）无任何位移类技能；全仓检索“突进/击退/替身/dash/knockback”在 ttt3 代码与数据中无命中，仅出现在 Playground 描述。
- 置信度：已复现（代码 + 文案对照）
- 规则原文：`src/data/skillTicTacToe.ts:29` 概述自述为“概率机制 × SP 技能系统”，无位移技能设定。

### [TTTCLASH-03] Probability Surge 引擎日志写“下回合 +20%”，实际是本回合落子生效，与规则数据不一致
- 级别：P3
- 类型：文案
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：施放 Probability Surge 后查看行动日志措辞。
- 预期：日志措辞与规则数据、实际结算时机一致。
- 实际：规则数据写“本回合落子时成功率 +20%”；引擎日志写“概率 Surge 激活！下回合 +20%”。结算上 `probSurge` 在本回合 `computeFinalProb` 中读取并在落子后清除，即本回合生效。日志“下回合”措辞误导。
- 代码位置：
  - `src/game/ttt3/engine.ts:539`（日志文案“下回合 +20%”）
  - `src/data/skillTicTacToe.ts:155`（规则文案“本回合落子时成功率 +20%”）
  - 结算：`src/game/ttt3/engine.ts:310-322`、`src/game/ttt3/engine.ts:347-349`
- 证据：代码对照；浏览器日志快照 `shots/ttt-06-AI对局-1.png` 首条“概率 Surge 激活！下回合 +20%”。
- 置信度：已复现（代码证据）

### [TTTCLASH-04] Buy Lightning Rod 在 SP 不足时按钮仍可点击，进入弹窗后才提示 SP 不足
- 级别：P3
- 类型：交互
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：SP 较低时点击技能栏 `Buy Lightning Rod`。
- 预期：SP 不足时按钮置灰/不可点（与其他 SP 技能一致）。
- 实际：`getSkillCost` 对 BUY_ROD 固定返回 0，`canUseSkill` 不查避雷针购买费用，按钮不置灰；弹窗内由 `buyRod` 二次校验失败并提示“SP 不足（需要 N）”。
- 代码位置：
  - `src/game/ttt3/engine.ts:122`（BUY_ROD 费用 0）
  - `src/game/ttt3/engine.ts:886-902`（`buyRod` 内 SP 校验与失败日志）
- 证据：`shots/ttt-04-技能面板.png` 中 Buy Lightning Rod 按钮未置灰；代码对照。
- 置信度：已复现（代码证据）

### [TTTCLASH-05] Swap Fates / Matthew Shift 选格弹窗允许点已占用格，引擎层才拒绝
- 级别：P3
- 类型：交互
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：施放 Swap Fates 或 Matthew Shift，在两格选择器中选择已被 O/X 占用的格子并确认。
- 预期：已占用格在弹窗内置灰不可选。
- 实际：弹窗未过滤占用格；引擎分别在交换/转移时拒绝（占用格返回“无效的选择/无效的选择”），玩家需二次尝试。
- 代码位置：
  - `src/game/ttt3/engine.ts:731`（Swap Fates 范围/同格校验）
  - `src/game/ttt3/engine.ts:1390`（Matthew Shift 占用格校验）
  - 弹窗：`src/sections/SkillTicTacToe.tsx:879-917`
- 置信度：疑似（代码证据，UI 未逐一点击复现）

### [TTTCLASH-06] 满盘/资源耗尽无兜底流程，可能进入双方都无法行动的软锁
- 级别：P2
- 类型：边界
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：极端对局中棋盘下满、双方 SP 均不足以施放 Rolling Thunder 清盘。
- 预期：满盘或无可行动作时有明确兜底（判平/允许强制清盘/提示重开）。
- 实际：引擎明确“本游戏没有平局”；满盘后所有格子按钮禁用，若双方又无 SP 用落雷清盘，人类方没有可操作入口，只能刷新或点重开。AI 侧在无合法着法时返回 `move=-1` 被 Store 忽略（见 TTTCLASH-01 同路径）。
- 代码位置：
  - `src/game/ttt3/engine.ts:1274`（注释“本游戏没有平局，即使棋盘满了也可用 Rolling Thunder 清空”）
  - `src/game/ttt3/ai.ts:25-31`（空着法 → move -1）
- 置信度：疑似（代码证据，极端局未在浏览器复现）

### [TTTCLASH-07] 行动日志连续相同消息被去重，重复的失败/补偿提示不会逐条入账
- 级别：P3
- 类型：交互
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：连续多次在同一类格子落子失败，观察日志条数。
- 预期：每次行动一条记录，便于回溯操作顺序。
- 实际：`appendActionLog` 若最新一条与上一条文案完全相同则直接丢弃；连续相同的失败补偿/技能提示只显示一条。
- 代码位置：`src/stores/ttt3Store.ts:22-25`
- 置信度：已复现（代码证据）

### [TTTCLASH-08] `skipTurn` 商店方法定义后无任何 UI 调用（死代码）
- 级别：P3
- 类型：代码
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：检索 `skipTurn` 调用点。
- 实际：Store 接口与实现均存在，但组件未引用；跳过回合实际由 Skip Protocol 技能承担。
- 代码位置：`src/stores/ttt3Store.ts:63`（接口声明）、`src/stores/ttt3Store.ts:257-281`（实现）
- 置信度：已复现（代码检索）

### [TTTCLASH-09] 描述称“脉冲自动结算”，实际脉冲需手动点击按钮释放
- 级别：P3
- 类型：文案
- 页面路由：/playground/games/neural-clash
- 复现步骤：第 1 轮双方行动结束后，观察是否自动进入脉冲结算。
- 预期：描述与触发方式一致。
- 实际：脉冲处于 `pulse-ready` 阶段后，必须由玩家点击“释放第 N 轮脉冲”按钮才调用 `resolvePulse`；结算过程本身自动，但触发不是自动。规则速查未承诺“自动释放”。
- 代码位置：
  - `src/pages/Playground.tsx:121`（中文“脉冲自动结算”）、`src/pages/Playground.tsx:241`（英文“pulses auto-resolve”）
  - 按钮与推进：`src/pages/NeuralClash.tsx:219-223`、`src/pages/NeuralClash.tsx:257-259`
  - 结算引擎：`src/game/neuralClash/engine.ts:341-365`
- 证据：`shots/clash-03-脉冲待发.png`（阶段“神经脉冲”，按钮“释放第1轮脉冲”）；`shots/clash-04-脉冲后.png`（点击后进入第 2 轮）。
- 置信度：已复现（浏览器 + 代码证据）

### [TTTCLASH-10] 终局决胜链未使用已计算的“稳定核数”，规则速查也未写明决胜顺序
- 级别：P3
- 类型：规则细节
- 页面路由：/playground/games/neural-clash
- 复现步骤：终局总分、核数、内环增强均相同时判平局；`stable`（稳定核）被计算但不参与决胜。
- 预期：决胜口径在规则中写明，或计算出的稳定核纳入决胜。
- 实际：`scoreGame` 返回 `stable`，但 `resolveFinalPulse` 决胜顺序为 total → cores → internalEnhanced，未用 stable；规则速查只写“24轮后得分更高者获胜”，未披露平分决胜链。
- 代码位置：
  - `src/game/neuralClash/engine.ts:374-377`（决胜链）
  - `src/game/neuralClash/engine.ts:384-392`（scoreGame，含 stable）
  - 规则文案：`src/pages/NeuralClash.tsx:184`
- 置信度：已复现（代码证据）

### [TTTCLASH-11] Rolling Thunder 费用公式：数据写 `⌊r²/42⌋`，引擎未先对 r²/42 取整
- 级别：P3
- 类型：规则不符（数值偏差）
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：对照技能表费用公式与引擎实现。
- 预期：与规则公式一致。
- 实际：规则数据为 `max(1, 25 + n(n+1)/2 - r - ⌊r²/42⌋)`；引擎在 `r*r/42` 后随整体一起 `Math.floor`，未先对 r²/42 向下取整，个别冷却回合费用可能相差 1 SP。
- 代码位置：
  - `src/data/skillTicTacToe.ts:141`（规则公式）
  - `src/game/ttt3/engine.ts:120`（引擎实现）
- 置信度：疑似（代码证据，未逐回合验算费用）

### [TTTCLASH-12] 透支层的 -3%/层 成功率惩罚未在格子概率显示上体现
- 级别：P3
- 类型：交互（透明度）
- 页面路由：/playground/games/skill-tic-tac-toe
- 复现步骤：叠加透支层数后查看棋盘格子显示概率。
- 预期：界面概率与实际判定概率口径一致，或标注扣减项。
- 实际：`computeFinalProb` 按 `overdraft × 3%` 扣减成功率，但格子显示的 `displayR` 不含该扣减；玩家看到的百分比高于真实成功率。
- 代码位置：`src/game/ttt3/engine.ts:318`（扣减项）；显示：`src/sections/SkillTicTacToe.tsx:511,565-567`
- 置信度：已复现（代码证据）

## 附：已核对无问题的项

- 神经交锋规模常量：引擎生成 100 节点（`engine.ts:124-132`）、突触上限 666（`engine.ts:177-182`）；5 个种子实测均为 100 节点 / 666 突触 / 200 强化 / 466 普通 / 10 神经核，与界面标签（`NeuralClash.tsx:265-266`）及 Playground 描述一致。
- 神经交锋 AP：每方每轮 3 AP，扩张 1 / 冲击 2（每轮一次）/ 放电 1 / 反向脉冲免费（`engine.ts:195,237-262`；规则 `NeuralClash.tsx:185`）。
- 神经交锋投票：普通突触 1 票、强化 2 票、核作为票源 +1；中立节点任一方 ≥3 票激活，阈值平票死亡；冲击 +2 票、普通节点 1 稳定票 / 核 2 稳定票，普通节点严格领先、核领先 ≥2（`engine.ts:291-337`；规则 `NeuralClash.tsx:186-187`）。
- 神经交锋终局：第 24 轮脉冲后进入终局脉冲，清空临时加成再结算（`engine.ts:351-382`）；控制全部 10 核立即获胜（`engine.ts:239,347`）。
- 井字棋初始 SP O=10 / X=15、上限 30、每回合 +3（`engine.ts:27,131-132`；规则 `skillTicTacToePanels.tsx:19`、`skillTicTacToe.ts:48-53`）；失败补偿中心 +3 / 角 +4 / 边 +6（`probGen.ts:184-188`；面板 `skillTicTacToePanels.tsx:18`）。
- 井字棋非法操作拦截（UI 层）：占用格重复点击不落子、封印格/迷宫禁选格不可点、SP 不足/无杆/无透支的技能按钮置灰（`ttt3Store.ts:173-178`；`SkillTicTacToe.tsx:519-522,752-767`）；浏览器实测占用格点击后棋盘不变。
- 井字棋 Lv1 AI 可正常终局，未出现非法着法；浏览器人人对局日志顺序与实际操作顺序一致。
