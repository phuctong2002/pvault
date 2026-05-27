# PromptVault — Sprint Planning (Solo Fullstack)

> **Developer:** 1 người fullstack  
> **Tổng thời gian:** 8 tuần (4 sprints × 2 tuần)  
> **Tốc độ ước tính:** ~40h/tuần → 80h/sprint  
> **Convention:** 1 SP = ~4h làm việc thực tế · Mỗi sprint ~18–22 SP  
> **Stack:** Next.js 14 · FastAPI · PostgreSQL · Cloudflare R2 · Redis

---

## Tổng quan

| Sprint | Tên | Tuần | SP | Deliverable cuối sprint |
|---|---|---|---|---|
| Sprint 1 | Setup & Nền tảng | 1–2 | 20 SP | Chạy được local đầy đủ, schema DB xong, auth hoạt động |
| Sprint 2 | Core API + Giao diện Public | 3–4 | 22 SP | Người dùng có thể xem/tìm kiếm/copy prompt |
| Sprint 3 | Admin Dashboard | 5–6 | 22 SP | Admin có thể CRUD prompt, upload media, manage tags |
| Sprint 4 | Search, Polish & Deploy | 7–8 | 18 SP | Production live, full-text search, E2E tests xanh |
| **Tổng** | | **8 tuần** | **82 SP** | |

---

## Dependency Map

```
T-01 FE setup ──────────────────────► T-09, T-10, T-15
T-02 BE setup ──────────────────────► T-03
T-03 DB schema ─────────────────────► T-04, T-05, T-06, T-07, T-28
T-04 JWT auth ──────────────────────► T-05, T-06, T-07, T-09
T-05 Prompt API ────────────────────► T-10, T-11, T-17, T-18, T-25
T-06 Tag API ────────────────────────► T-12, T-19, T-24
T-07 Upload API ─────────────────────► T-20
T-09 Admin layout ───────────────────► T-17, T-18, T-19, T-20, T-21
T-28 Full-text search ───────────────► T-29
```

---

## Sprint 1 — Setup & Nền tảng
**Tuần 1–2 · 20 SP · Focus: chạy được mọi thứ trên local, không có UI**

> **Mục tiêu cuối sprint:** `make dev` bật lên đủ FE + BE + DB + Redis, login admin hoạt động, schema DB hoàn chỉnh.

---

### T-01 · Khởi tạo project structure
- **SP:** 2 · **Ngày:** 1–2
- **Việc cần làm:**
  - Tạo monorepo: `/apps/web` (Next.js 14 App Router) + `/apps/api` (FastAPI)
  - Cài TailwindCSS, shadcn/ui, ESLint, Prettier, TypeScript strict
  - Husky pre-commit: lint + type-check tự động
  - README cơ bản
- **Done khi:** `npm run dev` (Next.js) và `uvicorn main:app` đều chạy không lỗi

---

### T-02 · FastAPI project structure + Pydantic v2
- **SP:** 2 · **Ngày:** 1–2
- **Việc cần làm:**
  - Cấu trúc thư mục:
    ```
    api/
    ├── routers/        # HTTP route handlers
    ├── services/       # Business logic
    ├── repositories/   # DB queries
    ├── schemas/        # Pydantic request/response models
    └── core/           # Config, security, dependencies
    ```
  - Cài: fastapi, uvicorn, sqlalchemy 2.x (async), alembic, asyncpg, pydantic v2
  - `GET /health` endpoint
  - Auto-generated Swagger tại `/docs`
- **Done khi:** Swagger UI hiện đầy đủ tại `/docs`

---

### T-03 · PostgreSQL schema + Alembic migrations
- **SP:** 3 · **Ngày:** 2–3
- **Việc cần làm:**
  - Thiết kế và viết migration cho toàn bộ schema:
    ```sql
    users         (id, email, password_hash, role, is_active, last_login)
    prompts       (id, title, content, negative_prompt, output_type,
                   model_suggestion, resolution, temperature, style,
                   dimensions, use_case, status, created_at, updated_at)
    tags          (id, name, color, created_at)
    prompt_tags   (prompt_id, tag_id)
    media_files   (id, prompt_id, file_type, url, thumbnail_url, size_bytes)
    audit_logs    (id, user_id, action, resource_type, resource_id,
                   ip_address, created_at)
    ```
  - AsyncPG connection pool: min=5, max=20
  - Seed data: 1 admin account + 5 prompt mẫu để test
