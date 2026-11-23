# 箱子 / 追逐 / 猫咪机 / 神经回响 修复 changelog（2026-11-22）

负责条目：**P0-2、P2-11、P2-12、P2-18、CHASE-03、CHASE-06、CM-01、BB-03**，外加 **P2-1** 三处（猫鼠标题拼接、大人国追逐日志、神经回响阵营/阶段名）。

独占文件：`src/sections/BoxDuel.tsx`、`src/pages/CatMouseGame.tsx`、`src/pages/CatMouseGame.css`、`src/sections/GiantCatch.tsx`、`src/sections/CatMachine.tsx`、`src/sections/NeuralEcho.tsx`、`tests/box-regression.test.mjs`。
未触碰：`src/lib/translations/**`、`Playground.tsx`、`src/pages/DataStatsPage.tsx`；英文文案均以组件内 `getLocale() === 'en'` 分支实现，未新增词典条目。

回归测试：`tests/box-regression.test.mjs`（`node:test` + `node:assert/strict`，与 `tests/unit.test.mjs` 同风格），**10/10 通过**；既有 `test:unit` 39/39 仍通过。

---

## 逐条记录

### P0-2 箱子拒绝后软锁（最高优先）
- **文件:行**：`src/sections/BoxDuel.tsx:371-391`（`continueOpening`）；守卫 `:186`、置位 `:204`。
- **改法**：`continueOpening` 入口先统一 `blockRef.current = false` 解除开箱拦截，再走终局/继续开箱；AI 分支在排程前重新上锁、超时回调内复位。人类参赛者分支此前不复位，拒绝出价/拒绝议价后 `blockRef` 永久为 `true`，`openCase` 守卫把后续点击全部静默吞掉；现在两条拒绝路径都能继续开箱至下一节点或保留箱子终局。复位先于 `setPhase('opening')` 与 AI 重新上锁，重复调用/竞态安全。
- **真机验证**：dev `http://127.0.0.1:5173`，Edge + playwright-core。
  - 路径①「拒绝出价 → 继续开箱」：开箱数 6 → 7，可点箱 18，未软锁。截图 `P0-2-box-reject-continue.png`。
  - 路径②「议价 → 拒绝议价 → 继续开箱」：开箱数 11 → 12，可点箱 13，未软锁。截图 `P0-2-box-reject-negotiate-continue.png`。
- **测试名**：`P0-2: continueOpening 在继续开箱前复位 blockRef（人类分支不再被永久拦截）`。
- **旧代码是否失败**：**是**。旧 `continueOpening` 函数体内无任何 `blockRef.current = false`（复位只存在于 AI 超时回调里），断言「复位早于回到 opening 阶段」在旧源码上失败。

### P2-18 议价弹窗 $0（陈旧闭包）
- **文件:行**：`src/sections/BoxDuel.tsx:277-299`；决策弹窗入口 `:271`；旧 state `:52`。
- **改法**：`showNegotiate(baseOffer: number)` / `submitNegotiate(baseOffer: number)` 改为把当前出价作为参数传入；提示 `当前出价: $<真实出价>`、下限校验 `val < baseOffer`、取消议价回决策弹窗 `proceedToDecision(baseOffer)` 全部使用最新出价。不再读取渲染闭包里的旧 `offer`；`offer` state 读取端解除构（`const [, setOffer] = useState(0)`），写入点保留。
- **真机验证**：议价弹窗提示「当前出价: $60,000」（真实出价，非 $0）；填入低于出价的 59,900 提交被拦截、弹窗不关闭；提交 61,000 后正常进入资本家决策弹窗。截图 `P2-18-box-negotiate-hint.png`。
- **测试名**：`P2-18: 议价弹窗使用传入的真实出价，不再读渲染闭包里的陈旧 offer`。
- **旧代码是否失败**：**是**。旧代码下限判断为 `val < offer`、提示取闭包 `offer`；断言「不得引用旧闭包 offer 做下限判断」「`fmt(baseOffer)` 提示」在旧源码上失败。

