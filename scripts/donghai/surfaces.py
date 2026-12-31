"""Offline texture workshop for the Donghai neighbourhood. Python 3 + numpy + Pillow.

Every tile is constructed here, including the worn enamel plates and stationery.
The .blend files embed the images. No network downloads or font files are shipped.
"""
from pathlib import Path
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[2] / 'tmp/donghai/textures'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1752)
N = 512
v, u = np.mgrid[:N, :N] / N

def noise(n, m=None):
    """Bilinear periodic noise, with smoothstep to mask the grid."""
    m = m or n
    y, x = v*m, u*n
    iy, ix = y.astype(int), x.astype(int)
    x, y = x-ix, y-iy
    x, y = x*x*(3-2*x), y*y*(3-2*y)
    a = rng.normal(size=(m,n))
    return ((1-y)*((1-x)*a[iy,ix] + x*a[iy,(ix+1)%n])
            + y*((1-x)*a[(iy+1)%m,ix] + x*a[(iy+1)%m,(ix+1)%n]))

def save(name, mono):
    a = np.uint8(np.clip(mono, 0, 255))
    Image.fromarray(a).convert('RGB').save(OUT / (name+'.jpg'), quality=88, subsampling=0)

grain = rng.normal(size=(N,N))
dirt = noise(6) + .54 * noise(22) + .22 * noise(81) + .14 * grain
fibre = noise(24,155)
p = 2*np.pi * (v*34 + noise(4,5)*.48 + noise(6,33)*.055)
save('camphor', 233 + 6*grain + 8*fibre + 11*noise(8,45)
     + 10*np.sin(p) - 34*(np.sin(p+.12*fibre) > .91) - 13*np.abs(noise(7,22)))
save('stucco', 236 + dirt*9 + noise(17,4)*4 + grain*5 - 32*(grain>2.2))
save('granite', 225 + dirt*11 + noise(128)*12 + grain*12
     + 25*(noise(80)>1.33) - 32*(noise(60)<-1.56))
save('enamel', 244 + noise(14)*5 + grain*4 + 6*dirt - 55*(dirt>2.58) - 23*(grain>2.6))
save('linen', 235 + 7*noise(8)+6*grain+ 12*np.sin(2*np.pi*u*128)*np.sin(2*np.pi*v*128)
     + 7*noise(125,15)+5*noise(22,145))
save('mulberry', 244+4*dirt+3*grain+2*noise(7,34)-15*(grain>2.5))
save('iron', 230 + 8*dirt + 5*grain + 8*noise(7,168)-38*(dirt>2.35))
save('bark', 221 + noise(45,9)*14+noise(100,9)*9 + grain*7 + 14*dirt-31*(noise(40,7)<-1.23))

fontdir = Path(os.environ.get('WINDIR', 'C:/Windows'))/'Fonts'
fallback = Path(os.environ.get('DONGHAI_FONT', str(fontdir/'msyh.ttc')))
def face(size, bold=False):
    f = fontdir/('msyhbd.ttc' if bold else 'msyh.ttc')
    return ImageFont.truetype(str(f if f.exists() else fallback), size)

# Nine columns of room numbers. The other stationery occupies the lower portion.
atlas = Image.new('RGB',(1536,1536),'#fbf5e5')
g = ImageDraw.Draw(atlas)
def panel(x,y,w,h,color):
    g.rectangle((x,y,x+w-1,y+h-1),color)
def type_at(x,y,s,r,col='#243947',bold=False):
    g.text((x,y),s,font=face(r,bold),fill=col,anchor='mm')

