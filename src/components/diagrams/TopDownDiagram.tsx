import { useEffect, useId, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { CameraKeyframe, DiagramActor, DiagramSpec, FramePoint, LensChoice } from '../../types/guide'

interface TopDownDiagramProps {
  diagram: DiagramSpec
  lens?: LensChoice
  compact?: boolean
  interactive?: boolean
  activeStepIndex?: number
  onActiveStepChange?: (idx: number) => void
  className?: string
}

const wide = 'var(--accent-cyan)'
const tele = 'var(--accent-tele)'
const rec = 'var(--accent-rec)'
const amber = 'var(--accent-amber)'
const base = 'var(--bg-elevated)'
const foreground = 'var(--text-primary)'
const optics = {
  'wide-20mm': { label: '20mm f/2.0', angle: 76, range: 93, color: wide },
  'wide-40mm': { label: '40mm 2×', angle: 44, range: 117, color: wide },
  'tele-60mm': { label: '60mm f/1.8', angle: 28, range: 148, color: tele },
  'dual-20-60': { label: '20↔60mm', angle: 76, range: 93, color: wide },
}
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const px = ({ x, y }: FramePoint) => ({ x: x * 320, y: y * 190 })
const xy = (p: FramePoint) => `${p.x} ${p.y}`
const same = (a: FramePoint, b: FramePoint) => a.x === b.x && a.y === b.y

// Convert each Catmull-Rom segment to a cubic. Drawing and scrubbing share its controls.
function controls(points: readonly FramePoint[], i: number) {
  const a = points[i]!
  const b = points[i + 1]!
  const before = points[i - 1] ?? a
  const after = points[i + 2] ?? b
  return [
    { x: a.x + (b.x - before.x) / 6, y: a.y + (b.y - before.y) / 6 },
    { x: b.x - (after.x - a.x) / 6, y: b.y - (after.y - a.y) / 6 },
  ] as const
}

function track(points: readonly FramePoint[], smooth = false) {
  return points.map((p, i) => {
    if (!i) return 'M' + xy(p)
    if (same(points[i - 1]!, p)) return ''
    if (!smooth) return 'L' + xy(p)
    const [c, d] = controls(points, i - 1)
    return `C${xy(c)} ${xy(d)} ${xy(p)}`
  }).join(' ')
}

function interpolate(points: readonly FramePoint[], i: number, t: number, smooth = false) {
  const a = points[i]!
  const b = points[i + 1] ?? a
  if (same(a, b)) return a
  if (!smooth) return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) }
  const [c, d] = controls(points, i)
  const u = 1 - t
  const value = (k: 'x' | 'y') => u ** 3 * a[k] + 3 * u * u * t * c[k] + 3 * u * t * t * d[k] + t ** 3 * b[k]
  return { x: value('x'), y: value('y') }
}

function atTime(camera: readonly CameraKeyframe[], points: FramePoint[], time: number, smooth: boolean) {
  const next = camera.findIndex((frame) => frame.timeSec > time)
  const i = next < 0 ? camera.length - 1 : Math.max(0, next - 1)
  const a = camera[i]!
  const b = camera[i + 1] ?? a
  const t = clamp((time - a.timeSec) / (b.timeSec - a.timeSec || 1))
  const turn = ((b.headingDeg - a.headingDeg + 540) % 360) - 180
  return { ...interpolate(points, i, t, smooth), heading: a.headingDeg + turn * t, lens: a.lens, t, nextLens: b.lens }
}

