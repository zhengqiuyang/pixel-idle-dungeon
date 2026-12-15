<div align="center">

# 余烬深渊 · Ember Abyss

零构建像素风地下城挂机 RPG——把暗黑词条刷宝、4 人像素小队羁绊与轻肉鸽轮回塞进一个打开浏览器即玩的 1280×720 高清画布。

[![Play Online](https://img.shields.io/badge/Play-GitHub%20Pages-f5b92c?style=flat-square)](https://zhengqiuyang.github.io/pixel-idle-dungeon/)
[![Vanilla JS](https://img.shields.io/badge/Vanilla%20JS-ES%20Modules-5aa2e8?style=flat-square)](package.json)
[![Pixel Canvas](https://img.shields.io/badge/Canvas-1280x720%20Pixel-a86ae8?style=flat-square)](js/main.js)
[![pixelfx MIT](https://img.shields.io/badge/pixelfx-MIT%20License-58b03c?style=flat-square)](vendor/pixelfx/LICENSE)

[快速开始](#quickstart) · [设计取舍](#why) · [核心循环](#how-it-works) · [实测体量](#proof) · [参考文档](#reference) · [当前边界](#limits)

</div>

<a id="quickstart"></a>

## 快速开始

直接打开在线试玩页：https://zhengqiuyang.github.io/pixel-idle-dungeon/

### 界面与背包

- 点击角色头像可直达转职。顶栏喇叭控制静音，分组音量在「典籍」中设置。
- 点击已装备栏的部位可筛选背包，再点一次恢复全部。背包支持按获得时间、品质和售价排序。点击物品图标可以并排对比并换装。
- 展开「远征纪事」查看最近 12 条战报。手机上的六个面板入口位于反击条下方。

### 转职与装备外观

在「转职」中点击职业立即切换，保留当前装备、等级、血量和公共技能，重置职业蓄力。战场左下角的菱形记录普攻进度。每第四次普攻自动施放职业绝技。转职选择随角色存档保存，旧档从初火骑士开始。

| 职业 | 攻击倍率 | 攻速倍率 | 绝技 |
| --- | --- | --- | --- |
| 初火骑士 | 1 | 1 | 黎明裁决造成 2 倍伤害，获得生命上限 5% 的护盾 |
| 烬斧狂战 | 1.33 | 0.76 | 炼狱断层造成 3 倍伤害，按已损生命比例增伤 |
| 霜星术师 | 1.12 | 0.9 | 极夜冰葬造成 2.4 倍伤害，降低敌人攻速 35%，持续 2 秒 |
| 暮影双刃 | 0.72 | 1.45 | 千影绝杀造成 2 倍伤害，敌方生命不高于 35% 时提高至 4 倍 |

武器、头盔、护甲和饰品共同决定外观。普通、稀有、史诗、传说分别提供 1、2、3、4 点，暗金提供 10 点。总计 4 点进入耀银，10 点进入神铸。换下装备后按当前装备重新计算。外观档位本身不额外增加属性。点击「转职」页下方的档位可预览造型，点击「实装」恢复当前外观。

### 职业技能树与深渊藏珍

「转职 → 职业技能树」中每个职业有 3 条分支，每条分支有 3 个依次解锁的技能。每个职业独立分配点数，初始 1 点，最高到达第 3、6、9、12 层各加 1 点。可免费重置当前职业。建议先点满一条，再用剩余 2 点补足短板。

- **圣光审判、荆棘反伤、不死壁垒**。搭配曙光誓约，绝技可同时获得护盾和追加圣剑。
- **吸血狂怒、熔岩爆破、旋风连斩**。搭配焚天战铠，绝技可叠加两次熔岩爆破。
- **冰封领域、雷霆风暴、陨石天灾**。搭配霜月之冠可增强冰爆，换上雷神之怒可让暴击触发连雷。
- **万毒缠身、分身乱舞、暴击处刑**。夜鸦之翼提供暴击与分身追击。

「装备 → 套装图鉴」可指定系列。追踪影响战斗和离线掉落的套装归属。穿戴同系列 2 件与 4 件时激活奖励，套装和暗金不参与自动出售或一键清包。四件套占用全部装备栏，也可选择混穿两件套和暗金。

「典籍 → 深渊藏珍」记录 17 件暗金、16 件套装及 4 件传说。新增鲜血收割者、永冻之心、雷神之怒、冥王遗骨、不灭凤凰。连续击败 4 名首领都没掉暗金时，下一名首领必掉随机暗金。轮回保留技能点、配点、图鉴、追踪和保底进度。

### 初火反击

敌人出手前的金色区间按空格或点反击，可挡下这次攻击并还击。每次敌人出手只有一次机会，按早了会失手。点击左侧切换破势（2.2 倍攻击）和回春（1 倍攻击，回复生命上限的 6%，向上取整）。累计三次成功触发 8 秒初火觉醒，勇者普攻倍率翻倍。首领每第三击露出破绽，抓住它可追加首领生命上限 5% 的伤害。阵亡或重新加载会清空觉醒进度。不操作仍可挂机。

### 战斗演出 2.0

勇者与伙伴的直接攻击累计连击。战斗中超过 2.4 秒没有直击、勇者倒下或挑战超时会断连。每十击追加勇者攻击力 240% 的伤害，并清除护卫。转场期间暂停连击倒计时。

首领每第三击释放招式。金色区间反击可打断招式并清除护卫。首领半血时进入狂暴，已经显示预警的招式会先完成。护卫每只抵挡一次直击的 30% 伤害。

| 首领 | 第一阶段 | 狂暴阶段 |
| --- | --- | --- |
| 哥布林王 | 王庭征召 | 狂王冲锋 |
| 骸骨领主 | 亡者行军 | 灵魂虹吸 |
| 深渊魔像 | 地脉崩裂 | 熔岩喷涌 |
| 暗影幼龙 | 焚天吐息 | 陨星雨 |

首次点击或按键后，配乐随探索、精英、首领、狂暴四种状态变化。在「典籍 → 设置」中可单独调节背景音乐、战斗、伙伴、奖励与界面的音量。四组音量保存在当前浏览器中，不随角色存档导出。

### 本地启动

Windows 启动器优先使用 Node.js，找不到时尝试 Python。也可运行 `node server.mjs`。

或者拉取到本地零构建启动（Windows 可直接双击 [play.bat](play.bat) 自动拉起服务并打开浏览器）：

```bash
git clone https://github.com/zhengqiuyang/pixel-idle-dungeon.git
cd pixel-idle-dungeon
python -m http.server 8021
```

启动后浏览器访问 `http://127.0.0.1:8021/` 即可开玩（ES Modules 需通过 HTTP 服务加载，不能用 `file://` 直接双击 `index.html`）。

> [!NOTE]
> 游戏每 5 秒自动写入浏览器 `localStorage`，支持最高 8 小时离线收益结算，并可在「典籍 → 设置」中导出 / 导入 Base64 存档文本。

<a id="why"></a>

## 为什么做它

很多挂机游戏后期只剩「挂机等数字膨胀」，而传统肉鸽死亡又会清空刷宝成果。《余烬深渊》把「局内肉鸽 + 局外刷宝 + 小队羁绊」分层融合，让离线挂机和上线构筑互不打架：

| 维度 | 传统数值挂机 | 传统硬核肉鸽 | 《余烬深渊》 |
|---|---|---|---|
| 后台挂机体验 | 自动刷怪但打法单一 | 必须全程手操，无法离线 | 三选一遗物与奇遇进队列不卡战斗 |
| 构筑与策略深度 | 堆叠平铺百分比 | 单人换武器或卡牌 | 17 暗金机制 + 7 副词条 + 5 组小队羁绊 |
| 轮回挫败感 | 转生清零一切重新熬 | 阵亡即丢当次全部装备 | 第 10 层起随时凯旋，装备与伙伴永久保留 |
| 部署与运行门槛 | 依赖框架或后端 | 客户端安装包或打包构建 | 原生 HTML/CSS/ESM，任意静态托管即玩 |

<a id="how-it-works"></a>

## 核心循环

```mermaid
flowchart LR
    A[推层自动战斗与 Boss 倒计时] --> B[掉落副词条与暗金装备]
    B --> C[Boss 必掉三选一遗物入队]
    C --> D[调整小队站位羁绊与技能战术]
    D --> E[第 10 层起随时凯旋回城]
    E --> F[兑换余烬点亮初火永久天赋]
    F --> A
```

<a id="proof"></a>

## 当前版本实测体量

以下数据均直接统计自当前仓库代码（[js/data.js](js/data.js)、[js/sprites.js](js/sprites.js)、[js/skills.js](js/skills.js)、[js/relics.js](js/relics.js)、[js/narrative.js](js/narrative.js)、[js/themes.js](js/themes.js)）：

| 维度 | 实装规模 | 代码出处 |
|---|---|---|
| 核心源码体量 | 11 个原生 JS 模块 + CSS/HTML 共 10,677 行 | [js/main.js](js/main.js) |
| 像素美术与场景 | 8 幅场景、18 帧骑士（含 6 帧独立反击）、伙伴与怪物的蓄力和出招姿态与动态环境光 | [js/eclipse.js](js/eclipse.js) |
| 战斗特效 | 接入 23 个 `pixelfx` 像素粒子/数字/状态特效 | [vendor/pixelfx/README.md](vendor/pixelfx/README.md) |
| 暗黑刷宝词条 | 17 件暗金 · 4 套套装 · 7 种随机副词条 | [js/data.js](js/data.js) |
| 小队与构筑 | 3 项勇者战术技能 · 3 位伙伴 · 5 套小队羁绊 | [js/skills.js](js/skills.js) |
| 肉鸽与叙事内容 | 22 个遗物 · 8 项永久天赋 · 14 个奇遇 · 编年史 | [js/relics.js](js/relics.js) |

> [!TIP]
> 在仓库根目录运行 `node --check js/main.js`（或遍历 `js/*.js`）即可在无打包器环境下验证全部 ES Module 语法完整性。

<a id="reference"></a>

## 参考文档

<details>
<summary><b>目录结构与 11 个核心模块说明</b></summary>

| 文件 | 职责 |
|---|---|
| [index.html](index.html) / [css/sanctum.css](css/sanctum.css) | 主页面、战斗 HUD、六个面板与弹窗样式 |
| [js/main.js](js/main.js) | `requestAnimationFrame` 主循环、8 主题重着色与视差渲染、`pixelfx` 特效与交互 actions |
| [js/combat.js](js/combat.js) | 怪物生成、勇者与伙伴技能 AI、12 件暗金 hooks、滚动 10 秒分来源 DPS 统计 |
| [js/data.js](js/data.js) | 怪物成长曲线、装备与 7 种副词条、17 件传说暗金定义、离线效率估算 |
| [js/state.js](js/state.js) | v1→v2 存档自动迁移、属性派生、离线过滤结算、凯旋轮回与 Base64 导入导出 |
| [js/skills.js](js/skills.js) | 主勇者 3 技能、3 位伙伴（秘法使·薇拉 / 圣愈者·艾琳 / 影刃·凯）与 5 套羁绊 |
| [js/relics.js](js/relics.js) | 22 个肉鸽遗物（暴击 / 持续伤害 / 生存 / 经济）、三选一权重池与 8 项永久天赋 |
| [js/themes.js](js/themes.js) | 8 套地牢配色方案（荒废地窖→余烬王座）与装饰物分布 |
| [js/narrative.js](js/narrative.js) | 开场短诗、Boss 战前气泡台词、14 个奇遇事件、暗金风味文案与编年史里程碑 |
| [js/sprites.js](js/sprites.js) | Hue-Shifting 色板、`24×28` 勇者与伙伴、`36×40` Boss 与脚底接触投影绘制 |
| [js/ui.js](js/ui.js) / [js/audio.js](js/audio.js) | 顶栏/HUD/背包对比/过滤/三选一与奇遇弹窗、WebAudio 程序化合成音效 |

</details>

<details>
<summary><b>调试预览参数与伙伴解锁条件速查</b></summary>

* `?debug=party`：暂停战斗并在画布同屏预览 4 人小队站位与 Boss 模型
* `?debug=floor=N`：静态预览第 `N` 层对应的地牢主题配色与装饰物（每 5 层轮换）
* **秘法使·薇拉**：击杀任意深渊之主后花费 500 金币招募，主攻法术爆发与链式新星
* **圣愈者·艾琳**：消耗 10 灵魂余烬招募，负责治疗、护盾与净化毒蘑菇中毒
* **影刃·凯**：消耗 25 灵魂余烬招募，负责高频连击、叠层流血与 20% 血线以下斩杀

</details>

<details>
<summary><b>开源致谢与第三方许可</b></summary>

* 帧缓冲与粒子特效库来自内置的 `vendor/pixelfx`（MIT License），完整许可与版权声明见 [vendor/pixelfx/LICENSE](vendor/pixelfx/LICENSE) 与 [vendor/pixelfx/NOTICE.md](vendor/pixelfx/NOTICE.md)。

</details>

<a id="limits"></a>

## 当前边界与限制

> [!WARNING]
> 本项目为纯浏览器前端单机游戏，**不提供**后端账户系统、云存档同步、联机对战或全球排行榜。

* 存档仅保存在当前浏览器的 `localStorage`（key 为 `pixel-idle-dungeon-v1`），清理浏览器缓存或无痕窗口关闭后会丢失进度，换设备前请务必在「典籍 → 导出存档」手动备份。
* 默认使用 [日蚀主题图集](assets/eclipse/)（由 OpenAI ImageGen 生成，WebP 编码），在浏览器本地加载。旧版精灵与场景作为加载回退保留。可在地址后加 `?classic` 查看旧版战斗素材。
* 仓库根目录暂未单独放置整库开源 `LICENSE` 文件；仅 `vendor/pixelfx/` 目录下附带其自身的 MIT 许可协议。
