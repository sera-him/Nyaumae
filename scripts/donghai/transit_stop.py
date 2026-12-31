"""Street furniture at Happiness Estate. Every moving element has local axes."""
from transit_mesh import *

STOP='01 · 幸福小区 • 候车亭'
SIGN='02 · 站牌与时刻联动'
SHELTER=(-8.18,-.32,-3.25,-.68)
PAVING=.06
def grime(p,w,h,normal='front',count=14):
    # Vertical rain tracks and small glass wipe marks.
    for i in range(count):
        x,y=RNG(-.47,.47)*w,RNG(-.36,.42)*h
        z=.0001*(i%3)
        a,b=RNG(.0008,.003),RNG(.012,min(.12,h*.3))
        face([shifted(p,x+dx,y+dy,z,normal) for dx,dy in ((-a*.7,-b),(a*.7,-b),(a,.0),(-a,0))],rng.choice((0xF3EADC,0xB7D3D0,0x82918B)), 'haze')
        if i%4==0:disk(shifted(p,x,y-b,z+.0001,normal),.0028,.0048,CLOUD,normal,'haze',7)
def sleeve(p,w,h,art,n='front',lit=False):
    # A folded enclosure with separate anodised reveal, ageing paper and glass.
    panel(shifted(p,z=-.04,n=n),w,h,.064,INK,.025,'m',n)
    frame(shifted(p,z=-.002,n=n),w,h,.025,.04,SILVER,'trim',n,.033)
    frame(shifted(p,z=.010,n=n),w-.044,h-.044,.008,.014,OIL,'m',n,.02)
    sheet(shifted(p,z=.008,n=n),w-.052,h-.052,art,n=n,ma='night' if lit else 'print')
    patch(shifted(p,z=.015,n=n),w-.057,h-.057,0xB6D1C9,n,'glass',.009)
    for t in (-1,1):
        for u in (-1,1):bolt(shifted(p,t*(w*.5-.021),u*(h*.5-.021),.018,n),.006,n,rng.choice((SILVER,FOG,RUST)),True)
    grime(shifted(p,z=.016,n=n),w-.057,h-.057,n)
    peel(shifted(p,0,-h*.5+.015,.019,n),w-.08,.018,n)
def lamp(x,y,z,w,ma='lamp'):
    panel((x,y,z),w,.148,.059,0x5C706F,.036,'m','down')
    panel((x,y-.036,z),w-.045,.104,.038,0xECD9A8,.028,ma,'down')
    for sign in (-1,1):
        box(x+sign*(w*.5-.033),y-.04,z,.048,.043,.12,SILVER,'trim')
    for j in range(9):
        p=(x+RNG(-.4,.4)*w,y-.0557,z+RNG(-.036,.036))
        disk(p,RNG(.001,.006),RNG(.002,.005),0x846854,'down','m',6)
