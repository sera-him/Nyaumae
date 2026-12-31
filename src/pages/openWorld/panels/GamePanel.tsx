import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { GAMES } from '@/game/openWorld/atlas';
import { useLocale } from '@/hooks/useLocale';

type AnyGame = LazyExoticComponent<ComponentType<Record<string, unknown>>>;

const GAME_COMPONENTS: Record<string, AnyGame> = {
  'cat-machine': lazy(() => import('@/sections/CatMachine')),
  'city-builder': lazy(() => import('@/pages/CityBuilderGame')),
  stellar: lazy(() => import('@/sections/SpaceGame')),
  'compound-chess': lazy(() => import('@/sections/ChessRules')),
  'box-battle': lazy(() => import('@/sections/BoxDuel')),
  'super-24': lazy(() => import('@/sections/Super24')),
  'skill-tic-tac-toe': lazy(() => import('@/sections/SkillTicTacToe')),
  'hell-maze-vi': lazy(() => import('@/sections/HellMaze')),
  'cunning-rabbit': lazy(() => import('@/sections/ThreeHoles')),
  'fractal-echo': lazy(() => import('@/sections/FractalEcho')),
  'neural-echo': lazy(() => import('@/sections/NeuralEcho')),
  'neural-clash': lazy(() => import('@/pages/NeuralClash')),
  'cat-mouse': lazy(() => import('@/pages/CatMouseGame')),
  'giant-catch': lazy(() => import('@/sections/GiantCatch')),
  'reach-finish': lazy(() => import('@/sections/ReachFinishGame')),
  'femme-library': lazy(() => import('@/sections/FemmeLibrary')),
};

export default function GamePanel({ gameId }: { gameId: string }) {
  const en = useLocale() === 'en';
  const Game = GAME_COMPONENTS[gameId];
  const meta = GAMES.find((game) => game.id === gameId);
  if (!Game) {
    return <p className="ow-panel-loading"><span>{en ? 'This cabinet is being wired up.' : '这台街机还在接线。'}</span></p>;
  }
  return (
    <div className="ow-game">
      {meta && (
        <p className="ow-game-meta">
          {meta.cover ? <img width="80" height="45" className="rounded" src={meta.cover} alt="" /> :
            <span style={{ color: meta.color }}>{meta.icon}</span>}
          {meta.desc[en ? 'en' : 'zh']}
        </p>
      )}
      <div className="ow-game-stage">
        <Game />
      </div>
    </div>
  );
}
