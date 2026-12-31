# W24F 原4600设计：东海海堤候船平台，隔离候选
本包只处理原WG2B 42条转归港口的渡口资料，非城市扩展/游乐园拟案，非正式上线。原资料均候选待canon。28实物/行为Focus候选；7同一实体来源（不增点）；7部件/行为保留待核（不闭账）。不计原港164。船只观察，不虚构登乘、真实班次、停航、航线或目的地。详台账 patch/original-id-ledger.json。
 
## 唯一集成负责人
1. 验证 SHA256SUMS、manifest.json 中正式V23港口GLB/164目标/精确travel/targetData/types合同。若基线变化先测，不覆盖共享。原栖潮航线保持。
2. 新区 ferry：asset/ferry.glb 2,403,808B；34,574三角、105模型primitives；雨时6实例共享原几何共111。距上限7916B。Blend含可编辑53网格及贴图。2826B不可变目标JSON仅28原ID。runtime/ferryController.ts只负责局部动作，patch/runtime-props.json供Street；Place/入口/loader/缓存/旧港links/帧字段由集成者统一换入。
3. 新区原港实际南步道进入：旧 at[0,.00399999981,13.3], stand[0,12.45], reach1.45；新spawn[0,-11.8,π]；北返 at[0,.008,-13.3], stand[0,-12.45], reach1.45，实际水泥石带首射线 W24F_Platform_0007_1/W24F_Platform_0007 face570 / W24F_Salt_worn_cement，回旧[0,12.45,0]。不能以按钮/图标代替步道。入口地垫.04m、北端石带.008；雨晴高程一致。实际无障碍键盘waypoints在manifest routeWeather/routeSchedule（每≤4cm真实几何采样）。原港老目标/控制、天气、栖潮不变。
4. controller mountFerry(root,targets)区域一次；传真实 f.weather='clear'|'rain'|'mist'，f.rain>.06为檐滴/积水；晴雾未提供时公告待同步。五坐位固定朝东 yaw=-π/2；0708实际龙头act开关、真实水流、dispose关闭并还原；1203动态近摄用actionView；船仅浮动、系缆和跳板实际端点自适应。
5. Blender复开、10张实际Cycles低采样渲染（非浏览器）、28×5=140实际射线、五座实射线、1920水面阻挡、真实天气公告三态Canvas像素、雨滴遮雨/龙头开关/船端跟随已过。见 evidence/ray-and-action-proof.json。一次正常Chromium launch exit127缺实际binary，不重复。Three使用精确V23 travel、targetData及真实GLB；Node不解码GLB位图，Blender真实贴图呈现、动态公告Skia真实像素。唯一集成者仍须正式机验证键盘实际UI、旧目标、往返、GPU预算、冷离线、SHA守卫和全站构建。如果门失败保正式基线，不称候选已落地。
 
## 可复现
解压根cwd；Node 24.24、Three 0.180.0、@napi-rs/canvas、Noto Sans CJK SC、Blender 4.3.2。只引用已批准且SHA一致的原port_mesh.py，不复制旧工程。contract在patch/base-contract.json。
- 重建：将原port_mesh.py放source/，SHA见manifest；可执行 python source/make_ferry_signs.py source/signs（已附三张源PNG）。FERRY_OUT="$PWD/work/rebuild" FERRY_SIGNS="$PWD/source/signs" blender -t 1 -b -P source/build_ferry.py；或直接打开asset/ferry.blend编辑。不同环境重导字节可能不同；封存exact GLB无需重建。
- 测试：原V23精确travel.ts、targetData.ts、types.ts放work/src/game/openWorld/localScene/donghai/；复制runtime/ferryController.ts同处，asset/ferry.glb到work/release/ferry.glb，evidence/probe-rays.json到work/probe3.json；建立evidence-final/专放测试输出。独立环境装Three/canvas；node --import ./tests/resolve.mjs tests/verify_ferry.mjs > work/replay.json；必要时NAPI_CANVAS_PATH指本地canvas模块。另 node --import ./tests/resolve.mjs tests/probe_alias_extra.mjs。完整probe：node --import ./tests/resolve.mjs tests/probe_ferry.mjs work/release/ferry.glb；多射线搜索不需每次重跑。
- 编辑资产复开渲染：FERRY_EVIDENCE="$PWD/work/render" blender -t 1 -b asset/ferry.blend -P tests/render_ferry.py，临时照明/相机，不写回源Blend。
