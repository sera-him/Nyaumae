"""Original W24F candidate signs as actual physical textures. Nothing is a claimed timetable."""
from pathlib import Path
import sys, random
from PIL import Image, ImageDraw, ImageFont
out=Path(sys.argv[1]);out.mkdir(exist_ok=True,parents=True)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def face(file,heading,body,foot):
    w,h=512,320;im=Image.new('RGB',(w,h),'#e2d9bd');d=ImageDraw.Draw(im)
    rr=random.Random(24)
    for i in range(1600):
        x,y=rr.randrange(w),rr.randrange(h);c=rr.randrange(183,222);d.point((x,y),fill=(c,c-6,c-19))
    d.rectangle((13,13,w-14,h-14),outline='#546b65',width=3)
    d.rectangle((21,21,w-22,81),fill='#405d5c')
    d.text((256,51),heading,fill='#f8edd2',anchor='mm',font=ImageFont.truetype(font,36,index=2))
    for i,line in enumerate(body):d.text((256,112+i*49),line,fill='#294b4a',anchor='mm',font=ImageFont.truetype(font,27,index=2))
    d.line((38,264,474,264),fill='#7b8b77',width=2);d.text((256,286),foot,fill='#685c45',anchor='mm',font=ImageFont.truetype(font,16,index=2))
    im.save(out/file,optimize=True)
face('weather.png','天气公告',['当前场景天气：待同步','海况风力：待现场确认','不据此判断启航'], '东海候船平台 · 候选公告')
face('schedule.png','候船班次表',['航线：待核定','班次：待核定','请以现场公告为准'],'候选支线 · 未绑定实际航线')
face('adjust.png','班次调整告示',['方向：待核定','时段：待核定','请查现场公告'],'不代表任何实际停航通知')
