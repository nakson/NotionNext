import {
  findRoomAt,
  findRoomAtPoint,
  moveWithCollision
} from './collision'
import { CORRIDOR_EXIT_DOOR_URL } from '../config/corridors'
import { loadHeroSprite } from './heroSprite'
import { createInput } from './input'
import { loadKeyedSheet, loadOptionalImage, renderFrame } from './render'

const PLAYER_DEFAULT = { w: 12, h: 14 }
const SPEED_DEFAULT = 70 // 逻辑像素 / 秒
const ARRIVE = 4

function readScrollProgress() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0
  const el = document.documentElement
  const max = el.scrollHeight - el.clientHeight
  if (max <= 1) return 0
  return Math.min(1, Math.max(0, window.scrollY / max))
}

/** 进度条主题色：浅色→浅绿，深色→浅黄 */
function readProgressTheme() {
  if (typeof document === 'undefined') {
    return {
      trough: 'rgba(104,157,106,0.1)',
      fill: 'rgba(104,157,106,0.4)',
      edge: '#689d6a',
      grid: 'rgba(0,0,0,0.04)'
    }
  }
  const dark =
    document.documentElement.classList.contains('dark') ||
    document.body?.classList?.contains('dark')
  if (dark) {
    // 浅黄（Gruvbox yellow）
    return {
      trough: 'rgba(250,189,47,0.08)',
      fill: 'rgba(250,189,47,0.38)',
      edge: '#fabd2f',
      grid: 'rgba(255,255,255,0.04)'
    }
  }
  // 浅绿（Gruvbox green）
  return {
    trough: 'rgba(104,157,106,0.1)',
    fill: 'rgba(104,157,106,0.4)',
    edge: '#689d6a',
    grid: 'rgba(0,0,0,0.04)'
  }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {object} options
 * @returns {{ destroy: () => void }}
 */
export function createWalker(canvas, options) {
  const {
    scene = 'lobby',
    rooms = [],
    map,
    onNavigate,
    reducedMotion = false,
    touchAutoEnter = true,
    getInputEnabled,
    playerSize,
    speed,
    onHint
  } = options

  if (!canvas || !map) {
    return { destroy() {} }
  }

  // 走廊：碰撞盒适中；视觉在屏幕空间等比放大
  const PLAYER =
    playerSize ||
    (scene === 'corridor' ? { w: 14, h: 16 } : PLAYER_DEFAULT)
  const SPEED =
    speed ?? (scene === 'corridor' ? 150 : SPEED_DEFAULT)

  const ctx = canvas.getContext('2d')
  const input = createInput({ getEnabled: getInputEnabled })

  let player = {
    x: map.spawn.x - PLAYER.w / 2,
    y: map.spawn.y - PLAYER.h / 2,
    w: PLAYER.w,
    h: PLAYER.h
  }
  let facing = scene === 'corridor' ? 'left' : 'down'
  let walkTarget = null
  let pendingHref = null
  let bgImage = null
  let hero = { layers: [], ready: false }
  /** @type {Record<string, HTMLCanvasElement>} */
  let sheets = {}
  let exitDoorSheet = null
  let moving = false
  let raf = 0
  let lastTs = 0
  let time = 0
  let destroyed = false
  let paused = false
  let navigated = false
  let lastHint = ''
  let view = {
    cssW: map.width,
    cssH: map.height,
    sx: 1,
    sy: 1,
    dpr: 1,
    uniformHero: false
  }

  const dpr = Math.min(
    typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    2
  )

  function resizeCss() {
    const parent = canvas.parentElement
    if (scene === 'corridor') {
      // 画布缓冲对齐 CSS 显示尺寸，避免宽扁拉伸小人
      const cssW = Math.max(1, parent?.clientWidth || map.width)
      const cssH = Math.max(1, parent?.clientHeight || 28)
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      view = {
        cssW,
        cssH,
        sx: cssW / map.width,
        sy: cssH / map.height,
        dpr,
        uniformHero: true
      }
      ctx.setTransform(dpr * view.sx, 0, 0, dpr * view.sy, 0, 0)
      return
    }

    const cssW = parent?.clientWidth || map.width * 2
    const scale = cssW / map.width
    const cssH = Math.round(map.height * scale)
    canvas.style.width = '100%'
    canvas.style.height = `${cssH}px`
    canvas.width = Math.round(map.width * dpr)
    canvas.height = Math.round(map.height * dpr)
    view = {
      cssW,
      cssH,
      sx: 1,
      sy: 1,
      dpr,
      uniformHero: false
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  resizeCss()

  loadOptionalImage(map.backgroundUrl).then(img => {
    if (!destroyed) bgImage = img
  })
  loadHeroSprite().then(h => {
    if (!destroyed) hero = h
  })

  if (scene === 'corridor') {
    loadOptionalImage(CORRIDOR_EXIT_DOOR_URL).then(img => {
      if (!destroyed) exitDoorSheet = img
    })
  }

  const sheetUrls = [
    ...new Set(
      (map.props || [])
        .filter(p => p.kind === 'sprite' && p.sheet)
        .map(p => p.sheet)
    )
  ]
  Promise.all(
    sheetUrls.map(async url => {
      const keyed = await loadKeyedSheet(url)
      return [url, keyed]
    })
  ).then(entries => {
    if (destroyed) return
    const next = {}
    for (const [url, keyed] of entries) {
      if (keyed) next[url] = keyed
    }
    sheets = next
  })

  const onVisibility = () => {
    paused = document.hidden
    if (!paused) lastTs = 0
  }
  document.addEventListener('visibilitychange', onVisibility)

  const onResize = () => resizeCss()
  window.addEventListener('resize', onResize)

  function worldFromEvent(e) {
    const rect = canvas.getBoundingClientRect()
    const clientX = e.clientX ?? e.touches?.[0]?.clientX
    const clientY = e.clientY ?? e.touches?.[0]?.clientY
    if (clientX == null) return null
    return {
      x: ((clientX - rect.left) / rect.width) * map.width,
      y: ((clientY - rect.top) / rect.height) * map.height
    }
  }

  function goHref(href) {
    if (navigated || !href || typeof onNavigate !== 'function') return
    navigated = true
    onNavigate(href)
  }

  function handlePointer(e) {
    if (destroyed || navigated) return
    const pt = worldFromEvent(e)
    if (!pt) return
    const hit = findRoomAtPoint(pt.x, pt.y, rooms)
    if (!hit) {
      walkTarget = { x: pt.x - PLAYER.w / 2, y: pt.y - PLAYER.h / 2, href: null }
      return
    }
    if (reducedMotion) {
      goHref(hit.href)
      return
    }
    walkTarget = {
      x: hit.trigger.x + hit.trigger.w / 2 - PLAYER.w / 2,
      y: hit.trigger.y + hit.trigger.h / 2 - PLAYER.h / 2,
      href: touchAutoEnter ? hit.href : null
    }
    pendingHref = touchAutoEnter ? hit.href : null
  }

  canvas.addEventListener('pointerdown', handlePointer)

  function activeRoom() {
    return findRoomAt(player, rooms)
  }

  function hintText(room) {
    if (!room) return ''
    if (scene === 'corridor' && room.id === 'exit') {
      return reducedMotion ? '点按出口返回大厅' : '按 E 返回大厅'
    }
    return reducedMotion
      ? `点按进入 · ${room.name}`
      : `按 E 进入 · ${room.name}`
  }

  function step(dt) {
    if (reducedMotion) return

    let vx = 0
    let vy = 0
    const stick = input.vector()
    if (stick.x || stick.y) {
      walkTarget = null
      pendingHref = null
      vx = stick.x
      vy = stick.y
    } else if (walkTarget) {
      const dx = walkTarget.x - player.x
      const dy = walkTarget.y - player.y
      const dist = Math.hypot(dx, dy)
      if (dist < ARRIVE) {
        const href = walkTarget.href || pendingHref
        walkTarget = null
        pendingHref = null
        if (href) goHref(href)
      } else {
        vx = dx / dist
        vy = dy / dist
      }
    }

    if (scene === 'corridor') {
      vy = 0
    }

    moving = Boolean(vx || vy)
    if (moving) {
      if (Math.abs(vx) > Math.abs(vy)) facing = vx < 0 ? 'left' : 'right'
      else facing = vy < 0 ? 'up' : 'down'
      const moved = moveWithCollision(
        player,
        vx * SPEED * dt,
        vy * SPEED * dt,
        map.walls || []
      )
      player = { ...player, ...moved }
    }

    const room = activeRoom()
    if (
      room &&
      (input.consume('e') || input.consume('enter'))
    ) {
      goHref(room.href)
    }
  }

  function paint(extra = {}) {
    // 走廊每帧重设 transform（hero 会临时切到屏幕空间）
    if (scene === 'corridor') {
      ctx.setTransform(dpr * view.sx, 0, 0, dpr * view.sy, 0, 0)
    }

    const room = activeRoom()
    const hint = hintText(room)
    if (hint !== lastHint) {
      lastHint = hint
      if (typeof onHint === 'function') onHint(hint)
    }
    renderFrame(ctx, {
      map,
      scene,
      rooms,
      player,
      facing,
      activeRoom: room,
      hint: scene === 'corridor' ? '' : hint,
      bgImage,
      hero,
      sheets,
      view: scene === 'corridor' ? view : null,
      exitDoorSheet,
      scrollProgress: scene === 'corridor' ? readScrollProgress() : 0,
      progressTheme: scene === 'corridor' ? readProgressTheme() : null,
      moving,
      time,
      animateProps: !reducedMotion && !document.hidden,
      ...extra
    })
  }

  function frame(ts) {
    if (destroyed) return
    raf = requestAnimationFrame(frame)
    if (paused) return
    if (!lastTs) lastTs = ts
    const dt = Math.min(0.05, (ts - lastTs) / 1000)
    lastTs = ts
    time += dt
    step(dt)
    paint()
  }

  if (reducedMotion) {
    moving = false
    paint({ time: 0, animateProps: false })
    Promise.all([
      loadOptionalImage(map.backgroundUrl),
      loadHeroSprite(),
      scene === 'corridor'
        ? loadOptionalImage(CORRIDOR_EXIT_DOOR_URL)
        : Promise.resolve(null),
      Promise.all(
        sheetUrls.map(async url => {
          const keyed = await loadKeyedSheet(url)
          return [url, keyed]
        })
      )
    ]).then(([img, h, door, sheetEntries]) => {
      if (destroyed) return
      bgImage = img
      hero = h
      exitDoorSheet = door
      const next = {}
      for (const [url, keyed] of sheetEntries) {
        if (keyed) next[url] = keyed
      }
      sheets = next
      paint({ time: 0, animateProps: false })
    })
  } else {
    raf = requestAnimationFrame(frame)
  }

  return {
    destroy() {
      destroyed = true
      cancelAnimationFrame(raf)
      input.destroy()
      canvas.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', onResize)
    }
  }
}
