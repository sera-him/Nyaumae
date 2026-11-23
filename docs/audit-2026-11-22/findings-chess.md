# findings-chess · 复合象棋（/playground/games/compound-chess）

- 审查日期：2026-11-22
- 审查方式：代码静态审查 + Edge（playwright-core 无头）真机点击双查
- 运行环境：dev server `http://127.0.0.1:5173`，视口 1440×900
- 规则文本来源优先级：游戏内规则面板（`src/sections/ChessRules.tsx`、`chessRulesModel.ts`）→ `docs/中毒等级价值对照表.md` → 页面描述（`src/pages/Playground.tsx`）

## 覆盖清单

- 访问过的路由：`/playground/games/compound-chess`（正常加载，5s 内渲染 12×12 棋盘与 5 个标签页：棋子规则 / 棋子等级 / 对弈 / 特殊机制 / 中毒查询）；退出后列表页 `/playground/games`（正常）。
- 实际对局与手数（跨 4 个真机会话，未完整下完一整局；唯一终局由超时触发）：
  - 会话 A（正计时）：11 手，含 1 次吃子（白 P(5,7)×黑 p(4,6)）、1 次下毒、1 次踩毒（马 +1 层）。
  - 会话 B（正计时）：9 手，含 2 次下毒、象连踩 2 层毒（+1 → +2 被移除）。
  - 会话 C：1 手后撤销；外壳「重新开始」复测；刷新复测；退出→重进复测。
  - 会话 D：Bullet 3+1 开局核对时钟；Flash 1/4+1 静止 18 秒 → 白方超时负，终局「黑方胜！」。
- 真机专项截图：非法走法尝试（chess-07b）、吃子（chess-08）、中毒 +1（chess-10 / chess-18）、中毒 +2 被移除（chess-19）、暂停（chess-11）、悔棋（chess-12）、重新开始（chess-13）、刷新后（chess-14）、退出重进（chess-15）、档位 3+1（chess-16）、超时判负（chess-17）。
- 跳过：无（不在禁用范围）。
- 未能覆盖 / 存疑：
  - 未在真机上走出将死 / 困毙（12×12 大棋盘、双方手动摆杀需大量手数）；该路径仅做代码核对。
  - 大炮翻山吃子、天线推子、星舰部署、自爆召唤、奶酪制作、破译、鸵鸟变身、火箭合体等技能未逐一真机触发；走法/技能代码已静态核对。
  - 长将（三次重复局面）未真机复现，仅代码核对。
- Console：全程无 `pageerror`、无 `console.error`；仅 1 类 warning：`resource hero-bg-1280.avif was preloaded using link preload but not used within a few seconds`（全站资源预加载提示，与本游戏规则无关）。

## 8 个规则点逐条结论

