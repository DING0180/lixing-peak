# 砺行山峰地表材质

原始贴图来自 [Poly Haven](https://polyhaven.com/license)，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 许可。网页副本由 FFmpeg 缩放并转码为 1024 × 1024 JPEG，共 1,777,772 字节。基础色使用 sRGB，后缀 `-n` 为 OpenGL 切线空间法线，采样时关闭色彩空间转换。

| 文件 | 素材及作者 | 基础色采样均值（sRGB） | 样区建议每次平铺跨度 |
|---|---|---|---|
| rock.jpg、rock-n.jpg | [Rock 06](https://polyhaven.com/a/rock_06) · Rob Tuytel | 126, 97, 70 | 1.5–3 米 |
| ground.jpg、ground-n.jpg | [Rocky Terrain](https://polyhaven.com/a/rocky_terrain) · Amal Kumar | 103, 80, 46 | 6–12 米 |
| gravel.jpg、gravel-n.jpg | [River Small Rocks](https://polyhaven.com/a/river_small_rocks) · Rob Tuytel、Rico Cilliers | 121, 108, 91 | 2.3 米 |
| bark.jpg、bark-n.jpg | [Pine Bark](https://polyhaven.com/a/pine_bark) · Dimitrios Savva | 103, 83, 64 | 1.2 米 |

建议跨度参考 Blender 样区中的约 6 米高松树。山谷大地形可放宽地表平铺跨度，降低远处的重复感。

## 山壁断裂数据

`joints.png` 是本项目通过程序生成的 1536 × 1536 周期性数值纹理，红绿通道存储起伏斜率，蓝色通道存储岩缝遮蔽和边缘亮度。按线性值读取。需要重新计算时，在项目根目录运行 `node nature/maps/bake-joints.cjs`。上述第三方素材清单不包含这份数值纹理。
