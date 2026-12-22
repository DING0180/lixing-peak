# 砺行山峰 · 三景盲选

访问 [对比页](./index.html)，在同一场景中切换三张静帧。每组的编号分别排列，页面只在本地记录选择。可直接打开本目录中的 index.html，旁边的 views 目录需要保留。

## 对照范围

松林斜阳、崖脚碎石和山涧浅滩分别重建为独立的近景样区。每组三张共用地形、基础远景、树石原型、材质库、相机和太阳。成片均由 Blender 5.2.3 LTS 的 Cycles 生成，1500 × 1000，19 次最大采样，自适应采样与降噪，AgX 显示变换。既有六峰网页保持原样。

- 自主版用编写的成簇布置逻辑安排画面。
- 流程版使用 [EL4CTEO 的环境工具](https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-environment-kits)，按可见区域、坡度及最小间距逐层散布，并参照 [3D Review](https://github.com/digitalkeed/blender-agent-skills/tree/main/skills/3d-review) 检查画面。
- 混合版用相同的几何节点生成底草和细石，自行定位主景，围绕主石、溪流和林隙布置其他细节。

三组是同一创作者制作的视觉样片。各版的物体位置与数量会随布置方法变化，未做等时或多次随机重复实验。对照可以帮助挑选方向，无法单独量化 Skill 对模型能力的影响，也无法预测实时网页的画质和性能。

## 原始素材及改动

欧洲赤松 Scots Pine 来自 [vinish.dev](https://vinish.dev/free-3d-models/conifers)，许可 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。已按场景修改尺度、朝向、树皮及叶片材质，并嵌入渲染画面。原作者未参与本次场景设计。

[Poly Haven](https://polyhaven.com/license) 的 CC0 素材包括 [Pine Sapling Small](https://polyhaven.com/a/pine_sapling_small)、[Fern 02](https://polyhaven.com/a/fern_02)、[Rock 06](https://polyhaven.com/a/rock_06)、[Rocky Terrain](https://polyhaven.com/a/rocky_terrain)、[River Small Rocks](https://polyhaven.com/a/river_small_rocks) 和 [Pine Bark](https://polyhaven.com/a/pine_bark)。已调整尺度、分布、材质色调及纹理坐标。地形、岩块网格、草花和水面在 Blender 中程序化构建。

## 再现

配套的本地 Blender 源包保留了[生成脚本](./production.py)、贴图、植物原件、散布工具及相关许可。解压后进入 field-source 文件夹，其中 pbr、trees 和 skills 目录与脚本同级。示例命令为 `blender -b --factory-startup --offline-mode --disable-autoexec --python-exit-code 1 -P production.py -- 0 a 1500 19 sample.jpg`。第一个参数为场景编号 0、1 或 2，第二个参数指定方法 a、b 或 c。末尾另加 `save` 可同时保留可编辑的 Blender 文件。
