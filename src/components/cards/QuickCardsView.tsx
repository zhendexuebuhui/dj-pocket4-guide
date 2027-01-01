import { useEffect, useRef, useState } from 'react'
import { Play, Search, SearchX, Star } from 'lucide-react'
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

const HERO_CARD_ID = 'p1-hero-orbit'
const portrait = CATEGORY_GROUPS.find((group) => group.id === 'portrait')

const underlineTab =
  'relative min-h-10 shrink-0 whitespace-nowrap pb-2 pt-1.5 text-sm font-semibold text-secondary hover:text-primary aria-pressed:font-bold aria-pressed:text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-pressed:after:bg-primary'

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

function formatOsdParams(params: ReturnType<typeof adaptShotParamsForDevice>) {
  return `${params.resolution} ${params.fps}P · ${params.shutterLabel.replace(/s$/, '')} · ${params.colorProfile.toUpperCase()}`
}

function ExceptionBadge({ difficulty }: { difficulty: ShotCard['difficulty'] }) {
  if (difficulty !== '电影级') return null
  return (
    <span className="shrink-0 rounded border border-warm/40 bg-warm/10 px-1.5 py-0.5 text-[11px] leading-none font-semibold text-warm">
      需练习
    </span>
  )
}

function HeroCardPreview({ card, deviceModel, focalUnit, favorite, onSelect, onFavorite }: {
  deviceModel: DeviceModel; focalUnit: FocalUnit; card: ShotCard; favorite: boolean; onSelect: () => void; onFavorite: () => void
}) {
  const params = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
  const title = formatFocalText(card.title, deviceModel, focalUnit)
  return (
    <article
      data-hero="true"
      className="relative flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface hover:border-strong focus-within:border-rec lg:col-span-2 lg:grid lg:grid-cols-[1.32fr_1fr]"
    >
      <TopDownDiagram
        compact
        showHeightOsd
        deviceModel={deviceModel}
        focalUnit={focalUnit}
        diagram={card.diagram}
        lens={params.lens}
        className="flex items-center border-b border-subtle bg-elevated lg:border-r lg:border-b-0"
      />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg leading-snug font-bold sm:text-xl">
            <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-2xl">
              {title}
            </button>
          </h2>
          <ExceptionBadge difficulty={card.difficulty} />
        </div>
        <p className="mt-2.5 text-sm leading-6 text-secondary">{formatFocalText(card.summary, deviceModel, focalUnit)}</p>
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-2 border-t border-subtle pt-3">
            <span className="font-mono-tech text-xs font-semibold tracking-wide text-secondary">
              {formatOsdParams(params)}
            </span>
            <button
              type="button"
              aria-label={`${favorite ? '取消收藏' : '收藏'}${title}`}
              aria-pressed={favorite}
              onClick={(e) => { e.stopPropagation(); onFavorite() }}
              className="relative z-10 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-secondary hover:text-warm aria-pressed:text-warm"
            >
              <Star size={18} fill={favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onSelect() }}
            className="relative z-10 mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rec px-4 text-sm font-bold text-ink hover:opacity-95 active:scale-[0.99]"
          >
            <Play size={14} fill="currentColor" aria-hidden="true" />
            演练 3D 轨迹
          </button>
        </div>
      </div>
    </article>
  )
}

