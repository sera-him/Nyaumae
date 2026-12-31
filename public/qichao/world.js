import {buildBay} from './bay.js'
import {buildPavilion} from './pavilion.js'
import {lens,shipX as modelX,shipZ as modelZ,shipH,corner,body} from './pavilion-plan.js'
// metre, right-handed Y up. north is -Z. Procedural geometry shared by renderer and GLB exporter.
export const PI=Math.PI,T=2*PI,{sin:S,cos:C,sqrt,hypot:H,abs:A,pow:P}=Math
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],unit=a=>mul(a,1/(H(...a)||1)),cross=([x,y,z],[X,Y,Z])=>[y*Z-z*Y,z*X-x*Z,x*Y-y*X],blend=(a,b,f)=>add(a,mul(sub(b,a),f))
let seed=24
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(a,b)=>a+r()*(b-a),pick=a=>a[Math.floor(r()*a.length)]
const v=[0,1,0],u=[1,0,0],w=[0,0,1],o=[0,0,0]
const rgb=c=>typeof c=='number'?[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]:c, tint=(c,s)=>mul(rgb(c),s)
export const batches=[],lights=[],blocks=[],labels=[]
let out,org=o,X=u,Y=v,Z=w,paint,kind
const norm=(a,b,c)=>[X[0]*a+Y[0]*b+Z[0]*c,X[1]*a+Y[1]*b+Z[1]*c,X[2]*a+Y[2]*b+Z[2]*c],at=(x,y,z)=>add(org,norm(x,y,z))
function space(x,y,z,a,f,tilt=0,roll=0,k=1){
 const prev=[org,X,Y,Z], x1=norm(C(a),0,-S(a)),zz=norm(S(a),0,C(a)),y1=add(mul(Y,C(tilt)),mul(zz,S(tilt)))
 org=at(x,y,z);Z=mul(sub(mul(zz,C(tilt)),mul(Y,S(tilt))),k);X=mul(add(mul(x1,C(roll)),mul(y1,S(roll))),k);Y=mul(sub(mul(y1,C(roll)),mul(x1,S(roll))),k)
 f();[org,X,Y,Z]=prev
}
function radial(n,d,y,f,start=0){for(let i=0;i<n;i++){let a=i*T/n+start;space(S(a)*d,y,C(a)*d,a,()=>f(i,a))}}
function layer(name,f,pivot=o,mode=''){
 let prev=out;out={name,p:[],n:[],c:[],i:[],pivot,mode};batches.push(out);f()
 let b=out;b.p=new Float32Array(b.p);b.n=new Float32Array(b.n);b.c=new Float32Array(b.c);b.i=new Uint32Array(b.i);out=prev
}
function mat(c,k){paint=rgb(c);kind=k}
const index=()=>out.p.length/3
function vert(p,n){out.p.push(...at(...p));out.n.push(...norm(...n));out.c.push(...paint,kind)}
function face(a,b,c,d){out.i.push(a,b,c);if(d!==undefined)out.i.push(a,c,d)}
function quad(a,b,c,d){let n=unit(cross(sub(b,a),sub(c,a))),j=index();vert(a,n);vert(b,n);vert(c,n);if(d){vert(d,n);face(j,j+1,j+2,j+3)}else face(j,j+1,j+2)}
function box(x,y,z,b,h,d,col,k=0){
 mat(col,k);let l=x-b/2,t=y+h/2,e=z+d/2,m=x+b/2,q=y-h/2,g=z-d/2
 let a=[l,q,e],B=[m,q,e],c=[m,t,e],D=[l,t,e],f=[l,q,g],G=[m,q,g],j=[m,t,g],i=[l,t,g]
 quad(a,B,c,D);quad(G,f,i,j);quad(f,a,D,i);quad(B,G,j,c);quad(D,c,j,i);quad(f,G,B,a)
}
function grid(n,m,fn,flip=false,wrap=false){
 let l=index(),width=wrap?n:n+1
 for(let j=0;j<=m;j++)for(let i=0;i<width;i++){
  let V=fn(i/n,j/m,i,j);vert(V[0],V[1])
  if(j&&(wrap||i<n)){let a=l+(j-1)*width+i,b=i===n-1&&wrap?a-i:a+1;flip?face(a,a+width,b+width,b):face(a,b,b+width,a+width)}
 }
}
function cyl(x,y,z,b,h,col,k=0,n=20,t=b,caps=1){
 mat(col,k);let m=(b-t)/h,q=1/H(1,m)
 grid(n,1,(f,j)=>{let a=f*T,d=j?t:b;return[[x+d*S(a),y+(j-.5)*h,z+d*C(a)],[q*S(a),q*m,q*C(a)]]},false,true)
 if(caps)for(let j of [-1,1]){let d=j<0?b:t;if(d<.001)continue
 let a=index();for(let i=0;i<n;i++){let t=j*T*i/n;vert([x+d*S(t),y+j*h/2,z+d*C(t)],[0,j,0]);if(i>=2)face(a,a+i-1,a+i)}}
}
function ball(x,y,z,b,h,d,col,k=0,n=12,m=Math.round(n*.64)){
 mat(col,k);grid(n,m,(f,g)=>{let a=f*T,t=PI*(g-.5),X=S(a)*C(t),Y=S(t),Z=C(a)*C(t);return [[x+X*b,y+Y*h,z+Z*d],unit([X/b,Y/h,Z/d])]},false,true)
}
function pipe(points,b,col,k=0,n=7,closed=false){
 mat(col,k)
 let m=points.length-1,U,V
 grid(n,m,(f,g,i,j)=>{
 if(i===0){
  let D=unit(sub(points[j===m?(closed?1:m):j+1],points[j===0?(closed?m-1:0):j-1]))
  if(!U)U=unit(cross(A(D[1])>.98?w:v,D))
  V=unit(cross(D,U));U=cross(V,D)
 }
 let N=add(mul(U,C(f*T)),mul(V,S(f*T)))
 return [add(points[j],mul(N,typeof b=='function'?b(g):b)),N]
 },false,true)
}
function curve(n,fn,b,c,k=0,m=6,closed=false){pipe(Array.from({length:n+1},(_,i)=>fn(i/n)),b,c,k,m,closed)}
function bar(a,b,d,c,k=0,n=8){pipe([a,b],d,c,k,n)}
function hoop(x,y,z,d,b,col,k=2,n=60,m=7){curve(n,f=>[x+d*S(f*T),y,z+d*C(f*T)],b,col,k,m,true)}
function wheel(x,y,z,d,b,col,k=2,n=48,m=6){curve(n,f=>[x+d*S(f*T),y+d*C(f*T),z],b,col,k,m,true)}
function lamp(x,y,z,power,radius=3,c=0xffb360){lights.push([...at(x,y,z),...tint(c,power),radius])}
function block(x,z,a,b=0){let [px,py,pz]=at(x,0,z);blocks.push([px,pz,a,b,Math.atan2(Z[0],Z[2]),py])}
function plaque(x,y,z,width,height,title,small,style=0){
 let p=at(x,y,z);labels.push({p,a:Math.atan2(Z[0],Z[2]),width,height,title,small,style})
}
// material channels: 1 walnut, 2 brass, 3 marble, 4 cloth, 5 foliage, 6 ocean planet, 7 luminous, 8-9 filament, 10 polished parquet, 11 paving, 12 reef, 13 nacre, 14 leather book spine, 15 patina, 16-17 sea life.
const gold=0xe9ac58,old=0xad6333,brass=0xf7ce82,black=0x171d28,steel=0x233744,ink=0x103345,teal=0x236169,verd=0x317b78,white=0xffefce,stone=0xd2c1a6,oak=0x975131,wal=0x572823,eb=0x351c21,wine=0x982e39,red=0xcd4932,honey=0xffc87e,blue=0x6bffff
const palette=[0x7e2823,0x481c24,0x982f27,0x573b32,0x233d52,0x225655,0x375444,0xa8542c,0x963f31,0xc09152,0x484161,0x1e3037,0xe5b985]
function foot(x,y,z,d,b,c=old){cyl(x,y,z,d,b,c,2,24,d*.88);hoop(x,y+b*.5,z,d*.91,b*.12,gold,2,24)}
function lantern(x,y,z,k=1){
 space(x,y,z,0,()=>{
 cyl(0,0,0,.145,.42,0xffdc9b,8,8,.176);for(let s of [-1,1]){cyl(0,s*.215,0,.206,.048,gold,2,12);cyl(0,s*.31,0,s<0?.045:.195,.16,steel,2,8,s>0?.045:.195);ball(0,s*.41,0,.05,.09,.05,brass,2,8)}
 radial(6,.164,0,()=>bar([0,-.22,0],[0,.22,.012],.012,old,2,5));lamp(0,0,0,1.55*k,3*k)
 },0,0,k)
}
function books(x,y,z,len,h,rows=1){
 for(let j=0;j<rows;j++){
 let Y=y+j*h,x0=x-len/2,cap=x+len/2-.04,base=Math.floor(13*r())
 while(x0<cap){
 let W=R(.038,.104),B=R(.61,.93)*h,D=R(.18,.267),c=palette[(base+Math.floor(r()*5))%13],Z=z+R(-.025,.025)
 if(r()<.095){x0+=.085;continue}
 if(r()<.064&&cap-x0>.28){for(let i=0;i<4;i++)box(x0+.125,Y+.028+i*.056,Z,.25,.052,.19,pick(palette),14);x0+=.27;continue}
 box(x0+W/2,Y+B/2,Z,W-.002,B,D,tint(c,R(.72,1.13)),14)
 if(r()<.23){box(x0+W*.5,Y+B*.63,Z+D/2,W*.82,B*.17,.003,old,2);box(x0+W*.5,Y+B*.63,Z+D/2+.002,W*.7,B*.11,.003,eb)}
 x0+=W}
 }
}
function shelf(W,Y,N,H=.413){
 box(0,Y+N*H/2,-.211,W,N*H,.04,eb,1)
 for(let s of [-1,1]){box(s*(W/2-.037),Y+N*H/2,0,.074,N*H,.41,wal,1);box(s*(W/2-.037),Y+N*H/2,.212,.016,N*H,.015,old,2)}
 for(let j=0;j<=N;j++)box(0,Y+j*H,0,W,.04,.42,oak,1)
 books(0,Y+.02,.032,W-.23,H,N)
 box(0,Y+N*H+.04,0,W+.084,.048,.47,wal,1);box(0,Y+N*H+.013,.226,W,.016,.016,gold,2)
}
function rail(L,h=1){
 for(let j of [.12,.23,h-.14,h])box(0,j,0,L,j==h?.066:.025,j==h?.086:.036,j==h?gold:steel,2)
 let n=Math.round(L/.72)
 for(let i=0;i<n;i++){
 let x=L*((i+.5)/n-.5);box(x,.55,0,.032,.8,.036,ink,2);ball(x,.65,0,.055,.085,.055,gold,2,7,4)
 for(let s of [-1,1])bar([x,.26,0],[x+s*.205,h-.15,0],.013,teal,2,5)
 }
 for(let s of [-1,1]){box(s*L/2,.54,0,.074,1.08,.074,steel,2);ball(s*L/2,1.095,0,.065,.09,.065,brass,2,8)}
}
function column(y,h,d,flute=true){
 cyl(0,y+h*.5,0,d,h,ink,15,16,d*.84)
 if(flute)radial(10,d*.958,y,()=>bar([0,.45,0],[0,h-.46,-.145*d],.011,gold,2,5))
 for(let j of [0,1]){
 let H=y+j*h,s=j?-1:1
 for(let [q,w,l,c] of [[.09,1.57,.18,black],[.19,1.48,.04,gold],[.31,1.28,.2,teal],[.43,1.34,.052,gold],[.53,1.13,.13,old],[.64,1.06,.029,brass]])cyl(0,H+q*s,0,w*d,l,c,2,16)
 }
}
function arch(y,rad,depth=0,h=rad,det=true){
 for(let [q,t,c] of [[0,.117,steel],[-.15,.026,gold],[.12,.052,teal]])
 curve(25,f=>[C(PI*f)*(rad+q),y+(h+q)*S(PI*f),depth],t,c,2,8)
 if(!det)return
 for(let i=-5;i<=5;i++){
 let a=i*PI/12,xi=S(a)*rad,yi=y+h*C(a)
 bar([xi,yi,depth],[xi,y+h+.18,depth],.027,steel,2)
 if(i%2==0)ball(xi,yi,depth,.078,.12,.07,gold,2,8)
 }
 for(let j of [-1,1])wheel(j*rad*.746,y+h*.815,depth,rad*.156,.029,gold,2,20)
}
function fern(x,y,z,d,num=22){
 for(let i=0;i<num;i++){
 let a=r()*T,h=R(.43,1.56)*d,l=R(.15,.9)*d,b=R(.05,.15)*d,c=pick([0x336238,0x899946,0x285642,0x618331,0x1c5644,0x579053])
 mat(tint(c,R(.68,1.12)),5)
 grid(2,6,(f,t)=>{
 let off=2*(f-.5)*b*P(Math.max(0,S(t*PI)),.7),D=l*t*(1-.2*C(t*PI)),Y=h*S(t*2.11)-.34*t*t*l-A(off)*.37
 return [[x+S(a)*D+off*C(a),y+Y,z+C(a)*D-S(a)*off],unit([-S(a)*C(t*2.11)+(f-.5)*C(a),t,-C(a)*C(t*2.11)-(f-.5)*S(a)])]
 })
 }
}
function pot(x,y,z,d){
 cyl(x,y+d*.36,z,d*.34,d*.72,teal,15,16,d*.46)
 for(let j of [.08,.6,.72])hoop(x,y+d*j,z,d*(.34+j*.17),d*.026,gold,2,18)
 cyl(x,y+d*.722,z,d*.424,.02,eb);fern(x,y+d*.67,z,d)
}
function vines(x,y,z,L,n=8){
 for(let i=0;i<n;i++){
 let t=R(.4,1.35)*L,X=x+R(-.46,.46),Z=z+R(-.21,.21)
 let pt=f=>[X+.12*S(f*6+i),y+.14-f*t,Z+.14*C(f*4+i)]
 curve(5,pt,.011,0x404329,5,4)
 for(let j=0;j<t*9;j++){
 let p=pt(j/(t*9)),a=T*r(),b=R(.067,.169)
 mat(pick([0x89a238,0x57832c,0x427035,0x1c4e33,0xb6b950]),5)
 let A=add(p,[b*S(a),-b,b*C(a)]),q=add(p,[2*b*S(a),-2*b,2*b*C(a)])
 for(let s of [-1,1])quad(p,add(A,[b*s*C(a),-.45*b,-b*s*S(a)]),q)
 }
 }
}
function floor(x,y,z,b,h,d,c,k,n,m){
 mat(c,k);grid(n,m,(f,g)=>[[x+b*(f-.5),y,z+d*(.5-g)],v]);box(x,y-h/2-.01,z,b,h,d,stone,3)
}
function disk(x,y,z,d,c,k,n=200,m=60){
 mat(c,k);grid(n,m,(f,g)=>[[x+g*d*S(f*T),y,z+g*d*C(f*T)],v],false,true)
}
function needle(x,y,z,L,W,c,k=2){
 mat(c,k);quad([x,y,z-L],[x-W,y,z],[x,y,z+L],[x+W,y,z])
}
function compass(d){
 for(let a of [.38,.416,.47,.88,.904,.978,.995])hoop(0,.005,0,d*a,a===.88?.036:.014,gold,2,164,5)
 radial(64,d*.93,.008,i=>box(0,0,0,.023,.008,i%4?.115:.296,brass,2))
 radial(16,d*.65,.009,i=>{needle(0,0,0,d*(i%2?.191:.327),d*.032,gold)
 needle(0,.004,0,d*(i%2?.158:.268),d*.021,ink)
 ball(0,.005,0,.049,.012,.049,brass,2,8,4)})
}
function library(){
 layer('Star Pavilion / mosaic',()=>{
 cyl(0,-.54,0,12.44,1.045,eb,1,96);disk(0,0,0,body.rotunda,0xc88959,10,256,66);compass(5.68)
 for(let a of [6.9,7,10.66,10.71,11.98])hoop(0,.006,0,a,.017,gold,2,140)
 radial(24,9.41,.003,i=>box(0,0,0,.017,.009,5.13,brass,2))
 })
 layer('Star Pavilion / colonnade',()=>{
 radial(24,12.25,0,(i,a)=>{
 column(0,9,.194)
 for(let j of [-1,1])curve(10,f=>[j*(.16+.93*f*f),6.33+2.3*f,.017],.063,steel,2,7)
 lantern(0,2.66,-.44,.83);bar([0,3.25,0],[0,3.25,-.44],.035,gold,2);bar([0,3.27,-.44],[0,2.93,-.44],.017,old,2)
 },PI/24)
 radial(24,12.14,0,(i,a)=>{
 let door=i%6===0,lib=C(a)>-.05&&!door
 arch(6.66,1.592,0,1.97)
 for(let j of [8.77,8.93,9.09])box(0,j,0,3.27,.149,.42,j===8.93?old:ink,2)
 box(0,8.81,-.237,3.26,.046,.04,honey,7)
 if(door){
 for(let s of [-1,1]){
 box(s*1.392,2,0,.171,4,.32,ink,2);box(s*1.392,2,-.17,.047,4,.047,gold,2)
 }
 arch(2.67,1.38,0,1.27,false)
 box(0,4.144,0,3.18,.41,.27,teal,15);for(let s of [-1,1])box(0,4.144+.192*s,0,3.18,.035,.32,gold,2)
 space(0,4.14,-.145,PI,()=>plaque(0,0,0,2.6,.373,['南岸车站','星界馆主馆','德澜思拓','数学庭园'][i/6],['SOUTH PIER','READING BAY','DIVE STATION','KNOT GARDEN'][i/6]))
 plaque(0,4.14,.145,2.6,.373,'星 界 馆','STAR PAVILION')
 }else{
 box(0,.29,0,3.22,.58,.29,teal,15);box(0,.6,0,3.22,.063,.36,gold,2)
 if(lib){box(0,3.8,.099,3.21,6.65,.145,eb,1)
 for(let x of [-1.22,0,1.22]){box(x,3.71,.227,.093,6.4,.167,teal,15);box(x,3.71,.325,.02,6.4,.044,gold,2)}
 box(0,6.93,0,3.22,.2,.57,wal,1)
 }
 }
 if(!lib){
 for(let s of [-1,1]){box(1.21*s,door?5.54:3.67,0,.044,door?2.5:6.3,.088,gold,2)}
 for(let j of (door?[6.65]:[2.97,6.65]))box(0,j,0,3.16,.063,.11,steel,2)
 }
 if(C(a)>.05){
 box(0,4.04,-.588,3.212,.24,1.83,wal,1)
 box(0,4.03,-1.48,2.85,.108,.094,gold,2)
 space(0,4.16,-1.454,0,()=>rail(2.83))
 for(let s of [-1,1])bar([s*1.38,3.05,0],[s*1.38,4,-1.44],.06,teal,2)
 if(i%2)vines(.87,4.24,-1.59,1.42,7)
 }
 if(!door&&i%3==1)vines(-1.26,8.73,-.39,2.83)
 })
 })
 for(let idx of [0,1])layer('Rare books / '+(idx?'west':'east'),()=>{
 radial(24,11.914,0,(i,a)=>{
 if(i%6===0||C(a)<-.05||Number(i>12)!==idx)return
 space(0,0,0,PI,()=>{
 for(let x of [-.71,.71])space(x,0,0,0,()=>{
 box(0,.262,0,1.43,.524,.48,wal,1);box(0,.257,.24,1.29,.347,.034,oak,1)
 shelf(1.42,.545,8,.402);shelf(1.42,4.21,6,.411)
 })
 if(i%3===2)space(.75,0,.36,0,()=>{
 for(let s of [-1,1])bar([s*.262,0,1.17],[s*.262,4.19,0],.043,oak,1,8)
 for(let j=1;j<14;j++)box(0,j*.29,1.17-j*.081,.56,.049,.122,oak,1)
 block(0,.75,.39,.66)
 })
 })
 })
 })
 layer('Glasshouse / ribs and oculus',()=>{
 radial(24,0,0,(i,a)=>{
 for(let [d,c] of [[.121,ink],[.065,gold]]){
 curve(26,f=>{let t=1.42*f;return[0,9+(d>.1?6.97:6.81)*S(t),12.24*C(t)]},d,c,2,8)
 }
 curve(16,f=>[0,6.39+5*f,12.25-2.7*f*f],.074,teal,2,8)
 bar([0,9.04,11.48],[0,11.92,10.93],.046,gold,2)
 wheel(0,9.661,11.94,.525,.028,old,2,21)
 if(i%2==1){
 let y=R(5.28,7.7),z=R(8,10.6)
 bar([0,y, z],[0,9+6.86*sqrt(1-(z/12.24)**2),z],.012,gold,2,5);lantern(0,y,z,1.29)
 }
 },PI/24)
 for(let j=0;j<7;j++){let a=.216*(j+1)
 hoop(0,9+6.97*S(a),0,12.24*C(a),j%2?.075:.04,j%2?teal:old,2,120)
 }
 for(let d of [12.31,12.6,12.78])hoop(0,9,0,d,.115,d===12.6?old:ink,2,120)
 cyl(0,15.98,0,2.01,.28,teal,2,48,1.73)
 cyl(0,16.84,0,1.79,1.6,verd,15,48,.062)
 ball(0,17.76,0,.215,.295,.215,gold,2);bar([0,17.78,0],[0,18.78,0],.05,gold,2)
 hoop(0,15.814,0,1.85,.055,honey,8)
 })
 layer('Glass / shell',()=>{
 radial(24,12.16,0,(i,a)=>{
 if(C(a)<-.05||i%6==0){let h=i%6===0?4.316:.62
 mat(0x8ccadb,0);quad([-1.614,h,0],[1.614,h,0],[1.614,8.74,0],[-1.614,8.74,0])}
 })
 mat(0x8ccadb,0);grid(72,24,(f,g)=>{let a=T*f,b=1.43*g;return[[S(a)*C(b)*12.24,9+6.955*S(b),C(a)*C(b)*12.24],unit([S(a)*C(b),1.75*S(b),C(a)*C(b)])]},false,true)
 },o,'glass')
}
function planetarium(){
 layer('Meridian / dais',()=>{
 for(let [y,d,h,c] of [[.064,1.94,.116,ink],[.137,1.87,.052,gold],[.204,1.72,.094,black],[.324,1.52,.155,old],[.676,1.33,.56,teal],[.987,1.47,.096,old],[1.07,1.57,.081,gold],[1.156,1.51,.07,wal],[1.239,1.28,.09,teal],[1.36,.76,.15,old],[1.48,.49,.127,gold]])cyl(0,y,0,d,h,c,2,72)
 radial(36,1.336,.69,(i)=>{bar([0,-.33,0],[0,.33,0],.026,gold,2);if(i%3===0)ball(0,0,.056,.06,.092,.071,blue,7,8)})
 for(let y of [.44,.49,.86,.91,1.115,1.302])hoop(0,y,0,y>1?1.43:1.353,.016,brass,2)
 cyl(0,2.25,0,.207,1.48,gold,2,24,.075)
 for(let j=0;j<8;j++)cyl(0,1.58+j*.162,0,.306-j*.025,.058,j%2?brass:steel,2)
 radial(6,0,0,i=>{
 curve(26,f=>[0,1.245+f*1.416,.795+.51*S(f*4.45)],.043,brass,2)
 ball(0,2.686,.312,.084,.117,.084,honey,8)
 })
 block(0,0,1.955)
 })
 const p=[0,4.027,0]
 layer('Lapis / terrestrial sphere',()=>{
 ball(...p,1.188,1.188,1.188,0x357895,6,80,52)
 space(...p,0,()=>{
 for(let i=-2;i<3;i++){let d=1.193*C(i*.45);hoop(0,1.193*S(i*.45),0,d,.009,brass,2,80,5)}
 for(let j=0;j<6;j++)space(0,0,0,j*PI/6,()=>wheel(0,0,0,1.193,.009,gold,2,80,5))
 },0,-.26)
 },p,'spin')
 layer('Meridian / graduated circles',()=>{
 space(...p,.38,()=>{
 for(let d of [2.367,2.45,2.488])wheel(0,0,0,d,d==2.45?.041:.019,gold,2,144)
 for(let i=0;i<120;i++)space(0,0,0,0,()=>box(0,2.373,0,.013,i%5?.093:.213,.026,brass,2),0,i*T/120)
 },.22)
 bar([0,6.36,0],[0,15.88,0],.031,brass,2)
 for(let y of [6.66,7.02,7.56,7.75])ball(0,y,0,.13,.194,.13,gold,2)
 })
 for(let j=0;j<3;j++)layer('Orrery / orbit '+j,()=>{
 space(...p,j*1.9,()=>{
 let d=1.65+j*.631
 hoop(0,0,0,d,.032,brass,2,112)
 hoop(0,.077,0,d+.061,.012,j==2?honey:gold,j==2?7:2,112)
 radial(7,d,0,i=>{
 if(i%2){ball(0,0,0,.039,.039,.039,honey,8,8);return}
 let h=i==0?.195+j*.075:.085
 ball(0,0,0,h,h,h,i==0?[gold,honey,0xd47547][j]:brass,i==0&&j==1?8:2,24)
 if(!i)hoop(0,0,0,h*1.56,.019,gold,2,34)
 })
 },[.642,-.97,.26][j],[-.36,.56,-.32][j])
 },p,'orbit'+j)
}
function deskLamp(x,y,z){
 cyl(x,y+.022,z,.146,.044,old,2,20,.113);bar([x,y,z],[x,y+.447,z],.018,gold,2)
 ball(x,y+.362,z,.041,.082,.041,gold,2)
 cyl(x,y+.501,z,.203,.226,0xffbe67,7,28,.127)
 hoop(x,y+.394,z,.202,.012,old,2,28);hoop(x,y+.609,z,.131,.009,old,2,28)
 ball(x,y+.64,z,.034,.032,.034,gold,2);lamp(x,y+.374,z,.94,1.8)
}
function book(x,y,z,a,c,k=1){
 space(x,y,z,a,()=>{
 box(0,.034,0,.189,.048,.272,white,4)
 for(let j of [.006,.062])box(0,j,0,.203,.01,.284,c,14)
 box(-.098,.033,0,.013,.062,.282,c,14)
 hoop(0,.068,0,.057,.0028,gold,2,18,4)
 box(0,.068,.085,.101,.002,.007,gold,2)
 },0,0,k)
}
function cup(x,y,z){
 cyl(x,y+.008,z,.108,.016,white,3);cyl(x,y+.076,z,.05,.128,white,3,20,.076)
 cyl(x,y+.143,z,.068,.002,eb,0);wheel(x+.071,y+.084,z,.039,.01,white,3,16)
}
function stool(x,z,a){
 space(x,0,z,a,()=>{
 for(let s of [-1,1])for(let t of [-1,1])bar([s*.21,.02,t*.21],[s*.164,.495,t*.164],.031,old,2)
 cyl(0,.44,0,.246,.091,oak,1);ball(0,.507,0,.261,.074,.256,0x33716d,4,16)
 for(let j of [-1,1])bar([j*.173,.469,-.156],[j*.21,.981,-.235],.022,old,2)
 ball(0,.894,-.209,.283,.149,.049,teal,4,16)
 block(0,0,.29)
 })
}
function ship(){
 // segmented ceramic hull, twin engines and folded wings
 space(0,0,0,.48,()=>{
 for(let s of [-1,1]){
 mat(stone,2);quad([s*.036,0,-.29],[s*.32,.026,.22],[s*.084,.017,.164])
 bar([s*.315,.027,.22],[s*.094,.018,.158],.011,red,2)
 bar([s*.126,.016,-.076],[s*.126,.016,.22],.043,white,3,16)
 bar([s*.126,.016,.179],[s*.126,.016,.24],.04,wine,2)
 ball(s*.126,.016,.244,.035,.035,.019,blue,8)
 mat(wine,2);quad([s*.04,.014,.04],[s*.069,.144,.195],[s*.036,.014,.196])
 }
 ball(0,0,0,.078,.075,.389,white,3,24);ball(0,.051,-.113,.055,.045,.121,ink,2,20)
 for(let j of [-1,1])bar([j*.056,.038,-.16],[j*.051,.049,.114],.012,red,2)
 bar([0,0,.23],[0,0,.337],.056,old,2,12);ball(0,0,.339,.048,.048,.018,honey,8)
 },-.09,.07)
}
function reading(){
 layer('Window seats / archive',()=>{
 radial(24,11.16,0,(i,a)=>{
 if(C(a)>-.05||i%6===0)return
 space(0,0,0,PI,()=>{shelf(2.79,.138,2,.358);box(0,.077,0,2.845,.144,.44,wal,1);block(0,0,1.428,.24)
 if(i%2)deskLamp(.26,.92,0);else{book(.21,.923,0,.24,teal);book(.21,.991,0,.49,wine)}
 })
 })
 radial(24,6.61,0,(i,a)=>{
 if(i%6==0||i%6==3)return
 box(0,.219,0,1.65,.438,.71,wal,1);box(0,.11,0,1.663,.039,.738,gold,2)
 let c=i%6>3?0x965044:0x276265
 box(0,.475,0,1.648,.166,.698,c,4);box(0,.61,.309,1.648,.617,.14,c,4)
 box(0,.921,.315,1.656,.032,.163,gold,2)
 for(let x of [-.58,-.29,0,.29,.58])ball(x,.747,.237,.017,.017,.018,old,2,7)
 if(i%2==0)space(-.361,.738,.045,.13,()=>ball(0,0,0,.259,.226,.115,0xd7994b,4),.27,.29)
 block(0,0,.846,.399)
 })
 for(let s of [-1,1]){
 for(let t of [-1,1]){
 space(s*4.55,0,t*7.94,-s*t*.37+(t==1?PI:0),()=>{
 box(0,.776,0,3.05,.114,1.081,oak,1);box(0,.717,0,3.065,.031,1.093,gold,2)
 for(let x of [-1.27,1.27])for(let z of [-.39,.39]){cyl(x,.369,z,.064,.717,wal,1,12,.113);cyl(x,.063,z,.076,.12,gold,2,12)}
 block(0,0,1.545,.55);deskLamp(-1.176,.834,-.23);cup(1.15,.834,.11)
 stool(-.64,-.913,.03);stool(.49,-.942,-.16)
 for(let j=0;j<4;j++)book(.896,.836+.068*j,-.213,R(-.42,.42),pick(palette))
 book(-.924,.836,.205,.13,ink)
 // Visitors can still write at the approach tables. Story props live together at the bay.
 book(.35,.835,.23,-.15,blue);book(.52,.835,-.16,.19,wine)
 })
 }
 pot(s*2.26,0,8.98,1.054);pot(s*9.49,0,4.21,1.194);pot(s*7.68,0,-5.41,.92);pot(s*2.51,0,-9.92,.674)
 for(let [x,z]of [[2.26,8.98],[9.49,4.21],[7.68,-5.41],[2.51,-9.92]])block(x*s,z,.432)
 }
 })

}
library();planetarium();reading()
function streetlamp(x,z){
 space(x,0,z,0,()=>{
 cyl(0,.126,0,.204,.252,steel,2,12,.132)
 cyl(0,1.24,0,.089,2.35,ink,2,10,.049)
 for(let h of [.32,.45,1.98,2.26])cyl(0,h,0,.104,.049,gold,2,10)
 lantern(0,2.575,0,1.16)
 })
}
function pier(){
 layer('Ocean walk / limestone',()=>{
 disk(0,-.019,0,16.4,0xb6a18e,11,220,56);cyl(0,-1.156,0,16.39,2.254,stone,3,112,16.39,0)
 for(let j of [12.54,12.62,15.33,15.41,16.35])hoop(0,-.016,0,j,.027,old,2,132)
 radial(40,16.12,0,(i,a)=>{
 if(i%10!==0&&i%10!==1&&i%10!==9)rail(2.54)
 if(i%10===1||i%10===9)streetlamp(0,0)
 if(i%5===0)cyl(0,-2.85,0,.76,3.32,ink,15)
 })
 for(let j of [0,1,2,3])space(0,0,0,j*PI/2,()=>{
 let north=j===2,L=north?10.38:4.7,d=north?2.11:2.583
 floor(0,-.036,15.6+L/2,2*d,.55,L,0xcaad8e,11,15,26)
 for(let s of [-1,1]){
 space(d*s,0,15.84+L/2,PI/2,()=>rail(L+.3))
 box((d-.14)*s,-.029,15.68+L/2,.036,.025,L,old,2)
 box(d*s,-.058,15.68+L/2,.243,.263,L,black,2)
 if(north){streetlamp(d*s,21.25);cyl(d*s,-2.27,21.25,.176,4.6,ink,2)}
 }
 if(north)return
 disk(0,-.014,24,6.1,0xc2af99,11,92,24);cyl(0,-1.28,24,6.09,2.49,stone,11,56)
 for(let d of [5.63,5.72])hoop(0,-.012,24,d,.023,old,2,96)
 space(0,0,24,0,()=>radial(20,5.97,0,i=>{
 if((i<=8||i>=12)&&!((j===0||j===3)&&i>=4&&i<=6)&&!(j===1&&(i<2||i>18)))rail(1.899)
 if(i%4==0&&!(j===3&&i===4)&&!(j===1&&i===0))streetlamp(0,0)
 if(!(i%5))cyl(0,-2.96,0,.62,3.7,steel,2)
 }))
 })
 })
 layer('Public terrace / benches and planters',()=>{
 radial(12,15.169,0,i=>{
 if(i%3===0)return
 box(0,.17,0,3.42,.39,1.033,stone,3)
 box(0,.372,0,3.475,.062,1.084,teal,15)
 for(let j=0;j<6;j++){
 fern(j*.528-1.3,.372,.12,.52,12)
 for(let m=0;m<8;m++){
 let x=j*.528-1.3+R(-.234,.234),z=R(-.43,.34),h=R(.568,.982)
 bar([x,.39,z],[x,h,z],.009,0x52602e,5,4)
 ball(x,h,z,.07,.09,.07,pick([0xda7344,0xdf8481,0xfbd791,0xedb0bb,0xc54258]),5,6,4)
 }
 }
 block(0,0,1.78,.517)
 })
 })
}
function knot(){
 layer('Garden / reflecting basin',()=>{
 space(-24,0,0,0,()=>{
 block(0,0,1.98);cyl(0,.25,0,1.956,.504,teal,15,64)
 for(let y of [.1,.4,.51])hoop(0,y,0,1.964,.045,gold,2,56)
 cyl(0,.51,0,1.929,.011,0x168d9c,13,60)
 foot(0,.566,0,.63,.178);foot(0,.799,0,.392,.35,steel)
 radial(12,1.728,.522,i=>{ball(0,0,0,.18,.027,.177,0x538336,5);if(i%3)ball(0,.071,0,.093,.082,.078,0xf487a0,5)})
 })
 })
 layer('Garden / (2,3) torus knot',()=>{
 space(-24,2.26,0,1.47,()=>{
 function knotpt(t,q=0){let a=t*T,d=.984+.454*C(3*a+q);return [d*S(a*2),d*C(a*2),.581*S(3*a+q)]}
 curve(160,f=>knotpt(f),.162,0x37a593,15,16,true)
 for(let s of [-1,1])curve(190,f=>knotpt(f,s*.37),.024,brass,2,6,true)
 for(let i=0;i<13;i++)ball(...knotpt(i/13),.181,.181,.181,gold,2,14)
 })
 },[-24,2.26,0],'knot')
}
function blossoms(){
 // pruned, wind-shaped trees. Petals on clusters follow the branches
 for(let i of [-1,1])layer('Flowering canopy / '+i,()=>{
 space(-24.7,0,4.587*i,-i*2.089,()=>{
 block(0,0,1.03)
 cyl(0,.25,0,1.08,.52,stone,3,32);cyl(0,.52,0,1,.032,0x657a38,5)
 for(let y of [.178,.46])hoop(0,y,0,1.073,.024,old,2,32)
 pipe([[0,0,0],[.14,1.36,0],[.026,2.3,.324],[-.162,2.907,.652],[.07,3.67,1.115]],g=>.317-.207*g,wal,1,13)
 for(let j=0;j<12;j++){
 let a=T*j/12,m=[R(-.15,.09),R(1.49,2.66),.46],u=add(m,[S(a)*1.12,R(.48,1.62),C(a)*1.06+.32]),v=add(u,[S(a)*1.13,R(-.2,.96),C(a)*1.18])
 pipe([m,u,v],g=>.145-.095*g,wal,1,7)
 for(let n=0;n<6;n++){
 let p=add(blend(u,v,r()),[R(-.87,.87),R(.032,1.39),R(-.8,.8)])
 bar(blend(u,v,.4),p,.034,wal,1,5)
 let c=pick([0xe87389,0xffb69c,0xf4939f,0xfabdc7,0xe46a83])
 ball(...p,.674,.428,.62,c,5,8,5)
 for(let t=0;t<51;t++){
 let ang=r()*T,s=R(-1,1),pt=add(p,[S(ang)*.71*sqrt(1-s*s),.45*s,C(ang)*.75*sqrt(1-s*s)])
 mat(tint(c,R(.71,1.19)),5);quad(add(pt,[-.137,0,.06]),add(pt,[.02,R(-.18,.18),-.13]),add(pt,[.157,0,.063]))
 }
 }
 }
 })
 })
}
function scope(){
 layer('Lookout / brass refractor',()=>{
 space(lens.x,0,lens.z,2.86,()=>{
 block(0,0,1.33)
 cyl(0,.056,0,1.415,.111,ink,2,72);hoop(0,.122,0,1.385,.031,gold,2,64)
 radial(3,0,0,()=>{
 for(let s of [-1,1])bar([s*.11,.129,1.19],[s*.067,1.685,.135],.068,oak,1,8)
 bar([0,.86,.706],[0,1.14,0],.029,brass,2)
 })
 cyl(0,1.559,0,.277,.446,old,2);cyl(0,1.421,0,.406,.112,steel,2)
 for(let s of [-1,1]){box(s*.338,1.882,0,.108,.823,.199,old,2);space(s*.421,2.07,0,s*PI/2,()=>{wheel(0,0,0,.19,.026,gold);bar([0,0,-.29],[0,0,.08],.123,gold,2,16)})}
 space(0,2.083,0,0,()=>{
 cyl(0,.355,0,.216,2.524,teal,15,32,.351)
 for(let y of [-1.04,-.84,-.77,-.561,0,.639,.727,1.452,1.569]){
 let d=.32+y*.063
 cyl(0,y,0,d,.07,gold,2,32)
 }
 cyl(0,1.691,0,.437,.21,old,2,32)
 cyl(0,1.798,0,.389,.014,0x379bce,13,36)
 cyl(0,-1.202,0,.113,.36,gold,2,18);cyl(0,-1.368,0,.167,.081,steel,2)
 bar([0,-.63,-.376],[0,.66,-.376],.074,gold,2)
 },1.163)
 })
 })
}
function station(){
 layer('South pier / mariners shelter',()=>{
 space(0,0,26,PI,()=>{
 // Long wait between ferries. A hand-carved table, fishing floats, seats and a windsock mast.
 block(0,0,1.21,.895)
 for(let side of [-1,1]){
  box(.83*side,.402,0,.19,.804,1.36,teal,2)
  box(.83*side,.104,0,.29,.176,1.59,old,1)
  box(0,.622,.62*side,2.24,.121,.11,old,1)
  space(2.89*side,0,-.49,0,()=>{
   block(0,0,1.04,.398)
   for(let i of [-1,1]){
    box(i*.834,.25,0,.098,.489,.755,steel,2)
    bar([.839*i,.18,-.329],[.839*i,1.18,-.48],.044,steel,2)
   }
   for(let i=-2;i<3;i++)box(0,.507,i*.154,2.1,.098,.147,old,1)
   for(let i=0;i<3;i++)box(0,.693+i*.177,-.399-i*.023,2.1,.153,.087,old,1)
  })
  for(let j=0;j<4;j++){
   let x=(3.9-j*.28)*side,y=2.41+.24*S(j*2+side)
   bar([x,y,1.44],[x,3.42,1.44],.011,brass,2)
   ball(x,y,1.44,.105,.206,.105,j%2?teal:red,2,12)
   cyl(x,y,1.44,.111,.067,white,2,14)
  }
 }
 box(0,.799,0,2.442,.16,1.836,old,1)
 box(0,.867,0,2.466,.025,1.866,brass,2)
 box(0,2.829,-1.18,2.39,.451,.101,teal,2)
 plaque(0,2.829,-1.12,2.26,.349,'候潮亭','TIDE  SHELTER')
 for(let x of [-4.31,4.31])for(let z of [-1.21,1.63])space(x,0,z,0,()=>{column(0,3.433,.097,false);block(0,0,.16)})
 for(let z of [-1.21,1.63])box(0,3.419,z,8.892,.158,.149,gold,2)
 for(let i=0;i<23;i++)space((i-11)*.394,3.51,0,0,()=>{
 box(0,0,0,.394,.146,3.797,i%2?white:0xa63232,4);ball(0,-.026,1.878,.194,.233,.046,i%2?white:red,4,12)
 },.088)
 for(let i=-8;i<=8;i++){
 let h=3.305-.413*C(i*.583)
 ball(i*.49,h,1.784,.068,.086,.068,honey,8,8)
 }
 curve(32,t=>[(t-.5)*8.61,3.305-.413*C((t-.5)*10.24),1.784],.012,black)
 })
 })
}
function lighthouse(x,z,d,open=false){
 space(x,-3.4,z,0,()=>{
 cyl(0,1.631,0,3.19,3.3,steel,3,24,2.622)
 for(let j=0;j<5;j++)cyl(0,4.573+2.62*j,0,2.45-.23*j,2.62,j%2?red:white,3,28,2.22-.23*j)
 for(let y of [3.19,16.42])cyl(0,y,0,2.309,.37,ink,2)
 cyl(0,17.779,0,1.36,2.42,honey,9)
 radial(12,1.375,17.85,()=>box(0,0,0,.126,2.786,.13,black,2))
 cyl(0,20.04,0,2.312,2.143,teal,15,24,.234)
 bar([0,20,0],[0,22.85,0],.113,brass,2)
 if(!open)for(let j of [16.66,17.55])hoop(0,j,0,2.207,.072,gold,2,34)
 if(!open)radial(22,2.21,17.06,()=>box(0,0,0,.056,1.06,.056,ink))
 },0,0,d)
}
function vista(){
 // The older decorative horizon was a full ring. Keep seaward silhouettes only.
 const openWater=(x,z)=>x< -55||z>124&&x<112?x+548:x
 layer('Harbour / headlands',()=>{
 for(let i=0;i<69;i++){
 let a=i*T/69,d=R(75,134)+(C(a)>.72?68:0),k=R(11,37),h=R(9,38)*(a>1&&a<3?.52:1)
 if(S(a)<-.31)d+=146
 if(S(a)>.31)d+=117
 space(openWater(d*S(a),d*C(a)),-5,d*C(a),a,()=>{
 ball(0,0,0,k,h,k*.81,pick([0x385764,0x536a80,0x5d6270]),12,11,8)
 for(let j=0;j<6;j++)ball(R(-9,9),3,R(-18,18),R(3,9),h*R(.32,.86),8,0x446761,12,8,5)
 })
 }
 for(let [a,d] of [[.66,134],[1.32,193],[2.665,138],[3.97,226],[5.46,231]]){
 space(openWater(d*S(a),d*C(a)),-4.5,d*C(a),a,()=>{
 ball(0,-2,0,18,7.2,14,0x516654,12,22)
 for(let j=0;j<19;j++){
 let x=R(-11,11),z=R(-7,7),h=R(3.2,11)+(j===1?8:0),b=R(2,4)
 box(x,3+h/2,z,b,h,3.281,pick([white,stone,0xedbc92,0xe1beb3]),3)
 cyl(x,4.25+h,z,b*.83,2.596,pick([teal,red,wal,verd]),15,4,.111)
 for(let g=0;g<2;g++)for(let i=1;i<h/2;i++)box(x+(g-.5)*b*.42,3.68+i*1.726,z-1.651,.527,1.107,.123,r()>.32?steel:honey,7)
 }
 })
 }
 lighthouse(-23,-36,1.127);lighthouse(151,48,.779)
 for(let i=0;i<11;i++){
 let a=r()*T,d=R(34,66)+(C(a)>.58?66:0)
 if(S(a)<-.53)d=199
 if(S(a)>.31)d+=122
 space(openWater(S(a)*d,C(a)*d),-3.31,C(a)*d,a*.62,()=>{
 ball(0,0,0,3.04,.748,.884,wal,1,12);bar([0,0,0],[0,6.35,0],.058,old,1)
 mat(i%3?white:red,4);quad([.13,6.16,0],[.21,.958,0],[2.562,1.059,0]);quad([-.109,5.486,0],[-2.448,1.14,0],[-.107,.998,0])
 })
 }
 })
}
pier();knot();blossoms();scope();station();vista()
export const bottom=-32,baseZ=-41,cageZ=-28
function elevator(){
 layer('Bathyscaphe / guide cables',()=>{
 space(0,0,cageZ,0,()=>{
 for(let x of [-2.64,2.64]){
 cyl(x,-15.76,0,.167,40.62,steel,2,12)
 for(let y=-32;y<4;y+=2.66){cyl(x,y,0,.232,.133,gold,2);cyl(x,y+.119,0,.2,.026,blue,7)}
 }
 hoop(0,4.35,0,2.61,.168,ink,2)
 cyl(0,4.844,0,2.68,.956,verd,15,32,1.464)
 ball(0,5.23,0,1.47,.623,1.47,old,2,24)
 hoop(0,5.34,0,1.456,.059,honey,8)
 for(let j=0;j<5;j++)hoop(0,-5-j*5.6,0,2.698,.069,teal,2)
 })
 })
 layer('Bathyscaphe / pressure car',()=>{
 space(0,0,cageZ,0,()=>{
 cyl(0,-.157,0,2.449,.308,steel,2,64)
 for(let [y,d,c]of [[.014,2.255,brass],[.013,1.456,gold],[.012,1.407,blue],[.012,.618,old],[.91,2.432,gold],[3.377,2.39,black],[3.396,2.31,blue]]){
 if(y==.91){for(let s of [-1,1])curve(24,f=>[s*d*C(f*2.06-1.03),y,d*S(f*2.06-1.03)],.034,c,2);continue}
 hoop(0,y,0,d,y>3?.059:.021,c,c==blue?7:2,56)
 }
 radial(8,2.407,0,i=>{
 if(i%4===0)return
 cyl(0,1.714,0,.054,3.38,old,2,8);cyl(0,1.912,0,.066,.329,blue,7,8)
 })
 cyl(0,3.56,0,2.464,.196,teal,2,32)
 hoop(0,3.43,0,.845,.028,honey,8)
 })
 },[0,0,cageZ],'lift')
}
function gauge(x,y,z,d){
 space(x,y,z,0,()=>{
 wheel(0,0,0,d,.021,gold,2,32)
 ball(0,0,0,d,.99*d,.025,white,3,24)
 for(let j=-6;j<=6;j++)space(0,0,0,0,()=>box(0,.772*d,.027,.011,.162*d,.009,black),0,j*.37)
 bar([0,0,.039],[d*.426,d*.384,.039],.012,red)
 })
}
function consoleUnit(){
 box(0,.425,0,2.556,.827,.708,steel,2)
 box(0,.863,.133,2.62,.103,1.087,ink,2)
 box(0,1.237,-.21,2.601,.639,.293,teal,15)
 for(let x of [-1.184,1.184]){
 box(x,1.223,-.024,.079,.68,.126,gold,2)
 for(let j=0;j<6;j++)box(x*.87,.94,j*.09,.052,.076,.044,j%2?red:blue,7)
 }
 for(let j=-1;j<=1;j++)gauge(.762*j,1.244,-.053,.232)
 for(let j=0;j<16;j++){
 cyl((j-7.5)*.111,.939,.513,.041,.043,j%4?0x155873:honey,7,12)
 for(let i=0;i<6;i++)box((j-7.5)*.111,.937,.046*i+.05,.078,.039,.033,white,3)
 }
 block(0,.14,1.33,.591)
}
function habitat(){
 layer('Abyss / vitrine',()=>{
 floor(0,bottom,-32.024,3.784,.42,4.968,steel,11,12,18)
 for(let j=0;j<5;j++)space(0,bottom,-30.23-j,0,()=>{
 wheel(0,1.32,0,2.087,.13,ink,2,36)
 wheel(0,1.32,.126,2.088,.021,blue,7,36)
 })
 for(let s of [-1,1]){
 box(s*1.49,bottom+.01,-31.92,.048,.028,4.55,blue,8)
 bar([s*1.918,bottom+1,-29.864],[s*1.918,bottom+1,-34],.051,old,2)
 }
 space(0,bottom,baseZ,0,()=>{
 cyl(0,-2,0,6.606,3.954,ink,2,56,7.97)
 disk(0,0,0,7.974,0x3b6271,11,144,45)
 for(let d of [1.63,2.867,3.117,5.872,6.063,7.14,7.21])hoop(0,.002,0,d,.023,d===6.063||d===2.867?blue:gold,d===6.063||d===2.867?7:2,96)
 radial(24,4.62,.002,()=>box(0,0,0,.022,.013,4.95,old,2))
 radial(12,7.83,0,i=>{
 if(i!=0){rail(4.168,.843);box(0,.233,0,4.164,.46,.23,teal,15);box(0,.471,0,4.151,.032,.267,blue,7)}
 })
 radial(12,0,0,i=>{
 for(let [x,d,c]of [[0,.165,steel],[.167,.039,old],[-.167,.039,old]]){
 curve(28,f=>[x,7.485*S(f*1.519),8.055*C(f*1.519)],d,c,2,10)
 }
 curve(23,f=>[0,7.307*S(f*1.506),7.895*C(f*1.506)],.018,blue,7)
 for(let j=0;j<6;j++){
 let t=j*.221
 ball(0,7.485*S(t),8.055*C(t),.23,.23,.23,old,2,8)
 }
 },PI/12)
 for(let b of [.649,1.074,1.277,1.39])hoop(0,7.486*S(b),0,8.045*C(b),.081,teal,2,104)
 cyl(0,7.434,0,1.75,.313,ink,2,48)
 hoop(0,7.241,0,1.491,.063,honey,8)
 for(let x of [-5.527,5.527])space(x,0,0,x<0?PI/2:-PI/2,consoleUnit)
 space(0,0,-5.618,0,consoleUnit)
 space(0,0,7.495,0,()=>{box(0,3.632,0,3.031,.582,.126,ink,2);plaque(0,3.636,.071,2.972,.527,'德澜思拓','BATHYAL STATION')})
 for(let j of [-1,1])space(3.71*j,0,4.35,-2.49*j,()=>{
 cyl(0,1.04,0,.539,2.08,ink,2,16)
 for(let i=0;i<=5;i++)cyl(0,.313+i*.337,0,.561,.042,i%2?blue:old,i%2?7:2,16)
 ball(0,2.08,0,.532,.292,.532,gold,2);block(0,0,.573)
 })
 })
 })
 layer('Abyss / crystal',()=>{
 mat(blue,0)
 grid(60,20,(f,g)=>{let a=T*f,t=g*PI*.5;return [[8.051*C(t)*S(a),bottom+7.482*S(t),baseZ+8.051*C(t)*C(a)],[S(a)*C(t),S(t),C(a)*C(t)]]},false,true)
 },o,'glass')
}
function reef(){
 layer('Abyss / thermal vents',()=>{
 mat(0x305c72,12)
 grid(100,100,(f,g)=>{let x=(f-.5)*105,z=(g-.5)*106;return [[x,bottom-5.69+S(x*.59+z*.258)*.76+S(.23*z+x*.114)*1.2+R(-.276,.276),baseZ+z],[0,1,0]]})
 space(0,0,baseZ,0,()=>radial(62,0,0,(i,a)=>{
 let d=R(20,41)
 for(let j=0;j<4;j++){
 let l=d+R(-4,5),h=R(3,22)
 if(C(a)>.6)h*=.43
 ball(0,-39+R(-2,2),l,l*.171,h,l*.193,pick([teal,steel,ink]),12,9,7)
 }
 }))
 })
 layer('Reef / coral fans',()=>{
 function branch(root,d,a,j,c){
 let p=add(root,[S(a)*d,C(a)*d,R(-.18,.18)*d])
 bar(root,p,.104*d,c,13,5)
 if(j>0){branch(p,d*.75,a-R(.2,.84),j-1,c);branch(p,d*.67,a+R(.33,.93),j-1,c)}
 else ball(...p,.053,.047,.053,0xff9085,7,5,3)
 }
 space(0,-37.48,baseZ,0,()=>radial(37,0,0,(i,a)=>{
 let d=R(10,15),h=R(1.22,5.53)
 if(C(a)>.934)h=1.37
 space(0,0,d,0,()=>{
 ball(0,0,0,2.138,h,2.44,0x186270,12,11,7)
 for(let j=0;j<3;j++)branch([R(-1,1),h-.29,R(-1,1)],R(.42,1.16),R(-.81,.81),4,pick([red,0xef5f76,0x9363c8,0xc65a36]))
 for(let j=0;j<6;j++){
 let x=R(-1.99,1.99),k=R(1.32,6)
 mat(pick([0x12a897,0x467169,0x269687]),5)
 grid(1,11,(f,g)=>[[x+(f-.5)*.265*S(g*PI)+S(g*7+j)*.32,h*.63+k*g,.472*C(g*4.5+j)],[.25*S(g*7),0,.961]])
 }
 })
 }))
 })
}
function jellyfish(){
 for(let i=0;i<12;i++){
 let a=i*2.401,m=i<4?[R(-8,8),R(-20,-8),-36]:[13.1*S(a),R(-30,-23),baseZ+13.1*C(a)],k=R(.44,1.22)
 layer('Drifter '+i,()=>{
 space(...m,0,()=>{
 let c=i%3===1?0xff92ac:0x66e6ff
 mat(c,17);grid(32,12,(f,g)=>{
 let t=g*1.765,a=f*T,d=C(t)*(.564+.028*S(a*12))
 return[[d*S(a),.506*S(t)+.051*S(12*a)*(1.-g),d*C(a)],[C(t)*S(a),S(t),C(t)*C(a)]]},false,true)
 for(let j=0;j<11;j++){
 let a=T*j/11,l=R(.964,2.083)
 curve(17,f=>[.292*S(a)+.111*S(f*7+a),.038-l*f,.292*C(a)+.12*C(f*6+a)],g=>.03*(1-g*.923),j%2?0x98cde7:c,17,4)
 }
 },0,0,k)
 },m,'jelly')
 }
}
function cetacean(){
 // Humpback profile along X, paired flukes, dorsal ridge, ventral pleats.
 let controls=[[-6.1,.02,.01,.024],[-5.81,.055,.42,.586],[-5.36,.14,.727,.941],[-4.3,.091,1.063,1.231],[-3.2,.027,1.275,1.37],[-2.31,0,1.324,1.371],[-1.1,0,1.264,1.316],[0,.017,1.164,1.139],[1,.098,.977,.842],[2.46,.167,.71,.606],[3.7,.242,.468,.351],[5.21,.311,.25,.192],[5.966,.435,.158,.184],[6.21,.495,.046,.086]]
 function spline(t){
 let j=Math.min(controls.length-2,Math.floor(t)),g=t-j
 let [a,b,c,d]=[-1,0,1,2].map(n=>controls[Math.max(0,Math.min(controls.length-1,j+n))])
 return a.map((v,i)=>b[i]+g*.5*(c[i]-v+g*(2*v-5*b[i]+4*c[i]-d[i]+g*(3*(b[i]-c[i])+d[i]-v))))
 }
 function skin(t,a){let [x,y,h,d]=spline(t);return [x,y+h*C(a),d*S(a)]}
 grid(48,78,(f,g)=>{
 let a=f*T,t=g*13
 let p=skin(t,a),nr=unit(cross(sub(skin(t,.001+a),p),sub(skin(t+.001,a),p)))
 mat(C(a)<-.29-.31*g?0xb2d7da:C(a)<-.138?0x467c98:0x204568,16)
 return[p,nr]
 },false,true)
 for(let i=-8;i<=8;i++)curve(28,f=>skin(.67+f*6.35,PI+i*.128*(1-.66*f)),.018,0x6d9bb3,16,5)
 for(let s of [-1,1]){
 curve(19,f=>skin(.31+4*f,s*(1.844-.176*S(PI*f))),.027,ink,16)
 ball(-3.15,-.21,s*1.348,.142,.108,.054,ink,2,14)
 ball(-3.177,-.196,s*1.396,.051,.044,.032,blue,8,10)
 for(let j=0;j<27;j++)ball(...skin(R(1.37,4.71),R(.33,1.313)*s),.076,.056,.062,0x5d849d,16,7)
 for(let i=0;i<90;i++)ball(...skin(R(3,11.5),R(.6,1.792)*s),.033,.027,.033,0x7dcaef,17,6)
 for(let fin of [false,true]){
 mat(fin?0x497c95:0x265373,16)
 grid(16,24,(f,g)=>{
 let a=f*T,w=P(Math.max(0,S(PI*(g*.87+.13))),.59)
 let x=fin?-1.908+2.805*g:5.834+1.261*g-.24*S(g*PI)
 let z=s*(fin?1.085+3.322*g:.035+2.181*g)
 let y=fin?-.47-g*1.263:.463-.31*g
 return [[x+C(a)*w*(fin?.693:.721),y+S(a)*w*.169,z],unit([C(a)*.23,S(a),-.133*C(a)*s])]
 },false,true)
 }
 }
 mat(0x205173,16);quad([1.757,.954,0],[2.786,1.536,0],[2.681,.858,0],[3.452,.704,0])
}
function life(){
 let m=[0,-28.32,-53.35]
 layer('Baleen / visitor',()=>space(...m,0,cetacean),m,'whale')
 let j=[0,12.3,-29]
 layer('Baleen / memory',()=>space(...j,0,cetacean),j,'whaleSky')
 for(let i=0;i<7;i++){
 let a=i*.897,p=i<5?[13.73*S(a),R(-32,-25),baseZ+13.73*C(a)]:[0,-12-(i-5)*8,-38]
 layer('Shoal '+i,()=>space(...p,a,()=>{
 for(let n=0;n<34;n++){
 let c=pick([0xbdd3bf,0xe89948,0x356e8a,0x5fb9af])
 space(R(-4.6,4.6),R(-1.4,1.4),R(-1.24,1.24),R(-.2,.2),()=>{
 ball(0,0,0,.249,.108,.066,c,16,8,4)
 mat(c,16);quad([.141,0,0],[.342,.124,0],[.327,-.105,0])
 for(let s of [-1,1])ball(-.144,.031,.057*s,.015,.015,.013,black,0,5,3)
 },0,R(-.19,.19),R(.55,1.41))
 }
 }),p,'school')
 }
}
elevator();habitat();reef();jellyfish();life()
function finework(){
 layer('Catalogue / curiosities',()=>{
 // celestial lanterns under the apex
 for(let [height,d] of [[12.7,4.75],[13.21,4.89],[12.97,4.82]]){
 hoop(0,height,0,d,.047,gold,2,98)
 }
 radial(32,4.84,12.926,(i,a)=>{
 let h=i%2?.4:1+S(4*a)*.46
 bar([0,-h,0],[0,2.58,0],.009,brass,2,5)
 let c=i%4===0?blue:honey
 ball(0,-h,0,.074,.113,.074,c,8,10)
 if(i%2===0)wheel(0,-h,0,.227,.017,gold,2,24)
 })
 // articulated trim, doors & tassels
 radial(24,11.834,0,(i,a)=>{
 if(i%6===0){
 wheel(0,5.467,0,.932,.065,ink,2)
 for(let d of [.666,.855])wheel(0,5.467,0,d,.024,gold,2)
 for(let j=0;j<24;j++)space(0,5.467,0,0,()=>box(0,.766,0,.028,j%3?.097:.191,.037,gold,2),0,T*j/24)
 bar([0,5.467,0],[.43,5.837,0],.024,brass,2)
 bar([0,5.467,0],[-.214,5.894,0],.03,gold,2)
 ball(0,5.467,0,.089,.089,.089,honey,7,12)
 }
 if(i%6!==0&&C(a)>.05){
 for(let j of [-1,1]){
 box(j*.68,3.91,-.522,.811,.181,.189,ink,2)
 box(j*.68,3.91,-.622,.776,.135,.036,gold,2)
 box(j*.68,3.91,-.647,.722,.096,.017,wal,1)
 }
 }
 })
 radial(24,6.608,0,i=>{
 if(i%3===0)return
 for(let x of [-.725,-.377,0,.377,.725]){
 bar([x,.092,.386],[x,.899,.386],.014,old,2,5)
 ball(x,.81,.398,.034,.04,.02,gold,2,7)
 }
 box(0,.093,.371,1.649,.055,.046,gold,2)
 box(0,.573,.383,1.649,.049,.046,oak,1)
 box(0,.198,.356,1.649,.308,.021,oak,1)
 })
 for(let a of [-1,1]){
 space(4.55*a,0,-7.94,.37*a,()=>{
 bar([-.499,.85,.112],[-.238,.85,.346],.009,0xf3c046,2,9)
 box(-.383,.841,.217,.332,.004,.392,white,4)
 for(let j=0;j<11;j++)box(-.406,.844,.062+.024*j,.169+r()*.078,.001,.0028,ink)
 })
 }
 })
 layer('The other ship',()=>space(-24,3.76,0,.63,ship,0,.17,1.8),[-24,2.26,0],'trace')
 layer('Signal / two seas',()=>{
 space(0,bottom,-45.91,0,()=>{
 for(let d of [.42,.496,.87])hoop(0,2.42,0,d,.008,blue,8,72)
 for(let i=0;i<3;i++)space(0,2.42,0,i*1.03,()=>wheel(0,0,0,.639,.011,blue,7),.47)
 ball(0,2.42,0,.212,.212,.212,blue,8,20)
 for(let i=0;i<36;i++)ball(0,1.01+i*.03,0,.06-i*.001,.008,.06-i*.001,blue,7,8)
 })
 },[0,bottom,-45.91],'signal')
 layer('Reference / meridian trail',()=>{
 let pts=[[modelX,modelZ],[126.7,5.1],[123,1.3],[116,0],[40,0],[13,0],[7,0],[4.56,-4.39],[2,-3.53],[-2,-3.36],[-4.72,-2.18],[-6.78,0],[-12,0],[-22,0]]
 function mark([x,z],[X,Z]){
 let N=Math.floor(H(X-x,Z-z)/.46)
 for(let j=0;j<N;j++){
 let a=j/N
 ball(x+(X-x)*a,.071+.033*S(a*7),z+(Z-z)*a,.023,.031,.023,blue,8,6,4)
 }
 }
 pts.slice(1).forEach((pt,i)=>mark(pts[i],pt))
 },o,'trail')
 layer('Voyage / north trail',()=>{
 for(let j=0;j<=65;j++){let a=j*PI/130;ball(-14*S(a),.113,-14*C(a),.033,.04,.033,blue,8,6,4)}
 for(let j=0;j<24;j++)for(let s of [-1,1])ball(.774*s,.099,-14-j*.58,.033,.04,.033,blue,8,6,4)
 for(let j=0;j<12;j++)ball(-21.75+.655*j,.099,0,.033,.04,.033,blue,8,6,4)
 },o,'trail2')
 // Card, alone on a stand after the ship leaves
 layer('Flight card',()=>space(modelX,shipH-.015,modelZ,corner.a,()=>{
 box(0,0,0,.442,.007,.269,0xe9d4ae,4);hoop(0,.007,0,.087,.003,gold,2,36)
 for(let i=0;i<7;i++)ball(.068*C(T*i/7),.009,.068*S(T*i/7),.012,.007,.012,blue,8,7)
 }),[modelX,shipH-.015,modelZ],'card')
}
finework()
// Coastal ferry. Distances compressed for the crossing.
export const shipX=16,homePort=24,awayPort=76
layer('Strait / landing stages',()=>{
 floor(9,-.02,24,8,.63,4.86,0xb4845c,10,21,14)
})
layer('Chengwan / pier',()=>{
 floor(0,-.02,76,26,1.42,18,0xc09984,11,68,48)
 box(0,-2.48,76,25.86,2.48,17.84,steel,2)
 for(let a of [-1,1]){
 box(-3,-2.409,76+a*13.45,28.9,3.93,9.3,steel,2)
 box(-3,-.501,76+a*13.45,29.14,.305,9.48,stone,3)
 for(let j=0;j<8;j++){
 const z=76+a*(9.64+j*1.07)
 box(11.55,-1.58,z,.21,2.65,.27,old,2)
 if(j%2===0)space(11.75,-1.78,z,PI/2,()=>wheel(0,0,0,.46,.135,ink,2,18))
 }
 }
})
for(let z of [24,76])layer(z===24?'Strait / mooring':'Chengwan / mooring',()=>{
 for(let s of [-1,1]){
 let a=z+2.31*s
 if(z===24)space(9,0,a,0,()=>rail(7.03))
 cyl(12.67,-1.21,a,.151,3.98,steel,2);cyl(12.67,.776,a,.158,.112,honey,7)
 for(let j=0;j<5;j++)box(12.7,.004,z+s*(.32+j*.387),.38,.022,.235,gold,2)
 space(8,0,z+1.94*s,0,()=>{column(0,3.35,.134,false);block(0,0,.18)})
 }
 space(8,3.31,z,PI/2,()=>{
 box(0,0,0,4.29,.763,.186,ink,2)
 for(let s of [-1,1]){box(0,s*.372,0,4.34,.047,.265,brass,2);space(0,0,s*.099,s<0?PI:0,()=>plaque(0,0,0,4.20,.7,z===24?'中国 · 轮渡码头':'澄湾共和国','WEST PACIFIC   /   FERRY'))}
 })
 for(let x of [6.6,10.1,12.8])for(let s of [-1,1])cyl(x,-2.03,z+s*1.9,.22,4.03,ink,15)
})
layer('Chengwan / fish market',()=>{
 for(let j=-1;j<=1;j++){
 space(-10,0,76+j*5.66,PI/2,()=>{
 let c=[red,teal,0x3a6288][j+1]
 box(0,3,-1,5.47,6,5,white,3)
 box(0,6,-1,5.64,.31,5.28,c,15)
 for(let s of [-1,1]){
 space(0,6.82,-1+1.26*s,0,()=>box(0,0,0,5.74,.23,3.18,c,15),s*.51)
 box(1.99*s,1.71,1.61,.15,3.41,.16,old,2)
 lantern(1.99*s,2.81,1.88,.87)
 }
 for(let x of [-1.6,0,1.6]){
 box(x,4.71,1.517,1.23,1.84,.092,ink,2)
 for(let k of [-1,0,1])box(x+k*.546,4.71,1.591,.034,1.84,.045,gold,2)
 box(x,4.81,1.59,1.256,.048,.04,gold,2)
 }
 box(0,1.52,1.52,3.94,3.01,.073,steel,15)
 plaque(0,2.16,1.61,3.19,.68,['渔市 · 当日鲜货','澄湾 · 航运社','低温仓库'][j+1],['FISH MARKET','CHENGWAN','COLD STORAGE'][j+1])
 for(let k=-6;k<=6;k++)space(k*.393,3.48,2.36,0,()=>{box(0,0,0,.393,.089,2.21,k%2?white:c,4);box(0,-.127,1.082,.394,.27,.056,k%2?white:c,4)},.245)
 for(let k=-2;k<=2;k++){
 box(k*.82,.431,2.18,.78,.862,.839,oak,1)
 for(let l of [.12,.71,.89])box(k*.82,l,2.18,.8,.061,.88,old,2)
 for(let l=-2;l<=2;l++)ball(k*.82+l*.131,.889,2.21,.064,.062,.259,j<0?0x95c1c9:gold,13,8)
 }
 })
 }
 for(let s of [-1,1]){
 if(s<0)space(3,0,76+s*8.73,0,()=>rail(19.7))
 else{
  space(.62,0,84.73,0,()=>rail(14.97))
  space(12.21,0,84.73,0,()=>rail(1.21))
 }
 for(let x of [-5,4,s>0?12:11])streetlamp(x,76+s*8.69)
 for(let j=0;j<7;j++){
 let x=-18+j*4.1,z=76+s*R(12,16),h=R(4,11)
 if(s>0&&j===6){r();continue}
 box(x,h/2-2,z,4,h+4,4,pick([white,stone,0xc67a56]),3)
 for(let i=1;i<h;i+=2){
 for(let f of [-1,1]){
  box(x,i,z+2.01*f,3.23,1.29,.136,ink,18)
  for(let p=-2;p<=2;p++)box(x+p*.764,i,z+2.09*f,.068,1.38,.078,white,3)
  box(x,i-.68,z+2.16*f,3.62,.138,.454,teal,2)
  box(x,i+.72,z+2.17*f,3.56,.11,.58,j%2?red:teal,2)
 }
 for(let k=-1;k<=1;k++){
 box(x+2,i,z+k*1.16,.125,1.19,.79,ink,2)
 box(x+2.06,i-.62,z+k*1.16,.29,.1,.93,white,3)
 box(x+2.08,i+.14,z+k*1.16,.08,.06,.81,brass,2)
 }
 }
 space(x,h+.85,z,PI/4,()=>cyl(0,0,0,3.25,1.9,j%3?teal:0xb2563a,19,4,.21))
 cyl(x+.74,h+1.2,z,.257,2.45,stone,3,8)
 box(x,h,z,4.22,.26,4.36,ink,2)
 }
 }
 ball(-17,-4,76,16,4.09,21,steel,12,33)
 lighthouse(-5,101,1.036,true)
 for(let x of [-13,-7]){
 let z=64
 cyl(x,3,z,.526,12,gold,2,12)
 box(x,9,z,1.46,1.01,2.03,gold,2)
 bar([x,9,z],[x+10,11,z],.253,gold,2)
 bar([x,12,z],[x+10,11,z],.051,ink,2)
 bar([x,9,z],[x,12,z],.161,gold,2)
 bar([x+9,11,z],[x+9,5,z],.025,black)
 }
})
layer('Channel / twin deck ferry',()=>{
 // waterline y=-3.3. bow +Z
 for(let s of [-1,1]){
 mat(ink,2);quad([2.28*s,-3.79,-5.75],[2.28*s,-3.79,3.81],[2.51*s,-1.19,4.44],[2.51*s,-1.19,-5.75])
 mat(white,3);quad([2.28*s,-3.79,3.81],[0,-3.79,5.64],[0,-1.19,7.13],[2.51*s,-1.19,4.44])
 for(let y of [-2.99,-1.42]){
 bar([s*2.55,y,-5.76],[s*2.55,y,4.36],.088,red,2)
 bar([s*2.55,y,4.36],[0,y,7.05],.088,red,2)
 }
 for(let i=-5;i<5;i++)ball(s*2.51,-2.083,i,.089,.242,.242,blue,7,12)
 space(s*2.45,-1.18,-.6,PI/2,()=>rail(10.08,.846))
 for(let j=-4;j<=3;j++)box(s*1.996,-.087,j, .09,.88,.87,ink,2)
 for(let j of [-3,2])space(2.418*s,-.382,j,PI/2,()=>{wheel(0,0,0,.36,.081,red,2,24);for(let i=0;i<4;i++)ball(.36*S(i*PI/2),.36*C(i*PI/2),0,.094,.094,.094,white,3)})
 }
 for(let a of [-1,1]){
 for(let h of [.78,2.53]){
 let b=h<1?2.32:1.85,d=h<1?4.39:3.1
 bar([a*b,h+.41,-d-.52],[a*b,h+.41,d-.52],.039,brass,2)
 for(let k=-4;k<=4;k++)bar([a*b,h,k*d/4-.52],[a*b,h+.41,k*d/4-.52],.028,white,3)
 }
 for(let l=0;l<5;l++){
 let b=a*(2.49-l*.483),d=4.45+l*.51
 bar([b,-1.17,d],[b,-.48,d],.032,white,3)
 bar([b,-.48,d],[b-a*.483,-.48,d+.51],.046,brass,2)
 }
 }
 box(0,-2.41,-5.66,4.729,2.54,.16,ink,2)
 box(0,-1.23,-.65,5.02,.168,10.23,stone,3)
 mat(stone,3);quad([-2.52,-1.15,4.43],[2.52,-1.15,4.43],[0,-1.15,7.13])
 box(0,-.261,-.58,3.98,1.87,8.32,white,3)
 for(let h of [.71,2.473])box(0,h,-.524,h<1?4.66:3.74,.179,h<1?9.04:6.36,teal,15)
 box(0,1.611,-.532,3.26,1.61,5.8,white,3)
 for(let s of [-1,1]){
 for(let j=-2;j<=2;j++)box(j*.61,1.84,-.532+s*2.91,.546,.815,.06,ink,2)
 for(let j=-3;j<3;j++)box(s*1.632,1.84,j,.08,.815,.84,ink,2)
 for(let j=-2;j<=2;j++)box(.736*j,.01,-.58+s*4.17,.682,.87,.066,ink,2)
 }
 cyl(0,3.24,-2,.471,1.39,red,2);cyl(0,3.91,-2,.493,.234,ink,2)
 bar([0,2.5,1],[0,4.95,1],.061,steel,2)
 bar([-1.11,4,1],[1.11,4,1],.044,gold,2);ball(0,5,1,.103,.115,.103,honey,8)
},o,'ferry')
layer('Spindrift',()=>{
 for(let s of [-1,1])for(let i=0;i<239;i++){
 let f=r()
 ball(s*(2.56+f*1.99+R(-.47,.47)),-3.281,4-20*f,R(.027,.154),.039,R(.07,.452),white,7,5,3)
 }
},o,'wake')

