from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys,random
root=Path(sys.argv[1]);root.mkdir(exist_ok=True,parents=True)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
rng=random.Random(4741)
def panel(name,head,body,accent='#365f5f',size=(512,256),bg='#e9e3d1',paper=True):
    w,h=size;i=Image.new('RGB',size,bg);d=ImageDraw.Draw(i)
    for n in range(w*h//80):
        x=rng.randrange(w);y=rng.randrange(h);rgb=i.getpixel((x,y));d.ellipse((x,y,x+rng.randrange(2,5),y+rng.randrange(1,4)),fill=tuple(max(0,v-rng.randrange(1,11)) for v in rgb))
    d.rectangle((0,0,w-1,h-1),outline=accent,width=3);d.rectangle((12,12,w-12,h-12),outline=accent,width=2)
    title=min(int(h*.32),int((w-32)/max(1,len(head))*0.90))
    f=ImageFont.truetype(font,title);d.text((w*.50,h*.29),head,fill=accent,font=f,anchor='mm')
    lines=body.split('|');f=ImageFont.truetype(font,min(27,max(15,int((w-34)/max(map(len,lines))))))
    for n,t in enumerate(lines):d.text((w/2,h*.60+n*h*.14),t,font=f,anchor='mm',fill='#414c49')
    i.save(root/(name+'.png'))
for key,t,d,a in [('art','美术','一起观察颜色|招募信息待定','#637e86'),('music','音乐','合奏与练习|招募信息待定','#9c6957'),('sports','体育','跑步和球类|招募信息待定','#446862'),('reading','阅读','分享一本书|招募信息待定','#785f46'),('craft','手工','材料和制作|招募信息待定','#735e78')]:
    panel(key,t,d,a,(320,256))
panel('duty','请轻声慢行','保持通道畅通','#406963',(480,192))
panel('arrow_class','二年级   →','教室  ·  方向示例','#406963',(512,256))
panel('arrow_gym','体育馆   →','候选场地导向','#406963',(512,256))
panel('firstaid','＋  急救箱','固定医疗用品箱','#39816b',(480,256),'#f0eee2')
panel('fire','消防器材','请勿遮挡','#9e4d43',(300,256),'#f6eee0')
panel('out','←  疏散出口','示例 · 安装时核准方向','#205c4e',(512,200),'#e0ecd7')
for n in range(1,4):panel('charge'+str(n),'0'+str(n),'充电位 · 未通电','#52615c',(256,196))

