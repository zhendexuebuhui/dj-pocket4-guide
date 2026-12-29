import { useRouter, useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import { useState } from 'react'
import { calculateFieldExposure, calculateTimelapse, getChecklistForDevice, getPresetsForDevice,
  LIGHTING_OPTIONS, TIMELAPSE_SUBJECT_OPTIONS } from '@shared/data/presets'
import { formatFocalText, formatLensOpticPill, getDeviceProfile, resolveSingleLensForDevice } from '@shared/data/deviceProfiles'
import type { LightingCondition, SingleLens, TimelapseCalculationInput, TimelapseSubject } from '@shared/types/guide'
import Icon from '../../components/Icon'
import Shell from '../../components/Shell'
import { Choices, Parameters, Readings } from '../../components/GuideUI'
import Troubleshooting from '../../components/Troubleshooting'
import { useGuide } from '../../state'

const tabs = ['ND 速算器','延时速算','C1–C4 预设','30秒清单 & 急救']
const lenses: SingleLens[] = ['wide-20mm','wide-40mm','tele-60mm']
const groups = [['preparation','机身准备'],['capture','拍摄设置'],['backup','回放与备份']] as const

function ExposureCalculator() {
  const { deviceModel, focalUnit } = useGuide()
  const dual = getDeviceProfile(deviceModel).hasTelephoto
  const format = (text: string) => formatFocalText(text, deviceModel, focalUnit)
  const optic = (id: SingleLens) => formatLensOpticPill(id, deviceModel, focalUnit)
  const [selection, setLens] = useState<SingleLens>('wide-20mm')
  const [fps, setFps] = useState(24)
  const [lighting, setLighting] = useState<LightingCondition>('bright-day')
  const lens = resolveSingleLensForDevice(selection, deviceModel)
  const r = calculateFieldExposure({ device: deviceModel, lens, fps, lighting })
  const warning = fps === 240 && lens === 'tele-60mm' ? '60mm 的 4K 慢动作最高 200fps。拍 4K/240fps 请切到 20mm。'
    : fps > 60 && lens === 'wide-40mm' ? '慢动作不支持 40mm 裁切。请用 20mm 录制，再在后期裁切。' : ''
  return <>
    <Choices title="拍摄焦段" lensTone={id => id === 'tele-60mm' ? 'tele' : 'wide'} items={dual ? lenses : lenses.slice(0,2)} label={optic} value={lens} select={setLens} />
    <Choices title="帧率 · FPS" items={[24,25,30,60,120,240]} value={fps} select={setFps} columns={3} />
    <Choices title="现场光线" items={LIGHTING_OPTIONS.map(l => l.id)} value={lighting}
      select={setLighting} label={id => LIGHTING_OPTIONS.find(l => l.id === id)!.label} columns={3} />
    <View className="panel vf-corners">
      <View className="row meta mono">180° 快门<Text>{optic(lens).split(' ')[0]}　{fps} FPS</Text></View>
      <View className="result-line"><Text className="result">{r.recommendedNd}</Text><Text>减光 {r.ndStops} 档</Text></View>
      {!!warning && <View className="warm bold inline"><Icon name="alert" />仅作曝光参考。{format(warning)}</View>}
      <Readings entries={[
        ['建议快门', r.targetShutterLabel], ['ISO 参考', r.recommendedIso],
        ['白平衡起点', r.recommendedWb], ['色彩模式', r.colorSuggestion],
      ]} />
      <View className="copy">{format(r.apertureNote)}</View>
      <View className="note">{r.fieldMantra}</View>
    </View>
    <View className="muted">按 ISO 100 和典型光照估算，现场以人脸与高光纹理为准。{dual && 'D-Log 2 仅限广角主摄，自动曝光从 ISO 400 起，亮处可能需再减 2 档。'}24fps 理论快门为 1/48s，实拍可选 1/50s。灯下先试录检查频闪。</View>
  </>
}

function Timelapse() {
  const [subject, setSubject] = useState<TimelapseSubject>('traffic')
  const [outputSec, setSeconds] = useState(8)
  const [outputFps, setFps] = useState<TimelapseCalculationInput['outputFps']>(25)
  const r = calculateTimelapse({ subject, outputSec, outputFps })
  return <>
    <Choices title="拍摄题材" items={TIMELAPSE_SUBJECT_OPTIONS.map(o => o.id)} columns={2} value={subject}
      label={id => TIMELAPSE_SUBJECT_OPTIONS.find(o => o.id === id)!.label} select={setSubject} />
    <Choices title="目标成片时长" items={[5,8,12,15]} value={outputSec} select={setSeconds} label={s => s + 's'} />
    <Choices title="输出帧率" items={[24,25,30] as const} value={outputFps} select={setFps} label={fps => fps + 'fps'} />
    <View className="panel vf-corners">
      <View className="row meta mono">预计拍摄耗时<Text>{outputSec}s · {outputFps} FPS</Text></View>
      <View className="result-line rec"><Text className="result">{r.shootDurationMin.toFixed(1)}</Text> 分钟</View>
      <Readings entries={[
        [subject === 'hyperlapse-walk' ? '等效采样间隔' : '拍摄间隔', r.intervalSec + 's'],
        ['总帧数', r.totalFrames + ' 帧'], ['建议模式', r.recommendedMode], ['推荐快门', r.recommendedShutter],
      ]} />
      <View className="copy">ND 建议　{r.ndAdvice}</View>
      <View className="note">{r.fieldTip}</View>
    </View>
    <View className="muted">总帧数 = 成片秒数 × 输出帧率。拍摄分钟数 = 总帧数 × 间隔秒数 ÷ 60。24fps 按后期时间线计算，机内帧率以当前模式为准。</View>
  </>
}

function Presets() {
  const { deviceModel, focalUnit } = useGuide()
  return <>
    <View className="copy">按现场光线微调 ISO、白平衡与 ND，再把指南中的参数组合存入机身可用的自定义档。</View>
    {getPresetsForDevice(deviceModel, focalUnit).map(p => <View key={p.id} className="panel">
      <View className="inline">
        <Text className="slot mono">{p.slot}</Text>
        <View className="grow"><View className="title">{p.name}</View><View className="meta">{p.tagline}</View></View>
      </View>
      <View className="copy">{p.useCase}</View>
      <Parameters params={p.params} />
      <View className="editing"><View className="inline success bold"><Icon name="scissors" />AI 剪辑</View>{p.aiBenefit}</View>
    </View>)}
  </>
}

function Checklist() {
  const { checkedChecklistIds, toggle, update, deviceModel, focalUnit } = useGuide()
  const checklist = getChecklistForDevice(deviceModel, focalUnit)
  const count = checklist.filter(item => checkedChecklistIds.includes(item.id)).length
  return <>
    <View className="panel">
      <View className="row">
        <Text className="bold">30 秒检查 <Text className="success mono">{count} / {checklist.length}</Text></Text>
        <Button className="control" disabled={!count} onClick={() => update({ checkedChecklistIds: [] })}><Icon name="reset" size={14} />重置清单</Button>
      </View>
      <View className="track"><View style={{ width: (100 * count / checklist.length) + '%' }} /></View>
      {groups.map(([key, title], i) => <View key={key}>
        <View className="legend rec">0{i+1}　{title}</View>
        {checklist.filter(item => item.group === key).map(item => {
          const checked = checkedChecklistIds.includes(item.id)
          return <View className="check" key={item.id} onClick={() => toggle('checkedChecklistIds', item.id)}>
            <View className={checked ? 'box selected' : 'box'}>{checked && <Icon name="check" />}</View>
            <View className="grow">
              <View className={checked ? 'bold success' : 'bold'}>{item.label}</View>
              <View className="muted">{item.detail}</View>
            </View>
          </View>
        })}
      </View>)}
    </View>
    <Troubleshooting />
  </>
}

export default function Tools() {
  const start = Number(useRouter().params.tab)
  const [tab, setTab] = useState(tabs[start] ? start : 0)
  const title = 'Pocket 现场工具 · ' + tabs[tab]
  useShareAppMessage(() => ({ title, path: '/pages/tools/index?tab=' + tab }))
  useShareTimeline(() => ({ title, query: 'tab=' + tab }))
  return <Shell>
    <View className="heading">现场工具</View>
    <Choices variant="tool-tabs" items={[0,1,2,3]} value={tab} select={setTab} label={i => tabs[i]!} />
    <View style={{ display: tab === 0 ? 'block' : 'none' }}><ExposureCalculator /></View>
    <View style={{ display: tab === 1 ? 'block' : 'none' }}><Timelapse /></View>
    {tab === 2 && <Presets />}
    {tab === 3 && <Checklist />}
    <View className="panel about">
      <View className="bold">关于与说明</View>
      <View className="muted">本小程序是独立创作的离线拍摄速查工具，非大疆（DJI）官方出品。参数仅供参考，请以机身实际设置为准。</View>
      <View className="muted">收藏、学习进度与清单仅保存在本机微信本地缓存中，清理缓存后可能丢失。本工具不联网，不收集用户个人信息。</View>
    </View>
  </Shell>
}
