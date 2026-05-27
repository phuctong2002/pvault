# Software Requirements Specification (SRS)

## PromptVault — Hệ Thống Thư Viện Prompt AI

---

| Thông tin | Chi tiết |
|---|---|
| **Tên dự án** | PromptVault — AI Prompt Library |
| **Phiên bản tài liệu** | v1.0.0 |
| **Ngày tạo** | 2026-05-26 |
| **Trạng thái** | Draft |
| **Tác giả** | Business Analyst Team |
| **Tech stack** | Next.js · Python FastAPI · PostgreSQL · Cloudflare R2 · Redis |

---

## Mục lục

1. [Introduction](#1-introduction)
2. [Scope](#2-scope)
3. [User Roles](#3-user-roles)
4. [Functional Requirements](#4-functional-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Use Cases](#6-use-cases)
7. [Constraints](#7-constraints)
8. [Security Requirements](#8-security-requirements)
9. [Performance Requirements](#9-performance-requirements)
10. [Appendix](#10-appendix)

---

## 1. Introduction

### 1.1 Mục đích tài liệu

Tài liệu này mô tả đầy đủ các yêu cầu phần mềm (Software Requirements Specification) cho hệ thống **PromptVault** — một nền tảng web tập trung cho phép người dùng khám phá, tìm kiếm và sử dụng các prompt AI chất lượng cao nhằm tạo ra nội dung đa dạng bao gồm image, video, text, logo và poster. Tài liệu này là căn cứ để đội ngũ phát triển, kiểm thử và stakeholder thống nhất phạm vi và yêu cầu của sản phẩm.

### 1.2 Phạm vi tài liệu

Tài liệu áp dụng cho toàn bộ hệ thống PromptVault bao gồm:

- Giao diện người dùng công khai (public-facing UI)
- Bảng quản trị nội dung dành cho Admin (Admin Dashboard)
- Backend API và các dịch vụ xử lý dữ liệu
- Hệ thống lưu trữ media (ảnh, video)
- Cơ chế tìm kiếm và lọc nội dung

### 1.3 Định nghĩa và thuật ngữ

| Thuật ngữ | Định nghĩa |
|---|---|
| **Prompt** | Đoạn văn bản hướng dẫn (instruction) được nhập vào công cụ AI để sinh ra nội dung mong muốn |
| **Output Type** | Loại kết quả đầu ra của prompt: Image, Video, Text, Logo, Poster |
| **Admin** | Người quản trị hệ thống, có quyền tạo/sửa/xoá toàn bộ nội dung |
| **Viewer** | Người dùng thông thường, chỉ có quyền xem và sao chép prompt |
| **Tag** | Nhãn phân loại gắn vào prompt để hỗ trợ tìm kiếm và lọc |
| **Media mẫu** | File ảnh hoặc video minh hoạ kết quả khi sử dụng prompt tương ứng |
| **SRS** | Software Requirements Specification |
| **CRUD** | Create, Read, Update, Delete — các thao tác cơ bản trên dữ liệu |
| **JWT** | JSON Web Token — cơ chế xác thực stateless |
| **CDN** | Content Delivery Network — mạng phân phối nội dung tĩnh |

### 1.4 Tài liệu tham chiếu

- Business Analysis Document — PromptVault v1.0 (2026-05-26)
- Next.js 14 Documentation — https://nextjs.org/docs
- FastAPI Documentation — https://fastapi.tiangolo.com
- Cloudflare R2 Documentation — https://developers.cloudflare.com/r2

---

## 2. Scope

### 2.1 Mô tả hệ thống

PromptVault là một web application cho phép:

- **Người dùng thông thường** truy cập, tìm kiếm và sao chép các prompt AI được tổ chức theo danh mục output type (Image, Video, Text, Logo, Poster) mà không cần đăng ký tài khoản.
- **Admin** đăng nhập vào dashboard quản trị để tạo mới, chỉnh sửa, xoá prompt; upload media mẫu minh hoạ; quản lý tag và danh mục; kiểm soát trạng thái publish của từng prompt.

### 2.2 Các tính năng trong phạm vi (In-Scope)

- Hiển thị danh sách prompt với phân trang và phân loại
- Tìm kiếm full-text và lọc theo tag/output type
- Trang chi tiết prompt kèm media mẫu (ảnh/video)
- Chức năng copy prompt nhanh
- Hệ thống đăng nhập và phân quyền cho Admin
- Form quản lý prompt với trường nhập liệu động theo output type
- Upload và lưu trữ media (ảnh, video) trên cloud storage
- Quản lý danh sách tag
- Publish / Unpublish prompt

### 2.3 Các tính năng ngoài phạm vi (Out-of-Scope — Phase 1)

- Đăng ký tài khoản người dùng thông thường
- Hệ thống rating / voting prompt
- Cộng đồng đóng góp prompt (Contributor role)
- Tích hợp trực tiếp với API của các công cụ AI (Midjourney, DALL·E, Sora...)
- Ứng dụng di động native (iOS/Android)
- Chức năng thanh toán / gói premium
- Thống kê và analytics nâng cao

### 2.4 Giả định hệ thống

- Hệ thống triển khai trên môi trường cloud với kết nối Internet ổn định
- Admin là người nội bộ, số lượng không vượt quá 10 người
- Phần lớn truy cập là read-only từ phía người dùng
- Video mẫu có thời lượng ngắn (dưới 60 giây) và kích thước dưới 500MB mỗi file

---

## 3. User Roles

### 3.1 Tổng quan phân quyền

```
┌─────────────────────────────────────────────────────┐
│                   HỆ THỐNG PROMPTVAULT              │
├──────────────────────────┬──────────────────────────┤
│     VIEWER (Public)      │      ADMIN (Private)     │
│  Không cần đăng nhập     │  Đăng nhập bắt buộc      │
├──────────────────────────┼──────────────────────────┤
│  ✅ Xem danh sách prompt  │  ✅ Tất cả quyền Viewer  │
│  ✅ Tìm kiếm / lọc       │  ✅ Tạo prompt mới        │
│  ✅ Xem chi tiết prompt   │  ✅ Sửa / Xoá prompt      │
│  ✅ Copy nội dung prompt  │  ✅ Upload ảnh/video mẫu  │
│  ✅ Xem media mẫu        │  ✅ Quản lý tag            │
│  ❌ Quản lý nội dung     │  ✅ Publish / Unpublish   │
│  ❌ Upload media         │  ✅ Quản lý admin account │
└──────────────────────────┴──────────────────────────┘
```

### 3.2 Viewer (Người dùng thông thường)

**Mô tả:** Bất kỳ người dùng nào truy cập website mà không cần đăng ký hay đăng nhập. Mục tiêu chính là khám phá và tái sử dụng prompt.

**Đặc điểm:**
- Không yêu cầu xác thực
- Chỉ có quyền đọc (read-only) đối với nội dung đã được publish
- Không thể truy cập vào các route của admin dashboard
- Có thể sử dụng đầy đủ tính năng tìm kiếm và lọc

### 3.3 Admin (Quản trị viên)

**Mô tả:** Người nội bộ có quyền quản lý toàn bộ nội dung của hệ thống. Phải đăng nhập bằng tài khoản được cấp.

**Đặc điểm:**
- Xác thực bắt buộc qua JWT
- Toàn quyền CRUD trên tất cả tài nguyên
- Có thể tạo / vô hiệu hoá tài khoản admin khác (Super Admin)
- Truy cập dashboard riêng tại route `/admin`

---

## 4. Functional Requirements

### 4.1 Module: Hiển thị & Duyệt Prompt

#### FR-01 — Trang danh sách prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Hệ thống hiển thị danh sách tất cả prompt đã được publish, sắp xếp theo thời gian tạo mới nhất.

**Chi tiết:**
- Hiển thị tối đa 20 prompt mỗi trang (pagination)
- Mỗi prompt card hiển thị: tiêu đề, output type badge, danh sách tag, thumbnail media mẫu, đoạn trích nội dung prompt (tối đa 120 ký tự)
- Hỗ trợ infinite scroll hoặc pagination số trang

**Điều kiện chấp nhận:**
- [ ] Trang tải đầy đủ trong vòng 2 giây với kết nối 4G
- [ ] Hiển thị đúng pagination khi có hơn 20 prompt
- [ ] Chỉ hiển thị prompt có trạng thái "Published"

---

#### FR-02 — Bộ lọc theo Tag và Output Type

**Ưu tiên:** MUST HAVE

**Mô tả:** Người dùng có thể lọc danh sách prompt theo output type và/hoặc tag.

**Chi tiết:**
- Output type filter: Image, Video, Text, Logo, Poster (chọn một hoặc nhiều)
- Tag filter: hiển thị tất cả tag hiện có dưới dạng danh sách checkbox hoặc badge có thể click
- Kết hợp nhiều filter cùng lúc (AND logic giữa các output type, OR logic giữa các tag)
- URL cập nhật theo bộ lọc để hỗ trợ chia sẻ link đã lọc

**Điều kiện chấp nhận:**
- [ ] Kết quả cập nhật ngay khi thay đổi filter (không cần nhấn nút Submit)
- [ ] URL phản ánh trạng thái filter hiện tại
- [ ] Nút "Xoá bộ lọc" reset về trạng thái mặc định

---

#### FR-03 — Tìm kiếm prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Người dùng có thể tìm kiếm prompt theo từ khoá.

**Chi tiết:**
- Thanh tìm kiếm hiển thị nổi bật trên đầu trang
- Tìm kiếm trong: tiêu đề prompt, nội dung prompt, tag, mô tả
- Hỗ trợ debounce 300ms để tránh gọi API liên tục khi gõ
- Hiển thị số lượng kết quả tìm được
- Hiển thị trạng thái "Không tìm thấy kết quả" kèm gợi ý khi không có kết quả

**Điều kiện chấp nhận:**
- [ ] Kết quả tìm kiếm xuất hiện trong vòng 500ms
- [ ] Tìm kiếm không phân biệt hoa thường và có dấu/không dấu (tiếng Việt)
- [ ] Kết hợp được với bộ lọc tag/output type

---

#### FR-04 — Trang chi tiết prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Trang hiển thị đầy đủ thông tin của một prompt cụ thể.

**Chi tiết theo Output Type:**

| Trường | Image | Video | Text | Logo | Poster |
|---|:---:|:---:|:---:|:---:|:---:|
| Nội dung prompt chính | ✅ | ✅ | ✅ | ✅ | ✅ |
| Negative prompt | ✅ | ❌ | ❌ | ✅ | ✅ |
| Ảnh mẫu | ✅ | ❌ | ❌ | ✅ | ✅ |
| Video mẫu | ❌ | ✅ | ❌ | ❌ | ❌ |
| Model AI gợi ý | ✅ | ✅ | ✅ | ✅ | ✅ |
| Resolution/Dimensions | ✅ | ✅ | ❌ | ✅ | ✅ |
| Temperature gợi ý | ❌ | ❌ | ✅ | ❌ | ❌ |
| Style reference | ❌ | ❌ | ❌ | ✅ | ✅ |
| Use case / Mô tả | ✅ | ✅ | ✅ | ✅ | ✅ |
| Danh sách tag | ✅ | ✅ | ✅ | ✅ | ✅ |

**Điều kiện chấp nhận:**
- [ ] Nút Copy Prompt hoạt động và hiển thị thông báo "Đã sao chép"
- [ ] Video mẫu phát trực tiếp trong trang (không redirect)
- [ ] Ảnh mẫu hỗ trợ zoom khi click
- [ ] Breadcrumb điều hướng về trang danh sách

---

#### FR-05 — Copy Prompt nhanh

**Ưu tiên:** MUST HAVE

**Mô tả:** Người dùng có thể sao chép nội dung prompt vào clipboard chỉ bằng một click.

**Chi tiết:**
- Nút "Copy" xuất hiện trên card danh sách và trang chi tiết
- Sau khi copy thành công, nút đổi sang trạng thái "Đã sao chép ✓" trong 2 giây
- Nếu trình duyệt không hỗ trợ Clipboard API, hiển thị text field để người dùng copy thủ công

---

### 4.2 Module: Quản trị nội dung (Admin)

#### FR-10 — Đăng nhập Admin

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin đăng nhập vào hệ thống bằng email và mật khẩu.

**Chi tiết:**
- Form đăng nhập tại `/admin/login`
- Sau đăng nhập thành công, redirect về `/admin/dashboard`
- Token có thời hạn 8 giờ, hỗ trợ "Remember me" kéo dài lên 30 ngày
- Khoá tài khoản tạm thời sau 5 lần đăng nhập sai liên tiếp (lockout 15 phút)
- Log đăng nhập thất bại để phát hiện brute force

**Điều kiện chấp nhận:**
- [ ] Không thể truy cập bất kỳ route `/admin/*` nào khi chưa xác thực
- [ ] Redirect về trang login khi token hết hạn
- [ ] Hiển thị thông báo lỗi phù hợp (sai mật khẩu, tài khoản bị khoá)

---

#### FR-11 — Tạo mới Prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin tạo prompt mới với form động thay đổi theo output type được chọn.

**Chi tiết:**
- Bước 1: Chọn Output Type → form tự động hiển thị các trường tương ứng
- Các trường chung cho tất cả loại: Tiêu đề, Nội dung prompt chính, Model AI gợi ý, Danh sách tag (multi-select), Mô tả/Use case, Trạng thái (Draft/Published)
- Các trường đặc thù theo output type (xem bảng FR-04)
- Hỗ trợ lưu nháp (Save Draft) và xuất bản (Publish) riêng biệt
- Preview prompt trước khi publish

**Điều kiện chấp nhận:**
- [ ] Validate bắt buộc trường "Nội dung prompt" và "Output Type"
- [ ] Không cho phép publish nếu chưa có media mẫu (đối với Image, Video, Logo, Poster)
- [ ] Hiển thị thông báo thành công/lỗi sau khi submit

---

#### FR-12 — Chỉnh sửa Prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin chỉnh sửa thông tin và nội dung của prompt đã tồn tại.

**Chi tiết:**
- Tất cả trường đều có thể chỉnh sửa, bao gồm output type
- Khi đổi output type, cảnh báo sẽ xoá bỏ các trường đặc thù của type cũ
- Lịch sử chỉnh sửa lưu lại: người sửa, thời gian, nội dung thay đổi (audit log)
- Thay thế media mẫu: upload file mới tự động xoá file cũ khỏi storage

---

#### FR-13 — Xoá Prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin xoá vĩnh viễn một prompt khỏi hệ thống.

**Chi tiết:**
- Hiển thị dialog xác nhận trước khi xoá
- Xoá đồng thời tất cả media liên quan khỏi cloud storage
- Không thể khôi phục sau khi xoá (hard delete)
- Ghi log thao tác xoá vào audit trail

---

#### FR-14 — Upload Media mẫu

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin upload ảnh hoặc video mẫu để minh hoạ kết quả của prompt.

**Chi tiết:**

| Loại media | Định dạng cho phép | Kích thước tối đa |
|---|---|---|
| Ảnh mẫu | JPG, PNG, WebP | 10 MB |
| Video mẫu | MP4, WebM | 500 MB |
| Logo mẫu | JPG, PNG, WebP, SVG | 10 MB |

- Hiển thị tiến độ upload (progress bar)
- Tự động tạo thumbnail từ video
- Ảnh tự động resize về 1920px chiều rộng tối đa, giữ tỷ lệ
- Video giới hạn thời lượng tối đa 60 giây

---

#### FR-15 — Quản lý Tag

**Ưu tiên:** SHOULD HAVE

**Mô tả:** Admin tạo, sửa, xoá các tag dùng để phân loại prompt.

**Chi tiết:**
- Tạo tag mới với tên (bắt buộc) và màu hiển thị (tuỳ chọn)
- Tên tag không trùng lặp (case-insensitive)
- Khi xoá tag, hệ thống cảnh báo số lượng prompt đang dùng tag này
- Xoá tag sẽ gỡ tag khỏi tất cả prompt liên quan

---

#### FR-16 — Publish / Unpublish Prompt

**Ưu tiên:** MUST HAVE

**Mô tả:** Admin kiểm soát trạng thái hiển thị của prompt với người dùng.

**Chi tiết:**
- Toggle publish/unpublish ngay từ danh sách quản lý (không cần vào trang chỉnh sửa)
- Prompt ở trạng thái "Draft" hoặc "Unpublished" không hiển thị với Viewer
- Hiển thị badge trạng thái rõ ràng trên giao diện admin

---

### 4.3 Module: Hệ thống và Xác thực

#### FR-20 — Quản lý tài khoản Admin

**Ưu tiên:** SHOULD HAVE

**Mô tả:** Super Admin có thể tạo và quản lý tài khoản admin khác.

**Chi tiết:**
- Tạo tài khoản admin mới với email và mật khẩu tạm thời
- Kích hoạt / vô hiệu hoá tài khoản
- Đặt lại mật khẩu qua email
- Không thể xoá tài khoản Super Admin duy nhất

---

## 5. Non-Functional Requirements

### 5.1 Usability (Khả năng sử dụng)

**NFR-01** — Giao diện phải responsive, hoạt động tốt trên màn hình từ 320px (mobile) đến 2560px (desktop 4K).

**NFR-02** — Thời gian học để sử dụng tính năng cơ bản của Viewer không quá 2 phút.

**NFR-03** — Tất cả thông báo lỗi phải rõ ràng, cụ thể và hướng dẫn cách khắc phục.

**NFR-04** — Hỗ trợ trình duyệt: Chrome 110+, Firefox 110+, Safari 16+, Edge 110+.

### 5.2 Reliability (Độ tin cậy)

**NFR-05** — Hệ thống phải đạt uptime tối thiểu 99.5% mỗi tháng (downtime cho phép ~3.6 giờ/tháng).

**NFR-06** — Trong trường hợp search service (Elasticsearch) gián đoạn, hệ thống fallback về PostgreSQL full-text search và vẫn tiếp tục hoạt động.

**NFR-07** — Tất cả thao tác write (tạo/sửa/xoá) phải được ghi log để có thể rollback khi cần.

### 5.3 Maintainability (Khả năng bảo trì)

**NFR-08** — Code coverage tối thiểu 70% cho backend API.

**NFR-09** — API endpoints phải có tài liệu OpenAPI (Swagger) tự động sinh từ code.

**NFR-10** — Hệ thống log tập trung, hỗ trợ tìm kiếm và lọc theo level (INFO, WARNING, ERROR).

### 5.4 Scalability (Khả năng mở rộng)

**NFR-11** — Kiến trúc backend stateless, hỗ trợ horizontal scaling bằng cách thêm instance mà không cần thay đổi code.

**NFR-12** — Database connection pooling để tối ưu số lượng kết nối đồng thời.

**NFR-13** — Media được phân phối qua CDN, giảm tải trực tiếp lên origin server.

---

## 6. Use Cases

### UC-01: Tìm kiếm và xem prompt

```
Tên:         Tìm kiếm và xem prompt
Actor:       Viewer
Tiền điều kiện:  Người dùng đang ở trang chủ hoặc trang danh sách
Hậu điều kiện:   Người dùng xem được nội dung prompt chi tiết

Luồng chính:
  1. Người dùng nhập từ khoá vào thanh tìm kiếm
  2. Hệ thống hiển thị kết quả sau 300ms debounce
  3. Người dùng áp dụng thêm bộ lọc tag "Video"
  4. Danh sách cập nhật, hiển thị các prompt video phù hợp
  5. Người dùng click vào một prompt để xem chi tiết
  6. Hệ thống hiển thị trang chi tiết với prompt text và video mẫu
  7. Người dùng nhấn nút "Copy Prompt"
  8. Hệ thống sao chép vào clipboard, hiển thị "Đã sao chép ✓"

Luồng thay thế:
  2a. Không có kết quả → hiển thị "Không tìm thấy prompt phù hợp"
      với gợi ý thay đổi từ khoá hoặc bộ lọc
  7a. Trình duyệt không hỗ trợ Clipboard API → hiển thị text field
      với nội dung prompt đã được select sẵn
```

---

### UC-02: Tạo prompt mới (Admin)

```
Tên:         Tạo prompt mới
Actor:       Admin
Tiền điều kiện:  Admin đã đăng nhập, đang ở Admin Dashboard
Hậu điều kiện:   Prompt mới được lưu, có thể publish cho người dùng

Luồng chính:
  1. Admin click "Tạo prompt mới"
  2. Admin chọn Output Type = "Video"
  3. Hệ thống hiển thị form với các trường đặc thù cho Video
  4. Admin điền: tiêu đề, nội dung prompt, model AI gợi ý, mô tả
  5. Admin upload video mẫu (MP4, <500MB)
  6. Hệ thống hiển thị progress bar, upload hoàn thành
  7. Admin gán tag: "cinematic", "landscape", "time-lapse"
  8. Admin click "Preview" để xem trước
  9. Admin click "Publish"
  10. Hệ thống lưu prompt với trạng thái Published
  11. Hiển thị thông báo thành công, redirect về danh sách

Luồng thay thế:
  5a. File vượt quá 500MB → thông báo lỗi, yêu cầu chọn file khác
  9a. Admin chọn "Save Draft" → lưu trạng thái Draft, không hiển thị với Viewer
  10a. Lỗi server → hiển thị thông báo lỗi, giữ nguyên dữ liệu đã nhập
```

---

### UC-03: Chỉnh sửa và cập nhật prompt

```
Tên:         Chỉnh sửa prompt
Actor:       Admin
Tiền điều kiện:  Admin đã đăng nhập, prompt cần sửa đã tồn tại
Hậu điều kiện:   Prompt được cập nhật với nội dung mới

Luồng chính:
  1. Admin tìm prompt trong danh sách quản lý
  2. Admin click "Chỉnh sửa"
  3. Hệ thống hiển thị form với dữ liệu hiện tại
  4. Admin thay đổi nội dung prompt và ảnh mẫu
  5. Admin upload ảnh mới thay thế ảnh cũ
  6. Hệ thống xoá ảnh cũ khỏi storage, lưu ảnh mới
  7. Admin click "Lưu thay đổi"
  8. Hệ thống cập nhật database, ghi audit log
  9. Hiển thị thông báo "Đã lưu thay đổi"

Luồng thay thế:
  4a. Admin thay đổi Output Type → hiển thị cảnh báo sẽ xoá
      các trường đặc thù của loại cũ → yêu cầu xác nhận
```

---

### UC-04: Quản lý trạng thái publish

```
Tên:         Publish / Unpublish prompt
Actor:       Admin
Tiền điều kiện:  Admin đã đăng nhập
Hậu điều kiện:   Trạng thái prompt thay đổi, ảnh hưởng ngay đến Viewer

Luồng chính:
  1. Admin vào trang danh sách quản lý
  2. Admin click toggle "Published" trên một prompt
  3. Hệ thống cập nhật trạng thái thành "Unpublished"
  4. Prompt không còn hiển thị với Viewer
  5. Thông báo "Đã ẩn prompt" xuất hiện

Luồng thay thế:
  2a. Prompt đang ở trạng thái "Draft" → toggle không khả dụng
      cho đến khi prompt có đủ thông tin bắt buộc
```

---

### UC-05: Đăng nhập Admin

```
Tên:         Đăng nhập hệ thống Admin
Actor:       Admin
Tiền điều kiện:  Admin có tài khoản hợp lệ, chưa đăng nhập
Hậu điều kiện:   Admin được cấp JWT token, truy cập vào Dashboard

Luồng chính:
  1. Admin truy cập /admin/login
  2. Nhập email và mật khẩu
  3. Hệ thống xác thực thông tin
  4. Tạo JWT access token (8h) và refresh token (30 ngày nếu chọn "Nhớ đăng nhập")
  5. Redirect về /admin/dashboard

Luồng thay thế:
  3a. Sai thông tin lần 1-4 → thông báo "Email hoặc mật khẩu không đúng"
  3b. Sai lần thứ 5 → khoá tài khoản 15 phút, gửi email cảnh báo
  3c. Tài khoản bị vô hiệu hoá → thông báo liên hệ Super Admin
```

---

### UC-06: Quản lý Tag

```
Tên:         Tạo và quản lý tag
Actor:       Admin
Tiền điều kiện:  Admin đã đăng nhập
Hậu điều kiện:   Tag được cập nhật, phản ánh trên toàn hệ thống

Luồng chính:
  1. Admin vào mục Quản lý Tag
  2. Admin click "Tạo tag mới"
  3. Nhập tên tag và chọn màu hiển thị
  4. Hệ thống kiểm tra tên tag không trùng
  5. Lưu tag, hiển thị trong danh sách

Luồng thay thế (Xoá tag):
  1. Admin click "Xoá" trên một tag
  2. Hệ thống hiển thị: "Tag này đang được dùng trong 12 prompt.
     Xoá sẽ gỡ tag khỏi tất cả prompt. Tiếp tục?"
  3. Admin xác nhận → xoá tag và cập nhật tất cả prompt liên quan
```

---

## 7. Constraints

### 7.1 Ràng buộc kỹ thuật

**TC-01** — Frontend phải sử dụng Next.js 14+ với App Router để đảm bảo SSR/SSG cho SEO.

**TC-02** — Backend API phải được xây dựng bằng Python FastAPI, phiên bản 0.100+.

**TC-03** — Toàn bộ media (ảnh, video) phải lưu trên Cloudflare R2, không lưu trực tiếp trong database.

**TC-04** — Database chính sử dụng PostgreSQL 15+; không sử dụng ORM thay thế ngoài SQLAlchemy.

**TC-05** — Giao tiếp giữa frontend và backend chỉ qua HTTPS. Không cho phép HTTP trên môi trường production.

### 7.2 Ràng buộc nghiệp vụ

**BC-01** — Mỗi prompt bắt buộc phải thuộc ít nhất một output type.

**BC-02** — Prompt loại Image, Logo, Poster bắt buộc phải có ít nhất 1 ảnh mẫu trước khi publish.

**BC-03** — Prompt loại Video bắt buộc phải có video mẫu hoặc link embed trước khi publish.

**BC-04** — Tên tag phải là duy nhất trong toàn hệ thống (case-insensitive).

**BC-05** — Video mẫu không được vượt quá 60 giây thời lượng và 500MB dung lượng.

**BC-06** — Admin không thể tự xoá tài khoản của chính mình.

### 7.3 Ràng buộc pháp lý và bản quyền

**LC-01** — Media mẫu upload lên hệ thống phải là nội dung do admin tự tạo hoặc có bản quyền hợp lệ.

**LC-02** — Hệ thống phải có trang Privacy Policy và Terms of Service trước khi ra mắt chính thức.

**LC-03** — Dữ liệu người dùng phải được xử lý phù hợp với quy định bảo vệ dữ liệu cá nhân tại Việt Nam (Nghị định 13/2023/NĐ-CP).

---

## 8. Security Requirements

### 8.1 Xác thực và phân quyền

**SR-01 — Authentication:**
Tất cả endpoint admin phải yêu cầu JWT hợp lệ. Token phải được ký bằng thuật toán RS256 với private key được lưu an toàn trong environment variable, không commit vào source code.

**SR-02 — Authorization:**
Hệ thống áp dụng Role-Based Access Control (RBAC). Mọi request tới `/api/admin/*` phải xác minh role Admin trước khi xử lý.

**SR-03 — Token Management:**
- Access token: thời hạn 8 giờ
- Refresh token: thời hạn 30 ngày, lưu trong HttpOnly cookie
- Blacklist token khi Admin đăng xuất
- Tự động rotate refresh token mỗi lần sử dụng

**SR-04 — Password Policy:**
Mật khẩu admin tối thiểu 12 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt. Mật khẩu phải được hash bằng bcrypt với cost factor ≥ 12.

### 8.2 Bảo vệ API

**SR-05 — Rate Limiting:**

| Endpoint | Giới hạn |
|---|---|
| POST /api/auth/login | 10 requests / phút / IP |
| GET /api/prompts | 100 requests / phút / IP |
| POST /api/admin/prompts | 30 requests / phút / user |
| POST /api/admin/upload | 10 requests / phút / user |

**SR-06 — Input Validation:**
Tất cả input từ client phải được validate và sanitize trước khi xử lý. Sử dụng Pydantic schema cho toàn bộ request body.

**SR-07 — SQL Injection Prevention:**
Sử dụng parameterized queries và ORM cho tất cả thao tác database. Cấm sử dụng raw SQL string concatenation.

**SR-08 — XSS Prevention:**
Escape tất cả nội dung user-generated trước khi render. Content Security Policy (CSP) header bắt buộc.

### 8.3 Bảo mật media

**SR-09 — Pre-signed URL:**
Media trên Cloudflare R2 không được public trực tiếp. Toàn bộ URL truy cập media phải là pre-signed URL với thời hạn tối đa 1 giờ.

**SR-10 — File Validation:**
Validate MIME type thực sự của file (không chỉ dựa vào extension). Quét virus/malware cho file upload trước khi lưu vào storage.

**SR-11 — Upload Size Limit:**
Áp dụng giới hạn kích thước file ở cả client (UX) và server (hard limit):
- Ảnh: tối đa 10MB
- Video: tối đa 500MB

### 8.4 Bảo mật hạ tầng

**SR-12 — HTTPS Enforced:**
Redirect tự động từ HTTP sang HTTPS. HSTS header với `max-age=31536000; includeSubDomains`.

**SR-13 — CORS Policy:**
Chỉ cho phép request từ domain được cấu hình trong whitelist. Không sử dụng `Access-Control-Allow-Origin: *` trên production.

**SR-14 — Security Headers:**
Bắt buộc các header: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.

**SR-15 — Audit Logging:**
Ghi lại đầy đủ: thời gian, user, action, resource, IP address cho tất cả thao tác write của Admin. Log được lưu tối thiểu 90 ngày.

**SR-16 — Environment Variables:**
Toàn bộ credentials (DB password, JWT secret, R2 API key...) lưu trong environment variable, không hardcode trong code. Sử dụng `.env.example` để tài liệu hoá cấu hình cần thiết.

---

## 9. Performance Requirements

### 9.1 Thời gian phản hồi (Response Time)

| Thao tác | Mục tiêu | Tối đa chấp nhận |
|---|---|---|
| Tải trang danh sách (first load) | < 1.5s | 3s |
| Tải trang chi tiết prompt | < 1s | 2s |
| Kết quả tìm kiếm | < 500ms | 1s |
| Upload ảnh (10MB) | < 5s | 10s |
| Upload video (100MB) | < 60s | 120s |
| Đăng nhập Admin | < 300ms | 1s |
| CRUD prompt (API) | < 200ms | 500ms |

### 9.2 Throughput (Thông lượng)

**PR-01** — Hệ thống phải xử lý được tối thiểu **500 concurrent users** đọc nội dung mà không ảnh hưởng đến thời gian phản hồi.

**PR-02** — Backend API phải xử lý tối thiểu **1,000 requests/giây** cho các endpoint GET với caching.

**PR-03** — Tối đa **10 admin** thao tác đồng thời mà không xảy ra race condition hoặc data conflict.

### 9.3 Chiến lược Caching

**PR-04 — CDN Caching:**
Ảnh mẫu và video thumbnail được cache tại Cloudflare CDN với TTL 24 giờ. Cache được invalidate khi admin cập nhật media.

**PR-05 — API Response Caching:**
Danh sách prompt (GET /api/prompts) được cache tại Redis với TTL 5 phút. Cache tự động invalidate khi có thao tác tạo/sửa/xoá/publish.

**PR-06 — Database Query Optimization:**
- Index bắt buộc trên: `prompts.output_type`, `prompts.status`, `prompts.created_at`, `prompt_tags.tag_id`
- Tất cả query danh sách phải sử dụng pagination (LIMIT/OFFSET hoặc cursor-based)
- Giải thích (EXPLAIN ANALYZE) cho tất cả query phức tạp trước khi deploy

### 9.4 Tài nguyên và Capacity Planning

**PR-07** — Hệ thống phải hoạt động ổn định với kho dữ liệu lên đến **10,000 prompts** và **500GB media** mà không cần thay đổi kiến trúc.

**PR-08** — Memory usage của backend service không vượt quá 512MB trong điều kiện bình thường.

**PR-09** — Database connection pool tối thiểu 10, tối đa 50 connections đồng thời.

### 9.5 Monitoring và Alerting

**PR-10** — Thiết lập alert tự động khi:
- Response time vượt ngưỡng 3 giây
- Error rate vượt 1% trong 5 phút
- CPU usage > 80% trong 10 phút liên tục
- Disk usage của database > 80%

---

## 10. Appendix

### 10.1 Danh sách Output Types

| Output Type | Mô tả | AI Tools phổ biến |
|---|---|---|
| **Image** | Hình ảnh tĩnh được sinh bởi AI | Midjourney, DALL·E 3, Stable Diffusion |
| **Video** | Clip video được sinh bởi AI | Sora, Runway ML, Pika Labs |
| **Text** | Văn bản, bài viết, code | ChatGPT, Claude, Gemini |
| **Logo** | Logo và nhận diện thương hiệu | Midjourney, Adobe Firefly, Ideogram |
| **Poster** | Áp phích, banner thiết kế | Midjourney, DALL·E 3, Adobe Firefly |

### 10.2 Kiến trúc hệ thống tổng quan

```
┌──────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                         │
│   Next.js 14 (App Router) · TailwindCSS · shadcn/ui         │
│   [Public Pages]              [Admin Dashboard]              │
└────────────────────────┬─────────────────────────────────────┘
                         │ HTTPS / REST API
┌────────────────────────▼─────────────────────────────────────┐
│                        API LAYER                             │
│              Python FastAPI · JWT Auth                       │
│   [Prompt API] [Auth API] [Media API] [Tag API]              │
└───────┬───────────────┬───────────────┬──────────────────────┘
        │               │               │
┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼────────────────────┐
│  PostgreSQL  │ │    Redis    │ │     Cloudflare R2         │
│  (metadata) │ │  (cache)    │ │  (images + videos)        │
└──────────────┘ └─────────────┘ └──────────────────────────-┘
```

### 10.3 Phụ lục thay đổi tài liệu

| Phiên bản | Ngày | Mô tả thay đổi | Tác giả |
|---|---|---|---|
| v1.0.0 | 2026-05-26 | Tạo mới tài liệu SRS ban đầu | BA Team |

---

*Tài liệu này là tài sản nội bộ. Mọi sao chép hoặc phân phối cần được sự cho phép của chủ dự án.*
