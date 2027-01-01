import type {
  CameraPreset, ChecklistItem, LightingCondition, NdCalculationInput, NdCalculationResult,
  DeviceModel, FocalUnit, ShotParams, TimelapseCalculationInput, TimelapseCalculationResult,
  TimelapseSubject, TroubleshootingItem,
} from '../types/guide'
import { adaptShotParamsForDevice, formatFocalText, getDeviceProfile, resolveSingleLensForDevice } from './deviceProfiles'

const narrative: ShotParams = {
  lens: 'wide-20mm', lensLabel: '20mm f/2.0 广角', resolution: '4K',
  fps: 24, shutterSeconds: 1 / 50, shutterLabel: '1/50s',
  iso: 100, isoLabel: '100 起', whiteBalanceK: 5600, wbLabel: '5600K',
  colorProfile: 'D-Log 2', gimbalMode: 'follow', gimbalLabel: '跟随',
  followSpeed: '慢', activeTrack: false, ndLabel: '白天 ND64 起', ndStops: 6,
}

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'c1', slot: 'C1', name: '电影叙事档', tagline: '原速对白 · 环境建置',
    useCase: '窗边逆光开场。先看白窗帘的纹理，再给脸补一点光。', params: narrative,
    aiBenefit: '先还原 D-Log 2，按对白断句粗剪，保留转头和停顿的原速节奏。',
  },
  {
    id: 'c2', slot: 'C2', name: '万能 B-Roll 升格档', tagline: '慢放 2.5 倍 · 24p 时间线',
    useCase: '白天拍衣角、蒸汽或出站人流。每个动作完整拍两遍。',
    params: {
      ...narrative, fps: 60, shutterSeconds: 1 / 120, shutterLabel: '1/120s',
      gimbalMode: 'tilt-locked', gimbalLabel: '俯仰锁定', ndLabel: '白天 ND32 起', ndStops: 5,
    },
    aiBenefit: '24p 工程按 40% 速度播放，慢镜可覆盖口播跳切，无需生成中间帧。',
  },
  {
    id: 'c3', slot: 'C3', name: '60mm 电影人像特写档', tagline: '3× 光学 · 眼神与反应',
    useCase: '让人物离开背景，双肘贴身，框选眼睛所在的人脸后等追踪框稳定。',
    params: {
      ...narrative, lens: 'tele-60mm', lensLabel: '60mm f/1.8 中焦', colorProfile: 'Normal',
      fps: 60, shutterSeconds: 1 / 120, shutterLabel: '1/120s', activeTrack: true,
      ndLabel: '白天 ND32 起', ndStops: 5,
    },
    aiBenefit: '用清晰的表情做反应镜头。搭配广角时两边都选 Normal，方便自动匹配肤色。',
  },
  {
    id: 'c4', slot: 'C4', name: '城市暗光直出夜景档', tagline: '霓虹街头 · 即拍即剪',
    useCase: '让招牌侧光照亮脸。先用普通录像，太暗再试低光模式并复查可调参数。',
    params: {
      ...narrative, fps: 30, shutterSeconds: 1 / 60, shutterLabel: '1/60s',
      iso: 'auto', isoLabel: '自动 100–3200', whiteBalanceK: 4000, wbLabel: '4000K',
      colorProfile: 'Normal', ndLabel: '无需 ND', ndStops: 0,
    },
    aiBenefit: '直出画面可直接挑片。固定色温，避免相邻两段在霓虹下忽冷忽暖。',
  },
]

export function getPresetsForDevice(device: DeviceModel, unit: FocalUnit): readonly CameraPreset[] {
  const profile = getDeviceProfile(device)
  return CAMERA_PRESETS.map(preset => {
    const portrait = preset.slot === 'C3'
    const crop = portrait && !profile.hasTelephoto
    return {
      ...preset,
      name: formatFocalText(crop ? '40mm 无损人像特写档' : preset.name, device, unit),
      tagline: portrait ? `${profile.activeTrackName} · ${crop ? '主摄裁切' : '光学中焦'}` : preset.tagline,
      params: adaptShotParamsForDevice(preset.params, device, unit),
      aiBenefit: formatFocalText(preset.aiBenefit, device, unit),
    }
  })
}

