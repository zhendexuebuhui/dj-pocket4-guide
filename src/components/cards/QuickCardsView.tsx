import { useEffect, useRef, useState } from 'react'
import { Search, SearchX, Star } from 'lucide-react'
import { CATEGORY_GROUPS, isPortraitCategory } from '../../data/categories'
import { SHOT_CARDS } from '../../data/shotCards'
import type { CategoryGroup, LensChoice, PortraitId, ShotCard } from '../../types/guide'
import { TopDownDiagram } from '../diagrams/TopDownDiagram'
import { ShotDetailSheet } from './ShotDetailSheet'

interface QuickCardsViewProps {
  favoriteCardIds: readonly string[]
  onToggleFavorite: (id: string) => void
  onOpenChapter?: (chapterId: string) => void
  initialCardId?: string | null
  onConsumeInitialCard?: () => void
}

const lensFilters = ['全部镜头', '20mm 广角', '60mm 中焦'] as const
const lensNames = {
  'wide-20mm': '20mm 广角', 'wide-40mm': '40mm 裁切', 'tele-60mm': '60mm 中焦', 'dual-20-60': '20→60mm 双摄',
}
const pill = 'min-h-10 shrink-0 rounded-full border border-strong px-3 text-sm font-semibold text-secondary hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec aria-pressed:text-ink'
const strip = 'flex gap-2 overflow-x-auto py-1 px-1 -mx-1'
const portrait = CATEGORY_GROUPS.find((group) => group.id === 'portrait')

function matchesLens(lens: LensChoice, filter: typeof lensFilters[number]) {
  if (filter === '全部镜头' || lens === 'dual-20-60') return true
  return filter === '60mm 中焦' ? lens === 'tele-60mm' : lens === 'wide-20mm' || lens === 'wide-40mm'
}

function CardPreview({ card, favorite, onSelect, onFavorite }: {
  card: ShotCard; favorite: boolean; onSelect: () => void; onFavorite: () => void
}) {
  const { params } = card
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface hover:border-strong focus-within:border-rec">
      <TopDownDiagram compact diagram={card.diagram} lens={params.lens} className="border-b border-subtle" />
      <div className="flex flex-1 flex-col p-4">
        <div className="relative flex min-h-6 flex-wrap items-center gap-1.5 pr-8 text-[11px] font-bold">
          <span className={`font-mono-tech ${params.lens === 'tele-60mm' ? 'text-tele' : 'text-wide'}`}>{lensNames[params.lens]}</span>
          <span className="rounded bg-elevated px-1.5 py-0.5 text-secondary">{card.difficulty}</span>
          <span className="rounded bg-success/10 px-1.5 py-0.5 text-success">{card.aiRole}</span>
          <button type="button" aria-label={`${favorite ? '取消收藏' : '收藏'}${card.title}`} aria-pressed={favorite}
            onClick={(e) => { e.stopPropagation(); onFavorite() }}
            className="absolute -top-2.5 -right-2.5 z-10 grid size-11 place-items-center rounded-full text-secondary hover:text-warm aria-pressed:text-warm">
            <Star size={19} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <h2 className="mt-3 text-lg font-bold leading-snug">
          <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-2xl">{card.title}</button>
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-6 text-secondary">{card.summary}</p>
        <div className="font-mono-tech mt-auto border-t border-subtle pt-3 text-xs font-semibold text-secondary">
          {params.resolution} {params.fps}fps · {params.shutterLabel} · {params.colorProfile}
        </div>
      </div>
    </article>
  )
}

