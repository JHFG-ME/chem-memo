# 化学给我死 · chem-memo

> 一个只干一件事的安卓 App：**帮你把高中化学方程式知识点按遗忘曲线背下来。**

27届高三生给自己做的背记工具。不联网、不注册、没有账号，所有数据存在手机本地，关掉重开还在。

| | | | |
|---|---|---|---|
| ![今日](docs/screenshots/01-today.jpg) | ![卡片库](docs/screenshots/02-cards.jpg) | ![判断题](docs/screenshots/03-judge.jpg) | ![学习进度](docs/screenshots/04-progress.jpg) |
| 今日 | 方程式卡片库 | 判断题 | 学习进度 |

| | |
|---|---|
| ![我的](docs/screenshots/05-me.jpg) | **视觉**：底图是三张星空实拍，每次冷启动随机换一张、淡入后静止不轮播；卡片是半透明磨砂玻璃（`backdrop-filter` 模糊 + 饱和度提升），背景星轨会透上来，但文字始终保持对比度。 |
| 我的 | |

---

## 它解决什么问题

教辅上的方程式和易错点，看一遍就"懂了"，考试时写不出来。真正要练的是**回忆**，不是**阅读**。

所以这个 App 只有两种练习形态：

| 板块 | 做什么 | 为什么这么设计 |
|---|---|---|
| **方程式默写** | 给一句中文描述，你在草稿纸上手写，再翻面对答案，自评三档 | 手写比点选更接近考场；三档自评让排期贴近真实掌握程度 |
| **判断题** | 一句话，判 对 / 错 / 不会，立刻给正确说法和原因 | 易错点都是"似是而非"的一句话，练的是辨析而不是记忆量 |
| **复习周期** | 忘记 / 模糊 / 会了 → 分别排到 1 / 2 / 3 天后，逐步拉长 | FSRS 排期，每天先清到期卡，再进新卡 |
| **数据与设置** | 高考倒计时、每日新卡数、备份导出、重置 | 一切都是本地的，可以自己导出 JSON |


---

## 功能细节

- **草稿纸是手写画布**（PointerEvent + Canvas），省的拿草稿纸了，方便快捷，不是输入框。支持撤销、清空，换卡自动清空。
- **三档不是三选一装饰**：`忘记` 压回 1 天重学；`模糊` 的间隔被限制在 `会了` 的 60%（防止两者等价）；`会了` 最长 14 天。
- **常错池按次数累计**：每张卡单独记「忘记」次数，只增不清，按错得多的排前 20 张。
- **化学式渲染**：`_{下标}` `^{上标}` `—条件→` `—条件⇌` 全部解析；等号做了横向拉伸（多数中英混排字体里 `=` 短得像连字符）；复制时转成 Unicode 上下标。
- **离线优先**：背景图、内容、全部打包进 APK，飞行模式可用。

## 技术栈

- React 19 + TypeScript + Vite 8 + Tailwind 3
- Capacitor 7 打包 Android（`minSdk 23` / `compileSdk 35`）
- Dexie 4（IndexedDB）做本地库
- `ts-fsrs` 5 做间隔重复
- Vitest 做测试（9 个文件 48 条，含一条把全部 377 张卡渲染一遍、检查化学式标记没漏出来的守卫）

## 目录结构

```
app/src/
  pages/      Today / Cards / Review / Judge / JudgeSession / Me / Onboarding
  components/ DraftPad（手写画布）、Backdrop（背景）
  chem/       ChemText 化学式渲染器 + tokenize/autoMark/toPlain
  lib/        fsrs（排期）、queue（今日队列）、judge（判定）、native（原生降级）
  db/         schema（Dexie 表结构）、repo（读写）
  data/       seed + ext-ch3/ch4/ch6/ch15（卡片内容）
scripts/
  extract_chapters.py    docx → 纯文本
  list_reactions.py      抓候选反应行
  check_balance.py       原子 + 电荷守恒校验（质量闸门）
  authored_to_ts.py      JSON → TS 卡片
  prep_bg.py             背景图裁切与调色
```

## 本地跑起来

```bash
cd app
npm install
npm run dev          # http://127.0.0.1:5173
npx vitest run       # 48 条测试
npx tsc -b           # 类型检查
```

## 打 APK

```bash
cd app
npm run build                 # tsc -b && vite build
npx cap sync android
cd android && ./gradlew assembleRelease
# 产物：app/android/app/build/outputs/apk/release/app-release.apk
```

签名配置在 `app/android/keystore.properties`（**未入库**）。自己重新打包时换成你自己的 keystore；换签名等于换 App，覆盖安装会丢数据。

## 数据与隐私

- 不联网、不上传、无第三方统计。
- 数据全在手机本地 IndexedDB；应用内可导出 JSON 备份。
- 卸载即清空，重装请先导出。

## 内容来源与声明

题目由作者依据一化方法册的**知识点范围**自行整理、重写，方程式全部经过 `check_balance.py` 的原子与电荷守恒校验。原书文字、图片、例题均未复制进本项目，仓库也不包含该书 PDF/OCR 产物。

**本项目仅用于个人学习，不替代教材与正规教辅。**

## 版本

| 版本 | 变化 |
|---|---|
| 1.6 | 修复「现象 / 原理 / 易错」不解析化学式；支持 `—条件⇌` 与条件内下标；新增全量渲染守卫测试 |
| 1.5 | 关掉短期学习步骤，真正按天排期；常错池按次数累计；修复「继续上次」永远弹 |
| 1.4 | 修复状态栏遮挡与整页溢出（改 `h-[100dvh]` + 内部滚动） |
| 1.3 | 内容扩充到 377 张方程式 / 252 条判断 |
| 1.2 | 修复判断题永远判错；底栏改悬浮玻璃 |
| 1.1 | 高清背景、深色磨砂卡、修字号层级 |
| 1.0 | 首版 |

## License

未指定。作者保留所有权利。
