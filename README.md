# Kimi Chat Workspace

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

多用户 Kimi 聊天应用，包含 FastAPI 后端、React + TypeScript 前端、PostgreSQL 数据库和 Docker 部署配置。

## 主要特性

- JWT 用户注册、登录和多账号会话隔离
- 对话 CRUD、消息历史、流式 SSE 聊天
- 仅支持 Kimi provider，并按用户隔离保存接入配置
- Kimi 开放平台模型：`Kimi K2.5`、`Kimi K2`、`Kimi K2 Thinking`
- 本机 `Kimi CLI` 集成：`Kimi for Coding`
- 自动记忆提取、记忆注入、手动记忆管理
- 响应式聊天工作台，兼容桌面和手机
- Docker Compose 部署

## 项目结构

- `backend/`: FastAPI、SQLAlchemy、Alembic、pytest
- `frontend/`: React、TypeScript、Tailwind、Zustand、Vitest
- `docs/`: 开发和部署文档
- `e2e/`: Playwright 端到端测试

## 本地开发

1. 复制环境变量模板：`cp .env.example .env`
2. 如果要接真实模型，将 `.env` 中的 `ENABLE_REAL_LLM=true`、`MOCK_LLM=false`
3. 选择一种 Kimi 接入方式：
   - 推荐：填写 `MOONSHOT_API_KEY`，启用开放平台模型
   - 可选：本机安装 `kimi` CLI，再填写 `KIMI_CODE_API_KEY`，同时开启 `KIMI_CLI_ENABLED=true` 和 `KIMI_CLI_AUTO_APPROVE=true`
4. 启动后端：
   - `cd backend`
   - `python -m venv .venv`
   - `source .venv/bin/activate`
   - `pip install -e ".[dev,llm]"`
   - `.venv/bin/alembic upgrade head`
   - `.venv/bin/uvicorn main:app --reload`
5. 启动前端：
   - `cd frontend`
   - `npm install`
   - `npm run dev`

默认地址：

- 前端：`http://127.0.0.1:5173`
- 后端：`http://127.0.0.1:8000`
- 设置页：`http://127.0.0.1:5173/settings`

## 模型与设置

- 聊天页的模型选择只显示当前用户自己已保存且可用的 Kimi 模型
- 新账号如果还没在设置页添加 Kimi 配置，模型下拉不会出现任何选项
- 用户保存的 API Key 存在数据库里，并按 `user_id` 隔离
- Docker / 服务器级环境变量不会直接出现在聊天页模型选择里

## Docker 部署

```bash
cp .env.example .env
```

推荐至少修改这些值：

- `JWT_SECRET_KEY`
- `CREDENTIAL_ENCRYPTION_SECRET`
- `POSTGRES_PASSWORD`
- `ENABLE_REAL_LLM=true`
- `MOCK_LLM=false`
- `MOONSHOT_API_KEY=你的开放平台 Key`

然后启动：

```bash
docker compose up --build -d
```

默认入口：

- `http://localhost`：前端 + Nginx
- `http://localhost/health`：健康检查
- `http://localhost/docs`：后端 Swagger

当前 Docker Compose 默认面向 Kimi 开放平台 API 部署，后端启动时会自动执行 `alembic upgrade head`。

如果你不想再维护 `.env`，项目现在还提供了一份“单文件 NAS 配置”：

- `docker-compose.nas.yml`

这份文件已经把 NAS 常用的端口、CLI 镜像、工作目录挂载和持久化目录都写进去了，你只需要直接改 YAML 里的值，然后执行：

```bash
docker compose -f docker-compose.nas.yml up --build -d
```

## 关于 Kimi CLI

`Kimi for Coding` 这条链路依赖本机 `kimi` CLI、Kimi Code Key 和自动批准能力，更适合你自己的受信任开发机。默认 Docker 镜像没有内置 `kimi` 命令，所以容器部署时推荐使用开放平台 API 模式。

如果你确实要在容器里跑 `Kimi CLI`，需要自行构建带 `kimi` 可执行文件的镜像，并处理 Key、工作目录和自动批准策略。

## NAS 上启用 Kimi CLI

项目现在额外提供了一层 NAS / Docker 用的 `Kimi CLI` 叠加配置：

- `backend/Dockerfile.kimi-cli`：在后端镜像里安装 `kimi` CLI
- `docker-compose.kimi-cli.yml`：覆盖默认 compose，把后端切到 `kimi-for-coding`
- `docker-compose.nas.yml`：不依赖 `.env` 的 NAS 单文件配置

使用方式：

1. 复制环境变量：`cp .env.example .env`
2. 在 `.env` 中至少确认这些值：
   - `ENABLE_REAL_LLM=true`
   - `MOCK_LLM=false`
   - `KIMI_CLI_WORKSPACE=/你的宿主机代码目录`
   - `KIMI_CLI_SHARE_PATH=/你的宿主机持久化目录`
   - `KIMI_CLI_UID` / `KIMI_CLI_GID` 改成 NAS 上实际文件用户
3. 预先创建并授权宿主机目录：
   - 工作目录给 `KIMI_CLI_WORKSPACE`
   - 会话目录给 `KIMI_CLI_SHARE_PATH`
4. 启动：

```bash
docker compose -f docker-compose.yml -f docker-compose.kimi-cli.yml up --build -d
```

需要注意：

- 这层部署只是在容器里安装并启用 `kimi` CLI，本项目前端仍然要求“每个用户自己在设置页保存 `Kimi Code Key + CLI`”后，聊天页才会出现 `Kimi for Coding`
- `KIMI_CLI_AUTO_APPROVE` 在这层配置里默认会开启，所以只建议部署到你自己或受信任成员使用的 NAS
- 如果你把工作目录挂到真实代码仓库，`Kimi CLI` 就会对那个目录拥有读写能力
- 如果你不想再维护 `.env`，直接改 `docker-compose.nas.yml` 会更省事
