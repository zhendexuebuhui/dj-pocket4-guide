import { useRouter, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, ScrollView, Text, View } from '@tarojs/components'
import { useState } from 'react'
import {
  calculateFieldExposure, calculateTimelapse, getChecklistForDevice, getPresetsForDevice,
  LIGHTING_OPTIONS, TIMELAPSE_SUBJECT_OPTIONS,
} from '@shared/data/presets'
import { formatFocalText, formatLensOpticPill, getDeviceProfile, resolveSingleLensForDevice } from '@shared/data/deviceProfiles'
import type { LightingCondition, ShotParams, SingleLens, TimelapseCalculationInput, TimelapseSubject } from '@shared/types/guide'
import Icon, { type IconName } from '../../components/Icon'
import Shell from '../../components/Shell'
import Troubleshooting from '../../components/Troubleshooting'
import { useGuide } from '../../state'

const tabs = ['ND 速算器', '延时速算', 'C1–C4 预设', '30秒清单 & 急救']
const lenses: SingleLens[] = ['wide-20mm', 'wide-40mm', 'tele-60mm']
const fpsValues = [24, 25, 30, 60, 120, 240] as const
const groups = [['preparation', '机身准备'], ['capture', '拍摄设置'], ['backup', '回放与备份']] as const

const EV_VISUAL: Record<LightingCondition, { label: string; color: string }> = {
  'harsh-sun': { label: 'EV15', color: '#FDE68A' },
  'bright-day': { label: 'EV14', color: '#E8B772' },
  overcast: { label: 'EV12', color: '#94A3B8' },
  'golden-hour': { label: 'EV10', color: '#D97736' },
  'indoor-bright': { label: 'EV8', color: '#64748B' },
  'night-neon': { label: 'EV5', color: '#334155' },
}

const TIMELAPSE_INTERVALS = [0.5, 1, 2, 4, 5, 10] as const
const TIMELAPSE_SUBJECT_META: Record<TimelapseSubject, {
  defaultInterval: typeof TIMELAPSE_INTERVALS[number]
  speedBars: number
  hint: string
  icon: IconName
  activeIcon: IconName
}> = {
  traffic: { defaultInterval: 1, speedBars: 3, hint: '1s · 静态', icon: 'traffic', activeIcon: 'traffic-on' },
  clouds: { defaultInterval: 2, speedBars: 2, hint: '2s · 轨迹', icon: 'clouds', activeIcon: 'clouds-on' },
  sunset: { defaultInterval: 4, speedBars: 1, hint: '4s · 缓变', icon: 'sunset', activeIcon: 'sunset-on' },
  'hyperlapse-walk': { defaultInterval: 1, speedBars: 4, hint: '1s · 移动', icon: 'walk', activeIcon: 'walk-on' },
}

const PRESET_SLOT_SHORT: Record<'C1' | 'C2' | 'C3' | 'C4', string> = {
  C1: '叙事',
  C2: '升格',
  C3: '人像',
  C4: '夜景',
}

function FovFan({ lens, active }: { lens: SingleLens; active: boolean }) {
  const kind = lens === 'wide-20mm' ? 'fov-wide' : lens === 'wide-40mm' ? 'fov-mid' : 'fov-tele'
  return <View className={'fov-fan ' + kind + (active ? ' on' : '')}>
    <View className="fov-wedge" />
    <View className="fov-ray fov-ray-l" />
    <View className="fov-ray fov-ray-r" />
    <View className="fov-axis" />
    <View className="fov-dot" />
  </View>
}

function TickRuler({ activeIdx, slots = 6 }: { activeIdx: number; slots?: number }) {
  const total = slots * 4 + 1
  return <View className="dial-ticks">
    {Array.from({ length: total }, (_, i) => {
      const isCenter = i % 4 === 2
      const isEdge = i % 4 === 0
      const isActive = i === activeIdx * 4 + 2
      const cls = isActive ? 'tick active' : isCenter ? 'tick major' : isEdge ? 'tick mid' : 'tick'
      return <View key={i} className={cls} />
    })}
  </View>
}

