# 多用户大模型聊天软件 - 工作计划

## TL;DR

> **项目**: 同时支持桌面和移动端的响应式LLM聊天应用，支持多模型切换(Kimi/OpenAI/Claude等)
>
> **核心特性**: 多用户JWT认证、对话历史、自动记忆提取、玻璃拟态UI设计、多模型Provider支持
>
> **技术栈**: React + TypeScript (前端) | Python + FastAPI (后端) | PostgreSQL | Docker | LiteLLM + PydanticAI
>
> **测试策略**: TDD (测试驱动开发)
>
> **Estimated Effort**: 大型项目 (15+ 任务，预计3-5天)
>
> **Parallel Execution**: YES - 4个执行波次，最大化并行效率
>
> **Critical Path**: Wave 1 (基础设置) → Wave 2 (后端核心) → Wave 3 (前端界面) → Wave 4 (集成与部署) → 最终验证

---

## Context

### Original Request
用户希望创建一个同时支持电脑网页端和手机网页端的大模型聊天软件，接入Kimi Code API，使用k2.5作为基础LLM。支持历史记录、新建对话等基本功能。同时支持多用户体系，通过账号密码登录，账户之间互相隔离，账户本身支持自动记忆功能。

### Interview Summary
**Key Discussions**:
- **技术栈**: React + Python FastAPI 前后端分离架构
- **Agent框架**: LiteLLM (多模型统一接口) + PydanticAI (Agent逻辑和记忆管理)
- **数据库**: PostgreSQL 用于用户和对话数据存储
- **认证方案**: JWT Token 无状态认证
- **UI设计**: 玻璃拟态 (Glassmorphism) 风格，现代化设计
- **记忆功能**: 自动记忆 - 系统从对话中提取用户偏好并在后续对话中应用
- **测试策略**: TDD (测试驱动开发) - 先写测试再实现
- **部署方式**: Docker + Docker Compose 容器化部署
- **多模型支持**: 参考OpenCode架构，支持Kimi/OpenAI/Anthropic/Google等多Provider

### Metis Review
**Identified Gaps** (addressed):
- ✅ 账户记忆提取的触发条件和存储方式已明确
- ✅ 流式响应处理在前后端的实现策略
- ✅ 响应式断点设计（移动端优先）
- ✅ 数据库表设计考虑数据隔离
- ✅ API速率限制和错误处理策略

---

## Work Objectives

### Core Objective
构建一个生产级的多用户LLM聊天应用，具备完整的用户认证、对话管理、历史记录、自动记忆功能，采用玻璃拟态UI设计，支持响应式布局。

### Concrete Deliverables
1. **后端服务**: FastAPI + PostgreSQL + JWT认证
2. **前端应用**: React + TypeScript + 玻璃拟态UI
3. **Docker配置**: 完整的容器化部署方案
4. **测试套件**: 前后端单元测试和集成测试
5. **文档**: API文档、部署指南、使用说明

### Definition of Done
- [ ] 用户可以通过JWT认证登录/注册
- [ ] 用户可以创建新对话并查看历史
- [ ] 聊天支持Kimi API流式响应
- [ ] 系统从对话自动提取用户偏好并应用
- [ ] 应用在手机和桌面端都正常显示
- [ ] 所有测试通过
- [ ] Docker一键启动所有服务

### Must Have
1. 用户注册/登录/登出功能
2. JWT认证中间件保护API
3. 创建/删除/重命名对话
4. 发送消息并接收流式回复
5. 对话历史列表展示
6. 自动记忆提取和存储
7. 玻璃拟态响应式UI
8. Docker容器化部署
9. **多模型Provider支持** (Kimi, OpenAI, Anthropic等)
10. **用户可切换不同LLM模型**
11. **统一的模型接口抽象层**

### Must NOT Have (Guardrails)
- ❌ 不使用Server-Side Rendering (SSR)
- ❌ 不实现实时消息推送(Websocket)
- ❌ 不支持文件上传功能
- ❌ 不实现多语言支持(仅中文)
- ❌ 不实现社交功能(分享对话等)
- ❌ 不实现账户间的消息互通
- ❌ 不使用任何CSS-in-JS库(使用Tailwind)
- ❌ 不硬编码敏感信息(使用环境变量)

---

## Technical Architecture

