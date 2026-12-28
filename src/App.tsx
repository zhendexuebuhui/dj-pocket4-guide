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

  return (
    <AppShell
      theme={state.theme}
      activeTab={state.activeTab}
      onTabChange={state.setActiveTab}
      onThemeToggle={state.toggleTheme}
    >
      {state.activeTab === 'cards' && (
        <QuickCardsView
          favoriteCardIds={state.favoriteCardIds}
          onToggleFavorite={state.toggleFavorite}
          onOpenChapter={handleOpenChapter}
          initialCardId={pendingCardId}
          onConsumeInitialCard={consumePendingCard}
        />
      )}
      {state.activeTab === 'learn' && (
        <LearnView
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
          checkedChecklistIds={state.checkedChecklistIds}
          onToggleChecklistItem={state.toggleChecklistItem}
          onResetChecklist={state.resetChecklist}
        />
      )}
    </AppShell>
  )
}
