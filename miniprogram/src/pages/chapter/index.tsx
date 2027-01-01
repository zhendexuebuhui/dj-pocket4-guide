import Taro, { useRouter, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import { formatChapterText, getChapterSection, LEARNING_CHAPTERS } from '@shared/data/chapters'
import { SHOT_CARDS } from '@shared/data/shotCards'
import type { ChapterSection } from '@shared/types/guide'
import Icon from '../../components/Icon'
import Shell from '../../components/Shell'
import { LinkRow } from '../../components/GuideUI'
import Troubleshooting from '../../components/Troubleshooting'
import { openReader, readerPath } from '../../routes'
import { useGuide } from '../../state'
import Labs from './Labs'

function Reading({ section, number }: { section: ChapterSection; number: number }) {
  const { deviceModel, focalUnit } = useGuide()
  const s = getChapterSection(section, deviceModel, focalUnit)
  const table = s.comparison
  return <View className="reading">
    <View className="title"><Text className="rec mono">0{number}　</Text>{s.title}</View>
    <View className="reading-body">
      <View className="sec-block principle-bar">
        <View className="sec-label muted">通用影视原理</View>
        <View className="sec-copy">{s.universalPrinciple}</View>
      </View>
      <View className="sec-block practice-bar">
        <View className="sec-label rec">{deviceModel === 'pocket-4p' ? 'Pocket 4P 双摄' : 'Pocket 4 单摄'}实操</View>
        {s.menuPath && <View className="menu-pill mono tele">{s.menuPath}</View>}
        <View className="sec-copy">{s.pocket4pPractice}</View>
      </View>
      {table && <View className="comparison">
        <View className="compare-row compare-head bold"><View>对照</View>{table.headings.map(h => <View key={h}>{h}</View>)}</View>
        {table.rows.map(r => <View className="compare-row" key={r.label}>
          <View className="bold">{r.label}</View><View className="muted">{r.left}</View><View className="muted">{r.right}</View>
        </View>)}
      </View>}
      <View className="callout editing">
        <View className="sec-label success inline"><Icon name="scissors" size={14} />剪辑怎么接</View>
        <View className="sec-copy">{s.aiEditTakeaway}</View>
      </View>
      {s.keyPoints && <View className="tags">{s.keyPoints.map(p => <Text className="kp-chip" key={p}>{p}</Text>)}</View>}
    </View>
  </View>
}

const directory = () => Taro.switchTab({ url: '/pages/learn/index' })

export default function Chapter() {
  const { id } = useRouter().params
  const { deviceModel, focalUnit, completedChapterIds, toggle } = useGuide()
  const format = (s: string) => formatChapterText(s, deviceModel, focalUnit)
  const i = LEARNING_CHAPTERS.findIndex(c => c.id === id)
  const chapter = LEARNING_CHAPTERS[i]
  const title = chapter ? '第 ' + chapter.chapterNo + ' 章 · ' + format(chapter.title) : 'Pocket 系统学习'
  useShareAppMessage(() => ({ title, path: chapter ? readerPath('chapter', chapter.id) : '/pages/learn/index' }))
  useShareTimeline(() => ({ title, query: chapter ? 'id=' + encodeURIComponent(chapter.id) : '' }))
  if (!chapter) return <Shell detail><LinkRow title="未找到章节，返回目录" onClick={directory} /></Shell>
  const done = completedChapterIds.includes(chapter.id)
  const mark = () => toggle('completedChapterIds', chapter.id)
  const related = SHOT_CARDS.filter(c => chapter.relatedCardIds?.includes(c.id))
  const prev = LEARNING_CHAPTERS[i - 1], next = LEARNING_CHAPTERS[i + 1]
  return <Shell detail>
    <View className="row meta chapter-actions">
      <Text className="rec mono bold">CH.{chapter.chapterNo}</Text>
      <Text className="meta-dot">·</Text>
      <Text className="grow">{chapter.badge}</Text>
      <Button className={'control ' + (done ? 'completed' : 'selected')} onClick={mark}>
        <Icon name={done ? 'done' : 'check'} />{done ? '已学' : '标记已学'}
      </Button>
    </View>
    <View className="heading">{format(chapter.title)}</View>
    <View className="chapter-subtitle">{format(chapter.subtitle)}</View>
    {chapter.widget && chapter.widget !== 'troubleshooting' && <Labs kind={chapter.widget} />}
    {chapter.sections.map((s, j) => <Reading key={s.id} section={s} number={j + 1} />)}
    {chapter.widget === 'troubleshooting' && <>
      <Troubleshooting />
      <Button className="control selected open-tools-btn" onClick={() => Taro.switchTab({ url: '/pages/tools/index' })}>
        打开现场工具<Icon name="arrow" />
      </Button>
    </>}
    {!!related.length && <View className="related-section">
      <View className="title inline"><Icon name="board" size={17} />跟着示例练一遍</View>
      <View className="link-list">
        {related.map(c => <LinkRow key={c.id} title={format(c.title)} onClick={() => openReader('detail', c.id)} />)}
      </View>
    </View>}
    <View className="row chapter-nav">
      <Button className="control choice" disabled={!prev} onClick={() => prev && openReader('chapter', prev.id, '', true)}><Icon name="left" />上一章</Button>
      <Button className="control" onClick={directory}>目录</Button>
      <Button className="control choice" disabled={!next} onClick={() => next && openReader('chapter', next.id, '', true)}>下一章<Icon name="right" /></Button>
    </View>
    <Button className={'control finish ' + (done ? 'completed' : 'selected')} onClick={mark}>{done ? '取消已学' : '标记本章已学'}</Button>
  </Shell>
}
