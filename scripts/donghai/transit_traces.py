"""Optional, individually inspectable wear motifs from the 24 source-confirmed
transit candidates. The lettering is intentionally partial, without invented
names, timetable data or added story events.
"""
from transit_mesh import *
import transit_mesh as workshop

SOURCE='08 · 候车亭近景 • 候选痕迹'
SALT=0xE3D1AB
SPLINTER=0xE6B172
PATINA=0x7E8C77
INKED=0x4A4037
HEMP=0xAD8557
@contextmanager
def detail(code,p):
    with part(SOURCE,'LODcut_Tr'+code,p,['wg2b-'+code]):
        yield
    parts[-1]['distance']=6.5
def scuff(p,points,c=INKED,n='front',width=.0011):
    # Opposing highlights and dark grain paths read as a shallow cut.
    line=[shifted(p,x,y,.00043,n) for x,y in points]
    pipe(line,width,c,'m',4)
    line=[shifted(p,x,y-width*1.08,.00052,n) for x,y in points]
    pipe(line,width*.39,SALT,'m',3)
def tear(p,n='front',w=.083,h=.037,c=RAG):
    contour=[]
    for j in range(14):
        a=tau*j/14
        contour.append(shifted(p,cos(a)*w*RNG(.33,.53),sin(a)*h*RNG(.31,.59),.0002,n))
    face(contour,c)
def pitting(p,n='front',r=.009,stud=True,slot=False):
    tear(p,n,r*4.0,r*3.1,0x998775)
    disk(shifted(p,z=.0006,n=n),r*1.49,r*1.37,0xA46E43,n,'m',12)
    disk(shifted(p,z=.00091,n=n),r*1.18,r*1.07,0x514134,n,'m',11)
    if stud:
        profile(p,[(r,.0011),(.992*r,.004),(.817*r,.0059),(.487*r,.0071),(.067*r,.0074)],0x876246,n,'m',11)
        if slot:
            pipe([shifted(p,-r*.61,-r*.22,.0071,n),shifted(p,r*.61,r*.22,.0071,n)],r*.106,0x412D21,'m',4)
        disk(shifted(p,-r*.16,r*.27,.00744,n),r*.28,r*.12,0xDAC290,n,'m',6)
    else:
        disk(shifted(p,z=.0012,n=n),.782*r,.793*r,0x34302A,n,'m',12)
        for _ in range(6):
            x,y=RNG(-.41,.41)*r,RNG(-.61,-.04)*r
            disk(shifted(p,x,y,.0014,n),.138*r,.12*r,0x8C775B,n,'m',5)
    for _ in range(13):
        a,d=RNG(0,tau),RNG(r*1.1,r*2.63)
        disk(shifted(p,d*cos(a),d*sin(a),.0008,n),.104*r,.079*r,rng.choice((0x8D6845,SALT,RUST)),n,'m',5)
