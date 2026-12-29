import Taro from '@tarojs/taro'
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import type { DeviceModel, FocalUnit, ThemeMode } from '@shared/types/guide'

interface Settings {
  theme: ThemeMode
  deviceModel: DeviceModel
  focalUnit: FocalUnit
  favoriteCardIds: string[]
  completedChapterIds: string[]
  checkedChecklistIds: string[]
}

const storageKey = 'pocket.guide.v1'
const ids = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : []

function readSettings(): Settings {
  let data: Partial<Settings> = {}
  try {
    const raw = Taro.getStorageSync(storageKey)
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (parsed && typeof parsed === 'object') data = parsed
  } catch { /* Use defaults if storage is corrupt or inaccessible. */ }
  return {
    theme: data.theme === 'daylight' ? 'daylight' : 'dark',
    deviceModel: data.deviceModel === 'pocket-4' ? 'pocket-4' : 'pocket-4p',
    focalUnit: data.focalUnit === 'mm' ? 'mm' : 'zoom',
    favoriteCardIds: ids(data.favoriteCardIds),
    completedChapterIds: ids(data.completedChapterIds),
    checkedChecklistIds: ids(data.checkedChecklistIds),
  }
}

function useSettings() {
  const [settings, set] = useState(readSettings)
  useEffect(() => {
    try { Taro.setStorageSync(storageKey, JSON.stringify(settings)) }
    catch { /* Keep changes in memory when the quota is exceeded. */ }
  }, [settings])

  function update(patch: Partial<Settings>) {
    set(prev => ({ ...prev, ...patch }))
  }

  function toggle(key: 'favoriteCardIds' | 'completedChapterIds' | 'checkedChecklistIds', id: string) {
    set(prev => {
      const list = prev[key]
      return { ...prev, [key]: list.includes(id) ? list.filter(v => v !== id) : [...list, id] }
    })
  }
  return { ...settings, update, toggle }
}

const GuideContext = createContext<ReturnType<typeof useSettings> | null>(null)

export function GuideProvider({ children }: PropsWithChildren) {
  const state = useSettings()
  return <GuideContext.Provider value={state}>{children}</GuideContext.Provider>
}

export function useGuide() {
  const value = useContext(GuideContext)
  if (!value) throw new Error('GuideProvider missing')
  return value
}