### BB-03 无效栅格类
- **文件:行**：`src/sections/BoxDuel.tsx:580`。
- **改法**：`sm:grid-cols-13`（Tailwind 默认栅格不存在 13 列）改为任意值写法 `sm:grid-cols-[repeat(13,minmax(0,1fr))]`。未改 `tailwind.config.cjs`（不在所有权内）。
- **真机验证**：1440 宽视口下 computed `grid-template-columns` 拆出 **13 列**；底排 14–26 共 13 个箱子排成一行。截图 `BB-03-box-grid-13.png`。
- **测试名**：`BB-03: 箱子网格宽屏使用有效 13 列写法，不再出现 Tailwind 无效类`。
- **旧代码是否失败**：**是**。旧类名 `sm:grid-cols-13` 存在，断言「不存在该无效类」在旧源码上失败。

### P2-11 猫鼠方向键被图例遮挡
- **文件:行**：`src/pages/CatMouseGame.css:99`（及移动覆盖 `:186`）；`src/pages/CatMouseGame.tsx:237-256`（图例与控件条顺序）。
- **改法**：`.cm-board-legend` 从绝对定位浮层（`left/bottom` 压在控件条上）改为棋盘下方的流式布局（`flex-wrap + justify-center + margin-top`）；TSX 内把图例块移到方向键组上方，保证控件条不再被覆盖。
- **真机验证**：真实坐标（`page.mouse.click(x,y)`，非 DOM `.click()`）点击：图例矩形 bottom=758.8，↑/← 键 top=771.8，无重叠（`legendCoversUp=false`、`legendCoversLeft=false`）；↑×1 目标 `(0.0, 0.5)`、↑×2 `(0.0, 1.0)`、← 后 `(-0.4, 0.9)`，点击均生效。截图 `P2-11-cm-legend-no-overlap.png`。
- **测试名**：（CSS/布局改动，无独立源码断言；几何与点击结果由真机脚本 `fix-cm-verify.mjs` 覆盖）。
- **旧代码是否失败**：旧实现即审计记录的 `legendCoversUp=true` 重叠局面，真机几何复现即可对照。

### P2-12 大人国鼠方被围无跳过
- **文件:行**：`src/sections/GiantCatch.tsx:427-443`（`mouseTrapped`、`skipMouseTurn`）；状态文案 `:452-455`；按钮 `:537-539`；AI 侧兜底 `:413-418`。
- **判定与改法**：按判定标准**应当改**——玩家操控喵呜且自己被围时没有任何出口，而 AI 侧已有「被围住只能原地」兜底，人类侧不对称。新增：当玩家=鼠、自己回合、`mouseMoveOptions` 为空时，状态文案给出可见提示，并渲染「停留本回合（跳过）」按钮；点击后写一条系统日志并把回合 +1 推进。语义与 AI 兜底对齐，**未新造任何胜负规则**（不改判负/判胜、不改被抓/存活判定）。
- **真机验证**：被围局面**未在真机自然构造**：9×9 棋盘 + 7 个杂物格，全围需要四周邻格全被杂物/巨人/边界封死，自然对局几乎不可能出现（与审计「疑似/建议构造」一致）。兜底接线与条件由源码级回归断言覆盖；正常回合（有合法走法）下按钮不出现、流程不受影响。
- **测试名**：`P2-12: 玩家操控喵呜被围时有可见提示与停留跳过入口（不改胜负规则）`。
- **旧代码是否失败**：**是**。旧源码无 `mouseTrapped` / `skipMouseTurn` 与跳过按钮，断言在旧源码上失败。