function ShutterDisc({ shutterLabel }: { shutterLabel: string }) {
  return <View className="shutter-disc-wrap">
    <View className="shutter-disc">
      <View className="shutter-half" />
      <View className="shutter-tick t0" />
      <View className="shutter-tick t90" />
      <View className="shutter-tick t180" />
      <View className="shutter-tick t270" />
      <View className="shutter-hub" />
    </View>
    <Text className="mono shutter-caption">{shutterLabel} · 180°</Text>
  </View>
}

function GimbalAxis({ mode }: { mode: ShotParams['gimbalMode'] }) {
  const isTiltLocked = mode === 'tilt-locked'
  const isLocked = mode === 'locked'
  const caption = isTiltLocked ? '仅水平跟' : isLocked ? '三轴全锁' : mode === 'fpv' ? '三轴 FPV' : '水平+俯仰'
  return <View className="gimbal-axis">
    <View className="axis-stage">
      <View className={'axis-yaw' + (isLocked ? ' locked' : '')} />
      <View className={'axis-pitch' + (isTiltLocked || isLocked ? ' locked' : '')} />
      {(isTiltLocked || isLocked) && <>
        <View className="axis-cap top" />
        <View className="axis-cap bot" />
      </>}
      <View className="axis-head"><View className="axis-lens" /></View>
    </View>
    <Text className="mono axis-caption">{caption}</Text>
  </View>
}

function ExposureCalculator() {
  const { deviceModel, focalUnit } = useGuide()
  const dual = getDeviceProfile(deviceModel).hasTelephoto
  const format = (text: string) => formatFocalText(text, deviceModel, focalUnit)
  const optic = (id: SingleLens) => formatLensOpticPill(id, deviceModel, focalUnit)
  const [selection, setLens] = useState<SingleLens>('wide-20mm')
  const [fps, setFps] = useState<number>(24)
  const [lighting, setLighting] = useState<LightingCondition>('bright-day')
  const lens = resolveSingleLensForDevice(selection, deviceModel)
  const r = calculateFieldExposure({ device: deviceModel, lens, fps, lighting })
  const warning = fps === 240 && lens === 'tele-60mm' ? '60mm 的 4K 慢动作最高 200fps。拍 4K/240fps 请切到 20mm。'
    : fps > 60 && lens === 'wide-40mm' ? '慢动作不支持 40mm 裁切。请用 20mm 录制，再在后期裁切。' : ''
  const visibleLenses = dual ? lenses : lenses.slice(0, 2)
  const activeFpsIdx = Math.max(0, fpsValues.indexOf(fps as typeof fpsValues[number]))
  const evInfo = EV_VISUAL[lighting]
  const showDlog2Hint = dual && r.colorSuggestion.includes('D-Log 2')

  return <View className="tool-body">
    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">拍摄焦段</Text>
        <Text className="mono field-meta">OPTICAL FOV</Text>
      </View>
      <View className={'fov-grid ' + (dual ? 'cols-3' : 'cols-2')}>
        {visibleLenses.map(id => {
          const active = lens === id
          const tone = id === 'tele-60mm' ? 'tele' : 'wide'
          return <Button key={id}
            className={'control fov-card mono ' + tone + (active ? ' selected' : '')}
            onClick={() => setLens(id)}>
            <FovFan lens={id} active={active} />
            <Text className="fov-label">{optic(id)}</Text>
          </Button>
        })}
      </View>
    </View>

    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">帧率 · FPS</Text>
        <Text className="mono field-meta">180° RULE · 1/2×FPS</Text>
      </View>
      <View className="dial-zones">
        <View className="dial-zone"><View className="zone-line" /><Text>电影感</Text><View className="zone-line" /></View>
        <View className="dial-zone"><View className="zone-line" /><Text>升格慢放</Text><View className="zone-line" /></View>
      </View>
      <View className="dial-box">
        <View className="dial-grid">
          {fpsValues.map(value => {
            const active = value === fps
            return <Button key={value} className={'control mono dial-btn' + (active ? ' selected' : '')}
              onClick={() => setFps(value)}>
              <Text>{value}</Text>
              {active && <View className="dial-caret" />}
            </Button>
          })}
        </View>
        <TickRuler activeIdx={activeFpsIdx} />
      </View>
    </View>

    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">现场光线</Text>
        <Text className="mono field-meta">AMBIENT EV SCALE</Text>
      </View>
      <View className="ev-ribbon">
        {LIGHTING_OPTIONS.map(item => (
          <View key={item.id}
            className={'ev-chip' + (lighting === item.id ? ' active' : '')}
            style={{ backgroundColor: EV_VISUAL[item.id].color }} />
        ))}
      </View>
      <View className="ev-grid">
        {LIGHTING_OPTIONS.map(item => {
          const active = lighting === item.id
          const visual = EV_VISUAL[item.id]
          return <Button key={item.id} className={'control ev-btn' + (active ? ' selected' : '')}
            onClick={() => setLighting(item.id)}>
            <View className="ev-swatch" style={{ backgroundColor: visual.color }} />
            <Text className="ev-name">{item.label}</Text>
            <Text className="mono ev-code">{visual.label}</Text>
          </Button>
        })}
      </View>
    </View>

    <View className="panel vf-corners">
      <View className="row meta mono">
        <Text>180° SHUTTER</Text>
        <Text>{`${optic(lens).split(' ')[0]} · ${fps} FPS · ${evInfo.label}`}</Text>
      </View>
      <View className="nd-hero">
        <View className="grow">
          <View className="result">{r.recommendedNd}</View>
          <View className="nd-meter-row">
            <View className="nd-meter">
              {Array.from({ length: 8 }, (_, idx) => (
                <View key={idx} className={'nd-bar' + (idx < r.ndStops ? ' on' : '')} />
              ))}
            </View>
            <Text className="mono nd-stops">{`减光 ${r.ndStops} 档`}</Text>
          </View>
        </View>
        <ShutterDisc shutterLabel={r.targetShutterLabel} />
      </View>
      {!!warning && <View className="inline-warn">
        <Icon name="alert" size={16} />
        <Text className="grow">仅作曝光参考。{format(warning)}</Text>
      </View>}
      <View className="telemetry-grid">
        <View className="tel-cell">
          <View className="meta">建议快门</View>
          <View className="bold mono">{r.targetShutterLabel}</View>
        </View>
        <View className="tel-cell tel-right">
          <View className="meta">ISO 参考</View>
          <View className="bold mono">{r.recommendedIso}</View>
        </View>
        <View className="tel-cell tel-top">
          <View className="meta">白平衡起点</View>
          <View className="bold mono">{r.recommendedWb}</View>
        </View>
        <View className="tel-cell tel-top tel-right">
          <View className="meta">色彩模式</View>
          <View className="bold mono">{r.colorSuggestion}</View>
          {showDlog2Hint && <View className="tel-sub">起跳 ISO 400，亮处多减 2 档</View>}
        </View>
      </View>
      <View className="mantra">{r.fieldMantra}</View>
    </View>
  </View>
}

