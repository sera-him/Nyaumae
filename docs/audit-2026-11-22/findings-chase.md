# findings-chase

集群：chase（猫鼠迷踪 cat-mouse / 大人国抓小人 giant-catch / 神经回响 neural-echo）
审查基准：本地 dev server `http://127.0.0.1:5173`（git HEAD 2026-11-18），Edge + playwright-core，headless 1440×900。
跳过范围：`/chat`、`/chat/ocean`、`/chat/sweetdream`、`/chat/aurora`、`/settings/ai`、`/api` 及一切 AI/BYOK/对话功能，未展开。

## 覆盖清单

### 访问过的路由
- `/cat-mouse`（旧路由重定向）→ 301/Navigate 到 `/playground/games/cat-mouse`：**正常**（probe 后 `page.url()` 已落在 games/cat-mouse）。
- `/playground/games/cat-mouse`：**正常**，开局/对局/终局/复盘均可渲染。
- `/playground/games/giant-catch`：**正常**。
- `/playground/games/neural-echo`：**正常**。

### 实际玩过的游戏与回合数
- **cat-mouse（猫方，快速局 20 回合）**：完整打完 20 回合到终局，终局距离 20.0 > 3，判老鼠逃脱；第 1 回合使用 1 次真实气味；复盘滑块可回看首回合推断点/误差/偏移。截图 `cm-01-turn1.png`、`cm-10-终局.png`、`cm-11-复盘首回合.png`。
- **cat-mouse（鼠方）**：第 1 回合宣布疾跑（上限 1→2）、走位、放置偏置诱饵；进入第 2 回合后疾跑按钮呈禁用“冷却中或已耗尽”，**不可连续使用规则生效**。截图 `cm-21-鼠方诱饵后.png`。
- **giant-catch（鼠方/喵呜，快速局 16 回合）**：完整打完 16 回合，“你撑到了最后！”；3 次冲刺全部用尽；回合流为鼠奇、小满偶。截图 `giant-01-开局.png`、`giant-10-终局.png`。
- **giant-catch（小满阵营，标准局）**：玩到第 11 回合，AI 喵呜正常走位，未出现捕获终局。截图 `giant-30-小满阵营.png`。
- **giant-catch 刷新验证**：对局中 reload 页面，状态重置为第 1 / 24 回合、记录清空，与 sessionNote“当前局仅在本页保留”一致。截图 `giant-20-刷新后.png`。
- **neural-echo**：连续生长 36 手至第 19 轮；观察到回声在 UI 第 9 轮由 1 补充到 2（上限 2）；双方有效生长点最高均为 16，未突破上限；点击对方种子枝梢被拦截（无子枝预览、提示不变）。截图 `echo-01-开局.png`、`echo-02-规则面板.png`、`echo-10-第17轮后.png`。

### 跳过
- AI 助手 / 对话 / BYOK / 模型下载相关页面与代码（按用户要求）。

### 未能覆盖 / 存疑
- cat-mouse **捕获终局**（移动后距离 ≤1 立即捕获）未在真机复现；仅代码路径核对。
- giant-catch **被温柔抓住** 的小满胜方终局未复现（AI 喵呜规避到第 11 回合仍未被抓）。
- neural-echo **完整 32 轮终局与平局**未打完；计分公式与平局判定仅做代码核对。
- 三游戏英文 locale 内文案未逐串核对（仅抽样，见 CHASE-05、CHASE-07、CHASE-08）。
- 移动端窄屏（≤680px）布局未逐项实测。

### console 汇总
三游戏页面与对局过程中未出现 error / pageerror；唯一重复出现的 warning 为全局资源 `optimized/hero-bg-1280.avif` preload 未使用（站点级，非本三游戏引入，不计入本集群 findings）。

---

## 发现

### [CHASE-01] 猫鼠迷踪：图例浮层完全盖住“向上”方向键、部分盖住“向左”方向键，坐标点击被拦截
- 级别：P2
- 类型：交互
- 页面路由：`/playground/games/cat-mouse`
- 复现步骤：
  1. 打开 `/playground/games/cat-mouse`，选快速局开始追逐。
  2. 观察棋盘下方目标控制条（↑ ← → ↓ 重置）。
  3. 量测几何：图例 `.cm-board-legend` 覆盖矩形 x=239, y=741.8, w=150, h=31.5；↑ 按钮 x=322, y=730.3, 44×44；← 按钮 x=376, y=730.3, 44×44。图例与 ↑ 完全重叠、与 ← 局部重叠（`legendCoversUp=true, legendCoversLeft=true`）。
  4. 真实鼠标点击 ↑ 落点命中图例 `<span>`，按钮 onClick 不触发（Playwright 普通 click 30s 超时；DOM 直接 `.click()` 才可触发）。
