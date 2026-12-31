import { useEffect, useRef, useState } from 'react'
import { Search, SearchX, Star } from 'lucide-react'
import { CATEGORY_GROUPS, getCategoryLabel, isPortraitCategory } from '../../data/categories'
import { SHOT_CARDS } from '../../data/shotCards'
import { adaptShotParamsForDevice, formatFocalText, formatLensShort, resolveLensForDevice } from '../../data/deviceProfiles'
import type { CategoryGroup, DeviceModel, FocalUnit, LensChoice, PortraitId, ShotCard } from '../../types/guide'
import { TopDownDiagram } from '../diagrams/TopDownDiagram'
import { ShotDetailSheet } from './ShotDetailSheet'

interface QuickCardsViewProps {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
  favoriteCardIds: readonly string[]
  onToggleFavorite: (id: string) => void
  onOpenChapter?: (chapterId: string) => void
  initialCardId?: string | null
  onConsumeInitialCard?: () => void
}

const lensFilters = ['all', 'wide', 'long'] as const
type Filter = typeof lensFilters[number]

const pill = 'relative min-h-10 shrink-0 rounded-full border border-strong px-3 text-sm font-semibold text-secondary hover:text-primary aria-pressed:border-rec aria-pressed:bg-rec aria-pressed:text-ink'
const categoryStrip = 'flex gap-2 overflow-x-auto pt-2.5 pb-1 px-1 -mx-1'
const strip = 'flex gap-2 overflow-x-auto py-1 px-1 -mx-1'
const portrait = CATEGORY_GROUPS.find((group) => group.id === 'portrait')

function matchesLens(lens: LensChoice, filter: Filter, device: DeviceModel) {
  if (filter === 'all' || lens === 'dual-20-60') return true
  const long = device === 'pocket-4' ? lens !== 'wide-20mm' : lens === 'tele-60mm'
  return filter === 'long' ? long : !long
}

const normalize = (text: string) => text.toLowerCase().replaceAll('×', 'x')
const searchIndex = new Map(SHOT_CARDS.map((card) => {
  const { title, summary, tags, params, aiRole, categoryId } = card
  const source = [title, summary, ...tags, getCategoryLabel(categoryId), params.gimbalLabel, params.lensLabel, params.shutterLabel,
    params.gimbalMode, params.colorProfile, aiRole, params.activeTrack ? 'ActiveTrack 8.0' : ''].join(' ')
  const aliases = (['pocket-4', 'pocket-4p'] as const).flatMap((device) => [
    formatFocalText(source, device, 'zoom'), formatFocalText(source, device, 'mm'),
    formatLensShort(params.lens, device, 'zoom'), formatLensShort(params.lens, device, 'mm'),
  ])
  return [card.id, normalize([source, ...aliases].join(' '))]
}))

function CardPreview({ card, deviceModel, focalUnit, favorite, onSelect, onFavorite }: {
  deviceModel: DeviceModel; focalUnit: FocalUnit; card: ShotCard; favorite: boolean; onSelect: () => void; onFavorite: () => void
}) {
  const params = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
  const title = formatFocalText(card.title, deviceModel, focalUnit)
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface hover:border-strong focus-within:border-rec">
      <TopDownDiagram compact deviceModel={deviceModel} focalUnit={focalUnit} diagram={card.diagram} lens={params.lens} className="border-b border-subtle" />
      <div className="flex flex-1 flex-col p-4">
        <div className="relative flex min-h-6 flex-wrap items-center gap-1.5 pr-8 text-[11px] font-bold">
          <span className={`font-mono-tech ${params.lens === 'tele-60mm' ? 'text-tele' : 'text-wide'}`}>{formatLensShort(params.lens, deviceModel, focalUnit)}</span>
          <span className="rounded bg-elevated px-1.5 py-0.5 text-secondary">{card.difficulty}</span>
          <span className="rounded bg-success/10 px-1.5 py-0.5 text-success">{card.aiRole}</span>
          <button type="button" aria-label={`${favorite ? '取消收藏' : '收藏'}${title}`} aria-pressed={favorite}
            onClick={(e) => { e.stopPropagation(); onFavorite() }}
            className="absolute -top-2.5 -right-2.5 z-10 grid size-11 place-items-center rounded-full text-secondary hover:text-warm aria-pressed:text-warm">
            <Star size={19} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <h2 className="mt-3 text-lg font-bold leading-snug">
          <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-2xl">{title}</button>
        </h2>
        <p className="mt-1.5 mb-4 text-sm leading-6 text-secondary">{formatFocalText(card.summary, deviceModel, focalUnit)}</p>
        <div className="font-mono-tech mt-auto border-t border-subtle pt-3 text-xs font-semibold text-secondary">
          {params.resolution} {params.fps}fps · {params.shutterLabel} · {params.colorProfile}
        </div>
      </div>
    </article>
  )
}

