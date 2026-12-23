# Claudy

一套为中文个人博客写的 Hexo 主题。暖纸底色、墨色文字、陶土色小方点、衬线标题，以及细线分隔的安静排版。

Claudy 复用 Claude 公开品牌参考里的**色板与衬线排版方向**，但不使用 Claude 的火花标志、字标、商标文案或 Anthropic 专有字体。主题标记是 `Claudy` 衬线字标加一个陶土小方点。

## 环境

- Hexo 8.x
- `hexo-renderer-ejs`
- 不需要安装任何前端依赖，也没有前端构建步骤
- 图片尺寸解析是主题内的纯 JS 实现，不依赖 `image-size` 等第三方包

## 启用

在站点根目录的 `_config.yml` 中把主题切换为 `claudy`：

```yaml
theme: claudy
```

站点个性化配置放在根目录的 `_config.claudy.yml`，它会覆盖 `themes/claudy/_config.yml` 的默认值。

```yaml
brand:
  title: "Claudy"

menu:
  - { key: "home", label: "首页", url: "/" }
  - { key: "archive", label: "归档", url: "/archives/" }
  - { key: "categories", label: "分类", url: "/categories/" }
  - { key: "tags", label: "标签", url: "/tags/" }
  - { key: "about", label: "关于", url: "/about/" }

home:
  title: "慢慢把自己搁浅在无法拼凑的昨天"
  title_highlight: "搁浅"   # 标题中第一处匹配词染成陶土色；留空则不高亮

post:
  toc: true
  prev_next: true
  image_inset: auto   # auto | always | off
  gallery: true

about:
  name: "Author"
  avatar: "/img/avatar.jpg"

socials:
  - { name: "GitHub", icon: "github", url: "https://github.com/..." }
  - { name: "Bilibili", icon: "bilibili", url: "https://space.bilibili.com/..." }
  - { name: "Email", icon: "mail", url: "mailto:..." }
```

## 页面结构

- 首页是单栏：大标题 → 通栏暖黄头条 → 日期 + 标题的文章列表 → 分页。
- 首页大标题在最新文章有 `banner_img` 时，使用该图作为背景：图片铺满整个视口宽度，用 `object-fit: cover` 裁剪到标题区的原有高度，左右无留白；大标题保持原来的 1000px 容器位置和垂直间距。没有头图时保持暖纸色。
- 首页头条区域使用通栏暖黄背景，内容仍对齐 1000px 主栏；浅色模式 `#F3E8D4`，暗色模式 `#3A3429`，不加圆角。头条上下不再有分隔线。
- 首页文章行在鼠标悬停或键盘聚焦时，有头图的整行会展开成头图；没有头图的也会拉高，在暖黄底上显示最多两行文章开头摘要。两种情况标题都会沉到底部。归档、分类、标签页复用同一套文章行。
- 文章页顶部是 720px 头图；标题、发布日期、阅读时长/字数叠在头图底部。
- 文章正文是 720px 阅读栏；宽屏右侧有 180px 的细线目录，中间留 48px 空隙，窄屏折叠成 `<details>`。
- 文章页正文区域有一层极淡的竖向纸纹，只在正文页出现。
- 归档、分类、标签页使用与首页相同的文章行和 hover 预览，只是按年份分组，保留年份栏和细线分隔。
- 页脚是版权 + 可选手写签名 + 带小图标的文字社交链接；签名通过 `footer.signature` 配置图片路径，`footer.copyright: false` 可隐藏版权文字、只保留签名。
- 搜索是原生 `<dialog>` 浮层，保留必要的表面，不做内容卡片。
- 按钮、图标按钮、搜索浮层、代码块、复制按钮、回到顶部等所有控件均为直角；hover/focus 外圈阴影也跟随直角。品牌方点与当前导航右下角的小方点也是直角；列表圆点、空状态圆点和关于页头像保留圆形。

## 首页交互