- 预期：方向键按钮不被任何浮层遮挡，鼠标可直接点击。
- 实际：↑ 键被图例“可能位置”一栏整体压住，← 键左半被压；玩家只能改用棋盘 SVG 点击或键盘方向键操作，方向键控件半失效。
- 代码位置：`src/pages/CatMouseGame.css:99-100`（`.cm-board-legend` 绝对定位 `left:35px; bottom:33px`）；控件组 `src/pages/CatMouseGame.tsx:236-244`（复用 `.cm-replay` 类的方向键组，处于棋盘下方正常流内）。
- 证据：`shots/cm-02-方向键被图例遮挡.png`；几何测量见 `tools/chase-overlap.mjs` 输出（legendCoversUp/Left 均 true）；调试记录 `tools/chase-debug.mjs`。
- 置信度：已复现
- 备注：根因是图例绝对定位下沉到了下方控件条所在的纵向带；建议把图例收进棋盘区域内，或给控件条让出底部空间。

### [CHASE-02] 大人国抓小人：鼠方被围住、无合法走法时没有“停留/跳过”兜底，人类玩家可能卡死在自己回合
- 级别：P2
- 类型：功能 bug
- 页面路由：`/playground/games/giant-catch`
- 复现步骤（代码路径 + 条件推断）：
  1. 以喵呜阵营游玩。`handleCellClick` 在鼠方回合只从 `mouseMoveOptions` 里找目标格，找不到就原样返回当前状态（`src/sections/GiantCatch.tsx:376-380`）。
  2. 界面上的让位按钮只有两种场景出现：玩家操控小满、AI 喵呜回合（`!playerIsMouse && !pendingGiantTurn`，“让喵呜先跑”，tsx:495）；玩家操控喵呜、小满待行动回合（`playerIsMouse && pendingGiantTurn`，“让小满伸手指”，tsx:497-499）；**玩家操控喵呜且自己被围、无走法时没有任何跳过/停留按钮**。
  3. 对照 AI 喵呜路径：`passTurn` 里对 `aiMouseMove` 返回 null 的情况有“被围住了，只能停在原地”的兜底（tsx:397-401），但该兜底只服务 AI 阵营，人类鼠方走不到。
- 预期：鼠方无合法走法时应有明确提示与跳过回合路径，或规则上定义原地停留，不能停在“你的回合：跑！”且无可点格、无按钮的状态。
- 实际：一旦喵呜被障碍（7 个杂物格）+ 小满指尖堵在角落导致零可选格，人类玩家无法推进回合；代码未覆盖该分支。
- 代码位置：`src/sections/GiantCatch.tsx:372-388`（点击处理无兜底）、`src/sections/GiantCatch.tsx:494-499`（按钮只覆盖 AI 鼠回合 / 小满回合）、`src/sections/GiantCatch.tsx:397-401`（仅 AI 有被围兜底）。
- 证据：代码证据；真机未复现到全围局面（9×9 棋盘杂物分布下达成条件较苛刻）。
- 置信度：疑似（仅有代码证据，UI 未复现）

### [CHASE-03] 大人国抓小人：页头 kicker 把 HTML 实体 `&amp;` 当普通字符串直接显示成字面量
- 级别：P3
- 类型：文案 i18n
- 页面路由：`/playground/games/giant-catch`
- 复现步骤：打开页面，查看标题下方 kicker 行。
- 预期：显示 `GIANT & TINY · 停车场 · 石灰格子`。
- 实际：可见文本为字面量 `GIANT &AMP; TINY · 停车场 · 石灰格子`（`&AMP;` 未被解码）。原因是字符串经 `L(...)` 包裹后作为 JS 字符串传入，JSX 不会对字符串内的 HTML 实体二次解码。
- 代码位置：`src/sections/GiantCatch.tsx:424`：`{L("GIANT &amp; TINY · 停车场 · 石灰格子")}`。
- 证据：`shots/giant-01-开局.png`、`shots/giant-30-小满阵营.png`；EN locale 抽样同样显示 `GIANT &AMP; TINY`（`tools/chase-locale.mjs` 输出）。
- 置信度：已复现
- 规则原文：不适用（文案展示问题）。

