import { useId, useState } from 'react'
import type { DeviceModel, FocalUnit } from '../../types/guide'

export function DualLensCompareWidget({ deviceModel = 'pocket-4p', focalUnit = 'zoom' }: {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
}) {
  const dual = deviceModel === 'pocket-4p'
  const focal = (zoom: number) => focalUnit === 'zoom' ? `${zoom}×` : `${zoom * 20}mm`
  const lenses = [
    { zoom: 1, type: '广角主摄', aperture: 'f/2.0', cue: '先拍下海岸与人物，把走向灯塔的路线交代清楚。' },
    { zoom: 2, type: '无损裁切', aperture: 'f/2.0', cue: '路人挤进边缘时，用主摄中心区域无损裁切。光圈和拍摄位置都没变。' },
    dual
      ? { zoom: 3, type: '光学中焦', aperture: 'f/1.8', cue: '人物停步回头时，从广角单按 Zoom 切到独立中焦镜头，等对焦稳定后拍表情。' }
      : { zoom: 4, type: '数码变焦', aperture: 'f/2.0', cue: '双击 Zoom 放大远处细节。数码裁切会损失细节，想保留发丝纹理，试着走近后用无损档。' },
  ]
  const id = useId()
  const [index, setIndex] = useState(0)
  const [reframe, setReframe] = useState(false)
  const lens = lenses[index]!
  const zoom = lens.zoom
  const tele = dual && index === 2
  const subjectScale = reframe ? 1 : zoom
  // The lighthouse starts four subject distances behind the person.
  const backgroundScale = reframe ? zoom * 5 / (4 + zoom) : zoom
  return (
    <figure className="space-y-3">
      <div className="vf-corners overflow-hidden rounded-xl bg-ink text-white">
        <svg viewBox="0 0 360 220" role="img" aria-label="海边人物与灯塔。右下小框标出相对广角的取景范围。">
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="#486180"/><stop offset=".52" stopColor="#f6b282"/><stop offset="1" stopColor="#ffc68e"/>
            </linearGradient>
            <filter id={id+'blur'}><feGaussianBlur stdDeviation={tele ? 1.3 : .08}/></filter>
          </defs>
          <rect width="360" height="220" fill={`url(#${id})`}/>
          <g className="scene" style={{ transformOrigin: '180px 110px', transform: `scale(${backgroundScale})` }}>
            <g filter={`url(#${id}blur)`}>
              <circle cx="145" cy="100" r="12" fill="#fff0b4"/>
              <path d="M0 100l67-9 45 13 42 11 63-5 81-25 62-3v81H0" fill="#a57370"/>
              <path d="M0 117h360v103H0" fill="#41627a"/>
              <path d="M0 128h137m-71 5h90m32 15h145m-301 5h91m19-34h20m-25 6h13m-6 4h14" stroke="#f9c689" strokeWidth="1.5"/>
              <path d="M208 120l14-5 28 2 14-8 34-1 62-12v30H212" fill="#334158"/>
              <path d="M217 116l4-35h8l4 35z" fill="#fff0d3"/>
              <path d="M219 98h12l1 8h-14zm1-13h10v5h-10z" fill="#b23b28"/>
              <path d="M218 80h14m-13-6 6-5 6 5z" fill="#252936" stroke="#252936"/>
              <path d="M221 77h8" stroke="#fffaa8" strokeWidth="5"/>
              <path d="M86 53q4-3 8 1 3-5 7-3m-27 9q3-2 6 1 2-4 5-2" fill="none" stroke="#333244"/>
            </g>
          </g>
          <g className="scene" style={{ transformOrigin: '180px 110px', transform: `scale(${subjectScale})` }}>
            <path d="M0 154l91-22 68 12 42-1 98 23 61-4v58H0" fill="#222939"/>
            <path d="M173 115l1 30h5l2-23 3 23h6l-2-31" fill="#101b2d"/>
            <path d="M175 92q-3-10 5-11 7 0 6 8l-1 6-9 3z" fill="#41272b"/>
            <path d="M172 87q0-9 9-8 6 0 7 7h4v2h-20z" fill="#182030"/>
            <path d="M170 98l6-5h10l6 5 4 17-5 2-3-11 1 14h-19l2-15-5 10-3-2z" fill="#ed6931"/>
            <rect x="173" y="97" width="14" height="20" rx="5" fill="#322e40"/>
            <path d="M175 109h10" stroke="#ad775b" strokeWidth="2"/>
          </g>
          <path d="M120 0v220m120 0v220M0 73h360M0 147h360" stroke="white" strokeOpacity=".22" strokeWidth=".6"/>
          <rect x="262" y="151" width="72" height="44" fill="#101624" fillOpacity=".7" stroke="#ffffff70"/>
          <rect x={298-36/zoom} y={173-22/zoom} width={72/zoom} height={44/zoom} fill="#ffffff18" stroke={tele ? '#c4a8ff' : '#6ae6f4'} strokeWidth="1.5"/>
        </svg>
        <div className="font-mono-tech absolute inset-x-0 top-0 flex justify-between bg-gradient-to-b from-black/65 px-7 pt-5 pb-5 text-xs font-bold">
          <span>{focal(zoom)}　{lens.aperture}</span><span>{focalUnit === 'zoom' ? `${zoom * 20}mm` : `${zoom}×`}</span>
        </div>
        <div className="absolute bottom-5 left-7 text-xs font-bold">背景虚化 · {tele ? '较强' : '较弱'}</div>
      </div>
      <div role="group" aria-label="选择焦段" className="grid grid-cols-3 gap-1.5">
        {lenses.map((item, i) => (
          <button key={item.zoom} type="button" aria-pressed={index === i} data-tele={item.zoom === 3} onClick={() => setIndex(i)}
            className="rounded-xl border border-subtle bg-elevated py-2 text-xs text-secondary aria-pressed:border-wide aria-pressed:text-wide data-[tele=true]:aria-pressed:border-tele data-[tele=true]:aria-pressed:text-tele">
            <b className="font-mono-tech mb-1 block text-base">{focal(item.zoom)}</b>{item.type}
          </button>
        ))}
      </div>
      <div role="group" aria-label="改变拍摄距离" className="grid grid-cols-2 rounded-xl border border-strong p-1">
        {['固定机位', '后退保持人像大小'].map((mode, i) => (
          <button key={mode} type="button" aria-pressed={reframe === !!i} onClick={() => setReframe(!!i)}
            className="min-h-11 rounded-lg text-xs font-bold text-secondary aria-pressed:bg-elevated aria-pressed:text-primary sm:text-sm">{mode}</button>
        ))}
      </div>
      <figcaption aria-live="polite" className="space-y-2 text-sm leading-6">
        <p>{lens.cue}</p>
        <p className="text-secondary">{reframe ? `试切到 ${focal(dual ? 3 : 4)}。人物大小不变，后退让远处的灯塔相对变大，这就是透视压缩。` : '观察右下角的取景框。机位不动时，人物与灯塔同步放大，透视关系保持不变。'}</p>
      </figcaption>
    </figure>
  )
}