- **Done khi:** `alembic upgrade head` chạy sạch, seed data có trong DB

---

### T-04 · JWT Auth: login / refresh / logout
- **SP:** 3 · **Ngày:** 3–4
- **Việc cần làm:**
  - `POST /api/auth/login` → trả access token (8h) + set refresh token HttpOnly cookie (30 ngày)
  - `POST /api/auth/refresh` → dùng cookie tạo access token mới
  - `POST /api/auth/logout` → blacklist token bằng Redis, xoá cookie
  - RS256 signing — private key trong `.env`, không commit
  - Bcrypt password hash, cost factor=12
  - Khoá tài khoản 15 phút sau 5 lần sai (Redis TTL)
  - FastAPI dependency `require_admin()` cho protected routes
- **Done khi:** Login đúng trả token, login sai 5 lần bị khoá, `/api/admin/*` trả 401 khi không có token

---

### T-05 · Setup Redis + Docker Compose local
- **SP:** 2 · **Ngày:** 4–5
- **Việc cần làm:**
  - `docker-compose.yml` với 4 services: `postgres`, `redis`, `api` (hot-reload), `web`
  - Async Redis client (redis.asyncio): helper `cache_get/set/invalidate`, `token_blacklist_add/check`
  - `.env.example` đầy đủ tất cả biến
  - `Makefile` với targets: `make dev`, `make migrate`, `make seed`, `make test`
- **Done khi:** `make dev` bật đủ 4 services, Redis health check pass

---

### T-06 · Cloudflare R2 setup + upload helper
- **SP:** 2 · **Ngày:** 5–6
- **Việc cần làm:**
  - Tạo R2 bucket `promptvault-media`, cấu hình CORS
  - API token quyền tối thiểu: `object:read`, `object:write`
  - `r2_client.py`: `upload_file()`, `delete_file()`, `generate_presigned_url(ttl=3600)`
  - Folder structure: `/images/`, `/videos/`, `/thumbnails/`
- **Done khi:** Upload test file thành công, presigned URL truy cập được trong 1h

---

### T-07 · Admin login page (Next.js)
- **SP:** 2 · **Ngày:** 6–7
- **Việc cần làm:**
  - Route `/admin/login`: form email + password
  - Gọi API login, lưu token vào cookie, redirect `/admin/dashboard`
  - Error states: sai mật khẩu, tài khoản bị khoá, server error
  - `middleware.ts`: bảo vệ tất cả route `/admin/*`, redirect về login nếu chưa auth
- **Done khi:** Đăng nhập đúng vào được dashboard, sai hiện lỗi, truy cập trực tiếp `/admin/dashboard` bị redirect

---

### T-08 · CI/CD: GitHub Actions
- **SP:** 2 · **Ngày:** 7**
- **Việc cần làm:**
  - Workflow PR: lint → type-check → unit tests → build check
  - Workflow main: tất cả trên + deploy tự động
  - Deploy FE: Vercel (auto via GitHub integration)
  - Deploy BE: Railway với health check `/health`
  - GitHub Secrets cho tất cả credentials
- **Done khi:** Push lên main tự động deploy, pipeline không đỏ

---

### T-09 · Rate limiting middleware
- **SP:** 1 · **Ngày:** 7
- **Việc cần làm:**
  - Slowapi + Redis backend
  - Config: login 10/min/IP, upload 10/min/user, API chung 200/min/IP
  - Return `429` với header `Retry-After`
- **Done khi:** Gọi quá limit nhận 429

---

### ✅ Checklist cuối Sprint 1
- [ ] `make dev` bật được không lỗi
- [ ] Login admin hoạt động, sai bị khoá
- [ ] `GET /health` trả 200
- [ ] Swagger UI đầy đủ tại `/docs`
- [ ] Upload test file lên R2 thành công
- [ ] CI/CD pipeline xanh