def piercings():
    for code,x,y in (('0742',-7.98,.805),('0843',-.52,.892)):
        p=(x,y,-2.4279)
        with detail(code,p):
            hole=1 if code=='0742' else -1
            pitting(shifted(p,-.024*hole,.002,.0),r=.0084,stud=False)
            pitting(shifted(p,.023*hole,.005,.0),r=.0096,slot=True)
            tear(shifted(p,.013*hole,.019,.0024),'front',.038,.022,0x355B63)
            for j in range(6):
                a=RNG(-.044,.054)
                scuff(shifted(p,a,-.03+RNG(-.019,.019)),[(0,0),(.007,.006),(.003,.012)],0x657163,width=.00055)
            for j in range(4):
                xx=.023*hole+.003*j
                face([shifted(p,xx,-.059+.008*j,.00068),shifted(p,xx+.002,-.012,.00068),shifted(p,xx-.002,-.012,.00068)],0x6A5540)
    for code,x,z,r,stud in (('1086',.492,-.208,.0083,False),('1236',.784,-.415,.0103,False),('1436',.632,-.525,.0095,True)):
        p=x,.2644,z
        with detail(code,p):
            pitting(p,'top',r,stud,True)
            pitting(shifted(p,.022,-.001,.0,'top'),'top',r*.52,False)
            for k in range(4):
                a=RNG(-.019,.021); b=RNG(-.018,.016)
                scuff(p,[(a,b),(a+.006,b+.003),(a+.011,b+.0004)],0x776655,'top',.00048)
            peel(shifted(p,z=.0006,n='top'),.056,.032,'top',10,(0xB9AA90,0xC0B398,0xA59A85))
    p=(.619,.839,-.443)
    with detail('0642',p):
        for shape in ([(-.043,.011),(-.007,.012)],[(-.032,.019),(-.034,-.009),(-.009,-.009)],
                      [(-.041,.003),(-.014,.002)],[(-.021,.019),(-.018,-.019)],
                      [(.003,-.014),(.016,.019),(.036,.015),(.021,-.006),(.018,.019)],
                      [(-.047,-.029),(-.014,-.024),(.042,-.026)]):
            scuff(p,shape,0x586150,'back',.00075)
        tear(shifted(p,.028,.006,.0015,'back'),'back',.037,.026,0x94ABA4)
    p=.609,1.205,-.444
    with detail('1186',p):
        patch(shifted(p,z=.0001,n='back'),.112,.07,0xA4A28B,'back')
        tear(shifted(p,.024,.016,.0006,'back'),'back',.059,.037,0xCEBF96)
        pitting(shifted(p,z=.0009,n='back'),'back',.0094,True,True)
        pitting(shifted(p,.031,-.016,.00091,'back'),'back',.0054,False)
        panel(shifted(p,-.039,.025,.003,'back'),.034,.056,.009,0x758679,.003,'m','back')
    # Worn, fragmentary enamel numerals on different mast faces.
    for code,x,y,n in (('1136',.6898,.891,'right'),('1286',.5482,1.106,'left')):
        p=x,y,-.371
        with detail(code,p):
            for k in range(2):
                shape=[(-.012,.022),(.009,.022),(.014,.012),(.012,-.016),(.005,-.021),(-.012,-.016),(-.012,.015)]
                if k and code=='1136':shape=[(.011,.024),(-.012,.02),(-.012,-.018),(.009,-.019),(.009,.002),(-.01,.004)]
                if k and code=='1286':shape=[(-.014,.021),(.013,.022),(-.006,-.022)]
                pipe([shifted(p,a+(-.022 if not k else .019),b,.0005,n) for a,b in shape],.0034,0x6D826D,'m',4)
            peel(shifted(p,z=.0038,n=n),.101,.052,n,23,(0x8C9E93,0x91A294,0xA6AAA1))
            panel(shifted(p,.047,.004,.0041,n),.043,.088,.0094,0x68827B,.006,'m',n)
            pitting(shifted(p,.042,-.022,.009,n),n,.0034,True)
    for code,x,y in (('1336',.618,.766),('1386',.637,1.204)):
        p=x,y,-.3011
        with detail(code,p):
            for j in range(7):
                x1,y1=RNG(-.034,.027),RNG(-.023,.024)
                a=RNG(.004,.014)
                q=shifted(p,x1,y1,.0002*j)
                tear(q,'front',a*2,a*2.246,0xBDB6A0)
                tear(shifted(q,z=.0005),'front',a*1.56,a*1.81,0x9E603F if code=='1336' else 0xC78946)
                disk(shifted(q,z=.0009),a*.19,a*.22,0x80634C,num=6)
            face([shifted(p,-.022,-.022,.003),shifted(p,.042,-.038,.003),shifted(p,.039,-.013,.003)],0x9CA896)
def fuzz(p,direction,length=.026,c=RAG):
    for k in range(7):
        tip=add(p,tuple((v+RNG(-.376,.376))*length for v in direction))
        half=tuple((a+b)*.5+RNG(-.004,.004) for a,b in zip(p,tip))
        pipe([p,half,tip],(.0013,.00085,.00023),shade(c,RNG(.8,1.23)),'m',3)
def knots():
    for code,x,y,turns,sgn,col in (('0792',-6.19,.177,3,-1,HEMP),('0942',-4.62,.282,4,1,RAG),('0992',-2.31,.178,2,1,0x806443)):
        p=x,y,-2.217
        with detail(code,p):
            pts=[]
            for i in range(16*turns+1):
                a=i*tau/16
                pts.append(add(p,(.049*cos(a),(i-8*turns)*.00087,.049*sin(a))))
            pipe(pts,.0064,col,'m',5)
            # Eye loop and two crossings keep the knot recognisable in close-up.
            for k in (-1,1):
                pts=[add(p,(sgn*.012+.016*cos(i*tau/14),k*.013+.016*sin(i*tau/14),.056+.006*sin(i*tau/7))) for i in range(15)]
                pipe(pts,.0056,shade(col,.89 if k<0 else 1.13),'m',5)
            tip=add(p,(sgn*.052,-.044,.068))
            pipe([add(p,(0,.022,.067)),add(p,(sgn*.022,.0,.056)),add(p,(sgn*.037,-.026,.066)),tip],(.0059,.0063,.0051,.0034),col,'m',6)
            fuzz(tip,(sgn*.5,-.66,.21),.025,col)
            fuzz(add(p,(-.011,.011,.062)),(-.67,.44,.27),.024,col)
        # Keep the knots on the side facing away from the footrest brackets.
        parts[-1].rotation_euler.z=sgn*1.033
    # The hemp cushion is close-wound along a rounded rectangular armrest.
    p=(-6.19,.694,-2.318)
    contour=rounded(.098,.062,.021,3)
    with detail('1238',p):
        pts=[]
        for i in range(10):
            for k,(x,y) in enumerate(contour):
                pts.append(add(p,(x,y,(i-4.5+k/len(contour))*.0126)))
        pipe(pts,.0063,0xD0AD71,'m',5)
        tail=add(p,(.076,-.067,.061))
        pipe([pts[-1],add(p,(.052,.021,.059)),add(p,(.069,-.019,.044)),tail],.0052,HEMP,'m',6)
        fuzz(tail,(.17,-.9,.16),.035)
    for code,x,z,col,dir in (('1338',-4.62,-2.302,0xBC8461,1),('1388',-3.88,-2.382,0x718B82,-1),('1438',-2.31,-2.367,0xA99769,1)):
        p=x,.694,z
        with detail(code,p):
            outline=rounded(.096,.058,.018,3)
            verts=[]
            # A bias-cut strip with raised edges, overlapped rounds and ragged ends.
            for i in range(4):
                for j,(u,v) in enumerate(outline):
                    q=add(p,(u,v,(i-1.5+j/len(outline))*.029))
                    a=workshop.piece.vert(add(q,(0,0,-.018+RNG(-.002,.002))))
                    b=workshop.piece.vert(add(q,(0,0,.018+RNG(-.002,.002))))
                    if verts:
                        t,d=verts[-1]
                        workshop.piece.face((t,a,b,d),shade(col,RNG(.86,1.12)),'m')
                    verts.append((a,b))
            for k in range(4):
                pipe([add(p,(u,v+.001,(k-1.5+i/len(outline))*.029+.014)) for i,(u,v) in enumerate(outline)],.0014,shade(col,1.19),'m',4)
            for i in range(6):
                a=add(p,(dir*.042,-.016,.061-i*.006))
                fuzz(a,(dir*.52,-.91,.014),RNG(.018,.051),col)
            pipe([add(p,(dir*.039,.009,.061)),add(p,(dir*.064,-.032,.062)),add(p,(dir*.067,-.07,.037))],(.008,.009,.006),shade(col,.88),'m',6)
