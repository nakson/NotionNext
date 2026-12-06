import { HERO_FRAME, HERO_LAYERS } from '../config/hero'

function loadImage(url) {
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

/**
 * 加载分层 Idle/Walk 表；任一层失败则该层跳过
 * @returns {Promise<{ layers: object[], ready: boolean }>}
 */
export async function loadHeroSprite() {
  const layers = []
  await Promise.all(
    HERO_LAYERS.map(async def => {
      const [idle, walk] = await Promise.all([
        loadImage(def.idle),
        loadImage(def.walk)
      ])
      if (idle || walk) {
        layers.push({ id: def.id, idle, walk })
      }
    })
  )
  // 保持配置顺序
  const order = HERO_LAYERS.map(l => l.id)
  layers.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  return { layers, ready: layers.length > 0 }
}

/**
 * 绘制角色（逻辑坐标，以碰撞盒中心对齐精灵中心偏下）
 * @param {object} [view] 走廊用：屏幕空间等比绘制，避免宽画布压扁
 */
export function drawHeroSprite(ctx, hero, player, facing, moving, time, view) {
  if (!hero?.ready || !hero.layers?.length) return false

  const { w: fw, h: fh, count, walkFps, idleFps } = HERO_FRAME
  const fps = moving ? walkFps : idleFps
  const frame = Math.floor(time * fps) % count
  const flip = facing === 'left'
  const sx = frame * fw

  ctx.save()
  ctx.imageSmoothingEnabled = false

  if (view?.uniformHero) {
    // 源图脚约在框高 92% 处；再略下移贴通道底
    const fill = 1.65
    const footFromTop = 0.92
    const size = Math.max(18, Math.ceil(view.cssH * fill))
    const cx = (player.x + player.w / 2) * view.sx
    const cy = view.cssH + 6 // 再往下贴底
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    ctx.translate(cx, cy)
    if (flip) ctx.scale(-1, 1)
    for (const layer of hero.layers) {
      const img = moving ? layer.walk || layer.idle : layer.idle || layer.walk
      if (!img || !img.complete || !img.naturalWidth) continue
      ctx.drawImage(
        img,
        sx,
        0,
        fw,
        fh,
        -size / 2,
        -size * footFromTop,
        size,
        size
      )
    }
    ctx.restore()
    return true
  }

  // 大厅：世界坐标，正方形（源图比例）
  const drawSize = Math.max(24, Math.round(player.h * 1.35))
  const cx = player.x + player.w / 2
  const cy = player.y + player.h - 2
  ctx.translate(cx, cy)
  if (flip) ctx.scale(-1, 1)

  for (const layer of hero.layers) {
    const img = moving ? layer.walk || layer.idle : layer.idle || layer.walk
    if (!img || !img.complete || !img.naturalWidth) continue
    ctx.drawImage(
      img,
      sx,
      0,
      fw,
      fh,
      -drawSize / 2,
      -drawSize + 2,
      drawSize,
      drawSize
    )
  }

  ctx.restore()
  return true
}
