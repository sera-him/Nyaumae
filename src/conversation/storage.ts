import type {
  AiConfig,
  Conversation,
  ConversationMode,
  ConversationSummary,
  LevelEvent,
  LevelProfile,
  Message,
  MemoryRecord,
  MessageRole,
  MessageStatus,
  PromptDefinition,
} from './types.ts';
import { createId, nowIso } from './utils.ts';
import { mergeConversationStates } from './mergeState.ts';
import {
  readJsonStorage,
  removeStorageValue,
  writeJsonStorage,
  type StorageWriteResult,
} from '../lib/browserStorage.ts';

const STORAGE_KEY = 'nyaumae:conversation-state:v1';
const AI_CONFIG_KEY = 'nyaumae:ai-config:v1';
const SCHEMA_VERSION = 1;

export interface ConversationState {
  schemaVersion: number;
  conversations: Conversation[];
  messages: Message[];
  memories: MemoryRecord[];
  levelEvents: LevelEvent[];
  levelProfiles: LevelProfile[];
  prompts: PromptDefinition[];
  // Optional v1 metadata contains IDs only, never deleted message bodies.
  purgedConversationIds?: string[];
  removedMessageIds?: string[];
  clearedAt?: string;
  updatedAt: string;
}

export const UNCHANGED_AT = new Date(0).toISOString();

const EMPTY_STATE: ConversationState = {
  schemaVersion: SCHEMA_VERSION,
  conversations: [],
  messages: [],
  memories: [],
  levelEvents: [],
  levelProfiles: [],
  prompts: [],
  updatedAt: UNCHANGED_AT,
};

const DEFAULT_AI_CONFIG: AiConfig = {
  enabled: false,
  provider: 'browser',
  providerLabel: 'Nyaumae-Storyteller',
  baseUrl: 'browser://site-model',
  model: 'nyaumae-v1.1',
  temperature: 0.7,
  maxTokens: 1200,
  contextWindow: 16_000,
  stream: true,
  timeoutMs: 120_000,
  retry: 1,
  headers: {},
  semanticSearch: false,
  embeddingModel: '',
  embeddingBaseUrl: '',
  updatedAt: UNCHANGED_AT,
};

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isConversationStateShape(value: unknown): value is ConversationState {
  return isRecord(value)
    && value.schemaVersion === SCHEMA_VERSION
    && Array.isArray(value.conversations)
    && Array.isArray(value.messages)
    && Array.isArray(value.memories)
    && Array.isArray(value.levelEvents)
    && Array.isArray(value.levelProfiles)
    && Array.isArray(value.prompts)
    && [value.purgedConversationIds, value.removedMessageIds].every(ids =>
      ids === undefined || (Array.isArray(ids) && ids.every(id => typeof id === 'string' && id)))
    && (value.clearedAt === undefined || (typeof value.clearedAt === 'string' && Number.isFinite(Date.parse(value.clearedAt))));
}

function readState(): ConversationState {
  return readJsonStorage(STORAGE_KEY, clone(EMPTY_STATE), {
    currentVersion: SCHEMA_VERSION,
    migrations: {
      0: (value) => {
        const parsed = isRecord(value) ? value : {};
        // Per-record normalization keeps the migration idempotent: running it
        // again on already-normalized data leaves every field unchanged.
        return {
          schemaVersion: SCHEMA_VERSION,
          conversations: Array.isArray(parsed.conversations)
            ? parsed.conversations.map((item) => normalizeConversation(item as Conversation))
            : [],
          messages: Array.isArray(parsed.messages)
            ? parsed.messages.map((item) => normalizeMessage(item as Message))
            : [],
          memories: Array.isArray(parsed.memories)
            ? parsed.memories.map((item) => normalizeMemory(item as MemoryRecord))
            : [],
          levelEvents: Array.isArray(parsed.levelEvents) ? parsed.levelEvents : [],
          levelProfiles: Array.isArray(parsed.levelProfiles) ? parsed.levelProfiles : [],
          prompts: Array.isArray(parsed.prompts) ? parsed.prompts : [],
          updatedAt: typeof parsed.updatedAt === 'string' && parsed.updatedAt ? parsed.updatedAt : nowIso(),
        };
      },
    },
    validate: isConversationStateShape,
  }).value;
}

