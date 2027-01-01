import { actorGeometry, clamp, ground, projectScene, rad, studioGeometry, type SceneOptions } from '@shared/lib/diagramEngine'
import type { FramePoint } from '@shared/types/guide'
import type { Palette } from '../theme'

const pt = (x: number, y: number) => ({ x, y })

export type PaintDiagramOptions = SceneOptions & {
  compact?: boolean
  showHeightOsd?: boolean
}

// All drawing uses the Web diagram's 320 × 205 viewBox. The component owns DPR scaling.
export function paintDiagram(ctx: CanvasRenderingContext2D, options: PaintDiagramOptions, colors: Palette) {
  const base = colors['bg-elevated'], surface = colors['bg-surface']
  const text = colors['text-primary'], muted = colors['text-secondary']
  const wide = colors['accent-cyan'], rec = colors['accent-rec'], amber = colors['accent-amber']
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 320, 205)
  const scene = projectScene(options)
  if (!scene) return
  const { project, view, spatial, points, current, plane, optic, first, last, path, shadow } = scene
  const lens = optic.tele ? colors['accent-tele'] : wide
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  function trace(vertices: FramePoint[]) {
    ctx.beginPath()
    ctx.moveTo(vertices[0]!.x, vertices[0]!.y)
    for (const p of vertices.slice(1)) ctx.lineTo(p.x, p.y)
  }

  function line(vertices: FramePoint[], color: string, width = 1, alpha = 1, dash: number[] = []) {
    trace(vertices)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.globalAlpha = alpha
    ctx.setLineDash(dash)
    ctx.stroke()
    if (dash.length) ctx.setLineDash([])
    ctx.globalAlpha = 1
  }

  function fill(color: string | CanvasGradient, opacity = 1) {
    ctx.fillStyle = color
    ctx.globalAlpha = opacity
    ctx.fill()
    ctx.globalAlpha = 1
  }

  function polygon(vertices: FramePoint[], color: string | CanvasGradient, opacity = 1, border?: string) {
    trace(vertices)
    ctx.closePath()
    fill(color, opacity)
    if (border) line([...vertices, vertices[0]!], border)
  }

  function rounded(x: number, y: number, w: number, h: number, r: number, bg: string, border: string, width = 1) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
    fill(bg)
    ctx.lineWidth = width
    ctx.strokeStyle = border
    ctx.stroke()
  }

  function dot(p: FramePoint, radius: number, color: string, alpha = 1) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI)
    fill(color, alpha)
  }

  function label(p: FramePoint, value: string, color: string, size = 10, outline = false) {
    ctx.font = 'bold ' + size + 'px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (outline) {
      ctx.lineWidth = 3
      ctx.strokeStyle = base
      ctx.strokeText(value, p.x, p.y)
    }
    ctx.fillStyle = color
    ctx.fillText(value, p.x, p.y)
  }

  function local(p: FramePoint, angle: number, draw: () => void) {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(angle * rad)
    draw()
    ctx.restore()
  }

  function arrow(p: FramePoint, angle: number, color: string) {
    local(p, angle, () => line([pt(-5,-4), pt(1,0), pt(-5,4)], color, 2))
  }

  if (spatial) {
    const { grid, corners, tick, sign } = studioGeometry(view)
    polygon(corners.map(project), wide, .025, colors['border-strong'])
    for (const [a,b] of grid) {
      line([project(a!), project(b!)], muted, .8, clamp(.23 - (view.depth(a!) + view.depth(b!)) / 1500, .1, .36))
    }
    line([tick(0), tick(96)], muted)
    for (let i = 0; i <= 4; i++) {
      const p = tick(i * 24)
      line([p, pt(p.x + sign * (i % 2 ? 3 : 6), p.y)], muted)
      if (i % 2 === 0) label(pt(p.x + sign * 14, p.y), i / 2 + 'm', muted, 9)
    }
  } else {
    for (let x = 0; x < 320; x += 16) line([pt(x,0), pt(x,205)], colors['border-subtle'])
    for (let y = 0; y < 205; y += 16) line([pt(0,y), pt(320,y)], colors['border-subtle'])
    line([pt(160,31), pt(160,197)], colors['border-strong'], 1, 1, [2,4])
    line([pt(8,105), pt(312,105)], colors['border-strong'], 1, 1, [2,4])
    const { range, half } = scene
    local(current, scene.pos.heading, () => {
      trace([pt(0,0), pt(range,-half)])
      ctx.quadraticCurveTo(range + 18, 0, range, half)
      ctx.closePath()
      const beam = ctx.createLinearGradient(0, 0, range, 0)
      beam.addColorStop(0, lens + '6B')
      beam.addColorStop(1, lens + '09')
      fill(beam)
      ctx.strokeStyle = lens
      ctx.globalAlpha = .35
      ctx.stroke()
      ctx.globalAlpha = 1
      line([pt(0,0), pt(range,0)], lens, 1, .7, [2,4])
    })
  }

  for (const { route } of scene.subjects) {
    if (!route || route.length < 2) continue
    const track = route.map(v => project(ground(v)))
    line(track, wide, 1.5, 1, [4,4])
    const a = track[track.length - 2]!, b = track[track.length - 1]!
    arrow(b, Math.atan2(b.y - a.y, b.x - a.x) / rad, wide)
  }
  if (spatial && scene.moving) {
    const curtain = [...path, ...shadow.slice().reverse()]
    const ys = curtain.map(p => p.y)
    const gradient = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys))
    gradient.addColorStop(0, rec + '4D')
    gradient.addColorStop(1, rec + '0A')
    polygon(curtain, gradient)
    line(shadow, rec, 1, .6, [2,3])
  }

  for (const { actor, point, p } of scene.subjects) {
    if (actor.kind === 'light') {
      dot(p, 14, amber, .12)
      dot(p, 5, amber)
      for (let i = 0; i < 360; i += 45) local(p, i, () => line([pt(8,0),pt(11,0)], amber, 1.6))
      continue
    }
    if (!spatial) {
      local(p, actor.facingDeg ?? 0, () => {
        switch (actor.kind) {
          case 'person':
            line([pt(-2,-6),pt(-2,6)], wide, 8, .5)
            dot(pt(0,0), 7.5, base)
            dot(pt(0,0), 6, wide)
            polygon([pt(8,-4),pt(14,0),pt(8,4)], wide)
            break
          case 'vehicle':
            polygon([pt(-14,-7),pt(13,-7),pt(13,7),pt(-14,7)], base, 1, wide)
            polygon([pt(-7,-4),pt(4,-4),pt(7,0),pt(4,4),pt(-7,4)], wide, .65)
            arrow(pt(20,0), 0, wide)
            break
          case 'obstacle':
            polygon([pt(-21,-6),pt(21,-6),pt(21,6),pt(-21,6)], base, 1, muted)
            for (let i = -21; i < 15; i += 6) line([pt(i,6),pt(i+6,-6)], muted)
            break
          case 'landmark':
            polygon([pt(-14,7),pt(-14,-4),pt(-6,-10),pt(1,-5),pt(7,-8),pt(14,-2),pt(14,7)], base, 1, text)
            line([pt(-6,-10),pt(-6,7)], muted)
            line([pt(7,-8),pt(7,7)], muted)
            break
          case 'object':
            polygon([pt(0,-11),pt(11,0),pt(0,11),pt(-11,0)], base, 1, wide)
            dot(pt(0,0), 4, wide)
        }
      })
      continue
    }
    const { foot, size, h, at, boxGeometry } = actorGeometry(actor, point, view)
    local(foot, 0, () => { ctx.scale(1, .32); dot(pt(0,0), 16 * size, text, .14) })
    function box(w: number, d: number, bottom: number, top: number, color: string) {
      const { faces, high } = boxGeometry(w, d, bottom, top)
      for (const face of faces) {
        const vertices = face.vertices.map(project)
        polygon(vertices, base)
        polygon(vertices, color, face.i % 2 ? .28 : .13, color)
      }
      polygon(high.map(project), color)
    }
    switch (actor.kind) {
      case 'person': {
        for (const s of [-1,1]) {
          line([at(s*4,s*6,0),at(0,s*3,h*.43)], wide, 7*size)
          line([at(0,s*8,h*.69),at(3,s*12,h*.41)], wide, 5*size)
        }
        line([at(0,0,h*.45),at(0,0,h*.69)], wide, 18*size)
        const head = at(0,0,h*.89), nose = at(15,0,h*.89)
        dot(head, 9.5*size + 1, base)
        dot(head, 9.5*size, wide)
        line([head,nose], base, 4)
        line([head,nose], text, 2)
        break
      }
      case 'landmark':
        box(17,14,0,h,muted)
        for (const z of [h*.25,h*.5,h*.75]) {
          line([at(-17,-14,z),at(17,-14,z),at(17,14,z),at(-17,14,z),at(-17,-14,z)], muted, 1, .5)
        }
        break
      case 'vehicle':
        box(19,10,1,h*.6,wide)
        box(10,8,h*.6,h,wide)
        line([at(18,-6,h),at(26,0,h),at(18,6,h)],wide,2)
        break
      case 'object':
        if (point.z > 0) box(14,14,-point.z,0,muted)
        box(10,10,0,h,wide)
        break
      case 'obstacle':
        box(23,5,0,h,muted)
        for (let z = 0; z < h - 8; z += 9) line([at(-23,-5,z),at(23,-5,z+8)],muted,1,.5)
        break
    }
  }

  if (spatial) {
    const frame = plane.corners.map(project)
    frame.forEach((corner, i) => {
      polygon([current, corner, frame[(i+1)%4]!], lens, i%2 ? .11 : .065)
      line([current, corner], lens, 1, .68)
    })
    line([current, project(plane.center)], lens, 1, 1, [2,3])
    polygon(frame, lens, .12, lens)
    line(frame.slice(0,2), lens, 3.6)
    for (const v of [points[0]!, points[points.length-1]!, scene.pos]) {
      const floor = project(ground(v))
      line([project(v), floor], rec, 1, .8, [3,3])
      local(floor, 0, () => { ctx.scale(1,.45); dot(pt(0,0),4,rec) })
    }
  }
  if (scene.moving) {
    line(path, rec, 2.2, 1, [5,4])
    arrow(scene.mid, scene.direction, rec)
    for (const p of [first,last]) { dot(p,4,rec); dot(p,2.5,base) }
  }
  scene.subjects.forEach(({ actor }, i) => label(scene.labels[i]!, actor.label, text, 10, true))
  scene.pins.forEach((pin, i) => {
    line([i ? last : first, pin], rec)
    dot(pin, 9, rec)
    dot(pin, 8, surface)
    label(pin, i ? '终' : '起', colors['rec-label'])
  })
  local(current, scene.iconAngle, () => {
    rounded(-9, -8, 15, 16, 3, rec, base, 1.5)
    polygon([pt(5,-3),pt(12,-7),pt(12,7),pt(5,3)], rec, 1, base)
    dot(pt(-2,0), 2.3, base)
  })
  for (const x of [6, 314]) {
    for (const y of [6, 199]) {
      line([pt(x, y + (y === 6 ? 11 : -11)), pt(x,y), pt(x + (x === 6 ? 11 : -11), y)], muted, 1, .65)
    }
  }
  const note = options.diagram.elevationNote
  if (options.compact) {
    ctx.textBaseline = 'middle'
    if (options.showHeightOsd && note) {
      ctx.font = '600 10px "SFMono-Regular", Consolas, monospace'
      ctx.textAlign = 'left'
      ctx.fillStyle = muted
      ctx.fillText(note, 16, 19)
    }
    ctx.font = '700 11px "SFMono-Regular", Consolas, monospace'
    ctx.textAlign = 'right'
    ctx.fillStyle = lens
    ctx.fillText(optic.label, 304, 19)
  } else {
    function badge(x: number, width: number, value: string, color: string) {
      rounded(x, 10, width, 19, 5, surface, colors['border-strong'])
      label(pt(x + width/2, 19.5), value, color)
    }
    badge(12, 56, spatial ? '3D 透视' : '2D 俯视', text)
    if (note) {
      const width = Array.from(note).reduce((n,c) => n + (c.charCodeAt(0) > 255 ? 10 : 6), 14)
      badge(73, Math.min(150, width), note, muted)
    }
    badge(230, 78, optic.label, lens)
  }
}
