import { useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, Canvas, Image, Input, ScrollView, Text, View } from '@tarojs/components'
import { useMemo, useState } from 'react'
import { CATEGORY_GROUPS } from '@shared/data/categories'
import { adaptShotParamsForDevice, formatFocalText, formatLensShort } from '@shared/data/deviceProfiles'
import { SHOT_CARDS } from '@shared/data/shotCards'
import { useGuide } from '../../state'
import Shell from '../../components/Shell'
import Icon from '../../components/Icon'
import { previewId, usePreviews } from './usePreviews'
import { Choices } from '../../components/GuideUI'
import { openReader } from '../../routes'
import { filterCards, type LensFilter } from './filter'

const categories: readonly { id: string; label: string; badge?: string }[] = [
  { id: 'all', label: '全部' },
  ...CATEGORY_GROUPS,
]
const portraits = [{ id: 'all', label: '全部人物' }, ...(CATEGORY_GROUPS.find(g => g.id === 'portrait')?.children ?? [])]
const title = 'Pocket 随身拍摄指南 · ' + SHOT_CARDS.length + ' 个运镜示例'

export default function Cards() {
  useShareAppMessage(() => ({ title, path: '/pages/cards/index' }))
  useShareTimeline(() => ({ title }))
  const { favoriteCardIds, deviceModel, focalUnit, toggle } = useGuide()
  const [query, search] = useState('')
  const [focused, setFocused] = useState(false)
  const [category, select] = useState('all')
  const [people, setPeople] = useState('all')
  const [saved, setSaved] = useState(false)
  const [lens, setLens] = useState<LensFilter>('all')
  const labels = {
    all: focalUnit === 'mm' ? '全部镜头' : '全部倍数',
    wide: formatLensShort('wide-20mm', deviceModel, focalUnit),
    long: deviceModel === 'pocket-4' && focalUnit === 'mm' ? '40mm 裁切' : formatLensShort('tele-60mm', deviceModel, focalUnit),
  }
  const favorites = saved ? favoriteCardIds : undefined
  const cards = useMemo(() => filterCards(query, category, people, lens, deviceModel, favorites),
    [query, category, people, lens, deviceModel, favorites])
  const previews = usePreviews(cards)
  const rows = useMemo(() => cards.map(card => ({
    id: card.id, difficulty: card.difficulty, aiRole: card.aiRole,
    title: formatFocalText(card.title, deviceModel, focalUnit),
    summary: formatFocalText(card.summary, deviceModel, focalUnit),
    params: adaptShotParamsForDevice(card.params, deviceModel, focalUnit),
  })), [cards, deviceModel, focalUnit])
  // Keep previous/next within the filtered list. Never include local filters in shares.
  const scope = cards.length === SHOT_CARDS.length ? '' : '&scope=' + cards.map(c => SHOT_CARDS.indexOf(c)).join('-')
  const extra = scope + (saved ? '&saved=1' : '')
  return <Shell>
    <Canvas id={previewId} type="2d" className="preview-source" />
    <View className="heading card-heading">
      <View className="inline">快速示例<Text className="count">{cards.length} 张</Text></View>
      <Button className={'control favorites' + (saved ? ' warm' : '')} onClick={() => setSaved(!saved)}>
        <Icon name={saved ? 'saved' : 'favorite'} />收藏夹
      </Button>
    </View>
    <View className={'row search' + (focused ? ' focused' : '')}>
      <Icon name="search" size={17} />
      <Input className="grow" value={query} confirmType="search" placeholder="搜索场景、运镜、焦段或云台模式"
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        placeholderClass="muted" onInput={e => search(e.detail.value)} />
      {!!query && <Button className="control" onClick={() => search('')}>清空</Button>}
    </View>
    <Choices variant="lens-filter" items={['all','wide','long'] as const} value={lens} select={setLens} label={key => labels[key]} />
    <ScrollView scrollX className="filters" showScrollbar={false}>
      {categories.map(item => (
        <View key={item.id} className="filter-item">
          <Button className={'control ' + (category === item.id ? 'selected' : '')}
            onClick={() => { select(item.id); setPeople('all') }}>{item.label}</Button>
          {item.badge && <Text className={'hot-badge' + (category === item.id ? ' active' : '')}>{item.badge}</Text>}
        </View>
      ))}
    </ScrollView>
    {category === 'portrait' && <Choices variant="people" items={portraits.map(p => p.id)} value={people} select={setPeople}
      label={id => id === 'portrait-group' ? '多人' : portraits.find(p => p.id === id)!.label.split(' · ').pop()!} />}
    {!cards.length && <View className="panel empty">
      <Icon name="empty" size={24} />
      <View>{saved && !favoriteCardIds.length ? '收藏夹还是空的，点卡片上的星标即可收藏。' : '当前条件下没有匹配的拍摄卡。'}</View>
      <Button className="control selected finish" onClick={() => {
        search(''); setSaved(false); select('all'); setPeople('all'); setLens('all')
      }}>清空筛选</Button>
    </View>}
    <View className="card-grid">
      {rows.map(card => {
        const p = card.params
        const src = previews.get(card.id)
        const favorite = favoriteCardIds.includes(card.id)
        return <View key={card.id} className="panel card" onClick={() => openReader('detail', card.id, extra)}>
          <View className="monitor preview">
            {src && <Image className="thumbnail" mode="widthFix" lazyLoad src={src} />}
          </View>
          <View className="pad">
            <View className="tags">
              <Text className={p.lens === 'tele-60mm' ? 'mono tele' : 'mono wide'}>{formatLensShort(p.lens, deviceModel, focalUnit)}</Text>
              <Text className="tag">{card.difficulty}</Text><Text className="tag success">{card.aiRole}</Text>
              <Button ariaLabel={favorite ? '取消收藏' : '收藏'} className={'control star' + (favorite ? ' warm' : '')}
                onClick={e => { e.stopPropagation(); toggle('favoriteCardIds', card.id) }}>
                <Icon name={favorite ? 'saved' : 'star'} size={19} />
              </Button>
            </View>
            <View className="title">{card.title}</View>
            <View className="copy">{card.summary}</View>
            <View className="foot mono">{p.resolution} {p.fps}fps · {p.shutterLabel} · {p.colorProfile}</View>
          </View>
        </View>
      })}
    </View>
  </Shell>
}