import {buildCity} from './city.js'
seed=7026
export const cityStart=batches.length
buildCity({layer,space,grid,mat,quad,box,floor,disk,pipe,curve,bar,ball,hoop,wheel,radial,cyl,lamp,block,plaque,compass,fern,streetlamp,rail,tint,unit,R,pick,r})

import {buildCape} from './headland.js'
seed=101
buildCape({layer,space,box,bar,curve,pipe,mat,quad,ball,radial,cyl,disk,hoop,wheel,block,plaque,lamp,compass,tint,R,pick,unit,grid})

{const cream=white,both=[-1,1],iron=steel,rust=oak;
// The harbour has its own skyline beyond the market. Model strata and pine stands.
layer('Chengwan / 西岬村',()=>{
 const ridge=(x,z)=>{
  const bell=(u,v,a,b)=>Math.exp(-(((x-u)/a)**2+((z-v)/b)**2))
  const n=.87+.068*C(x*.41+S(z*.15))+.083*S(z*.237-x*.329)+.026*S(z*1.09+x*.78)
  return -6+(34*bell(-63,86,32,33)+23*bell(-51,52,17,23)+18*bell(-36,79,22,14)+31*bell(-84,126,25,24)+11*bell(-34,104,15,13))*n
 }
 mat(0x498068,12)
 grid(93,104,(t,v)=>{
  let x=-135+t*126,z=170-v*154
  return [[x,ridge(x,z),z],unit([ridge(x-.7,z)-ridge(x+.7,z),1.4,ridge(x,z-.7)-ridge(x,z+.7)])]
 })
 for(let j=0;j<260;j++){
  const x=R(-87,-23),z=R(41,148),h=ridge(x,z)
  if(h<5)continue
  const d=R(2.5,6.5)
  cyl(x,h+d*.28,z,R(1.28,2.6),d,pick([0x326257,0x274e44,0x476b49,0x317461]),5,6,.013)
 }
 for(let j=0;j<10;j++)for(let i=0;i<6;i++){
  const x=-22-i*6,z=43+j*7+R(-2,2),h=ridge(x,z)
  if(h<-1||h>19)continue
  space(x,h,z,PI/2+R(-.33,.33),()=>{
   const c=pick([cream,0xffbb71,0xb0d6d1]),g=pick([red,rust,blue,0x344b69]),hh=R(3,6)
   box(0,(hh-6)/2,0,5.1,hh+6,4.46,c,3)
   for(let s of both){
    space(s*1.34,hh+.67,0,0,()=>box(0,0,0,3.09,.281,5.06,g,19),0,-s*.46)
    box(s*1.12,hh-1.46,2.24,1.35,1.91,.13,iron,18)
    box(s*1.12,hh-2.47,2.37,1.7,.16,.53,cream,3)
    box(2.57,hh-1.4,s,.19,1.73,1.24,blue,18)
   }
   cyl(1.54,hh+.94,.68,.24,2.55,cream,20,8)
  })
 }
 for(let j=0;j<34;j++){
  const a=.3+j*4.2/34,d=R(76,135)
  ball(C(a)*d,-7,95+S(a)*d,R(15,29),R(8,26),R(14,32),pick([0x538974,0x4f6769,0x386457]),12,14,9)
 }
 for(let [x,z,d] of [[31,133,.63],[48,58,.54],[-6,36,.71]]){
  ball(x,-4.94,z,9,3.29,7,0x51695f,12,16)
  lighthouse(x,z,d)
 }
})
}

buildPavilion({layer,space,mat,quad,box,grid,radial,curve,bar,ball,hoop,wheel,cyl,lamp,plaque,
 block,deskLamp,book,cup,stool,ship,shelf,fern,pot,lantern,vines,arch,rail,unit,R,pick,tint})

seed=70213
buildBay({layer,space,mat,quad,box,grid,radial,curve,bar,ball,hoop,wheel,cyl,lamp,plaque,
 block,deskLamp,book,cup,stool,ship,shelf,fern,pot,lantern,vines,arch,rail,unit,R,pick,tint,floor,pipe,disk,r})
