"""Draw the Donghai stop's signs, original poster art and surface swatches.
Run with a regular Python installation and Pillow+NumPy. Source artwork only,
no source pages, screenshots or third-party textures are used or distributed.
"""
from pathlib import Path
import math
import random
import json
import os
from PIL import Image, ImageDraw, ImageFont
import numpy as np

HERE = Path(__file__).resolve().parents[2] / 'tmp' / 'donghai'
HERE.mkdir(parents=True, exist_ok=True)
cache = {}
def font(px=24, bold=False):
    # Atlas is baked once, so the game needs no fonts or external URLs.
    var = 'TRANSIT_BOLD_FONT' if bold else 'TRANSIT_FONT'
    face = os.environ.get(var, 'C:/Windows/Fonts/msyh' + ('bd' if bold else '') + '.ttc')
    key = face, px
    if key not in cache:
        cache[key] = ImageFont.truetype(face, px)
    return cache[key]

SEED = 1095
rng = random.Random(SEED)
npgen = np.random.default_rng(SEED)
atlas = Image.new('RGB',(2048,3072),'#d5c8a9')
areas = {}
ivory, blue, green, red, yellow, ink, ice = '#f5eed5','#244b68','#147a79','#db5339','#f2b34b','#1c3643','#b5e0d6'
def page(name,rect,bg=ivory):
    global img, d, w, h
    areas[name] = rect
    _,_,w,h = rect
    img = Image.new('RGB',(w,h),bg)
    d = ImageDraw.Draw(img)
def stamp(name=None,weather=.0,finger=False):
    global img, d
    if weather:
        # Hairline scrapes in vinyl, near-white flex cracks on folds.
        rgba=ImageDraw.Draw(img,'RGBA')
        for i in range(int((w*h/1500)*weather)):
            x,y = rng.randrange(w),rng.randrange(h)
            rgba.line([(x,y),(x+rng.randint(2,24),y+rng.randint(-3,3))], (242,232,214,rng.randint(50,220)), width=1)
        for i in range(int((w+h)/30*weather)):
            x,y = rng.randrange(w),rng.randrange(h)
            if i%2: x = rng.choice((0,w-8))+rng.randrange(6)
            else: y = rng.choice((0,h-6))+rng.randrange(4)
            rgba.ellipse((x-2,y-1,x+4,y+1), (96,63,44,95))
    if finger:
        rgba=ImageDraw.Draw(img,'RGBA')
        for x,y in [(int(w*.87),int(h*.48)),(int(w*.83),int(h*.58))]:
            for i in range(1,10):
                a=2*i
                rgba.arc((x-a,y-a*1.4,x+a,y+a*1.4),-72,145,(228,230,229,45))
    rect=areas[name or next(reversed(areas))]
    x,y,s,t=rect
    # Bleed border for the lower mip levels.
    for dx,dy in ((-2,0),(2,0),(0,2),(0,-2)):
        atlas.paste(img,(x+dx,y+dy))
    atlas.paste(img,(x,y))
def label(x,y,s,n,c=ink,b=False,anchor='mm'):
    d.text((x,y),s,fill=c,font=font(n,b),anchor=anchor)
def circle(x,y,r,c,edge=None,width=1):
    d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=edge,width=width)
def box(x,y,a,b,c,rr=0):
    d.rounded_rectangle((x,y,a,b),radius=rr,fill=c)
def line(pts,c,n=2):
    d.line(pts,fill=c,width=n,joint='curve')
def flyer(x,y,r,c):
    # Flying terns, an emblem cut from the local bayside silhouette.
    d.polygon([(x-r,y-r*.36),(x-r*.34,y-r*.31),(x,y),(x+r*.42,y-r*.42),(x+r,y-r*.48),
               (x+r*.54,y-r*.21),(x,y+r*.29),(x-r*.3,y-r*.07)],c)
def arrow(x,y,n,c):
    line([(x-n,y),(x+n*.75,y)],c,max(2,int(n*.13)))
    d.polygon([(x+n,y),(x+n*.43,y-n*.35),(x+n*.43,y+n*.35)],c)
