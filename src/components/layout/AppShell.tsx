import type { ReactNode } from 'react'
import { BookOpen, Clapperboard, Moon, SlidersHorizontal, Sun } from 'lucide-react'
import type { AppTab, ThemeMode } from '../../types/guide'

const tabs = [
  { id: 'cards', label: '快速示例', icon: Clapperboard },
  { id: 'learn', label: '系统学习', icon: BookOpen },
  { id: 'tools', label: '现场工具', icon: SlidersHorizontal },
] as const

interface AppShellProps {
  theme: ThemeMode
  activeTab: AppTab
  onThemeToggle: () => void
  onTabChange: (tab: AppTab) => void
  children: ReactNode
}

export function AppShell({ theme, activeTab, onThemeToggle, onTabChange, children }: AppShellProps) {
  const daylight = theme === 'daylight'
  const ThemeIcon = daylight ? Moon : Sun
  const targetTheme = daylight ? '暗夜' : '强光'

  return (
    <>
      <header className="glass safe-top sticky top-0 z-20 border-b border-subtle">
        <div className="safe-inline mx-auto flex min-h-16 max-w-5xl items-center gap-2 px-4">
          <div className="font-mono-tech flex items-center gap-2 text-lg font-black tracking-tight">
            <span className="rec-dot" aria-hidden="true" />
            POCKET 4P
          </div>
          <span className="font-mono-tech rounded-full border border-strong px-2 py-1 text-[10px] font-bold text-secondary">
            20/60mm DUAL
          </span>
          <button
            type="button"
            className="ml-auto flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold hover:bg-elevated"
            aria-label={`切换到${targetTheme}模式`}
            onClick={onThemeToggle}
          >
            <ThemeIcon size={18} aria-hidden="true" />
            {targetTheme}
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
