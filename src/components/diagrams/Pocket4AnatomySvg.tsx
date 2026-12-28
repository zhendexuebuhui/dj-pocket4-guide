import { useId, useState } from 'react'
import lakeside from '../../assets/lakeside.svg'
import { getDeviceProfile } from '../../data/deviceProfiles'
import type { DeviceModel, FocalUnit } from '../../types/guide'

export function Pocket4AnatomySvg({ deviceModel = 'pocket-4p', focalUnit = 'zoom' }: {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
}) {
  const profile = getDeviceProfile(deviceModel)
  const dual = profile.hasTelephoto
  const focal = (zoom: number) => focalUnit === 'zoom' ? `${zoom}×` : `${zoom * 20}mm`
  const zoomKeys = profile.zoomKeyDefault.replace(' 无损', '').replace(/(\d+)×/g, (_, n) => focal(Number(n)))
  const parts = [
    { name: '广角主摄', x: 140, y: dual ? 43 : 52, top: 39, left: true, detail: `${focal(1)} f/2.0 · 1 英寸${dual ? ' LOFIC' : ''}。先拍全景交代地点，需要 4K/240fps 时也选它。` },
    dual ? { name: '光学中焦', x: 180, y: 87, top: 84, left: false, detail: `${focal(3)} f/1.8 · 1/1.28 英寸。让人离开背景，点按眼睛附近确认合焦。` }
      : { name: '无损裁切', x: 178, y: 78, top: 84, left: false, detail: `${focal(2)} 无损裁切使用主摄中心区域，光圈仍为 f/2.0。广角拍逆光时可用 14 档 D-Log 保留明暗细节。` },
    { name: '三轴云台', x: 115, y: 116, top: 121, left: true, detail: '补偿水平、俯仰和横滚转动。握住手柄，避开活动臂。关机后等云台自动锁定再收纳。' },
    { name: '旋转屏', x: 219, y: 182, top: 171, left: false, detail: `转动 2.0 英寸触摸屏，确认横竖构图。框选人物启动 ${profile.activeTrackName}，等跟踪框稳定后再走。` },
    { name: 'Zoom 键', x: 142, y: 238, top: 221, left: true, detail: `普通录像下，${zoomKeys}。长按平滑推近，到目标景别松手。` },
    { name: '自定义 C', x: 179, y: 238, top: 250, left: false, detail: '右键长按拉远。下滑核对单击切摇杆模式、双击回中、三击锁云台的映射，先按本机设置试一遍。' },
    { name: '5D 摇杆', x: 142, y: 277, top: 297, left: true, detail: '轻推微调云台方向，松开停住。开拍前推一下，看当前控制的是构图还是变焦。' },
    { name: '手柄存储', x: 199, y: 330, top: 341, left: false, detail: `内置 ${profile.storageGb}GB，microSD 最高 1TB。确认写入位置和剩余时长，握机时留出收音孔。` },
  ]
  const [index, setIndex] = useState(0)
  const part = parts[index]!
  const id = useId()
  return (
    <figure>
      <div className="relative mx-auto aspect-[320/380] w-full max-w-sm" role="group" aria-label="点选机身部件">
        <svg viewBox="0 0 320 380" className="size-full" role="img" aria-label={`${dual ? "双摄" : "单摄"}云台、横置旋转屏和手柄按键位置示意`}>
          <defs>
            <linearGradient id={id}>
              <stop stopColor="#545c68"/><stop offset=".16" stopColor="#30353e"/><stop offset=".75" stopColor="#181c24"/><stop offset="1" stopColor="#414957"/>
            </linearGradient>
            <radialGradient id={id + 'glass'}>
              <stop stopColor="#090b15"/><stop offset=".56" stopColor="#173747"/><stop offset=".78" stopColor="#121524"/><stop offset="1" stopColor="#565271"/>
            </radialGradient>
            <pattern id={id + 'grid'} width="16" height="16" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r=".8" fill="var(--text-muted)" opacity=".36"/>
            </pattern>
          </defs>
          <rect width="320" height="380" fill={`url(#${id}grid)`}/>
          <g fill={`url(#${id})`} stroke="#626b79">
            <path d="M119 50h-10v57q0 33 34 33h32v-19h-36q-12 0-12-15V50z"/>
            <rect x="104" y="42" width="29" height="40" rx="9"/>
            <rect x="130" y={dual ? 11 : 30} width="60" height={dual ? 104 : 68} rx="20"/>
            <rect x="139" y="120" width="42" height="28" rx="9"/>
            <rect x="120" y="144" width="80" height="222" rx="15"/>
            <rect x="93" y="143" width="134" height="81" rx="11"/>
            <rect x="127" y="230" width="29" height="16" rx="6"/>
            <rect x="164" y="230" width="29" height="16" rx="6"/>
            <circle cx="142" cy="277" r="14"/><circle cx="142" cy="277" r="9" fill="#14171d"/>
            <circle cx="179" cy="277" r="12" stroke="#ff6a2b" strokeWidth="2"/>
            <rect x="194" y="311" width="4" height="34" rx="2" fill="#101216"/>
          </g>
          {(dual ? [43, 87] : [64]).map((cy, i) => (
            <g key={cy}>
              <circle cx="160" cy={cy} r={dual ? 22-i*3 : 25} fill="#080b12" stroke={index === i ? '#ff6a2b' : i ? '#a78bfa' : '#22d3ee'}/>
              <circle cx="160" cy={cy} r={dual ? 17-i*3 : 20} fill={`url(#${id}glass)`}/>
              <circle cx="155" cy={cy-6} r="3" fill="#c4efff" opacity=".58"/>
            </g>
          ))}
          <image href={lakeside} x="99" y="149" width="122" height="69"/>
          <path d="M104 165v-10h10m92 0h10v10m0 36v10h-10m-92 0h-10v-10" stroke="white" fill="none"/>
          <circle cx="112" cy="162" r="3" fill="#ff6a2b"/>
          <g textAnchor="middle" fill="white" fontSize="9" className="font-mono-tech">
            <text x="142" y="241">Z</text><text x="179" y="241">C</text>
            <text x="160" y="336" fill="#a0abba" letterSpacing="2">{dual ? '4P' : '4'}</text>
          </g>
          {parts.map(({ x, y, top, left, name }, i) => (
            <path key={name} d={`M${left ? 78 : 242} ${top}H${left ? 87 : 233}L${x} ${y}`} fill="none"
              stroke={i === index ? 'var(--accent-rec)' : 'var(--text-muted)'} strokeWidth={i === index ? 2 : 1}/>
          ))}
        </svg>
        {parts.map(({ name, top, left }, i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={i === index} onClick={() => setIndex(i)}
            style={{ top: `${top / 3.8}%` }}
            className={`absolute flex min-h-11 -translate-y-1/2 items-center gap-1 text-[11px] font-bold text-secondary aria-pressed:text-rec-label sm:text-xs ${left ? 'left-0' : 'right-0 flex-row-reverse'}`}>
            <span className={`font-mono-tech grid size-5 place-items-center rounded-full ${i === index ? 'bg-rec text-ink' : 'border border-strong bg-elevated'}`}>{i+1}</span>{name}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite" className="rounded-xl bg-elevated p-4 text-sm leading-6">
        <span className="mb-1 block text-xs text-secondary">{profile.storageGb}GB · {profile.activeTrackName}</span>
        <b className="text-rec-label">0{index + 1}　{part.name}</b>
        <p className="mt-1 text-secondary">{part.detail}</p>
      </figcaption>
    </figure>
  )
}