| # | 规则点 | 结论 | 说明 |
|---|--------|------|------|
| 1 | 棋盘与棋子：12×12、双方棋子与初始摆法、各子走法 | **一致** | 真机 144 格，初始摆法与 `chessBoardLayout` 逐格比对 0 差异；24 种棋子走法代码核对与面板一致。面板无「士」；「将」对应 K 王。 |
| 2 | 走法与吃子：合法走法、阻挡、炮翻山、马蹩腿、象/士范围、非法走法 UI 拦截 | **一致**（非法拦截无提示） | 真机点击非法目标格：棋盘不动、选中态清除，无 toast/提示；炮架、蹩腿（中毒后）、范围限制代码一致。 |
| 3 | 立体空间 / 相位变换 / 召唤单位 | **不一致（立体空间、相位变换未实现；召唤单位已实现）** | 页面描述承诺三项；代码中仅「召唤」有实现（女巫/反女巫自爆召骷髅、星舰部署），立体空间与相位变换在引擎/棋盘/UI 中均无对应实现。见 CHESS-01。 |
| 4 | 中毒机制：对照表数值、层数、结算；层数累加、价值变化、界面显示 | **不一致** | 踩毒累加与红色毒层数字显示实测正常；但移除层阈值、多类棋子中毒移动限制、部分技能失效范围与面板/新表不符。见 CHESS-02 / CHESS-03 / CHESS-04。 |
| 5 | 胜负与和棋：将死/困毙、325 回合上限、超时判负、认输、重复局面 | **部分一致** | 将死、困毙、三次重复、325 回合上限代码存在；超时判负真机实测通过；**认输功能未实现（面板亦未承诺）**；将死/困毙/重复局面未真机复现。 |
| 6 | 计时：正计时/各档位/加秒逻辑、切档生效、超时提示 | **一致**（暂停不停表另见 CHESS-05） | 真机核对 Bullet 3+1 开局 3:00/3:00、Flash 1/4+1 开局 0:15/0:15；档位描述与 `clockPresets.ts` 一致；超时后出「黑方胜！」徽标。 |
| 7 | 交互与状态：悔棋、重新开始、暂停停表、退出重进残留 | **部分一致** | 悔棋可复原棋盘；棋盘内自带「重新开始」会复位；**外壳工具栏「重新开始」不复位**（CHESS-06）；**暂停不停表**（CHESS-05）；退出重进内存残留（CHESS-07）。 |
| 8 | 存档恢复：刷新后局面/时钟是否恢复或提示 | **一致（无持久化，与备注承诺相符）** | 刷新后回到未开始 setup，局面/时钟丢失；无「进度未保存」提示。页面备注「当前局仅在本页保留」，与行为基本相符；提示缺失记 P3（CHESS-12）。 |

## 发现

### [CHESS-01] 页面承诺的「立体空间」「相位变换」在代码中完全未实现
- 级别：P1
- 类型：规则不符（文案承诺未兑现）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 打开 `/playground/games/compound-chess`；2) 查看游戏标题下描述；3) 通读 5 个规则标签页与棋盘交互；4) 检索引擎/棋盘源码。
- 预期：描述所称「立体空间、相位变换」应有可操作入口或规则面板条目。
- 实际：棋盘为单层 12×12 平面格；规则面板 24 种棋子、特殊机制、中毒查询中均无立体层/相位相关条目；源码检索 `立体 / 相位 / 3D / phase` 在 `src/game/chess/`、`src/sections/Chess*.tsx` 中 0 命中。「召唤单位」有实现（女巫自爆召 3 骷髅、星舰部署），不在此条问题内。
- 代码位置：
  - 文案承诺：`src/pages/Playground.tsx:70`（中文）、`src/pages/Playground.tsx:209`（英文 "3D space, phase shifting and summoned units"）
  - 引擎目录：`src/game/chess/engine.ts`、`moves.ts`、`rules.ts`、`board.ts`（无任何立体/相位状态）
- 证据：shots/chess-01-开局未开始.png、shots/chess-06-对局开始.png（单层平面棋盘）；源码 grep 记录：`召唤` 仅见于 `src/data/chess.ts:23,25`（女巫自爆技能），`立体/相位` 仅出现在描述文案与检索词表。
- 置信度：已复现（UI 无入口 + 代码无实现，双重确认）
- 规则原文：`传统象棋与多种机制的融合变体，包含立体空间、相位变换和召唤单位等创新玩法。`（来源：`src/pages/Playground.tsx:70`）；英文：`A fusion variant of classic chess with 3D space, phase shifting and summoned units.`（`src/pages/Playground.tsx:209`）