export function QuickCardsView({
  deviceModel = 'pocket-4p', focalUnit = 'zoom', favoriteCardIds, onToggleFavorite, onOpenChapter, initialCardId, onConsumeInitialCard,
}: QuickCardsViewProps) {
  const [query, setQuery] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [lens, setLens] = useState<Filter>('all')
  const filterLabels = {
    all: focalUnit === 'zoom' ? '全部倍数' : '全部镜头',
    wide: formatLensShort('wide-20mm', deviceModel, focalUnit),
    long: deviceModel === 'pocket-4' && focalUnit === 'mm' ? '40mm 裁切' : formatLensShort('tele-60mm', deviceModel, focalUnit),
  }
  const [category, setCategory] = useState<CategoryGroup['id'] | 'all'>('all')
  const [people, setPeople] = useState<PortraitId | 'all'>('all')
  const [openedId, setOpenedId] = useState<string | null>(null)
  const consumed = useRef<string | null>(null)

  function clearFilters() {
    setQuery('')
    setFavoritesOnly(false)
    setLens('all')
    setCategory('all')
    setPeople('all')
  }

  const terms = normalize(query.trim()).split(/\s+/)
  const matches = SHOT_CARDS.filter((card) => {
    if (favoritesOnly && !favoriteCardIds.includes(card.id)) return false
    if (!matchesLens(resolveLensForDevice(card.params.lens, deviceModel), lens, deviceModel)) return false
    if (category === 'portrait') {
      if (!isPortraitCategory(card.categoryId) || (people !== 'all' && card.categoryId !== people)) return false
    } else if (category !== 'all' && category !== card.categoryId) return false
    const text = searchIndex.get(card.id)!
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
      <div className="mb-1.5 flex flex-col gap-3 md:flex-row">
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
              {filterLabels[item]}
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="场景分类" className={categoryStrip}>
        <button className={pill} type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>全部</button>
        {CATEGORY_GROUPS.map((group) => {
          const active = category === group.id
          return (
            <button className={pill} type="button" key={group.id} aria-label={group.label} aria-pressed={active}
              onClick={() => { setCategory(group.id); setPeople('all') }}>
              {group.label}
              {group.badge && (
                <span aria-hidden="true"
                  className={`font-mono-tech pointer-events-none absolute -top-2 right-1.5 rounded-full border border-rec px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-wider ring-2 ring-canvas ${active ? 'bg-ink text-rec' : 'bg-rec text-ink'}`}>
                  {group.badge}
                </span>
              )}
            </button>
          )
        })}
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
          <CardPreview deviceModel={deviceModel} focalUnit={focalUnit} key={card.id} card={card} favorite={favoriteCardIds.includes(card.id)}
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
        <ShotDetailSheet deviceModel={deviceModel} focalUnit={focalUnit} card={current} favorite={favoriteCardIds.includes(current.id)}
          onToggleFavorite={() => toggleFavorite(current.id)} onClose={() => setOpenedId(null)}
          onPrevious={index > 0 ? () => setOpenedId(matches[index - 1]!.id) : undefined}
          onNext={index < matches.length - 1 ? () => setOpenedId(matches[index + 1]!.id) : undefined}
          onOpenChapter={onOpenChapter ? (id) => { setOpenedId(null); onOpenChapter(id) } : undefined} />
      )}
    </section>
  )
}
