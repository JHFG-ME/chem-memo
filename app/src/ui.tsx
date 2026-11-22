import { NavLink, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'

const TABS = [
  { to: '/', label: '今日', icon: 'today' },
  { to: '/cards', label: '方程式', icon: 'flask' },
  { to: '/judge', label: '判断题', icon: 'check' },
  { to: '/me', label: '我的', icon: 'user' },
] as const

function TabIcon({ name, active }: { name: (typeof TABS)[number]['icon']; active: boolean }) {
  const stroke = active ? 'currentColor' : 'currentColor'
  const common = { fill: 'none', stroke, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      {name === 'today' ? (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="4" {...common} />
          <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" {...common} />
          <circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none" />
        </>
      ) : null}
      {name === 'flask' ? (
        <>
          <path d="M9 3.5h6M10 3.5v6.2L4.9 18.4c-.5.8.1 1.9 1.1 1.9h12c1 0 1.6-1.1 1.1-1.9L14 9.7V3.5" {...common} />
          <path d="M7.4 15.5h9.2" {...common} />
        </>
      ) : null}
      {name === 'check' ? (
        <>
          <circle cx="12" cy="12" r="8.8" {...common} />
          <path d="m8.2 12.2 2.5 2.5 5.1-5.2" {...common} />
        </>
      ) : null}
      {name === 'user' ? (
        <>
          <circle cx="12" cy="8.2" r="3.6" {...common} />
          <path d="M4.8 20.2c.7-3.6 3.5-5.6 7.2-5.6s6.5 2 7.2 5.6" {...common} />
        </>
      ) : null}
    </svg>
  )
}

export function TabBar() {
  return (
    <nav className="sticky bottom-0 z-20 border-t border-white/50 bg-white/60 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0C171E]/70">
      <div className="safe-bottom flex px-4 pt-1.5">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.to === '/'}
            aria-label={t.label}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1.5 py-2 transition ${
                isActive ? 'text-brand dark:text-brand-dark' : 'text-slate-400/90 dark:text-slate-500'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="scale-[1.18]">
                  <TabIcon name={t.icon} active={isActive} />
                </span>
                <span
                  className={`h-[3px] w-4 rounded-full transition ${
                    isActive ? 'bg-brand dark:bg-brand-dark' : 'bg-transparent'
                  }`}
                />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export function isFullScreen(path: string): boolean {
  return path.startsWith('/review') || path.startsWith('/judge/session') || path.startsWith('/onboarding')
}

export function useIsFullScreen(): boolean {
  const { pathname } = useLocation()
  return isFullScreen(pathname)
}

export function Ring({
  value,
  label,
  sub,
  size = 200,
}: {
  value: number
  label: string
  sub?: ReactNode
  size?: number
}) {
  const r = size / 2 - 14
  const c = 2 * Math.PI * r
  const pct = Math.min(1, Math.max(0, value / 120))
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute inset-4 rounded-full bg-brand/10 blur-2xl dark:bg-brand/20" aria-hidden />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="9"
          className="stroke-slate-200/80 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          className="stroke-brand dark:stroke-brand-dark"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-[2.9rem] font-bold leading-none tracking-tight">{value}</span>
        <span className="mt-1.5 text-[0.72rem] font-medium tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
        {sub}
      </div>
    </div>
  )
}

export function Bars({ data, height = 44 }: { data: number[]; height?: number }) {
  const max = Math.max(1, ...data)
  return (
    <div className="flex items-end gap-1.5" style={{ height }}>
      {data.map((v, i) => (
        <div key={i} className="flex-1 overflow-hidden rounded-md bg-slate-100/80 dark:bg-white/[0.06]" style={{ height }}>
          <div
            className="w-full rounded-md bg-gradient-to-t from-brand to-[#8CC8FF] dark:from-brand-dark dark:to-[#B8DCFF]"
            style={{ height: Math.max(4, (v / max) * height), marginTop: height - Math.max(4, (v / max) * height) }}
          />
        </div>
      ))}
    </div>
  )
}
