import { ArrowLeft, ArrowRight, Check, CircleCheck, Clapperboard, Scissors } from 'lucide-react'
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
      <TroubleshootingList {...camera} />
      {onJump && (
        <button type="button" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-rec font-bold text-ink" onClick={onJump}>
          打开现场工具 <ArrowRight size={17} />
        </button>
      )}
    </div>
  )
  const { title, Widget } = labs[kind]
  return (
    <section className="rounded-2xl border border-subtle bg-surface p-4 sm:p-5">
      <h2 className="mb-4 text-base font-bold text-primary">{title}</h2>
      {kind === 'six-shot-coverage' && camera.deviceModel === 'pocket-4' && (
        <p className="mb-3 text-sm leading-6 text-secondary">
          在标准版上拍第 03、05 镜时，用 {camera.focalUnit === 'zoom' ? '2×' : '40mm'} 无损裁切，走近一些，让杯口或人物表情填满画面。
        </p>
      )}
      <Widget {...camera} />
    </section>
  )
}

function ReadingSection({ section, number, deviceModel }: { section: ChapterSection; number: number; deviceModel: DeviceModel }) {
  const { comparison } = section
  return (
    <section className="space-y-5 border-t border-subtle pt-6">
      <h2 className="flex gap-3 text-lg leading-7 font-bold sm:text-xl">
        <span className="font-mono-tech text-rec-label">0{number}</span>{section.title}
      </h2>
      <div className="space-y-5 text-[15px] leading-7">
        <div className="border-l-2 border-strong pl-4">
          <h3 className="mb-1 text-xs font-bold tracking-wide text-secondary">通用影视原理</h3>
          <p className="text-primary">{section.universalPrinciple}</p>
        </div>

        <div className="border-l-2 border-rec pl-4">
          <h3 className="mb-1.5 text-xs font-bold tracking-wide text-rec-label">
            {deviceModel === 'pocket-4p' ? 'Pocket 4P 双摄' : 'Pocket 4 单摄'}实操
          </h3>
          {section.menuPath && (
            <p className="font-mono-tech mb-2 inline-block rounded-md border border-tele/30 bg-tele/5 px-2 py-0.5 text-xs leading-5 text-tele">
              {section.menuPath}
            </p>
          )}
          <p className="text-primary">{section.pocket4pPractice}</p>
        </div>

        {comparison && (
          <div className="overflow-x-auto">
            <table className="w-full table-fixed border-y border-subtle text-left text-xs leading-5 sm:text-sm">
              <thead>
                <tr className="border-b border-strong text-secondary">
                  <th scope="col" className="w-[26%] py-2.5 pr-2 font-semibold">对照</th>
                  {comparison.headings.map(label => (
                    <th key={label} scope="col" className="py-2.5 px-2 font-semibold text-primary">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {comparison.rows.map(row => (
                  <tr key={row.label}>
                    <th scope="row" className="py-2.5 pr-2 font-semibold text-primary">{row.label}</th>
                    <td className="py-2.5 px-2 text-secondary">{row.left}</td>
                    <td className="py-2.5 px-2 text-secondary">{row.right}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <aside className="border-l-2 border-success bg-success/5 py-2.5 pr-3 pl-4">
          <h3 className="mb-1 flex items-center gap-1.5 text-xs font-bold text-success">
            <Scissors size={14} />剪辑怎么接
          </h3>
          <p className="text-primary">{section.aiEditTakeaway}</p>
        </aside>

        {section.keyPoints && (
          <ul className="flex flex-wrap gap-2 pt-1">
            {section.keyPoints.map(point => (
              <li key={point} className="rounded-md bg-elevated px-2.5 py-1 text-xs font-medium text-secondary">
                {point}
              </li>
            ))}
          </ul>
        )}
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
  const previous = LEARNING_CHAPTERS[index - 1]
  const next = LEARNING_CHAPTERS[index + 1]
  const related = SHOT_CARDS.filter(card => chapter.relatedCardIds?.includes(card.id))
  return (
    <article className="mx-auto max-w-2xl space-y-7">
      <header className="glass sticky top-[calc(4rem+env(safe-area-inset-top,0px))] z-10 -mx-1 flex items-center gap-2 border-b border-subtle py-2">
        <button type="button" onClick={onBack} aria-label="返回章节列表" className="grid size-11 place-items-center rounded-full hover:bg-elevated">
          <ArrowLeft size={20} />
        </button>
        <div className="text-xs font-semibold text-secondary">
          <b className="font-mono-tech mr-2 text-rec-label">CH.{chapter.chapterNo}</b>
          {chapter.badge}
        </div>
        <button
          type="button"
          onClick={onToggleComplete}
          aria-pressed={completed}
          className="ml-auto flex min-h-11 items-center gap-1 rounded-xl bg-rec px-3.5 text-sm font-bold text-ink aria-pressed:bg-elevated aria-pressed:text-success"
        >
          {completed ? <CircleCheck size={16} /> : <Check size={16} />}{completed ? '已学' : '标记已学'}
        </button>
      </header>
      <div>
        <h1 className="text-2xl leading-snug font-bold sm:text-3xl">{format(chapter.title)}</h1>
        <p className="mt-3 leading-7 text-secondary">{format(chapter.subtitle)}</p>
      </div>
      {chapter.widget && chapter.widget !== 'troubleshooting' && (
        <ChapterLab deviceModel={deviceModel} focalUnit={focalUnit} kind={chapter.widget} />
      )}
      {chapter.sections.map((section, i) => (
        <ReadingSection key={section.id} deviceModel={deviceModel} section={getChapterSection(section, deviceModel, focalUnit)} number={i + 1} />
      ))}
      {chapter.widget === 'troubleshooting' && (
        <ChapterLab deviceModel={deviceModel} focalUnit={focalUnit} kind={chapter.widget} onJump={onJumpToTools} />
      )}
      {onJumpToCard && related.length > 0 && (
        <section className="border-t border-subtle pt-6">
          <h2 className="mb-3 flex items-center gap-2 font-bold"><Clapperboard size={18} />跟着示例练一遍</h2>
          <div className="flex flex-wrap gap-2">
            {related.map(card => (
              <button
                type="button"
                key={card.id}
                onClick={() => onJumpToCard(card.id)}
                className="flex min-h-11 items-center gap-2 rounded-full border border-strong bg-surface px-4 text-sm font-semibold text-wide hover:bg-elevated"
              >
                {format(card.title)}<ArrowRight size={15} />
              </button>
            ))}
          </div>
        </section>
      )}
      <nav aria-label="章节导航" className="flex justify-between gap-4 border-t border-strong pt-4 text-sm font-bold">
        {previous && (
          <button type="button" className="flex min-h-11 items-center gap-2" onClick={() => onNavigate(previous.id)}>
            <ArrowLeft size={16} />上一章
          </button>
        )}
        <button type="button" className="ml-auto flex min-h-11 items-center gap-2 text-rec-label" onClick={() => next ? onNavigate(next.id) : onBack()}>
          {next ? '下一章' : '返回目录'}<ArrowRight size={16} />
        </button>
      </nav>
    </article>
  )
}