def shelter():
    with part(STOP,'ShelterTrusses',tags=['wg2b-0002','wg2b-0405','wg2b-0557','wg2b-1005','wg2b-1105','wg2b-1405']):
        for x in (-7.98,-.52):
            panel((x,.134,-2.58),.52,.54,.148,0xB4AEA0,.045,'matte','top')
            panel((x,.217,-2.58),.393,.396,.028,0x5C6966,.043,'trim','top')
            for i in (-1,1):
                for j in (-1,1):bolt((x+i*.144,.239,-2.58+j*.146),.022,'top',BRASS)
            panel((x,1.41,-2.58),.287,.303,2.36,0x2B5263,.052,'m','top')
            panel((x,.41,-2.58),.304,.32,.361,0x264355,.042,'m','top')
            panel((x,.592,-2.58),.30,.315,.035,0x92B6AE,.04,'trim','top')
            peel((x,.302,-2.417),.26,.127,count=23)
            sheet((x,1.814,-2.4278),.24,1.40,'patina',0x557E82,ma='print')
            for j in (-1,1):
                p=(x+j*.125,2.285,-2.48)
                # Tapered gusset under a gull-wing cantilever with exposed pins.
                prism(p,[(-.223,-.14),(-.13,-.34),(.04,-.28),(1.077,.258),(.612,.258),(-.225,.17)],.055,TEAL,n='right')
                for z,y in ((-.11,-.181),(.025,.05),(.598,.165)):
                    bolt((x+j*.155,2.285+y,-2.48+z),.026,'right' if j>0 else 'left',SILVER)
            panel((x,2.564,-1.954),2.54,.134,.244,INK,.037,'m','right')
            panel((x,2.485,-2.72),.413,.35,.047,BRASS,.036,'trim','top')
        # Glass is truly open between stiles; edges have a separate rubber seal.
        for k in range(5):
            x=-7.17+k*1.46
            frame((x,1.41,-2.866),1.458,2.245,.035,.058,0x37525C,rr=.013)
            patch((x,1.41,-2.866),1.39,2.182,0x8EC6C5,ma='glass')
            grime((x,1.418,-2.861),1.39,2.139,count=22)
            for h in (1.115,1.14):
                box(x,h,-2.851,1.39,.013,.005,0xBBCEB8)
            for j in range(7):
                disk((x-.563+j*.186,1.182,-2.852),.014,.014,CREAM,ma='haze',num=7)
        for x in (-7.989,-.51):
            frame((x,1.583,-2.12),1.27,1.875,.037,.062,TEAL,'m','right',.052)
            patch((x,1.584,-2.12),1.197,1.804,0x729D9E,'right','glass',.009)
            grime((x+.008,1.584,-2.12),1.188,1.79,'right',10)
            panel((x,1.579,-1.485),.083,.095,1.974,0x274857,.021,'m','top')
            panel((x,.612,-1.485),.133,.135,.135,0x45706A,.025,'m','top')
            for y in (1.09,1.12):
                box(x,y,-2.08,.012,.011,1.085,CREAM)
        # Rolled canopy: trapezoidal clerestory strips alternate with enamel.
        for i in range(10):
            x=-8.31+.405+i*.81
            for u,v in ((-3.195,-2.803),(-2.802,-1.305),(-1.304,-.775)):
                light=u==-2.802
                a,b=(2.69+(u+3.195)*.048,2.69+(v+3.195)*.048)
                c=0x93C5BD if light else 0x375B6B
                ma='pc' if light else 'm'
                pts=[(x-.41,b,v),(x+.41,b,v),(x+.41,a,u),(x-.41,a,u)]
                face(pts,c,ma)
                if not light:face([(xx,yy-.034,zz) for xx,yy,zz in pts][::-1],0x4C7478,'m')
            for j in range(3):
                z=RNG(-2.698,-1.38);y=2.69+(z+3.195)*.048
                disk((x+RNG(-.33,.33),y-.002,z),RNG(.011,.029),RNG(.007,.016),0xBAD3C7,'down','glass',8)
        for i in range(11):
            x=-8.31+i*.81
            panel((x,2.651,-1.978),2.42,.12,.067,0x446472,.03,'m','right')
            rod((x,2.695,-3.213),(x,2.816,-.782),.039,0x496D78,'m',6)
        for z,y in ((-3.19,2.67),(-.731,2.777)):
            panel((-4.25,y,z),8.342,.173,.142,0x294957,.055)
            box(-4.25,y+.029,z+.073,8.21,.026,.017,0xDDA467)
            box(-4.25,y-.091,z+.046,8.214,.088,.034,0x526962)
            box(-4.25,y+.072,z-.084,8.30,.06,.111,OIL)
            box(-4.25,y+.132,z-.148,8.334,.064,.024,0x4A6671)
            for x in (-8.261,-7.22,-5.66,-4.25,-2.85,-1.3,-.23):
                panel((x,y,z+.039),.065,.204,.104,0x35635E,.011)
                bolt((x,y+.018,z+.092),.011,'front',RUST)
            for j in range(27):
                x=RNG(-8.08,-.49)
                face([(x-.042,y+.116,z-.091),(x+.031,y+.124,z-.085),(x+.05,y+.149,z-.12)],rng.choice((CEDAR,RUST,0x8E8746)), 'm')
        for x in (-8.138,-.36):
            pipe([(x,2.86,-.82),(x,2.682,-.884),(x,2.566,-2.66),(x,2.49,-2.953),(x,.252,-2.953),(x,.132,-2.922),(x,.114,-2.813)],.043,0x527472,'trim')
            for y in (.318,1.202,2.228):post(x,-2.953,y,.045,.052,SILVER,'trim')
        # Main enamel name and hand-fitted corner returns.
        panel((-4.25,2.608,-.677),3.582,.466,.106,CREAM,.11,'m')
        sheet((-4.25,2.608,-.620),3.42,.393,'main')
        for x in (-5.98,-2.52):
            bolt((x,2.64,-.613),.018,'front')
            bolt((x,2.534,-.613),.018,'front')
        for x in (-7.15,-5.69,-4.24,-2.78,-1.33):
            lamp(x,2.552,-1.72,1.07,'lamp' if x in (-5.69,-2.78) else 'glow')
        sleeve((-7.982,1.453,-2.262),.4,.6,'small')
        sleeve((-.52,1.467,-2.262),.4,.6,'info',lit=True)
        # Low gutter beneath the rear downpipes.
        for x in (-8.114,-.371):
            box(x,.061,-2.97,.46,.008,.28,0x24323B,'matte')
            for k in range(10):box(x-.197+k*.044,.068,-2.97,.021,.01,.29,0x5C6C69,'trim')
    with part(STOP,'BenchJoinery',tags=['wg2b-0052','wg2b-0351','wg2b-0502','wg2b-0701','wg2b-1205','wg2b-1305','wg2b-1355','wg2b-1552','wg2b-1652']):
        for bx in (-5.405,-3.095):
            for t in (-1,1):
                x=bx+t*.785
                panel((x,.095,-2.363),.138,.51,.064,0x36535B,.034,'m','top')
                for z in (-2.527,-2.20):bolt((x,.129,z),.019,'top',BRASS)
                # Cast metal bracket with hollow centre and curved arm rest.
                pipe([(x,.107,-2.535),(x,.346,-2.524),(x,.38,-2.477),(x,.38,-2.254),(x,.34,-2.217),(x,.108,-2.217)],.042,0x25545B,'m',7)
                pipe([(x,.4,-2.202),(x,.392,-2.536),(x,.427,-2.578),(x,.889,-2.665)],.038,0x2C5E63,'m',7)
                pipe([(x,.394,-2.192),(x,.635,-2.199),(x,.677,-2.243),(x,.675,-2.547),(x,.596,-2.617)],.025,TEAL,'m',6)
                panel((x,.696,-2.385),.086,.42,.041,PINE,.036,'m','top')
                sheet((x,.7175,-2.385),.081,.368,'wood',0xE3B77B,'top','worn')
                for y,z in ((.153,-2.219),(.337,-2.219),(.642,-2.202)):
                    disk((x,y,z+.041),.021,.013,RUST)
                    bolt((x,y,z+.046),.011,'front',SILVER)
            rod((bx-.805,.231,-2.093),(bx+.805,.231,-2.093),.024,SILVER,'trim')
            panel((bx,.223,-2.462),1.55,.121,.105,CEDAR,.012)
            panel((bx,.272,-2.316),1.506,.179,.031,PINE,.013,'m','top')
            sheet((bx,.288,-2.316),1.49,.16,'wood',0xB67C51,'top','wood')
            for u in (-1,1):
                panel((bx+u*.762,.213,-2.143),.082,.137,.164,CEDAR,.02)
            for i in range(4):
                z=-2.197-i*.108
                def tint(u,v,i=i):
                    edge=blend(0xA56540,0xD48A55,i/4)
                    return blend(edge,0xFFD191,(sin(pi*u)**1.3)*.95)
                panel((bx,.453,z),2.121,.099,.054,CEDAR,.023,'m','top')
                # Three varnish zones with progressively polished centre.
                for l,r,m in ((.0,.29,'wood'),(.29,.71,'worn'),(.71,1.,'wood')):
                    sheet((bx+(l+r-1)*1.041,.4806,z),2.082*(r-l),.095,'wood',lambda u,v,l=l,r=r:tint(l+u*(r-l),v),'top',m,5,1,crop=(l,.13*i,r,.44+.13*i))
                for u in (-1,1):bolt((bx+u*.786,.481,z),.009,'top',BRASS,True)
                if i<3:
                    box(bx,.468,z-.054,2.062,.014,.008,0x645548,'matte')
                    for _ in range(9):
                        x=bx+RNG(-.999,.999)
                        disk((x,.476,z-.054),RNG(.002,.016),.003,rng.choice((0xD2C1A8,0x988877,0xB49A74)),'top','matte',5)
            for i in range(3):
                y=.592+.123*i
                z=-2.572-i*.022
                panel((bx,y,z),2.121,.109,.052,CEDAR,.019)
                sheet((bx,y,z+.0266),2.089,.105,'wood',lambda u,v,i=i:blend((0xA9623B,0xC67C41,0xA36C4B)[i],0xEFBB7B,sin(u*pi)),'front','wood',9,1,crop=(0,i*.2,1,.46+i*.2))
                for t in (-1,1):bolt((bx+t*.785,y,z+.027),.011,'front',BRASS,True)
    # WG2B-1652: retain the original existing shelf board. The removable small pouch
    # fits the .179m-deep shelf and leaves clearance below the .426m seat underside.
    # No duplicated bench and no change to the original seating or newspaper.
    x,z=-5.12,-2.316
    with part(STOP,'BenchShelfPouch',(x,.288,z),['wg2b-1652']):
        panel((x,.335,z),.31,.094,.142,0xC1A17D,.019,'matte')
        panel((x,.338,z+.067),.272,.065,.018,0xB28F6B,.012,'matte')
        pipe([(x-.135,.349,z+.078),(x-.122,.313,z+.078),(x+.122,.313,z+.078),(x+.135,.349,z+.078)],.0027,0x785C43,'matte',5)
        rod((x-.124,.384,z),(x+.124,.384,z),.0039,0x7A7263,'trim',7)
        panel((x+.075,.386,z-.012),.026,.006,.023,BRASS,.003,'trim','top')
        pipe([(x-.047,.363,z+.075),(x-.041,.387,z+.073),(x+.034,.387,z+.073),(x+.047,.363,z+.075)],.005,0x877052,'matte',6)
    with part(STOP,'NewsFold',(-5.508,.483,-2.513),['wg2b-1079','wg2b-1129']):
        sheet((-5.508,.488,-2.366),.264,.324,'paper',n='top',cols=8,rows=11,bend=lambda u,v:(.01*sin(v*2),0,.018*(1-v)**2+.014*sin(u*4+1)*(1-v)))
    with part(STOP,'NewsUnder'):
        for i in range(3):
            sheet((-5.531+i*.008,.482+i*.0009,-2.34),.258,.321,'paper',n='top')
    with part(STOP,'AdCase',tags=['wg2a-2303','wg2b-0251']):
        x,y,z=-7.126,1.448,-2.696
        panel((x,y,z-.06),1.246,1.729,.116,INK,.061)
        frame((x,y,z),1.231,1.713,.068,.081,0xA5AF9B,'trim',rr=.076)
        frame((x,y,z+.02),1.112,1.593,.021,.037,0x43525A,'m',rr=.03)
        patch((x,y,z+.024),1.068,1.55,0xFFF8CE,ma='lamp')
        for sign in (-1,1):
            box(x+sign*.503,y,z+.035,.036,1.465,.022,0xF5E9B2,'lamp')
            for u in (-.7,-.34,.34,.7):bolt((x+sign*.58,y+u,z+.042),.015,'front',BRASS,True)
            for u in (-.475,0,.475):bolt((x+u,y+sign*.819,z+.042),.011,'front',FOG,True)
            peel((x,y+sign*.825,z+.041),1.064,.044,count=23)
            peel((x+sign*.588,y,z+.041),.031,1.562,count=29)
            for i in range(9):
                patch((x+sign*.487,y+RNG(-.63,.63),z+.049),RNG(.007,.023),RNG(.015,.065),RAG)
        patch((x,y,z+.106),1.116,1.565,0xABD5CA,ma='glass')
        frame((x,y,z+.073),1.168,1.632,.029,.074,0x536B69,'trim',rr=.044)
        grime((x,y,z+.108),1.086,1.524,count=29)
        for xx,yy in ((.346,-.43),(.292,-.51)):
            for j in range(4):
                pipe([(x+xx+(.003*j+.007)*cos(k*.28),y+yy+(.003*j+.012)*sin(k*.28),z+.109) for k in range(-5,7)],.0009,CREAM,'haze',3)
    def curled(u,v):
        t=max(0.,(u-v-.73)/.27)**2
        return (-.035*t,.032*t,.048*t+.0038*sin(u*11+v*6))
    for name,art in (('Soda','bottle'),('Coast','poster')):
        with part(STOP,'Ad'+name,(-7.126,1.448,-2.643)):
            sheet((-7.126,1.448,-2.643),.98,1.418,art,0xEEDDCF if name=='Soda' else WHITE,ma='poster',cols=14,rows=18,bend=curled)
        if name=='Coast':parts[-1].hide_render=True
    with part(STOP,'ScheduleCase',tags=['wg2b-0002','wg2b-0601']):
        x,z=-1.416,-2.676
        panel((x,1.485,z-.063),1.323,.912,.117,TEAL,.056)
        frame((x,1.485,z),1.312,.889,.043,.072,SILVER,'trim',rr=.062)
        sheet((x,1.544,z+.009),1.205,.694,'time',ma='night')
        patch((x,1.544,z+.021),1.21,.699,0xC5E0D6,ma='glass')
        grime((x,1.544,z+.023),1.17,.58,count=17)
        for t in (-1,1):
            for u in (-1,1):bolt((x+t*.63,1.485+u*.421,z+.037),.011,'front',SILVER,True)
        blind((x,2.164,z),1.377,.325)
        sheet((x,.878,z+.003),1.173,.135,'last')
        box(x,.878,z-.009,1.18,.152,.018,INK)
    for name,art,p,w,h,m in (('Forecast','forecast',(-1.416,2.164,-2.637),1.274,.226,'screenF'),
                              ('TimeHint','forecast',(-1.416,1.128,-2.658),1.19,.096,'screenT')):
        with part(STOP,name,p):sheet(p,w,h,art,ma=m)
