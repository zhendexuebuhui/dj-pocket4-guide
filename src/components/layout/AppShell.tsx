import type { ReactNode } from 'react'
import { BookOpen, Clapperboard, Moon, SlidersHorizontal, Sun } from 'lucide-react'
import { getDeviceProfile } from '../../data/deviceProfiles'
import { usePwaUpdate } from '../../hooks/usePwaUpdate'
import type { AppTab, DeviceModel, FocalUnit, ThemeMode } from '../../types/guide'
import { GithubStarPrompt, repositoryUrl } from './GithubStarPrompt'
import { PwaUpdateBanner, PwaVersionFooter } from './PwaUpdatePrompt'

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
const segment = 'h-10 w-10 shrink-0 rounded-full text-sm font-bold text-secondary hover:bg-elevated active:scale-95 aria-pressed:bg-rec aria-pressed:text-ink sm:w-12'

export function AppShell({
  theme, activeTab, onThemeToggle, onTabChange, children,
  deviceModel = 'pocket-4p', onDeviceModelChange, focalUnit = 'zoom', onFocalUnitChange,
}: AppShellProps) {
  const profile = getDeviceProfile(deviceModel)
  const pwa = usePwaUpdate()
  const daylight = theme === 'daylight'
  const ThemeIcon = daylight ? Moon : Sun
  const targetTheme = daylight ? '暗夜' : '强光'

  return (
    <>
      <header className="glass safe-top sticky top-0 z-20 border-b border-subtle">
        <div className="safe-inline mx-auto flex min-h-16 max-w-5xl items-center gap-1 whitespace-nowrap min-[400px]:gap-2 sm:gap-3">
          <div className="font-mono-tech flex items-center gap-1 text-sm font-black tracking-tight min-[400px]:text-base sm:text-lg">
            <span className="rec-dot" aria-hidden="true" />
            <span className="hidden min-[368px]:inline">POCKET</span>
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
            <span className="hidden min-[416px]:inline">{targetTheme}</span>
          </button>
          <a
            href={repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="前往 GitHub 仓库"
            className="flex min-h-11 min-w-10 items-center justify-center rounded-full text-primary hover:bg-elevated"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.084-.729.084-.729 1.205.084 1.839 1.236 1.839 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23a11.5 11.5 0 0 1 3-.405c1.02.005 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12Z" />
            </svg>
          </a>
        </div>
      </header>
      <PwaUpdateBanner pwa={pwa} />
      <GithubStarPrompt suppressed={pwa.showBanner} />

      <main className="safe-inline safe-bottom-content mx-auto max-w-5xl px-4 pt-4 pb-28">
        {children}
        <PwaVersionFooter pwa={pwa} />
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
