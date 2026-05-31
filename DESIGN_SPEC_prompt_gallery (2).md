# DESIGN SPEC — Prompt Gallery v2 (Pinterest Style, Light Theme)
> Chỉ bao gồm thiết kế giao diện. Không thay đổi logic, data, hay chức năng hiện tại.

---

## 1. TỔNG QUAN

**Phong cách:** Pinterest masonry, light theme ấm, mỗi category một bộ màu riêng, hỗ trợ multi-prompt chain và multi-output gallery.

**Google Fonts:**
```html
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Caveat:wght@500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```

| Font | Vai trò |
|------|---------|
| Outfit | Font chính, mọi text UI |
| Caveat | Logo, handwritten accent |
| IBM Plex Mono | Prompt text, badge type, label kỹ thuật |

---

## 2. HỆ MÀU CATEGORY

Mỗi category có một bộ 4 giá trị màu:

| Category | color (chính) | bg (nền nhạt 10%) | light (nền rất nhạt 5%) | dark (text đậm) |
|----------|--------------|-------------------|------------------------|----------------|
| **Chân dung / Portrait** | `#b07cc3` | `rgba(176,124,195,.10)` | `rgba(176,124,195,.05)` | `#7a4d8a` |
| **Phong cảnh / Landscape** | `#5b9e6f` | `rgba(91,158,111,.10)` | `rgba(91,158,111,.05)` | `#3d6e4b` |
| **Video** | `#d4805a` | `rgba(212,128,90,.10)` | `rgba(212,128,90,.05)` | `#9e5a38` |
| **Sản phẩm / Product** | `#c4a24e` | `rgba(196,162,78,.10)` | `rgba(196,162,78,.05)` | `#8a7030` |
| **Concept Art** | `#5a8fbf` | `rgba(90,143,191,.10)` | `rgba(90,143,191,.05)` | `#3d6485` |
| **Nhân vật / Character** | `#cf6b7e` | `rgba(207,107,126,.10)` | `rgba(207,107,126,.05)` | `#944a5a` |
| **Kiến trúc / Architecture** | `#7a8f6e` | `rgba(122,143,110,.10)` | `rgba(122,143,110,.05)` | `#556348` |

**Cách dùng:**
- `color` → badge nền, step number nền, tab active nền, dot indicator, viền active
- `bg` → tag nền, card highlight nhẹ, badge text nền
- `light` → hover card tint, section background
- `dark` → text trên nền nhạt khi cần tương phản

**CSS variables mẫu (generate cho từng category):**
```css
[data-cat="portrait"] {
  --cat-color: #b07cc3;
  --cat-bg: rgba(176,124,195,.10);
  --cat-light: rgba(176,124,195,.05);
  --cat-dark: #7a4d8a;
}
/* ... tương tự cho các category khác */
```

---

## 3. DESIGN TOKENS CHUNG

```css
:root {
  /* Nền */
  --bg-page: #f8f6f1;
  --bg-card: #ffffff;
  --bg-input: #ffffff;
  --bg-prompt-box: #f8f6f1;
  --bg-modal: #ffffff;
  --bg-modal-backdrop: rgba(248, 246, 241, 0.88);
  --bg-hover-overlay: rgba(255, 255, 255, 0.88);
  --bg-subtle: #f4f2ed;

  /* Chữ */
  --text-primary: #2c2a25;
  --text-body: #5a5650;
  --text-muted: #b5b0a6;
  --text-on-color: #ffffff;

  /* Accent chung (dùng khi không liên quan category) */
  --accent: #c47d5a;
  --accent-bg: rgba(196, 125, 90, 0.10);

  /* CTA */
  --cta-bg: #2c2a25;
  --cta-text: #f8f6f1;

  /* Border */
  --border-light: rgba(0, 0, 0, 0.05);
  --border-default: rgba(0, 0, 0, 0.08);
  --border-hover: rgba(0, 0, 0, 0.15);
  --border-active: rgba(0, 0, 0, 0.20);

  /* Font */
  --font-sans: 'Outfit', sans-serif;
  --font-hand: 'Caveat', cursive;
  --font-mono: 'IBM Plex Mono', monospace;

  /* Radius */
  --radius-xs: 4px;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 14px;
  --radius-xl: 22px;
  --radius-pill: 40px;

  /* Shadow */
  --shadow-sm: 0 1px 3px rgba(0,0,0,0.04);
  --shadow-card-hover: 0 8px 24px rgba(0,0,0,0.07);
  --shadow-modal: 0 20px 50px rgba(0,0,0,0.10);
  --shadow-dropdown: 0 4px 16px rgba(0,0,0,0.08);
}
```

