import Taro, { useResize } from '@tarojs/taro'
import { useEffect, useState } from 'react'

interface Surface {
  node: Taro.Canvas
  ctx: CanvasRenderingContext2D
  width: number
}

export function useSurface(id: string, compact: boolean, heightUnits = 205, fixedDpr?: number) {
  const [surface, setSurface] = useState<Surface>()
  const [revision, resize] = useState(0)
  useResize(() => { if (!fixedDpr) resize(n => n + 1) })
  useEffect(() => {
    let disposed = false
    let retry: ReturnType<typeof setTimeout>
    function measure(attempt = 0) {
      if (disposed) return
      Taro.createSelectorQuery().select('#' + id).fields({ node: true, size: true }).exec(result => {
        if (disposed) return
        const { node, width, height } = result?.[0] ?? {}
        if (!node || !width || !height) {
          if (attempt < 5) retry = setTimeout(() => measure(attempt + 1), 80)
          return
        }
        const dpr = fixedDpr ?? Math.min(Taro.getWindowInfo().pixelRatio || 1, compact ? 2 : 3)
        node.width = Math.round(width * dpr)
        node.height = Math.round(height * dpr)
        const ctx = node.getContext('2d')
        ctx.scale(node.width / 320, node.height / heightUnits)
        setSurface({ node, ctx, width })
      })
    }
    Taro.nextTick(() => measure())
    return () => { disposed = true; clearTimeout(retry) }
  }, [id, compact, revision, heightUnits, fixedDpr])
  return surface
}