export const PRESHOOT_CHECKLIST: readonly ChecklistItem[] = [
  { id: 'glass', group: 'preparation', label: '擦净两枚镜头', detail: '斜对光看一眼，清掉指纹、灰尘和水滴。' },
  { id: 'media', group: 'preparation', label: '确认电量与剩余时长', detail: '核对写入位置，内置存储或 microSD 都要留余量。' },
  { id: 'filter', group: 'preparation', label: '检查双摄磁吸 ND', detail: '对齐两枚镜头，确认吸牢、无暗角。入夜先摘下。' },
  { id: 'motion', group: 'capture', label: '配好帧率与快门', detail: '25p 先试 1/50s，60p 先试 1/120s，看灯下有无条纹。' },
  { id: 'color', group: 'capture', label: '锁定色温与色彩模式', detail: '对着主光下的灰卡定白平衡，双摄接拍统一用 Normal。' },
  { id: 'highlight', group: 'capture', label: '检查两端高光', detail: '1× 和 3× 各看一次，白衣仍要看得出褶皱。' },
  { id: 'focus', group: 'capture', label: '回中、试跟、看眼睛', detail: '选好云台模式，让人物走两步，确认中焦没跟丢。' },
  { id: 'sound', group: 'capture', label: '试说最响的一句', detail: '防风毛套装稳，电平留余量，确认发射器备录状态。' },
  { id: 'playback', group: 'backup', label: '回放试拍片段', detail: '听人声、放大看焦点，动作前后各留 2 秒。' },
  { id: 'copies', group: 'backup', label: '确认备份去向', detail: '约定收工后分存两处，抽查能播再清卡。' },
]

export function getChecklistForDevice(deviceModel: DeviceModel, focalUnit: FocalUnit) {
  const profile = getDeviceProfile(deviceModel)
  return PRESHOOT_CHECKLIST.map(item => {
    switch (item.id) {
      case 'glass': return { ...item, label: profile.hasTelephoto ? item.label : '擦净主摄镜头' }
      case 'filter': return { ...item, label: `检查${profile.filterTypeLabel}`, detail: profile.hasTelephoto ? item.detail : '对准主摄，确认吸牢、无暗角。入夜先摘下。' }
      case 'color': return profile.hasTelephoto ? item : { ...item, detail: '对着主光下的灰卡定白平衡，同场景统一色彩模式。' }
      case 'highlight': return { ...item, detail: formatFocalText(`20mm 和 ${profile.hasTelephoto ? '60mm' : '40mm'} 各看一次，白衣仍要看得出褶皱。`, deviceModel, focalUnit) }
      case 'focus': return { ...item, detail: `用 ${profile.activeTrackName} 框选人物，让人走两步，确认跟踪框稳定且眼睛清晰。` }
      default: return item
    }
  })
}

export const TROUBLESHOOTING_ITEMS: readonly TroubleshootingItem[] = [
  {
    id: 'flicker', symptom: '灯光频闪，画面有滚动条纹', cause: '快门采样与灯具明暗周期错开，调光 LED 尤其常见。',
    quickFix: '对准浅色墙试录。50Hz 先用 25p、1/50s，60Hz 先用 30p、1/60s。仍闪就换灯或避开调光档。',
    pocket4pSetting: 'Pro → 曝光 M → 快门，回放验证后再开拍',
  },
  {
    id: 'clipping', symptom: '高光过曝，天空死白', cause: '固定光圈下进光太多，亮部纹理已超出记录范围。',
    quickFix: '降到当前模式最低可用 ISO，换更强的双摄 ND。仍溢出就加快快门或移入阴影，补拍一条。',
    pocket4pSetting: 'Pro → 曝光 M → ISO，切至 60mm 再看白衣',
  },
  {
    id: 'log', symptom: 'D-Log 2 发灰，提亮后噪点重', cause: 'Log 直看对比度低属正常，欠曝后强拉暗部才会放大噪点。',
    quickFix: '先做一次正确的 D-Log 2 到 Rec.709 转换。仍有彩噪就摘 ND、给脸补光，改低帧率重拍。',
    pocket4pSetting: '20mm → Pro → 色彩 → D-Log 2，弱光直出试 Normal',
  },
  {
    id: 'bounce', symptom: '走路画面上下点头', cause: '三轴云台能纠正角度，脚步引起的垂直位移仍会传到画面。',
    quickFix: '屈膝缩步，脚跟到前掌滚动着地。盯住远处水平线，先走稳三步再开始动作。',
    pocket4pSetting: '20mm → 俯仰锁定 → 跟随速度慢',
  },
  {
    id: 'tele', symptom: '60mm 中焦轻微抖动或失焦', cause: '窄视角放大转腕动作，前景遮挡也可能抢走焦点。',
    quickFix: '双手持机、肘贴肋骨，稳定后重新框人。过近就退开，反复遮挡时改用广角保底。',
    pocket4pSetting: '60mm → 连续对焦 → 框选主体，检查 ActiveTrack 8.0 跟踪框',
  },
  {
    id: 'wind', symptom: '户外风噪盖过人声', cause: '风直吹振膜或衣领摩擦，低频轰声挤占了录音余量。',
    quickFix: '移到背风面，装毛套，领夹避开拉链。试说再回听，已经失真的句子就地补录。',
    pocket4pSetting: '无线麦克风 → 检查电平，支持内录的 DJI Mic 同时开启备录',
  },
]

