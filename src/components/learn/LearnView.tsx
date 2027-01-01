import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CircleCheck, MousePointerClick } from 'lucide-react'
import type { DeviceModel, FocalUnit } from '../../types/guide'
import { formatChapterText, LEARNING_CHAPTERS } from '../../data/chapters'
import { ChapterReader } from './ChapterReader'

interface LearnViewProps {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
  completedChapterIds: readonly string[]
  onToggleChapterComplete: (id: string) => void
  onJumpToCard?: (cardId: string) => void
  onJumpToTools?: () => void
  initialChapterId?: string | null
  onConsumeInitialChapter?: () => void
}

const filters = ['全部', '未学', '已学'] as const

export function LearnView({
  completedChapterIds, onToggleChapterComplete, onJumpToCard, onJumpToTools,
  initialChapterId, onConsumeInitialChapter, deviceModel = 'pocket-4p', focalUnit = 'zoom',
}: LearnViewProps) {
  const [filter, setFilter] = useState<typeof filters[number]>('全部')
  const [currentId, setCurrentId] = useState(initialChapterId)
  const consumed = useRef<string | null>(null)
  const previousScroll = useRef(0)
  const current = LEARNING_CHAPTERS.find(item => item.id === currentId)
  const completed = new Set(completedChapterIds)
  const count = LEARNING_CHAPTERS.filter(item => completed.has(item.id)).length
  const total = LEARNING_CHAPTERS.length
  const visible = LEARNING_CHAPTERS.filter(item => filter === '全部' || completed.has(item.id) === (filter === '已学'))

  useEffect(() => {
    if (!initialChapterId) {
      consumed.current = null
    } else if (consumed.current !== initialChapterId) {
      consumed.current = initialChapterId
      setCurrentId(initialChapterId)
      onConsumeInitialChapter?.()
    }
  }, [initialChapterId, onConsumeInitialChapter])

  useEffect(() => {
    if (current) window.scrollTo(0, 0)
    else if (previousScroll.current) window.scrollTo(0, previousScroll.current)
  }, [current])

  if (current) return (
    <ChapterReader
      deviceModel={deviceModel}
      focalUnit={focalUnit}
      key={current.id}
      chapter={current}
      completed={completed.has(current.id)}
      onBack={() => setCurrentId(null)}
      onNavigate={setCurrentId}
      onToggleComplete={() => onToggleChapterComplete(current.id)}
      onJumpToCard={onJumpToCard}
      onJumpToTools={onJumpToTools}
    />
  )

  return (
    <section className="pt-1 sm:pt-4">
      <header className="mb-4 space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-xl font-bold sm:text-2xl">系统学习</h1>
          <p className="text-sm text-secondary">
            学习进度 <b className="font-mono-tech text-base text-rec-label">{count} / {total}</b> 章
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="学习进度"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={count}
          className="flex gap-1.5"
        >
          {LEARNING_CHAPTERS.map(({ id }) => (
            <span
              key={id}
              className={`h-1.5 flex-1 rounded-full ${completed.has(id) ? 'bg-success' : 'bg-elevated ring-1 ring-subtle'}`}
            />
          ))}
        </div>
        <div role="group" aria-label="学习状态" className="flex gap-6 border-b border-subtle">
          {filters.map(item => (
            <button
              type="button"
              key={item}
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
              className="relative min-h-11 shrink-0 pb-2.5 pt-1 text-sm font-semibold text-secondary hover:text-primary aria-pressed:font-bold aria-pressed:text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-pressed:after:bg-primary"
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-6 grid gap-3.5 md:grid-cols-2">
        {visible.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              previousScroll.current = window.scrollY
              setCurrentId(item.id)
            }}
            className="flex flex-col rounded-2xl border border-subtle bg-surface p-5 text-left hover:border-strong"
          >
            <span className="flex w-full items-center gap-2 text-xs font-bold text-secondary">
              <span className="font-mono-tech text-rec-label">CH.{item.chapterNo}</span>
              <span aria-hidden="true">·</span>
              <span>{item.badge}</span>
              {completed.has(item.id)
                ? <span className="ml-auto flex items-center gap-1 text-success"><CircleCheck size={16} />已学</span>
                : <ArrowUpRight size={17} className="ml-auto text-muted" />}
            </span>
            <span className="mt-3 text-lg leading-snug font-bold text-primary">
              {formatChapterText(item.title, deviceModel, focalUnit)}
            </span>
            <span className="mt-2 text-sm leading-6 text-secondary">
              {formatChapterText(item.summary, deviceModel, focalUnit)}
            </span>
            {item.widget && (
              <span className="mt-4 flex items-center gap-1.5 border-t border-subtle pt-3 text-xs font-semibold text-wide">
                <MousePointerClick size={14} aria-hidden="true" />
                {item.widget === 'troubleshooting' ? '急救速查' : '互动实验'}
              </span>
            )}
          </button>
        ))}
      </div>

      {!visible.length && (
        <p className="mt-6 rounded-2xl border border-subtle bg-surface p-8 text-center text-secondary">
          {filter === '已学' ? '读完一章后，点「标记已学」就能在这里复习。' : '全部章节已学完，可以去快速示例练一组镜头。'}
        </p>
      )}
    </section>
  )
}