---

## Sprint 2 — Core API + Giao diện Public
**Tuần 3–4 · 22 SP · Focus: người dùng có thể dùng website**

> **Mục tiêu cuối sprint:** Người dùng vào được, xem danh sách, tìm kiếm, lọc, xem chi tiết, copy prompt. Admin chưa có UI nhưng API đã hoàn chỉnh.

---

### T-10 · CRUD API: Prompts
- **SP:** 4 · **Ngày:** 1–2
- **Việc cần làm:**
  - `GET /api/prompts` — danh sách public (status=published), pagination, filter theo output_type + tags
  - `GET /api/prompts/{id}` — chi tiết, public
  - `POST /api/admin/prompts` — tạo mới, cần auth
  - `PUT /api/admin/prompts/{id}` — cập nhật, cần auth
  - `DELETE /api/admin/prompts/{id}` — xoá kèm media trên R2, cần auth
  - `PATCH /api/admin/prompts/{id}/status` — toggle publish/unpublish
  - Pydantic schema validation theo `output_type`
  - Ghi `audit_logs` cho mọi write operation
- **Done khi:** Tất cả 6 endpoints hoạt động, test với Swagger

---

### T-11 · CRUD API: Tags + Media Upload API
- **SP:** 3 · **Ngày:** 2–3
- **Việc cần làm:**
  - `GET /api/tags` — danh sách + prompt count, public
  - `POST/PUT/DELETE /api/admin/tags/{id}` — cần auth, check unique name
  - `POST /api/admin/upload`:
    - Validate MIME type thực sự (python-magic)
    - Ảnh ≤10MB: auto-resize max 1920px (Pillow), lưu R2
    - Video ≤500MB: lưu R2, tạo thumbnail (ffmpeg)
    - Lưu metadata vào `media_files`
  - `GET /api/media/{id}/url` — trả presigned URL 1h
- **Done khi:** Upload ảnh + video hoạt động, thumbnail tự tạo, tags CRUD không cho trùng tên

---

### T-12 · Layout chung + Component library
- **SP:** 3 · **Ngày:** 3
- **Việc cần làm:**
  - Header: logo, search bar, nav links · Footer · Mobile hamburger menu
  - Components tái sử dụng:
    - `PromptCard`: thumbnail, title (truncate 2 dòng), output type badge, tags, copy button
    - `TagBadge`: màu động từ API · `OutputTypeBadge`: icon + label
    - `CopyButton`: clipboard API + toast "Đã sao chép ✓"
    - `SkeletonCard`: loading placeholder
- **Done khi:** Components render đúng trên mobile và desktop

---

### T-13 · Trang danh sách prompt (SSR + pagination)
- **SP:** 3 · **Ngày:** 3–4
- **Việc cần làm:**
  - Route `/` và `/prompts`
  - Server-side fetch với Next.js cache (revalidate 60s)
  - Grid: 1 col mobile, 2 col tablet, 3 col desktop
  - Pagination số trang + prev/next
  - Skeleton loading khi chuyển trang
  - SEO meta tags cho trang chủ
- **Done khi:** Trang load <1.5s trên 4G, pagination đúng

---

### T-14 · Bộ lọc tag + output type
- **SP:** 3 · **Ngày:** 4–5
- **Việc cần làm:**
  - Output type buttons (Image/Video/Text/Logo/Poster) + tag checkboxes
  - Sync với URL params: `/prompts?types=image,video&tags=cinematic`
  - Debounce 300ms, fetch lại từ API khi filter thay đổi
  - Nút "Xoá bộ lọc" + đếm số filter đang active
- **Done khi:** URL cập nhật theo filter, share link giữ nguyên filter, mobile không bị vỡ

---

### T-15 · Tìm kiếm (basic, ILIKE)
- **SP:** 2 · **Ngày:** 5
- **Việc cần làm:**
  - Search input với debounce 300ms
  - BE: ILIKE search trên title + content (tạm thời, full-text nâng cấp Sprint 4)
  - Kết hợp với filter tag/output type
  - Hiển thị số kết quả, empty state với gợi ý
