# AGENTS.md — `dj-pocket4-guide` 仓库工程指南

本文件面向参与本仓库协作的 AI 代理与人类开发者，明确项目定位、技术架构、设备事实基线、开发规范与发布流程。

---

## 1. 仓库定位

**Pocket 随身拍摄指南（`dj-pocket4-guide`）** 是一款移动端优先、支持离线安装（PWA）且零后端依赖的静态 Web 应用，面向 **DJI Osmo Pocket 4（标准版）** 与 **DJI Osmo Pocket 4P（Pro 双摄版）** 创作者，核心服务于两大现场目标：

1. **前期拍出高潜力好素材**：通过 43 张带 **3D 第三人称立体机位图 / 2D 俯视图** 的快速示例卡、8 章互动系统课程与现场速算工具箱，降低复杂运镜与手动曝光门槛；
2. **赋能后期 AI 剪辑工作流**：每张卡片与学习章节均贯彻「前后 2 秒留白（Handles）」「黄金 6 镜景别覆盖」「色温/曝光一致」「动作切点与 J/L 剪辑」规范。

---

## 2. 技术栈与核心架构约束

- **构建与框架**：Vite 6 + React 19 + TypeScript（严格模式 `tsc --noEmit`）
- **样式系统**：Tailwind CSS v4（`@tailwindcss/vite`），由 `src/index.css` 的 CSS Custom Properties 统一驱动 **暗夜监看（`data-theme="dark"`）** 与 **户外强光（`data-theme="daylight"`）** 双主题
- **图标与离线**：`lucide-react` + `vite-plugin-pwa`（Workbox 离线预缓存，相对路径 `base: './'` 以无痛适配 GitHub Pages 子路径部署）
- **测试框架**：Vitest + jsdom
- **零 WebGL 轻量化原则**：3D 机位图由纯 TypeScript + SVG 透视投影引擎（`src/components/diagrams/TopDownDiagram.tsx`）实现，**禁止引入 Three.js 等重型 WebGL 运行时**，确保移动端 43 张卡片流畅滚动与 PWA 离线包体积轻量（核心 JS gzip < 200 KB）

