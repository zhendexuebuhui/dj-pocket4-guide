import { useCallback, useState } from 'react'
import { QuickCardsView } from './components/cards/QuickCardsView'
import { AppShell } from './components/layout/AppShell'
import { LearnView } from './components/learn/LearnView'
import { FieldToolkitView } from './components/tools/FieldToolkitView'
import { useAppState } from './hooks/useAppState'

export default function App() {
  const state = useAppState()
  const [pendingCardId, setPendingCardId] = useState<string | null>(null)
  const [pendingChapterId, setPendingChapterId] = useState<string | null>(null)

  const handleOpenChapter = useCallback((chapterId: string) => {
    setPendingChapterId(chapterId)
    state.setActiveTab('learn')
    window.scrollTo(0, 0)
  }, [state])

  const handleJumpToCard = useCallback((cardId: string) => {
    setPendingCardId(cardId)
    state.setActiveTab('cards')
    window.scrollTo(0, 0)
  }, [state])

  const handleJumpToTools = useCallback(() => {
    state.setActiveTab('tools')
    window.scrollTo(0, 0)
  }, [state])

  const consumePendingCard = useCallback(() => setPendingCardId(null), [])
  const consumePendingChapter = useCallback(() => setPendingChapterId(null), [])

  const focalUnit = 'zoom' as const

  return (
    <AppShell
      theme={state.theme}
      activeTab={state.activeTab}
      deviceModel={state.deviceModel}
      onDeviceModelChange={state.setDeviceModel}
      focalUnit={focalUnit}
      onFocalUnitChange={state.setFocalUnit}
      onTabChange={state.setActiveTab}
      onThemeToggle={state.toggleTheme}
    >
      {state.activeTab === 'cards' && (
        <QuickCardsView
          deviceModel={state.deviceModel}
          focalUnit={focalUnit}
          favoriteCardIds={state.favoriteCardIds}
          onToggleFavorite={state.toggleFavorite}
          onOpenChapter={handleOpenChapter}
          initialCardId={pendingCardId}
          onConsumeInitialCard={consumePendingCard}
        />
      )}
      {state.activeTab === 'learn' && (
        <LearnView
          deviceModel={state.deviceModel}
          focalUnit={focalUnit}
          completedChapterIds={state.completedChapterIds}
          onToggleChapterComplete={state.toggleChapter}
          onJumpToCard={handleJumpToCard}
          onJumpToTools={handleJumpToTools}
          initialChapterId={pendingChapterId}
          onConsumeInitialChapter={consumePendingChapter}
        />
      )}
      {state.activeTab === 'tools' && (
        <FieldToolkitView
          deviceModel={state.deviceModel}
          focalUnit={focalUnit}
          checkedChecklistIds={state.checkedChecklistIds}
          onToggleChecklistItem={state.toggleChecklistItem}
          onResetChecklist={state.resetChecklist}
        />
      )}
    </AppShell>
  )
}
