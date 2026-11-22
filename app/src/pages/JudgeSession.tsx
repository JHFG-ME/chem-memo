import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { answerJudge } from '../db/repo'
import { ChemText } from '../chem/chem'

type Phase = 'ask' | 'feedback' | 'done'

export default function JudgeSession() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const cards = useLiveQuery(() => db.judgeCards.toArray(), [], undefined)
  const stats = useLiveQuery(() => db.judgeStats.toArray(), [], undefined)

  const [queue, setQueue] = useState<string[] | null>(null)
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState<Phase>('ask')
  const [lastOk, setLastOk] = useState(false)
  const [answered, setAnswered] = useState(0)
  const [round, setRound] = useState(1)
  const [allWrongs, setAllWrongs] = useState<string[]>([])
  const queueRef = useRef<string[]>([])
  const idxRef = useRef(0)
  const roundRef = useRef(1)
  const wrongsRef = useRef<string[]>([])

  useEffect(() => {
    if (!cards || !stats || queue !== null) return
    const pool = params.get('pool') === '1'
    const scope = params.get('scope')
    const size = params.get('size') === 'all' ? Infinity : Number(params.get('size') || 10)

    let poolCards = cards
    if (scope && scope !== 'all') poolCards = poolCards.filter((c) => c.module === scope)

    if (pool) {
      const wrongMap = new Map(stats.map((s) => [s.cardId, s.wrongs]))
      poolCards = poolCards
        .filter((c) => (wrongMap.get(c.id) ?? 0) > 0)
        .sort((a, b) => (wrongMap.get(b.id) ?? 0) - (wrongMap.get(a.id) ?? 0))
      if (poolCards.length === 0) poolCards = cards
    } else {
      poolCards = [...poolCards].sort(() => Math.random() - 0.5)
    }

    const ids = poolCards.slice(0, Number.isFinite(size) ? size : poolCards.length).map((c) => c.id)
    queueRef.current = ids
    setQueue(ids)
  }, [cards, stats, queue, params])

  const current = useMemo(() => {
    if (!cards || !queue || phase === 'done') return null
    return cards.find((c) => c.id === queue[idx]) ?? null
  }, [cards, queue, idx, phase])

  const goNext = () => {
    const q = queueRef.current
    const i = idxRef.current
    const r = roundRef.current
    if (i + 1 < q.length) {
      idxRef.current = i + 1
      setIdx(i + 1)
      setPhase('ask')
      return
    }
    if (r === 1 && wrongsRef.current.length > 0) {
      const retry = [...wrongsRef.current]
      wrongsRef.current = []
      queueRef.current = retry
      roundRef.current = 2
      idxRef.current = 0
      setRound(2)
      setQueue(retry)
      setIdx(0)
      setPhase('ask')
      return
    }
    setPhase('done')
  }

  const answer = (ok: boolean) => {
    if (!current || phase !== 'ask') return
    setAnswered((n) => n + 1)
    setLastOk(ok)
    void answerJudge(current.id, ok)
    if (!ok) {
      wrongsRef.current = [...wrongsRef.current, current.id]
      setAllWrongs((v) => (v.includes(current.id) ? v : [...v, current.id]))
    }
    setPhase('feedback')
  }

  if (!cards || !queue) {
    return (
      <div className="flex min-h-full items-center justify-center">
        <div className="text-sm text-slate-400">正在准备…</div>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-3 px-8 pb-10">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">?</div>
        <div className="text-lg font-semibold">没有可练的判断题</div>
        <div className="text-sm text-slate-400">换一个模块试试</div>
        <button className="mt-3 text-sm font-medium text-brand" onClick={() => nav('/judge')}>返回判断题</button>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="flex min-h-full flex-col px-6 pb-8 pt-6">
        <div className="surface overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-brand to-[#B7E0FF]" />
          <div className="px-6 pb-6 pt-7 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-2xl text-brand dark:bg-brand/15 dark:text-brand-dark">
              {allWrongs.length === 0 ? '🎉' : '✓'}
            </div>
            <div className="mt-3 text-xl font-semibold">这组练完了</div>
            <div className="mt-1 text-[0.72rem] text-slate-400">
              {allWrongs.length === 0 ? '全对，状态不错' : '错题已经记进常错池'}
            </div>
            <div className="mt-6 grid grid-cols-2 divide-x divide-slate-900/[0.06] dark:divide-white/[0.08]">
              <div>
                <div className="text-lg font-semibold">{answered}</div>
                <div className="mt-0.5 text-[0.68rem] text-slate-400">作答</div>
              </div>
              <div>
                <div className="text-lg font-semibold">{allWrongs.length}</div>
                <div className="mt-0.5 text-[0.68rem] text-slate-400">错题</div>
              </div>
            </div>
          </div>
        </div>

        {allWrongs.length > 0 ? (
          <div className="mt-5">
            <div className="flex items-center justify-between px-1">
              <span className="label-caps">错题回顾</span>
              <span className="text-[0.7rem] text-slate-400">{allWrongs.length} 条</span>
            </div>
            <div className="mt-2 space-y-2">
              {allWrongs.map((id, i) => {
                const c = cards.find((x) => x.id === id)
                if (!c) return null
                return (
                  <div key={id} className="surface p-4">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#FDF0F0] text-[0.66rem] font-semibold text-[#B91C1C] dark:bg-[#3A1717] dark:text-[#FCA5A5]">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[0.88rem] leading-relaxed">
                          <ChemText text={c.statement} />
                        </div>
                        <div className="mt-2 text-[0.8rem] leading-relaxed text-[#B45309] dark:text-[#F4B860]">
                          正确说法：<ChemText text={c.correction ?? ''} />
                        </div>
                        {c.why ? (
                          <div className="mt-1 text-[0.76rem] leading-relaxed text-slate-500">
                            <ChemText text={c.why} />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : null}

        {allWrongs.length > 0 ? (
          <button
            className="btn-primary mt-6 w-full py-3.5"
            onClick={() => {
              const retry = [...allWrongs]
              wrongsRef.current = []
              queueRef.current = retry
              roundRef.current = 1
              idxRef.current = 0
              setQueue(retry)
              setIdx(0)
              setRound(1)
              setAllWrongs([])
              setAnswered(0)
              setPhase('ask')
            }}
          >
            再练这 {allWrongs.length} 题
          </button>
        ) : null}
        <button className="btn-quiet mt-3 w-full py-3" onClick={() => nav('/judge')}>返回判断题</button>
      </div>
    )
  }

  if (!current) return null
  const progress = Math.round((idx / queue.length) * 100)

  return (
    <div className="pad-bottom flex min-h-full flex-col px-5 pt-4">
      <div className="flex items-center gap-3">
        <button
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/80 text-lg text-slate-500 ring-1 ring-slate-900/[0.06] active:scale-95 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/10"
          onClick={() => nav('/judge')}
        >
          ✕
        </button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand to-[#93CBFF] transition-all duration-300 dark:from-brand-dark dark:to-[#B9DFFF]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="shrink-0 text-[0.72rem] font-medium tabular-nums text-slate-400">
          {idx + 1}/{queue.length}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center py-5">
        <div className="flex items-center justify-center gap-2">
          <span className="chip">{round === 2 ? '错题重练' : '判断对错'}</span>
          <span className="max-w-[60%] truncate text-[0.7rem] text-slate-400">{current.module}</span>
        </div>

        <div className="surface relative mt-4 overflow-hidden px-6 py-8">
          <div className="pointer-events-none absolute left-3 top-1 select-none font-serif text-[4rem] leading-none text-brand/10 dark:text-brand/20" aria-hidden>
            “
          </div>
          <div className="relative text-center font-display text-[1.22rem] font-medium leading-relaxed">
            <ChemText text={current.statement} />
          </div>
          <div className="mt-6 text-center text-[0.68rem] tracking-wide text-slate-400">这句话对，还是错？</div>
        </div>

        {phase === 'feedback' ? (
          <div
            className={`animate-rise mt-4 overflow-hidden rounded-card ring-1 ${
              lastOk
                ? 'bg-[#F1FBF5] ring-[#C9EBD8] dark:bg-[#0C2A20]/70 dark:ring-[#155E43]'
                : 'bg-[#FEF4F4] ring-[#F3D0D0] dark:bg-[#2D1515]/70 dark:ring-[#7F1D1D]'
            }`}
          >
            <div className="flex items-center gap-2 px-4 py-3">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-[0.72rem] font-bold ${
                  lastOk ? 'bg-[#D7F3E3] text-[#047857] dark:bg-[#115E43] dark:text-[#6EE7B7]' : 'bg-[#F9DEDE] text-[#B91C1C] dark:bg-[#7F1D1D] dark:text-[#FCA5A5]'
                }`}
              >
                {lastOk ? '✓' : '✗'}
              </span>
              <span className={`text-sm font-semibold ${lastOk ? 'text-[#047857] dark:text-[#6EE7B7]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'}`}>
                {lastOk ? '答对了' : '答错了'}
              </span>
            </div>

            <div className="bg-white/70 px-4 pb-4 pt-3 dark:bg-[#0E1720]/50">
              {!lastOk ? (
                <div className="text-[0.86rem] leading-relaxed">
                  <span className="text-[0.72rem] font-medium text-slate-400">正确说法 · </span>
                  <ChemText text={current.correction ?? ''} />
                </div>
              ) : null}
              <div className={`flex gap-2 text-[0.8rem] leading-relaxed ${lastOk ? '' : 'mt-2'}`}>
                <span className="mt-0.5 h-fit shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.64rem] font-medium text-slate-500 dark:bg-white/[0.07] dark:text-slate-400">
                  解析
                </span>
                <span className="text-slate-500 dark:text-slate-400">
                  <ChemText text={current.why || '这句话本身是正确的，记住这个结论。'} />
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="shrink-0">
        {phase === 'ask' ? (
          <div className="grid grid-cols-2 gap-3">
            <button
              className="flex items-center justify-center gap-2 rounded-card bg-[#F1FBF5] py-4 text-[1rem] font-semibold text-[#047857] ring-1 ring-[#C9EBD8] transition active:scale-[0.98] dark:bg-[#0C2A20] dark:text-[#6EE7B7] dark:ring-[#155E43]"
              onClick={() => answer(true)}
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/80 text-[0.72rem] dark:bg-[#115E43]">✓</span>
              正确
            </button>
            <button
              className="flex items-center justify-center gap-2 rounded-card bg-[#FEF4F4] py-4 text-[1rem] font-semibold text-[#B91C1C] ring-1 ring-[#F3D0D0] transition active:scale-[0.98] dark:bg-[#2D1515] dark:text-[#FCA5A5] dark:ring-[#7F1D1D]"
              onClick={() => answer(false)}
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/80 text-[0.72rem] dark:bg-[#7F1D1D]">✗</span>
              错误
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <button className="action-link" onClick={goNext}>继续</button>
          </div>
        )}
      </div>
    </div>
  )
}
