# Claudy Design Notes

## 1. Concept

Claudy 像一本安静的个人刊物：暖象牙纸、近黑墨字、陶土橙小方点、衬线标题。它借用 Claude 品牌参考里的温暖中性色、单一强调色和衬线气质，但重新设计成适合中文长文的博客。

这一版刻意去掉了内容卡片：不用背景块、圆角内容盒和阴影，只用发丝线、留白和字号层级。卡片只保留在真正需要边界的浮层里：搜索、移动端抽屉、图片灯箱。

品牌标记：`Claudy` 衬线字标 + 陶土小方点。favicon 是陶土色圆角方块里的象牙白 `C`。不使用 Claude 的火花、字标或 Anthropic 专有字体。

## 2. Color

### Light

| Token | Value | Role |
| --- | --- | --- |
| `--paper` | `#FAF9F5` | 页面底色 |
| `--paper-deep` | `#F5F4ED` | 移动抽屉 |
| `--surface` | `#F0EEE6` | 行内代码、引用底色 |
| `--panel` | `#FFFFFF` | 搜索浮层 |
| `--ink` | `#141413` | 标题、正文、主按钮 |
| `--text-2` | `#5E5D59` | 次级正文 |
| `--text-3` / `--faint` | `#66655E` | 元信息（为 AA 对比度加深） |
| `--line` | `#D1CFC5` | 章节级分隔线 |
| `--line-soft` | `#DEDCD1` | 行级分隔线 |
| `--line-strong` | `#B0AEA5` | 分隔点、hover |
| `--clay` | `#D97757` | 品牌/导航方点、进度、链接下划线、焦点环 |
| `--clay-deep` | `#C6613F` | 陶土 hover |
| `--clay-focus` | `#C46849` | focus-visible |

### Dark

| Token | Value |
| --- | --- |
| `--paper` | `#262624` |
| `--paper-deep` | `#1F1E1D` |
| `--surface` | `#30302E` |
| `--panel` | `#30302E` |
| `--ink` | `#FAF9F5` |
| `--text-2` | `#B0AEA5` |
| `--text-3` / `--faint` | `#A6A49C` |
| `--line` | `#4A4945` |
| `--line-soft` | `#3D3D3A` |
| 强调色 | `#D97757` 保持不变 |

规则：

- 陶土色只做小面积：圆点、当前导航、链接下划线、阅读进度、焦点环、404 数字。
- 正文链接保持墨色，靠陶土下划线表达强调。
- 内容区域不使用有填充色的卡片；用 1px 分隔线和留白建立层级。
- 主按钮只出现在 404 等必要位置，墨色填充、象牙白字。
- 所有控件、图标按钮、浮层、代码块、复制按钮、滚动条滑块和 hover/focus 外圈阴影一律直角；`--radius*` 变量为 0。品牌点与当前导航右下角指示点为小方点；列表圆点、空状态圆点和关于页头像保留圆形。

## 3. Typography

| Role | Font | Size | Weight | Line height |
| --- | --- | --- | --- | --- |
| Hero | Source Serif 4 | `clamp(42px, 6.2vw, 76px)` | 500 | 1.1 |
| Lead title | Source Serif 4 | `clamp(32px, 4.4vw, 52px)` | 500 | 1.16 |
| Post title | Source Serif 4 | `clamp(34px, 4.7vw, 54px)` | 500 | 1.18 |
| Page title | Source Serif 4 | `clamp(38px, 5vw, 56px)` | 500 | 1.14 |
| Article h2 | Source Serif 4 | `clamp(26px, 3vw, 32px)` | 600 | 1.38 |
| Article body | Source Serif 4 + Claudy Serif SC | 17.5px | 400 | 1.9 |
| List title | Source Serif 4 | 21px desktop / 18px mobile | 500 | 1.45 |
| UI | Inter + CJK sans | 12–14px | 400/500 | 1.5 |
| Code | JetBrains Mono | 13.5px | 400 | 1.65 |

