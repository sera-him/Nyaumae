import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Download,
  ExternalLink,
  Globe2,
  HardDrive,
  LoaderCircle,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router';
import { getLocale } from '@/lib/i18n';
import { conversationRepository } from '@/conversation/storage';
import type { AiConfig } from '@/conversation/types';
import { browserSupportsLocalAI, prepareBrowserModel, testModelConnection } from '@/conversation/modelAdapters';
import { downloadArrayBufferWithProgress, formatModelBytes } from '@/conversation/modelDownload';
import { safeErrorMessage } from '@/conversation/privacy';
import {
  localConfigFor,
  pickLocalModel,
  probeLocalRuntimes,
  reachableRuntime,
  type LocalRuntimeProbe,
} from '@/conversation/localRuntimeProbe';
import { detectInstallerPlatform, downloadInstaller, installerFileName, siteOrigins } from '@/conversation/oneClickInstaller';
import { LOCAL_MODEL_TIERS } from '@/conversation/localModelCatalog';
import { isSiteBrowserModel, clearSiteModelCache, loadSiteModel, siteModelBytes, siteModelCacheInfo, siteModelDisplayName, siteModelProvider, siteModelWeightsAbsoluteUrls, siteModelWeightsUrls } from '@/conversation/siteModels';
import './OneClickAiSetup.css';

type Phase = 'checking' | 'ready' | 'empty' | 'waiting' | 'connecting' | 'browser' | 'connected' | 'error';

interface ModelOption {
  model: string;
  label: string;
  note: string;
}

const MODEL_OPTIONS: ModelOption[] = [
  { model: 'qwen2.5:3b', label: '轻量 3B', note: '约 1.9 GB，老电脑也能跑' },
  { model: 'qwen3:4b', label: '均衡 4B', note: '约 2.5 GB，日常对话推荐' },
  { model: 'qwen2.5:7b', label: '更强 7B', note: '约 4.7 GB，内存 16 GB 以上更合适' },
];

const MODEL_OPTIONS_EN: ModelOption[] = [
  { model: 'qwen2.5:3b', label: 'Light 3B', note: '~1.9 GB, runs on older machines' },
  { model: 'qwen3:4b', label: 'Balanced 4B', note: '~2.5 GB, recommended for daily chat' },
  { model: 'qwen2.5:7b', label: 'Stronger 7B', note: '~4.7 GB, best with 16 GB RAM or more' },
];

/** 本站自己训练的浏览器模型：权重就在站点里，直接加载，不需要任何环境。 */
const OWN_MODELS = [
  { id: 'nyaumae-v1.1', label: 'Nyaumae V1.1', note: '147.9 MB · 旗舰模型' },
  { id: 'nyaumae-v1', label: 'Nyaumae V1', note: '15.0 MB · 轻量' },
  { id: 'nyaumae-gpt-storyteller-5m', label: 'Nyaumae-Storyteller 5.0M', note: '18.6 MB · 新版故事模型' },
  { id: 'nyaumae-gpt-storyteller-0.94m', label: 'Nyaumae-Storyteller 0.94M', note: '3.5 MB · 故事模型' },
  { id: 'nyaumae-charlstm-1.25m', label: 'Nyaumae-Gibberisher 1.25M', note: '4.6 MB · 改进版' },
  { id: 'nyaumae-charlstm-0.56m', label: 'Nyaumae-Gibberisher 0.56M', note: '2.3 MB · 原版' },
];

const OWN_MODELS_EN = [
  { id: 'nyaumae-v1.1', label: 'Nyaumae V1.1', note: '147.9 MB · flagship' },
  { id: 'nyaumae-v1', label: 'Nyaumae V1', note: '15.0 MB · light' },
  { id: 'nyaumae-gpt-storyteller-5m', label: 'Nyaumae-Storyteller 5.0M', note: '18.6 MB · new storyteller' },
  { id: 'nyaumae-gpt-storyteller-0.94m', label: 'Nyaumae-Storyteller 0.94M', note: '3.5 MB · storyteller' },
  { id: 'nyaumae-charlstm-1.25m', label: 'Nyaumae-Gibberisher 1.25M', note: '4.6 MB · improved' },
  { id: 'nyaumae-charlstm-0.56m', label: 'Nyaumae-Gibberisher 0.56M', note: '2.3 MB · original' },
];

function deviceMemory(): number | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
}

function defaultModel(): string {
  const memoryGb = deviceMemory();
  if ((memoryGb ?? 8) >= 8) return 'qwen3:4b';
  return 'qwen2.5:3b';
}

