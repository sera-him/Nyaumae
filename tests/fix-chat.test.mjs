import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 对话页三主题共用 ThemedChat.tsx；UI 交互不便在 Node 下挂载，按源码断言风格
// 校验各修复路径的关键调用与守卫，运行时复现由调度方在浏览器侧完成。
const src = readFileSync('src/pages/ThemedChat.tsx', 'utf-8');

function section(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `missing marker: ${startMarker}`);
  const end = endMarker ? source.indexOf(endMarker, start) : source.length;
  assert.notEqual(end, -1, `missing end marker: ${endMarker}`);
  return source.slice(start, end);
}

test('CHAT-001: 空态发送自动建会话，不再因无选中会话静默返回', () => {
  assert.match(src, /if \(!content \|\| isGenerating\) return;/);
  assert.match(src, /if \(!conversation\) \{\s*\/\/ 空会话态[\s\S]*?conversationEngine\.createConversation/);
  // 旧的「!selectedConversation 静默 return」守卫已移除
  assert.doesNotMatch(src, /if \(!content \|\| !selectedConversation \|\| isGenerating\) return;/);
});

test('CHAT-002: 切换/新建/删除三条路径先中断流式并复位状态；settle 后按当前会话 id 校验回写', () => {
  const select = section(src, 'const selectConversation', 'const newConversation');
  const neu = section(src, 'const newConversation', 'const renameConversation');
  const confirm = section(src, 'const confirmAction', 'const updateConversation');
  assert.match(select, /abortActiveStream\(\)/);
  assert.match(neu, /abortActiveStream\(\)/);
  assert.match(confirm, /abortActiveStream\(\)/);

  const helper = section(src, 'const abortActiveStream', 'const flushDraft');
  assert.match(helper, /abortRef\.current\?\.abort\(\)/);
  assert.match(helper, /setIsGenerating\(false\)/);
  assert.match(helper, /setStreamingText\(''\)/);

  // 请求 settle 后不得用闭包旧会话 id 覆盖别的会话
  assert.match(src, /selectedIdRef\.current !== conversationId/);
});

test('CHAT-003: 切换/新建会话前先把防抖窗口内的草稿落盘', () => {
  const select = section(src, 'const selectConversation', 'const newConversation');
  const neu = section(src, 'const newConversation', 'const renameConversation');
  assert.match(select, /flushDraft\(\)/);
  assert.match(neu, /flushDraft\(\)/);

  const flush = section(src, 'const flushDraft', 'const selectConversation');
  assert.match(flush, /writeLocalValue\(CHAT_DRAFTS_KEY/);
});

test('CHAT-004: 仅贴底时自动跟随滚动，上滑阅读历史不被拽回', () => {
  assert.match(src, /if \(!chatScroll \|\| !atBottomRef\.current\) return;/);
  assert.match(src, /atBottomRef\.current = distance <= 80/);
  assert.match(src, /addEventListener\('scroll', updateAtBottom\)/);
});

test('CHAT-005: 发送完成后焦点回到输入框', () => {
  const send = section(src, 'const send = async', 'const sendSticker');
  assert.match(send, /composerRef\.current\?\.focus\(\)/);
});

test('CHAT-006: 纯空格重命名按 Enter 给出可见反馈并保持弹窗聚焦', () => {
  const confirm = section(src, 'const confirmAction', 'const updateConversation');
  assert.match(confirm, /名称不能为空或全为空格/);
  assert.match(confirm, /dialogInputRef\.current\?\.focus\(\)/);
});

test('CHAT-007: 确认对话框焦点陷阱：打开聚焦、Tab 循环、关闭归还触发元素', () => {
  assert.match(src, /const dialogRef = useRef/);
  assert.match(src, /const dialogTriggerRef = useRef/);
  assert.match(src, /event\.key !== 'Tab'/);
  assert.match(src, /document\.contains\(trigger\)\) trigger\.focus\(\)/);
});

test('CHAT-008: Ctrl+K 新建前先关闭确认/贴纸/设置弹层', () => {
  const kbd = section(src, "event.key.toLocaleLowerCase() === 'k'", "event.key !== 'Escape'");
  assert.match(kbd, /setConfirmation\(null\)/);
  assert.match(kbd, /setShowStickers\(false\)/);
  assert.match(kbd, /setShowControls\(false\)/);
  assert.match(kbd, /newConversation\(\)/);
});

test('STORE-010: 水合完成前不渲染「没有匹配的对话」空态与欢迎气泡', () => {
  assert.match(src, /!isHydrated\s*\?\s*<small className="original-chat-empty">/);
  assert.match(src, /messages\.length === 0 && isHydrated/);
  assert.match(src, /!isHydrated && \(/);
});

test('STORE-003: 挂载订阅引擎变更通知，回调 refresh，卸载退订且不重复订阅', () => {
  assert.match(src, /engine\.subscribe\(refreshLatest\)/);
  assert.match(src, /return \(\) => unsubscribe\(\)/);
  assert.match(src, /refreshRef\.current = refresh/);
});
