import json
from pathlib import Path
targets=[];evidence={}
def add(n,at,stand,eye,nodes,description,action=None):
 id=f'wg2a-{n:04}';row={'id':id,'at':at,'stand':stand,'eye':eye}
 if action:row['action']=action
 targets.append(row);evidence[id]={'nodeNames':nodes.split(','),'implementationEvidence':description}
add(16,[0,2.162,3.046],[0,4.14],[0,2.04,3.8],'W4C_A_DoorFrame,W4C_A_DoorLeft,W4C_A_DoorRight','真实2.1m铝框玻璃双扇、独立可滑支点和传感器；靠近渐开、离开渐闭、实体门碰撞与短提示声（遵从静音），门头/蓝白棚保留。','查看感应门')
add(17,[-4.644,1.258,-.17],[-3.56,-.17],[-4.05,1.44,-.20],'W4C_A_FoodPick,W4C_A_FoodShelf','4层带价签钢货架，不同泡面、饭团、瓶水包装，实际独立样品包装可提到眼前并放回，无库存。','轻提样品')
add(18,[2.43,1.236,-4.71],[2.40,-3.50],[2.42,1.62,-4.13],'W4C_A_Oden','不锈钢格锅实际汤面、格挡、萝卜鱼丸蛋串、插签筒；独立半透明蒸汽在营业时间流动，非食物取用。')
add(19,[3.55,1.31,-4.949],[3.55,-3.53],[3.54,1.47,-4.19],'W4C_A_Checkout','实际台面设备收银屏、扫描枪、按键、零钱盘、打印机；演示扫码灯和小票纸真实伸出，不消费不支付。','演示扫码')
add(20,[4.365,1.317,-.13],[3.18,-.13],[3.82,1.41,-.23],'W4C_A_FridgeRight,W4C_A_FridgeLeft,W4C_A_DrinkFridge','实体竖双玻璃门冰柜、独立铰链，陈列多类瓶水茶汽水、背光层板、凝水珠；开门短雾，关门恢复，物理门碰撞。','打开冷柜门')
add(26,[.60,1.194,1.222],[.65,2.02],[.60,1.38,1.73],'W4C_A_Promotion','约A5+/候选优惠立牌与灰白钢货架价签条；真实贴图字可读，不生成商店正式售价。','读候选促销')
add(27,[-.659,.798,-1.072],[.46,-1.07],[-.15,1.10,-1.13],'W4C_A_BreadPick,W4C_A_PacketShelf','另处真实密封甜面包袋、海苔/小鱼干味零食和瓶水；此样品独立提回，不将食品钢架重复计为同一物件。','轻提面包')
add(29,[2.39,1.365,2.897],[2.36,4.10],[2.35,1.52,3.60],'W4C_A_HoursNotice','玻璃面磨砂营业段与A4候选招夜班告示，纸件和四角胶带有厚度；候选营业时间可读。','读营业告示')
add(30,[-4.66,1.14,3.243],[-4.65,4.32],[-4.65,1.35,3.80],'W4C_A_Takeout','西侧独立窗口悬纸餐袋、订单单条和取餐号、路边明确停靠位；不可取餐袋，骑手NPC仅预留不认领。')
add(77,[4.145,1.028,4.007],[4.145,4.98],[4.25,1.44,4.59],'W4C_A_Chest,W4C_A_ChestLid','独立卧式冷饮柜，玻璃盖实际滑开／合上，内冰棍实物、价目和短期凉雾；不占有货物。','打开冰柜盖')
add(78,[-4.682,.961,-3.44],[-3.57,-3.44],[-4.05,1.24,-3.42],'W4C_A_GrainShelf','杂粮/袋米、食用油、瓶酱油及调料分层，旧金属货架和候选价签，区别主食品架。')
add(116,[-3.57,.922,-5.48],[-3.49,-4.20],[-3.46,1.40,-4.74],'W4C_A_RiceTubs','三只实心开口散粮米桶，颗粒纹理、散米、袋米、各桶标签及有深度的金属小瓢。')
add(117,[4.535,1.230,-5.121],[4.51,-3.58],[4.50,1.59,-4.17],'W4C_A_CandyJars','六透明罐内真实稀疏硬糖、软糖、瓜子，盖与品名贴签，独立可辨货位。')
add(73,[-1.49,1.022,-4.860],[-1.49,-3.73],[-1.50,1.34,-4.35],'W4C_A_WeighCounter','真实电子秤秤盘/候选数值、计算器键盘、三种散装干货和叠纸袋，台面真实尺寸。')
add(75,[.93,1.168,-5.23],[.9,-3.76],[.85,1.48,-4.51],'W4C_A_Packing','独立打包桌、绳卷、纸袋、实物十字捆包与纸箱，非称重台复算。')
add(79,[3.57,.98,1.510],[3.56,.44],[3.52,1.12,1.05],'W4C_A_Trinkets','带真玻璃柜面和五个分格，纽扣/发圈/针线/小玩具/糖果均有原生几何，柜后小镜。')
add(126,[-2.73,.70,1.61],[-2.72,.91],[-2.74,1.10,1.28],'W4C_A_BasketLift,W4C_A_BasketStack','四个真有孔套叠篮及独立顶部篮、提手/小票/标签，真实提篮与放回、不入库存。','提起样篮')
root=Path('out/generated')
(root/'targets-a.json').write_text(json.dumps({'version':1,'district':'market-annex-a','targets':targets},ensure_ascii=False,separators=(',',':'))+'\n')
(root/'target-evidence-a.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2))
rows=json.loads(Path('source-rows.json').read_text());ids={p['id'] for p in targets};a=[p for p in rows['rows'] if p['id'] in ids];assert len(a)==17
(root/'original-rows-a.json').write_text(json.dumps({'sourceFile':'public/local-scene/details/world__world-city-donghai-shop.json','sha256':rows['sha256'],'rows':a},ensure_ascii=False,indent=2))
