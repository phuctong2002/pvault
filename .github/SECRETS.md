# GitHub Secrets — PromptVault

Tài liệu này liệt kê tất cả GitHub Secrets cần thiết cho CI/CD.

> **Cách thêm:** GitHub repo → Settings → Secrets and variables → Actions → **New repository secret**

---

## CI Workflow (ci.yml)

> CI workflow **không cần secrets nào** — RSA keys được sinh tự động trong job, tất cả tests đều được mock.

| Secret | Required | Mô tả |
|---|:---:|---|
| `CODECOV_TOKEN` | ❌ Optional | Token từ [codecov.io](https://codecov.io) để upload coverage report. Nếu bỏ trống, CI vẫn pass (fail_ci_if_error: false). |

---

## CD Workflow (cd.yml)

### Vercel (Frontend)

| Secret | Required | Cách lấy |
|---|:---:|---|
| `VERCEL_TOKEN` | ✅ | [vercel.com/account/tokens](https://vercel.com/account/tokens) → Create Token |
| `VERCEL_ORG_ID` | ✅ | Chạy `vercel link` tại `apps/web` → đọc `.vercel/project.json` → field `orgId` |
| `VERCEL_PROJECT_ID` | ✅ | Cùng file `.vercel/project.json` → field `projectId` |

**Cách lấy nhanh:**
```bash
cd apps/web
npx vercel link          # đăng nhập và link project
cat .vercel/project.json # copy orgId và projectId
```

### Railway (Backend)

| Secret | Required | Cách lấy |
|---|:---:|---|
| `RAILWAY_TOKEN` | ✅ | [railway.app](https://railway.app) → Account Settings → Tokens → New Token |
| `RAILWAY_SERVICE_NAME` | ✅ | Tên service trong Railway dashboard (thường là `api` hoặc `promptvault-api`) |
| `RAILWAY_API_URL` | ✅ | URL của API service trên Railway, vd: `https://promptvault-api.up.railway.app` — dùng để health check sau deploy |

**Lưu ý Railway:**
- Service phải được tạo sẵn trong Railway dashboard trước khi push lần đầu
- Start command trong Railway: `alembic upgrade head && uvicorn main:app --host 0.0.0.0 --port $PORT`
- Phải set tất cả env vars từ `apps/api/.env.example` trong Railway dashboard

### Env vars cần set trong Railway dashboard

Lấy từ `apps/api/.env.example` — các giá trị **production thực**:

```
APP_ENV=production
DEBUG=false
DATABASE_URL=postgresql+asyncpg://...   ← Railway Postgres plugin tự cấp
REDIS_URL=redis://...                   ← Railway Redis plugin tự cấp
RS256_PRIVATE_KEY=<pem content>
RS256_PUBLIC_KEY=<pem content>
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=promptvault-media
R2_PUBLIC_DOMAIN=https://media.yourdomain.com
CORS_ORIGINS=https://your-vercel-domain.vercel.app,https://yourdomain.com
```

### Env vars cần set trong Vercel dashboard

```
NEXT_PUBLIC_API_URL=https://promptvault-api.up.railway.app
```

---

## Optional / Future

| Secret | Dùng cho |
|---|---|
| `CODECOV_TOKEN` | Coverage reporting tại codecov.io |
| `SLACK_WEBHOOK_URL` | Notify deploy failure (TODO Sprint 4) |

---

## Checklist trước khi merge PR đầu tiên vào main

- [ ] Vercel project đã được link và `vercel.json` (nếu cần) đã cấu hình root `apps/web`
- [ ] Railway service đã tạo, Postgres và Redis plugins đã cài
- [ ] Tất cả env vars production đã set trong Railway và Vercel dashboards
- [ ] 4 Vercel secrets đã thêm vào GitHub (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`)
- [ ] 3 Railway secrets đã thêm vào GitHub (`RAILWAY_TOKEN`, `RAILWAY_SERVICE_NAME`, `RAILWAY_API_URL`)
- [ ] CI workflow đã pass trên branch hiện tại

---

## Cấu trúc Vercel (monorepo)

Vì đây là monorepo, cần cấu hình Vercel để chỉ build `apps/web`:

```json
// vercel.json (đặt ở root repo)
{
  "buildCommand": "cd apps/web && npm run build",
  "outputDirectory": "apps/web/.next",
  "installCommand": "cd apps/web && npm ci",
  "framework": "nextjs"
}
```

Hoặc dùng Vercel dashboard: Settings → General → Root Directory → `apps/web`