// Approximate scene EV at ISO 100. These are starting points, not meter readings.
export const LIGHTING_OPTIONS = [
  { id: 'harsh-sun', label: '烈日直射', ev: 15, wb: '5600K' },
  { id: 'bright-day', label: '晴天日光', ev: 13.7, wb: '5500K' },
  { id: 'overcast', label: '阴天漫射', ev: 11.4, wb: '6500K' },
  { id: 'golden-hour', label: '黄金时刻', ev: 10.2, wb: '5200K' },
  { id: 'indoor-bright', label: '明亮室内', ev: 8, wb: '4300K' },
  { id: 'night-neon', label: '夜景霓虹', ev: 4.5, wb: '4000K' },
] as const satisfies readonly { id: LightingCondition; label: string; ev: number; wb: string }[]

const filters = [
  [0, '无需 ND'], [3, 'ND8'], [4, 'ND16'], [5, 'ND32'], [6, 'ND64'],
] as const

export function calculateFieldExposure(input: NdCalculationInput): NdCalculationResult {
  const { device = 'pocket-4p', fps, lighting, shutterAngleDeg: angle = 180 } = input
  const lens = resolveSingleLensForDevice(input.lens, device)
  if (!Number.isFinite(fps) || fps <= 0 || !(angle > 0 && angle <= 360)) {
    throw new RangeError('帧率须为正数，快门角度须大于 0° 且不超过 360°')
  }
  const scene = LIGHTING_OPTIONS.find(option => option.id === lighting)
  if (!scene) throw new RangeError('未知光照条件')

  const denominator = fps * (360 / angle)
  const targetShutterSeconds = 1 / denominator
  const labelDenominator = denominator === 48 ? 50 : Number(denominator.toFixed(2))
  const tele = lens === 'tele-60mm'
  const aperture = tele ? 1.8 : 2
  const requiredStops = scene.ev - Math.log2(aperture ** 2 / targetShutterSeconds)
  const [ndStops, recommendedNd] = filters.reduce((best, candidate) =>
    Math.abs(candidate[0] - requiredStops) < Math.abs(best[0] - requiredStops) ? candidate : best)
  const residual = requiredStops - ndStops
  const iso = 100 * 2 ** -residual
  const recommendedIso = iso <= 110 ? '100' : iso > 3200 ? '3200 起 · 需补光' : String(Math.round(iso / 10) * 10)
  const colorSuggestion = fps > 60 ? '慢动作 · 优先补光，检查可用色彩'
    : device === 'pocket-4' ? '10-bit D-Log · 14 档宽容度'
    : lens !== 'wide-20mm' ? 'Normal · 双摄同色接拍'
    : lighting === 'night-neon' ? 'Normal 直出 / 补光后 D-Log 2'
    : '10-bit D-Log 2 · LOFIC 保留亮部'
  let fieldMantra = '先锁快门再选镜，白衣有纹才开拍。'
  if (residual > 0.5) fieldMantra = ndStops === 6
    ? 'ND64 可能仍过亮，换强镜、找阴影或加快快门。'
    : '留意亮部溢出，必要时加快快门或换更强的 ND。'
  else if (iso > 3200) fieldMantra = '暗处别硬拍升格，先补光或降低帧率。'
  else if (!ndStops) fieldMantra = '先摘 ND 再补光，最后才把 ISO 往上调。'
  else if (tele) fieldMantra = '切到中焦先看脸，亮部留纹再跟拍。'

  return {
    targetShutterSeconds, targetShutterLabel: `1/${labelDenominator}s`,
    recommendedNd, ndStops, recommendedIso, recommendedWb: scene.wb, colorSuggestion, fieldMantra,
    apertureNote: device === 'pocket-4'
      ? '单摄固定 f/2.0，20mm 与 40mm 无损裁切的进光量相同。'
      : tele
        ? '60mm 固定 f/1.8，比 f/2.0 亮约 1/3 档，已计入减光估算。'
        : `${lens === 'wide-40mm' ? '40mm 为主摄裁切，仍用' : '20mm 主摄固定'} f/2.0，切到 60mm f/1.8 会亮约 1/3 档。`,
  }
}

