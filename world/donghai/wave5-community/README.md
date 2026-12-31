# W23C 社区入口与庭院 20 个独立候选（V22 精确源）

这是可独立安装候选，不是已经进入 E:\app 的正式版本。所有 25 个原条目均来自 V22 只3D输入包，完整原始文字和原文件 SHA 在 `output/integration-manifest.json`：20 个确有独立可观察实体或表面、3 个同物来源（不新增锚点）、2 个保留未实施。不创造正史门牌地址、真实个人信息、电话或售价。

## 接入
- 先核对正式老 `community.glb` SHA256 **714cb5436c18dcadb7b9d701d87e30215ad9f27ccae16aa2c48ebbeae2d2a9e2**，旧6目标 payload、原 community.ts 和 authoring.ts 精确SHA见manifest。若任何不匹配，停止并重新基线。
- 调用 `python append_exact_glb.py <原community.glb> <output/W23C-community-additions.glb> <隔离目录/combined.glb>`。实际追加 GLB SHA **52a9bb042a7c877dd21c7f205f7034e601e876097488826e1f220554b891af9c**，合成 SHA **3ea9f30fb7ee30fab19b2d0f9e65625de97a9a345ebbb54162cf111fd226f6d0**；原 BIN 完整字节前缀，追加 BIN 精确后缀，原全部 JSON 条目和原场景根前缀原样，未重新导出老模型。输出包含每数组和SHA验收清单。包只附增量，避免再搬运原模型。
- 现模型3,308,328B→4,359,040B，增1,050,712B；追加17,692 triangles/23 primitives，不增活动模型身份。合成59,512 triangles/71 primitives；总现十物理模型额按实际 SHA 110,047,438+1,048,448=111,098,150B，低于112MiB严格模型合计，余6,342,362B。全站正式缓存/JS/运行时验收仍由唯一集成者实测。
- 在隔离候选将 `output/targets-refined.json` 20条**原样**追加旧六，追加12 blocks，生成正式目标 JSON 和名字/source-disposition；不把3同物算成新锚。原社区 Mount 的鸽子代码、原6点、原spawn/sheltered保持不变。0507唯一座位 `Focus.seat=[-4.95,.42,3.835]`，at[-4.9825001,.423,3.7433333]，stand[-4.95,4.45]，yaw=Math.PI 朝南+Z；建议在原 controller 只加 `seatYaw(id){return id==='wg2a-0507'?Math.PI:undefined;}`。旧座位不存在；其他新点全为查看，废藤椅、石墩明确不擅加坐下。真座面/路径/相机已核实；正式E键坐起和回归仍由集成者实测。
- 原源码 `output/W23C-community-additions.blend` 所有实体按唯一W23C_原ID命名可编辑，独立印面图集在源Blend内已打包，`build.py` + `make_notices.py` 可重建；地面和围墙为实际模型，不是目录、图片生成或占位。标题文字只出现在真实公告纸材质上。

## 证据与限度
- `output/ray-proof.json` 从实际合成GLB的所有世界变换/真实三角网格计算20/20新点双射线，旧6近/站第一命中精确不变；真实座面从上方落射线。 
- `output/walk-aim-proof.json` 使用**原始生产 travel.ts** 的实际函数检查26/26自然准星及身体半径0.27路径和连续段阻挡；396m为算法已验证的实际可走路线长度，不声称已在生产实走。
- `output/pigeon-controller-proof.json` 使用原控制器的精确源码（只去类型/常量导入，以真实GLB节点名/初态为输入），6/7日夜鸽子、实际数鸽按钮返回、翅动并归位、原遮蔽范围在原与合成模型完全相同。
- 真GLB由Blender重开、**25张最终实景图**（4全景、20物件、1真实座面相机；三个标牌完成全画面阅读），源Blend重开23个可编辑网格、20原ID、17692三角及内嵌1024²图集；云环境缺Chromium真正可执行程序（包装器存在、实际链接目标及Playwright二进制均不存在）。浏览器失败原日志保留，独立实际WebGL QA和Playwright脚本可待本机环境运行，不冒称本轮云端Browser通过。交付前截图为实际Blender合成模型渲染，非生产UI。
- 所有候选均明确partial并按来源逐项注明不足，例如旧车倾靠/干瘪胎未完全，纸公告不编电话，0108外墙不是0120楼道过期通知；0704连续老砖墙未做不冒领。20处不是正史新增设定。
