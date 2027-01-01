export type ThemeMode = 'dark' | 'daylight'
export type AppTab = 'cards' | 'learn' | 'tools'
export type DeviceModel = 'pocket-4' | 'pocket-4p'
export type FocalUnit = 'mm' | 'zoom'
export type DiagramMode = '3d' | '2d'

export type PortraitId = 'portrait-1' | 'portrait-2' | 'portrait-group'
export type ShotCategoryId =
  | 'new-year'
  | PortraitId
  | 'city'
  | 'nature'
  | 'documentary'
  | 'indoor'
  | 'dynamic'
  | 'static'
  | 'creative'

export type CategoryGroup =
  | {
      id: 'portrait'
      label: string
      shortLabel: string
      badge?: string
      children: readonly { id: PortraitId; label: string }[]
    }
  | {
      id: Exclude<ShotCategoryId, PortraitId>
      label: string
      shortLabel: string
      badge?: string
      children?: never
    }

export type LensChoice = 'wide-20mm' | 'wide-40mm' | 'tele-60mm' | 'dual-20-60'
export type SingleLens = Exclude<LensChoice, 'dual-20-60'>

// Coordinates are fractions of the frame (0..1), measured from the top left.
export interface FramePoint {
  x: number
  y: number
}

export interface DiagramActor extends FramePoint {
  id: string
  kind: 'person' | 'vehicle' | 'object' | 'landmark' | 'obstacle' | 'light'
  label: string
  facingDeg?: number // 0 = right, 90 = down, 180 = left, 270 = up
  z?: number // optional vertical elevation 0..1 (e.g. light in sky, tabletop object)
  height?: number // optional 3D vertical extrusion height 0..1
  path?: readonly FramePoint[]
}

export interface CameraKeyframe extends FramePoint {
  timeSec: number
  headingDeg: number // 0 = right, 90 = down, 180 = left, 270 = up
  z?: number // height above ground 0..1 (0.1 = ~20cm, 0.5 = ~100cm, 0.75 = ~150cm, 0.95 = ~190cm)
  pitchDeg?: number // +up tilt (e.g. +25° low-angle upward), -down tilt (e.g. -45° overhead), 0 level
  rollDeg?: number // optical axis roll in degrees (e.g. 0 -> 180/360 for Inception SpinShot, ±25 for FPV)
  lens?: SingleLens
  label?: string
}

export interface DiagramSpec {
  view: 'overhead' | 'viewfinder'
  defaultMode?: DiagramMode // defaults to '3d' across all cards in v2.0
  description: string
  elevationNote?: string // e.g. "低 55cm 抬升至 135cm"
  pathStyle?: 'linear' | 'smooth' | 'static'
  actors: readonly DiagramActor[]
  camera: readonly CameraKeyframe[]
}

export interface ShotStep {
  phase: '起幅' | '运镜' | '节奏' | '落幅'
  title: string
  instruction: string
  durationSec: number
  lens?: SingleLens
  diagram?: DiagramSpec
}

export interface ShotParams {
  lens: LensChoice
  lensLabel: string // e.g. "广角 20mm f/2.0" | "中焦 60mm f/1.8"
  resolution: '1080p' | '2.7K' | '4K'
  fps: number
  shutterLabel: string // e.g. "1/120s" | "1/12s"
  shutterSeconds: number | 'auto'
  isoLabel: string // e.g. "100–400"
  iso: number | 'auto'
  wbLabel: string // e.g. "5600K"
  whiteBalanceK: number | 'auto'
  colorProfile: 'Normal' | 'HLG' | 'D-Log 2' | 'D-Log'
  gimbalMode: 'follow' | 'tilt-locked' | 'fpv' | 'locked'
  gimbalLabel: string // e.g. "俯仰锁定 · 慢"
  followSpeed: '慢' | '默认' | '快'
  activeTrack: boolean
  ndLabel: string // e.g. "晴天 ND32 / 阴天 ND8"
  ndStops?: number
}

export interface ShotCard {
  id: string
  categoryId: ShotCategoryId
  title: string
  summary: string
  difficulty: DifficultyLevel
  aiRole: AiEditRole
  durationHint: string // e.g. "6–8s（含前后各2s留白）"
  tags: readonly string[]
  params: ShotParams
  steps: readonly ShotStep[]
  diagram: DiagramSpec
  pitfall: string
  editingTip: string
  commonMistakes?: readonly string[]
  relatedChapterIds?: readonly string[]
}

export type DifficultyLevel = '新手' | '进阶' | '电影级'
export type AiEditRole =
  | '开场建置'
  | '情绪特写'
  | '节奏卡点'
  | '无痕转场'
  | '叙事跟拍'
  | '高光升格'

export interface ChapterComparisonRow {
  label: string
  left: string
  right: string
}

export interface ChapterSection {
  id: string
  title: string
  universalPrinciple: string
  pocket4pPractice: string
  aiEditTakeaway: string
  keyPoints?: readonly string[]
  menuPath?: string // e.g. "左滑 → Pro 模式 → 色彩 → D-Log 2"
  comparison?: {
    headings: readonly [string, string]
    rows: readonly ChapterComparisonRow[]
  }
}

export type ChapterWidgetKind =
  | 'anatomy'
  | 'exposure-triangle'
  | 'dual-lens-compare'
  | 'six-shot-coverage'
  | 'troubleshooting'

export interface LearningChapter {
  id: string
  chapterNo: string // e.g. "01"
  title: string
  subtitle: string
  summary: string
  readingMinutes: number
  badge: string
  widget?: ChapterWidgetKind
  sections: readonly ChapterSection[]
  relatedCardIds?: readonly string[]
}

export interface CameraPreset {
  id: string
  slot: 'C1' | 'C2' | 'C3' | 'C4'
  name: string
  tagline: string
  useCase: string
  params: ShotParams
  aiBenefit: string
}

export interface ChecklistItem {
  id: string
  label: string
  detail: string
  group: 'preparation' | 'capture' | 'backup'
}

export interface TroubleshootingItem {
  id: string
  symptom: string
  cause: string
  quickFix: string
  pocket4pSetting: string
}

export type LightingCondition =
  | 'harsh-sun'
  | 'bright-day'
  | 'overcast'
  | 'golden-hour'
  | 'indoor-bright'
  | 'night-neon'

export interface NdCalculationInput {
  device?: DeviceModel
  lens: SingleLens
  fps: number
  lighting: LightingCondition
  shutterAngleDeg?: number
}

export interface NdCalculationResult {
  targetShutterLabel: string
  targetShutterSeconds: number
  recommendedNd: '无需 ND' | 'ND8' | 'ND16' | 'ND32' | 'ND64'
  ndStops: number
  recommendedIso: string
  recommendedWb: string
  colorSuggestion: string
  apertureNote: string
  fieldMantra: string
}

export type TimelapseSubject = 'traffic' | 'clouds' | 'sunset' | 'hyperlapse-walk'

export interface TimelapseCalculationInput {
  subject: TimelapseSubject
  outputSec: number
  outputFps: 24 | 25 | 30
  intervalSec?: number
}

export interface TimelapseCalculationResult {
  intervalSec: number
  totalFrames: number
  shootDurationMin: number
  recommendedShutter: string
  recommendedMode: string
  ndAdvice: string
  fieldTip: string
}