def postcard(x0,y0,width,height):
    # Layers of cut-paper mountains reflected in softened streaks.
    def p(*pts):
        return [(x0+x*width,y0+y*height) for x,y in pts]
    box(x0,y0,x0+width,y0+height,'#9cd1c6')
    circle(x0+.68*width,y0+.29*height,.124*width,'#fff0b5')
    d.polygon(p((0,.18),(.16,.26),(.36,.55),(.63,.41),(.86,.48),(1,.32),(1,1),(0,1)),'#538f88')
    d.polygon(p((0,.46),(.24,.52),(.39,.70),(.66,.64),(.91,.48),(1,.51),(1,1),(0,1)),blue)
    d.polygon(p((0,.69),(1,.69),(1,1),(0,1)),green)
    for i in range(22):
        x,y=rng.uniform(.05,.83), rng.uniform(.705,.96)
        line(p((x,y),(x+rng.uniform(.02,.12),y)), ice if i%3 else '#2e9891',2+(i%2))
    for x,y in ((.23,.19),(.36,.28),(.55,.13)):
        flyer(x0+x*width,y0+y*height,.05*width,ivory)
    d.polygon(p((.45,.44),(.45,.78),(.31,.78)),ivory)
    d.polygon(p((.48,.55),(.48,.78),(.60,.78)),red)
    d.polygon(p((.29,.80),(.61,.80),(.55,.85),(.35,.85)),ink)

# Top row. Hero advertising prints in a shared 3:4 lightbox sleeve.
page('bottle',(4,4,384,512),'#e3bd81')
box(13,13,371,499,'#f2d394',4)
circle(232,278,136,'#db6e46')
for i,c in enumerate(('#6aa99c','#428781','#266575',blue)):
    d.polygon([(13,327+i*26)]+[(x,331+i*24+int(12*math.sin(x/56+i))) for x in range(13,372,4)]+[(371,455),(13,455)],c)
for x,y,s in ((66,197,33),(145,172,23),(255,115,28)):flyer(x,y,s,ivory)
label(192,65,'海 盐 汽 水',48,'#1b555b',True)
label(192,111,'S A L T    &    S O D A',14,ink,True)
d.polygon([(165,178),(165,211),(145,247),(144,397),(153,406),(239,406),(247,397),(245,247),(223,211),(223,178)],'#a9e0c5',outline=ink,width=4)
box(165,169,224,184,ink,4)
box(155,249,172,377,'#e9f4cc',7)
box(145,267,245,353,'#f6e8bb',4)
circle(195,303,32,'#eb7449')
flyer(192,305,32,ivory)
label(192,477,'夏 日    •    冰 凉 解 渴',18,ivory,True)
for i in range(18):
    x,y=rng.choice((rng.randint(47,120),rng.randint(259,325))),rng.randint(202,377)
    circle(x,y,rng.randrange(3,11),None,ivory,2)
stamp(weather=2,finger=True)
page('poster',(396,4,384,512),ivory)
postcard(14,14,356,350)
label(192,400,'去 海 边 吧',42,blue,True)
label(192,455,'滨海公园   ·   低碳出行',20,green)
line([(43,478),(337,478)],blue)
stamp(weather=.4)
page('name',(788,4,336,504),'#f4f0da')
box(0,0,336,100,green)
label(54,49,'06',60,ivory,True)
label(217,46,'沿 海 线',36,ivory,True)
label(168,157,'幸福小区',58,blue,True)
label(168,207,'XINGFU XIAOQU',21,blue,True)
line([(24,246),(312,246)],green,5)
label(168,282,'下站   滨海公园',30,ink,True)
label(168,331,'终点   东海市港口',30,ink,True)
arrow(168,378,81,green)
box(0,410,336,504,blue)
label(168,453,'夜班   22:40   末班',25,ivory,True)
stamp(weather=1.1)
page('small',(1132,4,320,480))
postcard(14,15,292,234)
label(160,299,'换 乘 指 引',34,blue,True)
label(160,350,'步行至对面站台',23,ink)
label(160,399,'请走人行横道',23,ink)
arrow(160,444,77,red)
stamp(weather=.9,finger=True)
page('info',(1460,4,320,480),ice)
circle(160,131,99,'#f8ecc1')
box(100,76,220,196,green,15)
box(114,91,206,147,ice,7)
for x in (126,194):
    circle(x,174,10,ivory);box(x-8,189,x+8,207,ink,3)
