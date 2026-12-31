import { Suspense, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ExternalLink, X } from 'lucide-react';
import type { WorldEntity } from '@/game/openWorld/types';
import { useLocale } from '@/hooks/useLocale';
import type { ClubAction, ClubView } from '@/game/openWorld/boardClub';
import BoardClub from './panels/BoardClub';
import DirectoryPanel from './panels/DirectoryPanel';
import TextPanel from './panels/TextPanel';
import StoryPanel from './panels/StoryPanel';
import CharacterPanel from './panels/CharacterPanel';
import PagePanel from './panels/PagePanel';
import GamePanel from './panels/GamePanel';
import ScratchPanel from './panels/ScratchPanel';
import ChatPanel from './panels/ChatPanel';
import '@/styles/world-textures.css';
import '@/styles/miia-themes.css';
import '@/styles/story-themes.css';
import '@/styles/playground-lab.css';
import '@/pages/ChatSkin.css';
import '@/pages/SweetDreamChat.css';
import '@/pages/AuroraChat.css';

interface WorldPanelProps {
  entity: WorldEntity;
  club?: ClubView;
  onClub?: (action:ClubAction)=>boolean;
  onClose: () => void;
  onOpen: (id: string) => void;
  onTravel: (id: string) => void;
}

const WIDE_PANELS = new Set(['game', 'scratch', 'chat']);

function PanelBody({ entity, onOpen, onTravel }: Omit<WorldPanelProps, 'onClose'>): ReactNode {
  const { panel } = entity;
  switch (panel.type) {
    case 'directory':
      return <DirectoryPanel scope={panel.scope} onOpen={onOpen} onTravel={onTravel} />;
    case 'story':
      return <StoryPanel storyId={panel.id} />;
    case 'character':
      return <CharacterPanel characterId={panel.id} onOpen={onOpen} />;
    case 'miia-text':
      return <TextPanel kind="miia-text" id={panel.id} />;
    case 'timeline-event':
      return <TextPanel kind="timeline-event" id={panel.id} />;
    case 'organization':
      return <TextPanel kind="organization" id={panel.id} />;
    case 'school-rules':
      return <TextPanel kind="school-rules" />;
    case 'page':
      return <PagePanel page={panel.page} />;
    case 'game':
      return <GamePanel gameId={panel.id} />;
    case 'scratch':
      return <ScratchPanel scratchId={panel.id} />;
    case 'chat':
      return <ChatPanel theme={panel.theme} />;
    default:
      return null;
  }
}

export default function WorldPanel({ entity, onClose, onOpen, onTravel, club, onClub }: WorldPanelProps) {
  const en = useLocale() === 'en';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      // Stop the world's own Escape handling, which would otherwise pause the game.
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const wide = WIDE_PANELS.has(entity.panel.type)
    || (entity.panel.type === 'page' && ['math-nctb', 'other-ocr', 'other-codex', 'other-analytics', 'ai-settings', 'math-fsiii'].includes(entity.panel.page));

  return (
    <div className="ow-panel-backdrop" onMouseDown={onClose}>
      <section
        className={`ow-panel ${wide ? 'is-wide' : ''}`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={entity.label[en ? 'en' : 'zh']}
      >
        <header className="ow-panel-head">
          <div className="ow-panel-title">
            <p className="ow-eyebrow">{entity.caption}</p>
            <h2>{entity.label[en ? 'en' : 'zh']}</h2>
          </div>
          <div className="ow-panel-actions">
            {entity.route && (
              <Link className="ow-panel-link" to={entity.route} onClick={onClose}>
                {en ? 'Original page' : '原页面'}<ExternalLink size={13} />
              </Link>
            )}
            <button className="ow-icon-button" onClick={onClose} aria-label={en ? 'Close' : '关闭'}><X /></button>
          </div>
        </header>
        <div className="ow-panel-body">
          <Suspense fallback={<div className="ow-panel-loading"><span>{en ? 'Opening…' : '正在打开…'}</span></div>}>
            {club && onClub ? (
              <BoardClub key={entity.id} entity={entity.id} view={club} onAction={onClub} onTravel={onTravel}>
                <PanelBody entity={entity} onOpen={onOpen} onTravel={onTravel} />
              </BoardClub>
            ) : <PanelBody entity={entity} onOpen={onOpen} onTravel={onTravel} />}
          </Suspense>
        </div>
      </section>
    </div>
  );
}
