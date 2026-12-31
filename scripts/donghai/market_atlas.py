"""Regenerate the old-street material atlas. Python 3.10+, Pillow and NumPy.

All marks are drawn here. There are no downloads, reference images or external
commercial logos. Text on merchandise is decorative, not a lore assertion.
Use --brush, --print to override the local Chinese font files.
"""
from pathlib import Path
import argparse
import math
from random import Random

from PIL import Image, ImageDraw, ImageFont, ImageOps
import numpy as np

OUT = Path(__file__).resolve().parents[2] / 'tmp/donghai/market_atlas.jpg'
args = argparse.ArgumentParser(description=__doc__)
args.add_argument('--brush', default='C:/Windows/Fonts/simkai.ttf')
args.add_argument('--print', default='C:/Windows/Fonts/simhei.ttf')
opt = args.parse_args()
rng = Random(4298)
noise = np.random.default_rng(7292)
size = 256
bleed = 6
n = size - bleed * 2
atlas = Image.new('RGB', (8*size, 8*size), '#fffefd')
ink, vermilion, chalk, indigo = '#17384a', '#bf4030', '#fff3d2', '#1d4962'
y, x = np.indices((n,n),dtype=np.float32)/(n-1)


def roll(w, h=None):
    field = Image.fromarray(noise.normal(0,1,(h or w,w)).astype('f'))
    return np.array(field.resize((n,n),Image.Resampling.BICUBIC))