label(160,275,'文 明 乘 车',36,ink,True)
label(160,332,'先下后上  有序排队',23,ink)
label(160,380,'请为有需要的人让座',21,ink)
label(160,447,'东 海 市    •    公 交',17,green,True)
stamp(weather=1.2,finger=True)
page('notice',(1788,4,252,376))
box(0,0,252,61,blue)
label(126,30,'乘车提示',28,ivory,True)
label(126,98,'请在黄线内候车',23)
label(126,143,'保管好随身物品',23)
label(126,188,'留意末班车时间',23)
line([(28,217),(224,217)],green,3)
label(126,250,'如遇雨天',18,green,True)
label(126,296,'小心台阶湿滑',25,blue,True)
label(126,344,'安全同行',18,green)
stamp(weather=1.1,finger=True)

# Route, timetable and reversible schedule cards. Stops are candidate staging,
# not canon additions. Keep service values aligned with transit.ts.
page('time',(4,524,640,374))
box(0,0,640,69,green)
label(28,33,'06    幸福小区   发车时刻',34,ivory,True,'lm')
label(320,106,'首班 05:40     间隔 20 分钟     末班 22:40',23,ink,True)
for row,hour in enumerate(range(5,23,3)):
    y=144+row*34
    if row%2==0:box(16,y-15,624,y+17,'#cae0d1',3)
    for k in range(3):
        x=29+k*204
        hr=hour+k
        label(x,y,'%02d'%hr,21,green,True,'lm')
        label(x+52,y,'—   —   40' if hr==5 else '00   20   40',17,ink,False,'lm')
label(319,360,'滨海公园   •   东海市港口方向',14,blue,True)
stamp(weather=.85,finger=True)
page('map',(652,524,640,374),ivory)
box(0,0,640,58,blue)
label(22,30,'幸福小区    •    线路走向',27,ivory,True,'lm')
for y in range(75,282,50):line([(20,y),(550,y+22)],'#e6ddbf',8)
for x in range(145,615,79):line([(x,78),(x-99,276)],'#e6ddbf',7)
d.polygon([(0,230),(108,261),(341,240),(592,164),(640,165),(640,296),(0,296)],'#a0d3ca')
pts=[(96,172),(307,172),(411,116),(532,116)]
line(pts,green,12)
for x,y,txt in ((96,172,'幸福小区'),(307,172,'滨海公园'),(532,116,'东海市港口')):
    circle(x,y,16,ivory,green,6)
    label(x,y+39,txt,22,blue,True)
circle(96,172,9,red)
label(96,122,'本站',22,red,True)
arrow(218,171,22,green)
arrow(460,116,20,green)
label(320,331,'06     沿海线     •     由本站开往东海市港口',22,green,True)
stamp(weather=.9,finger=True)
page('summary',(1300,524,448,282))
box(0,0,448,64,ink)
label(224,31,'沿 海 线   •   方 向',27,ivory,True)
for y,txt,c in ((113,'往   东海市港口',green),(195,'往   幸福小区',blue)):
    box(36,y-30,423,y+30,c,6)
    label(218,y,'06    '+txt,27,ivory,True)
label(224,256,'反向请至对面站台',18,ink)
stamp(weather=.7)
page('flip',(1756,524,284,128),ink)
label(142,61,'22:40',78,'#ffd590',True)
line([(0,64),(284,64)],'#183442',3)
stamp(weather=1.2)
page('flipback',(1756,660,284,128),blue)
label(142,64,'05:40',78,ivory,True)
stamp(weather=1)
page('last',(1300,814,740,86),yellow)
label(370,43,'末班   22:40     →    东海市港口',38,ink,True)
stamp(weather=.55)

