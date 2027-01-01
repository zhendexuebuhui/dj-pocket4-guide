import Taro from '@tarojs/taro'
import { Image, Text, View } from '@tarojs/components'
import { useEffect, useState } from 'react'
import type { ThemeMode } from '@shared/types/guide'
import { themeStyle } from '../theme'
import './index.scss'

const TABS = [
  { pagePath: 'pages/cards/index', key: 'cards', label: '快速示例' },
  { pagePath: 'pages/learn/index', key: 'learn', label: '系统学习' },
  { pagePath: 'pages/tools/index', key: 'tools', label: '现场工具' },
] as const

const STORAGE_KEY = 'pocket.guide.v1'

function readStoredTheme(): ThemeMode {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY)
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return parsed?.theme === 'daylight' ? 'daylight' : 'dark'
  } catch {
    return 'dark'
  }
}

function readCurrentIndex(): number {
  try {
    const pages = Taro.getCurrentPages()
    const route = pages[pages.length - 1]?.route ?? ''
    const idx = TABS.findIndex(t => route.endsWith(t.pagePath))
    return idx >= 0 ? idx : 0
  } catch {
    return 0
  }
}

export default function CustomTabBar() {
  const [selected, setSelected] = useState<number>(readCurrentIndex)
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme)

  useEffect(() => {
    const sync = (payload?: { theme?: ThemeMode; route?: string }) => {
      if (payload?.theme) setTheme(payload.theme)
      else setTheme(readStoredTheme())
      if (payload?.route) {
        const idx = TABS.findIndex(t => payload.route!.endsWith(t.pagePath))
        if (idx >= 0) setSelected(idx)
      } else {
        setSelected(readCurrentIndex())
      }
    }
    sync()
    Taro.eventCenter.on('guide:tabbar', sync)
    return () => {
      Taro.eventCenter.off('guide:tabbar', sync)
    }
  }, [])

  const day = theme === 'daylight'

  function handleSwitch(index: number, pagePath: string) {
    setSelected(index)
    Taro.switchTab({ url: '/' + pagePath })
  }

  return (
    <View className={'island-wrap' + (day ? ' day' : '')} style={themeStyle(theme)}>
      <View className="island-nav">
        {TABS.map((tab, index) => {
          const active = selected === index
          const iconSrc = active
            ? `/icons/${tab.key}-ink.png`
            : `/icons/${tab.key}${day ? '-day' : ''}.png`
          return (
            <View
              key={tab.pagePath}
              className={'island-item' + (active ? ' active' : '')}
              onClick={() => handleSwitch(index, tab.pagePath)}
            >
              <Image className="island-icon" src={iconSrc} mode="aspectFit" />
              <Text className="island-label">{tab.label}</Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}
