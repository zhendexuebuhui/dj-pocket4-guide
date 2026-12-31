// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RegisterSWOptions } from 'vite-plugin-pwa/types'

let latestOptions: RegisterSWOptions | undefined
let triggerNeedRefresh: (() => void) | undefined
let triggerOfflineReady: (() => void) | undefined
const updateServiceWorkerMock = vi.fn<() => Promise<void>>(async () => {})

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW(options: RegisterSWOptions = {}) {
    latestOptions = options
    const [needRefresh, setNeedRefresh] = useState(false)
    const [offlineReady, setOfflineReady] = useState(false)
    triggerNeedRefresh = () => {
      setNeedRefresh(true)
      options.onNeedRefresh?.()
    }
    triggerOfflineReady = () => {
      setOfflineReady(true)
      options.onOfflineReady?.()
    }
    return {
      needRefresh: [needRefresh, setNeedRefresh] as const,
      offlineReady: [offlineReady, setOfflineReady] as const,
      updateServiceWorker: updateServiceWorkerMock,
    }
  },
}))

import { AppShell } from './AppShell'

declare const jsdom: { window: Window }
let root: Root

function mount() {
  root = createRoot(document.body.appendChild(document.createElement('div')))
  act(() => root.render(
    <AppShell theme="dark" activeTab="cards" onThemeToggle={vi.fn()} onTabChange={vi.fn()}>
      <p>内容区</p>
    </AppShell>,
  ))
}

const banner = () => document.querySelector('[aria-label="版本更新提示"]')
const starPrompt = () => document.querySelector('[aria-label="GitHub 星标提示"]')
const footer = () => document.querySelector('footer')!

function setOnline(online: boolean) {
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: online })
}

beforeEach(() => {
  latestOptions = undefined
  triggerNeedRefresh = undefined
  triggerOfflineReady = undefined
  updateServiceWorkerMock.mockReset().mockResolvedValue()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('localStorage', jsdom.window.localStorage)
  localStorage.clear()
  setOnline(true)
})

afterEach(() => {
  act(() => root?.unmount())
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('shows version and handles manual update check when SW is unavailable or offline', async () => {
  mount()
  expect(footer().textContent).toMatch(/v\d+\.\d+\.\d+/)
  expect(footer().textContent).toContain('支持离线使用')

  // Offline ready callback updates status before any manual check
  act(() => { triggerOfflineReady?.() })
  expect(footer().textContent).toContain('离线缓存')

  // Offline check
  setOnline(false)
  await act(async () => { footer().querySelector('button')!.click() })
  expect(footer().textContent).toContain('当前离线，联网后再试')

  // Online without SW registration (e.g., dev mode)
  setOnline(true)
  await act(async () => { footer().querySelector('button')!.click() })
  expect(footer().textContent).toContain('未启用离线更新')
})

it('displays update banner, suppresses GitHub prompt, allows dismiss and triggers updateServiceWorker', async () => {
  vi.useFakeTimers()
  mount()
  act(() => { vi.advanceTimersByTime(30_000) })
  expect(starPrompt()).not.toBeNull()

  act(() => { triggerNeedRefresh?.() })
  expect(banner()?.textContent).toContain('发现新版本')
  expect(starPrompt()).toBeNull()

  // Dismiss banner -> banner hides, star prompt returns, footer still keeps update CTA
  act(() => { banner()!.querySelector<HTMLButtonElement>('[aria-label="稍后更新"]')!.click() })
  expect(banner()).toBeNull()
  expect(starPrompt()).not.toBeNull()
  expect(footer().textContent).toContain('立即更新')

  // Click update from footer
  await act(async () => { footer().querySelector('button')!.click() })
  expect(updateServiceWorkerMock).toHaveBeenCalledWith(true)
})

it('runs throttled background checks on visibilitychange, online, and interval, and detects new installs on manual check', async () => {
  vi.useFakeTimers()
  const fetchMock = vi.fn().mockResolvedValue({ status: 200 })
  vi.stubGlobal('fetch', fetchMock)

  const registration = {
    installing: null as ServiceWorker | null,
    waiting: null as ServiceWorker | null,
    update: vi.fn().mockResolvedValue(undefined),
  } as unknown as ServiceWorkerRegistration

  mount()
  act(() => { latestOptions?.onRegisteredSW?.('./sw.js', registration) })

  // Visibility change triggers update check
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
    await Promise.resolve()
  })
  expect(fetchMock).toHaveBeenCalledWith('./sw.js', expect.objectContaining({ cache: 'no-store' }))
  expect(registration.update).toHaveBeenCalledTimes(1)

  // Immediate second visibilitychange is throttled within 60s
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'))
    await Promise.resolve()
  })
  expect(registration.update).toHaveBeenCalledTimes(1)

  // Online event forces a check
  await act(async () => {
    window.dispatchEvent(new Event('online'))
    await Promise.resolve()
  })
  expect(registration.update).toHaveBeenCalledTimes(2)

  // 30-minute periodic check triggers update
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30 * 60 * 1000)
  })
  expect(registration.update).toHaveBeenCalledTimes(3)

  // Manual check -> up to date
  await act(async () => {
    footer().querySelector('button')!.click()
    await Promise.resolve()
  })
  expect(footer().textContent).toContain('当前已是最新版本')

  // Manual check -> finds installing worker transitioning to installed
  const listeners: Array<() => void> = []
  const fakeWorker = {
    state: 'installing',
    addEventListener: (_: string, cb: () => void) => listeners.push(cb),
    removeEventListener: vi.fn(),
  } as unknown as ServiceWorker

  vi.spyOn(registration, 'update').mockImplementationOnce(async () => {
    Object.defineProperty(registration, 'installing', { configurable: true, value: fakeWorker })
    return registration
  })

  const clickPromise = act(async () => {
    footer().querySelector('button')!.click()
    await Promise.resolve()
    await Promise.resolve()
  })
  await clickPromise
  expect(footer().textContent).toContain('正在后台缓存')

  await act(async () => {
    Object.defineProperty(fakeWorker, 'state', { configurable: true, value: 'installed' })
    Object.defineProperty(registration, 'waiting', { configurable: true, value: fakeWorker })
    listeners.forEach((fn) => fn())
    await Promise.resolve()
  })
  expect(banner()?.textContent).toContain('发现新版本')
})