### CHASE-03 `&amp;` 字面量
- **文件:行**：`src/sections/GiantCatch.tsx:461`。
- **改法**：`L("GIANT &amp; TINY · 停车场 · 石灰格子")` 改为真实 `&`（`L()` 传递字符串不会二次解码，实体原样渲染成 `&AMP;`）。
- **真机验证**：EN 下页头渲染 `GIANT & TINY · CAR PARK · CHALK GRID`，无 `&amp;` 残留。截图 `P2-1-giant-en-locale.png`。
- **测试名**：`CHASE-03: 大人国页头 kicker 使用真实 &，不再渲染 &amp; 字面量`。
- **旧代码是否失败**：**是**。旧源码含 `&amp;`，断言「不出现 `&amp;`」在旧源码上失败。

### CHASE-06 神经回响重开确认（后半局漏确认）
- **文件:行**：`src/sections/NeuralEcho.tsx:254`。
- **改法**：确认条件由 `turnIndex > 0 && turnIndex < 32` 改为 `turnIndex > 0`——只要局内有进度就弹确认，前后半局一致，不再存在后半局点重新开始直接清空的分叉。
- **真机验证**：完成 1 次生长（回合 01）后点重新开始，`window.confirm` 被调用 1 次，文案「重新开始神经回响？…」。截图 `CHASE-06-echo-restart-confirm.png`。
  - 说明：≥32 轮的后半局局面未在真机走到（32 轮生长逐次点击耗时过长且易抖动）；统一后的条件由源码级回归断言「不再含 `turnIndex < 32`」覆盖，早期轮次弹窗已真机复跑。
- **测试名**：`CHASE-06: 神经回响只要局内有进度就弹重开确认，后半局不再跳过确认`。
- **旧代码是否失败**：**是**。旧源码条件含 `turnIndex < 32`，断言「不含该上限」在旧源码上失败。

### CM-01 零食暗格价格
- **文件:行**：`src/sections/CatMachine.tsx:140-141`。
- **改法**：价格公式 `Math.max(1, 4 - treatDrawerLevel)`（Lv1=3 / Lv2=2 / Lv3+=1）改为固定 `extraMovePrice = 2`，与 `catMachineModel.ts:265` 文案「购买额外猫爪只需 2 鱼干」一致；`treatDrawerLevel` 未用变量一并移除。文案文件 `catMachineModel.ts` 不在本次所有权内，**未改文案、也无需改文案**——代码已向文案对齐。
- **真机验证**：清存档开局鱼干 4 → 购买额外猫爪后 **2**，扣减 **2 鱼干**；按钮文案「2 鱼干 · 每班一次」，购买后变「本班已加餐 / 下班再来」。截图 `CM-01-catmachine-paw-price.png`。
- **测试名**：`CM-01: 额外猫爪价格固定为文案承诺的 2 鱼干`。
- **旧代码是否失败**：**是**。旧源码含 `4 - treatDrawerLevel` / `treatDrawerLevel`，断言在旧源码上失败。

### P2-1（12）猫鼠标题拼接空格
- **文件:行**：`src/pages/CatMouseGame.tsx:478`（标题）、`:490`（标语）；locale 判断 `:259`。
- **改法**：EN 下两段 `L()` 渲染结果之间补一个半角空格，中文下不补（`{_en ? ' ' : ''}`）；未往词典加条目。
- **真机验证**：EN 下标题 `Cat & Mouse Vanish`（不再 `Cat & MouseVanish`）；标语 `…is truth or bait?`（不再 `truth orbait?`）。截图 `P2-1-catmouse-en-title.png`。
- **测试名**：`P2-1(12): 猫鼠标题两段之间 EN 下补空格，中文下不补`。
- **旧代码是否失败**：**是**。旧源码无条件空格插入，断言两处存在 locale 条件空格在旧源码上失败。

