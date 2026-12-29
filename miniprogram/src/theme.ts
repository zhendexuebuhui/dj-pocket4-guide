import type { ThemeMode } from '@shared/types/guide'

type Token = 'bg-canvas' | 'bg-surface' | 'bg-elevated' | 'border-subtle' | 'border-strong'
  | 'text-primary' | 'text-secondary' | 'text-muted' | 'rec-label'
  | 'accent-rec' | 'accent-cyan' | 'accent-tele' | 'accent-amber' | 'accent-emerald'
export type Palette = Record<Token, string>
declare const POCKET_THEMES: Record<ThemeMode, Palette>

export const themes = POCKET_THEMES

export function themeStyle(theme: ThemeMode) {
  return Object.entries(themes[theme]).map(([name, value]) => `--${name}:${value}`).join(';')
}
