import { useState } from 'react'
import { formatLensShort, resolveLensForDevice } from '../../data/deviceProfiles'
import type { DeviceModel, FocalUnit, LensChoice } from '../../types/guide'

const shots = [
  { name: '建置远景', lens: 'wide-20mm' as LensChoice, cue: '站在街对面，等人物从左侧走到咖啡店门口。', edit: '店名和入口让观众一眼认出地点，适合自动粗剪开场。' },
  { name: '动作中景', lens: 'wide-40mm' as LensChoice, cue: '主摄裁到 2×，同时留下菜单、点单的手和半身。', edit: '指向菜单的瞬间可以接下一镜，能剪掉等候时间。' },
  { name: '细节特写', lens: 'tele-60mm' as LensChoice, cue: '双手稳住，点按杯口，让咖啡落入杯中。', edit: '液面上升提供清楚的动作变化，适合遮住对白跳切。' },
  { name: 'POV 第一视角', lens: 'wide-20mm' as LensChoice, cue: '从顾客视线出发，让自己的手从下方入画接杯。', edit: '手指触杯是清楚的节拍点，也能把观众带进动作。' },
  { name: '过肩互动', lens: 'tele-60mm' as LensChoice, cue: '从顾客肩后留一点前景，锁住店员的脸，等一个微笑。', edit: '用表情回应上一句对白，能把两段不同时间的录音接起来。' },
  { name: '高低反差视角', lens: 'wide-20mm' as LensChoice, cue: '从平视切到鞋面高度，贴地拍脚步带着咖啡离开。', edit: '视角变化形成段落标记，人物出画后可直接接下一场。' },
] as const

function StoryFrame({ index }: { index: number }) {
  const cup = <g>
    <path fill="#fff1cb" d="M-16 0h32l-5 37h-22z"/>
    <path fill="#ae5339" d="M-15 10h30l-2 17h-26z"/>
    <circle cy="18" r="5" fill="#ffe4af"/>
    <ellipse rx="16" ry="4" fill="#63362f" stroke="#ffe4af" strokeWidth="2"/>
  </g>
  const person = <g>
    <path d="M-21 43l3-32q18-13 36 0l4 32" fill="#ec7132"/>
    <circle cy="-6" r="12" fill="#f0b382"/>
    <path d="M-11 1q-10-22 10-23 18 1 14 18L4-14q-5 9-15 10" fill="#25253a"/>
    <path d="M-4 0q4 4 8 0" fill="none" stroke="#823b31" strokeWidth="1.6"/>
  </g>
  return (
    <svg viewBox="0 0 160 94" aria-hidden="true">
      <rect width="160" height="94" fill="#465269"/>
      <path d="M0 72h160v22H0z" fill="#293043"/>
      {index === 0 && <>
        <path d="M25 17h111v58H25z" fill="#e19862"/>
        <path d="M33 34h53v28H33zm65 0h27v41H98z" fill="#28394a"/>
        <path d="M20 17h122l-8-12H28z" fill="#222739"/>
        <path d="M25 18h111l6 10H19z" fill="#f56537"/>
        <text x="81" y="14" textAnchor="middle" fill="#ffe0aa" fontSize="9" letterSpacing="2">CAFE</text>
        <g transform="translate(61 57) scale(.61)">{person}</g>
      </>}
      {(index === 1 || index === 4) && <>
        <path fill="#283449" d="M20 8h52v42H20z"/>
        <path d="M27 18h36M27 26h25M27 34h30" stroke="#d8b888" strokeWidth="3"/>
        <g transform={index === 1 ? 'translate(109 42)' : 'translate(101 42) scale(1.45)'}>{person}</g>
        <path d="M0 76h160v18H0z" fill="#b66b46"/>
        {index === 1 ? <path fill="#f5be89" d="M0 89l38-40 18-11 5 4-16 15 6 7-6 8-16 1-14 21H0z"/> :
          <path fill="#1d2032" d="M0 0h37q26 17 4 52 30 5 40 42H0z"/>}
      </>}
      {(index === 2 || index === 3) && <>
        <path d="M0 49h160v45H0" fill="#a9664c"/>
        <ellipse cx="83" cy="78" rx="41" ry="8" fill="#794235"/>
        <g transform={index === 2 ? 'translate(80 27) scale(1.48)' : 'translate(80 26)'}>{cup}</g>
        {index === 2 ? <>
          <path d="M15 0h71l-4 11H20" fill="#191f2d"/><path d="M79 10v18" stroke="#d47732" strokeWidth="4"/>
        </> : <>
          <path d="M0 94l53-48 16-5 6 7-15 16-25 30" fill="#f6c093"/>
          <path d="M160 13L98 32l-11 13 4 7 23-6 46-9" fill="#eda678"/>
        </>}
      </>}
      {index === 5 && <>
        <path d="M80 60L0 80v14h160V76z" fill="#c88656"/>
        <path d="M80 60L28 94m52-34 45 34" stroke="#ffe2ab" strokeWidth="2"/>
        <path d="M61 0h56l-8 31 27 25-13 10-35-31-6 40H57z" fill="#1a2131"/>
        <path d="M54 68h30l7 12 17 4v6H49zm62-9 15-12 12 16-6 17-9-3z" fill="#ef7036"/>
        <path d="M49 89h59" stroke="#fff1cb" strokeWidth="5"/>
      </>}
    </svg>
  )
}

export function SixShotCoverageWidget({
  deviceModel = 'pocket-4p',
  focalUnit = 'zoom',
}: {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
}) {
  const [index, setIndex] = useState(0)
  const shot = shots[index]!
  const effectiveLens = resolveLensForDevice(shot.lens, deviceModel)
  const lensText = formatLensShort(shot.lens, deviceModel, focalUnit)
  return (
    <div>
      <div role="group" aria-label="买咖啡的六个分镜" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shots.map((item, i) => (
          <button key={item.name} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}
            className="overflow-hidden rounded-xl border-2 border-subtle bg-elevated text-xs font-bold aria-pressed:border-rec aria-pressed:text-rec-label">
            <StoryFrame index={i}/>
            <span className="block py-2"><span className="font-mono-tech">0{i+1} </span>{item.name}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-4 space-y-3 text-sm leading-6">
        <p><b className={effectiveLens === 'tele-60mm' ? 'text-tele' : 'text-wide'}>{lensText}　</b>{shot.cue}</p>
        <div aria-label="前后各留两秒，中间动作四秒" className="font-mono-tech grid grid-cols-[1fr_2fr_1fr] gap-1 text-center text-xs font-bold">
          {['留白 2s', '动作 4s', '留白 2s'].map((text, i) => <span key={i} className={`rounded-md py-2 ${i === 1 ? 'bg-rec text-ink' : 'bg-elevated text-secondary'}`}>{text}</span>)}
        </div>
        <p className="border-l-2 border-success pl-3 text-secondary"><b className="text-success">AI 剪辑　</b>{shot.edit}</p>
      </div>
    </div>
  )
}
