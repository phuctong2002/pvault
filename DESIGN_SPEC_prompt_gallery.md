# DESIGN SPEC — Prompt Gallery (Pinterest Style)
> Chỉ bao gồm thiết kế giao diện. Không thay đổi logic, data, hay chức năng hiện tại.

---

## 1. TỔNG QUAN

**Phong cách:** Pinterest masonry — dark theme sang trọng, accent lime green, typography hiện đại.

**Google Fonts cần import:**
```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet">
```

---

## 2. DESIGN TOKENS

```css
:root {
  /* Nền */
  --bg-primary: #0d0d0d;
  --bg-card: #1a1a1a;
  --bg-card-hover: #202020;
  --bg-input: rgba(255, 255, 255, 0.06);
  --bg-prompt-box: #111111;
  --bg-modal: #1a1a1a;
  --bg-modal-backdrop: rgba(0, 0, 0, 0.8);

  /* Chữ */
  --text-primary: #f0ede6;
  --text-secondary: rgba(240, 237, 230, 0.55);
  --text-muted: rgba(240, 237, 230, 0.3);

  /* Accent */
  --accent: #c8f05a;
  --accent-bg: rgba(200, 240, 90, 0.12);
  --accent-border: rgba(200, 240, 90, 0.3);
  --accent-tag: rgba(200, 240, 90, 0.2);

  /* Border */
  --border-subtle: rgba(255, 255, 255, 0.07);
  --border-default: rgba(255, 255, 255, 0.12);
  --border-hover: rgba(255, 255, 255, 0.2);

  /* Font */
  --font-sans: 'DM Sans', sans-serif;
  --font-mono: 'Space Mono', monospace;

  /* Radius */
  --radius-card: 14px;
  --radius-modal: 20px;
  --radius-btn: 10px;
  --radius-pill: 40px;
  --radius-tag: 6px;
}
```

---

## 3. LAYOUT TỔNG THỂ

```
┌──────────────────────────────────────┐
│  HEADER: logo — search — counter     │
├──────────────────────────────────────┤
│  TABS: pill filters, scroll ngang    │
├──────────────────────────────────────┤
│  MASONRY GRID                        │
│  ┌──┐ ┌──────┐ ┌───┐                │
│  │  │ │      │ │   │                │
│  └──┘ │      │ │   │                │
│  ┌────┤      │ └───┘                │
│  │    │      │ ┌─────┐              │
│  └────┘      │ │     │              │
│         └──────┘ └─────┘            │
└──────────────────────────────────────┘
```

**Responsive:**
| Breakpoint   | Cột masonry | Padding ngang |
|-------------|-------------|---------------|
| > 1200px    | 4 cột       | 20px          |
| 1024–1200px | 3 cột       | 16px          |
| 768–1024px  | 2 cột       | 14px          |
| < 768px     | 2 cột       | 10px          |

**Masonry dùng CSS columns:**
```css
.masonry { columns: 3; column-gap: 10px; padding: 0 16px; }
```

---

## 4. TỪNG COMPONENT

### 4.1 HEADER

```
layout:       flex, space-between, align-center
padding:      20px 24px
border-bottom: 0.5px solid var(--border-subtle)
background:   var(--bg-primary)
```

| Phần tử    | Style                                                                |
|-----------|----------------------------------------------------------------------|
| Logo      | font: Space Mono 15px bold · tên site màu --text-primary, phần highlight màu --accent |
| Search    | pill shape, bg: --bg-input, border: 0.5px --border-default, radius: --radius-pill, padding: 8px 16px, font 13px, icon kính lúp bên trái, placeholder màu --text-muted, focus border → --accent |
| Counter   | font 12px, màu --text-muted. VD: "2.4k prompts"                     |

---

### 4.2 TAB FILTER

```
layout:     flex, gap 4px
padding:    12px 24px
overflow-x: auto (scroll ngang trên mobile)
```

| Trạng thái | Style                                                              |
|-----------|--------------------------------------------------------------------|
| Default   | padding 6px 14px, radius --radius-pill, font 12px/500, border 0.5px --border-default, màu --text-secondary |
| Active    | bg: --accent, màu: #0d0d0d, border transparent, font-weight 600   |
| Hover     | border-color → --border-hover                                      |

---

### 4.3 CARD

```
break-inside:  avoid
margin-bottom: 10px
border-radius: var(--radius-card)
overflow:      hidden
background:    var(--bg-card)
cursor:        pointer
hover:         transform scale(1.01)
```

**Ảnh:** width 100%, display block, không fix height (để masonry tự nhiên), loading="lazy"

