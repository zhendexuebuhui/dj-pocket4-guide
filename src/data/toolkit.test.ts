// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LearnView } from '../components/learn/LearnView'
import { AppShell } from '../components/layout/AppShell'
import { Pocket4AnatomySvg } from '../components/diagrams/Pocket4AnatomySvg'
import { FieldToolkitView } from '../components/tools/FieldToolkitView'
import type { SingleLens } from '../types/guide'
import { LEARNING_CHAPTERS } from './chapters'
import {
  calculateFieldExposure, calculateTimelapse, CAMERA_PRESETS, getPresetsForDevice, LIGHTING_OPTIONS,
  PRESHOOT_CHECKLIST, TIMELAPSE_SUBJECT_OPTIONS, TROUBLESHOOTING_ITEMS,
} from './presets'
import { SHOT_CARDS } from './shotCards'

function expectUniqueIds(items: readonly { id: string }[], count: number) {
  expect(items).toHaveLength(count)
  expect(new Set(items.map(item => item.id.trim())).size).toBe(count)
  expect(items.every(item => item.id.trim())).toBe(true)
}

describe('field guide content', () => {
  it('links eight chapters to real shot cards and provides a full lesson for every section', () => {
    expectUniqueIds(LEARNING_CHAPTERS, 8)
    expect(LEARNING_CHAPTERS.map(item => item.widget)).toEqual([
      'anatomy', 'exposure-triangle', 'dual-lens-compare', undefined, undefined, 'six-shot-coverage', 'troubleshooting', undefined,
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

  it('adapts the four preset slots without changing the original lens or Log profile', () => {
    const single = getPresetsForDevice('pocket-4', 'zoom')
    const dual = getPresetsForDevice('pocket-4p', 'mm')
    expect(single.map(p => p.params.colorProfile)).toEqual(['D-Log', 'D-Log', 'Normal', 'Normal'])
    expect(single[0]!.params.lensLabel).toContain('1×')
    expect(single[0]!.aiBenefit).not.toContain('D-Log 2')
    expect(single[2]).toMatchObject({ name: '2× 无损人像特写档', params: { lens: 'wide-40mm', activeTrack: true } })
    expect(single[2]!.tagline).toContain('ActiveTrack 7.0')
    expect(single[3]!.name).toBe('城市暗光直出夜景档')
    expect(dual[0]!.params.colorProfile).toBe('D-Log 2')
    expect(dual[2]!.params.lensLabel).toContain('60mm')
    expect(dual[2]!.tagline).toContain('ActiveTrack 8.0')
    expect(CAMERA_PRESETS[2]!.params.lens).toBe('tele-60mm')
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

describe('timelapse planning', () => {
  const intervals = { traffic: 1, clouds: 2, sunset: 4, 'hyperlapse-walk': 1 }
  it.each([24, 25, 30] as const)('calculates frames and minutes for all subjects at %i fps', outputFps => {
    expectUniqueIds(TIMELAPSE_SUBJECT_OPTIONS, 4)
    for (const { id: subject } of TIMELAPSE_SUBJECT_OPTIONS) for (const outputSec of [5, 8, 12, 15]) {
      const plan = calculateTimelapse({ subject, outputSec, outputFps })
      const totalFrames = outputSec * outputFps
      expect(plan.intervalSec).toBe(intervals[subject])
      expect(plan.totalFrames).toBe(totalFrames)
      expect(plan.shootDurationMin).toBe(Number((totalFrames * intervals[subject] / 60).toFixed(1)))
      expect(plan.recommendedMode).toMatch(/lapse/)
      expect(plan.recommendedShutter).toMatch(/^1\//)
      expect(plan.ndAdvice).toContain('ND')
      expect(plan.fieldTip.length).toBeGreaterThan(10)
    }
  })
  it('rejects invalid durations', () => {
    for (const outputSec of [NaN, Infinity, 0, -1]) {
      expect(() => calculateTimelapse({ subject: 'traffic', outputSec, outputFps: 25 })).toThrow(RangeError)
    }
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

  it('maps a stale telephoto selection to the Pocket 4 crop at f/2.0', () => {
    const single = calculateFieldExposure({ ...base, device: 'pocket-4', lens: 'tele-60mm' })
    expect(single).toEqual(calculateFieldExposure({ ...base, device: 'pocket-4', lens: 'wide-40mm' }))
    expect(single.colorSuggestion).toBe('10-bit D-Log · 14 档宽容度')
    expect(single.apertureNote).toContain('f/2.0')
    expect(single.apertureNote).not.toMatch(/60mm|1\.8/)
    expect(calculateFieldExposure({ ...base, device: 'pocket-4p' }).colorSuggestion).toContain('D-Log 2 · LOFIC')
    expect(calculateFieldExposure({ ...base, lens: 'tele-60mm' }).ndStops).toBeGreaterThan(single.ndStops)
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

  it('exposes both controlled header switches and their defaults', () => {
    const props = { theme: 'dark', activeTab: 'learn', onThemeToggle: vi.fn(), onTabChange: vi.fn(),
      onDeviceModelChange: toggle, onFocalUnitChange: jump, children: null } as const
    act(() => root.render(createElement(AppShell, props)))
    const active = (label: string) => container.querySelector(`[aria-label="${label}"] [aria-pressed=true]`)?.textContent
    expect(active('切换机型')).toBe('4P')
    expect(active('焦段单位')).toBe('倍')
    expect(container.textContent).not.toContain('1×/3× DUAL')
    click('切换到 Pocket 4')
    click('切换为毫米焦段显示')
    expect(toggle).toHaveBeenCalledWith('pocket-4')
    expect(jump).toHaveBeenCalledWith('mm')
    act(() => root.render(createElement(AppShell, { ...props, deviceModel: 'pocket-4', focalUnit: 'mm' })))
    expect(active('切换机型')).toBe('4')
    expect(active('焦段单位')).toBe('mm')
    expect(container.textContent).not.toContain('20mm 1" SINGLE')
    click('切换到 Pocket 4P')
    click('切换为倍数显示')
    expect(toggle).toHaveBeenLastCalledWith('pocket-4p')
    expect(jump).toHaveBeenLastCalledWith('zoom')
  })

  it('changes the camera head and keeps the selected hotspot across model changes', () => {
    act(() => root.render(createElement(Pocket4AnatomySvg, { deviceModel: 'pocket-4' })))
    expect(container.querySelector('[aria-label="光学中焦"]')).toBeNull()
    expect(container.textContent).toContain('107GB · ActiveTrack 7.0')
    click('无损裁切')
    expect(container.textContent).toContain('2× 无损裁切')
    click('Zoom 键')
    expect(container.textContent).toContain('单击 1×↔2×，双击 4×')
    act(() => root.render(createElement(Pocket4AnatomySvg, { deviceModel: 'pocket-4p', focalUnit: 'mm' })))
    expect(container.textContent).toContain('20mm↔60mm')
    click('光学中焦')
    expect(container.textContent).toContain('60mm f/1.8')
    expect(container.textContent).toContain('103GB · ActiveTrack 8.0')
  })

  it('adapts exposure and framing as the model changes in the reader', () => {
    act(() => root.render(createElement(LearnView, { ...learn, initialChapterId: 'ch-02', deviceModel: 'pocket-4' })))
    click('2× f/2.0')
    expect(container.textContent).toContain('0.0 EV')
    expect(container.textContent).not.toMatch(/f\/1\.8|双摄/)
    act(() => root.render(createElement(LearnView, { ...learn, focalUnit: 'mm' })))
    expect(container.textContent).toContain('+0.3 EV')
    click('下一章')
    expect(container.textContent).toContain('60mm光学中焦')
    act(() => root.render(createElement(LearnView, { ...learn, deviceModel: 'pocket-4', focalUnit: 'mm' })))
    click('80mm数码变焦')
    expect(container.textContent).toContain('数码裁切')
    expect(container.textContent).not.toMatch(/60mm|LOFIC|D-Log 2|双摄/)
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

  it('opens the creative chapter, four comparisons and the linked hyperlapse exercise', () => {
    act(() => root.render(createElement(LearnView, { ...learn, initialChapterId: 'ch-08', deviceModel: 'pocket-4' })))
    expect(container.textContent).toContain('Pocket 4 单摄实操')
    expect(container.textContent).toContain('剪辑怎么接')
    expect(container.textContent).not.toContain('当前机型：')
    expect(container.textContent).not.toContain('AI 剪辑赋能')
    expect(container.querySelectorAll('table')).toHaveLength(4)
    expect(container.textContent).toContain('1/12s')
    expect(container.textContent).toContain('360°')
    click(SHOT_CARDS.find(card => card.id === 'cr-hyperlapse-walk')!.title)
    expect(jump).toHaveBeenCalledWith('cr-hyperlapse-walk')
    click('返回目录')
    expect(container.querySelector('[role=progressbar]')?.getAttribute('aria-valuemax')).toBe('8')
  })

  it('retains calculator settings, warns about unsupported modes and wires up the checklist', () => {
    const props = { checkedChecklistIds: ['glass', 'glass', 'stale'], onToggleChecklistItem: toggle, onResetChecklist: jump }
    act(() => root.render(createElement(FieldToolkitView, props)))
    expect(container.querySelectorAll('[data-part="fov-option"]')).toHaveLength(3)
    expect(container.querySelector('[data-part="fps-dial"]')).not.toBeNull()
    expect(container.querySelector('[data-part="ev-ribbon"]')).not.toBeNull()
    expect(container.querySelector('[data-part="nd-meter"]')).not.toBeNull()
    expect(container.querySelector('[data-part="shutter-disc"]')).not.toBeNull()
    expect(container.textContent).not.toContain('按 ISO 100 和典型光照估算')
    click('3× f/1.8')
    click('240')
    click('夜景霓虹')
    expect(container.textContent).toContain('1/480s')
    expect(container.textContent).toContain('最高 200fps')
    expect(container.textContent).toContain('无需 ND')
    click('C1–C4 预设')
    expect(container.querySelectorAll('article')).toHaveLength(4)
    expect(container.querySelector('[data-part="preset-dial"]')).not.toBeNull()
    expect(container.querySelectorAll('[data-part="gimbal-axis-svg"]')).toHaveLength(4)
    expect(container.querySelectorAll('[data-part="preset-osd-trio"]')).toHaveLength(4)
    const c2SlotButton = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-part="preset-dial"] button')).find(b => b.textContent?.includes('C2'))!
    act(() => c2SlotButton.click())
    expect(container.querySelector('#preset-card-C2')?.getAttribute('data-highlighted')).toBe('true')
    expect(container.textContent).not.toContain('C1–C4 是本指南的四套参数组合')
    click('30秒清单 & 急救')
    expect(container.querySelector('[data-part="checklist-meter"]')).not.toBeNull()
    expect(container.querySelector('[data-part="checklist-meter"] [role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('1')
    expect(container.querySelector('[data-part="troubleshooting-cards"]')).not.toBeNull()
    expect(container.textContent).toContain('1 / 10')
    expect(container.textContent).toContain('PRE-FLIGHT')
    expect(container.querySelectorAll('input')).toHaveLength(10)
    act(() => container.querySelector('input')!.click())
    expect(toggle).toHaveBeenCalledWith('glass')
    click('重置清单')
    expect(jump).toHaveBeenCalledOnce()
    // Render all 10 checked to confirm READY indicator
    act(() => root.render(createElement(FieldToolkitView, {
      ...props,
      checkedChecklistIds: PRESHOOT_CHECKLIST.map(i => i.id),
    })))
    expect(container.textContent).toContain('10 / 10')
    expect(container.textContent).toContain('READY')
    click('ND 速算器')
    expect(container.textContent).toContain('1/480s')
  })

  it('recomputes timing and hides the telephoto option after switching to Pocket 4', () => {
    const props = { checkedChecklistIds: [], onToggleChecklistItem: toggle, onResetChecklist: jump, focalUnit: 'mm' } as const
    act(() => root.render(createElement(FieldToolkitView, props)))
    click('60mm f/1.8')
    act(() => root.render(createElement(FieldToolkitView, { ...props, deviceModel: 'pocket-4' })))
    expect(container.textContent).not.toMatch(/60mm|f\/1\.8|D-Log 2/)
    expect(container.querySelector('fieldset [aria-pressed=true]')?.textContent).toContain('40mm')
    click('延时速算')
    expect(container.querySelectorAll('[data-part="timelapse-subject"]')).toHaveLength(4)
    expect(container.querySelector('[data-part="interval-dial"]')).not.toBeNull()
    expect(container.querySelector('[data-part="compression-bar"]')).not.toBeNull()
    expect(container.querySelector('[data-part="filmstrip-meter"]')).not.toBeNull()
    expect(container.textContent).not.toContain('总帧数 = 成片秒数')
    click('日出日落')
    click('12s')
    click('30fps')
    expect(container.textContent).toContain('360 帧')
    expect(container.textContent).toContain('共 360 张')
    expect(container.textContent).toContain('24 分钟')
    expect(container.textContent).toContain('120×')
    // Manual interval dial override recalculates duration and compression ratio
    click('间隔 10s')
    expect(container.textContent).toContain('60 分钟')
    expect(container.textContent).toContain('300×')
    click('30秒清单 & 急救')
    expect(container.textContent).toContain('单摄磁吸 ND')
    expect(container.textContent).toContain('ActiveTrack 7.0')
    expect(container.textContent).not.toMatch(/双摄|60mm|ActiveTrack 8/)
  })
})
