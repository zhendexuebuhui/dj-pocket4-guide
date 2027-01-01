import Taro, { useRouter, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import { SHOT_CARDS } from '@shared/data/shotCards'
import { LEARNING_CHAPTERS, formatChapterText } from '@shared/data/chapters'
import { getCategoryLabel } from '@shared/data/categories'
import { adaptShotParamsForDevice, formatFocalText, formatLensShort } from '@shared/data/deviceProfiles'
import Shell from '../../components/Shell'
import Icon from '../../components/Icon'
import DiagramCanvas from '../../components/DiagramCanvas'
import { LinkRow, Parameters } from '../../components/GuideUI'
import { openReader, readerPath } from '../../routes'
import { useGuide } from '../../state'

export default function Detail() {
  const { id, scope, saved } = useRouter().params
  const { favoriteCardIds, deviceModel, focalUnit, toggle } = useGuide()
  const card = SHOT_CARDS.find(c => c.id === id)
  const format = (s: string) => formatFocalText(s, deviceModel, focalUnit)
  const title = 'Pocket 运镜示例 · ' + (card ? format(card.title) : '快速示例')
  useShareAppMessage(() => ({ title, path: card ? readerPath('detail', card.id) : '/pages/cards/index' }))
  useShareTimeline(() => ({ title, query: card ? 'id=' + encodeURIComponent(card.id) : '' }))
  if (!card) return <Shell detail><LinkRow title="未找到此机位，查看全部示例" onClick={() => Taro.switchTab({ url: '/pages/cards/index' })} /></Shell>

  const params = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
  const indices = new Set(scope?.split('-'))
  const scoped = indices.has(String(SHOT_CARDS.indexOf(card)))
  const list = SHOT_CARDS.filter((c, i) => (!scoped || indices.has(String(i))) &&
    (saved !== '1' || favoriteCardIds.includes(c.id) || c.id === id))
  const index = list.indexOf(card)
  const extra = (scoped ? '&scope=' + list.map(c => SHOT_CARDS.indexOf(c)).join('-') : '') + (saved === '1' ? '&saved=1' : '')
  const go = (i: number) => list[i] && openReader('detail', list[i].id, extra, true)
  const favorite = favoriteCardIds.includes(card.id)
  const toggleFavorite = () => {
    toggle('favoriteCardIds', card.id)
    if (saved !== '1' || !favorite) return
    if (list.length === 1) Taro.switchTab({ url: '/pages/cards/index' })
    else go(list[index + 1] ? index + 1 : index - 1)
  }
  const related = LEARNING_CHAPTERS.filter(c => card.relatedChapterIds?.includes(c.id))
  return <Shell detail>
    <View className="row meta">
      <Text>{getCategoryLabel(card.categoryId)}　<Text className={params.lens === 'tele-60mm' ? 'mono tele' : 'mono wide'}>
        {formatLensShort(params.lens, deviceModel, focalUnit)}</Text></Text>
      <Button className={'control favorite-detail' + (favorite ? ' warm' : '')} onClick={toggleFavorite}>
        <Icon name={favorite ? 'saved' : 'star'} size={19} />{favorite ? '已收藏' : '收藏'}
      </Button>
    </View>
    <View className="tags">
      <Text className="rec">{card.difficulty}</Text>·<Text className="success">{card.aiRole}</Text>
      <View className="inline"><Icon name="clock" size={13} />{card.durationHint}</View>
    </View>
    <View className="detail-title">{format(card.title)}</View>
    <View className="copy">{format(card.summary)}</View>
    <DiagramCanvas card={card} />
    <View className="dashboard">
      <View className="title inline"><Icon name="settings" size={17} />{deviceModel === 'pocket-4p' ? 'Pocket 4P' : 'Pocket 4'} 开拍参数</View>
      {params.adaptationNote && <View className="adapt-note">{params.adaptationNote}</View>}
      <Parameters params={params} />
    </View>
    <View className="callout caution">
      <View className="warm bold inline"><Icon name="warning" size={16} />现场避坑提醒</View>
      <View className="copy">{format(card.pitfall)}</View>
    </View>
    <View className="callout editing">
      <View className="success bold inline"><Icon name="scissors" size={16} />下一镜怎么接</View>
      <View className="copy">{format(card.editingTip)}</View>
    </View>
    {!!related.length && <View className="related-section">
      <View className="title inline"><Icon name="book" size={17} />相关系统学习章节</View>
      <View className="link-list">
        {related.map(c => <LinkRow key={c.id} title={'CH.' + c.chapterNo + '　' + formatChapterText(c.title, deviceModel, focalUnit)}
          onClick={() => openReader('chapter', c.id)} />)}
      </View>
    </View>}
    <View className="row">
      <Button className="control choice" disabled={!index} onClick={() => go(index - 1)}><Icon name="left" />上一镜</Button>
      <Text className="meta">{index + 1} / {list.length}</Text>
      <Button className="control choice" disabled={index === list.length - 1} onClick={() => go(index + 1)}>下一镜<Icon name="right" /></Button>
    </View>
  </Shell>
}
