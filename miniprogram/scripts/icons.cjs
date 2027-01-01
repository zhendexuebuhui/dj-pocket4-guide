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
  'cards-ink': 'Clapperboard', 'learn-ink': 'BookOpen', 'tools-ink': 'SlidersHorizontal',
  sun: 'Sun', moon: 'Moon', search: 'Search', 'search-rec': 'Search', close: 'X', empty: 'SearchX',
  aperture: 'Aperture', 'aperture-wide': 'Aperture', 'aperture-tele': 'Aperture',
  star: 'Star', saved: 'Star', favorite: 'Star',
  warning: 'TriangleAlert', alert: 'CircleAlert', scissors: 'Scissors', settings: 'SlidersHorizontal',
  play: 'Play', pause: 'Pause', check: 'Check', done: 'CircleCheck', reset: 'RotateCcw',
  left: 'ChevronLeft', right: 'ChevronRight', up: 'ChevronUp', down: 'ChevronDown',
  external: 'ArrowUpRight', arrow: 'ArrowRight', clock: 'Clock3',
  pointer: 'MousePointerClick', 'pointer-wide': 'MousePointerClick',
  book: 'BookOpen', board: 'Clapperboard',
  traffic: 'Car', 'traffic-on': 'Car',
  clouds: 'Cloud', 'clouds-on': 'Cloud',
  sunset: 'Sunrise', 'sunset-on': 'Sunrise',
  walk: 'Footprints', 'walk-on': 'Footprints',
  zap: 'Zap', 'sun-warm': 'Sun', 'sliders-warm': 'Sliders',
  'footprints-warm': 'Footprints', 'crosshair-warm': 'Crosshair', 'wind-warm': 'Wind',
}
const tones = {
  sun: 'text-primary', moon: 'text-primary', favorite: 'text-primary', book: 'text-primary', board: 'text-primary',
  'search-rec': 'rec-label', 'aperture-wide': 'accent-cyan', 'aperture-tele': 'accent-tele',
  'pointer-wide': 'accent-cyan',
  'traffic-on': 'rec-label', 'clouds-on': 'rec-label', 'sunset-on': 'rec-label', 'walk-on': 'rec-label',
  saved: 'accent-amber', warning: 'accent-amber', alert: 'accent-amber',
  zap: 'accent-amber', 'sun-warm': 'accent-amber', 'sliders-warm': 'accent-amber',
  'footprints-warm': 'accent-amber', 'crosshair-warm': 'accent-amber', 'wind-warm': 'accent-amber',
  scissors: 'accent-emerald', done: 'accent-emerald', settings: 'rec-label', pointer: 'rec-label',
  play: 'ink', pause: 'ink', check: 'ink', arrow: 'ink',
  'cards-ink': 'ink', 'learn-ink': 'ink', 'tools-ink': 'ink',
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

