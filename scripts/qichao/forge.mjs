// Invoked from the main site's content build, using its TS resolver. Runtime imports
// include only commissioned objects. Neither the audit inventory nor URLs are served.
import fs from 'node:fs'
import path from 'node:path'
import {createRequire} from 'node:module'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
const home=path.dirname(fileURLToPath(import.meta.url))
const require=createRequire(path.resolve('package.json'))
const input=f=>fs.readFileSync(f,'utf8')
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex').slice(0,20)
const source=name=>import(pathToFileURL(path.resolve('src',name+'.ts')))
const esc=s=>JSON.stringify(s).replaceAll('<','\\u003c')
import {guard} from './guard.mjs'
import {compilePhysicalText,compilePhysicalOrganization} from './commissioned-text.mjs'
const {parseTextStory}=await source('content/textStory')
function parts(text){
 return parseTextStory(text).flatMap(p=>p.chapters.map(ch=>({...ch,part:p.title})))
}
function pages(book){
 if(!book.contentSource)return book.chapters.map(({title,content})=>({title,content}))
 if(!/^\/stories-content\/[\w.-]+\.txt$/.test(book.contentSource))throw Error('Unsafe story source')
 return parts(input('public'+book.contentSource))
}
const keys={chengwan:'澄湾',qingyu:'青屿',baichao:'白潮',lanxi:'岚汐',jinghai:'镜海',yujian:'雨见',xingpu:'星浦',haiting:'海庭',xuanjiao:'玄礁',fuguang:'浮光',xijia:'夕岬',yuanchui:'渊垂',yuanxi:'远汐'}
export async function forge(out=path.resolve('public/qichao'),check=false){
 guard(out)
 // The source search corpus is an input to the construction audit, not a
 // second commissioned work. Refresh it before importing fullSearchIndex.
 // Check-only remains read-only and refuses out-of-date derived prose.
 const corpus=spawnSync(process.execPath,['scripts/generate-frequency-corpus.mjs',...(check?['--check']:[])],{stdio:'inherit',cwd:process.cwd()})
 if(corpus.error||corpus.status!==0)throw Error('Qichao search-source corpus is stale or unavailable')
 const [{collectContentRecords},{stories},{storiesEn},{nationsZh,travelInfoZh},{fullSearchIndex},{volumes,table,activityAreas,rabbitTable}]=await Promise.all([
  source('content/registry'),source('data/stories'),source('data/stories.en'),source('data/pacificIslands.zh'),source('data/fullSearchIndex'),import(pathToFileURL(path.join(out,'placements.js')))
 ])
 const records=collectContentRecords('zh')
 const physicalPlaces=volumes.filter(a=>a.sourceKey)
 const physicalByKey=new Map(physicalPlaces.map(a=>[a.sourceKey,a]))
 if(physicalByKey.size!==physicalPlaces.length)throw Error('Duplicate physical content placement')
 const physicalEn=new Map(physicalPlaces.length?collectContentRecords('en').filter(r=>physicalByKey.has(r.id)).map(r=>[r.id,r]):[])
 for(const key of physicalByKey.keys()){
  const kind=key.split(':')[0]
  if(!['miia-text','organization'].includes(kind)||!records.some(r=>r.id===key&&r.kind===kind)||physicalEn.get(key)?.kind!==kind)throw Error('Missing commissioned physical content '+key)
 }
 const organizationSources=physicalPlaces.some(a=>a.sourceKey.startsWith('organization:'))?await Promise.all([source('data/organizations'),source('data/organizations.en')]):null
 const audit=new Map(),queue=[],files=new Map(),shelves={},nations={}
 files.set('bridge.js',input('src/game/openWorld/qichaoBridgeRuntime.js'))
 function track(key,title,item,status='待建设',where=null,form=null){
  if(audit.has(key))throw Error('Duplicate content key '+key)
  audit.set(key,{key,title,revision:hash(item),status,where,form})
 }
 const requested=new Map(volumes.map(a=>[a.id,a]))
 if(requested.size!==volumes.length||new Set(volumes.map(a=>[a.x,a.z].join())).size!==volumes.length)throw Error('Duplicate volume placement')
 const sourceIds=new Set(stories.map(s=>s.id))
 if(sourceIds.size!==stories.length||new Set(storiesEn.map(s=>s.id)).size!==storiesEn.length)throw Error('Duplicate story ID')
 for(const story of stories){
  const siteKey='story:'+story.id,place=requested.get(story.id)
  if(!place){track(siteKey,story.title,story);continue}
  const body=pages(story)
  if(!body.length||body.some(ch=>!ch.content.trim()||!ch.title.trim()))throw Error('Missing chapter text '+story.id)
  const other=storiesEn.find(b=>b.id===story.id)
  const data={zh:body}
  if(other){
   const en=pages(other.contentSource?{...other,contentSource:other.contentSource.replace(/(?<!\.en)\.txt$/,'.en.txt')}:other)
   if(en.length&&en.every(ch=>ch.title.trim()&&ch.content.trim()))data.en=en
  }
  const revision=hash([story.title,other?.title,data])
  const filename='leaf-'+story.id+'-'+revision+'.json'
  files.set(filename,JSON.stringify(data))
  shelves[story.id]={title:story.title,en:data.en?other.title:null,file:filename,revision}
  track(siteKey,story.title,[story,data],'可读 · 插图待设计',place.room,'实体书 / 拾取、翻页、续读')
 }
 const chessKey='game:'+table.id
 const game=records.find(a=>a.id===chessKey)
 if(!game)throw Error('Missing chess rules source, refusing to substitute a different game')
 const rabbitGame=records.find(a=>a.id===rabbitTable.sourceKey&&a.kind==='game')
 if(!rabbitGame||rabbitTable.id!=='cunning-rabbit'||rabbitGame.title!==rabbitTable.title)throw Error('Missing commissioned rabbit puzzle source')
 const rabbitSources=['src/game/threeHoles/puzzleGen.ts','src/game/threeHoles/puzzles.generated.json','src/game/threeHoles/boardRules.ts','src/game/threeHoles/nativeRound.ts']
 for(const en of storiesEn)if(!sourceIds.has(en.id))track('story-en:'+en.id,en.title,en)
 const residentNames={}
 for(const row of records){
  if(row.kind==='story')continue
  if(row.id===chessKey)track(row.id,row.title,row,'部分实现',table.room,'实体棋具 / 双人对局。棋钟、AI、棋谱及编辑器待建设')
  else if(row.id===rabbitTable.sourceKey)track(row.id,row.title,[row,...rabbitSources.map(input)],'部分实现',rabbitTable.room,'实体入门逻辑板 / 原题库4×4，标兔洞、排除、判定、独立续玩；其他难度待建设')
  else if(row.kind==='character'&&Object.hasOwn(activityAreas,row.id)){
   residentNames[row.id]=row.title
   track(row.id,row.title,row,'部分实现',activityAreas[row.id],'角色原型 / 步行、停留、招呼。造型和完整日程待制作')
  }
  else if(physicalByKey.has(row.id)){
   const place=physicalByKey.get(row.id)
   if(Object.hasOwn(shelves,place.id))throw Error('Duplicate physical content edition '+place.id)
   let built,form
   if(row.kind==='organization'){
    const id=row.id.split(':')[1], [orgZh,orgEn]=organizationSources
    built=compilePhysicalOrganization(place,row,physicalEn.get(row.id),orgZh.organizations.find(a=>a.id===id),orgEn.organizationsEn.find(a=>a.id===id),id==='zhihua'?orgZh.zhihuaClasses:[],id==='zhihua'?orgEn.zhihuaClassesEn:[])
    form=id==='zhihua'?'实体学校资料册 / 拾取、阅读、续读；描述、预算、教师成员和各班原数据双语':'实体公司资料册 / 拾取、阅读、续读；描述、预算、成员原数据双语'
   }else{
    built=compilePhysicalText(place,row,physicalEn.get(row.id))
    form=place.binding==='slip'?'实体薄札 / 拾取、阅读、续读；原文双语':'实体手记 / 拾取、翻页、续读；原文双语'
   }
   files.set(built.filename,built.content)
   shelves[place.id]=built.meta
   track(row.id,row.title,[row,built.data],'可读 · 插图待设计',place.room,form)
  }
  else track(row.id,row.title,row)
 }
 files.set('resident-names.js','// Generated from the shared character registry. Do not edit.\nexport const residentNames='+esc(residentNames)+'\n')
 for(const [id,prefix] of Object.entries(keys)){
  const matches=nationsZh.filter(a=>a.name.startsWith(prefix))
  if(matches.length!==1)throw Error('Ambiguous island mapping '+prefix)
  const [{name,desc}]=matches;nations[id]={name,desc}
  track('nation:'+id,name,matches[0],'部分实现',id==='chengwan'?'澄湾港':'双岬灯塔海图台','地形模型，完整国土待建设')
 }
 for(const a of nationsZh)if(!Object.values(nations).some(n=>n.name===a.name))track('new-nation:'+a.name,a.name,a)
 // Extra signals are intentionally separate from the commissioned content denominator.
 // A search fragment, category page, or route pattern may not be an independent work.
 const signals=new Map()
 function flag(key,name,body){
  if(signals.has(key))throw Error('Ambiguous signal '+key)
  signals.set(key,{key,name,revision:hash(body),status:'待建设 · 待核对是否独立内容'})
 }
 for(const v of fullSearchIndex)flag('index:'+v.id,v.title,v.content)
 for(const a of JSON.parse(input(path.join(home,'legacy.json'))))flag('legacy:'+a.url,a.name,a)
 if(fs.existsSync('src/routes.tsx')){
 const ts=require('typescript'),routeFile=ts.createSourceFile('routes.tsx',input('src/routes.tsx'),ts.ScriptTarget.Latest,true)
 function walk(node){
  if(ts.isJsxAttribute(node)&&node.name.getText(routeFile)==='path'&&node.initializer){
   const p=node.initializer.getText(routeFile)
   if(!signals.has('route:'+p))flag('route:'+p,p,p)
  }
  ts.forEachChild(node,walk)
 }
 walk(routeFile)
 }
 for(const file of fs.readdirSync('src',{recursive:true}).sort()){
  const f=file.replaceAll('\\','/')
  if(!/^(data|pages|sections|game|stores|components|content|lib|nctb)\/.+\.(tsx?|json|md)$/.test(f)||f.includes('/generated/'))continue
  flag('module:'+f,f,input('src/'+f).replaceAll('\r\n','\n'))
 }
 const esbuild=createRequire(require.resolve('vite/package.json'))('esbuild')
 const result=await esbuild.build({stdin:{
  resolveDir:process.cwd(),
  contents:`export {useChessStore as match} from './src/stores/chessStore.ts'
  export {chessPieces} from './src/data/chess.ts'
  export {canDecrypt,canSynthesizeStarship} from './src/game/chess/rules.ts'
  export {coordName,pieceKey} from './src/game/chess/board.ts'
  export {ALL_PIECE_TYPES} from './src/game/chess/types.ts'`
 },plugins:[{name:'no-react',setup(build){
  build.onResolve({filter:/^zustand$/},()=>({path:'plain',namespace:'logic'}))
  build.onLoad({filter:/.*/,namespace:'logic'},()=>({resolveDir:process.cwd(),contents:"export {createStore as create} from 'zustand/vanilla'"}))
 }}],metafile:true,minify:true,bundle:true,write:false,platform:'browser',format:'esm',target:'es2022'})
 const chess=result.outputFiles[0].text
 const layers=result.metafile.inputs
 for(const layer of Object.keys(layers)){
  if(/(^|\/)src\/(pages|components|sections)\/|\.tsx$|node_modules\/(react|react-dom)\//.test(layer))throw Error('Presentation imported into shared game logic: '+layer)
 }
 const rabbitResult=await esbuild.build({stdin:{
  resolveDir:process.cwd(),
  contents:"export {createRabbitSession,NATIVE_DIFFICULTY,NATIVE_SAVE_KEY} from './src/game/threeHoles/nativeRound.ts'\nexport {hasAdjacentRabbit,checkWin,updatePuzzleCell} from './src/game/threeHoles/boardRules.ts'\nexport {createPuzzleState,restorePuzzleState,DIFFICULTIES} from './src/game/threeHoles/puzzleGen.ts'"
 },metafile:true,minify:true,bundle:true,write:false,platform:'browser',format:'esm',target:'es2022'})
 for(const layer of Object.keys(rabbitResult.metafile.inputs)){
  if(/(^|\/)src\/(pages|components|sections)\/|\.tsx$|node_modules\/(react|react-dom)\//.test(layer))throw Error('Presentation imported into rabbit puzzle logic: '+layer)
 }
 files.set('rabbit-logic.js',rabbitResult.outputFiles[0].text)
 files.set('chess-logic.js',chess)
 files.set('chess-license.txt',input(path.join(path.dirname(require.resolve('zustand/package.json')),'LICENSE')))
 files.set('editions.js','// Generated from the main site. Do not edit.\nexport const editions='+esc(shelves)+'\nexport const gameTitle='+esc(game.title)+'\n')
 files.set('nations.js','// Generated from pacificIslands.zh.ts\nexport const nations='+esc(nations)+'\nexport const travel='+esc(travelInfoZh)+'\n')
 const report=path.join(home,'construction.json')
 const prev=fs.existsSync(report)?JSON.parse(input(report)):null
 const all=[...audit.values(),...signals.values()]
 const old=new Map((prev?.entries||[]).map(a=>[a.key,a]))
 const catalog={schema:2,records:audit.size,signals:signals.size,logic:hash(chess),entries:all}
 if(prev)for(const a of all)if(!old.has(a.key))queue.push(a.key)
 const current=new Set(all.map(a=>a.key))
 const retired=[...old.keys()].filter(k=>!current.has(k))
 const stale=[]
 // Unreferenced, generated editions are excluded from future releases.
 // Never delete a file which could contain someone's changes.
 for(const file of fs.readdirSync(out)){
  if(!/^leaf-[a-z0-9-]+-[a-f0-9]{20}\.json$/.test(file)||files.has(file))continue
  const full=path.join(out,file)
  const retiredDir=path.join(home,'retired')
  if(check){stale.push(file);continue}
  fs.mkdirSync(retiredDir,{recursive:true})
  const name=path.join(retiredDir,file)
  if(fs.existsSync(name)&&input(name)!==input(full))throw Error('Conflicting retired book '+file)
  fs.renameSync(full,name)
 }
 for(const [file,content] of [...files,[report,JSON.stringify(catalog,null,1)+'\n']]){
  const target=path.resolve(out,file)
  if(fs.existsSync(target)&&input(target)===content)continue
  if(check)stale.push(file)
  else {fs.writeFileSync(target+'.next',content);fs.renameSync(target+'.next',target)}
 }
 if(stale.length)throw Error('World snapshot out of date: '+stale.join(', '))
 guard(out)
 if(queue.length)console.log('新增内容待建设或核对',queue)
 if(retired.length)console.log('已撤出本次内容集',retired)
 console.log('栖潮市',audit.size,'条内容',signals.size,'条核对线索',Object.keys(shelves).length,'本有实体的书')
 return {catalog,files,queue}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const arg=process.argv.slice(2).find(x=>!x.startsWith('--'))
 await forge(arg?path.resolve(arg):undefined,process.argv.includes('--check'))
}
