// Behavioural tests for the conversation kernel fixes (ENGINE-01..10 extras).
// Run with:
//   node --test --experimental-strip-types --experimental-specifier-resolution=node \
//     --import ./tests/ts-resolve-hooks.mjs tests/fix-engine.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { redactSensitiveText, exportSafeAiConfig } from '../src/conversation/privacy.ts';
import { LevelSystem } from '../src/conversation/levelSystem.ts';
import { CanonGuard } from '../src/conversation/canonGuard.ts';
import { ToolDispatcher } from '../src/conversation/toolDispatcher.ts';
import { parseMessageParts } from '../src/conversation/stickers.ts';
import { MemoryManager } from '../src/conversation/memoryManager.ts';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/** In-memory stand-in for ConversationRepository, enough for the kernel classes under test. */
function makePersist() {
  const levelProfiles = new Map();
  const levelEvents = [];
  const memories = [];
  return {
    getLevelProfile: (userId) => (levelProfiles.has(userId) ? clone(levelProfiles.get(userId)) : undefined),
    saveLevelProfile: (profile) => {
      levelProfiles.set(profile.userId, clone(profile));
      return clone(profile);
    },
    listLevelEvents: (userId) => levelEvents
      .filter((event) => !userId || event.metadata?.userId === userId)
      .map(clone),
    saveLevelEvent: (event) => {
      levelEvents.push(clone(event));
      return clone(event);
    },
    listMemories: (includeDeleted = false) => includeDeleted
      ? clone(memories)
      : clone(memories.filter((memory) => !memory.isDeleted)),
    saveMemory: (memory) => {
      const index = memories.findIndex((item) => item.id === memory.id);
      if (index >= 0) memories[index] = clone(memory);
      else memories.push(clone(memory));
      return clone(memory);
    },
    updateMemory: (id, patch) => {
      const index = memories.findIndex((item) => item.id === id);
      if (index < 0) return undefined;
      memories[index] = { ...memories[index], ...patch, updatedAt: new Date().toISOString() };
      return clone(memories[index]);
    },
  };
}

function memoryRecord(over = {}) {
  return {
    id: `mem-${Math.random().toString(36).slice(2)}`,
    scope: 'user',
    type: 'preference',
    title: '',
    content: '',
    source: 'test',
    userConfirmed: true,
    canonStatus: 'canon',
    confidence: 1,
    importance: 0.5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    applicableCharacters: [],
    applicableProjects: [],
    tags: [],
    version: 1,
    isDeleted: false,
    ...over,
  };
}

// ---- ENGINE-01: redaction that MUST happen ----

const MUST_REDACT = [
  ['cn-mobile', '联系我 13812345678', /13812345678/],
  ['cn-mobile-86', '拨打 +86 13812345678', /13812345678/],
  ['email', '邮箱 alice.wang@example.com 请回复', /alice\.wang@example\.com/],
  ['cn-idcard', '身份证 110101199003077758', /110101199003077758/],
  ['ipv4', '内网 192.168.1.10 不可达', /192\.168\.1\.10/],
  ['ak-sk', 'AccessKey AKID9f3k2m4n5p6q7r8s9t0u', /AKID9f3k2m4n5p6q7r8s9t0u/],
  ['jwt', 'token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c', /eyJhbGciOiJIUzI1NiJ9/],
  ['sk-key', 'sk-abcdefgh1234567890XYZ', /sk-abcdefgh1234567890XYZ/],
  ['aiza-key', 'AIzaSyA1234567890abcdefghijklmnopq', /AIzaSyA1234567890abcdefghijklmnopq/],
  ['bearer', 'Authorization: Bearer abcdef1234567890ABCDEF', /abcdef1234567890ABCDEF/],
];

for (const [label, sample, leakPattern] of MUST_REDACT) {
  test(`redactSensitiveText redacts ${label}`, () => {
    const output = redactSensitiveText(sample);
    assert.ok(!leakPattern.test(output), `expected ${label} to be redacted, got: ${output}`);
  });
}

// ---- ENGINE-01: boundary — ordinary values that must NOT be redacted ----

const MUST_KEEP = [
  ['iso-timestamp', '生成于 2026-11-22T10:30:00.000Z', '2026-11-22T10:30:00.000Z'],
  ['unix-seconds', 'timestamp 1732243200', '1732243200'],
  ['unix-millis', 'epoch 1732243200123', '1732243200123'],
  ['plain-id', '消息 msg_abc123 已保存', 'msg_abc123'],
  ['price-cny', '价格 ¥199.5', '¥199.5'],
  ['price-yuan', '原价 199元', '199元'],
  ['price-usd', 'amount $1,200', '$1,200'],
];

for (const [label, sample, kept] of MUST_KEEP) {
  test(`redactSensitiveText keeps ${label} intact`, () => {
    const output = redactSensitiveText(sample);
    assert.ok(output.includes(kept), `expected ${label} to stay intact, got: ${output}`);
  });
}