export function QuickCardsView({
  favoriteCardIds, onToggleFavorite, onOpenChapter, initialCardId, onConsumeInitialCard,
}: QuickCardsViewProps) {
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [lens, setLens] = useState<typeof lensFilters[number]>('全部镜头')
  const [category, setCategory] = useState<CategoryGroup['id'] | 'all'>('all')
  const [people, setPeople] = useState<PortraitId | 'all'>('all')
  const [openedId, setOpenedId] = useState<string | null>(null)
  const consumed = useRef<string | null>(null)

  function clearFilters() {
    setQuery('')
    setFavoritesOnly(false)
    setLens('全部镜头')
    setCategory('all')
    setPeople('all')
  }

  const terms = query.trim().toLowerCase().split(/\s+/)
  const matches = SHOT_CARDS.filter((card) => {
    if (favoritesOnly && !favoriteCardIds.includes(card.id)) return false
    if (!matchesLens(card.params.lens, lens)) return false
    if (category === 'portrait') {
      if (!isPortraitCategory(card.categoryId) || (people !== 'all' && card.categoryId !== people)) return false
    } else if (category !== 'all' && category !== card.categoryId) return false
    const { title, summary, tags, params, aiRole } = card
    const text = [title, summary, ...tags, params.gimbalLabel, params.lensLabel, lensNames[params.lens],
      params.gimbalMode, params.colorProfile, aiRole, params.activeTrack ? 'ActiveTrack 8.0' : ''].join(' ').toLowerCase()
    return terms.every((term) => text.includes(term))
  })

  const initialCardVisible = matches.some((card) => card.id === initialCardId)
  useEffect(() => {
    if (!initialCardId) { consumed.current = null; return }
    if (consumed.current === initialCardId) return
    consumed.current = initialCardId
    if (SHOT_CARDS.some((card) => card.id === initialCardId)) {
      if (!initialCardVisible) clearFilters()
      setOpenedId(initialCardId)
    }
    onConsumeInitialCard?.()
  }, [initialCardId, onConsumeInitialCard, initialCardVisible])

  const index = matches.findIndex((card) => card.id === openedId)
  const current = matches[index]
  function toggleFavorite(id: string) {
    if (favoritesOnly && id === openedId && favoriteCardIds.includes(id)) {
      setOpenedId(matches[index + 1]?.id ?? matches[index - 1]?.id ?? null)
    }
    onToggleFavorite(id)
  }

  return (
    <section aria-label="快速示例" className="pt-1 sm:pt-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="flex items-baseline gap-3 text-xl font-bold sm:text-2xl">
          快速示例
          <span aria-live="polite" className="font-mono-tech text-sm text-rec-label">{matches.length} 张</span>
        </h1>
        <button type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}
          className="flex min-h-11 items-center gap-2 rounded-full border border-strong px-4 text-sm font-semibold aria-pressed:border-warm aria-pressed:bg-warm/10 aria-pressed:text-warm">
          <Star size={16} fill={favoritesOnly ? 'currentColor' : 'none'} />收藏夹
        </button>
      </div>
      <div className="mb-3 flex flex-col gap-3 md:flex-row">
        <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-strong bg-surface px-3 text-secondary focus-within:border-rec">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={query} onChange={(e) => setQuery(e.currentTarget.value)}
            aria-label="搜索拍摄卡" placeholder="搜索场景、运镜、焦段或云台模式"
            className="min-w-0 flex-1 bg-transparent py-2 text-base text-primary placeholder:text-secondary focus-visible:outline-none sm:text-sm" />
        </label>
        <div role="group" aria-label="镜头筛选" className="grid grid-cols-3 rounded-xl border border-subtle bg-surface p-1">
          {lensFilters.map((item) => (
            <button key={item} type="button" aria-pressed={item === lens} onClick={() => setLens(item)}
              className="min-h-10 rounded-lg px-1 text-xs font-bold text-secondary aria-pressed:bg-elevated aria-pressed:text-primary aria-pressed:ring-1 aria-pressed:ring-strong sm:px-4 sm:text-sm">
              {item}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="场景分类" className={strip}>
        <button className={pill} type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>全部</button>
        {CATEGORY_GROUPS.map((group) => (
          <button className={pill} type="button" key={group.id} aria-pressed={category === group.id}
            onClick={() => { setCategory(group.id); setPeople('all') }}>{group.label}</button>
        ))}
      </div>
      {category === 'portrait' && (
        <div role="group" aria-label="人物数量" className={strip}>
          {[{ id: 'all' as const, label: '全部人物' }, ...(portrait?.children ?? [])].map((item) => (
            <button key={item.id} type="button" onClick={() => setPeople(item.id)} aria-pressed={people === item.id}
              className="min-h-10 shrink-0 rounded-lg px-3 text-sm font-medium text-secondary aria-pressed:bg-elevated aria-pressed:text-rec-label">
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((card) => (
          <CardPreview key={card.id} card={card} favorite={favoriteCardIds.includes(card.id)}
            onSelect={() => setOpenedId(card.id)} onFavorite={() => toggleFavorite(card.id)} />
        ))}
      </div>
      {!matches.length && (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-subtle bg-surface px-4 py-12 text-center">
          <SearchX className="text-secondary" />
          <p>{favoritesOnly && !favoriteCardIds.length ? '收藏夹还是空的，点卡片上的星标即可收藏。' : '当前条件下没有匹配的拍摄卡。'}</p>
          <button type="button" className="min-h-11 rounded-xl bg-rec px-5 font-bold text-ink" onClick={clearFilters}>查看全部拍摄卡</button>
        </div>
      )}
      {current && (
        <ShotDetailSheet card={current} favorite={favoriteCardIds.includes(current.id)}
          onToggleFavorite={() => toggleFavorite(current.id)} onClose={() => setOpenedId(null)}
          onPrevious={index > 0 ? () => setOpenedId(matches[index - 1]!.id) : undefined}
          onNext={index < matches.length - 1 ? () => setOpenedId(matches[index + 1]!.id) : undefined}
          onOpenChapter={onOpenChapter ? (id) => { setOpenedId(null); onOpenChapter(id) } : undefined} />
      )}
    </section>
  )
}
