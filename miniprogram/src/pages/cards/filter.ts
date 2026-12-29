import { getCategoryLabel, isPortraitCategory } from '@shared/data/categories'
import { adaptShotParamsForDevice, formatFocalText, formatLensShort, getDeviceProfile, resolveLensForDevice } from '@shared/data/deviceProfiles'
import { SHOT_CARDS } from '@shared/data/shotCards'
import type { DeviceModel } from '@shared/types/guide'

export type LensFilter = 'all' | 'wide' | 'long'
const normalize = (s: string) => s.toLowerCase().replace(/[×倍]/g, 'x').replace(/(\d)\s+(mm|x)/g, '$1$2')
const index = SHOT_CARDS.map(card => {
  const { params, title, summary, tags, aiRole, categoryId } = card
  const source = [title, summary, ...tags, aiRole, getCategoryLabel(categoryId), params.gimbalLabel,
    params.gimbalMode, params.lensLabel, params.colorProfile, params.shutterLabel, params.fps + 'fps'].join(' ')
  const aliases = (['pocket-4', 'pocket-4p'] as const).flatMap(device => {
    const profile = getDeviceProfile(device)
    return (['zoom', 'mm'] as const).flatMap(unit => {
      const p = adaptShotParamsForDevice(params, device, unit)
      return [profile.fullName, profile.shortName.replace(' ', ''), formatFocalText(source, device, unit),
        formatLensShort(p.lens, device, unit), p.lensLabel, p.activeTrack ? profile.activeTrackName : '']
    })
  })
  return normalize([source, ...aliases].join(' '))
})

export function filterCards(query: string, category: string, people: string, lens: LensFilter,
  device: DeviceModel, favorites?: readonly string[]) {
  const terms = normalize(query.trim()).split(/\s+/)
  return SHOT_CARDS.filter(({ categoryId, params, id }, i) => {
    if (favorites && !favorites.includes(id)) return false
    if (category === 'portrait') {
      if (!isPortraitCategory(categoryId) || (people !== 'all' && people !== categoryId)) return false
    } else if (category !== 'all' && categoryId !== category) return false
    const optic = resolveLensForDevice(params.lens, device)
    if (lens !== 'all' && optic !== 'dual-20-60') {
      const long = device === 'pocket-4' ? optic !== 'wide-20mm' : optic === 'tele-60mm'
      if ((lens === 'long') !== long) return false
    }
    return terms.every(term => index[i]!.includes(term))
  })
}
