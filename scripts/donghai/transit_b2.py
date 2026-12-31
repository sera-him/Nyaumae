"""Second pass, all original paint and materials. Add geometry, not a second copy of the original coach."""
from transit_mesh import *
G='10 · 候车站修缮'
def plate(p,w,h,key,n='front',crop=(0,0,1,1),lit=False):
    panel(shifted(p,z=-.024,n=n),w,h,.039,0x567572,.017,'m',n)
    frame(shifted(p,z=-.002,n=n),w,h,.011,.021,0x9AA39B,'trim',n,.021)
    sheet(shifted(p,z=.012,n=n),w-.025,h-.026,key,n=n,ma='night' if lit else 'foil',cols=12,rows=6,crop=crop,bend=lambda u,v:(0,0,.002*sin(u*pi)*sin(v*pi)+.009*max(0,u+v-1.6)**2))
    for i in (-1,1):
        for j in (-1,1):bolt(shifted(p,i*(w/2-.010),j*(h/2-.011),.014,n),.004,n,BRASS,True)
    peel(shifted(p,w*.19,-h*.46,.008,n),w*.56,.010,n,12)
def attach(p,w,h,d=.1,n='front'):
    for sign in (-1,1):
        p1=shifted(p,0,sign*h*.35,-d*.5,n)
        panel(p1,w*.8,.038,d,0x657B70,.012,'trim',n)
