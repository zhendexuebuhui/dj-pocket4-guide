import { useEffect, useState } from 'react'
import { Star, X } from 'lucide-react'
import { useLocalStorage } from '../../hooks/useLocalStorage'

export const repositoryUrl = 'https://github.com/zhendexuebuhui/dj-pocket4-guide'

type Preference = 'initial' | 'later' | 'visited'
const isPreference = (value: unknown): value is Preference =>
  value === 'initial' || value === 'later' || value === 'visited'

export function GithubStarPrompt({ suppressed = false }: { suppressed?: boolean } = {}) {
  const [preference, setPreference] = useLocalStorage<Preference>(
    'pocket4p.githubStarPrompt', 'initial', isPreference,
  )
  const [phase, setPhase] = useState<'waiting' | 'visible' | 'closed'>('waiting')

  useEffect(() => {
    if (preference === 'visited' || phase !== 'waiting') return
    const timer = window.setTimeout(() => {
      setPhase('visible')
      // Count this impression even if the visitor reloads without closing it.
      setPreference('later')
    }, preference === 'initial' ? 30_000 : 180_000)
    return () => window.clearTimeout(timer)
  }, [preference, phase, setPreference])

  if (suppressed || phase !== 'visible' || preference === 'visited') return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top,0px))] z-30 px-3">
      <section
        aria-label="GitHub 星标提示"
        className="glass pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-2xl border border-strong py-1.5 pr-1.5 pl-3 text-sm font-bold text-primary shadow-lg"
      >
        <p className="flex flex-1 items-center gap-1.5 text-balance">
          <Star size={15} className="shrink-0 text-warm" aria-hidden="true" />
          <span>觉得不错？来 GitHub 给个星标吧</span>
        </p>
        <a
          href={repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 shrink-0 items-center rounded-full bg-rec px-3 text-ink active:scale-95"
          onClick={() => setPreference('visited')}
        >
          前往
        </a>
        <button
          type="button"
          aria-label="关闭星标提示"
          className="flex min-h-10 min-w-10 items-center justify-center rounded-full text-secondary hover:bg-elevated"
          onClick={() => setPhase('closed')}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </section>
    </div>
  )
}
