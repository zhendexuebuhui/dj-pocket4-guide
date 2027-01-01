import { useState, type ReactNode } from 'react'
import {
  Check, ChevronDown, CircleAlert, Crosshair, Footprints, RotateCcw, Scissors, Sliders, Sun, Wind, Zap,
} from 'lucide-react'
import {
  calculateFieldExposure, calculateTimelapse, getPresetsForDevice, LIGHTING_OPTIONS, TIMELAPSE_SUBJECT_OPTIONS,
  getChecklistForDevice, TROUBLESHOOTING_ITEMS,
} from '../../data/presets'
import { formatFocalText, formatLensOpticPill, getDeviceProfile, resolveSingleLensForDevice } from '../../data/deviceProfiles'
import type {
  DeviceModel, FocalUnit, LightingCondition, ShotParams, SingleLens, TimelapseCalculationInput, TimelapseSubject,
} from '../../types/guide'

interface CameraSettings {
  deviceModel: DeviceModel
  focalUnit: FocalUnit
}

interface FieldToolkitViewProps extends Partial<CameraSettings> {
  checkedChecklistIds: readonly string[]
  onToggleChecklistItem: (id: string) => void
  onResetChecklist: () => void
}

const tabs = ['ND 速算器', '延时速算', 'C1–C4 预设', '30秒清单 & 急救'] as const
const lenses: readonly SingleLens[] = ['wide-20mm', 'wide-40mm', 'tele-60mm']
const fpsValues = [24, 25, 30, 60, 120, 240] as const
const groups = [
  ['preparation', '机身准备'], ['capture', '拍摄设置'], ['backup', '回放与备份'],
] as const

const EV_VISUAL: Record<LightingCondition, { label: string; color: string }> = {
  'harsh-sun': { label: 'EV15', color: '#FDE68A' },
  'bright-day': { label: 'EV14', color: '#E8B772' },
  overcast: { label: 'EV12', color: '#94A3B8' },
  'golden-hour': { label: 'EV10', color: '#D97736' },
  'indoor-bright': { label: 'EV8', color: '#64748B' },
  'night-neon': { label: 'EV5', color: '#334155' },
}

