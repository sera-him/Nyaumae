# 2026-11-22 网站问题审查 · 统一规范（所有审查子智能体必读）

## 0. 目标与红线

- 目标：找出**可复现或有确凿代码证据**的问题（功能 bug、规则不符、路由/404、交互、文案 i18n、性能）。
- **只读审查**：不得修改 E:\app 下任何已跟踪的源码、样式、配置、文档。唯一可写目录：
  - `E:\app\docs\audit-2026-11-22\`（报告、findings、截图、脚本）
  - `E:\app\tmp\`（临时文件）
- **禁止审查范围（用户明确要求跳过）**：`/chat`、`/chat/ocean`、`/chat/sweetdream`、`/chat/aurora`、`/settings/ai`、`/api`，以及任何 AI/BYOK/模型下载/对话相关的代码与界面。遇到只记“已跳过”，不展开、不报告其中问题。
- 不报纯风格偏好、主观设计意见。它们归 P3 或直接不写。
- 每条结论三件套：**复现路径 + 代码位置 file:line + 证据（截图 / console 文本）**。规则不符额外要求引用“规则原文”。

## 1. 运行环境（已实测可用，照抄即可）

- 本地 Vite dev server 已运行：`http://127.0.0.1:5173`（**用 127.0.0.1，不要用 localhost**）。不要杀掉它；需要独立端口就 `npm.cmd run dev -- --port 51xx --strictPort`。
- 浏览器只有 Edge：`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`。
- playwright-core 已装在 `E:\app\node_modules`，配方（已验证）：

```js
import { chromium } from 'playwright-core';
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--no-proxy-server'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'commit' });
await page.waitForTimeout(4000);   // 必须等，networkidle / domcontentloaded 会超时
```

- 脚本放 `E:\app\docs\audit-2026-11-22\tools\`，用 `node "E:\app\docs\audit-2026-11-22\tools\xxx.mjs"` 运行（node 会向上找到 E:\app\node_modules）。
- **必须收集 console**：`page.on('console', ...)` + `page.on('pageerror', ...)`，把 error/warning 原文记进 evidence。
- 截图命名：`shots/<cluster>-<页面或游戏id>-<序号或步骤>.png`，例如 `chess-01-开局.png`、`site-404-01.png`。截图后用 Read 看一眼，确认不是白屏/加载页再当证据。
- 若某路由 4 秒后仍停在 “正在建立神经连接” 加载态：先等 8-10 秒；仍加载不完按“疑似卡死/性能”记录，并附 console。

## 2. 每个子智能体必须输出的文件

`E:\app\docs\audit-2026-11-22\findings-<cluster>.md`（cluster 用派单里指定的短名，如 `chess`、`site`）。

文件结构固定：

```md
# findings-<cluster>

## 覆盖清单
- 访问过的路由：/xxx（结论：正常 / 有问题）
- 实际玩过的游戏与回合数：compound-chess 完整 1 局（红方 23 手，含悔棋 1 次）；…
- 跳过：…
- 未能覆盖 / 存疑：…（写清为什么，例如“该分支需 60 秒实时战斗，未跑完”）

## 发现

### [CHESS-01] 一句话标题
- 级别：P1
- 类型：规则不符            <!-- 功能 bug / 规则不符 / 路由·404 / 交互 / 文案 i18n / 性能 -->
- 页面路由：/playground/games/compound-chess
- 复现步骤：1) … 2) … 3) …
- 预期：…
- 实际：…
- 代码位置：src/game/chess/rules.ts:210
- 证据：shots/chess-01-xxx.png ；console: `Uncaught TypeError: …`
- 置信度：已复现        <!-- 已复现 / 疑似（仅有代码证据，UI 未复现） -->
- 规则原文：`炮的吃子必须隔一个棋子……`（来源：src/sections/ChessRules.tsx:88）   <!-- 仅“规则不符”类必填 -->
```

同一根因只写一条，不要按文件重复计数。若同一问题在多个游戏出现（如共用 store 的存档丢失），在最短的那条里写“同一问题另见于 x/y”，由主报告合并。

## 3. 级别定义

- **P0**：崩溃、白屏、路由死链导致整页不可用、存档损坏、无法开始游戏、整局卡死不可继续。
- **P1**：功能或规则错误（胜负判定错、走法/计分与规则文档不符、非法操作未被拦截、资源结算错）、关键交互失效。
- **P2**：体验/边界问题（重开不重置、满盘/平局处理不当、移动端溢出、i18n 缺失、console 报错但不影响主流程）。
- **P3**：建议（可访问性、死代码、低风险优化）。

## 4. 玩法审查方法（游戏）

每个游戏都要做两件事，缺一不可：
1. **代码审查**：状态机 / 引擎 / 结算逻辑读完（引擎文件通常在 `src/game/<cluster>/`，UI 在 `src/sections/` 或 `src/pages/`）。
2. **真机操作**：在浏览器里真实点击/按键玩若干回合或整局，截图关键状态（开局、非法操作、终局）。

规则文本来源优先级：
1. 游戏内规则面板 / UI 文案（如 `src/sections/ChessRules.tsx`、`chessRulesModel.ts`、各游戏内 help/规则弹窗）
2. `docs/中毒等级价值对照表.md`（复合象棋新价值/中毒规则）
3. 页面描述（`src/pages/Playground.tsx` 的 desc 文案也是对外承诺，可核对是否名副其实）
4. **不要**把 `docs/神经小刀-规则设计.md` 当预期行为——它是“未实现的设计草案”。

必查的通用维度：胜负/平局判定、回合顺序、非法操作拦截、计分与资源结算、随机与可解性、边界（满盘、重开、悔棋/撤销、存档恢复）、界面文案与实际行为是否一致。

## 5. 静态基线（由 engineering 子智能体负责，其他人不用重复跑）

`npm.cmd run lint`、`npx.cmd tsc -b`、`npm.cmd run test:unit`（39 个用例应全通过）。已知 3 个 lint 错误里，`src/conversation/*` 的两个属 AI 范围，跳过。
