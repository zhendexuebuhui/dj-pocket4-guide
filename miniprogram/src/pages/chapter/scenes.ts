// Illustrations use a 320 × 180 frame. Only the scene is exposed or cropped.
// Labels and controls stay outside the picture so they follow the page palette.
type Ctx = CanvasRenderingContext2D
const ink = '#233048', skin = '#eab08a', coral = '#de6547', cream = '#fff0d1', teal = '#296877'

function shapes(ctx: Ctx) {
  function rect(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function dot(color: string, x: number, y: number, r: number) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
  }
  function poly(color: string, ...points: number[]) {
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) {
      if (!i) ctx.moveTo(points[i]!, points[i+1]!)
      else ctx.lineTo(points[i]!, points[i+1]!)
    }
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  function local(x: number, y: number, scale: number, draw: () => void) {
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(scale,scale)
    draw()
    ctx.restore()
  }
  function sky() {
    const gradient = ctx.createLinearGradient(0,0,0,108)
    gradient.addColorStop(0, '#385381')
    gradient.addColorStop(.76, '#f3a576')
    gradient.addColorStop(1, '#ffda9e')
    ctx.fillStyle = gradient
    ctx.fillRect(0,0,320,180)
    dot(cream,74,68,20)
  }
  function person(x: number, y: number, scale: number) {
    local(x,y,scale,() => {
      rect(ink,-10,39,8,40)
      rect(ink,2,39,8,40)
      dot(coral,0,24,16)
      rect(coral,-16,24,32,24)
      dot(ink,0,-2,12)
      dot(skin,2,1,10)
      poly(ink,-11,1,-8,-11,5,-12,11,-6,2,-4)
      dot(ink,6,0,1.2)
      rect(cream,-3,5,8,1.5)
    })
  }
  function cup(x: number, y: number, scale: number) {
    local(x,y,scale,() => {
      poly(cream,-24,0,24,0,18,51,-18,51)
      rect('#bc794c',-26,-3,52,6)
      rect(ink,-23,-1,46,3)
      dot(teal,0,24,12)
      poly(cream,-4,29,0,20,6,17,2,27)
    })
  }
  return { rect, dot, poly, local, sky, person, cup }
}

export function train(ctx: Ctx, ev: number, shutter: number, iso: number, tele: boolean, crop: boolean) {
  const { sky, rect, dot, poly, local } = shapes(ctx)
  local(160,90,crop ? 2 : 1, () => {
    ctx.translate(-160,-90)
    sky()
    for (let i=0; i<17; i++) {
      const x = i*20, y = 41 + (i*17 % 40)
      rect('#485778',x,y,21,74)
      for (let k=0; k<3; k++) {
        ctx.globalAlpha = tele ? .45 : .9
        dot('#ffdf90',x+7,y+8+k*11,tele ? 4 : 1.6)
      }
      ctx.globalAlpha = 1
    }
    rect(ink,0,122,320,58)
    for (let y=144; y<180; y+=13) rect('#84849a',0,y,320,2)
    const spread = [9, 2, 0][shutter]!
    // Accumulate samples along the direction of travel to model shutter blur.
    for (let i=0; i<=spread; i++) {
      ctx.globalAlpha = 1/(i+1)
      local(i-spread/2,0,1,() => {
        poly(cream,-10,78,223,78,246,83,298,123,289,136,-10,136)
        poly(ink,208,86,239,86,262,104,208,104)
        for (let x=0; x<200; x+=25) rect(teal,x,87,18,18)
        rect(coral,-10,112,289,6)
        dot('#ffe884',282,125,4)
      })
    }
    ctx.globalAlpha = 1
  })
  ctx.globalAlpha = 1 - Math.pow(2,-Math.abs(ev)*.55)
  rect(ev > 0 ? '#ffffff' : '#000000',0,0,320,180)
  ctx.globalAlpha = .18
  for (let i=0; i<iso*650; i++) rect(i%2 ? cream : ink, i*97%319, (i*67 + i*i)%179,1,1)
  ctx.globalAlpha = 1
}

export function coast(ctx: Ctx, zoom: number, reframe: boolean) {
  const { sky, rect, dot, poly, local, person } = shapes(ctx)
  const background = reframe ? zoom * 5 / (4 + zoom) : zoom
  local(160,90,background,() => {
    ctx.translate(-160,-90)
    sky()
    poly('#646989',0,91,30,68,89,88,162,71,208,88,320,58,320,105,0,105)
    rect(teal,0,96,320,84)
    for (let i=0; i<22; i++) rect('#83bbc1',i*47%314,101+i*13%64,21,1.5)
    poly(ink,170,111,203,91,232,91,261,107)
    poly(cream,200,93,205,56,214,56,219,93)
    rect(coral,203,68,13,7)
    rect(ink,201,53,17,4)
    rect(coral,204,43,11,10)
    dot(cream,209,48,3)
    poly(ink,199,43,209,36,220,43)
  })
  local(160,90,reframe ? 1 : zoom, () => {
    poly('#c49073',-160,90,-16,39,16,39,160,90)
    person(-9,-10,1)
  })
  rect('rgba(10,18,31,.76)',238,128,74,44)
  ctx.strokeStyle = cream
  ctx.lineWidth = 1.6
  ctx.strokeRect(275-32/zoom,150-18/zoom,64/zoom,36/zoom)
}

export function coffee(ctx: Ctx, index: number) {
  const { rect, dot, poly, person, cup } = shapes(ctx)
  rect(teal,0,0,320,180)
  for (let i=0; i<6; i++) {
    rect('#39808a',i*60,0,3,180)
    dot('#ffd78d',i*60+24,18,6)
  }
  rect('#b88166',0,129,320,51)
  if (!index) {
    rect(ink,26,0,268,143)
    rect('#b0d6cd',39,52,142,83)
    rect('#598e98',195,52,86,83)
    rect(ink,234,52,5,86)
    for (let i=0; i<14; i++) rect(i%2 ? coral : cream,20+i*20,32,20,23)
    for (let i=0; i<4; i++) rect(cream,46+i*35,63,24,42)
    ctx.font = 'bold 16px sans-serif'
    ctx.fillStyle = cream
    ctx.fillText('C A F E',128,23)
    person(88,81,.94)
  } else if (index === 1 || index === 4) {
    person(213,60,index === 1 ? 1.7 : 2.45)
    rect('#ad7052',0,144,320,36)
    cup(275,107,.8)
    if (index === 1) {
      rect(cream,47,36,84,99)
      for (let i=0; i<5; i++) rect(teal,58,49+i*16,56-i*4,5)
      poly(skin,0,108,88,81,97,87,0,150)
    } else {
      dot(ink,41,55,56)
      dot('#364462',41,180,102)
    }
  } else if (index === 2 || index === 3) {
    const close = index === 2
    cup(160,57,close ? 2.1 : 1.35)
    if (close) {
      rect('#704232',156,0,8,58)
      dot('#704232',145,37,4)
      dot('#704232',179,42,3)
    } else {
      poly(skin,0,180,116,85,135,89,86,180)
      poly(skin,320,0,207,101,185,94,260,0)
      dot(skin,130,96,12)
      dot(skin,192,93,12)
    }
  } else {
    for (let i=0; i<6; i++) poly(ink,155,110,35+i*50,180,31+i*50,180)
    poly(ink,85,0,133,0,101,137,62,137)
    poly(ink,140,0,185,0,226,100,190,110)
    poly(cream,59,124,103,124,141,142,140,155,56,155)
    poly(cream,185,102,223,91,268,97,272,110,196,125)
    cup(252,-15,1.15)
  }
}
