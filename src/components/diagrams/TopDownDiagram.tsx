import { useEffect, useId, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { formatFocalText, formatLensOpticPill, resolveLensForDevice } from '../../data/deviceProfiles'
import type { CameraKeyframe, DeviceModel, DiagramActor, DiagramMode, FocalUnit, DiagramSpec, FramePoint, LensChoice } from '../../types/guide'

interface TopDownDiagramProps {
  diagram: DiagramSpec
  lens?: LensChoice
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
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
  'wide-20mm': { angle: 76, range: 93, color: wide },
  'wide-40mm': { angle: 44, range: 117, color: wide },
  'tele-60mm': { angle: 28, range: 148, color: tele },
  'dual-20-60': { angle: 76, range: 93, color: wide },
}
const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const rad = Math.PI / 180
const xy = (p: FramePoint) => `${+p.x.toFixed(2)} ${+p.y.toFixed(2)}`
const line = (points: FramePoint[]) => 'M' + points.map(xy).join('L')
const secondary = 'var(--text-secondary)'

// Keep the original 320:190 floor aspect used by the heading data. All three
// axes use the same world units once converted, including 96 units per 2 m.
type Point = FramePoint & { z: number }
type Project = (point: Point) => FramePoint
const world = ({ x, y }: FramePoint, z = 0): Point => ({ x: (x - .5) * 320, y: (y - .5) * 190, z: z * 96 })
const ground = (p: Point) => ({ ...p, z: 0 })
const topDown: Project = ({ x, y }) => ({ x: x + 160, y: y + 105 })
const add = (p: Point, v: Point, amount: number): Point => ({
  x: p.x + v.x * amount, y: p.y + v.y * amount, z: p.z + v.z * amount,
})

function interpolate(points: Point[], i: number, t: number, smooth = false) {
  const a = points[i]!
  const b = points[i + 1] ?? a
  if (a.x === b.x && a.y === b.y && a.z === b.z) return a
  const prev = points[i - 1] ?? a
  const next = points[i + 2] ?? b
  function coord(k: keyof Point) {
    if (!smooth) return mix(a[k], b[k], t)
    const u = 1 - t
    const value = mix(a[k], b[k], t*t*(3 - 2*t)) +
      .5*t*u * (u * (b[k] - prev[k]) - t * (next[k] - a[k]))
    return k === 'z' ? clamp(value, Math.min(a.z, b.z), Math.max(a.z, b.z)) : value
  }
  return { x: coord('x'), y: coord('y'), z: coord('z') }
}

function atTime(camera: readonly CameraKeyframe[], points: Point[], time: number, smooth: boolean) {
  const next = camera.findIndex((frame) => frame.timeSec > time)
  const i = next < 0 ? camera.length - 1 : Math.max(0, next - 1)
  const a = camera[i]!
  const b = camera[i + 1] ?? a
  const t = clamp((time - a.timeSec) / (b.timeSec - a.timeSec || 1))
  const turn = ((b.headingDeg - a.headingDeg + 540) % 360) - 180
  return {
    ...interpolate(points, i, t, smooth), heading: a.headingDeg + turn * t,
    pitch: mix(a.pitchDeg ?? 0, b.pitchDeg ?? 0, t),
    // Roll is deliberately unwrapped so a full revolution doesn't disappear.
    roll: mix(a.rollDeg ?? 0, b.rollDeg ?? 0, t),
    lens: a.lens, t, nextLens: b.lens,
  }
}

type Pose = ReturnType<typeof atTime>

function perspective(azimuth: number) {
  const c = Math.cos(azimuth * rad), s = Math.sin(azimuth * rad)
  const up = Math.sin(25 * rad), forward = Math.cos(25 * rad)
  const depth = (p: Point) => (p.x*c + p.y*s) * forward - (p.z - 48) * up
  const scale = (p: Point) => 452 / (610 + depth(p))
  const project: Project = (p) => ({
    x: 160 + (p.y*c - p.x*s) * scale(p),
    y: 112 - ((p.x*c + p.y*s) * up + (p.z - 48) * forward) * scale(p),
  })
  return { project, depth, scale }
}

// Rotate the camera's right/up basis around the pitched optical axis, then
// project the four corners. The first two vertices always mark the top edge.
function framePlane(pos: Pose, range: number, half: number) {
  const h = pos.heading * rad, p = pos.pitch * rad, r = pos.roll * rad
  const front = { x: Math.cos(h)*Math.cos(p), y: Math.sin(h)*Math.cos(p), z: Math.sin(p) }
  const right = { x: -Math.sin(h), y: Math.cos(h), z: 0 }
  const up = { x: -Math.cos(h)*Math.sin(p), y: -Math.sin(h)*Math.sin(p), z: Math.cos(p) }
  const center = add(pos, front, range)
  function corner(x: number, y: number) {
    const across = x*Math.cos(r) + y*Math.sin(r)
    const above = y*Math.cos(r) - x*Math.sin(r)
    return add(add(center, right, across), up, above)
  }
  const height = half * 9/16
  return { center, corners: [corner(-half, height), corner(half, height), corner(half, -height), corner(-half, -height)] }
}

function Frustum({ pos, project, plane, color }: {
  pos: Pose; project: Project; plane: ReturnType<typeof framePlane>; color: string
}) {
  const { center, corners } = plane
  const frame = corners.map(project)
  const apex = project(pos)
  return <g stroke={color} fill={color} strokeLinejoin="round" data-part="frustum">
    {frame.map((point, i) => <g key={i}>
      <polygon points={[apex, point, frame[(i + 1) % 4]!].map(xy).join(' ')} opacity={i % 2 ? .11 : .065} stroke="none" />
      <path d={line([apex, point])} strokeOpacity=".68" />
    </g>)}
    <path d={line([apex, project(center)])} strokeDasharray="2 3" />
    <polygon points={frame.map(xy).join(' ')} fillOpacity=".12" strokeWidth="1.35" />
    <path d={line(frame.slice(0, 2))} strokeWidth="3.6" strokeLinecap="round" data-part="top-edge" />
  </g>
}

function Studio({ project, depth }: ReturnType<typeof perspective>) {
  const corners = [{ x: -150, y: -90, z: 0 }, { x: 150, y: -90, z: 0 }, { x: 150, y: 90, z: 0 }, { x: -150, y: 90, z: 0 }]
  const far = corners.filter((p) => depth(p) >= depth({x:0,y:0,z:0}))
    .sort((a,b) => Math.abs(project(b).x - 160) - Math.abs(project(a).x - 160))[0]!
  const tick = (z: number) => project({ ...far, z })
  const sign = tick(0).x < 160 ? -1 : 1
  const grid = []
  for (let x = -150; x <= 150; x += 30) grid.push([{x,y:-90,z:0}, {x,y:90,z:0}])
  for (let y = -90; y <= 90; y += 30) grid.push([{x:-150,y,z:0}, {x:150,y,z:0}])
  return <g>
    <polygon points={corners.map(project).map(xy).join(' ')} fill={wide} fillOpacity=".025" stroke="var(--border-strong)" />
    <g stroke={secondary} strokeWidth=".8">
      {grid.map(([a,b], i) => <path key={i} d={line([project(a!),project(b!)])}
        opacity={clamp(.23 - (depth(a!)+depth(b!)) / 1500, .1, .36)} />)}
    </g>
    <path d={line([tick(0),tick(96)])} stroke={secondary} />
    {[0,1,2,3,4].map((i) => <g key={i} transform={`translate(${xy(tick(i * 24))})`}>
      <path d={`M0 0h${sign * (i%2 ? 3 : 6)}`} stroke={secondary} />
      {i%2 === 0 && <text x={sign * 8} y="3" fontSize="9" textAnchor={sign < 0 ? 'end' : 'start'} fill={secondary}>{i / 2}m</text>}
    </g>)}
  </g>
}

function actorBase(actor: DiagramActor) {
  return actor.z ?? (actor.kind === 'light' ? .85 : actor.kind === 'object' ? .25 : 0)
}

const heights = { person: .86, obstacle: .85, landmark: .96, vehicle: .16, object: .13, light: .1 }
function Upright({ actor, point, view, hatch }: {
  actor: DiagramActor; point: Point; view: ReturnType<typeof perspective>; hatch: string
}) {
  const { project, depth, scale } = view
  const foot = project(ground(point))
  const size = scale(point)
  const h = (actor.height ?? heights[actor.kind]) * 96
  const a = (actor.facingDeg ?? 0) * rad
  const along = { x: Math.cos(a), y: Math.sin(a), z: 0 }
  const side = { x: -along.y, y: along.x, z: 0 }
  const local = (x: number, y: number, z: number) => add(add({ ...point, z: point.z + z }, along, x), side, y)
  const at = (x: number, y: number, z: number) => project(local(x,y,z))
  const shadow = <ellipse cx={foot.x} cy={foot.y} rx={16*size} ry={5*size} fill={foreground} opacity=".14" />
  if (actor.kind === 'light') return <g transform={`translate(${xy(project(point))})`}>
    <circle r="14" fill={amber} opacity=".12" />
    <SymbolMark actor={actor} hatch={hatch} />
  </g>
  if (actor.kind === 'person') {
    const head = at(0,0,h*.89)
    return <g strokeLinecap="round" strokeLinejoin="round">
      {shadow}
      <g fill="none" stroke={wide}>
        {[-1,1].map((sign) => <g key={sign}>
          <path d={line([at(sign*4,sign*6,0),at(0,sign*3,h*.43)])} strokeWidth={7*size} />
          <path d={line([at(0,sign*8,h*.69),at(3,sign*12,h*.41)])} strokeWidth={5*size} />
        </g>)}
        <path d={line([at(0,0,h*.45),at(0,0,h*.69)])} strokeWidth={18*size} />
      </g>
      <circle cx={head.x} cy={head.y} r={9.5*size} fill={wide} stroke={base} strokeWidth="1.5" />
      <path d={line([head,at(15,0,h*.89)])} stroke={base} strokeWidth="4" />
      <path d={line([head,at(15,0,h*.89)])} stroke={foreground} strokeWidth="2" />
    </g>
  }

  function box(w: number, d: number, bottom: number, top: number, color: string, hatched = false) {
    const ring = (z: number) => [local(-w,-d,z),local(w,-d,z),local(w,d,z),local(-w,d,z)]
    const low = ring(bottom), high = ring(top)
    const faces = low.map((p,i) => {
      const j = (i+1)%4
      return { vertices: [p,low[j]!,high[j]!,high[i]!], i, distance: depth(p)+depth(low[j]!) }
    }).sort((a,b) => b.distance - a.distance)
    return <g stroke={color} strokeLinejoin="round" strokeWidth="1">
      {faces.map(({ vertices, i }) => <g key={i}>
        <polygon points={vertices.map(project).map(xy).join(' ')} fill={hatched ? `url(#${hatch})` : base} />
        <polygon points={vertices.map(project).map(xy).join(' ')} fill={color} fillOpacity={i%2 ? .28 : .13} />
      </g>)}
      <polygon points={high.map(project).map(xy).join(' ')} fill={color} />
    </g>
  }
  switch (actor.kind) {
    case 'landmark': return <g>{shadow}{box(17,14,0,h,secondary)}
      {[.25,.5,.75].map((z) => <path key={z} d={line([at(-17,-14,h*z),at(17,-14,h*z),at(17,14,h*z),at(-17,14,h*z)])+'Z'} stroke={secondary} opacity=".45" fill="none" />)}
    </g>
    case 'obstacle': return box(23,5,0,h,secondary,true)
    case 'vehicle': return <g>{shadow}{box(19,10,1,h*.6,wide)}{box(10,8,h*.6,h,wide)}
      <path d={line([at(18,-6,h),at(26,0,h),at(18,6,h)])} stroke={wide} strokeWidth="2" fill="none" />
    </g>
    case 'object': return <g>{shadow}{point.z > 0 && box(14,14,-point.z,0,secondary)}{box(10,10,0,h,wide)}</g>
  }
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

function Scene({ diagram, lens, time, compact, mode, rotation, deviceModel, focalUnit, onRotate }: {
  diagram: DiagramSpec; lens: LensChoice; time: number; compact: boolean; mode: DiagramMode
  rotation: number; deviceModel: DeviceModel; focalUnit: FocalUnit; onRotate?: (angle: number) => void
}) {
  const id = useId().replace(/:/g, '')
  const drag = useRef<{ pointer: number; x: number; angle: number } | null>(null)
  const { actors, camera, elevationNote } = diagram
  if (!camera.length) return null
  const spatial = mode === '3d'
  const view = perspective(camera[0]!.headingDeg - 26 + rotation)
  const project = spatial ? view.project : topDown
  const points = camera.map((frame) => world(frame, frame.z ?? .6))
  const smooth = diagram.pathStyle === 'smooth' && camera.length >= 3
  const pos = atTime(camera, points, time, smooth)
  // The standard model's continuous dolly zoom ends at 4×. A standalone
  // telephoto shot instead adapts to the 2× crop via the device profile.
  function resolveOptic(choice: LensChoice) {
    if (lens === 'dual-20-60' && deviceModel === 'pocket-4' && choice === 'tele-60mm') {
      return { angle: 22, range: 148, color: wide, label: focalUnit === 'zoom' ? '4× f/2.0' : '80mm f/2.0' }
    }
    const effectiveLens = resolveLensForDevice(choice, deviceModel)
    return { ...optics[effectiveLens], label: formatLensOpticPill(effectiveLens, deviceModel, focalUnit) }
  }
  const optic = resolveOptic(pos.lens ?? lens)
  const next = resolveOptic(pos.nextLens ?? pos.lens ?? lens)
  const angle = mix(optic.angle, next.angle, pos.t)
  const range = mix(optic.range, next.range, pos.t) * (spatial ? .72 : 1)
  const half = range * Math.tan(angle * rad / 2)
  const color = optic.color
  const start = camera.find((frame) => frame.label === '运镜')?.timeSec ?? camera[0]!.timeSec
  const stop = camera.find((frame) => frame.label === '落幅')?.timeSec ?? camera[camera.length - 1]!.timeSec
  const progress = clamp((time - start) / (stop - start || 1))
  const trajectory = [points[0]!]
  points.slice(1).forEach((p, i) => {
    const prev = points[i]!
    if (p.x === prev.x && p.y === prev.y && p.z === prev.z) return
    const count = smooth ? 10 : 1
    for (let j = 1; j <= count; j++) trajectory.push(interpolate(points, i, j/count, smooth))
  })
  const path = trajectory.map(project)
  const shadow = trajectory.map((p) => project(ground(p)))
  const first = path[0]!, last = path[path.length - 1]!
  const moving = path.some((p) => p.x !== first.x || p.y !== first.y)
  const sample = (t: number) => project(atTime(camera, points, mix(start, stop, t), smooth))
  const mid = sample(.55), ahead = sample(.56)
  const direction = Math.atan2(ahead.y - mid.y, ahead.x - mid.x) / rad
  const current = project(pos)
  const plane = framePlane(pos, range, half)
  const axis = project(plane.center)
  const iconAngle = spatial ? Math.atan2(axis.y - current.y, axis.x - current.x) / rad : pos.heading
  const subjects = actors.map((subject) => {
    // A handheld selfie orbit keeps the operator facing the camera throughout.
    const actor = subject.kind === 'person' && subject.label === '自己'
      ? { ...subject, facingDeg: pos.heading + 180 } : subject
    const route = actor.path?.map((p) => world(p, actorBase(actor)))
    const k = progress * ((route?.length ?? 1) - 1)
    const point = route?.length ? interpolate(route, Math.floor(k), k % 1) : world(actor, actorBase(actor))
    const p = project(point)
    const top = project({ ...point, z: point.z + (actor.height ?? heights[actor.kind]) * 96 })
    return { actor, point, route, p, top }
  })
  if (spatial) subjects.sort((a,b) => view.depth(b.point) - view.depth(a.point))

  // Place flags and captions outside the projected silhouettes and the HUD.
  const occupied = [{ ...current, width: 13, height: 11 }, ...subjects.map(({ p, top }) => ({
    x: p.x, y: (p.y + top.y)/2, width: 12, height: Math.abs(p.y - top.y)/2 + 6,
  }))]
  function place(options: FramePoint[], width: number) {
    const choices = options.map((p) => ({ x: clamp(p.x, width+5, 315-width), y: clamp(p.y, 41, 192) }))
    const result = choices.find((p) => occupied.every((q) =>
      Math.abs(p.y - q.y) >= 9 + q.height || Math.abs(p.x - q.x) >= width + q.width)) ?? choices[0]!
    occupied.push({ ...result, width, height: 8 })
    return result
  }
  const pins = [first,last].map((p,i) => {
    const dx = (last.x < first.x ? -1 : 1) * (i ? 24 : -24)
    const dy = i ? -23 : 23
    return place([{x:p.x+dx,y:p.y}, {x:p.x,y:p.y+dy}, {x:p.x+dx,y:p.y+dy},
      {x:p.x-dx,y:p.y}, {x:p.x,y:p.y-dy}, {x:p.x-dx,y:p.y-dy}], 9)
  })
  const labels = subjects.map(({ actor, p, top }) => {
    const w = actor.label.length * 5.5
    const y = (p.y + top.y)/2
    const dy = spatial ? 14 : 23
    return place([{x:p.x,y:top.y-dy}, {x:p.x,y:p.y+dy}, {x:p.x+w+21,y}, {x:p.x-w-21,y},
      {x:p.x+w+21,y:top.y}, {x:p.x-w-21,y:top.y}], w)
  })
  const draggable = spatial && onRotate
  const description = formatFocalText(diagram.description, deviceModel, focalUnit)
  return (
    <svg viewBox="0 0 320 205" role="img" aria-label={description}
      className={`block w-full bg-elevated ${draggable ? 'touch-pan-y cursor-grab select-none active:cursor-grabbing' : ''}`}
      onPointerDown={(event) => {
        if (!draggable || event.button !== 0) return
        drag.current = { pointer: event.pointerId, x: event.clientX, angle: rotation }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }}
      onPointerMove={(event) => {
        const origin = drag.current
        if (draggable && origin && origin.pointer === event.pointerId) {
          onRotate(origin.angle + (event.clientX - origin.x) * 240 / (event.currentTarget.clientWidth || 320))
        }
      }}
      onLostPointerCapture={() => { drag.current = null }}
      onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
      <title>{description}</title>
      <defs>
        <pattern id={id+'grid'} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0V16" fill="none" stroke="var(--border-subtle)" strokeWidth=".9" />
          <circle r="1" fill="var(--border-strong)" />
        </pattern>
        <pattern id={id+'hatch'} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill={base} />
          <path d="M0 5 5 0" stroke={secondary} strokeWidth="1.2" />
        </pattern>
        <linearGradient id={id+'beam'} x1="0" x2="1" y1="0" y2="0">
          <stop stopColor={color} stopOpacity=".42" />
          <stop offset="1" stopColor={color} stopOpacity=".035" />
        </linearGradient>
        <linearGradient id={id+'curtain'} x2="0" y2="1">
          <stop stopColor={rec} stopOpacity=".3" />
          <stop offset="1" stopColor={rec} stopOpacity=".04" />
        </linearGradient>
        <marker id={id+'arrow'} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
          <path d="M1 0 5 3 1 6" fill="none" stroke={wide} strokeWidth="1.2" />
        </marker>
      </defs>
      {spatial ? <Studio {...view} /> : <>
        <rect width="320" height="205" fill={`url(#${id}grid)`} />
        <path d="M160 31V197M8 105H312" stroke="var(--border-strong)" strokeDasharray="2 4" />
        <g transform={`translate(${xy(current)}) rotate(${pos.heading})`}>
          <path d={`M0 0L${range} ${-half}Q${range + 18} 0 ${range} ${half}Z`} fill={`url(#${id}beam)`} stroke={color} strokeOpacity=".35" />
          <path d={`M0 0H${range}`} stroke={color} strokeDasharray="2 4" opacity=".65" />
        </g>
      </>}
      {subjects.map(({ actor, route }) => route && route.length > 1 && (
        <path key={actor.id} d={line(route.map((p) => project(ground(p))))} stroke={wide} strokeDasharray="4 4" strokeWidth="1.5" fill="none" markerEnd={`url(#${id}arrow)`} />
      ))}
      {spatial && moving && <g>
        <path d={line(shadow)} stroke={rec} strokeOpacity=".6" strokeDasharray="2 3" fill="none" />
        <polygon points={[...path, ...shadow.slice().reverse()].map(xy).join(' ')} fill={`url(#${id}curtain)`} data-part="curtain" />
      </g>}
      {subjects.map(({ actor, point, p }) => spatial
        ? <Upright key={actor.id} actor={actor} point={point} view={view} hatch={id+'hatch'} />
        : <g key={actor.id} transform={`translate(${xy(p)}) rotate(${actor.facingDeg ?? 0})`}>
          <SymbolMark actor={actor} hatch={id+'hatch'} />
        </g>)}
      {spatial && <>
        <Frustum pos={pos} project={project} plane={plane} color={color} />
        {[points[0]!,points[points.length-1]!,pos].map((p, i) => <g key={i} stroke={rec} opacity={i === 2 ? 1 : .6}>
          <path d={line([project(p),project(ground(p))])} strokeDasharray="3 3" />
          <ellipse cx={project(ground(p)).x} cy={project(ground(p)).y} rx="4" ry="1.8" fill={rec} />
        </g>)}
      </>}
      {moving && <g fill="none" stroke={rec} strokeWidth="2.2" strokeLinecap="round">
        <path d={line(path)} strokeDasharray="5 4" />
        <path transform={`translate(${xy(mid)}) rotate(${direction})`} d="M-5 -5 2 0 -5 5" />
        {[first,last].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3.5" fill={base} />)}
      </g>}
      {subjects.map(({ actor }, i) => (
        <text key={actor.id} x={labels[i]!.x} y={labels[i]!.y + 3.5} textAnchor="middle" fill={foreground} fontSize={compact ? 10 : 10.5}
          fontWeight="600" stroke={base} strokeWidth="3" paintOrder="stroke">{actor.label}</text>
      ))}
      {pins.map((pin, i) => (
        <g key={i}>
          <path d={line([i ? last : first,pin])} stroke={rec} strokeOpacity=".7" />
          <g transform={`translate(${xy(pin)})`}>
            <circle r="8.5" fill="var(--bg-surface)" stroke={rec} strokeOpacity=".7" />
            <text y="3.5" textAnchor="middle" fill="var(--rec-label)" fontSize="10" fontWeight="bold">{i ? '终' : '起'}</text>
          </g>
        </g>
      ))}
      <g transform={`translate(${xy(current)}) rotate(${iconAngle})`} stroke={base} strokeWidth="1.5" fill={rec}>
        <rect x="-9" y="-8" width="15" height="16" rx="3" />
        <path d="M5 -3 12 -7V7L5 3Z" strokeLinejoin="round" />
        <circle cx="-2" r="2.3" fill={base} />
      </g>
      <path d="M6 17V6H17M303 6H314V17M6 188V199H17M303 199H314V188" fill="none" stroke={secondary} opacity=".65" />
      <Pill x={12} width={56} text={spatial ? '3D 透视' : '2D 俯视'} />
      {elevationNote && <Pill x={73} width={Math.min(150, 14 + Array.from(elevationNote).reduce((n,c) => n + (c.charCodeAt(0) > 255 ? 10 : 6), 0))} text={elevationNote} color={secondary} />}
      <g className="font-mono-tech"><Pill x={230} width={78} text={optic.label} color={color} /></g>
    </svg>
  )
}

export function TopDownDiagram({
  diagram, lens = 'wide-20mm', deviceModel = 'pocket-4p', focalUnit = 'zoom', compact = false, interactive = false,
  activeStepIndex, onActiveStepChange, className = '',
}: TopDownDiagramProps) {
  const { camera } = diagram
  const [mode, setMode] = useState<DiagramMode>(diagram.defaultMode ?? '3d')
  const [rotation, setRotation] = useState(0)
  const labelled = camera.filter((frame) => frame.label)
  const phases = labelled.length ? labelled : camera
  const duration = camera[camera.length - 1]?.timeSec ?? 0
  const targetTime = phases[activeStepIndex ?? 0]?.timeSec ?? 0
  const [time, setTime] = useState(targetTime)
  const [playing, setPlaying] = useState(false)
  const clock = useRef(time)
  const currentPhase = useRef(activeStepIndex ?? 0)
  const notify = useRef(onActiveStepChange)
  const index = Math.max(0, phases.filter((frame) => frame.timeSec <= time).length - 1)

  useEffect(() => { notify.current = onActiveStepChange }, [onActiveStepChange])
  useEffect(() => {
    setPlaying(false)
    setMode(diagram.defaultMode ?? '3d')
    setRotation(0)
    clock.current = targetTime
    currentPhase.current = activeStepIndex ?? 0
    setTime(targetTime)
  }, [diagram])

  // A phase echoed back from playback must not seek to its start again.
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
      <Scene diagram={diagram} lens={lens} compact={compact} time={time} mode={mode} rotation={rotation}
        deviceModel={deviceModel} focalUnit={focalUnit} onRotate={interactive ? setRotation : undefined} />
      {interactive && (
        <div className="border-t border-subtle bg-surface px-3 py-2">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
            <div role="group" aria-label="演练视角" className="flex rounded-xl bg-elevated p-1">
              {(['3d', '2d'] as const).map((value) => (
                <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}
                  className="min-h-9 rounded-lg px-2.5 text-xs font-bold text-secondary aria-pressed:bg-surface aria-pressed:text-wide aria-pressed:shadow-sm">
                  {value === '3d' ? '3D 立体' : '2D 俯视'}
                </button>
              ))}
            </div>
            {mode === '3d' && <button type="button" className="min-h-10 px-1 text-xs font-semibold text-secondary hover:text-primary"
              title="也可在画面上左右拖动" onClick={() => setRotation(rotation ? 0 : -64)}>
              {rotation ? '重置视角' : '侧视高度'}
            </button>}
          </div>
          <div className="flex items-center gap-3">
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
        </div>
      )}
    </div>
  )
}
