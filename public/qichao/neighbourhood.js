// All instruments are physical assemblies. A wood fallboard hinges clear of 88 keys.
export function instruments({space,wall,box,bar,wheel,hoop,cyl,duo,PI,book,walnut,dark,white,bone,gold,oak,iron,pot}){
 return function piano(x,z,a){
  space(x,0,z,a,()=>{
   const lacquer=0x301f23
   wall(0,.657,-.141,1.492,1.31,.396,lacquer,1)
   box(0,.983,.063,1.368,.493,.087,walnut,1)
   box(0,1.332,-.122,1.551,.079,.481,lacquer,1)
   box(0,1.301,.116,1.53,.012,.011,gold,2)
   box(0,.679,.165,1.464,.118,.34,lacquer,1)
   box(0,.633,.328,1.438,.013,.016,gold,2)
   for(let i=0;i<52;i++){
    const x=(i-25.5)*.0235
    box(x,.761,.217,.0226,.039,.193,white,3)
    if(i<51&&![1,4].includes(i%7))box(x+.01175,.79,.177,.014,.042,.129,0x141215)
   }
   for(const s of duo){
    box(s*.691,.737,.173,.092,.217,.35,lacquer,1)
    cyl(s*.688,.338,.254,.039,.597,walnut,1,9,.066)
    cylinder(.026,.054);cylinder(.579,.073)
    function cylinder(y,r){cyl(s*.688,y,.254,r,.038,gold,2,9)}
   }
   for(let j=-1;j<=1;j++)box(j*.088,.076,.168,.038,.026,.234,gold,2)
   space(0,1.026,.18,0,()=>{
    box(0,0,0,.605,.304,.029,oak,1)
    for(let s of duo)space(s*.131,0,.026,s*.09,()=>{
     box(0,0,0,.259,.302,.008,bone,4)
     for(let i=0;i<4;i++)for(let n=0;n<5;n++)box(0,-.111+i*.06+n*.007,.005,.214,.0018,.002,dark)
     for(let j=0;j<28;j++)box((j%7-3)*.028,-.11+Math.floor(j/7)*.06+(j*3%5)*.006,.008,.008,.009,.002,dark)
    })
   },.192)
   wall(0,.478,.797,.825,.082,.37,lacquer,4)
   for(let s of duo)for(let q of duo)box(s*.36,.222,.797+.132*q,.056,.444,.061,walnut,1)
  })
 }
}
export function neighbourhood(k){
 const {batch,space,box,wall,block,window,ground,slab,tree,lightpost,along,walk,board,bar,cyl,hoop,wheel,ball,
  benches,mat,quad,pipe,curve,book,cup,shelf,deskLamp,fern,pot,lantern,piano,bed,stool,grid,duo,PI,tau,S,C,white,bone,dark,iron,walnut,oak,jade,blue,gold,red,roof,lamp,R,pick,tint,r}=k
 function cycle(x,z,a,c){
  space(x,0,z,a,()=>{
   block(0,0,.96,.23)
   for(let s of duo){
    const u=s*.594
    wheel(u,.337,0,.331,.028,dark,4,22,5)
    wheel(u,.337,0,.309,.011,bone,2,21,4)
    for(let j=0;j<10;j++)bar([u,.337,0],[u+.31*S(j*PI/5),.337+.31*C(j*PI/5),0],.005,iron,2,3)
    bar([u,.337,0],[.027,.346,0],.026,c,2,5)
    bar([u,.337,0],[.11+s*.36,.734,0],.024,c,2,5)
   }
   pipe([[-.041,.335,0],[.408,.649,0],[.467,.977,0],[.333,1.01,0]],.025,c,2,6)
   bar([-.179,.89,0],[.027,.338,0],.029,c,2,5)
   bar([.337,1.01,-.295],[.337,1.01,.295],.021,dark,2,5)
   box(-.181,.902,0,.277,.064,.174,walnut,4)
   box(.634,.855,0,.284,.227,.352,oak,1)
   for(let i=0;i<5;i++)box(.634,.771+i*.042,0,.298,.016,.373,gold,2)
  })
 }
 function sideApartment(w,z,q,n,accent){
  for(let floor=0;floor<n;floor++){
   const y=floor*3.24+1.54
   for(let j=0;j<q;j++){
    const a=(j-(q-1)/2)*w/q
    window(a,y,z+.04,w/q*.695,2.184,iron,j%4===1?26:18)
    if((j+floor)%3!==2&&floor>0){
     const l=w/q*.9
     box(a,y-1.44,z+.546,l,.158,1.29,bone)
     for(let j=0;j<10;j++)box(a+l*(j/10-.45),y-.874,z+1.126,.047,1,.041,iron,2)
     box(a,y-.394,z+1.126,l,.065,.069,accent,2)
     for(let s of duo)box(a+s*l/2,y-.881,z+.58,.068,1.14,1.17,accent,3)
     if(r()<.43){
      box(a,y+.808,z+.672,l,.029,.032,iron,2)
      for(let j=0;j<3;j++)box(a+.71*(j-1),y+.427+j*.08,z+.682,.486,.8-.15*j,.058,pick([white,bone,jade,blue,red,0xe29053]),4)
     }else{
      box(a+.362,y-.552,z+1.077,1.34,.321,.32,accent,3)
      for(let m=-2;m<=2;m++)ball(a+.362+m*.249,y-.323,z+1.097,.224,.247,.239,pick(k.greens),25,6,3)
     }
    }else if(j%2===0){
     box(a+1.422,y-.85,z+.232,.822,.556,.452,bone,3)
     wheel(a+1.39,y-.85,z+.47,.196,.015,iron,2,9,4)
    }
   }
  }
 }
 batch('houses · Elm Lane',()=>space(-650,0,-138,0,()=>{
  const peach=0xf2c594,accent=0x3a756f
  box(0,11.35,-7.66,39,16.28,15.32,peach,3)
  wall(0,1.62,-12.1,39,3.24,6.33,0xb46648,20)
  for(let s of duo){
   wall(s*12.64,1.6,-4.48,13.74,3.25,9.02,0xa6573c,20)
   for(let j=0;j<3;j++)window(s*(8+j*4.32),1.651,.07,3,1.85,accent,18)
   space(s*19.5,0,-7.66,s*PI/2,()=>{
    for(let i=0;i<6;i++)for(let a of [-4.55,0,4.55])window(a,i*3.24+1.59,.053,2.68,1.85)
    box(0,9.8,.04,2.4,19.65,1.08,0xb06246,20)
   })
   for(let a of [5.62,14.11,19.1])box(s*a,9.934,.132,.529,19.8,.752,white)
   bed(s*12.71,2.33,11.7,2.8,true)
   benches(s*11,4.34,.132)
   tree(s*8.7,2.28,8.3,2)
  }
  space(0,3.24,0,0,()=>sideApartment(38,0,9,5,accent))
  for(let i=1;i<7;i++)box(0,3.24*i,0,39.68,.16,.458,bone)
  for(let j=0;j<6;j++)box(0,1.62+j*3.24,-15.45,38.9,2.59,.31,bone,30)
  box(0,19.65,-7.66,40,.5,16.66,bone)
  box(-7.32,20.721,-8.44,8,1.93,8,accent,20)
  for(let i=0;i<4;i++)cyl(7+i*2.3,20.856,-7,.793,2.38,iron,2,12)
  box(0,3.05,1.03,10.78,.23,2.421,walnut,1)
  for(let i=-12;i<=12;i++)box(i*.414,2.921,1.144,.084,.147,2.37,oak,1)
  for(let s of duo){
   wall(s*4.73,1.48,1.67,.242,2.96,.242,walnut,1)
   lantern(s*4.73,2.314,2.13,.74)
   wall(s*3.33,.389,0,4.78,.778,.207,peach)
   box(s*3.33,2.632,0,4.78,1.042,.208,bone)
   for(let j=0;j<5;j++)wall(s*(1+j*1.17),1.473,0,.063,2.94,.182,accent,2)
   box(s*3.33,1.842,0,4.78,.064,.16,accent,2)
   for(let j=0;j<3;j++){
    box(s*(5.372-j*.096),1.416,-.231,.095,2.703,.128,0xe9b86d,4)
   }
   pot(s*1.631,0,.71,.72);box(s*3.33,.808,.114,4.82,.086,.519,oak,1)
  }
  board(0,2.617,.111,1.941,.495,'榆树巷  七号','ELM LANE',2)
  cycle(-3,1.431,-.21,red);cycle(6,1.61,.24,jade)
 }))
 batch('home · adjoining rooms',()=>space(-650,0,-138,0,()=>{
  // A 103 m² connected living space. Shared wall lets the keyboard carry into the study.
  ground(0,-4.5,11.56,9,0xc88451,10,.012)
  box(0,3.176,-4.5,11.56,.17,9,0xffebc3)
  for(let s of duo){
   wall(s*5.73,1.57,-4.5,.13,3.14,9,0xeacf9e)
   box(s*5.64,.139,-4.5,.062,.286,9,jade,1)
   box(s*5.61,3,-4.5,.17,.22,9,walnut,1)
   for(let j=0;j<4;j++){
    const z=-1.12-j*2.21
    box(s*2.875,3.007,z,5.78,.153,.111,oak,1)
    if(j===1||j===3){
     bar([s*2.87,3.08,z],[s*2.87,2.66,z],.017,dark)
     cyl(s*2.87,2.603,z,.294,.251,jade,15,16,.111)
     cyl(s*2.87,2.486,z,.276,.033,lamp,8,16)
     k.glow(s*2.87,2.421,z,1.41,4)
    }
   }
   box(s*2.902,.037,-4.14,4.256,.015,2.844,s>0?0x486c70:0x9c4938,4)
   for(let j of duo)for(let i of [0,.117])box(s*2.902,.046,-4.14+j*(1.253-i),4.06,.008,.034,0xebb65d,4)
  }
  wall(0,1.52,-7.11,.159,3.04,3.78,0x48827d,3)
  box(0,2.781,-4.68,.221,.54,8.52,0x23575c,1)
  wall(0,1.54,-8.927,11.55,3.16,.19,0x417775)
  for(let s of duo){
   box(s*2.785,.893,-8.77,5.51,1.786,.099,0x35908c,1)
   box(s*3.4,1.635,-8.653,2.312,1.786,.144,bone,3)
   box(s*3.4,1.635,-8.563,2.137,1.621,.049,blue,18)
   for(let m of [-1,1])box(s*3.4+.43*m,1.636,-8.512,.059,1.621,.04,bone)
  }
  piano(3,-7.64,0)
  wall(-3.13,.718,-7.986,3.22,.098,1.042,oak,1)
  for(let s of duo)box(-3.13+s*1.37,.37,-7.98,.192,.737,.89,dark,2)
  book(-2.473,.769,-7.804,.16,red);book(-2.43,.833,-7.804,.3,blue)
  deskLamp(-4.27,.772,-7.862);cup(-3.764,.773,-7.891)
  stool(-3.11,-7.04,PI)
  // Notebook with actual staggered keys, visible page tabs and a screen hinge.
  space(-3.13,.772,-7.966,0,()=>{
   box(0,.019,0,.458,.038,.292,iron,2)
   for(let j=0;j<5;j++)for(let i=0;i<13;i++)box((i-6)*.032,.043,j*.033-.116,.028,.008,.027,dark,2)
   space(0,.166,-.177,0,()=>{
    box(0,0,0,.465,.276,.031,dark,2)
    box(0,0,.019,.445,.244,.011,0x163b4d,7)
    for(let j=0;j<12;j++){
     box(-.194+(j%3)*.024,.096-.016*j,.026,.022,.006,.002,gold,7)
     box(-.093+(j%3)*.024,.096-.016*j,.026,.147+S(j)*.032,.008,.002,j%3?0x68a7b4:lamp,7)
    }
   },-.206)
  })
  for(let s of duo){
   space(s*5.31,0,-4.98,-s*PI/2,()=>{
    block(0,0,1.068,.23)
    shelf(2.131,.052,4,.391)
    pot(.71,1.708,0,.51)
   })
   pot(s*4.88,0,-.957,.936)
  }
  // At the sunny window a small workbench carries the moving terrestrial instrument.
  wall(3,.715,-1.203,2.459,.076,.857,oak,1)
  for(let j of [-1,1])box(3+j*.97,.344,-1.203,.079,.71,.711,walnut,1)
  book(2.346,.758,-1.309,.092,blue);book(3.788,.758,-1.117,-.28,red)
  cyl(3,.805,-1.21,.215,.108,walnut,1,24,.145)
  wheel(3,1.168,-1.21,.318,.016,gold,2,36)
  bar([2.875,.872,-1.21],[3.125,1.469,-1.21],.011,gold,2)
  for(let j=0;j<4;j++)book(-2.447+.162*j,.063,-4.082+j*.325,.34*j,pick([blue,red,jade]))
 }))
 batch('home · globe',()=>{
  ball(-647,1.168,-139.21,.271,.271,.271,blue,6,32,22)
  for(let j of [-1,1])hoop(-647,1.168+j*.098,-139.21,.254,.004,gold,2,36,4)
  hoop(-647,1.168,-139.21,.274,.005,gold,2,36,4)
 },[-647,1.168,-139.21],'globe')
 batch('Elm garden',()=>{
  ground(-645,-115,123,86,0x839659,25,-.048)
  for(let s of duo){
   bed(-650+s*15,-112,15,31)
   for(let j=0;j<5;j++){
    tree(-650+s*(12+5*C(j)),-123+9*j,R(6,10),2,j===2?k.copper:k.greens)
    if(j%2===0)benches(-650+s*7,-122+j*10,-s*PI/2)
   }
   for(let j=0;j<6;j++){
    let x=-650+s*(26+j*7)
    tree(x,-131+3*C(j),R(7,10),1)
    tree(x,-79+3*S(j),R(7,10),1)
   }
  }
  for(let [x,z,w,h,d,c] of [[-690,-162,28,20,23,bone],[-584,-157,64,16,23,0xe2a889],[-606,-114,42,9.8,20,0xeec48a],[-691,-101,26,16,24,0xcfcac3]]){
   wall(x,h/2,z,w,h,d,c,30)
   box(x,h,z,w+1,.5,d+1,roof,19)
   for(let f=0;f<h/3.36;f++)box(x,f*3.36,z+d/2,w+.76,.192,1.1,bone)
   for(let j=0;j<4;j++)box(x+w*(j/4-.4),h/2,z,1.93,h+.64,d+1.35,red,20)
   box(x,h+.41,z,w*.65,.661,d*.86,bone)
  }
  bed(-628,-125,14,3,true)
  tree(-629,-124,7.3,1)
 })
 // The sloping shortcut is held between garden walls, shop bays and deciduous trees.
 const diagonal=walk.find(e=>e.a==='yard'&&e.b==='west').points
 for(let j=1;j<diagonal.length;j++){
  const u=diagonal[j-1],v=diagonal[j]
  batch('splay '+j,()=>along(u,v,l=>{
   for(const s of duo){
    for(let i=15;i<l-10;i+=13){
     let x=i-l/2,z=s*R(4.4,5.36)
     if(j>2&&s>0&&i>l-65||j===4&&i>l-80)continue
     if(j===1&&i<42&&s<0)continue
     tree(x,z,R(5.6,8.27),i%3===0?2:1,i%4===0?k.copper:k.greens)
     bed(x,z,7.6,2.7,i%2===0)
     if(i%2===0)benches(x+5.29,z-s*.639,s*PI/2)
     if(i%3===0)lightpost(x+4,z,PI/2)
    }
   }
  }))
 }
 batch('street · bakery',()=>{
  // Shopfronts occupy the north side of the covered street, with breaks at the crossings.
  const fronts=[[-574,-79,23,3,0xa24a34,'枕木烘焙','BREAD'],[-606,-79,27,4,0x527769,'南风裁衣','TAILOR'],
   [-489,-79,32,3,0xa55739,'邻里琴房','REHEARSAL'],[-453,-79,21,2,jade,'沿河花店','FLOWERS'],
   [-380,-79,38,3,0xe3b779,'晨读报亭','MORNING PRESS'],[-330,-79,38,4,0x2a6862,'缀潮修表','WATCHMAKER']]
  for(const [x,z,w,n,c,t,sub] of fronts)space(x,0,z,0,()=>{
   wall(0,n*1.61,-7,w,n*3.22,14,c,20)
   for(let j=0;j<n;j++)for(let a=-w/2+2;a<w/2-1;a+=4.04)window(a,j*3.22+1.62,.02,3.09,j?1.88:2.73,iron,j%2?18:26)
   box(0,n*3.22,0,w+.66,.288,2.6,roof,19)
   board(0,3.57,.27,5.7,1.04,t,sub,sub==='FLOWERS'?5:2)
   space(0,2.972,.981,0,()=>{for(let j=0;j<20;j++)box((j-9.5)*.452,0,0,.452,.104,2.08,j%2?bone:c,4)},.22)
   for(let s of duo){tree(s*w*.37,3.21,5.1,1);pot(s*3.58,0,2.458,.76)}
   for(let j=0;j<3;j++){
    box((j-1)*1.5,.442,1.446,1.28,.878,.744,oak,1);block((j-1)*1.5,1.446,.64,.372)
    for(let q=0;q<14;q++)ball((j-1)*1.5+R(-.526,.526),.948,1.44+R(-.276,.276),.112,.079,.113,pick([gold,red,bone,0xe28737]),4,5,3)
   }
  })
  for(let x of [-596,-546,-465,-372,-296])cycle(x,-75,.04,blue)
 })
}
