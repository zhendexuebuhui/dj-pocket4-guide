import { useState, type ReactNode } from 'react'
import { ChevronDown, CircleAlert, RotateCcw, Scissors } from 'lucide-react'
import {
  calculateFieldExposure, CAMERA_PRESETS, LIGHTING_OPTIONS,
  PRESHOOT_CHECKLIST, TROUBLESHOOTING_ITEMS,
} from '../../data/presets'
import type { LightingCondition, SingleLens } from '../../types/guide'

interface FieldToolkitViewProps {
  checkedChecklistIds: readonly string[]
  onToggleChecklistItem: (id: string) => void
  onResetChecklist: () => void
}

const tabs = ['ND 速算器', 'C1–C4 预设', '30秒清单 & 急救'] as const
const lenses = [
  { id: 'wide-20mm', label: '20mm', sub: 'f/2.0' },
  { id: 'wide-40mm', label: '40mm', sub: '2×' },
  { id: 'tele-60mm', label: '60mm', sub: 'f/1.8' },
] as const
const groups = [
  ['preparation', '机身准备'], ['capture', '拍摄设置'], ['backup', '回放与备份'],
] as const

function Selector({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{title}</legend>
      <div className="grid grid-cols-3 gap-2">{children}</div>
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

function NdCalculator() {
  const [lens, setLens] = useState<SingleLens>('wide-20mm')
  const [fps, setFps] = useState(24)
  const [lighting, setLighting] = useState<LightingCondition>('bright-day')
  const result = calculateFieldExposure({ lens, fps, lighting })
  const warning = fps === 240 && lens === 'tele-60mm' ? '60mm 的 4K 慢动作最高 200fps。拍 4K/240fps 请切到 20mm。'
    : fps > 60 && lens === 'wide-40mm' ? '慢动作不支持 2× 裁切。请用 1× 录制，再在后期裁切。'
    : null

  return <div className="grid items-start gap-5 md:grid-cols-2 md:gap-8">
    <div className="space-y-5">
      <Selector title="拍摄焦段">
        {lenses.map(item => <button type="button" key={item.id} onClick={() => setLens(item.id)}
          aria-pressed={lens === item.id} data-tele={item.id === 'tele-60mm'}
          className={`${choice} font-mono-tech py-2 aria-pressed:border-wide aria-pressed:bg-wide/5 aria-pressed:text-wide data-[tele=true]:aria-pressed:border-tele data-[tele=true]:aria-pressed:bg-tele/5 data-[tele=true]:aria-pressed:text-tele`}>
          {item.label} <span className="block text-xs sm:inline">{item.sub}</span>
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
        <span>180° 快门</span><span>{lenses.find(item => item.id === lens)?.label}　{fps} FPS</span>
      </div>
      <div className="my-4 flex flex-wrap items-end gap-2">
        <h2 className="font-mono-tech text-4xl font-black tracking-tight sm:text-5xl">{result.recommendedNd}</h2>
        <span className="mb-1 text-sm font-bold text-secondary">减光 {result.ndStops} 档</span>
      </div>
      {warning && <p className="mb-3 flex gap-2 text-sm leading-6 text-warm"><CircleAlert size={16} className="mt-1 shrink-0"/>仅作曝光参考。{warning}</p>}
      <div className="text-primary">
        <Telemetry entries={[
          ['建议快门', result.targetShutterLabel], ['ISO 参考', result.recommendedIso],
          ['白平衡起点', result.recommendedWb], ['色彩模式', result.colorSuggestion],
        ]}/>
      </div>
      <p className="border-t border-strong pt-3 text-xs leading-5 text-secondary">{result.apertureNote}</p>
      <p className="mt-3 text-sm leading-6 font-bold text-warm">{result.fieldMantra}</p>
    </section>
    <p className="text-xs leading-5 text-secondary md:col-span-2">按 ISO 100 和典型光照估算，现场以人脸与高光纹理为准。D-Log 2 自动曝光从 ISO 400 起，亮处可能需再减 2 档。24fps 理论快门为 1/48s，实拍可选 1/50s。灯下先试录检查频闪。</p>
  </div>
}

function PresetCards() {
  return <div className="grid gap-4 md:grid-cols-2">
    <p className="text-sm leading-6 text-secondary md:col-span-2">C1–C4 是本指南的四套参数组合。按现场光线微调 ISO、白平衡与 ND，再存入机身可用的自定义档。</p>
    {CAMERA_PRESETS.map(({ id, slot, name, tagline, useCase, params, aiBenefit }) => (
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
          ['ActiveTrack 8.0', params.activeTrack ? '开启' : '关闭'],
          ['减光镜', params.ndLabel],
        ]}/>
        <p className="mt-auto rounded-xl bg-success/5 p-3 text-sm leading-6">
          <b className="flex items-center gap-1.5 text-success"><Scissors size={15}/>AI 剪辑</b>{aiBenefit}
        </p>
      </article>
    ))}
  </div>
}

export function TroubleshootingList() {
  return <section>
    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><CircleAlert size={18} className="text-warm"/>6 大翻车急救</h2>
    <div className="divide-y divide-subtle rounded-2xl border border-strong bg-surface px-4">
      {TROUBLESHOOTING_ITEMS.map(item => (
        <details key={item.id} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-bold">
            {item.symptom}<ChevronDown size={17} className="shrink-0 text-secondary group-open:rotate-180"/>
          </summary>
          <div className="space-y-2 pb-4 text-sm leading-6">
            <p className="text-secondary">{item.cause}</p>
            <p><b className="text-warm">现场处理　</b>{item.quickFix}</p>
            <p className="font-mono-tech rounded-lg bg-elevated p-2 text-xs leading-5 text-tele">{item.pocket4pSetting}</p>
          </div>
        </details>
      ))}
    </div>
  </section>
}

function Checklist({ checkedChecklistIds, onToggleChecklistItem, onResetChecklist }: FieldToolkitViewProps) {
  const checked = new Set(checkedChecklistIds)
  const count = PRESHOOT_CHECKLIST.filter(item => checked.has(item.id)).length
  return <div className="grid items-start gap-7 md:grid-cols-2">
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">30 秒检查 <span aria-live="polite" className="font-mono-tech text-success">{count} / {PRESHOOT_CHECKLIST.length}</span></h2>
        <button type="button" onClick={onResetChecklist} disabled={!count} className="flex min-h-11 items-center gap-1 text-sm text-secondary disabled:opacity-50">
          <RotateCcw size={14}/>重置清单
        </button>
      </div>
      {groups.map(([group, title], i) => (
        <fieldset key={group} className="rounded-2xl border border-subtle bg-surface px-4">
          <legend className="px-1 text-sm font-bold"><span className="font-mono-tech mr-2 text-rec-label">0{i+1}</span>{title}</legend>
          {PRESHOOT_CHECKLIST.filter(item => item.group === group).map(({ id, label, detail }) => (
            <label key={id} className="flex cursor-pointer items-start gap-3 border-b border-subtle py-3 last:border-0">
              <input type="checkbox" checked={checked.has(id)} onChange={() => onToggleChecklistItem(id)} className="mt-0.5 size-5 shrink-0 accent-rec"/>
              <span className="text-sm font-bold">{label}<span className="mt-1 block text-xs leading-5 font-normal text-secondary">{detail}</span></span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
    <TroubleshootingList/>
  </div>
}

export function FieldToolkitView(props: FieldToolkitViewProps) {
  const [tab, setTab] = useState<typeof tabs[number]>(tabs[0])
  return <section className="space-y-5 pt-2 sm:pt-6">
    <h1 className="text-2xl font-bold sm:text-3xl">现场工具</h1>
    <div role="group" aria-label="选择现场工具" className="grid grid-cols-[1fr_1fr_1.35fr] gap-1 rounded-2xl border border-strong bg-surface p-1">
      {tabs.map(label => <button type="button" key={label} aria-pressed={tab === label} onClick={() => setTab(label)}
        className="min-h-11 rounded-xl px-1 text-xs font-bold text-secondary aria-pressed:bg-rec aria-pressed:text-ink sm:text-sm">{label}</button>)}
    </div>
    <div hidden={tab !== tabs[0]}><NdCalculator/></div>
    {tab === tabs[1] && <PresetCards/>}
    {tab === tabs[2] && <Checklist {...props}/>}
  </section>
}
