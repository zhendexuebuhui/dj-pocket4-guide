import { expect, it } from 'vitest'
import { SHOT_CARDS } from '../data/shotCards'
import { projectScene, validDiagram } from './diagramEngine'

it('projects every shot and its frustum at intermediate times from both views', () => {
  for (const { diagram, params } of SHOT_CARDS) {
    const end = diagram.camera[diagram.camera.length - 1]!.timeSec
    for (const mode of ['2d', '3d'] as const) {
      for (const deviceModel of ['pocket-4', 'pocket-4p'] as const) {
        for (const rotation of [0, -64, 170]) {
          const scene = projectScene({
            diagram, mode, deviceModel, lens: params.lens, focalUnit: 'zoom', time: end * .53, rotation,
          })
          if (!scene) throw new Error(diagram.description)
          const points = [
            ...scene.path, ...scene.shadow, ...scene.labels, ...scene.pins, ...scene.plane.corners.map(scene.project),
            ...scene.subjects.flatMap(s => [s.p, s.top]), scene.current,
          ]
          expect(points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
        }
      }
    }
  }
})

it('rejects invalid coordinates before passing a scene to either renderer', () => {
  const { diagram } = SHOT_CARDS[0]!
  const frame = diagram.camera[0]!
  expect(validDiagram({ ...diagram, camera: [] })).toBe(false)
  expect(validDiagram({ ...diagram, camera: [{ ...frame, x: -1 }] })).toBe(false)
  expect(validDiagram({ ...diagram, camera: [{ ...frame, pitchDeg: NaN }] })).toBe(false)
  expect(validDiagram({ ...diagram, actors: [{ ...diagram.actors[0]!, path: [{ x: .5, y: Infinity }] }] })).toBe(false)
})
