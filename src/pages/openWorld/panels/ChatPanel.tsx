import ThemedChat from '@/pages/ThemedChat';
import type { ChatTheme } from '@/game/openWorld/types';

export default function ChatPanel({ theme }: { theme: ChatTheme }) {
  return (
    <div className="ow-chat">
      <ThemedChat theme={theme} />
    </div>
  );
}
