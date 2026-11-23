# findings-eng

> 集群：`eng`（工程质量与站点级健康度静态基线）
> 审查日期：2026-11-22 ｜ 环境：Vite 7 / Node v22.23.2 / Edge headless，dev server `http://127.0.0.1:5173`
> 红线遵守：未修改任何已跟踪源码/配置/文档；未跑 `npm run build`；未触碰、未提交、未 stash 工作区中已有的 AI 相关改动。

## 覆盖清单

### 三条基线命令（真实输出已存档）

| 命令 | 退出码 | 结论 | 存档 |
| --- | --- | --- | --- |
| `npm.cmd run lint` | 1（失败） | 3 个 error：非 AI 范围 1 条（ENG-04）；AI 范围 2 条按要求跳过 | `tools/baseline-lint.txt` |
| `npx.cmd tsc -b` | 0（通过） | 0 条诊断，无 file:line 错误；未生成 `*.tsbuildinfo` 产物（tsconfig 未开启增量产物），工作区无需清理 | `tools/baseline-tsc.txt` |
| `npm.cmd run test:unit` | 0（通过） | 39/39 用例通过，0 失败 | `tools/baseline-test-unit.txt` |

- lint 跳过的 AI 范围错误（**不计入本报告条数**）：
  - `src/conversation/charlstmRuntime.ts:388:7` prefer-const（AI）
  - `src/conversation/nyauGptRuntime.ts:469:7` prefer-const（AI）

### 浏览器巡检路由（同一浏览器上下文，每页等待 5 秒，采集 console error/warning + pageerror）

| # | 路由 | 结论 |
| --- | --- | --- |
| 1 | `/`（首页） | 正常，0 error / 0 warning |
| 2 | `/world/settings` | 渲染正常，1 warning（preload unused，ENG-03） |
| 3 | `/characters` | 渲染正常，1 warning；标题重复（ENG-08） |
| 4 | `/characters/high-school-student`（合法角色 id） | 渲染正常，1 warning |
| 5 | `/stories` | 正常，0 error / 0 warning |
| 6 | `/stories/mia-world/chapters/1`（合法 storyId 第 1 章） | 渲染正常，1 warning |
| 7 | `/miia/world` | 渲染正常，1 warning |
| 8 | `/math/fsiii` | 渲染正常，1 warning |
| 9 | `/codex` | 渲染正常，1 warning；标题重复（ENG-08） |
| 10 | `/nctb` | 渲染正常，1 warning |
| 11 | `/analytics` | 渲染正常，1 warning |
| 12 | `/okcomputer` | **页面渲染正常，但被元数据层误判为 404**（ENG-01） |
| 13 | `/other` | 渲染正常，1 warning |
| 14 | `/playground/games` | 渲染正常，1 warning |
| 15 | `/playground/scratch` | 渲染正常，1 warning |
| 16 | `/playground/rules` | **列表渲染正常，但被元数据层误判为 404**（ENG-02） |
| 17 | `/playground/games/cat-machine` | 渲染正常，1 warning |
| 18 | `/playground/games/city-builder` | 渲染正常，1 warning |
| 19 | `/playground/games/stellar` | 渲染正常，1 warning |
| 20 | `/playground/games/compound-chess` | 渲染正常，1 warning |
| 21 | `/playground/games/box-battle` | 渲染正常，1 warning |
| 22 | `/playground/games/super-24` | 渲染正常，1 warning |
| 23 | `/playground/games/skill-tic-tac-toe` | 渲染正常，1 warning |
| 24 | `/playground/games/hell-maze-vi` | 渲染正常，1 warning |
| 25 | `/playground/games/cunning-rabbit` | 渲染正常，1 warning |
| 26 | `/playground/games/fractal-echo` | 渲染正常，0 warning |
| 27 | `/playground/games/neural-echo` | 渲染正常，1 warning |
| 28 | `/playground/games/neural-clash` | 渲染正常，1 warning |
| 29 | `/playground/games/cat-mouse` | 渲染正常，1 warning |
| 30 | `/playground/games/giant-catch` | 渲染正常，1 warning |
| 31 | `/eng-nonexistent-route-xyz`（不存在路由，404 对照） | dev SPA 回退返回 HTTP 200；title/meta 正确显示 404（未串成首页标题），1 warning |