def paste(i, base, grain=0, offset=0):
    # The padding resists bleed from adjacent swatches under mipmapping.
    a = np.asarray(base,dtype='f')
    if a.ndim==2: a=np.stack([a]*3,axis=-1)
    a = (a + grain*roll(n)[...,None]+offset).clip(0,255).astype('uint8')
    bordered = np.pad(a, ((bleed,bleed),(bleed,bleed),(0,0)), 'edge')
    atlas.paste(Image.fromarray(bordered), (i%8*size,i//8*size))


def stock(color, weight=6):
    a = np.array(Image.new('RGB',(n,n), color)).astype('f')
    field = roll(7)*weight + roll(37)*2+roll(n)*3
    return Image.fromarray((a+field[...,None]).clip(0,255).astype('uint8'))


def text(im, chars, box, color, brush=True, bold=0):
    font = ImageFont.truetype(opt.brush if brush else opt.print,136)
    left,top,right,bottom = font.getbbox(chars,stroke_width=bold)
    mask = Image.new('L',(right-left+2,bottom-top+2))
    ImageDraw.Draw(mask).text((1-left,1-top),chars,font=font,fill=255,stroke_width=bold)
    a,b,c,d = box
    im.paste(color,box,mask.resize((c-a,d-b),Image.Resampling.LANCZOS))


def scar(im, count=600):
    a=np.array(im,dtype='f')
    # Accumulated grey rub at the four edges. Flecks live in the ink too.
    k=np.exp(-np.minimum(np.minimum(x,1-x),np.minimum(y,1-y))*22)*.16+(roll(62)>1.95)*.23
    a+=(215-a)*k[...,None]
    rubbed=Image.fromarray(a.clip(0,255).astype('uint8'))
    brush=ImageDraw.Draw(rubbed,'RGBA')
    for _ in range(count):
        u,v=rng.randrange(n),rng.randrange(n)
        brush.line((u,v,u+rng.randrange(2,10),v+rng.choice([0,0,1,2])),(235,207,168,rng.randrange(25,116)),rng.randint(1,2))
    return rubbed


# Illustration materials. Most swatches are multiplied by painted vertex colours.
paste(0, 255.0+y*0)
plaster = 237 + 9*roll(7)+6*roll(33)+4*roll(128)+3*roll(54,4)
streaks = (roll(25,4)+.44*roll(96,9))
peel = (roll(8)+.5*roll(50)+.27*roll(120))
grit = np.maximum(0,streaks)*np.maximum(0,y-.34)*42+(peel>1.67)*32
paste(1,np.stack([plaster]*3,-1)-grit[...,None]*np.array([.68,.74,.83]),3)
wood = x*11 + roll(7,3)*.27 + roll(30,6)*.08
bands = np.sin(wood*7*math.pi)*2+np.cos(wood*3*math.pi)*4
paste(2,228+11*roll(24,3)+bands+6*roll(119,13)+(roll(8)>1.46)*9,4)
paste(3,239+6*roll(5)+8*roll(34)+3*roll(76)+np.where(roll(36)>.94,-13,0),7)
canvas = 235+5*roll(15)+7*np.cos(x*math.pi*161)*np.cos(y*math.pi*173)
paste(4,canvas-4*roll(9,2),3)
oil = np.maximum(0,roll(7)+roll(32)*.4+roll(101)*.24-.8)
paste(5,np.stack([canvas]*3,-1)-np.minimum(1,oil[...,None])*np.array([48,66,83]),4)
rust=(roll(12)+.64*roll(39)+.4*roll(80)+.32*roll(n)+np.maximum(0,y-.65)*1.4>1.42)[...,None]
paste(6,np.stack([plaster]*3,-1)+np.where(rust,np.array([-51,-125,-147]),0),8)
paste(7,217+11*roll(9)+8*roll(46)+np.where(roll(178)>1.42,31,0),14)
# Salt tide, dusty glass streaks, hand-pressed planks, ivy, glass door reflections.
paste(8, np.stack([plaster]*3,-1)-np.clip((y*1.45+roll(9)*.15+.06*roll(67)-.57)*1.5,0,1)[...,None]*np.array([88,74,91]),4)
def prints(c):
    im = stock(c,weight=8)
    d = ImageDraw.Draw(im,'RGBA')
    for u,v in [(53,83),(186,126),(112,159)]:
        for k in range(16):
            d.arc((u-14-k*2,v-19-k*2,u+19+k*2,v+28+k*2),37+2*k,272+k*3,fill=(117,106,93,48),width=1)
    return im
paste(9,prints('#e5e0cf'),7)
im=stock('#e7dbbf')
d=ImageDraw.Draw(im,'RGBA')
for i in range(14):
    b=i*18
    for j in range(-1,11):
        a=j*25+(i%2)*12
        if (j+i)%2: d.rectangle((a,b,a+24,b+17),fill=(205,184,149,178))
        d.line((a,b,a,b+17),fill=(110,74,42,78),width=2)
        d.line((a,b+17,a+24,b+17),fill=(91,68,53,93))
paste(10,im,6)
mortar=stock('#b29b81')
d=ImageDraw.Draw(mortar)
for i in range(10):
    for j in range(-1,5):
        a,b=j*50+(i%2)*25,i*25
        k=rng.randrange(-20,14)
        d.rounded_rectangle((a+1,b+1,a+49,b+24),2,fill=(223+k,211+k,199+k),outline='#c4bba6')
paste(11,mortar,6)
glass=stock('#afdcde',5)
g=ImageDraw.Draw(glass,'RGBA')
for i in range(14):
    a=rng.randrange(-19,300)
    b=rng.randrange(9,76)
    g.polygon([(a,0),(a+b,0),(a+b-200,n),(a-200,n)],fill=(240,252,242,rng.randint(8,54)))
for i in range(-1,9):
    a=i*30
    b=rng.randint(80,179)
    g.rectangle((a,b,a+29,n),fill=(34,69,93,rng.randint(120,220)))
    for j in range(b+10,n,19):g.rectangle((a+4,j,a+16,j+8),fill=(255,214,148,rng.randint(31,120)))
def panes(kind):
    # A diffuse suggestion of shelves and sunlight behind the reflected glass.
    # Darkening the top implies a lintel shadow, leaves sky reflections subtle.
    seed=Random(61321+kind)
    hue=['#91b8bb','#6799a3','#809ca2','#5d858a','#849590'][kind]
    pane=stock(hue,weight=4)
    d=ImageDraw.Draw(pane,'RGBA')
    if kind in (0,4):
        for i in range(20):
            a=12*i
            light=(218,203,171,seed.randrange(40,118))
            d.polygon([(a,0),(a+11,0),(a+6+(1 if i<10 else 10),n),(a,n)],fill=light)
        d.rectangle((109,0,123,n),fill=(32,57,55,97))
    elif kind in (1,3):
        for row in range(4):
            b=76+row*53
            d.rectangle((0,b,n,b+4),fill=(51,44,39,134))
            for k in range(10):
                a=k*25+seed.randint(1,6)
                h=seed.randint(19,40)
                c=seed.choice([(139,77,47,115),(69,81,71,142),(195,161,100,120),(51,76,84,142)])
                d.rounded_rectangle((a,b-h,a+17,b),3,fill=c)
                d.rectangle((a+4,b-h-6,a+14,b-h),fill=(45,55,56,96))
                d.rectangle((a+1,b-16,a+16,b-5),fill=(232,197,141,69))
    else:
        d.rectangle((0,0,n,58),fill=(21,45,55,90))
        for j in range(9):d.line((0,26+j*4,n,26+j*4),fill=(239,224,168,67),width=1)
        for a in [33,103,174]:
            d.rounded_rectangle((a,134,a+46,201),15,fill=(65,57,50,139))
            d.rectangle((a+19,201,a+27,243),fill=(42,47,47,156))
            d.rectangle((a-4,175,a+50,189),fill=(33,46,49,113))
    for j in range(8):
        a=seed.randrange(-63,292)
        b=seed.randrange(4,52)
        d.polygon([(a,0),(a+b,0),(a+b-151,n),(a-151,n)],fill=(224,238,217,seed.randrange(9,37)))
    d.rectangle((0,0,n,13),fill=(22,39,49,49))
    d.rectangle((0,0,11,n),fill=(29,41,47,52))
    return pane
paste(12,panes(0),4)
shutter=stock('#e5e6de')
d=ImageDraw.Draw(shutter)
for i in range(21):
    b=i*12
    d.rectangle((0,b,n,b+4),fill='#c2c1ad')
    d.line((0,b+5,n,b+5),fill='#85816e',width=2)
    d.line((0,b+7,n,b+7),fill='#ffffef')
paste(13,scar(shutter),4)
# Condensation from a drain and clumps of dark moss.
wet = np.clip((1-np.abs(x*2-1)+roll(23,3)*.18+roll(64)*.06)**3*1.35,0,1)
paste(14,np.stack([plaster]*3,-1)-wet[...,None]*np.array([105,77,97]),6)
paste(15,np.stack([plaster]*3,-1)-np.clip(peel+.74,0,1)[...,None]*np.array([124,95,149]),12)
# Shop leaf signs. These are names of ordinary goods, not brands.
titles = [
    ('理  发', '#1d5158', '#f8e1ac'), ('日用杂货', '#c64533', chalk),
    ('海味干货', '#164864', '#f8d89d'), ('水  产', '#f6e1ad',indigo),
    ('衣物洗护', '#326670',chalk), ('手工面', '#5a352c','#ecb957'),
    ('针线布料', '#f5ca74', ink), ('竹木陶器', '#144942', chalk),
    ('鲜 鱼','#397478',chalk), ('洗 衣','#ca4c33',chalk),
    ('干 货','#233e53',chalk), ('老 街','#ece3c2','#773328')
]
for i,(title,bg,fg) in enumerate(titles):
    im=stock(bg)
    d=ImageDraw.Draw(im)
    d.rectangle((5,15,n-6,n-16),outline=fg,width=3)
    for a in [11,n-11]:
        for b in [28,n-28]: d.ellipse((a-4,b-7,a+4,b+7),fill=fg)
    text(im,title,(24,41,n-24,n-40),fg,bold=2)
    paste(16+i,scar(im,360),4)
# Faded customer notes. Full phrases fit even if partly folded.
for i,rows in enumerate([
  ('多谢帮忙','缝好衣袖'),('明天来取','蓝雨伞'),('请留两斤','新鲜青菜'),('麻烦代收','小包裹'),
  ('小猫找到啦','谢谢大家'),('明早取衣','别忘带票'),('有空过来','喝茶呀'),('借把雨伞','明天归还')]):
    im=stock(['#f1d99f','#f9b397','#b6d4cb','#f3e9ca'][i%4])
    d=ImageDraw.Draw(im)
    for y0 in (116,203): d.line((14,y0,230,y0),fill='#a87762',width=1)
    for j,txt in enumerate(rows): text(im,txt,(17+j*10,46+85*j,n-17,106+85*j),ink)
    paste(28+i,im,4)
for i,(title,subtitle) in enumerate([('寻 物','一把蓝伞'),('通 知','管道检修'),('招 领','钥匙一串'),('旧物交换','周末在此')]):
    im=stock(['#ece1c3','#f0b797','#c1d7cc','#f6d59c'][i],12)
    text(im,title,(37,15,n-37,62),vermilion,False)
    text(im,subtitle,(27,81,n-27,110),ink)
    d=ImageDraw.Draw(im)
    d.line((14,73,n-14,73),fill='#976431')
    for row in range(7):
        for line in range(rng.randint(9,17)):
            a,b=14+13*line,130+row*14
            d.line((a,b,a+7,b+rng.randrange(3)),fill='#6c6655',width=rng.randint(2,5))
    paste(36+i,scar(im,750),6)
# Shop posters, handwritten price cards, labels on packages.
im = stock('#d9432c',11)
d = ImageDraw.Draw(im)
d.ellipse((14,54,230,168),fill=chalk)
for i,(u,v) in enumerate([(72,122),(94,97),(128,117),(165,96)]):
    d.ellipse((u-23,v-14,u+23,v+14),fill=['#d36b30','#f1ae3d'][i%2],outline='#9a4429',width=2)
    d.polygon([(u,v-11),(u+12,v-24),(u+22,v-20)],fill='#39836a')
text(im,'今 日 上 新',(21,12,222,48),chalk,bold=2)
text(im,'鲜 果',(50,178,194,220),chalk,bold=2)
paste(40,scar(im),4)
for i,tag in enumerate(['青 菜','时 鲜','干 货','手 作']):
    im=stock('#f7ebc3')
    text(im,tag,(16,32,n-16,n-35),ink,True,4)
    paste(41+i,scar(im,120),5)
im=scar(stock('#e8dac0'))
text(im,'衣',(27,47,n-27,n-47),'#743922',True,3)
paste(45,im,6)
for i,s in enumerate(['026','128','018','061']):
    im=stock('#e7d6ac')
    text(im,s,(14,43,n-14,n-41),'#77503e',False,2)
    paste(46+i,scar(im,400),5)
im=stock('#eae8d0')
text(im,'水产运单',(13,10,n-11,53),indigo,False)
d=ImageDraw.Draw(im)
for j in range(4):
    d.rectangle((11,62+26*j,n-11,88+26*j),outline='#54676d',width=2)
    d.line((89,62+26*j,89,88+26*j),fill='#54676d',width=2)
for i in range(14,220,5):
    d.line((i,184,i,221),fill=ink,width=rng.randint(1,4))
paste(50,scar(im),4)
for i,(a,b) in enumerate([('施工','慢行'),('门口','暂存'),('洗熨','价目'),('早七','晚九'),('换季','清洗')]):
    im=stock('#ecdfad' if not i else '#d5c8a3')
    text(im,a,(26,19,n-26,105),vermilion,False,3)
    text(im,b,(30,132,n-30,219),ink,True,3)
    paste(51+i,scar(im,700),6)
# Dry food packet, plaster flake decal, barrel stamp, faux enamel.
for i,txt in enumerate(['盐','茶','米','糖','酱','醋']):
    im=stock(['#e5d7a6','#67a08e','#da7456'][i%3])
    d=ImageDraw.Draw(im)
    d.ellipse((35,26,209,206),fill=chalk,outline=ink,width=3)
    text(im,txt,(57,52,184,182),ink,True,3)
    paste(56+i,im,4)
im=stock('#594639')
text(im,'排 水',(13,50,n-12,n-53),'#b59d79',False,5)
paste(62,im,7)
paste(63,226+roll(24)*7+roll(n)*15,4)
for i,cell in enumerate([24,25,26,55],start=1):paste(cell,panes(i),3)
OUT.parent.mkdir(parents=True,exist_ok=True)
atlas.save(OUT,quality=88,subsampling=0,optimize=True)
print('Atlas',OUT,OUT.stat().st_size)