### [CHESS-02] 中毒移除层阈值与规则面板 / 新对照表不一致（实测象第 2 层即被移除）
- 级别：P1
- 类型：规则不符（资源结算 / 棋子生死判定）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 开局后白兵 P(8,4) 前进腾出 (8,4)；2) 白女巫 W(9,3) 在 (8,4) 下毒；3) 白象 E(9,4) 踏入 (8,4) → 毒层 1；4) 女巫在 (8,3) 下第二毒；5) 象 E(8,4) 左移踏入 (8,3) → 毒层 2。
- 预期：按面板/新对照表，象 −1～−3 仅「不可吃子」，**第 4 层才被移除**；第 2 层应仍留在棋盘上。
- 实际：象在第 2 层中毒即被引擎移除，(8,3) 格变空（实测标签为空、格内无棋子文本）。同类偏差：兵/骷髅/反骷髅/马代码第 2 层移除、教/车第 3 层移除、大炮第 7 层移除；面板均写第 4 层移除。
- 代码位置：`src/game/chess/rules.ts:87-100`（`isPoisonedRemoved`：P/E/Z/IZ `>=2`、N `>=2`、B `>=3`、R `>=3`、C `>=7`）；面板阈值：`src/sections/chessRulesModel.ts:63,70,77,84,91,99,108,116`（均为 `from: 4` 被移除）；对照表：`docs/中毒等级价值对照表.md:140,147,154,117,110,76,85`。
- 证据：shots/chess-18-中毒1层.png（象带红色「1」毒层标记）；shots/chess-19-中毒2层.png（象已消失）；真机日志：`E(8,4) after +1: 白方 E 棋子 text: "1\nE"` → `E(8,3) after +2: （空）text: ""`。
- 置信度：已复现（象移除路径真机验证；其余棋子阈值为代码核对，未逐一种到对应层数）
- 规则原文：
  - 象：`−1～−3 不可吃子` / `−4 被移除`（`src/sections/chessRulesModel.ts:69-70`；`docs/中毒等级价值对照表.md:139-140`）
  - 兵：`{ from: 1, to: 3, effect: '不可吃子' }` / `{ from: 4, effect: '被移除' }`（`chessRulesModel.ts:62-63`；对照表 `:146-147`）
  - 马：`−1～−3 加"蹩腿"` / `−4 被移除`（`chessRulesModel.ts:90-91`；对照表 `:116-117`）
  - 车：`−3 横竖最多1格且不可吃子` / `−4 被移除`（`chessRulesModel.ts:107-108`；对照表 `:75-76`）
  - 大炮：`−2～−3 不能移动，只能当炮架攻击` / `−4 被移除`（`chessRulesModel.ts:115-116`；对照表 `:83-85`）
- 备注：`docs/中毒等级价值对照表.md:174` 第四节又写明「层数边界沿用旧规则（兵／象／骷髅／马 −2 移除、教／车 −3、…大炮 −7）」，代码实现的正是这套旧边界；**对照表自身新旧两份边界互相矛盾**，需产品先拍板以面板新表（−4）还是旧边界为准，再统一代码与文档。

### [CHESS-03] 中毒移动限制与面板阶梯不一致：大炮、车、老鼠
- 级别：P1
- 类型：规则不符（走法限制）
- 页面路由：/playground/games/compound-chess
- 复现步骤：静态核对中毒过滤函数；真机仅覆盖到象/马 1～2 层，未把大炮/车/老鼠种到对应层数。
- 预期（面板 `chessRulesModel.ts` / 对照表）：
  - 大炮 C：−1 直线最多移动 1 格（攻击不变）；−2～−3 不能移动、只能当炮架攻击；−4 移除。
  - 车 R：−1 横竖≤2；−2 横竖≤1；−3 横竖≤1 **且不可吃子**；−4 移除。
  - 老鼠 M：−1 马步单向；−2 斜≤2/直≤2；−3 斜≤1/直≤1；−4 无马步、无斜线；−5 无法移动；−6 不可吃子；−7 失去继承毒；−8 移除。
- 实际（代码）：
  - 大炮：1～3 层完全免疫；≥4 才「直线最多 1 格」，且吃子不受限；移除层 7。`src/game/chess/moves.ts:683-694`、`src/game/chess/rules.ts:67-70,100`。
  - 车：≥2 步长压到 1，但**任何毒层都没有禁止吃子**，面板 −3「不可吃子」未实现。`src/game/chess/moves.ts:655-665`。
  - 老鼠：马步保留到 <6 层、斜线保留到 <7 层、直线保留到 <6 层；无 −6「不可吃子」过滤；被吃时无条件继承毒，−7「失去继承毒」未实现。`src/game/chess/moves.ts:231-305`；继承逻辑 `src/game/chess/engine.ts:555`。
