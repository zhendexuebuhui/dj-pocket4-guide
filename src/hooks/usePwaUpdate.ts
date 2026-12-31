import { useCallback, useEffect, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0'

const PERIODIC_CHECK_MS = 30 * 60 * 1000
const AUTO_CHECK_THROTTLE_MS = 60 * 1000
const INSTALL_WAIT_TIMEOUT_MS = 15_000

function waitForWorkerInstalled(worker: ServiceWorker): Promise<boolean> {
  if (worker.state === 'installed') return Promise.resolve(true)
  if (worker.state === 'redundant' || worker.state === 'activated') return Promise.resolve(false)
  return new Promise((resolve) => {
    const finish = (installed: boolean) => {
      window.clearTimeout(timer)
      worker.removeEventListener('statechange', handleState)
      resolve(installed)
    }
    const handleState = () => {
      if (worker.state === 'installed') finish(true)
      else if (worker.state === 'redundant' || worker.state === 'activated') finish(false)
    }
    const timer = window.setTimeout(() => finish(false), INSTALL_WAIT_TIMEOUT_MS)
    worker.addEventListener('statechange', handleState)
  })
}

async function fetchSwFresh(swUrl: string): Promise<boolean> {
  if (typeof fetch !== 'function') return true
  const response = await fetch(swUrl, {
    cache: 'no-store',
    headers: { cache: 'no-store', 'cache-control': 'no-cache' },
  })
  return response.status === 200
}

export interface PwaUpdateState {
  appVersion: string
  needRefresh: boolean
  offlineReady: boolean
  showBanner: boolean
  checking: boolean
  updating: boolean
  statusMessage: string | null
  applyUpdate: () => Promise<void>
  dismissBanner: () => void
  checkForUpdate: () => Promise<void>
}

export function usePwaUpdate(): PwaUpdateState {
  const swUrlRef = useRef<string | null>(null)
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  const lastAutoCheckRef = useRef(0)
  const cleanupRef = useRef<(() => void) | null>(null)

  const [dismissed, setDismissed] = useState(false)
  const [checking, setChecking] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const runBackgroundCheck = useCallback(async (force = false) => {
    const registration = registrationRef.current
    const swUrl = swUrlRef.current
    if (!registration || !swUrl) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return
    if ('installing' in registration && registration.installing) return

    const now = Date.now()
    if (!force && now - lastAutoCheckRef.current < AUTO_CHECK_THROTTLE_MS) return
    lastAutoCheckRef.current = now

    try {
      const ok = await fetchSwFresh(swUrl)
      if (ok) await registration.update()
    } catch {
      // Offline or transient network error during background check; ignore silently.
    }
  }, [])

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onNeedRefresh() {
      setDismissed(false)
      setStatusMessage('发现新版本，点击即可更新')
    },
    onOfflineReady() {
      setStatusMessage((prev) => prev ?? '离线缓存已就绪，断网也能秒开')
    },
    onRegisteredSW(swUrl, registration) {
      swUrlRef.current = swUrl
      registrationRef.current = registration ?? null
      cleanupRef.current?.()
      cleanupRef.current = null
      if (!registration) return

      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') void runBackgroundCheck()
      }
      const onOnline = () => {
        void runBackgroundCheck(true)
      }
      const timer = window.setInterval(() => {
        if (document.visibilityState === 'visible') void runBackgroundCheck(true)
      }, PERIODIC_CHECK_MS)

      document.addEventListener('visibilitychange', onVisibilityChange)
      window.addEventListener('online', onOnline)

      cleanupRef.current = () => {
        window.clearInterval(timer)
        document.removeEventListener('visibilitychange', onVisibilityChange)
        window.removeEventListener('online', onOnline)
      }
    },
  })

  useEffect(() => () => {
    cleanupRef.current?.()
    cleanupRef.current = null
  }, [])

  const applyUpdate = useCallback(async () => {
    setUpdating(true)
    try {
      await updateServiceWorker(true)
    } catch {
      setUpdating(false)
      setStatusMessage('更新激活失败，请手动刷新页面')
    }
  }, [updateServiceWorker])

  const dismissBanner = useCallback(() => {
    setDismissed(true)
  }, [])

  const checkForUpdate = useCallback(async () => {
    if (checking) return
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatusMessage('当前离线，联网后再试')
      return
    }
    const registration = registrationRef.current
    const swUrl = swUrlRef.current
    if (!registration || !swUrl) {
      setStatusMessage('当前环境未启用离线更新，刷新浏览器即可获取最新版')
      return
    }
    if (registration.waiting) {
      setNeedRefresh(true)
      setDismissed(false)
      setStatusMessage('发现新版本，点击即可更新')
      return
    }

    setChecking(true)
    setStatusMessage('正在检查更新…')
    try {
      const ok = await fetchSwFresh(swUrl)
      if (!ok) {
        setStatusMessage('检查失败，请稍后重试')
        return
      }
      lastAutoCheckRef.current = Date.now()
      await registration.update()

      if (registration.waiting) {
        setNeedRefresh(true)
        setDismissed(false)
        setStatusMessage('发现新版本，点击即可更新')
        return
      }

      if (registration.installing) {
        setStatusMessage('发现新版本，正在后台缓存…')
        const installed = await waitForWorkerInstalled(registration.installing)
        if (installed && (registration.waiting || navigator.serviceWorker?.controller)) {
          setNeedRefresh(true)
          setDismissed(false)
          setStatusMessage('发现新版本，点击即可更新')
          return
        }
      }

      setStatusMessage('当前已是最新版本')
    } catch {
      setStatusMessage('检查失败，请稍后重试')
    } finally {
      setChecking(false)
    }
  }, [checking, setNeedRefresh])

  return {
    appVersion: APP_VERSION,
    needRefresh,
    offlineReady,
    showBanner: needRefresh && !dismissed,
    checking,
    updating,
    statusMessage,
    applyUpdate,
    dismissBanner,
    checkForUpdate,
  }
}
