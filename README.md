# 全息卡牌屋 × 名画对决

用 76 幅博物馆馆藏名画做成的全息卡牌游戏合集，纯前端实现，打开浏览器就能玩。

| 子项目 | 简介 | 技术 |
|---|---|---|
| [`holo-card-shop/`](holo-card-shop) | **全息卡牌屋**：经营一家卡牌店，进货拆包、PSA 评级、展柜羁绊、拍卖行、5 合 1 熔炉、工艺洗练、闪卡擂台 | 原生 HTML / CSS / JS，无需构建 |
| [`holo-card-battle/`](holo-card-battle) | **名画对决**：回合制卡牌对战，单人挑战 AI、联机对战、轮抽竞技、牌组构筑，支持手机 | React + Vite，Node WebSocket 服务 |
| [`holo-pack-lab/`](holo-pack-lab) | 全息卡包实验室：多层光学着色器的撕包演示 | 原生 HTML / CSS / JS |

## 特色

- **6 种全息工艺**：暗面金属、经典镭射、宇宙星云、棱镜碎钻、烫金典藏、彩虹秘罕，用多层 CSS 混合模式实时渲染，静止时不占用 GPU。
- **6 大对战流派**：神话、浮世绘、幻境、野兽、骑士、珍宝；关键词有守护、冲锋、护盾、连击、汲取、隐匿、致命等。
- **AI 对手**：对每个候选动作做一步推演，按局面评分选择，分三档难度。
- **手机适配**：触屏点按看大图并确认出牌、长按预览，横屏和竖屏各有布局。

## 本地运行

### 全息卡牌屋 / 卡包实验室（静态页面）

```bash
python3 -m http.server 8080
# 打开 http://127.0.0.1:8080/holo-card-shop/
# 或   http://127.0.0.1:8080/holo-pack-lab/
```

### 名画对决

```bash
cd holo-card-battle
npm install
npm run server      # 联机对战用的 WebSocket 服务（端口 3001），只玩单机可以不开
npm run dev         # 开发服务器 http://localhost:5173
npm run dev:mobile  # 允许同一局域网的手机访问
npm run build       # 打包到 dist/
npm run sim         # AI 对 AI 模拟，查看各牌组胜率
```

### Docker

```bash
cd holo-card-battle && npm install && npm run build && cd ..
docker compose up -d --build
# 卡牌屋: http://localhost:8088   名画对决: http://localhost:8089
```

## 目录结构

```
holo-card-shop/        卡牌屋（卡池 cardPool.js 和卡图由名画对决共用）
holo-card-battle/
  src/game/            规则引擎、AI、卡牌数值、牌组（纯 JS，可在 Node 中运行）
  src/components/      React 界面
  server/              联机对战服务
holo-pack-lab/         卡包实验室
docs/promo/source/     宣传片的逐帧渲染源码（HTML + headless Chrome）
```

## 素材与许可

- 本项目以 [GNU General Public License v3.0](LICENSE)（GPL-3.0-only）开源。修改后再分发时，需要同样以 GPL-3.0 开源并保留版权与许可声明。
- `holo-card-shop/` 和 `holo-pack-lab/` 中的全息卡面光效（`styles/holo.css` 的多层混合着色器、指针追踪变量与分层结构，以及配套的纹理生成和指针交互逻辑）派生自 [simeydotme/pokemon-cards-css](https://github.com/simeydotme/pokemon-cards-css)（© Simon Goellner，GPL-3.0），并在此基础上做了修改和性能优化。本项目与宝可梦（Pokémon）及其版权方没有关联，也不包含任何宝可梦素材。
- 卡面画作来自博物馆开放获取（Open Access）馆藏中的公有领域（CC0）作品，主要来自芝加哥艺术学院（Art Institute of Chicago）。卡牌名称、数值和技能是本项目的原创设定。如发现素材授权有问题，请提 issue。
- 名画对决的玩法受《炉石传说》（Hearthstone）等集换式卡牌游戏启发，采用了这类游戏通用的规则框架（法力成长、随从对战、英雄技能等）。本项目与暴雪娱乐（Blizzard Entertainment）没有任何关联，也未获其认可或授权；《炉石传说》是暴雪娱乐的商标。