function SymbolMark({ actor, hatch }: { actor: DiagramActor; hatch: string }) {
  switch (actor.kind) {
    case 'person':
      return <g fill={wide}>
        <rect x="-6" y="-10" width="8" height="20" rx="4" opacity=".45" />
        <circle r="6.2" stroke={base} strokeWidth="1.6" />
        <path d="M8 -3.5 13 0 8 3.5Z" />
      </g>
    case 'vehicle':
      return <g stroke={wide} strokeWidth="1.6" fill={base}>
        <rect x="-14" y="-7" width="27" height="14" rx="5" />
        <path d="M-7 -4H4L7 0 4 4H-7Z" fill={wide} opacity=".6" />
        <path d="M16 -4 20 0 16 4" />
      </g>
    case 'obstacle':
      return <rect x="-21" y="-6" width="42" height="12" rx="2" fill={`url(#${hatch})`} stroke="var(--text-secondary)" />
    case 'landmark':
      return <g stroke={foreground} strokeWidth="1.5" fill={base} strokeLinejoin="round">
        <path d="M-14 7V-4L-6 -10 1 -5 7 -8 14 -2V7Z" />
        <path d="M-6 -10V7M1 -5V7M7 -8V7" opacity=".5" />
      </g>
    case 'light':
      return <g stroke={amber} strokeWidth="1.6" strokeLinecap="round">
        <circle r="5" fill={amber} />
        {[0,45,90,135,180,225,270,315].map((deg) => <path key={deg} transform={`rotate(${deg})`} d="M8 0h3" />)}
      </g>
    case 'object':
      return <g stroke={wide} strokeWidth="1.5" fill={base}>
        <path d="M0 -11 11 0 0 11 -11 0Z" />
        <circle r="4" fill={wide} />
      </g>
  }
}

function Pill({ x, width, text, color = foreground }: { x: number; width: number; text: string; color?: string }) {
  return <g transform={`translate(${x} 10)`}>
    <rect width={width} height="19" rx="5" fill="var(--bg-surface)" stroke="var(--border-strong)" />
    <text x={width / 2} y="13" fill={color} fontSize="10" fontWeight="600" textAnchor="middle">{text}</text>
  </g>
}

