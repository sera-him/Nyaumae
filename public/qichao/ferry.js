import {homePort,awayPort,shipX} from './world.js'
export function voyage(fromAway,f){
 const dir=fromAway?-1:1, start=fromAway?awayPort:homePort
 const u=Math.max(0,Math.min(1,f)), k=u*u*(3-2*u)
 const z=start+(awayPort-homePort)*k*dir
 const a=-.92+1.42*u, side=13.3+Math.sin(u*Math.PI)*2.4, y=5.1+Math.sin(Math.PI*u)*3.5
 const dz=dir*Math.sin(a)*14, dx=Math.cos(a)*side
 return {boat:z,dir,mist:Math.min(1,Math.max(0,(11-Math.abs(z-50))/6)), x:shipX+dx,y,z:z+dz,yaw:Math.atan2(-dx,dz-dir*1.45),pitch:-Math.atan2(y+.08,Math.hypot(dx,dz-dir*1.45)),wake:Math.min(1,u*9,(1-u)*9)}
}
export function disembark(away){
 return {mist:0,boat:away?awayPort:homePort,dir:away?1:-1,wake:0,x:11.76,z:away?awayPort:homePort,y:1.6,pitch:.049,yaw:-Math.PI/2,lift:0,deep:0,dark:0}
}
export function quay(x,z){
 if(Math.abs(z-awayPort)<8.29&&x>-6.85&&x<12.24)return '澄湾共和国 · 渔港'
 if(Math.abs(z-homePort)<1.91&&x>5.12&&x<12.24)return '中国 · 轮渡码头'
 return ''
}