for i in range(24):
    x,y=i%8*192,i//8*96
    panel(x,y,192,96,'#f5e6be')
    g.rounded_rectangle((x+6,y+6,x+185,y+89),radius=12,outline='#36545c',width=4)
    type_at(x+96,y+43,'%d0%d'%(1+i//4,1+i%4),58,'#345460',True)
# Print in three inks. No actual address, personal name or contact data.
panel(0,288,384,512,'#e6dbc3')
type_at(192,336,'东 海 晨 报',52,'#aa412f',True)
for dy in [378,384,562]:
    g.line((12,dy,372,dy),fill='#534f46',width=3)
type_at(192,415,'海风吹过滨海公园',28,bold=True)
for k in range(4):
    for j in range(30):
        if k<2 and j<10: continue
        panel(12+k*92,456+j*11, rng.integers(64,85), int(rng.integers(3,7)),'#888578')
panel(13,446,173,102,'#66938b')
g.ellipse((57,452,123,518),'#e7ce8a')
g.polygon([(13,540),(90,498),(100,530),(163,483),(185,509),(185,548),(13,548)],'#32515a')
panel(384,288,384,512,'#ece7d2')
type_at(576,345,'失物招领',54,'#ab5138',True)
for j,s in enumerate(['有一串钥匙','落在院内石凳旁','请到门卫室认领','登记号   03']):
    type_at(576,457+j*67,s,30)
panel(768,288,384,512,'#efe2c3')
type_at(960,375,'代 管',69,'#954533',True)
type_at(960,545,'03',122,'#344950',True)
type_at(960,687,'姓名   ______',34)
type_at(960,749,'日期   __ / __',34)
# Analogue face on enamel.
panel(1152,288,384,384,'#e8d7ac')
import math
for j in range(60):
    a=j*math.pi/30
    r=146 if j%5==0 else 163
    g.line([(1344+t*math.sin(a),480-t*math.cos(a)) for t in (r,175)],width=6 if j%5==0 else 3,fill='#543e31')
    if j%5==0:
        type_at(1344+118*math.sin(a),478-118*math.cos(a),str(j//5 or 12),42,bold=True)
type_at(1344,525,'石英',15)
panel(1152,672,384,128,'#f3e3bb')
type_at(1312,728,'二年级',58,'#265950',True)
type_at(1501,690,'值日',28,'#903723',True)
for i,txt in enumerate(['一组','扫地','擦窗']):
    type_at(1501,722+25*i,txt,19,'#315b56')
# A school schedule with clearly distinct school-day, weekend and holiday cards.
for col,(heading,kind) in enumerate([('一周课程表',0),('周末',1),('假期',2)]):
    x=col*512
    panel(x,800,512,384,'#f3ecd4')
    panel(x,800,512,70,'#2e716b')
    type_at(x+256,830,heading,34,'#fdf7da',True)
    if kind:
        type_at(x+256,1014,'休息' if kind==1 else '放假',67,'#467472',True)
        continue
    for k in range(7):
        g.line((x+16+k*80,883,x+16+k*80,1171),fill='#839f95',width=2)
    for j in range(7):
        g.line((x+16,883+j*48,x+496,883+j*48),fill='#839f95',width=2)
    for j,s in enumerate(['节次','周一','周二','周三','周四','周五']):
        type_at(x+56+j*80,905,s,19,bold=True)
    for i,s in enumerate(['语数语数语','数语数语数','体美音体美','美体语音体','音语体美音']):
        type_at(x+56,953+i*48,str(i+1),22)
        for j,c in enumerate(s):
            type_at(x+136+j*80,946+i*48,dict(语='语文',数='数学',体='体育',美='美术',音='音乐')[c],18)
            type_at(x+136+j*80,966+i*48,dict(语='语文老师',数='数学老师',体='体育老师',美='美术老师',音='音乐老师')[c],12,'#446256')
for i in range(3):
    x=i*512
    panel(x,1184,512,352,'#214845' if i==0 else '#f4ebd5')
    if not i:
        for j,s in enumerate(['一  二  三       口  日  田','8 + 7 = 15       12 − 5 = 7','○ ○ ○ ○    +    ○ ○ ○','      4    +    3    =    7']):
            type_at(x+256,1231+j*75,s,31,'#f6e9c9' if j%2 else '#c9dcb9')
    else:
        type_at(x+256,1225,'比赛记录' if i==1 else '出场顺序',40,'#315555',True)
        for j,s in enumerate((['项目    篮球','甲队      乙队','12    :    10'] if i==1 else ['甲队        乙队','03   06       01   05','07   09       08   11'])):
            type_at(x+256,1316+j*76,s,49 if j==2 and i==1 else 32,'#af5335' if j==2 else '#304449',True)
atlas.save(OUT/'paperwork.png',optimize=True)
print('Surface tiles and printed matter',OUT)