- 代码位置：`src/game/chess/moves.ts:231-305`（mouseMovesSep）、`:615-694`（filterMovesByPoison）、`src/game/chess/rules.ts:56-77`、`src/game/chess/engine.ts:555`。
- 证据：代码走查记录；真机旁证见 shots/chess-10-中毒.png（马 +1 层正常显示毒标）。
- 置信度：疑似（代码证据确凿；大炮/车/老鼠的高层数效果未在真机逐一复现）
- 规则原文：
  - 大炮：`直线最多移动1格（攻击范围不变）` / `不能移动，只能当炮架攻击`（`chessRulesModel.ts:114-115`；对照表 `:82-84`）
  - 车：`横竖最多1格且不可吃子`（`chessRulesModel.ts:107`；对照表 `:75`）
  - 老鼠：`无法马步、无法斜线` / `无法移动` / `不可吃子` / `失去"被吃后继承毒"`（`chessRulesModel.ts:148-151`；对照表 `:39-42`）

### [CHESS-04] 中毒 ≥4 后「失去技能」覆盖不全：猫仍可捕鼠、天线推子/破译未禁用
- 级别：P1
- 类型：规则不符（技能失效判定）
- 页面路由：/playground/games/compound-chess
- 复现步骤：静态核对技能触发路径的毒层闸门。
- 预期：面板规定猫 T / 缅因猫 Y / 英语 L / 天线 A 在 −4～−6 失去各自技能（猫不能捕鼠、缅因猫恐惧失效、英语禁区消失、天线失去推子/破译）。
- 实际：
  - 缅因猫恐惧：有毒层闸门（≥4 不发恐惧射线）✓ `src/game/chess/engine.ts:704-709`。
  - 英语禁区：有毒层闸门（≥4 禁区消失）✓ `src/game/chess/engine.ts:717-721`。
  - 猫 T 捕鼠：吃子过滤只判断「只能吃老鼠」，未按毒层 ≥4 取消捕鼠；`src/game/chess/moves.ts:36,57`。
  - 天线 A 推子：`getAntennaPushTargets` 不读毒层；`src/game/chess/rules.ts:489-519`，调用点 `src/game/chess/engine.ts:538-540`。
  - 天线 A 破译：`canDecrypt` 不读毒层；`src/game/chess/rules.ts:526-541`，按钮闸门 `src/sections/ChessGameBoard.tsx:373`。
  - 仅提示文案层面：`applyPoisonFilter` 对 T/Y/L/A ≥4 返回「失去技能」标签（`src/game/chess/rules.ts:63-65`），实际技能并未停用。
- 代码位置：见上；面板条目 `chessRulesModel.ts:157-160`（T）、后续 Y/L/A 条目；对照表 `:131-132`（T）、`:123-124`（Y）、`:99-100`（L）、`:91-92`（A）。
- 证据：代码走查记录；无真机截图（高层数技能场景未在真机复现）。
- 置信度：疑似（代码证据；UI 未复现中毒 ≥4 的猫/天线）
- 规则原文：猫 `−4～−6 不能捕鼠`（对照表 `:132`）；天线 `−4～−6 失去推子／破译`（对照表 `:92`）。

