import { Canvas, Text, View } from '@tarojs/components'
import { useEffect, useState } from 'react'
import { formatLensOpticPill, formatLensShort, resolveLensForDevice } from '@shared/data/deviceProfiles'
import type { ChapterWidgetKind, SingleLens } from '@shared/types/guide'
import { Choices } from '../../components/GuideUI'
import { useSurface } from '../../components/useSurface'
import { useGuide } from '../../state'
import Anatomy from './Anatomy'
import { coast, coffee, train } from './scenes'

function Picture({ id, paint }: { id: string; paint: (ctx: CanvasRenderingContext2D) => void }) {
  const surface = useSurface(id, true, 180)
  useEffect(() => {
    if (!surface) return
    surface.ctx.save()
    paint(surface.ctx)
    surface.ctx.restore()
  }, [surface, paint])
  return <View className="monitor scene"><Canvas className="drawing" type="2d" id={id} /></View>
}

function Exposure() {
  const { deviceModel, focalUnit } = useGuide()
  const dual = deviceModel === 'pocket-4p'
  const [shutter, setShutter] = useState(0)
  const [iso, setIso] = useState(0)
  const [nd, setNd] = useState(1)
  const [lens, setLens] = useState(0)
  const tele = dual && lens === 1
  const ev = 4 - [0,4,6][nd]! + [0,3,5][iso]! - Math.log2([1,5,20][shutter]!)
    + (tele ? 2 * Math.log2(2 / 1.8) : 0)
  const advice = ev > .5 ? (iso ? '过亮，先降低 ISO，再检查车窗细节。' : '过亮，换更强的 ND 保留自然拖影。')
    : ev < -.5 ? (shutter ? '偏暗，先把快门放慢到 1/50s。' : '偏暗，先减弱 ND。')
    : '亮度合适，观察车头边缘和远处灯光。'
  const wide = formatLensOpticPill('wide-20mm', deviceModel, focalUnit)
  return <>
    <Picture id="train" paint={ctx => train(ctx,ev,shutter,iso,tele,!dual && !!lens)} />
    <View className="row legend">25P 模拟<Text className="rec">{ev > 0 ? '+' : ''}{ev.toFixed(1)} EV</Text></View>
    <View className="track scale"><View style={{ left: (50 + 24 * Math.max(-2,Math.min(2,ev))) + '%' }} /></View>
    <View className="row meta"><Text>−2 EV</Text><Text>−1</Text><Text>0</Text><Text>+1</Text><Text>+2 EV</Text></View>
    <View className="tags">拖影 · {['自然','轻微','凝固'][shutter]}　虚化 · {tele ? '强' : '弱'}　噪点 · {['低','中','高'][iso]}</View>
    <Choices title="快门" items={[0,1,2]} value={shutter} select={setShutter} label={i => ['1/50s','1/250s','1/1000s'][i]!} />
    <Choices title="ISO" items={[0,1,2]} value={iso} select={setIso} label={i => ['100','800','3200'][i]!} />
    <Choices lensTone={i => dual && i === 1 ? 'tele' : 'wide'} title="镜头" items={[0,1]} value={lens} select={setLens} label={i => i ? formatLensOpticPill('tele-60mm',deviceModel,focalUnit) : wide} />
    <Choices title="减光" items={[0,1,2]} value={nd} select={setNd} label={i => ['无','ND16','ND64'][i]!} />
    <View className="copy">{advice}{shutter > 0 && '高速快门使动作更分明。'}{iso > 0 && '暗部颗粒增多，试着补光。'}</View>
    <View className="muted">固定光线下以 {wide}、1/50s、ISO 100、ND16 为 0 EV。{!dual && '无损裁切仍为 f/2.0，曝光不变。想虚化背景，先靠近主体、拉开人与背景的距离。'}</View>
  </>
}

