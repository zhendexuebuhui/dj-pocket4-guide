import type { DeviceModel, FocalUnit, LensChoice, ShotParams, SingleLens } from '../types/guide'

export interface DeviceProfile {
  id: DeviceModel
  shortName: string
  fullName: string
  mmBadge: string
  zoomBadge: string
  hasTelephoto: boolean
  storageGb: number
  dynamicRangeStops: number
  logProfile: 'D-Log' | 'D-Log 2'
  activeTrackName: 'ActiveTrack 7.0' | 'ActiveTrack 8.0'
  zoomKeyDefault: string
  maxSlowMoNote: string
  filterTypeLabel: string
}

export const DEVICE_PROFILES: Record<DeviceModel, DeviceProfile> = {
  'pocket-4p': {
    id: 'pocket-4p',
    shortName: 'POCKET 4P',
    fullName: 'Osmo Pocket 4P 双摄版',
    mmBadge: '20/60mm DUAL',
    zoomBadge: '1×/3× DUAL',
    hasTelephoto: true,
    storageGb: 103,
    dynamicRangeStops: 17,
    logProfile: 'D-Log 2',
    activeTrackName: 'ActiveTrack 8.0',
    zoomKeyDefault: '单击 1×↔3×，双击 6×，长按停 2×',
    maxSlowMoNote: '广角 4K/240fps · 中焦 4K/200fps',
    filterTypeLabel: '双摄磁吸 ND',
  },
  'pocket-4': {
    id: 'pocket-4',
    shortName: 'POCKET 4',
    fullName: 'Osmo Pocket 4 标准版',
    mmBadge: '20mm 1" SINGLE',
    zoomBadge: '1×–4× SINGLE',
    hasTelephoto: false,
    storageGb: 107,
    dynamicRangeStops: 14,
    logProfile: 'D-Log',
    activeTrackName: 'ActiveTrack 7.0',
    zoomKeyDefault: '单击 1×↔2× 无损，双击 4×',
    maxSlowMoNote: '广角 4K/240fps',
    filterTypeLabel: '单摄磁吸 ND',
  },
}

export function getDeviceProfile(device: DeviceModel): DeviceProfile {
  return DEVICE_PROFILES[device]
}

export function resolveLensForDevice(lens: LensChoice, device: DeviceModel): LensChoice {
  if (device === 'pocket-4' && lens === 'tele-60mm') return 'wide-40mm'
  return lens
}

export function resolveSingleLensForDevice(lens: SingleLens, device: DeviceModel): SingleLens {
  if (device === 'pocket-4' && lens === 'tele-60mm') return 'wide-40mm'
  return lens
}

export function formatLensShort(
  lens: LensChoice,
  device: DeviceModel,
  unit: FocalUnit,
): string {
  const effective = resolveLensForDevice(lens, device)
  if (unit === 'zoom') {
    switch (effective) {
      case 'wide-20mm':
        return '1× 广角'
      case 'wide-40mm':
        return '2× 无损'
      case 'tele-60mm':
        return '3× 中焦'
      case 'dual-20-60':
        return device === 'pocket-4p' ? '1×→3×/4×' : '1×→4×'
    }
  }
  switch (effective) {
    case 'wide-20mm':
      return '20mm 广角'
    case 'wide-40mm':
      return '40mm 2×'
    case 'tele-60mm':
      return '60mm 中焦'
    case 'dual-20-60':
      return device === 'pocket-4p' ? '20→60mm' : '20→80mm'
  }
}

export function formatLensOpticPill(
  lens: LensChoice,
  device: DeviceModel,
  unit: FocalUnit,
): string {
  const effective = resolveLensForDevice(lens, device)
  if (unit === 'zoom') {
    switch (effective) {
      case 'wide-20mm':
        return '1× f/2.0'
      case 'wide-40mm':
        return '2× f/2.0'
      case 'tele-60mm':
        return '3× f/1.8'
      case 'dual-20-60':
        return device === 'pocket-4p' ? '1×→3×/4×' : '1×→4×'
    }
  }
  switch (effective) {
    case 'wide-20mm':
      return '20mm f/2.0'
    case 'wide-40mm':
      return '40mm 2×'
    case 'tele-60mm':
      return '60mm f/1.8'
    case 'dual-20-60':
      return device === 'pocket-4p' ? '20↔60mm' : '20↔80mm'
  }
}