### Multi-Model Support Architecture (LiteLLM + PydanticAI)

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                     │
│         Model Selector: Kimi/GPT/Claude/Gemini         │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                   FastAPI Backend                       │
│  ┌─────────────────────────────────────────────────┐   │
│  │              PydanticAI Agent                    │   │
│  │  - Memory Management                             │   │
│  │  - Auto Memory Extraction                        │   │
│  │  - Conversation History                          │   │
│  │  - Structured Output                             │   │
│  └─────────────────────────────────────────────────┘   │
│                           │                            │
│                           ▼                            │
│  ┌─────────────────────────────────────────────────┐   │
│  │              LiteLLM Proxy                       │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐           │   │
│  │  │  Kimi   │ │ OpenAI  │ │Anthropic│  ...      │   │
│  │  │ Adapter │ │ Adapter │ │ Adapter │           │   │
│  │  └─────────┘ └─────────┘ └─────────┘           │   │
│  │  Unified OpenAI-compatible API                   │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  PostgreSQL Database                    │
│  - users, conversations, messages                       │
│  - memories (user preferences)                          │
│  - model_configs (per-user model settings)              │
└─────────────────────────────────────────────────────────┘
```

### Key Libraries

| Library | Purpose | Version |
|---------|---------|---------|
| **LiteLLM** | Multi-model proxy (100+ providers) | `^1.0.0` |
| **PydanticAI** | Agent framework with type safety | `^0.0.20` |
| **OpenAI SDK** | Base SDK (LiteLLM compatible) | `^1.0.0` |

### Supported Models (Phase 1)
- ✅ **Kimi** (k2.5, k1.5) - Moonshot
- ✅ **OpenAI** (GPT-4, GPT-3.5) 
- ✅ **Anthropic** (Claude 3 Opus/Sonnet/Haiku)
- 🔄 **Google** (Gemini) - Phase 2
- 🔄 **Local Models** (Ollama) - Phase 2

---

## Verification Strategy

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed.

### Test Decision
- **Infrastructure exists**: NO (need setup)
- **Automated tests**: TDD (Test-Driven Development)
- **Framework**: 
  - Backend: pytest + pytest-asyncio + httpx
  - Frontend: Vitest + React Testing Library + Playwright (E2E)
- **QA Policy**: Every task includes agent-executed QA scenarios

### QA Policy
Every task MUST include agent-executed QA scenarios:
- **Backend API**: Use `curl` commands to test endpoints
- **Frontend/UI**: Use Playwright for browser automation
- **Database**: Use SQL queries to verify data
- **Evidence saved to**: `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation - 可并行):
├── Task 1: 项目初始化和Docker配置 [quick]
├── Task 2: 数据库模型和迁移 [quick]  
├── Task 3: 后端基础架构(配置、依赖) [quick]
├── Task 4: 前端React项目初始化 [quick]
└── Task 5: 玻璃拟态设计系统 [visual-engineering]

Wave 2 (Backend Core - 高并行):
├── Task 6: 用户认证系统(JWT) [quick]
├── Task 7: 对话CRUD API [unspecified-high]
├── Task 8: LiteLLM多模型集成(流式响应) [deep]
├── Task 9: PydanticAI Agent + 记忆系统 [deep]
├── Task 10: 自动记忆提取功能 [unspecified-high]
├── Task 11: 后端单元测试 [quick]
└── Task 12: API文档 [quick]

Wave 3 (Frontend UI - 高并行):
├── Task 13: 认证页面(登录/注册) [visual-engineering]
├── Task 14: 聊天界面组件 [visual-engineering]
├── Task 15: 模型选择器组件 [visual-engineering]
├── Task 16: 对话历史侧边栏 [visual-engineering]
├── Task 17: 前端状态管理(Zustand) [quick]
├── Task 18: API客户端封装 [quick]
└── Task 19: 前端单元测试 [quick]

Wave 4 (Integration & Deploy):
├── Task 20: 前后端联调 [deep]
├── Task 21: E2E测试(Playwright) [unspecified-high]
├── Task 22: 响应式优化 [visual-engineering]
├── Task 23: Docker Compose最终配置 [quick]
└── Task 24: 文档编写 [writing]

Wave FINAL (4 Review Tasks):
├── Task F1: Plan Compliance Audit (oracle)
├── Task F2: Code Quality Review (unspecified-high)
├── Task F3: Real Manual QA (unspecified-high)
└── Task F4: Scope Fidelity Check (deep)
-> Present results -> Get user okay

