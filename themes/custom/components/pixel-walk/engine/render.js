import { drawHeroSprite } from './heroSprite'

/**
 * 纯 Canvas 绘制：底板 / 占位地板 / props / 门 / 角色 / 提示
 */

/** 无底板图时的完整大厅占位：墙 / 地板砖 / 地毯 / 踢脚线 */
function drawPlaceholderLobby(ctx, map) {
  const { width: w, height: h } = map
  // 外墙
  ctx.fillStyle = '#1d2021'
  ctx.fillRect(0, 0, w, h)
  // 墙面（上沿）
  ctx.fillStyle = '#3c3836'
  ctx.fillRect(0, 0, w, 22)
  ctx.fillStyle = '#504945'
  ctx.fillRect(0, 18, w, 4)
  // 地板砖
  const floorX = 14
  const floorY = 22
  const floorW = w - 28
  const floorH = h - 40
  ctx.fillStyle = '#282828'
  ctx.fillRect(floorX, floorY, floorW, floorH)
  ctx.strokeStyle = '#3c3836'
  for (let y = floorY; y < floorY + floorH; y += 16) {
    for (let x = floorX; x < floorX + floorW; x += 16) {
      ctx.strokeRect(x + 0.5, y + 0.5, 15, 15)
    }
  }
  // 中央地毯
  ctx.fillStyle = '#9d0006'
  ctx.globalAlpha = 0.55
  ctx.fillRect(88, 48, 144, 72)
  ctx.globalAlpha = 1
  ctx.fillStyle = '#cc241d'
  ctx.fillRect(96, 54, 128, 60)
  ctx.strokeStyle = '#fabd2f'
  ctx.strokeRect(96.5, 54.5, 127, 59)
  // 地毯纹样
  ctx.fillStyle = 'rgba(250,189,47,0.35)'
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(108 + i * 22, 78, 10, 4)
  }
  // 下墙踢脚
  ctx.fillStyle = '#3c3836'
  ctx.fillRect(0, h - 18, w, 18)
  ctx.fillStyle = '#504945'
  ctx.fillRect(0, h - 18, w, 3)
  // 左右墙柱
  ctx.fillStyle = '#1d2021'
  ctx.fillRect(0, 0, 14, h)
  ctx.fillRect(w - 14, 0, 14, h)
}

/**
 * 进度条通道：浅槽 + 已读覆盖（长度 = 页面滚动进度）+ 左出口格
 * progressTheme: { trough, fill, edge } — 浅色主题浅绿 / 深色主题浅黄
 */
function drawPlaceholderCorridor(
  ctx,
  map,
  scrollProgress = 0,
  doorSheet,
  exitActive,
  progressTheme = null,
  view = null
) {
  const { width: w, height: h } = map
  const tint = map.tint || '#83a598'
  const pad = Math.max(2, Math.floor(h * 0.08))
  const trackY = pad
  const trackH = h - pad * 2
  const cellW = map.exitCellW || 44
  const p = Math.min(1, Math.max(0, scrollProgress))
  const trough = progressTheme?.trough || 'rgba(128,128,128,0.12)'
  const fill = progressTheme?.fill || 'rgba(104,157,106,0.4)'
  const edge = progressTheme?.edge || tint

  // 未读浅槽
  ctx.fillStyle = trough
  ctx.fillRect(0, trackY, w, trackH)

  // 已读覆盖（主题色）
  const fillW = Math.round(w * p)
  if (fillW > 0) {
    ctx.fillStyle = fill
    ctx.fillRect(0, trackY, fillW, trackH)
  }

  // 进度格线（极淡）
  ctx.strokeStyle = progressTheme?.grid || 'rgba(0,0,0,0.04)'
  ctx.lineWidth = 1
  for (let x = cellW; x < w; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, trackY + 1)
    ctx.lineTo(x + 0.5, trackY + trackH - 1)
    ctx.stroke()
  }

  // 外框弱化
  ctx.strokeStyle = edge
  ctx.globalAlpha = 0.14
  ctx.strokeRect(0.5, trackY + 0.5, w - 1, trackH - 1)
  ctx.globalAlpha = 1

  // 出口格底（世界坐标）；门图改屏幕空间等比绘制，避免被 sx≠sy 拉扁
  ctx.fillStyle = exitActive ? 'rgba(250,189,47,0.22)' : 'rgba(0,0,0,0.16)'
  ctx.fillRect(0, trackY, cellW, trackH)
  ctx.strokeStyle = exitActive ? '#fabd2f' : edge
  ctx.globalAlpha = exitActive ? 0.7 : 0.18
  ctx.strokeRect(0.5, trackY + 0.5, cellW - 1, trackH - 1)
  ctx.globalAlpha = 1

  drawExitDoorImage(ctx, doorSheet, view, exitActive, edge)
}