// ---- ENGINE-10: semantic header filtering in AI config export ----

test('exportSafeAiConfig filters secret-semantic header names, keeps ordinary headers', () => {
  const exported = exportSafeAiConfig({
    enabled: true,
    provider: 'openai-compatible',
    providerLabel: 'x',
    baseUrl: 'http://x',
    model: 'm',
    apiKey: 'secret-value',
    temperature: 0.7,
    maxTokens: 100,
    contextWindow: 1000,
    stream: true,
    timeoutMs: 1000,
    retry: 0,
    headers: {
      'X-API-Key': 'header-secret-123',
      Authorization: 'Bearer zz',
      'X-Auth-Token': 'token-secret',
      'App-Secret': 'app-secret',
      'Content-Type': 'application/json',
    },
    semanticSearch: false,
    embeddingModel: '',
    embeddingBaseUrl: '',
    updatedAt: new Date().toISOString(),
  });
  assert.equal(exported.headers['X-API-Key'], undefined);
  assert.equal(exported.headers.Authorization, undefined);
  assert.equal(exported.headers['X-Auth-Token'], undefined);
  assert.equal(exported.headers['App-Secret'], undefined);
  assert.equal(exported.headers['Content-Type'], 'application/json');
  assert.equal(exported.hasApiKey, true);
});

// ---- ENGINE-02: idempotent level events ----

test('applyEvent scores the same triggering message + event kind only once', () => {
  const persist = makePersist();
  const levels = new LevelSystem(persist);
  const first = levels.applyEvent({ eventType: 'valid-interaction', reason: 'turn 1', triggeredBy: 'msg-1' });
  const duplicate = levels.applyEvent({ eventType: 'valid-interaction', reason: 'turn 2', triggeredBy: 'msg-1' });
  assert.equal(duplicate.id, first.id, 'duplicate event returns the original event');
  const profile = levels.getProfile();
  assert.equal(profile.interactionPoints, 4, 'points must not stack on replay');
  assert.equal(persist.listLevelEvents().length, 1);
});

test('relationship/trust deltas are not doubled for the same triggering message', () => {
  const persist = makePersist();
  const levels = new LevelSystem(persist);
  levels.applyEvent({
    eventType: 'trust-gained', reason: 'r', triggeredBy: 'msg-2',
    relationshipCharacterId: 'char-a', relationshipDelta: 2, trustDelta: 1,
  });
  levels.applyEvent({
    eventType: 'trust-gained', reason: 'r replay', triggeredBy: 'msg-2',
    relationshipCharacterId: 'char-a', relationshipDelta: 2, trustDelta: 1,
  });
  const profile = levels.getProfile();
  assert.equal(profile.relationshipLevels['char-a'], 2);
  assert.equal(profile.trust['char-a'], 1);
});

test('a different triggering message still scores a fresh event', () => {
  const persist = makePersist();
  const levels = new LevelSystem(persist);
  levels.applyEvent({ eventType: 'valid-interaction', reason: 'turn 1', triggeredBy: 'msg-1' });
  levels.applyEvent({ eventType: 'valid-interaction', reason: 'turn 2', triggeredBy: 'msg-2' });
  assert.equal(levels.getProfile().interactionPoints, 8);
});

// ---- ENGINE-09: revertEvent rolls back relationship/trust/exploration/node ----

test('revertEvent reverse-subtracts relationship, trust, exploration and reclaims the node', () => {
  const persist = makePersist();
  const levels = new LevelSystem(persist);
  const event = levels.applyEvent({
    eventType: 'trust-gained',
    reason: 'reversible turn',
    triggeredBy: 'msg-3',
    relationshipCharacterId: 'char-b',
    relationshipDelta: 5,
    trustDelta: 3,
    explorationId: 'loc-1',
    explorationDelta: 20,
    storyNodeId: 'node-x',
    reversible: true,
  });
  const before = levels.getProfile();
  assert.equal(before.relationshipLevels['char-b'], 5);
  assert.equal(before.trust['char-b'], 3);
  assert.equal(before.explorationProgress['loc-1'], 20);
  assert.ok(before.unlockedStoryNodes.includes('node-x'));

  const after = levels.revertEvent(event.id);
  assert.ok(after);
  assert.equal(after.relationshipLevels['char-b'], 0);
  assert.equal(after.trust['char-b'], 0);
  assert.equal(after.explorationProgress['loc-1'], 0);
  assert.ok(!after.unlockedStoryNodes.includes('node-x'));
  assert.equal(after.interactionPoints, 0);
});

// ---- ENGINE-05: canonGuard no longer matches on shared generic tags ----