### [CHESS-05] 暂停不停表：外壳暂停遮罩未通知棋钟停表
- 级别：P2
- 类型：功能 bug（交互 / 计时）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 开局（正计时）；2) 记录白方钟面；3) 点工具栏「暂停」，遮罩出现；4) 静置 3.5 秒；5) 再读钟面。
- 预期：暂停期间双方棋钟冻结。
- 实际：暂停遮罩仅对外层 stage 加 `inert` 并拦截键盘；`chessStore.clockRunning` 未被置 false，tick 继续走。实测：暂停前白方 `0:00`，遮罩停留 3.5 秒后白方 `0:05`（黑方 `0:00`），钟面持续增加。
- 代码位置：`src/pages/Playground.tsx:585-590`（`togglePaused` 只 `setPaused`）、`:574-583`（仅派发 `nc-game-session-state` 事件）；棋钟 tick 不订阅该事件：`src/sections/ChessGameBoard.tsx:34-38`；`src/stores/chessStore.ts:249-263`（tick 只看 `clockRunning` 与 `phase`）。全站仅 CityBuilderGame 监听该事件，象棋 store 未监听（已 grep 确认）。
- 证据：shots/chess-11-暂停.png（「游戏已暂停」遮罩下钟面仍可见）；真机日志：`CLOCK BEFORE PAUSE: ["0:00","0:00"]` → `CLOCK AFTER 3.5s PAUSED: ["0:05","0:00"] ADVANCED: true`。
- 置信度：已复现
- 规则原文：面板/外壳提示「暂停后页面会拦截键盘、鼠标与触控操作」（`src/pages/Playground.tsx:620`）；棋钟作为对局状态的一部分，暂停时理应一并冻结。

### [CHESS-06] 工具栏「重新开始」不复位棋盘 / 时钟 / 历史
- 级别：P2
- 类型：功能 bug（边界：重开不重置）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 开局走 1 手；2) 点外壳工具栏「重新开始」；3) 弹窗确认「确认重新开始」；4) 观察棋盘、回合数、钟面。
- 预期：当前棋盘、计时、历史步骤和技能状态全部清空，回到未开始 setup（与弹窗文案一致）。
- 实际：外壳 `restart()` 仅 `restartKey+1` 触发组件重挂载，未调用 store 的 `resetGame()`；zustand 模块级状态保留。实测确认：重开后仍是「黑方走子 · 第 1 手」，前进过的兵仍在第 7 行，钟面残留白 0:01 / 黑 0:03，未出现「开始对弈」按钮。注：棋盘面板内自带的「重新开始」按钮会调 `resetGame()`，该路径正常。
- 代码位置：`src/pages/Playground.tsx:592-596`（`restart` 只改 `restartKey`）、`:623`（`key={game.id-restartKey}` 重挂载）；复位实现 `src/stores/chessStore.ts:208-212`（`resetGame`，外壳未调用）；棋盘内按钮 `src/sections/ChessGameBoard.tsx:212-219`。
- 证据：shots/chess-13-重新开始.png（确认重开后局面未复位：兵在第 7 行、第 1 手、黑方走子）；真机日志：`AFTER SHELL RESTART startBtn= false status: ["黑方走子","第 1 手 · 第1/325回合"] row7: . . . . . . . P . . . .`。
- 置信度：已复现
- 规则原文：弹窗文案「当前页面中的本局进度会被清空。」（`src/pages/Playground.tsx:629`）；棋盘内按钮确认文案「当前棋盘、计时、历史步骤和技能状态都会清空。」（`src/sections/ChessGameBoard.tsx:214`）。

### [CHESS-07] 退出到列表后 SPA 内存态保留，重进恢复旧局
- 级别：P3
- 类型：交互（状态残留）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 开局走 1 手；2) 点「退出」回到 `/playground/games` 列表；3) 从列表重新进入复合象棋。
- 预期：退出即结束本局，重进为全新 setup（与「当前局仅在本页保留」的退出语义一致）。
- 实际：store 为模块级 zustand，无退出清理动作；SPA 内返回列表再进入，旧局面/手数/钟面原样恢复。实测：退出前「黑方走子 · 第 1 手」，重进后状态不变（未回到 setup）。
- 代码位置：`src/stores/chessStore.ts`（模块级 `create`，无 `reset` on unmount）；退出按钮 `src/pages/Playground.tsx:617`（仅 `onBack` 路由跳转）；组件卸载无 store 清理逻辑（`src/sections/ChessGameBoard.tsx` 无卸载 effect）。
- 证据：真机日志：`BEFORE EXIT status: ["黑方走子","第 1 手 · 第1/325回合"]` → `AFTER RE-ENTER startBtn=false status: ["黑方走子","第 1 手 · 第1/325回合"]`；shots/chess-15-退出重进.png 为另一轮干净 setup 状态（退出重进残留的对局在日志中确认）。
- 置信度：已复现
- 备注：页面备注原文为「当前局仅在本页保留」（`src/pages/Playground.tsx:557` 兜底文案，本游戏未自定义 `sessionNote`），与「退出后内存仍保留」存在措辞边界模糊；建议退出时显式 `resetGame()`。