def fixtures():
    # Existing mast side, small sign installed in its own distinct local panel.
    p=(1.27,.68,-2.103)
    with part(G,'B2_Courtesy',p,['wg2b-0608']):
        attach(p,.53,.38,.22);plate(p,.253,.377,'notice')
    p=(.825,1.505,-.368)
    with part(G,'B2_TravelTips',p,['wg2b-0908']):
        attach(p,.30,.29,.25,'right');plate(p,.30,.29,'community','right')
    p=(1.000,1.989,-.355)
    with part(G,'B2_AdBlank',p,['wg2b-1152']):
        attach(p,.275,.34,.35,'right')
        panel(shifted(p,z=.004,n='right'),.275,.34,.026,0xC0C8BD,.011,'m','right')
        sheet(shifted(p,z=.018,n='right'),.238,.301,'asphalt',0xE9E9D5,'right','print')
        frame(shifted(p,z=.020,n='right'),.274,.339,.017,.024,0x728279,'trim','right',.014)
        for y in (-.13,.13):
            for x in [-.107,.107]:bolt(shifted(p,x,y,.036,'right'),.004,'right',BRASS)
        # Old tape residue follows the inner edge; no fake advertising.
        for k in range(17):
            patch(shifted(p,RNG(-.106,.106),RNG(.12,.14),.031,'right'),RNG(.006,.018),.006,0xCBB58A,'right','m')
    # A rear-facing glass sandwich independent of the original painted large sign.
    p=(.19,2.268,-.533)
    with part(G,'B2_SafePoster',p,['wg2b-0806']):
        attach(p,.265,.54,.117,'back');plate(p,.265,.54,'info','back',crop=(0,.31,1,1))
        patch(shifted(p,z=.026,n='back'),.237,.508,0xB8C8BF,'back','glass',.018)
        for y in [.05,.041,.033]:
            pipe([shifted(p,.057+cos(i*.3)*.013,y+sin(i*.3)*.021,.027,'back') for i in range(16)],.00055,CREAM,'haze',4)
    # Separate fixed end-point route strip under the existing direction console.
    p=(2.12,.793,-2.145)
    with part(G,'B2_RouteEnds',p,['wg2b-0507']):
        attach(p,1.334,.22,.14);plate(p,1.334,.27,'routes',crop=(0,.42,1,.77))
        # End-point band is a real inset strip with its own final route dot.
        box(p[0],p[1]-.095,p[2]+.016,1.215,.014,.005,TEAL)
        disk((p[0]+.583,p[1]-.094,p[2]+.021),.021,.021,CREAM,'front','m',14)
        ring((p[0]+.583,p[1]-.094,p[2]+.023),.021,.004,TEAL,'front','m',16,5)
    # Physical balance-check box. It does not debit or invent an actual top-up.
    p=(3.65,.66,-2.05)
    with part(G,'B2_ChargeCabinet',p,['wg2b-0154']):
        panel((p[0],.125,p[2]),.51,.37,.136,0x879B91,.032,'matte','top')
        panel(p,.47,1.16,.29,0x343D44,.062,'m')
        frame((p[0],.855,p[2]+.151),.418,.335,.024,.033,0x51615B,'trim',rr=.025)
        plate((p[0],.418,p[2]+.151),.367,.353,'charge')
        panel((p[0],.689,p[2]+.184),.113,.031,.022,INK,.009)
        frame((p[0],.689,p[2]+.198),.142,.051,.01,.011,0x93A498,'trim',rr=.012)
        for x in (-.17,.17):
            for y in (.22,1.12):bolt((p[0]+x,y,p[2]+.152),.008,'front',BRASS,True)
        for j in range(10):box(p[0],.20+.021*j,p[2]-.147,.28,.008,.006,INK)
    s=(p[0],.876,p[2]+.174)
    with part(G,'B2_ChargeReadout',s,['wg2b-0154']):
        sheet(s,.352,.252,'charge',ma='B2charge')
    p=(p[0],.69,p[2]+.232)
    with part(G,'B2_LookupCard',p,['wg2b-0154']):
        panel(p,.082,.006,.051,0xD4AA6B,.002,'m','top')
        for i in range(4):patch((p[0]-.025+.016*i,p[1]+.0035,p[2]+.01),.008,.017,BRASS,'top')
    # Wall-adjacent hinged lost-key safe. It has actual open walls and a metal latch.
    p=(-2.576,1.37,-3.033)
    with part(G,'B2_KeySafe',p,['wg2b-1055']):
        x,y,z=p;w=.204;h=.183;d=.107
        panel((x,y,z+.026),w,h,.010,0x8C9C94,.011,'m','back')
        for dx in (-w*.48,w*.48):box(x+dx,y,z-.022,.012,h,.104,0x657A72,'trim')
        for dy in (-h*.48,h*.48):box(x,y+dy,z-.022,w,.012,.104,0x687C76,'trim')
        rod((x,y+.02,z-.006),(x,y-.035,z-.019),.006,SILVER)
        ring((x,y-.004,z-.021),.014,.003,BRASS,'back')
        panel((x+.001,y-.048,z-.021),.015,.065,.007,BRASS,.002,'m','back')
        for k in range(9):disk((x+RNG(-.085,.085),y+RNG(-.074,.074),z+.019),.007,.004,RUST,'back')
        rod((x+.099,y-.065,z-.074),(x+.099,y+.065,z-.074),.008,BRASS)
    p=(-2.477,1.37,-3.107)
    with part(G,'B2_KeyLid',p,['wg2b-1055']):
        x,y,z=p;panel((x-.10,y,z),.202,.181,.012,0x87978A,.009,'m','back')
        for q in (-.09,.09):
            bolt((x-.10+q,y+.073,z-.008),.006,'back',BRASS,True)
        peel((x-.10,y-.06,z-.0065),.188,.019,'back',20)
        panel((x-.179,y,z-.014),.036,.054,.016,SILVER,.006,'trim','back')
        ring((x-.183,y,z-.024),.012,.003,OIL,'back')