Critical Path: Wave 1 → Wave 2 → Wave 3 → Wave 4 → Wave FINAL
Parallel Speedup: ~60% faster than sequential
Max Concurrent: 6 tasks (Wave 2 & 3)
```

### Dependency Matrix

| Task | Depends On | Blocks |
|------|-----------|--------|
| 1 | — | 2, 3, 4, 5 |
| 2 | 1 | 6, 7, 8, 9, 10 |
| 3 | 1 | 6, 7, 8, 9, 10, 11, 12 |
| 4 | 1 | 5, 13, 14, 15, 16, 17, 18, 19 |
| 5 | 4 | 13, 14, 15, 16, 22 |
| 6 | 2, 3 | 7, 13, 20 |
| 7 | 2, 3, 6 | 8, 14, 15, 16, 20 |
| 8 | 3, 7 | 9, 20 |
| 9 | 2, 8 | 10, 20 |
| 10 | 2, 9 | 20 |
| 11 | 3 | — |
| 12 | 3 | — |
| 13 | 4, 5, 6 | 20, 21 |
| 14 | 4, 5, 7, 8 | 20, 21 |
| 15 | 4, 5, 7, 8 | 20, 21 |
| 16 | 4, 5, 7 | 20, 21 |
| 17 | 4 | 13, 14, 15, 16 |
| 18 | 4 | 13, 14, 15, 16, 19 |
| 19 | 4, 18 | — |
| 20 | 6, 7, 8, 9, 10, 13, 14, 15, 16 | 21, 22, 23 |
| 21 | 20 | — |
| 22 | 5, 20 | 23 |
| 23 | 20, 22 | 24 |
| 24 | 23 | — |

---

## TODOs

### Wave 1: Foundation

- [ ] 1. 项目初始化和Docker配置

  **What to do**:
  - 创建项目根目录结构
  - 创建 `docker-compose.yml` 配置PostgreSQL、后端、前端服务
  - 创建 `.env.example` 模板文件(不提交真实密钥)
  - 初始化Git仓库并创建 `.gitignore`
  - 创建 `README.md` 项目说明

  **Must NOT do**:
  - 不要提交真实的API密钥到Git
  - 不要配置复杂的CI/CD

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 2, 3, 4, 5
  - **Blocked By**: None

  **References**:
  - Docker Compose官方文档: https://docs.docker.com/compose/

  **Acceptance Criteria**:
  - [ ] `docker-compose up --build` 能启动所有服务
  - [ ] PostgreSQL容器正常运行
  - [ ] 项目结构清晰

  **QA Scenarios**:
  ```
  Scenario: Docker配置验证
    Tool: Bash
    Steps:
      1. cd /project && docker-compose config
      2. 检查输出是否包含postgres、backend、frontend服务
    Expected Result: 配置验证成功，无错误
    Evidence: .sisyphus/evidence/task-1-docker-config.txt
  ```

  **Commit**: YES
  - Message: `chore: initialize project with Docker setup`
  - Files: `docker-compose.yml`, `.env.example`, `.gitignore`, `README.md`

---

- [ ] 2. 数据库模型和迁移

  **What to do**:
  - 设计数据库表结构:
    - `users`: id, username, password_hash, created_at, updated_at
    - `conversations`: id, user_id, title, created_at, updated_at
    - `messages`: id, conversation_id, role(user/assistant), content, created_at
    - `memories`: id, user_id, content, extracted_from, created_at
  - 使用SQLAlchemy定义模型
  - 配置Alembic进行数据库迁移
  - 创建初始迁移脚本
  - 编写测试验证模型定义

  **Must NOT do**:
  - 不要明文存储密码
  - 不要在模型间使用硬编码外键关系导致循环导入

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 6, 7, 8, 9
  - **Blocked By**: Task 1

  **References**:
  - SQLAlchemy 2.0文档: https://docs.sqlalchemy.org/
  - Alembic文档: https://alembic.sqlalchemy.org/

  **Acceptance Criteria**:
  - [ ] `alembic upgrade head` 成功创建所有表
  - [ ] 模型测试全部通过: `pytest backend/tests/test_models.py -v`
  - [ ] 表结构符合设计文档

  **QA Scenarios**:
  ```
  Scenario: 数据库迁移验证
    Tool: Bash
    Steps:
      1. cd backend && alembic upgrade head
      2. docker exec postgres psql -U chatapp -d chatapp -c "\dt"
    Expected Result: 显示users, conversations, messages, memories表
    Evidence: .sisyphus/evidence/task-2-db-migration.txt
  ```

  **Commit**: YES
  - Message: `feat(backend): add database models and migrations`
  - Files: `backend/models/`, `backend/alembic/`, `backend/tests/test_models.py`

---

- [ ] 3. 后端基础架构(配置、依赖)

  **What to do**:
  - 创建FastAPI项目结构
  - 配置 `pyproject.toml` 或 `requirements.txt`
  - 设置FastAPI应用实例和配置
  - 配置CORS(允许前端访问)
  - 设置日志配置
  - 创建数据库连接池管理
  - 编写基础健康检查端点 `/health`
  - 编写测试验证基础架构

  **Must NOT do**:
  - 不要硬编码配置，全部使用环境变量
  - 不要在生产环境开启详细错误信息

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 6, 7, 8, 9, 10, 11
  - **Blocked By**: Task 1

  **References**:
  - FastAPI文档: https://fastapi.tiangolo.com/

  **Acceptance Criteria**:
  - [ ] `cd backend && uvicorn main:app --reload` 能启动
  - [ ] 访问 `http://localhost:8000/health` 返回 `{ "status": "ok" }`
  - [ ] CORS配置正确
  - [ ] 基础测试通过

  **QA Scenarios**:
  ```
  Scenario: 健康检查端点
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:8000/health
    Expected Result: {"status":"ok"}
    Evidence: .sisyphus/evidence/task-3-health-check.json
  ```

  **Commit**: YES
  - Message: `feat(backend): setup FastAPI project structure`
  - Files: `backend/main.py`, `backend/config.py`, `backend/database.py`, `backend/tests/test_basic.py`

---

- [ ] 4. 前端React项目初始化

  **What to do**:
  - 使用 Vite + React + TypeScript 创建项目
  - 配置 ESLint + Prettier
  - 安装依赖: Tailwind CSS, React Query, Axios, React Router, Zustand
  - 创建基础项目结构: `src/components/`, `src/pages/`, `src/stores/`, `src/api/`, `src/types/`
  - 配置 Tailwind CSS
  - 创建基础路由结构
  - 编写测试环境配置(Vitest)

  **Must NOT do**:
  - 不要使用Create React App(已废弃)
  - 不要配置复杂的Webpack

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 5, 12, 13, 14, 15, 16, 17
  - **Blocked By**: Task 1

  **References**:
  - Vite文档: https://vitejs.dev/
  - Tailwind CSS文档: https://tailwindcss.com/

  **Acceptance Criteria**:
  - [ ] `cd frontend && npm run dev` 能启动
  - [ ] `npm run build` 成功构建
  - [ ] 访问 `http://localhost:5173` 显示基础页面
  - [ ] Tailwind CSS样式生效

  **QA Scenarios**:
  ```
  Scenario: 前端启动验证
    Tool: Bash
    Steps:
      1. cd frontend && npm run dev &
      2. sleep 3 && curl -s http://localhost:5173 | head -20
    Expected Result: 返回HTML页面包含React应用挂载点
    Evidence: .sisyphus/evidence/task-4-frontend-start.txt
  ```

  **Commit**: YES
  - Message: `feat(frontend): initialize React + TypeScript + Vite project`
  - Files: `frontend/` (vite.config.ts, package.json, src/, public/)

---