/** 门图：屏幕空间 1:1 比例，靠左、高度贴通道 */
function drawExitDoorImage(ctx, doorImg, view, active, tint) {
  if (!doorImg?.naturalWidth) {
    if (!view) return
    // 无图占位也用屏幕空间，避免拉伸
    ctx.save()
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    ctx.fillStyle = active ? '#fabd2f' : tint
    ctx.globalAlpha = 0.85
    const h = view.cssH - 2
    const w = h * 0.55
    ctx.fillRect(1, 1, w, h)
    ctx.globalAlpha = 1
    ctx.restore()
    return
  }

  if (!view?.dpr) {
    // 无 view 时退回世界坐标但保持源图宽高比（仍可能被外层 transform 影响）
    const sw = doorImg.naturalWidth
    const sh = doorImg.naturalHeight
    const scale = Math.min(24 / sw, 32 / sh)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(doorImg, 0, 0, sw, sh, 0, 2, sw * scale, sh * scale)
    return
  }

  const sw = doorImg.naturalWidth
  const sh = doorImg.naturalHeight
  // 高度贴满通道，宽度按原比例（不横向拉）
  const dh = Math.max(2, view.cssH - 2)
  const dw = dh * (sw / sh)
  const dx = 0
  const dy = (view.cssH - dh) / 2

  ctx.save()
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(doorImg, 0, 0, sw, sh, dx, dy, dw, dh)
  ctx.restore()
}

/**
 * @param {boolean} [spriteDoors] 底板已画门时只高亮+标签，避免色块盖住美术
 */
function drawDoor(ctx, room, active, spriteDoors = false) {
  const t = room.trigger
  if (!spriteDoors) {
    ctx.fillStyle = active ? '#fabd2f' : '#665c54'
    ctx.fillRect(t.x, t.y, t.w, t.h)
    ctx.fillStyle = active ? '#1d2021' : '#282828'
    ctx.fillRect(t.x + 4, t.y + 3, t.w - 8, t.h - 6)
  } else if (active) {
    ctx.strokeStyle = '#fabd2f'
    ctx.lineWidth = 1
    ctx.strokeRect(t.x + 0.5, t.y + 0.5, t.w - 1, t.h - 1)
  }
  // 有精灵门时不在门上叠字（避免中/英重贴）；靠近时用底部 hint 提示分类名
  if (!spriteDoors && room.label && room.name && room.id !== 'exit') {
    ctx.fillStyle = active ? '#fabd2f' : '#ebdbb2'
    ctx.font = 'bold 8px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(room.name, room.label.x, room.label.y)
  }
}

function propColor(p, time, animate) {
  const colors = p.colors || ['#fabd2f']
  if (!animate || !p.fps) return colors[0]
  return colors[Math.floor(time * p.fps) % colors.length]
}

