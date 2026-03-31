# API 摘要

## 认证

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/logout`

## 对话

- `GET /conversations`
- `POST /conversations`
- `GET /conversations/{id}`
- `PUT /conversations/{id}`
- `DELETE /conversations/{id}`
- `GET /conversations/{id}/messages`

## 聊天

- `POST /chat/stream`
  - 返回 `text/event-stream`
  - 事件：`meta`、`chunk`、`done`、`error`

## 记忆

- `GET /memories`
- `POST /memories`
- `DELETE /memories/{id}`

## 模型目录

- `GET /models`

更完整的字段说明和示例请求可以直接查看运行中的 `/docs`。
