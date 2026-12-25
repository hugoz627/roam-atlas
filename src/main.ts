import { ArrowRight, ChevronRight, ChevronsUp, CircleHelp, Eye, EyeOff, Footprints, Info, LayoutGrid,
  LoaderCircle, MapPin, Maximize, Minimize, Minus, Pause, Play, Plus, RotateCcw, X,
  createElement, createIcons } from 'lucide'
import { places, type Scene, type Place, type View } from './atlas'
import { camera, createRenderer } from './sphere'
import { navigation } from './navigation'
import { explore, explain, guide, instructions, panel } from './panels'
import './style.css'

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const main = get('main')
const canvas = get<HTMLCanvasElement>('canvas')
const loading = get('#loading')
const failure = get('#failure')
const full = get('#full')
const play = get('#play')
const route = get('#route')
const layer = get('#spots')

createIcons({ nameAttr: 'data-icon', icons: {
  ArrowRight, ChevronRight, CircleHelp, Eye, EyeOff, Footprints, Info, LayoutGrid,
  LoaderCircle, MapPin, Maximize, Minus, Play, Plus, RotateCcw, X,
} })

let renderer: ReturnType<typeof createRenderer> | undefined
let place = places[0]
let scene = place.scenes[0]
let request: AbortController | undefined
let hasScene = false
let markers: HTMLButtonElement[] = []

function render(view: View) {
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (!width || !height || !hasScene) return
  const frame = camera(view, width, height)
  renderer?.draw(frame)
  const top = height <= 550 ? 70 : 92
  const bottom = height <= 550 ? 75 : 122
  const location = get('.location').getBoundingClientRect()
  markers.forEach((button, i) => {
    const point = frame.project(scene.spots[i])
    const visible = point && point.x > 22 && point.x < width - 22 &&
      point.y > top && point.y < height - bottom &&
      (point.x > location.right + 20 || point.y < location.top - 20)
    button.hidden = !visible
    if (visible) {
      button.style.transform = `translate3d(${point.x - 22}px,${point.y - 22}px,0)`
      button.classList.toggle('left', point.x > width - 154)
    }
  })
}

const nav = navigation(canvas, render, on => {
  play.setAttribute('aria-pressed', String(on))
  get('#play svg').replaceWith(createElement(on ? Pause : Play))
  get('#play span').textContent = on ? '暂停慢游' : '自动慢游'
})
new ResizeObserver(() => {
  const ratio = Math.min(window.devicePixelRatio, 2, 3200 / Math.max(canvas.clientWidth, canvas.clientHeight))
  canvas.width = Math.round(canvas.clientWidth * ratio)
  canvas.height = Math.round(canvas.clientHeight * ratio)
  nav.resize()
}).observe(canvas)

function focusSpot(index: number) {
  const spot = scene.spots[index]
  nav.reset({ fov: scene.home.fov, yaw: spot.yaw, pitch: spot.pitch })
  requestAnimationFrame(() => markers[index]?.focus({ preventScroll: true }))
}

function makeMarkers() {
  const step = scene.spots.findIndex(spot => 'target' in spot)
  route.hidden = step < 0
  if (step >= 0) {
    get('#route span').textContent = `${scene.station} · 查看路线`
    route.onclick = () => focusSpot(step)
  }
  markers = scene.spots.map(spot => {
    const button = document.createElement('button')
    button.className = 'spot'
    button.innerHTML = `<b></b><span>${spot.name}</span>`
    if ('target' in spot) {
      button.classList.add('move')
      button.firstElementChild!.append(createElement(ChevronsUp))
      button.onclick = () => enter(place, place.scenes.find(s => s.id === spot.target)!)
    } else {
      button.onclick = () => explain(spot.name, spot.note, scene)
    }
    return button
  })
  layer.replaceChildren(...markers)
}

function updateLocation() {
  get('#city').textContent = `${place.country}  ·  ${place.city}`
  get('h1').textContent = place.name
  get('#english').textContent = place.english
  const next = places[(places.indexOf(place) + 1) % places.length]
  get('#next strong').textContent = next.name
  get<HTMLImageElement>('#next img').src = `/thumbs/${next.scenes[0].id}.webp`
  get('#next').onclick = () => enter(next)
  get('#announce').textContent = `已进入${place.name}，${scene.station}`
  document.title = `${place.name} · 云游世界 Roam Atlas`
}