- Latin fonts are self-hosted variable WOFF2. Chinese uses the self-hosted `Claudy Serif SC` subset (Noto Serif SC, 3500 common chars + current site characters), with the system Songti / Noto Serif CJK stack only as fallback for rare missing glyphs. UI labels use CJK sans by design.
- 行内代码中的中文回退到 `Claudy Serif SC`，拉丁代码保留 `JetBrains Mono`；关于页的标签整枚使用衬线字体栈。代码块仍为 `JetBrains Mono`。
- Headings use `text-wrap: balance`; paragraphs use `text-wrap: pretty`.
- Article measure is 760px, about 68ch.
- 标题字重 500，文章内 h2/h3 600，不用 700。

## 4. Layout

- Global column: 1000px. Article column: 720px. About/page prose: 720px.
- Header: 72px desktop / 64px mobile, solid paper, one bottom hairline, no blur. The `Claudy` wordmark is followed by a square clay dot; the active nav item gets a 4px square clay dot aligned to the lower-right of its label text.
- Home: full-bleed masthead (latest post `banner_img` cover-cropped to the title height when present) → full-bleed warm lead band → article list → pagination. No sidebar, no card grid.
- Article: 720px hero (16:9 desktop / 4:3 mobile) → title/date/reading stats overlay → prose → tags → previous/next. Fixed 180px TOC at ≥1280px with a 48px gap from the article; inline `<details>` below that.
- Article page main area has an extremely faint 1px vertical stripe pattern, spaced 10px; it is not used on home, index pages, header or footer.
- Index pages: year-grouped hairline lists that reuse the home preview rows; no cards.
- Footer: copyright text (set `footer.copyright: false` to show only the signature) + optional handwritten signature (`footer.signature`) + icon + text social links.
- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.

## 5. Components

- **Post row**: date column + title + arrow, bottom hairline, no background or radius. Hover: clay underline grows left-to-right.
- **Hover underlines**: all clay text underlines (lead title, lead/archive rows, categories, tags, post tags, previous/next titles, social links, search recent items) use a left-to-right `scaleX` reveal instead of instant `text-decoration`.
- **Home hero**: Source Serif 4 masthead. When the latest post has `banner_img`, the image spans the full viewport width and is cover-cropped to the title block's existing height (no side margins) behind the title; the title stays in the 1000px container at its original vertical padding and turns ivory over a left-to-right dark scrim. No image keeps the paper background and ink title. `home.title_highlight` colors the first matching word in the title with `--clay-deep` on paper and `--clay` over the image; leave it empty for a plain title. A blinking clay square period follows the title.
- **Home preview row**: the whole row is the hover target. A 1.5px clay rule grows left-to-right under the title while the row expands from 61px to 280px between its hairlines. With `banner_img`, the row becomes a full-bleed image hero. Without an image, the row expands over the warm `#F3E8D4` panel and shows the opening of the article as a plain-text excerpt clamped to two lines. In both cases the title sinks to the bottom-left, the date appears to its right, and the arrow moves to the bottom-right. No card, radius, border or shadow is added. Images load on first hover/focus. Mouse and Apple Pencil hover (`pointerType: mouse | pen`) open it; finger taps and windows narrower than 769px skip the expansion. The underline and row reveal keep their motion under `prefers-reduced-motion`. Archive, category and tag lists reuse the same row inside their year groups.
- **Shared hero transition**: supported browsers morph the row stage (media or warm panel plus title/date) into the post hero across the navigation via `view-transition-name: post-hero`; the excerpt stays outside the stage and fades with the root. The shared hero keeps a ~0.55s transition even under `prefers-reduced-motion`; other page-level motion and scrolling still respect it. Other browsers fall back to a normal page load.
- **Lead story**: date + large serif title on a full-bleed warm band (`#F3E8D4` light / `#3A3429` dark), no top or bottom hairline when it follows the hero. No card, radius, shadow, excerpt, category or reading stats.
- **Section head**: one serif label + full-width hairline.
- **Pagination**: centered numbers and arrows; current page underlined in clay. No boxed buttons.
- **Tags and socials**: plain text links separated by a middot; social links include 13–15px icons. No pills.
- **Post hero**: `banner_img` in a 720px 16:9 (desktop) / 4:3 (mobile) cover frame, square corners. Title sits over the lower-left of the image, date to its right; clock and document icons + numbers sit at the lower-right with no text labels. Text tone is sampled from the image (ivory on dark, ink on light) with a matching gradient scrim. Posts without `banner_img` use a paper-toned text hero.
- **Article texture**: a 1px vertical stripe every 10px over the article main area, at 1.8% ink in light mode and 1.6% ivory in dark mode. No texture on home/index pages or header/footer.
- **TOC**: 1px left rule, active item gets a clay 2px indicator that slides smoothly between entries as the active heading changes (fixed sidebar and opened inline `<details>`). One-word label “目录”. Clicking an entry smooth-scrolls with header offset and flashes a faint clay outline around the target heading.
- **Post navigation**: two flat arrows + titles; no cards.
- **Search**: native `<dialog>`, white/dark panel, square corners, hairline, very soft square shadow. Results are hairline rows, not cards.
- **Mobile drawer**: full-height paper panel, hairline-separated nav, icon + text socials.
- **Code**: cream/dark surface with square corners, language + copy toolbar; no heavy border.
- **Blockquote**: left 2px clay rule only, no filled rounded block.
- **Images**: see section 6.