### [CHESS-08] 无认输 / 投降入口（面板规则亦未承诺）
- 级别：P3
- 类型：未实现
- 页面路由：/playground/games/compound-chess
- 复现步骤：开局后通读工具栏（玩法说明 / 暂停 / 重新开始 / 退出）与棋盘面板按钮（撤销 / 重新开始 / 技能按钮），无认输项；源码检索 `认输|投降|resign` 在象棋相关文件 0 命中（全站仅地狱迷宫有「投降」）。
- 预期：双人手动对局通常需要认输入口；规则面板未写认输条款，故不判规则不符，仅记录功能缺口。
- 实际：终局途径仅有将死、困毙、超时、回合上限和棋、三次重复和棋。
- 代码位置：`src/sections/ChessGameBoard.tsx:203-220`（面板按钮区）；`src/pages/Playground.tsx:613-618`（工具栏）；`src/stores/chessStore.ts` 无 resign action。
- 证据：shots/chess-06-对局开始.png（工具栏与面板按钮全貌）；grep 记录。
- 置信度：已复现
- 规则原文：规则面板 5 个标签页均未提及认输（`src/sections/chessRulesModel.ts`、`src/data/chess.ts:chessSpecialRules`）。

### [CHESS-09] 终局后回合方徽标未隐藏，「走子」与「胜！」徽标同时显示
- 级别：P3
- 类型：交互（UI 状态）
- 页面路由：/playground/games/compound-chess
- 复现步骤：Flash 1/4+1 开局后静置至白方超时；观察状态徽标区。
- 预期：终局后仅显示胜方徽标（如「黑方胜！」），隐藏「白方走子」回合徽标。
- 实际：超时判负后「黑方胜！」徽标出现，左侧「白方走子」徽标仍同时保留。
- 代码位置：`src/sections/ChessGameBoard.tsx:70-83`（`boardStatusLabel` 与回合徽标渲染，终局分支未隐藏走子徽标）。
- 证据：shots/chess-17-超时判负.png（左侧「白方走子」与右侧「黑方胜！」并列）。
- 置信度：已复现

### [CHESS-10] 中毒后棋盘不按对照表刷新价值等级 / 颜色，仅显示毒层数字
- 级别：P3
- 类型：规则不符（展示层）
- 页面路由：/playground/games/compound-chess
- 复现步骤：踩毒后观察格内棋子颜色与等级徽章；对照「中毒查询」标签页各阶段等级。
- 预期：面板/对照表规定每段中毒对应新价值等级（如马 −1～−3 绿III、车 −1 绿III…），棋盘上棋子颜色/徽章应随毒层下降。
- 实际：棋盘棋子颜色按初始 `pieceTierColorMap` 静态取色；中毒后格内只叠加左上角红色毒层数字（1/2/…），不切换等级颜色，也不展示该阶段徽章。中毒阶梯等级仅在「中毒查询」页静态表格中可见。
- 代码位置：`src/sections/ChessGameBoard.tsx:59-62`（`getPieceColor` 静态映射）、`:422-423`（仅渲染 poisonCount 数字）；静态等级表 `src/data/fragments.ts:chessPieceTiers`。
- 证据：shots/chess-18-中毒1层.png（象 +1 层仍为初始颜色，仅红色「1」角标）。
- 置信度：已复现（展示层与面板描述的差距；具体降级数值是否参与计分，代码中亦未读取中毒等级做价值结算）
- 规则原文：中毒查询页头「右侧徽章＝该层中毒后的价值等级（免疫层不变）」（`src/sections/ChessRules.tsx` 中毒查询标签；数据源 `chessRulesModel.ts:40-56`）。