### 目录结构索引

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages 自动构建与部署（push main / 手动触发）
├── docs/media/                    # README 展示截图与 3D 运镜 GIF
├── public/icons/                  # PWA 应用图标（SVG + 192/512 PNG）
├── src/
│   ├── types/guide.ts             # 全站锁定数据契约（6-DoF 3D 关键帧、机型、焦段单位、章节、工具）
│   ├── data/
│   │   ├── deviceProfiles.ts      # Pocket 4 / 4P 规格映射与 mm / 倍数 统一转换中心（唯一真相源）
│   │   ├── categories.ts          # 9 大场景分类（含「跨年 · 新年」HOT 专题与主角人物 1/2/多人细分）
│   │   ├── shotCards.ts           # 43 张全场景 3D 立体拍摄卡
│   │   ├── chapters.ts            # 8 章系统学习内容（通用原理 / 实机操作 / AI 剪辑三层结构）
│   │   └── presets.ts             # C1–C4 预设、10 项开机清单、6 大急救、ND 与延时速算算法
│   ├── hooks/
│   │   ├── useLocalStorage.ts     # 安全容错的本地持久化（兼容隐私模式/损坏 JSON）
│   │   └── useAppState.ts         # 全局状态（theme、activeTab、deviceModel、focalUnit、收藏/进度/清单）
│   └── components/
│       ├── layout/AppShell.tsx    # 单行响应式顶部栏（4/4P、倍/mm、暗夜/强光）+ 底部毛玻璃导航
│       ├── diagrams/              # 3D/2D 机位引擎、机身解剖、曝光实验、双摄对比、黄金 6 镜
│       ├── cards/                 # 快速示例列表与卡片详情抽屉
│       ├── learn/                 # 系统学习目录与沉浸式阅读器
│       └── tools/                 # ND 速算、延时速算、C1–C4 预设、30 秒清单与急救
```

---

## 3. 设备参数事实基线（严禁引入幻觉或回归）

修改文案、参数、速算器或卡片数据时，必须严格遵守以下经 DJI 官方规格与 FAQ 核实的硬件边界：

| 特性 | DJI Osmo Pocket 4（标准单摄） | DJI Osmo Pocket 4P（Pro 双摄） |
| :--- | :--- | :--- |
| 镜头与光圈 | 单摄 1" CMOS · `20mm f/2.0` · `2×` 无损裁切 (`40mm`) / `4×` 数码 | 广角 1" LOFIC `20mm f/2.0` + 中焦 1/1.28" `60mm f/1.8` (`3×` 光变) |
| 动态范围与 Log | 14 档 · `10-bit D-Log` | 17 档 · `10-bit D-Log 2`（**仅支持 1× 广角主摄**） |
| 4K 慢动作上限 | `4K / 240fps`（慢动作不支持 2× 裁切） | 广角 `4K / 240fps`，中焦 `4K / 200fps` |
| 手动视频最慢快门 | `1/4s`（支持 `1/12s`、`1/8s` 创意慢门） | `1/4s`（支持 `1/12s`、`1/8s` 创意慢门） |
| 智能跟随 | `ActiveTrack 7.0` | `ActiveTrack 8.0`（支持中焦追踪） |
| 内置可用存储 | `107 GB` + microSD（最高 1TB） | `103 GB` + microSD（最高 1TB） |
| SpinShot / 盗梦空间 | 机内 SpinShot 支持 90°/180°；完整 360° 可用两段 180° 拼接或 FPV 操控 | 同左 |

---

## 视觉规则

1. 在修改 UI 代码前，请先阅读 `DESIGN.md`。
2. 将 `DESIGN.md` 视为视觉上的真实来源。
3. YAML 设计令牌具有规范性。
4. Markdown 分段说明了这些标记应如何应用。
5. 在创建新组件之前，先重用现有的组件。
6. 如果 `DESIGN.md` 已经定义了任意颜色、间距、半径、字体、阴影或组件样式，则不要自行添加。
7. 当实现与 `DESIGN.md` 冲突时，除非用户明确要求更改设计系统，否则应遵循 `DESIGN.md`。
8. 如果 `DESIGN.md` 中缺少所需的模式：
   - 从最接近的现有规则中推断；
   - 除非必要，避免引入新的标记；
   - 报告所推断出的决策。

---

## 4. 视觉与交互规范

1. **双主题对比度**：所有新增 UI 必须使用 `src/index.css` 中的语义化 Token（如 `bg-surface`、`text-primary`、`text-rec-label`、`text-wide`、`text-tele`），严禁硬编码仅适合单一主题的文字颜色。
2. **移动端优先与单行页头**：顶部页头在 `320px–1024px` 宽度内必须保持单行不换行、零横向溢出；所有可点按钮保持 `>= 40–44px` 触控热区。
3. **3D 默认 + 双视角兼容**：所有拍摄卡默认渲染 **3D 第三人称后斜上方视角**，且任何新增/修改的 `DiagramSpec` 必须同时通过 3D 与 2D 的有限坐标校验（无 `NaN`/`Infinity`、局部 SVG `url(#...)` ID 唯一）。
4. **单位与机型双兼容**：新增文案涉及焦段时，优先接入 `src/data/deviceProfiles.ts` 的格式化/适配函数，确保切换 `4 / 4P` 与 `倍 / mm` 时全站表达一致。

---

## 5. 开发与质量验证流程

提交任何更改前，必须依次通过以下全部检查：

```bash
# 1. 安装依赖（CI 环境使用 npm ci）
npm install

# 2. 本地开发预览
npm run dev

# 3. 严格 TypeScript 类型检查（必须 0 错误）
npm run typecheck

# 4. 全量自动化单元测试与端到端集成测试（Vitest，当前 224 项）
npm test

# 5. 生产构建与 PWA Service Worker / Manifest 校验
npm run build
```

> 新增卡片需同步更新 `src/data/shotCards.test.ts` 的分类与数量断言；新增章节或工具算法需同步覆盖 `src/data/toolkit.test.ts` 与 `src/App.test.tsx`。

---

## 6. 部署与版本发布流程

- **GitHub Pages 自动部署**：推送到 `main` 分支后，`.github/workflows/deploy.yml` 会自动执行 `actions/configure-pages@v5` → `npm ci` → `npm run build` → `upload-pages-artifact` → `deploy-pages`，发布至：
  `https://zhendexuebuhui.github.io/dj-pocket4-guide/`
- **版本 Release 发布**：
  1. 同步更新 `package.json`、`package-lock.json`、`miniprogram/package.json` 与 `DESIGN.md` 顶部 `version`，保持应用与设计系统版本号一致；
  2. 跑完 `npm run typecheck && npm test && npm run build` 并推送至 `main`；
  3. 确认 GitHub Actions `Deploy to GitHub Pages` 全绿；
  4. 使用 `gh release create vX.Y.Z --title "..." --notes "..."` 创建对应语义化 Tag 与 Release。