function Scene({ diagram, lens, time, compact }: {
  diagram: DiagramSpec; lens: LensChoice; time: number; compact: boolean
}) {
  const id = useId().replace(/:/g, '')
  const { actors, camera, elevationNote } = diagram
  if (!camera.length) return null
  const points = camera.map(px)
  const first = points[0]!
  const last = points[points.length - 1]!
  const smooth = diagram.pathStyle === 'smooth' && camera.length >= 3
  const pos = atTime(camera, points, time, smooth)
  const optic = optics[pos.lens ?? lens]
  const next = optics[pos.nextLens ?? pos.lens ?? lens]
  const angle = mix(optic.angle, next.angle, pos.t)
  const range = mix(optic.range, next.range, pos.t)
  const half = range * Math.tan(angle * Math.PI / 360)
  const color = optic.color
  const start = camera.find((frame) => frame.label === '运镜')?.timeSec ?? camera[0]!.timeSec
  const stop = camera.find((frame) => frame.label === '落幅')?.timeSec ?? camera[camera.length - 1]!.timeSec
  const progress = clamp((time - start) / (stop - start || 1))
  const moving = points.some((point) => !same(point, first))
  const mid = atTime(camera, points, start + (stop - start) * .55, smooth)
  const ahead = atTime(camera, points, start + (stop - start) * .56, smooth)
  const direction = Math.atan2(ahead.y - mid.y, ahead.x - mid.x) * 180 / Math.PI
  const subjects = actors.map((actor) => {
    const path = actor.path?.map(px)
    const k = progress * ((path?.length ?? 1) - 1)
    const point = path?.length ? interpolate(path, Math.floor(k), k % 1) : px(actor)
    return { actor, path, point }
  })
  const pins = [first, last].map((point, i) => {
    const shift = (last.x < first.x ? -1 : 1) * (i === 0 ? -20 : 20)
    return { x: clamp(point.x + shift, 15, 305), y: clamp(point.y, 42, 175) }
  })
  // Reserve space for camera, endpoint flags and actor silhouettes before placing labels.
  const occupied = [pos, ...pins, ...subjects.map(({ point }) => point)]
  const labels = subjects.map(({ actor, point: { x, y } }) => {
    const tall = actor.kind === 'obstacle' && actor.facingDeg === 90
    const dy = tall ? 31 : 21
    const dx = actor.label.length * 5 + (actor.kind === 'obstacle' && !tall ? 26 : 19)
    const options = [{ x, y: y + dy }, { x, y: y - dy }, { x: x + dx, y }, { x: x - dx, y }]
    const choice = options.find((p) => p.y > 36 && p.y < 180 && p.x > 22 && p.x < 298 &&
      occupied.every((q) => Math.abs(p.y - q.y) >= 17 || Math.abs(p.x - q.x) >= dx - 3)) ?? options[0]!
    occupied.push(choice)
    return choice
  })

  return (
    <svg viewBox="0 0 320 190" role="img" aria-label={diagram.description} className="block w-full bg-elevated">
      <title>{diagram.description}</title>
      <defs>
        <pattern id={id+'grid'} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="var(--border-subtle)" strokeWidth=".9" />
          <circle r="1" fill="var(--border-strong)" />
        </pattern>
        <pattern id={id+'hatch'} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill={base} />
          <path d="M0 5 5 0" stroke="var(--text-secondary)" strokeWidth="1.5" />
        </pattern>
        <linearGradient id={id+'beam'} x1="0" x2="1" y1="0" y2="0">
          <stop stopColor={color} stopOpacity=".42" />
          <stop offset="1" stopColor={color} stopOpacity=".035" />
        </linearGradient>
        <marker id={id+'arrow'} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
          <path d="M1 0 5 3 1 6" fill="none" stroke={wide} strokeWidth="1.2" />
        </marker>
      </defs>
      <rect width="320" height="190" fill={`url(#${id}grid)`} />
      <path d="M160 31V183M8 95H312" stroke="var(--border-strong)" strokeDasharray="2 4" />
      <g transform={`translate(${xy(pos)}) rotate(${pos.heading})`}>
        <path d={`M0 0L${range} ${-half}Q${range + 18} 0 ${range} ${half}Z`} fill={`url(#${id}beam)`} stroke={color} strokeOpacity=".35" />
        <path d={`M0 0H${range}`} stroke={color} strokeDasharray="2 4" opacity=".65" />
      </g>
      {subjects.map(({ actor, path }) => path && path.length > 1 && (
        <path key={actor.id} d={track(path)} stroke={wide} strokeDasharray="4 4" strokeWidth="1.5" fill="none" markerEnd={`url(#${id}arrow)`} />
      ))}
      {moving && <g fill="none" stroke={rec} strokeWidth="2.2" strokeLinecap="round">
        <path d={track(points, smooth)} strokeDasharray="5 5" />
        <path transform={`translate(${xy(mid)}) rotate(${direction})`} d="M-5 -5 2 0 -5 5" />
        {[first,last].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="4" fill={base} />)}
      </g>}
      {subjects.map(({ actor, point }, i) => (
        <g key={actor.id}>
          <g transform={`translate(${xy(point)}) rotate(${actor.facingDeg ?? 0})`}>
            <SymbolMark actor={actor} hatch={id+'hatch'} />
          </g>
          <text x={labels[i]!.x} y={labels[i]!.y + 3.5} textAnchor="middle" fill={foreground} fontSize={compact ? 10 : 10.5}
            fontWeight="600" stroke={base} strokeWidth="3" paintOrder="stroke">{actor.label}</text>
        </g>
      ))}
      {pins.map((pin, i) => (
        <g key={i} transform={`translate(${xy(pin)})`}>
          <circle r="8.5" fill="var(--bg-surface)" stroke={rec} strokeOpacity=".7" />
          <text y="3.5" textAnchor="middle" fill="var(--rec-label)" fontSize="10" fontWeight="bold">{i ? '终' : '起'}</text>
        </g>
      ))}
      <g transform={`translate(${xy(pos)}) rotate(${pos.heading})`} stroke={base} strokeWidth="1.5" fill={rec}>
        <rect x="-9" y="-8" width="15" height="16" rx="3" />
        <path d="M5 -3 12 -7V7L5 3Z" strokeLinejoin="round" />
        <circle cx="-2" r="2.3" fill={base} />
      </g>
      <path d="M6 17V6H17M303 6H314V17M6 173V184H17M303 184H314V173" fill="none" stroke="var(--text-secondary)" opacity=".65" />
      <Pill x={12} width={56} text="俯视机位" />
      {elevationNote && <Pill x={73} width={Math.min(150, 14 + Array.from(elevationNote).reduce((n,c) => n + (c.charCodeAt(0) > 255 ? 10 : 6), 0))} text={elevationNote} color="var(--text-secondary)" />}
      <g className="font-mono-tech"><Pill x={230} width={78} text={optics[lens].label} color={optics[lens].color} /></g>
    </svg>
  )
}

