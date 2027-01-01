// @vitest-environment jsdom
import { act, StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppShell } from './AppShell'

declare const jsdom: { window: Window }
const key = 'pocket4p.githubStarPrompt'
const prompt = () => document.querySelector('[aria-label="GitHub 星标提示"]')
let root: Root

function mount() {
  root = createRoot(document.body.appendChild(document.createElement('div')))
  act(() => root.render(
    <StrictMode>
      <AppShell theme="dark" activeTab="cards" onThemeToggle={vi.fn()} onTabChange={vi.fn()}>
        <p>拍摄指南</p>
      </AppShell>
    </StrictMode>,
  ))
}

function revisit() {
  act(() => root.unmount())
  mount()
}

function advance(ms: number) {
  act(() => { vi.advanceTimersByTime(ms) })
}

function expectRepoLink(link: HTMLAnchorElement | null) {
  expect(link?.getAttribute('href')).toBe('https://github.com/zhendexuebuhui/dj-pocket4-guide')
  expect(link?.target).toBe('_blank')
  expect(link?.rel).toBe('noopener noreferrer')
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('localStorage', jsdom.window.localStorage)
  localStorage.clear()
})

afterEach(() => {
  act(() => root.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('links to GitHub beside the theme toggle even when the prompt is suppressed', () => {
  localStorage.setItem(key, '"visited"')
  const schedule = vi.spyOn(window, 'setTimeout')
  mount()
  expectRepoLink(document.querySelector('header button[aria-label="切换到强光模式"] + a[aria-label="前往 GitHub 仓库"]'))
  expect(schedule).not.toHaveBeenCalledWith(expect.any(Function), 30_000)
  expect(schedule).not.toHaveBeenCalledWith(expect.any(Function), 180_000)
})

it('shows at 30s, stays closed on dismissal, and waits 180s on the next visit', () => {
  mount()
  advance(29_900)
  expect(prompt()).toBeNull()
  advance(100)
  expect(prompt()?.textContent).toContain('觉得不错？来 GitHub 给个星标吧')
  expect(prompt()?.textContent).not.toContain('⭐')
  expect(prompt()?.querySelector('svg')).not.toBeNull()
  expect(localStorage.getItem(key)).toBe('"later"')
  act(() => prompt()!.querySelector<HTMLButtonElement>('[aria-label="关闭星标提示"]')!.click())
  expect(prompt()).toBeNull()
  expect(localStorage.getItem(key)).toBe('"later"')
  advance(300_000)
  expect(prompt()).toBeNull()

  revisit()
  advance(30_000)
  expect(prompt()).toBeNull()
  advance(149_900)
  expect(prompt()).toBeNull()
  advance(100)
  expect(prompt()).not.toBeNull()
})

it('counts an unanswered prompt and suppresses future timers after visiting GitHub', () => {
  mount()
  advance(30_000)
  expect(prompt()).not.toBeNull()
  revisit()
  advance(179_999)
  expect(prompt()).toBeNull()
  advance(1)
  const go = prompt()!.querySelector('a')
  expectRepoLink(go)
  expect(go?.textContent).toBe('前往')
  act(() => go!.click())
  expect(prompt()).toBeNull()
  expect(localStorage.getItem(key)).toBe('"visited"')
  revisit()
  advance(300_000)
  expect(prompt()).toBeNull()
})

it.each(['{', '"unknown"', 'null'])('uses the initial delay for invalid storage: %s', (raw) => {
  localStorage.setItem(key, raw)
  mount()
  advance(29_999)
  expect(prompt()).toBeNull()
  advance(1)
  expect(prompt()).not.toBeNull()
})

it('keeps the prompt usable in memory when storage throws SecurityError', () => {
  const blocked = vi.fn(() => { throw new DOMException('Storage disabled', 'SecurityError') })
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  mount()
  expect(blocked).toHaveBeenCalledWith(key)
  advance(30_000)
  expect(blocked).toHaveBeenCalledWith(key, '"later"')
  act(() => prompt()!.querySelector('button')!.click())
  advance(300_000)
  expect(prompt()).toBeNull()
})