- **Done khi:** Tìm kiếm trả kết quả đúng, kết hợp được với filter

---

### T-16 · Trang chi tiết prompt
- **SP:** 4 · **Ngày:** 5–7
- **Việc cần làm:**
  - Route `/prompts/[id]`
  - Render trường động theo `output_type`:
    - **Image/Logo/Poster:** gallery ảnh mẫu + lightbox zoom
    - **Video:** HTML5 video player với controls
    - **Text:** system prompt + user prompt, temperature badge
  - Breadcrumb: Trang chủ → Output Type → Tên prompt
  - Related prompts (cùng output type, max 4)
  - 404 page cho prompt không tồn tại/chưa publish
  - SEO: title = tên prompt, OG image = thumbnail
- **Done khi:** Tất cả 5 output type render đúng, lightbox + video hoạt động

---

### T-17 · Trang chủ Hero + Featured prompts
- **SP:** 2 · **Ngày:** 7
- **Việc cần làm:**
  - Hero section: headline, search bar nổi bật
  - Quick links: 5 card icon theo output type
  - Featured prompts: 6 mới nhất
  - Static generation, revalidate 1h
- **Done khi:** Trang chủ load <1s, links hoạt động đúng

---

### ✅ Checklist cuối Sprint 2
- [ ] Người dùng vào xem được danh sách prompt
- [ ] Tìm kiếm + filter hoạt động, URL sync
- [ ] Trang chi tiết hiển thị đúng theo output type
- [ ] Copy prompt hoạt động, toast hiển thị
- [ ] Mobile responsive toàn bộ public pages
- [ ] SEO: meta tags và OG image đúng

---

## Sprint 3 — Admin Dashboard
**Tuần 5–6 · 22 SP · Focus: admin quản lý nội dung hoàn chỉnh**

> **Mục tiêu cuối sprint:** Admin có thể CRUD toàn bộ prompt, upload media, quản lý tags, publish/unpublish — không cần dùng Swagger nữa.

---

### T-18 · Admin dashboard layout + sidebar
- **SP:** 2 · **Ngày:** 1
- **Việc cần làm:**
  - Layout riêng `/admin/*`, tách biệt public layout
  - Sidebar: Prompts, Tags, Audit log · Header: breadcrumb + user + logout
  - Mobile: sidebar collapse thành icon-only
- **Done khi:** Navigation sidebar hoạt động, logout đúng

---

### T-19 · Trang danh sách quản lý prompt
- **SP:** 2 · **Ngày:** 1–2
- **Việc cần làm:**
  - Table: ID, Tiêu đề, Output Type, Status badge, Ngày tạo, Actions
  - Inline toggle Published/Unpublished (optimistic update)
  - Actions: Xem preview, Sửa, Xoá (confirm dialog)
  - Pagination + search/filter cơ bản
- **Done khi:** Toggle publish hoạt động, xoá có confirm, bảng phân trang đúng

---

### T-20 · Form tạo/sửa prompt — trường tĩnh
- **SP:** 3 · **Ngày:** 2
- **Việc cần làm:**
  - React Hook Form + Zod validation
  - Trường chung cho tất cả output type:
    - Tiêu đề (required), Output Type selector (required)
    - Nội dung prompt chính (required, textarea lớn với line count)
    - Model AI gợi ý, Mô tả/Use case
    - Tags multi-select với search, tạo tag inline
    - Status: Draft / Published
  - Dùng chung cho tạo mới và chỉnh sửa (prefill data khi edit)
  - Error messages inline từng field
- **Done khi:** Submit form gọi đúng API, error validation hiện đúng

---

### T-21 · Form động theo output type
- **SP:** 4 · **Ngày:** 3–4
- **Việc cần làm:**
  - Watch `output_type` → render section trường đặc thù:
    ```
    Image:  negative_prompt, resolution (dropdown), ảnh mẫu
    Video:  embed URL hoặc upload, duration, fps
    Text:   system_prompt, temperature slider (0.0–2.0), tone
    Logo:   style dropdown, colour palette (hex inputs), ảnh logo
    Poster: dimensions (preset + custom W×H), style ref, ảnh poster
    ```
  - Đổi output_type: confirm dialog cảnh báo mất data trường cũ
  - Validate theo từng type: Image/Logo/Poster bắt buộc có ảnh mẫu, Video bắt buộc video/URL