**Console 汇总：31 个路由中，有 console error / pageerror 的页面 0 个；warning 页面 28 个，全部为同一条 preload unused 警告（ENG-03）。**

### 资源与性能检查覆盖

- 扫描了 `dist/` 与 `public/` 全部静态文件体积排序；首页与 `/playground/games/giant-catch` 的 `performance.getEntriesByType('resource')` 已采集（`tools/eng-console-results.json` 的 `resources` 字段）。
- 静态扫描：`src` 内全部 `<Link>/<NavLink> to=`、`navigate(...)`、`href` 字面量目标；`src/pages` 组件挂载情况；`src/data/fullSearchIndex.ts` / `gameHintTexts.ts` 游戏 id 一致性；`index.html` 头部元数据；`<img>` alt；首页导航与游戏卡片交互元素。

### 跳过 / 未覆盖

- 按要求跳过：`/chat`、`/chat/ocean`、`/chat/sweetdream`、`/chat/aurora`、`/settings/ai`、`/api` 及一切 AI/BYOK/模型下载/对话代码与界面；lint 中 2 条 AI 错误已跳过（见上）。
- 未跑生产构建；`dist/` 内现有产物为历史构建结果，本报告对其体积只做观察，不据此下生产结论。
- 未做移动端视口、屏幕阅读器实测与整局游戏对局（对局审查由各游戏集群子智能体负责）。

---

## 发现

### [ENG-01] `/okcomputer` 真实公开页面被元数据层误判为 404：标题/描述写成 404，且被打 noindex
- 级别：P2
- 类型：路由·404 / SEO 体验
- 页面路由：`/okcomputer`
- 复现步骤：1) 打开 `http://127.0.0.1:5173/okcomputer`；2) 等待 5 秒；3) 查看 `document.title`、`meta[name="description"]`、`meta[name="robots"]`。
- 预期：页面标题为「自我观察档案 — Neural Connection」，description 为页面自身简介，`robots: index,follow`。
- 实际：页面正文正常渲染（46 条自我观察档案，截图 `shots/eng-okcomputer.png`），但 `<title>` = `页面未找到 — Neural Connection`，description = `这条内容路径不存在。请返回首页，或按 / 打开全站搜索。`，`robots: noindex,follow`。
- 代码位置：`src/components/RouteMetadata.tsx` `resolvePageMetadata()` 分支链缺少 `/okcomputer` 分支，落到末尾 `notFound(canonicalPath)`（393、396-403 行）；路由本身在 `src/routes.tsx:245` 已正确挂载，且 `/okcomputer` 在导航目录 `src/lib/routeManifest.ts:210` 中公开列出。
- 证据：`shots/eng-okcomputer.png`；浏览器实测：`/okcomputer {"title":"页面未找到 — Neural Connection","robots":"noindex,follow","desc":"这条内容路径不存在…"}`（`tools/eng-meta-check.mjs` 输出）。
- 置信度：已复现
- 备注：渲染层无错误边界、无白屏；问题仅限于 SEO 元数据与索引指令。

### [ENG-02] `/playground/rules` 游戏规则列表页被元数据层误判为 404：标题/描述写成 404，且被打 noindex
- 级别：P2
- 类型：路由·404 / SEO 体验
- 页面路由：`/playground/rules`
- 复现步骤：1) 打开 `http://127.0.0.1:5173/playground/rules`；2) 等待 5 秒；3) 查看 title / description / robots。
- 预期：标题为「游戏规则 — Neural Connection」，`robots: index,follow`。
- 实际：列表正常渲染（「06 / INTERACTIVE LAB · Playground · 游戏规则」标签页，含规则条目「到达终点」，截图 `shots/eng-playground-rules.png`），但 `<title>` = `页面未找到 — Neural Connection`，description = 404 文案，`robots: noindex,follow`。
- 代码位置：`src/components/RouteMetadata.tsx:149-159` `getPlaygroundMetadata()`：二级路径仅放行 `games` 与 `scratch`，`rules` 落到 `notFound()`；三级 item 校验同样只认 `games/scratch`。路由在 `src/routes.tsx:228-229` 已挂载，页面内 `resolvePlaygroundPath()`（`src/pages/Playground.tsx:305-325`）能正常识别 `rules` 类别。
- 证据：`shots/eng-playground-rules.png`；浏览器实测：`/playground/rules {"title":"页面未找到 — Neural Connection","robots":"noindex,follow","desc":"这条内容路径不存在…"}`（`tools/eng-meta-check.mjs` 输出）。
- 置信度：已复现
- 备注：与 ENG-01 同一类根因（元数据分支缺失/不全），但分属两条独立路由，分开记录以便主报告合并。