export function formatLensFull(
  lens: LensChoice,
  device: DeviceModel,
  unit: FocalUnit,
): string {
  const effective = resolveLensForDevice(lens, device)
  if (unit === 'zoom') {
    switch (effective) {
      case 'wide-20mm':
        return '广角 1× (f/2.0)'
      case 'wide-40mm':
        return '无损裁切 2× (f/2.0)'
      case 'tele-60mm':
        return '光学中焦 3× (f/1.8)'
      case 'dual-20-60':
        return device === 'pocket-4p' ? '1× 广角 → 3× 光学 / 4× 变焦' : '1× 广角 → 2× 无损 → 4× 变焦'
    }
  }
  switch (effective) {
    case 'wide-20mm':
      return '广角 20mm f/2.0'
    case 'wide-40mm':
      return '广角裁切 40mm (2×) f/2.0'
    case 'tele-60mm':
      return '光学中焦 60mm (3×) f/1.8'
    case 'dual-20-60':
      return device === 'pocket-4p' ? '广角 20mm → 中焦 60mm (可至 4×)' : '广角 20mm → 40mm (2×) → 80mm (4×)'
  }
}

/**
 * Translates focal-length copy cleanly when user switches to zoom multiplier mode
 * or Pocket 4 single-lens mode, keeping step instructions and titles intuitive.
 */
export function formatFocalText(
  text: string,
  device: DeviceModel,
  unit: FocalUnit,
): string {
  let out = text
  if (device === 'pocket-4') {
    out = out
      .replace(/ActiveTrack 8\.0/g, 'ActiveTrack 7.0')
      .replace(/D-Log 2/g, 'D-Log')
      .replace(/20\s*[→↔]\s*60mm/g, unit === 'zoom' ? '1×→4×' : '20→80mm')
  }
  if (unit === 'zoom') {
    out = out
      .replace(/20\s*[→↔]\s*60mm/g, device === 'pocket-4p' ? '1×→3×/4×' : '1×→4×')
      .replace(/20\s*[→↔]\s*80mm/g, '1×→4×')
      .replace(/20mm/g, '1×')
      .replace(/40mm/g, '2×')
      .replace(/60mm/g, device === 'pocket-4p' ? '3×' : '2×')
  } else if (device === 'pocket-4') {
    out = out.replace(/60mm/g, '40mm(2×)')
  }
  return out
}

export interface AdaptedShotParams extends ShotParams {
  activeTrackLabel: string
  adaptationNote?: string
}

export function adaptShotParamsForDevice(
  params: ShotParams,
  device: DeviceModel,
  unit: FocalUnit,
): AdaptedShotParams {
  const profile = DEVICE_PROFILES[device]
  const effectiveLens = resolveLensForDevice(params.lens, device)
  const colorProfile =
    device === 'pocket-4' && params.colorProfile === 'D-Log 2'
      ? 'D-Log'
      : params.colorProfile

  let adaptationNote: string | undefined
  if (device === 'pocket-4' && params.lens === 'tele-60mm') {
    adaptationNote =
      unit === 'zoom'
        ? 'Pocket 4 为单摄：已自动切换为 2× 无损变焦（f/2.0），向前走近 1–1.5 步即可拍出相近景别。'
        : 'Pocket 4 无 60mm 副摄：已自动切换为 40mm 2× 无损裁切（f/2.0），向前走近 1–1.5 步即可拍出相近景别。'
  } else if (device === 'pocket-4' && params.lens === 'dual-20-60') {
    adaptationNote =
      unit === 'zoom'
        ? 'Pocket 4 单摄连续变焦：退后同时按 Zoom 键从 1× 平滑推至 2× 再到 4×，保持人脸大小不变。'
        : 'Pocket 4 单摄连续变焦：退后同时从 20mm (1×) 平滑变焦至 40mm (2×) 再到 80mm (4×)，保持人脸大小不变。'
  }

  return {
    ...params,
    lens: effectiveLens,
    lensLabel: formatLensFull(effectiveLens, device, unit),
    colorProfile,
    activeTrackLabel: profile.activeTrackName,
    adaptationNote,
  }
}