- **Done khi:** Mỗi output type render đúng trường, validation không cho publish thiếu media

---

### T-22 · Upload component: ảnh + video với progress
- **SP:** 3 · **Ngày:** 4–5
- **Việc cần làm:**
  - Drag-and-drop zone + click to browse
  - Validate client-side: MIME type + kích thước trước khi gửi
  - Upload lên API, progress bar real-time (XMLHttpRequest)
  - Preview sau upload: thumbnail ảnh, video player mini
  - Xoá media: nút × trên preview, gọi API xoá
  - Ảnh: tối đa 5 files · Video: single file
- **Done khi:** Upload ảnh + video với progress bar, preview hiển thị, xoá hoạt động

---

### T-23 · Tag manager UI
- **SP:** 2 · **Ngày:** 5
- **Việc cần làm:**
  - Trang `/admin/tags`
  - Danh sách: tên, màu swatch, số prompt đang dùng
  - Tạo tag mới: inline input + color picker
  - Inline edit tên/màu
  - Xoá: confirm dialog "Tag đang dùng trong N prompt. Tiếp tục?"
- **Done khi:** CRUD tags hoạt động, xoá hiển thị đúng số prompt bị ảnh hưởng

---

### T-24 · Preview prompt trước khi publish
- **SP:** 2 · **Ngày:** 6
- **Việc cần làm:**
  - Nút "Preview" trong form → mở modal hiển thị prompt như trang chi tiết public
  - Render đúng theo output_type, show media đã upload
  - Từ preview: nút "Publish ngay" và "Tiếp tục chỉnh sửa"
- **Done khi:** Preview trông giống trang chi tiết public, 2 nút hoạt động

---

### T-25 · Audit log viewer
- **SP:** 2 · **Ngày:** 6–7
- **Việc cần làm:**
  - Trang `/admin/audit-logs`
  - Table: Thời gian, Email admin, Action (CREATE/UPDATE/DELETE/PUBLISH), Resource, IP
  - Filter theo: action type, khoảng thời gian
  - Pagination
- **Done khi:** Tất cả CRUD admin actions xuất hiện trong log đúng

---

### T-26 · Error handling + loading states
- **SP:** 2 · **Ngày:** 7
- **Việc cần làm:**
  - Global Error Boundary (React `error.tsx` App Router)
  - Toast notification system (sonner)
  - Skeleton screens cho tất cả data-fetching components
  - BE: chuẩn hoá error response `{ error: { code, message } }`
  - Custom 404 và 500 pages
- **Done khi:** Không có unhandled error hiện raw stack trace với người dùng

---

### ✅ Checklist cuối Sprint 3
- [ ] Admin tạo/sửa/xoá prompt hoàn chỉnh qua UI
- [ ] Form động render đúng trường theo output type
- [ ] Upload ảnh/video hoạt động với progress bar
- [ ] Không thể publish khi thiếu media bắt buộc
- [ ] Tag manager CRUD hoạt động
- [ ] Audit log ghi đúng mọi thao tác admin

---

## Sprint 4 — Search, Polish & Deploy
**Tuần 7–8 · 18 SP · Focus: production-ready**

> **Mục tiêu cuối sprint:** Website live trên production, full-text search chuẩn, E2E tests xanh, performance đạt Lighthouse ≥ 85.

---

### T-27 · Redis cache cho API
- **SP:** 2 · **Ngày:** 1
- **Việc cần làm:**
  - Cache `GET /api/prompts` (no filter): TTL 5 phút
  - Cache `GET /api/search`: TTL 2 phút, key = hash(query params)
  - Cache invalidation tự động khi có write trên prompts/tags
  - Fallback: Redis down → query DB trực tiếp, không crash