function Lenses() {
  const { deviceModel, focalUnit } = useGuide()
  const dual = deviceModel === 'pocket-4p'
  const [index, setIndex] = useState(0)
  const [mode, setMode] = useState(0)
  const zooms = [1,2,dual ? 3 : 4]
  const zoom = zooms[index]!
  const focal = (z: number) => focalUnit === 'zoom' ? z + '×' : z*20 + 'mm'
  const cues = ['拍下海岸与人物，交代走向灯塔的路线。','用主摄中心区域无损裁切，去掉边缘路人。光圈不变。',
    dual ? '单击 Zoom 切到独立中焦，等对焦稳定后拍表情。' : '双击 Zoom 查看远处细节。数码放大会损失细节，试着走近后用无损档。']
  return <>
    <Picture id="coast" paint={ctx => coast(ctx,zoom,!!mode)} />
    <View className="row legend">
      <Text>{focal(zoom)}　{zoom === 3 ? 'f/1.8' : 'f/2.0'}</Text>
      <Text className="meta">背景虚化 · {zoom === 3 ? '较强' : '较弱'}</Text>
    </View>
    <Choices lensTone={i => zooms[i] === 3 ? 'tele' : 'wide'} items={[0,1,2]} value={index} select={setIndex}
      label={i => focal(zooms[i]!) + ' ' + ['广角主摄','无损裁切',dual ? '光学中焦' : '数码变焦'][i]} />
    <Choices items={[0,1]} value={mode} select={setMode} label={i => i ? '后退保持人像大小' : '固定机位'} />
    <View className="copy">{cues[index]}</View>
    <View className="rec">{mode ? '切到 ' + focal(zooms[2]!) + '。保持人物大小不变，后退让灯塔相对变大，这就是透视压缩。'
      : '看右下角取景框。机位不动时，人物与灯塔同步放大，透视关系保持不变。'}</View>
  </>
}

const storyboard: [string, SingleLens, string, string][] = [
  ['建置远景','wide-20mm','站在街对面，等人物从左侧走到咖啡店门口。','用招牌和入口交代地点，作为自动粗剪的开场。'],
  ['动作中景','wide-40mm','同时留下菜单、点单的手和人物半身。','在手指点向菜单时切走，跳过等待时间。'],
  ['细节特写','tele-60mm','稳住双手，点按杯口对焦，拍咖啡落入杯中。','液面上升的动作可以遮住对白跳切。'],
  ['POV 第一视角','wide-20mm','从顾客视线出发，手从下方入画接杯。','手指触杯的一帧适合作节拍点。'],
  ['过肩互动','tele-60mm','留一点顾客的肩膀作前景，锁住店员的脸，等一个微笑。','用表情回应对白，衔接不同时间的录音。'],
  ['高低反差视角','wide-20mm','降到鞋面高度，贴地拍脚步带着咖啡离开。','人物出画后切到下一场，用视角变化分段。'],
]

function Storyboard() {
  const { deviceModel, focalUnit } = useGuide()
  const [index, setIndex] = useState(0)
  const [, lens, cue, edit] = storyboard[index]!
  return <>
    <Picture id="coffee" paint={ctx => coffee(ctx, index)} />
    <Choices items={storyboard.map((_, i) => i)} columns={2} value={index} select={setIndex}
      label={i => '0' + (i+1) + ' ' + storyboard[i]![0]} />
    <View className="copy"><Text className={resolveLensForDevice(lens,deviceModel) === 'tele-60mm' ? 'tele' : 'wide'}>
      {formatLensShort(lens,deviceModel,focalUnit)}　</Text>{cue}</View>
    <View className="handles"><Text>留白 2s</Text><Text className="selected">动作 4s</Text><Text>留白 2s</Text></View>
    <View className="copy"><Text className="success bold">AI 剪辑　</Text>{edit}</View>
    {deviceModel === 'pocket-4' && <View className="muted">Pocket 4 的 03、05 镜用 {focalUnit === 'zoom' ? '2×' : '40mm'} 无损裁切，走近一些，让杯口或表情填满画面。</View>}
  </>
}

const labs = {
  anatomy: ['点选编号，熟悉机身', Anatomy],
  'exposure-triangle': ['曝光实验室', Exposure],
  'dual-lens-compare': ['三个焦段，两种站位', Lenses],
  'six-shot-coverage': ['黄金 6 镜分镜板', Storyboard],
} as const

export default function Labs({ kind }: { kind: Exclude<ChapterWidgetKind, 'troubleshooting'> }) {
  const [title, Widget] = labs[kind]
  return <View className="panel lab">
    <View className="title"><Text className="rec">LAB　</Text>{title}</View>
    <Widget />
  </View>
}
