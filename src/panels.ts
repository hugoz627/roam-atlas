import { places, type Place, type Scene } from './atlas'
import credits from './credits.json'

export const panel = document.querySelector('dialog')!
const content = document.querySelector<HTMLElement>('#content')!
document.querySelector('#close')!.addEventListener('click', () => panel.close())
panel.addEventListener('click', event => {
  if (event.target === panel) panel.close()
})

function open(kind: string, title: string, body: string) {
  // 模板中的文字、链接仅来自随代码发布的本地清单。
  panel.className = kind
  content.innerHTML = `<h2 id="panel-title">${title}</h2>${body}`
  content.scrollTop = 0
  panel.showModal()
}

export function explore(active: Place | undefined, choose: (place: Place) => void) {
  const regions = ['全部', ...new Set(places.map(p => p.region))]
  open('explorer', '探索目的地', `
    <div class="regions">${regions.map((region, i) =>
      `<button aria-pressed="${i === 0}">${region}</button>`).join('')}</div>
    <div class="grid">${places.map(place => `
      <button class="card" aria-current="${active === place}">
        <img src="/thumbs/${place.scenes[0].id}.webp" alt="" />
        ${active === place ? '<em>当前</em>' : place.scenes.length > 1 ? '<em>双机位</em>' : ''}
        <span>${place.country} · ${place.city}</span>
        <strong>${place.name}</strong>
      </button>`).join('')}</div>`)
  const cards = content.querySelectorAll<HTMLButtonElement>('.card')
  const filters = content.querySelectorAll<HTMLButtonElement>('.regions button')
  filters.forEach((filter, i) => {
    filter.onclick = () => {
      filters.forEach(button => button.setAttribute('aria-pressed', String(button === filter)))
      cards.forEach((card, j) => { card.hidden = i > 0 && places[j].region !== regions[i] })
    }
  })
  cards.forEach((card, i) => {
    card.onclick = () => {
      panel.close()
      choose(places[i])
    }
  })
}

export function explain(name: string, text: string, scene: Scene) {
  open('note', name, `<p>${text}</p><small>机位 · ${scene.station}</small>`)
}

function creditBlock(scene: Scene) {
  const c = credits[scene.id]
  return `<section>
    <h3><img width="56" height="35" src="/thumbs/${scene.id}.webp" alt="">${scene.station}</h3>
    <p><a href="${c.profile}" target="_blank" rel="noopener noreferrer">${c.author}</a> /
    Wikimedia Commons / <a href="${c.link}" target="_blank" rel="noopener noreferrer">${c.license}</a></p>
    <a class="file" href="${c.source}" target="_blank" rel="noopener noreferrer">${c.title} ↗</a>
    <details><summary>原图 · ${c.original} 像素</summary><p>${c.verification}</p></details>
    <p>全景缩放转码，缩略图经透视投影，均为 WebP。${c.license.startsWith('CC0') ? '原图按 CC0 提供。' : '修改图像沿用原许可，分发改作须署名并以相同方式共享。'}</p>
  </section>`
}

export function guide(place: Place, scene: Scene, focus: (index: number) => void) {
  open('guide', place.name, `
    <p>${place.country} · ${place.city}　/　${scene.station}</p>
    <h3>定位到看点</h3>
    <div class="sights">${scene.spots.map(spot => `<button>${spot.name} ↗</button>`).join('')}</div>
    <h3 class="divider">影像署名</h3>
    ${place.scenes.map(creditBlock).join('')}`)
  content.querySelectorAll('button').forEach((button, index) => {
    button.onclick = () => {
      panel.close()
      focus(index)
    }
  })
}

export function instructions() {
  open('guide', '操作说明', `
    <p>拖动实景环视，滚动鼠标或双指捏合缩放。点亮的圆点可查看讲解，双箭头通往另一机位。拖动或缩放可随时打断慢游。</p>
    <p>点景点名旁的信息按钮，可定位看点、查看摄影师与授权。</p>
    <dl>
      <dt>环视 / 俯仰</dt><dd>← ↑ ↓ →</dd>
      <dt>放大 / 缩小</dt><dd>+ / −</dd>
      <dt>复位 / 慢游</dt><dd>R / P</dd>
      <dt>探索目的地 / 景点指南</dt><dd>E / I</dd>
      <dt>全屏 / 隐藏界面</dt><dd>F / H</dd>
      <dt>关闭 / 恢复界面</dt><dd>Esc</dd>
      <dt>操作说明</dt><dd>?</dd>
    </dl>`)
}
