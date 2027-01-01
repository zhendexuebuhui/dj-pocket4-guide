import { useEffect, useRef, useState } from 'react'
import { Aperture, Play, Search, SearchX, Star, X } from 'lucide-react'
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
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg leading-snug font-bold sm:text-xl">
            <button type="button" onClick={onSelect} className="text-left after:absolute after:inset-0 after:rounded-2xl">
              {title}
            </button>
          </h2>
          <ExceptionBadge difficulty={card.difficulty} />
        </div>
        <p className="mt-2 text-sm leading-6 text-secondary sm:mt-2.5">{formatFocalText(card.summary, deviceModel, focalUnit)}</p>
        <div className="mt-auto pt-3.5 sm:pt-5">
          <div className="flex items-center justify-between gap-2 border-t border-subtle pt-2.5 sm:pt-3">
            <span className="font-mono-tech text-xs font-semibold tracking-wide text-secondary">
              {formatOsdParams(params)}
            </span>
            <button
              type="button"
              aria-label={`${favorite ? '取消收藏' : '收藏'}${title}`}
              aria-pressed={favorite}
              onClick={(e) => { e.stopPropagation(); onFavorite() }}
              className="relative z-10 -mr-2 grid size-10 shrink-0 place-items-center rounded-full text-secondary hover:text-warm aria-pressed:text-warm sm:size-11"
            >
              <Star size={18} fill={favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onSelect() }}
            className="relative z-10 mt-1.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-rec px-4 text-sm font-bold text-ink hover:opacity-95 active:scale-[0.99] sm:mt-2 sm:min-h-11"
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
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const mobileSearchInputRef = useRef<HTMLInputElement>(null)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [lens, setLens] = useState<Filter>('all')
  const filterLabels = {
    all: '全部',
    wide: formatLensShort('wide-20mm', deviceModel, focalUnit),
    long: deviceModel === 'pocket-4' && focalUnit === 'mm' ? '40mm 裁切' : formatLensShort('tele-60mm', deviceModel, focalUnit),
  }
  const mobileLensLabels: Record<Filter, string> = {
    all: '全部',
    wide: focalUnit === 'mm' ? '20mm' : '1×',
    long: deviceModel === 'pocket-4'
      ? (focalUnit === 'mm' ? '40mm' : '2×')
      : (focalUnit === 'mm' ? '60mm' : '3×'),
  }
  const mobileLensTone = lens === 'all'
    ? 'border-strong bg-surface text-secondary hover:text-primary'
    : lens === 'long' && deviceModel === 'pocket-4p'
      ? 'border-tele/60 bg-tele/10 text-tele'
      : 'border-wide/60 bg-wide/10 text-wide'
  const [category, setCategory] = useState<CategoryGroup['id'] | 'all'>('all')
  const [people, setPeople] = useState<PortraitId | 'all'>('all')
  const [openedId, setOpenedId] = useState<string | null>(null)
  const consumed = useRef<string | null>(null)

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus()
    }
  }, [mobileSearchOpen])

  function cycleLens() {
    const nextIdx = (lensFilters.indexOf(lens) + 1) % lensFilters.length
    setLens(lensFilters[nextIdx]!)
  }

  function clearFilters() {
    setQuery('')
    setMobileSearchOpen(false)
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
    <section aria-label="快速示例" className="pt-0 sm:pt-3">
      <div className="space-y-1.5 md:space-y-2.5">
        <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between md:gap-3">
          <div className="flex items-center justify-between gap-2">
            <h1 className="flex items-baseline gap-2.5 text-lg font-bold sm:text-2xl">
              快速示例
              {isFiltered && (
                <span aria-live="polite" className="font-mono-tech text-xs font-semibold text-rec-label sm:text-sm">
                  匹配 {matches.length} 个
                </span>
              )}
            </h1>
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className="flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-secondary hover:bg-elevated hover:text-primary aria-pressed:bg-warm/10 aria-pressed:text-warm md:hidden"
            >
              <Star size={14} fill={favoritesOnly ? 'currentColor' : 'none'} />收藏夹
            </button>
          </div>

          <div className="hidden md:flex md:items-center md:gap-3">
            <label className="flex min-h-10 w-64 flex-none items-center gap-2 rounded-xl border border-strong bg-surface px-3 text-secondary focus-within:border-rec lg:w-72">
              <Search size={16} className="shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
                aria-label="搜索拍摄卡"
                placeholder="搜「夜景」「情侣」「防抖」「1/12s」"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-primary placeholder:text-muted focus-visible:outline-none"
              />
            </label>
            <span className="h-5 w-px bg-subtle" aria-hidden="true" />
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
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-secondary hover:bg-elevated hover:text-primary aria-pressed:bg-warm/10 aria-pressed:text-warm"
            >
              <Star size={16} fill={favoritesOnly ? 'currentColor' : 'none'} />收藏夹
            </button>
          </div>
        </div>

        {/* 移动端单行紧凑筛选栏：搜索 + 焦段循环切 + 横向分类 */}
        <div data-part="mobile-filter-bar" className="flex h-10 items-center gap-1.5 border-b border-subtle md:hidden">
          {mobileSearchOpen ? (
            <div data-part="mobile-search-bar" className="flex h-9 w-full items-center gap-1.5">
              <label className="flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-rec bg-surface px-2.5 text-secondary">
                <Search size={15} className="shrink-0 text-rec-label" aria-hidden="true" />
                <input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.currentTarget.value)}
                  onKeyDown={(e) => { if (e.key === 'Escape') setMobileSearchOpen(false) }}
                  aria-label="移动端搜索拍摄卡"
                  placeholder="搜「夜景」「情侣」「防抖」「1/12s」"
                  className="min-w-0 flex-1 bg-transparent text-sm text-primary placeholder:text-muted focus-visible:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="清空搜索词"
                    onClick={() => { setQuery(''); mobileSearchInputRef.current?.focus() }}
                    className="grid size-6 shrink-0 place-items-center rounded-full text-secondary hover:bg-elevated hover:text-primary"
                  >
                    <X size={14} />
                  </button>
                )}
              </label>
              <button
                type="button"
                onClick={() => setMobileSearchOpen(false)}
                className="h-9 shrink-0 px-1.5 text-xs font-semibold text-secondary hover:text-primary"
              >
                {query.trim() ? '收起' : '取消'}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                data-part="mobile-search-trigger"
                aria-label="打开搜索"
                onClick={() => setMobileSearchOpen(true)}
                className={`relative -ml-1 grid size-9 shrink-0 place-items-center rounded-lg text-secondary hover:bg-elevated hover:text-primary ${query.trim() ? 'text-rec-label' : ''}`}
              >
                <Search size={17} aria-hidden="true" />
                {query.trim() && (
                  <span
                    data-part="mobile-search-dot"
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rec"
                  />
                )}
              </button>
              <button
                type="button"
                data-part="mobile-lens-cycle"
                aria-label={`切换焦段筛选，当前${mobileLensLabels[lens]}`}
                onClick={cycleLens}
                className={`font-mono-tech flex h-8 min-w-[56px] shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-bold active:scale-95 ${mobileLensTone}`}
              >
                <Aperture size={12} aria-hidden="true" className="shrink-0 opacity-80" />
                <span>{mobileLensLabels[lens]}</span>
              </button>
              <span className="h-4 w-px shrink-0 bg-subtle" aria-hidden="true" />
              <div className="relative min-w-0 flex-1 overflow-hidden">
                <div role="group" aria-label="移动端场景分类" className="no-scrollbar flex h-10 items-center gap-3.5 overflow-x-auto pr-7">
                  <button
                    type="button"
                    aria-pressed={category === 'all'}
                    onClick={() => setCategory('all')}
                    className="relative flex h-10 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-secondary hover:text-primary aria-pressed:font-bold aria-pressed:text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-pressed:after:bg-primary"
                  >
                    全部
                  </button>
                  {CATEGORY_GROUPS.map((group) => {
                    const active = category === group.id
                    return (
                      <button
                        key={group.id}
                        type="button"
                        aria-label={group.label}
                        aria-pressed={active}
                        onClick={() => { setCategory(group.id); setPeople('all') }}
                        className="relative flex h-10 shrink-0 items-center whitespace-nowrap text-xs font-semibold text-secondary hover:text-primary aria-pressed:font-bold aria-pressed:text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-transparent aria-pressed:after:bg-primary"
                      >
                        {group.label}
                      </button>
                    )
                  })}
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-canvas to-transparent"
                />
              </div>
            </>
          )}
        </div>

        {/* 桌面端场景分类条 */}
        <div role="group" aria-label="场景分类" className="hidden gap-5 overflow-x-auto border-b border-subtle md:flex">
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
          <div role="group" aria-label="人物数量" className="no-scrollbar flex gap-1.5 overflow-x-auto pt-0.5">
            {[{ id: 'all' as const, label: '全部人物' }, ...(portrait?.children ?? [])].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeople(item.id)}
                aria-pressed={people === item.id}
                className="min-h-8 shrink-0 rounded-lg px-2.5 text-xs font-medium text-secondary hover:text-primary aria-pressed:bg-elevated aria-pressed:font-semibold aria-pressed:text-rec-label md:min-h-10 md:px-3 md:text-sm"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-6 lg:grid-cols-3">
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
