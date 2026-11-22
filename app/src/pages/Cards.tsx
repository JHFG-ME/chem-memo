import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { ChemText } from '../chem/chem'

type Filter = 'all' | 'weak' | 'star'

export default function Cards() {
  const nav = useNavigate()
  const cards = useLiveQuery(() => db.cards.toArray(), [], undefined)
  const srsRows = useLiveQuery(() => db.srs.toArray(), [], undefined)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<string | null>(null)

  if (!cards || !srsRows) return null
  const srs = new Map(srsRows.map((r) => [r.cardId, r]))

  const mastered = (id: string) => {
    const r = srs.get(id)
    return !!r && r.state === 2 && r.stability >= 21
  }

  const filtered = cards.filter((c) => {
    if (q && !(c.question.includes(q) || c.module.includes(q))) return false
    if (filter === 'weak') return !mastered(c.id)
    if (filter === 'star') return !!c.starred
    return true
  })

  const total = cards.length
  const ok = cards.filter((c) => mastered(c.id)).length
  const pct = total ? Math.round((ok / total) * 100) : 0

  const groups = new Map<string, Map<string, typeof cards>>()
  for (const c of filtered) {
    const m = groups.get(c.chapter) ?? new Map()
    const arr = m.get(c.module) ?? []
    arr.push(c)
    m.set(c.module, arr)
    groups.set(c.chapter, m)
  }

  return (
    <div className="px-6 pb-8 pt-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="label-caps">equations.</div>
          <h1 className="mt-1.5 font-display text-[1.5rem] font-bold">方程式卡片库</h1>
        </div>
        <div className="text-right">
          <div className="font-display text-[1.7rem] font-bold leading-none text-brand dark:text-brand-dark">{total}</div>
          <div className="mt-1 text-[0.66rem] text-slate-400">张卡 · 掌握 {pct}%</div>
        </div>
      </div>

      <div className="relative mt-4">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
        </span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜题干或模块名"
          className="w-full rounded-card bg-white/90 py-3 pl-10 pr-3 text-sm outline-none ring-1 ring-slate-900/[0.06] transition focus:ring-brand/40 dark:bg-white/[0.06] dark:text-slate-100 dark:ring-white/[0.08]"
        />
      </div>

      <div className="mt-3 flex gap-2">
        {([
          ['all', '全部'],
          ['weak', '未掌握'],
          ['star', '星标'],
        ] as const).map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded-full px-3.5 py-1.5 text-[0.72rem] font-medium transition ${
              filter === k
                ? 'bg-brand text-white shadow-sm dark:bg-brand text-[#08131C]'
                : 'bg-white/80 text-slate-500 ring-1 ring-slate-900/[0.05] dark:bg-white/[0.06] dark:text-slate-400 dark:ring-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-5">
        {[...groups.entries()].map(([chapter, modules]) => (
          <div key={chapter}>
            <div className="px-1 text-[0.78rem] font-semibold tracking-wide text-slate-500 dark:text-slate-400">{chapter}</div>
            <div className="mt-2 space-y-2.5">
              {[...modules.entries()].map(([module, list]) => {
                const mOk = list.filter((c) => mastered(c.id)).length
                const mPct = Math.round((mOk / list.length) * 100)
                const opened = open === module
                return (
                  <div key={module} className="surface overflow-hidden">
                    <button
                      className="w-full px-4 py-3.5 text-left"
                      onClick={() => setOpen(opened ? null : module)}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 flex-1 text-sm font-medium">{module}</span>
                        <span className="shrink-0 text-[0.68rem] tabular-nums text-slate-400">{list.length} 张 · {mPct}%</span>
                        <svg
                          viewBox="0 0 24 24"
                          className={`h-4 w-4 shrink-0 text-slate-300 transition-transform dark:text-slate-500 ${opened ? 'rotate-90' : ''}`}
                          fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                        >
                          <path d="m9 5 7 7-7 7" />
                        </svg>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#9BD1FF] dark:from-brand-dark dark:to-[#C4E4FF]" style={{ width: `${mPct}%` }} />
                      </div>
                    </button>

                    {opened ? (
                      <div className="border-t border-slate-900/[0.05] px-4 pb-2 pt-3 dark:border-white/[0.07]">
                        <button
                          className="rounded-full bg-brand-soft px-3.5 py-1.5 text-[0.7rem] font-semibold text-brand dark:bg-brand/15 dark:text-brand-dark"
                          onClick={() => nav(`/review?module=${encodeURIComponent(module)}`)}
                        >
                          整组练
                        </button>
                        <div className="mt-1 divide-y divide-slate-900/[0.04] dark:divide-white/[0.05]">
                          {list.map((c) => {
                            const r = srs.get(c.id)
                            const tone =
                              mastered(c.id) ? 'bg-emerald-500' : r && r.state !== 0 ? 'bg-amber-400' : 'bg-slate-300'
                            return (
                              <div key={c.id} className="flex items-start gap-2.5 py-2.5">
                                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} />
                                <button className="min-w-0 flex-1 text-left" onClick={() => nav(`/review?card=${c.id}`)}>
                                  <div className="text-[0.88rem] leading-relaxed">
                                    <ChemText text={c.question} />
                                    <span className="ml-1 text-[0.64rem] text-slate-400">P{c.page}</span>
                                  </div>
                                  <ChemText
                                    text={c.answer}
                                    size="text-[0.82rem]"
                                    className="mt-1 block font-normal leading-relaxed text-slate-500 dark:text-slate-400"
                                  />
                                </button>
                                <button
                                  aria-label={c.starred ? '取消星标' : '加星标'}
                                  className={`mt-0.5 shrink-0 ${c.starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'}`}
                                  onClick={() => void db.cards.update(c.id, { starred: !c.starred })}
                                >
                                  <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill={c.starred ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                                    <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7-1-5.8-4.2-4.1-5.8-.8Z" />
                                  </svg>
                                </button>
                                <button
                                  aria-label={c.disabled ? '恢复这张卡' : '标记为太简单'}
                                  className={`mt-0.5 shrink-0 ${c.disabled ? 'text-brand dark:text-brand-dark' : 'text-slate-300 dark:text-slate-600'}`}
                                  onClick={() => void db.cards.update(c.id, { disabled: !c.disabled })}
                                >
                                  <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                                    <circle cx="12" cy="12" r="8.2" />
                                    <path d="m6.2 6.2 11.6 11.6" />
                                  </svg>
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
