import { useEffect, useMemo, useRef, useState } from 'react';
import { L } from '@/lib/translations/manual';

import type { CSSProperties, FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight, ArrowUpRight, BookOpen, Bot, BrainCircuit, Check, ChevronDown, ChevronRight,
  Compass, Copy, Edit3, Eraser, FileDown, Home, Menu, MessageCircle,
  MoreHorizontal, Plus, RotateCcw, Search, Send, Settings2, Shield, SmilePlus,
  Sparkles, Square, Trash2, UserRound, X, Zap,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { characters } from '@/data/characters';
import { conversationEngine } from '@/conversation/conversationEngine';
import { LEVEL_RULES, levelSystem } from '@/conversation/levelSystem';
import { memoryManager } from '@/conversation/memoryManager';
import { maskSecret } from '@/conversation/privacy';
import { conversationRepository } from '@/conversation/storage';
import { isSiteBrowserModel, preloadSiteModel, siteModelDisplayName } from '@/conversation/siteModels';
import type {
  Citation, Conversation, ConversationMode, Message, MessageStatus,
} from '@/conversation/types';
import { CHAT_STICKERS, parseMessageParts, stickerToken } from '@/conversation/stickers';
import ResponsiveImage, { THUMBNAIL_IMAGE_WIDTHS } from '@/components/ResponsiveImage';
import { readStorageValue, writeStorageValue } from '@/lib/browserStorage';
import { getMotionProfile } from '@/lib/motionPolicy';
import { getLocale } from '@/lib/i18n';
import { useAppViewportHeight } from '@/hooks/useAppViewportHeight';
import './ThemedChat.css';

type ChatTheme = 'ocean' | 'sweet' | 'aurora';

interface ThemedChatProps {
  theme: ChatTheme;
}

/** 流式打字渐显：最多给末尾这么多字符加 blur(6px)→0 的入场动画。 */
const STREAM_TAIL_CHARS = 14;
/** 相邻字符的动画错开间隔。 */
const STREAM_TAIL_STAGGER_MS = 30;

const themeCopy = {
  ocean: {
    brand: '星海甜梦',
    subtitle: 'STARRY SWEET DREAMS',
    assistant: '星海甜梦 AI',
    welcome: '今晚想从哪一颗星开始聊？',
    pet: '泡芙',
    petLine: '带着一小团甜梦来陪你啦～',
  },
  sweet: {
    brand: '甜梦小屋',
    subtitle: 'SWEET DREAM CHAT',
    assistant: '甜梦 AI',
    welcome: '今天想聊些什么呢？',
    pet: '泡芙',
    petLine: '把好心情分给你一点～',
  },
  aurora: {
    brand: '极光星语',
    subtitle: 'AURORA STARLIGHT',
    assistant: '极光 AI',
    welcome: '在极光下，想从哪一颗星开始聊？',
    pet: '泡芙',
    petLine: '把夜空里最亮的极光分你一半～',
  },
} as const;

const suggestions = [
  ['🌌', '探索世界观', '带我看看这个世界', '请介绍一下站内的世界观入口。'],
  ['📖', '寻找故事', '有什么故事可以读？', '这个网站有哪些故事可以阅读？'],
  ['✨', '认识角色', '从主要角色开始', '请介绍几位主要角色，并附上站内来源。'],
] as const;

const SELECTED_CHAT_KEY = 'nyaumae:chat-selected:v1';
const CHAT_DRAFTS_KEY = 'nyaumae:chat-drafts:v1';
const AFFECTION_KEY = 'nyaumae:chat-affection:v1';
const MAX_INPUT_LENGTH = 8_000;
const STICKER_PANEL_CSS_VARIABLES = [
  '--oc-surface-2', '--oc-line', '--oc-shadow', '--oc-ink', '--oc-ink-faint', '--oc-ink-muted', '--oc-hover-sticker',
] as const;

const MODE_LABELS: Record<ConversationMode, string> = {
  'website-assistant': '网站助手',
  character: '角色对话',
  'story-query': '故事查询',
  'nctb-proctor': 'NCTB 主试',
  'game-assistant': '游戏助手',
  creative: '创作模式',
};

const MODE_OPTIONS = Object.entries(MODE_LABELS) as Array<[ConversationMode, string]>;
const NCTB_PROCTOR_TITLE = 'NCTB 认知实验主试';

interface ChatDeepLink {
  mode: ConversationMode | null;
  prompt: string;
}

function displayModelName(model: string): string {
  return siteModelDisplayName(model);
}

function readChatDeepLink(search: string): ChatDeepLink {
  const params = new URLSearchParams(search);
  const rawMode = params.get('mode');
  const mode = rawMode && Object.prototype.hasOwnProperty.call(MODE_LABELS, rawMode)
    ? rawMode as ConversationMode
    : null;
  return {
    mode,
    prompt: params.get('prompt')?.trim().slice(0, 200) ?? '',
  };
}

function deepLinkConversationTitle(mode: ConversationMode, prompt: string): string {
  if (mode === 'nctb-proctor') return NCTB_PROCTOR_TITLE;
  return prompt.slice(0, 36) || MODE_LABELS[mode];
}

function shouldNormalizeNctbTitle(title: string): boolean {
  return ['New conversation', '新对话', '网站助手', 'NCTB 监考'].includes(title);
}

const STATUS_LABELS: Record<MessageStatus, string> = {
  pending: '等待中',
  streaming: '生成中',
  completed: '已完成',
  stopped: '已停止',
  failed: '发送失败',
};

const LEVEL_NAMES: Record<number, string> = {
  1: '初醒者',
  2: '观察者',
  3: '寻路者',
  4: '共鸣者',
  5: '星图守护者',
  6: '世界绘图师',
};

type ConfirmationState =
  | { type: 'rename'; value: string }
  | { type: 'delete' | 'clear' }
  | null;

function readLocalValue(key: string): string {
  if (typeof window === 'undefined') return '';
  return readStorageValue(key).value ?? '';
}

function writeLocalValue(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  writeStorageValue(key, value);
}

function readDrafts(): Record<string, string> {
  try {
    const raw = readLocalValue(CHAT_DRAFTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? parsed as Record<string, string> : {};
  } catch {
    return {};
  }
}

function readAffection(): number {
  const value = Number(readLocalValue(AFFECTION_KEY));
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : 78;
}

function formatTime(value: string): string {
  try {
    const date = new Date(value);
    const today = new Date();
    const sameDay = date.toDateString() === today.toDateString();
    return new Intl.DateTimeFormat('zh-CN', sameDay
      ? { hour: '2-digit', minute: '2-digit' }
      : { month: 'numeric', day: 'numeric' }).format(date);
  } catch {
    return '';
  }
}

function downloadFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function messageName(message: Message, assistant: string): string {
  if (message.role === 'user') return '你';
  if (message.role === 'assistant') return assistant;
  if (message.role === 'tool') return '工具';
  return '系统';
}

export default function ThemedChat({ theme }: ThemedChatProps) {
  const p = theme;
  const _en = getLocale() === 'en';
  const copy = themeCopy[theme];
  const location = useLocation();
  useAppViewportHeight();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState(() => readLocalValue(SELECTED_CHAT_KEY));
  const [messages, setMessages] = useState<Message[]>([]);
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>(readDrafts);
  const [input, setInput] = useState('');
  const [editingId, setEditingId] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  /** 流式气泡里「刚到达、要做 blur 渐显」的字符起点；-1 = 不动画。 */
  const [streamTailStart, setStreamTailStart] = useState(-1);
  const streamLengthRef = useRef(0);
  /** 哪条消息的复制按钮正在显示对勾；空串 = 无。2.5s 后自隐。 */
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [notice, setNotice] = useState('');
  const [citations, setCitations] = useState<Citation[]>([]);
  const [memoryIds, setMemoryIds] = useState<string[]>([]);
  const [showContext, setShowContext] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [stickerPanelStyle, setStickerPanelStyle] = useState<CSSProperties | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === 'undefined' || window.innerWidth > 820);
  const [affection, setAffection] = useState(readAffection);
  const [profile, setProfile] = useState(() => levelSystem.getProfile());
  const [isHydrated, setIsHydrated] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationState>(null);
  const abortRef = useRef<AbortController | null>(null);
  const chatRootRef = useRef<HTMLDivElement | null>(null);
  const chatScrollRef = useRef<HTMLElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const stickerPanelRef = useRef<HTMLElement | null>(null);
  const stickerPortalRef = useRef<HTMLDivElement | null>(null);
  const stickerButtonRef = useRef<HTMLButtonElement | null>(null);
  const controlsRef = useRef<HTMLElement | null>(null);
  const controlsButtonRef = useRef<HTMLButtonElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const selectedIdRef = useRef(selectedId);
  const isGeneratingRef = useRef(isGenerating);
  const atBottomRef = useRef(true);
  const dialogRef = useRef<HTMLElement | null>(null);
  const dialogTriggerRef = useRef<HTMLElement | null>(null);
  const dialogInputRef = useRef<HTMLInputElement | null>(null);
  const consumedDeepLinkRef = useRef('');

  const selectedConversation = conversations.find((conversation) => conversation.id === selectedId);
  const activeMode = selectedConversation?.mode ?? 'website-assistant';
  const selectedCharacter = selectedConversation?.characterId ?? '';
  const aiConfig = conversationRepository.getAiConfig();
  const visibleConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? conversations.filter((conversation) => conversation.title.toLocaleLowerCase().includes(query))
      : conversations;
  }, [conversations, search]);
  const currentRule = [...LEVEL_RULES].reverse().find((rule) => rule.level <= profile.aiLevel) ?? LEVEL_RULES[0];
  const nextRule = LEVEL_RULES.find((rule) => rule.level > profile.aiLevel);
  const pointsToNextLevel = nextRule ? Math.max(0, nextRule.requiredPoints - profile.interactionPoints) : 0;
  const levelProgress = nextRule
    ? Math.round(((profile.interactionPoints - currentRule.requiredPoints)
      / Math.max(1, nextRule.requiredPoints - currentRule.requiredPoints)) * 100)
    : 100;

  const restoreInspector = (nextMessages: Message[]) => {
    const latestAssistant = [...nextMessages].reverse().find((message) => message.role === 'assistant');
    const rawMemoryIds = latestAssistant?.metadata.memoryIds;
    setMemoryIds(Array.isArray(rawMemoryIds) ? rawMemoryIds.filter((id): id is string => typeof id === 'string') : []);
    setCitations(latestAssistant?.citations ?? []);
  };

  const refresh = (preferredId?: string) => {
    const next = conversationEngine.listConversations();
    const nextId = preferredId && next.some((item) => item.id === preferredId)
      ? preferredId
      : selectedId && next.some((item) => item.id === selectedId)
        ? selectedId
        : next[0]?.id ?? '';
    setConversations(next);
    setSelectedId(nextId);
    const nextMessages = nextId ? conversationEngine.getMessages(nextId) : [];
    setMessages(nextMessages);
    restoreInspector(nextMessages);
    setProfile(levelSystem.getProfile());
    return nextId;
  };

  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  });
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);
  useEffect(() => {
    isGeneratingRef.current = isGenerating;
  }, [isGenerating]);

  // STORE-003：其它标签页改了会话后，仓库通知监听者，页面重读列表与消息。
  // 订阅只在挂载时建立一次；回调走 ref 取最新 refresh，避免闭包旧状态。
  // 生成中跳过整页重读，避免流式 token 的本地提交把消息列表刷成半成品副本。
  useEffect(() => {
    const refreshLatest = () => {
      if (isGeneratingRef.current) return;
      refreshRef.current();
    };
    const engine = conversationEngine as unknown as { subscribe?: (listener: () => void) => () => void };
    const unsubscribe = typeof engine.subscribe === 'function'
      ? engine.subscribe(refreshLatest)
      : conversationRepository.subscribe(refreshLatest);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      const existing = conversationEngine.listConversations();
      if (existing.length === 0) {
        const deepLink = readChatDeepLink(location.search);
        const initialMode = deepLink.mode ?? 'website-assistant';
        const created = conversationEngine.createConversation({
          mode: initialMode,
          title: deepLinkConversationTitle(initialMode, deepLink.prompt),
        });
        setInput(drafts[created.id] ?? '');
        refresh(created.id);
      } else {
        const savedId = readLocalValue(SELECTED_CHAT_KEY);
        const initialId = existing.some((conversation) => conversation.id === savedId) ? savedId : existing[0].id;
        setInput(drafts[initialId] ?? '');
        refresh(initialId);
      }
      setIsHydrated(true);
    });
    // Repository hydration is intentionally performed once when the themed shell mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * 已启用本站模型时，进聊天页先把权重抓到内存，第一条消息就不用等下载。
   */
  useEffect(() => {
    const config = conversationRepository.getAiConfig();
    if (!config.enabled || config.provider !== 'browser' || !isSiteBrowserModel(config.model)) {
      return undefined;
    }
    const id = window.setTimeout(() => preloadSiteModel(config.model), 600);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!isHydrated || !selectedId) return;
    const deepLink = readChatDeepLink(location.search);
    if (!deepLink.mode && !deepLink.prompt) return;
    const signature = `${location.key}:${deepLink.mode ?? ''}:${deepLink.prompt}`;
    if (consumedDeepLinkRef.current === signature) return;
    consumedDeepLinkRef.current = signature;

    queueMicrotask(() => {
      const existing = conversationEngine.listConversations();
      const current = conversationEngine.getConversation(selectedId);
      let availableDrafts = drafts;

      // Persist the visible draft before a deep link changes conversations. The
      // normal debounced writer may not have fired yet when navigation happens.
      if (current && input !== (drafts[current.id] ?? '')) {
        availableDrafts = { ...drafts };
        if (input) availableDrafts[current.id] = input;
        else delete availableDrafts[current.id];
        setDrafts(availableDrafts);
        writeLocalValue(CHAT_DRAFTS_KEY, JSON.stringify(availableDrafts));
      }

      const draftFor = (conversation: Conversation): string => (
        conversation.id === current?.id ? input : availableDrafts[conversation.id] ?? ''
      );
      const canReceivePrompt = (conversation: Conversation): boolean => {
        if (!deepLink.prompt) return true;
        const draft = draftFor(conversation).trim();
        return !draft || draft === deepLink.prompt;
      };

      let target = current;
      if (deepLink.mode) {
        const matchingMode = existing.filter((conversation) => conversation.mode === deepLink.mode);
        target = current?.mode === deepLink.mode && canReceivePrompt(current)
          ? current
          : matchingMode.find(canReceivePrompt);
      }

      const targetMode = deepLink.mode ?? target?.mode ?? current?.mode ?? 'website-assistant';
      if (!target) {
        target = conversationEngine.createConversation({
          mode: targetMode,
          title: deepLinkConversationTitle(targetMode, deepLink.prompt),
        });
      }

      let targetDraft = draftFor(target);
      if (deepLink.prompt && targetDraft.trim() && targetDraft.trim() !== deepLink.prompt) {
        target = conversationEngine.createConversation({
          mode: targetMode,
          title: deepLinkConversationTitle(targetMode, deepLink.prompt),
        });
        targetDraft = '';
      }

      if (target.mode === 'nctb-proctor' && shouldNormalizeNctbTitle(target.title)) {
        target = conversationRepository.updateConversation(target.id, { title: NCTB_PROCTOR_TITLE }) ?? target;
      }

      refresh(target.id);
      setEditingId('');
      setInput(targetDraft.trim() ? targetDraft : deepLink.prompt);
      setNotice('');
      setShowControls(false);
      setShowContext(false);
      if (window.innerWidth <= 820) setSidebarOpen(false);
      window.setTimeout(() => composerRef.current?.focus(), 0);
    });
    // The mode/prompt handoff is consumed once per navigation entry. Existing
    // drafts stay attached to their conversations instead of being overwritten.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, location.key, location.search, selectedId]);

  useEffect(() => {
    const chatScroll = chatScrollRef.current;
    if (!chatScroll || !atBottomRef.current) return;
    chatScroll.scrollTo({ top: chatScroll.scrollHeight, behavior: 'smooth' });
  }, [messages, streamingText]);

  // 记录用户是否贴底：只有贴底时新消息 / 流式 token 才自动跟随到底部；
  // 上滑阅读历史期间不强制拽回。
  useEffect(() => {
    const chatScroll = chatScrollRef.current;
    if (!chatScroll) return undefined;
    const updateAtBottom = () => {
      const distance = chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight;
      atBottomRef.current = distance <= 80;
    };
    updateAtBottom();
    chatScroll.addEventListener('scroll', updateAtBottom);
    return () => chatScroll.removeEventListener('scroll', updateAtBottom);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    writeLocalValue(SELECTED_CHAT_KEY, selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const nextDrafts = { ...drafts, [selectedId]: input };
    if (!input) delete nextDrafts[selectedId];
    const timer = window.setTimeout(() => {
      setDrafts(nextDrafts);
      writeLocalValue(CHAT_DRAFTS_KEY, JSON.stringify(nextDrafts));
    }, 180);
    return () => window.clearTimeout(timer);
    // Draft persistence follows the current conversation and input only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, selectedId]);

  useEffect(() => {
    const textarea = composerRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  }, [input]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5_000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // 复制对勾 2.5s 自隐：只换按钮图标和文案，不弹全局提示。
  useEffect(() => {
    if (!copiedMessageId) return;
    const timer = window.setTimeout(() => setCopiedMessageId(''), 2_500);
    return () => window.clearTimeout(timer);
  }, [copiedMessageId]);

  useEffect(() => {
    if (!showStickers) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!stickerPanelRef.current?.contains(target) && !stickerPortalRef.current?.contains(target)) setShowStickers(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [showStickers]);

  useEffect(() => {
    if (!showStickers) {
      queueMicrotask(() => setStickerPanelStyle(null));
      return;
    }

    const updateStickerPanel = () => {
      const trigger = stickerButtonRef.current;
      const root = chatRootRef.current;
      if (!trigger || !root) return;

      const triggerRect = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const viewportLeft = viewport?.offsetLeft ?? 0;
      const viewportTop = viewport?.offsetTop ?? 0;
      const viewportWidth = viewport?.width ?? window.innerWidth;
      const navigationBottom = document.querySelector<HTMLElement>('[aria-label="全站导航"]')?.getBoundingClientRect().bottom ?? viewportTop;
      const safeTop = Math.max(viewportTop + 14, navigationBottom + 10);
      const panelWidth = Math.min(390, viewportWidth - 28);
      const left = Math.min(
        Math.max(viewportLeft + 14, triggerRect.left),
        viewportLeft + viewportWidth - panelWidth - 14,
      );
      const maxHeight = Math.max(160, Math.min(420, triggerRect.top - safeTop - 10));
      const rootStyle = getComputedStyle(root);
      const nextStyle: Record<string, string | number> = {
        position: 'fixed',
        zIndex: 80,
        left,
        top: safeTop,
        bottom: 'auto',
        width: panelWidth,
        maxHeight,
      };
      STICKER_PANEL_CSS_VARIABLES.forEach((variable) => {
        nextStyle[variable] = rootStyle.getPropertyValue(variable);
      });
      setStickerPanelStyle(nextStyle as CSSProperties);
    };

    updateStickerPanel();
    window.addEventListener('resize', updateStickerPanel);
    window.addEventListener('scroll', updateStickerPanel, true);
    window.visualViewport?.addEventListener('resize', updateStickerPanel);
    window.visualViewport?.addEventListener('scroll', updateStickerPanel);
    return () => {
      window.removeEventListener('resize', updateStickerPanel);
      window.removeEventListener('scroll', updateStickerPanel, true);
      window.visualViewport?.removeEventListener('resize', updateStickerPanel);
      window.visualViewport?.removeEventListener('scroll', updateStickerPanel);
    };
  }, [showStickers]);

  useEffect(() => {
    if (!showControls) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!controlsRef.current?.contains(target) && !controlsButtonRef.current?.contains(target)) {
        setShowControls(false);
      }
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [showControls]);

  /** 中断进行中的流式请求并复位共享流式状态，避免跨会话串扰。 */
  const abortActiveStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setStreamingText('');
    resetStreamTail();
  };

  /** 切换/新建会话前先把防抖窗口内的当前输入落盘，避免丢字。 */
  const flushDraft = (): Record<string, string> => {
    if (!selectedId) return drafts;
    const nextDrafts = { ...drafts, [selectedId]: input };
    if (!input) delete nextDrafts[selectedId];
    setDrafts(nextDrafts);
    writeLocalValue(CHAT_DRAFTS_KEY, JSON.stringify(nextDrafts));
    return nextDrafts;
  };

  const selectConversation = (id: string) => {
    if (id === selectedId) {
      if (window.innerWidth <= 820) setSidebarOpen(false);
      return;
    }
    abortActiveStream();
    const nextDrafts = flushDraft();
    setSelectedId(id);
    const nextMessages = conversationEngine.getMessages(id);
    setMessages(nextMessages);
    restoreInspector(nextMessages);
    setEditingId('');
    setInput(nextDrafts[id] ?? '');
    setNotice('');
    setShowControls(false);
    setShowContext(false);
    setShowStickers(false);
    atBottomRef.current = true;
    if (window.innerWidth <= 820) setSidebarOpen(false);
  };

  const newConversation = () => {
    abortActiveStream();
    flushDraft();
    setConfirmation(null);
    setShowStickers(false);
    setShowControls(false);
    setShowContext(false);
    const created = conversationEngine.createConversation({
      mode: activeMode,
      characterId: selectedCharacter || undefined,
      title: activeMode === 'nctb-proctor' ? NCTB_PROCTOR_TITLE : '新对话',
    });
    refresh(created.id);
    setEditingId('');
    setInput('');
    atBottomRef.current = true;
    window.setTimeout(() => composerRef.current?.focus(), 0);
    if (window.innerWidth <= 820) setSidebarOpen(false);
  };

  const renameConversation = () => {
    if (!selectedConversation) return;
    setConfirmation({ type: 'rename', value: selectedConversation.title });
  };

  const deleteConversation = () => {
    if (!selectedConversation) return;
    setConfirmation({ type: 'delete' });
  };

  const confirmAction = () => {
    if (!selectedConversation || !confirmation) return;
    if (confirmation.type === 'rename') {
      const title = confirmation.value.trim();
      if (!title) {
        setNotice('名称不能为空或全为空格。');
        dialogInputRef.current?.focus();
        return;
      }
      conversationRepository.updateConversation(selectedConversation.id, { title: title.slice(0, 80) });
      refresh(selectedConversation.id);
      setNotice('对话名称已更新。');
    } else if (confirmation.type === 'delete') {
      abortActiveStream();
      const deletedId = selectedConversation.id;
      conversationRepository.softDeleteConversation(deletedId);
      const nextDrafts = { ...drafts };
      delete nextDrafts[deletedId];
      setDrafts(nextDrafts);
      writeLocalValue(CHAT_DRAFTS_KEY, JSON.stringify(nextDrafts));
      const nextId = refresh();
      setInput(nextDrafts[nextId] ?? '');
      atBottomRef.current = true;
      setNotice('对话已移到本机回收状态。');
    } else {
      conversationEngine.clearConversationContext(selectedConversation.id);
      refresh(selectedConversation.id);
      setCitations([]);
      setMemoryIds([]);
      atBottomRef.current = true;
      setNotice('会话上下文已清空。');
    }
    setConfirmation(null);
    setShowControls(false);
  };

  const updateConversation = (patch: Partial<Pick<Conversation, 'mode' | 'characterId' | 'model'>>) => {
    if (!selectedConversation) return;
    conversationRepository.updateConversation(selectedConversation.id, patch);
    refresh(selectedConversation.id);
  };

  const copyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(id);
      setNotice('消息已复制。');
    } catch {
      setNotice('无法访问剪贴板，请手动选择消息文字。');
    }
  };

  /** onToken：记录本次新增的尾部字符区间，交给渲染层做 blur 渐显。 */
  const handleStreamToken = (accumulated: string) => {
    const previousLength = streamLengthRef.current;
    streamLengthRef.current = accumulated.length;
    const profile = getMotionProfile();
    const animated = !profile.reducedMotion && profile.quality !== 'static';
    if (!animated || accumulated.length <= previousLength) {
      setStreamTailStart(-1);
    } else {
      // 一次 token 可能涌来很长一段：只给最后 STREAM_TAIL_CHARS 个字符排动画，
      // 其余直接显示，避免 30ms 错开把整段回答拖成慢放。
      setStreamTailStart(Math.max(previousLength, accumulated.length - STREAM_TAIL_CHARS));
    }
    setStreamingText(accumulated);
  };

  const resetStreamTail = () => {
    streamLengthRef.current = 0;
    setStreamTailStart(-1);
  };

  const send = async (event?: FormEvent, explicitContent?: string) => {
    event?.preventDefault();
    const content = (explicitContent ?? input).trim();
    if (!content || isGenerating) return;
    if (activeMode === 'character' && !selectedCharacter) {
      setShowControls(true);
      setNotice('请先在对话设置中选择一位角色。');
      return;
    }
    let conversation = selectedConversation;
    if (!conversation) {
      // 空会话态（如刚删完全部对话）：先自动建会话再发送，避免静默忽略。
      conversation = conversationEngine.createConversation({
        mode: activeMode,
        characterId: selectedCharacter || undefined,
        title: activeMode === 'nctb-proctor' ? NCTB_PROCTOR_TITLE : '新对话',
      });
      refresh(conversation.id);
    }
    const conversationId = conversation.id;
    const conversationModel = conversation.model ?? undefined;
    setInput('');
    setNotice('');
    setStreamingText('');
    resetStreamTail();
    setIsGenerating(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await conversationEngine.sendMessage({
        conversationId,
        content,
        model: conversationModel,
        characterId: selectedCharacter || undefined,
        pageContext: { route: location.pathname, title: document.title, section: activeMode },
        replaceMessageId: editingId || undefined,
        signal: controller.signal,
        onToken: (_token, accumulated) => handleStreamToken(accumulated),
      });
      // 请求 settle 后按当前会话 id 校验：已切走/新建/删除时，旧结果不得回写新会话。
      if (selectedIdRef.current !== conversationId) return;
      setCitations(result.context.citations);
      setMemoryIds(result.context.memoryIds);
      if (result.assistantMessage.status === 'failed') setNotice(result.assistantMessage.content);
      if (result.assistantMessage.status === 'stopped') setNotice('生成已停止，已保留已经生成的内容。');
      setEditingId('');
      setStreamingText('');
      resetStreamTail();
      refresh(conversationId);
    } catch (error) {
      if (selectedIdRef.current !== conversationId) return;
      setNotice(error instanceof Error ? error.message : '发送失败。');
      setInput(content);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsGenerating(false);
      composerRef.current?.focus();
    }
  };

  const sendSticker = (id: string) => {
    setShowStickers(false);
    void send(undefined, stickerToken(id));
  };

  /** 把「刚到达」的一段字符包成逐字 blur 渐显的 span。 */
  const renderStreamTail = (text: string, keyPrefix: string) => (
    <>
      {Array.from(text).map((char, charIndex) => (
        <span
          key={`${keyPrefix}-tail-${charIndex}`}
          className="chat-stream-char"
          style={{ animationDelay: `${charIndex * STREAM_TAIL_STAGGER_MS}ms` }}
        >
          {char}
        </span>
      ))}
    </>
  );

  const renderMessageContent = (content: string, keyPrefix: string, tailStart = -1) => {
    let partOffset = 0;
    return (
      <div className="original-chat-rich-message">
        {parseMessageParts(content).map((part, index) => {
          if (part.type === 'sticker') {
            partOffset += stickerToken(part.sticker.id).length;
            return <ResponsiveImage className="original-chat-sticker-message" src={part.sticker.src} alt={part.sticker.label} title={part.sticker.label} widths={THUMBNAIL_IMAGE_WIDTHS} sizes="160px" key={`${keyPrefix}-sticker-${index}`} />;
          }
          const partStart = partOffset;
          partOffset += part.value.length;
          let lineOffset = 0;
          return part.value.split('\n').map((line, lineIndex) => {
            const lineStart = partStart + lineOffset;
            lineOffset += line.length + 1;
            // 与「刚到达的尾部」有交集的行：交点之后包成渐显字符，之前的部分原样。
            const splitAt = tailStart < 0 ? -1 : Math.max(0, Math.min(line.length, tailStart - lineStart));
            const head = splitAt > 0 ? line.slice(0, splitAt) : '';
            const tail = splitAt >= 0 && splitAt < line.length ? line.slice(splitAt) : '';
            return (
              <p key={`${keyPrefix}-text-${index}-${lineIndex}`}>
                {tailStart < 0
                  ? (line || '\u00a0')
                  : <>{head}{tail ? renderStreamTail(tail, `${keyPrefix}-${index}-${lineIndex}`) : null}{!head && !tail ? '\u00a0' : null}</>}
              </p>
            );
          });
        })}
      </div>
    );
  };

  const regenerate = async () => {
    if (!selectedConversation || isGenerating) return;
    setIsGenerating(true);
    setStreamingText('');
    resetStreamTail();
    const controller = new AbortController();
    abortRef.current = controller;
    const conversationId = selectedConversation.id;
    try {
      const result = await conversationEngine.regenerateLatest(conversationId, {
        characterId: selectedCharacter || undefined,
        model: selectedConversation.model ?? undefined,
        pageContext: { route: location.pathname, title: document.title, section: activeMode },
        signal: controller.signal,
        onToken: (_token, accumulated) => handleStreamToken(accumulated),
      });
      if (selectedIdRef.current !== conversationId) return;
      if (result) {
        setCitations(result.context.citations);
        setMemoryIds(result.context.memoryIds);
        if (result.assistantMessage.status === 'failed') setNotice(result.assistantMessage.content);
        if (result.assistantMessage.status === 'stopped') setNotice('生成已停止，已保留已经生成的内容。');
      }
      setStreamingText('');
      resetStreamTail();
      refresh(conversationId);
    } catch (error) {
      if (selectedIdRef.current !== conversationId) return;
      setNotice(error instanceof Error ? error.message : '重新生成失败。');
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const clearContext = () => {
    if (!selectedConversation) return;
    setConfirmation({ type: 'clear' });
  };

  const petPoffy = () => {
    const next = Math.min(100, affection + 1);
    setAffection(next);
    writeLocalValue(AFFECTION_KEY, String(next));
    if (next === 100 && affection < 100) setNotice('泡芙和你的亲密度已经满啦！');
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
        event.preventDefault();
        setConfirmation(null);
        setShowStickers(false);
        setShowControls(false);
        newConversation();
        return;
      }
      if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229) return;
      if (confirmation) setConfirmation(null);
      else if (showStickers) setShowStickers(false);
      else if (showControls) setShowControls(false);
      else if (showContext) setShowContext(false);
      else if (window.innerWidth <= 820 && sidebarOpen) setSidebarOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  // CHAT-007：确认对话框焦点陷阱——打开时聚焦首个控件，Tab 循环留在弹窗内，关闭后归还触发元素焦点。
  const dialogOpen = confirmation !== null;
  useEffect(() => {
    if (!dialogOpen) return undefined;
    const dialog = dialogRef.current;
    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogTriggerRef.current = previousActive;
    const focusableNodes = (): HTMLElement[] => Array.from(
      dialog?.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href]') ?? [],
    ).filter((node) => !node.hasAttribute('disabled'));
    if (confirmation?.type === 'rename') {
      dialogInputRef.current?.focus();
    } else {
      focusableNodes()[0]?.focus();
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialog) return;
      const nodes = focusableNodes();
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog?.addEventListener('keydown', onKeyDown);
    return () => {
      dialog?.removeEventListener('keydown', onKeyDown);
      const trigger = dialogTriggerRef.current;
      if (trigger && document.contains(trigger)) trigger.focus();
      dialogTriggerRef.current = null;
    };
    // 弹窗打开期间类型不变；仅按开关状态建立/拆除陷阱。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogOpen]);

  const memoryRecords = memoryIds
    .map((id) => memoryManager.getSource(id).memory)
    .filter((memory): memory is NonNullable<typeof memory> => Boolean(memory));
  const lastUser = [...messages].reverse().find((message) => message.role === 'user');
  const lastAssistant = [...messages].reverse().find((message) => message.role === 'assistant');
  const canRegenerate = messages.some((message) => message.role === 'assistant') && Boolean(lastUser) && !isGenerating;
  const nearInputLimit = input.length >= MAX_INPUT_LENGTH * 0.8;
  const confirmationTitle = confirmation?.type === 'rename'
    ? '重命名对话'
    : confirmation?.type === 'delete'
      ? '删除这段对话？'
      : '清空当前上下文？';

  return (
    <div ref={chatRootRef} className={`${p}-chat`} data-sidebar={sidebarOpen ? 'open' : 'closed'} data-chat-theme={theme} data-motion-loop>
      <div className={`${p}-chat-sky`} aria-hidden="true">
        <i /><i /><i /><i /><i /><i /><i /><i />
        <span className={`${p}-planet ${p}-planet-one`} />
        <span className={`${p}-planet ${p}-planet-two`} />
        <span className={`${p}-comet`} />
        {theme === 'sweet' && <span className="sweet-comet-trail" />}
        <span className={`${p}-cloud ${p}-cloud-one`} />
        <span className={`${p}-cloud ${p}-cloud-two`} />
        {theme === 'sweet' && <><span className="sweet-cloud sweet-cloud-three" /><span className="sweet-waves" /></>}
        {theme === 'aurora' && <><span className="aurora-nebula" /><span className="aurora-curtain aurora-curtain-one" /><span className="aurora-curtain aurora-curtain-two" /></>}
      </div>

      {sidebarOpen && <button type="button" className="original-chat-sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label={L("关闭对话列表")} />}

      <aside className={`${p}-sidebar`} aria-label={L("对话列表")}>
        <div className={`${p}-sidebar-brand`}>
          <div className={`${p}-brand-orbit`}><Sparkles /></div>
          <div><strong>{copy.brand}</strong><span>{copy.subtitle}</span></div>
          <button type="button" onClick={() => setSidebarOpen(false)} aria-label={L("收起侧栏")}><Menu /></button>
        </div>
        <button type="button" className={`${p}-new-chat`} onClick={newConversation}>
          <Plus /><span>{L("新建对话")}</span><kbd>Ctrl K</kbd>
        </button>
        <label className={`${p}-search`}>
          <Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={L("搜索对话")} aria-label={L("搜索对话")} />
        </label>
        <div className={`${p}-history`}>
          <p>{L("最近对话")}</p>
          {visibleConversations.map((conversation) => (
            <button type="button" key={conversation.id} className={conversation.id === selectedId ? 'is-active' : ''} onClick={() => selectConversation(conversation.id)}>
              <MessageCircle /><b>{conversation.title}</b><small>{formatTime(conversation.updatedAt)}</small>
            </button>
          ))}
          {!isHydrated
            ? <small className="original-chat-empty">{L("正在加载对话…")}</small>
            : visibleConversations.length === 0 && <small className="original-chat-empty">{L("没有匹配的对话")}</small>}
        </div>
        <div className={`${p}-voyage-card`}>
          <div><Compass /><span>{LEVEL_NAMES[profile.aiLevel] ?? '世界探索'}</span><strong>{L("旅程等级 ")}{profile.aiLevel}</strong></div>
          <div className={`${p}-voyage-track`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={levelProgress} aria-label={L(`当前等级进度 ${levelProgress}%`)}><span style={{ width: `${levelProgress}%` }} /></div>
          <small>{nextRule ? `再获得 ${pointsToNextLevel} 点星光解锁 ${LEVEL_NAMES[nextRule.level] ?? `等级 ${nextRule.level}`}` : '全部旅程等级已解锁'}</small>
        </div>
        <div className={`${p}-profile`}>
          <span>{L("旅")}</span><div><strong>{L("旅行者")}</strong><small>{aiConfig.apiKey ? `Key ${maskSecret(aiConfig.apiKey)}` : '尚未配置模型'}</small></div>
          <Link to="/settings/ai" aria-label={L("AI 设置")}><Settings2 /></Link>
        </div>
      </aside>

      <div className={`${p}-chat-shell`}>
      <section className={`${p}-chat-main`} aria-label={L("聊天内容")}>
        <header className={`${p}-chat-header`}>
          <h1 className="sr-only">{selectedConversation?.title ?? copy.assistant}</h1>
          <div className={`${p}-header-left`}>
            {!sidebarOpen && <button type="button" className={`${p}-icon-btn`} onClick={() => setSidebarOpen(true)} aria-label={L("打开侧栏")}><Menu /></button>}
            <div className={`${p}-model-mark`}><Bot /></div>
            <div>
              <p><strong>{selectedConversation?.title ?? copy.assistant}</strong><button ref={controlsButtonRef} type="button" onClick={() => setShowControls((value) => !value)} aria-label={L("对话设置")} aria-expanded={showControls}><ChevronDown /></button></p>
              <span><i />{aiConfig.enabled ? `${aiConfig.providerLabel} · ${displayModelName(selectedConversation?.model ?? aiConfig.model)}` : '本地星光预览 · 记忆与护栏运行中'}</span>
            </div>
          </div>
          <div className={`${p}-header-actions`}>
            <button type="button" className={`${p}-icon-btn${showContext ? ' is-active' : ''}`} onClick={() => setShowContext((value) => !value)} aria-label={L("查看引用和记忆")} aria-pressed={showContext}><Shield /></button>
            <button type="button" className={`${p}-icon-btn`} onClick={renameConversation} aria-label={L("重命名对话")}><Edit3 /></button>
            <button type="button" className={`${p}-share`} onClick={() => {
              if (!selectedConversation) return;
              downloadFile(`conversation-${selectedConversation.id}.json`, conversationEngine.exportConversation(selectedConversation.id));
              setNotice('对话已导出，文件不包含 API Key。');
            }} aria-label={L("导出当前对话")}><FileDown /><span>{L("导出")}</span></button>
          </div>
        </header>

        {showControls && (
          <section className="original-chat-controls" aria-label={L("对话设置")} ref={controlsRef}>
            <header><div><strong>{L("对话设置")}</strong><span>{L("按当前会话单独保存")}</span></div><button type="button" onClick={() => setShowControls(false)} aria-label={L("关闭对话设置")}><X /></button></header>
            <label>{L("模式")}<select value={activeMode} onChange={(event) => updateConversation({ mode: event.target.value as ConversationMode })}>
              {MODE_OPTIONS.map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
            </select></label>
            {activeMode === 'character' && <label>{L("角色")}<select value={selectedCharacter} onChange={(event) => updateConversation({ characterId: event.target.value || undefined, mode: 'character' })}>
              <option value="">{L("选择角色")}</option>{characters.map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
            </select></label>}
            <label>{L("模型")}<input key={`${selectedConversation?.id}-${selectedConversation?.model ?? aiConfig.model}`} defaultValue={selectedConversation?.model ?? aiConfig.model} onBlur={(event) => updateConversation({ model: event.currentTarget.value.trim() || undefined })} /></label>
            <Link to="/settings/ai"><Settings2 />{L("连接设置")}</Link>
            <Link to="/codex"><BrainCircuit />{L("搜索全站内容")}</Link>
            <button type="button" onClick={clearContext}><Eraser />{L("清空上下文")}</button>
            <button type="button" className="is-danger" onClick={deleteConversation}><Trash2 />{L("删除对话")}</button>
          </section>
        )}

        <section ref={chatScrollRef} className={`${p}-chat-scroll`} aria-label={L("消息记录")} tabIndex={0}>
        <div className={`${p}-conversation`} aria-live="polite">
          <div className={`${p}-date`}>{L("今天 · 在这里安心地聊聊吧")}</div>
          {!isHydrated && (
            <article className={`${p}-message`}>
              <div className={`${p}-avatar`}><Sparkles /></div>
              <div className={`${p}-message-content`}>
                <div className={`${p}-bubble`}><p>{L("正在加载对话…")}</p></div>
              </div>
            </article>
          )}
          {messages.length === 0 && isHydrated && (
            <article className={`${p}-message`}>
              <div className={`${p}-avatar`}><Sparkles /></div>
              <div className={`${p}-message-content`}>
                <div className={`${p}-message-label`}><strong>{copy.assistant}</strong><span>{L("刚刚")}</span></div>
                <div className={`${p}-bubble`}><p>{copy.welcome}</p><p>{L("我可以帮你查找站内故事、角色和世界资料，并把来源一起带回来。")}</p></div>
                <div className={`${p}-suggestions`}>
                  {suggestions.map(([emoji, title, subtitle, prompt]) => <button type="button" key={title} onClick={() => setInput(prompt)}><span>{emoji}</span><div><strong>{title}</strong><small>{subtitle}</small></div><ChevronRight /></button>)}
                </div>
                {!aiConfig.enabled && (
                  <div className="original-chat-setup-cta">
                    <Zap />
                    <div>
                      <strong>{_en ? 'AI is not connected yet' : 'AI 还没有连接'}</strong>
                      <span>{_en ? 'One click connects a model on this computer or in the browser. No parameters to fill in.' : '点一下就能连上本机或浏览器里的模型，不用填任何参数。'}</span>
                    </div>
                    <Link to="/settings/ai">{_en ? 'Turn on AI' : '一键开启'}<ArrowRight /></Link>
                  </div>
                )}
              </div>
            </article>
          )}
          {messages.filter((message) => message.role !== 'system').map((message) => (
            <article key={message.id} className={`${p}-message${message.role === 'user' ? ` ${p}-message-user` : ''}`}>
              <div className={`${p}-avatar`}>{message.role === 'user' ? <UserRound /> : <Sparkles />}</div>
              <div className={`${p}-message-content`}>
                <div className={`${p}-message-label`}><strong>{messageName(message, copy.assistant)}</strong><span className={`original-chat-status is-${message.status}`}>{formatTime(message.createdAt)} · {STATUS_LABELS[message.status]}</span></div>
                <div className={`${p}-bubble`}>{renderMessageContent(message.content, message.id)}</div>
                <div className="original-chat-message-actions">
                  {message.status === 'completed' && <button type="button" onClick={() => void copyMessage(message.id, message.content)}>{copiedMessageId === message.id ? <><Check />{L("已复制")}</> : <><Copy />{L("复制")}</>}</button>}
                  {message.role === 'assistant' && message.status === 'failed' && message.id === lastAssistant?.id && !isGenerating && <button type="button" data-action="retry" onClick={() => void regenerate()}><RotateCcw />{L("重试")}</button>}
                  {message.role === 'user' && !isGenerating && <button type="button" onClick={() => { setInput(message.content); setEditingId(message.id); composerRef.current?.focus(); }}><Edit3 />{L("编辑")}</button>}
                  {message.role === 'assistant' && message.id === lastAssistant?.id && message.citations.length > 0 && <button type="button" onClick={() => { setCitations(message.citations); setShowContext(true); }}><BookOpen />{message.citations.length} {L("条来源")}</button>}
                </div>
              </div>
            </article>
          ))}
          {isGenerating && <article className={`${p}-message`} aria-live="polite" aria-busy="true">
            <div className={`${p}-avatar`}><Sparkles /></div><div className={`${p}-message-content`}><div className={`${p}-message-label`}><strong>{copy.assistant}</strong><span>{streamingText ? '生成中' : '发送中'}</span></div><div className={`${p}-bubble`}>{streamingText ? renderMessageContent(streamingText, 'streaming', streamTailStart) : <p>{L("正在发送并准备回答…")}</p>}</div></div>
          </article>}

          {showContext && <section className="original-chat-context" aria-label={L("来源与记忆")}>
            <header><div><Shield /><span><strong>{L("本轮来源与记忆")}</strong><small>{MODE_LABELS[activeMode]} {L("· 仅显示实际注入内容")}</small></span></div><button type="button" onClick={() => setShowContext(false)} aria-label={L("关闭来源与记忆")}><X /></button></header>
            <div className="original-chat-context-summary">
              <span><strong>{citations.length}</strong> {L("条站内来源")}</span>
              <span><strong>{memoryRecords.length}</strong> {L("条长期记忆")}</span>
              <span><Check /><strong>{L("本机存储")}</strong> {L("隐私保护")}</span>
            </div>
            <div className="original-chat-context-column"><h3>{L("引用来源")}</h3>{citations.length ? citations.map((citation) => <Link to={citation.route} key={citation.id}><BookOpen /><span><strong>{citation.title}</strong><small>{citation.excerpt || citation.route}</small></span><ArrowUpRight /></Link>) : <p>{L("本次请求没有检索到可靠的站内来源。")}</p>}</div>
            <div className="original-chat-context-column"><h3>{L("使用记忆")}</h3>{memoryRecords.length ? memoryRecords.map((memory) => <article className="original-chat-memory" key={memory.id}><strong>{memory.title}</strong><span>{memory.content}</span><small>{memory.scope} · v{memory.version}</small></article>) : <p>{L("本次请求没有注入长期记忆。")}</p>}</div>
            <footer><Link to="/codex"><BrainCircuit />{L("打开全站搜索")}<ArrowUpRight /></Link></footer>
          </section>}
          <div ref={threadEndRef} />
        </div>
        </section>

        {notice && <div className="original-chat-notice" role="status"><Shield /><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label={L("关闭提示")}><X /></button></div>}

      </section>

        <section className={`${p}-composer-shell`} ref={stickerPanelRef}>
          {editingId && <div className="original-chat-editing">{L("正在编辑历史消息；发送后将从这里重新生成 ")}<button type="button" onClick={() => { setEditingId(''); setInput(''); composerRef.current?.focus(); }}>{L("取消")}</button></div>}
          <div className={`${p}-quick-replies`}>
            {canRegenerate && <button type="button" onClick={() => void regenerate()}><RotateCcw />{L("重新生成")}</button>}
            {lastUser && !isGenerating && <button type="button" onClick={() => { setInput(lastUser.content); setEditingId(lastUser.id); composerRef.current?.focus(); }}><Edit3 />{L("编辑上一条")}</button>}
            <button type="button" onClick={() => setShowContext((value) => !value)}><Shield />{L("来源与记忆")}</button>
          </div>
          {showStickers && stickerPanelStyle && typeof document !== 'undefined' && createPortal(
            <div ref={stickerPortalRef} className="original-chat-sticker-panel" style={stickerPanelStyle} role="dialog" aria-label={L("猫猫表情包")}>
              <header><div><strong>{L("猫猫表情")}</strong><span>{L("点击即可发送")}</span></div><button type="button" onClick={() => setShowStickers(false)} aria-label={L("关闭表情面板")}>×</button></header>
              <div className="original-chat-sticker-grid">
                {CHAT_STICKERS.map((sticker) => <button type="button" key={sticker.id} onClick={() => sendSticker(sticker.id)} title={sticker.label} aria-label={L(`发送${sticker.label}表情`)}>
                  <ResponsiveImage src={sticker.src} alt="" widths={THUMBNAIL_IMAGE_WIDTHS} sizes="96px" /><span>{sticker.label}</span>
                </button>)}
              </div>
            </div>,
            document.body,
          )}
          <form className={`${p}-composer`} onSubmit={(event) => void send(event)} aria-busy={isGenerating}>
            <button ref={stickerButtonRef} type="button" onClick={() => setShowStickers((value) => !value)} aria-label={L("打开猫猫表情")} title={L("猫猫表情")} aria-expanded={showStickers} disabled={isGenerating}><SmilePlus /></button>
            <textarea ref={composerRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => {
              // 输入法组词期间按 Enter 是上屏候选词，不能当作发送
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) { event.preventDefault(); void send(); }
            }} placeholder={activeMode === 'character' && !selectedCharacter ? '先从对话设置中选择角色…' : '在星海里说点什么…'} rows={1} maxLength={MAX_INPUT_LENGTH} aria-label="聊天消息" />
            <button type="button" className={`${p}-tool`} onClick={() => setShowContext((value) => !value)} aria-label={L("查看来源与记忆")}><Shield />{memoryRecords.length ? `${memoryRecords.length} 条记忆` : '隐私上下文'}</button>
            {isGenerating
              ? <button type="button" className={`${p}-send`} data-motion-ripple="true" onClick={() => abortRef.current?.abort()} aria-label={L("停止生成")}><Square /></button>
              : <button type="submit" className={`${p}-send`} data-motion-ripple="true" disabled={!input.trim() || isGenerating} aria-label={L("发送")}><Send /></button>}
          </form>
          <p><span>{input ? '草稿已自动保存在本机 · ' : ''}{L("AI 可能会犯错，请通过引用核对重要信息 · API Key 仅保存在本机")}</span>{nearInputLimit && <strong>{input.length.toLocaleString('zh-CN')} / {MAX_INPUT_LENGTH.toLocaleString('zh-CN')}</strong>}</p>
        </section>

        <aside className={`${p}-pet-dock`} aria-label={L("陪伴角色")}>
          <div className={`${p}-pet-bubble`}><strong>{copy.pet}</strong><span>{copy.petLine}</span></div>
          <button type="button" className={`${p}-pet`} onClick={petPoffy} aria-label={L(`摸摸泡芙，当前亲密度 ${affection}%`)}>
            <span className={`${p}-pet-halo`} /><ResponsiveImage src="/pets/poffy.png" alt={L("泡芙")} widths={THUMBNAIL_IMAGE_WIDTHS} sizes="112px" loading="lazy" /><i>♥</i>
            {theme === 'sweet' && <span className="sweet-pet-toppings"><b className="sweet-topping" /><b className="sweet-topping" /><b className="sweet-topping" /><b className="sweet-topping" /><b className="sweet-topping" /></span>}
            {theme === 'aurora' && <span className="aurora-pet-glow" />}
          </button>
          <div className={`${p}-pet-card`}><div><span>{L("亲密度")}</span><strong>{affection}%</strong></div><div className={`${p}-affection`}><span style={{ width: `${affection}%` }} /></div><small>{L("点击摸摸泡芙")}</small></div>
        </aside>

        <nav className={`${p}-mobile-nav`} aria-label={L("聊天快捷导航")}>
          <button type="button" onClick={() => setSidebarOpen(true)}><MessageCircle />{L("对话")}</button>
          <Link to="/"><Home />{L("首页")}</Link>
          <button type="button" className="is-active" onClick={() => setInput('带我探索这个网站。')}><Compass />{L("探索")}</button>
          <Link to="/settings/ai"><Settings2 />{L("设置")}</Link>
          <button type="button" onClick={() => setShowControls((value) => !value)}><MoreHorizontal />{L("更多")}</button>
        </nav>
      </div>

      {confirmation && <div className="original-chat-dialog-backdrop" role="presentation" onMouseDown={(event) => {
        if (event.currentTarget === event.target) setConfirmation(null);
      }}>
        <section ref={dialogRef} className="original-chat-dialog" role="dialog" aria-modal="true" aria-labelledby="chat-dialog-title">
          <header><div className={confirmation.type === 'rename' ? '' : 'is-danger'}>{confirmation.type === 'rename' ? <Edit3 /> : <Trash2 />}</div><button type="button" onClick={() => setConfirmation(null)} aria-label={L("关闭")}><X /></button></header>
          <h2 id="chat-dialog-title">{confirmationTitle}</h2>
          {confirmation.type === 'rename'
            ? <><p>{L("取一个方便回看的名字，最多 80 个字符。")}</p><input ref={dialogInputRef} autoFocus value={confirmation.value} maxLength={80} onChange={(event) => setConfirmation({ type: 'rename', value: event.target.value })} onKeyDown={(event) => {
              if (event.key === 'Enter') confirmAction();
            }} aria-label={L("对话名称")} /></>
            : <p>{confirmation.type === 'delete' ? '这段对话会从列表中移除，但底层仍保留为可恢复状态。' : '当前消息、摘要和会话级记忆会被清除；全局与角色长期记忆不受影响。'}</p>}
          <footer><button type="button" onClick={() => setConfirmation(null)}>{L("取消")}</button><button type="button" className={confirmation.type === 'rename' ? 'is-primary' : 'is-danger'} onClick={confirmAction} disabled={confirmation.type === 'rename' && !confirmation.value.trim()}>{confirmation.type === 'rename' ? '保存名称' : confirmation.type === 'delete' ? '确认删除' : '确认清空'}</button></footer>
        </section>
      </div>}
    </div>
  );
}
