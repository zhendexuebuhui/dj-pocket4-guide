import { useId, useState } from 'react'

const controls = {
  shutter: { label: '快门', values: ['1/50s', '1/250s', '1/1000s'] },
  iso: { label: 'ISO', values: ['100', '800', '3200'] },
  lens: { label: '镜头', values: ['20mm f/2.0', '60mm f/1.8'] },
  nd: { label: '减光', values: ['无', 'ND16', 'ND64'] },
}

export function ExposureTriangleInteractive() {
  const id = useId()
  const [settings, setSettings] = useState({ shutter: 0, iso: 0, lens: 0, nd: 1 })
  const { shutter, iso, lens, nd } = settings
  // Reference scene is exposed at 25p, f/2, 1/50s, ISO 100, ND16.
  const ev = 4 - [0, 4, 6][nd]! + [0, 3, 5][iso]! - Math.log2([1, 5, 20][shutter]!)
    + (lens ? 2 * Math.log2(2 / 1.8) : 0)
  const blur = [4.5, 0.9, 0.22][shutter]!
  const advice = ev > .5
    ? iso ? '过亮，先降低 ISO，再检查车窗有没有细节。' : '过亮，保持自然拖影可换更强的 ND。'
    : ev < -.5 ? shutter ? '偏暗，先把快门放慢到 1/50s。' : '偏暗，先减弱 ND，让更多光进来。'
    : '亮度合适，观察车头边缘和远处灯光。'
  return (
    <div className="space-y-4">
      <div className="vf-corners overflow-hidden rounded-xl bg-ink text-white">
        <svg viewBox="0 0 360 186" role="img" aria-label="曝光模拟，列车驶过站台，远处有灯光">
          <defs>
            <linearGradient id={id} x2="0" y2="1">
              <stop stopColor="#334675"/><stop offset=".75" stopColor="#ffb37b"/>
            </linearGradient>
            <filter id={id+'motion'} x="-50%" width="200%">
              <feGaussianBlur stdDeviation={`${blur} 0`}/>
            </filter>
            <filter id={id+'bokeh'}><feGaussianBlur stdDeviation={lens ? 3 : .6}/></filter>
            <filter id={id+'grain'}><feTurbulence baseFrequency=".73" numOctaves="2" stitchTiles="stitch"/></filter>
          </defs>
          <g style={{ filter: `brightness(${2 ** Math.max(-2.5, Math.min(ev * .6, 2.7))})` }}>
            <rect width="360" height="186" fill={`url(#${id})`}/>
            <g filter={`url(#${id}bokeh)`}>
              <path d="M0 89V48h30v26h20V39h22v17h22v28h52V52h41v21h34V29h38v34h15v-9h37v23h23V40h26v120H0" fill="#27334b"/>
              {Array.from({ length: 15 }, (_, i) => (
                <circle key={i} cx={i*25+5} cy={55+(i*13)%30} r={lens ? 10 : 3} fill={i%3 ? '#ffe8a0' : '#8be1ff'} stroke="#fff" opacity=".86"/>
              ))}
            </g>
            <path fill="#1a2132" d="M0 143h360v43H0z"/>
            <path d="M0 150h360M0 164h360" stroke="#647599" strokeWidth="3"/>
            <g filter={`url(#${id}motion)`}>
              <path fill="#e7ded7" d="M-20 84H209q35 0 90 42 12 16-13 16H-20z"/>
              <path fill="#ec5b28" d="M-20 124h304l11 8H-20z"/>
              <path fill="#132536" d="M215 90h19l37 21h-35z"/>
              {Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 27} y="96" rx="3" width="19" height="17" fill="#263957"/>)}
              <path d="M287 125h11" stroke="#fff8c9" strokeWidth="5"/>
            </g>
          </g>
          {iso > 0 && <rect width="360" height="186" filter={`url(#${id}grain)`} opacity={iso === 1 ? .22 : .55}/>}
        </svg>
        <div className="font-mono-tech absolute inset-x-0 top-0 flex justify-between bg-gradient-to-b from-black/80 px-7 pt-4 pb-6 text-xs font-bold">
          <span>25P　模拟</span><span>{ev > 0 ? '+' : ''}{ev.toFixed(1)} EV</span>
        </div>
        <div className="flex justify-between gap-1 px-6 pt-2 pb-5 text-xs">
          <span>拖影 · {['自然', '轻微', '凝固'][shutter]}</span>
          <span>虚化 · {lens ? '强' : '弱'}</span><span>噪点 · {['低', '中', '高'][iso]}</span>
        </div>
      </div>
      <div className="px-2">
        <div className="relative h-2 rounded-full bg-elevated ring-1 ring-strong">
          <span className="absolute inset-y-0 left-[37.5%] w-1/4 bg-success"/>
          <span className="absolute -top-1 h-4 w-1.5 -translate-x-1/2 rounded bg-primary ring-1 ring-surface"
            style={{ left: `${50 + 25*Math.max(-2, Math.min(2, ev))}%` }}/>
        </div>
        <div className="font-mono-tech mt-2 flex justify-between text-xs text-secondary">
          <span>−2EV</span><span>−1</span><span className="text-success">0</span><span>+1</span><span>+2EV</span>
        </div>
      </div>
      <div className="space-y-2">
        {(Object.keys(controls) as (keyof typeof controls)[]).map(key => (
          <div key={key} role="group" aria-label={controls[key].label} className="flex items-center gap-1">
            <span className="w-9 shrink-0 text-xs font-bold text-secondary">{controls[key].label}</span>
            {controls[key].values.map((value, i) => (
              <button key={value} type="button" aria-pressed={settings[key] === i} onClick={() => setSettings({ ...settings, [key]: i })}
                className="font-mono-tech min-h-11 flex-1 rounded-lg border border-subtle bg-elevated text-xs font-bold text-secondary aria-pressed:border-rec aria-pressed:text-rec-label sm:text-sm">
                {value}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="rounded-xl bg-elevated p-3 text-sm leading-6">
        {advice}{shutter > 0 && '高速快门会让动作更分明。'}{iso > 0 && '暗部颗粒增多，试着补光。'}
        <span className="mt-1 block text-xs text-secondary">固定光线示意，以 20mm、1/50s、ISO 100、ND16 为 0EV。</span>
      </p>
    </div>
  )
}
