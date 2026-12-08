# njupt-kb

[English](README.md) | 简体中文 | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

这是 [2552555/njupt-kb](https://github.com/2552555/njupt-kb) 的 fork，面向南京邮电大学（NJUPT）的校园知识库。学生可以共享课程资料、发布保研经验，并检索已有内容。

维护者：[dreamnight16](https://github.com/dreamnight16)。上游归属、许可证状态以及本 fork 实际改动的文件清单见 [docs/UPSTREAM.md](docs/UPSTREAM.md)。

![njupt-kb 首页，本地实际运行](docs/screenshots/desktop-home.png)

*本地构建的首页：档案总数来自 API，没有占位计数器。*

## 为什么 fork

上游是 v1.0 快照。前后端登录契约不一致：前端发送 multipart 的 `username`，后端接收 JSON `email` 并返回 `token`，而前端读取 `access_token`。AI 页面使用硬编码预设直接作答，从未调用 API。两条路径都没有自动化测试。本 fork 修复契约，用有边界的本地检索替换虚假的 AI 回答，并补充 API 与权限边界测试。

## 已实现

- FastAPI 后端：SQLAlchemy 异步模型、JWT 认证、资源、积分、评论、收藏、搜索，以及保研/竞赛/转专业/考研栏目。
- 登录和注册接收 JSON `{email, password}`，返回 `{token, user}`。
- 资源修改/删除仅限上传者或管理员。下载扣除 2 积分并向上传者奖励 1 积分；积分不足返回 400。
- `/api/ai/chat` 在生效中的资源和保研经验上做本地关键词检索，返回命中的来源，标记 `model_used="local-keyword-retrieval"`，不声称生成答案，也不调用外部模型 API。
- Next.js 前端使用 JSON 登录契约，只展示服务端提供的个人资料字段；已移除伪造的活动热力图和等级/评分数值。
- 凭据使用带盐 scrypt（n=2^14, r=8, p=1）哈希，参数与盐写入哈希字符串；兼容旧的无盐 SHA-256 哈希，并在登录成功后自动升级。
- 登录在每个后端进程内按客户端 IP + 邮箱限制 15 分钟内 5 次失败，超过后返回 429 并带 `Retry-After`。
- `SECRET_KEY` 缺失或仍为已知开发占位符时后端拒绝启动；CORS 默认只允许明确的 localhost 来源，且拒绝通配来源。
- 40 个 pytest 测试覆盖登录契约、JWT 拒绝路径、凭据哈希/升级、登录限流、资源归属/管理员权限、下载积分和 AI 检索/保存。

## 界面

前端按 DNDL 3.0（Precision Paper）组织。固定层 `frontend/public/vendor/dndl3/`（`tokens.css`、`dndl.css`、`js/dndl.js` 与 `assets/fonts/`）原样复制自 dreamnight-design 提交 3c4937b（3.0.0-rc.1），未改动 token 值；`html[data-theme]` 与 `data-density` 选择主题上下文，`frontend/src/kb.css` 定义本产品的页面构图。领域对象到界面位置的映射见 [docs/DNDL-OBJECTS.md](docs/DNDL-OBJECTS.md)，迁移偏离与环境限制见 [docs/DNDL-DECISIONS.md](docs/DNDL-DECISIONS.md)。

以下截图都来自本地实际运行的构建，使用合成种子数据，2026-12-08 拍摄，尺寸为 1440x900 和 390x844；未标注的为 paper 主题。

![带类型筛选的资料列表](docs/screenshots/desktop-resources.png)

*资料目录：类型筛选、搜索、排序和分页都由 API 提供数据。*

![带元数据与评论的资料详情](docs/screenshots/desktop-resource-detail.png)

*资料详情：元数据面板、下载/收藏/评论操作，以及上传者自己的删除入口。*

![搜索无结果](docs/screenshots/desktop-empty-search.png)

*空结果：页面明确说明没有匹配记录，并引导上传，不编造结果。*

![登录失败与本地化错误](docs/screenshots/desktop-login-failure.png)

*登录失败：后端的凭据错误留在表单内，并以中文显示。*

![终端主题首页](docs/screenshots/desktop-home-terminal.png)

*同一构建的终端主题：固定层翻转画布与墨色，档案牌仍是视觉锚点。*

![移动端首页](docs/screenshots/mobile-home.png)

*390x844 的移动端首页：rail 隐藏，8 个入口全部保留在可横向滚动的顶栏。*

## 目录

- `backend/` FastAPI 应用、SQLAlchemy 模型、pytest 测试。
- `frontend/` Next.js 16 应用（React 19、Zustand、axios）。
- `docs/UPSTREAM.md` 上游归属与改动边界。
- `docs/DNDL-OBJECTS.md` 领域对象到界面的映射与 DNDL token 角色。
- `docs/DNDL-DECISIONS.md` DNDL 3.0 迁移偏离、环境限制与审计证据。

## 后端

需要 Python 3.11 或更高版本；下列测试在 Python 3.14.3 上运行。

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

启动前把 `.env.example` 复制为 `.env`，并将 `SECRET_KEY` 设为随机值，例如 `python -c "import secrets; print(secrets.token_urlsafe(32))"` 的输出。留空或使用已知占位符时服务会拒绝启动。

API 监听 `http://localhost:8000`，OpenAPI 文档在 `/docs`，健康检查在 `/api/health`。数据库默认使用 `backend/.env` 中 `DATABASE_URL` 指定的 SQLite 文件。启动时通过 `create_all` 建表，没有迁移文件。

## 前端

需要 Node.js 20 或更高版本（已在 24.14.1 上验证）。

```powershell
cd frontend
npm install
npm run dev
```

界面位于 `http://localhost:3000`，并将 `/api/*` 重写到 `NEXT_PUBLIC_API_URL`（默认 `http://localhost:8000`）。

生产构建包含 TypeScript 检查；发布前必须通过。已在 Next.js 16.2.12 上验证 15/15 静态页面，退出码 0。

```powershell
npm run build
```

## 测试

```powershell
cd backend
python -m pytest
```

当前预期结果：`40 passed`。测试使用临时 SQLite 数据库，不使用校园账号或私有数据。

## 使用

1. 使用以 `@njupt.edu.cn` 结尾的邮箱注册；本地创建的测试账号即可。
2. 登录后可上传或编辑资源，并在搜索页或 AI 页检索匹配的资料与经验帖。
3. AI 页首条消息会明确说明：这里执行的是本地关键词检索，不生成答案。

## 限制

- 没有 Alembic 迁移；启动时用 `create_all` 建表。
- 没有 CI 配置。测试和构建仅在 Windows 本地运行。
- 检索是标题/描述/目标院校/专业/建议上的子串匹配，不是语义检索，也不生成文章。
- 没有校园 SSO，也没有邮箱验证；注册只检查邮箱域名和密码长度。
- `backend/.env` 不再被跟踪；从 `.env.example` 复制并生成密钥。`.env.production` 仍是继承的占位模板。没有非占位 `SECRET_KEY` 时启动失败。
- 登录限流是进程内且按 worker 独立，重启即清空；多 worker/多实例不共享失败计数。限流键为 `request.client.host` + 邮箱，若反向代理后的真实客户端地址有意义，需要正确转发。
- 旧哈希只会在账号成功登录时升级；不活跃账号会保留旧哈希直到下次登录。
- 本 fork 未部署，也未做发布验证。

## 许可证

检查本 fork 时（2026-12-06），上游没有 LICENSE 文件，GitHub API 报告 `license: null`。本仓库不对上游代码重新授权。再分发前请阅读 [docs/UPSTREAM.md](docs/UPSTREAM.md)。