**Overlay (ẩn, hiện khi hover):**
```
position:   absolute, inset 0
background: linear-gradient(to top, rgba(0,0,0,0.85) 0%, transparent 55%)
radius:     var(--radius-card)
opacity:    0 → hover: 1, transition 0.2s
flex-direction: column, justify-content: flex-end
padding:    14px
```

Nội dung overlay:
- **Tên prompt:** 12px, weight 500, màu #fff
- **Tags:** pill nhỏ, bg --accent-tag, màu --accent, font-size 10px, font-family --font-mono, radius --radius-tag, padding 2px 6px

**Quick copy button (góc trên phải card):**
```
position:  absolute, top 10px, right 10px
size:      30×30px, border-radius 50%
background: rgba(13,13,13,0.7)
border:    0.5px solid rgba(255,255,255,0.15)
icon:      copy, 13px, màu #fff
opacity:   0 → hover card: 1
```

---

### 4.4 MODAL

**Backdrop:** fixed, inset 0, bg --bg-modal-backdrop, backdrop-filter blur(4px), z-index 1000

**Container:**
```
background:  var(--bg-modal)
radius:      var(--radius-modal)
border:      0.5px solid var(--border-default)
max-width:   580px, width 100%
max-height:  90vh, overflow-y auto
```

**Layout bên trong:**
```
┌─────────────────────────────────┐
│  Ảnh preview (height 220px,     │
│  object-fit cover, rounded top) │
├─────────────────────────────────┤  padding 20px
│  Tiêu đề              [Badge]  │
│                                 │
│  PROMPT (label)                 │
│  ┌─────────────────────────┐    │
│  │  prompt text, scrollable │   │
│  └─────────────────────────┘    │
│                                 │
│  [ ■ Copy Prompt ]   [ Đóng ]   │
└─────────────────────────────────┘
```

| Phần tử       | Style                                                                 |
|--------------|-----------------------------------------------------------------------|
| Tiêu đề      | DM Sans 15px, weight 600, màu --text-primary                         |
| Badge type   | Space Mono 11px, bg --accent-bg, màu --accent, border --accent-border, radius --radius-tag, padding 3px 8px |
| Label "PROMPT"| Space Mono 11px, uppercase, letter-spacing 0.5px, màu --text-muted   |
| Prompt box   | bg --bg-prompt-box, border 0.5px --border-subtle, radius 10px, padding 14px, font Space Mono 12.5px, màu rgba(240,237,230,0.75), line-height 1.65, max-height 160px, overflow-y auto |
| Nút Copy     | flex 1, padding 11px, bg --accent, màu #0d0d0d, radius --radius-btn, font 13px/600, icon copy bên trái |
| Nút Đóng     | padding 11px 16px, bg rgba(255,255,255,0.05), border 0.5px --border-default, radius --radius-btn, màu --text-secondary |

---

### 4.5 TOAST

```
position:    fixed, bottom 24px, left 50%, translateX(-50%)
background:  var(--accent)
color:       #0d0d0d
font:        DM Sans 13px, weight 600
padding:     10px 22px
radius:      var(--radius-pill)
z-index:     2000
transition:  opacity + translateY, 0.25s
```

Ẩn mặc định, class `.show` → opacity 1, translateY(0). Hiển thị 2 giây sau khi copy.

---

## 5. HIỆU ỨNG & TRANSITION

| Phần tử              | Hiệu ứng                              |
|----------------------|----------------------------------------|
| Card hover           | scale(1.01), transition 0.2s           |
| Overlay              | opacity 0→1, transition 0.2s           |
| Quick copy button    | opacity 0→1, transition 0.2s           |
| Tab hover/active     | all 0.15s ease                         |
| Nút Copy click       | scale(0.98) active state               |
| Nút Copy hover       | opacity 0.88                           |
| Toast                | translateY(12px→0) + opacity, 0.25s    |
| Modal mở             | fade in backdrop + scale modal nhẹ     |
| Search focus         | border-color transition 0.15s          |

---

## 6. CHECKLIST

- [ ] Background toàn trang: `#0d0d0d`
- [ ] Font chính: DM Sans
- [ ] Font cho prompt, tag, badge: Space Mono
- [ ] Accent color: `#c8f05a` cho CTA, active tab, tags, toast
- [ ] Masonry layout bằng CSS `columns`
- [ ] Card có hover overlay gradient + title + tags
- [ ] Quick copy trên card (góc phải, tròn)
- [ ] Modal: ảnh trên, prompt box scrollable dưới, 2 nút action
- [ ] Toast pill ở bottom center khi copy
- [ ] Tab filter dạng pill, scroll ngang mobile
- [ ] Responsive: 4→3→2 cột theo breakpoint
- [ ] Không có background trắng/sáng ở bất kỳ đâu
- [ ] Tất cả ảnh có `loading="lazy"`
