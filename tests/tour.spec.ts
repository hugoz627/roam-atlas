import { test, expect, type Page, type Locator } from '@playwright/test'
import { places, type Scene } from '../src/atlas'
import credits from '../src/credits.json' with { type: 'json' }

const sceneCount = places.flatMap(place => place.scenes).length

async function loaded(page: Page, scene: Scene) {
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#failure')).toBeHidden()
  await expect(page.locator('#announce')).toContainText(scene.station)
  await expect(page.locator('.spot').first()).toBeVisible()
}

async function evidence(page: Page, name: string) {
  const path = `.local/evidence/${test.info().project.name}/${name}.jpg`
  await page.screenshot({ path, quality: 89 })
}

async function center(marker: Locator) {
  return marker.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return { x: Math.round(rect.x + 22), y: Math.round(rect.y + 22) }
  })
}

async function gestures(page: Page, mobile: boolean) {
  const marker = page.locator('.spot').first()
  const start = await center(marker)
  const { width, height } = page.viewportSize()!
  const reset = async () => {
    await page.click('#reset')
    await expect.poll(() => center(marker)).toEqual(start)
  }
  const touch = await page.context().newCDPSession(page)
  const finger = (x: number, y: number, id = 0) => ({ x, y, id })
  const dispatch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: ReturnType<typeof finger>[]) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  await page.click('#play')
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'true')
  if (mobile) {
    await dispatch('touchStart', finger(84, 284))
    await dispatch('touchMove', finger(57, 316))
    await dispatch('touchEnd')
  } else {
    await page.mouse.move(130, 245)
    await page.mouse.down()
    await page.mouse.move(103, 277, { steps: 3 })
    await page.mouse.up()
  }
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(async () => (await center(marker)).x).toBeLessThan(start.x - 10)
  await expect.poll(async () => (await center(marker)).y).toBeGreaterThan(start.y + 10)
  await reset()

  if (mobile) {
    await dispatch('touchStart', finger(85, 200), finger(300, 200, 1))
    await dispatch('touchMove', finger(52, 200), finger(333, 200, 1))
    await dispatch('touchEnd')
  } else {
    await page.mouse.move(110, 250)
    await page.mouse.wheel(0, -160)
  }
  const radius = ({ x, y }: { x: number, y: number }) => Math.hypot(x - width / 2, y - height / 2)
  await expect.poll(async () => radius(await center(marker))).toBeGreaterThan(radius(start) * 1.12)
  await reset()
  await touch.detach()
}

test('逐机位检查球面渲染、交互、实景路线、讲解和署名', async ({ page, isMobile }) => {
  const errors: string[] = []
  const images = new Set<string>()
  const remote: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.pathname.startsWith('/scenes/')) images.add(url.pathname)
    if (url.hostname !== '127.0.0.1') remote.push(url.href)
  })
  await page.goto('/')
  await loaded(page, places[0].scenes[0])
  expect(images.size).toBe(1)
  await page.click('#explore')
  await expect(page.locator('.card')).toHaveCount(places.length)
  await page.locator('.card img').evaluateAll(images => Promise.all(images.map(img => (img as HTMLImageElement).decode())))
  await evidence(page, 'explore')
  for (const region of new Set(places.map(place => place.region))) {
    await page.getByRole('button', { name: region, exact: true }).click()
    await expect(page.locator('.card:visible strong')).toHaveText(places.filter(p => p.region === region).map(p => p.name))
  }
  await page.keyboard.press('Escape')
  expect(images.size).toBe(1)

  for (const place of places) {
    await page.click('#explore')
    await page.locator('.card').filter({ hasText: place.name }).click()
    for (const scene of place.scenes) {
      await test.step(scene.id, async () => {
        await loaded(page, scene)
        await expect(page.locator('h1')).toHaveText(place.name)
        await evidence(page, scene.id)
        // 检查无控件时的画面，避免背景空白时仅凭文字通过。
        await page.click('#hide')
        const photo = await page.screenshot({ type: 'jpeg', quality: 85 })
        expect(photo.length).toBeGreaterThan(isMobile ? 14000 : 37000)
        await page.click('#show')
        await gestures(page, !!isMobile)
        for (const [index, spot] of scene.spots.entries()) {
          if ('target' in spot) continue
          await page.click('#info')
          const credit = credits[scene.id]
          await expect(page.locator('dialog')).toContainText(credit.author)
          await expect(page.locator('dialog .file').filter({ hasText: credit.title })).toHaveAttribute('href', credit.source)
          if (scene.id === 'eiffel' && index === 0) await evidence(page, 'credit')
          await page.locator('.sights button').nth(index).click()
          const marker = page.locator('.spot').nth(index)
          const { width, height } = page.viewportSize()!
          await expect.poll(() => center(marker)).toEqual({ x: width / 2, y: height / 2 })
          if (!isMobile) await evidence(page, `spots/${scene.id}-${index}`)
          if (isMobile) await marker.tap()
          else await marker.click()
          await expect(page.locator('dialog')).toContainText(spot.note)
          if (scene.id === 'eiffel' && index === 0) await evidence(page, 'note')
          await page.click('#close')
        }
        const step = scene.spots.find(spot => 'target' in spot)
        if (step && 'target' in step) {
          await page.click('#route')
          await expect(page.locator('.move')).toBeVisible()
          await evidence(page, scene.id + '-walk')
          await page.click('.move')
          await loaded(page, place.scenes.find(item => item.id === step.target)!)
        }
      })
    }
  }
  expect(images.size).toBe(sceneCount)
  expect(remote).toEqual([])
  expect(errors).toEqual([])
})

