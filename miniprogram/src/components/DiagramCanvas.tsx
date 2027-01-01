import { useDidHide } from '@tarojs/taro'
import { Button, Canvas, Slider, Text, View } from '@tarojs/components'
import { useEffect, useRef, useState } from 'react'
import type { DiagramMode, ShotCard } from '@shared/types/guide'
import { formatFocalText } from '@shared/data/deviceProfiles'
import { useGuide } from '../state'
import { themes } from '../theme'
import Icon from './Icon'
import { paintDiagram } from './paintDiagram'
import { useSurface } from './useSurface'

function touchX(touch: { x?: number; clientX?: number; pageX?: number }) {
  return touch.x ?? touch.clientX ?? touch.pageX
}

export default function DiagramCanvas({ card }: { card: ShotCard }) {
  const { theme, deviceModel, focalUnit } = useGuide()
  const { diagram, params, steps } = card
  const { camera } = diagram
  const phases = camera.filter(f => f.label)
  const duration = camera[camera.length - 1]?.timeSec ?? 0
  const id = 'diagram-' + card.id
  const surface = useSurface(id, false)
  const [mode, setMode] = useState<DiagramMode>(diagram.defaultMode ?? '3d')
  const [rotation, rotate] = useState(0)
  const drag = useRef<{ x: number; origin: number }>()
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const clock = useRef(0)
  const colors = themes[theme]
  const active = Math.max(0, phases.filter(f => f.timeSec <= time).length - 1)
  const draggable = mode === '3d'
  const format = (value: string) => formatFocalText(value, deviceModel, focalUnit)
  const totalSec = steps.reduce((sum, s) => sum + s.durationSec, 0)
  const barTone = (phase: string) => phase === '运镜' ? 'seg-rec' : phase === '节奏' ? 'seg-tele' : 'seg-wide'

  useDidHide(() => setPlaying(false))
  useEffect(() => {
    if (!surface) return
    const { node, ctx } = surface
    const draw = () => paintDiagram(ctx, {
      diagram, lens: params.lens, time: clock.current, mode, rotation, deviceModel, focalUnit,
    }, colors)
    draw()
    if (!playing) return

    // Draw directly on the native node. Only send the UI clock over the bridge at 10 Hz.
    const started = Date.now()
    const offset = clock.current
    let frame: number
    let lastUpdate = started
    function tick() {
      const now = Date.now()
      clock.current = Math.min(duration, offset + (now - started) / 1000)
      draw()
      if (now - lastUpdate >= 100 || clock.current >= duration) {
        setTime(clock.current)
        lastUpdate = now
      }
      if (clock.current >= duration) setPlaying(false)
      else frame = node.requestAnimationFrame(tick)
    }
    frame = node.requestAnimationFrame(tick)
    return () => node.cancelAnimationFrame(frame)
  }, [surface, diagram, params.lens, deviceModel, focalUnit, colors, mode, rotation, playing, duration])

  function seek(value: number) {
    setPlaying(false)
    clock.current = value
    setTime(value)
    if (surface) paintDiagram(surface.ctx, {
      diagram, lens: params.lens, time: value, mode, rotation, deviceModel, focalUnit,
    }, colors)
  }

  const monitor = <View className="monitor">
    <Canvas className="drawing" id={id} type="2d" disableScroll={draggable}
      onTouchStart={event => {
        const x = event.touches[0] && touchX(event.touches[0])
        if (draggable && x != null) drag.current = { x, origin: rotation }
      }}
      onTouchMove={event => {
        const x = event.touches[0] && touchX(event.touches[0])
        if (draggable && drag.current && x != null && surface) {
          rotate(drag.current.origin + (x - drag.current.x) * 240 / surface.width)
        }
      }}
      onTouchEnd={() => { drag.current = undefined }}
      onTouchCancel={() => { drag.current = undefined }}
    />
  </View>

  return <>
  <View className="panel rehearsal">
    {monitor}
    <View className="controls">
      <View className="switch">
        {(['3d','2d'] as const).map(value =>
          <Button key={value} className={'control ' + (mode === value ? 'selected' : '')} onClick={() => setMode(value)}>
            {value === '3d' ? '3D 立体' : '2D 俯视'}
          </Button>)}
      </View>
      {draggable && <Button className="control" onClick={() => rotate(rotation ? 0 : -64)}>{rotation ? '重置视角' : '侧视高度'}</Button>}
    </View>
    <View className="controls">
      <Button className="control play" onClick={() => {
        if (clock.current >= duration) seek(0)
        if (playing) setTime(clock.current)
        setPlaying(!playing)
      }}><Icon name={playing ? 'pause' : 'play'} size={15} />{playing ? '暂停' : '演练轨迹'}</Button>
      <View className="grow">
        <View className="row meta">
          <Text className="rec bold">{phases[active]?.label}</Text>
          <Text className="time">{time.toFixed(1)} / {duration}s</Text>
        </View>
        <Slider min={0} max={duration * 100} step={1} value={Math.round(time * 100)}
          activeColor={colors['accent-rec']} backgroundColor={colors['bg-elevated']}
          blockColor={colors['accent-rec']} blockSize={16}
          onChanging={e => seek(e.detail.value / 100)} onChange={e => seek(e.detail.value / 100)} />
      </View>
    </View>
    <View className="steps">
      {phases.map((phase, index) => <Button key={index} className={'control ' + (index === active ? 'active' : '')}
        onClick={() => seek(phase.timeSec)}>{phase.label}</Button>)}
    </View>
  </View>
  <View className="muted">{format(diagram.description)}</View>
  <View className="row timeline-head">
    <Text className="subhead">运镜流程时间轴</Text>
    <Text className="meta mono">共 {totalSec}s</Text>
  </View>
  <View className="timeline-track">
    {steps.map((step, index) => (
      <View
        key={step.phase + index}
        className={'timeline-seg' + (active === index ? ' active' : '')}
        style={{ flexGrow: step.durationSec, flexBasis: 0 }}
        onClick={() => seek(phases[index]?.timeSec ?? 0)}
      >
        <View className="timeline-seg-top">
          <Text className="timeline-seg-phase">{step.phase}</Text>
          <Text className={'timeline-seg-sec mono' + (active === index ? ' rec' : '')}>{step.durationSec}s</Text>
        </View>
        <View className={'seg-bar ' + barTone(step.phase) + (active === index ? ' on' : '')} />
      </View>
    ))}
  </View>
  <View className="step-list">
    {steps.map((step, index) => <View key={step.phase}
      className={'beat' + (active === index ? ' current' : '')}
      onClick={() => seek(phases[index]?.timeSec ?? 0)}>
      <View className="row">
        <Text className="rec">{step.phase}</Text>
        <Text className="grow bold">{format(step.title)}</Text>
        <Text className="meta mono">{step.durationSec}s</Text>
      </View>
      <View className="copy">{format(step.instruction)}</View>
    </View>)}
  </View>
  </>
}