def door():
    # This frame is on the real rear open sliding leaf; the center is an actual opening,
    # not a luminance/emissive trick. Original clear glass remains behind it.
    x,y,z=8.795,1.938,1.322
    with part(G,'B2_DoorObservationFrame',(x,y,z),['wg2b-1002']):
        frame((x,y,z),.456,.177,.027,.031,0x45514D,'m','front',.029)
        frame((x,y,z+.018),.408,.125,.018,.017,0x596661,'trim','front',.019)
        for dx in (-.217,.217):
            bolt((x+dx,y+.065,z+.02),.005,'front',FOG,True)
            bolt((x+dx,y-.065,z+.02),.005,'front',BRASS,True)
        patch((x,y,z+.004),.365,.086,0xB3CAC2,'front','glass',.015)
        for i in range(17):
            xx=x+RNG(-.17,.17);yy=y+RNG(-.038,.038)
            disk((xx,yy,z+.007),.0018,.0025,0xD8DECE,'front','haze',7)
    p=(7.818,2.319,1.56)
    with part(G,'B2_DoorLightHousing',p,['wg2b-1101']):
        panel(p,.434,.086,.043,0x51655F,.015,'m')
        frame(shifted(p,z=.022),.415,.068,.009,.014,0x879B8B,'trim',rr=.015)
    with part(G,'B2_DoorLight',shifted(p,z=.027),['wg2b-1101']):
        panel(shifted(p,z=.027),.390,.042,.010,0xD9DEC0,.011,'glow')
        for dx in (-.12,0,.12):
            face([(p[0]+dx-.023,p[1]+.013,p[2]+.033),(p[0]+dx+.025,p[1]+.013,p[2]+.033),(p[0]+dx+.001,p[1]-.016,p[2]+.033)],0x57766D)
        peel(shifted(p,z=.034),.351,.006,count=8)
def repair_fragments():
    # Restore a true structural foot under the original ad box and original bench grain.
    for x in (-7.626,-6.626):
        with part(G,'B2_AdFoot_'+str(x).replace('.','_'),(x,.07,-2.72),['wg2a-2403']):
            panel((x,.114,-2.72),.261,.288,.108,0xA8A597,.024,'matte','top')
            panel((x,.178,-2.72),.221,.238,.028,0x776F62,.009,'trim','top')
            panel((x,.365,-2.72),.092,.089,.398,0x6B7C72,.01,'m','top')
            for dx in (-.078,.078):
                for dz in (-.076,.076):bolt((x+dx,.194,-2.72+dz),.014,'top',RUST,True)
            sheet((x,.15,-2.601),.22,.047,'slip0',n='top',ma='print',crop=(0,.02,.98,.10))
            peel((x,.34,-2.668),.083,.278,count=23,colors=(RUST,0x8D6755,0xB8B29A))
    with part(G,'B2_SeatDebris',(-3.203,.482,-2.251),['wg2a-2353']):
        for x,z,sg in [(-3.39,-2.251,1),(-3.32,-2.359,-1),(-3.10,-2.467,1)]:
            pts=[(x-.035,.479,z),(x+.014,.484,z-.023),(x+.044,.484,z+.011),(x+.01,.480,z+.022)]
            face(pts,0x96834B,'matte');rod(pts[0],pts[2],.0009,0xBF9F58,'m',5)
        p=(-3.285,.480,-2.251);rod(p,(p[0]+.027,.488,p[2]+.004),.005,0xD4CBA8,'matte',9,.005)
        rod((p[0]+.027,.488,p[2]+.004),(p[0]+.037,.489,p[2]+.006),.005,0xBD915E,'matte',9)
    with part(G,'B2_RoofGutter',(-5.22,2.79,-.548),['wg2a-2653']):
        x,y,z=-5.22,2.79,-.548
        box(x,y,z,.92,.016,.104,0x806E59,'trim')
        for q in (-.049,.049):box(x,y+.027,z+q,.937,.045,.014,0x78867A,'m')
        for k in range(8):
            xx=x+RNG(-.36,.38);zz=z+RNG(-.034,.028)
            face([(xx-.031,y+.009,zz),(xx,y+.023,zz+.02),(xx+.035,y+.012,zz-.007),(xx,y+.009,zz-.023)],rng.choice((0xAA874D,0x877F44,0xC2A168)),'matte',reverse=True)
        for i in range(14):disk((x+RNG(-.44,.44),y+.009,z+RNG(-.04,.04)),.009,.005,RUST,'top','m',7)
        pipe([(x-.46,y-.006,z),(x-.478,y-.034,z+.011),(x-.542,y-.054,z+.016)],.019,0x87694D,'trim')
