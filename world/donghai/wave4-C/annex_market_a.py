"""C4 first independent walkable annex. Exact original source IDs in original-rows.json.
Build python annex_market_a.py destination.glb. Spatial layout metres."""
from annex_geometry import *
import annex_geometry as geo
wall=0xdfd9bf;teal=0x557a74;trim=0xb3ac91;metal=0xa3b3ac;steel=0xb8c2b9;wood=0x9d7958;dark=0x414c47;paper=0xd8c19a
def text(key,s,w,h,bg=0xf4e7c8,ink=0x314c48,sub=None):return label_tile(key,s,w,h,bg,ink,sub)
def sign(x,y,z,w,h,key,s,bg=0xf4e7c8,ink=0x314c48,edge=0x5e6e65,sub=None):
 box(x,y,z,w,h,.028,edge,'paint','plain',.008);panel(x,y,z+.015,w-.014,h-.014,text(key,s,w,h,bg,ink,sub))
def plate(x,y,z,w,h,key,s,bg=0xe3d4af,ink=0x4b5444):panel(x,y,z,w,h,text(key,s,w,h,bg,ink))
def foot(x,y,z):box(x,y,z,.092,.072,.091,0x55564d,'paint','steel',.008)
def tub(x,y,z,r,h,c=0x8e927c):
 lathe(x,y,z,[(0,0),(0,r*.85),(.026,r*.91),(h-.047,r),(h-.004,r*1.028),(h+.005,r*1.018),(h+.005,r*.94),(h-.045,r*.94),(.035,r*.79)],c,'plastic','plain',18)
def cup(x,y,z,r=.048,h=.095,c=0xe4dcc0):
 lathe(x,y,z,[(0,0),(.002,r*.7),(.02,r*.78),(h,r),(h+.006,r),(h+.006,r*.88),(h-.009,r*.88),(.008,r*.65)],c,'paint','plain',14)
def package_art(key,s,w,h,c):
 if key in TILES:return key
 ratio=w/h;W=max(160,min(470,int(384*ratio)));H=max(160,round(W/ratio))
 rgb=lambda a:((a>>16)&255,(a>>8)&255,a&255)
 col=rgb(c);im=Image.new('RGBA',(W,H),col+(255,));d=ImageDraw.Draw(im);font=lambda sz:ImageFont.truetype(geo.FONT,max(10,int(sz)),index=2)
 d.rounded_rectangle((6,8,W-6,H-8),radius=15,outline=rgb(tint(c,.67))+(255,),width=4)
 d.rectangle((9,10,W-9,H*.18),fill=(239,229,195,255))
 d.text((W/2,H*.087),'沿海小食',font=font(min(W*.103,H*.094)),fill=(68,93,80,255),anchor='mm')
 d.text((W/2,H*.32),s,font=font(min(W*.88/max(1,len(s)),H*.205)),fill=rgb(tint(c,.28))+(255,),anchor='mm')
 cx,cy=W*.50,H*.65;r=min(W*.30,H*.20)
 # Hand-drawn food pictogram on packet, not a logo or real SKU.
 d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(242,221,174,255),outline=(134,117,80,255),width=3)
 if '水' in s or '茶' in s or '油' in s or '酱' in s:
  d.polygon([(cx,cy-r*.68),(cx+r*.53,cy+r*.18),(cx+r*.27,cy+r*.56),(cx-r*.27,cy+r*.56),(cx-r*.53,cy+r*.18)],fill=(109,157,137,255))
 elif '面' in s or '粉' in s:
  d.ellipse((cx-r*.76,cy-r*.21,cx+r*.76,cy+r*.66),fill=(174,111,69,255))
  for i in range(5):d.arc((cx-r*.61+i*r*.24,cy-r*.48,cx-r*.20+i*r*.24,cy+r*.40),0,190,fill=(246,230,185,255),width=max(2,int(r*.025)))
 else:
  d.rounded_rectangle((cx-r*.59,cy-r*.39,cx+r*.59,cy+r*.39),radius=max(4,int(r*.25)),fill=(182,125,81,255))
  for i in range(3):d.arc((cx-r*.5+i*r*.34,cy-r*.49,cx-r*.06+i*r*.34,cy+r*.22),90,270,fill=(240,217,172,255),width=3)
 d.text((W/2,H*.885),'候选 · 本地风味',font=font(min(W*.085,H*.07)),fill=(68,83,65,255),anchor='mm')
 for j in range(25):
  x=rng.randrange(W);y=rng.choice([rng.randrange(5,13),rng.randrange(max(13,H-13),H)])
  d.line((x,y,x+rng.randrange(1,13),y+1),fill=rgb(tint(c,.7))+(255,),width=1)
 tw=max(96,min(320,round(192*ratio)));th=max(84,min(384,round(tw/ratio)));TILES[key]=im.resize((tw,th),Image.Resampling.BICUBIC);return key
def packet(x,y,z,w,h,d,key,s,c,bg=None,tilt=0):
 with local(x,y,z,tilt):
  art=package_art('pkg_'+key,s,w,h,bg if bg is not None else c)
  # Soft pillow pouch: real bowed front/back, narrow folded edge, heat-sealed crimp.
  def P(u,v,side):
   bow=(.28+.72*max(0,math.sin(pi*u)*math.sin(pi*v)))*d/2
   return ((u-.5)*w*(.93+.07*sin(pi*v)),v*h,side*bow)
  for side in [-1,1]:
   for j in range(3):
    for k in range(3):
     u=k/3;v=j/3;a=(k+1)/3;b=(j+1)/3
     face([P(u,v,side),P(a,v,side),P(a,b,side),P(u,b,side)],0xffffff if side>0 else tint(c,.89),'plastic',art if side>0 else 'paper',[(u,1-v),(a,1-v),(a,1-b),(u,1-b)],outward=(0,0,side))
  for u in [0,1]:
   face([P(u,0,-1),P(u,1,-1),P(u,1,1),P(u,0,1)],tint(c,.83),'plastic','paper')
  for y0 in [.008,h-.008]:
   box(0,y0,0,w*.94,.016,d*.27,tint(c,.87),'plastic','paper',.003)
