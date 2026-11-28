import {
  breathFrames,
  createBody,
  faceSprites,
  moodLook,
  RASCAL,
  squashScale,
  step,
  type ExpressionName,
  type Look,
  type MotionMode,
  type Sprite,
  type StateName,
} from '../src/index.ts'

/*
 * The board's behaviour in the browser, from the same rascal.json: breathing frames, a look per
 * state, glowing eyes with expressions, and a body that wanders and squashes against the wall.
 */

const frames = breathFrames(RASCAL)
const sprites = faceSprites(RASCAL)
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!

const body = $<HTMLCanvasElement>('#body')
body.width = body.height = RASCAL.size
const ctx = body.getContext('2d')!
const images = frames.map((f: { rgba: Uint8ClampedArray; size: number }) => new ImageData(new Uint8ClampedArray(f.rgba), f.size, f.size))
const scratch = new OffscreenCanvas(RASCAL.size, RASCAL.size)
const scratchCtx = scratch.getContext('2d')!

function paint(el: HTMLCanvasElement, sprite: Sprite) {
  el.width = el.height = sprite.size
  el.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(sprite.rgba), sprite.size, sprite.size), 0, 0)
}
const eyes = [$<HTMLCanvasElement>('#eye-l'), $<HTMLCanvasElement>('#eye-r')]
const nose = $<HTMLCanvasElement>('#nose')
const mouth = $<HTMLCanvasElement>('#mouth')
paint(nose, sprites.nose)
paint(mouth, sprites.mouth)
const rascal = $<HTMLDivElement>('#rascal')
const title = $<HTMLParagraphElement>('#title')

let look: Look = RASCAL.states.idle
let expressionOverride: ExpressionName | undefined
let shownEyes = ''
let mode: MotionMode = 'wander'
let blinkUntil = 0
let nextBlink = performance.now() + 3000
const motion = createBody()
let last = performance.now()

const place = (el: HTMLCanvasElement, size: number, x: number, y: number, sx = 1, sy = 1, opacity = 1) =>
  Object.assign(el.style, { left: `${x - size / 2}px`, top: `${y - size / 2}px`, transform: `scale(${sx}, ${sy})`, opacity: String(opacity) })

function draw(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  step(RASCAL, motion, dt, now, mode)

  const k = Math.floor(((now % look.periodMs) / look.periodMs) * frames.length) % frames.length
  const frame = frames[k]!
  scratchCtx.putImageData(images[k]!, 0, 0)
  ctx.clearRect(0, 0, body.width, body.height)
  ctx.globalAlpha = look.opacity
  ctx.drawImage(scratch, 0, 0)
  if (look.tintAmount > 0) {
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = look.tintAmount * look.opacity
    ctx.fillStyle = look.tint
    ctx.fillRect(0, 0, body.width, body.height)
    ctx.globalCompositeOperation = 'source-over'
  }
  ctx.globalAlpha = 1
  place(body, RASCAL.size, 0, 0)

  const expression = RASCAL.expressions[expressionOverride ?? look.expression]
  if (now > nextBlink) {
    blinkUntil = now + 160
    nextBlink = now + 2500 + Math.random() * 3500
  }
  const blinking = now < blinkUntil && expression.eyes === 'open'
  const eyeShape = blinking ? 'closed' : expression.eyes
  if (eyeShape !== shownEyes) {
    eyes.forEach((el) => paint(el, sprites.eyes[eyeShape]))
    shownEyes = eyeShape
  }
  const sy = expression.eyes === 'open' ? Math.min(1, expression.eyeScale) : 1
  const grow = Math.max(1, expression.eyeScale)
  const eyeSize = sprites.eyes[eyeShape].size
  eyes.forEach((el, i) => place(el, eyeSize, (i === 0 ? -1 : 1) * frame.eyes.dx, frame.eyes.dy + expression.eyeDrop, grow, grow * sy, look.opacity))
  place(nose, sprites.nose.size, frame.nose.dx, frame.nose.dy + expression.eyeDrop, 1, 1, look.opacity)
  place(mouth, sprites.mouth.size, frame.mouth.dx, frame.mouth.dy, 1, 1, expression.mouth ? look.opacity : 0)

  const s = squashScale(RASCAL, motion)
  const deg = (s.angle * 180) / Math.PI
  rascal.style.transform = `translate(${motion.x}px, ${motion.y}px) rotate(${deg}deg) scale(${s.along}, ${s.across}) rotate(${-deg}deg)`
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)

/* Controls */
function buttons<T extends string>(host: string, names: T[], onPick: (name: T) => void) {
  const map = new Map<T, HTMLButtonElement>()
  for (const name of names) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = () => onPick(name)
    $(host).append(b)
    map.set(name, b)
  }
  return (picked?: T) => map.forEach((b, n) => b.setAttribute('aria-pressed', String(n === picked)))
}
const markState = buttons('#states', Object.keys(RASCAL.states) as StateName[], (n) => setState(n))
const markExpression = buttons('#expressions', Object.keys(RASCAL.expressions) as ExpressionName[], (n) => {
  expressionOverride = expressionOverride === n ? undefined : n
  markExpression(expressionOverride)
})

function setState(name: StateName) {
  look = RASCAL.states[name]
  mode = name === 'listening' || name === 'sending' ? 'centre' : 'wander'
  title.classList.remove('on')
  markState(name)
}
setState('idle')

$<HTMLButtonElement>('#react').onclick = () => {
  markState()
  mode = 'wander'
  look = moodLook(RASCAL, Number($<HTMLInputElement>('#valence').value), Number($<HTMLInputElement>('#energy').value))
  title.textContent = 'Slower breath'
  title.classList.add('on')
  setTimeout(() => title.classList.remove('on'), 4000)
}

/* Hold to talk, as on the board: 1 s to start listening, let go to send. */
const screen = $<HTMLDivElement>('#screen')
let holdTimer: number | undefined
let listening = false
screen.addEventListener('pointerdown', () => {
  holdTimer = window.setTimeout(() => {
    listening = true
    setState('listening')
  }, 1000)
})
const release = () => {
  clearTimeout(holdTimer)
  if (!listening) return
  listening = false
  setState('sending')
  setTimeout(() => setState('gotIt'), 700)
  setTimeout(() => $<HTMLButtonElement>('#react').click(), 2400)
}
screen.addEventListener('pointerup', release)
screen.addEventListener('pointerleave', release)
