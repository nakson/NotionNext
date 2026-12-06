import { siteConfig } from '@/lib/config'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import CONFIG from '../../config'
import {
  CATEGORY_CATALOG,
  getCategoryDefByName
} from '../../category/catalog'
import {
  BANNER_DEFAULT_URL,
  getBannerCandidates,
  getCorridorConfig
} from './config/corridors'

const PixelWalkMount = dynamic(() => import('./PixelWalkMount'), {
  ssr: false,
  loading: () => (
    <div className='pixel-walk__loading cyber-mono pixel-walk__loading--strip'>
      …
    </div>
  )
})

function resolveCategoryId(def) {
  if (!def) return null
  return (
    Object.entries(CATEGORY_CATALOG).find(([, d]) => d.name === def.name)?.[0] ||
    null
  )
}

function buildCorridor(def) {
  const id = resolveCategoryId(def)
  const cfg = getCorridorConfig(id)
  if (!cfg || !def) {
    return { map: null, rooms: [], title: '', bannerCandidates: [BANNER_DEFAULT_URL] }
  }

  const map = {
    width: cfg.width,
    height: cfg.height,
    spawn: cfg.spawn,
    walls: cfg.walls,
    backgroundUrl: cfg.backgroundUrl,
    tint: cfg.tint,
    floor: cfg.floor,
    translucent: cfg.translucent,
    progressBar: cfg.progressBar,
    exitCellW: cfg.exitCellW,
    props: cfg.props || []
  }

  const rooms = [
    {
      id: 'exit',
      name: '大厅',
      href: '/',
      trigger: cfg.exit,
      label: {
        x: cfg.exit.x + cfg.exit.w / 2,
        y: cfg.exit.y + cfg.exit.h / 2
      }
    }
  ]

  return {
    map,
    rooms,
    title: cfg.label || def.name,
    bannerCandidates: getBannerCandidates(id)
  }
}

/**
 * 分类页顶：全宽 sticky banner + 极矮可走通道
 */
export default function CategoryCorridorStrip({ category }) {
  const enabled = siteConfig('CATEGORY_CORRIDOR_WALK_ENABLE', true, CONFIG)
  const router = useRouter()
  const [bannerIndex, setBannerIndex] = useState(0)
  const [hint, setHint] = useState('')

  const { map, rooms, title, bannerCandidates } = useMemo(() => {
    const def = getCategoryDefByName(category)
    return buildCorridor(def)
  }, [category])

  const bannerSrc =
    bannerCandidates[Math.min(bannerIndex, bannerCandidates.length - 1)] ||
    BANNER_DEFAULT_URL

  // 当前格式 404 则试下一个；都失败落到 default（候选末尾）
  const onBannerError = useCallback(() => {
    setBannerIndex(i => {
      if (i >= bannerCandidates.length - 1) return i
      return i + 1
    })
  }, [bannerCandidates.length])

  const onHint = useCallback(text => {
    setHint(text || '')
  }, [])

  // category 变化时从第一种格式重新试
  useEffect(() => {
    setBannerIndex(0)
    setHint('')
  }, [category])

  if (!enabled || !map || !rooms.length) return null

  return (
    <section
      className='pixel-walk pixel-walk--corridor'
      aria-label={`${title || '分类'}走廊`}>
      <div className='pixel-walk__banner'>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`${category}-${bannerSrc}`}
          src={bannerSrc}
          alt=''
          className='pixel-walk__banner-img'
          onError={onBannerError}
        />
      </div>

      <div className='pixel-walk__track'>
        <div className='pixel-walk__track-meta'>
          <button
            type='button'
            className='pixel-walk__track-exit cyber-mono'
            onClick={() => {
              void router.push('/')
            }}>
            <span className='pixel-walk__track-title'>{title}</span>
            <span className='pixel-walk__track-sep' aria-hidden='true'>
              ·
            </span>
            <span className='pixel-walk__track-exit-label'>exit ←</span>
          </button>
        </div>

        <div className='pixel-walk__track-stage'>
          <PixelWalkMount
            scene='corridor'
            rooms={rooms}
            map={map}
            requireHover
            onHint={onHint}
            onNavigate={href => {
              void router.push(href)
            }}
          />
        </div>

        <span
          className={`pixel-walk__hint cyber-mono${hint ? ' is-active' : ''}`}
          aria-live='polite'>
          {hint || '按 E 返回大厅'}
        </span>
      </div>
    </section>
  )
}