### [CHASE-04] 猫鼠迷踪：开局回合赋值写成恒等三元式，属无效死代码
- 级别：P3
- 类型：建议
- 页面路由：`/playground/games/cat-mouse`
- 复现步骤：阅读 `startGame`。
- 预期：`setTurn(1)` 即可。
- 实际：`setTurn(role === 'cat' ? 1 : 1)` 两个分支同为 1，三元式无意义；不影响行为。
- 代码位置：`src/pages/CatMouseGame.tsx:313`。
- 证据：代码证据。
- 置信度：已复现（代码确认）

### [CHASE-05] 大人国抓小人：追逐记录文案硬编码中文，英文 locale 下日志仍显示中文
- 级别：P3
- 类型：文案 i18n
- 页面路由：`/playground/games/giant-catch`
- 复现步骤：切到 EN locale 后查看“追逐记录”列表。
- 预期：日志随语言切换。
- 实际：`appendLog` 写入的是中文模板串（如“喵呜跑到了 A1。”“小满的指尖落在 ……”），渲染时再套一层 `L(entry.text)`；词条表里没有对应英文，EN 下整句回退中文。
- 代码位置：`src/sections/GiantCatch.tsx:288、265-266、116-117`（日志文案）；渲染 `src/sections/GiantCatch.tsx:539`（`{L(entry.text)}`）。
- 证据：代码证据；EN 抽样见 `tools/chase-locale.mjs`。
- 置信度：疑似（代码确认硬编码，EN 完整展示未逐句核对）

### [CHASE-06] 神经回响：后半局点“重新开始”跳过确认弹窗，与前半局行为不一致
- 级别：P3
- 类型：交互
- 页面路由：`/playground/games/neural-echo`
- 复现步骤：
  1. 前半局（`turnIndex` 1–31）点重置，会弹 `confirmAction` 确认“重新开始神经回响？”。
  2. 后半局（`turnIndex ≥ 32`）点重置，同一函数直接清空，不再确认。
- 预期：同一按钮的确认规则前后一致；要么都确认，要么都不确认。
- 实际：确认弹窗的条件写成 `turnIndex > 0 && turnIndex < 32`，第 17 轮起重置无二次确认，可能误清整局枝条/回声/得分。
- 代码位置：`src/sections/NeuralEcho.tsx:249-253`。
- 证据：代码证据。
- 置信度：已复现（代码确认）

### [CHASE-07] 神经回响：英文 locale 下阵营名与阶段名未翻译，面板中英混杂
- 级别：P3
- 类型：文案 i18n
- 页面路由：`/playground/games/neural-echo`
- 复现步骤：切 EN locale 查看记分牌与阶段条。
- 预期：阵营名、阶段名、行动提示均有英文。
- 实际：记分牌仍显示“青枝 A / 紫枝 B”，阶段条仍为“萌生 / 扩张 / 收束 / 决胜”，行动提示“青枝 A 行动”中英混排；仅骨架文案（Neural Echo、growth points、Echo、ROUND）被译出。
- 代码位置：阵营名 `src/sections/NeuralEcho.tsx:39`（`PLAYER_NAME` 硬编码中文）；阶段名 `src/sections/NeuralEcho.tsx:51-56`（`phaseFor` 返回中文 name/note）；行动提示 `src/sections/NeuralEcho.tsx:290`。
- 证据：EN 抽样 `tools/chase-locale.mjs` 输出：`青枝 A 48 1 / 16 growth points · 1 Echo`、阶段条 `萌生 01–04 …`。
- 置信度：已复现（抽样确认）

### [CHASE-08] 猫鼠迷踪：英文 locale 下两段式标题/ hero 文案拼接缺空格
- 级别：P3
- 类型：文案 i18n
- 页面路由：`/playground/games/cat-mouse`
- 复现步骤：切 EN locale 查看页头与主标语。
- 预期：标题 `Cat & Mouse Vanish`，标语 `…is truth or bait?`。
- 实际：标题渲染为 `Cat & MouseVanish`（两段译文间无空格）；主标语渲染为 `truth orbait?`（“or”与“bait”粘连）。原因是中文两行/两词结构被拆成两个 `L()` 片段相邻拼接，英文词间空格丢失。
- 代码位置：页头 `src/pages/CatMouseGame.tsx:476`（`{L("猫鼠")}<span>{L("迷踪")}</span>`）；主标语 `src/pages/CatMouseGame.tsx:488`（`{L("是真相还是")}<span>{L("诱饵？")}</span>`）。
- 证据：EN 抽样 `tools/chase-locale.mjs` 输出：`Cat & MouseVanish`、`truth orbait?`。
- 置信度：已复现（抽样确认）