# Destination blind, interior strip, small vinyl stickers and worn printed paper.
page('dest',(4,908,924,138),'#12242b')
label(462,64,'06   幸福小区   →   东海市港口',56,'#fdeb9b',True)
for x in range(1,w,4):line([(x,0),(x,h)],'#243b31',1)
stamp()
page('inside',(936,908,704,140),'#0e2021')
label(352,66,'本站   幸福小区',64,'#dbfff2',True)
stamp()
page('reader',(1648,908,200,284),'#24424c')
box(9,12,191,97,ice,8)
label(100,53,'请刷卡',34,blue,True)
for i in range(3):
    r=18+12*i
    d.arc((103-r,169-r,103+r,169+r),-50,50,yellow,width=6)
box(56,131,100,208,ice,7)
label(100,249,'感 应 区',20,ice)
stamp(weather=1)
page('priority',(1856,908,184,184),blue)
circle(91,44,16,ivory)
line([(90,61),(82,104),(125,104),(140,138)],ivory,11)
line([(86,81),(121,81)],ivory,9)
d.arc((37,74,115,152),18,242,ivory,width=8)
stamp(weather=.9)
page('line',(4,1054,924,165),ivory)
box(0,0,127,165,green)
label(64,72,'06',62,ivory,True)
label(64,125,'沿海线',22,ice)
line([(241,60),(795,60)],green,11)
for x,txt in ((241,'幸福小区'),(518,'滨海公园'),(795,'东海市港口')):
    circle(x,60,18,ivory,green,5)
    label(x,113,txt,30,blue,True)
for x in (380,650):arrow(x,60,25,green)
stamp(weather=.3)
page('forecast',(936,1056,704,148),'#132929')
label(352,68,'06   下一班   15:20',53,'#84f292',True)
stamp(finger=True)
page('button',(1856,1100,184,112),red)
label(92,53,'下车铃',38,ivory,True)
stamp(weather=.55)
page('paper',(4,1228,356,446),'#dfd4b6')
box(16,17,340,90,ink)
label(179,54,'海   边   日   常',37,ivory,True)
line([(22,103),(336,103)],blue,4)
label(178,137,'夏日乘车出行提示',28,ink,True)
postcard(23,172,182,112)
for i in range(22):
    y=174+i*12
    for j in range(3):
        if i<10 and j<2:continue
        x=24+j*106
        line([(x,y),(x+rng.randrange(66,98),y)],'#76776c',4)
stamp(weather=2)
page('card',(368,1228,364,230),green)
postcard(0,0,363,229)
label(20,35,'一 票 通',31,ivory,True,'lm')
label(22,207,'06   0825   0139',20,ivory,True,'lm')
stamp(weather=.35)
page('tap',(368,1466,364,194),ivory)
box(0,0,364,84,green)
label(182,42,'上 车 请 刷 卡',34,ivory,True)
label(182,135,'或自备零钱投币',28,ink)
stamp(weather=1.25)
page('fleet',(740,1228,440,178),green)
label(220,58,'东 海 公 交',48,ivory,True)
label(220,122,'D O N G H A I    •    0 6',24,ice,True)
stamp(weather=.35)
page('wait',(740,1414,440,148),'#c99242')
label(220,74,'06  ↑  候车区',58,ivory,True)
stamp(weather=2)
page('seat',(740,1570,438,96),'#eaaf5d')
label(219,44,'优先座   •   请主动让座',31,ink,True)
stamp(weather=.65)
page('main',(1188,1228,852,149),green)
label(426,68,'幸福小区     XINGFU XIAOQU',49,ivory,True)
stamp(weather=.35)
page('bay',(1188,1385,852,151),blue)
label(426,71,'滨海公园     BINHAI PARK',53,ivory,True)
stamp(weather=.45)
page('cover',(1188,1544,852,126),ice)
label(426,60,'请有序候车     •     小心台阶',45,blue,True)
stamp(weather=.6)
# Surface swatches in the atlas. Per-vertex tint and random offsets prevent repetition.
page('wood',(4,1682,1020,166),'#f2d5b0')
yy,xx=np.indices((h,w))
a=yy+np.sin(xx*.024+yy*.06)*2+np.sin(xx*.0072)*6
a+=np.sin(xx*.015-yy*.01)
v=(np.sin(a*4+np.sin(a*.45)*2)*6+np.sin(a*.3667)*9+np.sin(a*.05)*6+npgen.normal(0,4,(h,w)))
v-=26*np.exp(-((xx-750)**2/200+(yy-87)**2/8))
arr=np.clip(np.array(img).astype(float)+v[:,:,None],0,255).astype(np.uint8)
img=Image.fromarray(arr); d=ImageDraw.Draw(img)
for i in range(98):
    x,y=rng.randrange(w),rng.randrange(h)
    line([(x,y),(x+14,y),(x+rng.randint(30,90),y+rng.randint(-2,2))],rng.choice(['#c79b71','#f8e3bd','#d9b991']),1)
