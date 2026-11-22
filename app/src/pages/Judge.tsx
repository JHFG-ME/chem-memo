import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'

export default function Judge() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const cards = useLiveQuery(() => db.judgeCards.toArray(), [], undefined)
  const stats = useLiveQuery(() => db.judgeStats.toArray(), [], undefined)
  const [size, setSize] = useState<'10' | '20' | 'all'>('10')
  const [scope, setScope] = useState<string>(params.get('module') ?? 'all')

  if (!cards || !stats) return null
  const pool = stats.filter((s) => s.wrongs > 0).length
  const answered = stats.filter((s) => s.attempts > 0).length
  const accuracy = (() => {
    const attempts = stats.reduce((n, s) => n + s.attempts, 0)
    const wrongs = stats.reduce((n, s) => n + s.wrongs, 0)
    return attempts ? Math.round(((attempts - wrongs) / attempts) * 100) : 0
  })()

  const modules = new Map<string, { chapter: string; module: string; total: number; answered: number; wrong: number }>()
  for (const c of cards) {
    const item = modules.get(c.module) ?? { chapter: c.chapter, module: c.module, total: 0, answered: 0, wrong: 0 }
    item.total += 1
    const s = stats.find((x) => x.cardId === c.id)
    if (s && s.attempts > 0) item.answered += 1
    if (s) item.wrong += s.wrongs
    modules.set(c.module, item)
  }

  return (
    <div className="px-6 pb-8 pt-5">
      <div className="surface relative overflow-hidden px-5 pb-5 pt-5">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="label-caps">true or false.</div>
            <h1 className="mt-1.5 font-display text-[1.5rem] font-bold">今天刷几道？</h1>
            <div className="mt-1 text-[0.72rem] text-slate-400">共 {cards.length} 条 · 已答 {answered}</div>
          </div>
          <div className="text-right">
            <div className="font-display text-[1.8rem] font-bold leading-none text-brand dark:text-brand-dark">{accuracy}%</div>
            <div className="mt-1 text-[0.66rem] text-slate-400">历史正确率</div>
          </div>
        </div>
      </div>

      <div className="surface mt-4 p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">开始一组</span>
          <span className="text-[0.68rem] text-slate-400">一组一结算</span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/70 p-1 dark:bg-white/[0.05]">
          {([
            ['10', '10 题'],
            ['20', '20 题'],
            ['all', '全部'],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setSize(k)}
              className={`rounded-xl py-2 text-[0.8rem] transition ${
                size === k
                  ? 'bg-white font-semibold text-brand shadow-sm dark:bg-white/[0.1] dark:text-brand-dark'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            className="w-full appearance-none rounded-xl bg-slate-100/70 px-3.5 py-3 text-sm outline-none ring-1 ring-transparent transition focus:ring-brand/40 dark:bg-white/[0.06] dark:text-slate-200"
          >
            <option value="all">全部模块混合</option>
            {[...modules.values()].map((m) => (
              <option key={m.module} value={m.module}>{m.module}</option>
            ))}
          </select>
        </div>

        <button
          className="btn-primary mt-3 w-full py-3.5"
          onClick={() => nav(`/judge/session?size=${size}&scope=${encodeURIComponent(scope)}`)}
        >
          开始答题
        </button>
      </div>

      {pool > 0 || params.get('pool') === '1' ? (
        <button
          onClick={() => nav('/judge/session?pool=1')}
          className="mt-3 flex w-full items-center gap-3 rounded-card bg-[#FFF7EA] px-4 py-3.5 text-left ring-1 ring-[#F3D9AF] transition active:scale-[0.99] dark:bg-[#3B2A12]/60 dark:ring-[#7C4A12]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/70 text-[#C2761B] dark:bg-[#C2761B]/15 dark:text-[#F4B860]">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 3.6 21 19.5H3L12 3.6Z" />
              <path d="M12 9v4.2M12 16.3v.3" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-[#B45309] dark:text-[#F4B860]">常错池 · {pool} 条</span>
            <span className="mt-0.5 block text-[0.68rem] text-[#B45309]/60 dark:text-[#F4B860]/60">答错过的题，按错次排序</span>
          </span>
          <span className="text-[#B45309]/40 dark:text-[#F4B860]/50">›</span>
        </button>
      ) : null}

      <div className="mt-5 flex items-center justify-between px-1">
        <span className="label-caps">按模块练</span>
        <span className="text-[0.68rem] text-slate-400">{modules.size} 个模块</span>
      </div>

      <div className="mt-2 space-y-2.5">
        {[...modules.values()].map((m) => {
          const pct = Math.round((m.answered / m.total) * 100)
          return (
            <button
              key={m.module}
              onClick={() => nav(`/judge/session?size=${size}&scope=${encodeURIComponent(m.module)}`)}
              className="surface w-full px-4 py-3.5 text-left transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.module}</span>
                <span className="shrink-0 text-[0.68rem] tabular-nums text-slate-400">已答 {m.answered}/{m.total}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#9BD1FF] dark:from-brand-dark dark:to-[#C4E4FF]" style={{ width: `${pct}%` }} />
                </div>
                {m.wrong > 0 ? <span className="shrink-0 text-[0.66rem] text-[#B45309]">错 {m.wrong}</span> : null}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
