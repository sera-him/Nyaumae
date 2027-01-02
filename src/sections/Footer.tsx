import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { L } from '@/lib/translations/manual';

import { useScrollReveal } from '@/hooks/useScrollReveal';
import { Brain, ExternalLink, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { AnimatedWorldStats } from '@/components/AnimatedStats';
import ParticleField from '@/components/ParticleField';
import FeedbackModal from '@/components/FeedbackModal';

/**
 * 页脚文案一律走 `L()`（= translateSurfaceText），不再走 `semanticHighlight`。
 *
 * WG5-018：Footer 被 App.tsx 静态导入，属 eager 路径；`semanticHighlight` 会静态
 * 卷入 wordFrequency → wordFrequencyEngine → segmenterLexicon（首屏源码侧约 67KB+）。
 * 页脚这几句只需要英文翻译，不需要关键词着色，因此改用同一条本地化入口 `L()`，
 * 英文输出与原先完全一致（semanticHighlight 内部本来就是调 translateSurfaceText）。
 */
const FOOTER_QUOTES = [
  {
    author: 'nyaumæ',
    borderClass: 'border-nc-violet/30',
    lines: [
      '「AGI 来了，AGI 来了，',
      '卷王走了，',
      'tourist 依然在我之上，',
      '可这重要吗？这不重要——',
      '你会在乎别人的时刻表，',
      '背得比你更准吗？」',
    ],
  },
  {
    author: 'Sol',
    borderClass: 'border-nc-cyan/30',
    lines: [
      '「残障未必可见，',
      '智力正常，',
      '也不等于所有功能正常；',
      '不要急着判断品德，',
      '先去理解，',
      '一个人实际遇见的困难。」',
    ],
  },
  {
    author: 'Luna',
    borderClass: 'border-nc-rose/30',
    lines: [
      '「别急着用同一把尺子，',
      '丈量所有的人；',
      '有人走得快，',
      '也有人需要慢一点。',
      '能按照自己的节奏走下去，',
      '本身也是一种抵达。」',
    ],
  },
  {
    author: 'Astra',
    borderClass: 'border-nc-gold/30',
    lines: [
      '「星界馆的窗边，',
      '咪呀和 Mia 头挨着头，',
      '看画册里那条喷火的龙。',
      '我用一行代码按住页角，',
      '等第三颗脑袋',
      '从屏幕这边凑过来。」',
    ],
  },
] as const;

export default function Footer() {
  const { ref, isVisible } = useScrollReveal();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <footer id="footer" className="aurora-site-footer footer-motion py-20 px-4 sm:px-6 relative overflow-hidden">
      <div className="aurora-footer-particles" aria-hidden="true">
        <ParticleField type="rising" density={12} className="aurora-footer-particle-canvas" />
      </div>
      <div ref={ref} className="aurora-footer-content max-w-[1100px] mx-auto text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <div className="aurora-footer-brand flex items-center justify-center gap-3 mb-6">
            <Brain className="aurora-footer-brand-mark w-8 h-8 text-nc-cyan" />
            <span className="font-mono text-3xl sm:text-4xl font-bold text-nc-text tracking-wider">
              NEURAL CONNECTION
            </span>
          </div>

          <p className="aurora-footer-meta text-sm text-nc-text-muted mb-3">
            © 2021-2026 <span className="text-nc-text-secondary font-medium">nyaumæ</span> · {L("由意识编织")}
          </p>

          <a
            href="https://space.bilibili.com/396073700"
            target="_blank"
            rel="noopener noreferrer"
            className="aurora-footer-social footer-motion-link inline-flex items-center gap-1.5 text-sm text-nc-rose hover:text-nc-text transition-colors mb-2"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.813 4.653h.854c1.51.054 2.769.578 3.773 1.574 1.004.995 1.524 2.249 1.56 3.76v7.36c-.036 1.51-.556 2.769-1.56 3.773s-2.262 1.524-3.773 1.56H5.333c-1.51-.036-2.769-.556-3.773-1.56S.036 18.858 0 17.347v-7.36c.036-1.511.556-2.765 1.56-3.76 1.004-.996 2.262-1.52 3.773-1.574h.774l-1.174-1.12a1.234 1.234 0 0 1-.373-.906c0-.356.124-.658.373-.907l.027-.027c.267-.249.573-.373.92-.373.347 0 .653.124.92.373L9.653 4.44c.071.053.134.116.187.187h4.32c.053-.071.116-.134.187-.187l4.187-4c.267-.249.573-.373.92-.373.347 0 .653.124.92.373l.027.027c.249.249.373.551.373.907 0 .355-.124.657-.373.906l-1.174 1.12zM5.333 7.24c-.746.018-1.373.276-1.88.773-.506.498-.769 1.13-.786 1.894v7.52c.017.764.28 1.395.786 1.893.507.498 1.134.756 1.88.773h13.334c.746-.017 1.373-.275 1.88-.773.506-.498.769-1.129.786-1.893v-7.52c-.017-.765-.28-1.396-.786-1.894-.507-.497-1.134-.755-1.88-.773H5.333zM8 11.107c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c0-.373.129-.689.386-.947.258-.257.574-.386.947-.386zm8 0c.373 0 .684.124.933.373.25.249.383.569.4.96v1.173c-.017.391-.15.711-.4.96-.249.25-.56.374-.933.374s-.684-.125-.933-.374c-.25-.249-.383-.569-.4-.96V12.44c.017-.391.15-.711.4-.96.249-.249.56-.373.933-.373z"/>
            </svg>
            bilibili.com/space/396073700
            <ExternalLink className="w-3 h-3" />
          </a>

          <button
            onClick={() => setFeedbackOpen(true)}
            className="aurora-footer-feedback footer-motion-link inline-flex items-center gap-1.5 text-sm text-nc-text-secondary hover:text-nc-text transition-colors mb-3"
          >
            <MessageSquareText className="w-4 h-4" />
            {L("反馈")}
          </button>

          <nav aria-label={L("站点工具")} className="flex flex-wrap justify-center gap-4 mb-4 text-sm"><Link to="/about" className="aurora-button">{L("关于本站")}</Link><Link to="/analytics" className="aurora-button">{L("我的数据")}</Link><Link to="/settings/ai" className="aurora-button">{L("设置")}</Link><Link to="/codex" className="aurora-button">{L("全站搜索")}</Link></nav>
          <div className="mb-4">
            <a
              href="/text"
              className="aurora-footer-text-edition footer-motion-link inline-flex items-center gap-1.5 text-xs text-nc-text-muted hover:text-nc-text transition-colors"
              title="不加载图片、动效与站内脚本的纯文字首页"
            >
              {L("纯文字版 · 省流入口")}
            </a>
          </div>

          <div className="aurora-footer-stats footer-motion-stats inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-nc-bg-secondary border border-nc-cyan/20 mb-8">
            <p className="font-mono text-sm sm:text-base text-nc-text leading-relaxed">
              <AnimatedWorldStats active={isVisible} /> {L("· 国际几何日 6.26\n            ")}</p>
          </div>

          <div className="aurora-footer-divider w-full max-w-md mx-auto h-px bg-gradient-to-r from-transparent via-nc-violet/20 to-transparent mb-8" />

          <details className="max-w-[1100px] mx-auto text-left"><summary className="cursor-pointer text-sm text-nc-text-secondary">{L("创作摘录")}</summary><div className="aurora-footer-quotes grid gap-8 max-w-[1100px] mx-auto mt-8 text-left">
            {FOOTER_QUOTES.map((quote) => (
              <figure key={quote.author} className="aurora-footer-quote-card footer-motion-quote min-w-0">
                <blockquote className={`aurora-footer-quote font-serif text-nc-text-secondary italic text-base leading-relaxed border-l-2 pl-5 ${quote.borderClass}`}>
                  {quote.lines.map((line) => (
                    <span key={`${quote.author}-${line}`} className="block">
                      {L(line)}
                    </span>
                  ))}
                </blockquote>
                <figcaption className="mt-3 pl-5 text-sm not-italic text-nc-text-muted">—— {quote.author}</figcaption>
              </figure>
            ))}
          </div></details>
        </motion.div>
      </div>

      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </footer>
  );
}