test('canonGuard does not flag unrelated records sharing generic tags', () => {
  const persist = makePersist();
  persist.saveMemory(memoryRecord({ title: '发色设定', content: '银白短发', tags: ['preference'] }));
  persist.saveMemory(memoryRecord({ title: '喜欢的颜色', content: '蓝色', tags: ['preference'] }));
  const guard = new CanonGuard(persist);
  const assessment = guard.assessMemory({
    scope: 'user',
    type: 'preference',
    title: '瞳色设定',
    content: '金色',
    source: 'user',
    canonStatus: 'user-preference',
    tags: ['preference'],
  });
  assert.equal(assessment.verdict, 'pass');
  assert.equal(assessment.conflicts.length, 0);
});

test('canonGuard still flags a same-title conflicting locked record', () => {
  const persist = makePersist();
  persist.saveMemory(memoryRecord({ title: '发色设定', content: '银白短发', tags: ['preference'] }));
  const guard = new CanonGuard(persist);
  const assessment = guard.assessMemory({
    scope: 'user',
    type: 'preference',
    title: '发色设定',
    content: '黑色长发',
    source: 'user',
    canonStatus: 'canon',
    tags: ['preference'],
  });
  assert.notEqual(assessment.verdict, 'pass');
  assert.equal(assessment.conflicts.length, 1);
});

// ---- ENGINE-06: toolDispatcher argument validation + readable errors ----

test('toolDispatcher distinguishes unknown tool, invalid arguments, missing arg and execution error', async () => {
  const dispatcher = new ToolDispatcher();
  const unknown = await dispatcher.dispatch({ name: 'no-such-tool', arguments: {} });
  assert.equal(unknown.status, 'failed');
  assert.match(unknown.result.error, /Tool is not registered\./);

  dispatcher.register({
    name: 'echo',
    description: 'echo',
    requiredArgs: ['text'],
    execute: (args) => ({ echoed: args.text }),
  });

  const undefinedArgs = await dispatcher.dispatch({ name: 'echo', arguments: undefined });
  assert.equal(undefinedArgs.status, 'failed');
  assert.match(undefinedArgs.result.error, /Invalid arguments/);

  const emptyArgs = await dispatcher.dispatch({ name: 'echo', arguments: {} });
  assert.equal(emptyArgs.status, 'failed');
  assert.match(emptyArgs.result.error, /Missing required argument\(s\): text/);

  dispatcher.register({
    name: 'boom',
    description: 'throws',
    execute: () => { throw new Error('missing text argument'); },
  });
  const failed = await dispatcher.dispatch({ name: 'boom', arguments: {} });
  assert.equal(failed.status, 'failed');
  assert.match(failed.result.error, /Tool execution failed: missing text argument/);
});

// ---- ENGINE-07 + STORE-001: sticker parsing robustness ----

test('parseMessageParts strips unknown sticker ids instead of echoing the raw marker', () => {
  const parts = parseMessageParts('你好 [[sticker:no-such-id]] 再见');
  const rawText = parts.filter((part) => part.type === 'text').map((part) => part.value).join('');
  assert.ok(!rawText.includes('no-such-id'));
  assert.ok(!rawText.includes('[['));
});

test('parseMessageParts keeps known stickers and surrounding text', () => {
  const parts = parseMessageParts(`你好 [[sticker:cheer]] 再见`);
  assert.deepEqual(parts.filter((part) => part.type === 'sticker').map((part) => part.sticker.id), ['cheer']);
  const rawText = parts.filter((part) => part.type === 'text').map((part) => part.value).join('');
  assert.ok(rawText.includes('你好') && rawText.includes('再见'));
});

test('parseMessageParts degrades safely on non-string input', () => {
  for (const dirty of [undefined, null, 42, {}, [], NaN]) {
    assert.deepEqual(parseMessageParts(dirty), [{ type: 'text', value: '' }]);
  }
});

// ---- ENGINE-04: memory capacity cap + version archival ----

test('memoryManager evicts lowest-importance non-confirmed memories past the active cap', () => {
  const persist = makePersist();
  const memories = new MemoryManager(persist);
  for (let i = 0; i < 205; i += 1) {
    memories.create({
      scope: 'user',
      type: 'preference',
      title: `偏好条目 ${i}`,
      content: `内容 ${i}`,
      source: 'test',
      userConfirmed: false,
      canonStatus: 'inferred',
      importance: i / 205,
    });
  }
  assert.ok(persist.listMemories().length <= 200, `active memories: ${persist.listMemories().length}`);
});

test('a superseded previous version is archived but stays in version history', () => {
  const persist = makePersist();
  const memories = new MemoryManager(persist);
  const v1 = memories.create({
    scope: 'user', type: 'fact', title: '生日', content: '一月',
    source: 'test', canonStatus: 'inferred',
  });
  const v2 = memories.create({
    scope: 'user', type: 'fact', title: '生日', content: '二月',
    source: 'test', canonStatus: 'inferred',
  });
  assert.notEqual(v1.id, v2.id);
  assert.equal(v2.version, 2);
  assert.equal(v2.supersedes, v1.id);
  assert.ok(!persist.listMemories().some((memory) => memory.id === v1.id), 'old version archived');
  assert.equal(memories.getVersionHistory(v2.id).length, 2);
});
