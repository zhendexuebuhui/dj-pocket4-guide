import { Image } from '@tarojs/components'
import { useGuide } from '../state'

type IconName = 'sun' | 'moon' | 'search' | 'empty' | 'star' | 'favorite' | 'saved' | 'warning' | 'alert'
  | 'scissors' | 'settings' | 'play' | 'pause' | 'check' | 'done' | 'reset' | 'left' | 'right'
  | 'up' | 'down' | 'external' | 'arrow' | 'clock' | 'pointer' | 'book' | 'board'

export default function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const { theme } = useGuide()
  return <Image className="icon" mode="aspectFit" ariaHidden
    style={{ width: size + 'px', height: size + 'px' }}
    src={'/icons/' + name + (theme === 'daylight' ? '-day' : '') + '.png'} />
}