- [ ] 5. 玻璃拟态设计系统

  **What to do**:
  - 在Tailwind中配置玻璃拟态CSS变量和工具类
  - 创建基础UI组件库:
    - `GlassCard` - 玻璃卡片容器
    - `GlassButton` - 玻璃按钮
    - `GlassInput` - 玻璃输入框
    - `GlassModal` - 玻璃模态框
  - 定义颜色主题(主色、背景色、文字色)
  - 创建响应式断点工具类
  - 编写组件展示文档

  **Must NOT do**:
  - 不要使用第三方UI库(如Ant Design)
  - 不要过度使用透明度导致可读性差
  - 不要使用紫色渐变配白底(AI slop)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: ["/frontend-ui-ux"]

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 12, 13, 14, 20
  - **Blocked By**: Task 4

  **References**:
  - 玻璃拟态设计指南: https://uxdesign.cc/glassmorphism-in-user-interfaces-1f39bb1308c9

  **Acceptance Criteria**:
  - [ ] 所有组件在Storybook或测试页面可见
  - [ ] 玻璃效果在Chrome、Firefox、Safari正常显示
  - [ ] 移动端和桌面端显示正确
  - [ ] 对比度符合WCAG AA标准

  **QA Scenarios**:
  ```
  Scenario: 组件渲染测试
    Tool: Playwright
    Steps:
      1. 启动前端服务
      2. 访问组件测试页面
      3. 截图保存
    Expected Result: 玻璃效果可见，文字清晰可读
    Evidence: .sisyphus/evidence/task-5-glassmorphism.png
  ```

  **Commit**: YES
  - Message: `feat(frontend): add glassmorphism design system`
  - Files: `frontend/src/components/ui/`, `frontend/src/styles/`

---

### Wave 2: Backend Core

- [ ] 6. 用户认证系统(JWT)

  **What to do**:
  - 实现用户注册端点 `POST /auth/register`
  - 实现用户登录端点 `POST /auth/login`
  - 实现JWT token生成和验证
  - 创建认证中间件 `require_auth`
  - 实现获取当前用户信息 `GET /auth/me`
  - 实现登出端点(可选: token黑名单)
  - 使用bcrypt进行密码哈希
  - **TDD**: 先写测试，再实现功能

  **Must NOT do**:
  - 不要返回密码hash给前端
  - 不要使用过期的加密算法(MD5, SHA1)
  - 不要在token中包含敏感信息

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Tasks 7, 12, 18
  - **Blocked By**: Tasks 2, 3

  **References**:
  - PyJWT文档: https://pyjwt.readthedocs.io/
  - bcrypt文档: https://pypi.org/project/bcrypt/

  **Acceptance Criteria**:
  - [ ] 注册接口测试通过: `pytest tests/test_auth.py::test_register -v`
  - [ ] 登录接口测试通过: `pytest tests/test_auth.py::test_login -v`
  - [ ] JWT中间件能正确拦截未认证请求
  - [ ] 密码使用bcrypt正确哈希存储

  **QA Scenarios**:
  ```
  Scenario: 用户注册登录流程
    Tool: Bash (curl)
    Steps:
      1. curl -X POST http://localhost:8000/auth/register -H "Content-Type: application/json" -d '{"username":"testuser","password":"testpass123"}'
      2. curl -X POST http://localhost:8000/auth/login -H "Content-Type: application/json" -d '{"username":"testuser","password":"testpass123"}'
      3. 保存返回的access_token
      4. curl http://localhost:8000/auth/me -H "Authorization: Bearer $TOKEN"
    Expected Result: 
      - 注册返回201
      - 登录返回200 + access_token
      - /me返回用户信息
    Evidence: .sisyphus/evidence/task-6-auth-flow.json
  ```

  **Commit**: YES
  - Message: `feat(backend): implement JWT authentication`
  - Files: `backend/routers/auth.py`, `backend/services/auth.py`, `backend/tests/test_auth.py`

---

- [ ] 7. 对话CRUD API

  **What to do**:
  - 实现创建对话 `POST /conversations`
  - 实现获取对话列表 `GET /conversations`
  - 实现获取单个对话详情 `GET /conversations/{id}`
  - 实现更新对话标题 `PUT /conversations/{id}`
  - 实现删除对话 `DELETE /conversations/{id}`
  - 实现获取对话消息 `GET /conversations/{id}/messages`
  - 所有端点需认证，且只能访问自己的对话
  - **TDD**: 先写测试

  **Must NOT do**:
  - 不要返回其他用户的数据(严格数据隔离)
  - 不要一次性返回所有消息(需要分页)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Tasks 8, 13, 14, 18
  - **Blocked By**: Tasks 2, 3, 6

  **References**:
  - FastAPI CRUD最佳实践

  **Acceptance Criteria**:
  - [ ] 所有CRUD端点测试通过
  - [ ] 数据隔离验证通过(用户A无法访问用户B的数据)
  - [ ] 分页功能工作正常

  **QA Scenarios**:
  ```
  Scenario: 对话CRUD完整测试
    Tool: Bash (curl)
    Steps:
      1. 登录获取token
      2. POST /conversations 创建对话
      3. GET /conversations 验证列表包含新对话
      4. PUT /conversations/{id} 更新标题
      5. DELETE /conversations/{id} 删除对话
      6. GET /conversations/{id} 验证404
    Expected Result: 所有操作返回预期状态码
    Evidence: .sisyphus/evidence/task-7-conversation-crud.txt
  ```

  **Commit**: YES
  - Message: `feat(backend): add conversation CRUD endpoints`
  - Files: `backend/routers/conversations.py`, `backend/services/conversations.py`, `backend/tests/test_conversations.py`

---

