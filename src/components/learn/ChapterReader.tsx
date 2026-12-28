import { ArrowLeft, ArrowRight, Check, CircleCheck, Clapperboard, Scissors } from 'lucide-react'
import { getDeviceProfile } from '../../data/deviceProfiles'
import { formatChapterText, getChapterSection, LEARNING_CHAPTERS } from '../../data/chapters'
import { SHOT_CARDS } from '../../data/shotCards'
import type { ChapterSection, ChapterWidgetKind, DeviceModel, FocalUnit, LearningChapter } from '../../types/guide'
import { Pocket4AnatomySvg } from '../diagrams/Pocket4AnatomySvg'
import { ExposureTriangleInteractive } from '../diagrams/ExposureTriangleInteractive'
import { DualLensCompareWidget } from '../diagrams/DualLensCompareWidget'
import { SixShotCoverageWidget } from '../diagrams/SixShotCoverageWidget'
import { TroubleshootingList } from '../tools/FieldToolkitView'

interface CameraSettings {
  deviceModel: DeviceModel
  focalUnit: FocalUnit
}

export function DeviceBanner({ deviceModel }: { deviceModel: DeviceModel }) {
  const profile = getDeviceProfile(deviceModel)
  return <p className="mt-3 flex flex-wrap items-center gap-x-1 rounded-lg bg-elevated px-3 py-2 text-xs leading-5 text-secondary">
    <span>当前机型：<b className="text-primary">{profile.fullName}</b></span>
    <span>· {profile.dynamicRangeStops}档 {profile.logProfile} · {profile.storageGb}GB</span>
  </p>
}

interface ChapterReaderProps extends Partial<CameraSettings> {
  chapter: LearningChapter
  completed: boolean
  onBack: () => void
  onToggleComplete: () => void
  onNavigate: (id: string) => void
  onJumpToCard?: (cardId: string) => void
  onJumpToTools?: () => void
}

const labs = {
  anatomy: { title: '点选编号，熟悉机身', Widget: Pocket4AnatomySvg },
  'exposure-triangle': { title: '曝光实验室', Widget: ExposureTriangleInteractive },
  'dual-lens-compare': { title: '三个焦段，两种站位', Widget: DualLensCompareWidget },
  'six-shot-coverage': { title: '黄金 6 镜分镜板', Widget: SixShotCoverageWidget },
}

function ChapterLab({ kind, onJump, ...camera }: CameraSettings & { kind: ChapterWidgetKind; onJump?: () => void }) {
  if (kind === 'troubleshooting') return (
    <div className="space-y-4">
      <TroubleshootingList {...camera}/>
      {onJump && <button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-rec font-bold text-ink" onClick={onJump}>
        打开现场工具 <ArrowRight size={17}/>
      </button>}
    </div>
  )
  const { title, Widget } = labs[kind]
  return (
    <section className="rounded-2xl border border-subtle bg-surface p-3 sm:p-5">
      <h2 className="mb-4 flex items-center gap-3 font-bold"><span className="font-mono-tech text-xs text-rec-label">LAB</span>{title}</h2>
      {kind === 'six-shot-coverage' && camera.deviceModel === 'pocket-4' && (
        <p className="mb-3 text-sm leading-6 text-secondary">
          在标准版上拍第 03、05 镜时，用 {camera.focalUnit === 'zoom' ? '2×' : '40mm'} 无损裁切，走近一些，让杯口或人物表情填满画面。
        </p>
      )}
      <Widget {...camera}/>
    </section>
  )
}

function ReadingSection({ section, number, deviceModel }: { section: ChapterSection; number: number; deviceModel: DeviceModel }) {
  const { comparison } = section
  return (
    <section className="space-y-4 border-t border-strong pt-6">
      <h2 className="flex gap-3 text-lg leading-7 font-bold sm:text-xl">
        <span className="font-mono-tech text-rec-label">0{number}</span>{section.title}
      </h2>
      <div className="space-y-4 rounded-2xl border border-subtle bg-surface p-3 text-[15px] leading-7 sm:p-5">
        <div className="rounded-xl bg-elevated p-4">
          <h3 className="mb-1 text-sm font-bold text-secondary">通用影视原理</h3>
          <p>{section.universalPrinciple}</p>
        </div>
        <div className="px-2">
          <h3 className="mb-2 text-sm font-bold text-rec-label">{deviceModel === 'pocket-4p' ? 'Pocket 4P 双摄' : 'Pocket 4 单摄'}实操</h3>
          {section.menuPath && <p className="font-mono-tech mb-2 inline-block rounded-lg border border-tele/30 bg-tele/5 px-2 py-1 text-xs leading-5 text-tele">{section.menuPath}</p>}
          <p>{section.pocket4pPractice}</p>
        </div>
        {comparison && <table className="w-full table-fixed text-left text-xs leading-5 sm:text-sm">
          <thead className="bg-elevated">
            <tr><th scope="col" className="w-[26%] p-2 text-secondary">对照</th>
              {comparison.headings.map(label => <th key={label} scope="col" className="p-2">{label}</th>)}
            </tr>
          </thead>
          <tbody>{comparison.rows.map(row => (
            <tr key={row.label} className="border-b border-subtle">
              <th scope="row" className="p-2">{row.label}</th>
              <td className="p-2 text-secondary">{row.left}</td><td className="p-2 text-secondary">{row.right}</td>
            </tr>
          ))}</tbody>
        </table>}
        <aside className="rounded-r-xl border-l-2 border-success bg-success/5 p-3">
          <h3 className="mb-1 flex items-center gap-2 text-sm font-bold text-success"><Scissors size={15}/>AI 剪辑赋能</h3>
          <p>{section.aiEditTakeaway}</p>
        </aside>
        {section.keyPoints && <ul className="flex flex-wrap gap-2">
          {section.keyPoints.map(point => <li key={point} className="rounded-full border border-strong px-3 py-1 text-xs text-secondary">{point}</li>)}
        </ul>}
      </div>
    </section>
  )
}

