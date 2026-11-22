import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { ChemText } from '../chem/chem'

type Filter = 'all' | 'weak' | 'star'

const STAR_PATH =
  'M12 2.6l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.62l-5.88 3.09 1.12-6.55L2.48 9.52l6.58-.96z'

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
    <div className="px-5 pb-8 pt-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="label-caps">equations.</div>
          <h1 className="mt-1 text-[1.55rem] font-bold tracking-tight text-white">方程式卡片库</h1>
        </div>
        <div className="text-right">
          <div className="font-display text-[1.7rem] font-bold leading-none text-brand-dark">{total}</div>
          <div className="mt-1 text-[0.64rem] text-slate-400">张卡 · 掌握 {pct}%</div>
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
          className="w-full rounded-card border-0 py-2.5 pl-10 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-500"
          style={{
            background: 'rgba(255,255,255,0.08)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.12)',
            backdropFilter: 'blur(20px)',
          }}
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
              filter === k ? 'bg-brand text-[#061019] shadow-sm' : 'text-slate-300'
            }`}
            style={
              filter === k
                ? undefined
                : { background: 'rgba(255,255,255,0.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)' }
            }
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {[...groups.entries()].map(([chapter, modules]) => {
          const cTotal = [...modules.values()].reduce((n, l) => n + l.length, 0)
          const cOk = [...modules.values()].reduce((n, l) => n + l.filter((c) => mastered(c.id)).length, 0)
          const cPct = cTotal ? Math.round((cOk / cTotal) * 100) : 0
          return (
            <div key={chapter} className="surface overflow-hidden">
              <div className="flex items-baseline justify-between px-4 pb-1 pt-3">
                <div className="text-[0.8rem] font-semibold tracking-wide text-slate-100">{chapter}</div>
                <div className="text-[0.64rem] tabular-nums text-slate-500">
                  {cTotal} 张 · {cPct}%
                </div>
              </div>

              {[...modules.entries()].map(([module, list]) => {
                const mOk = list.filter((c) => mastered(c.id)).length
                const mPct = Math.round((mOk / list.length) * 100)
                const opened = open === module
                return (
                  <div key={module}>
                    <button
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left active:bg-white/[0.04]"
                      onClick={() => setOpen(opened ? null : module)}
                    >
                      <span className="min-w-0 flex-1 text-[0.86rem] font-medium leading-snug text-slate-100">{module}</span>
                      <span className="shrink-0 text-[0.66rem] tabular-nums text-slate-400">
                        {list.length} 张 · {mPct}%
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        className={`h-3.5 w-3.5 shrink-0 text-slate-500 transition-transform ${opened ? 'rotate-90' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      >
                        <path d="m9 5 7 7-7 7" />
                      </svg>
                    </button>

                    <div className="h-[2px] bg-white/[0.05]">
                      <div
                        className="h-full bg-gradient-to-r from-brand to-[#A9D8FF]"
                        style={{ width: `${mPct}%` }}
                      />
                    </div>

                    {opened ? (
                      <div className="bg-[#040B12]/45 px-3.5 pb-2 pt-2.5">
                        <button
                          className="rounded-full bg-brand/15 px-3 py-1.5 text-[0.7rem] font-semibold text-brand-dark"
                          onClick={() => nav(`/review?module=${encodeURIComponent(module)}`)}
                        >
                          整组练
                        </button>
                        <div className="mt-1.5 divide-y divide-white/[0.05]">
                          {list.map((c) => {
                            const r = srs.get(c.id)
                            const tone = mastered(c.id)
                              ? 'bg-emerald-400'
                              : r && r.state !== 0
                                ? 'bg-amber-400'
                                : 'bg-slate-600'
                            return (
                              <div key={c.id} className="flex items-start gap-2 py-2">
                                <span className={`mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full ${tone}`} />
                                <button
                                  className="min-w-0 flex-1 text-left"
                                  onClick={() => nav(`/review?card=${c.id}`)}
                                >
                                  <div className="text-[0.98rem] leading-relaxed text-slate-50">
                                    <ChemText text={c.question} />
                                  </div>
                                  <ChemText
                                    text={c.answer}
                                    size="text-[0.9rem]"
                                    className="mt-1 block font-normal leading-relaxed text-slate-300"
                                  />
                                </button>
                                <button
                                  aria-label={c.starred ? '取消星标' : '加星标'}
                                  className={`-mr-1 mt-0.5 shrink-0 p-1 ${c.starred ? 'text-amber-400' : 'text-slate-600'}`}
                                  onClick={() => void db.cards.update(c.id, { starred: !c.starred })}
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="h-4 w-4"
                                    fill={c.starred ? 'currentColor' : 'none'}
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinejoin="round"
                                  >
                                    <path d={STAR_PATH} />
                                  </svg>
                                </button>
                                <button
                                  aria-label={c.disabled ? '恢复这张卡' : '标记为太简单'}
                                  className={`-mr-1 mt-0.5 shrink-0 p-1 ${c.disabled ? 'text-brand' : 'text-slate-600'}`}
                                  onClick={() => void db.cards.update(c.id, { disabled: !c.disabled })}
                                >
                                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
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
          )
        })}
      </div>
    </div>
  )
}
