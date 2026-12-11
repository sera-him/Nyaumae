import { useEffect, useRef, useState } from 'react';
import { useMotionActivity } from '@/hooks/useMotionActivity';
import { cn } from '@/lib/utils';

interface AmbientVideoProps {
  /** 站点根目录起算的视频路径，例如 /media/home/portal-ambient.mp4。 */
  src: string;
  /** 视频加载失败、reduce motion、省流时展示的静态图。 */
  poster: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  /** 首屏媒体设为 eager，其余保持 lazy。 */
  priority?: boolean;
  /** 可见区域外多大范围开始加载，默认 120px。 */
  rootMargin?: string;
}

type VideoState = 'idle' | 'playing' | 'static';

/**
 * 统一的氛围视频展示层。
 *
 * 约定：
 * - 视频始终 muted / loop / playsInline，不自动播放声音；
 * - prefers-reduced-motion、省流（lowSpec/static）、页面不可见或离开视口时只显示静态海报；
 * - 视频 load/error 失败时回退静态海报，不会留下空白；
 * - 说明文字一律由网页 HTML 叠加，不烧录进媒体。
 */
export default function AmbientVideo({
  src,
  poster,
  alt,
  className = '',
  imgClassName = '',
  priority = false,
  rootMargin = '120px 0px',
}: AmbientVideoProps) {
  const { ref, isMotionActive } = useMotionActivity<HTMLDivElement>(rootMargin);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<VideoState>('idle');

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!isMotionActive) {
      video.pause();
      return;
    }
    const play = () => {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.then(() => setState('playing')).catch(() => setState('static'));
      } else {
        setState('playing');
      }
    };
    // 首屏视频立刻尝试播放；其余元素进入视口后再播放。
    if (video.readyState >= 2) play();
    else video.addEventListener('canplay', play, { once: true });
    return () => {
      video.removeEventListener('canplay', play);
      video.pause();
    };
  }, [isMotionActive, src]);

  const showVideo = state === 'playing' && isMotionActive;

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)} data-media-state={showVideo ? 'video' : 'poster'}>
      <img
        src={poster}
        alt={alt}
        aria-hidden={showVideo ? 'true' : undefined}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        className={cn('absolute inset-0 h-full w-full object-cover', imgClassName, showVideo ? 'opacity-0' : 'opacity-100')}
      />
      {isMotionActive && state !== 'static' && (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          preload={priority ? 'auto' : 'metadata'}
          aria-hidden="true"
          tabIndex={-1}
          onError={() => setState('static')}
          onStalled={() => setState('static')}
          className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', imgClassName, showVideo ? 'opacity-100' : 'opacity-0')}
        />
      )}
    </div>
  );
}

interface MediaImageProps {
  src: string;
  /** jpg 回退，webp 加载失败时使用。 */
  fallbackSrc?: string;
  alt: string;
  aspectRatio: string;
  className?: string;
  containerClassName?: string;
  imgClassName?: string;
  priority?: boolean;
}

/**
 * 正文插图：固定宽高比避免布局跳动，webp→jpg 两级回退，失败给出可重试提示。
 */
export function MediaImage({
  src,
  fallbackSrc,
  alt,
  aspectRatio,
  className = '',
  containerClassName = '',
  imgClassName = '',
  priority = false,
}: MediaImageProps) {
  const [imageState, setImageState] = useState<{ forSrc: string; currentSrc: string; failed: boolean; loaded: boolean }>(() => ({
    forSrc: src,
    currentSrc: src,
    failed: false,
    loaded: false,
  }));
  // 派生状态：src 变化时按 React 官方模式在渲染期重置，避免在 effect 中同步 setState。
  const state = imageState.forSrc === src ? imageState : { forSrc: src, currentSrc: src, failed: false, loaded: false };

  return (
    <figure className={cn('relative overflow-hidden', className, containerClassName)} style={{ aspectRatio }}>
      {!state.failed ? (
        <img
          key={state.currentSrc}
          src={state.currentSrc}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onLoad={() => setImageState((value) => ({ ...value, forSrc: src, loaded: true }))}
          onError={() => {
            setImageState((value) => {
              if (fallbackSrc && value.currentSrc !== fallbackSrc) {
                return { ...value, forSrc: src, currentSrc: fallbackSrc, loaded: false };
              }
              return { ...value, forSrc: src, failed: true };
            });
          }}
          className={cn('h-full w-full object-cover transition-opacity duration-500', imgClassName, state.loaded ? 'opacity-100' : 'opacity-0')}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-nc-bg-secondary px-4 text-center text-xs text-nc-text-muted" role="img" aria-label={alt}>
          {alt}
        </div>
      )}
    </figure>
  );
}