function CardPreview({ card, deviceModel, focalUnit, favorite, onSelect, onFavorite }: {
  deviceModel: DeviceModel; focalUnit: FocalUnit; card: ShotCard; favorite: boolean; onSelect: () => void; onFavorite: () => void
}) {
  const params = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
  const title = formatFocalText(card.title, deviceModel, focalUnit)
  return (
    <article className="relative flex flex-col overflow-hidden rounded-2xl border border-subtle bg-surface hover:border-strong focus-within:border-rec">
      <TopDownDiagram compact deviceModel={deviceModel} focalUnit={focalUnit} diagram={card.diagram} lens={params.lens} className="border-b border-subtle" />
      <div className="flex flex-1 flex-col p-4">
        <div className="relative flex items-start gap-2 pr-9">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base leading-snug font-bold sm:text-lg">
              <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-2xl">
                {title}
              </button>
            </h2>
            <ExceptionBadge difficulty={card.difficulty} />
          </div>
          <button
            type="button"
            aria-label={`${favorite ? '取消收藏' : '收藏'}${title}`}
            aria-pressed={favorite}
            onClick={(e) => { e.stopPropagation(); onFavorite() }}
            className="absolute -top-2.5 -right-2.5 z-10 grid size-11 place-items-center rounded-full text-secondary hover:text-warm aria-pressed:text-warm"
          >
            <Star size={18} fill={favorite ? 'currentColor' : 'none'} />
          </button>
        </div>
        <p className="mt-2 mb-4 text-sm leading-6 text-secondary">{formatFocalText(card.summary, deviceModel, focalUnit)}</p>
        <div className="font-mono-tech mt-auto border-t border-subtle pt-3 text-xs font-medium tracking-wide text-secondary">
          {formatOsdParams(params)}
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
    all: '全部',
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

  const isFiltered = Boolean(query.trim() || favoritesOnly || lens !== 'all' || category !== 'all')
  const terms = normalize(query.trim()).split(/\s+/)
  const rawMatches = SHOT_CARDS.filter((card) => {
    if (favoritesOnly && !favoriteCardIds.includes(card.id)) return false
    if (!matchesLens(resolveLensForDevice(card.params.lens, deviceModel), lens, deviceModel)) return false
    if (category === 'portrait') {
      if (!isPortraitCategory(card.categoryId) || (people !== 'all' && card.categoryId !== people)) return false
    } else if (category !== 'all' && category !== card.categoryId) return false
    const text = searchIndex.get(card.id)!
    return terms.every((term) => text.includes(term))
  })

  const matches = (() => {
    if (isFiltered || rawMatches.length < 2) return rawMatches
    const heroIndex = rawMatches.findIndex((card) => card.id === HERO_CARD_ID)
    if (heroIndex <= 0) return rawMatches
    return [rawMatches[heroIndex]!, ...rawMatches.slice(0, heroIndex), ...rawMatches.slice(heroIndex + 1)]
  })()

  const showHero = !isFiltered && matches.length >= 2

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
      <div className="space-y-2.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-2">
            <h1 className="flex items-baseline gap-3 text-xl font-bold sm:text-2xl">
              快速示例
              {isFiltered && (
                <span aria-live="polite" className="font-mono-tech text-sm font-semibold text-rec-label">
                  匹配 {matches.length} 个
                </span>
              )}
            </h1>
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className="flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-secondary hover:bg-elevated hover:text-primary aria-pressed:bg-warm/10 aria-pressed:text-warm md:hidden"
            >
              <Star size={16} fill={favoritesOnly ? 'currentColor' : 'none'} />收藏夹
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <label className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-strong bg-surface px-3 text-secondary focus-within:border-rec md:w-64 md:flex-none lg:w-72">
              <Search size={16} className="shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
                aria-label="搜索拍摄卡"
                placeholder="搜「夜景」「情侣」「防抖」「1/12s」"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-base text-primary placeholder:text-muted focus-visible:outline-none sm:text-sm"
              />
            </label>
            <span className="hidden h-5 w-px bg-subtle md:block" aria-hidden="true" />
            <div role="group" aria-label="镜头筛选" className="flex items-center gap-4 overflow-x-auto">
              {lensFilters.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={item === lens}
                  onClick={() => setLens(item)}
                  className={underlineTab}
                >
                  {filterLabels[item]}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className="hidden min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-secondary hover:bg-elevated hover:text-primary aria-pressed:bg-warm/10 aria-pressed:text-warm md:flex"
            >
              <Star size={16} fill={favoritesOnly ? 'currentColor' : 'none'} />收藏夹
            </button>
          </div>
        </div>

        <div role="group" aria-label="场景分类" className="flex gap-5 overflow-x-auto border-b border-subtle">
          <button className={underlineTab} type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
            全部
          </button>
          {CATEGORY_GROUPS.map((group) => {
            const active = category === group.id
            return (
              <button
                className={underlineTab}
                type="button"
                key={group.id}
                aria-label={group.label}
                aria-pressed={active}
                onClick={() => { setCategory(group.id); setPeople('all') }}
              >
                {group.label}
              </button>
            )
          })}
        </div>

        {category === 'portrait' && (
          <div role="group" aria-label="人物数量" className="flex gap-2 overflow-x-auto pt-0.5">
            {[{ id: 'all' as const, label: '全部人物' }, ...(portrait?.children ?? [])].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeople(item.id)}
                aria-pressed={people === item.id}
                className="min-h-10 shrink-0 rounded-lg px-3 text-sm font-medium text-secondary hover:text-primary aria-pressed:bg-elevated aria-pressed:font-semibold aria-pressed:text-rec-label"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {matches.map((card, i) => (
          showHero && i === 0 ? (
            <HeroCardPreview
              deviceModel={deviceModel}
              focalUnit={focalUnit}
              key={card.id}
              card={card}
              favorite={favoriteCardIds.includes(card.id)}
              onSelect={() => setOpenedId(card.id)}
              onFavorite={() => toggleFavorite(card.id)}
            />
          ) : (
            <CardPreview
              deviceModel={deviceModel}
              focalUnit={focalUnit}
              key={card.id}
              card={card}
              favorite={favoriteCardIds.includes(card.id)}
              onSelect={() => setOpenedId(card.id)}
              onFavorite={() => toggleFavorite(card.id)}
            />
          )
        ))}
      </div>

      {!matches.length && (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-subtle bg-surface px-4 py-12 text-center">
          <SearchX className="text-secondary" />
          <p>{favoritesOnly && !favoriteCardIds.length ? '收藏夹还是空的，点卡片上的星标即可收藏。' : '当前条件下没有匹配的拍摄卡。'}</p>
          <button type="button" className="min-h-11 rounded-xl bg-rec px-5 font-bold text-ink" onClick={clearFilters}>查看全部拍摄卡</button>
        </div>
      )}

      {current && (
        <ShotDetailSheet
          deviceModel={deviceModel}
          focalUnit={focalUnit}
          card={current}
          favorite={favoriteCardIds.includes(current.id)}
          onToggleFavorite={() => toggleFavorite(current.id)}
          onClose={() => setOpenedId(null)}
          onPrevious={index > 0 ? () => setOpenedId(matches[index - 1]!.id) : undefined}
          onNext={index < matches.length - 1 ? () => setOpenedId(matches[index + 1]!.id) : undefined}
          onOpenChapter={onOpenChapter ? (id) => { setOpenedId(null); onOpenChapter(id) } : undefined}
        />
      )}
    </section>
  )
}
