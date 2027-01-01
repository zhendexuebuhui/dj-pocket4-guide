import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, Clock3, Scissors, SlidersHorizontal, Star, TriangleAlert } from 'lucide-react'
import { getCategoryLabel } from '../../data/categories'
import { LEARNING_CHAPTERS } from '../../data/chapters'
import { adaptShotParamsForDevice, formatFocalText, formatLensShort, resolveLensForDevice } from '../../data/deviceProfiles'
import type { DeviceModel, FocalUnit, ShotCard, ShotStep } from '../../types/guide'
import { TopDownDiagram } from '../diagrams/TopDownDiagram'

interface ShotDetailSheetProps {
  deviceModel?: DeviceModel
  focalUnit?: FocalUnit
  card: ShotCard
  favorite: boolean
  onToggleFavorite: () => void
  onClose: () => void
  onPrevious?: () => void
  onNext?: () => void
  onOpenChapter?: (chapterId: string) => void
}

const iconButton = 'grid size-11 shrink-0 place-items-center rounded-full hover:bg-elevated disabled:cursor-default disabled:opacity-30'
const sectionTitle = 'mb-3 flex items-center gap-2 text-base font-bold'

function phaseBarClass(phase: ShotStep['phase']) {
  switch (phase) {
    case '运镜':
      return 'bg-rec'
    case '节奏':
      return 'bg-tele'
    default:
      return 'bg-wide'
  }
}

