// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from './App'

declare const jsdom: { window: Window }
let root: Root

function mount() {
  root = createRoot(document.body.appendChild(document.createElement('div')))
  act(() => root.render(<App />))
}

function click(label: string) {
  const button = Array.from(document.querySelectorAll('button')).find(
    (item) => item.getAttribute('aria-label') === label || item.textContent?.trim() === label,
  )
  if (!button) throw new Error(`Missing button: ${label}`)
  act(() => button.click())
}

function clickContaining(text: string) {
  const button = Array.from(document.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  )
  if (!button) throw new Error(`Missing button containing: ${text}`)
  act(() => button.click())
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', vi.fn())
  document.head.innerHTML = '<meta name="theme-color" />'
  // Node 25 may expose its own storage instead of jsdom's window storage.
  vi.stubGlobal('localStorage', jsdom.window.localStorage)
  localStorage.clear()
})

afterEach(() => {
  act(() => root?.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('supports v2.0 3D/2D diagrams, Pocket 4/4P & zoom/mm switches, 43 cards, 8 chapters, and timelapse tools', () => {
  mount()

  // 1. Default 43 cards, zoom mode, 3D view + Hero card
  expect(document.querySelectorAll('article')).toHaveLength(43)
  expect(document.querySelector('article[data-hero="true"]')?.textContent).toContain('迈克尔·贝式 180° 环绕')
  expect(document.querySelector('svg[data-mode="3d"]')).not.toBeNull()
  expect(document.body.textContent).toContain('1× 广角')
  expect(document.body.textContent).not.toContain('43 张')

  // Switch top-left model & unit + theme
  click('切换到 Pocket 4')
  click('切换为毫米焦段显示')
  click('强光')
  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('meta')?.content).toBe('#F5F4EF')
  expect(document.body.textContent).toContain('40mm')

  // Filter creative category (10 cards) and inspect 3D/2D toggle on Super Spin Blur
  click('创意与延时')
  expect(document.querySelectorAll('article')).toHaveLength(10)
  clickContaining('超级旋焦')
  expect(document.querySelector('#shot-title')?.textContent).toContain('超级旋焦')
  expect(document.querySelector('[role="dialog"] svg[role="img"]')?.textContent).toContain('3D 透视')
  click('2D 俯视')
  expect(document.querySelector('[role="dialog"] svg[role="img"]')?.textContent).toContain('2D 俯视')

  // Deep-jump from Creative Card -> Chapter 08 -> mark complete -> jump back to card
  clickContaining('高阶创意技法')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('系统学习')
  expect(document.querySelector('h1')?.textContent).toContain('高阶创意技法')
  expect(document.body.textContent).toContain('Pocket 4 单摄实操')
  expect(document.body.textContent).toContain('剪辑怎么接')
  click('标记已学')
  clickContaining('王家卫')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('快速示例')
  click('关闭详情')

  // Favorite a card
  click('收藏电影感前推聚焦')

  // 2. Field Toolkit: ND + Timelapse calculator + Checklist persistence
  click('现场工具')
  click('60')
  expect(document.body.textContent).toContain('1/120s')
  click('延时速算')
  expect(document.body.textContent).toContain('预计拍摄耗时')
  click('30秒清单 & 急救')
  const firstCheckbox = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!
  act(() => firstCheckbox.click())
  expect(firstCheckbox.checked).toBe(true)

  // 3. Remount restores theme, deviceModel, focalUnit, favorites, chapters, and checklist
  act(() => root.unmount())
  mount()

  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('[aria-label="切换到 Pocket 4"]')?.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('[aria-label="切换为毫米焦段显示"]')?.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('现场工具')

  click('30秒清单 & 急救')
  expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true)
  click('重置清单')
  expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(false)

  click('系统学习')
  expect(document.body.textContent).toContain('1 / 8')

  click('快速示例')
  click('收藏夹')
  expect(document.querySelectorAll('article')).toHaveLength(1)
  click('暗夜')
  expect(document.querySelector('meta')?.content).toBe('#0A0B0E')
}, 15000)

it('falls back to valid defaults for malformed localStorage values', () => {
  localStorage.setItem('pocket4p.theme', '"invalid"')
  localStorage.setItem('pocket4p.deviceModel', '"pocket-99"')
  localStorage.setItem('pocket4p.focalUnit', '"feet"')
  localStorage.setItem('pocket4p.activeTab', '{')
  localStorage.setItem('pocket4p.favoriteCardIds', '[1]')
  mount()
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(document.querySelector('[aria-label="切换到 Pocket 4P"]')?.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('[aria-label="切换为倍数显示"]')?.getAttribute('aria-pressed')).toBe('true')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('快速示例')
})

it('keeps controls usable when browser storage is disabled', () => {
  const blocked = vi.fn(() => {
    throw new DOMException('Storage disabled', 'SecurityError')
  })
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  mount()
  expect(blocked).toHaveBeenCalled()
  click('强光')
  click('切换到 Pocket 4')
  click('系统学习')
  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('系统学习')
})