function writeState(state: ConversationState): StorageWriteResult {
  return writeJsonStorage(STORAGE_KEY, state);
}

function isoString(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : '';
}

/** Defensive ISO timestamp comparison: missing/blank values sort to the end. */
function compareIso(left: unknown, right: unknown): number {
  const a = isoString(left);
  const b = isoString(right);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}

function validRole(value: unknown): MessageRole {
  return value === 'system' || value === 'user' || value === 'assistant' || value === 'tool'
    ? value
    : 'user';
}

function validStatus(value: unknown): MessageStatus {
  return value === 'pending' || value === 'streaming' || value === 'completed' || value === 'stopped' || value === 'failed'
    ? value
    : 'completed';
}

function validMode(value: unknown): ConversationMode {
  return value === 'website-assistant' || value === 'character' || value === 'story-query'
    || value === 'nctb-proctor' || value === 'game-assistant' || value === 'creative'
    ? value
    : 'website-assistant';
}

function normalizeMessage(message: Message): Message {
  const timestamp = nowIso();
  return {
    ...message,
    id: typeof message.id === 'string' && message.id ? message.id : createId('message'),
    conversationId: typeof message.conversationId === 'string' ? message.conversationId : '',
    role: validRole(message.role),
    content: String(message.content ?? ''),
    createdAt: isoString(message.createdAt) || timestamp,
    updatedAt: isoString(message.updatedAt) || timestamp,
    status: validStatus(message.status),
    tokenEstimate: typeof message.tokenEstimate === 'number' ? message.tokenEstimate : 0,
    citations: message.citations ?? [],
    toolCalls: message.toolCalls ?? [],
    attachments: message.attachments ?? [],
    metadata: message.metadata ?? {},
  };
}

function normalizeConversation(conversation: Conversation): Conversation {
  const timestamp = nowIso();
  return {
    ...conversation,
    id: typeof conversation.id === 'string' && conversation.id ? conversation.id : createId('conversation'),
    title: typeof conversation.title === 'string' && conversation.title.trim() ? conversation.title : 'New conversation',
    mode: validMode(conversation.mode),
    createdAt: isoString(conversation.createdAt) || timestamp,
    updatedAt: isoString(conversation.updatedAt) || timestamp,
    lastMessageAt: isoString(conversation.lastMessageAt) || undefined,
    isDeleted: conversation.isDeleted ?? false,
    metadata: conversation.metadata ?? {},
  };
}

function normalizeMemory(memory: MemoryRecord): MemoryRecord {
  return {
    ...memory,
    applicableCharacters: memory.applicableCharacters ?? [],
    applicableProjects: memory.applicableProjects ?? [],
    tags: memory.tags ?? [],
    isDeleted: memory.isDeleted ?? false,
    version: memory.version ?? 1,
  };
}

// A corrupt or future remote value must never be silently replaced with an
// empty local fallback. Validate identities before hydration can invent IDs.
function validSyncState(value: unknown): value is ConversationState {
  if (!isConversationStateShape(value) || !Number.isFinite(Date.parse(value.updatedAt))) return false;
  const hasId = (item: unknown) => isRecord(item) && Boolean(isoString(item.id));
  return value.conversations.every(hasId)
    && value.messages.every(m => hasId(m) && Boolean(isoString(m.conversationId)))
    && value.memories.every(hasId)
    && value.levelEvents.every(e => hasId(e) && isRecord(e.metadata) && Number.isFinite(e.points))
    && value.levelProfiles.every(p => isRecord(p) && Boolean(isoString(p.userId)) && Number.isFinite(p.interactionPoints)
      && Array.isArray(p.unlockedFeatures) && Array.isArray(p.unlockedStoryNodes))
    && value.prompts.every(p => hasId(p) && Number.isInteger(p.version));
}

