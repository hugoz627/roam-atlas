import type { View } from './atlas'

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function navigation(canvas: HTMLCanvasElement, render: (view: View) => void, playState: (on: boolean) => void) {
  let view: View = { yaw: 0, pitch: 0, fov: 60 }
  let playing = false
  let scheduled = 0
  let last = 0
  let initial: View | undefined

  function tick(now: number) {
    scheduled = 0
    if (playing) {
      view.yaw = (view.yaw + Math.min(now - last, 60) * 0.004) % 360
      last = now
      invalidate()
    }
    render(view)
  }

  function invalidate() {
    if (!scheduled) scheduled = requestAnimationFrame(tick)
  }

  function play(on: boolean) {
    initial = undefined
    playing = on
    last = performance.now()
    playState(on)
    invalidate()
  }

  function stop() {
    if (playing) play(false)
  }

  function look(yaw: number, pitch: number, zoom = 1) {
    stop()
    initial = undefined
    view.yaw = (view.yaw + yaw) % 360
    view.pitch = clamp(view.pitch + pitch, -89.9, 89.9)
    view.fov = clamp(view.fov * zoom, 23, 95)
    invalidate()
  }

  function reset(home: View) {
    stop()
    initial = home
    const aspect = canvas.clientWidth / canvas.clientHeight
    const yaw = aspect < 1 ? home.portraitYaw ?? home.yaw : home.yaw
    view = { yaw, pitch: home.pitch, fov: Math.min(94, home.fov + Math.max(0, 1 - aspect) * 34) }
    invalidate()
  }

  const pointers = new Map<number, PointerEvent>()
  function gesture() {
    const [a, b] = pointers.values()
    if (!b) return { x: a.clientX, y: a.clientY, distance: 1 }
    return {
      x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2,
      distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    }
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointers.size >= 2) return
    stop()
    canvas.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, event)
  })
  canvas.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return
    const from = gesture()
    pointers.set(event.pointerId, event)
    const to = gesture()
    const speed = view.fov / canvas.clientHeight
    look((from.x - to.x) * speed, (to.y - from.y) * speed, from.distance / to.distance)
  })
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(eventName, event => pointers.delete(event.pointerId))
  }
  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    const delta = event.deltaY * (event.deltaMode ? 16 : 1)
    look(0, 0, Math.exp(clamp(delta, -220, 220) * (event.ctrlKey ? 0.008 : 0.0015)))
  }, { passive: false })
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })

  return { resize: () => initial ? reset(initial) : invalidate(), reset, look, stop, toggle: () => play(!playing) }
}
