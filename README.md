# Nyaumæ 网站项目

这是一个基于 React、TypeScript 和 Vite 的 Nyaumæ 世界观网站。当前已完成对话系统核心，并正在交付第 2 项网站 AI：网站助手、角色对话、故事查询、BYOK 配置、站内检索和引用。

第 2 项的实现与使用边界见 [网站 AI 交付说明](docs/SITE_AI.md)。API Key 只保存在用户本机浏览器中，不会进入项目代码、对话导出或分析服务。

本站自研模型（Nyaumae-Storyteller / Gibberisher）的权重会存进浏览器的 IndexedDB，并按分片增量补齐，刷新页面、关标签重开都不用重新下载；细节与失效规则见 [权重缓存](docs/权重缓存-不重复下载.md)。

## 统一内容数据源

角色、故事、时间线、组织、咪呀文本与游戏目录通过 `src/content/` 统一成同一种内容记录；开放世界的实体表由 `npm run content:build` 生成到 `src/content/generated/openWorldDataset.ts`，渲染层只读这份数据。改完内容后运行一次生成（`npm run dev` / `npm run build` 已自动执行），校验用 `npm run content:check`。详见 [统一内容数据源与开放世界数据接口](docs/统一内容数据源.md)。

## 三维开放世界

入口为 `/open-world`，也可以从原首页的“进入开放世界”按钮进入。原网站和各内容页面继续保留。

世界由中央星界馆与咪呀、世界观、故事、角色、数学、游戏、AI、其他八个区域组成。每个区域包含记忆碎片、不同行为的噪声敌人、同步信标和通往真实网页的传送门。收集碎片并净化噪声后同步信标；同步 2、4、6 座信标会解锁不同增益，全部同步后返回中央核心即可完成修复。

操作方式：

- `WASD` / 方向键：移动；按住鼠标右键拖动：调整视角；滚轮：缩放
- `Space` / 鼠标左键：能量脉冲；`Shift`：冲刺；`E`：互动
- `M`：神经星图与已同步区域快速抵达；`Esc` / `P`：暂停或返回
- 触屏设备提供虚拟摇杆，以及脉冲、冲刺和互动按钮

进度自动保存在当前浏览器的 `localStorage` 中，不会跨浏览器或跨设备同步；清除网站数据会删除存档。全部三维模型由程序生成，音乐与音效由浏览器实时合成，不需要额外模型或音频资源。

本地运行：

```text
npm install
npm run dev
```

打开终端显示的地址，再进入 `/open-world`。生产构建与本地预览：

```text
npm run build
npm run preview
```

## 常用入口

- `/`：完整首页（Aurora 视觉、动效与站内 AI）
- `/text`：纯文字版首页，不加载 React、图片与动效，用于弱网、离线或偏好文字阅读
- `/chat`：对话工作台
- `/settings/ai`：AI 服务、模型、流式输出和本地配置
- `/api`：服务商请求格式参考；不提供真实账户用量或密钥

## 本地验证

```text
npm.cmd run test:conversation
npm.cmd run build
```

---

以下为 Vite 模板的原始开发说明。

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
