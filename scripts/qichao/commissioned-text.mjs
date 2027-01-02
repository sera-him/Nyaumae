// One explicit, authored in-world manuscript, read from the canonical bilingual registry.
// A text is never promoted merely because it exists in the website inventory.
import { createHash } from 'node:crypto'
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0,20)
export function compilePhysicalText(place,zh,en){
 const commissions={'miia-text:text1':'miia-text1','miia-text:text8':'miia-text8'}
 if(!Object.hasOwn(commissions,place?.sourceKey)||commissions[place.sourceKey]!==place.id)throw Error('Uncommissioned physical text')
 if(zh?.id!==place.sourceKey||en?.id!==place.sourceKey||zh.kind!=='miia-text'||en.kind!=='miia-text'||zh.locale!=='zh'||en.locale!=='en')throw Error('Missing matched physical text source')
 for(const r of [zh,en])if(typeof r.title!=='string'||!r.title.trim()||typeof r.body!=='string'||!r.body.trim())throw Error('Missing authored text')
 const data={zh:[{title:zh.title,content:zh.body,part:place.room}],en:[{title:en.title,content:en.body,part:place.roomEn}]}
 const revision=hash([zh.title,en.title,data])
 const filename='leaf-'+place.id+'-'+revision+'.json'
 return {data,filename,content:JSON.stringify(data),meta:{title:zh.title,en:en.title,file:filename,revision}}
}

// Explicit organization archives at two already built physical hosts. No generic site catalogue.
export function compilePhysicalOrganization(place,zh,en,orgZh,orgEn,classesZh=[],classesEn=[]){
 const commissions={'organization:delan':'org-delan-dossier','organization:zhihua':'org-zhihua-dossier'}
 if(!Object.hasOwn(commissions,place?.sourceKey)||commissions[place.sourceKey]!==place.id)throw Error('Uncommissioned organization dossier')
 const id=place.sourceKey.split(':')[1]
 function verify(row,raw,locale){
  if(row?.id!==place.sourceKey||row.kind!=='organization'||row.locale!==locale||raw?.id!==id||raw.name!==row.title||raw.description!==row.body)throw Error('Organization source mismatch')
  if(typeof raw.budget!=='string'||!raw.budget.trim()||!Array.isArray(raw.members)||!raw.members.length||!raw.members.every(m=>typeof m==='string'&&m.trim()))throw Error('Organization metadata absent')
  if(!row.body.trim())throw Error('Organization description absent')
 }
 verify(zh,orgZh,'zh');verify(en,orgEn,'en')
 function facts(row,raw,lang){
  const isEn=lang==='en',part=isEn?place.roomEn:place.room
  const field=(name,value)=>name+(isEn?': ':'：')+String(value)
  const meta=[field(isEn?'Budget':'预算',raw.budget)]
  if(raw.budgetNote)meta.push(raw.budgetNote)
  meta.push(field(isEn?'Members':'成员',raw.members.join(isEn?', ':'、')))
  if(typeof raw.facultyCount==='number')meta.push(field(isEn?'Faculty count':'教师人数',raw.facultyCount))
  if(raw.facultyNote)meta.push(raw.facultyNote)
  return [{title:row.title,content:row.body,part},{title:isEn?'Organization facts':'组织资料',content:meta.join('\n\n'),part}]
 }
 const data={zh:facts(zh,orgZh,'zh'),en:facts(en,orgEn,'en')}
 if(id==='zhihua'){
  if(classesZh.length!==6||classesEn.length!==6)throw Error('School class source incomplete')
  for(let i=0;i<classesZh.length;i++)for(const k of ['undergradPerYear','undergradYears','gradPerYear','gradYears']){
   if(!Number.isInteger(classesZh[i][k])||classesZh[i][k]!==classesEn[i][k])throw Error('School class values or mirrors drift')
  }
  function classes(rows,lang){
   const en=lang==='en',part=en?place.roomEn:place.room
   const content=rows.map(c=>{
    if(!c.college?.trim()||!c.name?.trim()||!c.direction?.trim())throw Error('Class text absent')
    return [c.college+' · '+c.name,c.direction,
     en?'Undergraduate: '+c.undergradPerYear+' per year, '+c.undergradYears+' years':'本科：每年 '+c.undergradPerYear+' 人，'+c.undergradYears+' 年',
     en?'Graduate: '+c.gradPerYear+' per year, '+c.gradYears+' years':'研究生：每年 '+c.gradPerYear+' 人，'+c.gradYears+' 年'].join('\n')
   }).join('\n\n')
   return {title:en?'Classes and training':'班级与培养资料',content,part}
  }
  data.zh.push(classes(classesZh,'zh'));data.en.push(classes(classesEn,'en'))
 }else if(classesZh.length||classesEn.length)throw Error('Unexpected class metadata')
 const revision=hash([zh.title,en.title,data])
 const filename='leaf-'+place.id+'-'+revision+'.json'
 return {data,filename,content:JSON.stringify(data),meta:{title:zh.title,en:en.title,file:filename,revision}}
}