function Selector({ title, meta, children, columns = 'grid-cols-3' }: {
  title: string; meta?: string; children: ReactNode; columns?: string
}) {
  return (
    <fieldset className="min-w-0">
      <div className="mb-2.5 flex items-baseline justify-between gap-2">
        <legend className="text-sm font-bold text-primary">{title}</legend>
        {meta && <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">{meta}</span>}
      </div>
      <div className={`grid gap-2 ${columns}`}>{children}</div>
    </fieldset>
  )
}

function Telemetry({ entries, compact = false }: { entries: [string, string][]; compact?: boolean }) {
  const padY = compact ? 'py-2.5' : 'py-3'
  return (
    <dl className="grid grid-cols-2 border-y border-subtle">
      {entries.map(([key, value], idx) => (
        <div
          key={key}
          className={`${padY} ${idx % 2 === 1 ? 'border-l border-subtle pl-4' : 'pr-4'} ${idx >= 2 ? 'border-t border-subtle' : ''}`}
        >
          <dt className="mb-0.5 text-xs text-secondary">{key}</dt>
          <dd className="font-mono-tech text-sm leading-5 font-bold text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function FovFanIcon({ lens, active }: { lens: SingleLens; active: boolean }) {
  const halfAngle = lens === 'wide-20mm' ? 16 : lens === 'wide-40mm' ? 9.5 : 5
  const topY = lens === 'wide-20mm' ? 6 : 4
  const leftX = 21 - halfAngle
  const rightX = 21 + halfAngle
  const curveY = topY - (lens === 'wide-20mm' ? 2.8 : lens === 'wide-40mm' ? 1.8 : 1)
  return (
    <svg width="42" height="26" viewBox="0 0 42 26" aria-hidden="true" className="shrink-0">
      <path
        d={`M21 23 L${leftX} ${topY} Q21 ${curveY} ${rightX} ${topY} Z`}
        fill="currentColor"
        fillOpacity={active ? 0.16 : 0.05}
        stroke="currentColor"
        strokeWidth={active ? 1.6 : 1.2}
        strokeLinejoin="round"
      />
      <line
        x1="21"
        y1="23"
        x2="21"
        y2={topY - 0.5}
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 2"
        strokeOpacity={active ? 0.75 : 0.35}
      />
      <circle cx="21" cy="23" r="1.5" fill="currentColor" />
    </svg>
  )
}

function ShutterDiscSvg({ shutterLabel }: { shutterLabel: string }) {
  return (
    <div className="flex shrink-0 flex-col items-center" data-part="shutter-disc">
      <svg width="74" height="74" viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r="26" fill="var(--bg-elevated)" stroke="var(--border-strong)" strokeWidth="1.2" />
        <path
          d="M38 12 A26 26 0 0 1 38 64 Z"
          fill="var(--text-primary)"
          fillOpacity="0.16"
          stroke="var(--text-primary)"
          strokeWidth="1.5"
        />
        <line x1="38" y1="12" x2="38" y2="64" stroke="var(--text-primary)" strokeWidth="1.3" strokeOpacity="0.7" />
        {Array.from({ length: 12 }, (_, idx) => {
          const deg = idx * 30
          const major = idx % 3 === 0
          return (
            <line
              key={deg}
              x1="38"
              y1={major ? 5 : 7}
              x2="38"
              y2="10"
              stroke={major ? 'var(--text-secondary)' : 'var(--border-strong)'}
              strokeWidth={major ? 1.4 : 1}
              transform={`rotate(${deg} 38 38)`}
            />
          )
        })}
        <circle cx="38" cy="38" r="3.2" fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="1.5" />
      </svg>
      <span className="font-mono-tech mt-1 text-[11px] font-semibold text-secondary">{shutterLabel} · 180°</span>
    </div>
  )
}

function NdCalculator({ deviceModel, focalUnit }: CameraSettings) {
  const dual = getDeviceProfile(deviceModel).hasTelephoto
  const format = (text: string) => formatFocalText(text, deviceModel, focalUnit)
  const [selection, setLens] = useState<SingleLens>('wide-20mm')
  const [fps, setFps] = useState(24)
  const [lighting, setLighting] = useState<LightingCondition>('bright-day')
  const lens = resolveSingleLensForDevice(selection, deviceModel)
  const result = calculateFieldExposure({ device: deviceModel, lens, fps, lighting })
  const warning = fps === 240 && lens === 'tele-60mm' ? '60mm 的 4K 慢动作最高 200fps。拍 4K/240fps 请切到 20mm。'
    : fps > 60 && lens === 'wide-40mm' ? '慢动作不支持 40mm 裁切。请用 20mm 录制，再在后期裁切。'
    : null
  const activeFpsIdx = fpsValues.indexOf(fps as typeof fpsValues[number])
  const evInfo = EV_VISUAL[lighting]
  const showDlog2Hint = dual && result.colorSuggestion.includes('D-Log 2')
  const visibleLenses = lenses.filter(id => dual || id !== 'tele-60mm')

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1.06fr_1fr] md:gap-8">
      <div className="space-y-6">
        <fieldset className="min-w-0">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <legend className="text-sm font-bold text-primary">拍摄焦段</legend>
            <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">OPTICAL FOV</span>
          </div>
          <div className={`grid gap-2.5 ${dual ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {visibleLenses.map((id) => {
              const active = lens === id
              const isTele = id === 'tele-60mm'
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => setLens(id)}
                  aria-pressed={active}
                  data-tele={isTele}
                  data-part="fov-option"
                  className="flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-xl border border-subtle bg-surface px-2 py-3 text-secondary hover:border-strong hover:text-primary aria-pressed:border-wide aria-pressed:bg-wide/10 aria-pressed:text-wide data-[tele=true]:aria-pressed:border-tele data-[tele=true]:aria-pressed:bg-tele/10 data-[tele=true]:aria-pressed:text-tele"
                >
                  <FovFanIcon lens={id} active={active} />
                  <span className="font-mono-tech text-xs font-bold sm:text-sm">
                    {formatLensOpticPill(id, deviceModel, focalUnit)}
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <legend className="text-sm font-bold text-primary">帧率 · FPS</legend>
            <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">180° RULE · 1/2×FPS</span>
          </div>

          <div className="mb-2 grid grid-cols-2 gap-3 text-[11px] font-semibold text-muted">
            <div className="flex items-center gap-2">
              <span className="h-px flex-1 bg-subtle" />
              <span>电影感</span>
              <span className="h-px flex-1 bg-subtle" />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-px flex-1 bg-subtle" />
              <span>升格慢放</span>
              <span className="h-px flex-1 bg-subtle" />
            </div>
          </div>

          <div data-part="fps-dial" className="rounded-xl border border-subtle bg-surface px-2 pt-2.5 pb-2">
            <div className="grid grid-cols-6 gap-1">
              {fpsValues.map((value) => {
                const active = value === fps
                return (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={active}
                    onClick={() => setFps(value)}
                    className="font-mono-tech relative flex min-h-10 items-center justify-center rounded-lg border border-transparent text-xs font-bold text-secondary hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label sm:text-sm"
                  >
                    {value}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1.5 left-1/2 size-0 -translate-x-1/2 border-x-[4px] border-t-[5px] border-x-transparent border-t-rec"
                      />
                    )}
                  </button>
                )
              })}
            </div>
            <svg viewBox="0 0 360 14" preserveAspectRatio="none" className="mt-1.5 block h-3.5 w-full" aria-hidden="true">
              {Array.from({ length: 37 }, (_, i) => {
                const x = (i / 36) * 360
                const isSlotCenter = i % 6 === 3
                const isBoundary = i % 6 === 0
                const isActiveTick = i === activeFpsIdx * 6 + 3
                return (
                  <line
                    key={i}
                    x1={x}
                    y1={isActiveTick ? 1 : isSlotCenter ? 4 : isBoundary ? 6 : 9}
                    x2={x}
                    y2="13"
                    vectorEffect="non-scaling-stroke"
                    stroke={isActiveTick ? 'var(--rec-label)' : 'var(--border-strong)'}
                    strokeWidth={isActiveTick ? 2.2 : isSlotCenter ? 1.3 : 1}
                    strokeOpacity={isActiveTick ? 1 : isSlotCenter ? 0.85 : 0.4}
                  />
                )
              })}
            </svg>
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <legend className="text-sm font-bold text-primary">现场光线</legend>
            <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">AMBIENT EV SCALE</span>
          </div>

          <div
            data-part="ev-ribbon"
            aria-hidden="true"
            className="mb-2 hidden grid-cols-6 gap-1.5 sm:grid"
          >
            {LIGHTING_OPTIONS.map((item) => {
              const active = lighting === item.id
              return (
                <div
                  key={item.id}
                  className={`h-2.5 rounded-sm transition-all ${active ? 'ring-2 ring-rec ring-offset-2 ring-offset-canvas' : 'opacity-85'}`}
                  style={{ backgroundColor: EV_VISUAL[item.id].color }}
                />
              )
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-1.5">
            {LIGHTING_OPTIONS.map((item) => {
              const active = lighting === item.id
              const visual = EV_VISUAL[item.id]
              return (
                <button
                  type="button"
                  key={item.id}
                  aria-label={item.label}
                  aria-pressed={active}
                  onClick={() => setLighting(item.id)}
                  className="flex min-h-14 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl border border-subtle bg-surface px-1 py-2 text-center text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label"
                >
                  <span
                    aria-hidden="true"
                    className="mb-1 h-1.5 w-8 rounded-full sm:hidden"
                    style={{ backgroundColor: visual.color }}
                  />
                  <span className="text-xs leading-tight font-bold">{item.label}</span>
                  <span className="font-mono-tech text-[10px] font-semibold opacity-75">{visual.label}</span>
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>

      <section aria-live="polite" className="vf-corners rounded-2xl border border-strong bg-surface px-6 py-6 text-rec-label sm:px-7">
        <div className="font-mono-tech flex items-center justify-between gap-2 text-xs font-semibold text-secondary">
          <span>180° SHUTTER</span>
          <span>{formatLensOpticPill(lens, deviceModel, focalUnit).split(' ')[0]} · {fps} FPS · {evInfo.label}</span>
        </div>

        <div className="my-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-mono-tech text-4xl font-black tracking-tight sm:text-5xl">{result.recommendedNd}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2" data-part="nd-meter">
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({ length: 8 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 w-3.5 rounded-full sm:w-4 ${idx < result.ndStops ? 'bg-rec' : 'bg-elevated ring-1 ring-subtle'}`}
                  />
                ))}
              </div>
              <span className="font-mono-tech text-xs font-bold text-secondary">减光 {result.ndStops} 档</span>
            </div>
          </div>
          <ShutterDiscSvg shutterLabel={result.targetShutterLabel} />
        </div>

        {warning && (
          <p className="mb-4 flex gap-2 border-l-2 border-warm bg-warm/5 py-2 pr-3 pl-3 text-sm leading-6 text-warm">
            <CircleAlert size={16} className="mt-1 shrink-0" />仅作曝光参考。{format(warning)}
          </p>
        )}

        <dl className="grid grid-cols-2 border-y border-subtle text-primary">
          <div className="py-3 pr-4">
            <dt className="mb-1 text-xs text-secondary">建议快门</dt>
            <dd className="font-mono-tech text-base font-bold">{result.targetShutterLabel}</dd>
          </div>
          <div className="border-l border-subtle py-3 pl-4">
            <dt className="mb-1 text-xs text-secondary">ISO 参考</dt>
            <dd className="font-mono-tech text-base font-bold">{result.recommendedIso}</dd>
          </div>
          <div className="border-t border-subtle py-3 pr-4">
            <dt className="mb-1 text-xs text-secondary">白平衡起点</dt>
            <dd className="font-mono-tech text-base font-bold">{result.recommendedWb}</dd>
          </div>
          <div className="border-t border-l border-subtle py-3 pl-4">
            <dt className="mb-1 text-xs text-secondary">色彩模式</dt>
            <dd className="font-mono-tech text-sm leading-5 font-bold">{result.colorSuggestion}</dd>
            {showDlog2Hint && (
              <p className="mt-1 text-[11px] leading-4 text-secondary">起跳 ISO 400，亮处多减 2 档</p>
            )}
          </div>
        </dl>

        <p className="mt-4 border-l-2 border-rec pl-3 text-sm leading-6 font-bold text-primary">
          {result.fieldMantra}
        </p>
      </section>
    </div>
  )
}

