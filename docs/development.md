# 开发指南

## 目录

- `backend/`: FastAPI、SQLAlchemy、Alembic、pytest
- `frontend/`: React、TypeScript、Tailwind、Zustand、Vitest
- `e2e/`: Playwright 端到端测试

## 后端启动

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -e ".[dev,llm]"
.venv/bin/alembic upgrade head
.venv/bin/uvicorn main:app --reload
```

默认地址：`http://127.0.0.1:8000`

## 前端启动

```bash
cd frontend
npm install
npm run dev
```

默认地址：`http://127.0.0.1:5173`

## 数据库迁移

```bash
cd backend
.venv/bin/alembic upgrade head
```

如果你想在纯前端联调时跳过迁移，可以在 `.env` 里将 `AUTO_CREATE_TABLES=true` 作为临时开关；默认仍建议显式执行 Alembic。

## 真实 Kimi 接入

1. 复制 `.env.example` 为 `.env`
2. 将 `ENABLE_REAL_LLM=true`
3. 将 `MOCK_LLM=false`
4. 二选一完成接入：
   - 开放平台模式：填写 `MOONSHOT_API_KEY`
   - 本机 CLI 模式：填写 `KIMI_CODE_API_KEY`
5. 如果使用本机 CLI 模式，确认本机已安装 `kimi`
6. CLI 模式下显式开启 `KIMI_CLI_ENABLED=true`
7. Web 集成需要显式开启 `KIMI_CLI_AUTO_APPROVE=true`
8. 如需限制 CLI 工作目录，设置 `KIMI_CLI_WORK_DIR`
9. 如需修改 Kimi Code 入口，设置 `KIMI_CODE_BASE_URL`，默认值为 `https://api.kimi.com/coding/v1`

注意：Kimi CLI 的 print 模式会自动批准操作，当前方案只适合你自己本机或受信任环境，不建议直接暴露给陌生用户。

## 当前模型目录

- `Kimi K2.5`
- `Kimi K2`
- `Kimi K2 Thinking`
- `Kimi for Coding`

聊天页的模型下拉只会展示当前用户已经在设置页连通的模型。

## 用户隔离说明

- 用户在设置页保存的 Kimi Key 是按账号隔离的
- 不同用户不会共享彼此的模型列表
- 聊天页模型选择只基于当前登录用户自己的可用配置
