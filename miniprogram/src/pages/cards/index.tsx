import { useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, Canvas, Image, Input, ScrollView, Text, View } from '@tarojs/components'
import { useMemo, useState } from 'react'
import { CATEGORY_GROUPS } from '@shared/data/categories'
import { adaptShotParamsForDevice, formatFocalText } from '@shared/data/deviceProfiles'
import { SHOT_CARDS } from '@shared/data/shotCards'
import { useGuide } from '../../state'
import Shell from '../../components/Shell'
import Icon from '../../components/Icon'
import { previewId, usePreviews } from './usePreviews'
import { openReader } from '../../routes'
import { filterCards, type LensFilter } from './filter'

const HERO_CARD_ID = 'p1-hero-orbit'
const lensFilters: readonly LensFilter[] = ['all', 'wide', 'long']
const categories: readonly { id: string; label: string }[] = [
  { id: 'all', label: '全部' },
  ...CATEGORY_GROUPS,
]
const portraits = [{ id: 'all', label: '全部人物' }, ...(CATEGORY_GROUPS.find(g => g.id === 'portrait')?.children ?? [])]
const title = 'Pocket 随身拍摄指南 · ' + SHOT_CARDS.length + ' 个运镜示例'

function formatOsdParams(p: ReturnType<typeof adaptShotParamsForDevice>) {
  return `${p.resolution} ${p.fps}P · ${p.shutterLabel.replace(/s$/, '')} · ${p.colorProfile.toUpperCase()}`
}

