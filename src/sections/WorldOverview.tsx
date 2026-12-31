import { motion } from 'framer-motion';
import { L } from '@/lib/translations/manual';

import { useScrollReveal } from '@/hooks/useScrollReveal';
import { worldviewStats, worldviewInfo, regionFsiiiStats } from '@/data/worldview';
import { worldviewStatsEn, worldviewInfoEn, regionFsiiiStatsEn } from '@/data/worldview.en';
import { getLocale } from '@/lib/i18n';
import { semanticHighlight } from '@/lib/semanticHighlight';
import SmartImage from '@/components/SmartImage';
import ResponsiveImage, { CARD_IMAGE_WIDTHS, PORTAL_IMAGE_WIDTHS } from '@/components/ResponsiveImage';
import { Calendar, BrainCircuit } from 'lucide-react';

const slidesZh = [
  { src: '/1.jpg', alt: '气球与糖果屋', title: '气球与糖果屋' },
  { src: '/1-generated.png', alt: '数学世界', title: '数学世界' },
  { src: '/2.jpg', alt: '公式与主页的庭院', title: '公式与主页的庭院' },
  { src: '/2-time-nodes.png', alt: '星界馆的五位角色', title: '星界馆的五位角色' },
  { src: '/3.jpg', alt: '云朵落进玉桂狗的房间', title: '云朵落进玉桂狗的房间' },
  { src: '/3-generated.png', alt: '六个世界入口', title: '六个世界入口' },
];

const slidesEn = [
  { src: '/1.jpg', alt: 'Balloons and the Candy House', title: 'Balloons and the Candy House' },
  { src: '/1-generated.png', alt: 'Math World', title: 'Math World' },
  { src: '/2.jpg', alt: 'The Courtyard of Formulas and the Home Page', title: 'The Courtyard of Formulas and the Home Page' },
  { src: '/2-time-nodes.png', alt: 'Five Characters in Star Hall', title: 'Five Characters in Star Hall' },
  { src: '/3.jpg', alt: 'Clouds Drift into Cinnamoroll’s Room', title: 'Clouds Drift into Cinnamoroll’s Room' },
  { src: '/3-generated.png', alt: 'Six World Entrances', title: 'Six World Entrances' },
];


const slideMetadataZh = [
  { location: '星界馆 · 环形图书馆', time: '午后', region: '宇宙总览' },
  { location: '意识深处', time: '永恒', region: '认知空间' },
  { location: '哲华校园', time: '午后', region: '现实世界' },
  { location: '时间轴', time: '交错', region: '编年史' },
  { location: '星界馆 · 休息室', time: '傍晚', region: '日常' },
  { location: '宇宙交汇处', time: '黄昏', region: '入口' },
];

const slideMetadataEn = [
  { location: 'Star Hall · Ring Library', time: 'Afternoon', region: 'Universe Overview' },
  { location: 'Deep in the Mind', time: 'Eternal', region: 'Cognitive Space' },
  { location: 'Zhehua Campus', time: 'Afternoon', region: 'The Real World' },
  { location: 'Timeline', time: 'Interwoven', region: 'Chronicle' },
  { location: 'Star Hall · Lounge', time: 'Evening', region: 'Everyday' },
  { location: 'Cosmic Junction', time: 'Dusk', region: 'Entrance' },
];