def blind(p,w,h):
    x,y,z=p
    panel((x,y,z-.022),w,h,.118,0x263C45,.036)
    frame((x,y,z+.024),w+.01,h+.01,.034,.043,0x586E68,'trim',rr=.045)
    patch((x,y,z+.045),w-.055,h-.055,0x9AAFA7,ma='glass')
    for k in (-1,1):
        for j in (-1,1):
            bolt((x+k*(w*.5-.023),y+j*(h*.5-.023),z+.051),.007,'front',FOG,True)
        peel((x+k*(w*.5-.022),y,z+.049),.027,h*.83,count=13)
    grime((x,y,z+.047),w-.056,h-.071,count=8)

def press(name,p,w,h,art,n='front',design=''):
    """Rigid channel, independently deformable page held by four fasteners."""
    panel(shifted(p,z=-.041,n=n),w+.059,h+.059,.058,0x425659,.026,'m',n)
    frame(shifted(p,z=-.003,n=n),w+.064,h+.064,.027,.025,SILVER,'trim',n,.028)
    for i in (-1,1):
        for j in (-1,1):
            bolt(shifted(p,(w*.5+.009)*i,(h*.5+.009)*j,.012,n),.008,n,BRASS,True)
    with part(SIGN,name,p,[design]):
        sheet(p,w,h,art,n=n,ma='foil',cols=16,rows=12,bend=lambda u,v:(0,0,.0035*(sin(u*6+v*3)+1)*sin(v*pi)*sin(u*pi)+.008*max(0,(u-v-.79)/.21)**2))
    hall=shifted(p,z=.011,n=n)
    for i in range(6):
        x,y=RNG(-.43,.43)*w,RNG(-.41,.41)*h
        line=[shifted(hall,x,y,0,n),shifted(hall,x+.044,y+.004,0,n)]
        pipe(line,.00065,CLOUD,'haze',3)
