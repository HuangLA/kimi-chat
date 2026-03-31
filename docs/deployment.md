# 部署指南

## Docker Compose

```bash
cp .env.example .env
docker compose up --build -d
```

启动后：

- `http://localhost`：前端 + Nginx 反向代理
- `http://localhost/health`：健康检查
- `http://localhost/docs`：FastAPI Swagger 文档

后端容器启动时会先执行数据库迁移，再启动 `uvicorn`。

如果你不想维护 `.env`，可以直接使用仓库里的单文件 NAS 配置：

```bash
docker compose -f docker-compose.nas.yml up --build -d
```

这时只需要直接编辑 `docker-compose.nas.yml`。

## 服务组成

- `postgres`: PostgreSQL 16
- `backend`: FastAPI API 服务
- `frontend`: Nginx 静态资源服务，并代理后端接口

## 推荐环境变量

至少建议在 `.env` 中设置：

- `JWT_SECRET_KEY`
- `CREDENTIAL_ENCRYPTION_SECRET`
- `POSTGRES_PASSWORD`
- `ENABLE_REAL_LLM=true`
- `MOCK_LLM=false`
- `MOONSHOT_API_KEY=你的 Kimi 开放平台 Key`
- `DEFAULT_MODEL=kimi-k2.5`

## 当前 Docker 支持范围

- 开箱即用：Kimi 开放平台 API 模式
- 需要用户先在设置页保存自己的 Kimi Key，模型下拉才会出现对应模型
- 用户保存的 provider 配置存储在数据库中，并按用户隔离

## 关于 Kimi CLI

默认 Docker 镜像没有内置 `kimi` CLI，所以 `Kimi for Coding` 不属于当前 Compose 的默认部署路径。

如果你要在容器里使用 `Kimi for Coding`，需要额外处理：

- 将 `kimi` 命令装进镜像
- 提供可用的 Kimi Code Key
- 开启 `KIMI_CLI_ENABLED=true`
- 开启 `KIMI_CLI_AUTO_APPROVE=true`
- 处理 share 目录、工作目录和安全边界

## NAS / Docker CLI 增强版

项目已经提供一套可叠加的 NAS 配置：

- `backend/Dockerfile.kimi-cli`
- `docker-compose.kimi-cli.yml`
- `docker-compose.nas.yml`

启动命令：

```bash
docker compose -f docker-compose.yml -f docker-compose.kimi-cli.yml up --build -d
```

建议同时在 `.env` 中配置：

- `KIMI_CLI_WORKSPACE=/volume1/dev/your-project`
- `KIMI_CLI_SHARE_PATH=/volume1/docker/kimi-chat/kimi-share`
- `KIMI_CLI_UID=实际宿主机用户 UID`
- `KIMI_CLI_GID=实际宿主机用户 GID`

说明：

- 这层叠加会把后端镜像切到 Python 3.13，并通过 `uv tool install --python 3.13 kimi-cli` 安装官方 CLI
- 它会把宿主机代码目录挂载到容器内的 `/workspace`
- 它会把 Kimi CLI 的会话目录持久化到宿主机
- 它会把默认模型切到 `kimi-for-coding`
- 如果你只想改一个文件，直接用 `docker-compose.nas.yml` 会更适合 NAS

部署后你仍然需要在前端设置页为每个账号保存 `Kimi Code Key + CLI`，聊天页才会显示 `Kimi for Coding`

## 生产建议

- 修改 `JWT_SECRET_KEY`
- 修改 `CREDENTIAL_ENCRYPTION_SECRET`
- 使用真实 PostgreSQL 密码
- 优先使用开放平台 API 模式
- 关闭 `MOCK_LLM`
- 使用外部日志和监控
