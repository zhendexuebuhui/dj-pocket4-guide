---
name: "Pocket 随身拍摄指南 Design System"
version: "0.2.0"
spec: "https://stitch.google.com/docs/design-md/specification"
description: "Cinema field-monitor aesthetic for DJI Osmo Pocket 4 / 4P creators, unifying Web/PWA and WeChat Mini Program across Dark Monitor and Outdoor Daylight themes."
defaultTheme: "dark"
platforms:
  - "web-pwa"
  - "wechat-miniprogram"

colors:
  brand:
    rec: "#FF6A2B"
    ink: "#0A0B0E"
  dark:
    canvas: "#0A0B0E"
    surface: "#12151C"
    elevated: "#181C26"
    border-subtle: "rgba(255, 255, 255, 0.08)"
    border-strong: "rgba(255, 255, 255, 0.16)"
    text-primary: "#F3F5F8"
    text-secondary: "#98A2B3"
    text-muted: "#667085"
    accent-rec: "#FF6A2B"
    rec-label: "#FF6A2B"
    accent-wide: "#22D3EE"
    accent-tele: "#A78BFA"
    accent-success: "#10B981"
    accent-warm: "#F59E0B"
  daylight:
    canvas: "#F5F4EF"
    surface: "#FFFFFF"
    elevated: "#ECEAE2"
    border-subtle: "#DCD9CE"
    border-strong: "#BDB9AC"
    text-primary: "#11141B"
    text-secondary: "#3E4554"
    text-muted: "#636B7B"
    accent-rec: "#FF6A2B"
    rec-label: "#AC3700"
    accent-wide: "#006776"
    accent-tele: "#6D28D9"
    accent-success: "#006A49"
    accent-warm: "#844500"
  tints:
    rec-soft: "rgba(255, 106, 43, 0.10)"
    rec-border: "rgba(255, 106, 43, 0.35)"
    wide-soft: "rgba(34, 211, 238, 0.08)"
    tele-soft: "rgba(167, 139, 250, 0.08)"
    success-soft: "rgba(16, 185, 129, 0.10)"
    success-border: "rgba(16, 185, 129, 0.30)"
    warm-soft: "rgba(245, 158, 11, 0.08)"
    warm-border: "rgba(245, 158, 11, 0.30)"

typography:
  font-sans: "\"PingFang SC\", \"Hiragino Sans GB\", \"Noto Sans SC\", \"Microsoft YaHei\", system-ui, sans-serif"
  font-mono: "\"SFMono-Regular\", Consolas, \"Liberation Mono\", monospace"
  scale:
    display-telemetry:
      fontFamily: "{typography.font-mono}"
      fontSize: "40px"
      fontWeight: 900
      lineHeight: "1.1"
      letterSpacing: "-0.02em"
    page-title:
      fontFamily: "{typography.font-sans}"
      fontSize: "24px"
      fontWeight: 700
      lineHeight: "1.3"
    card-title:
      fontFamily: "{typography.font-sans}"
      fontSize: "18px"
      fontWeight: 700
      lineHeight: "1.35"
    section-title:
      fontFamily: "{typography.font-sans}"
      fontSize: "16px"
      fontWeight: 700
      lineHeight: "1.4"
    body:
      fontFamily: "{typography.font-sans}"
      fontSize: "14px"
      fontWeight: 400
      lineHeight: "1.65"
    control:
      fontFamily: "{typography.font-sans}"
      fontSize: "14px"
      fontWeight: 600
      lineHeight: "1.2"
    caption:
      fontFamily: "{typography.font-sans}"
      fontSize: "12px"
      fontWeight: 500
      lineHeight: "1.4"
    badge:
      fontFamily: "{typography.font-mono}"
      fontSize: "11px"
      fontWeight: 700
      lineHeight: "1.2"

spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  touch-min: "40px"
  touch-comfort: "44px"
  header-height: "64px"
  container-max: "1024px"

rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  full: "9999px"

elevation:
  rec-glow: "0 0 10px rgba(255, 106, 43, 0.50)"
  bottom-nav: "0 10px 32px rgba(0, 0, 0, 0.18)"
  glass-blur: "blur(22px) saturate(135%)"

motion:
  control-transition: "160ms ease"
  scene-transition: "460ms cubic-bezier(0.2, 0.7, 0.2, 1)"
  reduced-motion: "respect-system"

icons:
  style: "lucide-outline"
  strokeWidth: 2
  sizes:
    sm: "14px"
    md: "18px"
    nav: "16px"
  tabBar:
    cards: "Clapperboard"
    learn: "BookOpen"
    tools: "SlidersHorizontal"
