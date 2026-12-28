import { useState, type ReactNode } from 'react'
import { ChevronDown, CircleAlert, RotateCcw, Scissors } from 'lucide-react'
import {
  calculateFieldExposure, calculateTimelapse, getPresetsForDevice, LIGHTING_OPTIONS, TIMELAPSE_SUBJECT_OPTIONS,
  PRESHOOT_CHECKLIST, TROUBLESHOOTING_ITEMS,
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
const groups = [
  ['preparation', '机身准备'], ['capture', '拍摄设置'], ['backup', '回放与备份'],
] as const

function Selector({ title, children, columns = 'grid-cols-3' }: { title: string; children: ReactNode; columns?: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{title}</legend>
      <div className={`grid gap-2 ${columns}`}>{children}</div>
    </fieldset>
  )
}

function Telemetry({ entries }: { entries: [string, string][] }) {
  return <dl className="grid grid-cols-2 gap-x-4">
    {entries.map(([key, value]) => (
      <div key={key} className="border-t border-strong py-3">
        <dt className="mb-1 text-xs text-secondary">{key}</dt>
        <dd className="font-mono-tech text-sm leading-6 font-bold">{value}</dd>
      </div>
    ))}
  </dl>
}

const choice = 'min-h-11 rounded-xl border border-strong bg-surface text-sm font-bold text-secondary aria-pressed:border-rec aria-pressed:bg-rec/10 aria-pressed:text-rec-label'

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

  return <div className="grid items-start gap-5 md:grid-cols-2 md:gap-8">
    <div className="space-y-5">
      <Selector title="拍摄焦段" columns={dual ? 'grid-cols-3' : 'grid-cols-2'}>
        {lenses.filter(id => dual || id !== 'tele-60mm').map(id => <button type="button" key={id} onClick={() => setLens(id)}
          aria-pressed={lens === id} data-tele={id === 'tele-60mm'}
          className={`${choice} font-mono-tech py-2 aria-pressed:border-wide aria-pressed:bg-wide/5 aria-pressed:text-wide data-[tele=true]:aria-pressed:border-tele data-[tele=true]:aria-pressed:bg-tele/5 data-[tele=true]:aria-pressed:text-tele`}>
          {formatLensOpticPill(id, deviceModel, focalUnit)}
        </button>)}
      </Selector>
      <Selector title="帧率 · FPS">
        {[24, 25, 30, 60, 120, 240].map(value => <button type="button" key={value} aria-pressed={value === fps}
          onClick={() => setFps(value)} className={`${choice} font-mono-tech`}>{value}</button>)}
      </Selector>
      <Selector title="现场光线">
        {LIGHTING_OPTIONS.map(item => <button type="button" key={item.id} onClick={() => setLighting(item.id)}
          aria-pressed={lighting === item.id} className={choice}>{item.label}</button>)}
      </Selector>
    </div>
    <section aria-live="polite" className="vf-corners rounded-2xl border border-strong bg-surface px-7 py-6 text-rec-label">
      <div className="font-mono-tech flex items-center justify-between gap-1 text-xs font-bold text-secondary">
        <span>180° 快门</span><span>{formatLensOpticPill(lens, deviceModel, focalUnit).split(' ')[0]}　{fps} FPS</span>
      </div>
      <div className="my-4 flex flex-wrap items-end gap-2">
        <h2 className="font-mono-tech text-4xl font-black tracking-tight sm:text-5xl">{result.recommendedNd}</h2>
        <span className="mb-1 text-sm font-bold text-secondary">减光 {result.ndStops} 档</span>
      </div>
      {warning && <p className="mb-3 flex gap-2 text-sm leading-6 text-warm"><CircleAlert size={16} className="mt-1 shrink-0"/>仅作曝光参考。{format(warning)}</p>}
      <div className="text-primary">
        <Telemetry entries={[
          ['建议快门', result.targetShutterLabel], ['ISO 参考', result.recommendedIso],
          ['白平衡起点', result.recommendedWb], ['色彩模式', result.colorSuggestion],
        ]}/>
      </div>
      <p className="border-t border-strong pt-3 text-xs leading-5 text-secondary">{format(result.apertureNote)}</p>
      <p className="mt-3 text-sm leading-6 font-bold text-warm">{result.fieldMantra}</p>
    </section>
    <p className="text-xs leading-5 text-secondary md:col-span-2">按 ISO 100 和典型光照估算，现场以人脸与高光纹理为准。{dual && 'D-Log 2 自动曝光从 ISO 400 起，亮处可能需再减 2 档。'}24fps 理论快门为 1/48s，实拍可选 1/50s。灯下先试录检查频闪。</p>
  </div>
}

