import { Text, View } from '@tarojs/components'
import { useState } from 'react'
import { TROUBLESHOOTING_ITEMS } from '@shared/data/presets'
import { formatFocalText } from '@shared/data/deviceProfiles'
import Icon, { type IconName } from './Icon'
import { useGuide } from '../state'

const TROUBLE_META: Record<string, { icon: IconName; pill: string }> = {
  flicker: { icon: 'zap', pill: '25p + 1/50s' },
  clipping: { icon: 'sun-warm', pill: '降 ISO + ND' },
  log: { icon: 'sliders-warm', pill: 'Rec.709 还原' },
  bounce: { icon: 'footprints-warm', pill: '屈膝 + 俯仰锁' },
  tele: { icon: 'crosshair-warm', pill: '肘贴身 + 框眼' },
  wind: { icon: 'wind-warm', pill: '背风 + 毛套' },
}

const PARAM_HIGHLIGHT_RE = /(\d+\/\d+s|\b\d{2,3}p\b|\b\d{2}Hz\b|\b(?:20|40|60)mm\b|\b[123]×\b|D-Log 2|D-Log|Rec\.709|Normal|ISO|ND\d*|ActiveTrack\s*\d\.\d|DJI Mic)/g

function HighlightedFix({ text }: { text: string }) {
  return <>
    {text.split(PARAM_HIGHLIGHT_RE).map((part, idx) =>
      idx % 2 === 1
        ? <Text key={idx} className="param-chip mono">{part}</Text>
        : <Text key={idx}>{part}</Text>
    )}
  </>
}

export default function Troubleshooting() {
  const [open, setOpen] = useState('')
  const { deviceModel, focalUnit } = useGuide()
  const format = (s: string) => formatFocalText(deviceModel === 'pocket-4'
    ? s.replace('双摄 ND', '单摄 ND').replace('60mm 中焦', '40mm 裁切').replace('60mm', '40mm') : s, deviceModel, focalUnit)

  return <View className="rescue-section">
    <View className="row rescue-section-head">
      <View className="title inline"><Icon name="alert" size={18} />6 大翻车急救</View>
      <Text className="meta mono">SYMPTOM → FIX</Text>
    </View>
    <View className="rescue-list">
      {TROUBLESHOOTING_ITEMS.map((item, idx) => {
        const meta = TROUBLE_META[item.id] ?? { icon: 'alert' as IconName, pill: '即时处理' }
        const expanded = open === item.id
        return <View key={item.id} className="rescue-card">
          <View className="row rescue-head" onClick={() => setOpen(expanded ? '' : item.id)}>
            <View className="rescue-left">
              <View className="rescue-icon"><Icon name={meta.icon} size={16} /></View>
              <View className="grow">
                <View className="rescue-symptom">
                  <Text className="mono warm rescue-idx">0{idx + 1} </Text>
                  <Text>{format(item.symptom)}</Text>
                </View>
                <Text className="rescue-pill mono warm">{meta.pill}</Text>
              </View>
            </View>
            <Icon name={expanded ? 'up' : 'down'} size={17} />
          </View>
          {expanded && <View className="rescue-body">
            <View className="muted rescue-cause">{format(item.cause)}</View>
            <View className="rescue-fix">
              <Text className="warm bold rescue-fix-tag">秒级处方　</Text>
              <HighlightedFix text={format(item.quickFix)} />
            </View>
            <View className="rescue-path mono tele">{format(item.pocket4pSetting)}</View>
          </View>}
        </View>
      })}
    </View>
  </View>
}