const TIMELAPSE_INTERVALS = [0.5, 1, 2, 4, 5, 10] as const

const TIMELAPSE_SUBJECT_META: Record<TimelapseSubject, {
  defaultInterval: typeof TIMELAPSE_INTERVALS[number]
  speedBars: number
  hint: string
}> = {
  traffic: { defaultInterval: 1, speedBars: 3, hint: '1s · 静态' },
  clouds: { defaultInterval: 2, speedBars: 2, hint: '2s · 轨迹' },
  sunset: { defaultInterval: 4, speedBars: 1, hint: '4s · 缓变' },
  'hyperlapse-walk': { defaultInterval: 1, speedBars: 4, hint: '1s · 移动' },
}

function TimelapseSubjectIcon({ subject, active }: { subject: TimelapseSubject; active: boolean }) {
  const strokeWidth = active ? 1.6 : 1.25
  return (
    <svg width="42" height="26" viewBox="0 0 42 26" aria-hidden="true" className="shrink-0">
      {subject === 'traffic' && (
        <>
          <path d="M5 23 L16 6 M37 23 L26 6" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
          <path d="M12 22 Q17 14 19 7" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <path d="M30 22 Q25 14 23 7" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray="3 2" />
          <circle cx="12" cy="22" r="1.8" fill="currentColor" />
          <circle cx="30" cy="22" r="1.5" fill="currentColor" fillOpacity="0.7" />
        </>
      )}
      {subject === 'clouds' && (
        <>
          <path d="M6 12 Q12 6 19 10 Q25 5 35 11" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
          <path d="M9 16 Q18 12 31 15" fill="none" stroke="currentColor" strokeWidth="1.15" strokeDasharray="3 2.5" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M5 23 H37 M9 23 V19 H14 V23 M18 23 V17 H24 V23 M28 23 V20 H33 V23" fill="none" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.55" />
        </>
      )}
      {subject === 'sunset' && (
        <>
          <line x1="4" y1="20" x2="38" y2="20" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
          <path d="M13 20 A8 8 0 0 1 29 20" fill="currentColor" fillOpacity={active ? 0.18 : 0.08} stroke="currentColor" strokeWidth={strokeWidth} />
          <path d="M21 5 V9 M11 9 L13.5 11.5 M31 9 L28.5 11.5 M7 15 H10 M32 15 H35" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </>
      )}
      {subject === 'hyperlapse-walk' && (
        <>
          <path d="M6 23 L17 9 M36 23 L25 9" stroke="currentColor" strokeWidth="1" strokeOpacity="0.4" />
          <path d="M21 23 V8" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="2.5 2.5" strokeLinecap="round" />
          <path d="M17.5 11.5 L21 7 L24.5 11.5" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="21" cy="22.5" r="1.7" fill="currentColor" />
        </>
      )}
    </svg>
  )
}