- 悬停整行时，标题下方的陶土色强调线从左侧长到右侧，约 450ms。
- 首页头条、归档列表、分类、标签、文章标签、上一篇/下一篇、页脚/关于页社交链接等所有 hover 陶土下划线，统一从左向右展开。
- 同一行在两个细线之间平滑展开为 280px 高的头图，图片铺满整行，没有额外卡片、圆角或阴影；标题下沉到头图底部，日期出现在标题右侧，箭头移到右下角。收起时全部反向过渡。
- 没有 `banner_img` 的文章同样拉高到 280px，暖黄底上显示正文开头的纯文本摘要，最多 2 行，超出部分省略；标题、日期和箭头沉到底部，和头图文章的处理一致。
- 预览图使用 `data-src` 懒加载，第一次悬停或聚焦时才请求，避免首屏加载多张大图。图片载入前先显示暖黄底板和深色渐变，载入后淡入；失败时保持这个加载态。
- 鼠标移入展开区域不会收起；移出整行后收回。Apple Pencil 在 iPadOS 上通过 `pointerType === 'pen'` 走同一套指针状态。
- 键盘 `Tab` 聚焦标题时同样展开。
- 鼠标或 Apple Pencil 悬停会展开；手指点按不会触发。窄于 769px 的窗口不启用展开，标题仍然直接进入文章。
- 支持 Cross-document View Transitions 的浏览器中，从首页点击标题进入文章时，头图或暖黄块会连同标题、日期一起平滑过渡成文章页头图，摘要单独淡出；不支持时自动退回普通跳转。
- 系统开启“减少动态效果”时，目录滚动仍会退化；首页 hover 微交互、陶土下划线展开、目录指示线滑动和文章共享头图过渡保留动画，共享头图约 `0.55s`。

主题生成：

| 路由 | 说明 |
| --- | --- |
| `/archives/` | 归档页，按年份分组 |
| `/categories/` | 分类索引 |
| `/categories/:category/` | 单个分类的文章列表 |
| `/tags/` | 标签索引 |
| `/tags/:tag/` | 标签文章列表，由 `hexo-generator-tag` 提供 |
| `/404.html` | 404 页 |
| `/search.json` | 本地搜索索引 |

## 文章头图

- 使用文章的 `banner_img` 作为头图，宽度与正文一致：`720px`。
- 桌面 `16:9`，移动端 `4:3`，`object-fit: cover`，直角无圆角。
- 标题叠在头图底部左侧，发布日期以小字放在标题右侧。
- 右下角显示阅读时长和总字数：时钟 icon + 数字、文档 icon + 数字，不显示“分钟 / 字”等文字；单位和说明放在 `title` 与屏幕阅读器文本中。
- 头图载入后会对底部区域做亮度采样：
  - 偏暗图片：象牙白文字 + 深色渐变。
  - 偏亮图片：墨色文字 + 浅色渐变。
- 没有 `banner_img` 的文章使用暖纸色文字头图，标题使用墨色，版式保持一致。
- 头图只用于文章页；最新文章的 `banner_img` 同时作为首页大标题背景和 OG 分享图。

## 正文背景纹理

- 文章页主阅读区域叠一层极淡的竖向细纹，间距 10px，浅色/深色分别使用低透明度线条。
- 只在文章页出现，首页、列表页、页头、页脚保持纯暖纸。
- 纹理不进入代码块、图片、头图等有实底色的区域；打印时关闭。

## 图片排版

### 连续多图

连续、图片独占段落、中间没有文字的图片会自动合并成一个图库：

- 桌面端每行 2–3 张，移动端每行最多 2 张
- 每行按原始比例铺满整栏宽度，两侧不留空隙
- 每行图片等高，宽度按原始比例分配
- 保留原始比例，不裁剪，不做统一缩略图
- 图片间距 10px，图片直角无圆角

点击任意图片仍打开灯箱。

### 单图

- 竖图 / 方图默认显示为居中的窄幅图片（宽度约 56%，最大 420px），直角无圆角。
- 横图保持通栏，直角无圆角。
- 如果单图前后都是正文，并且**后面紧跟的段落足够长**，会自动向右浮动，让正文绕排；否则保持居中窄幅，避免出现大片空白。
- 移动端一律取消浮动。
- 可通过配置控制：

```yaml
post:
  image_inset: auto   # 推荐：有足够正文时竖图浮动
  # image_inset: always  # 所有单图都尝试浮动
  # image_inset: off     # 所有单图都不浮动
```

### 图注

- 正文图片默认不显示图注。
- 鼠标或 Apple Pencil 悬停在图片上时，图片轻微上浮放大并出现底部阴影，同时图片底部出现从下往上的黑色渐晕，并显示图片的 `alt`；没有 `alt` 时使用 `title`。
- 图注最多两行，超出省略，不拦截点击，点图片仍然打开灯箱。
- 单图图注宽度与图片实际显示宽度一致；图库中每张图单独显示自己的图注。
- 桌面端没有指针悬停时图注保持隐藏；移动端和小屏触控设备默认常显图注。

### 实现说明

- 主题在构建时读取本地图片头部（JPEG / PNG / GIF / WebP）得到宽高，并处理 JPEG 的 EXIF 旋转方向，避免手机竖拍照片被当成横图；写入 `width` / `height`，减少图片加载后的布局跳动。
- 外链图片或无法读取尺寸的图片会回退到浏览器加载后的 `naturalWidth` / `naturalHeight` 判断。
- 图库只在 HTML 后处理阶段包裹图片，不改变 Markdown 写法；行高和每行宽度由轻量 JS 按图片比例计算。

