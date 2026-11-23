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
  /** Last local mutation time; drives last-write-wins cloud sync. */
  updatedAt: string;
}

const EMPTY_STATE: ConversationState = {
  schemaVersion: SCHEMA_VERSION,
  conversations: [],
  messages: [],
  memories: [],
  levelEvents: [],
  levelProfiles: [],
  prompts: [],
  updatedAt: nowIso(),
};

const DEFAULT_AI_CONFIG: AiConfig = {
  enabled: false,
  provider: 'browser',
  providerLabel: 'Nyaumae-Storyteller',
  baseUrl: 'browser://site-model',
  model: 'nyaumae-gpt-storyteller-5m',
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
  updatedAt: nowIso(),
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
    && Array.isArray(value.prompts);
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

/** Union by id; on conflict keep the record with the newer timestamp. Local-only entries survive. */
function mergeById<T extends { id: string }>(
  local: T[],
  remote: T[],
  timestamp: (item: T) => string,
): T[] {
  const map = new Map<string, T>();
  for (const item of local) map.set(item.id, item);
  for (const item of remote) {
    const existing = map.get(item.id);
    if (!existing || compareIso(timestamp(item), timestamp(existing)) >= 0) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

function mergeLevelProfiles(local: LevelProfile[], remote: LevelProfile[]): LevelProfile[] {
  const map = new Map<string, LevelProfile>();
  for (const item of local) map.set(item.userId, item);
  for (const item of remote) {
    const existing = map.get(item.userId);
    if (!existing || compareIso(item.updatedAt, existing.updatedAt) >= 0) {
      map.set(item.userId, item);
    }
  }
  return Array.from(map.values());
}

export class ConversationRepository {
  private state: ConversationState;
  private readonly listeners = new Set<(state: ConversationState) => void>();
  private persisted = true;
  private aiConfigPersisted = true;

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
    if (event.key !== STORAGE_KEY) return;
    if (event.storageArea !== window.localStorage) return;
    const remote = this.hydrate(readState());
    this.mergeExternalState(remote);
  };

  /**
   * STORE-003: union local and remote by id, newer `updatedAt` wins on conflict.
   * Local-only entries (unsynced increments in this tab) are preserved; the
   * remote snapshot never replaces the in-memory state wholesale.
   */
  private mergeExternalState(remote: ConversationState): void {
    const timestamp = (item: { updatedAt?: string; createdAt?: string }): string =>
      isoString(item.updatedAt) || isoString(item.createdAt);
    this.state = {
      schemaVersion: SCHEMA_VERSION,
      conversations: mergeById(this.state.conversations, remote.conversations, timestamp),
      messages: mergeById(this.state.messages, remote.messages, timestamp),
      memories: mergeById(this.state.memories, remote.memories, timestamp),
      levelEvents: mergeById(this.state.levelEvents, remote.levelEvents, timestamp),
      levelProfiles: mergeLevelProfiles(this.state.levelProfiles, remote.levelProfiles),
      prompts: mergeById(this.state.prompts, remote.prompts, timestamp),
      updatedAt: compareIso(this.state.updatedAt, remote.updatedAt) >= 0
        ? this.state.updatedAt
        : remote.updatedAt,
    };
    // Notify subscribers, but do NOT commit back: the external change already
    // reached disk, and writing back would trigger a cross-tab write loop.
    this.notifyListeners();
  }

  /** Change feed for the cloud-sync bridge; listeners must not mutate state. */
  subscribe(listener: (state: ConversationState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      try {
        listener(clone(this.state));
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
    return this.aiConfigPersisted;
  }

  /** Cloud-sync entry points. */
  getStateSnapshot(): ConversationState {
    return clone(this.state);
  }

  getStateUpdatedAt(): string {
    return this.state.updatedAt;
  }

  /** Replace local state with a pulled remote snapshot (last-write-wins). */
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

  softDeleteConversation(id: string): boolean {
    const conversation = this.state.conversations.find((item) => item.id === id && !item.isDeleted);
    if (!conversation) return false;
    conversation.isDeleted = true;
    conversation.updatedAt = nowIso();
    // STORE-005: cascade cleanup so the deleted conversation's messages and
    // conversation-scoped memories do not linger in the main arrays.
    this.state.messages = this.state.messages.filter((message) => message.conversationId !== id);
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
    const before = this.state.messages.length;
    this.state.messages = this.state.messages.filter((message) => message.id !== id);
    if (this.state.messages.length === before) return false;
    this.commit();
    return true;
  }

  removeMessagesAfter(conversationId: string, messageId: string): void {
    const index = this.state.messages.findIndex((message) => message.id === messageId && message.conversationId === conversationId);
    if (index < 0) return;
    this.state.messages = this.state.messages.filter((message, messageIndex) => message.conversationId !== conversationId || messageIndex <= index);
    this.commit();
  }

  clearConversationMessages(conversationId: string): void {
    this.state.messages = this.state.messages.filter((message) => message.conversationId !== conversationId);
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
    this.state.levelEvents.push(clone(event));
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
    const stored = readJsonStorage<Partial<AiConfig>>(AI_CONFIG_KEY, {});
    return { ...clone(DEFAULT_AI_CONFIG), ...stored.value };
  }

  private readonly aiConfigListeners = new Set<(config: AiConfig) => void>();

  subscribeAiConfig(listener: (config: AiConfig) => void): () => void {
    this.aiConfigListeners.add(listener);
    return () => this.aiConfigListeners.delete(listener);
  }

  // STORE-007 (design trade-off): BYOK must persist on this device to work
  // offline, so the apiKey is stored in plaintext in localStorage. The original
  // design is unchanged; only the risk surface is reduced: the key lives in this
  // single dedicated key, `clearAiConfig()` is the one-click wipe, and the
  // settings UI must disclose that the key is kept in plaintext on this browser.
  saveAiConfig(config: AiConfig): AiConfig {
    const next = { ...clone(config), updatedAt: nowIso() };
    const result = writeJsonStorage(AI_CONFIG_KEY, next);
    this.aiConfigPersisted = result.persisted;
    for (const listener of this.aiConfigListeners) {
      try {
        listener(clone(next));
      } catch {
        /* listener failures must not break persistence */
      }
    }
    return clone(next);
  }

  clearAiConfig(): void {
    removeStorageValue(AI_CONFIG_KEY);
    this.aiConfigPersisted = true;
  }

  clearAllConversationData(): void {
    this.state = clone(EMPTY_STATE);
    this.commit();
  }
}

export const conversationRepository = new ConversationRepository();
export const defaultAiConfig = clone(DEFAULT_AI_CONFIG);
