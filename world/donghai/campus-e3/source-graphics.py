from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys,random
d=Path(sys.argv[1]);d.mkdir(parents=True,exist_ok=True)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def sign(n,size,title,body,bg,fg):
 w,h=size;i=Image.new('RGB',size,bg);p=ImageDraw.Draw(i);r=random.Random(55)
 for _ in range(int(w*h/60)):
  x=r.randrange(w);y=r.randrange(h);c=i.getpixel((x,y));p.line((x,y,x+r.randrange(1,6),y),fill=tuple(max(0,v-r.randrange(1,8)) for v in c))
 p.rounded_rectangle((5,5,w-6,h-6),radius=11,outline=fg,width=3)
 p.text((w*.5,h*.36),title,font=ImageFont.truetype(font,min(int(h*.42),int((w-32)/len(title)))),fill=fg,anchor='mm')
 p.text((w*.5,h*.76),body,font=ImageFont.truetype(font,int(h*.16)),fill=fg,anchor='mm')
 i.save(d/(n+'.png'))
sign('room',(600,180),'阅览角','校区候选设置 · 非正式命名','#e6d8bb','#385e58')
sign('basket',(360,180),'归还篮','借阅流程演示','#d5ded3','#46675e')
sign('shelves',(400,180),'图书陈列','书目未核准 · 样件','#eadcb6','#6a5642')
sign('folio',(400,290),'阅览记录','空白练习页 ｜ 候选样件','#eae2ce','#496762')
sign('book',(300,420),'练习本','借还流程样件','#77958d','#f5efe0')