def bottle(x,y,z,r=.047,h=.21,c=0x719f9a,key='water',s='饮用水',cap=0x668a8c):
 prof=[(0,0),(0,r*.76),(.014,r),(.05*h,r),(h*.14,r*.97),(h*.18,r),(h*.61,r*.98),(h*.65,r),(h*.70,r*.94),(h*.79,r*.72),(h*.86,r*.42),(h*.93,r*.40),(h*.93,0)]
 lathe(x,y,z,prof,c,'plastic','plain',14)
 cyl(x,y+h*.90,z,r*.46,h*.095,cap,'plastic','plain',12)
 # curved wrap follows actual bottle wall; no floating flat placard.
 art=package_art('pkg_'+key,s,r*1.95,h*.43,0xe1e7cb)
 for i in range(10):
  a=pi*.11+i*pi*.078;b=a+pi*.078;R=r*1.007
  face([(x+R*cos(a),y+h*.28,z+R*sin(a)),(x+R*cos(b),y+h*.28,z+R*sin(b)),(x+R*cos(b),y+h*.66,z+R*sin(b)),(x+R*cos(a),y+h*.66,z+R*sin(a))],0xffffff,'plastic',art,[(1-i/10,1),(1-(i+1)/10,1),(1-(i+1)/10,0),(1-i/10,0)],outward=(cos((a+b)/2),0,sin((a+b)/2)))
def sack(x,y,z,w=.39,h=.27,d=.59,key='ricebag',s='海风香米',c=0xcfc8a0):
 with local(x,y,z):
  # folded stitched ends, slightly rounded pillow bag profile.
  box(0,h/2,0,w,h,d,c,'paper','cloth',.045)
  rod((-w*.47,h*.12,d*.48),(w*.47,h*.12,d*.48),.006,0xb1a78a,'paint','cloth',5)
  rod((-w*.45,h*.87,-d*.47),(w*.45,h*.87,-d*.47),.006,0xb1a78a,'paint','cloth',5)
  plate(0,h*.52,d/2+.003,w*.76,h*.61,key,s,0xe7d8ab,0x635e45)
def shelving(w=2.35,h=1.68,d=.54,levels=(.19,.55,.91,1.27,1.59),c=0xa8afa1):
 for xx in [-w/2+.026,w/2-.026]:
  for zz in [-d/2+.026,d/2-.026]:
   box(xx,h/2,zz,.057,h,.057,c,'steel','steel',.008);foot(xx,.037,zz)
 for y in levels:
  box(0,y,-.006,w-.061,.035,d-.07,c,'steel','steel',.007);box(0,y+.016,d/2-.023,w-.06,.04,.037,0xe7e4ce,'paint','plain',.003)
  for j in range(4):
   xx=-w*.34+j*w*.225;panel(xx,y+.019,d/2-.003,w*.166,.035,text('shelf-tag'+str(j),'品类 '+str(j+1),2,.24,0xf1e7ce,0x3f5f55))
 for yy in [.26,.68,1.1,1.52]:
  box(0,yy,-d/2+.02,w-.05,.13,.025,0x91a399,'steel','steel')
def cabinet_shell(x,y,z,w,h,d,c=0x91a096):
 box(x,y+h/2,z,w,h,d,c,'paint','plain',.028)
 box(x,y+h+.022,z,w+.05,.045,d+.05,0xb9b9a6,'steel','steel',.009)
 for xx in [-w*.33,w*.33]:box(x+xx,y+h*.44,z+d*.50+.009,w*.31,h*.65,.021,tint(c,1.04),'wood','wood',.01)
 box(x,y+.06,z,w*.91,.1,d*.9,0x545c54,'paint','plain')
def wirebasket(cx,cy,cz,w,d,h,col=0x628a79):
 with local(cx,cy,cz):
  # actual open grid, tapered base, reinforced rim, not a solid box.
  box(0,.017,0,w*.81,.032,d*.81,col,'plastic','plain',.016)
  for s in [-1,1]:
   box(s*w*.48,h-.012,0,.033,.027,d,col,'plastic','plain',.009);box(0,h-.012,s*d*.48,w,.027,.034,col,'plastic','plain',.009)
   for i in range(8):
    u=i/7-.5;rod((u*w*.82,.033,s*d*.38),(u*w*.94,h-.02,s*d*.46),.009,col,'plastic','plain',5)
   for i in range(6):
    u=i/5-.5;rod((s*w*.39,.033,u*d*.81),(s*w*.46,h-.02,u*d*.94),.009,col,'plastic','plain',5)
   for k in [1,2,3]:
    y=.034+(h-.068)*k/4;a=k/4*.09+.38
    rod((-w*a,y,s*d*a),(w*a,y,s*d*a),.010,col,'plastic','plain',5)
    rod((s*w*a,y,-d*a),(s*w*a,y,d*a),.010,col,'plastic','plain',5)
def steam_ribbons(x,y,z,w=.25,h=.55,n=5):
 # Actual transparent alpha-soft strips, staggered for changing scale/drift.
 for i in range(n):
  a=x+(i-(n-1)/2)*w/max(n,1);b=z+rng.uniform(-.055,.055);dx=.045*sin(i*2.1)
  for k in range(3):
   y1=y+h*k/3;y2=y+h*(k+1)/3;p=.03+.045*(1-k/4)
   face([(a-p+dx*k,y1,b),(a+p+dx*k,y1,b),(a+.065+dx*(k+1),y2,b+.018),(a-.065+dx*(k+1),y2,b+.018)],0xffffff,'vapor','vapor',[(0,1),(1,1),(1,0),(0,0)])
