import { Button, Text, View } from '@tarojs/components'
import { getDeviceProfile } from '@shared/data/deviceProfiles'
import type { ShotParams } from '@shared/types/guide'
import Icon from './Icon'
import { useGuide } from '../state'

export function DeviceBanner() {
  const { deviceModel } = useGuide()
  const p = getDeviceProfile(deviceModel)
  return <View className="banner">
    当前机型：<Text className="bold">{p.fullName}</Text> · {p.dynamicRangeStops}档 {p.logProfile} · {p.storageGb}GB
  </View>
}

export function Choices<T extends string | number>({ title, items, value, select, columns, variant = 'option', lensTone, label = String }: {
  title?: string
  items: readonly T[]
  value: T
  select: (item: T) => void
  columns?: number
  variant?: 'option' | 'lens-filter' | 'status' | 'tool-tabs' | 'people'
  lensTone?: (item: T) => 'wide' | 'tele'
  label?: (item: T) => string
}) {
  const numeric = variant === 'option' && typeof items[0] === 'number'
  return <View className={'choice-group ' + variant}>
    {title && <View className="legend">{title}</View>}
    <View className="grid" style={{ gridTemplateColumns: 'repeat(' + (columns ?? items.length) + ', minmax(0,1fr))' }}>
      {items.map(item => <Button key={item} className={'control choice' + (lensTone ? ' mono ' + lensTone(item) : numeric ? ' mono' : '') + (value === item ? ' selected' : '')}
        onClick={() => select(item)}>{label(item)}</Button>)}
    </View>
  </View>
}

export function Readings({ entries, lensTone }: { entries: [string, string][]; lensTone?: 'wide' | 'tele' }) {
  return <View className="readings">
    {entries.map(([label, value], i) => <View className={i === 0 && entries.length % 2 ? 'span ' + (lensTone ?? '') : ''} key={label}>
      <View className="meta">{label}</View><View className="bold mono">{value}</View>
    </View>)}
  </View>
}

export function Parameters({ params: p }: { params: ShotParams }) {
  const { deviceModel } = useGuide()
  const speed = p.gimbalLabel.endsWith(p.followSpeed) ? p.gimbalLabel : p.gimbalLabel + ' · ' + p.followSpeed
  return <Readings lensTone={p.lens === 'tele-60mm' ? 'tele' : 'wide'} entries={[
    ['镜头光圈', p.lensLabel], ['云台与跟拍速度', speed],
    ['分辨率与帧率', p.resolution + ' / ' + p.fps + 'fps'], ['快门', p.shutterLabel],
    ['ISO', p.isoLabel], ['白平衡', p.wbLabel], ['色彩模式', p.colorProfile],
    ['ND 滤镜', p.ndLabel], [getDeviceProfile(deviceModel).activeTrackName, p.activeTrack ? '开启' : '关闭'],
  ]} />
}

export function LinkRow({ title, onClick }: { title: string; onClick: () => void }) {
  return <View className="row link" onClick={onClick}><Text>{title}</Text><Icon name="external" /></View>
}