### [CHESS-11] 面板残留「饱和度 / R-1 降 2 级」旧文案，代码无对应概念
- 级别：P3
- 类型：文案（旧规则残留）
- 页面路由：/playground/games/compound-chess
- 复现步骤：查看「特殊机制 → 中毒规则」文案；检索引擎中 saturation/饱和度/R-1 概念。
- 预期：文案描述的机制在代码中有对应结算。
- 实际：特殊机制中毒条写「老鼠每次中毒减少 10 饱和度，R-1 时颜色等级下降 2 级」；引擎/类型/状态中无 saturation、饱和度、R-1 字段，属旧版规则残留文案。
- 代码位置：文案 `src/data/chess.ts:chessSpecialRules`（中毒规则条）；英文镜像 `src/data/chess.en.ts:57`（`saturation`）；代码侧 `src/game/chess/types.ts`（状态字段无 saturation）。
- 证据：源码 grep 记录（`饱和度|saturation` 在 `src/game/chess/` 0 命中）。
- 置信度：已复现
- 规则原文：`老鼠每次中毒减少 10 饱和度，R-1 时颜色等级下降 2 级。`（`src/data/chess.ts` 中毒规则条；英文 `src/data/chess.en.ts:57`）

### [CHESS-12] 刷新后局面 / 时钟丢失，且无「进度未保存」提示
- 级别：P3
- 类型：存档恢复（观察项）
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) 开局走 1 手；2) 浏览器刷新；3) 等待模块加载完成后观察。
- 预期：若承诺保留则恢复；若不保留，应有明确丢失提示。
- 实际：刷新后回到未开始 setup（局面、时钟、手数全部丢失）；页面无「对局进度未保存 / 刷新后丢失」类提示。store 无 localStorage / persist 中间件，与备注「当前局仅在本页保留」基本相符。
- 代码位置：`src/stores/chessStore.ts`（无持久化，模块级内存态）；备注兜底 `src/pages/Playground.tsx:557`；无丢失提示组件（`src/sections/ChessGameBoard.tsx` 未读取任何恢复态）。
- 证据：shots/chess-14-刷新后.png（刷新后为未开始 setup）；真机日志：`AFTER RELOAD startBtn= true row7: ............`，`LOSS PROMPT PRESENT: false`。
- 置信度：已复现
- 规则原文：备注「当前局仅在本页保留」（`src/pages/Playground.tsx:612` 兜底展示）。

## 附录

### A. 真机操作台账（会话 A：吃子 + 首次中毒）

| 手 | 方 | 动作 | 结果 |
|----|----|------|------|
| 1 | 白 | P(8,7)→(7,7) | 合法，前进 1 格 |
| 2 | 黑 | p(2,6)→(3,6) | 合法 |
| 3 | 白 | P(7,7)→(6,7) | 合法 |
| 4 | 黑 | p(3,6)→(4,6) | 合法 |
| 5 | 白 | P(6,7)→(5,7) | 合法 |
| 6 | 黑 | p(3,1)→(4,1) | 合法 |
| 7 | 白 | P(5,7)×(4,6) | **吃子**，黑 p 被吃（chess-08） |
| 8 | 黑 | p(4,1)→(5,1) | 合法 |
| 9 | 白 | 女巫 W(9,3) 下毒 (8,3) | 毒药落格 |
| 10 | 黑 | p(3,4)→(4,4) | 合法 |
| 11 | 白 | 马 N(9,5)→(8,3) | **踩毒 +1**，红「1」角标（chess-10） |

非法尝试：选中 P(8,4) 后点击 (5,4)（不在合法集），棋盘未变、选中态清除，无提示（chess-07b）。

### B. 真机操作台账（会话 B：中毒层数阈值复测）

