import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { Button, Text, View } from '@tarojs/components'
import { useEffect, useRef, type PropsWithChildren } from 'react'
import { useGuide } from '../state'
import Icon from './Icon'
import { themes, themeStyle } from '../theme'

export default function Shell({ children, detail = false }: PropsWithChildren<{ detail?: boolean }>) {
  const { deviceModel, focalUnit, theme, update } = useGuide()
  const visible = useRef(false)
  const day = theme === 'daylight'
  const colors = themes[theme]

  function applyTheme() {
    Taro.setNavigationBarColor({
      backgroundColor: colors['bg-canvas'], frontColor: day ? '#000000' : '#ffffff',
    }).catch(() => {})
    Taro.setBackgroundColor({ backgroundColor: colors['bg-canvas'] }).catch(() => {})
    if (detail) return
    Taro.setTabBarStyle({
      color: colors['text-secondary'], selectedColor: colors['rec-label'],
      backgroundColor: colors['bg-surface'], borderStyle: day ? 'white' : 'black',
    }).catch(() => {})
    const icons = ['cards', 'learn', 'tools']
    icons.forEach((name, index) => {
      const icon = 'icons/' + name + (day ? '-day' : '')
      Taro.setTabBarItem({ index, iconPath: icon + '.png', selectedIconPath: icon + '-on.png' }).catch(() => {})
    })
  }

  useDidShow(() => { visible.current = true; applyTheme() })
  useDidHide(() => { visible.current = false })
  useEffect(() => {
    if (visible.current) applyTheme()
  }, [theme])

  return <View className="screen" style={themeStyle(theme)}>
    <View className="toolbar">
      <View className="brand mono"><View className="rec-dot" /><Text>POCKET</Text></View>
      <View className="switch">
        {(['pocket-4', 'pocket-4p'] as const).map(model =>
          <Button key={model} className={'control ' + (deviceModel === model ? 'selected' : '')}
            onClick={() => update({ deviceModel: model })}>{model === 'pocket-4' ? '4' : '4P'}</Button>)}
      </View>
      <View className="switch">
        {(['zoom', 'mm'] as const).map(unit =>
          <Button key={unit} className={'control ' + (focalUnit === unit ? 'selected' : '')}
            onClick={() => update({ focalUnit: unit })}>{unit === 'zoom' ? '倍' : 'mm'}</Button>)}
      </View>
      <Button className="control theme" onClick={() => update({ theme: day ? 'dark' : 'daylight' })}>
        <Icon name={day ? 'moon' : 'sun'} size={18} />{day ? '暗夜' : '强光'}
      </Button>
    </View>
    <View className="content">{children}</View>
  </View>
}