# scene architecture (all visible candidate street, no closed back-facing cut)
with part('W4C_A_RetailShell'):
 box(0,-.015,0,16,.11,16,0x9d9c8b,'paint','tile')
 box(0,.087,-1.71,11.5,.15,8.96,0xc8c4ae,'paint','tile')
 # Individually laid porcelain slabs, grout seams visible, mild variation.
 for i in range(18):
  for j in range(14):
   xx=-5.35+i*.63;zz=-5.97+j*.61
   if xx>5.56 or zz>2.68:continue
   box(xx,.168,zz,.619,.014,.598,tint(0xe4ddc5,rng.uniform(.91,1.05)),'paint','tile')
 for i in range(28):
  xx=-7.56+i*.56
  for j in range(5):
   zz=3.03+j*.553;box(xx,.057,zz,.548,.07,.545,tint(0xbab29c,rng.uniform(.90,1.08)),'paint','tile')
 for i in range(27):box(-7.53+i*.56,.052,5.84,.549,.115,.19,0xb5b1a2,'paint','tile',.018)
 box(0,.128,2.83,2.15,.037,.47,0xb3b0a2,'steel','steel',.008)
 # Thin believable walls, interior skirting and lintel.
 for x in [-5.78,5.78]:
  box(x,1.56,-1.76,.18,2.84,9.1,wall,'paint','tile',.018)
  box(x-(.115 if x>0 else -.115),.29,-1.76,.056,.24,9.0,0x8f9984,'paint','tile')
 box(0,1.56,-6.3,11.72,2.84,.18,wall,'paint','tile')
 for k in range(31):
  x=-5.63+k*.375
  for j in range(3):box(x,.40+j*.278,-6.197,.365,.267,.027,tint(0xc5c9ae,rng.uniform(.94,1.03)),'paint','tile')
 for x,w,tag,txt in [(-3.65,2.24,'dryback','粮油副食'),(-.36,2.35,'weighback','散称 · 装袋'),(3.45,2.39,'checkoutback','收银 · 热食')]:
  sign(x,2.23,-6.175,w,.37,tag,txt,0xdad9bf,0x547468,0x879988)

 box(0,3.04,-1.76,11.92,.29,9.25,0x9c9a86,'paint','tile',.018)
 box(0,3.19,2.90,12.02,.23,.55,0x617c72,'paint','plain',.018)
 for x in [-5.72,-3.15,-1.10,1.10,3.15,5.72]:
  box(x,1.33,2.85,.10,2.44,.21,0x607369,'steel','steel',.008)
 for a in [-3.36,3.36]:
  box(a,.44,2.85,4.46,.54,.20,0x75938a,'paint','tile',.01)
  box(a,2.56,2.85,4.46,.2,.19,0x8b9e92,'steel','steel',.007)
  for x in [a-1.11,a+1.11]:box(x,1.47,2.87,.054,1.77,.13,0xa0b1a4,'steel','steel',.007)
 box(0,2.69,2.85,2.27,.28,.30,0x81998d,'steel','steel',.014)
 # exterior cream sign band, blue-white canvas overhang with defined seams.
 sign(0,3.08,3.24,5.65,.47,'store-main','临海便民小店',0xeee9d5,0x416963,0x70877a,'早晚便利 · 小食')
 for x in [-5.55,-2.78,2.78,5.55]:
  rod((x,2.91,2.79),(x,2.61,3.56),.027,0x758d83,'steel','steel',8)
 for j in range(18):
  a=-5.64+j*.626;b=a+.627
  face([(a,2.95,2.87),(b,2.95,2.87),(b,2.65,3.58),(a,2.65,3.58)],0x71939a if j%2 else 0xe2dbc4,'paint','cloth')
  face([(a,2.65,3.58),(b,2.65,3.58),(b,2.53,3.61),(a,2.53,3.61)],0x63848c if j%2 else 0xd5cdb5,'paint','cloth')
 for x in [-5.45,5.45]:rod((x,2.58,3.58),(x,2.31,2.87),.018,0x9da599,'steel','steel')
 # Interior light strips and vents physically modeled.
 for x in [-3.9,-1.4,1.3,3.9]:
  for z in [-4.3,-.35]:
   box(x,2.89,z,.19,.055,2.42,0x7c8980,'steel','steel',.015)
   box(x,2.849,z,.145,.023,2.35,0xf8f3da,'glow','plain',.008)
 for z in [-4.3,.2]:
  box(0,2.88,z,.37,.03,.37,0x9ca499,'steel','steel',.012)
  for j in range(8):box(0,2.86,z-.135+j*.038,.295,.018,.012,0x53665e,'paint')
with part('W4C_A_FixedGlazing'):
 for cx in [-4.42,-2.22,2.22,4.42]:box(cx,1.55,2.87,2.12,1.71,.018,0xc4dcdc,'glass','plain')
# 0016 automatic glass doors and sensor. Geometry separate moving leaves.
with part('W4C_A_DoorFrame',id='wg2a-0016'):
 for x in [-.985,.985]:box(x,1.20,2.86,.078,2.13,.23,0x9daea5,'steel','steel',.008)
 box(0,2.28,2.86,2.08,.15,.23,0x8eaaa0,'steel','steel',.018)
 box(0,2.19,3.01,.29,.075,.071,0x4d645d,'paint','plain',.016)
 box(0,2.147,3.045,.16,.029,.011,0x394d4d,'plastic','plain')
 sign(0,2.415,3.00,.83,.19,'welcome','欢迎光临',0xe5e0c5,0x416663)
 for x in [-.93,.93]:box(x,.16,2.86,.062,.04,.18,0x6c8b80,'steel','steel')
for side in [-1,1]:
 name='W4C_A_DoorLeft' if side<0 else 'W4C_A_DoorRight';x=side*.465
 with part(name,pivot=(x,0,2.938),id='wg2a-0016',kind='auto-slide'):
  box(x,1.21,2.938,.876,1.99,.023,0xc2dcdc,'glass','plain')
  for u in [-.449,.449]:box(x+u,1.207,2.938,.052,2.064,.074,0xa3b3aa,'steel','steel',.006)
  for y in [.197,2.22]:box(x,y,2.938,.93,.064,.074,0xa3b3aa,'steel','steel',.006)
  box(x-side*.301,1.07,2.994,.071,.17,.033,0x819589,'steel','steel',.012)
  panel(x,1.63,2.953,.33,.12,text('auto-glass','感应门',3,1,0xc6d9cb,0x4b6962))