stamp()
page('asphalt',(4,1856,1020,184),'#e0dcd5')
noise=npgen.normal(0,11,(h,w)).astype(np.int16)
noise+=np.repeat(np.repeat(npgen.integers(-10,11,(h//4,w//4)),4,axis=0),4,axis=1).astype(np.int16)
img=Image.fromarray(np.clip(np.array(img).astype(np.int16)+noise[:,:,None],0,255).astype(np.uint8));d=ImageDraw.Draw(img)
for i in range(130):
    x,y=rng.randrange(w),rng.randrange(h)
    circle(x,y,rng.randrange(1,4),rng.choice(('#a8a9a5','#bdbfb8','#fbf6ee','#f8f7f1')))
stamp()
page('fabric',(1032,1682,344,358),'#d3daca')
for i in range(0,w,3):line([(i,0),(i,h)],'#dce8db' if i%2 else '#c2cbbb',1)
for i in range(0,h,4):line([(0,i),(w,i)],'#ecf6ef' if i%3 else '#b4c0b1',1)
for i in range(0,h,24):
    for j in range(0,w,24):
        line([(j,i),(j+6,i+6),(j+15,i-3)],'#f6f3d9',3)
stamp()
page('rubber',(1384,1682,304,358),'#b9bdb7')
for y in range(5,h,15):
    for x in range(5,w,15):
        circle(x,y,5,'#959a99')
        circle(x-1,y-1,5,'#d5dbd8')
stamp(weather=.9)
page('patina',(1696,1682,344,358),'#efefdf')
# Zinc bloom, thin runoff trails and pitting concentrated at the borders.
for i in range(380):
    x,y=rng.randrange(w),rng.randrange(h)
    c=rng.choice(('#d8d4bf','#f7f4e9','#dcd8c5'))
    line([(x,y),(x+rng.randrange(-1,2),y+rng.randint(2,28))],c,rng.randint(1,3))
for i in range(142):
    x,y=rng.randrange(w),rng.randrange(h)
    if i%2:x=rng.choice((0,w-5))+rng.randrange(5)
    else:y=rng.choice((0,h-5))+rng.randrange(5)
    circle(x,y,rng.randint(1,6),rng.choice(('#b99570','#916553','#b58b71','#f5f2db')))
stamp()
# Notice boards, transport wayfinding, stationery and tactile fittings.
def paper_wash(strength=4):
    global img,d
    arr=np.asarray(img).astype(np.int16)
    yy,xx=np.indices((h,w))
    fibers=npgen.normal(0,strength,(h,w))
    fibers+=np.sin((yy+np.sin(xx*.06))*.62)*strength*.32
    fibers-=np.maximum(np.zeros_like(yy),6-np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy)))*3
    img=Image.fromarray(np.clip(arr+fibers[:,:,None],0,255).astype(np.uint8))
    d=ImageDraw.Draw(img)
def written(x,y,s,size,col,bold=False):
    # Slightly irregular hand alignment across the line.
    step=size+2
    for i,c in enumerate(s):
        label(x+round((i-(len(s)-1)*.5)*step),y+rng.randint(-2,2),c,size,col,bold)
for i,(a,b,c) in enumerate((
        ('风大，请收好伞','当心积水','#23443e'),('谁落下了钥匙','请看右侧挂钩','#314e46'),
        ('雨快停了','别忘带伞','#334842'),('公园方向','请在这里候车','#2a4942'),('一路平安','今夜有风','#314340'))):
    page('slate'+str(i),(4+292*i,2054,284,162),c)
    brush=ImageDraw.Draw(img,'RGBA')
    for j in range(26):
        x,y=rng.randint(-14,200),rng.randint(3,150)
        brush.line((x,y,x+rng.randint(43,171),y+rng.randint(-3,9)),fill=(218,224,210,rng.randint(7,21)),width=rng.randint(1,7))
    written(142,52,a,29,'#f8eed5')
    written(142,108,b,22,'#d3dda8' if i%2 else '#bad5cb')
    line([(65,79),(195,78),(225,76)],'#938e64',2)
    paper_wash(9)
    stamp(weather=.32)
page('community',(1464,2054,278,162),ivory)
box(0,0,278,51,green)
label(139,25,'便民告示',25,ivory,True)
label(139,82,'留言簿在黑板旁',21,ink)
label(139,125,'失物请看挂钩',21,ink)
stamp(weather=.45)
page('thanks',(1750,2054,290,162),ice)
label(145,36,'有 需 要 时',24,ink,True)
label(145,80,'请给老人、儿童',24,ink)
label(145,123,'留一个座位',24,ink)
stamp(weather=.4)
notices=[
 ('有人去公园吗','想找同路人','#edcc82'),
 ('谢谢你','帮我捡回了书','#b5ceb3'),
 ('寻一只小布袋','见到请写留言','#ecc2a6'),
 ('上次借伞的人','你还来这站吗','#e0d5b8'),
 ('过街去对面','请走斑马线','#d8e9dc'),
 ('落下的书','留在这里了','#ffdc96'),
 ('沿海线','等车的人，请往里走','#edeaca'),
 ('晚风凉','把衣服带上','#cce2dc')]
for i,(a,b,c) in enumerate(notices):
    page('slip'+str(i),(4+i*255,2224,247,149),c)
    for y in range(31,145,26):line([(14,y),(236,y)],'#b2b597',1)
    written(124,48,a,24,ink if i!=3 else '#75756d')
    written(124,101,b,20,blue if i!=3 else '#888679')
    paper_wash(4)
    stamp(weather=.47)
for i,(a,b,c) in enumerate((
    ('旧物转让','木书架','#c96746'),('上门维修','小家电','#85a6a0'),
    ('回收家电','电扇台灯','#d5b85b'),('搬家帮手','家具搬运','#ebd8b9'),('二手物品','折叠桌椅','#f3eadd'))):
    page('trade'+str(i),(4+i*176,2381,168,197),c)
    box(7,12,161,65,ink,4)
    label(84,37,a,30,ivory,True)
    label(84,94,b,25,ink,True)
    line([(11,116),(155,116)],ink,2)
    label(84,140,'联系  ••••',17,ink)
    for j in range(10):
        line([(10+15*j,164),(10+15*j,192)],'#917761',1)
        line([(16+15*j,167),(16+15*j,187)],'#6a685a',3)
    paper_wash(3)
    stamp(weather=.62)
for i,(a,b) in enumerate((('拾物','07 / 26'),('请认领','08 / 03'),('落在长凳','08 / 11'))):
    page('tag'+str(i),(885+i*136,2381,128,142),'#e5c183')
    line([(8,87),(120,87)],ink,2)
    label(64,62,a,22,ink,True)
    label(64,110,b,21,blue,True)
    paper_wash(3)
    stamp()
page('record',(885,2531,400,47),ivory)
label(200,22,'幸 福 小 区     •     留 言 簿',22,blue,True)
stamp()
page('directions',(1293,2381,360,197),'#f3ead5')
for j,(a,b,x) in enumerate((('幸福小区','步行',-1),('公园方向','候车',1),('对面站台','过街',-1))):
    y=34+j*63
    box(6,y-27,354,y+26,green if j!=2 else blue,6)
    label(140,y,a,27,ivory,True)
    label(271,y,b,20,ivory)
    angle='←' if x<0 else '→'
    label(38,y,angle,35,ivory,True)
stamp(weather=.6)
page('sketch',(1661,2381,379,197),'#e2d5b2')
for j in range(7): line([(14,25+j*25),(362,25+j*25)],'#b8bfaa',1)
for pts in [[(43,132),(145,118),(176,72),(317,69)],[(46,135),(145,119),(178,76),(314,67)]]:
    line(pts,'#7d7862',2)
for x,y,a in ((50,132,'小区'),(179,73,'公园'),(315,70,'港口')):
    circle(x,y,8,None,'#6c654e',2)
    written(x,y+27,a,19,'#756c58')
paper_wash(4)
stamp(weather=.41)
for i,(title,content) in enumerate((('留言簿',['去海边的朋友','桥边风很大','记得带伞']),
                                  ('等车时',['上周丢的钥匙','已经找到了','谢谢大家']),
                                  ('晴天',['公园方向','下一站见','一路平安']))):
    page('leaf'+str(i),(4+i*194,2586,186,235),('#eadbb4','#eee3c2','#f0ddb1')[i])
    for j in range(7):line([(9,48+j*25),(177,48+j*25)],'#aeb8a2',1)
    label(92,26,title,20,blue,True)
    for j,line_text in enumerate(content):written(92,59+27*j,line_text,14,'#61594d')
    # A handwritten wave doodle.
    for j in range(2):
        line([(24+x,round(157+math.sin(.15*x)*4+j*10)) for x in range(132)],'#858270',2)
    label(93,216,'—  %02d  —'%(16+i),13,'#878273')
    paper_wash(3)
    stamp(weather=.52)
page('routes',(586,2586,518,235),ivory)
box(0,0,518,52,blue)
label(259,27,'停靠线路    •    06 沿海线',28,ivory,True)
for i,txt in enumerate(('本站出发   →   滨海公园   →   东海市港口','返程换乘   ←   过街至对面站台')):
    y=95+58*i
    circle(24,y,10,green if i==0 else red)
    label(266,y,txt,22,ink,True)
line([(22,183),(490,183)],green,2)
label(259,211,'首班 05:40      间隔 20 分钟      末班 22:40',18,green,True)
stamp(weather=.71)
page('receipt',(1112,2586,255,235),ivory)
box(0,0,255,55,green)
label(127,28,'票 价 表',24,ivory,True)
label(127,113,'全程  2 元',37,blue,True)
label(127,180,'刷卡  或  投币',22,ink)
stamp(weather=1.2)
page('charge',(1375,2586,261,235),'#e8dab4')
label(130,35,'一 票 通',31,blue,True)
box(18,73,243,137,green,4)
label(130,104,'插卡查余额',24,ivory,True)
label(130,183,'查询后请取卡',21,ink)
stamp(weather=.6)
page('weather',(1644,2586,396,235),ice)
circle(74,90,54,'#fff7d2')
for x in (119,168,207):circle(x,117-(x==168)*19,39,'#e7f3e9')
for x in range(113,203,24):line([(x,159),(x-8,181)],blue,3)
label(315,73,'海风起',28,blue,True)
label(316,119,'记得',22,ink)
label(316,159,'带伞',22,ink)
stamp(weather=.4)
for i,(txt,bg1) in enumerate((('可回收物',blue),('其他垃圾',green),('小心台阶',red),('注意来车',blue),('行人过街',green))):
    page('guide'+str(i),(4+i*250,2829,242,115),bg1)
    label(121,56,txt,38,ivory,True)
    stamp(weather=.7)
page('rack',(1254,2829,426,115),green)
label(213,57,'请按线停放自行车',38,ivory,True)
stamp(weather=.5)
page('number',(1688,2829,352,115),ivory)
label(176,57,'06  →  出站',45,blue,True)
stamp(weather=.9)
for i in range(16):
    page('strap'+str(i),(4+127*i,2952,119,112),'#e9d8a1')
    label(60,56,'%02d'%(i+1),54,ink,True)
    stamp(weather=.6)

atlas.save(HERE/'transit-atlas.jpg',quality=94,subsampling=0,optimize=True)
(HERE/'transit-uv.json').write_text(json.dumps(areas,indent=2),encoding='utf8')
print('Transit atlas:',len(areas),'artwork tiles')
