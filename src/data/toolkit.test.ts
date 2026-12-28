// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LearnView } from '../components/learn/LearnView'
import { FieldToolkitView } from '../components/tools/FieldToolkitView'
import type { SingleLens } from '../types/guide'
import { LEARNING_CHAPTERS } from './chapters'
import {
  calculateFieldExposure, CAMERA_PRESETS, LIGHTING_OPTIONS, PRESHOOT_CHECKLIST, TROUBLESHOOTING_ITEMS,
} from './presets'
import { SHOT_CARDS } from './shotCards'

function expectUniqueIds(items: readonly { id: string }[], count: number) {
  expect(items).toHaveLength(count)
  expect(new Set(items.map(item => item.id.trim())).size).toBe(count)
  expect(items.every(item => item.id.trim())).toBe(true)
}

describe('field guide content', () => {
  it('links seven chapters to real shot cards and provides a full lesson for every section', () => {
    expectUniqueIds(LEARNING_CHAPTERS, 7)
    expect(LEARNING_CHAPTERS.map(item => item.widget)).toEqual([
      'anatomy', 'exposure-triangle', 'dual-lens-compare', undefined, undefined, 'six-shot-coverage', 'troubleshooting',
    ])
    const cards = new Set(SHOT_CARDS.map(card => card.id))
    LEARNING_CHAPTERS.forEach((chapter, index) => {
      expect(chapter.chapterNo).toBe('0' + (index + 1))
      expect(chapter.id).toBe('ch-' + chapter.chapterNo)
      expect(chapter.readingMinutes).toBeGreaterThan(0)
      expect(chapter.relatedCardIds?.length).toBeGreaterThan(0)
      chapter.relatedCardIds?.forEach(id => expect(cards.has(id), id).toBe(true))
      expect(chapter.sections.length).toBeGreaterThanOrEqual(3)
      expect(chapter.sections.length).toBeLessThanOrEqual(4)
      expectUniqueIds(chapter.sections, chapter.sections.length)
      expect(chapter.sections.some(section => section.comparison?.rows.length)).toBe(true)
      for (const section of chapter.sections) {
        for (const layer of [section.universalPrinciple, section.pocket4pPractice, section.aiEditTakeaway]) {
          expect(layer.trim().length).toBeGreaterThan(15)
        }
        expect(section.keyPoints?.length).toBeGreaterThan(0)
      }
    })
  })

  it('keeps all four preset settings internally consistent', () => {
    expectUniqueIds(CAMERA_PRESETS, 4)
    expect(CAMERA_PRESETS.map(({ slot, params: p }) => [slot, p.lens, p.fps, p.colorProfile])).toEqual([
      ['C1', 'wide-20mm', 24, 'D-Log 2'], ['C2', 'wide-20mm', 60, 'D-Log 2'],
      ['C3', 'tele-60mm', 60, 'Normal'], ['C4', 'wide-20mm', 30, 'Normal'],
    ])
    for (const preset of CAMERA_PRESETS) {
      const p = preset.params
      expect(p.resolution).toBe('4K')
      expect(p.shutterSeconds).toBeCloseTo(1 / Number(p.shutterLabel.slice(2, -1)), 8)
      expect(p.wbLabel).toBe(p.whiteBalanceK + 'K')
      expect(preset.aiBenefit.trim()).toBeTruthy()
      expect(preset.useCase.trim()).toBeTruthy()
    }
  })

  it('includes preparation, shooting, backup and six distinct quick fixes', () => {
    expectUniqueIds(PRESHOOT_CHECKLIST, 10)
    expectUniqueIds(TROUBLESHOOTING_ITEMS, 6)
    expect(new Set(PRESHOOT_CHECKLIST.map(item => item.group))).toEqual(new Set(['preparation', 'capture', 'backup']))
    for (const item of [...PRESHOOT_CHECKLIST, ...TROUBLESHOOTING_ITEMS]) {
      expect(Object.values(item).every(value => value.trim())).toBe(true)
    }
    expect(new Set(TROUBLESHOOTING_ITEMS.map(item => item.symptom)).size).toBe(6)
  })
})