---

# Pocket 随身拍摄指南 Design System

## Overview

**Pocket 随身拍摄指南（`dj-pocket4-guide`）** 采用**专业摄影监视器与随身速查仪表盘（Field Monitor & Pocket Telemetry）**视觉语言，服务于 DJI Osmo Pocket 4 / 4P 创作者在暗夜实拍与户外强光两种极端环境下快速读取运镜、参数与工具结果。

核心视觉原则：
- **跨端唯一真实来源**：Web / PWA（[src/index.css](file:///D:/dj-pocket4-guide/src/index.css)）与微信小程序（`miniprogram/`）必须严格共用同一套语义色板、圆角体系、排版层级与图标造型。
- **高对比度与零装饰噪音**：界面以沉稳中性画布承载信息，仅在关键控制态、镜头光学色和现场警示处使用饱和强调色。
- **功能语义优先**：每一种强调色都有固定且唯一的领域含义，绝不混用。

---

## Colors

所有颜色通过语义化 CSS Custom Properties（Web）及镜像主题映射表（小程序 `miniprogram/src/theme.ts`）驱动，严禁硬编码单主题色值。

### 色彩语义规范（不可互换）

| 语义角色 | CSS Token | 暗夜监看 (`dark`) | 户外强光 (`daylight`) | 规范用途 |
| :--- | :--- | :--- | :--- | :--- |
| **主品牌 / 激活态（REC 录像橙）** | `--accent-rec` | `#FF6A2B` | `#FF6A2B` | 全局主行动按钮、顶栏 `4/4P` 与 `倍/mm` 选中态、底部导航激活态、「演练轨迹」按钮、品牌 REC 发光圆点。实心橙底上**必须搭配深墨黑文字 `#0A0B0E` (`--color-ink`)**。 |
| **品牌橙文字（高对比）** | `--rec-label` | `#FF6A2B` | `#AC3700` | 浅底/透明底上的橙色文字与大号数字（如 `ND64`、步骤阶段标签 `起幅/运镜`、帧率/光线选中文字）。强光模式下自动加深至 `#AC3700` 以满足 WCAG AA 对比度。 |
| **广角光学色（1× / 20mm / 40mm）** | `--accent-cyan` (`wide`) | `#22D3EE` | `#006776` | **仅用于表示广角主摄与无损裁切镜头语义**（卡片焦段标签、ND 速算广角按钮激活态、3D 视锥体广角光束、互动实验角标）。**严禁将其用作全局品牌选中色或 TabBar 主选中色。** |
| **中焦光学色（3× / 60mm）** | `--accent-tele` (`tele`) | `#A78BFA` | `#6D28D9` | **仅用于表示 Pocket 4P 光学中焦镜头语义**（卡片中焦标签、ND 速算中焦激活态、3D 视锥体中焦光束、菜单路径高亮）。 |
| **AI 剪辑 / 完成态** | `--accent-emerald` (`success`) | `#10B981` | `#006A49` | AI 剪辑角色胶囊、AI 剪辑建议卡片、章节「已学」状态、8 格学习进度条完成段、开机检查进度。 |
| **收藏 / 现场避坑警示** | `--accent-amber` (`warm`) | `#F59E0B` | `#844500` | 收藏星标激活态、收藏夹开关激活态、「现场避坑提醒」卡片、慢动作硬件限制告警、现场口诀高亮。 |
| **画布 / 卡片 / 抬升层** | `--bg-canvas` / `--bg-surface` / `--bg-elevated` | `#0A0B0E` / `#12151C` / `#181C26` | `#F5F4EF` / `#FFFFFF` / `#ECEAE2` | 三层清晰面层级：画布承托页面、Surface 承托卡片与输入框、Elevated 承托标签与分段器选中底。 |
| **边框与文字阶梯** | `--border-subtle` / `--border-strong` / `--text-primary` / `--text-secondary` / `--text-muted` | 见 YAML 令牌 | 见 YAML 令牌 | 卡片常规描边用 `border-subtle`，可交互按钮与控件外框用 `border-strong`。 |

---

## Typography

- **中英文正文**：使用系统无衬线字体栈 `{typography.font-sans}`（优先 `PingFang SC`、`Hiragino Sans GB`、`Noto Sans SC`、`Microsoft YaHei`），确保移动端清晰锐利、零外部字体包体积。
- **参数与遥测数字（`.font-mono-tech`）**：所有焦段（`1×`、`3×`、`20mm`、`60mm`）、快门（`1/50s`）、帧率（`4K 25fps`）、ND 档位（`ND64`）、时间轴读数（`0.0 / 10s`）、计数（`43 张`）必须使用等宽字体 `{typography.font-mono}` 并开启 `font-variant-numeric: tabular-nums`，避免动画播放或切换参数时数字抖动。
- **层级规范**：
  - 页面主标题：`24px` / `700`；
  - 卡片标题：`18px` / `700`；
  - 正文与操作指引：`14px` / `400` / 行高 `1.65`；
  - 控件与胶囊按钮：`14px` / `600`；
  - 徽章与技术参数：`11px–12px` / `700` / 等宽。

---

## Layout & Spacing

- **移动端优先与窄屏防溢出**：所有页面在 `320px` 窄屏下必须保持零横向溢出；顶部控制栏在 `320px–1024px` 宽度内始终单行显示，不折行。
- **安全区域与触控热区**：
  - 所有可交互按钮最小热区不低于 `40px`（`{spacing.touch-min}`），主要操作按钮与星标保持 `44px`（`{spacing.touch-comfort}`）；
  - 底部内容区必须为底部导航栏及设备安全区（`env(safe-area-inset-bottom)`）预留充足留白。
- **栅格与间距节奏**：
  - 页面左右内边距 `14px–16px`，卡片间距 `12px–16px`，卡片内边距 `16px`；
  - Web 卡片列表响应式采用 `1 / 2 / 3` 列网格，小程序采用单列全宽卡片流并限制最大内容宽度 `660px`。

---

## Elevation & Depth

- 本设计系统以**低噪音平面层次 + 细描边**为主，克制使用投影：
  - 页面与卡片通过 `canvas → surface → elevated` 三级底色与 `1px` 细边框区分层次，而非重阴影；
  - 仅以下两处使用明确投影与毛玻璃效果：
    1. 品牌 REC 圆点发光 `{elevation.rec-glow}`；
    2. Web 悬浮底部导航栏与吸顶毛玻璃页头 `{elevation.glass-blur}` + `{elevation.bottom-nav}`。

---

## Shapes

| 元素类型 | 圆角令牌 | 规范说明 |
| :--- | :--- | :--- |
| 顶栏 `4/4P` 与 `倍/mm` 切换器、收藏夹按钮、学习状态筛选、Web 悬浮底栏 | `{rounded.full}` (`9999px`) | 全圆角胶囊形态，强化可点按拨片手感。 |
| 拍摄卡、学习章节卡、结果面板、避坑/AI 建议卡片 | `{rounded.lg}` (`16px`) | 统一大圆角卡片容器，内部图片/Canvas 随容器 `overflow: hidden` 裁切。 |
| 搜索框、镜头筛选分段器、ND/延时选项按钮、菜单路径条、对照表 | `{rounded.md}` (`12px`) | 偏工具仪表盘的利落圆角，与胶囊筛选器形成形态区隔。 |
| 难度徽章、AI 角色标签、C1–C4 槽位标签、复选框 | `{rounded.xs}` / `{rounded.sm}` (`6px–8px`) | 紧凑信息标识。 |

### 标志性几何符号：取景器四角框线（`.vf-corners`）

- 3D/2D 机位图监视器与工具箱结果面板（ND 速算器、延时速算器）四角带有 `15px × 2px` 的 `L` 形细角标（监视器内呈低调细线，工具箱结果面板承袭 `--rec-label` 橙色），建立“手持相机取景器”的统一品牌记忆点。

---

## Motion & Micro-interaction

- 所有按钮色值与边框切换使用 `{motion.control-transition}`（`160ms`）；
- 场景切换与视角过渡使用 `{motion.scene-transition}`；
- 尊重系统减少动态效果偏好（`prefers-reduced-motion: reduce`）；
- 3D 机位图动画播放时，小程序端直接在原生 Canvas 帧回调绘制，UI 进度文字节流至最高 `10 Hz`，页面隐藏时必须暂停并取消帧回调。

---

## Components

新增或修改 UI 前，优先复用既有组件并严格遵守以下组件视觉契约：

### 1. 顶部控制栏（AppShell / Shell）
- **保留原有外壳与主题基因**：保留 `64px` 吸顶毛玻璃顶栏、双全圆角 REC 橙胶囊切换器（`[ 4 | 4P ]` 与 `[ 倍 | mm ]`）及悬浮全圆角底栏（`.bottom-nav`），维持全站既有青橙主题与拨片手感。
- **左侧品牌标识**：`8px` REC 发光橙点（`.rec-dot`） + 等宽粗体 `POCKET`（超窄屏可隐藏文字仅留橙点或紧凑显示）。
- **中部双胶囊开关**：`[ 4 | 4P ]` 与 `[ 倍 | mm ]`，均为 `rounded-full` 外框（`bg-surface` + `border-strong` + `2px` 内边距），激活项为 **REC 橙色全圆角实心胶囊（`#FF6A2B` 底 + `#0A0B0E` 黑字）**。移除冗余的 `1×/3× DUAL` 英文小药丸。
- **右侧操作区**：放置「收藏夹」轻量入口（可选，窄屏保持单行不溢出）与主题切换按钮；主题切换按钮透明无底色，**始终展示即将切换到的目标主题**——暗夜模式显示「线性太阳图标 + 强光」，强光模式显示「线性月亮图标 + 暗夜」。禁用彩色系统 Emoji。

### 2. 主导航（Bottom Nav / 小程序 TabBar）
- 三个固定入口及严格对应的 `lucide-react` 线性图标造型：
  1. `快速示例` — `Clapperboard`（场记板）
  2. `系统学习` — `BookOpen`（打开的书）
  3. `现场工具` — `SlidersHorizontal`（横向三线滑块）
- 激活态主色统一为 **REC 橙色**：Web（`.bottom-nav`）与微信小程序（`custom-tab-bar`）双端统一采用单行横向全圆角毛玻璃悬浮胶囊（`h-9` + `p-1`，实测总高 `46px`，图标 `16px`，`320px` 窄屏下三项单行不折行），激活项为实心 REC 橙胶囊 + `#0A0B0E` 图标文字，暗夜/强光双主题实时联动。
- **防遮挡底距**：页面主内容区底部统一预留 `calc(5.75rem + env(safe-area-inset-bottom))`（Web）与 `calc(76px + env(safe-area-inset-bottom))`（小程序一级 Tab 页），悬浮底栏不遮挡正文或交互实验内容。

### 3. 快速示例列表、主推 Hero 卡与精简标签（QuickCardsView / pages/cards）
- **标题行与搜索区**：标题行保持精简，未筛选时不显示装饰性总数（`43 张`），仅在搜索或筛选生效时显示匹配条数（如 `匹配 10 个`）；搜索框 `placeholder` 写出具体拍摄处境（如 `搜「夜景」「情侣」「防抖」「1/12s」`）。桌面端（`md+`）直出搜索框 + 无外框底线镜头筛选（`全部 / 1× 广角 / 3× 中焦`）+ 分类条；移动端（`< md`）将搜索触发图标、焦段循环切键（`全部 → 1× → 3×`，Pocket 4 为 `全部 → 1× → 2×`）与横向滑动场景分类条凝练为单行 `40px` 工具栏，点击搜索图标同行原地展开输入框，为首屏卡片释放纵向空间。
- **无外框底线式分类条**：桌面与移动端分类导航采用底部 `1px` 细线 + 激活项 `2px` 指示线（去掉外层药丸套框与无数据源的 `HOT` 营销标）；控制区内部紧凑（`10–12px`），与下方卡片网格拉开 `22–28px` 节奏停顿。
- **主次分层（Hero 主推卡）**：桌面端「全部」未筛选视图首行将首张精选卡横跨 2 列（`lg:col-span-2`）呈现为横向双栏 Hero 卡——左大 3D 监视器，右标题、精炼描述、单行 OSD 参数条与实心 REC 橙 `▶ 演练 3D 轨迹` 主按钮；其余卡片维持标准分镜卡流。
- **标签只标例外**：列表卡片精简至图内右上角无框等宽焦段 OSD（广角青 / 中焦紫），删除重复的图下焦段标、默认 `3D 透视` 胶囊与 `新手` 标；仅对高难或机型专属等例外卡片保留单枚克制文字标（如 `需练习`）。卡片底部用 `1px` 细线隔出单行相机 OSD 参数条（如 `4K 25P · 1/50 · NORMAL`）。

### 4. 3D / 2D 机位监视器与时间轴（TopDownDiagram / ShotDetailSheet）
- 比例固定 `320 : 205`（`64.0625%`），监视器四角带 `L` 形取景器细框线；列表缩略图模式（`compact`）移除顶部 3 枚描边药丸，仅在图内保留无框等宽焦段 OSD（Hero 卡可加左上高度/俯仰 OSD）；详情页保留完整 3D/2D 切换控件。
- 详情页去框套框与可视化时间轴：
  - 主演练按钮（`▶ 演练轨迹`）采用 **REC 橙底 + `#0A0B0E` 文字**；
  - 运镜流程在步骤上方展示**按真实秒数等比切分的横向时间轴轨道**（高亮当前阶段），下方步骤列表采用无独立重框的左侧时间线/细线结构；
  - 开拍参数与避坑/剪辑建议采用直接文案（「开拍参数」「下一镜怎么接」），删除每张卡重复出现的泛泛试拍提示语。
- 小程序卡片列表让**全部 43 张卡片**均展示清晰的 3D 预览图（采用单离屏/隐藏 Canvas 2D 分批渲染缓存 + 原生 `<Image>` 展示，禁止同时挂载 43 个 `<Canvas>`）。

### 5. 现场工具箱硬件可视化控件（FieldToolkitView / pages/tools）
- **无外框底线式二级 Tab**：`ND 速算器` / `延时速算` / `C1–C4 预设` / `30 秒清单 & 急救` 采用无外框底线式 Tab 栏（消除外框套内框与第二条巨型实心橙条），把页面核心视觉焦点集中到结果读数（如 `ND64`）。
- **可视化物理操控**：
  - **ND 速算器**：拍摄焦段配视场角扇形小图（广角 `--accent-cyan` / 中焦 `--accent-tele`）；帧率配「电影感 / 升格慢放」物理刻度拨轮；现场光线配 6 档 EV 色带标尺；结果监视面板保留 `.vf-corners`、8 格 ND 减光刻度条与 180° 旋转快门盘示意。
  - **延时速算**：拍摄题材配专属线性几何小图与运动速度标尺；拍摄间隔采用 6 档物理刻度拨轮（`0.5s–10s`，分「高频流动 / 长时缓变」区间）；结果监视面板配时间压缩比双轨仪表与 16 格胶片序列帧进度条。
  - **C1–C4 预设**：顶部配 4 槽实体模式拨盘速查条（点击联动高亮定位）；每张预设卡配直观的云台锁定轴向示意 SVG 微图、3 核心大号等宽 OSD 场记栏与单行次要参数 OSD。
  - **30 秒清单 & 6 大急救**：清单顶部配 10 格物理 LED 就绪进度灯条（`0/10` → `10/10 READY`）与编号细线分组；6 大急救采用左侧 `2px` 琥珀竖线故障诊断卡（专属线性图标 + 折叠态秒级关键词 + 展开态等宽参数高亮处方）。
- **删除冗余免责与重复说明**：删除 ND 速算器底部大段免责声明（D-Log 2 起跳 ISO 400 的必要条件内联至色彩模式栏下小注）、延时小学乘法公式说明与 C1–C4 顶部导语。

### 6. 语义信息卡片与学习模块（LearnView / ChapterReader）
- **学习页去噪**：删除 `LAB` 英文眉标、与顶栏重复的 `DeviceBanner` 横幅及固定估算阅读分钟数；章节内部去掉 3 层框套框，采用 `1px` 分割线 + 左侧 `2px` 语义色条区分通用原理、实机路径与「剪辑怎么接」。
- **现场避坑提醒**：`{colors.tints.warm-border}` 边框或左侧 `2px` `--accent-warm` 竖线 + 线性警示图标。
- **剪辑建议**：`{colors.tints.success-border}` 边框或左侧 `2px` `--accent-success` 竖线 + `--accent-success` 标题与线性剪刀图标。
- **全站零彩色 Emoji**：包括 `GithubStarPrompt` 在内的全部提示条、按钮与标题统一使用 `lucide-react` 单色线性图标。

---

## Do's and Don'ts

- **Do** 始终以本文件 YAML 令牌为唯一数值基准，确保暗夜（`dark`）与户外强光（`daylight`）双主题均满足高对比度可读性。
- **Do** 严格遵守语义色分工：REC 橙管全局主交互，青色只管广角，紫色只管中焦，翠绿管 AI 剪辑与完成，琥珀管收藏与避坑。
- **Do** 在小程序端保持零内联 `<svg>`（使用原生布局、Canvas 2D 或抗锯齿 PNG 线性图标），且不引入任何跳出微信的外部链接。
- **Don't** 将广角青色（`--accent-cyan`）用作顶栏开关、分类胶囊、工具箱 Tab 或底部 TabBar 的全局选中色。
- **Don't** 在强光或暗夜模式下把主题切换按钮的文案写反（它始终表示“点击后将切换到哪种模式”）。
- **Don't** 在界面控件中使用彩色系统 Emoji（如彩色 `☀`、`⭐`）替代单色线性图标。
- **Don't** 自行发明未在 YAML 令牌中定义的十六进制颜色、随意圆角或非标准投影。
