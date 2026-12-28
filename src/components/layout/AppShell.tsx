import type { ReactNode } from 'react'
import { BookOpen, Clapperboard, Moon, SlidersHorizontal, Sun } from 'lucide-react'
import { getDeviceProfile } from '../../data/deviceProfiles'
import type { AppTab, DeviceModel, FocalUnit, ThemeMode } from '../../types/guide'

const tabs = [
  { id: 'cards', label: '快速示例', icon: Clapperboard },
  { id: 'learn', label: '系统学习', icon: BookOpen },
  { id: 'tools', label: '现场工具', icon: SlidersHorizontal },
] as const

interface AppShellProps {
  deviceModel?: DeviceModel
  onDeviceModelChange?: (model: DeviceModel) => void
  focalUnit?: FocalUnit
  onFocalUnitChange?: (unit: FocalUnit) => void
  theme: ThemeMode
  activeTab: AppTab
  onThemeToggle: () => void
  onTabChange: (tab: AppTab) => void
  children: ReactNode
}

const pill = 'font-mono-tech flex rounded-full border border-strong bg-surface p-0.5'
const segment = 'h-10 w-9 rounded-full text-sm font-bold text-secondary hover:bg-elevated active:scale-95 aria-pressed:bg-rec aria-pressed:text-ink min-[350px]:w-10 sm:w-12'

export function AppShell({
  theme, activeTab, onThemeToggle, onTabChange, children,
  deviceModel = 'pocket-4p', onDeviceModelChange, focalUnit = 'zoom', onFocalUnitChange,
}: AppShellProps) {
  const profile = getDeviceProfile(deviceModel)
  const daylight = theme === 'daylight'
  const ThemeIcon = daylight ? Moon : Sun
  const targetTheme = daylight ? '暗夜' : '强光'

  return (
    <>
      <header className="glass safe-top sticky top-0 z-20 border-b border-subtle">
        <div className="safe-inline mx-auto flex min-h-16 max-w-5xl items-center gap-2 whitespace-nowrap sm:gap-3">
          <div className="font-mono-tech flex items-center gap-1.5 text-base font-black tracking-tight sm:text-lg">
            <span className="rec-dot" aria-hidden="true" />
            POCKET
          </div>
          <div role="group" aria-label="切换机型" className={pill}>
            <button type="button" aria-label="切换到 Pocket 4" aria-pressed={deviceModel === 'pocket-4'}
              className={segment} onClick={() => onDeviceModelChange?.('pocket-4')}>4</button>
            <button type="button" aria-label="切换到 Pocket 4P" aria-pressed={deviceModel === 'pocket-4p'}
              className={segment} onClick={() => onDeviceModelChange?.('pocket-4p')}>4P</button>
          </div>
          <div role="group" aria-label="焦段单位" className={pill}>
            <button type="button" aria-label="切换为倍数显示" aria-pressed={focalUnit === 'zoom'}
              className={segment} onClick={() => onFocalUnitChange?.('zoom')}>倍</button>
            <button type="button" aria-label="切换为毫米焦段显示" aria-pressed={focalUnit === 'mm'}
              className={segment} onClick={() => onFocalUnitChange?.('mm')}>mm</button>
          </div>
          <span className="font-mono-tech hidden rounded-full border border-strong px-2 py-1 text-[10px] font-bold text-secondary sm:inline">
            {focalUnit === 'zoom' ? profile.zoomBadge : profile.mmBadge}
          </span>
          <button
            type="button"
            className="ml-auto flex min-h-11 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold hover:bg-elevated sm:px-2"
            aria-label={`切换到${targetTheme}模式`}
            onClick={onThemeToggle}
          >
            <ThemeIcon size={18} aria-hidden="true" />
            <span className="hidden min-[360px]:inline">{targetTheme}</span>
          </button>
        </div>
      </header>

      <main className="safe-inline safe-bottom-content mx-auto max-w-5xl px-4 pt-4 pb-28">
        {children}
      </main>

      <nav aria-label="主导航" className="glass bottom-nav fixed inset-x-0 z-20 mx-auto grid grid-cols-3 rounded-full border border-strong p-1.5">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            aria-current={activeTab === id ? 'page' : undefined}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-bold text-secondary hover:bg-elevated aria-[current=page]:bg-rec aria-[current=page]:text-ink sm:flex-row sm:gap-2 sm:text-sm"
            onClick={() => {
              if (id !== activeTab) {
                onTabChange(id)
                window.scrollTo(0, 0)
              }
            }}
          >
            <Icon size={20} aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>
    </>
  )
}