- [ ] 8. LiteLLM多模型集成(流式响应)

  **What to do**:
  - 安装配置LiteLLM: `pip install litellm`
  - 配置多模型支持: Kimi, OpenAI, Anthropic
  - 创建LLM Provider配置模型和数据库表
  - 实现统一的聊天接口 `POST /chat/stream`
  - 实现模型列表接口 `GET /models`
  - 支持根据用户选择的provider动态路由
  - 处理SSE(Server-Sent Events)流式响应
  - 在流式传输中自动保存消息到数据库
  - 实现错误处理(网络错误、API错误、超时、模型不可用)
  - 添加API调用日志和成本跟踪
  - **TDD**: 先写测试(使用mock)

  **LiteLLM配置示例**:
  ```python
  from litellm import completion, streaming
  
  # 统一接口，自动路由到不同provider
  response = await completion(
      model=f"{provider}/{model}",  # e.g., "kimi/kimi-k2-5"
      messages=messages,
      stream=True,
      api_key=get_api_key(provider)
  )
  ```

  **Must NOT do**:
  - 不要在前端直接调用LLM API(安全考虑)
  - 不要阻塞事件循环
  - 不要泄露API密钥
  - 不要为每个provider写单独的处理逻辑

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Tasks 9, 10, 20
  - **Blocked By**: Tasks 3, 7

  **References**:
  - LiteLLM文档: https://docs.litellm.ai/
  - LiteLLM GitHub: https://github.com/BerriAI/litellm
  - FastAPI StreamingResponse: https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse

  **Acceptance Criteria**:
  - [ ] 支持Kimi, OpenAI, Anthropic三个provider
  - [ ] 流式接口能正确返回SSE数据
  - [ ] 消息自动保存到数据库
  - [ ] API错误正确处理
  - [ ] 模型列表接口返回可用模型
  - [ ] 测试使用mock，不调用真实API

  **QA Scenarios**:
  ```
  Scenario: 多模型流式聊天测试
    Tool: Bash (curl)
    Steps:
      1. 设置各provider的API_KEY环境变量
      2. GET /models 获取可用模型列表
      3. POST /chat/stream 分别测试Kimi、OpenAI、Anthropic
    Expected Result: 
      - 所有provider都能正常返回流式响应
      - 消息正确保存到数据库
    Evidence: .sisyphus/evidence/task-8-multimodel-chat.txt
  ```

  **Commit**: YES
  - Message: `feat(backend): integrate LiteLLM for multi-model support`
  - Files: `backend/services/llm.py`, `backend/routers/chat.py`, `backend/routers/models.py`, `backend/tests/test_chat.py`, `backend/tests/test_models.py`

---

- [ ] 9. PydanticAI Agent + 记忆系统

  **What to do**:
  - 安装配置PydanticAI: `pip install pydantic-ai`
  - 创建Agent配置模型
  - 实现对话历史管理 (使用PydanticAI的conversation history)
  - 实现系统提示构建器(包含用户记忆注入)
  - 集成LiteLLM作为Agent的模型后端
  - 创建记忆存储和管理服务
  - 实现记忆注入逻辑: 在发送消息前自动将相关记忆加入system prompt
  - 实现记忆查看和管理API `GET/POST/DELETE /memories`
  - **TDD**: 先写测试

  **PydanticAI集成示例**:
  ```python
  from pydantic_ai import Agent
  from pydantic_ai.models.litellm import LitellmModel
  
  agent = Agent(
      model=LitellmModel(f"{provider}/{model}"),
      system_prompt=build_system_prompt(user_id, memories),
      # 可添加result_validator进行记忆提取
  )
  ```

  **Must NOT do**:
  - 不要引入LangChain(太重)
  - 不要每次请求都重新加载记忆(使用缓存)
  - 不要让记忆无限增长(限制数量)

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Tasks 10, 20
  - **Blocked By**: Tasks 2, 8

  **References**:
  - PydanticAI文档: https://ai.pydantic.dev/
  - PydanticAI GitHub: https://github.com/pydantic/pydantic-ai

  **Acceptance Criteria**:
  - [ ] Agent能正确处理对话历史
  - [ ] 系统提示正确注入用户记忆
  - [ ] 记忆管理API工作正常
  - [ ] 集成测试通过

  **QA Scenarios**:
  ```
  Scenario: Agent记忆注入测试
    Tool: Bash (curl)
    Steps:
      1. 为用户添加记忆: "用户喜欢Python编程"
      2. 发送消息: "推荐一门编程语言"
      3. 验证AI回复中提到Python
    Expected Result: AI回复体现用户记忆
    Evidence: .sisyphus/evidence/task-9-agent-memory.txt
  ```

  **Commit**: YES
  - Message: `feat(backend): integrate PydanticAI Agent with memory system`
  - Files: `backend/services/agent.py`, `backend/services/memory.py`, `backend/routers/memories.py`, `backend/tests/test_agent.py`

---