### P2-1（11）大人国追逐日志按 locale 生成
- **文件:行**：`src/sections/GiantCatch.tsx:139`（`logIsEn`）；开局日志 `:116-123`；巨人移动日志 `:271-279`；鼠方移动日志 `:293-306`；AI 被围日志 `:417`。
- **改法**：日志在**写入时**按当前 locale 生成中英句子（`logIsEn() = getLocale() === 'en'`），不再依赖渲染层 `L()` 对整句中文做词典回退；中文下仍输出原中文句子。
- **真机验证**：EN 下首条系统日志为英文 `Manman holds her fingertip over the lot: "Let's play catch-you!…"`，无中文残留。截图 `P2-1-giant-en-locale.png`；移动日志分支由源码断言覆盖。
- **测试名**：`P2-1(11): 大人国日志在写入时按 locale 生成中英句子`。
- **旧代码是否失败**：**是**。旧源码无 `logIsEn` 与英文日志串，断言在旧源码上失败。

### P2-1（10）神经回响阵营 / 阶段 / 行动提示英文
- **文件:行**：`src/sections/NeuralEcho.tsx:40-41`（阵营名 ZH/EN 表）、`:53-56`（阶段名 + 阶段注 EN）、`:92-93`（`playerName`）、`:293`（阵营标签）、`:298`（行动提示）、`:301-303`（阶段轨/规则阶段名）、`:326`（生长点 aria-label）、`:268-272`（结算胜方英文）。
- **改法**：EN 下阵营 `Cyan A / Violet B`，阶段 `Sprout / Expand / Converge / Final`，行动提示 `Cyan A to move`，胜方 `Draw / Cyan A wins / Violet B wins`；中文分支保持原中文。未新增词典条目。
- **真机验证**：EN 下记分板 `Cyan A / Violet B`、阶段轨 `Sprout · Expand · Converge · Final`、行动提示 `Cyan A to move`，无中英混排。截图 `P2-1-neural-echo-en-locale.png`。
- **测试名**：`P2-1(10): 神经回响阵营名 / 阶段名 / 行动提示在 EN 下走英文分支`。
- **旧代码是否失败**：**是**。旧源码无 `PLAYER_NAME_EN` / `nameEn` / `to move` 分支，断言在旧源码上失败。

---

## 未决 / 边界说明
1. **P2-12 被围局面真机未复现**：9×9 + 7 杂物格下全围无法自然构造；兜底逻辑与 AI 侧同语义，由回归断言覆盖。如需真机演示，需用专用脚本直接注入被围棋盘状态。
2. **CHASE-06 后半局（≥32）真机未走到**：早期轮次确认弹窗已真机验证；统一条件由源码断言覆盖。
3. **猫咪机文案未改**：`catMachineModel.ts` 不在所有权内；代码价格已对齐文案的 2 鱼干，不存在文案与代码不一致的遗留。
4. 按要求未执行 `npm run build` / `npm run lint` / `npx tsc -b`，未 `git commit` / `git stash`，未改动他人未提交改动。

## 截图清单（`docs/audit-2026-11-22/after-fix/`）
| 文件 | 对应条目 |
| --- | --- |
| `P0-2-box-reject-continue.png` | P0-2 拒绝出价 → 继续开箱 |
| `P0-2-box-reject-negotiate-continue.png` | P0-2 拒绝议价 → 继续开箱 |
| `P2-18-box-negotiate-hint.png` | P2-18 议价弹窗真实出价 |
| `BB-03-box-grid-13.png` | BB-03 宽屏 13 列 |
| `P2-11-cm-legend-no-overlap.png` | P2-11 图例不遮挡方向键 |
| `CM-01-catmachine-paw-price.png` | CM-01 额外猫爪扣 2 鱼干 |
| `CHASE-06-echo-restart-confirm.png` | CHASE-06 重开确认弹窗 |
| `P2-1-catmouse-en-title.png` | P2-1(12) 猫鼠 EN 标题空格 |
| `P2-1-giant-en-locale.png` | P2-1(11)/CHASE-03 大人国 EN 日志与 kicker |
| `P2-1-neural-echo-en-locale.png` | P2-1(10) 神经回响 EN 阵营/阶段/提示 |
