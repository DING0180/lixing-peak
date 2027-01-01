# 砺行山峰 · 松林与蕨

欧洲赤松采用 [vinish.dev 的 Scots Pine](https://vinish.dev/free-3d-models/conifers)，许可为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。保留了原作的针叶纹理 `needles.png`。在 Blender 中删除松果和重复的背面，简化树干网格，调整法线、树皮和尺度，为中景重建枝条叶片网格，并从两个方向渲染带透明通道的正交图 `pine-card.png` 与 `pine-card-b.png`。这两张 512 × 768 的旧图只保留在制作工作区。第 19 版沿用远景图集 `slope.webp`。它由 `canopy.js` 中的八种树形按正面、侧面与顶面生成，纵向分三组，每组按四列两行排列。

蕨类采用 [Poly Haven 的 Fern 02](https://polyhaven.com/a/fern_02)，由 Rico Cilliers 建模、Rob Tuytel 扫描。选取 b 号植株，简化网格后将叶片颜色和遮罩合为 `fern.webp`。树皮采用 Dimitrios Savva 的 [Pine Bark](https://polyhaven.com/a/pine_bark)，与地表素材库共用。上述 Poly Haven 素材采用 [CC0](https://polyhaven.com/license)。

## 远近切换

远处每棵树用两个侧面轮廓和一个俯视树冠表现。逐渐靠近时，山坡上先出现沿枝条走向展开的树冠，然后出现细枝、树皮和根系。峰肩迎风生长的矮松另有独立枝干。外围树林的阴影在本机生成，不额外请求图片。

## 几何数据

`forest.bin` 使用小端字节序。开头 Uint32 给出紧随其后的 UTF-8 JSON 头部字节数，含对齐空格。头部各组的 `start` 和 `index` 均以文件首字节为原点。自 `start` 起，依次读取 Float32 的坐标、法线和 UV，长度分别为顶点数的三倍、三倍和两倍。自 `index` 起读取 `indices` 个 Uint16 三角形索引。几何为右手坐标系，Y 向上，植株地面以上高度约为 1。

| 模型 | 树皮三角形 | 叶片三角形 |
| --- | ---: | ---: |
| pine | 1,942 | 2,992 |
| pineMid | 506 | 796 |
| fern | 0 | 547 |

贴图为 sRGB。使用 Three.js 默认翻转纵轴的纹理加载方式，树皮 UV 需要重复平铺。叶片须双面渲染并以透明度阈值裁切。
