"""A neighbourhood primary school and a gym. Design scenarios only, no assumed school identity."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
from garden import tree, planter, lightpost
from interiors import window, bookcase, cushion

setup('东海市 · 放学后（普通小学候选）')
def architecture():
    m=Mesh('Schoolhouse')
    b=m.box
    b(0,-.145,0,30,.256,28,0xc7bca1,'stone')
    b(-5.422,-.059,-2.988,10.319,.126,6.069,0xd5b17c,'wood')
    b(-5.422,3.373,-2.222,10.534,.164,8.004,0xe8d3ac,'wall')
    b(-5.422,1.651,-6.017,10.341,3.302,.183,0xf2e3ba,'wall')
    for x in [-10.521,-.311]:
        b(x,1.65,-3.029,.15,3.329,6.102,0xffefce,'wall')
        b(x,.559,-3.033,.192,1.118,6.102,0x91b6a6,'wall')
    # Split the wall at both doors, the transom and the glazing.
    for x,w in [(-10.044,.937),(-8.279,.684),(-5.113,.515),(-2.919,.789),(-.886,1.378)]:
        b(x,1.65,0,w,3.303,.188,0xf3deae,'wall')
        b(x,.54,0,w,1.08,.204,0x87a597,'wall')
        b(x,.09,0,w,.177,.232,0x566d6c,'stone')
    b(-9.093,2.675,0,.978,1.26,.184,0xffeac8,'wall')
    b(-2.05,2.674,0,1.006,1.261,.184,0xffeac8,'wall')
    for x,w in [(-6.653,2.583),(-4.089,1.572)]:
        b(x,.478,0,w,.956,.185,0x91ad9b,'wall')
        b(x,2.697,0,w,1.198,.185,0xffe3ba,'wall')
        window(m,x,1.532,.035,w,1.143,3)
    b(-9.093,1.023,0,.978,2.046,.072,0xa56b44,'wood',.011)
    b(-9.093,1.581,.042,.607,.574,.03,0x567976,'glaze')
    b(-9.437,1.044,.081,.169,.04,.063,brass,'metal')
    for x in [-2.551,-1.549]:
        b(x,1.055,0,.052,2.11,.245,0x774731,'wood',.005)
        b(x,1.053,.125,.075,2.107,.021,0xa47043,'wood',.005)
    b(-2.047,2.082,0,1.071,.064,.252,0x775136,'wood',.005)
    # Terrazzo arcade. Worn copper ceiling lines run behind the fluorescent housings.
    for i in range(36):
        x=-11.881+i*.649
        for j in range(4):
            b(x,-.029,.314+j*.648,.645,.068,.646,tint(0xc9bdac,U(.91,1.077)),'stone')
    for x in [-10.474,-7.082,-3.69,-.317]:
        b(x,1.664,1.66,.245,3.327,.249,0xf5dcb4,'wall',.015)
        b(x,.49,1.66,.252,.982,.255,0x698980,'paint',.013)
        b(x,.078,1.66,.332,.154,.353,0x526763,'stone',.012)
    for x in [-9.11,-5.107,-2.059]:
        for z in [.819,-1.366,-4.152]:
            b(x,3.223,z,1.147,.078,.222,iron,'metal')
            b(x,3.17,z,1.124,.042,.151,ivory,'light:school',.015)
    b(-5.403,3.334,1.839,10.628,.353,.17,0x396e68,'paint')
    b(-5.403,3.605,1.756,10.676,.22,.209,0xd08252,'paint')
    # Tile ridge, clay ends and a metal rain gutter along the eaves.
    for side in [-1,1]:
        with m.transform((-5.414,4.147,-2.168+side*2.054),tilt=side*.271):
            b(0,0,0,10.817,.116,4.328,0x865541,'stone')
            for i in range(64):
                x=-5.312+i*.169
                m.rod((x,.056,-2.157),(x,.056,2.157),.058,tint(0xa16349,U(.8,1.143)),'stone',7)
    m.rod((-10.875,4.698,-2.168),(.053,4.698,-2.168),.094,0x874e39,'stone',10)
    m.rod((-10.875,3.446,1.993),(.053,3.446,1.993),.064,iron,'metal',10)
    m.sweep([(-10.64,3.446,1.99),(-10.64,3.382,1.801),(-10.64,.234,1.801),(-10.64,.128,1.922)],.05,iron,'metal',9)
    # Front door sideplate with softly worn lacquer and a metal name-card rail.
    b(-2.049,2.414,.105,.784,.243,.044,0x486a63,'wood',.012)
    b(-2.049,2.413,.13,.726,.19,.012,0xf8dea7,'paint')
    for i in range(2):
        m.rod((-2.387+i*.67,2.423,.129),(-2.387+i*.67,2.423,.145),.011,brass)
    # A separate print on the brass plate is positioned via the lower row of the atlas.
    m.stamp(-2.049,2.41,.143,.42,.166,(1152,672,320,116))
    m.finish()

def classroom_door():
    parent=node('ClassDoor',(-2.525,0,.024))
    m=Mesh('OakPanels',parent=parent)
    b=m.box
    # Exactly .95 x 2.05, with an aperture rather than glass over a solid block.
    for x in [.101,.849]:b(x,1.031,0,.202,2.04,.06,0xa56b3d,'wood',.005)
    for y,h in [(.625,1.237),(1.937,.225)]:
        b(.475,y,0,.546,h,.06,0xb17442,'wood',.004)
    for s in [-1,1]:
        for x in [.191,.759]:b(x,1.531,.033*s,.026,.625,.019,walnut,'wood',.004)
        for y in [1.231,1.831]:b(.475,y,.033*s,.59,.027,.021,walnut,'wood',.004)
        b(.478,.663,.032*s,.601,.88,.011,0x955a36,'wood',.005)
        b(.478,.663,.04*s,.557,.829,.01,0xb97b45,'wood',.005)
        b(.475,.103,.032*s,.904,.166,.006,0x82624a,'metal',.002)
        b(.854,.957,.041*s,.073,.194,.019,0x83653c,'metal',.007)
        m.rod((.854,.99,.048*s),(.854,.99,.112*s),.022,brass)
        m.rod((.854,.99,.111*s),(.736,.99,.111*s),.015,0xdeb262)
        m.orb(.734,.99,.111*s,.018,.016,.015,brass,'metal')
        for j in range(28):
            x,y=U(.086,.875),U(.049,.151)
            m.rod((x,y,s*.036),(x+U(.012,.052),y+U(-.006,.006),s*.0363),.0013,choose([0x614c39,0xccc19e]),'paint',4)
    b(.475,1.531,0,.546,.586,.007,0xb1cdca,'glass')
    for j in range(11):
        x=U(.631,.723);y=U(1.317,1.542)
        m.orb(x,y,.004,.009,.017,.0008,0xf5edd1,'glass',7,4)
    for y in [.23,.996,1.819]:
        m.rod((.007,y-.062,.023),(.007,y+.062,.023),.011,brass)
    # Course card on the inside of the door.
    b(.47,.863,-.063,.53,.406,.027,0xe8dbb5,'paper')
    b(.47,.864,-.082,.561,.413,.011,0xf0f4ed,'glass')
    with m.transform((.47,.873,-.079),yaw=pi):
        m.stamp(0,0,0,.502,.373,(0,800,512,384),bend=.004)
    m.finish()
    m=Mesh('ScheduleCase')
    b=m.box
    b(-.961,1.51,.131,.816,.627,.057,walnut,'wood',.01)
    b(-.961,1.51,.161,.762,.576,.014,0xedc681,'wood')
    for sign in [-1,1]:
        b(-.961,1.51+sign*.272,.186,.734,.028,.031,brass,'metal',.003)
        b(-.961+sign*.354,1.508,.181,.013,.535,.031,brass,'metal',.002)
    b(-.961,1.51,.214,.698,.506,.006,0xe4eee9,'glass')
    b(-.912,1.022,.13,.257,.173,.032,ivory,'paper')
    b(-.91,1.12,.146,.079,.046,.001,0xdcc794,'fabric')
    m.stamp(-.912,1.022,.149,.088,.152,(1472,672,64,128))
    for sign in [-1,1]:
        m.rod((-.961+sign*.374,1.793,.147),(-.961+sign*.374,1.793,.171),.009,brass,n=8)
    m.finish()
    for i in range(3):
        m=Mesh('Course'+str(i))
        m.stamp(-.961,1.51,.181,.679,.511,(i*512,800,512,384))
        obj=m.finish()
        if i:obj.location.z=-.103*i;obj.hide_render=True

def desks():
    m=Mesh('FormTwo')
    b=m.box
    # Children face the north wall. Pairs share an aisle.
    for row in range(3):
        for col in range(6):
            x=-8.789+col*1.041+col//2*.338
            z=-3.898+row*1.232
            with m.transform((x,0,z),yaw=U(-.03,.03)):
                b(0,.731,0,.601,.038,.448,tint(0xe9b869,U(.94,1.075)),'wood',.009)
                b(0,.552,0,.551,.021,.39,0x6a8982,'paint')
                b(0,.632,-.188,.554,.147,.021,0x66917f,'paint')
                for s in [-1,1]:
                    b(.268*s,.629,0,.017,.157,.382,jade,'paint')
                    m.sweep([(.224*s,.695,-.151),(.224*s,.079,-.17),(.224*s,.036,-.136),(.224*s,.036,.119),(.224*s,.058,.157),(.224*s,.694,.135)],.017,0x59857e,'metal',6)
                    m.sweep([(.167*s,.006,.294),(.167*s,.41,.32),(.167*s,.408,.55),(.167*s,.01,.584)],.015,0x496c68,'metal',6)
                    m.rod((.167*s,.399,.561),(.167*s,.762,.631),.014,iron,'metal',6)
                b(0,.431,.414,.387,.032,.344,0xcc864e,'wood',.008)
                b(0,.733,.62,.398,.122,.03,honey,'wood',.007)
                for i in range(rng.randrange(1,4)):
                    b(U(-.102,.102),.576+i*.027,.01,.211,.025,.266,choose([ivory,0xbacfc1,clay,0xadbfdb]),'paper')
                if (row+col)%3:
                    with m.transform((.072,.755,0),yaw=U(-.2,.2)):
                        b(0,0,0,.189,.011,.252,choose([0x83b3a9,0xe8d8ab,0xc9a381]),'paper')
                        b(0,.006,-.05,.087,.001,.048,ivory,'paper')
                    m.rod((-.125,.754,-.14),(-.19,.756,.054),.004,clay,'wood',6)
                if row==2 and col==5:
                    for k in range(10):
                        m.rod((-.213+.009*k,.571,.021),(-.178+.009*k,.571,.155),.004,choose([red,blue,leaf,brass]),'wood',6)
                    b(.115,.625,.08,.211,.052,.093,0xb96637,'paint',.012)
                    m.orb(-.205,.629,.043,.036,.042,.028,0xf9e4b4,'paper',7,4)
    m.finish()
    m=Mesh('Blackboard')
    b=m.box
    b(-5.438,1.611,-5.861,3.704,1.316,.112,0x98653f,'wood',.014)
    for j in [-1,1]:
        b(-5.438+j*.906,1.611,-5.784,1.798,1.206,.055,0x244742,'paint',.008)
        b(-5.438+j*1.759,1.607,-5.741,.029,.178,.021,brass,'metal')
    m.stamp(-5.455,1.616,-5.751,1.592,1.09,(0,1184,512,352))
    b(-5.438,.973,-5.738,3.68,.058,.157,0xb8945f,'wood',.008)
    for j in range(15):
        x=U(-6.94,-4.019)
        m.rod((x,1.014,-5.715),(x+.074,1.014,-5.716),.008,choose([paper,0xe2bf70,0xe69c8a]),'matte',6)
    b(-6.22,1.052,-5.723,.199,.082,.088,walnut,'wood',.009)
    b(-6.22,1.025,-5.723,.21,.035,.094,0x9ca195,'fabric',.008)
    b(-3.175,1.575,-5.898,.344,.424,.012,ivory,'paper')
    m.stamp(-3.175,1.575,-5.888,.197,.389,(1472,672,64,128))
    for sign in [-1,1]:
        for j in range(17):
            x=-5.44+sign*U(.81,1.62)
            y=U(1.046,2.049)
            m.rod((x,y,-5.753),(x+U(.03,.166),y+U(.002,.019),-5.752),.004,0x507064,'matte',4)
    bookcase(m,-9.544,0,-5.726)
    m.finish()

def grounds():
    m=Mesh('Playground')
    b=m.box
    b(0,-.042,8.408,29.94,.089,11.184,0x9c5441,'stone')
    for j in range(5):
        b(0,.006,7.425+j*1.203,29.83,.006,.047,ivory,'paint')
    for j in range(4):
        for k in range(3):
            b(-6.245+j*.354,.01,7.971+k*1.203,.038,.003,1.154,ivory,'paint')
    for x in [-12.917,13.548]:
        for j in range(3):
            z=-7.113+5.77*j
            tree(m,x,0,z,U(5.561,7.29),.221,7)
            b(x,.104,z,2.066,.214,1.383,0xae9e86,'stone',.016)
    for x in [-8.889,-4.35,-.644,2.065,7.184,10.824]:
        planter(m,x,.011,.536,1.138)
    for x in [-10.88,11.715]:lightpost(m,x,6.82)
    for j in range(16):
        x=-14.88+1.969*j
        m.rod((x,0,13.158),(x,2.337,13.158),.041,iron)
    for y in [.081,1.136,2.321]:
        m.rod((-14.892,y,13.158),(14.913,y,13.158),.032,jade)
    for j in range(210):
        x=-14.881+.142*j
        m.rod((x,.081,13.158),(x,2.321,13.158),.009,0x41605a,'metal',4)
    m.finish()

def fill():
    area('Classroom skylight',(-5.06,3.1,-2.631),(-5.168,.222,-2.974),155,3.73)
    area('Clerestory',(6.83,5.23,-4.955),(5.6,0,-5.23),553,6.132,(.75,.86,1))
    area('Window fill',(-3.281,2.276,-.199),(-4.243,1.087,-3.083),72,1.796)

if __name__=='__main__':
    from athletics import gym
    architecture(); classroom_door(); desks(); gym(); grounds()
    save('campus',{
        'door':((-3.755,1.633,4.54),(-1.651,1.327,0),32),
        'gym':((3.311,1.562,-2.83),(6.588,1.102,-7.342),25),
        'class':((-1.319,1.467,-1.023),(-5.801,1.208,-4.066),23),
        'school':((-.78,2.32,12.297),(.008,1.814,0),21),
    },fill)