---

## 规则符合性核对记录（未发现不符的条目）

### cat-mouse（规则来源：面板 `src/pages/CatMouseGame.tsx:623-628`；页面承诺 `src/pages/Playground.tsx:127`）
| 承诺/规则 | 代码核对 | 真机 | 结论 |
| --- | --- | --- | --- |
| 回合制 | 状态机 `setup / mouse-move / bait / cat-move / ended`（tsx:12） | 逐回合推进正常 | 符合 |
| 猫鼠同速 | `MOUSE_MOVE=1`、`CAT_MOVE=1`（tsx:43,56） | — | 符合 |
| 猫看不见老鼠、只看得见诱饵 | 鼠方仅在 `role==='mouse' / ended / 复盘` 时显形（tsx:159）；猫方距离栏显示“未知”（tsx:526）；公开记录只存距离/误差（tsx:609） | 猫方视角未见老鼠坐标 | 符合 |
| 诱饵半径 4 | `BAIT_RADIUS=4`，放置超距拦截（tsx:58,356） | 偏置诱饵放置成功 | 符合 |
| 真实气味有限次 | 快速/标准/长局 2/3/4 次（tsx:37-39）；用尽后按钮禁用 | 用 1 次后圆点递减 | 符合 |
| 气味不可连续 | 守卫 `turn - lastScent <= 1`（tsx:401）；AI 同条件（tsx:425） | — | 符合 |
| 疾跑上限 2、不可连续 | `SPRINT_MOVE=2`；`sprintAvailable = sprints>0 && turn-lastSprint>1`（tsx:44,467）；AI 同（tsx:290） | 第 1 回合疾跑后，第 2 回合按钮禁用 | 符合 |
| 复盘回看每回合推断 | `Frame` 存 cat/mouse/bait/catAim/belief/distance（tsx:23-34）；复盘滑块与详情（tsx:529-559） | 首回合复盘显示推断点 (15.2, 2.3)、误差 2.9、偏移 1.9 | 符合 |
| 终局按最后距离、阈值 3 | `ENDGAME_CAPTURE=3`（tsx:63）；`catWin = captured || distance<=3`（tsx:374） | 终局 20.0 > 3 判老鼠逃脱 | 符合 |
| 世界不收缩 | 无任何边界收缩逻辑；边界仅 `clamp ±18`（tsx:64） | — | 符合 |
| 人机对战（另一方电脑控制） | 鼠方 AI `aiMouseMove/aiBait`（tsx:83-106）；猫方 AI 走法（tsx:429） | 双方 AI 均正常 | 符合 |
| 捕获即终局 | 移动后距离 ≤ `CAPTURE_RADIUS=1` 立即结束（tsx:371,61） | 未复现该终局，代码路径正确 | 存疑（未真机复现） |

### giant-catch（规则来源：面板 `src/sections/GiantCatch.tsx:440-443`；页面承诺 `src/pages/Playground.tsx:133`）
| 承诺/规则 | 代码核对 | 真机 | 结论 |
| --- | --- | --- | --- |
| 9×9 停车场石灰格 | `GRID=9`（tsx:38）；障碍 7 格（tsx:46-59） | 棋盘渲染正常 | 符合 |
| 非对称追逐、双阵营可玩 | `role: mouse/giant`，两套走法与 AI（tsx:15,135-164,189-229） | 双方阵营均进入对局 | 符合 |
| 喵呜每回合 1 格正交；3 次冲刺直线 2 格、中途格须可走 | `mouseMoveOptions` 正交 1 格；冲刺 2 格且中途/终点过滤障碍与指尖（tsx:135-149）；`MOUSE_DASHES=3`（tsx:41） | 16 回合后冲刺余量 0，冲刺有“（冲刺！）”记录 | 符合 |
| 小满每两回合伸一次手指 | `giantActsOn = turn%2===0`（tsx:43）；偶数回合行动 | 日志鼠/小满交替，回合流正确 | 符合 |
| 小满移动 1 格或直线 2 格，指尖经过中途格碰到即抓 | `giantMoveOptions` 1/2 格（tsx:152-164）；捕获判定 `option.path.some(same mouse)`（tsx:259） | 未复现捕获，代码路径正确 | 存疑（未真机复现） |
| 温柔抓捕 / 撑过限定回合获胜 | 捕获 `outcome=caught`；回合耗尽 `outcome=survived`（tsx:268-277） | 鼠方撑满 16 回合判胜 | 符合 |
| 当前局仅本页保留 | 状态纯 `useState`，无持久化（tsx:345） | reload 后重置为第 1/24 回合 | 符合 |

