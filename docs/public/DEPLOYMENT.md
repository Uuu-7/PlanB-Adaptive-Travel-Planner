# Plan B：运行、静态托管与发布边界

## 当前状态

V2.1 已按用户明确授权部署到 GitHub Pages：[公开 Demo](https://uuu-7.github.io/PlanB-Adaptive-Travel-Planner/)。无需登录或申请权限。源码仓库为 [Uuu-7/PlanB-Adaptive-Travel-Planner](https://github.com/Uuu-7/PlanB-Adaptive-Travel-Planner)。未接入 Vercel / Netlify，未改变仓库可见性，产品功能和原 v2.1.0 标签保持冻结。两份 README 已同步在线地址。

## 本地运行与构建

```bash
npm ci
npm run dev
```

开发入口为 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。

```bash
npm test
npx tsc -b --pretty false
npm run build
npm run preview
```

生产产物为 `dist/`，常规预览入口 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。构建不需要后端、数据库、环境密钥或付费服务。

## GitHub Pages 同名子路径验证

`vite.config.ts` 使用相对资源路径 `base: './'`。页面是单入口内的客户端状态切换，没有独立路径深链接，不依赖服务器端 SPA 回退规则。

先启动纯静态文件服务：

```bash
node scripts/static-preview.mjs
```

另一个 PowerShell 终端：

```powershell
$env:PLAN_B_URL='http://127.0.0.1:4174/PlanB-Adaptive-Travel-Planner/'
npm run test:browser
node scripts/check-deployment.mjs
```

浏览器验证需要本机 Google Chrome。默认新证据输出为 `test-results/browser/`，部署检查为 `test-results/release/`；可用 `PLAN_B_EVIDENCE_DIR` 自定义，不覆盖归档截图。默认开发服务测试仍可直接运行 `npm run test:browser`。

坐标、SVG 与延迟加载地图代码块都随本地构建提供，未知城市不生成虚假位置；地图来源说明见 [GEOGRAPHIC_SOURCES.md](../v2.1/GEOGRAPHIC_SOURCES.md)。

## 已启用的 GitHub Actions 部署

| 平台 | 安装与构建 | 公开目录 |
|---|---|---|
| GitHub Pages | `npm ci`、`npm run build`，上传构建产物 | `dist/` 内容 |
| Vercel / Netlify | `npm ci`、`npm run build` | `dist` |

当前只托管 `dist/`，不托管整个工作目录、源码归档或测试证据。已启用 Pages 的 GitHub Actions 来源。Vercel / Netlify 仅作为其他可选托管说明，本次未配置或发布这些平台。

## 检查与隐私

发布检查核对 HTML 引用资源、地图代码块、相对路径、source map 状态、受检查的密钥形态、本地用户路径及敏感根文件；这不是对所有可能凭据形式的穷尽安全审计。`.gitignore` 排除依赖、构建、缓存、环境文件、私有证书、工具目录、完整历史归档和未选入证据。

使用 GitHub noreply 邮箱进行 Git 提交，不在 README 增加私人联系方式。未自行添加整体开源许可。

## 当前工作流与验证

[.github/workflows/deploy.yml](../../.github/workflows/deploy.yml) 在 main 推送或 workflow_dispatch 时运行，使用固定完整提交 SHA 的 GitHub 官方 Actions。Node.js 24 下执行 npm ci、独立类型检查、自动化测试及构建，上传 dist，再由依赖构建成功的独立任务部署。构建任务只有 contents:read / pages:read，部署任务只有 contents:read / pages:write / id-token:write；不使用项目内 Token。生产环境名为 github-pages，禁用并发取消以免中断正在部署的任务。

线上未登录检查与截图位置见 [PRODUCTION_DEPLOYMENT.md](PRODUCTION_DEPLOYMENT.md)。原发布测试与本地历史档案不覆盖。
