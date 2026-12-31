from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import random
p=Path(__file__).resolve().parent/'output'/'notices.png'
I=Image.new('RGB',(1024,1024),'#c5bc9d');d=ImageDraw.Draw(I)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
F=lambda x,b=False:ImageFont.truetype(bold if b else font,x,index=2)
# rental sheet: no price/actual contact
d.rectangle((4,4,509,1019),fill='#eee6d4');d.rectangle((21,20,493,123),fill='#76674b');d.text((256,70),'房屋租赁信息',font=F(44,1),anchor='mm',fill='#fff9ec')
d.line((42,145,476,145),fill='#907d65',width=4)
for y,t in [(192,'合租  |  单间'),(274,'临街铺面（候选）'),(374,'房源方向：附近街巷'),(487,'联系电话：待填写')]:d.text((42,y),t,font=F(33),fill='#3f3b31')
d.rectangle((95,617,420,849),outline='#93836a',width=5);d.line((256,617,256,849),fill='#93836a',width=4);d.line((95,735,256,735),fill='#93836a',width=4);d.text((256,878),'示意草图 · 非真实房源',font=F(29),anchor='mm',fill='#77654c')
d.text((256,966),'信息栏 · 电话占位',font=F(26),anchor='mm',fill='#74674f')
# safety sign: real readable non-specific message.
d.rectangle((516,4,1019,509),fill='#efefdf');d.rectangle((536,22,1000,107),fill='#547467');d.text((768,64),'社区安全提示',font=F(43,1),fill='#fffef0',anchor='mm')
d.polygon([(649,159),(580,278),(718,278)],fill='#c0a458',outline='#595d4e',width=5);d.line((649,197,649,244),fill='#464b42',width=10);d.ellipse((644,252,654,262),fill='#464b42')
d.text((742,163),'保持通道',font=F(30,1),fill='#46594c');d.text((742,210),'整洁畅通',font=F(30,1),fill='#46594c')
d.text((768,345),'请勿在楼道堆放杂物',font=F(37),anchor='mm',fill='#45514a');d.text((768,441),'文明生活 · 守护邻里',font=F(30),anchor='mm',fill='#6d7466')
# service board multi-column contents, only safe contact placeholder.
d.rectangle((516,516,1019,1019),fill='#ddd0b4');d.rectangle((531,531,1004,612),fill='#6b7763');d.text((767,571),'社区便民服务栏',font=F(39,1),anchor='mm',fill='#fff7e6')
for box,title,lines in [((542,631,761,990),'便民事项',['环境卫生','公共维修','信息咨询']),((776,631,993,990),'联系方式',['服务点','电话：待填','请现场咨询'])]:
 d.rectangle(box,fill='#eae4d4',outline='#a99a80',width=2);x0,y0,x1,y1=box;d.text(((x0+x1)//2,y0+47),title,font=F(27,1),anchor='mm',fill='#4d6251')
 d.line((x0+14,y0+91,x1-14,y0+91),fill='#b6a68b',width=2)
 for k,s in enumerate(lines):d.text((x0+17,y0+121+k*61),s,font=F(27),fill='#555447')
# gentle paper noise; thin restrained edges, not external imagery.
random.seed(23)
for i in range(4600):
 x=random.randrange(1024);y=random.randrange(1024);r,g,b=I.getpixel((x,y));k=random.choice([-5,-3,2,4]);I.putpixel((x,y),tuple(max(0,min(255,z+k))for z in (r,g,b)))
I.save(p,optimize=True)
