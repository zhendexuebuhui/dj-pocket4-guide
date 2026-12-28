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

it('supports full cross-tab flows and persists theme, favorites, chapters and checklist', () => {
  mount()

  // 1. Theme switch & Quick Cards favorite
  click('强光')
  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('meta')?.content).toBe('#F5F4EF')
  expect(document.querySelectorAll('article')).toHaveLength(30)

  click('收藏电影感前推聚焦')
  click('电影感前推聚焦')
  expect(document.querySelector('#shot-title')?.textContent).toBe('电影感前推聚焦')

  // 2. Deep-jump from ShotDetailSheet -> ChapterReader -> mark complete -> jump back to card
  clickContaining('帧率、双摄焦段')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('系统学习')
  expect(document.querySelector('h1')?.textContent).toContain('帧率、双摄焦段')
  click('标记已学')
  expect(document.body.textContent).toContain('已学')

  clickContaining('60mm 隐蔽抓拍中焦推镜')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('快速示例')
  expect(document.querySelector('#shot-title')?.textContent).toContain('60mm 隐蔽抓拍中焦推镜')
  click('关闭详情')

  // 3. Field Toolkit: ND Calculator + Checklist persistence
  click('现场工具')
  click('60')
  expect(document.body.textContent).toContain('1/120s')
  click('30秒清单 & 急救')
  const firstCheckbox = document.querySelector<HTMLInputElement>('input[type="checkbox"]')!
  act(() => firstCheckbox.click())
  expect(firstCheckbox.checked).toBe(true)

  // 4. Remount restores all persisted state
  act(() => root.unmount())
  mount()

  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('现场工具')
  click('30秒清单 & 急救')
  expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(true)
  click('重置清单')
  expect(document.querySelector<HTMLInputElement>('input[type="checkbox"]')?.checked).toBe(false)

  click('系统学习')
  expect(document.body.textContent).toContain('1 / 7')

  click('快速示例')
  click('收藏夹')
  expect(document.querySelectorAll('article')).toHaveLength(1)
  click('暗夜')
  expect(document.querySelector('meta')?.content).toBe('#0A0B0E')
})

it('falls back to valid defaults for malformed localStorage values', () => {
  localStorage.setItem('pocket4p.theme', '"invalid"')
  localStorage.setItem('pocket4p.activeTab', '{')
  localStorage.setItem('pocket4p.favoriteCardIds', '[1]')
  mount()
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('快速示例')
  click('收藏电影感前推聚焦')
  expect(JSON.parse(localStorage.getItem('pocket4p.favoriteCardIds')!)).toEqual(['p1-dolly-in'])
})

it('keeps controls usable when browser storage is disabled', () => {
  const blocked = vi.fn(() => {
    throw new DOMException('Storage disabled', 'SecurityError')
  })
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  mount()
  expect(blocked).toHaveBeenCalled()
  click('强光')
  click('系统学习')
  expect(document.documentElement.dataset.theme).toBe('daylight')
  expect(document.querySelector('[aria-current="page"]')?.textContent).toBe('系统学习')
})