interface OneClickAiSetupProps {
  config: AiConfig;
  onSaved: (config: AiConfig) => void;
  /** 打开页面下方的「手动配置」，可要求直接落在云端模式。 */
  onOpenManual: (mode?: 'cloud') => void;
}

export default function OneClickAiSetup({ config, onSaved, onOpenManual }: OneClickAiSetupProps) {
  const _en = getLocale() === 'en';
  const models = _en ? MODEL_OPTIONS_EN : MODEL_OPTIONS;

  const configRef = useRef(config);
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    configRef.current = config;
    onSavedRef.current = onSaved;
  }, [config, onSaved]);

  const [phase, setPhase] = useState<Phase>('checking');
  const [probes, setProbes] = useState<LocalRuntimeProbe[]>([]);
  const [status, setStatus] = useState('');
  const [connected, setConnected] = useState<{ label: string; model: string } | null>(
    config.enabled ? { label: config.providerLabel || config.provider, model: config.model } : null,
  );
  const [installModel, setInstallModel] = useState(defaultModel);
  const [browserProgress, setBrowserProgress] = useState<number | null>(null);
  const [browserText, setBrowserText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [downloadName, setDownloadName] = useState('');
  /** 检测到多个模型时，记住页面上选中的那个，别让自动选型悄悄换掉用户的模型。 */
  const [modelChoice, setModelChoice] = useState('');
  /** 云端已经在用的用户，默认不推「本机没 AI」，点「改用本地」才进入安装流程。 */
  const [localIntent, setLocalIntent] = useState(false);
  /** 本站模型：默认选 V1.1（旗舰模型），点一下在浏览器里加载。 */
  const [ownModel, setOwnModel] = useState('nyaumae-v1.1');
  const [ownLoading, setOwnLoading] = useState(false);
  const [ownStage, setOwnStage] = useState('');
  const [ownProgress, setOwnProgress] = useState<number | null>(null);
  const [ownFileDownload, setOwnFileDownload] = useState<{ progress: number | null; stage: string } | null>(null);
  /** 选中的本站权重在本机存了没有；存过就不该再看到一次下载。model 字段用来判断这条状态属于谁。 */
  const [ownCache, setOwnCache] = useState<{ model: string; cachedBytes: number; complete: boolean; persistent: boolean } | null>(null);

  const platform = detectInstallerPlatform();
  const webGpuReady = browserSupportsLocalAI();
  const busyRef = useRef(false);
  /** 异步查缓存回来时，用它判断用户是不是已经换了别的模型。 */
  const ownModelRef = useRef('nyaumae-v1.1');
  const ownDownloadRef = useRef(false);
  const browserAbortRef = useRef<AbortController | null>(null);
  const ownAbortRef = useRef<AbortController | null>(null);
  const ownFileAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    browserAbortRef.current?.abort();
    ownAbortRef.current?.abort();
    ownFileAbortRef.current?.abort();
  }, []);

  /** 只读一次本机存储，用来在按钮旁边显示「已存好，不用再下载」。 */
  const refreshOwnCache = useCallback(async (model: string) => {
    try {
      const info = await siteModelCacheInfo(model);
      // 查询是异步的，回来时用户可能已经换了模型，那种结果直接丢掉。
      if (model !== ownModelRef.current) return;
      setOwnCache(info ? { model, ...info } : null);
    } catch {
      setOwnCache(null);
    }
  }, []);

  useEffect(() => {
    ownModelRef.current = ownModel;
    // 读的是浏览器本机存储（IndexedDB）这个外部系统，只能在挂载和换模型后查一次。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshOwnCache(ownModel);
  }, [ownModel, refreshOwnCache]);

  /**
   * 选模型的优先级：当前配置里正在用的那个（只要它还在本机模型列表里）>
   * 按设备内存推荐的最大可跑模型 > 列表里的第一个。
   * 这样用户自己命名、自己训的模型不会被一键流程默默替换掉。
   */
  const preferredModel = useCallback((models: string[]) => {
    const current = configRef.current;
    if (current.provider === 'local' && models.includes(current.model)) return current.model;
    return pickLocalModel(models, deviceMemory());
  }, []);

  const connectTo = useCallback(async (probe: LocalRuntimeProbe, modelOverride?: string) => {
    if (busyRef.current) return;
    const model = modelOverride || preferredModel(probe.models);
    if (!model) {
      setPhase('empty');
      setStatus(_en
        ? `${probe.label} is running but no model is installed yet. The installer below will also download one.`
        : `${probe.label} 正在运行，但还没有下载模型。下面的安装包会顺手帮你下载一个。`);
      return;
    }
    busyRef.current = true;
    setPhase('connecting');
    setStatus(_en ? `Connecting to ${probe.label} · ${model}…` : `正在连接 ${probe.label} · ${model}…`);
    setErrorText('');
    try {
      const next = localConfigFor(probe, model, configRef.current);
      await testModelConnection(next);
      const saved = conversationRepository.saveAiConfig(next);
      onSavedRef.current(saved);
      setConnected({ label: probe.label, model });
      setModelChoice(model);
      setPhase('connected');
      setStatus(_en ? 'Connected. You can start chatting.' : '已连接，可以开始对话了。');
    } catch (error) {
      setErrorText(safeErrorMessage(error));
      setPhase('error');
      setStatus(_en ? 'The service answered but the model test failed.' : '服务有响应，但模型测试没通过。');
    } finally {
      busyRef.current = false;
    }
  }, [_en, preferredModel]);

  const detect = useCallback(async (autoConnect: boolean) => {
    if (busyRef.current) return;
    const results = await probeLocalRuntimes(2_500);
    setProbes(results);
    const hit = reachableRuntime(results);
    if (hit && hit.models.length) {
      if (autoConnect) {
        await connectTo(hit);
        return;
      }
      if (configRef.current.enabled && configRef.current.baseUrl.replace(/\/+$/, '') === hit.baseUrl) {
        setConnected({ label: hit.label, model: configRef.current.model });
        setModelChoice(configRef.current.model);
        setPhase('connected');
        setStatus(_en ? 'Connected.' : '已连接。');
        return;
      }
      setPhase('ready');
      setModelChoice(preferredModel(hit.models));
      setStatus(_en
        ? `${hit.label} detected with ${hit.models.length} model${hit.models.length > 1 ? 's' : ''}.`
        : `检测到 ${hit.label}，已安装 ${hit.models.length} 个模型。`);
      return;
    }
    if (hit) {
      setPhase('empty');
      setStatus(_en
        ? `${hit.label} is running but no model is installed yet.`
        : `${hit.label} 正在运行，但还没有下载模型。`);
      return;
    }
    setPhase('empty');
    setStatus(_en
      ? 'No local AI is running on this computer yet.'
      : '这台电脑上还没有可用的本地 AI 服务。');
  }, [_en, connectTo, preferredModel]);

  useEffect(() => {
    // 放到下一轮事件循环再探测：避免 effect 内同步 setState 造成级联渲染。
    const timer = window.setTimeout(() => { void detect(false); }, 0);
    return () => window.clearTimeout(timer);
  }, [detect]);

  /** 手动「重新检测」：先把状态切到检查中，再走同一套探测。 */
  const recheck = () => {
    setPhase('checking');
    setStatus('');
    void detect(false);
  };

  // 安装期间不需要用户回到页面手动刷新：每 3 秒探一次，服务一就绪就自动接上。
  useEffect(() => {
    if (phase !== 'empty' && phase !== 'waiting') return;
    const timer = window.setInterval(() => { void detect(true); }, 3_000);
    return () => window.clearInterval(timer);
  }, [phase, detect]);

  const handlePrimary = () => {
    if (phase === 'ready') {
      const hit = reachableRuntime(probes);
      if (hit) void connectTo(hit, modelChoice || undefined);
      return;
    }
    if (phase === 'empty' || phase === 'waiting') {
      handleDownload();
      return;
    }
    void detect(true);
  };

  const handleDownload = () => {
    const name = downloadInstaller(platform, { model: installModel, origins: siteOrigins() });
    setDownloadName(name);
    setPhase('waiting');
    setStatus(_en
      ? 'Waiting for the local service to come up. It will connect automatically.'
      : '正在等待本地服务启动，装好后会自动连上。');
  };

  const startBrowserModel = async () => {
    if (!webGpuReady || busyRef.current) return;
    busyRef.current = true;
    setPhase('browser');
    setBrowserProgress(0);
    setBrowserText('');
    const controller = new AbortController();
    browserAbortRef.current = controller;
    try {
      const model = LOCAL_MODEL_TIERS.find((tier) => tier.id === '1b')?.browserModel ?? 'Llama-3.2-1B-Instruct-q4f16_1-MLC';
      await prepareBrowserModel(model, (progress, text) => {
        setBrowserProgress(progress);
        setBrowserText(text);
      }, controller.signal);
      const next: AiConfig = {
        ...configRef.current,
        enabled: true,
        provider: 'browser',
        providerLabel: _en ? 'Browser WebGPU' : '浏览器 WebGPU',
        baseUrl: 'browser://webgpu',
        model,
        apiKey: undefined,
        timeoutMs: Math.max(configRef.current.timeoutMs, 120_000),
        updatedAt: new Date().toISOString(),
      };
      const saved = conversationRepository.saveAiConfig(next);
      onSaved(saved);
      setConnected({ label: _en ? 'In-browser model' : '浏览器内模型', model: _en ? 'Llama 3.2 1B' : 'Llama 3.2 1B' });
      setPhase('connected');
      setStatus(_en ? 'Model cached. You can chat offline now.' : '模型已缓存到浏览器，现在可以离线对话。');
    } catch (error) {
      setErrorText(safeErrorMessage(error));
      setPhase('error');
      setStatus(_en ? 'The browser model could not start.' : '浏览器模型没能启动。');
    } finally {
      busyRef.current = false;
      browserAbortRef.current = null;
      setBrowserProgress(null);
    }
  };

  const runOwnModel = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    const controller = new AbortController();
    ownAbortRef.current = controller;
    setOwnLoading(true);
    setOwnProgress(0);
    setOwnStage(_en ? 'Starting weights download…' : '正在开始下载权重…');
    setErrorText('');
    setStatus(_en ? 'Loading the site model…' : '正在加载本站模型…');
    try {
      await loadSiteModel(ownModel, (stage) => {
        if (stage === 'fetch') setOwnStage(_en ? 'Downloading weights…' : '正在下载权重…');
        else if (stage === 'parse') setOwnStage(_en ? 'Reading weights…' : '正在读取权重…');
        else setOwnStage(_en ? 'Ready' : '已就绪');
      }, (progress) => {
        if (progress.ratio !== null) setOwnProgress(progress.ratio * 100);
        if (progress.stage === 'fetch') {
          const total = progress.totalBytes === null
            ? (_en ? 'unknown size' : '大小未知')
            : formatModelBytes(progress.totalBytes);
          setOwnStage(_en
            ? `Downloading ${formatModelBytes(progress.loadedBytes)} / ${total}`
            : `正在下载 ${formatModelBytes(progress.loadedBytes)} / ${total}`);
        } else if (progress.stage === 'parse') {
          setOwnProgress(100);
          setOwnStage(_en ? 'Download complete, reading weights…' : '下载完成，正在读取权重…');
        } else {
          setOwnProgress(100);
          setOwnStage(_en ? 'Weights ready, testing…' : '权重已就绪，正在试跑…');
        }
      }, controller.signal);
      setOwnStage(_en ? 'Testing…' : '正在试跑…');
      const next: AiConfig = {
        ...configRef.current,
        enabled: true,
        provider: 'browser',
        providerLabel: siteModelProvider(ownModel),
        baseUrl: 'browser://site-model',
        model: ownModel,
        apiKey: undefined,
        timeoutMs: Math.max(configRef.current.timeoutMs, 120_000),
        updatedAt: new Date().toISOString(),
      };
      await testModelConnection(next);
      const saved = conversationRepository.saveAiConfig(next);
      // 先让面板变成「已连接」，再通知设置页同步状态；
      // 设置页整页重渲染较重，不应挡在用户看到结果之前。
      setConnected({ label: siteModelProvider(ownModel), model: siteModelDisplayName(ownModel) });
      setModelChoice(ownModel);
      setPhase('connected');
      setStatus(_en ? 'Loaded in this browser. You can start chatting.' : '已在本浏览器加载，可以开始对话了。');
      await new Promise((resolve) => setTimeout(resolve, 0));
      onSavedRef.current(saved);
    } catch (error) {
      setErrorText(safeErrorMessage(error));
      setPhase('error');
      setStatus(_en ? 'The site model could not start.' : '本站模型没能启动。');
    } finally {
      busyRef.current = false;
      ownAbortRef.current = null;
      setOwnLoading(false);
      setOwnStage('');
      setOwnProgress(null);
      // 加载成功后权重已经落到本机，刷新一下提示，别让用户以为下次还得再下一遍。
      void refreshOwnCache(ownModel);
    }
  };

  const clearOwnWeights = async (model: string) => {
    await clearSiteModelCache(model);
    await refreshOwnCache(model);
  };

  const downloadOwnWeights = async () => {
    const paths = siteModelWeightsAbsoluteUrls(ownModel);
    if (!paths.length || ownDownloadRef.current) return;
    ownDownloadRef.current = true;
    const controller = new AbortController();
    ownFileAbortRef.current = controller;
    setErrorText('');
    setOwnFileDownload({ progress: null, stage: _en ? 'Starting weight download…' : '正在开始下载权重…' });
    try {
      await downloadArrayBufferWithProgress(
        paths,
        `${ownModel}.npz`,
        (progress) => {
          const total = progress.totalBytes === null
            ? (_en ? 'unknown size' : '大小未知')
            : formatModelBytes(progress.totalBytes);
          setOwnFileDownload({
            progress: progress.ratio === null ? null : progress.ratio * 100,
            stage: _en
              ? `Downloading ${formatModelBytes(progress.loadedBytes)} / ${total}`
              : `正在下载 ${formatModelBytes(progress.loadedBytes)} / ${total}`,
          });
        },
        siteModelBytes(ownModel),
        controller.signal,
      );
      setOwnFileDownload({ progress: 100, stage: _en ? 'Saved to your downloads folder.' : '已保存到下载目录。' });
      window.setTimeout(() => {
        setOwnFileDownload((current) => (current?.progress === 100 ? null : current));
      }, 3000);
    } catch (error) {
      setErrorText(safeErrorMessage(error));
      setOwnFileDownload(null);
    } finally {
      ownFileAbortRef.current = null;
      ownDownloadRef.current = false;
    }
  };

  const installerHint = platform === 'macos'
    ? (_en ? 'Double-click the downloaded .command. If macOS blocks it, right-click and choose Open.' : '双击下载的 .command 文件；若 macOS 拦截，右键选择「打开」。')
    : platform === 'linux'
      ? (_en ? 'Run it in a terminal: bash ~/Downloads/nyaumae-one-click-ai.sh (asks for sudo).' : '在终端运行：bash ~/Downloads/nyaumae-one-click-ai.sh（会要求 sudo 权限）。')
      : (_en ? 'Double-click the downloaded .bat. If Windows asks, choose "Keep".' : '双击下载的 .bat；Windows 提示时选择「保留」。');

  const showCloudCard = config.enabled && config.provider === 'openai-compatible' && !localIntent && phase !== 'connected';
  const showBrowserCard = config.enabled && config.provider === 'browser' && !localIntent && phase !== 'connected';
  const ownBrowserActive = showBrowserCard && isSiteBrowserModel(config.model);
  const ownModels = _en ? OWN_MODELS_EN : OWN_MODELS;
  const showActiveCard = showCloudCard || showBrowserCard;
  const isReady = phase === 'connected' || showActiveCard;
  const localConnected = phase === 'connected' && config.provider === 'local';
  const readyHit = reachableRuntime(probes);
  const readyModels = readyHit?.models ?? [];

  /**
   * 不自动预取默认权重：用户点「在浏览器里运行」时应看到真实的字节下载进度，
   * 而不是因为后台已经下完而直接跳到 100%。
   */

  return (
    <section className={`ai-quick-start${isReady ? ' is-connected' : ''}`} id="quick" data-motion-reveal>
      <div className="ai-quick-glow" aria-hidden="true" />
      <header className="ai-quick-head">
        <div>
          <p className="ai-quick-eyebrow">ONE-CLICK AI</p>
          <h2>{showCloudCard
            ? (_en ? 'Cloud AI is already on' : '云端 AI 已启用')
            : ownBrowserActive
              ? (_en ? 'The site model is on' : '本站模型已启用')
              : showBrowserCard
                ? (_en ? 'In-browser AI is already on' : '浏览器 AI 已启用')
                : (_en ? 'Turn on AI in one click' : '一键开启 AI')}</h2>
          <p>{showCloudCard
            ? (_en
              ? `Using ${config.providerLabel || 'a cloud provider'} · ${config.model}. Switch to a free, offline local model anytime.`
              : `正在使用 ${config.providerLabel || '云端服务'} · ${config.model}。想换成免费、可离线的本地模型，随时可以切。`)
            : ownBrowserActive
              ? (_en
                ? `${siteModelProvider(config.model)} is running in this page. The few-MB weights are fetched once, then the browser reuses them.`
                : `${siteModelProvider(config.model)} 正在这个页面里跑。几 MB 权重只取一次，之后浏览器会复用。`)
              : showBrowserCard
                ? (_en
                  ? 'The model is cached in this browser, so chat works without a local service. You can also switch to a local model.'
                  : '模型已缓存在浏览器里，不开本地服务也能直接对话。也可以换成跑在本机的模型。')
                : (_en
                  ? 'No environment setup, no terminal commands. Click once and the page handles the rest.'
                  : '不用装环境、不用敲命令。点一下，剩下的交给页面。')}</p>
        </div>
        <span className="ai-quick-badge"><Zap />{_en ? 'One click' : '一键'}</span>
      </header>

      <div className="ai-quick-actions">
        {showActiveCard ? (
          <>
            <Link className="ai-quick-primary" to="/chat"><Sparkles />{_en ? 'Start chatting' : '开始对话'}<ArrowRight /></Link>
            <button
              type="button"
              className="ai-quick-secondary"
              onClick={() => { setLocalIntent(true); setPhase('checking'); void detect(true); }}
            >
              <HardDrive />{_en ? 'Switch to a local model' : '改用本地模型（一键）'}
            </button>
          </>
        ) : phase === 'connected' ? (
          <>
            <Link className="ai-quick-primary" to="/chat"><Sparkles />{_en ? 'Start chatting' : '开始对话'}<ArrowRight /></Link>
            <button type="button" className="ai-quick-secondary" onClick={recheck}>
              <RefreshCw />{_en ? 'Check again' : '重新检测'}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="ai-quick-primary"
              onClick={handlePrimary}
              disabled={phase === 'checking' || phase === 'connecting' || phase === 'browser'}
              data-motion-ripple="true"
            >
              {phase === 'checking' || phase === 'connecting'
                ? <LoaderCircle className="is-spinning" data-motion-loop />
                : <Zap />}
              {phase === 'ready'
                ? (_en ? 'Connect now' : '立即连接')
                : phase === 'connecting'
                  ? (_en ? 'Connecting…' : '正在连接…')
                  : phase === 'empty'
                    ? (_en ? 'Download the installer' : '下载一键安装包')
                    : phase === 'waiting'
                      ? (_en ? 'Download again' : '重新下载安装包')
                      : (_en ? 'Set up local AI in one click' : '一键开启本地 AI')}
            </button>
            <button
              type="button"
              className="ai-quick-secondary"
              onClick={() => void startBrowserModel()}
              disabled={!webGpuReady || phase === 'browser' || phase === 'connecting'}
              title={webGpuReady ? '' : (_en ? 'This browser has no WebGPU. Use Chrome or Edge.' : '当前浏览器没有可用的 WebGPU，请用 Chrome 或 Edge。')}
            >
              <Globe2 />{phase === 'browser' ? (_en ? 'Downloading…' : '正在下载…') : (_en ? 'Run Llama 1B in the browser' : '浏览器跑 Llama 1B（约 800MB）')}
            </button>
          </>
        )}
      </div>

      <div className="ai-quick-status" role="status" aria-live="polite">
        {isReady ? <CheckCircle2 /> : phase === 'error' ? <CircleAlert /> : phase === 'checking' ? <LoaderCircle className="is-spinning" data-motion-loop /> : <Monitor />}
        <div>
          {showCloudCard ? (
            <>
              <strong>{_en ? 'Cloud AI is active' : '云端 AI 运行中'} · {config.providerLabel || 'OpenAI'}</strong>
              <span>{config.model}</span>
            </>
          ) : ownBrowserActive ? (
            <>
              <strong>{_en ? 'Site model running' : '本站模型运行中'} · {_en ? 'browser' : '浏览器内'}</strong>
              <span>{siteModelDisplayName(config.model)}</span>
            </>
          ) : showBrowserCard ? (
            <>
              <strong>{_en ? 'In-browser AI is active' : '浏览器 AI 运行中'} · WebGPU</strong>
              <span>{config.model}</span>
            </>
          ) : connected && phase === 'connected' ? (
            <>
              <strong>{_en ? 'Connected' : '已连接'} · {connected.label}</strong>
              <span>{connected.model}</span>
            </>
          ) : (
            <>
              <strong>{status || (_en ? 'Checking this computer…' : '正在检查这台电脑…')}</strong>
              {phase === 'ready' && <span>{_en ? 'Click "Connect now" — no other setup needed.' : '点「立即连接」即可，不需要再做别的。'}</span>}
              {phase === 'waiting' && <span>{_en ? 'Keep the installer window open. This page checks every 3 seconds.' : '保持安装窗口开着，本页每 3 秒自动检测一次。'}</span>}
              {errorText && phase === 'error' && <span className="ai-quick-error-text">{errorText}</span>}
            </>
          )}
        </div>
        {!showActiveCard && phase !== 'connected' && phase !== 'checking' && (
          <button type="button" className="ai-quick-mini" onClick={recheck}>
            <RefreshCw />{_en ? 'Check again' : '重新检测'}
          </button>
        )}
      </div>

      {(phase === 'ready' || localConnected) && readyModels.length > 1 && (
        <div className="ai-quick-model-pick">
          <span>{_en ? 'Use installed model' : '使用已安装的模型'}</span>
          <select
            value={modelChoice || (localConnected ? config.model : '')}
            onChange={(event) => {
              const next = event.target.value;
              setModelChoice(next);
              if (phase === 'connected' && readyHit) void connectTo(readyHit, next);
            }}
            aria-label={_en ? 'Choose which installed model to use' : '选择要使用的已安装模型'}
          >
            {readyModels.map((model) => <option key={model} value={model}>{model}</option>)}
          </select>
        </div>
      )}

      {phase === 'browser' && (
        <div className="ai-quick-browser">
          <div className="ai-quick-progress"><span style={{ width: `${browserProgress ?? 0}%` }} /></div>
          <p><strong>{browserProgress ?? 0}%</strong>{browserText || (_en ? 'Preparing model files…' : '正在准备模型文件…')}</p>
          <button type="button" className="ai-quick-mini" onClick={() => browserAbortRef.current?.abort()}>
            {_en ? 'Cancel' : '取消'}
          </button>
        </div>
      )}

      {((phase === 'empty' || phase === 'waiting') || ownBrowserActive) && (
        <>
          <div className="ai-quick-own">
            <div className="ai-quick-own-head">
              <span className="ai-quick-own-icon"><Sparkles /></span>
              <div>
                <strong>{_en ? 'Try the site\'s own model — zero install' : '先试本站自己的模型 · 零安装'}</strong>
                <small>{_en
                  ? 'Nyaumae models (Gibberisher and Storyteller), from a few MB up to 18.6 MB. They run right in this page: no Python, no terminal, no local service.'
                  : 'Nyaumae 自研模型（Gibberisher / Storyteller），从几 MB 到 18.6 MB，直接在这个页面里跑：不用 Python、不用终端、不用起服务。'}</small>
              </div>
            </div>
            <div className="ai-quick-own-row">
              <select
                value={ownModel}
                onChange={(event) => {
                  setOwnModel(event.target.value);
                  setOwnFileDownload(null);
                }}
                disabled={ownLoading}
                aria-label={_en ? 'Choose a site model' : '选择本站模型'}
              >
                {ownModels.map((option) => (
                  <option key={option.id} value={option.id}>{option.label} — {option.note}</option>
                ))}
              </select>
              <button type="button" className="ai-quick-own-run" onClick={() => void runOwnModel()} disabled={ownLoading}>
                {ownLoading ? <LoaderCircle className="is-spinning" data-motion-loop /> : <Zap />}
                {ownLoading ? (ownStage || (_en ? 'Loading…' : '正在加载…')) : (_en ? 'Run in this browser' : '在浏览器里运行')}
              </button>
              {ownLoading && (
                <button type="button" className="ai-quick-own-run ai-quick-own-cancel" onClick={() => ownAbortRef.current?.abort()}>
                  <Square />{_en ? 'Cancel' : '取消'}
                </button>
              )}
            </div>
            {ownLoading && (
              <div className="ai-quick-own-progress">
                <div className="ai-quick-progress"><span style={{ width: `${ownProgress ?? 0}%` }} /></div>
                <p><strong>{Math.round(ownProgress ?? 0)}%</strong>{ownStage || (_en ? 'Loading…' : '正在加载…')}</p>
              </div>
            )}
            <div className="ai-quick-own-foot">
              <a
                href={`${import.meta.env.BASE_URL}${siteModelWeightsUrls(ownModel)?.[0] ?? ''}`}
                download
                onClick={(event) => {
                  event.preventDefault();
                  void downloadOwnWeights();
                }}
                aria-label={_en ? 'Download weights with progress' : '显示进度下载权重'}
              >
                <Download />{_en ? 'Download weights (.npz)' : '下载权重 .npz'}
              </a>
              <span>{_en ? 'The weights stay on your device.' : '权重只留在你自己的设备上。'}</span>
            </div>
            {ownCache?.complete && ownCache.model === ownModel && (
              <p className="ai-quick-own-cached">
                <HardDrive />
                <span>{_en
                  ? `Already stored on this device (${formatModelBytes(ownCache.cachedBytes)}). It loads without downloading again.`
                  : `本机已存好 ${formatModelBytes(ownCache.cachedBytes)}，下次打开不用再下载。`}</span>
                <button
                  type="button"
                  className="ai-quick-mini"
                  onClick={() => void clearOwnWeights(ownModel)}
                  aria-label={_en ? 'Clear the stored weights' : '清除本机权重'}
                >
                  <RefreshCw />{_en ? 'Clear' : '清除'}
                </button>
              </p>
            )}
            {ownFileDownload && (
              <div className="ai-quick-own-progress ai-quick-own-file-progress">
                <div className="ai-quick-progress"><span style={{ width: `${ownFileDownload.progress ?? 0}%` }} /></div>
                <p>
                  {ownFileDownload.progress !== null && <strong>{Math.round(ownFileDownload.progress)}%</strong>}
                  {ownFileDownload.stage}
                </p>
                {ownFileDownload.progress !== 100 && (
                  <button type="button" className="ai-quick-mini" onClick={() => ownFileAbortRef.current?.abort()}>
                    <Square />{_en ? 'Cancel' : '取消'}
                  </button>
                )}
              </div>
            )}
          </div>
          {(phase === 'empty' || phase === 'waiting') && !showActiveCard && (
            <p className="ai-quick-or">{_en ? 'Or install a stronger local model:' : '或者，装一个更强的本地模型：'}</p>
          )}
        </>
      )}

      {(phase === 'empty' || phase === 'waiting') && !showActiveCard && (
        <div className="ai-quick-installer">
          <div className="ai-quick-installer-head">
            <span className="ai-quick-installer-icon"><Download /></span>
            <div>
              <strong>{_en ? 'Download the one-click installer' : '下载一键安装包'}</strong>
              <small>{installerHint}</small>
            </div>
          </div>

          <div className="ai-quick-model-options" role="radiogroup" aria-label={_en ? 'Model size' : '模型大小'}>
            {models.map((option) => (
              <button
                type="button"
                key={option.model}
                role="radio"
                aria-checked={installModel === option.model}
                className={installModel === option.model ? 'is-selected' : ''}
                onClick={() => setInstallModel(option.model)}
              >
                <strong>{option.label}</strong>
                <small>{option.note}</small>
                {installModel === option.model && <Check />}
              </button>
            ))}
          </div>

          <button type="button" className="ai-quick-download" onClick={handleDownload}>
            <Download />
            {_en ? `Download ${installerFileName(platform)}` : `下载 ${installerFileName(platform)}`}
          </button>
          {downloadName && phase === 'waiting' && (
            <p className="ai-quick-downloaded"><CheckCircle2 />{_en ? `Saved as ${downloadName}. Run it, then come back here.` : `已保存为 ${downloadName}，双击运行后回到本页即可。`}</p>
          )}

          <ol className="ai-quick-steps">
            <li><span>1</span><div><strong>{_en ? 'Run the downloaded file' : '双击运行下载的文件'}</strong><small>{_en ? 'It installs Ollama silently and downloads the model.' : '它会静默安装 Ollama，并下载你选的模型。'}</small></div></li>
            <li><span>2</span><div><strong>{_en ? 'Wait for it to finish' : '等它自己跑完'}</strong><small>{_en ? 'About 3–10 minutes, depending on your connection.' : '大约 3–10 分钟，取决于网速和模型大小。'}</small></div></li>
            <li><span>3</span><div><strong>{_en ? 'Come back to this page' : '回到本页'}</strong><small>{_en ? 'No refresh needed — it connects by itself.' : '不用刷新，几秒内会自动变成「已连接」。'}</small></div></li>
          </ol>

          <p className="ai-quick-note">
            <ShieldCheck />
            {_en
              ? 'The script only does three things: install Ollama, allow this site\'s address, and pull the model. It never deletes or overwrites models you already have; it only restarts Ollama so the new setting takes effect.'
              : '安装包只做三件事：安装 Ollama、放行本站在用的网址、下载模型。不会删除或覆盖你已有的模型，只会重启 Ollama 让放行设置生效。'}
          </p>
          <p className="ai-quick-hint">
            {_en
              ? 'If the browser asks whether this site may access your local network, choose Allow — otherwise the page cannot see the local model.'
              : '若浏览器询问「是否允许本站访问本地网络」，请选择允许，否则页面看不到本机模型。'}
          </p>
        </div>
      )}

      <footer className="ai-quick-foot">
        <button type="button" className="ai-quick-link" onClick={() => onOpenManual()}>
          <HardDrive />{_en ? 'Manual setup' : '手动配置'}
        </button>
        <button type="button" className="ai-quick-link" onClick={() => onOpenManual('cloud')}>
          <ExternalLink />{_en ? 'I have a cloud API key' : '我有云端 API Key'}
        </button>
        {probes.some((probe) => probe.reachable) && (
          <span className="ai-quick-detected">
            {probes.filter((probe) => probe.reachable).map((probe) => probe.label).join(' · ')}
          </span>
        )}
      </footer>
    </section>
  );
}
