import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ShotCard } from '@shared/types/guide'
import { adaptShotParamsForDevice } from '@shared/data/deviceProfiles'
import { useSurface } from '../../components/useSurface'
import { paintDiagram } from '../../components/paintDiagram'
import { useGuide } from '../../state'
import { themes } from '../../theme'

export const previewId = 'card-preview-source'

// Prefer short temporary paths so a filter change never resends all preview PNGs in setData.
async function snapshot(node: Taro.Canvas) {
  try {
    const result = await Taro.canvasToTempFilePath({
      canvas: node, fileType: 'png', destWidth: node.width, destHeight: node.height,
    })
    if (result.tempFilePath) return result.tempFilePath
  } catch { /* Some base libraries only support direct export on Canvas 2D. */ }
  const src = node.toDataURL('image/png', 1)
  if (!src.startsWith('data:image/png;base64,')) throw new Error('Empty preview')
  return src
}

export function usePreviews(cards: readonly ShotCard[], heroId?: string) {
  const { theme, deviceModel, focalUnit } = useGuide()
  const surface = useSurface(previewId, true, 205, 2)
  const [visible, setVisible] = useState(true)
  useDidHide(() => setVisible(false))
  useDidShow(() => setVisible(true))

  // Only keep short native paths across settings (43 cards × 8 configurations).
  // Scope legacy data URLs to this list so a filter change cannot resend them all.
  const paths = useRef(new Map<string, string>())
  const key = [theme, deviceModel, focalUnit].join('|')
  const cacheKey = (id: string) => id + '|' + key + (id === heroId ? '|hero' : '')
  const cache = useMemo(() => {
    const urls = new Map<string, string>()
    for (const card of cards) {
      const src = paths.current.get(cacheKey(card.id))
      if (src) urls.set(card.id, src)
    }
    return urls
  }, [cards, key, heroId])
  const [, refresh] = useState(0)
  const pending = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    if (!surface || !visible) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const queue = cards.filter(card => !cache.has(card.id))
    const { node, ctx } = surface

    async function batch(limit: number) {
      let changed = false
      for (const card of queue.splice(0, limit)) {
        if (cancelled) return
        const { lens } = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
        const isHero = card.id === heroId
        try {
          paintDiagram(ctx, {
            diagram: card.diagram, lens, mode: '3d', rotation: 0, time: 0, deviceModel, focalUnit,
            compact: true, showHeightOsd: isHero,
          }, themes[theme])
          const src = await snapshot(node)
          if (cancelled) return
          if (!src.startsWith('data:')) paths.current.set(cacheKey(card.id), src)
          cache.set(card.id, src)
          changed = true
        } catch (error) {
          console.warn('Preview export failed', card.id, error)
        }
      }
      if (changed) refresh(n => n + 1)
      if (queue.length) timer = setTimeout(() => { pending.current = batch(3) }, 16)
    }
    // A previous export may still be reading the same native node after a filter change.
    pending.current = pending.current.then(() => batch(6))
    return () => { cancelled = true; clearTimeout(timer) }
  }, [surface, visible, cards, cache, key, heroId, theme, deviceModel, focalUnit])

  return cache
}