- [ ] 10. 自动记忆提取功能

  **What to do**:
  - 设计记忆提取的触发机制(如: 对话结束后或定时任务)
  - 实现记忆提取提示词工程
  - 创建记忆提取服务，调用LLM分析对话内容
  - 解析LLM返回的结构化记忆数据
  - 实现记忆去重和更新逻辑
  - 实现记忆存储到PostgreSQL
  - 添加提取任务队列(可选，使用后台任务)
  - **TDD**: 先写测试

  **记忆提取流程**:
  ```
  1. 对话结束触发
  2. 发送提取提示给LLM: "从以下对话提取用户偏好..."
  3. LLM返回结构化JSON: {"preferences": [...], "facts": [...]}
  4. 解析并存储到memories表
  5. 去重: 如果记忆已存在，更新而非新建
  ```

  **Must NOT do**:
  - 不要每次对话都提取(成本和延迟考虑，设置间隔)
  - 不要存储敏感信息(PII检测)
  - 不要让记忆无限增长(设置上限)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 20
  - **Blocked By**: Tasks 2, 9

  **References**:
  - 记忆系统设计模式

  **Acceptance Criteria**:
  - [ ] 记忆能从对话中正确提取
  - [ ] 记忆在后续对话中被使用
  - [ ] 记忆数量限制工作正常
  - [ ] 测试通过

  **QA Scenarios**:
  ```
  Scenario: 记忆提取和注入
    Tool: Bash (curl)
    Steps:
      1. 进行一次对话，用户提到"我喜欢Python"
      2. 触发记忆提取
      3. 查看用户记忆列表
      4. 开启新对话，询问"我应该学什么编程语言"
    Expected Result: AI回复中提到Python
    Evidence: .sisyphus/evidence/task-9-memory-flow.txt
  ```

  **Commit**: YES
  - Message: `feat(backend): implement automatic memory extraction`
  - Files: `backend/services/memory.py`, `backend/routers/memories.py`, `backend/tests/test_memory.py`

---

- [ ] 10. 后端单元测试

  **What to do**:
  - 为所有服务层函数编写单元测试
  - 为所有API端点编写集成测试
  - 配置测试数据库(使用SQLite内存或测试PostgreSQL)
  - 实现测试fixtures(用户、对话、消息数据)
  - 配置pytest和覆盖率报告
  - 确保所有测试能在CI中运行

  **Must NOT do**:
  - 不要测试实现细节，测试行为
  - 不要依赖外部服务(使用mock)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: None
  - **Blocked By**: Tasks 3, 8, 9, 10

  **Acceptance Criteria**:
  - [ ] `pytest` 所有测试通过
  - [ ] 代码覆盖率 >= 80%
  - [ ] 测试能在隔离环境中运行

  **QA Scenarios**:
  ```
  Scenario: 测试套件运行
    Tool: Bash
    Steps:
      1. cd backend && pytest --cov=app --cov-report=term-missing
    Expected Result: 所有测试通过，覆盖率>=80%
    Evidence: .sisyphus/evidence/task-11-test-coverage.txt
  ```

  **Commit**: YES
  - Message: `test(backend): add comprehensive unit and integration tests`
  - Files: `backend/tests/`, `backend/pyproject.toml` (pytest config)

---

- [ ] 11. API文档

  **What to do**:
  - 配置FastAPI自动生成的OpenAPI文档
  - 为所有端点添加详细描述和示例
  - 配置Swagger UI访问
  - 创建API使用指南文档
  - 添加错误码说明

  **Must NOT do**:
  - 不要手动维护重复的文档

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: None
  - **Blocked By**: Task 3

  **Acceptance Criteria**:
  - [ ] `/docs` 显示完整API文档
  - [ ] 所有端点有描述和参数说明
  - [ ] 示例请求/响应正确

  **QA Scenarios**:
  ```
  Scenario: API文档验证
    Tool: Bash (curl)
    Steps:
      1. curl -s http://localhost:8000/openapi.json | jq '.paths | keys'
    Expected Result: 返回所有API路径列表
    Evidence: .sisyphus/evidence/task-11-api-docs.json
  ```

  **Commit**: YES
  - Message: `docs(backend): add OpenAPI documentation`
  - Files: `backend/docs/`, 各router的docstring

---

### Wave 3: Frontend UI

- [ ] 12. 认证页面(登录/注册)

  **What to do**:
  - 创建登录页面 `/login`
  - 创建注册页面 `/register`
  - 使用玻璃拟态设计系统组件
  - 实现表单验证(用户名、密码规则)
  - 集成后端API
  - 实现登录状态持久化(localStorage)
  - 实现未认证用户重定向
  - 编写组件测试

  **Must NOT do**:
  - 不要明文存储密码
  - 不要在前端验证JWT(仅用于发送请求)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: ["/frontend-ui-ux"]

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: Tasks 18, 19
  - **Blocked By**: Tasks 4, 5, 6

  **Acceptance Criteria**:
  - [ ] 登录页面UI美观，玻璃拟态效果正确
  - [ ] 表单验证实时反馈
  - [ ] 登录成功后跳转到首页
  - [ ] 组件测试通过

  **QA Scenarios**:
  ```
  Scenario: 登录流程测试
    Tool: Playwright
    Steps:
      1. 访问 /login
      2. 输入用户名密码
      3. 点击登录
      4. 验证跳转和localStorage中的token
    Expected Result: 成功登录，token保存，跳转首页
    Evidence: .sisyphus/evidence/task-12-login-flow.png
  ```

  **Commit**: YES
  - Message: `feat(frontend): add login and register pages`
  - Files: `frontend/src/pages/Login.tsx`, `frontend/src/pages/Register.tsx`

---