# 0029 glass-door hours and a paper recruitment notice, tape and curled corner.
with part('W4C_A_HoursNotice',id='wg2a-0029'):
 panel(2.04,1.77,2.885,.77,.18,text('hours','营业 6:30–22:30',4.2,1,0xdce5d5,0x416b60))
 box(2.39,1.365,2.889,.31,.437,.008,0xe6d9bb,'paper','paper')
 panel(2.39,1.365,2.895,.291,.412,text('recruit','招夜班店员\n候选告示\n到店详谈',.72,1,0xeadbb8,0x4d5142))
 for x in [2.245,2.535]:
  for y in [1.167,1.565]:box(x,y,2.899,.047,.022,.004,0xb9be9d,'paper','plain')
# 0030 takeout station mounted outside west window, physical bags/receipts, marked parking.
with part('W4C_A_Takeout',id='wg2a-0030'):
 box(-4.55,.93,3.14,1.61,.11,.43,0x88958a,'steel','steel',.016)
 for x in [-5.19,-3.92]:rod((x,.78,2.91),(x,.92,3.29),.025,0x75887a,'steel','steel')
 sign(-4.56,1.89,2.97,1.21,.29,'pickup','外卖取餐口',0xf0dfb3,0x5a695b)
 for i,x in enumerate([-5.07,-4.66,-4.23,-3.87]):
  h=.26+.045*(i%2);box(x,1.00+h*.5,3.14,.275,h,.197,0xc5ac79,'paper','paper',.018)
  # folded gussets + doubled top seam + handles + receipt
  for s in [-1,1]:face([(x+s*.124,1.02,3.244),(x+s*.106,1.0+h*.95,3.244),(x+s*.138,1.0+h*.95,3.244)],0xa98c60,'paper','paper')
  box(x,1.0+h-.016,3.14,.275,.032,.203,0xb69a6d,'paper','paper',.006)
  for s in [-1,1]:
   a=(x-.062,1+h,3.14+s*.044);b=(x-.049,1+h+.061,3.14+s*.044);c=(x+.048,1+h+.071,3.14+s*.044);d=(x+.062,1+h,3.14+s*.044)
   rod(a,b,.004,0x8f7851,'paper','paper',5);rod(b,c,.004,0x8f7851,'paper','paper',5);rod(c,d,.004,0x8f7851,'paper','paper',5)
  panel(x,1.10+h*.17,3.242,.068,.109,text('order'+str(i),str(27+i),.65,1,0xf5e7c9,0x655f4b))
 # rider parking border with stencils, no real platform logos
 for x in [-5.45,-3.62]:box(x,.102,4.64,.027,.005,1.55,0xc6a75b,'paint','tile')
 for z in [3.87,5.42]:box(-4.535,.103,z,1.83,.005,.026,0xc6a75b,'paint','tile')
# 0017 shelf + separately movable specific food packet.
with local(-4.86,.177,-.04,pi/2):
 with part('W4C_A_FoodShelf',id='wg2a-0017'):
  shelving(w=2.40)
  colors=[0xc08854,0x779989,0xa86b53,0xb5a46d]
  names=['海苔面','鲜汤面','米粉','蔬菜饭团']
  for k,y in enumerate([.21,.57,.93,1.29]):
   for j in range(8):
    if k==2 and j==4:continue
    u=-.99+j*.282
    if k==3:
     for q in [0,1]:bottle(u,y,-.02+q*.135,r=.043,h=.213,c=tint(0x9ebbac,rng.uniform(.94,1.03)),key='shelfwater',s='饮用水')
    else:
     for q in range(2):packet(u,y,.11-q*.19,.196,.243 if k!=1 else .188,.11,'food'+str((j+k)%4),names[(j+k)%4],colors[(j+k)%4],tilt=.07 if q else 0)
 with part('W4C_A_FoodPick',pivot=(.13,.96,.16),id='wg2a-0017',kind='fixed-grip'):
  packet(.13,.96,.16,.20,.245,.11,'food_pick','鲜汤面',0xbcad73)
# 0027 independent island shelf of small snacks and bread, actual reversible sample.
with local(-.92,.177,-.82,pi/2):
 with part('W4C_A_PacketShelf',id='wg2a-0027'):
  shelving(w=2.40,h=1.46,d=.68,levels=(.18,.50,.82,1.14,1.43),c=0x9fae9d)
  cols=[0xc7aa6c,0x729a81,0xa87359,0x99a97a]
  sn=['甜面包','海苔味','小鱼干味','谷物脆片']
  for level,y in enumerate([.20,.52,.84,1.16]):
   for j in range(7):
    if level==1 and j==4:continue
    xx=-.94+j*.298;packet(xx,y,.18,.20,.21 if level!=0 else .245,.13,'snack'+str((j+level)%4),sn[(j+level)%4],cols[(j+level)%4],tilt=.09 if j%3==1 else 0)
    if level<3:packet(xx,y,-.105,.20,.20,.14,'snack'+str((j+level+1)%4),sn[(j+level+1)%4],cols[(j+level+1)%4])
   if level==3:
    for j in range(8):bottle(-.99+j*.279,y,-.12,.035,.18,0x8ca6a1,'water-small','清水')
 with part('W4C_A_BreadPick',pivot=(.252,.52,.195),id='wg2a-0027',kind='fixed-grip'):
  packet(.252,.52,.195,.208,.202,.131,'bread_pick','甜面包',0xcfbb87)
# 0026 clearly distinguish separate hanging promotion and shelf strips.
with part('W4C_A_Promotion',id='wg2a-0026'):
 box(.60,.64,1.18,.047,1.03,.047,0x819485,'steel','steel',.007)
 box(.6,.19,1.18,.40,.042,.31,0x8c9c8a,'steel','steel',.008)
 sign(.60,1.194,1.205,.48,.31,'promo','第二件半价\n今日特惠',0xf0d16f,0x755f36,0xbb9d54)