function TimelapseCalculator() {
  const [subject, setSubject] = useState<TimelapseSubject>('traffic')
  const [outputSec, setOutputSec] = useState(8)
  const [outputFps, setOutputFps] = useState<TimelapseCalculationInput['outputFps']>(25)
  const result = calculateTimelapse({ subject, outputSec, outputFps })

  return <div className="grid items-start gap-5 md:grid-cols-2 md:gap-8">
    <div className="space-y-5">
      <Selector title="拍摄题材" columns="grid-cols-2">
        {TIMELAPSE_SUBJECT_OPTIONS.map(({ id, label }) => <button key={id} type="button" className={choice}
          aria-pressed={subject === id} onClick={() => setSubject(id)}>{label}</button>)}
      </Selector>
      <Selector title="目标成片时长" columns="grid-cols-4">
        {[5, 8, 12, 15].map(sec => <button key={sec} type="button" className={choice}
          aria-pressed={outputSec === sec} onClick={() => setOutputSec(sec)}>{sec}s</button>)}
      </Selector>
      <Selector title="输出帧率">
        {([24, 25, 30] as const).map(fps => <button key={fps} type="button" className={choice}
          aria-pressed={outputFps === fps} onClick={() => setOutputFps(fps)}>{fps}fps</button>)}
      </Selector>
    </div>
    <section aria-live="polite" aria-label="延时拍摄计划" className="vf-corners rounded-2xl border border-strong bg-surface px-7 py-6 text-rec-label">
      <div className="flex items-center justify-between text-xs font-bold text-secondary">
        <h2>预计拍摄耗时</h2><span className="font-mono-tech">{outputSec}s · {outputFps} FPS</span>
      </div>
      <p className="my-4 text-sm font-bold"><b className="font-mono-tech text-5xl tracking-tight">{result.shootDurationMin}</b> 分钟</p>
      <div className="text-primary">
        <Telemetry entries={[
          [subject === 'hyperlapse-walk' ? '等效采样间隔' : '拍摄间隔', `${result.intervalSec}s`],
          ['总帧数', `${result.totalFrames} 帧`], ['建议模式', result.recommendedMode], ['推荐快门', result.recommendedShutter],
        ]}/>
      </div>
      <p className="border-t border-strong pt-3 text-sm leading-6 text-secondary"><b>ND 建议　</b>{result.ndAdvice}</p>
      <p className="mt-3 text-sm leading-6 font-bold text-warm">{result.fieldTip}</p>
    </section>
    <p className="text-xs leading-5 text-secondary md:col-span-2">总帧数 = 成片秒数 × 输出帧率。拍摄分钟数 = 总帧数 × 间隔秒数 ÷ 60。24fps 按后期时间线计算，机内帧率以当前模式为准。</p>
  </div>
}

function PresetCards({ deviceModel, focalUnit }: CameraSettings) {
  return <div className="grid gap-4 md:grid-cols-2">
    <p className="text-sm leading-6 text-secondary md:col-span-2">C1–C4 是本指南的四套参数组合。按现场光线微调 ISO、白平衡与 ND，再存入机身可用的自定义档。</p>
    {getPresetsForDevice(deviceModel, focalUnit).map(({ id, slot, name, tagline, useCase, params, aiBenefit }) => (
      <article key={id} className="flex flex-col rounded-2xl border border-subtle bg-surface p-5">
        <div className="flex items-start gap-3">
          <span className="font-mono-tech rounded-lg bg-rec px-2.5 py-2 text-lg font-black text-ink">{slot}</span>
          <div><h2 className="font-bold">{name}</h2><p className="mt-1 text-xs text-secondary">{tagline}</p></div>
        </div>
        <p className="my-4 text-sm leading-6">{useCase}</p>
        <Telemetry entries={[
          ['镜头', params.lensLabel], ['画质', `${params.resolution} / ${params.fps}fps`],
          ['快门', params.shutterLabel], ['ISO', params.isoLabel],
          ['白平衡', params.wbLabel], ['色彩', params.colorProfile],
          ['云台', `${params.gimbalLabel} · ${params.followSpeed}`],
          [getDeviceProfile(deviceModel).activeTrackName, params.activeTrack ? '开启' : '关闭'],
          ['减光镜', params.ndLabel],
        ]}/>
        <p className="mt-auto rounded-xl bg-success/5 p-3 text-sm leading-6">
          <b className="flex items-center gap-1.5 text-success"><Scissors size={15}/>AI 剪辑</b>{aiBenefit}
        </p>
      </article>
    ))}
  </div>
}

