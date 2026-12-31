# W26S 原4600幸福巷临街段 | 真实3D隔离候选
**范围：**仅原40条授权源，不使用新城市设定拟案。28新实体/行为Focus候选，1真同物源（0203→0055空调阵列，不增点），11保留待实现/宿主不符/部件（详逐条台账）。原材料、旧港渡口、公交、社区、栖潮及其他场景未经修改，不算已正式使用。原设计仍候选待canon，未伪造交通NPC、运营线路、独立店铺业务、桥/闸/环岛。
## 给唯一集成者
- manifest.json有真实GLB/Blend/目标JSON/源码全SHA及旧travel/targetData/types的精确V23参考合同，patch/original-id-ledger.json逐条原证据/partial/alias/held。正式V26实际旅行算法需你对比；原社区实体接驳/落位需你独立实机证明，未编造旧位置。
- 新独立street：asset/street.glb 2,898,740B，38,221三角，80 primitive，36独立editable网格，3内嵌纹理；严格3MB以内。runtime/streetController.ts约1.85KB原源码gzip（不是正式生产包预算），局部雨/风/开盖/拾取，不改shared loader、walk、state、资源缓存或build。其余Focus全data-only。patch/runtime-props.json含spawn、block、floor及返回控制；旧区physical link/arrival待你核对。
- 新spawn[0,-12.45,π]沿真实街段朝南，north physical return local-street-community at[0,.008,-13.3], stand[0,-12.45], reach1.45；真实 W26S_Asphalt_0001_1/W26S_Asphalt_0001 face64 / W26S_Salt_worn_cement；候选实际三条路径（斑马线坡道/采光井门槛/临街两级石阶往返，共2228样本）详proof。南端已有真实实体施工封挡及街景延续，不新增虚假传送。
- 0002路缘实体座，yaw=-π/2；0006物理拾一片瓣（首射线face2 y.13906→真实砖面y.135，其余瓣保留）；0010实际绿色桶盖0→81°→0及内部空腔射线，不给灰桶开关；0011真实少量活动叶；0161雨中水膜/波纹、晴时干退；0001湿路面真实材质roughness参数。mountStreet.dispose验证真实状态还原。无车辆NPC、可骑共享单车或实时反光镜/雨滴碰撞仿真；部分均明确。
- 已实际Blender 4.3.2复开、9张真实最终模型Cycles低采样渲染（非浏览器截图）、Three精确GLB 28×4=112实际首射线、原travel准星及站位/脚底高程、开关/拾取/真雨洼/材料状态、实际南部封挡、座位、额外上层空调alias证据均通过，无fail。GPU/最终正式UI、原社区/栖潮往返、冷离线/资源预算/全量构建门仍需唯一集成者原机验证。Chromium只一次实际exit127缺binary，不重试、不虚构截图。Node Three测试不解码GLB位图，实际Blender真实贴图渲染。
## 可复现
解包根cwd。Node 24.24/Three 0.180.0；Blender 4.3.2。原port_mesh.py来自已授权历史项目，精确SHA见manifest。不要把整个旧项目复制进共享目录，不写原E/C。
- 重建时，将source/build_street.py与你认定同SHA的原port_mesh.py放独立work/scripts/donghai/，运行 STREET_OUT="$PWD/work/rebuild" blender -b -t 1 -P work/scripts/donghai/build_street.py；已封存的exact GLB无需重建，asset/street.blend可直接编辑，贴图已pack。不同版本导出可能非字节同一。
- 独立work/src/game/openWorld/localScene/donghai/复制manifest中精确V23 travel.ts,types.ts,targetData.ts 和本runtime/streetController.ts；asset/street.glb放work/final2/street.glb，独立装Three。node --import ./tests/resolve.mjs tests/probe_street.mjs work/final2/street.glb；node --import ./tests/resolve.mjs tests/verify_street.mjs。后者严格校验GLB哈希与所有动态证据。该验证不是生产站点完整验收。
- 实际最终Blender复开并渲染：STREET_EVIDENCE="$PWD/work/render" blender -b -t 1 asset/street.blend -P tests/render_street.py；临时QA相机/灯光，不写回源。
