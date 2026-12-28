import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CircleCheck, Clock3, MousePointerClick } from 'lucide-react'
import type { DeviceModel, FocalUnit } from '../../types/guide'
import { formatChapterText, LEARNING_CHAPTERS } from '../../data/chapters'
import { ChapterReader, DeviceBanner } from './ChapterReader'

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
    <ChapterReader deviceModel={deviceModel} focalUnit={focalUnit} key={current.id} chapter={current} completed={completed.has(current.id)}
      onBack={() => setCurrentId(null)} onNavigate={setCurrentId}
      onToggleComplete={() => onToggleChapterComplete(current.id)}
      onJumpToCard={onJumpToCard} onJumpToTools={onJumpToTools}/>
  )

  return (
    <section className="pt-2 sm:pt-6">
      <header className="mb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-bold sm:text-3xl">系统学习</h1>
          <p className="text-sm text-secondary">学习进度 <b className="font-mono-tech text-lg text-rec-label">{count} / {total}</b> 章</p>
        </div>
        <DeviceBanner deviceModel={deviceModel}/>
        <div role="progressbar" aria-label="学习进度" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} className="mt-4 flex gap-1.5">
          {LEARNING_CHAPTERS.map(({ id }) => <span key={id} className={`h-1.5 flex-1 rounded-full ${completed.has(id) ? 'bg-success' : 'bg-elevated ring-1 ring-subtle'}`}/>)}
        </div>
      </header>
      <div role="group" aria-label="学习状态" className="mb-4 flex gap-2">
        {filters.map(item => (
          <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}
            className="min-h-11 rounded-full border border-strong px-5 text-sm font-bold text-secondary aria-pressed:border-rec aria-pressed:bg-rec aria-pressed:text-ink">
            {item}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {visible.map(item => (
          <button key={item.id} type="button" onClick={() => {
            previousScroll.current = window.scrollY
            setCurrentId(item.id)
          }} className="flex flex-col rounded-2xl border border-subtle bg-surface p-5 text-left hover:border-strong">
            <span className="flex w-full items-center gap-2 text-xs font-bold text-secondary">
              <span className="font-mono-tech rounded-md bg-rec/10 px-2 py-1 text-rec-label">CH.{item.chapterNo}</span>
              {item.badge}
              {completed.has(item.id)
                ? <span className="ml-auto flex items-center gap-1 text-success"><CircleCheck size={16}/>已学</span>
                : <ArrowUpRight size={18} className="ml-auto"/>}
            </span>
            <span className="my-3 text-lg leading-snug font-bold">{formatChapterText(item.title, deviceModel, focalUnit)}</span>
            <span className="mb-5 text-sm leading-6 text-secondary">{formatChapterText(item.summary, deviceModel, focalUnit)}</span>
            <span className="mt-auto flex items-center gap-2 text-xs text-secondary">
              <Clock3 size={14}/>{item.readingMinutes} 分钟
              {item.widget && <span className="ml-2 flex items-center gap-1 font-bold text-wide"><MousePointerClick size={15}/>{item.widget === 'troubleshooting' ? '急救速查' : '互动实验'}</span>}
            </span>
          </button>
        ))}
      </div>
      {!visible.length && <p className="rounded-2xl bg-surface p-8 text-center text-secondary">
        {filter === '已学' ? '读完一章后，点「标记已学」就能在这里复习。' : '全部章节已学完，可以去快速示例练一组镜头。'}
      </p>}
    </section>
  )
}