export function TopDownDiagram({
  diagram, lens = 'wide-20mm', compact = false, interactive = false,
  activeStepIndex, onActiveStepChange, className = '',
}: TopDownDiagramProps) {
  const { camera } = diagram
  const labelled = camera.filter((frame) => frame.label)
  const phases = labelled.length ? labelled : camera
  const duration = camera[camera.length - 1]?.timeSec ?? 0
  const [time, setTime] = useState(() => phases[activeStepIndex ?? 0]?.timeSec ?? 0)
  const [playing, setPlaying] = useState(false)
  const clock = useRef(time)
  const currentPhase = useRef(activeStepIndex ?? 0)
  const notify = useRef(onActiveStepChange)
  const index = Math.max(0, phases.filter((frame) => frame.timeSec <= time).length - 1)

  useEffect(() => { notify.current = onActiveStepChange }, [onActiveStepChange])
  useEffect(() => {
    setPlaying(false)
    clock.current = 0
    currentPhase.current = 0
    setTime(0)
  }, [diagram])

  // A phase echoed back from playback must not seek to its start again.
  const targetTime = phases[activeStepIndex ?? 0]?.timeSec ?? 0
  useEffect(() => {
    if (activeStepIndex === undefined || activeStepIndex === currentPhase.current) return
    setPlaying(false)
    currentPhase.current = activeStepIndex
    clock.current = targetTime
    setTime(targetTime)
  }, [activeStepIndex, targetTime, diagram])

  useEffect(() => {
    if (index !== currentPhase.current) {
      currentPhase.current = index
      notify.current?.(index)
    }
  }, [index])

  useEffect(() => {
    if (!interactive || !playing) return
    let frame: number
    const offset = clock.current
    let start: number | undefined
    function tick(now: number) {
      start ??= now
      clock.current = Math.min(duration, offset + (now - start) / 1000)
      setTime(clock.current)
      if (clock.current < duration) frame = requestAnimationFrame(tick)
      else setPlaying(false)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, duration, interactive])

  function seek(value: number) {
    clock.current = value
    setTime(value)
  }

  return (
    <div className={className}>
      <Scene diagram={diagram} lens={lens} compact={compact} time={time} />
      {interactive && (
        <div className="flex items-center gap-3 border-t border-subtle bg-surface px-3 py-2">
          <button type="button" className="flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-rec px-3 text-sm font-bold text-ink"
            onClick={() => {
              if (!playing && time >= duration) seek(0)
              setPlaying(!playing)
            }}>
            {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
            {playing ? '暂停' : '演练轨迹'}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-1 text-xs font-semibold text-secondary">
              <span className="text-rec-label">{phases[index]?.label ?? `机位 ${index + 1}`}</span>
              <span className="font-mono-tech">{time.toFixed(1)} / {duration}s</span>
            </div>
            <input type="range" className="block h-6 w-full cursor-pointer accent-rec" aria-label="演练进度"
              min={0} max={duration} step={0.01} value={time}
              onChange={(event) => { setPlaying(false); seek(event.currentTarget.valueAsNumber) }} />
          </div>
        </div>
      )}
    </div>
  )
}
