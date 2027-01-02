import {chess} from './dimensions.js'
import {volumeX,volumeZ,corner} from './pavilion-plan.js'
// Physical metres. +Z is south. The display plinth and the interaction use the same transform.
// These are explicit, individually art-directed commissions, never a spawn loop over site records.
export const volumes=[
 {id:'mia-world',room:'星界馆 · 环形阅读区窗边矮架',x:volumeX,z:volumeZ,y:.852,face:corner.a,lean:.52,dye:'#204269',motif:'orbit'},
 {id:'fox-penguin',room:'潮生书局 · 窗边矮架',x:-60.73,z:-7.74,y:.83,face:1.18,lean:1.1,dye:'#07696c',motif:'foam'},
 {id:'little-girl-in-giant-country',room:'潮生书局 · 比例尺旁',x:-60.73,z:-9.62,y:1.02,face:1.48,lean:.97,dye:'#813c41',motif:'stride'},
 {id:'star-child',room:'潮生书局 · 星盘旁',x:-60.73,z:-11.42,y:.94,face:1.78,lean:1.12,dye:'#252753',motif:'stars'},
 {id:'zhenhai-refining',room:'潮生书局 · 海堤架',x:-57.07,z:-7.74,y:.94,face:-1.25,lean:1.08,dye:'#984019',motif:'kiln'},
 {id:'agi-land',room:'潮生书局 · 校样台',x:-57.07,z:-9.62,y:.99,face:-1.52,lean:1.03,dye:'#1a5045',motif:'lattice'},
 {id:'delan-succession',room:'潮生书局 · 铜潜水钟旁',x:-57.07,z:-11.42,y:.91,face:-1.76,lean:1.14,dye:'#2e404e',motif:'diver'},
 // The manuscript lives on the existing ground-floor literature reading table, not a menu.
 {id:'miia-text1',sourceKey:'miia-text:text1',room:'星界馆 · 文学馆长阅读桌',roomEn:'Star Pavilion · Literature reading table',x:69.12,z:13.37,y:.75,face:Math.PI,lean:.10,dye:'#4d5f79',motif:'notebook'},
 // One original mathematics/programming note, a different existing actual reading table.
 {id:'miia-text8',sourceKey:'miia-text:text8',room:'星界馆 · 文学馆入口长桌南席',roomEn:'Star Pavilion · Entrance reading table, south seat',x:41.70,z:13.93,y:.75,face:0,lean:.07,dye:'#786049',motif:'fieldnote',binding:'slip'},
 // Actual existing company reception desk, not an organizations index.
 {id:'org-delan-dossier',sourceKey:'organization:delan',room:'德澜思拓总部 · 一层航次交接台',roomEn:'Delansi headquarters · Ground-floor dispatch reception',x:-289.6,z:360.43,y:1.2895,face:Math.PI,lean:.13,dye:'#185b61',motif:'dispatch',binding:'dossier'},
 // A school document hosted in the existing Kezhaozhen Academy teaching room.
 // This does not identify the academy as the whole school or claim any members are present.
 {id:'org-zhihua-dossier',sourceKey:'organization:zhihua',room:'科照真学院 · 一层教室阅读桌（哲华学校资料册）',roomEn:'Kezhaozhen Academy · Ground-floor classroom reading table (Zhehua School dossier)',x:-456,z:-390.72,y:.778,face:0,lean:.09,dye:'#634d76',motif:'academy',binding:'schoolbook'}
]
export const table={id:'compound-chess',room:'因派棋社 · 临街对局桌',x:-58.9,z:10.06,y:chess.height,face:Math.PI}
// A single logic board on the existing science-hall ground-floor desk.
export const rabbitTable={id:'cunning-rabbit',sourceKey:'game:cunning-rabbit',title:'狡兔三窟',room:'星界馆 · 自然科学馆首层长桌',x:41.7,z:-13.38,y:.75,face:0}
// Deliberately give the build a range of activity, not a static "find character" point.
export const activityAreas={
 'character:mowen':'科照真学院、树院、小食堂',
 'character:haruka':'观学院、树院、连檐长街',
 'character:miya':'德澜总部、联合阅图室、深海装备站',
 'character:mia':'榆树巷、星界馆窗边',
 'character:miia':'榆树巷、星界馆窗边',
 'character:amiya':'榆树巷、回澜街、星界馆'
}
// Local examination is never a distant menu, including at the back of a wall.
export function within(a,s){
 if(s.lift||s.y>2.45)return false
 if(a===table)return s.z>6.53&&s.z<12.65&&Math.abs(s.x-table.x)<2.92&&Math.hypot(s.x-a.x,s.z-a.z)<2.58
 if(a===rabbitTable)return s.y>1.35&&s.y<2.1&&s.z> -12.65&&s.z< -11.72&&Math.abs(s.x-a.x)<.36&&Math.hypot(s.x-a.x,s.z-a.z)<1.75
 // Aisle-side, ground-level, facing the actual manuscript on an existing desk.
 if(a.sourceKey==='miia-text:text1')return s.y>1.35&&s.y<2.1&&s.z>11.75&&s.z<12.73&&Math.abs(s.x-a.x)<.32&&Math.hypot(s.x-a.x,s.z-a.z)<1.7
 if(a.sourceKey==='miia-text:text8')return s.y>1.35&&s.y<2.1&&s.z>14.64&&s.z<15.55&&Math.abs(s.x-a.x)<.32&&Math.hypot(s.x-a.x,s.z-a.z)<1.7
 if(a.sourceKey==='organization:delan')return s.y>1.35&&s.y<2.1&&!(s.officeLift>.1)&&s.z>358.3&&s.z<359.67&&Math.abs(s.x-a.x)<.45&&Math.hypot(s.x-a.x,s.z-a.z)<1.75
 if(a.sourceKey==='organization:zhihua')return s.y>1.35&&s.y<2.1&&!(s.officeLift>.1)&&s.z> -389.95&&s.z< -389.05&&Math.abs(s.x-a.x)<.4&&Math.hypot(s.x-a.x,s.z-a.z)<1.7
 if(a.motif==='orbit')return Math.hypot(s.x-a.x,s.z-a.z)<2.35
 return s.z< -6.41&&s.z> -12.45&&Math.abs(s.x+58.9)<1.78&&Math.hypot(s.x-a.x,s.z-a.z)<2.32
}
export function focus(books,s){
 if(within(table,s)){
  const x=table.x-s.x,z=table.z-s.z
  if(x*Math.sin(s.yaw)-z*Math.cos(s.yaw)>.23*Math.hypot(x,z))return table
 }
 if(within(rabbitTable,s)){
  const x=rabbitTable.x-s.x,z=rabbitTable.z-s.z
  if(x*Math.sin(s.yaw)-z*Math.cos(s.yaw)>.61*Math.hypot(x,z))return rabbitTable
 }
 let best,score=-Infinity
 for(const a of volumes){
  if(!books[a.id]||!within(a,s))continue
  const dx=a.x-s.x,dz=a.z-s.z,d=Math.hypot(dx,dz)
  const dot=(dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))/Math.max(.01,d)
  const v=dot-d*.22
  if(dot>.61&&v>score){score=v;best=a}
 }
 return best
}