## 6. Image layout

### Consecutive images

Consecutive image-only paragraphs are grouped at build time:

- 2 images: 2 columns
- 3 images: 3 columns on desktop
- 4 images: 2 columns
- 5+ images: 3 columns on desktop
- Mobile: 2 columns

Images are placed into justified rows: every row fills the full content width with no side gaps, every image in a row shares the same height while widths follow their original aspect ratios. Images are not cropped. Gaps are 10px, square corners, no borders or card background. Click opens the lightbox.

### Captions

Article images are square-cornered and show no caption by default on desktop. On mouse or Apple Pencil hover, the image lifts slightly, scales up with a bottom shadow, and a black gradient rises from the bottom edge while the image's `alt` (falling back to `title`) appears in ivory at the lower-left, clamped to two lines. Single-image captions match the displayed image width, including centered portrait/square frames and inset floats; each gallery image has its own caption inside its justified item. The overlay ignores pointer events so the lightbox click still works. On mobile and touch devices, captions are shown by default.

### Single images

- Portrait/square: centered, 56% width, max 420px, square corners.
- Landscape: full column width, square corners.
- If a single image sits between paragraphs and the following paragraph is long enough (≥80 characters), portrait/square images may float right at 38% width so text wraps. This conservative threshold avoids large blank areas when the surrounding text is short.
- Mobile: no float.
- `post.image_inset`: `auto | always | off`.

### Dimensions

The theme reads local image headers (JPEG / PNG / GIF / WebP) at build time, accounts for JPEG EXIF rotation, and writes `width`/`height` attributes, preventing layout shift. Unknown or remote images fall back to browser `naturalWidth` / `naturalHeight`.

## 7. Do / Don't

Do:

- Use warm paper and near-black ink.
- Use hairlines and whitespace instead of cards.
- Keep only date and title in list metadata.
- Use serif for voice, sans for tools.
- Reserve clay for small accents.

Don't:

- Don't add card backgrounds, rounded content boxes or shadows to editorial content.
- Don't repeat intros, excerpts, counts, reading time or word counts.
- Don't use pure white pages with cool grey text.
- Don't use the Claude spark, wordmark, Anthropic fonts or Anthropic copy.
- Don't crop gallery photos to a uniform ratio.
- Don't round image or hero corners.

## 8. Accessibility

- Lighthouse accessibility, best practices and SEO are 100 in light and dark mode on home and post pages.
- Visible focus rings use `#C46849`.
- Native `<dialog>` for search, mobile navigation and image lightbox.
- Skip link, landmarks, `aria-current`, labeled controls, reduced-motion support.
- Small text uses colors adjusted from the brand's tertiary palette to meet AA contrast.
