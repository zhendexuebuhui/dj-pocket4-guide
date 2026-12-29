import { Text, View } from '@tarojs/components'
import { useState } from 'react'
import { getDeviceProfile } from '@shared/data/deviceProfiles'
import { useGuide } from '../../state'

export default function Anatomy() {
  const { deviceModel, focalUnit } = useGuide()
  const profile = getDeviceProfile(deviceModel)
  const dual = profile.hasTelephoto
  const focal = (zoom: number) => focalUnit === 'zoom' ? zoom + '×' : zoom * 20 + 'mm'
  const zoomKeys = profile.zoomKeyDefault.replace(/(\d+)×/g, (_, n) => focal(Number(n)))
  const parts: [string, number, string][] = [
    ['广角主摄', 27, focal(1) + ' f/2.0 · 1 英寸' + (dual ? ' LOFIC' : '') + '。先用全景交代地点，拍 4K/240fps 也选它。'],
    dual ? ['光学中焦',67, focal(3) + ' f/1.8 · 1/1.28 英寸。拉开人物和背景的距离，点按眼睛确认合焦。']
      : ['无损裁切',67, focal(2) + ' 取自主摄中心，仍为 f/2.0。逆光时可用 14 档 D-Log 保留明暗细节。'],
    ['三轴云台',102,'补偿水平、俯仰和横滚。握住手柄，避开活动臂，关机后等云台锁定再收纳。'],
    ['旋转屏',156,'转动 2 英寸触摸屏确认横竖构图。框选人物启动 ' + profile.activeTrackName + '，等跟踪框稳定后再走。'],
    ['Zoom 键',214,'普通录像下，' + zoomKeys + '。长按平滑推近，到目标景别松手。'],
    ['自定义 C',214,'长按拉远。下滑核对单击切摇杆模式、双击回中、三击锁云台的映射，再按本机设置试一遍。'],
    ['5D 摇杆',254,'轻推微调云台方向，松开停住。先确认摇杆当前控制构图还是变焦。'],
    ['手柄存储',302,'内置 ' + profile.storageGb + ' GB，microSD 最高 1TB。检查剩余时长，握机时留出收音孔。'],
  ]
  const [index, setIndex] = useState(0)
  const [name,,detail] = parts[index]!
  return <>
    <View className="body-map">
      <View className="grip">
        <View className="keys"><Text>Z</Text><Text>C</Text></View>
        <View className="stick" /><View className="record" />
      </View>
      <View className="arm" />
      <View className="optics">
        <View className="glass" />
        {dual && <View className="glass second" />}
      </View>
      <View className="display"><View className="focus" /></View>
      {parts.map(([part, y], i) => <View key={part} style={{ top: y - 22 + 'px' }}
        className={'hotspot ' + (i%2 ? 'right' : 'left') + (i === index ? ' chosen' : '')}
        onClick={() => setIndex(i)}>
        <Text className="num">{i+1}</Text><Text>{part}</Text><View className="leader" />
      </View>)}
    </View>
    <View className="legend rec">0{index+1}　{name}</View>
    <View>{detail}</View>
  </>
}
