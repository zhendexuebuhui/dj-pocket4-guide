import { useEffect } from 'react'
import type { AppTab, DeviceModel, FocalUnit, ThemeMode } from '../types/guide'
import { useLocalStorage } from './useLocalStorage'

const isTheme = (value: unknown): value is ThemeMode => value === 'dark' || value === 'daylight'
const isTab = (value: unknown): value is AppTab =>
  value === 'cards' || value === 'learn' || value === 'tools'
const isDevice = (value: unknown): value is DeviceModel =>
  value === 'pocket-4' || value === 'pocket-4p'
const isFocalUnit = (value: unknown): value is FocalUnit =>
  value === 'mm' || value === 'zoom'
const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string')

function useSavedIds(key: string) {
  const [ids, setIds] = useLocalStorage<string[]>(key, [], isIdList)
  function toggle(id: string) {
    setIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }
  function clear() {
    setIds([])
  }
  return [ids, toggle, clear] as const
}

export function useAppState() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>('pocket4p.theme', 'dark', isTheme)
  const [activeTab, setActiveTab] = useLocalStorage<AppTab>('pocket4p.activeTab', 'cards', isTab)
  const [deviceModel, setDeviceModel] = useLocalStorage<DeviceModel>('pocket4p.deviceModel', 'pocket-4p', isDevice)
  const [focalUnit, setFocalUnit] = useLocalStorage<FocalUnit>('pocket4p.focalUnit', 'zoom', isFocalUnit)
  const [favoriteCardIds, toggleFavorite] = useSavedIds('pocket4p.favoriteCardIds')
  const [completedChapterIds, toggleChapter] = useSavedIds('pocket4p.completedChapterIds')
  const [checkedChecklistIds, toggleChecklistItem, resetChecklist] = useSavedIds('pocket4p.checkedChecklistIds')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (meta) meta.content = theme === 'dark' ? '#0A0B0E' : '#F5F4EF'
  }, [theme])

  return {
    theme,
    toggleTheme: () => setTheme((current) => current === 'dark' ? 'daylight' : 'dark'),
    activeTab,
    setActiveTab,
    deviceModel,
    setDeviceModel,
    toggleDeviceModel: () => setDeviceModel((current) => current === 'pocket-4p' ? 'pocket-4' : 'pocket-4p'),
    focalUnit,
    setFocalUnit,
    toggleFocalUnit: () => setFocalUnit((current) => current === 'zoom' ? 'mm' : 'zoom'),
    favoriteCardIds,
    toggleFavorite,
    completedChapterIds,
    toggleChapter,
    checkedChecklistIds,
    toggleChecklistItem,
    resetChecklist,
  }
}