export default function Cards() {
  useShareAppMessage(() => ({ title, path: '/pages/cards/index' }))
  useShareTimeline(() => ({ title }))
  const { favoriteCardIds, deviceModel, focalUnit, toggle } = useGuide()
  const [query, search] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [category, select] = useState('all')
  const [people, setPeople] = useState('all')
  const [saved, setSaved] = useState(false)
  const [lens, setLens] = useState<LensFilter>('all')

  const isFiltered = Boolean(query.trim() || saved || lens !== 'all' || category !== 'all')
  const favorites = saved ? favoriteCardIds : undefined
  const rawCards = useMemo(() => filterCards(query, category, people, lens, deviceModel, favorites),
    [query, category, people, lens, deviceModel, favorites])

  const cards = useMemo(() => {
    if (isFiltered || rawCards.length < 2) return rawCards
    const heroIndex = rawCards.findIndex(c => c.id === HERO_CARD_ID)
    if (heroIndex <= 0) return rawCards
    return [rawCards[heroIndex]!, ...rawCards.slice(0, heroIndex), ...rawCards.slice(heroIndex + 1)]
  }, [rawCards, isFiltered])

  const showHero = !isFiltered && cards.length >= 2
  const previews = usePreviews(cards, showHero ? HERO_CARD_ID : undefined)

  const rows = useMemo(() => cards.map(card => ({
    id: card.id,
    difficulty: card.difficulty,
    title: formatFocalText(card.title, deviceModel, focalUnit),
    summary: formatFocalText(card.summary, deviceModel, focalUnit),
    params: adaptShotParamsForDevice(card.params, deviceModel, focalUnit),
  })), [cards, deviceModel, focalUnit])

  const lensLabels: Record<LensFilter, string> = {
    all: '全部',
    wide: focalUnit === 'mm' ? '20mm' : '1×',
    long: deviceModel === 'pocket-4'
      ? (focalUnit === 'mm' ? '40mm' : '2×')
      : (focalUnit === 'mm' ? '60mm' : '3×'),
  }
  const lensTone = lens === 'all' ? '' : (lens === 'long' && deviceModel === 'pocket-4p' ? ' tele-pill' : ' wide-pill')
  const lensIcon = lens === 'all' ? 'aperture' : (lens === 'long' && deviceModel === 'pocket-4p' ? 'aperture-tele' : 'aperture-wide')

  function cycleLens() {
    const nextIdx = (lensFilters.indexOf(lens) + 1) % lensFilters.length
    setLens(lensFilters[nextIdx]!)
  }

  function resetAll() {
    search('')
    setSearchOpen(false)
    setSaved(false)
    select('all')
    setPeople('all')
    setLens('all')
  }

  // Keep previous/next within the filtered list. Never include local filters in shares.
  const scope = cards.length === SHOT_CARDS.length ? '' : '&scope=' + cards.map(c => SHOT_CARDS.indexOf(c)).join('-')
  const extra = scope + (saved ? '&saved=1' : '')

  return <Shell>
    <Canvas id={previewId} type="2d" className="preview-source" />
    <View className="heading card-heading">
      <View className="inline">
        快速示例
        {isFiltered && <Text className="count">匹配 {cards.length} 个</Text>}
      </View>
      <Button className={'control favorites' + (saved ? ' warm' : '')} onClick={() => setSaved(!saved)}>
        <Icon name={saved ? 'saved' : 'favorite'} size={15} />收藏夹
      </Button>
    </View>

    <View className="mobile-filter-bar">
      {searchOpen ? (
        <View className="mobile-search-bar">
          <View className="mobile-search-box">
            <Icon name="search-rec" size={15} />
            <Input className="grow" focus value={query} confirmType="search"
              placeholder="搜「夜景」「情侣」「防抖」「1/12s」"
              placeholderClass="muted" onInput={e => search(e.detail.value)} />
            {!!query && (
              <Button ariaLabel="清空搜索词" className="control search-clear" onClick={() => search('')}>
                <Icon name="close" size={14} />清空
              </Button>
            )}
          </View>
          <Button className="control search-cancel" onClick={() => setSearchOpen(false)}>
            {query.trim() ? '收起' : '取消'}
          </Button>
        </View>
      ) : (
        <>
          <Button ariaLabel="打开搜索" className={'control filter-search' + (query.trim() ? ' has-query' : '')}
            onClick={() => setSearchOpen(true)}>
            <Icon name={query.trim() ? 'search-rec' : 'search'} size={17} />
            {!!query.trim() && <View className="search-dot" />}
          </Button>
          <Button ariaLabel={'切换焦段筛选，当前' + lensLabels[lens]} className={'control mono lens-cycle' + lensTone}
            onClick={cycleLens}>
            <Icon name={lensIcon} size={13} />
            <Text>{lensLabels[lens]}</Text>
          </Button>
          <View className="filter-divider" />
          <ScrollView scrollX className="filters-scroll" showScrollbar={false}>
            <View className="filters-track">
              {categories.map(item => (
                <Button key={item.id}
                  className={'control filter-tab' + (category === item.id ? ' active' : '')}
                  onClick={() => { select(item.id); setPeople('all') }}>
                  {item.label}
                </Button>
              ))}
            </View>
          </ScrollView>
        </>
      )}
    </View>

    {category === 'portrait' && (
      <ScrollView scrollX className="people-scroll" showScrollbar={false}>
        <View className="people-track">
          {portraits.map(p => {
            const label = p.id === 'portrait-group' ? '多人' : p.label.split(' · ').pop()!
            return (
              <Button key={p.id} className={'control people-tab' + (people === p.id ? ' active' : '')}
                onClick={() => setPeople(p.id)}>
                {label}
              </Button>
            )
          })}
        </View>
      </ScrollView>
    )}

    {!cards.length && <View className="panel empty">
      <Icon name="empty" size={24} />
      <View>{saved && !favoriteCardIds.length ? '收藏夹还是空的，点卡片上的星标即可收藏。' : '当前条件下没有匹配的拍摄卡。'}</View>
      <Button className="control selected finish" onClick={resetAll}>清空筛选</Button>
    </View>}

    <View className="card-grid">
      {rows.map((card, i) => {
        const isHero = showHero && i === 0
        const p = card.params
        const src = previews.get(card.id)
        const favorite = favoriteCardIds.includes(card.id)
        const osd = formatOsdParams(p)

        if (isHero) {
          return <View key={card.id} className="panel card hero-card" onClick={() => openReader('detail', card.id, extra)}>
            <View className="monitor preview">
              {src && <Image className="thumbnail" mode="widthFix" lazyLoad src={src} />}
            </View>
            <View className="pad hero-pad">
              <View className="card-title-row">
                <Text className="title hero-title">{card.title}</Text>
                {card.difficulty === '电影级' && <Text className="exc-badge">需练习</Text>}
              </View>
              <View className="copy">{card.summary}</View>
              <View className="hero-osd-row">
                <Text className="foot-osd mono">{osd}</Text>
                <Button ariaLabel={favorite ? '取消收藏' : '收藏'} className={'control star hero-star' + (favorite ? ' warm' : '')}
                  onClick={e => { e.stopPropagation(); toggle('favoriteCardIds', card.id) }}>
                  <Icon name={favorite ? 'saved' : 'star'} size={19} />
                </Button>
              </View>
              <Button className="control play hero-cta" onClick={e => { e.stopPropagation(); openReader('detail', card.id, extra) }}>
                <Icon name="play" size={14} />演练 3D 轨迹
              </Button>
            </View>
          </View>
        }

        return <View key={card.id} className="panel card" onClick={() => openReader('detail', card.id, extra)}>
          <View className="monitor preview">
            {src && <Image className="thumbnail" mode="widthFix" lazyLoad src={src} />}
          </View>
          <View className="pad">
            <View className="card-head">
              <View className="card-title-row">
                <Text className="title">{card.title}</Text>
                {card.difficulty === '电影级' && <Text className="exc-badge">需练习</Text>}
              </View>
              <Button ariaLabel={favorite ? '取消收藏' : '收藏'} className={'control star' + (favorite ? ' warm' : '')}
                onClick={e => { e.stopPropagation(); toggle('favoriteCardIds', card.id) }}>
                <Icon name={favorite ? 'saved' : 'star'} size={19} />
              </Button>
            </View>
            <View className="copy">{card.summary}</View>
            <View className="foot mono">{osd}</View>
          </View>
        </View>
      })}
    </View>
  </Shell>
}
