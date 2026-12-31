"""Rear of the existing shelter. Reuse the hand-painted, previously unused third of the transit atlas.
Faces look toward the public rear walkway, not through the original glass. Units: metres."""
from transit_mesh import *
GROUP="09 · 候车亭背面 / 原画复用"
def back(x,y,z,w,h):
    panel((x,y,z+.027),w,h,.042,0x384E55,.035,'m','back')
    frame((x,y,z),w,h,.019,.016,0x748A86,'trim','back',.026)
    for sy in [-1,1]:
        for sx in [-1,1]:
            bolt((x+sx*(w/2-.018),y+sy*(h/2-.018),z-.010),.006,'back',BRASS,True)
    # Rear plates are fixed through steel saddles to the shelter frame.
    for sy in [-1,1]:
        box(x,y+sy*h*.31,z+.066,w*.99,.035,.09,0x53635C,'trim')
def cards():
    x,y,z=-3.28,1.52,-2.989
    with part(GROUP,'B_HelpMagnetBoard',(x,y,z),['wg2b-0624']):
        back(x,y,z,1.10,.63)
        panel((x,y,z+.004),1.055,.567,.011,0x84998B,.011,'m','back')
        for j,(dx,dy,key,pigment) in enumerate(((.228,.116,'slip0',RED),(-.193,.10,'slip2',YELLOW),(.174,-.110,'slip4',TURQ))):
            xx,yy=x+dx,y+dy
            def curl(u,v):
                return (.003*(1-v),.003*u,.009*(u**4)*(1-v)**3+.0015*sin(u*8)*v)
            sheet((xx,yy,z-.009-j*.0004),.424,.197,key,n='back',cols=8,rows=5,bend=curl)
            for k in [-1,1]:
                profile((xx+.153*k,yy+.071,z-.015),[(.016,0),(.015,.005),(.011,.009),(.001,.0095)],pigment,'back','m',12)
        peel((x+.40,y-.21,z-.001),.11,.03,'back',15)
    x,y,z=-4.89,1.47,-2.99
    with part(GROUP,'B_ChalkSlate',(x,y,z),['wg2b-0674']):
        back(x,y,z,1.04,.64)
        sheet((x,y,z-.003),.989,.579,'slate1',n='back')
        # Real, projected U-channel tray: separate lip, bottom, two stub end caps.
        box(x,y-.327,z-.035,.970,.013,.083,0x607572,'trim')
        box(x,y-.314,z-.075,.970,.037,.013,0x92A9A1,'trim')
        for dx in (-.473,.473):
            box(x+dx,y-.312,z-.039,.017,.042,.079,0x82938B,'trim')
        for xx,yy,zz,c in ((-.24,.0,.0,0xEAE5C5),(.11,0,.006,0xADC6AD),(.19,.0,-.005,0xF5E6C1)):
            rod((x+xx,y-.306,z-.039+zz),(x+xx+.054,y-.306,z-.044+zz),.007,c,'matte',9,.0055)
        panel((x+.31,y-.292,z-.038),.095,.026,.039,0x554E41,.008,'m','top')
        peel((x+.32,y+.305,z-.011),.32,.012,'back',19)
        # The original chalk artwork says "请看右侧挂钩". Give that line a real object.
        px=x-.582
        box(px,y+.057,z+.038,.13,.245,.14,0x59716F,'trim')
        for dy in (-.033,.13):bolt((px,y+dy,z-.035),.007,'back',BRASS,True)
        pipe([(px,y+.074,z-.031),(px,y+.037,z-.058),(px,y+.04,z-.088),(px,y+.068,z-.105)],.007,BRASS,'trim',8)
        ring((px,y+.017,z-.087),.027,.0029,SILVER,'back','trim',20)
        ring((px,y-.014,z-.086),.014,.0044,BRASS,'back','trim',15)
        box(px+.001,y-.049,z-.086,.012,.054,.006,BRASS,'trim')
        for dy in [-.067,-.058]:box(px-.005,y+dy,z-.086,.020,.007,.006,BRASS,'trim')

    x,y,z=-6.58,1.52,-2.993
    with part(GROUP,'B_WalkWayfinder',(x,y,z),['wg2b-0757']):
        # An independently standing guide in the rear footprint rather than a floating picture.
        for dx in (-.38,.38):
            panel((x+dx,.094,z+.035),.18,.19,.062,0x87928C,.025,'matte','top')
            box(x+dx,.75,z+.035,.046,1.34,.049,TEAL,'m')
            for d in (-1,1):bolt((x+dx+d*.055,.127,z+.035),.009,'top',BRASS)
        back(x,y,z,.99,.628);sheet((x,y,z-.003),.932,.563,'directions',n='back')
        peel((x+.355,y-.276,z-.004),.155,.026,'back',10)
    x,y,z=2.126,1.545,-2.423
    with part(GROUP,'B_ServiceSummary',(x,y,z),['wg2b-0655']):
        # On rear of direction console; do not cover the original route map:
        # narrow duplicate information wings sit OUTSIDE the console on its east side.
        x=3.228
        box(x,1.241,z+.067,.051,1.17,.052,TEAL)
        box(2.989,1.688,z+.056,.536,.04,.063,TEAL)
        box(2.989,1.338,z+.056,.536,.04,.063,TEAL)
        back(x,y,z,.73,.466)
        sheet((x,y,z-.006),.682,.407,'routes',n='back',ma='foil',cols=14,rows=7,bend=lambda u,v:(0,0,.012*(u**4)*((1-v)**6)))
        peel((x-.319,y-.192,z-.009),.047,.018,'back',6)