## 文章 Front Matter

```yaml
---
title: 文章标题
date: 2026-10-10 00:38:54
tags:
  - shanghai
categories:
  - diary
banner_img: banner.jpeg   # 文章头图，最新文章会同时用作首页大标题背景与 OG 分享图
---
```

- `banner_img` 会作为文章头图；最新文章还会把它用作首页大标题背景和 OG 社交分享图。无 `banner_img` 时使用暖纸色文字头图。
- 正文图片保持 Markdown 相对路径即可；主题会自动加 `loading="lazy"`、`decoding="async"` 和尺寸属性。
- 表格会自动包一层可横向滚动的容器。

## 目录导航

- 正文中的 h1–hN 标题（N 由 `post.toc_depth` 控制，默认 3）都会自动生成目录项，包括只用 `#` 作为章节标题的文章。
- 点击右侧目录或窄屏 `<details>` 目录中的章节链接时，页面平滑滚动到对应标题，不会瞬间跳转。
- 滚动位置会按 sticky header 高度和标题的 `scroll-margin-top` 留出安全距离。
- 落点标题会短暂显示一圈很淡的陶土色轮廓，约 1 秒后淡出，帮助确认位置。
- 滚动过程中目录的 active 状态继续更新。
- 目录 active 的陶土强调线会平滑滑动到当前章节；桌面固定目录和窄屏展开的 `<details>` 目录都支持。
- `prefers-reduced-motion` 下改为瞬时跳转。

## 搜索

- 主题自带搜索索引生成器，不需要 `hexo-generator-search`。
- 打开搜索框时才加载 `/search.json`。
- 支持 `Ctrl/Cmd + K`、`/`、`Esc`、上下键和 `Enter`。
- 中文采用子串匹配，英文不区分大小写；标题、标签、分类和正文都会参与排序。
- 搜索结果只显示标题和摘要，不显示分类、标签、数量等次级信息。

## 字体

字体全部自托管：

- `Source Serif 4`（Latin，可变字重）：标题与正文衬线
- `Claudy Serif SC`（中文，Noto Serif SC 可变字重子集）：标题、正文与关于页标签
- `Inter`（Latin，可变字重）：UI、导航、元信息
- `JetBrains Mono`（Latin，可变字重）：代码块与行内代码中的拉丁字符

`Claudy Serif SC` 覆盖 3500 常用汉字、当前站内全部汉字和常用标点，不再依赖 iPad 是否安装宋体；中文 UI 仍按设计使用 `PingFang SC → Microsoft YaHei → Noto Sans CJK SC` 无衬线字体。字体为 Noto Serif SC 子集（SIL Open Font License 1.1），许可文件在 `source/fonts/`；常用字表来源见 `tools/data/README.md`。

新增大量生僻字后，可重新生成子集：

```bash
npx hexo generate
python themes/claudy/tools/build-cjk-font.py
```

脚本需要 `fonttools`、`brotli`，以及本机可用的 `NotoSerifSC-VF.ttf`；默认读取 Windows 字体目录，也可用 `--font` 指定路径。

## 明暗模式

- 默认 `scheme: auto`，首次访问跟随系统。
- 右上角按钮手动切换后写入 `localStorage`。
- 无 JavaScript 时仍会通过 `prefers-color-scheme` 使用对应配色。
- 颜色都定义在 `source/css/main.css` 的 CSS 变量里。

## 文件结构

```text
themes/claudy/
  _config.yml
  layout/
    layout.ejs, index.ejs, post.ejs, page.ejs, about.ejs,
    archive.ejs, categories.ejs, category.ejs, tags.ejs, tag.ejs, 404.ejs
    _partials/
  scripts/
    helpers/index.js
    lib/image-size.js
    generators/pages.js
    generators/search.js
    filters/post.js
  source/
    css/main.css
    js/main.js
    fonts/
    img/favicon.svg
  languages/
    zh-CN.yml, en.yml
```

## 说明

- 评论系统默认不渲染。当前站点评论是关闭的；以后要接 Giscus/Waline，可以在 `post.ejs` 的文章底部加一个容器并补对应脚本。
- 主题没有引入 npm 依赖，因此不需要改 `package-lock.json`。
- 想回退 Fluid：把 `_config.yml` 的 `theme` 改回 `fluid`，然后 `hexo clean && hexo generate`。

---

色板与衬线气质参考了公开的 Claude 品牌资料；本项目与 Anthropic 没有关联，也不包含其 logo、字标或专有字体文件。