- **Done khi:** Cache hit giảm response time >50%, invalidation đúng

---

### T-28 · Full-text search với PostgreSQL tsvector
- **SP:** 3 · **Ngày:** 1–2
- **Việc cần làm:**
  - Thêm column `search_vector tsvector` vào bảng `prompts`
  - Weighted: title (A), content (B), use_case (C), tags (B)
  - Trigger PostgreSQL tự động cập nhật `search_vector`
  - Index GIN trên `search_vector`
  - Hỗ trợ tiếng Việt không dấu: `unaccent` extension
  - Backfill migration cho data hiện có
- **Done khi:** Search "cinematic" và "cinematíc" đều ra cùng kết quả

---

### T-29 · Nâng cấp Search API + kết hợp filter
- **SP:** 2 · **Ngày:** 2–3
- **Việc cần làm:**
  - Upgrade `GET /api/search?q=&tags=&types=&page=` dùng tsvector thay ILIKE
  - Rank kết quả theo `ts_rank`
  - Response: `{ results, total, facets: { image: N, video: N, ... } }`
  - Query rỗng → trả tất cả, sort theo ngày mới nhất
- **Done khi:** Search nhanh hơn, kết quả có rank, facet count đúng

---

### T-30 · SEO: sitemap, robots, Open Graph
- **SP:** 2 · **Ngày:** 3
- **Việc cần làm:**
  - `/sitemap.xml` dynamic: tất cả prompts published + static pages
  - `/robots.txt`: allow all trừ `/admin/*`
  - OG tags mỗi trang: title, description, og:image = thumbnail
  - JSON-LD `Article` schema cho trang chi tiết
- **Done khi:** sitemap có tất cả prompt URLs, OG preview đúng khi share link

---

### T-31 · Security headers + CSP
- **SP:** 2 · **Ngày:** 3–4
- **Việc cần làm:**
  - FastAPI: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`
  - HSTS: `max-age=31536000; includeSubDomains`
  - CSP trong `next.config.js`: whitelist R2 domain cho media
  - CORS FastAPI: chỉ allow domain production
- **Done khi:** Mozilla Observatory score ≥ B+

---

### T-32 · Performance: Lighthouse audit + bundle
- **SP:** 2 · **Ngày:** 4–5
- **Việc cần làm:**
  - Chạy Lighthouse CI, target: LCP <2.5s, CLS <0.1
  - `@next/bundle-analyzer`: lazy load non-critical components
  - `next/image` với `sizes` prop cho tất cả ảnh
  - Loại bỏ unused deps
- **Done khi:** Lighthouse Performance ≥ 85 desktop, ≥ 75 mobile

---

### T-33 · E2E tests: Playwright
- **SP:** 3 · **Ngày:** 5–6
- **Việc cần làm:**
  - Setup Playwright với base URL staging
  - Test suite 1 — Public flow:
    - Load trang chủ → search "cinematic" → filter Video → click prompt → copy
  - Test suite 2 — Admin flow:
    - Login → tạo prompt Image → upload ảnh → publish → verify hiển thị public
  - Test suite 3 — Auth flow:
    - Truy cập `/admin/dashboard` chưa login → bị redirect → đăng nhập → vào được
  - Chạy trong CI trước mỗi deploy production
- **Done khi:** 3 test suites pass, chạy trong CI <3 phút

---

### T-34 · Production deploy
- **SP:** 2 · **Ngày:** 7
- **Việc cần làm:**
  - Vercel: connect GitHub, env vars production, custom domain + SSL
  - Railway: deploy FastAPI, env vars, alembic migration tự động trong start command
  - Xác nhận R2 bucket permissions trên production
  - UptimeRobot: monitor `/health`, alert email khi downtime
  - Smoke test sau deploy: login admin, xem trang public, upload ảnh
- **Done khi:** Production URL hoạt động, pipeline deploy xanh, monitor bật

---

### ✅ Checklist cuối Sprint 4 (= Production Ready)
- [ ] Full-text search hoạt động, hỗ trợ tiếng Việt không dấu
- [ ] Lighthouse Performance ≥ 85 desktop
- [ ] 3 E2E test suites pass trong CI
- [ ] Mozilla Observatory ≥ B+
- [ ] sitemap.xml đầy đủ, OG preview đúng
- [ ] Production live, monitor bật, không có lỗi trong 24h đầu

---

## Lịch làm việc đề xuất (Solo)

```
Mỗi ngày làm việc = ~6–8h thực tế (trừ meetings, context switching)

