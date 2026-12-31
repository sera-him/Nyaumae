import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { L } from '@/lib/translations/manual';
import { getLocale } from '@/lib/i18n';

import {
  ArrowRight, ArrowUpRight, Search, BrainCircuit, Flower2, MessageCircleMore, Palette, Sparkles, Waves,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import ResponsiveImage, { DETAIL_IMAGE_WIDTHS } from '@/components/ResponsiveImage';
import { conversationRepository } from '@/conversation/storage';
import { summarizeAiConfig } from '@/lib/aiConfigSummary';
import './ChatSelect.css';
import './PortalAurora.css';
import { writeStorageValue } from '@/lib/browserStorage';
const commandExamplesZh = ['打开小禾第一次出现的章节', '画出喵呜到游泳池的关系路线', '继续上次 NCTB 测试', '启动 Cat Machine', '检查第二卷第五章是否违反正史'];
const commandExamplesEn = ['Open the chapter where Xiaohe first appears', 'Map the relationship path from Miaowu to the swimming pool', 'Continue the last NCTB test', 'Launch Cat Machine', 'Check whether volume 2 chapter 5 breaks canon'];

function commandRoute(command: string): string {
  const normalized = command.toLocaleLowerCase();
  if (/nctb|智力|测验|测试|能力图谱/.test(normalized)) return '/nctb';
  if (/cat machine|catmachine|游戏|递归回响|aurora atlas/.test(normalized)) return '/playground';
  if (/角色|人物|关系|邻居|亲友|章节|故事|正史|出现/.test(normalized)) return `/codex?q=${encodeURIComponent(command)}`;
  return `/chat/aurora?prompt=${encodeURIComponent(command)}`;
}

function NeuralCommandConsole() {
  const navigate = useNavigate();
  const [command, setCommand] = useState('');
  const submit = (event: React.FormEvent<HTMLFormElement>, fallback = false) => {
    event.preventDefault();
    const value = command.trim();
    if (!value) return;
    writeStorageValue('neural-connection:last-command', value);
    navigate(fallback ? `/codex?q=${encodeURIComponent(value)}` : commandRoute(value));
  };
  const examples = getLocale() === 'en' ? commandExamplesEn : commandExamplesZh;
  return <div className="portal-command-console"><div className="portal-command-heading"><span><BrainCircuit size={15} /> AI ASSISTANT / FIND & EXPLORE</span><small>{command.length} / 200</small></div><form onSubmit={(event) => submit(event)}><Search size={18} aria-hidden="true" /><input value={command} onChange={(event) => setCommand(event.target.value)} maxLength={200} placeholder={L("需要时，让 AI 帮你查找内容")} aria-label={L("向站内 AI 助手输入问题")} /><button type="submit" data-motion-ripple="true" aria-label={L("发送给站内 AI 助手")}><ArrowRight size={18} /></button></form><div className="portal-command-actions"><button type="button" onClick={() => submit({ preventDefault: () => undefined } as React.FormEvent<HTMLFormElement>, true)}>{L("搜索全部内容")}</button><span>{L("可以直接搜索，也可以带着问题进入对话")}</span></div><div className="portal-command-examples" aria-label={L("辅助问题示例")}>{examples.slice(0, 3).map((example) => <button type="button" key={example} onClick={() => setCommand(example)}>{example}</button>)}</div></div>;
}



const CHAT_THEMES = [
  {
    id: 'ocean',
    name: '星海甜梦',
    code: 'OCEAN THEME',
    description: '浅色海洋梦境：云朵、行星与柔和渐变，像漂浮在星海里的一场甜梦。',
    to: '/chat/ocean',
    icon: Waves,
    preview: 'linear-gradient(145deg, #fff1f8 0%, #e9faff 55%, #f8efff 100%)',
    image: '/chat-themes/ocean-dream.png',
    accent: '#8ce9ed',
  },
  {
    id: 'sweet',
    name: '甜梦小屋',
    code: 'SWEET THEME',
    description: '粉色甜心小屋：糖果泡泡、奶油云与软软的泡泡，泡芙陪你聊天。',
    to: '/chat/sweetdream',
    icon: Flower2,
    preview: 'linear-gradient(145deg, #ffe4f1 0%, #fff6e9 55%, #ffe3f0 100%)',
    image: '/chat-themes/sweet-dream.png',
    accent: '#ff9ec8',
  },
  {
    id: 'aurora',
    name: '极光星语',
    code: 'AURORA THEME',
    description: '深色极光夜空：极光帷幕、星光与暗夜玻璃，和全站极光外壳同频共振。',
    to: '/chat/aurora',
    icon: Sparkles,
    preview: 'linear-gradient(160deg, #070a1c 0%, #0c0e2c 55%, #1a1030 100%)',
    image: '/chat-themes/aurora-night.png',
    accent: '#a685ff',
  },
] as const;

const CHAT_THEMES_EN: Record<string, { name: string; description: string }> = {
  ocean: {
    name: 'Star Sea Sweet Dream',
    description: 'A light ocean dream: clouds, planets and soft gradients, like floating through a sweet dream in the star sea.',
  },
  sweet: {
    name: 'Sweet Dream Cottage',
    description: 'A pink sweetheart cottage: candy bubbles, cream clouds and soft pops — Puff chats with you.',
  },
  aurora: {
    name: 'Aurora Whisper',
    description: 'A dark aurora night sky: aurora curtains, starlight and night glass, in resonance with the site-wide aurora shell.',
  },
};

export default function ChatSelect() {
  const _en = getLocale() === 'en';
  const aiSummary = useMemo(() => summarizeAiConfig(conversationRepository.getAiConfig()), []);
  const setupLabel = aiSummary.kind === 'cloud'
    ? (_en ? 'Cloud API' : '云端 API')
    : aiSummary.kind === 'device'
      ? (_en ? 'On this computer' : '电脑本地')
      : (_en ? 'In this browser' : '浏览器本地');
  return (
    <div className="chat-select-page aurora-ui">
      <div className="chat-select-atmosphere" aria-hidden="true" />
      <div className="aurora-container chat-select-inner">
        <header className="chat-select-hero">
          <p className="aurora-eyebrow">{L("CHAT CONSOLE / 主题选择")}</p>
          <h1 className="aurora-title">{_en ? "AI conversations" : "AI 对话"}</h1>
          <p className="aurora-lead">{L("三个主题，同一颗 AI 核心。对话、记忆与角色设置都会跟着你走。")}</p><div className="flex flex-wrap gap-3 justify-center mt-4"><Link className="aurora-tab" to="/chat/aurora">{_en ? "Open conversation" : "开始／继续对话"} <ArrowRight size={16}/></Link><Link className="aurora-tab" to="/settings/ai">{_en ? "Nyaumæ & model settings" : "Nyaumæ 自研模型与模型设置"}</Link></div>
        </header>
        <section className="mb-6" aria-label={getLocale() === 'en' ? 'Site AI assistant' : '站内 AI 助手'}><NeuralCommandConsole /></section>

        <section className="chat-select-status" aria-label={_en ? 'Saved AI configuration' : '当前保存的 AI 配置'}>
          <div className="chat-select-status-heading"><BrainCircuit /><span><strong>{L("当前 AI 配置")}</strong><small>{L("只显示本机保存的设置，不代表实时连接测试")}</small></span></div>
          <dl>
            <div><dt>{L("状态")}</dt><dd data-enabled={aiSummary.enabled}>{aiSummary.enabled ? L('已启用') : L('未启用')}</dd></div>
            <div><dt>{L("运行方式")}</dt><dd>{setupLabel}</dd></div>
            <div><dt>{L("模型")}</dt><dd title={aiSummary.model || undefined}>{aiSummary.hasModel ? aiSummary.model : L('未选择模型')}</dd></div>
          </dl>
          <Link to="/settings/ai">{L("检查或修改设置")}<ArrowUpRight /></Link>
        </section>

        <h2 className="text-xl font-semibold mb-4">{_en ? "Choose a visual theme" : "选择对话外观"}</h2><div className="chat-select-grid">
          {CHAT_THEMES.map((theme, index) => {
            const Icon = theme.icon;
            const en = CHAT_THEMES_EN[theme.id];
            const name = _en && en ? en.name : theme.name;
            const description = _en && en ? en.description : theme.description;
            return (
              <motion.article
                key={theme.id}
                className="chat-select-card"
                data-theme={theme.id}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: .5, delay: .08 * index, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="chat-select-preview" style={{ background: theme.preview }}>
                  <ResponsiveImage
                    className="chat-select-preview-image"
                    src={theme.image}
                    alt=""
                    widths={DETAIL_IMAGE_WIDTHS}
                    sizes="(max-width: 720px) calc(100vw - 48px), 360px"
                    loading={index === 0 ? 'eager' : 'lazy'}
                  />
                  <span className="chat-select-preview-label">THEME PREVIEW</span>
                </div>
                <div className="chat-select-body">
                  <span className="chat-select-code">{theme.code}</span>
                  <h2><Icon />{name}</h2>
                  <p>{description}</p>
                  <Link to={theme.to}>
                    {L("进入")}{name}
                    <ArrowRight />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>

        <ol className="chat-select-steps" aria-label={_en ? 'How to start chatting' : '如何开始对话'}>
          <li><span>01</span><div><strong>{L("先确认连接")}</strong><p>{L("查看上方模型与启用状态；尚未配置时，可以先打开 AI 设置。")}</p></div></li>
          <li><span>02</span><div><strong>{L("再选择喜欢的外观")}</strong><p>{L("三个主题共享对话、角色与模型设置，不分别虚构不同 AI 身份。")}</p></div></li>
          <li><span>03</span><div><strong>{L("从问题或已有建议开始")}</strong><p>{L("进入后可以直接输入，也可以使用站内故事、角色与世界观建议。")}</p></div></li>
        </ol>

        <div className="chat-select-workbench">
          <BrainCircuit />
          <div>
            <strong>{L("AI 连接设置")}</strong>
            <span>{L("配置模型、运行方式与隐私选项，三个聊天主题会共享这些设置。")}</span>
          </div>
          <Link to="/settings/ai">
            {L("打开设置")}<ArrowUpRight />
          </Link>
        </div>

        <footer className="chat-select-foot">
          <MessageCircleMore /><span>{L("主题仅影响视觉外观，不会重置对话")}</span><Palette /><span>{L("随时可以在导航「星海对话」中切换")}</span>
        </footer>
      </div>
    </div>
  );
}
