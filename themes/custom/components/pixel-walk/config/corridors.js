/**
 * 分类走廊：进度条通道 + banner
 * banner：banners/banner-{id}.{png|gif|jpg|jpeg|webp}，都没有才用 banner-defaut.gif
 */

const BANNER_DIR = '/images/pixel-walk/banners'

/** 按优先级尝试的扩展名 */
export const BANNER_EXTS = ['png', 'gif', 'jpg', 'jpeg', 'webp']

/** 找不到分类专用图时的回退（文件名拼写 defaut 与仓库一致） */
export const BANNER_DEFAULT_URL = `${BANNER_DIR}/banner-defaut.gif`

/** 左出口格：独立门图（原比例装进出口格） */
export const CORRIDOR_EXIT_DOOR_URL = `${BANNER_DIR}/pixel_door.png`

/**
 * 某分类 banner 候选 URL（常见格式 → 最后 default）
 * @param {string|null} categoryId
 * @returns {string[]}
 */
export function getBannerCandidates(categoryId) {
  if (!categoryId) return [BANNER_DEFAULT_URL]
  return [
    ...BANNER_EXTS.map(ext => `${BANNER_DIR}/banner-${categoryId}.${ext}`),
    BANNER_DEFAULT_URL
  ]
}

/** 极矮进度条通道；左格为出口 */
const BASE = {
  width: 640,
  height: 36,
  exitCellW: 26,
  exit: { x: 0, y: 2, w: 26, h: 32 },
  // 出生贴通道逻辑底（视觉脚底另对齐 css 底边）
  spawn: { x: 520, y: 26 },
  walls: [
    { x: 0, y: 0, w: 640, h: 2 },
    { x: 0, y: 34, w: 640, h: 2 },
    // 左挡在出口门内侧：走到门即停，不能再往左穿出
    { x: 0, y: 0, w: 6, h: 36 },
    { x: 628, y: 0, w: 12, h: 36 }
  ],
  floor: 'transparent',
  translucent: true,
  progressBar: true,
  props: []
}

/** @type {Record<string, object>} */
export const CORRIDOR_BY_ID = {
  reading: {
    ...BASE,
    tint: '#689d6a',
    backgroundUrl: '/images/pixel-walk/corridor-reading.png',
    label: '藏书阁 · 走廊'
  },
  music: {
    ...BASE,
    tint: '#b16286',
    backgroundUrl: '/images/pixel-walk/corridor-music.png',
    label: '音律轩 · 走廊'
  },
  essay: {
    ...BASE,
    tint: '#83a598',
    backgroundUrl: '/images/pixel-walk/corridor-essay.png',
    label: '随想亭 · 走廊'
  },
  recipe: {
    ...BASE,
    tint: '#fe8019',
    backgroundUrl: '/images/pixel-walk/corridor-recipe.png',
    label: '食味斋 · 走廊'
  },
  notes: {
    ...BASE,
    tint: '#d79921',
    backgroundUrl: '/images/pixel-walk/corridor-notes.png',
    label: '札记室 · 走廊'
  },
  film: {
    ...BASE,
    tint: '#458588',
    backgroundUrl: '/images/pixel-walk/corridor-film.png',
    label: '影画廊 · 走廊'
  }
}

export function getCorridorConfig(categoryId) {
  return CORRIDOR_BY_ID[categoryId] || null
}
