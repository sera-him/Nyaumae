/**
 * “关于本站”页面的文案事实层。
 *
 * 同时被 React 页面（src/pages/AboutPage.tsx）与构建期静态导出
 * （scripts/generate-static-pages.mjs）使用，避免两处文案漂移。
 */
export const aboutSummary = 'Neural Connection 是作者 Nyaumæ 创建的数字故事宇宙：收录原创长篇与短篇故事、角色档案、世界观设定、数学实验、可玩游戏，以及一个可带站内来源回答问题的 AI 阅读助手。';

export const aboutFacts = [
  { label: '站点名称', value: 'Neural Connection（中文常称“nyaumæ 的故事宇宙”）' },
  { label: '作者', value: 'Nyaumæ（站内亦写作 nyaumæ）；Neural Connection 是作品宇宙的名称，不是作者别名。' },
  { label: '内容类型', value: '原创长篇与短篇故事、角色档案、世界观设定、数学实验、可玩游戏与站内 AI 对话。' },
  { label: '语言', value: '简体中文为主，部分页面提供英文界面与英文正文。' },
  { label: '更新方式', value: '作者持续增补故事章节、角色与世界设定；站内搜索索引随站点一起打包。' },
];

export const aboutBoundaries = [
  '故事、角色与组织均为虚构创作；与现实人物、机构、地点无对应关系。',
  '角色证件编号中的区域码【06】是虚构设定，与现实编码相似不构成现实地点指向。',
  '站内 AI 对话使用访客自己的模型密钥（BYOK），密钥只保存在本机浏览器，不进入站点服务器。',
  '阅读进度、统计与设置保存在本机 localStorage，不会跨设备同步。',
];

/** 关于页 FAQ；同时用于页面展示与 FAQPage 结构化数据。 */
export const aboutFaqs = [
  {
    question: 'Neural Connection 是什么？',
    answer: aboutSummary,
  },
  {
    question: 'Neural Connection 是谁创作的？',
    answer: '由作者 Nyaumæ 创作。Neural Connection 是作品宇宙的名称，不是作者别名；站内也写作 nyaumæ。',
  },
  {
    question: '站内的故事和角色是真实人物吗？',
    answer: '不是。故事、角色、组织与地点均为虚构创作，与现实人物、机构、地点无对应关系。',
  },
  {
    question: '第一次访问，应该从哪里开始读？',
    answer: '从故事目录 /stories 选择一部作品；想先了解世界，可读世界概览 /world/overview；想认识人物，可看角色档案 /characters。',
  },
  {
    question: '站内 AI 对话会上传我的 API 密钥吗？',
    answer: '不会。AI 对话使用访客自己的模型密钥（BYOK），密钥只保存在本机浏览器，不进入站点服务器。',
  },
  {
    question: '可以引用站内内容吗？',
    answer: '可以。引用故事或设定时请保留对应页面 URL，并注明作者 Nyaumæ。',
  },
];
