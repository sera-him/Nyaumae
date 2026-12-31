# W23P 旧停车场维修三轮摩托与匿名维修师傅（候选交接）

仅两个原设计：wg2b-0006、wg2b-0029。来源原文与原始分片 SHA 在 `source-selection.json`；严禁把候选位置、衣服、面貌、话语当原著 canon，不新增其他原ID。旧停车场、凉棚、遗留物 wg2b-0043 均不改。此包是可正式整合的候选，不是 E 盘正式安装。

## 核心实物与真实行为

- wg2b-0006：真实三轮货摩（2.60m 车长，1.00×1.30m 木斗），三个车轮、辐条、胎纹、泥点、叉架、方向把、后视镜、排气、发动机散热片、座垫、钥匙候选、油箱、挡泥板、旧化红漆、单侧车把毛巾、木箱焊渣痕；实做开放分层工具箱、钳子/錾子/起子/备用套筒/绕线/静置焊机箱和线圈、真实可动画扳手、游标卡尺、待修水龙头。可从多个面绕行、观察工具，车辆不可驾驶，也无永久拿取/危险明火。
- wg2b-0029：中性匿名修补者（候选旧工装，非正史身份和面貌），可编辑分段关节刚体低面模型，独立身体、头、腿、肩臂和手指；真实 W23P_RepairRoutine 单一自主 10秒clip。取真实扳手→对真实水龙头六角螺帽作转动→放回原工具位→取实际能移动的游标卡尺→比量/移动尺口→放回→恢复。提供真实候选搭话，不假称正史。未实现原细节的擦拭动作、随时段替换待修物、真实维修物理求解；不可将行为标成所有原文细节完成。
- 渲染源仅 Blender 4.3.2 程序模型，未用图像生成。三维可编辑源保留 345 命名mesh与 16 个 NLA track，实际 GLTF 导出为32条活动轨道（静值通道被删除）。

## 资源、路径和正式整合

- `assets/W23P-parking-repair.blend` 是未合批编辑源，保持每部件与NLA，重新打开通过。
- `assets/W23P-parking-repair.glb` 是新增模型，607,384 bytes、14,990 triangles、48 primitives、无新增纹理；SHA 59efc1ec218d74eb42485a22e686f81093dc31d2ccbce6bfe217ef72d88513a9。
- `assets/W23P-parking-combined-candidate.glb` 是原停车场与候选真实无损 append，1,475,440 bytes，SHA 4847f65c40d40a5b0eaafa704112e6622b740167f904e97938403492abb7d729。原 GLB SHA 6557d7dafc6d9b2e44dda77f0192f4393c06fb69f1e1f085413eebc500e157c6；858,332B原BIN全部逐字节前缀，旧节点、网格、材质、索引、属性、纹理图像及sampler、scene根从旧文件原样保留。唯一新增活动缓存同一停车场物理身份，不应同时载两种新版资产。原可编辑base/旧模型保留，不扁平替代其源。
- `assets/proposed-targets.json` 为完整原1+2=3停车目标，old wg2b-0043 描述/坐标完全不变。新0006实体工具箱表面；0029修补者活动胸/上臂射线，动态位置偏差最大0.162m但整个实际轮回均首击人物；新ID不重复旧。
- `src/parkingRepairController.mjs` 提供独立 mountParkingRepair(root, oldController) 及新碰撞块： [4.20,-3.20,1.34,2.70] 与 [5.25,-3.775,.96,1.20]。正式由唯一集成者手工合并至parking.ts，保留原 spawn、old blocks、原 mount旧act及sheltered，新增两块与新控制器；根必须携唯一 W23P_RepairRoutine clip，AnimationMixer 自主循环，由 update(frame.dt) 运行，不走用户触发的 generic pulse/toggle。dispose 停止/uncache唯一动画，原控制器只dispose一次。0029 label=搭话，act候选一句；0006没有额外虚假action。
- 更新 names: 0006 维修三轮摩托停靠点、0029 维修师傅三轮摩托旁检修行为。运行正式target生成和资源revision、预算/模型SHA守卫、浏览器实景验收。不得改变原用户cache/JS上限、C盘/部署/同步私有资料。独立云候选不涉及E盘。

## 实测证明

`evidence/final-numeric-proof.json` PASS，真实 Three.js GLTFLoader + AnimationMixer 与原 V22 travel.ts 函数。仅数值 geometry QA 将贴图像素用空Texture代理，没有简化模型或射线。
- 121个实际时间样本×2新ID×站立和近看首射 484；0006稳定实体工具箱，0029所有相位实际人物上半身。原0043两射线242次与原base完全一致；原路径逐节点相同；全部实际准星选择正确。围车/旧目标/返回实际碰撞体轨迹63.5m逐2.5cm以下步进，旧走廊及四边通行保持。
- 1,858,197个真实模型顶点横向扫掠检查，碰撞块外最大0m。实际手掌/工具握持最大距离0.021075m；实际臂长相对变化0，实扳手旋转约±18°；实际游标尺滑块变位；32条实际clip首末均相同。10秒精确循环由真实Blender导出时刻校正脚本减去一帧偏置，只改时间accessor，不改几何/行为轨道样值。独立 Three controller实际72帧运行，原act/遮棚/新搭话/一次性dispose均验证。
- `evidence/parking-overview.png`、`repair-toolbox.png`、`repair-work-wrench.png`、`repair-measure.png` 是最终精确模型与原停车场实际Blender Cycles渲染，不是网页截图或生成图；采样9、CPU无降噪所以有颗粒，实际形状可核对。
- Linux Chromium wrapper实际无二进制，Playwright已知bundled浏览器也缺，单次下载ECONNRESET后停止。故没有宣称云端浏览器执行成功。`qa/view.html` /`qa/browser.py` 是准备好的真实合成GLB WebGL复验入口，生产真实Browser、缓存/性能和完整E盘门由集成者验证。不能将候选当已正式采用。
- `evidence/append-proof.json`、`blend-reopen.json`、`authoring-kinematics.json`、`final-numeric.log` 提供可复核实据。

## 可复现（独立目录）

先从已授权 Nyaumae-V22-Parking-Repair-Candidate-Input-Pure3D.zip 原样解压至 input/（SHA c35f02fbd47bdac233a9708c92e4ff6c9e4f72d9a4f04341d0256d50eed67c95，原件未重复打包）。three@0.180.0；Node 24（支持 --experimental-strip-types）；Blender4.3.2。
```
blender -b --factory-startup --python src/build_parking_repair.py
python src/normalize_clip_time.py
python src/append_exact_glb.py
node --experimental-strip-types qa/upper-target-search.mjs
node --experimental-strip-types qa/final_verify.mjs
blender -b --factory-startup --threads 4 --python qa/render_blender.py
# 具备正常 Chromium 二进制时：
node --experimental-strip-types qa/extract-travel.mjs
W23P_CHROME=/path/to/chrome python qa/browser.py
```
正式项目仅由总集成者在安全隔离副本重跑后守卫采用。 
