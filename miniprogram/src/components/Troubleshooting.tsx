import { Text, View } from '@tarojs/components'
import { useState } from 'react'
import { TROUBLESHOOTING_ITEMS } from '@shared/data/presets'
import { formatFocalText } from '@shared/data/deviceProfiles'
import Icon from './Icon'
import { useGuide } from '../state'

export default function Troubleshooting() {
  const [open, setOpen] = useState('')
  const { deviceModel, focalUnit } = useGuide()
  const format = (s: string) => formatFocalText(deviceModel === 'pocket-4'
    ? s.replace('双摄 ND', '单摄 ND').replace('60mm 中焦', '40mm 裁切').replace('60mm', '40mm') : s, deviceModel, focalUnit)
  return <View className="panel">
    <View className="title inline"><Icon name="alert" size={18} />6 大翻车急救</View>
    {TROUBLESHOOTING_ITEMS.map(item => <View key={item.id}>
      <View className="row link" onClick={() => setOpen(open === item.id ? '' : item.id)}>
        <Text>{format(item.symptom)}</Text><Icon name={open === item.id ? 'up' : 'down'} />
      </View>
      {open === item.id && <View className="rescue">
        <View className="copy">原因　{format(item.cause)}</View>
        <View className="copy"><Text className="warm bold">现场处理　</Text>{format(item.quickFix)}</View>
        <View className="path">机内设置　{format(item.pocket4pSetting)}</View>
      </View>}
    </View>)}
  </View>
}
