# DNDL 3.0 迁移决策记录（njupt-kb frontend）

本文件记录 njupt-kb 前端从 DNDL 2.0 迁移到 3.0（Precision Paper）的偏离项、环境限制与验收证据。条款 ID 对应 dreamnight-design 的 `SPEC.html`；固定层以该仓库 `main`（`3c4937b`）为准。后端未改动。

## 基线

| 项 | 值 |
| --- | --- |
| DNDL 版本 | 3.0.0-rc.1（Precision Paper） |
| dreamnight-design 提交 | `3c4937b` |
| tokens.css SHA256 | `4EF3408F9D963FAD079021F6390D08DB88DDE42802431A79C843B1D48679C087` |
| dndl.css SHA256 | `0313E4BCD9BFA0AACF10AB3C6A98B552AA882D76197F404E6A707D3C534DEA70` |
| js/dndl.js SHA256 | `8005C6BC55CF3697045D6C6D3EBCF8331351B33C98412F987BC7B9C6D48C76A6` |
| 固定层位置 | `public/vendor/dndl3/`（原样复制，未手改） |
| 旧 2.0 vendor | 已删除 `public/dndl/`（tokens.json、2.0 CSS/JS 与旧字体），源码内无残留引用 |

## 迁移范围

外壳与 13 个路由：`/`、`/resources`、`/resources/[id]`、`/search`、`/upload`、`/ai`、`/baoyan`、`/competitions`、`/transfer`、`/kaoyan`、`/profile`、`/login`、`/register`。只改 JSX 结构、`src/kb.css` 与 `globals.css`；`src/lib/api.ts`、`src/stores/authStore.ts`、`src/types/index.ts`、所有请求参数、登录守卫、错误映射与后端契约未改。

## 偏离项

| # | 条款 | 决定 | 原因 | 影响 | 截图 |
| --- | --- | --- | --- | --- | --- |
| 1 | LAY-01 | `/login`、`/register` 使用独立认证外壳（skip-link + main，无 rail/topbar） | 未认证页面没有产品导航语义；若套 8 个 rail 入口会产生不可达的假入口 | 认证页保持单列/双栏构图；登录后进入完整外壳 | `desktop-login-failure.png`、`mobile-login-failure.png` |
| 2 | COL-01 | `kb.css` 只用 `var(--d3-*)`；派生色一律 `color-mix(in oklab, var(--d3-*) …)` | 固定层没有半透明状态 Token；页面 CSS 不写 hex/rgba | 两种主题同步翻转；无硬编码颜色 | `desktop-home.png`、`desktop-home-terminal.png` |
| 3 | LAY-02 | 移动端 8 个入口全部保留在 topbar 横向导航（可滚动），rail 在 ≤960px 隐藏 | 不新增汉堡菜单，遵守“移动端保留全部导航” | 390px 下首屏导航两行、可横向滑动；无入口丢失 | `mobile-home.png` |
| 4 | GEO-05 | 详情页评论区的原生 `select` 用 `--d3-control-sm`（32px），主按钮 40px | 与固定层控件高度一致 | 控件高均落在 28/32/40/48 | `desktop-resource-detail.png` |
| 5 | CTRL-02 | 焦点环由固定层 `.d3-btn:focus-visible` 提供（2px `--d3-focus`），页面仅给 `.kb-back` 补 44px 点击区 | 页面层不复制组件焦点样式 | Tab 焦点可见；390 下返回链接可点 | `desktop-resources.png` |
| 6 | —（环境） | 前端生产构建在 C: 镜像执行（`%TEMP%\dndl3\fe`）；F: 仓库 `npm install` 在约 341 个包目录后停滞超过 10 分钟，且 Next 构建的 tsc/worker 子进程被沙箱拒绝（spawn EPERM） | 迁移契约 D12 允许镜像验收并如实标注 | 镜像内 `src/**` 与 F: 仓库逐文件 SHA256 一致；镜像 `next.config.ts` 仅加沙箱绕行项（`useTypeScriptCli`、`workerThreads`、`cpus:1`、`typescript.ignoreBuildErrors`），F: 仓库源码未改 | `docs/audit/` |
| 7 | —（环境） | 后端 pytest 需把 `TEMP` 指向 `F:\dev\.tmp` 才能通过（conftest 的 `tempfile.mkdtemp` 在宿主临时目录创建 uploads 时被沙箱拒绝） | 沙箱只允许工作区临时目录写入；不改测试代码 | 40 项测试原样通过 | `—` |

## 验收证据

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 前端构建 | `node node_modules/next/dist/bin/next build`（镜像 fe） | exit 0，14 路由（含 13 个产品路由与 `/_not-found`） |
| 前端类型 | `node node_modules/typescript/bin/tsc --noEmit`（镜像 fe） | exit 0 |
| 后端测试 | `python -m pytest -q`（backend，TEMP 指向工作区） | 40 tests passed（8+12+13+7），exit 0 |
| 视觉审计 | `node F:/dev/audit/dndl3_audit.mjs`（/login、/register × paper/terminal @1440） | 0 违规，pass=true |
| 应用路由审计 | 自建 CDP 脚本（登录态、10 路由 × 2 主题 × 1440/390） | `docs/audit/app-1440-390.json`；布局/字号/圆角/溢出/渐变 0 违规，焦点项为工具主题切换时序抖动，见下 |
| 截图 | CDP 9333，`prefers-reduced-motion: reduce`，1440×900 / 390×844 | `docs/screenshots/*.png`（paper、terminal、390） |

## 审计说明

- 官方 `dndl3_audit.mjs` 在应用路由需要携带登录 token；本仓以 `localStorage.token` 注入测试账户（seed 的 `test@njupt.edu.cn`），未改后端鉴权。
- 自建审计在 terminal 主题切换后偶发把 paper 的画布色与 terminal 的文字色混读（同一元素 fg/bg 不同主题），属于 CDP 采样时序；官方脚本复跑为 0。焦点对比度检查按“基准样式 vs 聚焦后样式”对比，固定层焦点环为 2px `--d3-focus`。
- 移动端 390 的 topbar 元信息按固定层降至 9px，属上游设计，不在页面层覆盖。

## 未验证边界

- 未在 Safari、Firefox、真实 iOS/Android 设备上验证；截图来自 headless Edge。
- 未做生产部署、Lighthouse、屏幕阅读器实测；未连接真实付费 AI 服务（`/ai` 使用本地后端）。
- 后端 40 项测试通过，但未在全新数据库上重跑 seed 之外的迁移/并发场景。
