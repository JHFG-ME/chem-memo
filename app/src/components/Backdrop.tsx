import { useState } from 'react'

/**
 * 沉浸式背景：每次冷启动随机挑一张星空/夜景图，淡入后静止（不轮播、不动画）。
 * 只服务深色主题（v1 不做亮色），无 JS 定时器、无网络请求。
 * 注意：图片按原始像素使用，不做放大 —— 放大只会更糊。
 */
const SLIDES = ['/bg-1.jpg', '/bg-2.jpg', '/bg-3.jpg']

export default function Backdrop() {
  // 只在挂载时算一次：同一个会话内切页面不会换图，重开 App 才换
  const [src] = useState(() => SLIDES[Math.floor(Math.random() * SLIDES.length)])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      <div
        className="bg-photo absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${src}')` }}
      />
      {/* 暗罩：上薄下厚，保证顶标题可读、底栏和按钮压得住 */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#050d14]/40 via-[#050d14]/58 to-[#050d14]/82" />
      {/* 极淡的蓝色光晕，给纯黑加一点呼吸 */}
      <div className="absolute inset-x-0 top-0 h-1/2 bg-[radial-gradient(120%_70%_at_50%_-10%,rgba(74,158,234,0.16),transparent_65%)]" />
    </div>
  )
}
