// The world may consume shared modules at build time. The released directory must stand alone.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
export function guard(out){
 const all=fs.readdirSync(out)
 for(const file of all){
  if(['catalog.json','legacy.json','construction.json'].includes(file))throw Error('Private audit file served as content: '+file)
  if(!/\.(js|html|css)$/.test(file)||file==='three.js')continue
  const text=fs.readFileSync(path.join(out,file),'utf8')
  // A native candidate transfer is the sole fixed same-origin document handoff.
  // The book/game/scene scripts still may not route into website directories.
  if(file==='bridge.js'){
   const jumps=[...text.matchAll(/\bnav\.replace\(([^)]+)\)/g)].map(m=>m[1].trim())
   if(jumps.join(',')!=='QICHAO_ARRIVAL,state.origin.atlasCandidateScenes?DONGHAI_RETURN_CANDIDATES:DONGHAI_RETURN'||!text.includes("QICHAO_ARRIVAL='/qichao/index.html#terminal'")||!text.includes("DONGHAI_RETURN='/open-world?returnFrom=qichao'")||!text.includes("DONGHAI_RETURN_CANDIDATES='/open-world?returnFrom=qichao&localScene=1'"))throw Error('Invalid native world transfer')
  }else if(/\bnav\.replace\(/.test(text))throw Error('Unexpected transport navigation: '+file)
  if(/(?:<iframe\b|<a\s+href|window\.open\s*\(|\blocation\s*\.\s*(?:href\s*=|assign\(|replace\()|nyaumae\.pages\.dev|全站书目|站内目录|新窗口打开|选择地点快速抵达)/i.test(text))throw Error('Page navigation or directory: '+file)
  for(const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|(?:src|href)=)["']([^"'\s]+)["']/g)){
   const ref=m[1]
   if(ref.startsWith('#'))continue
   if(!ref.startsWith('./')||ref.includes('..')||!all.includes(ref.slice(2)))throw Error('Missing or external dependency in '+file+' '+ref)
  }
 }
 for(const file of ['index.html','lit.bin','placements.js','chessroom.js','bindery.js','physical.js'])if(!all.includes(file))throw Error('Missing world asset '+file)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)guard(process.argv[2]||'public/qichao')