| 手 | 方 | 动作 | 结果 |
|----|----|------|------|
| 1 | 白 | P(8,4)→(7,4) | 腾出 (8,4) |
| 2 | 黑 | p(3,1)→(4,1) | 合法 |
| 3 | 白 | 女巫下毒 D1(8,4) | 毒药落格 |
| 4 | 黑 | p(4,1)→(5,1) | 合法 |
| 5 | 白 | 象 E(9,4)→(8,4) | **踩毒 +1**（chess-18） |
| 6 | 黑 | p(3,4)→(4,4) | 合法 |
| 7 | 白 | 女巫下毒 D2(8,3) | 毒药落格 |
| 8 | 黑 | p(4,4)→(5,4) | 合法 |
| 9 | 白 | 象 E(8,4)→(8,3) | **踩毒 +2，象被移除**（chess-19）；按面板应存活至 −4 |

### C. 其他真机验证

- 悔棋：走 1 手后点「撤销」，棋盘复原至初始、回合回到白方第 0 手；撤销后钟面暂停（store `clockRunning=false`），需再走一手才恢复计时（chess-12）。
- 棋盘内「重新开始」：走棋盘面板内按钮并确认，调 `resetGame()` 复位（代码核对；外壳路径问题见 CHESS-06）。
- 档位：Bullet 3+1 开局双方 3:00（chess-16）；Flash 1/4+1 开局双方 0:15；描述「3min 基础，每步 +1s」「15s 基础，每步 +1s」与 `clockPresets.ts` 一致。
- 超时：Flash 1/4+1 白方静置 18 秒，白钟 0:00，出「黑方胜！」终局徽标（chess-17）。
- 刷新：局面/时钟丢失，无提示（chess-14）。
- 退出重进：SPA 内旧局内存残留（CHESS-07）。

### D. 截图清单（shots/ 目录，前缀 chess-）

| 文件 | 内容 |
|------|------|
| chess-01-开局未开始.png | 未开始 setup、工具栏、备注 |
| chess-02-棋子规则.png | 标签页 1：棋子走法表 |
| chess-03-棋子等级.png | 标签页 2：价值阶梯与棋子等级 |
| chess-04-特殊机制.png | 标签页 4：升变 / 猫娘等特殊规则 |
| chess-05-中毒查询.png | 标签页 5：奶酪规则 + 中毒阶梯表 |
| chess-06-对局开始.png | 开局棋盘、双方钟面、回合计数 |
| chess-07b-非法走法.png | 非法目标格点击后棋盘未变 |
| chess-08-吃子.png | 白兵吃黑兵后局面 |
| chess-10-中毒.png | 马踩毒 +1，红色毒层角标 |
| chess-11-暂停.png | 暂停遮罩（钟面未冻结，见 CHESS-05） |
| chess-12-悔棋.png | 撤销后复原 setup |
| chess-13-重新开始.png | 外壳重开后局面残留（CHESS-06） |
| chess-14-刷新后.png | 刷新后回到 setup |
| chess-15-退出重进.png | 重进页面 setup 全貌 |
| chess-16-档位3+1.png | Bullet 3+1 开局 3:00/3:00 |
| chess-17-超时判负.png | 白方超时，「黑方胜！」 |
| chess-18-中毒1层.png | 象 +1 层 |
| chess-19-中毒2层.png | 象 +2 层被移除（CHESS-02） |

### E. 审查源码范围

- `src/sections/ChessRules.tsx`、`src/sections/ChessGameBoard.tsx`、`src/sections/chessRulesModel.ts`
- `src/game/chess/board.ts`、`engine.ts`、`moves.ts`、`rules.ts`、`types.ts`、`clockPresets.ts`
- `src/stores/chessStore.ts`、`src/data/chess.ts`、`src/data/chess.en.ts`、`src/data/fragments.ts`、`src/data/chessValue.ts`
- `src/pages/Playground.tsx`（游戏外壳与描述文案）
- `tests/chess-confirmed-rules.test.mjs`（既有单测：覆盖鸵鸟走法、天线推子、巨鲸禁区、新生 Z/IZ 升变、反女巫技能对等；未覆盖中毒阈值）