export default function WorldOverview() {
  const { ref, isVisible } = useScrollReveal();
  const _en = getLocale() === 'en';
  const stats = _en ? worldviewStatsEn : worldviewStats;
  const info = _en ? worldviewInfoEn : worldviewInfo;
  const fsiii = _en ? regionFsiiiStatsEn : regionFsiiiStats;

  return (
    <section id="worldview" className="py-24 px-4 sm:px-6 relative">
      <div ref={ref} className="max-w-[1100px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8 }}
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-nc-text mb-4 tracking-wide">
            {semanticHighlight("世界设定")}
          </h2>
          <p className="font-serif text-lg text-nc-cyan leading-relaxed max-w-3xl mb-12">
            {_en
              ? 'Neural Connection is a parallel digital universe home to 1.2 billion people. Kezhaozhen Academy of Zhehua School and Delansi Corporation form its dual driving forces, blurring the line between AGI and consciousness. From the elite selection of the Von Neumann Class to the immersive experience of Heart Realm VR, every conscious being seeks its own neural frequency in this universe.'
              : semanticHighlight('Neural Connection 是一个存在 12 亿人口的平行数字宇宙。哲华学校科照真学院与德澜思拓公司构成双核心驱动力，AGI 与意识的边界在此模糊。从冯·诺伊曼班的精英选拔到心界 VR 的沉浸式体验，每个意识体都在这个宇宙中寻找自己的神经频率。')}
          </p>
        </motion.div>

        <details className="my-8 rounded-xl border border-white/10 p-4">
          <summary className="cursor-pointer font-semibold text-nc-text">{_en ? 'Visual archive — six original illustrations' : '世界图鉴 · 六幅原有插画'}</summary>
          <div className="mt-4"><ResponsiveImage src="/2-generated.png" alt={_en ? "Five figures reading and sharing in the ring library beneath the sunset and stars" : "夕阳与星空下的星界馆，五个身影在环形图书馆中阅读、学习与交流"} widths={PORTAL_IMAGE_WIDTHS} sizes="(max-width: 640px) 90vw, 1000px" loading="lazy" className="w-full rounded-lg"/></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
            {(_en ? slidesEn : slidesZh).map((image,index) => <figure key={image.src}><ResponsiveImage src={image.src} alt={image.alt} loading="lazy" decoding="async" widths={CARD_IMAGE_WIDTHS} sizes="(max-width: 640px) 90vw, 320px" className="w-full rounded-lg"/><figcaption className="text-sm text-nc-text-secondary mt-2">{image.title}<br/><small>{(_en ? slideMetadataEn : slideMetadataZh)[index].location} · {(_en ? slideMetadataEn : slideMetadataZh)[index].time} · {(_en ? slideMetadataEn : slideMetadataZh)[index].region}</small></figcaption></figure>)}
          </div>
        </details>

        {/* Overview Images */}
        <div className="world-overview-visuals grid grid-cols-1 sm:grid-cols-2 gap-4 mb-12">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={isVisible ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <SmartImage
              localSrc="/world-overview-1.png"
              alt="World Overview 1"
              aspectRatio="16/9"
              containerClassName="world-overview-image w-full rounded-xl overflow-hidden border border-nc-violet/10"
              className="object-cover"
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isVisible ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <SmartImage
              localSrc="/world-overview-2.png"
              alt="World Overview 2"
              aspectRatio="16/9"
              containerClassName="world-overview-image w-full rounded-xl overflow-hidden border border-nc-violet/10"
              className="object-cover"
            />
          </motion.div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30 }}
              animate={isVisible ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.2 + i * 0.1 }}
              className="world-stat-motion bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-5 hover:border-nc-cyan/30 transition-all duration-300"
            >
              <div className="font-mono text-xl sm:text-2xl xl:text-3xl font-bold text-nc-cyan mb-1 whitespace-nowrap tracking-tight">
                {stat.value}
              </div>
              <div className="text-sm text-nc-text-muted">
                {stat.label} <span className="text-nc-rose">{stat.unit}</span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* FSIII Regional Stats */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="world-stat-motion world-fsiii-stat bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-5 mb-12 hover:border-nc-cyan/30 transition-all duration-300 max-w-[540px]"
        >
          <div className="flex items-center gap-2 mb-3">
            <BrainCircuit className="w-5 h-5 text-nc-text-secondary" />
            <span className="text-sm text-nc-text-muted">{L("FSIII 区域均值")}</span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold text-nc-cyan">
              {fsiii.average}
            </span>
            <span className="font-mono text-sm text-nc-text-muted">
              {L("/ 各省 ")}{fsiii.range[0]}–{fsiii.range[1]}
            </span>
          </div>
        </motion.div>

        {/* Holidays */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isVisible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="world-holiday-card bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-6 max-w-md"
        >
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-nc-text-secondary" />
            <h3 className="text-lg font-semibold text-nc-text">{_en ? 'Holidays' : semanticHighlight("节日")}</h3>
          </div>
          <div className="space-y-2.5">
            {info.holidays.map((h) => (
              <div key={h.date} className="group">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-nc-text-secondary shrink-0">{h.date}</span>
                  <span className="text-sm text-nc-text ml-3">{semanticHighlight(h.name)}</span>
                </div>
                {h.desc && (
                  <p className="text-[11px] text-nc-text-muted mt-0.5 leading-relaxed pl-[3.2rem]">{h.desc}</p>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
