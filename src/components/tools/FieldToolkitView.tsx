import { useState, type ReactNode } from 'react'
import { ChevronDown, CircleAlert, RotateCcw, Scissors } from 'lucide-react'
import {
  calculateFieldExposure, calculateTimelapse, getPresetsForDevice, LIGHTING_OPTIONS, TIMELAPSE_SUBJECT_OPTIONS,
  getChecklistForDevice, TROUBLESHOOTING_ITEMS,
} from '../../data/presets'
import { formatFocalText, formatLensOpticPill, getDeviceProfile, resolveSingleLensForDevice } from '../../data/deviceProfiles'
import type { DeviceModel, FocalUnit, LightingCondition, SingleLens, TimelapseCalculationInput, TimelapseSubject } from '../../types/guide'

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

function Telemetry({ entries }: { entries: [string, string][] }) {
  return (
    <dl className="grid grid-cols-2 border-y border-subtle">
      {entries.map(([key, value], idx) => (
        <div
          key={key}
          className={`py-3 ${idx % 2 === 1 ? 'border-l border-subtle pl-4' : 'pr-4'} ${idx >= 2 ? 'border-t border-subtle' : ''}`}
        >
          <dt className="mb-1 text-xs text-secondary">{key}</dt>
          <dd className="font-mono-tech text-sm leading-6 font-bold text-primary">{value}</dd>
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

const choice = 'min-h-11 rounded-xl border border-strong bg-surface text-sm font-bold text-secondary hover:border-strong hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label'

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

function TimelapseCalculator() {
  const [subject, setSubject] = useState<TimelapseSubject>('traffic')
  const [outputSec, setOutputSec] = useState(8)
  const [outputFps, setOutputFps] = useState<TimelapseCalculationInput['outputFps']>(25)
  const result = calculateTimelapse({ subject, outputSec, outputFps })
  const compressionRatio = Math.max(1, Math.round((result.shootDurationMin * 60) / outputSec))
  const outputPct = Math.max(8, Math.min(36, Math.round(100 / Math.log2(compressionRatio + 2))))

  return (
    <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
      <div className="space-y-5">
        <Selector title="拍摄题材" columns="grid-cols-2">
          {TIMELAPSE_SUBJECT_OPTIONS.map(({ id, label }) => (
            <button key={id} type="button" className={choice} aria-pressed={subject === id} onClick={() => setSubject(id)}>
              {label}
            </button>
          ))}
        </Selector>
        <Selector title="目标成片时长" columns="grid-cols-4">
          {[5, 8, 12, 15].map(sec => (
            <button key={sec} type="button" className={`${choice} font-mono-tech`} aria-pressed={outputSec === sec} onClick={() => setOutputSec(sec)}>
              {sec}s
            </button>
          ))}
        </Selector>
        <Selector title="输出帧率">
          {([24, 25, 30] as const).map(fps => (
            <button key={fps} type="button" className={`${choice} font-mono-tech`} aria-pressed={outputFps === fps} onClick={() => setOutputFps(fps)}>
              {fps}fps
            </button>
          ))}
        </Selector>
      </div>

      <section aria-live="polite" aria-label="延时拍摄计划" className="vf-corners rounded-2xl border border-strong bg-surface px-6 py-6 text-rec-label sm:px-7">
        <div className="flex items-center justify-between text-xs font-bold text-secondary">
          <h2>预计拍摄耗时</h2>
          <span className="font-mono-tech">{outputSec}s · {outputFps} FPS</span>
        </div>
        <p className="mt-4 mb-3 text-sm font-bold">
          <b className="font-mono-tech text-5xl tracking-tight">{result.shootDurationMin}</b> 分钟
        </p>

        <div data-part="compression-bar" className="mb-5 rounded-xl bg-elevated/80 px-3.5 py-2.5 text-primary">
          <div className="font-mono-tech flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-secondary">实拍 {result.shootDurationMin} 分钟</span>
            <span className="text-rec-label">成片 {outputSec}s · {compressionRatio}×</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas/60 ring-1 ring-subtle">
              <div className="h-full bg-rec/25" style={{ width: '100%' }} />
            </div>
            <span className="font-mono-tech text-[10px] text-muted">→</span>
            <div className="h-2 overflow-hidden rounded-full bg-rec" style={{ width: `${outputPct}%` }} />
          </div>
        </div>

        <Telemetry entries={[
          [subject === 'hyperlapse-walk' ? '等效采样间隔' : '拍摄间隔', `${result.intervalSec}s`],
          ['总帧数', `${result.totalFrames} 帧`],
          ['建议模式', result.recommendedMode],
          ['推荐快门', result.recommendedShutter],
        ]} />
        <p className="pt-3 text-sm leading-6 text-secondary"><b className="text-primary">ND 建议　</b>{result.ndAdvice}</p>
        <p className="mt-3 border-l-2 border-rec pl-3 text-sm leading-6 font-bold text-primary">{result.fieldTip}</p>
      </section>
    </div>
  )
}

function PresetCards({ deviceModel, focalUnit }: CameraSettings) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {getPresetsForDevice(deviceModel, focalUnit).map(({ id, slot, name, tagline, useCase, params, aiBenefit }) => (
        <article key={id} className="flex flex-col rounded-2xl border border-subtle bg-surface p-5">
          <div className="flex items-start gap-3">
            <span className="font-mono-tech rounded-lg bg-rec px-2.5 py-2 text-lg font-black text-ink">{slot}</span>
            <div>
              <h2 className="font-bold">{name}</h2>
              <p className="mt-1 text-xs text-secondary">{tagline}</p>
            </div>
          </div>
          <p className="my-4 text-sm leading-6 text-secondary">{useCase}</p>
          <Telemetry entries={[
            ['镜头', params.lensLabel], ['画质', `${params.resolution} / ${params.fps}fps`],
            ['快门', params.shutterLabel], ['ISO', params.isoLabel],
            ['白平衡', params.wbLabel], ['色彩', params.colorProfile],
            ['云台', `${params.gimbalLabel} · ${params.followSpeed}`],
            [getDeviceProfile(deviceModel).activeTrackName, params.activeTrack ? '开启' : '关闭'],
            ['减光镜', params.ndLabel],
          ]} />
          <p className="mt-4 border-l-2 border-success bg-success/5 py-2.5 pr-3 pl-3.5 text-sm leading-6">
            <b className="mb-0.5 flex items-center gap-1.5 text-success"><Scissors size={14} />剪辑怎么接</b>
            {aiBenefit}
          </p>
        </article>
      ))}
    </div>
  )
}

export function TroubleshootingList({ deviceModel = 'pocket-4p', focalUnit = 'zoom' }: Partial<CameraSettings>) {
  const format = (text: string) => {
    const copy = deviceModel === 'pocket-4'
      ? text.replace('双摄 ND', '单摄 ND').replace('60mm 中焦', '40mm 裁切').replace('60mm', '40mm')
      : text
    return formatFocalText(copy, deviceModel, focalUnit)
  }
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><CircleAlert size={18} className="text-warm" />6 大翻车急救</h2>
      <div className="divide-y divide-subtle border-y border-subtle">
        {TROUBLESHOOTING_ITEMS.map(item => (
          <details key={item.id} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold">
              {format(item.symptom)}
              <ChevronDown size={17} className="shrink-0 text-secondary transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-2 pb-4 text-sm leading-6">
              <p className="text-secondary">{item.cause}</p>
              <p><b className="text-warm">现场处理　</b>{format(item.quickFix)}</p>
              <p className="font-mono-tech rounded-lg bg-elevated px-3 py-2 text-xs leading-5 text-tele">{format(item.pocket4pSetting)}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}

function Checklist({ checkedChecklistIds, onToggleChecklistItem, onResetChecklist, deviceModel, focalUnit }: FieldToolkitViewProps & CameraSettings) {
  const checklist = getChecklistForDevice(deviceModel, focalUnit)
  const checked = new Set(checkedChecklistIds)
  const count = checklist.filter(item => checked.has(item.id)).length
  return (
    <div className="grid items-start gap-7 md:grid-cols-2">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">30 秒检查 <span aria-live="polite" className="font-mono-tech text-success">{count} / {checklist.length}</span></h2>
          <button type="button" onClick={onResetChecklist} disabled={!count} className="flex min-h-11 items-center gap-1 text-sm text-secondary hover:text-primary disabled:opacity-50">
            <RotateCcw size={14} />重置清单
          </button>
        </div>
        {groups.map(([group, title], i) => (
          <fieldset key={group} className="border-t border-subtle pt-3">
            <legend className="mb-1 text-sm font-bold">
              <span className="font-mono-tech mr-2 text-rec-label">0{i + 1}</span>{title}
            </legend>
            {checklist.filter(item => item.group === group).map(({ id, label, detail }) => (
              <label key={id} className="flex cursor-pointer items-start gap-3 border-b border-subtle py-3 last:border-0">
                <input type="checkbox" checked={checked.has(id)} onChange={() => onToggleChecklistItem(id)} className="mt-0.5 size-5 shrink-0 accent-rec" />
                <span className="text-sm font-bold">{label}<span className="mt-1 block text-xs leading-5 font-normal text-secondary">{detail}</span></span>
              </label>
            ))}
          </fieldset>
        ))}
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
