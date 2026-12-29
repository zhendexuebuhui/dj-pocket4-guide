// Render the exact PWA Lucide paths at build time. No SVG or React DOM in the mini program.
const fs = require('node:fs')
const path = require('node:path')
const web = require('node:module').createRequire(path.resolve(__dirname, '../../package.json'))
const { createElement } = web('react')
const { renderToStaticMarkup } = web('react-dom/server')
const lucide = web('lucide-react')
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const css = fs.readFileSync(path.resolve(__dirname, '../../src/index.css'), 'utf8')
const icons = {
  cards: 'Clapperboard', learn: 'BookOpen', tools: 'SlidersHorizontal',
  sun: 'Sun', moon: 'Moon', search: 'Search', empty: 'SearchX', star: 'Star', saved: 'Star',
  warning: 'TriangleAlert', alert: 'CircleAlert', scissors: 'Scissors', settings: 'SlidersHorizontal',
  play: 'Play', pause: 'Pause', check: 'Check', done: 'CircleCheck', reset: 'RotateCcw',
  left: 'ChevronLeft', right: 'ChevronRight', up: 'ChevronUp', down: 'ChevronDown',
  external: 'ArrowUpRight', arrow: 'ArrowRight', clock: 'Clock3', pointer: 'MousePointerClick',
  book: 'BookOpen', board: 'Clapperboard', favorite: 'Star',
}
const tones = {
  sun: 'text-primary', moon: 'text-primary', favorite: 'text-primary', book: 'text-primary', board: 'text-primary',
  saved: 'accent-amber', warning: 'accent-amber', alert: 'accent-amber', scissors: 'accent-emerald',
  done: 'accent-emerald', settings: 'rec-label', pointer: 'rec-label',
  play: 'ink', pause: 'ink', check: 'ink', arrow: 'ink',
}
async function renderIcons(emit) {
  for (const theme of ['dark', 'daylight']) {
    const block = css.split('[data-theme="' + theme + '"] {')[1].split('}')[0]
    const tokens = Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1],m[2]]))
    tokens.ink = '#0A0B0E'
    tokens['rec-label'] = tokens['rec-label'].replace('var(--accent-rec)', tokens['accent-rec'])
    for (const [name, component] of Object.entries(icons)) {
      if ((name === 'sun' && theme === 'daylight') || (name === 'moon' && theme === 'dark')) continue
      const tab = ['cards','learn','tools'].includes(name)
      for (const active of tab ? [false, true] : [false]) {
        const color = tokens[active ? 'rec-label' : tones[name] || 'text-secondary']
        const size = tab ? 81 : 60
        const fill = ['saved','play','pause'].includes(name) ? color : 'none'
        const svg = renderToStaticMarkup(createElement(lucide[component], { size, color, fill }))
        const canvas = createCanvas(size, size)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(await loadImage(Buffer.from(svg)), 0, 0)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = color
        ctx.fillRect(0, 0, size, size)
        const file = name + (theme === 'daylight' ? '-day' : '') + (active ? '-on' : '') + '.png'
        emit(file, canvas.toBuffer('image/png'))
      }
    }
  }
}
module.exports = renderIcons
if (require.main === module) {
  renderIcons((file, png) => fs.writeFileSync(path.resolve(__dirname, '../src/icons', file), png))
}