function ShotContent({ card, onOpenChapter, deviceModel = 'pocket-4p', focalUnit = 'zoom' }:
  Pick<ShotDetailSheetProps, 'card' | 'onOpenChapter' | 'deviceModel' | 'focalUnit'>) {
  const [stepIndex, setStepIndex] = useState(0)
  const { steps, diagram } = card
  const params = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
  const format = (value: string) => formatFocalText(value, deviceModel, focalUnit)
  const totalSec = steps.reduce((sum, step) => sum + step.durationSec, 0)
  const readings = [
    ['镜头光圈', params.lensLabel],
    ['云台与跟拍速度', params.gimbalLabel],
    ['分辨率与帧率', `${params.resolution} ${params.fps}fps`],
    ['快门', params.shutterLabel],
    ['ISO', params.isoLabel],
    ['白平衡', params.wbLabel],
    ['色彩模式', params.colorProfile],
    ['ND 滤镜', params.ndLabel],
    [params.activeTrackLabel, params.activeTrack ? '开启' : '关闭'],
  ]
  const lensColor = params.lens === 'tele-60mm' ? 'text-tele' : 'text-wide'
  return (
    <div className="space-y-7 px-4 pt-5 pb-8 sm:px-6">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-secondary">
          <span className="text-rec-label">{card.difficulty}</span>
          <span>·</span><span className="text-success">{card.aiRole}</span>
          <span className="flex items-center gap-1"><Clock3 size={13} />{card.durationHint}</span>
        </div>
        <h2 id="shot-title" className="mt-2 text-xl font-bold sm:text-2xl">{format(card.title)}</h2>
        <p className="mt-2 text-sm leading-6 text-secondary">{format(card.summary)}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[1.1fr_1fr]">
        <figure className="min-w-0">
          <TopDownDiagram
            deviceModel={deviceModel}
            focalUnit={focalUnit}
            diagram={diagram}
            lens={params.lens}
            interactive
            activeStepIndex={stepIndex}
            onActiveStepChange={setStepIndex}
            className="overflow-hidden rounded-2xl border border-strong"
          />
          <figcaption className="mt-2 text-sm leading-6 text-secondary">{format(diagram.description)}</figcaption>
        </figure>

        <section>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="text-base font-bold">运镜流程时间轴</h3>
            <span className="font-mono-tech text-xs font-semibold text-secondary">共 {totalSec}s</span>
          </div>

          <div
            role="group"
            aria-label="运镜时间比例轴"
            data-part="proportional-timeline"
            className="mb-4 flex gap-1.5"
          >
            {steps.map((step, idx) => {
              const active = idx === stepIndex
              return (
                <button
                  key={`${step.phase}-${idx}`}
                  type="button"
                  aria-pressed={active}
                  aria-label={`${step.phase} ${step.durationSec}秒`}
                  style={{ flexGrow: step.durationSec, flexBasis: 0 }}
                  onClick={() => setStepIndex(idx)}
                  className="group flex min-h-11 min-w-0 flex-col justify-end gap-1.5 rounded-lg px-1 py-1 text-left hover:bg-elevated/60"
                >
                  <span className="flex items-baseline justify-between gap-1 truncate text-[11px] leading-none">
                    <span className={`truncate font-bold ${active ? 'text-primary' : 'text-secondary'}`}>
                      {step.phase}
                    </span>
                    <span className={`font-mono-tech shrink-0 ${active ? 'font-bold text-rec-label' : 'text-muted'}`}>
                      {step.durationSec}s
                    </span>
                  </span>
                  <span
                    className={`block h-2 w-full rounded-full transition-opacity ${phaseBarClass(step.phase)} ${active ? 'opacity-100' : 'opacity-30 group-hover:opacity-60'}`}
                  />
                </button>
              )
            })}
          </div>

          <ol className="divide-y divide-subtle border-y border-subtle">
            {steps.map((step, idx) => (
              <li key={step.phase}>
                <button
                  type="button"
                  aria-pressed={idx === stepIndex}
                  onClick={() => setStepIndex(idx)}
                  className="w-full border-l-2 border-transparent py-3 pr-2 pl-3 text-left hover:bg-elevated/40 aria-pressed:border-l-rec aria-pressed:bg-rec/5"
                >
                  <span className="flex items-baseline gap-2 text-sm font-bold">
                    <span className="shrink-0 text-rec-label">{step.phase}</span>
                    <span className="text-primary">{format(step.title)}</span>
                    <span className="font-mono-tech ml-auto text-xs text-secondary">{step.durationSec}s</span>
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-secondary">{format(step.instruction)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section>
        <h3 className={sectionTitle}>
          <SlidersHorizontal size={17} className="text-rec-label" />
          {deviceModel === 'pocket-4p' ? 'Pocket 4P' : 'Pocket 4'} 开拍参数
        </h3>
        {params.adaptationNote && (
          <p className="mb-3 border-l-2 border-wide bg-wide/5 py-2 pr-3 pl-3.5 text-sm leading-6 text-wide">
            {params.adaptationNote}
          </p>
        )}
        <dl className="grid grid-cols-2 border-y border-subtle sm:grid-cols-3">
          {readings.map(([name, reading], i) => (
            <div
              key={name}
              className={`border-b border-subtle py-3 pr-3 ${i === 0 ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <dt className="text-xs font-medium text-secondary">{name}</dt>
              <dd className={`font-mono-tech mt-1 text-sm font-bold sm:text-base ${i === 0 ? lensColor : 'text-primary'}`}>
                {reading}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <aside className="border-l-2 border-warm bg-warm/5 py-3 pr-4 pl-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-warm">
            <TriangleAlert size={16} />现场避坑提醒
          </h3>
          <p className="mt-1.5 text-sm leading-6 text-primary">{format(card.pitfall)}</p>
        </aside>
        <aside className="border-l-2 border-success bg-success/5 py-3 pr-4 pl-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-success">
            <Scissors size={16} />下一镜怎么接
          </h3>
          <p className="mt-1.5 text-sm leading-6 text-primary">{format(card.editingTip)}</p>
        </aside>
      </div>

      {!!card.relatedChapterIds?.length && (
        <section>
          <h3 className={sectionTitle}><BookOpen size={17} />相关系统学习章节</h3>
          <div className="divide-y divide-subtle border-y border-subtle">
            {card.relatedChapterIds.map((id) => {
              const chapter = LEARNING_CHAPTERS.find((item) => item.id === id)
              if (!chapter) return null
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!onOpenChapter}
                  onClick={() => onOpenChapter?.(id)}
                  className="flex min-h-12 w-full items-center gap-3 px-2 py-3 text-left text-sm font-semibold enabled:hover:bg-elevated/60 disabled:cursor-default"
                >
                  <span className="font-mono-tech text-rec-label">{chapter.chapterNo}</span>
                  {format(chapter.title)}
                  {onOpenChapter && <ArrowUpRight className="ml-auto shrink-0 text-secondary" size={16} />}
                </button>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

export function ShotDetailSheet({
  deviceModel = 'pocket-4p', focalUnit = 'zoom', card, favorite, onClose, onToggleFavorite, onPrevious, onNext, onOpenChapter,
}: ShotDetailSheetProps) {
  const panel = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButton.current?.focus({ preventScroll: true })
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        close.current()
      }
      if (event.key !== 'Tab' || !panel.current) return
      const controls = panel.current.querySelectorAll<HTMLElement>('button:enabled, input:enabled')
      const first = controls[0]
      const last = controls[controls.length - 1]
      const edge = event.shiftKey ? first : last
      if (document.activeElement === edge || !panel.current.contains(document.activeElement)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => { if (panel.current) panel.current.scrollTop = 0 }, [card.id])

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm sm:p-5"
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="shot-title" ref={panel}
        className="safe-bottom h-dvh w-full max-w-4xl overflow-y-auto overscroll-contain bg-canvas text-primary shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl sm:border sm:border-strong">
        <header className="glass safe-top sticky top-0 z-10 border-b border-subtle">
          <div className="flex min-h-14 items-center px-1.5 sm:gap-1 sm:px-4">
            <button type="button" aria-label="关闭详情" ref={closeButton} className={iconButton} onClick={onClose}><ArrowLeft size={20} /></button>
            <div className="mr-auto min-w-0 px-1 text-xs font-bold sm:flex sm:items-center sm:gap-3 sm:text-sm">
              <p className="truncate">{getCategoryLabel(card.categoryId)}</p>
              <p className={`font-mono-tech truncate ${resolveLensForDevice(card.params.lens, deviceModel) === 'tele-60mm' ? 'text-tele' : 'text-wide'}`}>
                {formatLensShort(card.params.lens, deviceModel, focalUnit)}
              </p>
            </div>
            <button type="button" className={iconButton} aria-label="上一张" disabled={!onPrevious} onClick={onPrevious}><ChevronLeft size={20} /></button>
            <button type="button" className={iconButton} aria-label="下一张" disabled={!onNext} onClick={onNext}><ChevronRight size={20} /></button>
            <button type="button" className={iconButton + ' aria-pressed:text-warm'} aria-pressed={favorite}
              aria-label={favorite ? '取消收藏' : '收藏'} onClick={onToggleFavorite}>
              <Star size={19} fill={favorite ? 'currentColor' : 'none'} />
            </button>
          </div>
        </header>
        <ShotContent deviceModel={deviceModel} focalUnit={focalUnit} key={card.id} card={card} onOpenChapter={onOpenChapter} />
      </div>
    </div>
  )
}
