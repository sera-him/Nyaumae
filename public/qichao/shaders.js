export const shared=`
uniform float portView,seaMist,soundings;uniform float quality;uniform float tick, phase, depthMix, seaLevel, pass, floorH, voyage;
uniform sampler2D noiseTex, shadowTex, mirrorTex;
uniform vec2 pixels;
uniform mat4 lightMatrix,westMatrix,pavilionMatrix;uniform sampler2D westTex,pavilionTex;
const vec3 sun=normalize(vec3(.84,.413,-.49));
const vec3 solar=vec3(1.,.644,.32);
const vec3 aqua=vec3(.14,.75,.93);
const float pi=3.14159265;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){
 vec3 a=fract(p.xyx*.1031);
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float n(vec2 u){return texture2D(noiseTex,u).r;}
float fBm(vec2 p){return texture2D(noiseTex,p).g;}
float grains(vec2 p){return texture2D(noiseTex,p).b;}
vec3 shadowCoord(vec3 p){return (lightMatrix*vec4(p,1.)).xyz*.5+.5;}
vec3 projected(vec3 p,bool west){return west?(westMatrix*vec4(p,1.)).xyz*.5+.5:shadowCoord(p);}
float softShadow(vec3 p,float ct){
 bool west=(p.x<-32.||abs(p.z)>134.)&&portView<.5;
 bool east=p.x>31.&&portView<.5;
 vec3 q=east?(pavilionMatrix*vec4(p,1.)).xyz*.5+.5:projected(p,west);
 if(any(greaterThan(abs(q-.5),vec3(.498))))return 1.;
 float s=0.;
 vec2 a=vec2(.000231,0.);
 q.z-=.000115+.000399*(1.-ct)+(west?.00026*(1.-.65*quality):0.);
 if(quality<.5)return smoothstep(-.00033,.00033,(east?texture2D(pavilionTex,q.xy).r:west?texture2D(westTex,q.xy).r:texture2D(shadowTex,q.xy).r)-q.z);
 for(int i=0;i<9;i++){
 vec2 at=q.xy+a*sqrt(float(i));float d=east?texture2D(pavilionTex,at).r:west?texture2D(westTex,at).r:texture2D(shadowTex,at).r;
 s+=smoothstep(-.00016,.00016,d-q.z);
 a=mat2(-.73737,.67549,-.67549,-.73737)*a;
 }
 return s/9.;
}
vec3 horizon(vec3 d){
 float h=max(0.,d.y);
 float t=max(dot(d,sun),0.);
 vec3 hl=mix(vec3(.682,.694,.762),vec3(.061,.341,.669),smoothstep(-.03,.59,h));
 hl=mix(hl,vec3(.035,.151,.398),smoothstep(.4,1.,h));
 hl+=solar*(.52*pow(t,9.)+1.14*pow(t,58.));
 return mix(hl,mix(vec3(.197,.089,.253),vec3(.006,.012,.061),smoothstep(-.08,.56,h)),phase);
}
vec3 waterFog(vec3 d){
 float t=sat(dot(d,normalize(vec3(.37,1.,-.67)))*.72+.31);
 return vec3(.001,.015,.044)+vec3(.012,.36,.46)*pow(t,3.)+vec3(.13,.68,.74)*pow(t,29.);
}
vec3 haze(vec3 c,vec3 d,float dist){
 vec3 col=mix(horizon(d),waterFog(d),depthMix);
 float clarity=mix(.0084,.0068,smoothstep(34.,67.,-cameraPosition.x));
 if(portView<.5)clarity=mix(clarity,.00396,smoothstep(110.,195.,max(-cameraPosition.x,abs(cameraPosition.z))));
 if(portView<.5&&cameraPosition.x>28.)clarity=mix(clarity,.0053,smoothstep(28.,42.,cameraPosition.x));
 float amt=1.-exp(-pow(max(0.,dist-.5)*mix(clarity,.043,depthMix),1.57));
 return mix(c,col,max(amt*.955,seaMist*smoothstep(16.,24.,dist)));
}
vec3 sky(vec3 d){
 float s=sat(dot(d,sun));
 vec3 col=horizon(d);
 vec2 p=d.xz/max(.05,d.y+.145)*.095;
 float cloud=.72*fBm(p+tick*.00044)+.28*fBm(p*3.82-tick*.00034);
 float m=smoothstep(.479,.633,cloud)*smoothstep(-.04,.171,d.y);
 float rim=smoothstep(.52,.68,fBm(p+.004*normalize(sun.xz)+tick*.00044));
 vec3 clouds=mix(mix(vec3(.64,.531,.619),vec3(1.97,1.69,1.44),rim)+solar*pow(s,7.)*1.4,vec3(.067,.082,.222)*(.6+rim),phase);
 col=mix(col,clouds,m*.93);
 col+=mix(solar,vec3(.41,.73,1.),phase)*(.003/max(.0004,1.-s)+smoothstep(.99969,.99975,s)*8.);
 float a=dot(d,normalize(vec3(.263,.8,.513)));
 vec2 uv=vec2(atan(d.z,d.x)*.3183,asin(d.y)*.3183);
 float f=fBm(uv*1.8),f2=fBm(uv*3.4+.1);
 float band=exp(-abs(a+.05+(f-.5)*.59)*6.);
 vec2 xy=uv*955.;
 float stars=step(.993,hash(floor(xy)))*(1.-smoothstep(.02,.25,length(fract(xy)-.5)));
 stars+=texture2D(noiseTex,uv*4.64).a*.47;
 col+=phase*(band*(mix(vec3(.52,.03,.54),vec3(.009,.36,.73),f2)*f*f*3.1)+stars*(1.9+4.*band))*smoothstep(-.15,.25,d.y);
 return col;
}
`
export const geoV=`
attribute vec4 paint;
attribute vec4 light;
varying vec3 wp,N,local;
varying vec4 pigment,gi;
uniform float tick, swim;
void main(){
 vec3 p=position;
 vec3 nr=normal;
 if(swim>0.){
  float s=sin(tick*1.28+p.x*.7);
  p.y+=s*(.014*p.x*p.x+.04)+sin(tick*1.37+abs(p.z))*.187*abs(p.z);
  nr.x-=.01*p.x*p.x*cos(tick*1.28+p.x*.7);
 }
 local=p;
 wp=(modelMatrix*vec4(p,1.)).xyz;
 N=mat3(modelMatrix)*nr;
 pigment=paint;gi=light;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
export const geoF=shared+`
varying vec3 wp,N,local;
varying vec4 pigment,gi;
uniform float glass, ghost, swim;
void main(){
 if(pass>.5&&wp.y<floorH-.005)discard;
 vec3 p=wp;
 vec3 d=p-cameraPosition;float dist=length(d);d/=dist;
 vec3 b=normalize(N);if(dot(b,d)>0.)b=-b;
 vec3 ax=abs(b);int k=int(pigment.a+.5);
 vec2 uv=ax.y>.67?p.xz:vec2(ax.x>.68?p.z:p.x,p.y);
 float f=fBm(uv*.372);
 vec3 c=pigment.rgb;
 float gloss=.086,shine=19.,grain=grains(uv*.97);
 vec3 reflected=reflect(d,b);
 float nv=max(0.,dot(-d,b)),fres=pow(1.-nv,4.);
 vec3 env=mix(horizon(reflected),waterFog(reflected),depthMix);
 if(glass>.5){
 float a=(.035+.181*fres)*(.56+f);
 vec3 coat=env*.55+vec3(.019,.061,.073)+.14*f;
 gl_FragColor=vec4(coat,a);return;
 }
 float luma=0.;
 if(k==1||k==10){
 vec2 st=ax.y>.6?uv.yx:uv;
 if(k==10){
 st=mat2(.707,.707,-.707,.707)*uv;
 st.y*=5.6;st.x*=.49;st.x+=floor(st.y)*.37;
 vec2 a=min(fract(st),1.-fract(st));
 float edge=smoothstep(.0,.014,min(a.y,a.x*9.));
 c*=.887+.197*hash(floor(st));c*=.74+.26*edge;st*=vec2(.36,.17);
 }
 float g=fBm(st*vec2(.067,1.07)+.024*f);
 c*=.72+g*.42+.047*cos(st.y*296.+f*26.)*(1.-smoothstep(.4,4.,dist))+.136*grain;
 gloss=.165;shine=47.;
 }else if(k==2||k==15){
 c*=.71+.37*f+.184*grain;
 gloss=k==2?.815:.431;shine=119.;
 if(k==15)c=mix(c,vec3(.13,.53,.43),smoothstep(.52,.68,f)*.81);
 }else if(k==3||k==11){
 if(k==11){
 vec2 st=uv*.823;st.y+=floor(st.x)*.5;
 c*=.85+.23*hash(floor(st));
 vec2 e=min(fract(st),1.-fract(st));c*=.66+.34*smoothstep(.001,.009,min(e.x,e.y));
 }
 c*=.76+.442*f+.054*grain;gloss=.184;shine=92.;
 }else if(k==4){c*=.69+.36*grain+.24*f;}
 else if(k==5){c*=.63+f*.76;gloss=.035;}
 else if(k==6){
 vec3 loc=normalize(local);
 vec2 q=vec2(atan(loc.z,loc.x),asin(loc.y))*.31831;
 float f1=fBm(q)+.35*fBm(q*2.77);
 c=mix(vec3(.035,.083,.176),vec3(.038,.469,.497),smoothstep(.28,.74,f1));
 c=mix(c,vec3(.88,.61,.26),smoothstep(.737,.753,f1));gloss=.57;shine=102.;
 luma=.081+fres*1.24+.28*f1;
 }else if(k>=7&&k<=9){
 gl_FragColor=vec4(haze(c*c*float(k==7?1.72:(k==8?4.:8.)),d,dist),1.);return;
 }else if(k==12)c*=.49+.836*f+.18*grain;
 else if(k==13){c*=1.14;gloss=.44;luma=.063;}
 else if(k==14){
 float j=fract(p.y*2.54);
 float gild=step(abs(j-.178),.017)+step(abs(j-.72),.011)+step(abs(j-.676),.012);
 float mark=step(.57,grain)*step(.36,j)*step(j,.587);
 c=mix(c*(.75+.36*f+.174*grain),vec3(.96,.672,.32),sat(gild+mark*.62)*(1.-ax.y)*.8);gloss=.057;shine=28.;
 }else if(k==16||k==17){
 c*=.778+.49*f;c+=fres*aqua*.748;
 float g=fBm(local.xy*.23+local.z*.092);
 if(k==16)luma=phase*.72+.174+smoothstep(.66,.72,g)*2.7;
 if(k==17)luma=1.1+fres*1.7;
 gloss=.59;
 }
 if(k==18||k==26||k==22){
  vec2 q=uv/vec2(1.7,3.14);
  vec2 line=min(fract(q),1.-fract(q));
  float w=hash(floor(q)+vec2(floor(p.x+p.z-uv.x+.1),.0));
  vec3 blue=mix(vec3(.032,.104,.145),vec3(.16,.393,.537),sat(reflected.y*1.47+.35));
  blue+=vec3(.07,.141,.12)*w*.689;
  blue+=smoothstep(.52,.73,fBm(reflected.xz*vec2(.3,.38)+.026*uv))*.19;
  if(k==22){
    blue=mix(blue*1.04,c*c,.306);
    blue=mix(blue,vec3(.141,.218,.256),1.-smoothstep(.026,.041,min(line.x,line.y*.63)));
    blue*=.682+.34*step(.19,fract(q.y));
  }else blue*=.467+.237*w;
  float warm=step(.666,w+float(k==26)*.547)*(.48+.39*w);
  float cuts=smoothstep(.029,.045,line.x)*smoothstep(.099,.14,line.y);
  float blinds=step(.43,fract(q.x*26.))*.141;
  blue=mix(blue*.144,vec3(1.63,.672,.196)*(1.-blinds),phase*warm*cuts)+blue*(1.-phase)*.856;
  blue+=mix(solar,vec3(.111,.269,.38),phase)*pow(max(0.,dot(reflected,sun)),48.)*.5;
  gl_FragColor=vec4(haze(blue,d,dist),1.);return;
 }else if(k==19){
  vec2 t=vec2(uv.x*3.36,uv.y*2.34);
  c*=.63+.223*cos(t.x*2.*pi)+.234*smoothstep(.0,.114,fract(t.y))+.155*f;
  gloss=.217;shine=65.;
 }else if(k==20||k==21){
  vec2 t=uv*(k==20?vec2(2.83,6.49):vec2(1.31,2.18));
  t.x+=.5*floor(t.y);
  vec2 joint=min(fract(t),1.-fract(t));
  float seam=smoothstep(.008,.032,min(joint.x*1.6,joint.y));
  c*=.787+.186*hash(floor(t))+.144*f+.062*grain;
  c*=mix(1.,k==21?.63+.37*seam:1.302-.302*seam,1.-smoothstep(8.,31.,dist));
  gloss=k==21?.081:.043;shine=56.;
 }else if(k==23){
  float rib=.83+.17*sin(p.y*86.);
  c*=rib;gloss=.061;luma=1.63+1.81*phase;
  c.g+=.127*nv;
 }else if(k==24){
  c*=.68+.394*grain+.17*f;gloss=.07;
 }else if(k==32){
  // False colour hypsometry, with a physical switch for the luminous isobaths.
  float level=clamp((p.y-1.1)*1.17,0.,1.);
  vec3 shelf=mix(vec3(.055,.26,.57),vec3(.08,.83,.76),level);
  shelf=mix(shelf,vec3(1.,.83,.48),smoothstep(.53,1.,level));
  float contour=abs(fract((p.y-1.)*15.)-.5);
  float cut=1.-smoothstep(.031,.061+fwidth(p.y)*12.,contour);
  float gridline=min(abs(fract(uv.x*3.)-.5),abs(fract(uv.y*3.)-.5));
  float survey=max(cut,.22*(1.-smoothstep(.005,.027,gridline)));
  c=mix(shelf,vec3(1.,.97,.62),soundings*survey);
  luma=.73+soundings*survey*1.35;
 }else if(k==33){
  vec3 up=normalize(vec3(.53,.98,-.32));
  vec2 q=p.xz*1.36+p.y*vec2(.47,1.36);
  float fleck=texture2D(noiseTex,q*.18).r;
  float crown=smoothstep(.36,.73,fBm(q*.08));
  c*=.69+.39*crown+.34*smoothstep(.37,.65,fleck)+.24*grain;
  c=mix(c,vec3(.76,.85,.31),.18*smoothstep(.42,.77,fleck)*max(0.,dot(b,up)));
  gloss=.021;luma=.089;
 }else if(k==28){
  float dirt=fBm(p.xz*.025);
  c*=.48+.39*grain+.39*f;
  c=mix(c,vec3(.38,.503,.235)*(.46+.645*f+.54*grain),smoothstep(.29,.66,dirt));
  gloss=.026;
 }else if(k==29){
  c*=.69+.49*grain+.29*f;
  gloss=.045;luma=.17;
 }else if((k==30||k==31)&&ax.y<.1){
  // Service façades have standing seams, residences have deep punched windows.
  vec2 q=uv/vec2(2.94,3.36);
  vec2 g=fract(q);
  float rnd=hash(floor(q));
  if(k==31){
   c*=.86+.102*sin(uv.x*31.)+.079*f;
   if(g.y>.66&&g.y<.86&&g.x>.048)c=vec3(.16,.28,.35);
  }else{
   float panel=step(.15,g.x)*step(g.x,.85)*step(.22,g.y)*step(g.y,.84);
   vec3 pane=vec3(.119,.239,.274)+env*.261+.055*rnd;
   if(phase>.1&&rnd>.56)pane+=phase*vec3(1.26,.57,.11);
   pane*=.63+.37*step(.041,abs(g.x-.5));
   c=mix(c*(.81+.15*f+.09*grain),pane,panel);
   c*=.8+.2*smoothstep(.04,.11,abs(g.y-.94));
  }
  gloss=.097;
 }else if(k==25){
  c*=.52+.48*f+.37*grain;gloss=.025;shine=24.;
 }
 if(k==27){
  // Shelved background stock. Six rows align with the physical timber dividers.
  vec2 spine=vec2(uv.x,(mod(p.y,5.4)-.115)/.35);
  float row=floor(spine.y);
  spine.x=spine.x*(15.+5.*hash(vec2(row,21.)))+row*4.38;
  float rnd=hash(floor(spine));
  vec2 f0=fract(spine);
  float bound=1.-smoothstep(.64+rnd*.3,.67+rnd*.3,f0.y);
  float edge0=smoothstep(.0,.096,min(f0.x,1.-f0.x));
  vec3 tone=mix(vec3(.19,.17,.19),c,.59);
  tone=mix(tone,vec3(.614,.285,.165),step(.67,rnd));
  tone=mix(tone,vec3(.71,.5,.316),step(.86,rnd));
  tone*=.82+.39*hash(floor(spine)+.51);
  float gild=step(abs(f0.y-.127),.019)+step(abs(f0.y-.563),.014)+step(abs(f0.y-.515),.014);
  tone=mix(tone,vec3(.98,.721,.415),gild*(.34+.36*rnd));
  c=mix(vec3(.121,.072,.061),tone,bound*edge0*step(.038,rnd));
  gloss=.042;
 }
 // Diffuse bounce lighting for the deep stacks, with a warmer reading lamp at night.
 vec3 albedo=c*c;
 vec3 amb=gi.rgb*gi.rgb*4.;
 float ao=gi.w;
 amb*=mix(vec3(1.036,1.,1.05),vec3(.235,.261,.529),phase);
 amb*=.32+.785*ao;
 float ct=sat(dot(b,sun));
 if(k==5||k==25||k==29||k==33)ct=abs(dot(b,sun))*.85+.235;
 float sh=ct>0.&&depthMix<.99?softShadow(p+b*.012,ct):0.;
 vec3 sunColor=mix(vec3(3.25,2.015,1.046),vec3(.183,.314,.672),phase);
 if(p.x>35.9&&p.x<134.2&&abs(p.z)<32.14&&p.y>=0.&&p.y<16.25&&portView<.5){
  amb+=mix(vec3(.213,.188,.151),vec3(.127,.088,.067),phase)*(.215+.785*ao);
 }
 if(p.y<3.5&&p.z< -137.8&&p.z>-148.&&abs(p.x+650.)<5.88)amb+=vec3(.28,.19,.14)*(.46+ao);
 if(p.y<4.2&&p.z>375.&&p.z<402.&&abs(p.x+244.)<20.2)amb+=vec3(.085,.15,.174)*(.56+ao);
 vec3 diffuse=amb+sunColor*ct*sh;
 vec3 halfV=normalize(sun-d);
 float ndh=sat(dot(b,halfV));
 float spec=pow(ndh,shine)*gloss*sh*sqrt(shine)*2.;
 vec3 specCol=spec*sunColor*.59;
 float edge=.068+.293*fres+.186*smoothstep(.2,.93,reflected.y);
 if(depthMix>.0){
 float q=fBm(p.xz*.086+.012*tick+p.y*.035);
 float caust=.7*(1.-smoothstep(.004,.117,abs(q-.54)));
 vec3 deep=(.16+.61*amb)*vec3(.316,1.31,1.73)*(.86+caust+.5*b.y)+vec3(.266,.686,.73)*caust+amb*amb*.21;
 diffuse=mix(diffuse,deep,depthMix);
 }
 if(k==16||k==17)diffuse+=vec3(.21,.52,.74)*(.53+.5*b.y);
 vec3 color=albedo*(diffuse+luma)+specCol+env*gloss*ao*edge*mix(vec3(1.),c,k==2?.78:0.);
 if(k==6)color+=aqua*pow(1.-nv,2.67)*.86;
 if(quality>.5&&abs(cameraPosition.y)<6.&&(k==10||k==11||k==3||k==1||k==21)&&pass<.5&&abs(p.y-floorH)<.045&&ax.y>.9){
 vec2 q=gl_FragCoord.xy/pixels;
 vec3 m=texture2D(mirrorTex,vec2(q.x,1.-q.y)+vec2(grain-.5,f-.5)*.013).rgb;
 float coef=(.084+.344*pow(1.-nv,2.71))*(.32+f)*(k==11?.53:k==21?.48:1.);
 color=mix(color,m*vec3(1.,.962,.917),coef);
 }
 if(ghost>.0){color+=aqua*(.21+fres*3.+.16*sin(p.y*83.-tick*2.));}
 gl_FragColor=vec4(haze(color,d,dist),1.);
}`
export const bgV=`varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`
export const bgF=shared+`varying vec3 wp;void main(){
 vec3 d=normalize(wp-cameraPosition);
 vec3 color=sky(d);
 if(depthMix>0.){
 float beam=fBm(vec2(atan(d.x,d.z)*.62+.024*sin(tick*.17+d.y),.007*tick+d.y*.024));
 color=mix(color,waterFog(d)*(.35+1.33*beam),depthMix);
 }
 gl_FragColor=vec4(color,1.);
}`
export const oceanF=shared+`varying vec3 wp;
float sea(vec2 p){
 return .82*n(p*.016+vec2(tick*.0041,0.))+.39*fBm(p*.052-tick*.004)+.13*fBm(p*.16+vec2(tick*.018,-tick*.011));
}
void main(){
 vec3 d=wp-cameraPosition;float t=length(d);d/=t;
 vec2 p=wp.xz*vec2(.66,1.);
 float e=.073+t*.0008;
 vec3 N=normalize(vec3(sea(p-vec2(e,0.))-sea(p+vec2(e,0.)),e*8.,sea(p-vec2(0.,e))-sea(p+vec2(0.,e))));
 vec3 refl=reflect(d,N);
 float spec=max(dot(refl,sun),0.);
 float f=pow(1.-max(0.,dot(-d,N)),4.);
 vec3 a=mix(vec3(.01,.246,.255),vec3(.013,.052,.128),phase);
 a*=.52+.73*fBm(p*.081);
 if(portView>.5){
   float r=length(wp.xz-vec2(-5.,101.));
   float shore=abs(r-9.2)-1.2*fBm(p*.153);
   a+=vec3(.008,.17,.133)*exp(-.22*max(0.,shore));
   float foam=1.-smoothstep(.0,1.8,abs(shore+.42*sin(tick*2.+r)-.5));
   a+=foam*smoothstep(.33,.75,n(p*.33-tick*.016))*.72;
 }
 a+=mix(solar,vec3(.345,.68,1.),phase)*(pow(spec,350.)*15.+pow(spec,28.)*.64);
 a+=horizon(refl)*(.07+.53*f);
 gl_FragColor=vec4(mix(a,horizon(d),smoothstep(36.,251.,t)),1.);
}`
export const postV=`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const bloomF=`
varying vec2 q;
uniform sampler2D src;
uniform vec2 stepUV;
uniform float first;
void main(){
 vec3 a=vec3(0.);
 for(int j=-5;j<=5;j++){
 vec3 c=texture2D(src,q+stepUV*float(j)).rgb;
 if(first>.5)c=clamp(c-.78,0.,6.);
 a+=c*exp(-float(j*j)*.124);
 }
 gl_FragColor=vec4(a*.20,1.);
}`
export const postF=shared+`
varying vec2 q;
uniform sampler2D src,depthTex,bloomTex;
uniform mat4 invPV;
uniform vec3 eye;
uniform float dark,echo;
vec3 pos(vec2 uv){
 vec4 x=invPV*vec4(vec3(uv,texture2D(depthTex,uv).x)*2.-1.,1.);
 return x.xyz/x.w;
}
vec3 film(vec3 x){
 x*=.84;
 return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}
void main(){
 vec3 c=texture2D(src,q).rgb;
 vec3 p=pos(q);vec3 d=p-eye;
 float t=length(d);d/=t;
 vec3 b=normalize(cross(dFdx(p),dFdy(p)));
 float rand=hash(gl_FragCoord.xy);
 float ao=0.;
 if(t<35.&&quality>.5){
 vec2 off=vec2(cos(rand*6.283),sin(rand*6.283));
 for(int i=1;i<=10;i++){
 vec3 v=pos(q+off*float(i)*(.011/max(1.,t))*vec2(pixels.y/pixels.x,1.))-p;
 float l=max(length(v),.00001);
 ao+=max(dot(v,b)/l-.135,0.)*(1.-smoothstep(.036,.598,l));
 off=mat2(-.737,-.675,.675,-.737)*off;
 }
 }
 c*=1.-min(.57,ao*.114);
 float ray=0.;
 float len=min(26.,t);
 bool west=eye.x<-32.,east=eye.x>31.&&portView<.5;
 vec3 a=east?(pavilionMatrix*vec4(eye,1.)).xyz*.5+.5:projected(eye,west);
 vec3 targetP=east?(pavilionMatrix*vec4(eye+d*len,1.)).xyz*.5+.5:projected(eye+d*len,west);
 vec3 s=(targetP-a)/20.;
 if(depthMix<1.&&quality>.5)for(int i=0;i<20;i++){
 vec3 u=a+s*(rand+float(i));
 ray+=step(u.z,east?texture2D(pavilionTex,u.xy).x:west?texture2D(westTex,u.xy).x:texture2D(shadowTex,u.xy).x);
 }
 c+=ray*.05*(.094+.86*pow(max(dot(d,sun),0.),9.))*len*.022*mix(solar,vec3(.29,.53,1.),phase)*(1.-depthMix);
 c+=texture2D(bloomTex,q).rgb*.201;
 if(depthMix>.01){
 vec3 a=eye+vec3(0.,0.,41.);
 float beam=0.;
 for(int i=1;i<=9;i++){
 vec3 pt=a+d*(float(i)+rand)*min(32.,t)/9.;
 vec2 uvw=(pt.xz-pt.y*vec2(.43,-.19))*.019;
 beam+=smoothstep(.494,.72,fBm(uvw+tick*.001));
 }
 c+=vec3(.015,.479,.55)*beam*.009*min(31.,t)*.073*depthMix;
 }
 float circle=length((q-.5)*vec2(pixels.x/pixels.y,1.));
 c+=aqua*echo*exp(-abs(circle-(1.-echo)*.96)*25.)*.49;
 c*=1.12-.94*dot(q-.5,q-.5);
 c=film(c*mix(.823,1.07,phase));
 c=pow(c,vec3(.45454));
 c=c*vec3(1.,.99,1.01)+vec3(.012,.005,.025);
 c+=(rand-.5)*.023;
 gl_FragColor=vec4(c*(1.-dark),1.);
}`
