# W28S：原幸福巷26条来源的独立模型增量（非新城区）
本次范围只有用户明确批准的26条旧设计。20条实际不同实物/物理细部的观察Focus候选、6条无独立宿主/重叠保留待核；没有新行为控制器、没有假动作、没有新城市/游乐园业务、没有改原共享工程或部署。固定部件与整个设施不混淆：例如卡箍/弯头同一排水管的两处真实可分别观察构件，入户盒/瓷瓶同一壁装场所。0259真实两阶可观察但守住旧floor，未开上下台阶；0359固定帘，无掀帘；0154真实静态挂水珠，不称连续滴水。详26条 ledger。
 
## 唯一集成负责人
1. Exact W26基线GLB SHA f7ba2ab0f1ebbc7acf90c3f51d9102dc58884705bdad61fdf7e72ca517a854d7， official targets SHA f5c70bf8dbae0923676d5e818f3cbc36c7b2d31e0608aa262470a5513c7e3cf0 (2715B)。先检查；不符则停止直接覆盖并核验差异。旧W26模型未重复打包。
2. 独立 asset/street-detail.glb 699320B、9198三角、34原生primitives，严格低于2MB/15k/45。可编辑Blend 20实际网格，依赖 port_mesh.py 精确原件已附，原资产不变。执行 source/append_glb.py 读取旧基线与增量，生成一个可直接沿用原street身份的单GLB。原BIN前缀2,823,612B逐字一致、所有旧数组/根前缀不变；合并真实SHA/字节详manifest。禁止叠加一份额外street加载身份。
3. source/append_targets.py 使用 input/street-v26-exact.json、patch/new-targets.json 输出精确48条目标JSON；正式目标旧28对象/旧数据2712字节前缀未变。可直接比对 patch/street-...json。新增仅静态Focus，不改旧目标、旧controller、动作、天气、座位及北返控制。将 patch/additional-blocks.json 8条追加既有街道blocks，绝不替换原碰撞数组。保旧社区/栖潮往返和正式容量守卫。
4. 实际Three精确旧/新GLB成对回归：112旧首射线及112旧站位支持逐项完全相同，80新相位实际首射线，旧3路2228脚底几何样本逐项相同，所有新增20站实物路径10061样本、8真正对应实物geometry的碰撞守卫、旧绿色桶/拾瓣/雨洼/材质/叶片/座/北返/南封挡/旧上层AC别名及dispose均无差异且fail=0。仅Node本地几何与原验证公式，原机完整UI/键盘/正式代码SHA/GPU/离线/整站编译仍待你验证。云Chromium一次真实启动 exit127缺实际binary，未重试，绝非浏览器验收。
5. 真实Blender加载exact merged GLB 56 mesh，另新Blend复开20可编辑网格+pack贴图，13个实际精确合成视角渲染；包内提供代表性原图与全13视角接触单及SHA索引。闭合所有实机门后才可正式增加20点，6held不增点。
 
## 复现（独立工作区）
- 已封存GLB无需重导。重建时把 source/build_w28_detail.py 与 source/port_mesh.py 按同一独立 work/scripts/donghai/ 目录放置；W28_OUT="$PWD/work/model" blender -b -t 1 -P work/scripts/donghai/build_w28_detail.py。Blender 4.3.2；不同导出器版本可能字节不同，保原件。
- 将旧 exact W26 GLB 从其原归档/正式基线只读复制到独立 work/old/street.glb；python source/append_glb.py work/old/street.glb asset/street-detail.glb work/combined/street.glb；python source/append_targets.py input/street-v26-exact.json patch/new-targets.json work/combined/targets.json。对比manifest中的exact SHA。
- 放置之前W26已验证的 travel.ts、types.ts、targetData.ts、streetController.ts 至独立 work/src/game/openWorld/localScene/donghai/；manifest列精确测试源SHA，不是要覆盖正式源。Node24.24 + Three0.180.0。node --import ./tests/resolve.mjs tests/probe_w28.mjs；node --import ./tests/resolve.mjs tests/verify_w28.mjs work/old/street.glb work/combined/street.glb；node --import ./tests/resolve.mjs tests/new_routes.mjs。
- 真实最终渲染：W28_EVIDENCE="$PWD/work/render" W28_COMBINED="$PWD/work/combined/street.glb" W28_APPEND_PROOF="$PWD/evidence/append-proof.json" blender -b -t 1 asset/street-detail.blend -P tests/render_w28.py。临时光线/相机，仅证据，不保存覆盖原Blend。