test('慢游、快捷键、背面裁剪、全屏与复位', async ({ page }) => {
  await page.goto('/')
  await loaded(page, places[0].scenes[0])
  const marker = page.locator('.spot').first()
  const start = await center(marker)
  await page.keyboard.press('p')
  await expect.poll(async () => (await center(marker)).x).toBeLessThan(start.x - 12)
  await page.click('#hide')
  await page.click('#show')
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('#play')).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(async () => (await center(marker)).y).toBeGreaterThan(start.y + 10)
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight')
  await expect(marker).toBeHidden()
  await page.keyboard.press('r')
  await expect.poll(() => center(marker)).toEqual(start)
  await page.keyboard.press('+')
  await expect.poll(async () => (await center(marker)).x).toBeGreaterThan(start.x)
  await page.keyboard.press('-')
  await expect.poll(() => center(marker)).toEqual(start)
  await page.keyboard.press('h')
  await expect(page.locator('header')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('header')).toBeVisible()
  await page.click('#full')
  await expect(page.locator('#full')).toHaveAttribute('aria-label', '退出全屏')
  await page.keyboard.press('f')
  await expect(page.locator('#full')).toHaveAttribute('aria-label', '进入全屏')
  await page.keyboard.press('i')
  await expect(page.locator('dialog')).toContainText('影像署名')
  await page.keyboard.press('Escape')
  await page.keyboard.press('?')
  await expect(page.locator('dialog')).toContainText('操作说明')
})

test('首屏、各机位加载异常后重试、切换或返回', async ({ page }) => {
  await page.route('**/scenes/*.webp', route => route.abort(), { times: 1 })
  await page.goto('/')
  await expect(page.locator('#failure')).toBeVisible()
  await page.click('#retry')
  await loaded(page, places[0].scenes[0])
  for (const place of places) {
    for (const [index, scene] of place.scenes.entries()) {
      await page.route(`**/scenes/${scene.id}.webp`, route => route.fulfill({ status: 200, body: 'invalid image' }), { times: 1 })
      if (index === 0) {
        await page.click('#explore')
        await page.locator('.card').filter({ hasText: place.name }).click()
      } else {
        await page.click('#route')
        await page.click('.move')
      }
      await expect(page.locator('#failure')).toContainText(scene.station)
      if (scene.id === 'lake') {
        await evidence(page, 'error')
        await page.click('#back')
        await loaded(page, places[0].scenes[0])
      } else if (scene.id === 'alps') {
        await page.click('#alternative')
        await page.locator('.card').first().click()
        await loaded(page, places[0].scenes[0])
      } else {
        await page.click('#retry')
        await loaded(page, scene)
      }
    }
  }
})

test('快速跳转取消旧请求，横竖屏切换后可复位', async ({ page, isMobile }) => {
  await page.goto('/')
  await loaded(page, places[0].scenes[0])
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  await page.route('**/scenes/lake.webp', async route => {
    await wait
    await route.fulfill({ status: 503 }).catch(() => {})
  })
  if (!isMobile) {
    await page.click('#next')
  } else {
    await page.click('#explore')
    await page.locator('.card').filter({ hasText: '克雷斯塔湖' }).click()
  }
  await expect(page.locator('#loading')).toContainText('克雷斯塔湖')
  await page.click('#explore')
  await page.locator('.card').filter({ hasText: '威斯敏斯特宫' }).click()
  const london = places.find(p => p.name === '威斯敏斯特宫')!.scenes[0]
  await loaded(page, london)
  release()
  for (const [width, height] of [[320, 568], [844, 390], [1024, 768]]) {
    await page.setViewportSize({ width, height })
    await page.click('#reset')
    await loaded(page, london)
    await expect(page.locator('#reset')).toBeInViewport()
    await expect(page.locator('#play')).toBeInViewport()
    await expect(page.locator('#explore')).toBeInViewport()
    if (isMobile) await evidence(page, 'london-' + width)
  }
})
