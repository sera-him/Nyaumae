import { lazy, useState, type ReactNode } from 'react';
import { ENTITY_BY_ID } from '@/game/openWorld/atlas';
import { award, clubGames, destination, isHost, nextTier, rank, venue,
  type ClubAction, type ClubGame, type ClubView, type Invite } from '@/game/openWorld/boardClub';
import { useLocale } from '@/hooks/useLocale';
import './boardClub.css';

const Chess = lazy(()=>import('./ClubChess'));
const Chances = lazy(()=>import('@/sections/SkillTicTacToe').then(module=>({default:module.ClubProbabilityMatch})));
type Props = {
  entity: string;
  view: ClubView;
  onAction:(action:ClubAction)=>boolean;
  onTravel:(id:string)=>void;
  children:ReactNode;
};
function label(id:string,en:boolean) {return ENTITY_BY_ID[id]?.label[en?'en':'zh']??id;}
function travelText(en:boolean,cost:number) {
  if (!cost) return en?'Travel free':'免费前往';
  return en?'Travel · '+cost+' stardust':'跃迁 · '+cost+' 星尘';
}

export function ClubGuide({view,en,onTravel}:{view:ClubView;en:boolean;onTravel:(id:string)=>void}) {
  const invite=view.state.active;
  if (!invite) return null;
  const id=destination(invite);
  return <div className="ow-club-guide">
    <span aria-hidden="true" style={{transform:'rotate('+view.bearing+'rad)'}}>↑</span>
    <b>{invite.returning ? (en?'Return to ':'赴约领奖 · '):(en?'Meet at ':'赴约对弈 · ')}
      {label(id,en)} · {Math.round(view.distance)} m</b>
    {view.distance>4 && <button type="button" onClick={()=>onTravel(id)}>{travelText(en,view.cost)}</button>}
  </div>;
}

export default function BoardClub({entity,view,onAction,onTravel,children}:Props) {
  const en=useLocale()==='en';
  const [playing,play] = useState<Invite>();
  const [claimed,thank] = useState(false);
  const [confirm,cancel] = useState(false);
  const {state,here,cost}=view;
  const invite=state.active;
  const host=isHost(entity);
  const venueId=invite ? venue(invite.game):'';
  const linked = invite && (entity===venueId || invite.host===entity);
  if (!host && !linked) return children;
  const t=(cn:string,eng:string)=>en?eng:cn;
  const gameName=(game:ClubGame)=>label(venue(game),en);
  const prize=(game:ClubGame,tier:number)=>{
    const dust=award(state,game,tier);
    return dust ? t('首胜基础奖励 '+dust+' 星尘',dust+' base stardust on first clear') : t('友谊赛','Friendly');
  };
  if (invite && playing===invite && here && entity===venueId && !invite.returning) {
    const done=(won:boolean)=>{
      if (onAction({type:won?'win':'loss',invite})) play(undefined);
    };
    return <div className="ow-club-match">
      <div className="ow-club-match-head">
        <b>{label(invite.host,en)} / {gameName(invite.game)} · {invite.tier}/3</b>
        <button type="button" onClick={()=>play(undefined)}>{t('退出本盘，保留邀约','Leave round, keep invite')}</button>
      </div>
      {invite.game==='compound-chess' ? <Chess tier={invite.tier} en={en} onResult={done}/> :
        <><p>{t('你执 O 先手。战胜 X 后确认赛果。','You play O. Beat X, then record the result.')}</p>
          <Chances level={invite.tier+2} onResult={done}/></>}
    </div>;
  }
  return <>
    <section className="ow-club" aria-label={t('棋局邀约','Board club')}>
      <header><strong>{t('棋局邀约','Board club')}</strong>
        <span>{clubGames.map(g=>gameName(g)+' '+rank(state,g)+'/3').join('　')}</span></header>
      {!invite && host && <>
        <p role="status">{claimed ? t('赛果已记下。下次见面，可以继续挑战。','Result recorded. Come back for another round.') :
          t('和'+label(entity,en)+'约一盘。到游戏实验场赴约，获胜后回来领取星尘。','Challenge '+label(entity,en)+'. Play at the arcade, then come back for your reward.')}</p>
        {here ? <div className="ow-club-options">
          {clubGames.map(game=>{
            const tier=nextTier(state,game);
            const wins=state.wins[game]?.[entity];
            return <button type="button" key={game} data-invite={game} onClick={()=>{
              if (onAction({type:'accept',game})) {thank(false);cancel(false);}
            }}>
              <b>{gameName(game)} · {t('第 '+tier+' 关','Stage '+tier)}</b>
              <small>{game==='compound-chess'? t(['巨鲸一步制胜','双车封线','一鼠封城'][tier-1],['Whale in one','Rook ladder','The mouse net'][tier-1]) :
                t('对战电脑 Lv','Face AI Lv')+(tier+2)} · {prize(game,tier)}</small>
              {wins && <small>{t('与这位对手的最佳成绩','Best with this opponent')} {wins}/3</small>}
            </button>;
          })}
        </div> : <button type="button" onClick={()=>onTravel(entity)}>{t('到角色身边发出邀约','Meet in person to invite')}</button>}
      </>}
      {invite && <>
        <h4>{label(invite.host,en)} / {gameName(invite.game)} · {invite.tier}/3</h4>
        {entity===destination(invite) && here ? invite.returning ? <>
          <p>{t('你赢下了约定的棋局。','You won the match.')} {prize(invite.game,invite.tier)}</p>
          <button className="ow-club-button" type="button" data-club="claim" onClick={()=>{
            if (onAction({type:'claim',invite})) thank(true);
          }}>{award(state,invite.game,invite.tier)>0?t('收下星尘','Collect stardust'):t('记下赛果','Record friendly')}</button>
        </> : <>
          <p>{invite.losses ? t('已尝试 '+invite.losses+' 盘。'+(invite.game==='compound-chess'?'对手可以示范走法。':'先看对方有没有两枚子连成一线。'),
            invite.losses+' attempts. '+(invite.game==='compound-chess'?'Ask for a suggested move.':'Look for two enemy marks in a line.')) :
            t('对手已经就位。确认赛果后才能回去领奖。','Your opponent is ready. Record the result after the game.')}</p>
          <button className="ow-club-button" type="button" data-club="start" onClick={()=>play(invite)}>{t('开始邀约对局','Play match')}</button>
          {invite.losses>0 && invite.tier>1 && <button type="button" onClick={()=>onAction({type:'easier',invite})}>
            {t('先回上一关练习','Practice an earlier stage')}</button>}
        </> : <>
          <p>{invite.returning?t('胜局已记录。回到邀请你的角色身边结算。','You won. Return to the host in person.') :
            t('邀约已保存。沿箭头步行到街机前互动，或使用跃迁。','Invite saved. Follow the arrow to the cabinet or warp there.')}</p>
          <button type="button" data-club="travel" onClick={()=>onTravel(destination(invite))}>
            {label(destination(invite),en)} · {travelText(en,cost)}</button>
        </>}
        {linked && !invite.returning && here && (confirm ?
          <><button type="button" onClick={()=>{onAction({type:'cancel',invite});cancel(false);}}>{t('确认取消邀约','Confirm cancellation')}</button>
            <button type="button" onClick={()=>cancel(false)}>{t('保留邀约','Keep invite')}</button></> :
          <button type="button" onClick={()=>cancel(true)}>{t('取消邀约','Cancel invite')}</button>)}
      </>}
    </section>
    {children}
  </>;
}