function drawProps(ctx, props, time, animate, sheets) {
  if (!props?.length) return
  for (const p of props) {
    const kind = p.kind || 'box'
    const glow = propColor(p, time, animate)

    // 图集精灵（黑底已在 loadKeyedSheet 抠掉）
    if (kind === 'sprite') {
      const sheet = sheets?.[p.sheet]
      if (!sheet) continue
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(
        sheet,
        p.sx,
        p.sy,
        p.sw,
        p.sh,
        p.x,
        p.y,
        p.w,
        p.h
      )
      continue
    }

    if (kind === 'vending') {
      ctx.fillStyle = '#1d2021'
      ctx.fillRect(p.x, p.y, p.w, p.h)
      ctx.fillStyle = '#3c3836'
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 8)
      // 屏幕闪烁
      ctx.fillStyle = glow
      ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, 12)
      // 饮料格
      ctx.fillStyle = '#458588'
      ctx.fillRect(p.x + 4, p.y + 20, 8, 6)
      ctx.fillStyle = '#cc241d'
      ctx.fillRect(p.x + 14, p.y + 20, 8, 6)
      ctx.fillStyle = '#98971a'
      ctx.fillRect(p.x + 4, p.y + 28, 8, 6)
      ctx.fillStyle = '#d79921'
      ctx.fillRect(p.x + 14, p.y + 28, 8, 6)
      // 出货口
      ctx.fillStyle = '#282828'
      ctx.fillRect(p.x + 4, p.y + p.h - 10, p.w - 8, 6)
      continue
    }

    if (kind === 'lamp') {
      ctx.fillStyle = '#665c54'
      ctx.fillRect(p.x + 3, p.y + 8, 4, p.h - 8)
      ctx.fillStyle = '#3c3836'
      ctx.fillRect(p.x + 1, p.y + p.h - 3, 8, 3)
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(p.x + 5, p.y + 5, 5, 0, Math.PI * 2)
      ctx.fill()
      // 柔光
      ctx.fillStyle = glow
      ctx.globalAlpha = 0.2
      ctx.beginPath()
      ctx.arc(p.x + 5, p.y + 5, 10, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
      continue
    }

    if (kind === 'neon') {
      ctx.fillStyle = '#1d2021'
      ctx.fillRect(p.x, p.y, p.w, p.h)
      ctx.fillStyle = glow
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4)
      ctx.fillStyle = '#ebdbb2'
      ctx.font = '6px monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('OPEN', p.x + p.w / 2, p.y + p.h / 2)
      continue
    }

    if (kind === 'plant') {
      ctx.fillStyle = '#665c54'
      ctx.fillRect(p.x + 3, p.y + 8, 10, 8)
      ctx.fillStyle = '#98971a'
      ctx.fillRect(p.x + 2, p.y + 2, 12, 8)
      ctx.fillStyle = '#b8bb26'
      ctx.fillRect(p.x + 5, p.y, 6, 6)
      continue
    }

    // 默认小方块
    ctx.fillStyle = '#1d2021'
    ctx.fillRect(p.x, p.y, p.w, p.h)
    ctx.fillStyle = glow
    ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, Math.max(4, p.h * 0.35))
  }
}

function drawHeroFallback(ctx, player, facing, view) {
  // 走廊：屏幕空间正方形，避免非等比拉伸
  if (view?.uniformHero) {
    const size = Math.max(18, Math.ceil(view.cssH * 1.65))
    const footFromTop = 0.92
    const cx = (player.x + player.w / 2) * view.sx
    const cy = view.cssH + 6
    ctx.save()
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    const x = cx - size / 2
    const y = cy - size * footFromTop
    ctx.fillStyle = '#1d2021'
    ctx.fillRect(x, y + 2, size, size - 2)
    ctx.fillStyle = '#ebdbb2'
    ctx.fillRect(x + 2, y, size - 4, 6)
    ctx.fillStyle = '#83a598'
    ctx.fillRect(x + 1, y + 6, size - 2, size - 8)
    ctx.fillStyle = '#fabd2f'
    if (facing === 'left') ctx.fillRect(x, y + size * 0.45, 2, 2)
    else if (facing === 'right') ctx.fillRect(x + size - 2, y + size * 0.45, 2, 2)
    else ctx.fillRect(x + size / 2 - 1, y + size * footFromTop - 3, 2, 2)
    ctx.restore()
    return
  }
  const { x, y, w, h } = player
  ctx.fillStyle = '#1d2021'
  ctx.fillRect(x, y + 2, w, h - 2)
  ctx.fillStyle = '#ebdbb2'
  ctx.fillRect(x + 2, y, w - 4, 6)
  ctx.fillStyle = '#83a598'
  ctx.fillRect(x + 1, y + 6, w - 2, h - 8)
  ctx.fillStyle = '#fabd2f'
  if (facing === 'left') ctx.fillRect(x, y + 8, 2, 2)
  else if (facing === 'right') ctx.fillRect(x + w - 2, y + 8, 2, 2)
  else if (facing === 'up') ctx.fillRect(x + w / 2 - 1, y + 1, 2, 2)
  else ctx.fillRect(x + w / 2 - 1, y + h - 3, 2, 2)
}

