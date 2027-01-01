import { Image } from '@tarojs/components'
import { useGuide } from '../state'

export type IconName = 'sun' | 'moon' | 'search' | 'search-rec' | 'close' | 'empty'
  | 'aperture' | 'aperture-wide' | 'aperture-tele'
  | 'star' | 'favorite' | 'saved' | 'warning' | 'alert'
  | 'scissors' | 'settings' | 'play' | 'pause' | 'check' | 'done' | 'reset' | 'left' | 'right'
  | 'up' | 'down' | 'external' | 'arrow' | 'clock' | 'pointer' | 'pointer-wide' | 'book' | 'board'
  | 'traffic' | 'traffic-on' | 'clouds' | 'clouds-on' | 'sunset' | 'sunset-on' | 'walk' | 'walk-on'
  | 'zap' | 'sun-warm' | 'sliders-warm' | 'footprints-warm' | 'crosshair-warm' | 'wind-warm'

export default function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const { theme } = useGuide()
  return <Image className="icon" mode="aspectFit" ariaHidden
    style={{ width: size + 'px', height: size + 'px' }}
    src={'/icons/' + name + (theme === 'daylight' ? '-day' : '') + '.png'} />
}