export const TIMELAPSE_SUBJECT_OPTIONS = [
  { id: 'traffic', label: '车流光轨' },
  { id: 'clouds', label: '城市流云' },
  { id: 'sunset', label: '日出日落' },
  { id: 'hyperlapse-walk', label: '步行移动延时' },
] as const satisfies readonly { id: TimelapseSubject; label: string }[]

const timelapsePlans: Record<TimelapseSubject, Omit<TimelapseCalculationResult, 'totalFrames' | 'shootDurationMin'>> = {
  traffic: {
    intervalSec: 1, recommendedMode: '静态延时 Timelapse', recommendedShutter: '1/4s–1/8s',
    ndAdvice: '天还亮就加 ND，逐档减光到车灯有颜色。入夜先摘镜复测。',
    fieldTip: '固定机位，锁定白平衡和曝光。试拍车灯经过，轨迹太短就放慢快门。',
  },
  clouds: {
    intervalSec: 2, recommendedMode: '轨迹延时 Motionlapse', recommendedShutter: '1/4s',
    ndAdvice: '日间试 ND32 / ND64。云边仍过曝时加大减光量或缩短曝光。',
    fieldTip: '让屋顶留在画面下方，预演起止构图。云走得很快时改用固定机位。',
  },
  sunset: {
    intervalSec: 4, recommendedMode: '静态延时 Timelapse', recommendedShutter: '1/8s 起',
    ndAdvice: '先按最亮时刻测光选 ND，开拍后避免碰镜头或中途换镜。',
    fieldTip: '锁定色温，保留天空层次。若要覆盖整个日落，按预计耗时提前开拍。',
  },
  'hyperlapse-walk': {
    intervalSec: 1, recommendedMode: '移动延时 Hyperlapse', recommendedShutter: '1/50s 起',
    ndAdvice: '日光下试 ND8 / ND16。脚步拖影明显就减弱 ND、加快快门。',
    fieldTip: '盯住远处地标，沿直线匀速小步走。此处按每秒一帧估算，机内按速度倍率设置，实际耗时以所选倍率为准。',
  },
}

export function calculateTimelapse(input: TimelapseCalculationInput): TimelapseCalculationResult {
  const { subject, outputSec, outputFps } = input
  const plan = timelapsePlans[subject]
  const intervalSec = input.intervalSec ?? plan?.intervalSec
  if (!plan || !Number.isFinite(outputSec) || outputSec <= 0 || ![24, 25, 30].includes(outputFps) || !Number.isFinite(intervalSec) || intervalSec <= 0) {
    throw new RangeError('请检查延时题材、拍摄间隔、成片时长和输出帧率')
  }
  const totalFrames = outputSec * outputFps
  const shootDurationMin = Number(((totalFrames * intervalSec) / 60).toFixed(1))
  return { ...plan, intervalSec, totalFrames, shootDurationMin }
}
