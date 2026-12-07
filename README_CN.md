[English](README.md) | **简体中文**

# Plan B — Adaptive Travel Planner

**Plans change. The journey goes on.**

**计划会变，旅程继续。**

**Plan B: Adaptive Travel Replanning and Decision Support for Independent Travelers**

一款面向自由行旅行者的交互式决策辅助工具，通过约束感知重规划、透明的方案取舍、空间可视化及可撤销调整，帮助用户应对旅途中的计划变化。

`React` · `TypeScript` · `Vite` · `Tailwind CSS` · `Lucide React` · `Vitest` · `Playwright`

**在线体验：** [https://uuu-7.github.io/PlanB-Adaptive-Travel-Planner/](https://uuu-7.github.io/PlanB-Adaptive-Travel-Planner/)

**发布版本：V2.1 / v2.1.0。** 产品功能已冻结。GitHub Pages Demo 已公开，无需账户，也可以[本地运行](#getting-started)。

[产品介绍](#product-overview) · [需求洞察](#the-problem) · [产品演示](#product-demo) · [核心流程](#core-user-journey) · [四大机制](#product-mechanisms) · [版本迭代](#product-evolution) · [设计取舍](#design-decisions) · [AI 协作](#ai-assisted-development) · [技术架构](#technical-architecture) · [验证结果](#validation) · [目录结构](#project-structure) · [本地运行](#getting-started) · [部署说明](#deployment) · [已知局限](#known-limitations) · [数据与素材](#data-and-assets) · [作者](#author)

<a id="product-overview"></a>
## 产品介绍

传统旅行规划工具帮助用户决定去哪里；Plan B 关注的是：**当计划发生变化，用户接下来该如何决策。**

目标用户是进行两周至两个月、多城市自由行的旅行者，独自出行或小规模结伴。他们希望接受旅途中偶然出现的邀请、在喜欢的城市多停留几晚，同时仍要保留固定住宿、活动和最终返程日期。

Plan B 的核心是 **Travel Replanning**：局部调整既有行程，保留重要决定，在确认之前理解连锁影响。它是一个独立个人产品 MVP，网站界面为英文，无需注册，没有后端或付费 API。

<a id="the-problem"></a>
## 需求洞察

一个小决定，可能影响后面整段旅程。当前城市多住两晚，可能意味着压缩后续住宿、移动抵达日期、取消某个目的地，或者与固定安排产生冲突。

本项目的产品假设是：旅行者需要的不仅是一份重新生成的行程，更需要看清 **哪些可以调整、哪些必须保留，以及自己愿意接受哪些取舍**。这一判断来自产品需求和后续主导者评审，不冒充已经完成的用户访谈或实地研究。

内置虚构场景将问题具体化：旅行者在 Isfahan 认识当地朋友，希望多停留两晚，同时保留最后一段 Tehran 住宿和 1 月 18 日的离开日期。示例明确使用 **2026 年 12 月 29 日**的模拟时间；整段旅程为 2026 年 12 月 18 日至 2027 年 1 月 18 日，共 31 晚。示例安排仅用于产品演示，不是真实、已核实的旅行推荐。

<a id="product-demo"></a>
## 产品演示

以下截图来自实际运行的 V2.1 生产构建。中英文 README 共用同一套图片。在线 Demo 使用相同冻结功能；示例安排仍为虚构，不提供实时旅行服务。

![Plan B 品牌首页](docs/v2.1/screenshots/01-landing.png)

<details>
<summary>My Journey：时间轴、约束与剩余旅行时间</summary>

![旅行工作台时间轴](docs/v2.1/screenshots/03-my-journey.png)

</details>

<details>
<summary>Replan Journey：调整需求与实际约束同时呈现</summary>

![行程调整与约束摘要](docs/v2.1/screenshots/04-replan-journey.png)

</details>

<details>
<summary>Compare Plans：横向比较、实际晚数与详细变化</summary>

![方案比较页面](docs/v2.1/screenshots/05-compare-plans.png)

</details>

<details>
<summary>交互式路线地图：独立住宿节点与共享城市坐标</summary>

![旅行路线地图](docs/v2.1/screenshots/03b-my-journey-map.png)

</details>

<details>
<summary>应用后的反馈：变化摘要、检查与撤销</summary>

![应用方案后的反馈](docs/v2.1/screenshots/08-applied-change.png)

</details>

<details>
<summary>移动端比较：表格局部滚动与清晰操作入口</summary>

![移动端方案比较](docs/v2.1/screenshots/09-mobile-compare.png)

</details>

首次进入可以点击 **Explore a Demo** 跳过填写，也可以通过 **Create My Journey** 设置日期、目的地、偏好和固定事件。示例中的邀请场景会预填调整需求，但用户仍可修改。

<a id="core-user-journey"></a>
## 核心用户流程

```mermaid
flowchart LR
    A["创建或加载旅行"] --> B["设置约束"]
    B --> C["提出调整需求"]
    C --> D["确认系统理解"]
    D --> E["比较替代方案"]
    E --> F["检查具体变化"]
    F --> G["应用选中方案"]
    G --> H["更新后的旅程"]
    H --> I["需要时撤销"]
    I --> B
    E -->|修改需求| C
    E -->|取消| J["保留当前行程"]
```

Request / Compare / Apply 对应真实操作阶段。选中方案只更新预览，不直接覆盖行程；返回 Request 会让旧候选失效。应用前再次检查候选版本与硬约束，最近一次应用可以撤销，刷新后仍保留撤销快照。

<a id="product-mechanisms"></a>
## 四大产品机制

| 机制 | 具体产品行为 |
|---|---|
| **Constraint-aware Planning：约束感知规划** | 保护已完成行程、当前已发生晚数、锁定住宿日期、固定事件及整段旅行边界。优先目的地、最少停留晚数和节奏属于软偏好。单个固定事件不会自动锁住整段住宿。 |
| **Transparent Trade-offs：透明取舍** | 以统一维度横向比较，再检查单个方案的日期和晚数变化。变化优先展示，未变内容可展开；只有所有候选均满足时，才展示共同结论。 |
| **Spatial Awareness：空间理解** | 本地 SVG 地图连接相邻访问节点，并与时间轴选中状态联动。同城多次访问使用独立住宿 ID；删除目的地会改变访问顺序，仅调整晚数不会制造不存在的新路线。 |
| **Human Agency：用户决策权** | 用户设置优先级，检查需求理解、比较方案并明确应用。取消保留原行程，撤销恢复上一个快照；不提供没有依据的“最佳方案”评分。 |

<a id="product-evolution"></a>
## 产品迭代过程

| 版本 | 产品重点 | 实际变化 |
|---|---|---|
| **V1.0** | 完整可操作的交互 MVP | 建立需求输入 → 候选方案 → 应用 → 撤销闭环，并实现硬约束校验。 |
| **V2.0** | 面向决策的交互 | 增加统一维度横向比较、解释型约束控件、动态摘要及更清楚的应用反馈。 |
| **V2.1** | 空间理解与最终打磨 | 减少比较信息重复，突出实际停留晚数，增加路线地图、有效步骤、常驻操作和剩余时间层级。 |

V1 回答“行程可以如何调整”；V2 回答“不同调整方案如何比较”；V2.1 进一步回答“如何更直观地理解时间与空间的变化”。

真实比较页面可查看 [V1.0](docs/screenshots/05-compare-plans.png)、[V2.0](docs/v2/screenshots/05-compare-plans.png) 和 [V2.1](docs/v2.1/screenshots/05-compare-plans.png)。这些是实际迭代截图，不是重建的旧版设计稿；项目没有声称决策耗时或满意度已有量化改善。

<a id="design-decisions"></a>
## 产品设计判断与功能取舍

- **先保留重要决定，再调整路线。** 所有候选使用同一硬约束校验器。冲突状态解释受保护安排，并提供可操作的修改入口，不会静默解除约束。
- **呈现替代方案，而不替用户排序人生偏好。** Keep Every Destination、Prioritize Slow Travel 和 Balanced Adjustment 是不同策略；重复或不可行方案会被省略，不强行凑齐三个。
- **区分选择方向与检查后果。** Compare alternatives 用于总览，Inspect selected plan 保留精确日期差异和外部预订复核提示。
- **增加地理理解，不冒充导航。** 五个已知城市的坐标保存在本地。未知城市仍能进行核心规划，不生成虚假位置或运输时间。
- **保持 MVP 聚焦。** 不做账户、实时旅行数据、预订、GPS、复杂路径计算、支付和聊天机器人。

编辑式字体、温暖配色、克制插画及渐进式披露是有意作出的设计选择。它们是否降低认知成本，仍需要主导者体验判断，不是已经得到实验证实的结论。[产品决策记录](docs/public/PRODUCT_DECISIONS.md)和[迭代记录](docs/public/ITERATION_LOG.md)区分了明确需求、实现建议、实际问题及待验证假设。

<a id="ai-assisted-development"></a>
## AI 辅助开发与人机协作

项目使用 **OpenAI Codex** 辅助开发。人类产品主导者明确了定位、目标场景、约束原则、功能边界及验收标准，实际查看和体验页面，并提出 V2、V2.1 的优化要求。

Codex 提出具体实现建议，生成前端、交互逻辑、规则规划引擎、校验器与测试，制作项目 SVG 插画，整理文档和发布准备。产品方向与评审反馈来自主导者，代码生成与部分实现决策由 AI 辅助完成；本项目不被描述为完全手工编写。

**AI-assisted development 不等于 AI-powered product。** Plan B 运行时使用确定性的规则规划器和有限请求解析，不调用大语言模型。项目没有虚构用户访谈、研究结果、商业成果或性能提升。[公开开发报告](docs/public/DEVELOPMENT_REPORT.md)保留实际协作与验证事实。

<a id="technical-architecture"></a>
## 技术架构

| 层次 | 实际实现 |
|---|---|
| 界面 | React、TypeScript、Vite、Tailwind CSS、Lucide React |
| 行程状态 | React 状态与带格式版本的浏览器 `localStorage`，保存当前行程和一次撤销快照 |
| 规划 | 纯规则函数，处理请求、局部重新分配晚数并去重候选 |
| 校验 | 生成候选和最终应用共用一个约束校验器 |
| 日期与身份 | UTC 日历日计算；同城多次住宿使用独立节点 ID |
| 比较 | 只读计算晚数、日期移动、删除、受影响住宿及固定安排保留情况 |
| 地图 | 本地 WGS84 城市坐标、SVG 投影、延迟加载及错误边界 |
| 验证 | Vitest 验证逻辑；Playwright 调用本机 Google Chrome 验证浏览器闭环 |

引擎调整目标住宿及其后的合格住宿，范围止于下一个锁定锚点，并尽量保留无关行程。它是有边界的启发式规则，不是穷举优化器。无需服务器、数据库、外部瓦片服务或 API Key。

<a id="validation"></a>
## 自动化测试与验证结果

最终发布检查见 [validation.json](docs/public/validation.json) 和[开发报告](docs/public/DEVELOPMENT_REPORT.md)：

| 检查 | 结果 |
|---|---|
| 自动化测试 | **34 项通过**，共 4 个测试文件 |
| 浏览器验证 | Chrome / Playwright **22 组通过** |
| TypeScript | 通过 |
| 生产构建 | 成功 |
| 静态仓库子路径 | 在 `/PlanB-Adaptive-Travel-Planner/` 下验证资源、地图代码块及刷新 |

覆盖已完成、当前、未来和已结束旅行；当前已发生晚数；固定事件与锁定；重复城市；取消与旧候选失效；应用、刷新、撤销；比较统计、仅日期移动、路线顺序、未知坐标及地图加载失败降级。

正常浏览器流程未捕获控制台或页面错误。独立故障注入上下文会故意阻断地图代码块，验证核心流程仍可使用。工程检查通过不等于验证了用户可用性、旅行安全或商业效果。

<a id="project-structure"></a>
## 项目目录结构

```text
.
├── .github/workflows/deploy.yml
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── styles.css
│   ├── components/          # 比较、地图、约束、步骤与反馈
│   ├── pages/               # 旅行设置与重规划页面
│   └── core/                # 数据、解析、引擎、校验、日期与测试
├── public/favicon.svg
├── scripts/                 # 浏览器、静态预览与发布检查
├── docs/
│   ├── public/              # 精简公开产品资料与发布记录
│   ├── screenshots/         # 精选 V1 比较证据
│   ├── v2/screenshots/      # 精选 V2 比较证据
│   └── v2.1/                # 坐标来源与精选最终页面图片
├── README.md
├── README_CN.md
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── .gitignore
```

完整历史源码 ZIP、未选入的截图、完整本地开发档案、依赖、构建输出和自动生成的测试产物不纳入公开仓库。本地历史继续保留，不直接删除。

<a id="getting-started"></a>
## 本地运行

发布验证使用 **Node.js 24.12.0** 和 **npm 11.6.2**，建议使用 Node.js 24 LTS 复现。界面需要现代浏览器；浏览器测试使用本机安装的 Google Chrome。

```bash
git clone https://github.com/Uuu-7/PlanB-Adaptive-Travel-Planner.git
cd PlanB-Adaptive-Travel-Planner
npm ci
npm run dev
```

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。无需账户，也不需要环境密钥。

```bash
npm test
npx tsc -b --pretty false
npm run build
npm run preview
```

构建产物写入 `dist/`，常规生产预览地址为 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。

若要执行与仓库同名子路径下的完整浏览器验证，先启动：

```bash
node scripts/static-preview.mjs
```

再在另一个 **PowerShell** 终端运行：

```powershell
$env:PLAN_B_URL='http://127.0.0.1:4174/PlanB-Adaptive-Travel-Planner/'
npm run test:browser
node scripts/check-deployment.mjs
```

新浏览器证据输出到忽略的 `test-results/browser/`，部署检查输出到忽略的 `test-results/release/`。可以用 `PLAN_B_EVIDENCE_DIR` 指定其他证据目录。已有历史截图不会被覆盖。

<a id="deployment"></a>
## 部署说明

**已部署至 GitHub Pages。** 公开 Demo 地址见文档顶部。[部署工作流](.github/workflows/deploy.yml)会在 `main` 分支推送及手动触发时运行。

工作流使用 Node.js 24，先执行 `npm ci`、TypeScript 检查、自动化测试和 `npm run build`，再仅上传 **`dist/`**，由独立任务使用 Pages 与 OIDC 权限部署。Vite 使用相对资源路径 `base: './'`，地图代码块随产物提供。各页面是同一入口 URL 内的客户端视图，不依赖服务器端路由，也没有单独页面的深链接。

| 平台 | 构建 | 公开产物 |
|---|---|---|
| GitHub Pages | `npm ci` 后 `npm run build` | `dist/` 内容 |
| Vercel / Netlify | `npm ci` 后 `npm run build` | `dist` |

[部署说明](docs/public/DEPLOYMENT.md)记录了子路径、刷新和工作流权限，[生产验证记录](docs/public/PRODUCTION_DEPLOYMENT.md)保留实际未登录访问结果。两份 README 已指向相同在线地址。原 `v2.1.0` 标签保持不变，部署提交只增加配置与文档。

<a id="known-limitations"></a>
## 已知局限

- 自然语言解析支持有限、明确的单城市请求。歧义或复杂请求需要结构化确认，部分需求需要分步处理。
- 引擎采用局部启发式规则，不穷举所有可行行程，不重排城市，也不跨下一个锁定锚点调配晚数。
- 自定义旅行初始平均分配晚数。固定事件不在分配后的住宿区间内时，需要调整输入，不自动求解初始事件分配。
- 坐标表仅包含 Tehran、Kashan、Isfahan、Yazd、Shiraz。未知城市仍支持核心规划；地图加载失败时回退到时间轴，刷新可重新尝试加载。
- 连线表示访问顺序，**不是已核实的交通线路**。不验证真实交通可行性、预订、价格、天气、无障碍条件或实时安全情况。
- 当前行程与一次撤销快照保存在当前浏览器，没有账户、云同步或跨设备恢复；清理存储可能导致数据丢失。
- 手机比较表在自身区域横向滚动。产品界面为英文，仅支持一步撤销，没有独立视图深链接。
- 当前为个人产品 MVP。工程测试有明确价值但并非穷尽全部情况，真实旅行者的可用性与使用结果尚未验证。

<a id="data-and-assets"></a>
## 数据及素材来源

| 内容 | 来源与状态 |
|---|---|
| 示例行程 | 虚构产品场景，使用固定模拟时间和虚构安排，不是真实旅行推荐 |
| 城市坐标 | Wikidata 结构化 P625 数据，[CC0](https://www.wikidata.org/wiki/Wikidata:Licensing)；具体条目和转换见[地理来源](docs/v2.1/GEOGRAPHIC_SOURCES.md) |
| 插画与路线视觉 | Codex 辅助开发期间为项目编写的 SVG，没有第三方摄影或远程底图 |
| 图标 | [Lucide](https://lucide.dev/license)，ISC 许可 |
| 字体 | 系统 Georgia / Times New Roman、Arial / Helvetica 回退字体，不重新分发字体文件 |
| 依赖 | 各自遵循上游许可，详见包元数据与锁文件 |

本项目没有自行指定 MIT、Apache 或其他整体开源许可证。仓库公开不等于已经明确授予项目开源许可；第三方依赖和坐标数据的原有许可仍然适用。

<a id="author"></a>
## 作者信息

**GitHub：** [Uuu-7](https://github.com/Uuu-7)  
**项目：** Plan B — Adaptive Travel Planner

由人类主导产品方向、OpenAI Codex 辅助实现的独立个人产品。
