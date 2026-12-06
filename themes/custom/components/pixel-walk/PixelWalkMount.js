import { useCallback, useEffect, useRef, useState } from 'react'
import { createWalker } from './engine/createWalker'

/**
 * 客户端画布挂载：创建 / 销毁 walker
 * @param {boolean} [requireHover] 为 true 时仅 hover/focus 才响应键盘（分类走廊防抢键）
 */
export default function PixelWalkMount({
  scene,
  rooms,
  map,
  onNavigate,
  onHint,
  requireHover = false,
  className = ''
}) {
  const canvasRef = useRef(null)
  const navRef = useRef(onNavigate)
  navRef.current = onNavigate
  const hintRef = useRef(onHint)
  hintRef.current = onHint
  const inputEnabledRef = useRef(!requireHover)
  const [hovered, setHovered] = useState(!requireHover)

  useEffect(() => {
    inputEnabledRef.current = !requireHover || hovered
  }, [requireHover, hovered])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !map || !rooms?.length) return undefined

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const walker = createWalker(canvas, {
      scene,
      rooms,
      map,
      reducedMotion,
      touchAutoEnter: true,
      getInputEnabled: () => inputEnabledRef.current,
      onNavigate: href => navRef.current?.(href),
      onHint: text => hintRef.current?.(text)
    })

    return () => walker.destroy()
  }, [scene, rooms, map, requireHover])

  const onEnter = useCallback(() => {
    if (requireHover) setHovered(true)
  }, [requireHover])
  const onLeave = useCallback(() => {
    if (requireHover) setHovered(false)
  }, [requireHover])

  return (
    <div
      className={`pixel-walk__stage ${className}`.trim()}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}>
      <canvas
        ref={canvasRef}
        className='pixel-walk__canvas'
        tabIndex={0}
        role='application'
        aria-label={
          scene === 'corridor'
            ? '分类走廊：左右移动，最左按 E 或点 exit 回大厅'
            : '像素大厅：方向键或 WASD 移动，E 进入房间；触屏请点按房门'
        }
      />
    </div>
  )
}