describe('exposure at fixed aperture', () => {
  const base = { lens: 'wide-20mm', fps: 30, lighting: 'overcast' } as const
  const lenses: readonly SingleLens[] = ['wide-20mm', 'wide-40mm', 'tele-60mm']
  const shutters = [[24, 50], [25, 50], [30, 60], [60, 120], [120, 240], [240, 480]] as const

  it.each(shutters)('uses a practical 180° label at %i fps and retains exact seconds', (fps, denominator) => {
    const result = calculateFieldExposure({ ...base, fps })
    expect(result.targetShutterLabel).toBe(`1/${denominator}s`)
    expect(result.targetShutterSeconds).toBeCloseTo(1 / (2 * fps), 10)
  })

  it('uses fewer stops for a shorter exposure and rejects invalid shooting parameters', () => {
    const quarter = calculateFieldExposure({ ...base, shutterAngleDeg: 90 })
    expect(quarter.targetShutterSeconds).toBeCloseTo(1/120, 10)
    expect(quarter.ndStops).toBeLessThanOrEqual(calculateFieldExposure(base).ndStops)
    for (const fps of [0, -1, NaN, Infinity]) expect(() => calculateFieldExposure({ ...base, fps })).toThrow(RangeError)
    for (const shutterAngleDeg of [0, -20, NaN, 361]) expect(() => calculateFieldExposure({ ...base, shutterAngleDeg })).toThrow(RangeError)
  })

  it('changes the filter near a rounding boundary for the brighter f/1.8 lens, not the 2× crop', () => {
    const wide = calculateFieldExposure(base)
    const crop = calculateFieldExposure({ ...base, lens: 'wide-40mm' })
    const tele = calculateFieldExposure({ ...base, lens: 'tele-60mm' })
    expect(wide.apertureNote).toContain('f/2.0')
    expect(tele.apertureNote).toContain('f/1.8')
    expect(tele.apertureNote).toContain('1/3')
    expect(crop.ndStops).toBe(wide.ndStops)
    expect(tele.ndStops).toBeGreaterThan(wide.ndStops)
  })

  it('returns coherent exposure suggestions for all 108 field combinations', () => {
    expectUniqueIds(LIGHTING_OPTIONS, 6)
    for (const lens of lenses) for (const [fps] of shutters) {
      const stops = LIGHTING_OPTIONS.map(({ id: lighting }) => {
        const result = calculateFieldExposure({ lens, fps, lighting })
        expect([0, 3, 4, 5, 6]).toContain(result.ndStops)
        expect(result.recommendedNd).toBe(result.ndStops ? 'ND' + 2 ** result.ndStops : '无需 ND')
        expect(result.recommendedIso).toMatch(/^\d+/)
        expect(result.recommendedWb).toMatch(/^\d+K$/)
        expect(result.colorSuggestion.trim()).toBeTruthy()
        expect(result.fieldMantra.trim()).toBeTruthy()
        if (lighting === 'night-neon') expect(result.recommendedNd).toBe('无需 ND')
        return result.ndStops
      })
      expect(stops).toEqual([...stops].sort((a, b) => b - a))
      expect(stops[0]).toBeGreaterThan(stops[2]!)
    }
  })
})

describe('learning and field controls', () => {
  let root: Root
  let container: HTMLElement
  const toggle = vi.fn()
  const jump = vi.fn()
  const consume = vi.fn()
  const learn = { completedChapterIds: ['ch-01', 'stale'], onToggleChapterComplete: toggle,
    onJumpToCard: jump, onJumpToTools: jump, onConsumeInitialChapter: consume }

  function click(label: string) {
    const button = Array.from(container.querySelectorAll('button')).find(node =>
      node.textContent?.trim() === label || node.getAttribute('aria-label') === label)
    if (!button) throw new Error(`Button missing: ${label}`)
    act(() => button.click())
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('scrollTo', vi.fn())
    container = document.body.appendChild(document.createElement('div'))
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('filters progress and opens chapters, labs, and linked cards', () => {
    act(() => root.render(createElement(LearnView, learn)))
    expect(container.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')).toBe('1')
    click('已学')
    expect(container.textContent).not.toContain('CH.02')
    const chapterCard = Array.from(container.querySelectorAll('button')).find(button => button.textContent?.includes('CH.01'))
    act(() => chapterCard!.click())
    click('Zoom 键')
    expect(container.textContent).toContain('平滑推近')
    click('下一章')
    click('1/1000s')
    expect(container.textContent).toContain('偏暗')
    click('标记已学')
    expect(toggle).toHaveBeenCalledWith('ch-02')
    click(SHOT_CARDS.find(item => item.id === 'p1-dolly-zoom')!.title)
    expect(jump).toHaveBeenCalledWith('p1-dolly-zoom')
    click('下一章')
    click('后退保持人像大小')
    expect(container.textContent).toContain('透视压缩')
    click('上一章')
    click('返回章节列表')
    click('未学')
    expect(container.textContent).not.toContain('CH.01')
  })

  it('consumes a chapter link once and keeps the reader open when the parent clears it', () => {
    act(() => root.render(createElement(LearnView, { ...learn, initialChapterId: 'ch-06' })))
    act(() => root.render(createElement(LearnView, learn)))
    expect(consume).toHaveBeenCalledTimes(1)
    click('03 细节特写')
    expect(container.textContent).toContain('液面上升')
    click('下一章')
    expect(container.querySelectorAll('details')).toHaveLength(6)
    click('打开现场工具')
    expect(jump).toHaveBeenCalledOnce()
  })

  it('retains calculator settings, warns about unsupported modes and wires up the checklist', () => {
    const props = { checkedChecklistIds: ['glass', 'glass', 'stale'], onToggleChecklistItem: toggle, onResetChecklist: jump }
    act(() => root.render(createElement(FieldToolkitView, props)))
    click('60mm f/1.8')
    click('240')
    click('夜景霓虹')
    expect(container.textContent).toContain('1/480s')
    expect(container.textContent).toContain('最高 200fps')
    expect(container.textContent).toContain('无需 ND')
    click('C1–C4 预设')
    expect(container.querySelectorAll('article')).toHaveLength(4)
    click('30秒清单 & 急救')
    expect(container.textContent).toContain('1 / 10')
    expect(container.querySelectorAll('input')).toHaveLength(10)
    act(() => container.querySelector('input')!.click())
    expect(toggle).toHaveBeenCalledWith('glass')
    click('重置清单')
    expect(jump).toHaveBeenCalledOnce()
    click('ND 速算器')
    expect(container.textContent).toContain('1/480s')
  })
})
