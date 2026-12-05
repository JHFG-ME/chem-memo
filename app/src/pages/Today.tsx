import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { getSettings } from '../db/repo'
import { buildQueue, forecast7 } from '../lib/queue'
import { Ring, Bars } from '../ui'

function daysTo(dateStr: string): number {
  const target = new Date(dateStr + 'T00:00:00')
  const now = new Date()
  const a = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((a - b) / 86400000))
}

export default function Today() {
  const nav = useNavigate()
  const cards = useLiveQuery(() => db.cards.toArray(), [], undefined)
  const srsRows = useLiveQuery(() => db.srs.toArray(), [], undefined)
  const judgeStats = useLiveQuery(() => db.judgeStats.toArray(), [], undefined)
  const judgeCards = useLiveQuery(() => db.judgeCards.toArray(), [], undefined)
  const settings = useLiveQuery(getSettings, [], undefined)

  useEffect(() => {
    if (settings && !settings.onboarded) nav('/onboarding')
  }, [settings, nav])

  if (!cards || !srsRows || !settings || !judgeStats || !judgeCards) return null

  const srs = new Map(srsRows.map((r) => [r.cardId, r]))
  const plan = buildQueue(cards, srs, settings)
  const total = plan.queue.length
  const minutes = Math.round((total * 25) / 60)
  const eqWrong = srsRows.filter((r) => (r.wrongs ?? 0) > 0).length
  const judgeWrong = judgeStats.filter((s) => s.wrongs > 0).length
  const pool = eqWrong + judgeWrong
  const week = forecast7(cards, srs)
  const days = daysTo(settings.examDate)

  const nextModule = (() => {
    const byModule = new Map<string, { chapter: string; module: string; fresh: number }>()
    for (const j of judgeCards) {
      const st = judgeStats.find((s) => s.cardId === j.id)
      const item = byModule.get(j.module) ?? { chapter: j.chapter, module: j.module, fresh: 0 }
      if (!st) item.fresh += 1
      byModule.set(j.module, item)
    }
    const list = [...byModule.values()].filter((x) => x.fresh > 0)
    list.sort((a, b) => b.fresh - a.fresh)
    return list[0]
  })()

  const backupText = settings.lastBackupAt
    ? `上次备份 ${new Date(settings.lastBackupAt).toLocaleDateString()}`
    : '还没备份过，建议每周导出一次'

  return (
    <div className="px-6 pb-8 pt-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="label-caps">2027 高考倒计时</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-[3.4rem] font-bold leading-none tracking-tight text-ink dark:text-slate-50">
              {days}
            </span>
            <span className="font-display text-base italic text-slate-400">天</span>
          </div>
        </div>
        <span className="chip mt-1">每天一点，化学不慌</span>
      </div>

      <div className="surface relative mt-5 overflow-hidden px-5 pb-5 pt-6">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-brand/10 blur-2xl dark:bg-brand/15" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#B9D9FF]/30 blur-2xl dark:bg-[#1E4A70]/30" />

        <div className="relative flex justify-center">
          <Ring
            value={total}
            label="待复习"
            sub={
              <div className="mt-2 flex items-center gap-2 text-[0.72rem] text-slate-500 dark:text-slate-400">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 dark:bg-white/[0.07]">到期 {plan.due.length}</span>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-brand dark:bg-brand/15 dark:text-brand-dark">新卡 {plan.fresh.length}</span>
              </div>
            }
          />
        </div>

        {plan.dueTotal > plan.due.length ? (
          <div className="relative mt-3 text-center text-[0.7rem] text-slate-400">
            另有 {plan.dueTotal - plan.due.length} 张到期卡超出今日上限
          </div>
        ) : null}

        <button
          onClick={() => nav('/review')}
          disabled={total === 0}
          className={`relative mt-5 w-full py-4 text-[1.02rem] tracking-wide ${
            total > 0
              ? 'btn-primary'
              : 'rounded-card bg-slate-100 font-semibold text-slate-400 dark:bg-white/[0.06] dark:text-slate-500'
          }`}
        >
          {total > 0 ? '开始复习' : '今日已清空 ✓'}
        </button>
        <div className="relative mt-2.5 text-center text-[0.72rem] text-slate-400">
          {total > 0 ? `预计 ${minutes} 分钟 · 先到期后新卡` : '去判断题，或加练一组'}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          onClick={() => nav(eqWrong > 0 ? '/review?pool=1' : '/judge?pool=1')}
          className="surface flex items-center gap-3 px-4 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#FFF4E8] text-[#C2761B] dark:bg-[#C2761B]/15 dark:text-[#F4B860]">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 3.6 21 19.5H3L12 3.6Z" />
              <path d="M12 9v4.2M12 16.3v.3" />
            </svg>
          </span>
          <span>
            <span className="block text-[0.72rem] text-slate-400">常错池</span>
            <span className="mt-0.5 block text-sm font-semibold">{pool} 张待清</span>
          </span>
        </button>

        <button
          onClick={() => nav('/review?extra=1')}
          className="surface flex items-center gap-3 px-4 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:bg-brand/15 dark:text-brand-dark">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 4v16M4 12h16" />
            </svg>
          </span>
          <span>
            <span className="block text-[0.72rem] text-slate-400">加练</span>
            <span className="mt-0.5 block text-sm font-semibold">再多背一组</span>
          </span>
        </button>
      </div>

      {nextModule ? (
        <button
          onClick={() => nav(`/judge?module=${encodeURIComponent(nextModule.module)}`)}
          className="surface-soft mt-3 flex w-full items-center justify-between px-4 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span>
            <span className="block text-[0.7rem] font-medium text-brand/70 dark:text-brand-dark/80">今日判断题建议</span>
            <span className="mt-0.5 block text-sm font-semibold text-brand-deep dark:text-brand-dark">{nextModule.module}</span>
          </span>
          <span className="rounded-full bg-white/80 px-2.5 py-1 text-[0.7rem] font-medium text-brand dark:bg-white/10">
            未做 {nextModule.fresh} 条
          </span>
        </button>
      ) : null}

      <div className="surface mt-4 p-4">
        <div className="flex items-center justify-between">
          <span className="label-caps">未来 7 天到期</span>
          <span className="text-[0.68rem] text-slate-400">单位：张</span>
        </div>
        <div className="mt-3">
          <Bars data={week} />
        </div>
        <div className="mt-2 flex justify-between text-[0.65rem] text-slate-400">
          {['今', '明', '+2', '+3', '+4', '+5', '+6'].map((d) => (
            <span key={d} className="flex-1 text-center">{d}</span>
          ))}
        </div>
      </div>

      <div className="mt-4 text-center text-[0.68rem] text-slate-400/80">{backupText}</div>
    </div>
  )
}