- [ ] 13. 聊天界面组件

  **What to do**:
  - 创建聊天消息列表组件
  - 创建消息气泡组件(用户/AI区分)
  - 创建输入框组件(支持Enter发送)
  - 实现流式消息显示动画
  - 添加打字指示器
  - 实现滚动到底部自动
  - 使用玻璃拟态样式
  - 编写组件测试

  **Must NOT do**:
  - 不要使用固定高度导致移动端显示问题
  - 不要阻塞UI线程处理流式数据

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: ["/frontend-ui-ux"]

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: Tasks 18, 19
- **Blocked By**: Tasks 4, 5, 7

  **Acceptance Criteria**:
  - [ ] 所有store能正确管理状态
  - [ ] 状态变化触发UI更新
  - [ ] 模型选择状态正确保存
  - [ ] 用户记忆状态正确管理
  - [ ] 持久化工作正常
  - [ ] 测试通过

  **QA Scenarios**:
  ```
  Scenario: 状态管理测试
    Tool: Bash (npm test)
    Steps:
      1. npm run test:unit stores/
    Expected Result: 所有store测试通过
    Evidence: .sisyphus/evidence/task-15-store-tests.txt
  ```

  **Commit**: YES
  - Message: `feat(frontend): setup Zustand state management`
  - Files: `frontend/src/stores/`

---

- [ ] 16. API客户端封装

  **What to do**:
  - 创建axios实例配置
  - 实现请求拦截器(自动添加JWT)
  - 实现响应拦截器(错误处理、token过期)
  - 封装所有后端API调用
  - 创建类型定义(请求/响应类型)
  - 实现流式响应处理(EventSource)
  - 编写API测试(mock)

  **Must NOT do**:
  - 不要在多处重复配置axios
  - 不要忽略错误处理

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: Tasks 12, 13, 14, 17
  - **Blocked By**: Task 4

  **Acceptance Criteria**:
  - [ ] 所有API调用封装完成
  - [ ] 拦截器正确添加token
  - [ ] 流式响应正确处理
  - [ ] 测试通过

  **QA Scenarios**:
  ```
  Scenario: API客户端测试
    Tool: Bash (npm test)
    Steps:
      1. npm run test:unit api/
    Expected Result: 所有API测试通过
    Evidence: .sisyphus/evidence/task-16-api-client.txt
  ```

  **Commit**: YES
  - Message: `feat(frontend): create API client with axios`
  - Files: `frontend/src/api/`

---

- [ ] 17. 前端单元测试

  **What to do**:
  - 配置Vitest测试环境
  - 为所有组件编写测试
  - 为所有hooks编写测试
  - 配置测试覆盖率
  - 配置MSW(Mock Service Worker)模拟API
  - 确保所有测试能在CI中运行

  **Must NOT do**:
  - 不要测试实现细节

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: None
  - **Blocked By**: Task 4, 16

  **Acceptance Criteria**:
  - [ ] `npm run test` 所有测试通过
  - [ ] 覆盖率 >= 70%

  **QA Scenarios**:
  ```
  Scenario: 前端测试套件
    Tool: Bash
    Steps:
      1. cd frontend && npm run test -- --coverage
    Expected Result: 所有测试通过
    Evidence: .sisyphus/evidence/task-17-frontend-tests.txt
  ```

  **Commit**: YES
  - Message: `test(frontend): add unit tests for components and hooks`
  - Files: `frontend/src/**/*.test.tsx`, `vitest.config.ts`

---

### Wave 4: Integration & Deployment

- [ ] 18. 前后端联调

  **What to do**:
  - 验证所有API调用正常工作
  - 验证流式响应在前端正确显示
  - 验证认证流程完整
  - 验证对话历史加载和切换
  - 验证错误处理(网络错误、API错误)
  - 修复发现的任何问题
  - 性能优化(减少不必要的请求)

  **Must NOT do**:
  - 不要在生产环境暴露调试信息

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills": []

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Sequential
  - **Blocks**: Tasks 19, 20, 21
  - **Blocked By**: Tasks 6, 7, 8, 9, 12, 13, 14

  **Acceptance Criteria**:
  - [ ] 完整用户流程测试通过
  - [ ] 流式响应显示流畅
  - [ ] 错误处理友好

  **QA Scenarios**:
  ```
  Scenario: 完整用户流程
    Tool: Playwright
    Steps:
      1. 注册新账户
      2. 登录
      3. 创建新对话
      4. 发送消息
      5. 验证AI回复
      6. 查看历史对话
      7. 登出
    Expected Result: 完整流程无错误
    Evidence: .sisyphus/evidence/task-18-integration.mp4
  ```

  **Commit**: 根据修复的问题提交

---

- [ ] 19. E2E测试(Playwright)

  **What to do**:
  - 配置Playwright测试环境
  - 编写关键用户流程测试:
    - 注册 → 登录 → 创建对话 → 聊天 → 查看历史
  - 配置测试数据清理
  - 配置CI集成
  - 生成测试报告

  **Must NOT do**:
  - 不要依赖测试数据状态

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: ["/playwright"]

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: None
  - **Blocked By**: Task 18

  **Acceptance Criteria**:
  - [ ] `npx playwright test` 所有测试通过
  - [ ] 测试覆盖关键流程
  - [ ] 截图/视频证据保存

  **QA Scenarios**:
  ```
  Scenario: E2E测试运行
    Tool: Bash
    Steps:
      1. npx playwright test
    Expected Result: 所有测试通过
    Evidence: .sisyphus/evidence/task-19-e2e-report/
  ```

  **Commit**: YES
  - Message: `test(e2e): add Playwright end-to-end tests`
  - Files: `e2e/`, `playwright.config.ts`

---

