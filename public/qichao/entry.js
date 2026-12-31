// Survey links open immediately, without loading geometry for a whole walkable city.
// When the visitor leaves the chart, carry their choice into the world only once.
async function start(){
 const [place,country]=location.hash.slice(1).split('/')
 if(place==='islands'){
  const {mountAtlas,seaChart}=await import('./sea.js')
  const panel=document.querySelector('#panel'),read=document.querySelector('#read')
  panel.classList.add('marine')
  read.innerHTML='<small>神经连接　/　潮汐手记</small><h2>西太平洋诸岛国</h2>'+seaChart()+
   '<div class="actions"><button class="primary" id="town">收起海图</button></div>'
  panel.showModal()
  const dispose=mountAtlas(read,country)
  document.querySelector('#hud').hidden=true
  document.querySelector('#load').hidden=true
  const dest=await new Promise(resolve=>{
   panel.onclose=()=>resolve('street')
   panel.onclick=e=>{if(e.target===panel)panel.close()}
   document.querySelector('#dismiss').onclick=()=>panel.close()
   document.querySelector('#town').onclick=()=>panel.close()
  })
  const key=panel.returnValue||dest
  panel.onclose=null;dispose();panel.classList.remove('marine');read.replaceChildren()
  history.replaceState(null,'','#'+key)
  document.querySelector('#load').hidden=false
  document.querySelector('#hud').hidden=false
 }
 await import('./play.js')
}
start().catch(e=>{
 const msg=document.getElementById('msg')
 msg.textContent='未能加载三维画面，请在支持 WebGL 2 的浏览器刷新。 '+e.message
 document.getElementById('load').hidden=false
 console.error(e)
})