function Timelapse() {
  const [subject, setSubject] = useState<TimelapseSubject>('traffic')
  const [intervalSec, setIntervalSec] = useState<number>(TIMELAPSE_SUBJECT_META.traffic.defaultInterval)
  const [outputSec, setSeconds] = useState(8)
  const [outputFps, setFps] = useState<TimelapseCalculationInput['outputFps']>(25)

  function selectSubject(next: TimelapseSubject) {
    setSubject(next)
    setIntervalSec(TIMELAPSE_SUBJECT_META[next].defaultInterval)
  }

  const r = calculateTimelapse({ subject, outputSec, outputFps, intervalSec })
  const recommendedInterval = TIMELAPSE_SUBJECT_META[subject].defaultInterval
  const activeIntervalIdx = Math.max(0, TIMELAPSE_INTERVALS.indexOf(intervalSec as typeof TIMELAPSE_INTERVALS[number]))
  const compressionRatio = Math.max(1, Math.round((r.shootDurationMin * 60) / outputSec))
  const outputPct = Math.max(8, Math.min(36, Math.round(100 / Math.log2(compressionRatio + 2))))
  const filmstripSlots = 16
  const litFilmSlots = Math.max(2, Math.min(filmstripSlots, Math.round((r.totalFrames / 450) * filmstripSlots)))
  const powerHint = r.shootDurationMin >= 20 ? '建议外接供电' : '单电足够'

  return <View className="tool-body">
    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">拍摄题材</Text>
        <Text className="mono field-meta">SUBJECT MOTION</Text>
      </View>
      <View className="tl-subject-grid">
        {TIMELAPSE_SUBJECT_OPTIONS.map(({ id, label }) => {
          const active = subject === id
          const meta = TIMELAPSE_SUBJECT_META[id]
          return <Button key={id} className={'control tl-subject-card' + (active ? ' selected' : '')}
            onClick={() => selectSubject(id)}>
            <View className="row tl-subj-top">
              <Icon name={active ? meta.activeIcon : meta.icon} size={20} />
              <View className="speed-bars">
                {Array.from({ length: 4 }, (_, idx) => (
                  <View key={idx} className={'speed-bar' + (idx < meta.speedBars ? ' lit' : '')} />
                ))}
              </View>
            </View>
            <View className="tl-subj-name">{label}</View>
            <View className="mono tl-subj-hint">{meta.hint}</View>
          </Button>
        })}
      </View>
    </View>

    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">拍摄间隔 · INTERVAL</Text>
        <Text className="mono field-meta">{`推荐 ${recommendedInterval}s`}</Text>
      </View>
      <View className="dial-zones">
        <View className="dial-zone"><View className="zone-line" /><Text>高频流动</Text><View className="zone-line" /></View>
        <View className="dial-zone"><View className="zone-line" /><Text>长时缓变</Text><View className="zone-line" /></View>
      </View>
      <View className="dial-box">
        <View className="dial-grid">
          {TIMELAPSE_INTERVALS.map(value => {
            const active = value === intervalSec
            const isRec = value === recommendedInterval
            return <Button key={value} className={'control mono dial-btn' + (active ? ' selected' : '')}
              onClick={() => setIntervalSec(value)}>
              {isRec && !active && <View className="rec-hint-dot" />}
              <Text>{`${value}s`}</Text>
              {active && <View className="dial-caret" />}
            </Button>
          })}
        </View>
        <TickRuler activeIdx={activeIntervalIdx} />
      </View>
    </View>

    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">目标成片时长</Text>
        <Text className="mono field-meta">OUTPUT</Text>
      </View>
      <View className="seg-row cols-4">
        {[5, 8, 12, 15].map(sec => (
          <Button key={sec} className={'control mono seg-btn' + (outputSec === sec ? ' selected' : '')}
            onClick={() => setSeconds(sec)}>{`${sec}s`}</Button>
        ))}
      </View>
    </View>

    <View className="field-block">
      <View className="row field-head">
        <Text className="field-title">输出帧率</Text>
        <Text className="mono field-meta">FPS</Text>
      </View>
      <View className="seg-row cols-3">
        {([24, 25, 30] as const).map(fps => (
          <Button key={fps} className={'control mono seg-btn' + (outputFps === fps ? ' selected' : '')}
            onClick={() => setFps(fps)}>{`${fps}fps`}</Button>
        ))}
      </View>
    </View>

    <View className="panel vf-corners">
      <View className="row meta mono">
        <Text>预计拍摄耗时</Text>
        <Text>{`${r.intervalSec}s · ${outputSec}s · ${outputFps} FPS`}</Text>
      </View>
      <View className="row tl-hero">
        <View className="result-line rec">
          <Text className="result">{r.shootDurationMin.toFixed(1)}</Text>
          <Text>分钟</Text>
        </View>
        <View className="ratio-badge">
          <View className="mono ratio-val">{`${compressionRatio}×`}</View>
          <View className="ratio-label">时间压缩</View>
        </View>
      </View>

      <View className="tl-visual-box">
        <View className="row mono tl-vis-meta">
          <Text className="muted">{`实拍 ${r.shootDurationMin.toFixed(1)} 分钟`}</Text>
          <Text className="rec bold">{`成片 ${outputSec}s`}</Text>
        </View>
        <View className="comp-track full"><View className="comp-fill soft" /></View>
        <View className="row comp-out-row">
          <View className="comp-fill solid" style={{ width: outputPct + '%' }} />
          <Text className="mono comp-ratio-text">{`压缩比 ${compressionRatio}:1`}</Text>
        </View>

        <View className="filmstrip-wrap">
          <View className="row mono tl-vis-meta">
            <Text className="muted">胶片序列帧</Text>
            <Text className="bold">{`共 ${r.totalFrames} 张`}</Text>
          </View>
          <View className="filmstrip">
            {Array.from({ length: filmstripSlots }, (_, idx) => (
              <View key={idx} className={'film-slot' + (idx < litFilmSlots ? ' on' : '')} />
            ))}
          </View>
        </View>
      </View>

      <View className="telemetry-grid">
        <View className="tel-cell">
          <View className="meta">{subject === 'hyperlapse-walk' ? '等效采样间隔' : '拍摄间隔'}</View>
          <View className="bold mono">{`${r.intervalSec}s`}</View>
        </View>
        <View className="tel-cell tel-right">
          <View className="meta">总帧数 / 帧率</View>
          <View className="bold mono">{`${r.totalFrames} 帧 · ${outputFps}p`}</View>
        </View>
        <View className="tel-cell tel-top">
          <View className="meta">建议模式</View>
          <View className="bold mono">{r.recommendedMode}</View>
        </View>
        <View className="tel-cell tel-top tel-right">
          <View className="meta">快门 / 续航</View>
          <View className="bold mono">{`${r.recommendedShutter} · ${powerHint}`}</View>
        </View>
      </View>
      <View className="nd-advice"><Text className="bold">ND 建议　</Text>{r.ndAdvice}</View>
      <View className="mantra">{r.fieldTip}</View>
    </View>
  </View>
}