- [ ] 20. 响应式优化

  **What to do**:
  - 在真实设备上测试(或浏览器模拟器)
  - 修复移动端布局问题
  - 优化触摸交互(按钮大小、触摸反馈)
  - 优化性能(图片懒加载、代码分割)
  - 添加PWA支持(可选)
  - 测试各种屏幕尺寸

  **Must NOT do**:
  - 不要只测试桌面端

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills": ["/frontend-ui-ux"]

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: Task 21
  - **Blocked By**: Task 5, 18

  **Acceptance Criteria**:
  - [ ] 在320px-1920px宽度下显示正常
  - [ ] 移动端触摸友好
  - [ ] Lighthouse评分 >= 80

  **QA Scenarios**:
  ```
  Scenario: 响应式测试
    Tool: Playwright
    Steps:
      1. 使用不同viewport测试关键页面
      2. 截图对比
    Expected Result: 所有尺寸显示正常
    Evidence: .sisyphus/evidence/task-20-responsive/
  ```

  **Commit**: YES
  - Message: `feat(frontend): optimize responsive design for mobile`
  - Files: 相关CSS和组件文件

---

- [ ] 21. Docker Compose最终配置

  **What to do**:
  - 优化docker-compose.yml配置
  - 配置Nginx反向代理(前端静态文件 + API代理)
  - 配置环境变量管理
  - 添加健康检查
  - 配置日志收集
  - 编写生产部署文档
  - 测试一键启动

  **Must NOT do**:
  - 不要在Dockerfile中使用root用户运行应用

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: Task 22
  - **Blocked By**: Tasks 18, 20

  **Acceptance Criteria**:
  - [ ] `docker-compose up -d` 一键启动所有服务
  - [ ] Nginx正确代理API请求
  - [ ] 健康检查通过

  **QA Scenarios**:
  ```
  Scenario: Docker部署测试
    Tool: Bash
    Steps:
      1. docker-compose down -v
      2. docker-compose up -d --build
      3. sleep 30
      4. curl http://localhost/health
    Expected Result: 所有服务启动，健康检查通过
    Evidence: .sisyphus/evidence/task-21-docker-deploy.txt
  ```

  **Commit**: YES
  - Message: `chore: finalize Docker Compose configuration`
  - Files: `docker-compose.yml`, `nginx.conf`, `Dockerfile`

---

- [ ] 22. 文档编写

  **What to do**:
  - 编写项目README(功能介绍、技术栈、截图)
  - 编写开发环境搭建指南
  - 编写部署指南
  - 编写API使用文档
  - 编写环境变量说明
  - 编写贡献指南(可选)

  **Must NOT do**:
  - 不要包含敏感信息

  **Recommended Agent Profile**:
  - **Category**: `writing`
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: None
  - **Blocked By**: Task 21

  **Acceptance Criteria**:
  - [ ] README完整清晰
  - [ ] 部署指南可操作
  - [ ] 所有环境变量有说明

  **QA Scenarios**:
  ```
  Scenario: 文档验证
    Tool: Read
    Steps:
      1. 检查README.md是否包含所有必需部分
    Expected Result: 文档完整
    Evidence: .sisyphus/evidence/task-22-docs-check.txt
  ```

  **Commit**: YES
  - Message: `docs: add comprehensive project documentation`
  - Files: `README.md`, `docs/`

---

## Final Verification Wave

> 4 review agents run in PARALLEL. ALL must APPROVE.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists. For each "Must NOT Have": search codebase for forbidden patterns. Check evidence files exist.
  Output: `Must Have [11/11] | Must NOT Have [8/8] | Tasks [24/24] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `tsc --noEmit` + `npm run lint` + `pytest` + `npm run test`. Review for `as any`, empty catches, console.log, commented code.
  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high` + `/playwright`
  Execute EVERY QA scenario from EVERY task. Test cross-task integration. Test edge cases.
  Output: `Scenarios [N/N pass] | Integration [N/N] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1. Check "Must NOT do" compliance.
  Output: `Tasks [24/24 compliant] | Creep [CLEAN/N issues] | VERDICT`

---

## Commit Strategy

- **Wave 1**: 每个任务独立commit
- **Wave 2**: 每个任务独立commit，认证和API任务优先
- **Wave 3**: 每个任务独立commit，状态管理和API客户端优先
- **Wave 4**: 联调和E2E测试可以多次commit，最终Docker配置单独commit
- **文档**: 最后统一commit

**Commit Message Format**:
```
type(scope): description

- type: feat|fix|docs|style|refactor|test|chore
- scope: backend|frontend|api|db|docker|docs
```

---

## Success Criteria

### Verification Commands
```bash
# 1. 启动所有服务
docker-compose up -d

# 2. 后端测试
cd backend && pytest --cov=app

# 3. 前端测试  
cd frontend && npm run test

# 4. E2E测试
npx playwright test

# 5. 健康检查
curl http://localhost/health
```

### Final Checklist
- [ ] 用户注册/登录/登出功能完整
- [ ] JWT认证保护所有API
- [ ] 对话CRUD功能正常
- [ ] 流式聊天响应工作
- [ ] 自动记忆提取和注入工作
- [ ] **多模型切换功能正常** (Kimi/OpenAI/Anthropic)
- [ ] **模型选择器UI工作正常**
- [ ] 玻璃拟态UI在移动端和桌面端正常
- [ ] 所有测试通过
- [ ] Docker一键部署成功
- [ ] 文档完整

---

**Plan Generated**: 2025-03-28
**Total Tasks**: 24 实施任务 + 4 最终验证任务
**Estimated Duration**: 3-5 天 (并行执行)
**Key Features**:
- ✅ 多模型Provider支持 (LiteLLM: Kimi/OpenAI/Anthropic)
- ✅ 自动记忆提取 (PydanticAI Agent)
- ✅ 玻璃拟态响应式UI
- ✅ JWT认证 + 多用户隔离
- ✅ Docker容器化部署
- ✅ TDD测试驱动开发
