# 余烬深渊 · 万界美术资源

本目录的七张 WebP 图集为本项目使用 OpenAI 图像生成工具制作，经过 WebP 编码和逐格坐标校准。图集覆盖 104 个独立画面。可在同一项目的角色选择、过场、战斗与后续动作原型中共用。音效、早期素材及第三方库的说明单独维护。

| 图集 | 格数 | 方向与用途 |
| --- | ---: | --- |
| [realm0](realm0.webp) · [realm1](realm1.webp) · [realm2](realm2.webp) | 12 | 每张 2 × 2，横版战场，地面参考线约在高度的 82% |
| [crew0](crew0.webp) · [crew1](crew1.webp) | 24 | 每张 4 × 3，朝右透明角色，按世界各两人 |
| [crowns](crowns.webp) | 12 | 4 × 3，朝左透明界主，与世界顺序一致 |
| [runes](runes.webp) | 56 | 8 × 7，深色底战技图标，中心对齐 |

## 在其他项目中使用

[frames.js](frames.js) 只依赖浏览器标准 URL API。坐标原点在左上角，按行从 0 开始编号，裁切框依次给出 x、y、宽、高，锚点为单格内归一化坐标。为适应绘制间距，各格宽高存在细微差异。世界名见 [atlas.js](../../js/atlas.js)，人物名与元素见 [scrolls.js](../../js/scrolls.js)。

```js
import { file, rect } from './assets/atlas/frames.js'
const sprite = new Image()
sprite.src = file('crew0')
await sprite.decode()
const box = rect('crew0', 0)
ctx.drawImage(sprite, ...box, 32, 64, 128, 128 * box[3] / box[2])
```

在仓库根目录执行以下命令，将坐标和名称导出为 JSON。第二条命令还需要 FFmpeg，输出独立 PNG 和 JSON。使用不同的空目录，已有同名文件会中止导出。

```bash
node tools/export-atlas.mjs atlas-index
node tools/export-atlas.mjs atlas-export --png
```

## 动作游戏制作边界

每格是一种造型，各角色目前只有一张基础姿势。做动作游戏时可以先把它们用于选人和原型，再按统一脚底基准补齐站立、奔跑、起跳、落地、攻击前摇、命中、收招与受击帧。碰撞体、攻击范围和命中时间需要按实际动作单独配置。背景是完整合成场景，制作多层视差时还需拆分前后景。