function drawHint(ctx, map, text) {
  if (!text) return
  const pad = 6
  // 矮通道用更小字，避免盖住角色
  const fontSize = map.height <= 56 ? 8 : 10
  ctx.font = `${fontSize}px monospace`
  const tw = ctx.measureText(text).width
  const bx = Math.max(4, (map.width - tw) / 2 - pad)
  const by = Math.max(2, map.height - (map.height <= 56 ? 14 : 22))
  const bh = map.height <= 56 ? 12 : 16
  ctx.fillStyle = 'color-mix(in srgb, var(--cyber-bg-deep, #1d2021) 75%, transparent)'
  // canvas 不吃 CSS color-mix，用半透明深色兜底
  ctx.fillStyle = 'rgba(29,32,33,0.72)'
  ctx.fillRect(bx, by, tw + pad * 2, bh)
  ctx.strokeStyle = '#fabd2f'
  ctx.globalAlpha = 0.85
  ctx.strokeRect(bx + 0.5, by + 0.5, tw + pad * 2 - 1, bh - 1)
  ctx.globalAlpha = 1
  ctx.fillStyle = '#ebdbb2'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, bx + pad, by + bh / 2)
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state
 */
export function renderFrame(ctx, state) {
  const {
    map,
    scene,
    rooms,
    player,
    facing,
    activeRoom,
    hint,
    bgImage,
    hero,
    sheets,
    moving,
    time,
    animateProps,
    scrollProgress = 0,
    view = null,
    exitDoorSheet = null,
    progressTheme = null
  } = state

  ctx.imageSmoothingEnabled = false
  ctx.clearRect(0, 0, map.width, map.height)

  const hasBg = Boolean(bgImage && bgImage.complete && bgImage.naturalWidth)
  const exitActive = Boolean(activeRoom && activeRoom.id === 'exit')

  // 走廊始终画进度条（不盖底板图，避免打乱进度视觉）
  if (scene === 'corridor') {
    drawPlaceholderCorridor(
      ctx,
      map,
      scrollProgress,
      exitDoorSheet,
      exitActive,
      progressTheme,
      view
    )
  } else if (hasBg) {
    ctx.drawImage(bgImage, 0, 0, map.width, map.height)
  } else {
    drawPlaceholderLobby(ctx, map)
  }

  // 无底板图时补画吧台；有 lobby-hall.png 时吧台应画在图里，避免叠两层
  if (!hasBg && map.walls && scene === 'lobby') {
    const desk = map.walls.find(w => w.w === 60 && (w.h === 24 || w.h === 28))
    if (desk) {
      ctx.fillStyle = '#504945'
      ctx.fillRect(desk.x, desk.y, desk.w, desk.h)
      ctx.fillStyle = '#ebdbb2'
      ctx.font = '7px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('FRONT DESK', desk.x + desk.w / 2, desk.y + desk.h / 2)
    }
  }

  // 有底板图时默认不叠 props（装饰应画进 PNG）；需闪烁的可在 prop 上标 overlay: true
  const propsToDraw = hasBg
    ? (map.props || []).filter(p => p.overlay)
    : map.props
  drawProps(ctx, propsToDraw, time, animateProps, sheets)

  for (const room of rooms) {
    if (scene === 'corridor' && room.id === 'exit') continue
    drawDoor(
      ctx,
      room,
      activeRoom && activeRoom.id === room.id,
      hasBg
    )
  }

  const drawn = drawHeroSprite(ctx, hero, player, facing, moving, time, view)
  if (!drawn) drawHeroFallback(ctx, player, facing, view)
  drawHint(ctx, map, hint)
}

/**
 * 尝试加载背景；失败则保持 null（走占位绘制）
 */
export function loadOptionalImage(url) {
  return new Promise(resolve => {
    if (!url || typeof Image === 'undefined') {
      resolve(null)
      return
    }
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

/** 加载图集并把近黑像素抠成透明（Retro Interior 黑底） */
export function loadKeyedSheet(url) {
  return loadOptionalImage(url).then(img => {
    if (!img) return null
    const c = document.createElement('canvas')
    c.width = img.naturalWidth || img.width
    c.height = img.naturalHeight || img.height
    const x = c.getContext('2d')
    x.drawImage(img, 0, 0)
    const data = x.getImageData(0, 0, c.width, c.height)
    const px = data.data
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] < 14 && px[i + 1] < 14 && px[i + 2] < 14) px[i + 3] = 0
    }
    x.putImageData(data, 0, 0)
    return c
  })
}