def build():cards()
def mast():
    # A small plate at reading height, clamped to the existing post. No imaginary lines added.
    x,y,z=.301,1.095,-.236
    with part(GROUP,'B_AccessPlate',(x,y,z),['wg2b-0207','wg2b-0704']):
        for yy in (y-.079,y+.081):
            box(.440,yy,-.359,.405,.035,.039,0x52665E,'trim')
            box(.278,yy,-.306,.036,.038,.127,0x52665E,'trim')
        panel((x,y,z),.445,.226,.027,0x678987,.016,'trim')
        sheet((x,y+.052,z+.0143),.392,.085,'main',ma='print')
        # Raised numerals: number sign dots 3456, 0 dots 245, 6 dots 124.
        # Real six-dot layout: pitch 2.5mm, 6.2mm between braille cells.
        for i,code in enumerate((60,26,11)):
            for d in range(6):
                if code & (1<<d):
                    dot=(x-.055+.0062*i+.0025*(d//3),y-.035-.0025*(d%3),z+.014)
                    profile(dot,[(.00080,-.00055),(.00080,0),(.0007,.00035),(.00048,.00062),(.00013,.00076)],0xF1DE9C,'front','trim',12)
                    disk(shifted(dot,z=.00076),.00013,.00013,0xF1DE9C,'front','trim',12)
        for dx in [-.205,.205]:
            for dy in [-.095,.095]:bolt((x+dx,y+dy,z+.014),.0038,'front',SILVER)
        # Reciprocal speaker grille holes visually separate from the raised cells.
        for i in range(6):
            for j in range(3):
                disk((x+.135+i*.006,y-.035-j*.006,z+.0137),.0017,.0017,INK,'front','m',8)
        ring((x+.063,y-.045,z+.0152),.025,.003,OIL)
    pt=(x+.063,y-.045,z+.017)
    with part(GROUP,'B_AccessButton',pt,['wg2b-0207']):
        profile(pt,[(.021,0),(.021,.006),(.017,.009),(.0001,.010)],0xDCC27B,'front','m',18)
        for i in (0,1,2):box(pt[0]-.007+i*.006,pt[1],pt[2]+.010,.002,.007+i*.004,.001,0x494E4D)
    x,y,z=1.042,2.701,-.296
    with part(GROUP,'B_LineFlag',(x,y,z),['wg2b-0301']):
        for yy in (y-.085,y+.085):box(.920,yy,z-.028,.429,.033,.044,0x70857A,'trim')
        panel((x,y,z),.284,.284,.022,TEAL,.018)
        sheet((x,y+.014,z+.0118),.259,.135,'number',ma='print')
        for dx in (-.123,.123):
            for dy in (-.123,.123):bolt((x+dx,y+dy,z+.013),.0044,'front',FOG,True)
        peel((x+.004,y-.121,z+.012),.221,.009,count=16)
def build():cards();mast()
