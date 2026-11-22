import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

type Pt = { x: number; y: number }

/** 手写草稿板：手指/手写笔直接写，支持撤销与清空，换卡自动清空。 */
export default function DraftPad({ resetKey }: { resetKey: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const strokes = useRef<Pt[][]>([])
  const drawing = useRef<Pt[] | null>(null)
  const [count, setCount] = useState(0)

  const paint = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const dark = document.documentElement.classList.contains('dark')
    ctx.strokeStyle = dark ? '#E6EDF3' : '#0F172A'
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const all = drawing.current ? [...strokes.current, drawing.current] : strokes.current
    for (const s of all) {
      if (!s.length) continue
      ctx.beginPath()
      ctx.moveTo(s[0].x, s[0].y)
      if (s.length === 1) {
        ctx.lineTo(s[0].x + 0.6, s[0].y + 0.6)
      } else {
        for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y)
      }
      ctx.stroke()
    }
  }, [])

  useEffect(() => {
    strokes.current = []
    drawing.current = null
    setCount(0)
    paint()
  }, [resetKey, paint])

  useEffect(() => {
    paint()
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => paint()) : null
    if (ro && canvasRef.current) ro.observe(canvasRef.current)
    const mo = new MutationObserver(() => paint())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      ro?.disconnect()
      mo.disconnect()
    }
  }, [paint])

  const pos = (e: PointerEvent<HTMLCanvasElement>): Pt => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <div className="rounded-card bg-white/90 p-3 ring-1 ring-slate-900/[0.05] dark:bg-white/[0.04] dark:ring-white/[0.07]">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[0.7rem] font-medium text-slate-400">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4Z" />
            <path d="m13.5 6.5 4 4" />
          </svg>
          草稿纸
        </div>
        <div className="flex gap-4">
          <button
            className="text-[0.72rem] text-slate-400 disabled:opacity-40"
            disabled={count === 0}
            onClick={() => {
              strokes.current.pop()
              setCount(strokes.current.length)
              paint()
            }}
          >
            撤销
          </button>
          <button
            className="text-[0.72rem] text-slate-400 disabled:opacity-40"
            disabled={count === 0}
            onClick={() => {
              strokes.current = []
              setCount(0)
              paint()
            }}
          >
            清空
          </button>
        </div>
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="draft-canvas h-44 w-full touch-none rounded-[14px] bg-white ring-1 ring-slate-900/[0.06] dark:bg-[#0E1720] dark:ring-white/10"
          onPointerDown={(e) => {
            e.stopPropagation()
            e.currentTarget.setPointerCapture?.(e.pointerId)
            drawing.current = [pos(e)]
            paint()
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return
            drawing.current.push(pos(e))
            paint()
          }}
          onPointerUp={(e) => {
            e.stopPropagation()
            if (drawing.current) {
              strokes.current.push(drawing.current)
              drawing.current = null
              setCount(strokes.current.length)
              paint()
            }
          }}
          onPointerCancel={() => {
            drawing.current = null
            paint()
          }}
        />
        {count === 0 ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[0.72rem] text-slate-400/80">
            用手指或手写笔在这里写
          </div>
        ) : null}
      </div>
    </div>
  )
}