def stop_sign():
    x,z=.619,-.372
    with part(SIGN,'BusMast',tags=['wg2b-0001','wg2b-0802','wg2b-1003','wg2b-1052','wg2b-1352','wg2b-1653','wg2b-1753']):
        panel((x,.162,z),.512,.442,.204,0xB6B19F,.038,'matte','top')
        sheet((x,.16,z+.2212),.441,.186,'asphalt',0xB6AFA0)
        panel((x,.272,z),.294,.294,.034,0x526E70,.034,'trim','top')
        for a in (-1,1):
            for b in (-1,1):
                ring((x+.104*a,.292,z+.097*b),.021,.0045,RUST,'top','trim',9,4)
                bolt((x+.104*a,.295,z+.097*b),.016,'top',SILVER)
        panel((x,1.611,z),.141,.141,2.68,0x8FA6A1,.014,'trim','top')
        panel((x,.447,z),.168,.167,.329,INK,.021,'m','top')
        panel((x,.625,z),.173,.172,.034,AMBER,.021,'m','top')
        peel((x,.406,z+.085),.145,.189,count=21)
        for a in (-1,1):
            box(x+a*.074,.484,z+.078,.017,.352,.018,0x686D5E,'trim')
            for y in (.363,.56):bolt((x+a*.074,y,z+.087),.007,'front',BRASS)
            panel((x+.26*a,.104,z-.153),.205,.203,.088,0xA69D8A,.027,'matte','top')
        # At stop front the sign itself is enamel; only the separate lower strip glows.
        panel((x,2.314,z+.079),.684,1.012,.118,TEAL,.056)
        frame((x,2.314,z+.139),.656,.992,.022,.023,SILVER,'trim',rr=.047)
        sheet((x,2.314,z+.142),.6,.9,'name',ma='foil')
        for i in (-1,1):
            for j in (-1,1):
                bolt((x+.296*i,2.314+.46*j,z+.158),.009,'front',FOG,True)
            box(x+.305*i,2.312,z+.153,.006,.79,.006,0xBCE2AA,'lamp')
        panel((x,1.826,z+.154),.579,.043,.071,0xB2BBAA,.011,'m')
        box(x,1.8,z+.162,.532,.014,.048,LEMON,'lamp')
        blind((x,3.026,z+.035),1.486,.301)
        press('PlasticA',(x,1.477,z+.165),.619,.366,'time',design='wg2b-1095')
        press('BackMap',(x,1.466,z-.175),.523,.324,'map','back','wg2b-1145')
        panel((x,2.322,z-.107),.608,.896,.075,0x536C6C,.032,'m','back')
        sheet((x,2.322,z-.146),.576,.861,'info',n='back')
        peel((x,2.114,z-.148),.477,.615,'back',28,(RAG,0xDFD4BA,0xB2A783))
        for y in (1.235,1.698,2.739):
            box(x,y,z-.091,.608,.045,.043,0x5D7374,'trim')
            for t in (-1,1):bolt((x+.252*t,y,z-.114),.013,'back',SILVER,True)
        # Low tactile strip with individual raised cells.
        panel((x,1.067,z+.129),.382,.174,.036,0x90AAA5,.019,'trim')
        for i,code in enumerate((17,19,44,13,54,0,15,53,44,29,15)):
            for k in range(6):
                if code & (1<<k):
                    bolt((x-.16+i*.026+(k//3)*.009,1.06-(k%3)*.012,z+.148),.0033,'front',CREAM)
        sheet((x,1.108,z+.149),.318,.055,'main')
        # Independent chalk-grey transit notice outside the timetable post.
        panel((-.518,1.453,-2.829),.398,.581,.201,0x476967,.029,'m','back')
        press('PlasticNotice',(-.518,1.452,-2.995),.335,.50,'notice','back','wg2b-1295')
    with part(SIGN,'LastScreen',(x,3.026,z+.074),['wg2b-0951']):
        sheet((x,3.026,z+.074),1.401,.212,'forecast',ma='screenL')
    with part(SIGN,'DirectionConsole'):
        a,b=2.126,-2.29
        for i in (-1,1):
            t=a+.656*i
            panel((t,.102,b),.307,.387,.087,0x7B847D,.033,'matte','top')
            panel((t,1.092,b),.089,.104,1.936,TEAL,.025,'m','top')
            for k in (-1,1):bolt((t,.15,b+k*.117),.014,'top',BRASS)
            peel((t,.254,b+.053),.065,.169,count=12)
        panel((a,1.554,b),1.571,1.303,.201,INK,.077)
        frame((a,1.554,b+.095),1.562,1.292,.042,.037,TEAL,'m',rr=.066)
        patch((a,1.554,b+.105),1.479,1.209,0xBBCEC1,rr=.03)
        sheet((a,2.061,b+.115),1.387,.154,'main')
        press('PlasticB',(1.768,1.738,b+.177),.626,.367,'time',design='wg2b-1445')
        press('TransferLegend',(2.481,1.738,b+.177),.63,.367,'summary',design='wg2b-1345')
        panel((1.767,1.25,b+.137),.664,.441,.044,0x385566,.031)
        for i in (-1,1):
            bx=1.767+i*.292
            panel((bx,1.25,b+.179),.046,.368,.089,0x6C8277,.016)
            for k in (-1,1):bolt((bx,1.25+k*.141,b+.225),.01,'front',BRASS,True)
        rod((1.44,1.25,b+.248),(2.099,1.25,b+.248),.016,0xAE9768,'trim')
        for i in (-1,1):
            rod((1.767+i*.276,1.25,b+.248),(1.767+i*.312,1.25,b+.248),.035,RUST,'trim')
            ring((1.767+i*.288,1.25,b+.248),.034,.006,BRASS,'right','trim',9,4)
        sheet((1.767,1.06,b+.163),.493,.067,'last')
        # Pressure glass beside a separate shoulder screw and spring selector.
        bolt((2.212,1.73,b+.222),.028,'front',FOG,True)
        frame((2.48,1.25,b+.128),.677,.444,.022,.044,0x6E7E76,'trim',rr=.034)
        sheet((2.48,1.25,b+.134),.625,.385,'map',ma='foil')
        for i in (-1,1):
            bolt((2.479+i*.291,1.418,b+.145),.008,'front',BRASS)
        # Rear: reverse face remains readable from the public path.
        frame((a,1.554,b-.112),1.522,1.224,.042,.035,0x537470,'trim','back',.061)
        sheet((a,1.57,b-.116),1.43,.847,'map',n='back')
        sheet((a,1.068,b-.117),1.409,.154,'cover',n='back')
        for i in range(8):
            patch((a+RNG(-.66,.66),RNG(1.998,2.11),b-.122),RNG(.016,.052),RNG(.025,.063),0xC3AF84,'back')
    with part(SIGN,'FlipSlat',(1.767,1.25,-2.042),['wg2b-1195']):
        p=(1.767,1.25,-2.042)
        panel(p,.536,.237,.026,0x273F42,.016)
        sheet(shifted(p,z=.0135),.519,.22,'flip')
        # Reverse lettering is upright when the user flicks the lower edge over.
        sheet(shifted(p,z=-.0135),.519,.22,'flipback',n='back',crop=(1,1,0,0))
        peel(shifted(p,z=.014),.486,.195,count=14,colors=(0xAFA67C,0xC3B37A,0x7A7260))
    with part(SIGN,'DirectionTab',(2.212,1.73,-2.063)):
        prism((2.212,1.73,-2.062),[(-.045,-.019),(.089,-.016),(.089,-.034),(.151,0),(.089,.034),(.089,.016),(-.05,.019)],.017,RED)
        bolt((2.212,1.73,-2.052),.014,'front',BRASS,True)
        peel((2.273,1.729,-2.051),.062,.025,count=6)
def build():
    shelter()
    stop_sign()
