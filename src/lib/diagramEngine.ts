import { formatLensOpticPill, resolveLensForDevice } from '../data/deviceProfiles'
import type { CameraKeyframe, DeviceModel, DiagramActor, DiagramMode, FocalUnit, DiagramSpec, FramePoint, LensChoice } from '../types/guide'

const optics = {
  'wide-20mm': { angle: 76, range: 93, tele: false },
  'wide-40mm': { angle: 44, range: 117, tele: false },
  'tele-60mm': { angle: 28, range: 148, tele: true },
  'dual-20-60': { angle: 76, range: 93, tele: false },
}
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const rad = Math.PI / 180

// Keep the original 320:190 floor aspect used by the heading data. All three
// axes use the same world units once converted, including 96 units per 2 m.
export type Point = FramePoint & { z: number }
export type Project = (point: Point) => FramePoint
const world = ({ x, y }: FramePoint, z = 0): Point => ({ x: (x - .5) * 320, y: (y - .5) * 190, z: z * 96 })
export const ground = (p: Point) => ({ ...p, z: 0 })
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

export type Pose = ReturnType<typeof atTime>

export function perspective(azimuth: number) {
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
export function framePlane(pos: Pose, range: number, half: number) {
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

export function studioGeometry({ project, depth }: ReturnType<typeof perspective>) {
  const corners = [{ x: -150, y: -90, z: 0 }, { x: 150, y: -90, z: 0 }, { x: 150, y: 90, z: 0 }, { x: -150, y: 90, z: 0 }]
  const far = corners.filter((p) => depth(p) >= depth({x:0,y:0,z:0}))
    .sort((a,b) => Math.abs(project(b).x - 160) - Math.abs(project(a).x - 160))[0]!
  const tick = (z: number) => project({ ...far, z })
  const sign = tick(0).x < 160 ? -1 : 1
  const grid = []
  for (let x = -150; x <= 150; x += 30) grid.push([{x,y:-90,z:0}, {x,y:90,z:0}])
  for (let y = -90; y <= 90; y += 30) grid.push([{x:-150,y,z:0}, {x:150,y,z:0}])
  return { corners, tick, sign, grid }
}

function actorBase(actor: DiagramActor) {
  return actor.z ?? (actor.kind === 'light' ? .85 : actor.kind === 'object' ? .25 : 0)
}

const heights = { person: .86, obstacle: .85, landmark: .96, vehicle: .16, object: .13, light: .1 }

export function actorGeometry(actor: DiagramActor, point: Point, view: ReturnType<typeof perspective>) {
  const { project, depth, scale } = view
  const foot = project(ground(point))
  const size = scale(point)
  const h = (actor.height ?? heights[actor.kind]) * 96
  const a = (actor.facingDeg ?? 0) * rad
  const along = { x: Math.cos(a), y: Math.sin(a), z: 0 }
  const side = { x: -along.y, y: along.x, z: 0 }
  const local = (x: number, y: number, z: number) => add(add({ ...point, z: point.z + z }, along, x), side, y)
  const at = (x: number, y: number, z: number) => project(local(x,y,z))
  function boxGeometry(w: number, d: number, bottom: number, top: number) {
    const ring = (z: number) => [local(-w,-d,z),local(w,-d,z),local(w,d,z),local(-w,d,z)]
    const low = ring(bottom), high = ring(top)
    const faces = low.map((p,i) => {
      const j = (i+1)%4
      return { vertices: [p,low[j]!,high[j]!,high[i]!], i, distance: depth(p)+depth(low[j]!) }
    }).sort((a,b) => b.distance - a.distance)
    return { faces, high }
  }
  return { foot, size, h, at, boxGeometry }
}

export interface SceneOptions {
  diagram: DiagramSpec
  lens: LensChoice
  time: number
  mode: DiagramMode
  rotation: number
  deviceModel: DeviceModel
  focalUnit: FocalUnit
}

function validPoint({ x, y, z = 0 }: FramePoint & { z?: number }) {
  return [x, y, z].every(n => n >= 0 && n <= 1)
}

export function validDiagram({ camera, actors }: DiagramSpec) {
  return camera.length > 0 && camera.every((f, i) =>
    validPoint(f) && [f.headingDeg, f.pitchDeg ?? 0, f.rollDeg ?? 0, f.timeSec].every(Number.isFinite)
    && f.timeSec >= 0 && (!i || f.timeSec >= camera[i-1]!.timeSec))
    && actors.every(a => validPoint(a) && Number.isFinite(a.facingDeg ?? 0)
      && (a.height === undefined || (a.height >= 0 && a.height <= 1))
      && (!a.path || a.path.every(validPoint)))
}

export function projectScene({ diagram, lens, time, mode, rotation, deviceModel, focalUnit }: SceneOptions) {
  if (!validDiagram(diagram) || !Number.isFinite(time) || !Number.isFinite(rotation)) return null
  const { actors, camera } = diagram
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
      return { angle: 22, range: 148, tele: false, label: focalUnit === 'zoom' ? '4× f/2.0' : '80mm f/2.0' }
    }
    const effectiveLens = resolveLensForDevice(choice, deviceModel)
    return { ...optics[effectiveLens], label: formatLensOpticPill(effectiveLens, deviceModel, focalUnit) }
  }
  const optic = resolveOptic(pos.lens ?? lens)
  const next = resolveOptic(pos.nextLens ?? pos.lens ?? lens)
  const angle = mix(optic.angle, next.angle, pos.t)
  const range = mix(optic.range, next.range, pos.t) * (spatial ? .72 : 1)
  const half = range * Math.tan(angle * rad / 2)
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
  return {
    spatial, view, project, pos, points, optic, range, half, path, shadow, first, last, moving,
    mid, direction, current, plane, iconAngle, subjects, pins, labels,
  }
}
