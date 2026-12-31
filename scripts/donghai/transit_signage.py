"""Painted paper, linework and original pictograms on the last third of the
bus atlas. This module is executed by transit_atlas.py inside its own workspace.
No real contact details, organisations or people appear on the notice boards.
"""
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