### [ENG-03] 首页 LCP 背景图被静态写进 `index.html` 全站 preload，非首页全部触发「preloaded but not used」警告（28 个路由）
- 级别：P2
- 类型：性能 / 资源卫生
- 页面路由：除首页外的全部子路由（28/31 个路由复现）
- 复现步骤：1) 打开任意子路由（如 `/world/settings`）；2) 等待 5 秒；3) 查看 console warning。
- 预期：只为实际会用到首屏资源下发 preload；未使用的 preload 不应出现在子路由。
- 实际：console 反复出现 `The resource http://127.0.0.1:5173/optimized/hero-bg-1280.avif was preloaded using link preload but not used within a few seconds from the window's load event.` 首页 `/` 与 `/stories`、`/playground/games/fractal-echo` 未出现该警告。该背景图只在首页 Portal 英雄区使用（`src/pages/Portal.tsx:229`、`src/pages/PortalAurora.css:535-566`），但 preload 声明在静态 `index.html:31-32`，SPA 下对每条路由都生效，子路由白白预取一张 65.8KB 的 avif（体积不大，但警告在 28 个页面重复出现，属可消除的资源浪费）。
- 代码位置：`index.html:31`（`/optimized/hero-bg-1280.avif`）、`index.html:32`（`/optimized/hero-bg-640.avif`）。
- 证据：`tools/eng-console-results.json` 各路由 `warnings` 字段；warning 原文见上。
- 置信度：已复现
- 备注：仅 dev 观察；生产构建是否保留该静态 preload 需在构建产物中复核。

### [ENG-04] lint 非 AI 错误：`chart.tsx:18:4` 正则表达式命中控制字符被 `no-control-regex` 标记（`npm run lint` 退出码 1）
- 级别：P3
- 类型：工程质量 / lint 卫生
- 页面路由：不涉及（组件 `src/components/ui/chart.tsx`）
- 复现步骤：1) `cd E:\app`；2) 执行 `npm.cmd run lint`。
- 预期：lint 干净退出 0，或对刻意使用控制字符的防御性正则做显式豁免。
- 实际：`18:4  error  Unexpected control character(s) in regular expression: \x00, \x1f  no-control-regex`。该正则 `/[\u0000-\u001f\u007f]/` 是 CSS 注入纵深兜底，**刻意**剔除控制字符（`src/components/ui/chart.tsx:11-18` 注释明确说明意图），属规则误报；但当前 lint 基线以退出码 1 失败。
- 代码位置：`src/components/ui/chart.tsx:18`（规则 `no-control-regex`）。
- 证据：`tools/baseline-lint.txt` 第 6-7 行。
- 置信度：已复现
- 备注：修复方向二选一：该行加 eslint-disable 注释并说明意图，或将控制字符判断改写为规则不报的等价实现。AI 范围另有 2 条 prefer-const 错误，已按要求跳过、不计入本条。

### [ENG-05] `SettingsHub.tsx` 为声明但从未挂载的死页面组件，其跳转目标也指向已重定向的 `/settings/*`
- 级别：P3
- 类型：死代码 / 路由·404
- 页面路由：无（组件未被任何路由引用）
- 复现步骤：1) 全仓搜索 `SettingsHub` 的 import 与引用；2) 核对 `src/routes.tsx` 与 `src/lib/routePreload.ts`。
- 预期：页面组件要么被路由挂载，要么从源码移除。
- 实际：`src/pages/SettingsHub.tsx` 定义了默认导出组件，但 `src` 内除自身外无任何 import 引用（静态扫描 `tools/eng-static-scan.json` 的 `orphans`）；内部 `navigate(`/settings/${t.key}`)`（`SettingsHub.tsx:42`）的目标 `/settings/dictionary`、`/settings/prime-focus` 在路由层会被 `/settings` → `/settings/ai` 重定向（`src/routes.tsx:233`），且词典/未来线实际由 `/world/dictionary`、`/world/prime-focus` 承载。
- 代码位置：`src/pages/SettingsHub.tsx:14`（组件定义）、`:42`（无效 navigate）。
- 证据：全仓 grep 仅命中组件自身定义；`tools/eng-static-scan.mjs` 扫描结果。
- 置信度：已复现（代码证据；UI 不可达）