function Presets() {
  const { deviceModel, focalUnit } = useGuide()
  const presets = getPresetsForDevice(deviceModel, focalUnit)
  const [selectedSlot, setSelectedSlot] = useState<'C1' | 'C2' | 'C3' | 'C4' | null>(null)
  const activeTrackName = getDeviceProfile(deviceModel).activeTrackName

  return <View className="tool-body">
    <View className="panel preset-dial">
      <View className="row preset-dial-head">
        <Text className="bold preset-dial-title">机身模式拨盘槽位</Text>
        <Text className="mono meta">{selectedSlot ? `高亮 ${selectedSlot} · 再点恢复总览` : '点击槽位快速定位'}</Text>
      </View>
      <View className="preset-dial-grid">
        {presets.map(({ slot }) => {
          const active = selectedSlot === slot
          return <Button key={slot} className={'control preset-slot-btn' + (active ? ' selected' : '')}
            onClick={() => setSelectedSlot(active ? null : slot)}>
            <Text className="mono preset-slot-code">{slot}</Text>
            <Text className="preset-slot-short">{PRESET_SLOT_SHORT[slot]}</Text>
          </Button>
        })}
      </View>
    </View>

    {presets.map(p => {
      const highlighted = selectedSlot === p.slot
      const dimmed = selectedSlot !== null && !highlighted
      const isTele = p.params.lens === 'tele-60mm'
      const opticPill = formatLensOpticPill(
        p.params.lens === 'dual-20-60' ? 'wide-20mm' : p.params.lens,
        deviceModel,
        focalUnit,
      )
      return <View key={p.id}
        className={'panel preset-card' + (highlighted ? ' highlighted' : '') + (dimmed ? ' dimmed' : '')}>
        <View className="preset-head">
          <View className="preset-head-left">
            <Text className={'mono preset-badge' + (highlighted ? ' slot' : '')}>{p.slot}</Text>
            <View className="grow">
              <View className="inline preset-title-row">
                <Text className="title">{p.name}</Text>
                {highlighted && <Text className="mono preset-active-pill">当前档位</Text>}
              </View>
              <View className="meta">{p.tagline}</View>
            </View>
          </View>
          <GimbalAxis mode={p.params.gimbalMode} />
        </View>
        <View className="copy">{p.useCase}</View>
        <View className="preset-osd-trio">
          <View className="osd-col">
            <View className="osd-k">帧率 / 快门</View>
            <View className="mono osd-v">{p.params.resolution} {p.params.fps}P</View>
            <View className="mono osd-sub rec">{p.params.shutterLabel}</View>
          </View>
          <View className="osd-col osd-mid">
            <View className="osd-k">镜头 / 色彩</View>
            <View className={'mono osd-v ' + (isTele ? 'tele' : 'wide')}>{opticPill}</View>
            <View className="mono osd-sub">{p.params.colorProfile}</View>
          </View>
          <View className="osd-col osd-right">
            <View className="osd-k">云台稳定</View>
            <View className="osd-v">{p.params.gimbalLabel}</View>
            <View className="mono osd-sub muted">速度·{p.params.followSpeed}</View>
          </View>
        </View>
        <View className="mono preset-osd-sub">
          <Text>ISO <Text className="osd-strong">{p.params.isoLabel}</Text></Text>
          <Text>WB <Text className="osd-strong">{p.params.wbLabel}</Text></Text>
          <Text>ND <Text className="osd-strong">{p.params.ndLabel}</Text></Text>
          <Text>{activeTrackName} <Text className={p.params.activeTrack ? 'success bold' : ''}>{p.params.activeTrack ? '开' : '关'}</Text></Text>
        </View>
        <View className="callout editing preset-edit">
          <View className="inline success bold"><Icon name="scissors" size={14} />剪辑怎么接</View>
          <View className="copy">{p.aiBenefit}</View>
        </View>
      </View>
    })}
  </View>
}