# 0020 cooler main housing and bottles. Local width along world z, front -X.
with local(4.83,.177,-.25,-pi/2):
 with part('W4C_A_DrinkFridge',id='wg2a-0020'):
  box(0,1.03,-.34,2.10,2.06,.12,0x929f98,'paint','steel',.025)
  for x in [-1.03,1.03]:box(x,1.02,.035,.088,2.06,.79,0xa6b0a2,'steel','steel',.018)
  box(0,.12,.035,2.08,.24,.79,0x798c81,'steel','steel',.022);box(0,2.03,.04,2.08,.15,.79,0x9daca1,'steel','steel',.017)
  for y in [.30,.68,1.06,1.44,1.82]:
   box(0,y,0,1.99,.042,.70,0xc4caba,'steel','steel',.007)
   for j in range(9):
    xx=-.87+j*.217
    for q in range(2):
     col=[0x88b6a3,0xbfa85d,0x9bb4ac,0xa89168][(j+q)%4]
     bottle(xx,y+.024,.16-q*.24,r=.058 if j%3==0 else .046,h=.278 if j%3==0 else .245,c=col,key='drink'+str((j+q)%4),s=['清水','茉莉茶','苏打水','果味汽水'][(j+q)%4],cap=tint(col,.72))
   panel(0,y+.024,.356,1.76,.037,text('coldprice','冷藏饮品 · 候选价格',8,.2,0xf0ead6,0x53786f))
  box(0,1.92,.10,1.96,.037,.39,0xf4f3df,'glow','plain',.006)
  sign(0,2.1,.42,1.85,.159,'fridge_top','冷藏饮品',0xdde6d4,0x567d70)
 for side in [-1,1]:
  pivot=(side*1.008,.22,.399);x=side*.51
  name='W4C_A_FridgeLeft' if side<0 else 'W4C_A_FridgeRight'
  with part(name,pivot=pivot,id='wg2a-0020',kind='hinged-door'):
   # alpha glass; bead geometry only on door skin, not floating sprites.
   box(x,1.117,.404,.932,1.68,.026,0xccdddd,'glass','plain')
   for s in [-1,1]:box(x+s*.479,1.116,.412,.045,1.76,.064,0x80968d,'steel','steel',.006)
   for y in [.242,1.994]:box(x,y,.412,.994,.055,.064,0x8b9c94,'steel','steel',.008)
   box(x-side*.39,1.14,.465,.063,.39,.065,0x5e7268,'steel','steel',.012)
   for j in range(16):
    xx=x+rng.uniform(-.405,.405);yy=rng.uniform(.35,1.88);q=rng.uniform(.003,.007)
    sphere(xx,yy,.421,q,q*1.6,.0025,0xd2e0d8,'glass','plain',7,4)
 with part('W4C_A_FridgeFog',pivot=(0,.65,.51),id='wg2a-0020',kind='brief-fog'):
  steam_ribbons(0,.45,.53,.74,.58,7)
# 0078 grain/oil shelving separate from packaged food.
with local(-4.86,.177,-3.52,pi/2):
 with part('W4C_A_GrainShelf',id='wg2a-0078'):
  shelving(w=2.43,levels=(.19,.61,1.01,1.40,1.66))
  for j in range(5):
   x=-.95+j*.47;sack(x,.215,.025,.39,.24,.43,'sack-rice','香米')
   for q in range(2):
    bottle(x+q*.14-.07,.635,.115,.061,.309,0xc6a75d,'oil','食用油',0x7e8060)
    bottle(x+q*.14-.07,1.034,.11,.044,.245,0x7d6450,'sauce','鲜酱油',0x87584a)
   packet(x,1.425,.08,.30,.225,.14,'salt','细盐',0xb6c6b8)
# 0116 true open bulk rice tubs and bagged noodles.
with part('W4C_A_RiceTubs',id='wg2a-0116'):
 for i,x in enumerate([-4.29,-3.57,-2.84]):
  tub(x,.184,-5.48,.30,.77,0x929a89 if i<2 else 0x9b9b75)
  for k in range(30):
   a=k*tau/30;b=(k+1)*tau/30;r=.283
   face([(x,.92,-5.48),(x+r*cos(a),.92,-5.48+r*sin(a)),(x+r*cos(b),.92,-5.48+r*sin(b))],0xf0e4c4 if i<2 else 0xd2bc83,'paint','rice',[(.5,.5),(.5+.5*cos(a),.5+.5*sin(a)),(.5+.5*cos(b),.5+.5*sin(b))],outward=(0,1,0))
  for k in range(145):
   a=k*2.399;rr=.271*math.sqrt((k+.35)/145);xx=x+rr*cos(a);zz=-5.48+rr*sin(a)
   with local(xx,.922+rng.uniform(0,.004),zz,rng.uniform(0,pi)):
    box(0,.004,0,.027,.009,.010,tint(0xece1bf if i<2 else 0xc6b282,rng.uniform(.89,1.06)),'paint','rice',.002)

  sign(x,.59,-5.168,.34,.225,'rice-tub'+str(i),['散装香米\n候选4.8元/斤','圆粒米\n候选4元/斤','杂粮\n候选6元/斤'][i],0xe5ddbd,0x5e6958)
  # real scoop hollow bowl and handle
  with local(x+.11,.927,-5.49,.6):
   lathe(0,0,0,[(0,.034),(.036,.076),(.046,.079),(.046,.070),(.006,.023)],0xb9baa1,'steel','steel',14)
   box(.12,.039,0,.17,.021,.036,0x9a9c82,'steel','steel',.008)
 for x in [-4.72,-4.3]:
  sack(x,.19,-5.98,.32,.27,.52,'rice-floor','米粮')
 for j in range(12):box(-4.75+rng.random()*2,.187,-5.13+rng.random()*.13,.018,.006,.008,0xe6d9ae,'paint','rice')