function TimelapseCalculator() {
  const [subject, setSubject] = useState<TimelapseSubject>('traffic')
  const [intervalSec, setIntervalSec] = useState<number>(TIMELAPSE_SUBJECT_META.traffic.defaultInterval)
  const [outputSec, setOutputSec] = useState(8)
  const [outputFps, setOutputFps] = useState<TimelapseCalculationInput['outputFps']>(25)

  function handleSelectSubject(next: TimelapseSubject) {
    setSubject(next)
    setIntervalSec(TIMELAPSE_SUBJECT_META[next].defaultInterval)
  }

  const result = calculateTimelapse({ subject, outputSec, outputFps, intervalSec })
  const recommendedInterval = TIMELAPSE_SUBJECT_META[subject].defaultInterval
  const activeIntervalIdx = TIMELAPSE_INTERVALS.indexOf(intervalSec as typeof TIMELAPSE_INTERVALS[number])
  const compressionRatio = Math.max(1, Math.round((result.shootDurationMin * 60) / outputSec))
  const outputPct = Math.max(8, Math.min(36, Math.round(100 / Math.log2(compressionRatio + 2))))
  const filmstripSlots = 16
  const litFilmSlots = Math.max(2, Math.min(filmstripSlots, Math.round((result.totalFrames / 450) * filmstripSlots)))
  const powerHint = result.shootDurationMin >= 20 ? '建议外接供电' : '单电足够'

  return (
    <div className="grid items-start gap-6 md:grid-cols-[1.06fr_1fr] md:gap-8">
      <div className="space-y-6">
        <fieldset className="min-w-0">
          <div className="mb-2.5 flex items-baseline justify-between gap-2">
            <legend className="text-sm font-bold text-primary">拍摄题材</legend>
            <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">SUBJECT MOTION</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {TIMELAPSE_SUBJECT_OPTIONS.map(({ id, label }) => {
              const active = subject === id
              const meta = TIMELAPSE_SUBJECT_META[id]
              return (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  aria-pressed={active}
                  data-part="timelapse-subject"
                  onClick={() => handleSelectSubject(id)}
                  className="flex min-h-[84px] flex-col items-start justify-between gap-2 rounded-xl border border-subtle bg-surface px-3 py-2.5 text-left text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <TimelapseSubjectIcon subject={id} active={active} />
                    <div className="flex items-center gap-0.5" aria-hidden="true" title="运动速度标尺">
                      {Array.from({ length: 4 }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 w-1 rounded-full ${idx < meta.speedBars ? 'bg-current opacity-90' : 'bg-current opacity-20'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="w-full">
                    <div className="text-xs leading-tight font-bold sm:text-sm">{label}</div>
                    <div className="font-mono-tech mt-0.5 text-[10px] font-semibold opacity-75">{meta.hint}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <legend className="text-sm font-bold text-primary">拍摄间隔 · INTERVAL</legend>
            <span className="font-mono-tech text-[11px] font-medium tracking-wide text-muted">
              推荐 {recommendedInterval}s
            </span>
          </div>

          <div className="mb-2 grid grid-cols-2 gap-3 text-[11px] font-semibold text-muted">
            <div className="flex items-center gap-2">
              <span className="h-px flex-1 bg-subtle" />
              <span>高频流动</span>
              <span className="h-px flex-1 bg-subtle" />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-px flex-1 bg-subtle" />
              <span>长时缓变</span>
              <span className="h-px flex-1 bg-subtle" />
            </div>
          </div>

          <div data-part="interval-dial" className="rounded-xl border border-subtle bg-surface px-2 pt-2.5 pb-2">
            <div className="grid grid-cols-6 gap-1">
              {TIMELAPSE_INTERVALS.map((value) => {
                const active = value === intervalSec
                const isRecDefault = value === recommendedInterval
                return (
                  <button
                    type="button"
                    key={value}
                    aria-label={`间隔 ${value}s`}
                    aria-pressed={active}
                    onClick={() => setIntervalSec(value)}
                    className="font-mono-tech relative flex min-h-10 items-center justify-center rounded-lg border border-transparent text-xs font-bold text-secondary hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label sm:text-sm"
                  >
                    {isRecDefault && !active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-full bg-rec/70"
                      />
                    )}
                    {value}s
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1.5 left-1/2 size-0 -translate-x-1/2 border-x-[4px] border-t-[5px] border-x-transparent border-t-rec"
                      />
                    )}
                  </button>
                )
              })}
            </div>
            <svg viewBox="0 0 360 14" preserveAspectRatio="none" className="mt-1.5 block h-3.5 w-full" aria-hidden="true">
              {Array.from({ length: 37 }, (_, i) => {
                const x = (i / 36) * 360
                const isSlotCenter = i % 6 === 3
                const isBoundary = i % 6 === 0
                const isActiveTick = i === activeIntervalIdx * 6 + 3
                return (
                  <line
                    key={i}
                    x1={x}
                    y1={isActiveTick ? 1 : isSlotCenter ? 4 : isBoundary ? 6 : 9}
                    x2={x}
                    y2="13"
                    vectorEffect="non-scaling-stroke"
                    stroke={isActiveTick ? 'var(--rec-label)' : 'var(--border-strong)'}
                    strokeWidth={isActiveTick ? 2.2 : isSlotCenter ? 1.3 : 1}
                    strokeOpacity={isActiveTick ? 1 : isSlotCenter ? 0.85 : 0.4}
                  />
                )
              })}
            </svg>
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-[1.25fr_1fr]">
          <Selector title="目标成片时长" meta="OUTPUT" columns="grid-cols-4">
            {[5, 8, 12, 15].map(sec => (
              <button
                key={sec}
                type="button"
                aria-label={`${sec}s`}
                className="font-mono-tech min-h-10 rounded-xl border border-subtle bg-surface text-xs font-bold text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label sm:text-sm"
                aria-pressed={outputSec === sec}
                onClick={() => setOutputSec(sec)}
              >
                {sec}s
              </button>
            ))}
          </Selector>
          <Selector title="输出帧率" meta="FPS" columns="grid-cols-3">
            {([24, 25, 30] as const).map(fps => (
              <button
                key={fps}
                type="button"
                aria-label={`${fps}fps`}
                className="font-mono-tech min-h-10 rounded-xl border border-subtle bg-surface text-xs font-bold text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label sm:text-sm"
                aria-pressed={outputFps === fps}
                onClick={() => setOutputFps(fps)}
              >
                {fps}fps
              </button>
            ))}
          </Selector>
        </div>
      </div>

      <section aria-live="polite" aria-label="延时拍摄计划" className="vf-corners rounded-2xl border border-strong bg-surface px-6 py-5 text-rec-label sm:px-7">
        <div className="font-mono-tech flex items-center justify-between gap-2 text-xs font-semibold text-secondary">
          <h2>预计拍摄耗时</h2>
          <span>{result.intervalSec}s · {outputSec}s · {outputFps} FPS</span>
        </div>

        <div className="my-3.5 flex items-end justify-between gap-3">
          <p className="text-sm font-bold">
            <b className="font-mono-tech text-4xl font-black tracking-tight sm:text-5xl">{result.shootDurationMin}</b>
            <span className="ml-1.5">分钟</span>
          </p>
          <div className="shrink-0 rounded-xl border border-subtle bg-elevated px-3 py-1.5 text-right">
            <div className="font-mono-tech text-lg leading-tight font-black text-rec-label">{compressionRatio}×</div>
            <div className="text-[10px] font-semibold text-secondary">时间压缩</div>
          </div>
        </div>

        <div data-part="compression-bar" className="mb-4 space-y-2.5 rounded-xl border border-subtle bg-elevated/70 px-3.5 py-2.5 text-primary">
          <div>
            <div className="font-mono-tech mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-secondary">实拍 {result.shootDurationMin} 分钟</span>
              <span className="text-rec-label">成片 {outputSec}s</span>
            </div>
            <div className="space-y-1.5" aria-hidden="true">
              <div className="h-2 w-full overflow-hidden rounded-full bg-canvas/60 ring-1 ring-subtle">
                <div className="h-full w-full bg-rec/30" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 overflow-hidden rounded-full bg-rec" style={{ width: `${outputPct}%` }} />
                <span className="font-mono-tech text-[10px] font-bold text-secondary">压缩比 {compressionRatio}:1</span>
              </div>
            </div>
          </div>

          <div data-part="filmstrip-meter" className="border-t border-subtle pt-2">
            <div className="font-mono-tech mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold">
              <span className="text-secondary">胶片序列帧</span>
              <span className="text-primary">共 {result.totalFrames} 张</span>
            </div>
            <div className="grid grid-cols-16 gap-1" aria-hidden="true">
              {Array.from({ length: filmstripSlots }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2 rounded-[2px] ${idx < litFilmSlots ? 'bg-rec' : 'bg-canvas/70 ring-1 ring-subtle'}`}
                />
              ))}
            </div>
          </div>
        </div>

        <Telemetry compact entries={[
          [subject === 'hyperlapse-walk' ? '等效采样间隔' : '拍摄间隔', `${result.intervalSec}s`],
          ['总帧数 / 帧率', `${result.totalFrames} 帧 · ${outputFps}p`],
          ['建议模式', result.recommendedMode],
          ['快门 / 续航', `${result.recommendedShutter} · ${powerHint}`],
        ]} />
        <p className="pt-2.5 text-xs leading-5 text-secondary">
          <b className="text-primary">ND 建议　</b>{result.ndAdvice}
        </p>
        <p className="mt-2.5 border-l-2 border-rec pl-3 text-xs leading-5 font-bold text-primary sm:text-sm sm:leading-6">{result.fieldTip}</p>
      </section>
    </div>
  )
}

const PRESET_SLOT_SHORT: Record<'C1' | 'C2' | 'C3' | 'C4', { tiny: string; full: string }> = {
  C1: { tiny: '叙事', full: '电影叙事' },
  C2: { tiny: '升格', full: '万能升格' },
  C3: { tiny: '人像', full: '人像特写' },
  C4: { tiny: '夜景', full: '暗光夜景' },
}

function GimbalAxisIcon({ mode }: { mode: ShotParams['gimbalMode'] }) {
  const isTiltLocked = mode === 'tilt-locked'
  const isLocked = mode === 'locked'
  const caption = isTiltLocked ? '仅水平跟' : isLocked ? '三轴全锁' : mode === 'fpv' ? '三轴 FPV' : '水平+俯仰'
  return (
    <div data-part="gimbal-axis-svg" className="flex shrink-0 flex-col items-center rounded-xl border border-subtle bg-elevated/70 px-2.5 py-1.5">
      <svg width="44" height="32" viewBox="0 0 44 32" aria-hidden="true">
        {/* Horizontal yaw orbit */}
        <ellipse
          cx="22"
          cy="17"
          rx="16"
          ry="6"
          fill="none"
          stroke={isLocked ? 'var(--text-muted)' : 'var(--accent-cyan)'}
          strokeWidth="1.4"
          strokeDasharray={isLocked ? '2.5 2.5' : undefined}
        />
        {!isLocked && (
          <>
            <path d="M9 13.5 L6 16.5 L10 18.5" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M35 13.5 L38 16.5 L34 18.5" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {/* Vertical pitch axis */}
        {isTiltLocked || isLocked ? (
          <>
            <line x1="22" y1="4" x2="22" y2="28" stroke="var(--text-muted)" strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="17" y1="7" x2="27" y2="7" stroke="var(--rec-label)" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="17" y1="26" x2="27" y2="26" stroke="var(--rec-label)" strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M22 4 V28" stroke="var(--accent-emerald)" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M19 7 L22 4 L25 7" fill="none" stroke="var(--accent-emerald)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19 25 L22 28 L25 25" fill="none" stroke="var(--accent-emerald)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {/* Gimbal camera head core */}
        <rect x="17" y="13" width="10" height="8" rx="2" fill="var(--bg-surface)" stroke="var(--text-primary)" strokeWidth="1.4" />
        <circle cx="22" cy="17" r="1.8" fill="var(--accent-rec)" />
      </svg>
      <span className="font-mono-tech mt-0.5 text-[10px] leading-none font-semibold text-secondary">{caption}</span>
    </div>
  )
}

function PresetCards({ deviceModel, focalUnit }: CameraSettings) {
  const presets = getPresetsForDevice(deviceModel, focalUnit)
  const [selectedSlot, setSelectedSlot] = useState<'C1' | 'C2' | 'C3' | 'C4' | null>(null)
  const activeTrackName = getDeviceProfile(deviceModel).activeTrackName

  function handleSlotSelect(slot: 'C1' | 'C2' | 'C3' | 'C4') {
    const next = selectedSlot === slot ? null : slot
    setSelectedSlot(next)
    if (next) {
      const target = document.getElementById(`preset-card-${next}`)
      if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }
    }
  }

  return (
    <div className="space-y-5">
      <div data-part="preset-dial" className="rounded-2xl border border-subtle bg-surface p-2 sm:p-2.5">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-bold text-primary">机身模式拨盘槽位</span>
          <span className="font-mono-tech text-[11px] font-medium text-muted">
            {selectedSlot ? `高亮 ${selectedSlot} · 再点恢复总览` : '点击槽位快速定位'}
          </span>
        </div>
        <div role="group" aria-label="C1 至 C4 拨盘槽位" className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {presets.map(({ slot, params }) => {
            const active = selectedSlot === slot
            const short = PRESET_SLOT_SHORT[slot]
            return (
              <button
                key={slot}
                type="button"
                aria-pressed={active}
                onClick={() => handleSlotSelect(slot)}
                className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border border-subtle bg-elevated/60 px-1.5 py-2 text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label"
              >
                <span className="font-mono-tech text-sm leading-none font-black sm:text-base">{slot}</span>
                <span className="text-[11px] leading-tight font-semibold sm:hidden">{short.tiny}</span>
                <span className="hidden text-xs leading-tight font-semibold sm:inline">{short.full}</span>
                <span className="font-mono-tech hidden text-[10px] opacity-75 md:inline">{params.fps}P · {params.colorProfile}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {presets.map(({ id, slot, name, tagline, useCase, params, aiBenefit }) => {
          const highlighted = selectedSlot === slot
          const dimmed = selectedSlot !== null && !highlighted
          const isTele = params.lens === 'tele-60mm'
          const opticPill = formatLensOpticPill(
            params.lens === 'dual-20-60' ? 'wide-20mm' : params.lens,
            deviceModel,
            focalUnit,
          )
          return (
            <article
              key={id}
              id={`preset-card-${slot}`}
              data-highlighted={highlighted || undefined}
              className={`flex flex-col rounded-2xl border bg-surface p-5 transition-opacity ${
                highlighted ? 'border-rec ring-1 ring-rec/40' : 'border-subtle'
              } ${dimmed ? 'opacity-70' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`font-mono-tech shrink-0 rounded-lg px-2.5 py-2 text-lg leading-none font-black ${
                    highlighted ? 'bg-rec text-ink' : 'bg-elevated text-rec-label ring-1 ring-subtle'
                  }`}>
                    {slot}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base leading-snug font-bold">{name}</h2>
                      {highlighted && (
                        <span className="font-mono-tech rounded border border-rec/40 bg-rec/10 px-1.5 py-0.5 text-[10px] leading-none font-bold text-rec-label">
                          当前档位
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-secondary">{tagline}</p>
                  </div>
                </div>
                <GimbalAxisIcon mode={params.gimbalMode} />
              </div>

              <p className="my-3.5 text-sm leading-6 text-secondary">{useCase}</p>

              {/* 3 核心大号等宽 OSD 指标块 */}
              <div data-part="preset-osd-trio" className="grid grid-cols-3 border-y border-subtle">
                <div className="py-3 pr-2.5">
                  <div className="text-[11px] font-medium text-muted">帧率 / 快门</div>
                  <div className="font-mono-tech mt-1 text-sm font-black text-primary sm:text-base">{params.resolution} {params.fps}P</div>
                  <div className="font-mono-tech text-xs font-semibold text-rec-label">{params.shutterLabel}</div>
                </div>
                <div className="border-l border-subtle px-2.5 py-3">
                  <div className="text-[11px] font-medium text-muted">镜头 / 色彩</div>
                  <div className={`font-mono-tech mt-1 text-sm font-black sm:text-base ${isTele ? 'text-tele' : 'text-wide'}`}>
                    {opticPill}
                  </div>
                  <div className="font-mono-tech text-xs font-semibold text-primary">{params.colorProfile}</div>
                </div>
                <div className="border-l border-subtle py-3 pl-2.5">
                  <div className="text-[11px] font-medium text-muted">云台稳定</div>
                  <div className="mt-1 text-sm font-black text-primary sm:text-base">{params.gimbalLabel}</div>
                  <div className="font-mono-tech text-xs font-semibold text-secondary">速度·{params.followSpeed}</div>
                </div>
              </div>

              {/* 次要参数紧凑单行 OSD */}
              <div className="font-mono-tech flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-subtle py-2.5 text-xs text-secondary">
                <span>ISO <b className="text-primary">{params.isoLabel}</b></span>
                <span>WB <b className="text-primary">{params.wbLabel}</b></span>
                <span>ND <b className="text-primary">{params.ndLabel}</b></span>
                <span>{activeTrackName} <b className={params.activeTrack ? 'text-success' : 'text-secondary'}>{params.activeTrack ? '开' : '关'}</b></span>
              </div>

              <p className="mt-3.5 border-l-2 border-success bg-success/5 py-2 pr-3 pl-3.5 text-sm leading-6">
                <b className="mb-0.5 flex items-center gap-1.5 text-xs text-success"><Scissors size={13} />剪辑怎么接</b>
                {aiBenefit}
              </p>
            </article>
          )
        })}
      </div>
    </div>
  )
}

const TROUBLE_META: Record<string, { icon: typeof Zap; pill: string }> = {
  flicker: { icon: Zap, pill: '25p + 1/50s' },
  clipping: { icon: Sun, pill: '降 ISO + ND' },
  log: { icon: Sliders, pill: 'Rec.709 还原' },
  bounce: { icon: Footprints, pill: '屈膝 + 俯仰锁' },
  tele: { icon: Crosshair, pill: '肘贴身 + 框眼' },
  wind: { icon: Wind, pill: '背风 + 毛套' },
}

const PARAM_HIGHLIGHT_RE = /(\d+\/\d+s|\b\d{2,3}p\b|\b\d{2}Hz\b|\b(?:20|40|60)mm\b|\b[123]×\b|D-Log 2|D-Log|Rec\.709|Normal|ISO|ND\d*|ActiveTrack\s*\d\.\d|DJI Mic)/g

function renderHighlightedFix(text: string) {
  return text.split(PARAM_HIGHLIGHT_RE).map((part, idx) => (
    idx % 2 === 1 ? (
      <code key={idx} className="font-mono-tech mx-0.5 rounded bg-elevated px-1.5 py-0.5 text-xs font-bold text-primary ring-1 ring-subtle">
        {part}
      </code>
    ) : part
  ))
}

export function TroubleshootingList({ deviceModel = 'pocket-4p', focalUnit = 'zoom' }: Partial<CameraSettings>) {
  const format = (text: string) => {
    const copy = deviceModel === 'pocket-4'
      ? text.replace('双摄 ND', '单摄 ND').replace('60mm 中焦', '40mm 裁切').replace('60mm', '40mm')
      : text
    return formatFocalText(copy, deviceModel, focalUnit)
  }
  return (
    <section data-part="troubleshooting-cards">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CircleAlert size={18} className="text-warm" aria-hidden="true" />
          6 大翻车急救
        </h2>
        <span className="font-mono-tech text-[11px] font-medium text-muted">SYMPTOM → FIX</span>
      </div>
      <div className="space-y-2.5">
        {TROUBLESHOOTING_ITEMS.map((item, idx) => {
          const meta = TROUBLE_META[item.id] ?? { icon: CircleAlert, pill: '即时处理' }
          const Icon = meta.icon
          return (
            <details
              key={item.id}
              className="group overflow-hidden rounded-xl border border-subtle border-l-2 border-l-warm bg-surface"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-warm/10 text-warm" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm leading-snug font-bold text-primary">
                      <span className="font-mono-tech mr-1.5 text-xs text-warm">0{idx + 1}</span>
                      {format(item.symptom)}
                    </div>
                    <span className="font-mono-tech mt-1 inline-block rounded bg-elevated px-1.5 py-0.5 text-[11px] font-semibold text-warm">
                      {meta.pill}
                    </span>
                  </div>
                </div>
                <ChevronDown size={17} className="shrink-0 text-secondary transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="space-y-2.5 border-t border-subtle px-3.5 pt-3 pb-3.5 text-sm leading-6">
                <p className="text-xs leading-5 text-secondary sm:text-sm sm:leading-6">{item.cause}</p>
                <p className="leading-7 text-primary">
                  <b className="mr-1.5 text-xs font-bold text-warm">秒级处方</b>
                  {renderHighlightedFix(format(item.quickFix))}
                </p>
                <p className="font-mono-tech rounded-lg bg-elevated px-3 py-2 text-xs leading-5 text-tele">
                  {format(item.pocket4pSetting)}
                </p>
              </div>
            </details>
          )
        })}
      </div>
    </section>
  )
}

function Checklist({ checkedChecklistIds, onToggleChecklistItem, onResetChecklist, deviceModel, focalUnit }: FieldToolkitViewProps & CameraSettings) {
  const checklist = getChecklistForDevice(deviceModel, focalUnit)
  const checked = new Set(checkedChecklistIds)
  const count = checklist.filter(item => checked.has(item.id)).length
  const allReady = count === checklist.length && checklist.length > 0

  return (
    <div className="grid items-start gap-7 md:grid-cols-2 md:gap-8">
      <div className="space-y-5">
        <div data-part="checklist-meter" className="rounded-2xl border border-subtle bg-surface px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-bold sm:text-lg">30 秒开机清单</h2>
              <span aria-live="polite" className="font-mono-tech text-sm font-black text-success">
                {count} / {checklist.length}
              </span>
              <span
                data-ready={allReady || undefined}
                className={`font-mono-tech rounded px-1.5 py-0.5 text-[10px] leading-none font-bold ${
                  allReady
                    ? 'bg-success text-ink'
                    : 'bg-elevated text-secondary ring-1 ring-subtle'
                }`}
              >
                {allReady ? 'READY' : 'PRE-FLIGHT'}
              </span>
            </div>
            <button
              type="button"
              onClick={onResetChecklist}
              disabled={!count}
              className="flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-secondary hover:bg-elevated hover:text-primary disabled:opacity-45"
            >
              <RotateCcw size={13} aria-hidden="true" />重置清单
            </button>
          </div>
          <div
            role="progressbar"
            aria-label="开机就绪进度"
            aria-valuemin={0}
            aria-valuemax={checklist.length}
            aria-valuenow={count}
            className="mt-3 grid grid-cols-10 gap-1.5"
          >
            {checklist.map((item, idx) => (
              <span
                key={item.id}
                aria-hidden="true"
                className={`h-2 rounded-sm transition-colors ${
                  idx < count ? 'bg-success' : 'bg-elevated ring-1 ring-subtle'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          {groups.map(([group, title], i) => (
            <div key={group}>
              <div className="mb-1 flex items-center gap-2.5">
                <span className="font-mono-tech text-xs font-black text-rec-label">0{i + 1}</span>
                <h3 className="text-sm font-bold text-primary">{title}</h3>
                <span className="h-px flex-1 bg-subtle" aria-hidden="true" />
              </div>
              <div className="divide-y divide-subtle border-b border-subtle">
                {checklist.filter(item => item.group === group).map(({ id, label, detail }) => {
                  const isDone = checked.has(id)
                  return (
                    <label
                      key={id}
                      className="flex min-h-11 cursor-pointer items-start gap-3 py-3 transition-colors"
                    >
                      <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
                        <input
                          type="checkbox"
                          checked={isDone}
                          onChange={() => onToggleChecklistItem(id)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className="grid size-5 place-items-center rounded-md border border-strong bg-surface text-transparent transition-colors peer-checked:border-success peer-checked:bg-success peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rec-label"
                        >
                          <Check size={13} strokeWidth={3} />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm leading-snug font-bold transition-colors ${isDone ? 'text-secondary line-through' : 'text-primary'}`}>
                          {label}
                        </span>
                        <span className={`mt-1 block text-xs leading-5 font-normal ${isDone ? 'text-muted' : 'text-secondary'}`}>
                          {detail}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <TroubleshootingList deviceModel={deviceModel} focalUnit={focalUnit} />
    </div>
  )
}

export function FieldToolkitView(props: FieldToolkitViewProps) {
  const camera = { deviceModel: props.deviceModel ?? 'pocket-4p', focalUnit: props.focalUnit ?? 'zoom' }
  const [tab, setTab] = useState<typeof tabs[number]>(tabs[0])
  return (
    <section className="space-y-6 pt-1 sm:pt-4">
      <div className="space-y-3">
        <h1 className="text-xl font-bold sm:text-2xl">现场工具</h1>
        <div role="group" aria-label="选择现场工具" className="flex gap-6 overflow-x-auto border-b border-subtle">
          {tabs.map(label => (
            <button
              type="button"
              key={label}
              aria-pressed={tab === label}
              onClick={() => setTab(label)}
              className="relative min-h-11 shrink-0 whitespace-nowrap pb-2.5 pt-1 text-sm font-semibold text-secondary hover:text-primary aria-pressed:font-bold aria-pressed:text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-pressed:after:bg-primary"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div hidden={tab !== tabs[0]}><NdCalculator {...camera} /></div>
      <div hidden={tab !== tabs[1]}><TimelapseCalculator /></div>
      {tab === tabs[2] && <PresetCards {...camera} />}
      {tab === tabs[3] && <Checklist {...props} {...camera} />}
    </section>
  )
}