export function ChapterReader({
  chapter, completed, onBack, onToggleComplete, onNavigate, onJumpToCard, onJumpToTools,
  deviceModel = 'pocket-4p', focalUnit = 'zoom',
}: ChapterReaderProps) {
  const format = (text: string) => formatChapterText(text, deviceModel, focalUnit)
  const index = LEARNING_CHAPTERS.findIndex(item => item.id === chapter.id)
  const previous = LEARNING_CHAPTERS[index-1]
  const next = LEARNING_CHAPTERS[index+1]
  const related = SHOT_CARDS.filter(card => chapter.relatedCardIds?.includes(card.id))
  return (
    <article className="mx-auto max-w-2xl space-y-7">
      <header className="glass sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-10 -mx-1 flex items-center gap-2 border-b border-subtle py-2">
        <button type="button" onClick={onBack} aria-label="返回章节列表" className="grid size-11 place-items-center rounded-full hover:bg-elevated"><ArrowLeft size={20}/></button>
        <div className="text-xs text-secondary"><b className="font-mono-tech mr-2 text-rec-label">CH.{chapter.chapterNo}</b>{chapter.readingMinutes} 分钟</div>
        <button type="button" onClick={onToggleComplete} aria-pressed={completed}
          className="ml-auto flex min-h-11 items-center gap-1 rounded-xl bg-rec px-3 text-sm font-bold text-ink aria-pressed:bg-elevated aria-pressed:text-success">
          {completed ? <CircleCheck size={16}/> : <Check size={16}/>}{completed ? '已学' : '标记已学'}
        </button>
      </header>
      <div>
        <h1 className="text-2xl leading-snug font-bold sm:text-3xl">{format(chapter.title)}</h1>
        <p className="mt-3 leading-7 text-secondary">{format(chapter.subtitle)}</p>
        <DeviceBanner deviceModel={deviceModel}/>
      </div>
      {chapter.widget && chapter.widget !== 'troubleshooting' && <ChapterLab deviceModel={deviceModel} focalUnit={focalUnit} kind={chapter.widget}/>}
      {chapter.sections.map((section, i) => <ReadingSection key={section.id} deviceModel={deviceModel} section={getChapterSection(section, deviceModel, focalUnit)} number={i+1}/>)}
      {chapter.widget === 'troubleshooting' && <ChapterLab deviceModel={deviceModel} focalUnit={focalUnit} kind={chapter.widget} onJump={onJumpToTools}/>}
      {onJumpToCard && related.length > 0 && <section>
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Clapperboard size={18}/>跟着示例练一遍</h2>
        <div className="flex flex-wrap gap-2">
          {related.map(card => <button type="button" key={card.id} onClick={() => onJumpToCard(card.id)}
            className="flex min-h-11 items-center gap-2 rounded-full border border-strong bg-surface px-4 text-sm text-wide">
            {format(card.title)}<ArrowRight size={15}/>
          </button>)}
        </div>
      </section>}
      <nav aria-label="章节导航" className="flex justify-between gap-4 border-t border-strong pt-4 text-sm font-bold">
        {previous && <button type="button" className="flex min-h-11 items-center gap-2" onClick={() => onNavigate(previous.id)}><ArrowLeft size={16}/>上一章</button>}
        <button type="button" className="ml-auto flex min-h-11 items-center gap-2 text-rec-label" onClick={() => next ? onNavigate(next.id) : onBack()}>
          {next ? '下一章' : '返回目录'}<ArrowRight size={16}/>
        </button>
      </nav>
    </article>
  )
}