# 0073 weighing counter, real dry produce containers and scale.
with part('W4C_A_WeighCounter',id='wg2a-0073'):
 cabinet_shell(-1.33,.177,-5.29,1.72,.79,.80,0x9d9172)
 box(-1.49,1.016,-5.05,.43,.09,.36,0x687e71,'plastic','steel',.012);box(-1.49,1.076,-5.05,.39,.024,.33,0xc4c6b0,'steel','steel',.012)
 panel(-1.49,1.022,-4.861,.22,.045,text('scale-read','0.000 kg',4,1,0x304e46,0xb9dec0))
 box(-1.83,1.026,-5.03,.207,.056,.142,0x657b6d,'plastic','plain',.012)
 for i in range(4):
  for j in range(3):box(-1.907+i*.047,1.058,-5.074+j*.042,.032,.012,.027,0xb4bc9f,'plastic','plain',.003)
 for j,x in enumerate([-1.89,-1.29,-.72]):
  with local(x,.99,-5.48):
   tub(0,0,0,.177,.145,0xc29f69)
   for k in range(28):
    t=j*1.1+k*2.399;rr=.125*math.sqrt((k+.3)/28);c=[0xb7a16b,0x806d4f,0xc19c6f][j]
    sphere(rr*cos(t),.147+rng.uniform(0,.012),rr*sin(t),.019,.012,.012,c,'paint','rice',7,4)
 for i in range(7):box(-.72,1.005+i*.009,-4.98,.21,.009,.20,0xd7c19b,'paper','paper')
 sign(-1.25,.57,-4.878,.76,.21,'weigh','散装称重 · 候选',0xe2d6b1,0x6b6b52)
# 0075 separate packing worktop, twine spool, tied parcel and carton under.
with part('W4C_A_Packing',id='wg2a-0075'):
 cabinet_shell(.50,.177,-5.31,1.48,.79,.76,0x9f8767)
 for j in range(8):box(.14,.994+j*.009,-5.12,.32,.009,.22,0xd7bf98,'paper','paper')
 lathe(.60,1.0,-5.12,[(0,0),(0,.095),(.025,.095),(.027,.072),(.143,.072),(.146,.095),(.169,.095),(.169,0)],0xa9946a,'paper','cloth',18)
 for k in range(8):
  y=1.031+k*.014;rod((.54,y,-5.10),(.66,y,-5.10),.004,0x887d58,'paper','cloth',6)
 box(.93,1.08,-5.23,.38,.168,.29,0xc4ae82,'paper','paper',.018)
 for a,b in [((.74,1.167,-5.23),(1.12,1.167,-5.23)),((.93,1.167,-5.38),(.93,1.167,-5.08)),((.74,1.167,-5.23),(.74,.999,-5.23)),((1.12,1.167,-5.23),(1.12,.999,-5.23))]:rod(a,b,.006,0x998760,'paper','cloth',6)
 rod((.93,1.174,-5.23),(.98,1.205,-5.21),.006,0x948060,'paper','cloth');rod((.98,1.205,-5.21),(.946,1.17,-5.23),.006,0x948060,'paper','cloth')
 box(.48,.43,-5.12,.50,.43,.48,0xac9571,'paper','paper',.022)