def register_readout_material():
    mat('B2charge','Transit_B2Charge',.32,.03,True)
def build():register_readout_material();fixtures();door();repair_fragments()
def opposite():
    # The original 3.5m compact stop belongs to the opposite waiting pavement,
    # distinct from the existing broad 8m Happiness Estate shelter.
    x,z=-4.92,10.82
    with part(G,'B2_CompactShelter',(x,0,z),['wg2a-0007']):
        for dx in [-1.59,1.59]:
            panel((x+dx,.133,z+.38),.40,.39,.145,0xA8A99E,.028,'matte','top')
            panel((x+dx,1.25,z+.38),.102,.102,2.13,0xA0B3AC,.023,'trim','top')
            for s in [-1,1]:
                for t in [-1,1]:bolt((x+dx+s*.124,.21,z+.38+t*.122),.013,'top',BRASS)
            pipe([(x+dx,2.12,z+.38),(x+dx,2.33,z+.21),(x+dx,2.43,z-.74)],.026,0x687E77,'trim')
        frame((x,1.33,z+.389),3.185,1.925,.041,.082,0x5D716D,'trim','back',.039)
        for i in [-1,0,1]:
            patch((x+1.035*i,1.33,z+.388),1.008,1.8,0x99C6BD,'back','glass')
            box(x-1.047+1.047*i,1.33,z+.381,.03,1.82,.043,0x78918A,'trim')
        for dx in [-.76,.76]:
            box(x+dx,.268,z-.026,.06,.43,.076,0x576E66,'trim')
            pipe([(x+dx,.18,z-.18),(x+dx,.40,z-.18),(x+dx,.41,z+.11),(x+dx,.13,z+.11)],.024,0x55786D)
        for i in range(4):
            panel((x,.487,z-.169+i*.112),1.80,.099,.036,0xAB7146,.011,'m','top')
            sheet((x,.5056,z-.169+i*.112),1.76,.093,'wood',0xC18B58,'top','wood')
        for i in range(3):
            yy=.64+.118*i
            panel((x,yy,z+.204),1.80,.106,.043,0xB17D54,.017)
            sheet((x,yy,z+.181),1.771,.095,'wood',0xD9A36E,'back','worn')
        plate((x,2.13,z+.337),1.02,.288,'summary','back')
    with part(G,'B2_CompactCanopy',(x,2.4,z),['wg2a-0103']):
        for i in range(5):
            xx=x-1.40+i*.70
            panel((xx,2.442,z-.23),.69,1.46,.054,0x90BAB2,.012,'pc','top')
            box(xx-.35,2.449,z-.23,.035,.065,1.49,0x465C5F,'trim')
            for j in range(4):disk((xx+RNG(-.29,.29),2.471,z+RNG(-.83,.40)),RNG(.008,.04),RNG(.012,.03),0x8F9F94,'top','matte',7)
        box(x,2.441,z-.965,3.5,.097,.093,0x425D62,'m')
        # Riveted mend to roof corner and seam.
        panel((x+1.47,2.474,z-.762),.34,.32,.007,0x9DB6AF,.012,'trim','top')
        for i in [-1,1]:
            for j in [-1,1]:bolt((x+1.47+i*.13,2.482,z-.762+j*.11),.010,'top')
        panel((x,2.349,z-.532),.76,.129,.086,0x485E61,.022,'m','down')
        panel((x,2.299,z-.532),.713,.098,.027,0xEAD9B5,.018,'lamp','down')
        pipe([(x+1.673,2.438,z-.963),(x+1.72,2.405,z-.82),(x+1.68,2.20,z+.32),(x+1.68,.094,z+.38)],.028,0x657E74,'trim',9)
    p=(x-.918,1.525,z+.318)
    with part(G,'B2_ReverseAdFrame',p,['wg2a-0008','wg2a-2453']):
        panel(shifted(p,z=-.036,n='back'),1.20,.8,.073,0x6F8073,.027,'m','back')
        frame(p,1.20,.8,.037,.048,0x8B8675,'trim','back',.035)
        sheet(shifted(p,z=.021,n='back'),1.126,.722,'poster',n='back',ma='poster',crop=(0,.18,1,.82),cols=16,rows=12,bend=lambda u,v:(0,0,.009*(u**8)*((1-v)**3)))
        patch(shifted(p,z=.038,n='back'),1.127,.726,0xADBCAF,'back','glass',.025)
        peel(shifted(p,z=.026,n='back'),1.13,.739,'back',30)
    p=(x+.936,1.523,z+.319)
    with part(G,'B2_ReverseRoute',p,['wg2a-0157']):
        plate(p,1.23,.798,'routes','back')
    # A sheltered physical sign faces the inbound side of the route.
    with part(G,'B2_ReverseStand',(x+1.92,0,z-.1),['wg2a-0007']):
        panel((x+1.92,.123,z-.1),.359,.321,.12,0xA3A39B,.022,'matte','top')
        panel((x+1.92,1.18,z-.1),.09,.09,2.11,0xA8BAB1,.017,'trim','top')
        plate((x+1.92,2.064,z-.153),.54,.212,'name','back',crop=(0,.53,1,.81))
        plate((x+1.92,1.822,z-.153),.54,.19,'summary','back',crop=(.075,.18,.955,.42))