### neural-echo（规则来源：面板 `src/sections/NeuralEcho.tsx:299`；页面承诺 `src/pages/Playground.tsx:112`）
| 承诺/规则 | 代码核对 | 真机 | 结论 |
| --- | --- | --- | --- |
| 点击己方生长点生成三根计分子枝 | 候选枝 3 个偏移 `[-34,0,34]`（tsx:116-119）；确认时 push 3 根（tsx:222-235） | 每手生成三枝 | 符合 |
| 端点距对手枝条不足 6px 剪去该枝及后代 | `distanceToSegment < 6`（tsx:212）；`descendantsOf` 整枝移除（tsx:74-87,215-219）；萌生轮次不剪（tsx:211） | 代码核对；真机未见剪枝触发场面 | 符合（代码） |
| 每人最多 16 个有效生长点 | 容量 `16-(activeCounts-1)` 限制可选与保留（tsx:163-164,178） | 实测双方最高 16/16，无突破 | 符合 |
| 回声第 9/17/25 轮补充、最多存 2 次 | 补充点 `nextTurn ∈ [16,32,48]`，对应 UI 第 9/17/25 轮；`Math.min(2,…)` 上限（tsx:241） | 第 9 轮回声 1→2，之后保持 2 | 符合 |
| 复刻对手最近保留节奏 | 回声偏移按 `lastPattern[opponent]` 调整（tsx:116,169）；消耗 1 次库存（tsx:240） | 代码核对 | 符合（代码） |
| 双人回合、先后手公平 | Thue-Morse 奇偶分配先手（tsx:41-49）；回合序列实测 A B B A … | 前 6 手顺序 A/B/B/A/B/A 正确 | 符合 |
| 第 17 轮起最多保留一根新枝 | 阶段 `maxTips`：≤16 为 2，17–24 与决胜为 1（tsx:51-56） | 代码核对 | 符合（代码） |
| 终局条件与平局 | `finished = turnIndex>=64`（32 轮×2）；平局 `scores.A===scores.B`（tsx:100,264） | 未打完终局，代码路径正确 | 存疑（未真机复现） |
| 非法点选拦截 | 非己方/非 active 枝梢 `selectTip` 直接 return（tsx:162）；邻近吸附同样过滤 owner/active（tsx:150-151） | 点对方种子枝梢无预览、提示不变 | 符合 |
| 重开重置 | `reset` 清枝条/回合/回声/节奏（tsx:249-262） | 代码核对（弹窗不一致见 CHASE-06） | 符合（除 CHASE-06） |

## 级别统计

| 游戏 | P0 | P1 | P2 | P3 | 合计 |
| --- | --- | --- | --- | --- | --- |
| cat-mouse 猫鼠迷踪 | 0 | 0 | 1（CHASE-01） | 2（CHASE-04、CHASE-08） | 3 |
| giant-catch 大人国抓小人 | 0 | 0 | 1（CHASE-02） | 2（CHASE-03、CHASE-05） | 3 |
| neural-echo 神经回响 | 0 | 0 | 0 | 2（CHASE-06、CHASE-07） | 2 |
| **合计** | **0** | **0** | **2** | **6** | **8** |

## 最严重的 3 条
1. **CHASE-01（P2）**：猫鼠迷踪图例浮层盖住方向键 ↑（并部分盖 ←），方向键控件半失效，真实鼠标点击被图例拦截。
2. **CHASE-02（P2）**：大人国抓小人鼠方被围无走法时无跳过兜底，人类玩家可能卡死在自己回合（疑似，代码证据充分，真机未复现全围局面）。
3. **CHASE-03（P3）**：大人国抓小人页头 kicker 字面量显示 `GIANT &AMP; TINY`，HTML 实体未解码（中英 locale 均可见）。

## 未覆盖项汇总
- cat-mouse 距离 ≤1 捕获终局；giant-catch 小满捕获胜方终局；neural-echo 32 轮完整终局与平局。
- 三游戏英文 locale 全部词条完整性；移动端窄屏布局；重开/刷新后各资源重置的逐项比对（giant-catch 刷新已验，cat-mouse/neural-echo 刷新未单独测）。