# checkout counter, 0019 actual register & scan printer.
with part('W4C_A_Checkout',id='wg2a-0019'):
 cabinet_shell(3.47,.177,-5.1,2.86,.82,1.0,0x879e91)
 sign(3.48,.58,-4.58,.78,.23,'cashfront','收银台',0xe4e2c9,0x55766a)
 box(3.56,1.10,-4.96,.37,.18,.33,0x566e64,'plastic','plain',.025)
 with local(3.55,1.31,-4.98):
  box(0,0,0,.362,.234,.058,0x4b5e56,'plastic','plain',.016);panel(0,0,.031,.33,.201,text('register-screen','欢迎光临\n候选扫码',1.5,1,0x415952,0xd9e2c5))
 box(3.65,1.091,-4.74,.28,.036,.16,0x626f60,'plastic','plain',.01)
 for i in range(5):
  for j in range(3):box(3.545+i*.053,1.116,-4.793+j*.049,.038,.014,.035,0xbfc3ad,'plastic','plain',.005)
 box(3.17,1.19,-4.96,.132,.286,.128,0x65786b,'plastic','plain',.018)
 box(3.17,1.292,-4.885,.090,.054,.019,0x41574b,'plastic','plain',.008)
 box(4.02,1.10,-4.91,.33,.181,.28,0xb6b7a2,'plastic','plain',.014)
 box(4.02,1.197,-4.85,.228,.024,.069,0x59675e,'paint','plain')
 box(4.39,1.018,-4.88,.29,.05,.22,0x8a9a83,'plastic','plain',.012)
 box(3.38,1.16,-5.99,2.45,.1,.38,0x9ba58e,'steel','steel',.014)
 for x in [2.24,4.52]:box(x,1.48,-5.99,.060,.73,.38,0x8a9d8c,'steel','steel',.007)
 for y in [1.39,1.76]:
  box(3.38,y,-5.99,2.39,.045,.38,0xb8bcaa,'steel','steel',.007)
  for j in range(10):packet(2.30+j*.223,y+.027,-5.87,.161,.23,.10,'mints'+str(j%3),['薄荷糖','口香糖','小零食'][j%3],[0x859f8b,0xbfad79,0xb98c6e][j%3])

 for j in range(6):cyl(4.28+(j%3)*.08,1.047,-4.94+(j//3)*.08,.026,.005,0xb2a27b,'steel','steel',12)
with part('W4C_A_ScannerLight',pivot=(3.17,1.29,-4.88),id='wg2a-0019',kind='receipt-glow'):
 box(3.17,1.29,-4.87,.067,.018,.015,0x91ef9e,'glow','plain')
with part('W4C_A_Receipt',pivot=(4.02,1.208,-4.813),id='wg2a-0019',kind='receipt-extension'):
 face([(3.924,1.209,-4.812),(4.115,1.209,-4.812),(4.115,1.209,-4.60),(3.924,1.209,-4.60)],0xffffff,'paper',text('receipt','候选小票\n模拟扫码\n不付款',.9,1.1,0xefe2c7,0x5a6557))
# 0018 oden actual stainless partition pan (beside checkout register).
with part('W4C_A_Oden',id='wg2a-0018'):
 box(2.43,1.09,-4.91,.72,.16,.47,0xa3aca3,'steel','steel',.018)
 box(2.43,1.18,-4.91,.655,.024,.405,0xb4a074,'liquid','plain',.007)
 for j in [-1,0,1]:box(2.43+j*.219,1.214,-4.91,.018,.086,.404,0xd2d4bd,'steel','steel',.006)
 for z in [-5.12,-4.91,-4.70]:box(2.43,1.214,z,.66,.083,.018,0xcbcebe,'steel','steel',.006)
 for i in range(3):
  for j in range(2):
   x=2.22+i*.218;z=-5.021+j*.217
   for k in range(3):
    xx=x+rng.uniform(-.065,.065);zz=z+rng.uniform(-.055,.055)
    if i==0:box(xx,1.235,zz,.071,.071,.071,0xdcc89d,'paint','plain',.018)
    elif i==1:sphere(xx,1.24,zz,.041,.039,.039,0xd0b47f,'paint','plain',9,5)
    else:sphere(xx,1.239,zz,.043,.052,.040,0xe5d4a9,'paint','plain',10,5)
    rod((xx-.008,1.19,zz),(xx+.018,1.363+rng.random()*.038,zz+.019),.003,0xc6a06d,'wood','wood',5)
 for i in range(21):
  x=2.13+rng.random()*.57;z=-5.09+rng.random()*.34
  face([(x,1.193,z),(x+.014,1.193,z),(x+.01,1.193,z+.011)],0xd5b685,'liquid','plain')
 cup(2.02,1.02,-4.72,.061,.11,0xe0ddc4)
 for j in range(8):rod((2.0+rng.uniform(-.025,.025),1.07,-4.72),(2.0+rng.uniform(-.03,.03),1.26,-4.72+rng.uniform(-.025,.025)),.003,0xb69c65,'wood','wood',5)
with part('W4C_A_OdenSteam',pivot=(2.43,1.24,-4.91),id='wg2a-0018',kind='thermal-steam'):
 steam_ribbons(2.43,1.23,-4.91,.54,.48,6)
# 0117 jars and a separate scale/paper stack, six actual jar contents.
with part('W4C_A_CandyJars',id='wg2a-0117'):
 # raised portion behind checkout far-right, front facing z.
 box(4.60,1.05,-5.34,.83,.07,.42,0xa5a18b,'wood','wood',.014)
 candy=[0xc18867,0xa8b678,0xd2b677,0xa68d73,0xc59684,0x91aa99]
 for j in range(6):
  x=4.25+(j%3)*.285;z=-5.22-(j//3)*.23;y=1.09+.05*(j//3)
  lathe(x,y,z,[(0,0),(0,.083),(.025,.096),(.219,.096),(.236,.079),(.236,.073),(.212,.072),(.038,.072)],0xd0ded1,'glass','plain',14)
  cyl(x,y+.236,z,.087,.035,0x8d9b84,'plastic','plain',14)
  for i in range(12):
   t=i*2.399;rr=.062*math.sqrt((i+.5)/12)
   sphere(x+rr*cos(t),y+.035+(i//5)*.055,z+rr*sin(t),.022,.017,.019,candy[j],'paint','plain',7,4)
  panel(x,y+.14,z+.097,.116,.064,text('candy'+str(j),['硬糖','软糖','瓜子','花生','果味糖','薄荷糖'][j],2,1,0xe9ddb5,0x6b6b57))
 box(4.44,1.045,-4.69,.263,.059,.195,0x6e8276,'plastic','plain',.01)
 box(4.44,1.083,-4.69,.235,.021,.170,0xc2c5af,'steel','steel',.009)
 for j in range(5):box(4.78,1.028+j*.008,-4.7,.126,.008,.145,0xd6c09c,'paper','paper')

# 0079 real glass divided small goods cabinet.
with part('W4C_A_Trinkets',id='wg2a-0079'):
 cabinet_shell(3.57,.177,1.84,1.83,.54,.66,0x9b9480)
 for x in [2.67,4.47]:box(x,.96,1.84,.05,.45,.65,0x91a298,'steel','steel',.008)
 for y in [.773,1.184]:
  for z in [1.53,2.15]:box(3.57,y,z,1.83,.043,.045,0x8b9c90,'steel','steel',.007)
 for x in [2.67,4.47]:box(x,.98,1.84,.017,.40,.62,0xd3e0d7,'glass','plain')
 box(3.57,1.184,1.84,1.79,.019,.62,0xd2ddd4,'glass','plain')
 box(3.57,.98,1.52,1.79,.40,.018,0xd3e1d8,'glass','plain')
 for i in range(5):
  x=2.84+i*.366
  box(x,.795,1.84,.336,.044,.47,0xd0c5a6,'paper','paper',.006)
  box(x-.169,.857,1.84,.018,.112,.47,0xabaf9b,'wood','wood')
  if i==0:
   for j in range(9):cyl(x+(j%3-1)*.08,.83,1.69+(j//3)*.12,.032,.009,[0xb48d77,0x849b8d,0xd1b899][j%3],'plastic','plain',12)
  elif i==1:
   for j in range(6):
    cx=x+(j%2-.5)*.138;cz=1.69+(j//2)*.14
    lathe(cx,.835,cz,[(0,.055),(.014,.066),(.027,.055),(.011,.042),(0,.055)],0x7d8980,'plastic','plain',12)
  elif i==2:
   for j in range(5):lathe(x+(j%2-.5)*.095,.833,1.70+(j//2)*.12,[(0,0),(0,.037),(.016,.037),(.016,.027),(.062,.028),(.062,.042),(.075,.042),(.075,0)],0xa89b75 if j%2 else 0xb38b7a,'paint','cloth',12)
  elif i==3:
   for j in range(5):sphere(x+(j%2-.5)*.14,.852,1.71+(j//2)*.12,.042,.034,.029,0xbfa17a if j%2 else 0x779a9b,'plastic','plain',9,5)
  else:
   for j in range(7):packet(x+(j%2-.5)*.10,.829,1.67+(j//2)*.10,.073,.046,.048,'retail-candy','糖',0xcbad7c if j%2 else 0x8da690)
 # rear upright small mirror and shallow tray
 box(4.26,1.31,2.03,.24,.23,.047,0x879b88,'steel','steel',.009);panel(4.26,1.31,2.054,.21,.20,'plain',0xbecfc6,'steel')
# 0126 nested shopping baskets and individually lifted top basket.
with part('W4C_A_BasketStack',id='wg2a-0126'):
 for j in range(4):wirebasket(-2.73+.011*(j%2),.18+j*.07,1.82,.63,.43,.25,0x719589 if j%2 else 0x608b80)
with part('W4C_A_BasketLift',pivot=(-2.73,.46,1.82),id='wg2a-0126',kind='fixed-grip'):
 wirebasket(-2.73,.46,1.82,.63,.43,.25,0x76988d)
 for s in [-1,1]:
  a=(-2.73+s*.282,.68,1.82);b=(-2.73+s*.245,.87,1.82);rod(a,b,.014,0x526e65,'plastic','plain');rod(b,(-2.73,.91,1.82),.014,0x526e65,'plastic','plain')
 panel(-2.73,.57,2.027,.096,.061,text('basket-id','篮 04',1.6,1,0xdfd9b5,0x5a7466))
 face([(-2.86,.495,1.72),(-2.74,.495,1.72),(-2.74,.495,1.83),(-2.86,.495,1.83)],0xdfd5b8,'paper','paper')
with part('W4C_A_BasketNet',id='wg2a-0126'):
 for j in range(7):
  xx=-3.23+j*.053
  rod((xx,.74,2.24),(xx+.038,.48,2.18),.004,0x7c9b89,'paper','cloth',4)
  rod((xx,.48,2.18),(-3.08,.33,2.16),.004,0x7c9b89,'paper','cloth',4)
 for y in [.45,.53,.61,.69]:rod((-3.22,y,2.19),(-2.90,y,2.19),.004,0x8ba391,'paper','cloth',4)
 rod((-3.21,.75,2.24),(-3.18,.6,2.30),.009,0xa0ad93,'steel','steel',6)
# 0077 horizontal chest freezer outside. Distinct sliding lid and short fog.
with part('W4C_A_Chest',id='wg2a-0077'):
 box(4.46,.53,3.64,1.33,.78,.67,0xe4e4cc,'paint','plain',.027)
 for x in [3.81,5.11]:box(x,.87,3.64,.052,.18,.69,0x81a296,'steel','steel',.009)
 for z in [3.29,3.99]:box(4.46,.87,z,1.32,.16,.052,0x81a296,'steel','steel',.009)
 box(4.46,.786,3.64,1.25,.11,.60,0x879d91,'paint','plain')
 for j in range(5):
  x=3.96+j*.244
  for q in range(3):
   packet(x,.846,3.42+q*.18,.183,.083,.14,'ice'+str(j%3),['冰棍','果味冰','奶冰'][j%3],0xb6c6b3 if j%2 else 0xd8b987)
 for j in range(7):box(4.76+j*.037,.47,3.98,.021,.17,.021,0x778d81,'paint','plain')
 sign(4.46,.55,4.005,.79,.23,'cold-chest','冷饮 · 候选',0xe1e5cc,0x698a79)
with part('W4C_A_ChestFixedLid',id='wg2a-0077'):
 box(4.775,.942,3.64,.625,.024,.612,0xd7e3d6,'glass','plain')
 for x in [4.466,5.085]:box(x,.945,3.64,.044,.043,.638,0x8ba599,'steel','steel',.009)
 for z in [3.318,3.961]:box(4.775,.945,z,.64,.043,.045,0x8ba599,'steel','steel',.009)
with part('W4C_A_ChestLid',pivot=(4.145,.983,3.64),id='wg2a-0077',kind='sliding-door'):
 box(4.145,.982,3.64,.625,.025,.612,0xd7e3d6,'glass','plain')
 for x in [3.835,4.455]:box(x,.985,3.64,.044,.043,.638,0x8ba599,'steel','steel',.009)
 for z in [3.318,3.961]:box(4.145,.985,z,.64,.043,.045,0x8ba599,'steel','steel',.009)
 box(4.145,1.019,3.97,.22,.049,.075,0x67897f,'steel','steel',.012)
with part('W4C_A_ChestSide',id='wg2a-0077'):
 box(5.42,.38,3.57,.30,.044,.30,0x7e9c8d,'plastic','plain',.018)
 for dx in [-.12,.12]:
  for dz in [-.12,.12]:box(5.42+dx,.227,3.57+dz,.043,.29,.043,0x668b7b,'plastic','plain',.009)
 box(5.39,.24,4.00,.38,.28,.29,0xb9a57d,'paper','paper',.024)
with part('W4C_A_ChestFog',pivot=(4.46,.96,3.64),id='wg2a-0077',kind='brief-fog'):
 steam_ribbons(4.46,.95,3.64,.73,.33,6)
# subtle scene-specific floor signage and baseboard wear, nonstockable.
with part('W4C_A_StreetDetails'):
 # floor entry mat, curb warning stripes and drainage slit.
 box(0,.198,1.97,1.83,.019,.65,0x748775,'paint','cloth',.009)
 for i in range(16):box(-.85+i*.112,.212,1.97,.026,.009,.61,0x98a18a,'paint','cloth')
 for j in range(9):box(-6.12+j*.11,.082,5.64,.086,.017,.24,0x727d72,'steel','steel',.006)
 # back receipt documentation strip, light switches physically set.
 box(5.65,1.26,-4.68,.06,.115,.18,0xacae9b,'plastic','plain',.01)
 box(5.615,1.27,-4.68,.02,.056,.067,0x71887d,'plastic','plain')
if __name__=='__main__':
 report=atlas_glb(sys.argv[1]);Path(sys.argv[1]+'.json').write_text(json.dumps(report,indent=2))