export function TroubleshootingList({ deviceModel = 'pocket-4p', focalUnit = 'zoom' }: Partial<CameraSettings>) {
  const format = (text: string) => {
    const copy = deviceModel === 'pocket-4'
      ? text.replace('双摄 ND', '单摄 ND').replace('60mm 中焦', '40mm 裁切').replace('60mm', '40mm')
      : text
    return formatFocalText(copy, deviceModel, focalUnit)
  }
  return <section>
    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><CircleAlert size={18} className="text-warm"/>6 大翻车急救</h2>
    <div className="divide-y divide-subtle rounded-2xl border border-strong bg-surface px-4">
      {TROUBLESHOOTING_ITEMS.map(item => (
        <details key={item.id} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold">
            {format(item.symptom)}<ChevronDown size={17} className="shrink-0 text-secondary group-open:rotate-180"/>
          </summary>
          <div className="space-y-2 pb-4 text-sm leading-6">
            <p className="text-secondary">{item.cause}</p>
            <p><b className="text-warm">现场处理　</b>{format(item.quickFix)}</p>
            <p className="font-mono-tech rounded-lg bg-elevated p-2 text-xs leading-5 text-tele">{format(item.pocket4pSetting)}</p>
          </div>
        </details>
      ))}
    </div>
  </section>
}

function Checklist({ checkedChecklistIds, onToggleChecklistItem, onResetChecklist, deviceModel, focalUnit }: FieldToolkitViewProps & CameraSettings) {
  const profile = getDeviceProfile(deviceModel)
  const checklist = PRESHOOT_CHECKLIST.map(item => {
    switch (item.id) {
      case 'glass': return { ...item, label: profile.hasTelephoto ? item.label : '擦净主摄镜头' }
      case 'filter': return { ...item, label: `检查${profile.filterTypeLabel}`, detail: profile.hasTelephoto ? item.detail : '对准主摄，确认吸牢、无暗角。入夜先摘下。' }
      case 'color': return profile.hasTelephoto ? item : { ...item, detail: '对着主光下的灰卡定白平衡，同场景统一色彩模式。' }
      case 'highlight': return { ...item, detail: formatFocalText(`20mm 和 ${profile.hasTelephoto ? '60mm' : '40mm'} 各看一次，白衣仍要看得出褶皱。`, deviceModel, focalUnit) }
      case 'focus': return { ...item, detail: `用 ${profile.activeTrackName} 框选人物，让人走两步，确认跟踪框稳定且眼睛清晰。` }
      default: return item
    }
  })
  const checked = new Set(checkedChecklistIds)
  const count = checklist.filter(item => checked.has(item.id)).length
  return <div className="grid items-start gap-7 md:grid-cols-2">
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">30 秒检查 <span aria-live="polite" className="font-mono-tech text-success">{count} / {checklist.length}</span></h2>
        <button type="button" onClick={onResetChecklist} disabled={!count} className="flex min-h-11 items-center gap-1 text-sm text-secondary disabled:opacity-50">
          <RotateCcw size={14}/>重置清单
        </button>
      </div>
      {groups.map(([group, title], i) => (
        <fieldset key={group} className="rounded-2xl border border-subtle bg-surface px-4">
          <legend className="px-1 text-sm font-bold"><span className="font-mono-tech mr-2 text-rec-label">0{i+1}</span>{title}</legend>
          {checklist.filter(item => item.group === group).map(({ id, label, detail }) => (
            <label key={id} className="flex cursor-pointer items-start gap-3 border-b border-subtle py-3 last:border-0">
              <input type="checkbox" checked={checked.has(id)} onChange={() => onToggleChecklistItem(id)} className="mt-0.5 size-5 shrink-0 accent-rec"/>
              <span className="text-sm font-bold">{label}<span className="mt-1 block text-xs leading-5 font-normal text-secondary">{detail}</span></span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
    <TroubleshootingList deviceModel={deviceModel} focalUnit={focalUnit}/>
  </div>
}

export function FieldToolkitView(props: FieldToolkitViewProps) {
  const camera = { deviceModel: props.deviceModel ?? 'pocket-4p', focalUnit: props.focalUnit ?? 'zoom' }
  const [tab, setTab] = useState<typeof tabs[number]>(tabs[0])
  return <section className="space-y-5 pt-2 sm:pt-6">
    <h1 className="text-2xl font-bold sm:text-3xl">现场工具</h1>
    <div role="group" aria-label="选择现场工具" className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-2xl border border-strong bg-surface p-1">
      {tabs.map(label => <button type="button" key={label} aria-pressed={tab === label} onClick={() => setTab(label)}
        className="min-h-11 rounded-xl px-1 text-xs font-bold text-secondary aria-pressed:bg-rec aria-pressed:text-ink sm:text-sm">{label}</button>)}
    </div>
    <div hidden={tab !== tabs[0]}><NdCalculator {...camera}/></div>
    <div hidden={tab !== tabs[1]}><TimelapseCalculator/></div>
    {tab === tabs[2] && <PresetCards {...camera}/>}
    {tab === tabs[3] && <Checklist {...props} {...camera}/>}
  </section>
}
