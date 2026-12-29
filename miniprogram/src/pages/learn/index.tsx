import { useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { useState } from 'react'
import { formatChapterText, LEARNING_CHAPTERS } from '@shared/data/chapters'
import Icon from '../../components/Icon'
import Shell from '../../components/Shell'
import { Choices, DeviceBanner } from '../../components/GuideUI'
import { useGuide } from '../../state'
import { openReader } from '../../routes'

const title = 'Pocket 系统学习 · 从机身操作到 AI 剪辑'

export default function Learn() {
  useShareAppMessage(() => ({ title, path: '/pages/learn/index' }))
  useShareTimeline(() => ({ title }))
  const { completedChapterIds, deviceModel, focalUnit } = useGuide()
  const [filter, setFilter] = useState('全部')
  const format = (s: string) => formatChapterText(s, deviceModel, focalUnit)
  const done = (id: string) => completedChapterIds.includes(id)
  const count = LEARNING_CHAPTERS.filter(c => done(c.id)).length
  const chapters = LEARNING_CHAPTERS.filter(c => filter === '全部' || done(c.id) === (filter === '已学'))
  return <Shell>
    <View className="heading">系统学习<Text className="meta">学习进度 <Text className="count">{count} / {LEARNING_CHAPTERS.length}</Text> 章</Text></View>
    <DeviceBanner />
    <View className="segments">
      {LEARNING_CHAPTERS.map(c => <View key={c.id} className={done(c.id) ? 'complete' : ''} />)}
    </View>
    <Choices variant="status" items={['全部','未学','已学']} value={filter} select={setFilter} />
    {chapters.map(c => <View key={c.id} className="panel lesson" onClick={() => openReader('chapter', c.id)}>
      <View className="row meta">
        <Text className="chapter-no mono">CH.{c.chapterNo}</Text>
        <Text className="grow">{c.badge}</Text>
        {done(c.id) ? <View className="inline success"><Icon name="done" />已学</View> : <Icon name="external" size={18} />}
      </View>
      <View className="title">{format(c.title)}</View>
      <View className="copy">{format(c.summary)}</View>
      <View className="inline meta">
        <Icon name="clock" size={14} />{c.readingMinutes} 分钟
        {c.widget && <View className="inline rec"><Icon name="pointer" size={15} />{c.widget === 'troubleshooting' ? '急救速查' : '互动实验'}</View>}
      </View>
    </View>)}
    {!chapters.length && <View className="panel">{filter === '已学' ? '读完一章后，点「标记已学」就能在这里复习。' : '全部章节已学完，可以去快速示例练一组镜头。'}</View>}
  </Shell>
}