### [ENG-06] 注释/元数据声称「giant-catch 无源码」，与现状冲突：组件与规则逻辑实际存在于 `src/sections/GiantCatch.tsx`
- 级别：P3
- 类型：内容准确性 / 死代码注释
- 页面路由：`/playground/games/giant-catch`
- 复现步骤：1) 查看 `src/data/fullSearchIndex.ts:258` 注释；2) 对照 `src/data/gameHintTexts.ts:6-8` 注释；3) 检查 `src/sections/GiantCatch.tsx` 是否存在并内含规则文案。
- 预期：注释与代码现状一致；若某游戏确无独立引擎目录，应说明区分「引擎目录」与「UI 组件源码」。
- 实际：两处注释均称 giant-catch「无源码 / 没有源码」，但其完整 UI 组件、状态机、AI 走法与规则面板都在 `src/sections/GiantCatch.tsx`（550 行，含 `createGame`、`mouseMoveOptions`、`aiGiantMove`、规则面板 438-445 行）；`src/game/**` 下确实没有对应引擎目录，注释把「无引擎目录」写成了「无源码」。同时「其 texts 是唯一副本」的说法也不准确：规则文案在组件规则面板中已有一份对应版本（起点 A8/I2 与 `GiantCatch.tsx:39-40` 的 `MOUSE_START/GIANT_START` 一致，与单测 `giant-catch hints name the squares the code actually starts from` 互证）。
- 代码位置：`src/data/fullSearchIndex.ts:258`；`src/data/gameHintTexts.ts:6-8`；对照 `src/sections/GiantCatch.tsx:39-40, 438-445`。
- 证据：文件存在性与行号核对；`tools/eng-static-scan` 与单测 32 通过记录（`tools/baseline-test-unit.txt`）。
- 置信度：已复现

### [ENG-07] `gameHintTexts` 游戏元数据的内部 key / href 与 14 个实际路由游戏 id 存在不一致
- 级别：P3
- 类型：路由·404 / 数据一致性
- 页面路由：`/playground/games/*` 搜索元数据
- 复现步骤：1) 对照 `src/lib/routeManifest.ts:276-290` 的 15 个 games 条目（含 `quiz`）与 `src/data/gameHintTexts.ts:18-86`；2) 逐条核对 href 深链。
- 预期：每条元数据 href 指向对应游戏的深链路由；内部命名与路由 id 至少可一一对应、可追溯。
- 实际（经脚本 + 人工核对，`tools/eng-static-scan.json`）：
  - `three-holes` 条目 href = `/playground/games`（列表页），未深链到 `/playground/games/cunning-rabbit`（别名映射见 `routeManifest.ts:236`、`Playground.tsx:285`）。
  - `save`（存档系统）条目 href = `/playground`，并非游戏条目，混在游戏提示元数据中。
  - 内部 key 与路由 id 不同名但 href 可解析：`chess→compound-chess`、`hell-maze→hell-maze-vi`、`recursive-echo→fractal-echo`、`ttt3→skill-tic-tac-toe`；可读性差，后续改路由时容易漏改。
  - 14 个任务指定游戏中，`cat-machine`、`box-battle`、`super-24`、`neural-echo`、`cat-mouse` 在 `gameHintTexts` 无对应条目（按该文件头注释，源码游戏文本走语料单通道，缺条目可能是设计如此，建议主报告向开发确认，不单独定性为缺陷）。
- 代码位置：`src/data/gameHintTexts.ts:38-72`；对照表 `src/lib/routeManifest.ts:276-303`。
- 证据：`tools/eng-static-scan.mjs` 输出；上述行号。
- 置信度：疑似（数据层不一致已核实；是否影响线上跳转取决于语料通道实际行为，未在 UI 逐一点击验证）

