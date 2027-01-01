// @vitest-environment jsdom
import { act, createElement, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QuickCardsView } from '../components/cards/QuickCardsView'
import { TopDownDiagram } from '../components/diagrams/TopDownDiagram'
import type { FramePoint, ShotCategoryId } from '../types/guide'
import { CATEGORY_GROUPS, getCategoryLabel, isPortraitCategory } from './categories'
import { SHOT_CARDS } from './shotCards'

const counts: Record<ShotCategoryId, number> = {
  'new-year': 3,
  'portrait-1': 5, 'portrait-2': 4, 'portrait-group': 3,
  city: 4, nature: 4, documentary: 3, indoor: 3, dynamic: 2, static: 2, creative: 10,
}

it('organizes 43 unique cards in nine groups and eleven populated categories', () => {
  expect(SHOT_CARDS).toHaveLength(43)
  expect(new Set(SHOT_CARDS.map((card) => card.id)).size).toBe(43)
  expect(CATEGORY_GROUPS).toHaveLength(9)
  expect(CATEGORY_GROUPS[0]).toMatchObject({ id: 'new-year', label: '跨年 · 新年', badge: 'HOT' })
  expect(CATEGORY_GROUPS[1]?.id).toBe('portrait')
  const ids = CATEGORY_GROUPS.flatMap((group) => group.children?.map((child) => child.id) ?? [group.id])
  expect(ids).toEqual(Object.keys(counts))
  for (const [id, count] of Object.entries(counts)) {
    const cards = SHOT_CARDS.filter((card) => card.categoryId === id)
    expect(cards.length).toBeGreaterThanOrEqual(2)
    expect(cards).toHaveLength(count)
    expect(getCategoryLabel(cards[0]!.categoryId)).not.toBe(id)
    expect(isPortraitCategory(cards[0]!.categoryId)).toBe(id.startsWith('portrait-'))
  }
})

function withinFrame({ x, y }: FramePoint) {
  for (const coordinate of [x, y]) {
    expect(coordinate).toBeGreaterThanOrEqual(.04)
    expect(coordinate).toBeLessThanOrEqual(.96)
  }
}

