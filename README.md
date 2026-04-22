# 🔗 URL Shortener API

A production-ready URL shortener built with **Node.js**, **Express.js**, and **PostgreSQL**.

---

## ✨ Features

| Feature | Details |
|---|---|
| Short URL generation | Cryptographically random base62 codes |
| Custom aliases | Supply your own short code |
| Click tracking | Per-redirect counter + full click log |
| In-memory cache | LRU-style TTL cache, hot-path fast |
| Rate limiting | 100 req / 15 min per IP (configurable) |
| Input validation | URL format, code format, expiry date |
| HTTP logging | Morgan (combined format) |
| Graceful shutdown | SIGTERM / SIGINT handled |
| Health check | `GET /health` |

---

## 📁 Project Structure

```
url-shortener/
├── server.js                   ← Entry point
├── package.json
├── .env.example                ← Copy to .env and fill in
├── schema.sql                  ← Run once to set up PostgreSQL
└── src/
    ├── app.js                  ← Express app + middleware
    ├── config/
    │   └── db.js               ← pg Pool configuration
    ├── controllers/
    │   └── urlController.js    ← Request / response handling
    ├── middleware/
    │   ├── errorHandler.js     ← Centralised error handler
    │   ├── rateLimiter.js      ← express-rate-limit
    │   └── validator.js        ← Input validation
    ├── models/
    │   └── urlModel.js         ← Raw SQL queries
    ├── routes/
    │   └── urlRoutes.js        ← Route definitions
    ├── services/
    │   ├── cacheService.js     ← In-memory TTL cache
    │   └── urlService.js       ← Business logic
    └── utils/
        ├── logger.js           ← Colourised console logger
        └── shortCode.js        ← Base62 code generator
```

---

## 🚀 Quick Start

### 1. Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 13

### 2. Clone & install dependencies

```bash
git clone <your-repo-url>
cd url-shortener
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials and desired settings
```

### 4. Create the database and run schema

```bash
# Connect to PostgreSQL
psql -U postgres

# Inside psql:
CREATE DATABASE url_shortener;
\q

# Apply schema
psql -U postgres -d url_shortener -f schema.sql
```

### 5. Start the server

```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

Server starts on `http://localhost:3000` (or the port in `.env`).

---

## 📡 API Reference

### `POST /shorten`

Creates a short URL.

**Request body**
```json
{
  "url": "https://www.example.com/very/long/path?with=query",
  "customCode": "my-alias",   // optional, 3–30 chars
  "expiresAt":  "2025-12-31T23:59:59Z"  // optional ISO date
}
```

**Response `201`**
```json
{
  "success": true,
  "short_url": "http://localhost:3000/my-alias",
  "short_code": "my-alias",
  "original_url": "https://www.example.com/very/long/path?with=query",
  "clicks": 0,
  "created_at": "2024-04-22T10:00:00.000Z",
  "expires_at": "2025-12-31T23:59:59.000Z"
}
```

---

### `GET /:code`

Redirects (302) to the original URL and records the click.

```
GET /my-alias  →  302  Location: https://www.example.com/...
```

---

### `GET /stats/:code`

Returns click statistics.

**Response `200`**
```json
{
  "success": true,
  "short_code": "my-alias",
  "short_url": "http://localhost:3000/my-alias",
  "original_url": "https://www.example.com/very/long/path?with=query",
  "clicks": 42,
  "last_clicked_at": "2024-04-22T14:30:00.000Z",
  "created_at": "2024-04-22T10:00:00.000Z",
  "expires_at": null
}
```

---

### `GET /health`

```json
{ "status": "ok", "timestamp": "2024-04-22T10:00:00.000Z" }
```

---

## 🔧 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `NODE_ENV` | `development` | `development` \| `production` |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `url_shortener` | Database name |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | — | Database password |
| `BASE_URL` | `http://localhost:3000` | Public base URL |
| `SHORT_CODE_LENGTH` | `7` | Generated code length |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window (ms) |
| `RATE_LIMIT_MAX` | `100` | Max requests per window |

---

## 🧪 cURL Examples

```bash
# Shorten a URL
curl -X POST http://localhost:3000/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.anthropic.com"}'

# Shorten with custom alias
curl -X POST http://localhost:3000/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://www.anthropic.com", "customCode": "anthropic"}'

# Redirect
curl -L http://localhost:3000/anthropic

# Stats
curl http://localhost:3000/stats/anthropic

# Health
curl http://localhost:3000/health
```