Sprint 1 (Tuần 1–2):
  Ngày 1–2   T-01 T-02        (FE + BE skeleton)
  Ngày 3     T-03             (Schema DB — dành cả ngày, quan trọng nhất sprint)
  Ngày 4     T-04             (Auth — cần tập trung, không nên chia nhỏ)
  Ngày 5     T-05 T-06        (Redis + R2)
  Ngày 6     T-07             (Login page)
  Ngày 7     T-08 T-09        (CI/CD + Rate limit)
  Ngày 8     Buffer: fix bugs, review, checklist

Sprint 2 (Tuần 3–4):
  Ngày 1–2   T-10             (CRUD Prompt API — core nhất)
  Ngày 2–3   T-11             (Tag API + Upload API)
  Ngày 3     T-12             (Components + Layout)
  Ngày 3–4   T-13             (Danh sách prompt)
  Ngày 4–5   T-14 T-15        (Filter + Search basic)
  Ngày 5–7   T-16             (Chi tiết prompt — phức tạp nhất sprint)
  Ngày 7     T-17             (Trang chủ)
  Ngày 8     Buffer

Sprint 3 (Tuần 5–6):
  Ngày 1     T-18 T-19        (Admin layout + danh sách)
  Ngày 2     T-20             (Form tĩnh)
  Ngày 3–4   T-21             (Form động — phức tạp nhất sprint)
  Ngày 4–5   T-22             (Upload component)
  Ngày 5     T-23 T-24        (Tag manager + Preview)
  Ngày 6–7   T-25 T-26        (Audit log + Error handling)
  Ngày 8     Buffer

Sprint 4 (Tuần 7–8):
  Ngày 1     T-27             (Redis cache)
  Ngày 1–2   T-28             (tsvector — cần đọc docs PostgreSQL FTS)
  Ngày 2–3   T-29             (Search API nâng cấp)
  Ngày 3     T-30             (SEO)
  Ngày 3–4   T-31 T-32        (Security + Performance)
  Ngày 5–6   T-33             (E2E tests — không nên rush)
  Ngày 7     T-34             (Deploy)
  Ngày 8     Buffer + hotfixes
```

---

## Rủi ro và cách xử lý (Solo)

| Rủi ro | Khả năng | Cách xử lý |
|---|---|---|
| Upload video phức tạp hơn dự kiến | Cao | Sprint 1 setup R2 sớm, test riêng trước khi tích hợp form |
| Form động (T-21) tốn nhiều thời gian | Cao | Làm Image trước (phổ biến nhất), các type còn lại là pattern tương tự |
| Full-text search tiếng Việt khó | Trung bình | Dùng `unaccent` extension, test kỹ với accented input |
| CI/CD lần đầu setup mất thời gian | Trung bình | Làm Sprint 1, không để đến cuối — tránh deploy bằng tay |
| Buffer ngày 8 bị "ăn" hết | Cao | Nếu buffer hết 2 sprint liên tiếp → thu hẹp scope: bỏ audit log UI, E2E rút gọn |

---

## Định nghĩa "Done" toàn dự án

Dự án được coi là **production-ready** khi:

1. Tất cả ✅ Checklist cuối Sprint 1–4 đều pass
2. Người dùng lạ có thể: vào web → tìm prompt → copy → dùng trong 1 phút
3. Admin có thể: tạo prompt mới với media → publish → hiện ngay với người dùng
4. Không có JS error nào trong console trên production
5. Deploy mới không downtime (zero-downtime với Railway rolling deploy)

---

*Tài liệu này cho 1 developer fullstack làm toàn bộ dự án.*  
*Cập nhật lần cuối: 2026-05-26 · v1.1 (solo edition)*