describe.each(SHOT_CARDS)('$id', (card) => {
  it('contains complete instructions and timed handles matching the camera', () => {
    const { steps, params, diagram } = card
    expect(steps.length).toBeGreaterThanOrEqual(3)
    expect(steps.length).toBeLessThanOrEqual(4)
    expect(steps[0]).toMatchObject({ phase: '起幅', durationSec: 2 })
    expect(steps[steps.length - 1]).toMatchObject({ phase: '落幅', durationSec: 2 })
    for (const value of [card.id, card.title, card.summary, card.pitfall, card.editingTip, params.lensLabel,
      params.gimbalLabel, params.ndLabel, params.wbLabel, params.isoLabel, params.shutterLabel]) {
      expect(value.trim().length).toBeGreaterThan(0)
    }
    expect(card.relatedChapterIds?.length).toBeGreaterThan(0)
    card.relatedChapterIds?.forEach((id) => expect(id).toMatch(/^ch-0[1-8]$/))
    let elapsed = 0
    const keys = diagram.camera.filter((frame) => frame.label)
    expect(keys).toHaveLength(steps.length)
    steps.forEach((step, i) => {
      expect(keys[i]).toMatchObject({ label: step.phase, timeSec: elapsed })
      expect(step.durationSec).toBeGreaterThan(0)
      expect(step.instruction.trim()).toBeTruthy()
      elapsed += step.durationSec
    })
    expect(diagram.camera[diagram.camera.length - 1]?.timeSec).toBe(elapsed)
    expect(card.durationHint).toContain(`${elapsed}s`)
    expect(card.durationHint).toContain('前后各 2s')
  })

  it('keeps subjects, motion paths and ordered camera frames on the monitor', () => {
    const { actors, camera } = card.diagram
    expect(actors.length).toBeGreaterThan(0)
    expect(new Set(actors.map(({ id }) => id)).size).toBe(actors.length)
    actors.forEach((actor) => {
      withinFrame(actor)
      expect(actor.z).toBeGreaterThanOrEqual(0)
      expect(actor.height).toBeGreaterThan(0)
      expect(actor.z! + actor.height!).toBeLessThanOrEqual(1)
      actor.path?.forEach(withinFrame)
    })
    camera.forEach((frame, i) => {
      withinFrame(frame)
      expect(frame.z).toBeGreaterThanOrEqual(0)
      expect(frame.z).toBeLessThanOrEqual(1)
      expect(Number.isFinite(frame.pitchDeg)).toBe(true)
      expect(Number.isFinite(frame.rollDeg)).toBe(true)
      expect(frame.headingDeg).toBeGreaterThanOrEqual(0)
      expect(frame.headingDeg).toBeLessThan(360)
      if (i) expect(frame.timeSec).toBeGreaterThan(camera[i - 1]!.timeSec)
    })
  })

  it.each(['3d', '2d'] as const)('renders finite %s SVG with local resources', (mode) => {
    const diagram = mode === '3d' ? card.diagram : { ...card.diagram, defaultMode: mode }
    const html = renderToStaticMarkup(createElement(TopDownDiagram, { diagram, lens: card.params.lens, compact: true }))
    expect(html).not.toMatch(/NaN|undefined|Infinity/)
    const dom = new DOMParser().parseFromString(html, 'text/html')
    const svg = dom.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 205')
    expect(svg.getAttribute('aria-label')).toBe(card.diagram.description)
    expect(svg.getAttribute('data-mode')).toBe(mode)
    expect(svg.textContent).not.toContain('3D 透视')
    expect(svg.textContent).not.toContain('2D 俯视')
    if (mode === '3d') {
      expect(svg.querySelectorAll('[data-part=frustum] polygon')).toHaveLength(5)
      for (const tick of ['0m','1m','2m']) expect(svg.textContent).toContain(tick)
    } else expect(svg.querySelector('[data-part=frustum]')).toBeNull()
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(3)
    for (const match of html.matchAll(/url\(#([^)]+)\)/g)) {
      expect(dom.getElementById(match[1]!)).toBeTruthy()
    }
    expect(dom.querySelector('button')).toBeNull()
  })
})

let root: Root | undefined
function mount(element: ReturnType<typeof createElement>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  root = createRoot(document.body.appendChild(document.createElement('div')))
  act(() => root!.render(element))
}
afterEach(() => {
  if (root) act(() => root!.unmount())
  root = undefined
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

function click(label: string) {
  const button = Array.from(document.querySelectorAll('button')).find((item) =>
    item.getAttribute('aria-label') === label || item.textContent === label)
  if (!button) throw new Error('Missing button ' + label)
  act(() => button.click())
}
function change(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

it('filters, favorites without opening, navigates within results, syncs steps and restores scroll on Esc', () => {
  function Gallery() {
    const [ids, setIds] = useState<string[]>([])
    return createElement(QuickCardsView, {
      favoriteCardIds: ids,
      onToggleFavorite: (id) => setIds(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    })
  }
  mount(createElement(Gallery))
  const articles = () => document.querySelectorAll('article')
  expect(articles()).toHaveLength(43)
  expect(document.querySelector('article[data-hero="true"]')).toBeNull()
  // Clicking non-title regions (diagram / summary / OSD footer) opens detail; clicking star does not
  const firstCard = articles()[0]!
  act(() => firstCard.querySelector('p')!.click())
  expect(document.querySelector('#shot-title')).not.toBeNull()
  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
  expect(document.querySelector('[role=dialog]')).toBeNull()
  act(() => firstCard.querySelector('svg[role="img"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  expect(document.querySelector('#shot-title')).not.toBeNull()
  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
  expect(document.querySelector('[role=dialog]')).toBeNull()
  const categoryButtons = Array.from(document.querySelectorAll('[aria-label=场景分类] button'))
  expect(categoryButtons[1]?.getAttribute('aria-label')).toBe('跨年 · 新年')
  expect(categoryButtons[1]?.textContent).not.toContain('HOT')
  expect(categoryButtons[2]?.getAttribute('aria-label')).toBe('主角人物')
  click('跨年 · 新年')
  expect(articles()).toHaveLength(3)
  expect(document.querySelector('article[data-hero="true"]')).toBeNull()
  expect(document.body.textContent).toContain('匹配 3 个')
  expect(document.body.textContent).toContain('烟花盛放')
  expect(document.body.textContent).toContain('飘雪逆光')
  expect(document.body.textContent).toContain('跨年倒计时')
  click('主角人物')
  expect(articles()).toHaveLength(12)
  click('单人 · 1人')
  expect(articles()).toHaveLength(5)
  const search = document.querySelector<HTMLInputElement>('input[type=search]')!
  change(search, '中焦 跟随')
  expect(articles()).toHaveLength(1)
  change(search, '3×')
  expect(articles()).toHaveLength(2)
  click('收藏电影感前推聚焦')
  expect(document.querySelector('[role=dialog]')).toBeNull()
  click('电影感前推聚焦')
  expect(document.body.style.overflow).toBe('hidden')
  click('下一张')
  expect(document.querySelector('#shot-title')?.textContent).toContain('眩晕变焦')
  expect(document.querySelector<HTMLButtonElement>('[aria-label=下一张]')?.disabled).toBe(true)
  const slider = document.querySelector<HTMLInputElement>('input[type=range]')!
  const timelineSegments = document.querySelectorAll<HTMLButtonElement>('[data-part="proportional-timeline"] button')
  expect(timelineSegments.length).toBeGreaterThanOrEqual(3)
  act(() => timelineSegments[1]!.click())
  expect(timelineSegments[1]!.getAttribute('aria-pressed')).toBe('true')
  const steps = document.querySelectorAll<HTMLButtonElement>('ol button')
  act(() => steps[2]!.click())
  expect(slider.value).toBe('5')
  change(slider, '8.5')
  expect(steps[3]!.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('[role=dialog]')?.textContent).toContain('开拍参数')
  expect(document.querySelector('[role=dialog]')?.textContent).toContain('下一镜怎么接')
  expect(document.querySelector('[role=dialog]')?.textContent).not.toContain('以这些参数试拍')
  click('上一张')
  act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) })
  expect(document.body.style.overflow).toBe('')
  expect(document.querySelector('[role=dialog]')).toBeNull()
  click('收藏夹')
  expect(articles()).toHaveLength(1)
  click('电影感前推聚焦')
  click('取消收藏')
  expect(articles()).toHaveLength(0)
  expect(document.querySelector('[role=dialog]')).toBeNull()
}, 15000)

it('consumes a chapter deep link once, then returns to the selected chapter', () => {
  const consume = vi.fn()
  const open = vi.fn()
  mount(createElement(QuickCardsView, {
    favoriteCardIds: [], onToggleFavorite: vi.fn(), initialCardId: 'p1-dolly-in',
    onConsumeInitialCard: consume, onOpenChapter: open,
  }))
  expect(consume).toHaveBeenCalledTimes(1)
  expect(document.querySelector('#shot-title')?.textContent).toBe('电影感前推聚焦')
  const chapter = Array.from(document.querySelectorAll<HTMLButtonElement>('[role=dialog] button'))
    .find((button) => button.textContent.includes('帧率、双摄焦段'))!
  act(() => chapter.click())
  expect(open).toHaveBeenCalledWith('ch-03')
  expect(document.querySelector('[role=dialog]')).toBeNull()
})

it('animates through zero degrees on the short arc and cancels frames when paused', () => {
  let nextFrame: FrameRequestCallback
  const cancel = vi.fn()
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { nextFrame = fn; return 1 })
  vi.stubGlobal('cancelAnimationFrame', cancel)
  const onActiveStepChange = vi.fn()
  mount(createElement(TopDownDiagram, {
    interactive: true, onActiveStepChange,
    diagram: { view: 'overhead', description: '跨零度', actors: [], camera: [
      { x: .2, y: .5, timeSec: 0, headingDeg: 350 },
      { x: .6, y: .5, timeSec: 2, headingDeg: 10 },
      { x: .8, y: .5, timeSec: 4, headingDeg: 10 },
    ] },
  }))
  expect(document.querySelector('svg')?.textContent).toContain('3D 透视')
  click('2D 俯视')
  expect(document.querySelector('svg')?.textContent).toContain('2D 俯视')
  click('演练轨迹')
  act(() => nextFrame(100))
  act(() => nextFrame(1100))
  expect(document.querySelector('svg')?.innerHTML).toContain('translate(128 105) rotate(360)')
  act(() => nextFrame(2400))
  expect(onActiveStepChange).toHaveBeenCalledWith(1)
  click('暂停')
  expect(cancel).toHaveBeenCalled()
})

it('keeps the lifting orbit and creative poses consistent with their instructions', () => {
  const frames = (id: string) => SHOT_CARDS.find((card) => card.id === id)!.diagram.camera
  const hero = frames('p1-hero-orbit').filter((p) => p.label)
  expect(hero.map((p) => [p.z,p.pitchDeg])).toEqual([[.28,24],[.28,24],[.52,10],[.68,0]])
  const spin = frames('cr-spin-blur')
  expect(spin.every((p) => p.z === .42 && p.pitchDeg === 32)).toBe(true)
  expect(new Set(spin.map((p) => p.headingDeg)).size).toBe(8)
  expect(spin.at(-1)).toMatchObject({ x: spin[0]!.x, y: spin[0]!.y })
  expect(frames('cr-fpv-dive')[0]).toMatchObject({ z: .75, rollDeg: -24 })
  expect(frames('cr-fpv-dive').at(-1)).toMatchObject({ z: .14, rollDeg: 22 })
})

it('orbits by drag, resets, and projects roll while preserving scrub position across views', () => {
  const { diagram } = SHOT_CARDS.find((card) => card.id === 'cr-inception-push')!
  mount(createElement(TopDownDiagram, { diagram, interactive: true, activeStepIndex: 2 }))
  const svg = document.querySelector('svg')!
  const edge = () => svg.querySelector('[data-part=top-edge]')!.getAttribute('d')!
  const slider = document.querySelector<HTMLInputElement>('input[type=range]')!
  expect(slider.value).toBe('5')
  const initial = edge()
  act(() => {
    for (const [event, x] of [['pointerdown', 0], ['pointermove', 75], ['pointerup', 75]] as const) {
      svg.dispatchEvent(new MouseEvent(event, { bubbles: true, clientX: x }))
    }
  })
  expect(edge()).not.toEqual(initial)
  click('重置视角')
  expect(edge()).toEqual(initial)
  click('侧视高度')
  expect(edge()).not.toEqual(initial)
  click('重置视角')
  const edgeDirection = () => {
    const [x1,,x2] = edge().slice(1).split(/[L ]/).map(Number)
    return Math.sign(x2! - x1!)
  }
  change(slider, '0')
  expect(edgeDirection()).toBe(1)
  change(slider, '8')
  expect(edgeDirection()).toBe(-1)
  click('2D 俯视')
  expect(svg.textContent).toContain('2D 俯视')
  click('3D 立体')
  expect(slider.value).toBe('8')
  expect(edgeDirection()).toBe(-1)
})

it.each([
  ['pocket-4p', 'zoom', '3× f/1.8'],
  ['pocket-4p', 'mm', '60mm f/1.8'],
  ['pocket-4', 'zoom', '2× f/2.0'],
  ['pocket-4', 'mm', '40mm 2×'],
] as const)('adapts optics and telemetry for %s in %s', (deviceModel, focalUnit, optic) => {
  mount(createElement(QuickCardsView, { favoriteCardIds: [], onToggleFavorite: vi.fn(), deviceModel, focalUnit }))
  expect(document.querySelector('[aria-label=镜头筛选]')).toBeNull()
  const standard = deviceModel === 'pocket-4'
  expect(document.body.textContent).toContain(standard ? 'ActiveTrack 7.0' : 'ActiveTrack 8.0')
  if (standard) expect(document.body.textContent).not.toMatch(/D-Log 2/i)
  click('电影感前推聚焦')
  const dialog = document.querySelector('[role=dialog]')!
  expect(dialog.querySelector('figure svg')!.textContent).toContain(optic)
  expect(dialog.textContent).toContain(standard ? 'ActiveTrack 7.0' : 'ActiveTrack 8.0')
  expect(dialog.textContent?.includes('已自动切换')).toBe(standard)
  click('关闭详情')
  click('希区柯克眩晕变焦')
  expect(document.querySelector('[role=dialog]')!.textContent).toContain(focalUnit === 'zoom'
    ? (standard ? '1×→4×' : '1×→3×/4×') : (standard ? '20→80mm' : '20→60mm'))
  change(document.querySelector<HTMLInputElement>('input[type=range]')!, '8')
  expect(document.querySelector('[role=dialog] figure svg')!.textContent).toContain(standard
    ? (focalUnit === 'zoom' ? '4× f/2.0' : '80mm f/2.0') : optic)
})

it('finds cards by either focal notation and by creative technique', () => {
  mount(createElement(QuickCardsView, { favoriteCardIds: [], onToggleFavorite: vi.fn() }))
  const search = document.querySelector<HTMLInputElement>('input[type=search]')!
  for (const q of ['20mm','60mm','1x','2x','3x','4x','3×','慢门','王家卫','旋焦','盗梦空间','延时','烟花','飘雪','跨年','新年']) {
    change(search, q)
    expect(document.querySelectorAll('article').length, q).toBeGreaterThan(0)
  }
  change(search, '')
  click('创意与延时')
  expect(document.querySelectorAll('article')).toHaveLength(10)
})