function hideUi(hidden: boolean) {
  main.classList.toggle('clean', hidden)
  get('#show').hidden = !hidden
  if (!hidden) nav.resize()
}

async function enter(destination: Place, target = destination.scenes[0]) {
  nav.stop()
  hideUi(false)
  request?.abort()
  const current = new AbortController()
  request = current
  const { signal } = current
  const timer = setTimeout(() => current.abort(new Error('Loading timed out')), 30_000)
  failure.hidden = true
  loading.hidden = false
  get('#loading span').textContent = `正在进入${destination.name}`
  main.setAttribute('aria-busy', 'true')
  try {
    renderer ??= createRenderer(canvas)
    await renderer.load(target.id, signal)
    signal.throwIfAborted()
    place = destination
    scene = target
    hasScene = true
    makeMarkers()
    updateLocation()
    nav.reset(scene.home)
  } catch (error) {
    if (request !== current) return
    console.error('Panorama unavailable', error)
    get('#failure p').textContent = renderer
      ? `${destination.name} · ${target.station} 暂时无法显示，请重试或换一处风景。`
      : '需要支持 WebGL 2 的浏览器。请开启图形加速后重试。'
    get('#retry').onclick = () => enter(destination, target)
    get('#alternative').hidden = !renderer
    get('#back').hidden = !hasScene
    failure.hidden = false
    get('#retry').focus()
  } finally {
    clearTimeout(timer)
    if (request === current) {
      loading.hidden = true
      main.setAttribute('aria-busy', 'false')
    }
  }
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault()
  request?.abort()
  request = undefined
  renderer = undefined
  hasScene = false
  nav.stop()
  failure.hidden = true
  loading.hidden = false
  main.setAttribute('aria-busy', 'true')
  get('#loading span').textContent = '图形环境中断，等待恢复'
})
canvas.addEventListener('webglcontextrestored', () => enter(place, scene))

function refreshFull() {
  const active = !!document.fullscreenElement
  full.replaceChildren(createElement(active ? Minimize : Maximize))
  const label = active ? '退出全屏' : '进入全屏'
  full.setAttribute('aria-label', label)
  full.title = label + ' (F)'
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    hideUi(true)
  }
}
document.addEventListener('fullscreenchange', refreshFull)
full.hidden = !document.fullscreenEnabled
full.onclick = fullscreen

function openExplorer() {
  nav.stop()
  explore(hasScene ? place : undefined, chosen => enter(chosen))
}
get('#explore').onclick = get('#alternative').onclick = openExplorer
get('#back').onclick = () => { failure.hidden = true }
get('#hide').onclick = () => hideUi(true)
get('#show').onclick = () => hideUi(false)
get('#info').onclick = () => guide(place, scene, focusSpot)
get('#help').onclick = instructions
get('#out').onclick = () => nav.look(0, 0, 1.2)
get('#in').onclick = () => nav.look(0, 0, 1 / 1.2)
get('#reset').onclick = () => nav.reset(scene.home)
play.onclick = nav.toggle
main.addEventListener('click', event => {
  if (!(event.target as Element).closest('#play, #hide, #show, #full')) nav.stop()
}, true)

document.addEventListener('keydown', event => {
  if (panel.open || event.ctrlKey || event.metaKey || event.altKey) return
  const key = event.key.toLowerCase()
  if (!['p', 'h', 'f', 'enter', ' '].includes(key)) nav.stop()
  if (key === 'escape') {
    hideUi(false)
    if (hasScene) failure.hidden = true
  }
  if (!hasScene || !failure.hidden || !loading.hidden) return
  const keys: Record<string, () => void> = {
    arrowleft: () => nav.look(-6, 0), arrowright: () => nav.look(6, 0),
    arrowup: () => nav.look(0, 6), arrowdown: () => nav.look(0, -6),
    '+': () => get('#in').click(), '=': () => get('#in').click(), '-': () => get('#out').click(),
    r: () => nav.reset(scene.home), p: nav.toggle, f: () => { if (!full.hidden) void fullscreen() },
    h: () => hideUi(Boolean(get('#show').hidden)), e: openExplorer,
    i: () => guide(place, scene, focusSpot), '?': instructions,
  }
  if (Object.hasOwn(keys, key)) {
    event.preventDefault()
    keys[key]()
  }
})

void enter(place)