export class ConversationRepository {
  private state: ConversationState;
  private readonly listeners = new Set<(state: ConversationState, fromSync: boolean) => void>();
  private persisted = true;
  private pendingAiConfig?: AiConfig;

  constructor() {
    this.state = this.hydrate(readState());
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.handleExternalStorage);
    }
  }

  private hydrate(raw: ConversationState): ConversationState {
    const state = clone(raw);
    state.conversations = state.conversations.map(normalizeConversation);
    state.messages = state.messages.map(normalizeMessage);
    state.memories = state.memories.map(normalizeMemory);
    if (typeof state.schemaVersion !== 'number') state.schemaVersion = SCHEMA_VERSION;
    if (!isoString(state.updatedAt)) state.updatedAt = nowIso();
    return state;
  }

  /** STORE-003: react to an external tab rewriting the conversation state key. */
  private readonly handleExternalStorage = (event: StorageEvent): void => {
    if (event.storageArea !== window.localStorage) return;
    if (event.key === AI_CONFIG_KEY || event.key === null) {
      // A different tab can remove the key even after a failed local write.
      if (event.newValue === null) this.pendingAiConfig = undefined;
      this.notifyAiConfig(this.getAiConfig(), true);
      return;
    }
    if (event.key !== STORAGE_KEY) return;
    const remote = this.hydrate(readState());
    this.mergeExternalState(remote);
  };

  /**
   * STORE-003: union local and remote by id, newer `updatedAt` wins on conflict.
   * Local-only entries (unsynced increments in this tab) are preserved; the
   * remote snapshot never replaces the in-memory state wholesale.
   */
  private mergeExternalState(remote: ConversationState): void {
    this.state = mergeConversationStates(this.state, remote);
    // Notify subscribers, but do NOT commit back: the external change already
    // reached disk, and writing back would trigger a cross-tab write loop.
    this.notifyListeners();
  }

  /** Change feed for the cloud-sync bridge; listeners must not mutate state. */
  subscribe(listener: (state: ConversationState, fromSync: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(fromSync = false): void {
    for (const listener of this.listeners) {
      try {
        listener(clone(this.state), fromSync);
      } catch {
        /* a broken listener must not break persistence */
      }
    }
  }

  private commit(): void {
    this.state.schemaVersion = SCHEMA_VERSION;
    this.state.updatedAt = nowIso();
    const result = writeState(this.state);
    // STORE-004: a failed write must not silently advance the in-memory state
    // as if it were persisted; the flag is exposed via the existing subscribe feed.
    this.persisted = result.persisted;
    this.notifyListeners();
  }

  /** Whether the last local commit reached persistent storage (STORE-004). */
  isPersisted(): boolean {
    return this.persisted;
  }

  /** Whether the last AI-config save reached persistent storage (STORE-004). */
  isAiConfigPersisted(): boolean {
    return !this.pendingAiConfig;
  }

  // Retry failed browser writes without changing timestamps or scheduling a
  // second upload. A successful network request does not imply local durability.
  retryLocalWrites(): boolean {
    if (!this.persisted) this.persisted = writeState(this.state).persisted;
    if (this.pendingAiConfig && writeJsonStorage(AI_CONFIG_KEY, this.pendingAiConfig).persisted) {
      this.pendingAiConfig = undefined;
    }
    return this.persisted && !this.pendingAiConfig;
  }

  /** Cloud-sync entry points. */
  getStateSnapshot(): ConversationState {
    return clone(this.state);
  }

  getStateUpdatedAt(): string {
    return this.state.updatedAt;
  }

  /** Reconcile with the current live state, including edits made while GET was pending. */
  mergeStateFromSync(remote: ConversationState): ConversationState {
    if (!validSyncState(remote)) throw new Error('云端对话格式不兼容，已停止写入。');
    const next = mergeConversationStates(this.state, this.hydrate(remote));
    if (JSON.stringify(next) !== JSON.stringify(this.state)) {
      this.state = next;
      this.persisted = writeState(this.state).persisted;
      this.notifyListeners(true);
    }
    return this.getStateSnapshot();
  }

  /** Explicit replacement for restores. Automatic sync always merges. */
  replaceStateFromSync(remote: ConversationState): boolean {
    if (!isConversationStateShape(remote)) return false;
    this.state = this.hydrate(remote);
    const result = writeState(this.state);
    this.persisted = result.persisted;
    return true;
  }

  listConversations(includeDeleted = false): Conversation[] {
    return clone(this.state.conversations)
      .filter((conversation) => includeDeleted || !conversation.isDeleted)
      .sort((a, b) => compareIso(b.lastMessageAt ?? b.updatedAt, a.lastMessageAt ?? a.updatedAt));
  }

  getConversation(id: string): Conversation | undefined {
    const conversation = this.state.conversations.find((item) => item.id === id && !item.isDeleted);
    return conversation ? clone(conversation) : undefined;
  }

  createConversation(input: {
    title?: string;
    mode?: ConversationMode;
    characterId?: string;
    projectId?: string;
    pageContext?: Conversation['pageContext'];
    model?: string;
    provider?: string;
  } = {}): Conversation {
    const timestamp = nowIso();
    const conversation: Conversation = {
      id: createId('conversation'),
      title: input.title?.trim() || 'New conversation',
      mode: input.mode ?? 'website-assistant',
      characterId: input.characterId,
      projectId: input.projectId,
      pageContext: input.pageContext,
      model: input.model,
      provider: input.provider,
      createdAt: timestamp,
      updatedAt: timestamp,
      isDeleted: false,
      metadata: {},
    };
    this.state.conversations.push(conversation);
    this.commit();
    return clone(conversation);
  }

  updateConversation(id: string, patch: Partial<Omit<Conversation, 'id' | 'createdAt'>>): Conversation | undefined {
    const index = this.state.conversations.findIndex((item) => item.id === id && !item.isDeleted);
    if (index < 0) return undefined;
    const current = this.state.conversations[index];
    const next: Conversation = { ...current, ...patch, updatedAt: nowIso() };
    this.state.conversations[index] = next;
    this.commit();
    return clone(next);
  }

  private discardMessages(matches: (message: Message, index: number) => boolean): boolean {
    const removed: string[] = [];
    this.state.messages = this.state.messages.filter((message, index) => {
      if (!matches(message, index)) return true;
      removed.push(message.id);
      return false;
    });
    if (!removed.length) return false;
    this.state.removedMessageIds = [...new Set([...(this.state.removedMessageIds ?? []), ...removed])];
    return true;
  }

  softDeleteConversation(id: string): boolean {
    const conversation = this.state.conversations.find((item) => item.id === id && !item.isDeleted);
    if (!conversation) return false;
    conversation.isDeleted = true;
    conversation.updatedAt = nowIso();
    // STORE-005: cascade cleanup so the deleted conversation's messages and
    // conversation-scoped memories do not linger in the main arrays.
    this.discardMessages(message => message.conversationId === id);
    this.state.memories = this.state.memories.map((memory) => (
      memory.scope === 'conversation' && memory.sourceId === id
        ? { ...memory, isDeleted: true, updatedAt: nowIso() }
        : memory
    ));
    this.commit();
    return true;
  }

  restoreConversation(id: string): boolean {
    const conversation = this.state.conversations.find((item) => item.id === id && item.isDeleted);
    if (!conversation) return false;
    conversation.isDeleted = false;
    conversation.updatedAt = nowIso();
    this.commit();
    return true;
  }

  /**
   * STORE-005: hard-delete a conversation together with its messages and
   * conversation-scoped memories. Recycle-bin entry point for the UI.
   */
  purgeConversation(id: string): boolean {
    const index = this.state.conversations.findIndex((item) => item.id === id);
    if (index < 0) return false;
    this.state.conversations.splice(index, 1);
    this.state.purgedConversationIds = [...(this.state.purgedConversationIds ?? []), id];
    this.state.messages = this.state.messages.filter((message) => message.conversationId !== id);
    this.state.memories = this.state.memories.filter(
      (memory) => !(memory.scope === 'conversation' && memory.sourceId === id),
    );
    this.commit();
    return true;
  }

  listMessages(conversationId: string): Message[] {
    return clone(this.state.messages)
      .filter((message) => message.conversationId === conversationId)
      .sort((a, b) => compareIso(a.createdAt, b.createdAt));
  }

  getMessage(id: string): Message | undefined {
    const message = this.state.messages.find((item) => item.id === id);
    return message ? clone(message) : undefined;
  }

  saveMessage(message: Message): Message {
    const normalized = normalizeMessage(message);
    const index = this.state.messages.findIndex((item) => item.id === message.id);
    if (index >= 0) this.state.messages[index] = normalized;
    else this.state.messages.push(normalized);
    const conversation = this.state.conversations.find((item) => item.id === message.conversationId);
    if (conversation) {
      conversation.updatedAt = normalized.updatedAt;
      conversation.lastMessageAt = normalized.updatedAt;
      if (['New conversation', '新对话'].includes(conversation.title) && message.role === 'user') {
        conversation.title = message.content.trim().slice(0, 42) || conversation.title;
      }
    }
    this.commit();
    return clone(normalized);
  }

  updateMessage(id: string, patch: Partial<Omit<Message, 'id' | 'conversationId' | 'createdAt'>>): Message | undefined {
    const index = this.state.messages.findIndex((item) => item.id === id);
    if (index < 0) return undefined;
    const next = normalizeMessage({ ...this.state.messages[index], ...patch, updatedAt: nowIso() });
    this.state.messages[index] = next;
    this.commit();
    return clone(next);
  }

  removeMessage(id: string): boolean {
    if (!this.discardMessages(message => message.id === id)) return false;
    this.commit();
    return true;
  }

  removeMessagesAfter(conversationId: string, messageId: string): void {
    const index = this.state.messages.findIndex((message) => message.id === messageId && message.conversationId === conversationId);
    if (index < 0) return;
    this.discardMessages((message, messageIndex) => message.conversationId === conversationId && messageIndex > index);
    this.commit();
  }

  clearConversationMessages(conversationId: string): void {
    this.discardMessages(message => message.conversationId === conversationId);
    const conversation = this.state.conversations.find((item) => item.id === conversationId);
    if (conversation) {
      conversation.summary = undefined;
      conversation.updatedAt = nowIso();
      conversation.lastMessageAt = undefined;
    }
    this.commit();
  }

  setConversationSummary(conversationId: string, summary: ConversationSummary): void {
    const conversation = this.state.conversations.find((item) => item.id === conversationId);
    if (!conversation) return;
    conversation.summary = clone(summary);
    conversation.updatedAt = nowIso();
    this.commit();
  }

  exportConversation(conversationId: string): { conversation?: Conversation; messages: Message[] } {
    return {
      conversation: this.getConversation(conversationId),
      messages: this.listMessages(conversationId),
    };
  }

  listMemories(includeDeleted = false): MemoryRecord[] {
    return clone(this.state.memories).filter((memory) => includeDeleted || !memory.isDeleted);
  }

  saveMemory(memory: MemoryRecord): MemoryRecord {
    const normalized = normalizeMemory(memory);
    const index = this.state.memories.findIndex((item) => item.id === memory.id);
    if (index >= 0) this.state.memories[index] = normalized;
    else this.state.memories.push(normalized);
    this.commit();
    return clone(normalized);
  }

  updateMemory(id: string, patch: Partial<Omit<MemoryRecord, 'id' | 'createdAt'>>): MemoryRecord | undefined {
    const index = this.state.memories.findIndex((memory) => memory.id === id);
    if (index < 0) return undefined;
    const next = normalizeMemory({ ...this.state.memories[index], ...patch, updatedAt: nowIso() });
    this.state.memories[index] = next;
    this.commit();
    return clone(next);
  }

  getLevelProfile(userId: string): LevelProfile | undefined {
    const profile = this.state.levelProfiles.find((item) => item.userId === userId);
    return profile ? clone(profile) : undefined;
  }

  saveLevelProfile(profile: LevelProfile): LevelProfile {
    const index = this.state.levelProfiles.findIndex((item) => item.userId === profile.userId);
    if (index >= 0) this.state.levelProfiles[index] = clone(profile);
    else this.state.levelProfiles.push(clone(profile));
    this.commit();
    return clone(profile);
  }

  listLevelEvents(userId?: string): LevelEvent[] {
    const events = userId
      ? this.state.levelEvents.filter((event) => event.metadata.userId === userId)
      : this.state.levelEvents;
    return clone(events).sort((a, b) => compareIso(b.createdAt, a.createdAt));
  }

  saveLevelEvent(event: LevelEvent): LevelEvent {
    const index = this.state.levelEvents.findIndex(item => item.id === event.id);
    if (index < 0) this.state.levelEvents.push(clone(event));
    else this.state.levelEvents[index] = clone(event);
    this.commit();
    return clone(event);
  }

  listPrompts(): PromptDefinition[] {
    return clone(this.state.prompts);
  }

  savePrompt(prompt: PromptDefinition): PromptDefinition {
    const index = this.state.prompts.findIndex((item) => item.id === prompt.id && item.version === prompt.version);
    if (index >= 0) this.state.prompts[index] = clone(prompt);
    else this.state.prompts.push(clone(prompt));
    this.commit();
    return clone(prompt);
  }

  getAiConfig(): AiConfig {
    if (this.pendingAiConfig) return clone(this.pendingAiConfig);
    const stored = readJsonStorage<Partial<AiConfig>>(AI_CONFIG_KEY, {});
    // When localStorage is accessible but the key has disappeared, the
    // generic memory cache may still contain a key cleared by another tab.
    if (stored.status === 'memory-fallback' && !stored.issue) return clone(DEFAULT_AI_CONFIG);
    return { ...clone(DEFAULT_AI_CONFIG), ...stored.value };
  }

  private readonly aiConfigListeners = new Set<(config: AiConfig, fromSync: boolean) => void>();

  subscribeAiConfig(listener: (config: AiConfig, fromSync: boolean) => void): () => void {
    this.aiConfigListeners.add(listener);
    return () => this.aiConfigListeners.delete(listener);
  }

  // STORE-007 (design trade-off): BYOK must persist on this device to work
  // offline, so the apiKey is stored in plaintext in localStorage. The original
  // design is unchanged; only the risk surface is reduced: the key lives in this
  // single dedicated key, `clearAiConfig()` is the one-click wipe, and the
  // settings UI must disclose that the key is kept in plaintext on this browser.
  saveAiConfig(config: AiConfig): AiConfig {
    return this.persistAiConfig({ ...clone(config), updatedAt: nowIso() });
  }

  saveAiConfigFromSync(config: AiConfig): AiConfig {
    return this.persistAiConfig(clone(config), true);
  }

  private persistAiConfig(next: AiConfig, fromSync = false): AiConfig {
    const result = writeJsonStorage(AI_CONFIG_KEY, next);
    // Only keep an unsaved browser edit when storage actually failed. A
    // server-side render has no per-user browser storage, so the shared
    // repository must never start caching that request's credentials.
    this.pendingAiConfig = !result.persisted && result.issue ? next : undefined;
    this.notifyAiConfig(next, fromSync);
    return clone(next);
  }

  private notifyAiConfig(next: AiConfig, fromSync: boolean): void {
    for (const listener of this.aiConfigListeners) {
      try {
        listener(clone(next), fromSync);
      } catch {
        /* listener failures must not break persistence */
      }
    }
  }

  clearAiConfig(): void {
    removeStorageValue(AI_CONFIG_KEY);
    this.pendingAiConfig = undefined;
  }

  clearAllConversationData(): void {
    this.state = { ...clone(EMPTY_STATE), clearedAt: nowIso() };
    this.commit();
  }
}

export const conversationRepository = new ConversationRepository();
export const defaultAiConfig = clone(DEFAULT_AI_CONFIG);