### [ENG-08] 两处页面标题出现重复词缀：`/characters` 与 `/codex`
- 级别：P3
- 类型：文案 / SEO 卫生
- 页面路由：`/characters`、`/codex`
- 复现步骤：1) 打开 `/characters`、`/codex`；2) 读取 `document.title`。
- 预期：标题不出现重复片段，如「角色档案 — Neural Connection」「全站搜索 — Neural Connection」。
- 实际：
  - `/characters`：`角色档案｜角色档案 — Neural Connection`（`RouteMetadata.tsx:238-248`：无 group 时 `filterLabel` 兜底为「角色档案」，又再拼一个「｜角色档案」）。
  - `/codex`：`全站搜索｜Neural Connection — Neural Connection`（`RouteMetadata.tsx:361-367`：标题串本身已含「Neural Connection」，`page()` 又统一追加 `— Neural Connection` 后缀）。
- 代码位置：`src/components/RouteMetadata.tsx:243`、`:363`。
- 证据：`tools/eng-console-results.json` 对应路由 `title` 字段。
- 置信度：已复现

### [ENG-09] 游戏卡片 `GameCard` 按钮未显式声明 `type="button"`
- 级别：P3
- 类型：可访问性 / 交互健壮性
- 页面路由：`/playground/games`（及各游戏列表上下文）
- 复现步骤：1) 查看 `src/pages/Playground.tsx:354-366` 的卡片元素。
- 预期：非表单提交场景的 `<button>` 显式写 `type="button"`，避免未来套入表单时默认触发表单提交。
- 实际：`GameCard` 渲染 `<button onClick={onClick} …>`，无 `type` 属性；卡片文本可见、可被 Tab 聚焦（交互可达性本身正常），仅缺显式类型声明。
- 代码位置：`src/pages/Playground.tsx:354`。
- 证据：源码核对；列表页截图 `shots/eng-playground-games.png`。
- 置信度：已复现

---

## 观察项（不计入缺陷条数）

- **dev 下首屏/游戏页资源体积（仅 dev 观察，不代表生产）**：dev 服务返回未打包的 TS/JS，首页 resource 前列为 `storyText.ts` 2380KB、`frequencyCorpus.ts` 2300KB、`storyText.en.ts` 1826KB、react-dom 1087KB、lucide-react 936KB；giant-catch 页前列为 react-dom 1087KB、lucide-react 936KB、react-router 453KB、framer-motion 446KB。生产分包与按需加载情况未复核（按红线未跑 build）。
- **大体积原始图片**：`public/` 根目录有 37 个 >2MB 的 PNG（2.7–6.45MB，如 fox-penguin 系列、world-overview 系列）；`public/optimized/` 下有对应 avif/webp 变体，`ResponsiveImage` 走 `<picture>` srcset 优先变体、原图仅作兜底（`src/components/ResponsiveImage.tsx:132-178`）。dev 观察中首页与游戏页未直接拉取这些原始大 PNG。`public/models/**`（npz/pt，AI 模型）属 AI 范围，未审查。
- **404 状态码**：不存在路由在 dev SPA 回退下返回 HTTP 200（SPA 正常行为）；其 `<title>`/meta 正确显示 404 文案，未串成首页标题。生产托管是否对深链 404 返回真实 404 状态码，需在部署侧复核。
- **`<img>` alt 抽查**：源码内裸 `<img>` 仅 2 处，均为 `ResponsiveImage`/`LazyImage` 包装组件，alt 由调用方经 `imgProps` 透传；抽查 `Portal.tsx`、`FractalEcho.tsx` 等调用点均传了 alt 或用 `alt=""` 标注装饰图，未确证缺失 alt 的缺陷。
- **键盘可达性抽查**：首页顶部导航全部为 `<Link>`/`<button type="button">`，菜单含 Escape 关闭与焦点圈定逻辑（`src/sections/Navigation.tsx:99-117`）；游戏列表卡片为可聚焦 `<button>`。抽查范围内未发现不可键盘操作的交互元素。
- **静态链接扫描结论**：48 个 `to=` 字面量目标 + 10 个 `navigate()` 字面量目标中，未发现指向不存在路由的死链；3 处 `href="#..."` 均为有效页内锚点（`#main` 对应 `App.tsx:249` 的 `<main id="main">`；`#top` 对应 `sections/okcomputer/Hero.tsx:13`），`App.tsx` 中的 `#/` 为旧 HashRouter 兼容处理代码，非空链接。