function Checklist() {
  const { checkedChecklistIds, toggle, update, deviceModel, focalUnit } = useGuide()
  const checklist = getChecklistForDevice(deviceModel, focalUnit)
  const count = checklist.filter(item => checkedChecklistIds.includes(item.id)).length
  const allReady = count === checklist.length && checklist.length > 0

  return <View className="tool-body">
    <View className="panel checklist-meter">
      <View className="row">
        <View className="inline">
          <Text className="bold checklist-title">30 秒开机清单</Text>
          <Text className="success mono bold">{count} / {checklist.length}</Text>
          <Text className={'mono ready-pill' + (allReady ? ' ready' : '')}>{allReady ? 'READY' : 'PRE-FLIGHT'}</Text>
        </View>
        <Button className="control reset-btn" disabled={!count} onClick={() => update({ checkedChecklistIds: [] })}>
          <Icon name="reset" size={14} />重置清单
        </Button>
      </View>
      <View className="led-bar">
        {checklist.map((item, idx) => (
          <View key={item.id} className={'led-seg' + (idx < count ? ' on' : '')} />
        ))}
      </View>
    </View>

    <View className="checklist-groups">
      {groups.map(([key, title], i) => <View key={key} className="checklist-group">
        <View className="group-head">
          <Text className="mono rec bold">0{i + 1}</Text>
          <Text className="bold group-title">{title}</Text>
          <View className="group-rule" />
        </View>
        <View className="check-list">
          {checklist.filter(item => item.group === key).map(item => {
            const checked = checkedChecklistIds.includes(item.id)
            return <View className="check" key={item.id} onClick={() => toggle('checkedChecklistIds', item.id)}>
              <View className={'box' + (checked ? ' checked' : '')}>{checked && <Icon name="check" size={13} />}</View>
              <View className="grow">
                <View className={'check-label' + (checked ? ' done' : '')}>{item.label}</View>
                <View className="muted">{item.detail}</View>
              </View>
            </View>
          })}
        </View>
      </View>)}
    </View>

    <Troubleshooting />
  </View>
}

export default function Tools() {
  const start = Number(useRouter().params.tab)
  const [tab, setTab] = useState(tabs[start] ? start : 0)
  const title = 'Pocket 现场工具 · ' + tabs[tab]
  useShareAppMessage(() => ({ title, path: '/pages/tools/index?tab=' + tab }))
  useShareTimeline(() => ({ title, query: 'tab=' + tab }))
  return <Shell>
    <View className="heading">现场工具</View>
    <ScrollView scrollX className="underline-tabs-scroll" showScrollbar={false}>
      <View className="underline-tabs">
        {tabs.map((label, i) => (
          <Button key={label} className={'control utab' + (tab === i ? ' active' : '')}
            onClick={() => setTab(i)}>{label}</Button>
        ))}
      </View>
    </ScrollView>
    <View style={{ display: tab === 0 ? 'block' : 'none' }}><ExposureCalculator /></View>
    <View style={{ display: tab === 1 ? 'block' : 'none' }}><Timelapse /></View>
    {tab === 2 && <Presets />}
    {tab === 3 && <Checklist />}
    <View className="tools-footnote">独立离线速查工具，非大疆（DJI）官方出品 · 参数仅供参考 · 进度仅存本机微信缓存</View>
  </Shell>
}
