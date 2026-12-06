# Secure Connect & Communication Platform (Lab 4)

## Run
1. Start MongoDB locally (or put an Atlas URI in `.env`).
2. `npm install`
3. Edit `.env` (set a strong `JWT_SECRET`).
4. `npm start` → http://localhost:5000

## API
| Method | Route | Auth |
|---|---|---|
| POST | /api/auth/signup | – |
| POST | /api/auth/login | – (sets `token` cookie, also returns token) |
| POST | /api/auth/logout | – |
| GET | /api/auth/me | JWT |
| GET | /api/auth/users | JWT + admin (RBAC) |
| POST/GET | /api/notes | JWT |
| GET/PUT/DELETE | /api/notes/:id | JWT (owner or admin) |
| GET | /api/chat/:room/history | JWT |

Socket.IO events: `joinRoom`, `chatMessage`, `typing` (client→server); `chatMessage`, `system`, `typing` (server→client). Connections are rejected without a valid JWT.

EventEmitter (`events.js`) fires `user:registered`, `user:login`, `note:created`, `note:deleted`, `chat:message`.
