// Exercise the compiled Taro pages in Node with a minimal WeChat API surface.
// This checks page data and drawing calls. Device layout and gestures still need a simulator.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const dist = path.resolve(__dirname, '../dist')
const config = require('../dist/app.json')
const pages = []
const labels = []
let store = '{corrupt'
let app
let destination
let drawings = 0
let exportsCount = 0
let exporting = false
let tabStyle
const tabItems = []
const { createCanvas, loadImage } = require('@napi-rs/canvas')
const { createHash } = require('node:crypto')
const raster = createCanvas(640, 410)
const previewImages = new Map()
const digest = buffer => createHash('sha256').update(buffer).digest('hex')
const wxss = fs.readFileSync(path.join(dist, 'app-origin.wxss'), 'utf8')
assert.match(wxss, /\.selected,\.play,\.slot\{background:var\(--accent-rec\);color:var\(--ink\)/)
assert.match(wxss, /\.vf-corners::?after\{[^}]*15px 2px/)
assert.match(wxss, /\.beat\.current\{border-left-color:var\(--accent-rec\)/)
assert.match(wxss, /\.result\{[^}]*color:var\(--rec-label\)/)
assert.match(wxss, /\.monitor\{[^}]*padding-top:64\.0625%/)
assert.match(wxss, /\.rec-dot\{[^}]*background:var\(--accent-rec\)/)
assert.match(wxss, /\.utab\.active\{[^}]*border-bottom-color:var\(--text-primary\)/)
assert.match(wxss, /\.led-seg\.on\{background:var\(--accent-emerald\)/)
assert.match(wxss, /\.timeline-track\{display:flex/)
assert.match(wxss, /\.control\.fov-card\.wide\.selected\{border-color:var\(--accent-cyan\)/)
assert.match(wxss, /\.shutter-disc\{/)
assert.match(wxss, /\.filmstrip\{/)
assert.match(wxss, /\.gimbal-axis\{/)
assert.match(wxss, /\.rescue-card\{/)
assert.doesNotMatch(wxss, /\.hot-badge/)
assert.equal(config.tabBar.custom, true)
assert.equal(config.tabBar.selectedColor, '#FF6A2B')
assert.deepEqual(config.tabBar.list.map(t => t.text), ['快速示例', '系统学习', '现场工具'])
for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
  const f = path.join(dist, 'custom-tab-bar/index' + ext)
  assert.ok(fs.statSync(f).size > 0, 'custom-tab-bar/index' + ext)
}
const tabWxss = fs.readFileSync(path.join(dist, 'custom-tab-bar/index.wxss'), 'utf8')
assert.match(tabWxss, /\.island-nav\{[^}]*border-radius:\s*9999px/)
assert.match(tabWxss, /\.island-item\.active\{[^}]*background:\s*var\(--accent-rec\)/)
for (const key of ['cards', 'learn', 'tools']) {
  assert.ok(fs.statSync(path.join(dist, 'icons', key + '-ink.png')).size > 0, key + '-ink.png')
}

async function checkIcons() {
  for (const name of ['cards','learn','tools']) {
    for (const [suffix, color] of [['','#98A2B3'],['-on','#FF6A2B'],['-day','#3E4554'],['-day-on','#AC3700']]) {
      const image = await loadImage(path.join(dist, 'icons', name + suffix + '.png'))
      assert.deepEqual([image.width,image.height], [81,81])
      const surface = createCanvas(81,81).getContext('2d')
      surface.drawImage(image, 0, 0)
      const pixels = surface.getImageData(0,0,81,81).data
      let opaque = 0, edge = 0
      const rgb = Buffer.from(color.slice(1), 'hex')
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i+3] === 255) {
          opaque++
          // Premultiplied antialiasing can round a channel at stroke intersections.
          assert.ok(rgb.every((v, channel) => Math.abs(v - pixels[i + channel]) <= 1), name + suffix)
        } else if (pixels[i+3]) edge++
      }
      assert.ok(opaque > 500 && edge > 50, name + ' empty or aliased')
    }
  }
  for (const file of fs.readdirSync(path.resolve(__dirname, '../src/icons'))) {
    assert.ok(fs.readFileSync(path.resolve(__dirname, '../src/icons', file)).equals(fs.readFileSync(path.join(dist, 'icons', file))))
  }
}

function checkFile(file) {
  assert.ok(fs.statSync(path.join(dist, file)).size > 0, file)
}
for (const file of ['app.js', 'app.wxss', 'app.json', 'base.wxml']) checkFile(file)
for (const route of config.pages) {
  for (const ext of ['.js', '.json', '.wxml']) checkFile(route + ext)
}
assert.deepEqual(config.pages, ['cards','learn','tools','detail','chapter'].map(name => 'pages/' + name + '/index'))
assert.equal(config.tabBar.list.length, 3)
for (const tab of config.tabBar.list) {
  assert.ok(config.pages.includes(tab.pagePath))
  checkFile(tab.iconPath)
  checkFile(tab.selectedIconPath)
}

const context = new Proxy({}, {
  set: (target, key, value) => {
    if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key))
    return Reflect.set(target, key, value)
  },
  get: (_, method) => (...args) => {
    for (const arg of args) {
      if (typeof arg === 'number') assert.ok(Number.isFinite(arg), method + ' received a non-finite coordinate')
    }
    if (method === 'fillText') labels.push(args[0])
    if (method === 'fillRect') drawings++
    if (method === 'createLinearGradient') return { addColorStop() {} }
  },
})

function checkDiagrams(style) {
  // Bundle the pure painter with the same alias as Taro. Exercise all views
  // without waiting for real-time playback or exposing a test API in dist.
  const { buildSync } = require('esbuild')
  const result = buildSync({
    absWorkingDir: path.resolve(__dirname, '..'),
    entryPoints: ['src/components/paintDiagram.ts'],
    alias: { '@shared': path.resolve(__dirname, '../../src') },
    write: false, platform: 'node', bundle: true, format: 'cjs',
  })
  const mod = { exports: {} }
  new Function('module', result.outputFiles[0].text)(mod)
  const colors = Object.fromEntries([...style.matchAll(/--([\w-]+):\s*([^;]+)/g)].map(m => [m[1],m[2]]))
  assert.ok(colors['accent-cyan'])
  const { SHOT_CARDS } = require('../dist/common.js')
  assert.equal(SHOT_CARDS.length, 43)
  let count = 0
  for (const { diagram, steps, params } of SHOT_CARDS) {
    assert.deepEqual(diagram.camera.filter(f => f.label).map(f => f.label), steps.map(s => s.phase))
    for (const deviceModel of ['pocket-4','pocket-4p']) {
      for (const focalUnit of ['mm','zoom']) {
        for (const mode of ['2d','3d']) {
          for (const t of [0,.25,.5,.75,1]) {
            labels.length = 0
            mod.exports.paintDiagram(context, {
              diagram, lens: params.lens, time: t * diagram.camera.at(-1).timeSec,
              mode, rotation: t * 180, deviceModel, focalUnit,
            }, colors)
            assert.ok(labels.includes(mode === '3d' ? '3D 透视' : '2D 俯视'))
            count++
          }
        }
      }
    }
  }
  // Verify compact list mode omits top pill badge text while keeping lens OSD
  labels.length = 0
  const hero = SHOT_CARDS.find(c => c.id === 'p1-hero-orbit')
  mod.exports.paintDiagram(context, {
    diagram: hero.diagram, lens: hero.params.lens, time: 0, mode: '3d', rotation: 0,
    deviceModel: 'pocket-4p', focalUnit: 'zoom', compact: true, showHeightOsd: true,
  }, colors)
  assert.ok(!labels.includes('3D 透视'), 'Compact diagram must omit 3D pill')
  if (hero.diagram.elevationNote) assert.ok(labels.includes(hero.diagram.elevationNote), 'Hero OSD height missing')
  console.log(count + ' finite Canvas drawings across ' + SHOT_CARDS.length + ' cards')
}
const canvas = {
  getContext: type => { assert.equal(type, '2d'); return context },
  requestAnimationFrame: callback => setTimeout(callback, 16),
  cancelAnimationFrame: clearTimeout,
}
const query = {
  select(selector) { this.preview = selector === '#card-preview-source'; return this },
  fields() { return this },
  exec(callback) { callback([{ node: this.preview ? raster : canvas, width: 320, height: 205 }]) },
}
const success = options => options.success?.({})
global.wx = {
  getStorageSync: () => store,
  setStorageSync: (_, value) => { store = value },
  getWindowInfo: () => ({ pixelRatio: 2, windowWidth: 375 }),
  getSystemInfoSync: () => ({ platform: 'devtools', pixelRatio: 2, windowWidth: 375 }),
  createSelectorQuery: () => query,
  nextTick: setImmediate,
  getAppBaseInfo: () => ({ SDKVersion: '3.9.0' }),
  canIUse: () => true,
  canvasToTempFilePath(options) {
    assert.equal(options.canvas, raster)
    assert.equal(exporting, false, 'Overlapping preview exports')
    assert.deepEqual([options.destWidth, options.destHeight], [640,410])
    exporting = true
    const id = ++exportsCount
    const png = raster.toBuffer('image/png')
    previewImages.set('wxfile://tmp/shot-' + id + '.png', digest(png))
    setImmediate(() => {
      exporting = false
      if (id === 2) options.fail({ errMsg: 'mock export failure' })
      else options.success({ tempFilePath: 'wxfile://tmp/shot-' + id + '.png' })
    })
  },
  setTabBarStyle(options) { tabStyle = options; success(options) },
  setTabBarItem(options) {
    tabItems[options.index] = options
    checkFile(options.iconPath)
    checkFile(options.selectedIconPath)
    success(options)
  },
  setNavigationBarColor: success,
  setBackgroundColor: success,
  navigateTo(options) { destination = options.url; success(options) },
  redirectTo(options) { destination = options.url; success(options) },
  switchTab(options) { destination = options.url; success(options) },
}
global.getCurrentPages = () => pages
global.getApp = () => app
global.App = value => { app = value }
global.Page = page => pages.push(page)
global.Component = () => {}
require('../dist/app.js')

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(predicate, message) {
  for (let i = 0; i < 240; i++) {
    if (predicate()) return
    await wait(30)
  }
  console.log(store,labels.slice(-15))
  assert.fail(message)
}

async function load(route, options = {}) {
  labels.length = 0
  const file = path.join(dist, route + '.js')
  delete require.cache[file]
  require(file)
  const page = pages.at(-1)
  page.route = route
  page.options = options
  const updates = []
  // Apply incremental Taro setData paths so tests interact with the current view.
  const state = { root: {} }
  page.setData = (data, callback) => {
    assert.ok(Buffer.byteLength(JSON.stringify(data)) < 1024 * 1024, 'Oversized setData')
    updates.push(data)
    for (const [key, value] of Object.entries(data)) {
      const keys = key.match(/[^.[\]]+/g)
      const last = keys.pop()
      const parent = keys.reduce((obj, part) => obj[part] ??= {}, state)
      parent[last] = structuredClone(value)
    }
    callback?.()
  }
  await page.onLoad(options)
  page.onShow()
  page.onReady()
  await until(() => updates.some(data => data['root.cn']), route)
  const root = state.root.cn[0]
  assert.ok(root.st.includes('--bg-canvas'))
  function find(node, predicate) {
    if (predicate(node)) return node
    for (const child of node.cn || []) {
      const found = find(child, predicate)
      if (found) return found
    }
  }
  function findAll(node, predicate, out = []) {
    if (predicate(node)) out.push(node)
    for (const child of node.cn || []) findAll(child, predicate, out)
    return out
  }
  function dispatch(node, type = 'tap', touches = [], detail = {}) {
    const target = { id: node.sid, dataset: { sid: node.sid } }
    const event = { type, touches, target, currentTarget: target, detail, timeStamp: Date.now() }
    page.eh(event)
    // WeChat invokes both bound handlers. Taro batches them at the outer card.
    if (node.cl?.startsWith('control star')) {
      const card = find(root, item => item.cl?.startsWith('panel card') && find(item, n => n === node))
      if (card) page.eh({ ...event, currentTarget: { id: card.sid, dataset: { sid: card.sid } } })
    }
  }
  function tap(value, type = 'tap', touches = [], detail = {}) {
    const node = find(root, n => n.cl === value)
      || find(root, n => n.cl?.includes('control') && n.cn?.some(child => child.v === value))
      || find(root, n => n.cl?.includes('control') && n.cn?.some(child => child.cn?.some(grand => grand.v === value)))
      || find(root, n => n.cn?.some(child => child.v === value))
    assert.ok(node, 'Missing control ' + value)
    dispatch(node, type, touches, detail)
  }
  const contains = text => JSON.stringify(root).includes(text)
  function share(query = '') {
    const message = page.onShareAppMessage({ from: 'menu' })
    const timeline = page.onShareTimeline({})
    assert.equal(message.path, '/' + route + (query ? '?' + query : ''))
    assert.match(message.title, /[\u4e00-\u9fff]/)
    assert.equal(timeline.title, message.title)
    assert.equal(timeline.query ?? '', query)
  }
  return { page, tap, dispatch, findAll, updates, root, contains, share, byClass: cls => find(root, node => node.cl === cls) }
}

function verifyPreviews(thumbs, theme, deviceModel, focalUnit) {
  const { SHOT_CARDS, paintDiagram, themes, adaptShotParamsForDevice } = require('../dist/common.js')
  const heroIdx = SHOT_CARDS.findIndex(c => c.id === 'p1-hero-orbit')
  const ordered = heroIdx > 0
    ? [SHOT_CARDS[heroIdx], ...SHOT_CARDS.slice(0, heroIdx), ...SHOT_CARDS.slice(heroIdx + 1)]
    : SHOT_CARDS
  const expected = createCanvas(640,410)
  const ctx = expected.getContext('2d')
  ctx.scale(2,2)
  assert.equal(thumbs.length, ordered.length)
  for (const [index, card] of ordered.entries()) {
    const { lens } = adaptShotParamsForDevice(card.params, deviceModel, focalUnit)
    paintDiagram(ctx, {
      diagram: card.diagram, lens, time: 0, rotation: 0, mode: '3d', deviceModel, focalUnit,
      compact: true, showHeightOsd: index === 0 && card.id === 'p1-hero-orbit',
    }, themes[theme])
    const src = thumbs[index].p4
    const actual = src.startsWith('data:') ? digest(Buffer.from(src.split(',')[1], 'base64')) : previewImages.get(src)
    assert.equal(actual, digest(expected.toBuffer('image/png')), card.id + ' thumbnail mismatch')
  }
}

async function main() {
  const launch = { path: config.pages[0], query: {} }
  app.onLaunch(launch)
  app.onShow(launch)
  const cards = await load(launch.path)
  const thumbs = () => cards.byClass('card-grid').cn.map(c => c.cn[0].cn[0]).filter(Boolean)
  const ready = () => thumbs().length === 43
  const styleDark = cards.root.st
  assert.ok(styleDark.includes('--accent-rec: #FF6A2B') && styleDark.includes('--rec-label: #FF6A2B'))
  assert.equal(JSON.stringify(cards.root).match(/"cl":"preview-source"/g)?.length, 1)
  assert.equal(cards.byClass('drawing'), undefined)
  assert.ok(cards.contains('强光') && cards.contains('/icons/sun.png') && cards.contains('/icons/search.png'))
  assert.ok(cards.contains('跨年 · 新年') && !cards.contains('HOT'), 'No HOT badge')
  assert.ok(!cards.contains('43 张'), 'Unfiltered title omits decorative count')
  assert.ok(cards.byClass('panel card hero-card') && cards.contains('演练 3D 轨迹'), 'Hero card missing')
  await until(ready, '43 native previews')
  assert.equal(exportsCount, 43)
  assert.ok(thumbs().every(t => t.cl === 'thumbnail' && t.p2 === 'widthFix' && t.p1))
  assert.match(thumbs()[1].p4, /^data:image\/png;base64,/)
  assert.equal(new Set(thumbs().map(t => t.p4)).size, 43)
  verifyPreviews(thumbs(), 'dark', 'pocket-4p', 'zoom')
  assert.equal(raster.width, 640)
  assert.equal(raster.height, 410)
  await checkIcons()
  assert.equal(JSON.parse(store).theme, 'dark')
  cards.share()
  cards.tap('control star hero-star')
  await until(() => JSON.parse(store).favoriteCardIds.length === 1, 'Quick favorite')
  assert.equal(destination, undefined)
  cards.tap('control star hero-star warm')
  await until(() => JSON.parse(store).favoriteCardIds.length === 0, 'Quick unfavorite')
  // Cycle lens button: 全部 -> 1× -> 3× -> 全部
  cards.tap('control mono lens-cycle')
  await until(() => cards.byClass('control mono lens-cycle wide-pill') && cards.contains('匹配'), 'Lens cycle to wide')
  cards.tap('control mono lens-cycle wide-pill')
  await until(() => cards.byClass('control mono lens-cycle tele-pill'), 'Lens cycle to tele')
  cards.tap('control mono lens-cycle tele-pill')
  await until(() => cards.byClass('control mono lens-cycle') && !cards.contains('匹配'), 'Lens cycle back to all')
  // Category & portrait sub-filters
  cards.tap('跨年 · 新年')
  await until(() => cards.contains('烟花盛放') && cards.contains('飘雪逆光') && cards.contains('跨年倒计时') && !cards.contains('电影感前推聚焦'), 'New Year filter')
  cards.tap('主角人物')
  await until(() => cards.contains('全部人物'), 'Portrait filters')
  cards.tap('2人')
  await until(() => !cards.contains('电影感前推聚焦'), 'Two people filter')
  cards.tap('全部')
  await until(() => cards.contains('电影感前推聚焦'), 'Clear category')
  // Single-row inline search expand, collapse with orange dot, clear
  cards.tap('control filter-search')
  await until(() => cards.byClass('mobile-search-bar'), 'Inline search expand')
  cards.tap('grow', 'input', [], { value: 'ActiveTrack 7.0 40mm 3×' })
  await until(() => cards.contains('清空') && cards.contains('匹配') && !cards.contains('倒退引导跟拍'), 'Search')
  assert.ok(cards.contains('电影感前推聚焦'))
  cards.tap('收起')
  await until(() => cards.byClass('search-dot'), 'Search dot when collapsed with query')
  cards.tap('control filter-search has-query')
  await until(() => cards.byClass('mobile-search-bar'), 'Reopen search')
  cards.tap('control search-clear')
  await until(() => cards.contains('倒退引导跟拍'), 'Clear search')
  cards.tap('取消')
  await until(() => cards.byClass('control filter-search'), 'Close search bar')
  cards.tap('收藏夹')
  await until(() => cards.contains('清空筛选'), 'Empty favorites')
  cards.tap('清空筛选')
  await until(() => cards.contains('倒退引导跟拍'), 'Reset all filters')
  await until(ready, 'Restore previews')
  assert.ok(exportsCount <= 46, 'Only failed or non-hero variant paths may be regenerated')
  const darkUrls = thumbs().map(t => t.p4)
  const initialCount = exportsCount
  checkDiagrams(styleDark)
  cards.tap('强光')
  await until(() => cards.contains('/icons/moon-day.png') && exportsCount > initialCount, 'Daylight images')
  assert.ok(cards.contains('暗夜') && cards.root.st.includes('--rec-label: #AC3700'))
  checkDiagrams(cards.root.st)
  cards.tap('4')
  cards.tap('mm')
  const oldCount = exportsCount
  await until(() => ready() && exportsCount >= oldCount + 43, 'Updated thumbnails')
  assert.ok(thumbs().every(t => Number(t.p4.match(/shot-(\d+)/)?.[1]) > oldCount))
  verifyPreviews(thumbs(), 'daylight', 'pocket-4', 'mm')
  cards.tap('4P')
  cards.tap('倍')
  cards.tap('暗夜')
  await until(() => cards.contains('/icons/sun.png') && ready(), 'Restore dark')
  assert.deepEqual(thumbs().map(t => t.p4), darkUrls, 'Previous setting should reuse native paths')
  console.log('Verified 43 distinct preview URLs, Hero card, compact filter bar, both palettes, 2x PNGs, fallback and cache reuse')

  // Open standard card #1 (p1-dolly-in)
  cards.tap('panel card')
  await until(() => destination, 'No navigation')
  cards.page.onHide()
  const url = new URL(destination, 'https://local.invalid')
  const detail = await load(url.pathname.slice(1), Object.fromEntries(url.searchParams))
  detail.share(url.search.slice(1))
  assert.ok(detail.contains('/icons/warning.png') && detail.contains('/icons/scissors.png'))
  assert.ok(detail.byClass('timeline-track'), 'Proportional timeline missing')
  await until(() => labels.includes('3D 透视') && detail.updates.length > 1, 'No detail drawing')
  for (const field of ['x','clientX','pageX']) {
    detail.tap('drawing', 'touchstart', [{ [field]: 0, identifier: 1 }])
    detail.tap('drawing', 'touchmove', [{ [field]: 150, identifier: 1 }])
    detail.tap('drawing', 'touchend')
    await until(() => detail.contains('重置视角'), 'Drag did not rotate view ' + field)
    detail.tap('重置视角')
    await until(() => detail.contains('侧视高度'), 'Reset rotation')
  }
  detail.tap('2D 俯视')
  await until(() => labels.includes('2D 俯视'), 'No overhead view')
  // Tap proportional timeline segment 2 (运镜)
  const segs = detail.findAll(detail.root, n => n.cl === 'timeline-seg' || n.cl === 'timeline-seg active')
  assert.ok(segs.length >= 2, 'Timeline segments missing')
  const beforeSeek = detail.updates.length
  detail.dispatch(segs[1])
  await until(() => JSON.stringify(detail.updates.slice(beforeSeek)).includes('2.0'), 'No timeline segment seek')
  detail.tap('beat')
  await until(() => detail.byClass('time').cn[0].v === '0.0', 'No step seek')
  assert.ok(JSON.stringify(detail.byClass('beat current')).includes('起幅'))
  detail.tap('收藏')
  await until(() => JSON.parse(store).favoriteCardIds.includes(url.searchParams.get('id')), 'Favorite missing')
  detail.tap('4')
  detail.tap('mm')
  detail.tap('control theme')
  await until(() => JSON.parse(store).theme === 'daylight' && labels.includes('40mm 2×'), 'Settings did not update')
  detail.tap('control play')
  await until(() => JSON.stringify(detail.updates).includes('暂停'), 'Playback did not start')
  const frames = labels.length
  await until(() => labels.length > frames + 12, 'No playback frames')
  const beforePause = detail.updates.length
  detail.tap('control play')
  await until(() => JSON.stringify(detail.updates.slice(beforePause)).includes('演练轨迹'), 'Playback did not pause')
  detail.tap('下一镜')
  await until(() => destination.includes('p1-lead-walk'), 'Next shot')
  detail.tap('row link')
  await until(() => destination.includes('ch-03'), 'Related chapter')
  detail.page.onHide()
  const saved = await load('pages/detail/index', { id: 'p1-dolly-in', scope: '0', saved: '1' })
  saved.share('id=p1-dolly-in')
  saved.tap('已收藏')
  await until(() => !JSON.parse(store).favoriteCardIds.length && destination === '/pages/cards/index', 'Remove final favorite')
  saved.page.onHide()
  saved.page.onUnload()
  pages.pop()

  const learn = await load('pages/learn/index')
  learn.share()
  assert.ok(learn.root.st.includes('#F5F4EF'))
  assert.ok(learn.byClass('underline-tabs learn-tabs'), 'Learn underline tabs')
  learn.tap('已学')
  await until(() => learn.contains('复习'), 'Completed filter')
  learn.tap('全部')
  await until(() => learn.contains('panel lesson'), 'All chapters')
  learn.tap('panel lesson')
  await until(() => destination.includes('ch-01'), 'Chapter link')
  learn.page.onHide()
  for (let n = 1; n <= 8; n++) {
    const id = 'ch-0' + n
    const c = await load('pages/chapter/index', { id })
    c.share('id=' + id)
    assert.ok(c.contains('通用影视原理') && c.contains('剪辑怎么接'))
    if (n === 1) {
      c.tap('hotspot right')
      await until(() => c.contains('取自主摄中心'), 'Anatomy crop')
      c.tap('4P')
      await until(() => c.contains('1/1.28'), 'Anatomy telephoto')
      c.tap('标记已学')
      await until(() => JSON.parse(store).completedChapterIds.includes(id), 'Completion')
      c.tap('row link')
      await until(() => destination.includes('p1-dolly-in'), 'Related example')
      c.tap('下一章')
      await until(() => destination.includes('ch-02'), 'Next chapter')
    }
    if ([2,3,6].includes(n)) {
      await until(() => c.contains('drawing'), 'Missing lab scene')
      await wait(80)
      const before = drawings
      c.tap({2:'1/1000s',3:'后退保持人像大小',6:'03 细节特写'}[n])
      await until(() => drawings > before && c.contains({2:'偏暗',3:'透视压缩',6:'液面上升'}[n]), 'Interactive lab ' + n)
    }
    if (n === 7) {
      c.tap('row rescue-head')
      await until(() => c.contains('50Hz') && c.contains('秒级处方'), 'Quick rescue')
      c.tap('打开现场工具')
      await until(() => destination === '/pages/tools/index', 'Switch to tools')
    }
    c.page.onHide()
    c.page.onUnload()
    pages.pop()
  }

  const tools = await load('pages/tools/index')
  tools.share('tab=0')
  assert.ok(tools.byClass('underline-tabs') && tools.byClass('dial-box') && tools.byClass('ev-ribbon') && tools.byClass('shutter-disc'))
  assert.ok(tools.contains('vf-corners') && tools.contains('fov-card mono wide selected') && tools.contains('ND64'))
  assert.match(tools.root.cn[1].cn[3].st, /display:\s*none/)
  tools.tap('60mm f/1.8')
  tools.tap('240')
  await until(() => tools.contains('200fps'), 'Telephoto warning')
  assert.ok(tools.contains('fov-card mono tele selected'))
  tools.tap('4')
  await until(() => tools.contains('慢动作不支持 40mm'), 'Crop warning')
  // Timelapse tab + interval dial + compression & filmstrip
  tools.tap('延时速算')
  await until(() => /display:\s*none/.test(tools.root.cn[1].cn[2].st), 'Hide ND calculator')
  assert.ok(tools.byClass('ratio-badge') && tools.byClass('filmstrip'))
  tools.tap('日出日落')
  await until(() => tools.contains('推荐 4s'), 'Sunset default interval')
  tools.tap('2s')
  await until(() => tools.contains('2s · 8s · 25 FPS'), 'Custom interval dial')
  tools.tap('15s')
  tools.tap('30fps')
  await until(() => tools.contains('450 帧'), 'Timelapse')
  // C1-C4 Presets + mode dial highlight + gimbal axis
  tools.tap('C1–C4 预设')
  await until(() => tools.contains('无损人像特写档') && tools.byClass('panel preset-dial') && tools.byClass('gimbal-axis'), 'Single-camera preset')
  tools.tap('C3')
  await until(() => tools.contains('当前档位'), 'Preset dial highlight')
  tools.tap('C3')
  await until(() => !tools.contains('当前档位'), 'Preset dial restore')
  // Checklist 10-slot LED + Troubleshooting diagnostic cards
  tools.tap('30秒清单 & 急救')
  await until(() => tools.contains('擦净主摄镜头') && tools.byClass('led-bar') && tools.contains('PRE-FLIGHT'), 'Checklist tab')
  tools.share('tab=3')
  tools.tap('check')
  await until(() => JSON.parse(store).checkedChecklistIds.length === 1 && tools.contains('led-seg on'), 'Checklist LED')
  tools.tap('重置清单')
  await until(() => JSON.parse(store).checkedChecklistIds.length === 0, 'Checklist reset')
  tools.tap('row rescue-head')
  await until(() => tools.contains('50Hz') && tools.contains('param-chip'), 'Troubleshooting diagnostic card')
  tools.tap('row rescue-head')
  await until(() => !tools.contains('50Hz'), 'Collapse rescue')
  tools.page.onHide()

  const bytes = fs.readdirSync(dist, { recursive: true }).reduce((sum, file) => {
    const stat = fs.statSync(path.join(dist, file))
    if (stat.isFile()) assert.doesNotMatch(fs.readFileSync(path.join(dist, file), 'utf8'), /<svg|github\.com/i, file)
    return sum + (stat.isFile() ? stat.size : 0)
  }, 0)
  assert.ok(bytes < 2 * 1024 * 1024)
  console.log('WeChat build smoke check passed, ' + bytes + ' bytes')
}
main().then(() => process.exit(0), error => { console.error(error); process.exit(1) })