def timber():
    with detail('0892',(-4.991,.485,-2.358)):
        p=(-4.991,.485,-2.358)
        # Narrow ticket scrap pushed into an actual gap between slats.
        for s in (-1,1):
            face([add(p,(x,y,s*.0008+z)) for x,y,z in ((-.057,-.012,0),(.058,-.011,0),(.049,.041,.014),(.032,.047,.015),(.027,.042,.013),(-.044,.036,.009))],0xF9E9C9,reverse=s<0)
        for i in range(12):
            patch(add(p,(-.046+.008*i,.031,.0135)),.006,.002,0x459590)
        for j in range(6):
            for k in range(3):
                x=-.036+j*.013
                y=.013+.007*k
                patch(add(p,(x,y,y*.361+.002)),RNG(.004,.012),.002,0x516962)
        fuzz(add(p,(.036,.043,.016)),(.622,.491,.087),.008,0xE7E8D7)
    for code,x,y,z in (('1088',-5.831,.845,-2.589),('1288',-2.973,.713,-2.567)):
        p=x,y,z
        with detail(code,p):
            for k in range(5):
                ax=RNG(-.075,.076)
                scuff(p,[(ax,.024),(ax+.006,.017),(ax+.022,-.008),(ax+.027,-.025)],0x795334,width=RNG(.00063,.0013))
            scuff(p,[(-.078,-.006),(-.026,.003),(.032,.012),(.084,.017)],0x754B36,width=.0014)
            peel(shifted(p,z=.0011),.147,.045,count=9,colors=(0xB47F4F,0xA16B3A))
    for code,x,z in (('1138',-3.294,-2.187),('1188',-2.617,-2.247)):
        p=x,.4814,z
        with detail(code,p):
            points=[(-.131,.002),(-.066,-.002),(-.037,.003),(-.022,-.003),(.006,.002),(.042,-.004),(.111,.004)]
            scuff(p,points,0x613A22,'top',.0015)
            scuff(p,[(-.037,.003),(-.008,.012),(.023,.012)],0x603E26,'top',.00085)
            for j in range(12):
                t=RNG(-.084,.091);d=RNG(.003,.019) if code=='1188' else RNG(.001,.005)
                face([add(p,(t,.0003,0)),add(p,(t+.014,.0004,.003)),add(p,(t+.022,d,-.002))],SPLINTER)
                pipe([add(p,(t,0,.001)),add(p,(t+.014,d*.69,.002)),add(p,(t+.026,d,.007))],(.00087,.00066,.00029),0xD68F47,'m',3)
    p=-6.379,1.513,-2.801
    with detail('1036',p):
        panel(add(p,(.098,0,-.019)),.532,.284,.034,0x678783,.014)
        for i in (-1,1):pitting(add(p,(.316,i*.111,.0003)),r=.0058,slot=True)
        scuff(p,[(-.138,.024),(.053,.024),(.103,.026)],0x414941,width=.006)
        scuff(p,[(-.027,.081),(-.105,.024),(-.023,-.027)],0x4F564A,width=.005)
        for j in range(3):
            x=.149+j*.052
            scuff(p,[(x,.036),(x+.029,.036),(x+.015,.019),(x+.018,-.015)],0x54655B,width=.0018)
            scuff(p,[(x-.005,.009),(x+.034,.011)],0x596D65,width=.0014)
        tear(add(p,(-.066,-.064,.0035)),'front',.143,.054,0xA7A183)
        peel(add(p,(.129,-.056,.002)),.304,.045,count=18,colors=(0x809585,0x8C9D89,0x5B6862))
def build():
    piercings()
    knots()
    timber()
