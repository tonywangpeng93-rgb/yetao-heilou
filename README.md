# 夜逃黑楼 微信小游戏工程

在线试玩：https://tonywangpeng93-rgb.github.io/yetao-heilou/

## 运行
1. 安装微信开发者工具，选“导入项目”，目录选本文件夹，类型选“小游戏”。
2. 没有 AppID 先用测试号；有了以后改 `project.config.json` 里的 `appid`。
3. 编译即可运行，不依赖引擎，也没有外部图片和音频。

## 文件
- `js/data.js` 全部内容和数值：40 图、200 敌人、100 首领、600 道具（120 种基础 × 5 档品质）、强化、提示语
- `js/map.js` 六种地图随机生成算法
- `js/world.js` 玩法：视线、追捕、查岗、战斗、解谜、掉落
- `js/art.js` 用代码画的像素美术
- `js/main.js` 界面、绘制、输入
- `js/platform.js` 微信和浏览器适配、音效

## 常改的地方
- 一局几关：`world.js` 的 `STAGES`（每层 2 关，改动时一并检查 `loadStage` 里的层数计算）
- 敌人强度：`data.js` 里 `KINDS` 的 hp、sp、ch、range、dmg
- 查岗频率：`world.js` 里搜 `insp`
- 换成正式美术：替换 `art.js` 里的 `player`、`monster`、`boss`、`icon`、`ground`
