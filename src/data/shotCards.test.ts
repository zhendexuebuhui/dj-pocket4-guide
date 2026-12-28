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
  'portrait-1': 5, 'portrait-2': 4, 'portrait-group': 3,
  city: 4, nature: 4, documentary: 3, indoor: 3, dynamic: 2, static: 2,
}

it('organizes 30 unique cards in seven groups and nine populated categories', () => {
  expect(SHOT_CARDS).toHaveLength(30)
  expect(new Set(SHOT_CARDS.map((card) => card.id)).size).toBe(30)
  expect(CATEGORY_GROUPS).toHaveLength(7)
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
    card.relatedChapterIds?.forEach((id) => expect(id).toMatch(/^ch-0[1-7]$/))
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
      actor.path?.forEach(withinFrame)
    })
    camera.forEach((frame, i) => {
      withinFrame(frame)
      expect(frame.headingDeg).toBeGreaterThanOrEqual(0)
      expect(frame.headingDeg).toBeLessThan(360)
      if (i) expect(frame.timeSec).toBeGreaterThan(camera[i - 1]!.timeSec)
    })
  })

  it('renders a labelled, finite SVG with locally resolved resources', () => {
    const html = renderToStaticMarkup(createElement(TopDownDiagram, { diagram: card.diagram, lens: card.params.lens, compact: true }))
    expect(html).not.toMatch(/NaN|undefined|Infinity/)
    const dom = new DOMParser().parseFromString(html, 'text/html')
    const svg = dom.querySelector('svg')!
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 190')
    expect(svg.getAttribute('aria-label')).toBe(card.diagram.description)
    expect(svg.textContent).toContain('俯视机位')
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
  expect(articles()).toHaveLength(30)
  click('主角人物')
  expect(articles()).toHaveLength(12)
  click('单人 · 1人')
  expect(articles()).toHaveLength(5)
  click('60mm 中焦')
  expect(articles()).toHaveLength(2)
  const search = document.querySelector<HTMLInputElement>('input[type=search]')!
  change(search, '中焦 跟随')
  expect(articles()).toHaveLength(1)
  change(search, '')
  click('收藏电影感前推聚焦')
  expect(document.querySelector('[role=dialog]')).toBeNull()
  click('电影感前推聚焦')
  expect(document.body.style.overflow).toBe('hidden')
  click('下一张')
  expect(document.querySelector('#shot-title')?.textContent).toContain('眩晕变焦')
  expect(document.querySelector<HTMLButtonElement>('[aria-label=下一张]')?.disabled).toBe(true)
  const slider = document.querySelector<HTMLInputElement>('input[type=range]')!
  const steps = document.querySelectorAll<HTMLButtonElement>('ol button')
  act(() => steps[2]!.click())
  expect(slider.value).toBe('5')
  change(slider, '8.5')
  expect(steps[3]!.getAttribute('aria-pressed')).toBe('true')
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
})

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
  click('演练轨迹')
  act(() => nextFrame(100))
  act(() => nextFrame(1100))
  expect(document.querySelector('svg')?.innerHTML).toContain('translate(128 95) rotate(360)')
  act(() => nextFrame(2400))
  expect(onActiveStepChange).toHaveBeenCalledWith(1)
  click('暂停')
  expect(cancel).toHaveBeenCalled()
})