def signals():
    pts=[(-12.66,-.60),(-7.54,-.60),(-12.66,8.82),(-7.54,8.82)]
    for i,(x,z) in enumerate(pts):
        n='front' if i<2 else 'back'
        p=(x,2.12,z)
        with part(G,'B2_CrossingPole_'+str(i),(x,0,z),['wg2b-0008']):
            panel((x,.13,z),.335,.335,.135,0xA5A592,.03,'matte','top')
            panel((x,1.182,z),.086,.086,2.20,0x7C8A85,.013,'trim','top')
            panel(p,.24,.51,.19,OIL,.022,'m',n)
            for dy in [-.14,.10]:
                frame(shifted(p,0,dy,.105,n),.204,.205,.017,.133,0x3B4C4B,'m',n,.035)
            panel((x,1.125,z),.16,.22,.13,TEAL,.018,'m',n)
            for i2 in [-1,1]:bolt(shifted((x,1.125,z),.050*i2,.088,.067,n),.005,n,BRASS)
        q=shifted((x,1.125,z),0,0,.081,n)
        with part(G,'B2_CrossingKey_'+str(i),q,['wg2b-0008']):
            disk(shifted(q,z=.002,n=n),.028,.028,0xE4B962,n,'trim',18)
            panel(q,.055,.055,.014,0xE3B861,.017,'m',n)
        for state,dy,col in [('Red',.101,RED),('Green',-.125,MINT)]:
            q=shifted(p,0,dy,.125,n)
            with part(G,'B2_Crossing'+state+'_'+str(i),q,['wg2b-0008']):
                disk(shifted(q,0,.054,.002,n),.023,.022,col,n,'glow',14)
                if state=='Red':
                    patch(shifted(q,0,.007,.003,n),.044,.059,col,n,'glow',.009)
                    for a in (-1,1):
                        patch(shifted(q,a*.020,-.056,.003,n),.015,.075,col,n,'glow',.005)
                        patch(shifted(q,a*.037,.003,.003,n),.015,.067,col,n,'glow',.006)
                else:
                    for v in [[(-.012,.029),(.020,-.023),(.063,-.058)],[(-.002,-.015),(-.036,-.046),(-.057,-.081)],[(-.004,.024),(-.035,.004),(-.052,-.019)],[(.003,.025),(.038,.004),(.059,.027)]]:
                        pipe([shifted(q,dx,dy,.004,n) for dx,dy in v],.009,col,'glow',6)
        q=shifted((x,2.475,z),0,0,.103,n)
        with part(G,'B2_Countdown_'+str(i),q,['wg2b-0008']):
            sheet(q,.211,.122,'forecast',n=n,ma='B2signal')
def build():
    register_readout_material()
    mat('B2signal','Transit_B2Signal',.31,.03,True)
    fixtures();door();repair_fragments();opposite();signals()
