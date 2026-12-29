import { defineConfig } from '@tarojs/cli'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const shared = resolve(__dirname, '../../src')
const css = readFileSync(resolve(shared, 'index.css'), 'utf8')

// Both WXSS and Canvas consume the same resolved CSS custom properties.
function palette(theme: string) {
  const block = css.split(`[data-theme="${theme}"] {`)[1]?.split('}')[0]
  if (!block) throw new Error(`Missing theme: ${theme}`)
  const tokens = Object.fromEntries(
    Array.from(block.matchAll(/--([\w-]+):\s*([^;]+);/g), m => [m[1]!, m[2]!]),
  )
  for (const key of Object.keys(tokens)) {
    tokens[key] = tokens[key]!.replace(/var\(--([\w-]+)\)/g, (_, ref) => tokens[ref]!)
  }
  return tokens
}

export default defineConfig({
  projectName: 'pocket-shoot-guide',
  designWidth: 750,
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'react',
  compiler: 'vite',
  copy: { options: {}, patterns: [{ from: 'src/icons', to: 'dist/icons' }] },
  alias: { '@shared': shared },
  defineConstants: {
    POCKET_THEMES: JSON.stringify({ dark: palette('dark'), daylight: palette('daylight') }),
  },
  mini: {
    postcss: { pxtransform: { enable: false }, htmltransform: { enable: false } },
  },
})