---

## 4. COMPONENT LIBRARY

### 4.1 BUTTONS

4 kiểu button:

| Kiểu | Class | Style |
|------|-------|-------|
| **Primary** | `.btn-primary` | bg: --cta-bg, color: --cta-text, radius --radius-md, padding 10px 18px, font Outfit 13px/500, hover opacity .85, active scale(.98) |
| **Secondary** | `.btn-secondary` | bg: --bg-prompt-box, border: 1px --border-default, color: --text-muted, hover border-color --border-hover |
| **Outline** | `.btn-outline` | bg: transparent, border: 1px --border-default, color: --text-body, hover border-color --border-hover, hover bg --bg-subtle |
| **Ghost** | `.btn-ghost` | bg: transparent, border: none, color: --text-muted, hover color --text-body, hover bg --bg-subtle, padding 8px 12px |

**Button sizes:**
| Size | Padding | Font-size | Icon-size |
|------|---------|-----------|-----------|
| sm | 6px 12px | 11px | 13px |
| md (default) | 10px 18px | 13px | 14px |
| lg | 13px 24px | 14px | 16px |

**Icon button (tròn):**
```
width/height: 36px (md), 28px (sm), 44px (lg)
border-radius: 50%
display: flex, align-items: center, justify-content: center
```
Có 2 variant: `.icon-btn-dark` (bg --cta-bg, color --cta-text) và `.icon-btn-light` (bg #fff, border 1px --border-default, color --text-primary)

**Category button:**
```
Giống btn-outline nhưng khi active: bg = category color, color = #fff, border = transparent
```

---

### 4.2 BADGES & TAGS

**Category badge (trên card & modal):**
```
font-size: 9px
font-weight: 600
padding: 3px 8px
border-radius: --radius-pill
background: [category color]
color: #ffffff
text-transform: uppercase
letter-spacing: 0.3px
```

**Tool badge (type của AI tool):**
```
font-size: 10px
font-family: --font-mono
font-weight: 500
padding: 4px 10px
border-radius: --radius-sm
background: [category bg]
color: [category color]
```

**Tag nhỏ (trên card footer):**
```
font-size: 9px
font-weight: 500
font-family: --font-sans
padding: 2px 7px
border-radius: --radius-xs
background: [category bg]
color: [category color]
```

**Step count badge (góc phải card, hiện số bước prompt):**
```
font-size: 9px
font-weight: 500
padding: 3px 8px
border-radius: --radius-pill
background: rgba(0,0,0,0.50)
color: #ffffff
backdrop-filter: blur(4px)
icon: ti-layers-linked (11px) phía trước text
```

**Output count badge (trong card footer):**
```
Giống tag nhỏ nhưng text hiển thị "3 outputs" 
```

---

### 4.3 SEARCH COMPONENT

**Search bar (header):**
```
display: flex, align-items: center, gap: 8px
background: --bg-input (#fff)
border: 1px solid --border-default
border-radius: --radius-pill
padding: 9px 18px
font: Outfit 13px
color: --text-primary
placeholder color: --text-muted
box-shadow: --shadow-sm
```

Trạng thái:
| State | Style |
|-------|-------|
| Default | border --border-default |
| Hover | border --border-hover |
| Focus | border --accent, box-shadow 0 0 0 3px rgba(196,125,90,.1) |

Icon kính lúp: `ti-search`, 14px, màu --text-muted, bên trái.

Nếu có nút clear: icon `ti-x` 12px bên phải, hiện khi có text, click xoá input.

**Search dropdown (mở rộng, nếu cần):**
```
position: absolute, top: calc(100% + 6px), left: 0, right: 0
background: --bg-card
border: 1px solid --border-default
border-radius: --radius-md
box-shadow: --shadow-dropdown
padding: 8px
max-height: 300px, overflow-y: auto
```

Mỗi item trong dropdown:
```
padding: 8px 12px
border-radius: --radius-sm
hover: bg --bg-subtle
display: flex, align-items: center, gap: 10px
```

---

### 4.4 ALERTS & NOTIFICATIONS

**Toast (notification copy thành công):**
```
position: fixed, bottom: 24px, left: 50%, translateX(-50%)
background: --cta-bg
color: --cta-text
font: Outfit 12px/500
padding: 9px 22px
border-radius: --radius-pill
z-index: 2000
transition: opacity + translateY, 0.25s
```

**Inline alert (nếu cần thông báo trong page):**
4 variant theo mục đích:

| Variant | Background | Border-left | Icon | Text color |
|---------|-----------|-------------|------|-----------|
| Info | `rgba(90,143,191,.08)` | 3px solid #5a8fbf | ti-info-circle | #3d6485 |
| Success | `rgba(91,158,111,.08)` | 3px solid #5b9e6f | ti-check | #3d6e4b |
| Warning | `rgba(196,162,78,.08)` | 3px solid #c4a24e | ti-alert-triangle | #8a7030 |
| Error | `rgba(207,107,126,.08)` | 3px solid #cf6b7e | ti-x | #944a5a |

```
padding: 12px 16px
border-radius: 0 (không bo góc vì dùng border-left)
font: Outfit 13px
display: flex, align-items: flex-start, gap: 10px
icon font-size: 16px
```

---

### 4.5 ICONS

Dùng **Tabler Icons** (outline style). Load qua CDN:
```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css">
```

Cách dùng: `<i class="ti ti-[name]"></i>`

**Bảng icon theo chức năng:**

| Chức năng | Icon name | Nơi dùng |
|-----------|-----------|----------|
| Search | `ti-search` | Search bar |
| Copy | `ti-copy` | Copy button, quick copy |
| Close | `ti-x` | Modal close, clear search |
| Xem chi tiết | `ti-eye` | Card overlay |
| Expand/collapse | `ti-chevron-down` | Prompt step accordion |
| Multi-step | `ti-layers-linked` | Step count badge |
| Photo | `ti-photo` | Image placeholder |
| Video play | `ti-player-play` | Video card placeholder |
| Download | `ti-download` | Download button (nếu cần) |
| Share | `ti-share` | Share button (nếu cần) |
| Heart/Save | `ti-heart` | Save/bookmark (nếu cần) |
| Filter | `ti-adjustments-horizontal` | Filter toggle mobile |
| Grid view | `ti-layout-grid` | Layout toggle |
| List view | `ti-list` | Layout toggle |
| External link | `ti-external-link` | Open source link |
| Info | `ti-info-circle` | Info alert |
| Check | `ti-check` | Success alert, copy done |
| Warning | `ti-alert-triangle` | Warning alert |
| Clipboard check | `ti-clipboard-check` | Copy success state |

**Icon sizing:**
| Context | Font-size |
|---------|-----------|
| Inline text | 14px |
| Button icon | 14–16px |
| Card placeholder | 26–32px |
| Overlay button | 15px |
| Badge nhỏ | 11px |

---

## 5. PAGE LAYOUT

### 5.1 HEADER
*(Giữ nguyên như v1 — xem section 4.1 của spec trước)*

Bổ sung: Logo dùng font Caveat 22–24px, phần highlight dùng --accent.

### 5.2 TAB FILTER

Mỗi tab có **color dot** phía trước text:
```
.tab .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: [category color];
  flex-shrink: 0;
}
```

Tab "Tất cả" không có dot, khi active bg = --cta-bg.
Các tab category khi active: bg = [category color], color = #fff.

### 5.3 MASONRY GRID
```css
.masonry { columns: 3; column-gap: 12px; padding: 4px 16px; }
```

Responsive:
| Breakpoint | Cột | Gap | Padding |
|-----------|-----|-----|---------|
| > 1200px  | 4   | 16px | 24px  |
| 1024–1200 | 3   | 12px | 16px  |
| 768–1024  | 2   | 12px | 14px  |
| < 768     | 2   | 8px  | 10px  |

---

## 6. CARD DESIGN

### Card structure:
```
┌────────────────────────────┐
│  [Category badge]  [Steps] │  ← absolute trên ảnh
│                            │
│       Ảnh / Preview        │
│                            │
│  [── hover overlay ──]     │  ← 2 nút tròn ở giữa
├────────────────────────────┤
│  Title                     │
│  tool-type        [tag]    │
└────────────────────────────┘
```

**Card container:**
```
break-inside: avoid
margin-bottom: 12px
border-radius: --radius-lg (14px)
overflow: hidden
background: --bg-card
border: 1px solid --border-light
cursor: pointer
transition: box-shadow 0.2s, transform 0.2s
hover: box-shadow --shadow-card-hover, translateY(-2px)
```

**Badge category (góc trên trái ảnh):**
- position: absolute, top 8px, left 8px
- Style theo section 4.2

**Step count (góc trên phải ảnh, chỉ hiện khi > 1 prompt):**
- position: absolute, top 8px, right 8px
- Text: "[icon layers] 3 bước"
- Style theo section 4.2

**Footer:**
```
padding: 10px 12px
```
- Title: Outfit 12px/500, --text-primary, line-height 1.35
- Tool type: IBM Plex Mono 9.5px, --text-muted
- Tag output count: style tag nhỏ theo category color, text "3 outputs"

**Hover overlay:**
```
position: absolute, inset: 0
background: --bg-hover-overlay (trắng mờ 88%)
backdrop-filter: blur(6px)
border-radius: --radius-lg
opacity: 0 → hover 1, transition 0.2s
display: flex, align-items: center, justify-content: center, gap: 8px
```

2 nút: icon-btn-dark (ti-eye, xem) và icon-btn-light (ti-copy, quick copy).

---

## 7. MODAL DESIGN (Multi-prompt + Multi-output)

### 7.1 Cấu trúc tổng thể:
```
┌──────────────────────────────────────┐
│           Ảnh chính (240px)          │
├──────────────────────────────────────┤
│  [thumb1] [thumb2] [thumb3] [thumb4] │  ← output gallery
├──────────────────────────────────────┤  padding 20px
│  Tiêu đề                    [Badge] │
│                                      │
│  ┌── Prompt step 1 (expanded) ────┐  │
│  │ (1) Character design   MJ  [C] │  │  ← accordion header
│  │ ┌────────────────────────────┐  │  │
│  │ │ prompt text, mono font    │  │  │  ← accordion body
│  │ └────────────────────────────┘  │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌── Prompt step 2 (collapsed) ──┐   │
│  │ (2) Storyboard      DALL-E [C]│   │
│  └────────────────────────────────┘   │
│                                      │
│  ┌── Prompt step 3 (collapsed) ──┐   │
│  │ (3) Video gen       Kling  [C]│   │
│  └────────────────────────────────┘   │
│                                      │
│  [ Copy tất cả ]         [ Đóng ]    │
└──────────────────────────────────────┘
```

### 7.2 Output gallery (thumbnail strip)

Hiển thị tất cả ảnh/video output từ cùng 1 prompt set.

```
container:
  display: flex, gap: 4px
  padding: 4px
  background: --bg-subtle (#f4f2ed)

mỗi thumbnail:
  flex: 1
  height: 56px
  border-radius: --radius-sm
  object-fit: cover
  cursor: pointer
  opacity: 0.6
  border: 2px solid transparent
  transition: all 0.15s

thumbnail.active:
  opacity: 1
  border-color: --cta-bg (#2c2a25)

thumbnail:hover:
  opacity: 0.9
```

Click thumbnail → đổi ảnh chính phía trên.

### 7.3 Prompt chain (accordion)

Mỗi prompt step là 1 accordion item:

**Accordion container:**
```
display: flex, flex-direction: column, gap: 10px
margin-bottom: 16px
```

**Accordion item:**
```
border: 1px solid --border-light
border-radius: --radius-lg (14px)
overflow: hidden
transition: border-color 0.15s
hover: border-color --border-default
```

**Accordion header (luôn hiện):**
```
display: flex, align-items: center, justify-content: space-between
padding: 10px 14px
cursor: pointer
```

Bên trái:
- Step number: 22×22px circle, bg = [category color], color #fff, font 10px/600
- Step label: Outfit 12px/500, --text-primary
- Tool name: IBM Plex Mono 9.5px, --text-muted

Bên phải:
- Copy button (cho step đó): 28×28px, radius --radius-sm, border 1px --border-light, bg #fff, icon ti-copy 13px, hover border --border-hover
- Chevron: ti-chevron-down, 13px, --text-muted, rotate 180° khi open

**Accordion body (ẩn/hiện):**
```
padding: 0 14px 12px
display: none → .open: display block
```

**Prompt text box:**
```
font: IBM Plex Mono 11.5px/1.65
color: --text-body
background: --bg-prompt-box (#f8f6f1)
border-radius: --radius-md (12px)
padding: 12px
max-height: 100px
overflow-y: auto
```

Step đầu tiên mặc định expanded, các step còn lại collapsed.

### 7.4 Modal actions

```
display: flex, gap: 8px, margin-top: 16px
```

| Nút | Style |
|-----|-------|
| Copy tất cả | btn-primary, flex: 1, icon ti-copy |
| Đóng | btn-secondary |

"Copy tất cả" → copy tất cả prompt steps, mỗi step cách nhau bởi `--- Step N: [label] ---`

---

## 8. HIỆU ỨNG & TRANSITION

| Phần tử | Hiệu ứng |
|---------|-----------|
| Card hover | translateY(-2px) + shadow, 0.2s |
| Card overlay | opacity 0→1, 0.2s |
| Overlay buttons | scale(1.12) on hover, 0.15s |
| Tab hover/active | all 0.15s |
| Accordion expand | chevron rotate 180°, 0.2s |
| Accordion body | display toggle (không animate height) |
| Prompt step hover | border-color nhạt → đậm hơn, 0.15s |
| Copy button hover | border-color + color transition, 0.15s |
| Thumbnail hover | opacity 0.6→0.9, 0.15s |
| Thumbnail active | border-color transparent→cta-bg, 0.15s |
| Toast | translateY(10px→0) + opacity, 0.25s |
| Modal backdrop | fade in, 0.2s |
| Btn primary hover | opacity 0.85 |
| Btn primary active | scale(0.98) |

---

## 9. DATA STRUCTURE (chỉ để hiểu thiết kế, không phải logic)

Mỗi item cần hỗ trợ:

```
item {
  title
  category        → quyết định bộ màu
  outputs[]       → danh sách ảnh/video output (cho gallery strip)
  prompts[] {
    step_label    → "Character design", "Storyboard", "Video gen"
    tool          → "Midjourney", "DALL-E 3", "Kling AI"
    prompt_text   → nội dung prompt
  }
}
```

Số lượng prompts linh hoạt: 1 prompt (đơn giản) đến 4-5 prompts (workflow phức tạp).
Số lượng outputs linh hoạt: 1 đến nhiều ảnh/video.

---

## 10. CHECKLIST

**Màu sắc & Typography:**
- [ ] Nền trang: #f8f6f1 (kem ấm)
- [ ] Font chính: Outfit, logo: Caveat, mono: IBM Plex Mono
- [ ] Mỗi category có bộ màu riêng (7 bộ theo bảng section 2)
- [ ] Category color dùng cho: badge, tab active, step number, tag
- [ ] CTA buttons dùng nâu đậm #2c2a25

**Components:**
- [ ] 4 kiểu button: primary, secondary, outline, ghost
- [ ] 2 kiểu icon button: dark, light
- [ ] Badge category (pill, nền category color, chữ trắng)
- [ ] Badge tool (pill, nền category bg nhạt, chữ category color)
- [ ] Tag nhỏ, step count badge, output count badge
- [ ] Search bar pill với focus state
- [ ] 4 kiểu alert: info, success, warning, error
- [ ] Toast notification pill
- [ ] Tab filter có color dot trước text

**Card:**
- [ ] Masonry layout, card trắng, border nhẹ
- [ ] Category badge góc trên trái
- [ ] Step count badge góc trên phải (khi > 1 prompt)
- [ ] Hover: frosted glass overlay + 2 nút tròn
- [ ] Footer: title, tool type, output count tag

**Modal:**
- [ ] Output gallery strip (thumbnail row, click đổi ảnh chính)
- [ ] Prompt chain accordion (step number theo category color)
- [ ] Mỗi step có copy riêng + expand/collapse
- [ ] Step đầu mặc định mở
- [ ] Nút "Copy tất cả" copy mọi step
- [ ] Close: click backdrop / nút Đóng / phím Escape
